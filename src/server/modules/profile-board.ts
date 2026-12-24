import type { Ctx } from "../context";
import { first, all } from "../db";
import {
  cardVisibilitySql,
  viewerAccess,
  collectionVisibilitySql,
  snapshotCreatorAccess,
} from "./visibility";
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
  generated?: number;
  id: string;
  name: string;
  finish: string | null;
  image: string | null;
}
export async function profileWishes(ctx: Ctx) {
  const visible = cardVisibilitySql(await viewerAccess(ctx));
  return all<Wish>(
    ctx.db,
    `SELECT cd.id,cd.name,
  EXISTS(SELECT 1 FROM fb_artwork_editions e JOIN fb_assets src ON src.id=e.subject_asset_id
   WHERE e.card_id=cd.id AND src.origin IN ('ai_assisted','ai_generated')) generated,COALESCE(target.name,w.target_material_key||' · '||w.target_effect_key,w.target_effect_key,w.target_material_key) finish,
  (SELECT '/media/render/'||r.asset_id FROM fb_variants v JOIN fb_variant_renders r ON r.variant_id=v.id AND r.status='published'
   JOIN fb_assets art ON art.id=r.asset_id AND art.archived_at IS NULL AND art.processing_state='ready' AND art.review_status NOT IN ('rejected','placeholder')
   JOIN fb_materials m ON m.id=v.material_id LEFT JOIN fb_effects e ON e.id=v.effect_id
   WHERE (w.target_material_key IS NULL OR m.key=w.target_material_key)
   AND (w.target_effect_key IS NULL OR e.key=w.target_effect_key)
   AND v.card_id=cd.id AND v.status='published' AND v.archived_at IS NULL AND (w.target_variant_id IS NULL OR w.target_variant_id=v.id)
   ORDER BY v.id LIMIT 1) image
  FROM fb_wishlists w JOIN fb_card_definitions cd ON cd.id=w.card_id
  LEFT JOIN fb_variants target ON target.id=w.target_variant_id AND target.card_id=cd.id AND target.status='published' AND target.archived_at IS NULL
  WHERE (w.target_variant_id IS NULL OR target.id IS NOT NULL) AND w.tenant_id=? AND w.user_id=? AND cd.status='published' AND cd.archived_at IS NULL AND NOT EXISTS (SELECT 1 FROM fb_collection_cards links JOIN fb_collections linked ON linked.id=links.collection_id
    WHERE links.card_id=cd.id AND linked.scope='bot' AND linked.owner_tenant_id IS NOT w.tenant_id)
    AND ${visible.sql} ORDER BY cd.name`,
    ctx.tenant.id,
    ctx.user!.id,
    ...visible.params,
  );
}

// A saved composition can outlive a collection grant. Resolve every layer again
// before exposing a snapshot. Old records with no item identity fail closed.
export async function visibleBoard(ctx: Ctx, owner: string, board: ProfileSharePresentation) {
  const [viewer, creator] = await Promise.all([
    viewerAccess(ctx),
    snapshotCreatorAccess(ctx, owner),
  ]);
  const visibility = cardVisibilitySql(viewer),
    authorised = cardVisibilitySql(creator);
  const current = collectionVisibilitySql(viewer),
    original = collectionVisibilitySql(creator);

  const ids = [
    board.featured?.card_id,
    ...board.favourites.map((item) => item.card_id),
    ...(board.wishes ?? []).map((item) => item.id),
  ].filter(Boolean);
  const [collectionRows, cards, awards, renders] = await Promise.all([
    all<{ id: string }>(
      ctx.db,
      `SELECT c.id FROM fb_collections c WHERE c.status='published' AND c.archived_at IS NULL AND (c.scope='global' OR c.owner_tenant_id=?) AND (${current.sql}) AND (${original.sql})`,
      ctx.tenant.id,
      ...current.params,
      ...original.params,
    ),
    all<{ id: string }>(
      ctx.db,
      `SELECT cd.id FROM fb_card_definitions cd WHERE cd.id IN (SELECT value FROM json_each(?)) AND cd.status='published' AND cd.archived_at IS NULL AND ${visibility.sql} AND ${authorised.sql}`,
      JSON.stringify(ids),
      ...visibility.params,
      ...authorised.params,
    ),
    listAchievements(ctx, owner),
    all<{ card_id: string; url: string }>(
      ctx.db,
      `SELECT v.card_id, '/media/render/'||vr.asset_id AS url
      FROM fb_variants v JOIN fb_variant_renders vr ON vr.variant_id=v.id
      JOIN fb_assets a ON a.id=vr.asset_id AND a.tenant_id=vr.tenant_id
      WHERE v.card_id IN (SELECT value FROM json_each(?))
      AND v.status='published' AND v.archived_at IS NULL AND vr.status='published'
      AND a.archived_at IS NULL AND a.processing_state='ready' AND a.review_status NOT IN ('rejected','placeholder')`,
      JSON.stringify(ids),
    ),
  ]);
  const collections = new Set(collectionRows.map((item) => item.id));
  const validImage = (card: string, url: string | null) =>
    !url || renders.some((r) => r.card_id === card && r.url === url);
  const allowed = new Set(cards.map((item) => item.id));
  const visible = (item: NonNullable<typeof board.featured>) =>
    allowed.has(item.card_id) &&
    validImage(item.card_id, item.render_url) &&
    (!item.collection_id || collections.has(item.collection_id));
  return {
    ...board,
    featured: board.featured && visible(board.featured) ? board.featured : null,
    favourites: board.favourites.filter(visible),
    collections: (board.collections ?? []).filter((item) => collections.has(item.id)),
    wishes: (board.wishes ?? []).filter(
      (item) => allowed.has(item.id) && validImage(item.id, item.image),
    ),
    badges: board.badges.filter((item) =>
      awards.some(
        (a) =>
          a.id === item.id &&
          a.state === "earned" &&
          (!a.criteria.collection_id || collections.has(String(a.criteria.collection_id))),
      ),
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
