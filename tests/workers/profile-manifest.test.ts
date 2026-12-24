import { describe, expect, it, beforeEach } from "vitest";
import type { APIContext } from "astro";
import { ALL } from "../../src/pages/api/v1/[...path]";
import { renderGET } from "../../src/server/modules/media";
import { createAgentGrant, createSession } from "../../src/server/modules/identity";
import {
  createShareLink,
  getPreferences,
  updatePreferences,
} from "../../src/server/modules/economy";
import { composeProfile } from "../../src/server/modules/profile-manifest";
import { resolveShareView } from "../../src/server/modules/shares";
import { resolveDiscordScope } from "../../src/server/discord/scope";
import type { DiscordInstallation } from "../../src/server/discord/types";
import { bootstrap, ctxFor, fixturePool, makeInstance, runtime, walletBalance } from "./helpers";

const db = runtime.DB;
async function collector(slug = "cabinet", email = "player@foilbury.local") {
  const ctx = await ctxFor(slug, email);
  const session = await createSession(db, ctx.tenant, ctx.user!, {
    authMethod: "mfa",
    assurance: "mfa",
  });
  const headers = {
    cookie: `fb_session=${session.token}; fb_csrf=${session.csrf}`,
    "x-foilbury-csrf": session.csrf,
    "content-type": "application/json",
  };
  const api = async (path: string, method = "GET", body?: unknown, token?: string) => {
    const request = new Request("http://localhost:5173/api/v1/" + path, {
      method,
      headers: token ? { authorization: "Bearer " + token } : headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    const r = await ALL({ request, params: { path: path.split("?")[0] } } as unknown as APIContext);
    return { status: r.status, headers: r.headers, body: (await r.json()) as Record<string, any> };
  };
  const media = () =>
    renderGET({
      request: new Request("http://localhost:5173/media/render/ast_test_render", { headers }),
      params: { id: "ast_test_render" },
    } as unknown as APIContext);
  return { ctx, api, media };
}
describe("private presentation manifests", () => {
  beforeEach(async () => {
    await bootstrap();
  });
  it("previews under the same owner, compares a Discord scope, then persists without touching inventory or balance", async () => {
    const { ctx, api } = await collector();
    const fixture = await fixturePool(ctx);
    const id = await makeInstance(ctx, ctx.user!.id, fixture, "EXACT-ONE");
    const first = await api("me/profile");
    expect(first.status).toBe(200);
    expect(first.headers.get("cache-control")).toBe("no-store");
    const before = await walletBalance(ctx, ctx.user!.id);
    const changes = {
      profileLook: "binder",
      profileBio: "The first one.",
      profilePresentationVersion: 1,
      profilePresentation: {
        ...first.body.profilePresentation,
        featuredInstanceId: id,
        sections: ["collections"],
        collectionIds: ["col_test_public"],
      },
    };
    const preview = await api("me/profile/preview", "POST", changes);
    expect(preview.status).toBe(200);
    expect(preview.body.featured).toMatchObject({ instanceId: id, serial: "EXACT-ONE" });
    expect((await api("me/profile")).body).toEqual(first.body);
    expect(
      (
        await db
          .prepare("SELECT count(*) n FROM fb_player_preferences WHERE user_id=?")
          .bind(ctx.user!.id)
          .first<{ n: number }>()
      )?.n,
    ).toBe(0);
    expect((await api("me/preferences", "PATCH", changes)).status).toBe(200);
    const read = await api("me/profile");
    expect(read.body.manifest.version).toBe(2);
    expect(read.body.manifest.board).toEqual(preview.body.manifest.board);
    expect((await api("me/profile/preview", "POST", changes)).status).toBe(409);
    expect((await api("me/preferences", "PATCH", changes)).status).toBe(409);
    expect((await api("me/profile")).body).toEqual(read.body);
    expect(await walletBalance(ctx, ctx.user!.id)).toBe(before);
    expect(
      (
        await db
          .prepare("SELECT count(*) n FROM fb_card_instances WHERE user_id=? AND status='owned'")
          .bind(ctx.user!.id)
          .first<{ n: number }>()
      )?.n,
    ).toBe(1);
    const now = new Date().toISOString();
    await db
      .prepare(
        `INSERT INTO fb_discord_installations
      (id,tenant_id,application_id,guild_id,guild_name,channel_allowlist_json,collection_allowlist_json,game_enabled,website_enabled,api_enabled,public_catalogue_enabled,admin_gui_enabled,active,created_at,updated_at)
      VALUES ('dci_manifest',?,'app','guild','Fixture','["one"]','["col_test_public"]',1,1,1,1,1,1,?,?)`,
      )
      .bind(ctx.tenant.id, now, now)
      .run();
    const install = await db
      .prepare("SELECT * FROM fb_discord_installations WHERE id='dci_manifest'")
      .first<DiscordInstallation>();
    const scope = await resolveDiscordScope(ctx, install!, "one");
    const discord = await composeProfile(ctx, await getPreferences(ctx), { scope });
    const projected = await api("me/profile?installation=dci_manifest&channel=one");
    expect(projected.status).toBe(200);
    expect(projected.body.manifest).toEqual(discord.manifest);
    expect(projected.body.manifest.board).toEqual(read.body.manifest.board);
    expect(projected.body.manifest.renderId).not.toEqual(read.body.manifest.renderId);
    expect((await api("me/profile?installation=dci_manifest&channel=two")).status).toBe(403);
    await db.prepare("UPDATE fb_discord_installations SET collection_allowlist_json='[]'").run();
    expect((await api("me/profile?installation=dci_manifest&channel=one")).status).toBe(403);
  });
  it("joins public and restricted card memberships and drops art everywhere when a grant expires", async () => {
    const { ctx, api, media } = await collector();
    const fixture = await fixturePool(ctx);
    await runtime.MEDIA.put("test/render.webp", "test-render");
    const id = await makeInstance(ctx, ctx.user!.id, fixture, "PRIVATE-PIN");
    await db.batch([
      db.prepare(`INSERT INTO fb_collections(id,slug,name,description,scope,owner_tenant_id,accent,status,view_audience,logo_url,banner_url,created_by,created_at,updated_at)
       SELECT 'col_only','only','Private album','restricted',scope,owner_tenant_id,accent,status,'private','/private-logo','/private-banner',created_by,created_at,updated_at FROM fb_collections WHERE id='col_test_public'`),
      db.prepare(
        "INSERT INTO fb_collection_cards(collection_id,card_id,tenant_id,sort,added_by,added_at) SELECT 'col_only',card_id,tenant_id,sort,added_by,added_at FROM fb_collection_cards WHERE collection_id='col_test_public'",
      ),
      db
        .prepare(
          "INSERT INTO fb_collection_viewers(collection_id,user_id,granted_by,created_at) VALUES ('col_only',?,?,datetime('now'))",
        )
        .bind(ctx.user!.id, ctx.user!.id),
    ]);
    const prefs = await getPreferences(ctx);
    await updatePreferences(ctx, {
      sharingEnabled: true,
      profilePresentationVersion: 1,
      profilePresentation: {
        ...prefs.profile_presentation,
        featuredInstanceId: id,
        portrait: "collection:col_only",
        banner: "collection:col_only",
        collectionIds: ["col_only"],
        sections: ["collections"],
      },
    });
    const share = await createShareLink(ctx, { kind: "profile" });
    const owner = await ctxFor("cabinet", "owner@foilbury.local");
    expect(
      (await resolveShareView(owner, share.token)).payload.presentation.featured.card_name,
    ).toBe("Test One");
    const art = await media();
    expect(art.status).toBe(200);
    expect(art.headers.get("cache-control")).toContain("no-store");
    const before = await api("me/profile");
    expect(before.body.featured.instanceId).toBe(id);
    await db
      .prepare(
        "UPDATE fb_collection_viewers SET revoked_at=datetime('now') WHERE collection_id='col_only'",
      )
      .run();
    const after = await api("me/profile");
    expect(after.body.featured).toBeNull();
    expect(after.body.manifest.renderId).not.toBe(before.body.manifest.renderId);
    expect(after.body.unavailable.length).toBeGreaterThan(0);
    for (const result of [
      after.body,
      (await api("me/preferences")).body,
      (await resolveShareView(owner, share.token)).payload,
    ]) {
      expect(JSON.stringify(result)).not.toMatch(
        /col_only|Private album|private-logo|private-banner|Test One|PRIVATE-PIN|ast_test_render/,
      );
    }
    expect((await media()).status).toBe(404);
    await db
      .prepare("UPDATE fb_collection_viewers SET revoked_at=NULL WHERE collection_id='col_only'")
      .run();
    expect((await api("me/profile")).body.featured.instanceId).toBe(id);
    await db
      .prepare("UPDATE fb_assets SET archived_at=datetime('now') WHERE id='ast_test_render'")
      .run();
    expect((await api("me/profile")).body.featured).toBeNull();
    expect((await media()).status).toBe(404);
    expect((await resolveShareView(owner, share.token)).payload.presentation.featured).toBeNull();
    await db
      .prepare(
        "UPDATE fb_memberships SET status='revoked',revoked_at=datetime('now') WHERE user_id=?",
      )
      .bind(ctx.user!.id)
      .run();
    expect((await api("me/profile")).status).toBe(401);
    expect((await resolveShareView(owner, share.token)).active).toBe(false);
  });
  it("keeps profile choices inside one Bot and requires both read scopes", async () => {
    const { ctx, api } = await collector();
    const admin = await ctxFor("cabinet", "owner@foilbury.local");
    await updatePreferences(ctx, {
      profileLook: "night",
      profileBio: "Only here",
      sharingEnabled: true,
    });
    const share = await createShareLink(ctx, { kind: "profile" });
    const now = new Date().toISOString();
    await db.batch([
      db
        .prepare(
          "INSERT INTO fb_tenants(id,slug,name,created_at) VALUES('ten_second','second','Other',?)",
        )
        .bind(now),
      db
        .prepare(
          "INSERT INTO fb_memberships(tenant_id,user_id,role,created_at,status) VALUES('ten_second',?,'player',?,'active')",
        )
        .bind(ctx.user!.id, now),
    ]);
    const second = await collector("second");
    expect((await second.api("me/profile")).body).toMatchObject({
      profileBio: "",
      profileLook: "quiet",
      featured: null,
    });
    expect((await resolveShareView(second.ctx, share.token)).active).toBe(false);
    for (const scopes of [
      ["inventory:read"],
      ["profile:read"],
      ["inventory:read", "profile:read"],
    ]) {
      const grant = await createAgentGrant(admin, {
        agentName: "profile-" + scopes.length,
        representedUserId: ctx.user!.id,
        scopes,
        expiresInDays: 1,
      });
      expect((await api("me/profile", "GET", undefined, grant.token)).status).toBe(
        scopes.length === 2 ? 200 : 403,
      );
      expect(
        (await api("me/preferences", "PATCH", { profileBio: "invalid" }, grant.token)).status,
      ).toBe(403);
    }
  });
});
