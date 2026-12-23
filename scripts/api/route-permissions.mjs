// These labels document the existing checks. Only the route and domain services
// decide access. A new path without a reviewed policy stops inventory generation.
const directRules = {
  "POST /api/cabinet-visit": "Same-origin visitor, empty event, edge limits",
  "GET /api/discord/interactions": "Method refused (405)",
  "POST /api/discord/interactions": "Signed Discord interaction, installation, channel and member",
  "GET /api/portfolio-analytics": "Public aggregate reporting",
  "GET /api/probe": "Public liveness",
  "GET /api/v1/admin/access-session": "Access identity and session binding",
  "POST /api/v1/auth/login": "Sign-in proof",
  "POST /api/v1/auth/logout": "Current session",
  "POST /api/v1/auth/magic-link": "Sign-in request, rate limited",
  "POST /api/v1/auth/passkey/login/options": "Public passkey challenge",
  "POST /api/v1/auth/passkey/login/verify": "Passkey proof and challenge",
  "POST /api/v1/auth/passkey/register/options": "Member enrolment challenge",
  "POST /api/v1/auth/passkey/register/verify": "Member enrolment proof and challenge",
  "POST /api/v1/bootstrap": "Local bootstrap token",
  "POST /api/v1/bots/:param/switch": "Member session and target membership",
  "POST /api/v1/dev/demo-album": "Local platform owner fixture only",
  "POST /api/v1/dev/login": "Local fixture only",
  "GET /api/v1/me": "Current member and own grant",
  "GET /api/v1/platform/access-session": "Platform Access identity and session binding",
  "ALL /api/v1/security": "Account security method dispatch",
  "GET /api/v1/security": "Current member security overview",
  "POST /api/v1/security": "Account security action, per-action proof and session checks",
  "GET /api/v1/status": "Public runtime summary",
};

const guardRules = {
  requireSuperAdmin: "Human Super Admin",
  ensureMemberAdmin: "Human owner, Super Admin or members capability",
  ensureOwner: "Human owner or Super Admin",
  ensureCollectionsRead: "Collection reader · content:read",
  ensureCollectionsWrite: "Collection editor · content:write",
  ensureStudioCatalogueRead: "Studio catalogue reader · content:read",
  ensureContentRead: "Editorial · content:read",
  ensureContentWrite: "Editorial · content:write",
  ensureEconomyRead: "Economy reader · economy:read",
  ensureEconomyWrite: "Economy editor · economy:write",
  ensureOps: "Operations · ops:read",
  requireNpcRead: "Member · npc:read",
  requireNpcManager: "NPC manager · npc:read + npc:write",
};

function policy(route) {
  const { method, path, guards, scopes } = route;
  if (!guards || guards.includes("astro-route")) return directRules[method + " " + path];
  const key = path.replace(/^\/api\/v1\//, "");
  if (["admin/prints/:param/review", "admin/prints/:param/link"].includes(key))
    return "Editorial · content:write + print:review";
  if (key === "admin/cards" && method === "GET")
    return "Editorial or scoped Studio catalogue reader · content:read";
  if (key === "admin/art/briefs/:param/import") return "Art runner · content:write, one card";
  if (key.startsWith("admin/art")) {
    if (method === "GET") return "Art visibility · content:read or content:write";
    if (/^admin\/art\/jobs\/(claim|:param\/(candidates|complete|fail))$/.test(key))
      return "Art runner · content:write";
    if (key === "admin/art/brand/selection") return "Human Super Admin · brand";
    return "Art editor · content:write, human for brand publication";
  }
  if (["collections", "collections/:param", "catalogue", "cards/:param", "sets"].includes(key))
    return "Public or member visibility, current catalogue";
  if (key === "pools/:param") return "Member · eligible pool, optional installation and channel";
  if (key.startsWith("admin/agents") && method === "POST") return "Human owner of this Bot";
  if (key === "me/join") return "Human album admission";
  if (key === "missions/inspect/:param") return "Human session and owned copy";
  if (key === "bots") return method === "GET" ? "Member · own Bots" : "Protected account";
  if (key === "invitations/accept") return "Protected account and matching invitation";
  if (key === "admin/bot/invitations") return "Owner or members capability";
  if (key === "admin/bot/admins/:param/revoke") return "Bot owner";
  if (key.startsWith("admin/gifts") && method !== "GET")
    return "Human economy editor · strong 15 min";
  if (key === "admin/wallets/:param/adjust") return "Human grants authority · recent strong proof";
  if (key === "admin/economy" && method !== "GET") return "Human economy editor · strong 30 min";
  if (key === "npcs/admin") return guardRules.requireNpcManager;
  if (
    ["listNpcActions", "compareNpc", "previewNpcAction"].some((name) => route.calls?.includes(name))
  )
    return guardRules.requireNpcRead;
  if (["playNpcOnce", "runNpcBatch", "setNpcStatus"].some((name) => route.calls?.includes(name)))
    return guardRules.requireNpcManager;
  const rule = guards.map((name) => guardRules[name]).find(Boolean);
  if (!rule && !scopes.length) return null;
  return [rule ?? "Member", ...scopes].join(" + ");
}

export function permission(route) {
  const rule = policy(route);
  if (!rule) throw new Error("Review permission for " + route.method + " " + route.path);
  return (
    rule +
    (route.guards?.includes("ensureStepUp") && !rule.includes("strong") ? " · human step-up" : "")
  );
}

export function effect({ method, path }) {
  if (method === "GET") return "Read";
  if (path === "/api/v1/draws/receipt") return "Receipt lookup";
  if (
    [
      "/api/v1/recycle/preview",
      "/api/v1/admin/imports/preview",
      "/api/v1/npcs/:param/preview",
      "/api/v1/npcs/:param/trade-preview",
      "/api/v1/admin/gifts/preview",
    ].includes(path)
  )
    return "Preview";
  return "Command";
}
