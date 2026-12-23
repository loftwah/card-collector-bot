import { ensureServer, fetchWithRetry } from "./api.mjs";

export const origin = "http://127.0.0.1:5173";

// These commands own local fixture data. Never mix it with a remote identity.
export async function requireLocalFixture() {
  const url = process.env.FOILBURY_URL ?? origin;
  if (![origin, "http://localhost:5173"].includes(url) ||
      process.env.FOILBURY_AGENT_TOKEN || process.env.CF_ACCESS_CLIENT_ID || process.env.CF_ACCESS_CLIENT_SECRET) {
    throw new Error("Use local Foilbury credentials on port 5173. Clear URL and token overrides.");
  }
  await ensureServer();
  const response = await fetchWithRetry(origin + "/api/v1/status", { redirect: "error" });
  if (!response.ok) throw new Error("Local Foilbury status unavailable.");
  const status = await response.json();
  if (status.name !== "Foilbury" || status.local !== true || status.environment !== "local" || !status.configured) {
    throw new Error("Expected a configured local Foilbury instance.");
  }
}
