#!/usr/bin/env node
// Public read-only checks against a disposable local built Worker with synthetic data.
import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const base = new URL(process.env.FOILBURY_URL ?? "http://127.0.0.1:5173");
assert.ok(
  base.protocol === "http:" &&
    ["127.0.0.1", "localhost"].includes(base.hostname) &&
    !base.username &&
    !base.password &&
    base.pathname === "/" &&
    !base.search &&
    !base.hash,
);
const status = await (
  await fetch(new URL("/api/v1/status", base), {
    redirect: "error",
    signal: AbortSignal.timeout(5000),
  })
).json();
assert.ok(
  status.name === "Foilbury" &&
    status.environment === "local" &&
    status.local === true &&
    status.dev_login === true &&
    status.discord === "disabled" &&
    status.access === "not_configured" &&
    Object.values(status.providers).every((v) => v === false),
);
const browser = await chromium.launch();
try {
  for (const js of [false, true]) {
    const context = await browser.newContext({
      baseURL: base.href,
      javaScriptEnabled: js,
      viewport: { width: 390, height: 844 },
    });
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    await page.goto("/cabinet", { waitUntil: "domcontentloaded" });
    const collection = page.locator('a.chip[href*="collection="]').first();
    assert.equal(await collection.count(), 1, "synthetic fixture must contain a public collection");
    const slug = new URL(await collection.getAttribute("href"), base).searchParams.get(
      "collection",
    );
    await collection.click();
    await page.getByLabel("Search cards").fill("sentinel");
    await page.getByRole("button", { name: "Search", exact: true }).click();
    let url = new URL(page.url());
    assert.equal(url.searchParams.get("collection"), slug);
    assert.equal(url.searchParams.get("search"), "sentinel");
    const all = page.getByRole("link", { name: "All collections" });
    await all.click();
    url = new URL(page.url());
    assert.equal(url.searchParams.get("collection"), null);
    assert.equal(url.searchParams.get("search"), "sentinel");
    await page.goto("/cabinet?category=unknown&tag=unknown");
    const details = page.locator("details.gallery-details");
    assert.equal(await details.getAttribute("open"), null);
    assert.match(await details.locator("summary").innerText(), /^filters \(2\)$/i);
    assert.ok(await page.getByRole("heading", { name: "No matching cards" }).isVisible());
    await details.locator("summary").click();
    const preserved = new URL(
      await page.locator('a.chip[href*=\"collection=\"]').first().getAttribute("href"),
      base,
    );
    assert.equal(preserved.searchParams.get("category"), "unknown");
    assert.equal(preserved.searchParams.get("tag"), "unknown");
    assert.equal(await page.getByLabel("Category").inputValue(), "unknown");
    assert.equal(await page.getByLabel("Tag").inputValue(), "unknown");
    await page.getByRole("button", { name: "Apply filters" }).click();
    url = new URL(page.url());
    assert.equal(url.searchParams.get("category"), "unknown");
    assert.equal(url.searchParams.get("tag"), "unknown");
    await details.locator("summary").click();
    await page.getByLabel("Category").selectOption("");
    await page.getByLabel("Tag").selectOption("");
    await page.getByRole("button", { name: "Apply filters" }).click();
    url = new URL(page.url());
    assert.equal(url.searchParams.get("category"), "");
    assert.equal(url.searchParams.get("tag"), "");
    await page.goto("/cabinet");
    for (const width of [320, 390, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      const geometry = await page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        client: document.documentElement.clientWidth,
      }));
      assert.ok(geometry.scroll <= geometry.client + 1, `${width}: ${JSON.stringify(geometry)}`);
    }
    if (js) {
      const axe = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      assert.deepEqual(
        axe.violations.filter((v) => ["serious", "critical"].includes(v.impact)).map((v) => v.id),
        [],
      );
    }
    console.log(
      `PASS public filters: JavaScript ${js ? "on" : "off"}, scope retention, responsive${js ? ", axe" : ""}`,
    );
    await context.close();
  }
} finally {
  await browser.close();
}
