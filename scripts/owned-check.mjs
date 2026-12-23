import { execFileSync, fork, spawn } from "node:child_process";
import fs from "node:fs";
import { join } from "node:path";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
import { inventory, storage, groupExists, identity } from "./lib/check-storage.mjs";

// The supervisor owns the process group and receipts. Checks retain their
// existing arguments and inherit the run's private temporary directory.
function steps(task, args) {
  if (!/^test-[a-z0-9-]+$/.test(task) || !fs.existsSync("scripts/" + task + ".mjs"))
    throw new Error("Unknown check");
  return [[process.execPath, "scripts/" + task + ".mjs", ...args]];
}

// Keep one group leader alive across build and test. Wait for the parent to
// record its group before creating any fixtures, processes or browsers.
async function worker() {
  // This worker leads its own detached group. If the supervisor disappears,
  // stop descendants while the group identity is still unambiguous.
  let stopping = false;
  const stop = () => {
    if (stopping) return;
    stopping = true;
    if (groupExists(process.pid)) process.kill(-process.pid, "SIGTERM");
    setTimeout(() => {
      if (groupExists(process.pid)) process.kill(-process.pid, "SIGKILL");
    }, 900);
  };
  process.on("disconnect", stop);
  process.on("SIGTERM", stop);
  const [{ task, args }] = await once(process, "message");
  for (const [cmd, ...argv] of steps(task, args)) {
    if (stopping) return 1;
    const child = spawn(cmd, argv, {
      stdio: "inherit",
    });
    const [code] = await once(child, "exit");
    if (stopping) await delay(1100);
    if (code !== 0) return code ?? 1;
  }
  return 0;
}

export async function run(
  store,
  task,
  args,
  outside,
  { entry = import.meta.filename, timeout = 120000 } = {},
) {
  if (!/^test-[a-z0-9-]+$/.test(task)) throw new Error("Unknown test");
  const revision = execFileSync("git", ["rev-parse", "HEAD"], {
    encoding: "utf8",
  }).trim();
  const dirty = Boolean(
    execFileSync("git", ["status", "--porcelain"], { encoding: "utf8" }).trim(),
  );
  const row = store.begin(task, outside, revision);
  const started = Date.now();
  let peak = 0,
    child,
    timer,
    stopReason,
    groupStart,
    code = 1;
  const counts = [];
  const cancel = (reason) => {
    if (stopReason) return;
    stopReason = reason;
    if (row.pgid && groupStart && identity(row.pgid) === groupStart && groupExists(row.pgid))
      process.kill(-row.pgid, "SIGTERM");
  };
  const interrupt = () => cancel("interrupted");
  const signals = ["SIGTERM", "SIGINT", "SIGHUP"];
  for (const signal of signals) process.on(signal, interrupt);
  try {
    fs.symlinkSync(join(process.cwd(), "node_modules"), join(row.path, "node_modules"), "dir");
    child = fork(entry, ["--child"], {
      detached: true,
      execArgv: [],
      stdio: ["ignore", "pipe", "pipe", "ipc"],
      env: {
        ...process.env,
        TMPDIR: row.path,
        TEMP: row.path,
        TMP: row.path,
        FOILBURY_CHECK_DIR: row.path,
        PLAYWRIGHT_HTML_OPEN: "never",
        BROWSER: "none",
      },
    });
    const exited = once(child, "exit");
    try {
      groupStart = identity(child.pid);
      store.attach(row, child.pid);
    } catch (error) {
      child.disconnect();
      await exited;
      throw error;
    }
    for (const [stream, output] of [
      [child.stdout, process.stdout],
      [child.stderr, process.stderr],
    ]) {
      stream.pipe(output, { end: false });
      stream.on("data", (bytes) => {
        const clean = bytes.toString().replace(/\x1b\[[\d;]*m/g, "");
        for (const match of clean.matchAll(
          /^(?:# pass (\d+)$|ℹ pass (\d+)$|\s*Tests\s+(\d+) passed)/gm,
        )) {
          if (counts.length < 32) counts.push(Number(match[1] ?? match[2] ?? match[3]));
        }
      });
    }
    child.send({ task, args });
    let stopAt;
    timer = setInterval(() => {
      if (stopReason) {
        stopAt ??= Date.now();
        if (
          Date.now() - stopAt > 1000 &&
          groupStart &&
          identity(row.pgid) === groupStart &&
          groupExists(row.pgid)
        )
          process.kill(-row.pgid, "SIGKILL");
        return;
      }
      if (Date.now() - started > timeout) return cancel("timeout");
      try {
        peak = Math.max(peak, store.size(row));
        if (peak > row.reserved) cancel("capacity");
      } catch {
        cancel("inspection");
      }
    }, 250);
    const [status] = await exited;
    code = status ?? 1;
    peak = Math.max(peak, store.size(row));
    if (peak > row.reserved) stopReason ??= "capacity";
  } finally {
    clearInterval(timer);
    try {
      if (row.pgid && groupExists(row.pgid)) {
        // macOS may briefly report EPERM for a group of reaped zombies.
        // After leader exit never signal a numeric group of unknown identity.
        for (let i = 0; i < 30 && groupExists(row.pgid); i++) {
          await delay(50);
        }
      }
      const result = stopReason ?? (code === 0 ? "passed" : "failed");
      store.finish(row, result, {
        elapsedMs: Date.now() - started,
        peak,
        code,
        counts,
        dirty,
        node: process.version,
      });
      store.inspect(outside, true);
      if (stopReason) console.error("Check stopped:", stopReason);
    } finally {
      for (const signal of signals) process.off(signal, interrupt);
    }
  }
  return stopReason ? 1 : code;
}

if (import.meta.main) {
  const [task, ...args] = process.argv.slice(2);
  if (task === "--child" && process.send) process.exit(await worker());
  const outside = inventory();
  const store = storage();
  try {
    if (["inspect", "apply", "status"].includes(task)) {
      const report = store.inspect(outside, task === "apply");
      console.log(JSON.stringify(report, null, 2));
      if (task === "status" && (report.errors.length || report.actions.length))
        process.exitCode = 1;
    } else {
      process.exitCode = await run(store, task, args, outside);
    }
  } finally {
    store.close();
  }
}
