import { hasPreviewAccess, PREVIEW_ACCESS_REQUIRED } from "../config";
import type { D1Database } from "@cloudflare/workers-types";
import { ApiError, checkRateLimit, requireRecentStrongAuth, requireUser, type Ctx, type CurrentUser } from "../context";
import { first, nowIso } from "../db";
import { newId, sha256Hex, token } from "../ids";
import { magicLinkEmail, sendEmail } from "../email";
import { addPlayerMembershipIfAbsent, createEmailUser, createSession, findUserByEmail, markEmailVerified } from "./identity";
import { ensureWallet } from "./identity";

const TTL_MINUTES = 15;

export interface MagicLinkRequestResult {
  ok: true;
  /** Local/test only. Never returned by the production API. */
  devToken?: string;
}

function safeRedirect(value: string | null | undefined): string {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/play";
}

export async function requestMagicLink(
  ctx: Ctx,
  input: { email: string; purpose: "signin" | "verify_email" | "link_email"; redirectPath?: string | null; userId?: string | null },
): Promise<MagicLinkRequestResult> {
  const email = input.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ApiError(422, "email_invalid", "Enter a valid email address.");
  // Layered abuse limits. The per-address and service ceilings bound delivery
  // and cost; the per-client bucket comes from a trusted, privacy-preserving
  // network identity, never from the request correlation ID.
  // An intermediary can only add a restriction. Always charge the normal
  // client bucket too. Check these before allocating another address row.
  if (ctx.workerSubrequest) await checkRateLimit(ctx.db, "magic:workers", 20, 900);
  await checkRateLimit(ctx.db, `magic:client:${ctx.clientKey}`, 20, 900);
  await checkRateLimit(ctx.db, `magic:email:${await sha256Hex(email)}`, 5, 900);

  const account = await findUserByEmail(ctx.db, email);
  // Synthetic game actors have no mailbox and no human sign-in path.
  if (account?.disabled_at || account?.is_synthetic) return { ok: true };
  // Use the same response for eligible and ineligible addresses.
  if (input.purpose === "signin" && (
    !hasPreviewAccess(ctx.config, account?.id) ||
    (ctx.config.previewUserIds && email.endsWith(".invalid"))
  )) return { ok: true };
  await checkRateLimit(ctx.db, "magic:service", 120, 900);

  const raw = token("fbm");
  const id = newId("ml");
  const now = nowIso();
  const expiresAt = new Date(Date.now() + TTL_MINUTES * 60_000).toISOString();
  await ctx.db
    .prepare(
      `INSERT INTO fb_magic_links
        (id, user_id, email, purpose, token_hash, redirect_path, created_at, expires_at, request_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      id,
      input.purpose === "signin" ? account?.id ?? null : input.userId ?? account?.id ?? null,
      email,
      input.purpose,
      await sha256Hex(raw),
      safeRedirect(input.redirectPath),
      now,
      expiresAt,
      ctx.requestId,
    )
    .run();

  const link = `${ctx.config.publicOrigin}/auth/email/verify?token=${encodeURIComponent(raw)}`;
  const mail = magicLinkEmail({
    displayName: account?.display_name ?? email.split("@")[0] ?? "Collector",
    link,
    expiresMinutes: TTL_MINUTES,
    purpose: input.purpose,
  });
  const delivered = await sendEmail(ctx.config, {
    to: email,
    subject: mail.subject,
    html: mail.html,
    text: mail.text,
    idempotencyKey: `magic-${id}`,
  });
  if (!delivered.ok && ctx.config.providers.resend && ctx.config.environment === "production") {
    await ctx.db
      .prepare("UPDATE fb_magic_links SET used_at = ? WHERE id = ?")
      .bind(nowIso(), id)
      .run()
      .catch(() => undefined);
    console.warn({ event: "magic_link_delivery_failed" });
    throw new ApiError(503, "email_delivery_failed", "The sign-in email could not be sent. Try again shortly.");
  }
  await ctx.db
    .prepare(
      `INSERT INTO fb_audit_events
        (id, tenant_id, actor_type, actor_id, represented_user_id, action, object_type, object_id, metadata_json, request_id, created_at)
       VALUES (?, ?, 'system', 'magic-link', ?, 'auth.magic_link.requested', 'email', ?, ?, ?, ?)`,
    )
    .bind(
      newId("aud"),
      ctx.tenant.id,
      account?.id ?? null,
      await sha256Hex(email),
      JSON.stringify({ purpose: input.purpose, delivered: delivered.ok, provider: delivered.ok ? "resend" : "local_outbox" }),
      ctx.requestId,
      now,
    )
    .run()
    .catch(() => undefined);

  return {
    ok: true,
    ...(ctx.config.environment === "local" || ctx.config.environment === "test" ? { devToken: raw } : {}),
  };
}

export async function findMagicLink(ctx: Ctx, rawToken: string) {
  const tokenHash = await sha256Hex(rawToken);
  return first<{
    id: string;
    user_id: string | null;
    email: string;
    purpose: "signin" | "verify_email" | "link_email";
    redirect_path: string | null;
    expires_at: string;
    used_at: string | null;
  }>(
    ctx.db,
    `SELECT id, user_id, email, purpose, redirect_path, expires_at, used_at
       FROM fb_magic_links WHERE token_hash = ?`,
    tokenHash,
  );
}

/**
 * Confirm a signed-in account's new email from a one-use link.
 *
 * The link proves control of the new mailbox. The current strong session proves
 * the person changing the account, and a matching row.user_id prevents a link
 * from being used against another account. We never merge accounts by matching
 * an email string.
 */
export async function confirmEmailChange(ctx: Ctx, rawToken: string): Promise<{ email: string }> {
  const user = requireUser(ctx);
  requireRecentStrongAuth(ctx, 30);
  const tokenHash = await sha256Hex(rawToken);
  const row = await first<{
    id: string;
    user_id: string | null;
    email: string;
    purpose: "signin" | "verify_email" | "link_email";
    expires_at: string;
    used_at: string | null;
  }>(
    ctx.db,
    "SELECT id, user_id, email, purpose, expires_at, used_at FROM fb_magic_links WHERE token_hash = ?",
    tokenHash,
  );
  if (!row || row.used_at || new Date(row.expires_at) <= new Date()) {
    throw new ApiError(401, "email_link_invalid", "This email confirmation link is invalid or has expired. Request a new one.");
  }
  if (row.purpose !== "link_email" || !row.user_id || row.user_id !== user.id) {
    throw new ApiError(403, "email_link_mismatch", "This email link was not issued for the signed-in account.");
  }
  const existing = await findUserByEmail(ctx.db, row.email);
  if (existing && existing.id !== user.id) {
    throw new ApiError(409, "email_in_use", "That email is already attached to another Foilbury account. Nothing was changed.");
  }
  const now = nowIso();
  const consumed = await ctx.db
    .prepare("UPDATE fb_magic_links SET used_at = ? WHERE id = ? AND used_at IS NULL AND expires_at > ?")
    .bind(now, row.id, now)
    .run();
  if ((consumed.meta?.changes ?? 0) !== 1) {
    throw new ApiError(401, "email_link_invalid", "This email confirmation link has already been used.");
  }
  await ctx.db.batch([
    ctx.db.prepare("UPDATE fb_users SET email = ?, email_verified_at = ? WHERE id = ? AND disabled_at IS NULL").bind(row.email, now, user.id),
    ctx.db
      .prepare(
        `INSERT INTO fb_audit_events
          (id, tenant_id, actor_type, actor_id, represented_user_id, action, object_type, object_id, metadata_json, request_id, created_at)
         VALUES (?, ?, 'user', ?, ?, 'identity.email.verified', 'user', ?, ?, ?, ?)`,
      )
      .bind(newId("aud"), ctx.tenant.id, user.id, user.id, user.id, JSON.stringify({ previous_email: user.email }), ctx.requestId, now),
  ]);
  return { email: row.email };
}

export async function redeemMagicLink(
  ctx: Ctx,
  rawToken: string,
  options?: { userAgent?: string | null; ipHash?: string | null },
): Promise<{ token: string; csrf: string; expiresAt: string; redirectPath: string; user: { id: string; email: string; displayName: string } }> {
  const tokenHash = await sha256Hex(rawToken);
  const now = nowIso();
  const row = await first<{
    id: string;
    user_id: string | null;
    email: string;
    purpose: "signin" | "verify_email" | "link_email";
    redirect_path: string | null;
    expires_at: string;
    used_at: string | null;
  }>(
    ctx.db,
    `SELECT id, user_id, email, purpose, redirect_path, expires_at, used_at
       FROM fb_magic_links WHERE token_hash = ?`,
    tokenHash,
  );
  if (!row || row.used_at || new Date(row.expires_at) <= new Date()) {
    throw new ApiError(401, "magic_link_invalid", "This sign-in link is invalid or has expired. Request a new one.");
  }
  const consumed = await ctx.db
    .prepare("UPDATE fb_magic_links SET used_at = ? WHERE id = ? AND used_at IS NULL AND expires_at > ?")
    .bind(now, row.id, now)
    .run();
  if ((consumed.meta?.changes ?? 0) !== 1) {
    throw new ApiError(401, "magic_link_invalid", "This sign-in link has already been used. Request a new one.");
  }

  const account = await findUserByEmail(ctx.db, row.email);
  if (account?.disabled_at) throw new ApiError(403, "account_disabled", "This account is disabled.");
  if (account?.is_synthetic) throw new ApiError(403, "account_disabled", "Synthetic collectors cannot sign in.");
  if (!hasPreviewAccess(ctx.config, account?.id) ||
      (ctx.config.previewUserIds && row.user_id !== account?.id)) {
    throw new ApiError(403, "preview_access_required", PREVIEW_ACCESS_REQUIRED);
  }
  const user = account
    ? { id: account.id, email: account.email, displayName: account.display_name }
    : await createEmailUser(ctx.db, { email: row.email });
  await markEmailVerified(ctx.db, user.id);

  // Authentication is not admission. Read the membership in EVERY state before
  // deciding anything: an inactive row means a human administrator changed the
  // relationship, so a new email token must never recreate it as active.
  const membership = await first<{ status: string; revoked_at: string | null }>(
    ctx.db,
    "SELECT status, revoked_at FROM fb_memberships WHERE user_id = ? AND tenant_id = ?",
    user.id,
    ctx.tenant.id,
  );
  if (membership && (membership.status !== "active" || membership.revoked_at)) {
    throw new ApiError(
      403,
      "membership_inactive",
      membership.status === "invited"
        ? "This album invitation has not been accepted by an administrator."
        : "This album membership is suspended or revoked. Ask an administrator to restore it deliberately.",
    );
  }
  if (!membership) {
    if (ctx.config.previewUserIds) {
      throw new ApiError(403, "preview_access_required", PREVIEW_ACCESS_REQUIRED);
    }
    // Open local/test fixtures can create their initial membership.
    await addPlayerMembershipIfAbsent(ctx.db, ctx.tenant.id, user.id, now);
  }

  const sessionUser: CurrentUser = {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    role: "player",
    platformAdmin: false,
    emailVerified: true,
    capabilities: [],
  };
  const role = await first<{ role: "owner" | "editor" | "economy_admin" | "player"; capabilities_json: string; platform_admin: number }>(
    ctx.db,
    `SELECT m.role, m.capabilities_json, u.platform_admin
       FROM fb_memberships m JOIN fb_users u ON u.id = m.user_id
      WHERE m.user_id = ? AND m.tenant_id = ? AND m.status = 'active' AND m.revoked_at IS NULL AND u.disabled_at IS NULL AND u.is_synthetic = 0`,
    user.id,
    ctx.tenant.id,
  );
  if (!role) throw new ApiError(403, "membership_inactive", "This album membership is not active. Ask an administrator for access.");
  await ensureWallet(ctx.db, ctx.tenant.id, user.id);
  if (role) {
    sessionUser.role = role.role;
    sessionUser.platformAdmin = Boolean(role.platform_admin);
    try {
      const capabilities = JSON.parse(role.capabilities_json) as unknown;
      if (Array.isArray(capabilities)) sessionUser.capabilities = capabilities.filter((item): item is string => typeof item === "string");
    } catch {
      sessionUser.capabilities = [];
    }
  }
  const session = await createSession(ctx.db, ctx.tenant, sessionUser, {
    authMethod: "magic_link",
    assurance: "email",
    requireActiveMembership: true,
    userAgent: options?.userAgent,
    ipHash: options?.ipHash,
  });
  await ctx.db
    .prepare(
      `INSERT INTO fb_audit_events
        (id, tenant_id, actor_type, actor_id, represented_user_id, action, object_type, object_id, metadata_json, request_id, created_at)
       VALUES (?, ?, 'user', ?, ?, 'auth.magic_link.redeemed', 'user', ?, ?, ?, ?)`,
    )
    .bind(
      newId("aud"),
      ctx.tenant.id,
      user.id,
      user.id,
      user.id,
      JSON.stringify({ purpose: row.purpose }),
      ctx.requestId,
      now,
    )
    .run()
    .catch(() => undefined);
  return {
    token: session.token,
    csrf: session.csrf,
    expiresAt: session.expiresAt,
    redirectPath: safeRedirect(row.redirect_path),
    user,
  };
}

export async function pruneMagicLinks(db: D1Database): Promise<void> {
  await db.prepare("DELETE FROM fb_magic_links WHERE expires_at < ? OR used_at < ?").bind(nowIso(), new Date(Date.now() - 86400_000).toISOString()).run();
}

/**
 * Rate-limit rows are one row per keyed bucket. Expired windows are removed on
 * the existing cron so long-lived deployments do not accumulate per-address
 * keys indefinitely. Magic-link keys use network HMACs and email digests. */
export async function pruneRateLimits(db: D1Database): Promise<void> {
  const cutoff = Math.floor(Date.now() / 1000) - 86400;
  await db.prepare("DELETE FROM fb_rate_limits WHERE window_start < ?").bind(cutoff).run();
}

