import { ensureServer, fetchWithRetry } from "./api.mjs";

export const origin = "http://127.0.0.1:5173";

// Explicit selection is required even for a direct script invocation.
export function fixtureOrigin(env = process.env) {
  if (env.FOILBURY_ENV === "production") throw new Error("Local tests cannot run in production.");
  if (!env.FOILBURY_URL)
    throw new Error("Set FOILBURY_URL to an explicitly selected local fixture.");
  const url = new URL(env.FOILBURY_URL);
  if (
    url.protocol !== "http:" ||
    !["localhost", "127.0.0.1"].includes(url.hostname) ||
    !url.port ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== "/" ||
    env.FOILBURY_AGENT_TOKEN ||
    env.CF_ACCESS_CLIENT_ID ||
    env.CF_ACCESS_CLIENT_SECRET
  ) {
    throw new Error(
      "Select a loopback fixture with an explicit port and clear credential overrides.",
    );
  }
  return url.origin;
}

// These commands own local fixture data. Never mix it with a remote identity.
export async function requireLocalFixture() {
  const url = process.env.FOILBURY_URL ?? origin;
  if (
    ![origin, "http://localhost:5173"].includes(url) ||
    process.env.FOILBURY_AGENT_TOKEN ||
    process.env.CF_ACCESS_CLIENT_ID ||
    process.env.CF_ACCESS_CLIENT_SECRET
  ) {
    throw new Error(
      "Use local Foilbury credentials on port 5173. Use the selected fixture URL and clear token overrides.",
    );
  }
  await ensureServer();
  const response = await fetchWithRetry(origin + "/api/v1/status", { redirect: "error" });
  if (!response.ok) throw new Error("Local Foilbury status unavailable.");
  const status = await response.json();
  if (
    status.name !== "Foilbury" ||
    status.local !== true ||
    status.environment !== "local" ||
    !status.configured
  ) {
    throw new Error("Expected a configured local Foilbury instance.");
  }
}

// Keep direct node invocations on the same owned path as the package scripts.
export async function managedFixture(filename) {
  const url = fixtureOrigin();
  if (process.env.FOILBURY_CHECK_DIR) {
    if (/test-(?:auth-e2e|artwork-editor|emdash-editorial)\.mjs$/.test(filename))
      await requireLocalFixture();
    return url;
  }
  const { basename } = await import("node:path");
  const { inventory, storage } = await import("./check-storage.mjs");
  const { run } = await import("../owned-check.mjs");
  const store = storage();
  let code;
  try {
    code = await run(store, basename(filename, ".mjs"), process.argv.slice(2), inventory());
  } finally {
    store.close();
  }
  process.exit(code);
}
