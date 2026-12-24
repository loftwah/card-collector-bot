import { ApiError, requireUser, type Ctx } from "../context";
import { first } from "../db";
import { canonicalJson, sha256Hex } from "../ids";
import { discordScopeCardIds, type DiscordScope } from "../discord/scope";
import type { getPreferences } from "./economy";
import {
  getProfilePresentationOptions,
  resolveProfilePresentation,
  profileSharePresentation,
  validateProfilePresentation,
  type ProfilePresentationOptions,
} from "./profile-presentation";

export interface ProfileDraft {
  profileLook?: "quiet" | "binder" | "night" | "signal";
  profileBio?: string;
  profilePresentation?: unknown;
  profilePresentationVersion: number;
}

export async function requireCollector(ctx: Ctx) {
  const user = requireUser(ctx);
  const member = await first<{ ok: number }>(
    ctx.db,
    `
    SELECT 1 ok FROM fb_memberships m JOIN fb_users u ON u.id=m.user_id
    WHERE m.user_id=? AND m.tenant_id=? AND m.status='active' AND m.revoked_at IS NULL AND u.disabled_at IS NULL`,
    user.id,
    ctx.tenant.id,
  );
  if (!member)
    throw new ApiError(
      403,
      "profile_membership_required",
      "An active membership is required for this profile.",
    );
  return user;
}

async function scopedOptions(ctx: Ctx, source: ProfilePresentationOptions, scope: DiscordScope) {
  if (scope.tenantId !== ctx.tenant.id)
    throw new ApiError(403, "profile_scope_invalid", "Choose an installation for the current Bot.");
  const cards = await discordScopeCardIds(ctx, scope);
  const collections = new Set(scope.collectionIds);
  return {
    ...source,
    collections: source.collections.filter((item) => collections.has(item.id)),
    copies: source.copies.filter(
      (item) => cards.has(item.cardId) && (scope.aiArtEnabled || !item.generated),
    ),
    wishes: source.wishes?.filter(
      (item) => cards.has(item.id) && (scope.aiArtEnabled || !item.generated),
    ),
    badges: source.badges.filter(
      (item) => !item.collectionId || collections.has(item.collectionId),
    ),
    locked: [],
  };
}

// This is a private projection, never a channel permission or a public URL.
// The selected copy stays identifiable to its owner. Shared snapshots strip
// copy IDs and serials and repeat collection checks when the link is opened.
export async function composeProfile(
  ctx: Ctx,
  prefs: Awaited<ReturnType<typeof getPreferences>>,
  {
    draft,
    scope,
    available,
  }: {
    draft?: ProfileDraft;
    scope?: DiscordScope | null;
    available?: ProfilePresentationOptions;
  } = {},
) {
  const user = await requireCollector(ctx);
  const version = prefs.profile_presentation_version;
  if (draft && draft.profilePresentationVersion !== version)
    throw new ApiError(
      409,
      "profile_presentation_stale",
      "Reload this profile before previewing another version.",
    );
  const initial = available ?? (await getProfilePresentationOptions(ctx));
  const options = scope ? await scopedOptions(ctx, initial, scope) : initial;
  const selection =
    draft?.profilePresentation === undefined
      ? prefs.profile_presentation
      : validateProfilePresentation(draft.profilePresentation, options);
  const profile = resolveProfilePresentation(selection, options, version);
  const board = profileSharePresentation(profile);
  const look = draft?.profileLook ?? prefs.profile_look;
  const bio = draft?.profileBio?.trim() ?? prefs.profile_bio;
  const chosen = {
    ...profile.selection,
    featuredInstanceId:
      profile.featured?.id === selection.featuredInstanceId ? profile.featured.id : null,
    favouriteInstanceIds: profile.favourites
      .filter((c) => selection.favouriteInstanceIds.includes(c.id))
      .map((c) => c.id),
    badgeIds: profile.badges.filter((b) => selection.badgeIds.includes(b.id)).map((b) => b.id),
    collectionIds: profile.collections.map((c) => c.id),
    wishIds: profile.wishes.map((w) => w.id),
  };
  const identity = { version, look, bio, name: user.displayName, board };
  const renderId = await sha256Hex(
    canonicalJson({
      ...identity,
      account: user.id,
      bot: ctx.tenant.id,
      scope: scope?.digest ?? "self",
      choices: chosen,
      copy: profile.featured?.id,
      avatar: profile.avatar.src,
      banner: profile.banner.imageUrl,
      artwork: options.collections.map((c) => [c.id, c.version]),
      renders: profile.favourites.map((c) => [c.id, c.renderVersion]),
      featureVersion: profile.featured?.renderVersion,
    }),
  );
  return {
    profile,
    manifest: { ...identity, renderId },
    response: {
      profileLook: look,
      profileBio: bio,
      profilePresentationVersion: version,
      profilePresentation: chosen,
      manifest: { ...identity, renderId },
      featured: profile.featured
        ? { instanceId: profile.featured.id, serial: profile.featured.serial }
        : null,
      unavailable: profile.fallbackNotes,
      preview: Boolean(draft),
    },
  };
}
