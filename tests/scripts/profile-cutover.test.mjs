import assert from "node:assert/strict";
import test from "node:test";
import { verifyLive, verifyCutover, PreviousBuild } from "../../scripts/test-deployed.mjs";

test("only retries the known previous build, then requires two complete clean sweeps", async (t) => {
  let calls = 0,
    rev = "old",
    leak = false;
  t.mock.method(globalThis, "fetch", (url) => {
    const route = url.pathname;
    calls++;
    const status =
      route === "/studio" || route === "/admin"
        ? 302
        : route.includes("/api/") && route !== "/api/v1/collections"
          ? 401
          : 200;
    const build = route === "/studio" ? rev : "new";
    if (route === "/studio") rev = "new";
    const body =
      route === "/api/v1/collections"
        ? JSON.stringify({ items: [{ slug: "bubbles" }] })
        : leak && route === "/sitemap-public.xml"
          ? "nba-opening-night"
          : "ok";
    return new Response(body, { status, headers: { "x-foilbury-build": build } });
  });
  const args = {
    signal: AbortSignal.timeout(8000),
    home: { build: "new", status: 200, body: "ok" },
    expectedBuild: "new",
    previousBuild: "old",
  };
  await assert.rejects(verifyLive(args), PreviousBuild);
  rev = "other";
  await assert.rejects(verifyCutover(args), /expected build/);
  leak = true;
  rev = "old";
  await assert.rejects(verifyCutover(args), /sitemap contains/);
  leak = false;
  rev = "old";
  calls = 0;
  assert.equal((await verifyCutover(args)).length, 8);
  assert.equal(calls, 23);
});
