import { PROFILE_SECTIONS } from "./profile-presentation";
import type {
  ProfileCopyView,
  ProfileShareCopy,
  ProfileSharePresentation,
  ResolvedProfilePresentation,
} from "../server/modules/profile-presentation";
function collectionKey(value: string) {
  return value.startsWith("collection:") ? value.slice("collection:".length) : null;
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
    banner_focus: resolved.selection.bannerFocus,
    sections,
    collections: sections.includes("collections") ? resolved.collections : [],
    wishes: sections.includes("wishes")
      ? resolved.wishes.map(({ id, name, finish, image }) => ({ id, name, finish, image }))
      : [],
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
