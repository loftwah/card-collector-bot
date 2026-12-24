import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import assert from "node:assert/strict";
import { meetsWorkspaceRange } from "../../scripts/lib/doctor-toolchain.mjs";

test("the doctor honours the exact patch floor and next-major ceiling", () => {
  const node = ">=22.23.4 <23";
  for (const version of ["22.23.4", "22.24.0"]) assert.ok(meetsWorkspaceRange(version, node));
  for (const version of ["22.22.9", "22.23.3", "22.23.4-rc.1", "24.22.0", ""]) {
    assert.equal(meetsWorkspaceRange(version, node), false);
  }
  assert.equal(meetsWorkspaceRange("10.0.0", ">=10.34.4 <11"), false);
  assert.equal(meetsWorkspaceRange("10.34.4", ">=10.34.4 <11"), true);
  assert.equal(meetsWorkspaceRange("10.34.4", "latest"), false);
});

test("both doctor modes reject a missing lockfile with otherwise working tools", {
  skip: process.platform === "win32",
}, (t) => {
  const cwd = mkdtempSync(join(tmpdir(), "foilbury-check-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const bin = join(cwd, "node_modules/.bin");
  mkdirSync(bin, { recursive: true });
  writeFileSync(join(cwd, "package.json"), JSON.stringify({
    engines: { node: ">=22.0.0 <99", pnpm: ">=10.34.4 <11" },
    devDependencies: { cf: "1.4.0", wrangler: "4.156.1" },
  }));
  writeFileSync(join(cwd, ".gitignore"), "");
  writeFileSync(join(cwd, ".dev.vars"), "FOILBURY_LOCAL_MODE=true\n", { mode: 0o600 });
  writeFileSync(join(bin, "pnpm"), "#!/bin/sh\necho 10.34.4\n", { mode: 0o700 });
  writeFileSync(join(bin, "cf"),`#!/bin/sh
if [ "$1" = --version ]; then echo 1.4.0; else echo '[{"success":true,"results":{"columns":["count","value"],"rows":[[1,1]]}}]'; fi
`, { mode: 0o700 });
  writeFileSync(join(bin, "wrangler"), `#!/bin/sh
if [ "$1" = --version ]; then echo 4.156.1; else echo '[{"results":[{"count":1,"value":1}]}]'; fi
`, { mode: 0o700 });
  for (const expected of [1, 0]) {
    if (!expected) writeFileSync(join(cwd, "pnpm-lock.yaml"), "");
    for (const flags of [[], ["--toolchain-only"]]) {
      const run = spawnSync(process.execPath, [resolve("scripts/doctor.mjs"), "--json", ...flags], {
        cwd, encoding: "utf8", timeout: 5000,
        env: { PATH: bin + delimiter + process.env.PATH, FOILBURY_URL: "invalid" },
      });
      assert.equal(run.status, expected, run.stderr);
      const { checks } = JSON.parse(run.stdout);
      assert.equal(checks.missing.some((item) => item.name === "Lockfile"), Boolean(expected));
      if (flags.length) assert.deepEqual(checks.missing.map((item) => item.name), expected ? ["Lockfile"] : []);
    }
  }
});
