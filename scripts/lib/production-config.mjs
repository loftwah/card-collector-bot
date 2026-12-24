import path from "node:path";
import { isDeepStrictEqual } from "node:util";
import { readJson } from "./source-identity.mjs";
import { outputDir } from "./release-artifact.mjs";

// Maintenance scripts still consume this inventory for explicit data operations.
// Keep their resource identities in lockstep with the deployed configuration.
export const inventory = readJson("wrangler.production.jsonc");
export const database = inventory.d1_databases[0].database_id;

export function checkTarget(sha, currentBindings, directory = outputDir) {
  const config = readJson(path.join(directory, "config.json"));
  const worker = readJson(path.join(directory, "workers/default/worker.config.json"));
  if (
    config.buildContext?.mode !== "production" ||
    config.buildContext.isPreview !== false ||
    worker.name !== "foilbury" ||
    worker.manifest?.mainModule !== "entry.mjs" ||
    worker.workersDev !== false ||
    worker.previewUrls !== false ||
    worker.compatibilityDate !== inventory.compatibility_date ||
    !isDeepStrictEqual(worker.compatibilityFlags, inventory.compatibility_flags) ||
    !isDeepStrictEqual(worker.domains, ["foilbury.loftwah.com"]) ||
    !isDeepStrictEqual(
      worker.triggers,
      inventory.triggers.crons.map((schedule) => ({ type: "scheduled", schedule })),
    ) ||
    !isDeepStrictEqual(worker.observability, {
      enabled: true,
      redactQueryString: true,
      traces: { enabled: true, headSamplingRate: 0.1 },
    })
  )
    throw new Error("Unexpected production Worker output or target.");
  const expected = {
    DB: { type: "d1", id: database, name: inventory.d1_databases[0].database_name },
    SESSION: { type: "kv", id: inventory.kv_namespaces[0].id },
    MEDIA: { type: "r2", name: inventory.r2_buckets[0].bucket_name },
    ASSETS: { type: "assets" },
  };
  for (const [name, value] of Object.entries({ ...inventory.vars, FOILBURY_BUILD_SHA: sha }))
    expected[name] = { type: "text", value };
  for (const { name, type } of currentBindings)
    if (type === "secret_text") expected[name] = { type: "secret" };
  if (!isDeepStrictEqual(worker.env, expected))
    throw new Error("Emitted production bindings differ from the target inventory.");
}

export function verifyBindings(version, id, sha) {
  if (version.id !== id || !Array.isArray(version.bindings))
    throw new Error("Unexpected Worker version.");
  const bindings = Object.fromEntries(version.bindings.map((b) => [b.name, b]));
  if (
    bindings.DB?.database_id !== database ||
    bindings.SESSION?.namespace_id !== inventory.kv_namespaces[0].id ||
    bindings.MEDIA?.bucket_name !== inventory.r2_buckets[0].bucket_name ||
    bindings.ASSETS?.type !== "assets" ||
    bindings.FOILBURY_BUILD_SHA?.text !== sha ||
    Object.entries(inventory.vars).some(([name, value]) => bindings[name]?.text !== value)
  )
    throw new Error("Live resources or variables differ from production inventory.");
  return version.bindings;
}
