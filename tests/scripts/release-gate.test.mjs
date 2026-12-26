import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  inspectBundle,
  artifactManifest,
  bundleDir,
  metadataName,
} from "../../scripts/lib/release-artifact.mjs";
import { resolveRollback } from "../../scripts/lib/routine-release.mjs";

const TREE = "a".repeat(64);
const SHA = "b".repeat(40);

test("binds the emitted artifact and the complete deployed set to its exact source and bytes", () => {
  const baseDir = fs.mkdtempSync(path.join(os.tmpdir(), "foilbury-artifact-"));
  const dir = path.join(baseDir, "v1");
  const serverDir = path.join(dir, bundleDir);
  const clientDir = path.join(dir, "workers/default/assets");
  fs.mkdirSync(serverDir, { recursive: true });
  fs.mkdirSync(clientDir, { recursive: true });
  const entry = path.join(serverDir, "entry.mjs");
  fs.writeFileSync(entry, "export default { fetch() { return new Response('ok'); } };\n");
  fs.writeFileSync(path.join(serverDir, "chunk.mjs"), "export const chunk = 1;\n");
  fs.writeFileSync(path.join(clientDir, "app.css"), "body{color:#000}\n");
  const bytes = fs.statSync(entry).size;
  const sha256 = crypto.createHash("sha256").update(fs.readFileSync(entry)).digest("hex");
  const manifest = artifactManifest(dir);
  const meta = {
    schema_version: 2,
    source_sha: SHA,
    source_tree_hash: TREE,
    source_content_hash: "e".repeat(64),
    bundle: { file: ".cloudflare/output/v1/workers/default/bundle/entry.mjs", sha256, bytes },
    artifact: manifest,
  };
  fs.writeFileSync(path.join(dir, metadataName), JSON.stringify(meta));
  try {
    const result = inspectBundle({
      treeHash: TREE,
      contentHash: "e".repeat(64),
      sha: SHA,
      distDir: dir,
    });
    assert.equal(result.sha256, sha256);
    assert.equal(result.artifact.file_count, 3);

    const privateFile = path.join(clientDir, ".dev.vars.production");
    fs.writeFileSync(privateFile, "fake");
    assert.throws(() => artifactManifest(dir), /Private environment/);
    fs.rmSync(privateFile);

    const config = path.join(dir, "config.json");
    fs.writeFileSync(config, "{}");
    assert.throws(
      () => inspectBundle({ treeHash: TREE, contentHash: "e".repeat(64), sha: SHA, distDir: dir }),
      /deployed module\/asset set does not match/,
    );
    fs.rmSync(config);

    // A changed chunk or client asset must fail even when entry.mjs is intact.
    fs.writeFileSync(path.join(serverDir, "chunk.mjs"), "export const chunk = 2;\n");
    assert.throws(
      () => inspectBundle({ treeHash: TREE, contentHash: "e".repeat(64), sha: SHA, distDir: dir }),
      /deployed module\/asset set does not match|changed after the build/,
    );
    fs.writeFileSync(path.join(serverDir, "chunk.mjs"), "export const chunk = 1;\n");
    fs.writeFileSync(path.join(clientDir, "extra.css"), "body{color:#fff}\n");
    assert.throws(
      () => inspectBundle({ treeHash: TREE, contentHash: "e".repeat(64), sha: SHA, distDir: dir }),
      /does not match|not recorded/,
    );
    fs.rmSync(path.join(clientDir, "extra.css"));

    fs.appendFileSync(entry, "// replaced\n");
    assert.throws(
      () => inspectBundle({ treeHash: TREE, contentHash: "e".repeat(64), sha: SHA, distDir: dir }),
      /bundle hash does not match/,
    );

    // Working-tree content changing after the build is rejected even when the
    // committed/index tree hash is unchanged.
    assert.throws(
      () => inspectBundle({ treeHash: TREE, contentHash: "f".repeat(64), sha: SHA, distDir: dir }),
      /working-tree content/,
    );

    fs.writeFileSync(entry, "// stale build\n");
    const staleMeta = { ...meta, source_tree_hash: "c".repeat(64) };
    fs.writeFileSync(path.join(dir, metadataName), JSON.stringify(staleMeta));
    assert.throws(
      () => inspectBundle({ treeHash: TREE, contentHash: "e".repeat(64), sha: SHA, distDir: dir }),
      /built from tree/,
    );

    fs.rmSync(path.join(dir, metadataName));
    assert.throws(
      () => inspectBundle({ treeHash: TREE, contentHash: "e".repeat(64), sha: SHA, distDir: dir }),
      /No build-meta.json/,
    );
  } finally {
    fs.rmSync(baseDir, { recursive: true, force: true });
  }
});

test("content identity hashes working bytes, not only Git index blobs", () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "foilbury-source-"));
  const source = new URL("../../scripts/lib/source-identity.mjs", import.meta.url);
  // The release helpers bind ROOT at import time. Run them in an isolated repo.
  const env = { ...process.env };
  for (const key of ["GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE"]) delete env[key];
  const hash = () =>
    execFileSync(process.execPath, [
      "--input-type=module",
      "-e",
      `import { workingTreeHash } from ${JSON.stringify(source.href)}; console.log(workingTreeHash());`,
    ], { cwd, env, encoding: "utf8" }).trim();
  try {
    execFileSync("git", ["init", "-q"], { cwd, env });
    const file = path.join(cwd, "entry.js");
    fs.writeFileSync(file, "before");
    execFileSync("git", ["add", "entry.js"], { cwd, env });
    const original = hash();
    fs.writeFileSync(file, "after");
    assert.notEqual(hash(), original);
    fs.writeFileSync(file, "before");
    assert.equal(hash(), original);
  } finally {
    fs.rmSync(cwd, { recursive: true, force: true });
  }
});

test("refuses an unreadable or versionless rollback target", () => {
  assert.throws(() => resolveRollback(null), /deployment identity/);
  assert.throws(() => resolveRollback({ id: "dep_1", versions: [] }), /sole serving Worker/);
  const current = {
    id: "dep_current",
    created_on: "2026-11-04T00:00:00.000Z",
    versions: [{ version_id: "11111111-1111-1111-1111-111111111111", percentage: 100 }],
  };
  const rollback = resolveRollback(current);
  // The deploy gate runs before upload, so the newest deployment is the
  // version currently serving production and the correct immediate rollback.
  assert.equal(rollback.version_id, "11111111-1111-1111-1111-111111111111");
  assert.match(rollback.command, /^pnpm exec cf workers deployments create --worker foilbury/);
  assert.ok(rollback.command.includes(rollback.version_id));
});
