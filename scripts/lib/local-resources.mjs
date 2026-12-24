import { execFileSync } from "node:child_process";
import path from "node:path";
import fs from "node:fs";

// No generic option forwarding. cf defaults to remote. DB is the established
// local Miniflare identity, distinct from both the database name and cloud UUID.
function local(args, state, options = {}) {
  return execFileSync(
    path.resolve("node_modules/.bin/cf"),
    [...args, "--local", "--persist-to", path.resolve(state)],
    {
      env: {
        PATH: process.env.PATH,
        HOME: process.env.HOME,
        CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: "false",
        CLOUDFLARE_INCLUDE_PROCESS_ENV: "false",
      },
      maxBuffer: 32 * 1024 * 1024,
      ...options,
    },
  );
}

export function localRows(sql, state = ".wrangler/state") {
  const result = JSON.parse(local(["d1", "raw", "DB", "--sql", sql], state));
  if (result.length !== 1 || !result[0]?.success) throw new Error("Local D1 query failed.");
  const { columns, rows } = result[0].results;
  return rows.map((row) => {
    if (columns.length !== row.length) throw new Error("Invalid D1 result.");
    return Object.fromEntries(columns.map((key, index) => [key, row[index]]));
  });
}

function object(verb, key) {
  if (!key || key.startsWith("-") || key.split("/").some((part) => ["", ".", ".."].includes(part)))
    throw new Error("Invalid local object key.");
  return ["r2", "objects", verb, key, "--bucket-name", "foilbury-restore-media"];
}
export function restoreObject(asset, file, state) {
  local([...object("put", asset.r2_key), "--file", file, "--content-type", asset.mime], state);
}
export function readObject(asset, file, state) {
  const fd = fs.openSync(file, "wx", 0o600);
  try {
    local(object("get", asset.r2_key), state, { stdio: ["ignore", fd, "pipe"] });
  } finally {
    fs.closeSync(fd);
  }
}
