import assert from "node:assert/strict";
import fs from "node:fs";
import { execFileSync, spawn } from "node:child_process";
import { join, dirname } from "node:path";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";
import { checkCabinet } from "./cabinet-proof.mjs";

// Start from tracked application files. Never copy the operator's state,
// credentials, local card library, local Worker bindings or local agent tokens.
export async function localStack({ browser = false } = {}) {
  const base = process.env.FOILBURY_CHECK_DIR;
  assert(base && base === process.env.TMPDIR, "Use the owned test command");
  const dir = join(base, "fixture");
  fs.mkdirSync(dir, { mode: 0o700 });
  const files = execFileSync(
    "git",
    [
      "ls-files",
      "-z",
      "--",
      "src",
      "public",
      "migrations",
      "astro.config.mjs",
      "tsconfig.json",
      "package.json",
      "wrangler.jsonc",
      "cloudflare.config.ts",
      "scripts/lib/local.mjs",
    ],
    { encoding: "utf8" },
  );
  for (const name of files.split("\0").filter(Boolean)) {
    if (fs.realpathSync(name) !== join(process.cwd(), name) || !fs.lstatSync(name).isFile())
      throw new Error("Refusing a linked fixture input");
    fs.mkdirSync(dirname(join(dir, name)), { recursive: true });
    fs.copyFileSync(name, join(dir, name));
  }
  const root = process.cwd();
  fs.symlinkSync(join(root, "node_modules"), join(dir, "node_modules"), "dir");
  // Deliberately do not inherit remote credentials. Fixture keys are created
  // inside the scratch checkout by the same helper as setup:local.
  const env = {
    PATH: process.env.PATH,
    HOME: dir,
    TMPDIR: base,
    LANG: process.env.LANG,
    ASTRO_TELEMETRY_DISABLED: "1",
    WRANGLER_SEND_METRICS: "false",
    CLOUDFLARE_INCLUDE_PROCESS_ENV: "false",
    CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: "false",
    NO_COLOR: "1",
  };
  process.chdir(dir);
  const { ensureDevVars, waitForServer } = await import(
    pathToFileURL(join(dir, "scripts/lib/local.mjs"))
  );
  const vars = ensureDevVars();
  const run = async (cmd, args, options = {}) => {
    const child = spawn(cmd, args, { env, stdio: ["ignore", "ignore", "inherit"], ...options });
    const [code] = await once(child, "exit");
    assert.equal(code, 0, "Fixture step failed");
  };
  await run("node_modules/.bin/wrangler", ["d1", "migrations", "apply", "DB", "--local"]);
  let server, exited;
  async function stop() {
    if (!server || server.exitCode !== null || server.signalCode !== null) return;
    server.kill("SIGTERM");
    const escalation = setTimeout(() => server.kill("SIGKILL"), 3500);
    try {
      await exited;
    } finally {
      clearTimeout(escalation);
    }
  }
  async function start() {
    server = spawn("node_modules/.bin/astro", ["dev", "--host", "127.0.0.1", "--port", "0"], {
      env,
      stdio: ["ignore", "pipe", "inherit"],
    });
    exited = once(server, "exit");
    let output = "";
    server.stdout.on("data", (b) => {
      output = (output + b.toString()).slice(-8192);
    });
    for (let n = 0; n < 400; n++) {
      const match = output
        .replace(/\x1b\[[\d;]*m/g, "")
        .match(/Local\s+http:\/\/127\.0\.0\.1:(\d+)/);
      if (match && Number(match[1]) > 0) {
        const url = "http://127.0.0.1:" + match[1];
        console.error("Owned preview", url, "pid", server.pid);
        assert(await waitForServer(url + "/api/v1/status", 20000));
        return url;
      }
      if (server.exitCode !== null || server.signalCode !== null) break;
      await delay(100);
    }
    throw new Error("No loopback preview from the fixture server");
  }
  try {
    let url = await start();
    const response = await fetch(url + "/api/v1/bootstrap", {
      method: "POST",
      redirect: "error",
      headers: {
        "content-type": "application/json",
        "x-foilbury-bootstrap": vars.get("FOILBURY_BOOTSTRAP_TOKEN"),
      },
      body: "{}",
    });
    assert.equal(response.status, 201, "Local bootstrap failed");
    const { agents } = await response.json();
    const snapshot = async () => {
      const result = [];
      for (const email of ["owner@foilbury.local", "player@foilbury.local"]) {
        const token = agents.find((a) => a.represented === email).token;
        const get = async (endpoint) => {
          const r = await fetch(url + "/api/v1/" + endpoint, {
            headers: { authorization: "Bearer " + token },
            redirect: "error",
          });
          assert(r.ok, endpoint + " returned " + r.status);
          return r.json();
        };
        const [me, wallet, inventory, sets] = await Promise.all(
          ["me", "wallet", "inventory", "sets"].map(get),
        );
        assert.equal(me.user.email, email);
        result.push({
          email,
          balance: wallet.balance,
          ids: inventory.items.map((item) => item.id).sort(),
          ledger: wallet.ledger.length,
          sets: sets.items.map((set) => [
            set.slug,
            set.version,
            set.progress?.owned ?? 0,
            set.progress?.claimed ?? false,
          ]),
        });
      }
      return result;
    };
    const before = await snapshot();
    assert(
      before.some((account) => account.balance > 0 && account.ledger > 0),
      "Missing local starter grant",
    );
    await stop();
    url = await start();
    const after = await snapshot();
    assert.deepEqual(after, before);
    const report = {
      ok: true,
      restarted: true,
      checkedAt: new Date().toISOString(),
      before,
      after,
    };
    if (process.argv.includes("--json")) console.log(JSON.stringify(report));
    else
      console.log(
        "PASS isolated owner and player balances, inventory, ledger and set progress after restart",
      );
    if (browser) {
      const client = await chromium.launch({ headless: true, args: ["--mute-audio"] });
      try {
        await checkCabinet(client, url);
      } finally {
        await client.close();
      }
    }
    return report;
  } finally {
    await stop();
    process.chdir(root);
  }
}
