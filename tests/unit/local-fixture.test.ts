import { spawnSync } from "node:child_process";
import { expect, it } from "vitest";

for (const script of ["backup", "test-agent"]) {
  for (const key of ["FOILBURY_URL", "FOILBURY_AGENT_TOKEN", "CF_ACCESS_CLIENT_ID", "CF_ACCESS_CLIENT_SECRET"]) {
    it(`rejects ${key} before ${script} can open a server or write`, () => {
      const result = spawnSync(process.execPath, [`scripts/${script}.mjs`], {
        env: { [key]: key === "FOILBURY_URL" ? "https://example.invalid" : "fixture-override" },
        encoding: "utf8",
        timeout: 5000,
      });
      expect(result.status).toBe(1);
      expect(result.stderr).toContain("Use local Foilbury credentials");
      expect(result.stderr).not.toContain("fixture-override");
    });
  }
}
