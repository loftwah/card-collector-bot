import type { Ctx } from "../context";
import { first, all } from "../db";
import { cardVisibilitySql, viewerAccess, visibleCollectionIds } from "./visibility";
import { listAchievements } from "./achievements";
import type { ProfileSharePresentation } from "./profile-presentation";

export async function profileTotals(ctx: Ctx, collectionIds: string[]) {
  const visible = cardVisibilitySql(await viewerAccess(ctx));
  const user = ctx.user!;
  const [owned, completion, awards] = await Promise.all([
    first<{ copies: number; subjects: number; finishes: number }>(
      ctx.db,
      `
    SELECT COUNT(*) copies, COUNT(DISTINCT card_id) subjects, COUNT(DISTINCT variant_id) finishes
    FROM fb_card_instances WHERE tenant_id=? AND user_id=? AND status IN ('owned','reserved')`,
      ctx.tenant.id,
      user.id,
    ),
    first<{ complete: number }>(
      ctx.db,
      `
    SELECT COUNT(*) complete FROM (
      SELECT cc.collection_id FROM fb_collection_cards cc
      JOIN fb_card_definitions cd ON cd.id=cc.card_id
      LEFT JOIN fb_card_instances ci ON ci.card_id=cd.id AND ci.tenant_id=? AND ci.user_id=? AND ci.status IN ('owned','reserved')
      WHERE cc.collection_id IN (SELECT value FROM json_each(?)) AND cd.status='published' AND cd.archived_at IS NULL AND ${visible.sql}
      GROUP BY cc.collection_id HAVING COUNT(DISTINCT cd.id)=COUNT(DISTINCT ci.card_id)
    )`,
      ctx.tenant.id,
      user.id,
      JSON.stringify(collectionIds),
      ...visible.params,
    ),
    first<{ earned: number }>(
      ctx.db,
      "SELECT COUNT(DISTINCT achievement_id) earned FROM fb_achievement_unlocks WHERE tenant_id=? AND user_id=?",
      ctx.tenant.id,
      user.id,
    ),
  ]);
  return {
    copies: owned?.copies ?? 0,
    subjects: owned?.subjects ?? 0,
    finishes: owned?.finishes ?? 0,
    complete: completion?.complete ?? 0,
    earned: awards?.earned ?? 0,
  };
}

export interface Wish {
  id: string;
  name: string;
  finish: string | null;
  image: string | null;
}
export async function profileWishes(ctx: Ctx) {
  const visible = cardVisibilitySql(await viewerAccess(ctx));
  return all<Wish>(
    ctx.db,
    `SELECT cd.id,cd.name,COALESCE(target.name,w.target_material_key||' · '||w.target_effect_key,w.target_effect_key,w.target_material_key) finish,
  (SELECT '/media/render/'||r.asset_id FROM fb_variants v JOIN fb_variant_renders r ON r.variant_id=v.id AND r.status='published'
   JOIN fb_materials m ON m.id=v.material_id LEFT JOIN fb_effects e ON e.id=v.effect_id
   WHERE (w.target_material_key IS NULL OR m.key=w.target_material_key)
   AND (w.target_effect_key IS NULL OR e.key=w.target_effect_key)
   AND v.card_id=cd.id AND v.status='published' AND v.archived_at IS NULL AND (w.target_variant_id IS NULL OR w.target_variant_id=v.id)
   ORDER BY v.id LIMIT 1) image
  FROM fb_wishlists w JOIN fb_card_definitions cd ON cd.id=w.card_id
  LEFT JOIN fb_variants target ON target.id=w.target_variant_id AND target.card_id=cd.id AND target.status='published' AND target.archived_at IS NULL
  WHERE (w.target_variant_id IS NULL OR target.id IS NOT NULL) AND w.tenant_id=? AND w.user_id=? AND cd.status='published' AND cd.archived_at IS NULL AND ${visible.sql} ORDER BY cd.name`,
    ctx.tenant.id,
    ctx.user!.id,
    ...visible.params,
  );
}

// A saved composition can outlive a collection grant. Resolve every layer again
// before exposing a snapshot. Old records with no item identity fail closed.
export async function visibleBoard(ctx: Ctx, owner: string, board: ProfileSharePresentation) {
  const visibility = cardVisibilitySql(await viewerAccess(ctx));
  const ids = [
    board.featured?.card_id,
    ...board.favourites.map((item) => item.card_id),
    ...(board.wishes ?? []).map((item) => item.id),
  ].filter(Boolean);
  const [collections, cards, awards] = await Promise.all([
    visibleCollectionIds(ctx),
    all<{ id: string }>(
      ctx.db,
      `SELECT cd.id FROM fb_card_definitions cd WHERE cd.id IN (SELECT value FROM json_each(?)) AND cd.status='published' AND cd.archived_at IS NULL AND ${visibility.sql}`,
      JSON.stringify(ids),
      ...visibility.params,
    ),
    listAchievements(ctx, owner),
  ]);
  const allowed = new Set(cards.map((item) => item.id));
  const visible = (item: NonNullable<typeof board.featured>) =>
    allowed.has(item.card_id) && (!item.collection_id || collections.has(item.collection_id));
  return {
    ...board,
    featured: board.featured && visible(board.featured) ? board.featured : null,
    favourites: board.favourites.filter(visible),
    collections: (board.collections ?? []).filter((item) => collections.has(item.id)),
    wishes: (board.wishes ?? []).filter((item) => allowed.has(item.id)),
    badges: board.badges.filter((item) =>
      awards.some((a) => a.id === item.id && a.state === "earned"),
    ),
    banner:
      board.banner.kind === "collection" && !collections.has(board.banner.collection_id ?? "")
        ? { kind: "none", image_url: null }
        : board.banner,
    portrait:
      board.portrait.kind === "collection" && !collections.has(board.portrait.collection_id ?? "")
        ? { kind: "mascot", image_url: null }
        : board.portrait,
  };
}
