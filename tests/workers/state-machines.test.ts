import { beforeEach, describe, expect, it } from "vitest";
import { claimRenderJob, completeRenderJob, failRenderJob } from "../../src/server/modules/imports";
import { bootstrap, ctxFor, fixturePool, runtime } from "./helpers";

const NOW = () => new Date().toISOString();

async function job(
  tenantId: string,
  id: string,
  status: string,
  attempts = 1,
  maxAttempts = 3,
): Promise<void> {
  const now = NOW();
  await runtime.DB.prepare(
    `INSERT INTO fb_jobs
      (id, tenant_id, kind, status, payload_json, attempts, max_attempts, available_at, created_at, updated_at)
     VALUES (?, ?, 'render_card', ?, '{"variant_id":"var_test_variant","recipe_id":"rec_test"}', ?, ?, ?, ?, ?)`,
  )
    .bind(id, tenantId, status, attempts, maxAttempts, now, now, now)
    .run();
}

describe("render job state machine enforcement", () => {
  beforeEach(async () => {
    await bootstrap();
  });

  it("claims a failed retry exactly once and fences the attempt", async () => {
    const owner = await ctxFor("cabinet", "owner@foilbury.local");
    await job(owner.tenant.id, "job_retryable", "failed", 1, 3);
    const claimed = await claimRenderJob(owner, "job_retryable");
    expect(claimed?.status).toBe("running");
    const row = await runtime.DB.prepare(
      "SELECT status, attempts, locked_at FROM fb_jobs WHERE id = 'job_retryable'",
    ).first<{ status: string; attempts: number; locked_at: string | null }>();
    expect(row?.status).toBe("running");
    expect(row?.attempts).toBe(2);
    expect(row?.locked_at).toBeTruthy();

    await expect(claimRenderJob(owner, "job_retryable")).resolves.toBeNull();
  });

  it("refuses to claim beyond the retry limit", async () => {
    const owner = await ctxFor("cabinet", "owner@foilbury.local");
    await job(owner.tenant.id, "job_exhausted", "failed", 3, 3);
    await expect(claimRenderJob(owner, "job_exhausted")).rejects.toMatchObject({
      code: "job_attempts_exhausted",
    });
  });

  it("cannot fail or complete an already terminal job", async () => {
    const owner = await ctxFor("cabinet", "owner@foilbury.local");
    await job(owner.tenant.id, "job_succeeded", "succeeded", 1, 3);
    await expect(
      failRenderJob(owner, "job_succeeded", "late worker failure", 1),
    ).rejects.toMatchObject({ code: "job_not_running" });
    await expect(
      completeRenderJob(owner, "job_succeeded", new Uint8Array([1, 2, 3]), undefined, 1),
    ).rejects.toMatchObject({ code: "job_already_complete" });
    const row = await runtime.DB.prepare(
      "SELECT status, last_error FROM fb_jobs WHERE id = 'job_succeeded'",
    ).first<{ status: string; last_error: string | null }>();
    expect(row?.status).toBe("succeeded");
    expect(row?.last_error).toBeNull();
  });

  it("fences a stale attempt that lost ownership of the job", async () => {
    const owner = await ctxFor("cabinet", "owner@foilbury.local");
    await job(owner.tenant.id, "job_superseded", "running", 1, 3);
    await runtime.DB.prepare(
      "UPDATE fb_jobs SET attempts = 2, status = 'running' WHERE id = 'job_superseded'",
    ).run();
    await expect(
      failRenderJob(owner, "job_superseded", "stale worker failure", 1),
    ).rejects.toMatchObject({ code: "job_attempt_superseded" });
    const row = await runtime.DB.prepare(
      "SELECT status, attempts, last_error FROM fb_jobs WHERE id = 'job_superseded'",
    ).first<{ status: string; attempts: number; last_error: string | null }>();
    expect(row?.status).toBe("running");
    expect(row?.attempts).toBe(2);
    expect(row?.last_error).toBeNull();
  });
});

describe("render publication after an interruption", () => {
  beforeEach(async () => { await bootstrap(); });

  const bytes = Uint8Array.from(atob(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  ), c => c.charCodeAt(0));

  async function setup() {
    const owner = await ctxFor("cabinet", "owner@foilbury.local");
    const fixture = await fixturePool(owner);
    await job(owner.tenant.id, "lease", "running");
    await runtime.DB.prepare("UPDATE fb_jobs SET payload_json=?, locked_at=? WHERE id='lease'")
      .bind(JSON.stringify({ variant_id: fixture.variantId, recipe_id: fixture.recipeId }), NOW()).run();
    return { owner, fixture };
  }

  it("lets one worker recover a crashed render, never the old attempt", async () => {
    const { owner } = await setup();
    expect(await claimRenderJob(owner, "lease")).toBeNull();
    await runtime.DB.prepare("UPDATE fb_jobs SET locked_at='2020-01-01T00:00:00.000Z' WHERE id='lease'").run();
    const attempts = await Promise.all([claimRenderJob(owner, "lease"), claimRenderJob(owner, "lease")]);
    expect(attempts.filter(Boolean)).toMatchObject([{ attempts: 2 }]);
    await expect(completeRenderJob(owner, "lease", bytes, undefined, 1)).rejects.toMatchObject({ code: "job_attempt_superseded" });
    const saved = await completeRenderJob(owner, "lease", bytes, bytes, 2);
    expect(saved.back?.assetId).toBeTruthy();
    expect(await runtime.DB.prepare("SELECT asset_id FROM fb_variant_renders WHERE id='vr_test'").first("asset_id")).toBe(saved.assetId);
    expect(await runtime.DB.prepare("SELECT count(*) AS n FROM fb_outbox WHERE topic='render.completed'").first("n")).toBe(1);
    expect(await claimRenderJob(owner, "lease")).toBeNull();
  });

  it.each(["cancel", "revocation"])("prevents publication when %s wins during upload", async (change) => {
    const { owner, fixture } = await setup();
    const ctx = { ...owner, media: { async put(...args: Parameters<typeof owner.media.put>) {
      const uploaded = await owner.media.put(...args);
      if (change === "cancel") {
        await runtime.DB.prepare("UPDATE fb_jobs SET status='cancelled' WHERE id='lease'").run();
      } else {
        await runtime.DB.prepare("UPDATE fb_memberships SET status='revoked', revoked_at=? WHERE tenant_id=? AND user_id=?")
          .bind(NOW(), owner.tenant.id, owner.user!.id).run();
      }
      return uploaded;
    }} as typeof owner.media };
    await expect(completeRenderJob(ctx, "lease", bytes, undefined, 1)).rejects.toMatchObject({ code: "job_attempt_superseded" });
    expect(await runtime.DB.prepare("SELECT asset_id FROM fb_variant_renders WHERE id='vr_test'").first("asset_id")).toBe(fixture.renderAsset);
    expect(await runtime.DB.prepare("SELECT count(*) AS n FROM fb_outbox WHERE topic='render.completed'").first("n")).toBe(0);
    expect(await claimRenderJob(owner, "lease")).toBeNull();
  });
});
