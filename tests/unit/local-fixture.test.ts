import { spawnSync } from "node:child_process";
import { expect, it } from "vitest";

for (const script of ["backup", "test-agent"]) {
  for (const key of [
    "FOILBURY_URL",
    "FOILBURY_AGENT_TOKEN",
    "CF_ACCESS_CLIENT_ID",
    "CF_ACCESS_CLIENT_SECRET",
  ]) {
    it(`rejects ${key} before ${script} can open a server or write`, () => {
      const result = spawnSync(process.execPath, [`scripts/${script}.mjs`], {
        env: {
          FOILBURY_URL: "http://127.0.0.1:5173",
          [key]: key === "FOILBURY_URL" ? "https://example.invalid" : "fixture-override",
        },
        encoding: "utf8",
        timeout: 5000,
      });
      expect(result.status).toBe(1);
      expect(result.stderr).toContain(
        script === "backup"
          ? "Use local Foilbury credentials"
          : "Select a loopback fixture with an explicit port and clear credential overrides.",
      );
      expect(result.stderr).not.toContain("fixture-override");
    });
  }
}
