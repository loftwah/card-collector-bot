import { describe, expect, it } from "vitest";
import {
  createShareLink,
  getPreferences,
  updatePreferences,
} from "../../src/server/modules/economy";
import {
  getProfilePresentationOptions,
  resolveProfilePresentation,
} from "../../src/server/modules/profile-presentation";
import { profileTotals } from "../../src/server/modules/profile-board";
import { resolveShareView } from "../../src/server/modules/shares";
import { acceptTrade, createTrade } from "../../src/server/modules/trades";
import { recycleCommit, recyclePreview } from "../../src/server/modules/collection";
import { bootstrap, ctxFor, fixturePool, makeInstance, runtime } from "./helpers";

describe("collector board", () => {
  it("counts all eight rosters, distinct prints and copies through trade and recycling", async () => {
    await bootstrap();
    const owner = await ctxFor("cabinet", "owner@foilbury.local");
    const player = await ctxFor("cabinet", "player@foilbury.local");
    const fixture = await fixturePool(owner);
    const a = await makeInstance(owner, owner.user!.id, fixture, "BOARD-A");
    const b = await makeInstance(owner, owner.user!.id, fixture, "BOARD-B");
    const c = await makeInstance(player, player.user!.id, fixture, "BOARD-C");
    const ids = ["col_test_public"];
    for (let index = 1; index < 8; index++) {
      const id = "fixture-" + index;
      ids.push(id);
      await runtime.DB.batch([
        runtime.DB.prepare(
          `INSERT INTO fb_collections (id, slug, name, description, scope, owner_tenant_id, accent, status, view_audience, public_approved_at, public_approved_by, banner_url, logo_url, created_by, created_at, updated_at)
          SELECT ?,?,name,description,scope,owner_tenant_id,accent,status,view_audience,public_approved_at,public_approved_by,banner_url,logo_url,created_by,created_at,updated_at FROM fb_collections WHERE id='col_test_public'`,
        ).bind(id, id),
        runtime.DB.prepare(
          "INSERT INTO fb_collection_cards(collection_id,card_id,tenant_id,sort,added_by,added_at) SELECT ?,card_id,tenant_id,sort,added_by,added_at FROM fb_collection_cards WHERE collection_id='col_test_public'",
        ).bind(id),
        runtime.DB.prepare(
          "INSERT INTO fb_bot_collections(bot_id,collection_id,enabled,updated_at) SELECT bot_id,?,enabled,updated_at FROM fb_bot_collections WHERE collection_id='col_test_public'",
        ).bind(id),
      ]);
    }
    const all = (await getProfilePresentationOptions(owner)).collections.map((x) => x.id);
    expect(all).toEqual(expect.arrayContaining(ids));
    expect(await profileTotals(owner, all)).toMatchObject({
      subjects: 1,
      copies: 2,
      finishes: 1,
      complete: 8,
    });
    const trade = await createTrade(owner, {
      recipientEmail: "player@foilbury.local",
      proposerInstanceIds: [a, b],
      recipientInstanceIds: [c],
    });
    expect(await profileTotals(owner, all)).toMatchObject({ copies: 2, complete: 8 });
    await acceptTrade(player, trade.id);
    await acceptTrade(owner, trade.id);
    expect(await profileTotals(owner, all)).toMatchObject({ copies: 1, complete: 8 });
    expect(await profileTotals(player, all)).toMatchObject({ copies: 2, complete: 8 });
    const preview = await recyclePreview(owner, c);
    await recycleCommit(owner, {
      instanceId: c,
      idempotencyKey: "board-recycle",
      expectedCredit: preview.credit,
    });
    expect(await profileTotals(owner, all)).toMatchObject({
      subjects: 0,
      copies: 0,
      finishes: 0,
      complete: 0,
    });
  });
  it("honours hidden sections and rechecks access on old links without updating them to new looks", async () => {
    await bootstrap();
    const owner = await ctxFor("cabinet", "owner@foilbury.local");
    const player = await ctxFor("cabinet", "player@foilbury.local");
    const fixture = await fixturePool(owner);
    const a = await makeInstance(owner, owner.user!.id, fixture, "PINNED-A");
    await runtime.DB.prepare("UPDATE fb_card_instances SET favourite=1 WHERE id=?").bind(a).run();
    await updatePreferences(owner, {
      sharingEnabled: true,
      profileLook: "night",
      profileBio: "First print",
      profilePresentationVersion: 1,
      profilePresentation: {
        frame: "signal",
        avatarDecoration: "ring",
        nameTreatment: "wide",
        effect: "sheen",
        badgeIds: [],
        sections: ["collections", "badges"],
        favouriteInstanceIds: [a],
        featuredInstanceId: a,
        collectionIds: ["col_test_public"],
        banner: "collection:col_test_public",
        portrait: "collection:col_test_public",
      },
    });
    const snapshot = await createShareLink(owner, { kind: "profile" });
    expect(snapshot.preview.presentation.favourites).toEqual([]);
    expect(snapshot.preview).not.toHaveProperty("favourite_cards");
    expect(snapshot.preview).not.toHaveProperty("cards");
    await updatePreferences(owner, { profileLook: "quiet" });
    await makeInstance(owner, owner.user!.id, fixture, "PINNED-B");
    const prefs = await getPreferences(owner);
    const resolved = resolveProfilePresentation(
      prefs.profile_presentation,
      await getProfilePresentationOptions(owner),
    );
    expect(resolved.featured?.id).toBe(a);
    expect(resolved.selection.sections).toEqual(["collections", "badges"]);
    expect(prefs.profile_bio).toBe("First print");
    expect((await resolveShareView(player, snapshot.token)).payload).toMatchObject({
      profile_look: "night",
      presentation: { featured: { card_name: "Test One" } },
    });
    expect((await resolveShareView({ ...player, user: null }, snapshot.token)).payload).toEqual({});
    await runtime.DB.prepare(
      "UPDATE fb_collections SET archived_at=datetime('now') WHERE id='col_test_public'",
    ).run();
    const after = (await resolveShareView(player, snapshot.token)).payload;
    expect(JSON.stringify(after)).not.toMatch(/Test One|Test Public|protocol-11/);
    expect(after.presentation).toMatchObject({
      featured: null,
      collections: [],
      portrait: { kind: "mascot" },
      banner: { kind: "none" },
    });
  });
  it("rejects concurrent appearance changes atomically while preserving banner framing", async () => {
    await bootstrap();
    const owner = await ctxFor("cabinet", "owner@foilbury.local");
    const start = await getPreferences(owner);
    const update = (profileBio: string) =>
      updatePreferences(owner, {
        profilePresentationVersion: start.profile_presentation_version,
        profileBio,
        profilePresentation: { ...start.profile_presentation, bannerFocus: 72 },
      });
    const saved = await Promise.allSettled([update("left"), update("right")]);
    expect(saved.filter((r) => r.status === "rejected")).toMatchObject([
      { reason: { code: "profile_presentation_stale" } },
    ]);
    expect(saved.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const latest = await getPreferences(owner);
    expect(latest.profile_presentation.bannerFocus).toBe(72);
    expect(latest.profile_presentation_version).toBe(2);
    const rows = await runtime.DB.prepare(
      "SELECT COUNT(*) AS total FROM fb_audit_events WHERE action='preferences.updated' AND object_id=?",
    )
      .bind(owner.user!.id)
      .first<{ total: number }>();
    expect(rows?.total).toBe(1);
  });
});
