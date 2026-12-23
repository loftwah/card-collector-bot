import { beforeEach, describe, expect, it, vi } from "vitest";
import { bootstrap, ctxFor } from "./helpers";
import { pruneRateLimits, requestMagicLink } from "../../src/server/modules/magic-links";
import * as mail from "../../src/server/email";
import { apiErrorResponse } from "../../src/server/http";
import { isWorkerSubrequest, trustedClientKey, type RuntimeConfig } from "../../src/server/context";
import { newId } from "../../src/server/ids";

async function clientKeyFor(address: string, config: RuntimeConfig): Promise<string> {
  return trustedClientKey(new Request("https://foilbury.example/api/v1/auth/magic-link", { method: "POST", headers: { "cf-connecting-ip": address } }), config);
}

describe("auth abuse limits use a trusted bounded client identity", () => {
  beforeEach(async () => {
    await bootstrap();
  });

  it("does not derive the client bucket from the per-request correlation ID", async () => {
    const base = await ctxFor("cabinet", "owner@foilbury.local");
    const client = await ctxFor("cabinet", "owner@foilbury.local");
    for (let index = 0; index < 20; index++) {
      await requestMagicLink(
        { ...client, requestId: newId("ray"), clientKey: "client-a" },
        { email: `shared-${index}@example.com`, purpose: "signin" },
      );
    }
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      for (let index = 0; index < 2; index++) {
        const response = await requestMagicLink(
          { ...client, requestId: newId("ray"), clientKey: "client-a" },
          { email: `extra-${index}@example.com`, purpose: "signin" },
        ).then(() => { throw new Error("Expected rejection"); }, (e) => apiErrorResponse(e, "fixture"));
        expect(response.status).toBe(429);
        const seconds = Number(response.headers.get("retry-after"));
        expect(seconds).toBeGreaterThan(0);
        expect(seconds).toBeLessThanOrEqual(900);
        expect(await response.json()).toMatchObject({ error: { details: { retry_after_seconds: seconds } } });
      }
      expect(warn.mock.calls).toEqual([[{ event: "magic_link_limited", scope: "client" }]]);
    } finally { warn.mockRestore(); }
    expect(await base.db.prepare("SELECT COUNT(*) FROM fb_rate_limits WHERE key LIKE 'magic:email:%'").first("COUNT(*)")).toBe(20);
    // A different trusted client still has usable recovery capacity.
    await expect(
      requestMagicLink({ ...base, clientKey: "client-b" }, { email: "fresh-client@example.com", purpose: "signin" }),
    ).resolves.toMatchObject({ ok: true });
  });

  it("keeps the per-email limit independent of the client bucket", async () => {
    const ctx = await ctxFor("cabinet", "owner@foilbury.local");
    for (let index = 0; index < 5; index += 1) {
      await requestMagicLink({ ...ctx, clientKey: `client-${index}` }, { email: "same-address@example.com", purpose: "signin" });
    }
    await expect(
      requestMagicLink({ ...ctx, clientKey: "another-client" }, { email: "same-address@example.com", purpose: "signin" }),
    ).rejects.toMatchObject({ code: "rate_limited" });
  });

  it("trusts only the edge address, not arbitrary forwarding headers", async () => {
    const base = await ctxFor("cabinet", "owner@foilbury.local");
    const production: RuntimeConfig = {
      ...base.config,
      environment: "production",
      sessionSecret: "a".repeat(32),
    };
    const one = new Request("https://foilbury.example/api/v1/auth/magic-link", {
      headers: { "cf-connecting-ip": "203.0.113.9", "x-forwarded-for": "198.51.100.1", "cf-ray": "ray-one" },
    });
    const two = new Request("https://foilbury.example/api/v1/auth/magic-link", {
      headers: { "cf-connecting-ip": "203.0.113.9", "x-forwarded-for": "192.0.2.44", "cf-ray": "ray-two" },
    });
    const other = new Request("https://foilbury.example/api/v1/auth/magic-link", {
      headers: { "cf-connecting-ip": "198.51.100.7", "cf-ray": "ray-three" },
    });
    const [keyOne, keyTwo, keyOther] = await Promise.all([
      trustedClientKey(one, production),
      trustedClientKey(two, production),
      trustedClientKey(other, production),
    ]);
    expect(keyOne).toBe(keyTwo);
    expect(keyOther).not.toBe(keyOne);
    expect(keyOne).not.toContain("203.0.113.9");

    const stored = await base.db.prepare("SELECT key FROM fb_rate_limits").all<{ key: string }>();
    for (const row of stored.results ?? []) expect(row.key).not.toContain("203.0.113.9");
  });

  it("bounds concurrent attempts and prunes expired buckets", async () => {
    const ctx = await ctxFor("cabinet", "owner@foilbury.local");
    const attempts = await Promise.allSettled(
      Array.from({ length: 25 }, (_, index) =>
        requestMagicLink({ ...ctx, clientKey: "concurrent-client", requestId: `ray-${index}` }, { email: `burst-${index}@example.com`, purpose: "signin" }),
      ),
    );
    const allowed = attempts.filter((item) => item.status === "fulfilled").length;
    const limited = attempts.filter((item) => item.status === "rejected" && (item.reason as { code?: string }).code === "rate_limited").length;
    expect(allowed).toBe(20);
    expect(limited).toBe(5);
    await ctx.db.prepare("INSERT OR REPLACE INTO fb_rate_limits (key, window_start, count) VALUES ('expired:bucket', ?, 99)").bind(Math.floor(Date.now() / 1000) - 90000).run();
    await pruneRateLimits(ctx.db);
    const old = await ctx.db.prepare("SELECT key FROM fb_rate_limits WHERE key = 'expired:bucket'").first();
    expect(old).toBeNull();
  });

  it("keeps a shared Worker ceiling in addition to the normal client limit", async () => {
    const base = await ctxFor("cabinet", "owner@foilbury.local");
    const request = new Request("https://foilbury.example/api/v1/auth/magic-link", {
      headers: { "cf-worker": "fixture.test", "cf-connecting-ip": "2001:db8::5" },
    });
    const config: RuntimeConfig = { ...base.config, environment: "test" };
    const ctx = { ...base, config, clientKey: await trustedClientKey(request, config), workerSubrequest: isWorkerSubrequest(request, config) };
    expect(ctx.workerSubrequest).toBe(true);
    const input = { email: "fixture@example.com", purpose: "signin" as const };
    await requestMagicLink(ctx, input);
    const count = (key: string) => ctx.db.prepare("SELECT count FROM fb_rate_limits WHERE key = ?").bind(key).first("count");
    expect(await count(`magic:client:${ctx.clientKey}`)).toBe(1);
    expect(await count("magic:workers")).toBe(1);
    await ctx.db.prepare("UPDATE fb_rate_limits SET count = 20 WHERE key = 'magic:workers'").run();
    await expect(requestMagicLink({ ...ctx, clientKey: "another" }, input)).rejects.toMatchObject({ status: 429 });
    await ctx.db.prepare("UPDATE fb_rate_limits SET window_start = window_start - 900 WHERE key = 'magic:workers'").run();
    await expect(requestMagicLink(ctx, input)).resolves.toMatchObject({ ok: true });
    expect(await count("magic:workers")).toBe(1);
  });

  it("retires failed links, permits a manual retry and stops at the service ceiling", async () => {
    const base = await ctxFor("cabinet", "owner@foilbury.local");
    const config: RuntimeConfig = { ...base.config, environment: "production", previewUserIds: [base.user!.id],
      providers: { ...base.config.providers, resend: true } };
    const ctx = { ...base, config };
    const input = { email: "owner@foilbury.local", purpose: "signin" as const };
    const send = vi.spyOn(mail, "sendEmail").mockResolvedValue({ ok: true }).mockResolvedValueOnce({ ok: false, error: "private fixture" });
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      await expect(requestMagicLink(ctx, input)).rejects.toMatchObject({ status: 503, code: "email_delivery_failed" });
      expect(send).toHaveBeenCalledTimes(1);
      expect(await ctx.db.prepare("SELECT used_at FROM fb_magic_links WHERE request_id = ?").bind(ctx.requestId).first("used_at")).toBeTruthy();
      await expect(requestMagicLink({ ...ctx, requestId: newId("ray") }, input)).resolves.toEqual({ ok: true });
      expect(send.mock.calls[0]![1].idempotencyKey).not.toBe(send.mock.calls[1]![1].idempotencyKey);
      await ctx.db.prepare("UPDATE fb_rate_limits SET count = 120 WHERE key = 'magic:service'").run();
      await expect(requestMagicLink(ctx, input)).rejects.toMatchObject({ status: 429 });
      expect(send).toHaveBeenCalledTimes(2);
      expect(warn.mock.calls).toEqual([[{ event: "magic_link_delivery_failed" }], [{ event: "magic_link_limited", scope: "service" }]]);
    } finally { send.mockRestore(); warn.mockRestore(); }
  });

  it("keeps local test traffic in one explicit local bucket regardless of spoofed headers", async () => {
    const base = await ctxFor("cabinet", "owner@foilbury.local");
    const local: RuntimeConfig = { ...base.config, environment: "local", sessionSecret: "b".repeat(32) };
    const first = await trustedClientKey(
      new Request("http://localhost:5173/api/v1/auth/magic-link", { headers: { "cf-connecting-ip": "1.1.1.1" } }),
      local,
    );
    const second = await trustedClientKey(
      new Request("http://localhost:5173/api/v1/auth/magic-link", { headers: { "cf-connecting-ip": "2.2.2.2" } }),
      local,
    );
    expect(first).toBe(second);
    expect(first).toBe(await clientKeyFor("3.3.3.3", local));
  });
});
