import { profileWishes, type Wish } from "./profile-board";
import { first } from "../db";
import { PROFILE_SECTIONS, type ProfileSection } from "../../lib/profile-presentation";
import { ApiError, type Ctx } from "../context";
import { listAchievements } from "./achievements";
import { getInventory, type InventoryRow } from "./collection";
import { listCollections } from "./collections";
import { displayFinish, printTitle } from "../../lib/utils";
import {
  accountAvatarViewFor,
  defaultAvatarSrc,
  loadAccountBanner,
  memberMediaSrc,
  type AccountAvatarView,
  type AccountBannerView,
} from "./account-avatar";

import {
  DEFAULT_PROFILE_PRESENTATION,
  PROFILE_AVATAR_DECORATIONS,
  PROFILE_EFFECTS,
  PROFILE_FRAMES,
  PROFILE_NAME_TREATMENTS,
  type ProfileAvatarDecoration,
  type ProfileEffect,
  type ProfileFrame,
  type ProfileNameTreatment,
  type ProfilePresentationSelection,
} from "../../lib/profile-presentation";

export { PROFILE_AVATAR_DECORATIONS, PROFILE_EFFECTS, PROFILE_FRAMES, PROFILE_NAME_TREATMENTS };
export type {
  ProfileAvatarDecoration,
  ProfileEffect,
  ProfileFrame,
  ProfileNameTreatment,
  ProfilePresentationSelection,
};

export interface ProfileCopyView {
  id: string;
  cardId: string;
  cardName: string;
  variantName: string;
  finish: string;
  serial: string;
  renderUrl: string | null;
  thumbnailUrl: string | null;
  favourite: boolean;
  collectionId: string | null;
  collectionSlug: string | null;
  collectionName: string | null;
  collectionBannerUrl: string | null;
  collectionLogoUrl: string | null;
}

export interface ProfileBadgeView {
  id: string;
  name: string;
  category: string;
  artKey: string;
  collectionLogoUrl: string | null;
}

export interface ProfilePresentationOptions {
  wishes?: Wish[];
  collections: Array<{
    id: string;
    slug: string;
    name: string;
    logoUrl: string | null;
    bannerUrl: string | null;
  }>;
  copies: ProfileCopyView[];
  badges: ProfileBadgeView[];
  /** The account avatar is independent of the collector portrait. */
  accountAvatar?: AccountAvatarView;
  /** A private member banner, only exposed through the chosen profile surface. */
  memberBanner?: AccountBannerView | null;
}

export interface ResolvedProfilePortrait {
  key: string;
  kind: "mascot" | "collection";
  label: string;
  imageUrl: string | null;
}

export interface ResolvedProfileBanner {
  key: string;
  kind: "none" | "collection" | "upload";
  label: string;
  imageUrl: string | null;
  assetId: string | null;
}

export interface ResolvedProfilePresentation {
  version: number;
  selection: ProfilePresentationSelection;
  collections: ProfilePresentationOptions["collections"];
  wishes: Wish[];
  avatar: AccountAvatarView;
  portrait: ResolvedProfilePortrait;
  banner: ResolvedProfileBanner;
  featured: ProfileCopyView | null;
  favourites: ProfileCopyView[];
  badges: ProfileBadgeView[];
  fallbackNotes: string[];
}

function isOneOf<T extends readonly string[]>(values: T, value: unknown): value is T[number] {
  return typeof value === "string" && (values as readonly string[]).includes(value);
}

function uniqueIds(value: unknown, max: number): string[] {
  if (!Array.isArray(value)) return [];
  return [
    ...new Set(
      value.filter((item): item is string => typeof item === "string" && item.length <= 80),
    ),
  ].slice(0, max);
}

function collectionKey(value: string): string | null {
  return value.startsWith("collection:") ? value.slice("collection:".length) : null;
}

export function parseProfilePresentation(
  raw: string | null | undefined,
): ProfilePresentationSelection {
  if (!raw) return { ...DEFAULT_PROFILE_PRESENTATION, favouriteInstanceIds: [], badgeIds: [] };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ...DEFAULT_PROFILE_PRESENTATION, favouriteInstanceIds: [], badgeIds: [] };
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { ...DEFAULT_PROFILE_PRESENTATION, favouriteInstanceIds: [], badgeIds: [] };
  }
  const value = parsed as Record<string, unknown>;
  return {
    portrait:
      typeof value.portrait === "string" &&
      (value.portrait === "mascot" || collectionKey(value.portrait))
        ? value.portrait
        : "mascot",
    banner:
      typeof value.banner === "string" &&
      (value.banner === "none" || value.banner === "upload" || collectionKey(value.banner))
        ? value.banner
        : "none",
    frame: isOneOf(PROFILE_FRAMES, value.frame) ? value.frame : "none",
    avatarDecoration: isOneOf(PROFILE_AVATAR_DECORATIONS, value.avatarDecoration)
      ? value.avatarDecoration
      : "none",
    nameTreatment: isOneOf(PROFILE_NAME_TREATMENTS, value.nameTreatment)
      ? value.nameTreatment
      : "plain",
    effect: isOneOf(PROFILE_EFFECTS, value.effect) ? value.effect : "none",
    featuredInstanceId:
      typeof value.featuredInstanceId === "string" && value.featuredInstanceId.length <= 80
        ? value.featuredInstanceId
        : null,
    favouriteInstanceIds: uniqueIds(value.favouriteInstanceIds, 8),
    badgeIds: uniqueIds(value.badgeIds, 6),
    sections: Array.isArray(value.sections)
      ? uniqueIds(value.sections, 4).filter((s): s is ProfileSection =>
          isOneOf(PROFILE_SECTIONS, s),
        )
      : undefined,
    collectionIds: uniqueIds(value.collectionIds, 4),
    wishIds: uniqueIds(value.wishIds, 4),
  };
}

export function profilePresentationVersion(
  row: { profile_presentation_version?: number | null } | null | undefined,
): number {
  const version = Number(row?.profile_presentation_version ?? 1);
  return Number.isFinite(version) && version > 0 ? Math.floor(version) : 1;
}

export async function getProfilePresentationOptions(ctx: Ctx): Promise<ProfilePresentationOptions> {
  const preferences = await first<{ profile_presentation_json: string }>(
    ctx.db,
    "SELECT profile_presentation_json FROM fb_player_preferences WHERE tenant_id=? AND user_id=?",
    ctx.tenant.id,
    ctx.user!.id,
  );
  const saved = parseProfilePresentation(preferences?.profile_presentation_json);
  const instanceIds = [
    ...saved.favouriteInstanceIds,
    ...(saved.featuredInstanceId ? [saved.featuredInstanceId] : []),
  ];
  const [collections, copies, achievements, memberBanner, wishes, pins] = await Promise.all([
    listCollections(ctx),
    getInventory(ctx, { limit: 120, status: "owned", visibleOnly: true }),
    listAchievements(ctx, ctx.user?.id),
    ctx.user ? loadAccountBanner(ctx, ctx.user.id) : Promise.resolve(null),
    profileWishes(ctx),
    instanceIds.length
      ? getInventory(ctx, { instanceIds, status: "owned", visibleOnly: true })
      : [],
  ]);
  return {
    collections: collections.map((collection) => ({
      id: collection.id,
      slug: collection.slug,
      name: collection.name,
      logoUrl: collection.logo_url,
      bannerUrl: collection.banner_url,
    })),
    wishes,
    copies: [...new Map([...copies, ...pins].map((copy) => [copy.id, copy])).values()].map(
      copyView,
    ),
    badges: achievements
      .filter((achievement) => achievement.state === "earned")
      .map((achievement) => ({
        id: achievement.id,
        name: achievement.name,
        category: achievement.category,
        artKey: achievement.art_key,
        collectionLogoUrl: achievement.collection_logo_url ?? null,
      })),
    accountAvatar: accountAvatarViewFor(ctx.user),
    memberBanner,
  };
}

function copyView(row: InventoryRow): ProfileCopyView {
  return {
    id: row.id,
    cardId: row.card_id,
    cardName: row.card_name,
    variantName: printTitle(row.edition_name) ?? row.variant_name,
    finish: displayFinish(row.variant_name, row.material_key, row.effect_key),
    serial: row.serial,
    renderUrl: row.render_url,
    thumbnailUrl: row.thumbnail_url,
    favourite: Boolean(row.favourite),
    collectionId: row.collection_id,
    collectionSlug: row.collection_slug,
    collectionName: row.collection_name,
    collectionBannerUrl: row.collection_banner,
    collectionLogoUrl: row.collection_logo,
  };
}

function collectionById(options: ProfilePresentationOptions, id: string | null) {
  if (!id) return null;
  return options.collections.find((collection) => collection.id === id) ?? null;
}

function resolvePortrait(
  selection: ProfilePresentationSelection,
  options: ProfilePresentationOptions,
  notes: string[],
): ResolvedProfilePortrait {
  if (selection.portrait === "mascot") {
    return {
      key: "mascot",
      kind: "mascot",
      label: "Foilbury Keeper",
      imageUrl: defaultAvatarSrc("keeper"),
    };
  }
  const collection = collectionById(options, collectionKey(selection.portrait));
  if (!collection?.logoUrl) {
    notes.push(
      "The chosen collector portrait is no longer available. Showing the Foilbury Keeper.",
    );
    return {
      key: "mascot",
      kind: "mascot",
      label: "Foilbury Keeper",
      imageUrl: defaultAvatarSrc("keeper"),
    };
  }
  return {
    key: `collection:${collection.id}`,
    kind: "collection",
    label: collection.name,
    imageUrl: collection.logoUrl,
  };
}

function resolveBanner(
  selection: ProfilePresentationSelection,
  options: ProfilePresentationOptions,
  notes: string[],
): ResolvedProfileBanner {
  if (selection.banner === "none") {
    return { key: "none", kind: "none", label: "No banner", imageUrl: null, assetId: null };
  }
  if (selection.banner === "upload") {
    if (!options.memberBanner?.assetId) {
      notes.push("The uploaded banner is no longer available. Using the plain surface.");
      return { key: "none", kind: "none", label: "No banner", imageUrl: null, assetId: null };
    }
    return {
      key: "upload",
      kind: "upload",
      label: "Uploaded banner",
      imageUrl: options.memberBanner.src,
      assetId: options.memberBanner.assetId,
    };
  }
  const collection = collectionById(options, collectionKey(selection.banner));
  const imageUrl = collection?.bannerUrl ?? null;
  if (!collection || !imageUrl) {
    notes.push("The chosen banner is no longer available. Using the plain surface.");
    return { key: "none", kind: "none", label: "No banner", imageUrl: null, assetId: null };
  }
  return {
    key: `collection:${collection.id}`,
    kind: "collection",
    label: collection.name,
    imageUrl,
    assetId: null,
  };
}

function orderSelected<T extends { id: string }>(
  selectedIds: string[],
  available: T[],
  max: number,
): T[] {
  if (!selectedIds.length) return available.slice(0, max);
  const byId = new Map(available.map((item) => [item.id, item]));
  const ordered: T[] = [];
  for (const id of selectedIds) {
    const item = byId.get(id);
    if (item && !ordered.includes(item)) ordered.push(item);
    if (ordered.length >= max) break;
  }
  return ordered;
}

export function resolveProfileCopies<T extends { id: string; favourite: boolean | number }>(
  selection: ProfilePresentationSelection,
  copies: T[],
) {
  const favourites =
    selection.sections && !selection.favouriteInstanceIds.length
      ? []
      : orderSelected(
          selection.favouriteInstanceIds,
          copies.filter((copy) => copy.favourite),
          8,
        );
  const chosen = copies.find((copy) => copy.id === selection.featuredInstanceId) ?? null;
  return {
    featured: selection.sections ? chosen : (chosen ?? favourites[0] ?? copies[0] ?? null),
    chosen,
    favourites,
  };
}

export function resolveProfilePresentation(
  selection: ProfilePresentationSelection,
  options: ProfilePresentationOptions,
  version = 1,
): ResolvedProfilePresentation {
  const notes: string[] = [];
  const portrait = resolvePortrait(selection, options, notes);
  const banner = resolveBanner(selection, options, notes);
  const { featured, chosen, favourites } = resolveProfileCopies(selection, options.copies);
  if (selection.featuredInstanceId && !chosen) {
    notes.push("The featured copy is no longer in your collection.");
  }
  const badges =
    selection.sections && !selection.badgeIds.length
      ? []
      : orderSelected(selection.badgeIds, options.badges, 6);
  return {
    version,
    selection: {
      ...selection,
      portrait: portrait.key,
      banner: banner.key,
    },
    collections: selection.collectionIds?.length
      ? orderSelected(selection.collectionIds, options.collections, 4)
      : [],
    wishes: selection.wishIds?.length
      ? orderSelected(selection.wishIds, options.wishes ?? [], 4)
      : [],
    avatar: options.accountAvatar ?? accountAvatarViewFor(null),
    portrait,
    banner,
    featured,
    favourites,
    badges,
    fallbackNotes: notes,
  };
}

export function validateProfilePresentation(
  value: unknown,
  options: ProfilePresentationOptions,
): ProfilePresentationSelection {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new ApiError(422, "profile_presentation_invalid", "Choose a valid profile composition.");
  }
  const input = value as Record<string, unknown>;
  const portrait = typeof input.portrait === "string" ? input.portrait : "mascot";
  if (portrait !== "mascot") {
    const collection = collectionById(options, collectionKey(portrait));
    if (!collection?.logoUrl) {
      throw new ApiError(
        422,
        "profile_portrait_unavailable",
        "That portrait is not available to this account.",
      );
    }
  }
  const banner = typeof input.banner === "string" ? input.banner : "none";
  if (banner === "upload") {
    if (!options.memberBanner?.assetId) {
      throw new ApiError(422, "profile_banner_unavailable", "Upload a banner before choosing it.");
    }
  } else if (banner !== "none") {
    const collection = collectionById(options, collectionKey(banner));
    if (!collection || !collection.bannerUrl) {
      throw new ApiError(
        422,
        "profile_banner_unavailable",
        "That banner is not available to this account.",
      );
    }
  }
  if (!isOneOf(PROFILE_FRAMES, input.frame)) {
    throw new ApiError(422, "profile_frame_invalid", "Choose one of the available profile frames.");
  }
  if (!isOneOf(PROFILE_AVATAR_DECORATIONS, input.avatarDecoration)) {
    throw new ApiError(
      422,
      "profile_avatar_decoration_invalid",
      "Choose one of the available avatar decorations.",
    );
  }
  if (!isOneOf(PROFILE_NAME_TREATMENTS, input.nameTreatment)) {
    throw new ApiError(
      422,
      "profile_name_treatment_invalid",
      "Choose one of the available name treatments.",
    );
  }
  if (!isOneOf(PROFILE_EFFECTS, input.effect)) {
    throw new ApiError(
      422,
      "profile_effect_invalid",
      "Choose one of the available profile effects.",
    );
  }
  const featuredInstanceId =
    typeof input.featuredInstanceId === "string" && input.featuredInstanceId.length <= 80
      ? input.featuredInstanceId
      : null;
  if (featuredInstanceId && !options.copies.some((copy) => copy.id === featuredInstanceId)) {
    throw new ApiError(
      422,
      "profile_featured_unavailable",
      "The featured copy is not in your collection.",
    );
  }
  const favouriteInstanceIds = uniqueIds(input.favouriteInstanceIds, 8);
  const favouriteSet = new Set(
    options.copies.filter((copy) => copy.favourite).map((copy) => copy.id),
  );
  if (favouriteInstanceIds.some((id) => !favouriteSet.has(id))) {
    throw new ApiError(
      422,
      "profile_favourite_unavailable",
      "Choose only cards that are currently in your favourites.",
    );
  }
  const badgeIds = uniqueIds(input.badgeIds, 6);
  const badgeSet = new Set(options.badges.map((badge) => badge.id));
  if (badgeIds.some((id) => !badgeSet.has(id))) {
    throw new ApiError(
      422,
      "profile_badge_unavailable",
      "Choose only badges you have actually earned.",
    );
  }
  const collectionIds = uniqueIds(input.collectionIds, 4);
  const wishIds = uniqueIds(input.wishIds, 4);
  const sections = Array.isArray(input.sections)
    ? uniqueIds(input.sections, 4).filter((s): s is ProfileSection => isOneOf(PROFILE_SECTIONS, s))
    : undefined;
  if (
    collectionIds.some((id) => !options.collections.some((c) => c.id === id)) ||
    wishIds.some((id) => !options.wishes?.some((c) => c.id === id))
  )
    throw new ApiError(
      422,
      "profile_section_unavailable",
      "Choose a collection or wish you can still open.",
    );
  return {
    portrait,
    banner,
    sections,
    collectionIds,
    wishIds,
    frame: input.frame,
    avatarDecoration: input.avatarDecoration,
    nameTreatment: input.nameTreatment,
    effect: input.effect,
    featuredInstanceId,
    favouriteInstanceIds,
    badgeIds,
  };
}

export interface ProfileShareCopy {
  card_id: string;
  card_name: string;
  variant_name: string;
  finish: string;
  render_url: string | null;
  collection_id: string | null;
  collection_name: string | null;
  collection_slug: string | null;
  collection_banner_url: string | null;
  collection_logo_url: string | null;
}

export interface ProfileSharePresentation {
  selectedFavourites: boolean;
  selectedBadges: boolean;
  sections: ProfileSection[];
  collections: ProfilePresentationOptions["collections"];
  wishes: Wish[];
  avatar: {
    kind: AccountAvatarView["kind"];
    default_key: string;
    asset_id: string | null;
    label: string;
  };
  portrait: {
    collection_id: string | null;
    kind: "mascot" | "collection";
    label: string;
    image_url: string | null;
  };
  banner: {
    collection_id: string | null;
    kind: "none" | "collection" | "upload";
    label: string;
    image_url: string | null;
    asset_id: string | null;
  };
  frame: ProfileFrame;
  avatar_decoration: ProfileAvatarDecoration;
  name_treatment: ProfileNameTreatment;
  effect: ProfileEffect;
  featured: ProfileShareCopy | null;
  favourites: ProfileShareCopy[];
  badges: Array<{
    id: string;
    name: string;
    category: string;
    art_key: string;
    collection_logo_url: string | null;
  }>;
}

function shareCopy(copy: ProfileCopyView): ProfileShareCopy {
  return {
    card_id: copy.cardId,
    card_name: copy.cardName,
    variant_name: copy.variantName,
    finish: copy.finish,
    render_url: copy.renderUrl,
    collection_id: copy.collectionId,
    collection_name: copy.collectionName,
    collection_slug: copy.collectionSlug,
    collection_banner_url: copy.collectionBannerUrl,
    collection_logo_url: copy.collectionLogoUrl,
  };
}

export function profileSharePresentation(
  resolved: ResolvedProfilePresentation,
): ProfileSharePresentation {
  const sections = resolved.selection.sections ?? [...PROFILE_SECTIONS];
  return {
    selectedFavourites: resolved.selection.favouriteInstanceIds.length > 0,
    selectedBadges: resolved.selection.badgeIds.length > 0,
    sections,
    collections: sections.includes("collections") ? resolved.collections : [],
    wishes: sections.includes("wishes") ? resolved.wishes : [],
    avatar: {
      kind: resolved.avatar.kind,
      default_key: resolved.avatar.defaultKey,
      asset_id: resolved.avatar.assetId,
      label: resolved.avatar.label,
    },
    portrait: {
      collection_id: collectionKey(resolved.portrait.key),
      kind: resolved.portrait.kind,
      label: resolved.portrait.label,
      image_url: resolved.portrait.imageUrl,
    },
    banner: {
      collection_id: collectionKey(resolved.banner.key),
      kind: resolved.banner.kind,
      label: resolved.banner.label,
      image_url: resolved.banner.imageUrl,
      asset_id: resolved.banner.assetId,
    },
    frame: resolved.selection.frame,
    avatar_decoration: resolved.selection.avatarDecoration,
    name_treatment: resolved.selection.nameTreatment,
    effect: resolved.selection.effect,
    featured: resolved.featured ? shareCopy(resolved.featured) : null,
    favourites: sections.includes("favourites") ? resolved.favourites.map(shareCopy) : [],
    badges: (sections.includes("badges") ? resolved.badges : []).map((badge) => ({
      id: badge.id,
      name: badge.name,
      category: badge.category,
      art_key: badge.artKey,
      collection_logo_url: badge.collectionLogoUrl,
    })),
  };
}
