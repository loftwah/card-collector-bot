import assert from "node:assert/strict";

// The cabinet uses one responsive illustration. Keep checking the card grid
// separately when that older layout is served.
export async function checkCabinet(client, baseURL) {
  for (const [width, javaScriptEnabled] of [
    [390, true],
    [1440, true],
    [390, false],
  ]) {
    const context = await client.newContext({
      baseURL,
      javaScriptEnabled,
      viewport: { width, height: 844 },
      hasTouch: width === 390,
      reducedMotion: "reduce",
    });
    let release;
    const loading = new Promise((resolve) => {
      release = resolve;
    });
    try {
      let fail = false;
      let intercepted = 0;
      await context.route("**/*", async (route) => {
        const url = new URL(route.request().url());
        if (url.origin !== baseURL) return route.abort();
        if (url.pathname.includes("/midnight-cabinet")) {
          intercepted++;
          await loading;
          if (fail) return route.fulfill({ status: 503, body: "" });
        }
        return route.continue();
      });
      const page = await context.newPage();
      await page.goto("/", { waitUntil: "domcontentloaded" });
      const image = page.locator(".home-artwork img");
      const artwork = page.getByRole("link", { name: "Explore the artwork", exact: true });
      await image.waitFor();
      // With scripting off, DOMContentLoaded can precede the first stylesheet.
      // Compare styled geometry on both sides of the delayed image decode.
      const styled = () =>
        page.evaluate(() =>
          Array.from(document.querySelectorAll('link[rel="stylesheet"]')).every(
            (link) => link.sheet,
          ),
        );
      for (let i = 0; i < 100 && !(await styled()); i++) await page.waitForTimeout(50);
      assert(await styled(), "Stylesheet unavailable before image decode");
      await page.evaluate(() => document.fonts.ready);
      const size = await image.boundingBox();
      assert(size?.width > 0 && size?.height > 0);
      release();
      await image.evaluate((img) => img.decode());
      assert(intercepted > 0);
      assert((await image.getAttribute("alt"))?.trim());
      const loaded = await image.boundingBox();
      for (const key of ["width", "height", "x", "y"])
        assert(Math.abs(size[key] - loaded[key]) < 1, key + " shifted after decode");
      fail = true;
      await page.reload();
      assert(await image.evaluate((img) => img.complete && !img.naturalWidth));
      assert(await artwork.isVisible());
      assert.equal(await artwork.getAttribute("href"), "/cabinet#character-artwork");
      assert(await page.locator(".home-artwork figcaption").innerText());
      fail = false;
      await page.reload();
      await image.evaluate((img) => img.decode());
      assert(await page.locator(".home-title").isVisible());
      const browse = page.getByRole("link", { name: "Browse originals", exact: true }).first();
      if (width === 390) await browse.tap();
      else await browse.press("Enter");
      await page.waitForURL(baseURL + "/cabinet");
      await page.reload({ waitUntil: "domcontentloaded" });
      assert(await page.locator("h1").first().isVisible());
      console.log("PASS muted artwork, failure, recovery, cabinet and reload", width, {
        javaScriptEnabled,
      });
    } finally {
      release();
      await context.close();
    }
  }
}
