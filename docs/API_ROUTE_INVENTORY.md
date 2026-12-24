# HTTP API route inventory

Generated from `src/server/api/router.ts` and the direct Astro routes under `src/pages/api`. Regenerate with `pnpm api:inventory`. The inventory records the first matching branch, not a second copy of the route table.

- Dispatcher routes: **207**
- Direct Astro routes: **23**
- Shadowed or duplicate branches: **0**
- Consumer paths without a route: **0**
- OpenAPI operations without a route: **0**

`/api/v1/studio/*` is dispatched as `/api/v1/admin/*` after a live Studio role check; studio-alias branches are listed under the administrator path they execute.

The `/api/v1/admin/art/*` branches delegate to `src/server/api/art-lab-routes.ts`. That module enforces the live Art Lab role, category and collection scope, CSRF, job claim state and audit events on every request; the table below records the delegation rather than expanding the module's checks.

## How to read permissions

Start with the current Bot and represented member. A credential must still be active, unexpired and in scope. The named scopes apply to agents. They grant no role and do not replace resource ownership, invitation or collection checks. A human step-up means strong authentication within 30 minutes for the human path. A human-only operation stays unavailable through MCP even when a tool describes it.

Editorial agents represent an owner or editor. Economy agents represent an owner or economy administrator. Operations agents represent one of those three roles. Human administrators need the relevant capability. NPC management needs npc.manage or Super Admin. Collection and Studio checks include delegated global collection scope. Art access also depends on category, assignment and job ownership. Brand approval and publication need a human Super Admin with linked Access outside local development.

See [roles and capabilities](ROLES_AND_PERMISSIONS.md) for the human paths. The guard list describes router calls. The permission column includes service checks. Call names link the policy to the code.

A Bot operator can inspect status with `ops:read`. Expiring trades and processing the local outbox require both `ops:read` and `ops:maintain` for agents. Human operators need recent strong authentication. A player with both scopes still lacks the operator role.

For account security, GET overview reads the member account. POST email/request needs strong proof within 30 minutes. Authenticator enrolment starts with the member and confirmation uses a code. Verification, removal and recovery code renewal need the authenticator code. Recovery consumes one unused code. Session revocation and passkey deletion are scoped to the account, and revoking other sessions also needs the current session.

Effects describe the requested operation. A command can change state. A read, preview or receipt lookup can record request metadata such as the last time a grant was used.

## Dispatcher routes

| # | Method | Path | Guards | Permission | Effect | Request schema | Service calls | Line |
|---:|---|---|---|---|---|---|---|---:|
| 1 | GET | `/api/v1/admin/art` | — | Art visibility · content:read or content:write | Read | — | routeArtLab | 575 |
| 2 | GET | `/api/v1/admin/art/options` | — | Art visibility · content:read or content:write | Read | — | routeArtLab | 578 |
| 3 | GET | `/api/v1/admin/art/taste` | — | Art visibility · content:read or content:write | Read | — | routeArtLab | 581 |
| 4 | POST | `/api/v1/admin/art/taste` | — | Art editor · content:write, human for brand publication | Command | — | routeArtLab | 584 |
| 5 | GET | `/api/v1/admin/art/count` | — | Art visibility · content:read or content:write | Read | — | routeArtLab | 587 |
| 6 | GET | `/api/v1/admin/art/agent` | — | Art visibility · content:read or content:write | Read | — | routeArtLab | 590 |
| 7 | GET | `/api/v1/admin/art/brand` | — | Art visibility · content:read or content:write | Read | — | routeArtLab | 593 |
| 8 | POST | `/api/v1/admin/art/brand/selection` | — | Human Super Admin · brand | Command | — | routeArtLab | 596 |
| 9 | POST | `/api/v1/admin/art/briefs` | — | Art editor · content:write, human for brand publication | Command | — | routeArtLab | 604 |
| 10 | GET | `/api/v1/admin/art/briefs/:param` | — | Art visibility · content:read or content:write | Read | — | routeArtLab | 607 |
| 11 | POST | `/api/v1/admin/art/briefs/:param/generate` | — | Art editor · content:write, human for brand publication | Command | — | routeArtLab | 610 |
| 12 | POST | `/api/v1/admin/art/briefs/:param/import` | — | Art runner · content:write, one card | Command | — | routeArtLab | 610 |
| 13 | POST | `/api/v1/admin/art/jobs/claim` | — | Art runner · content:write | Command | — | routeArtLab | 619 |
| 14 | POST | `/api/v1/admin/art/jobs/:param/candidates` | — | Art runner · content:write | Command | — | routeArtLab | 627 |
| 15 | POST | `/api/v1/admin/art/jobs/:param/complete` | — | Art runner · content:write | Command | — | routeArtLab | 636 |
| 16 | POST | `/api/v1/admin/art/jobs/:param/fail` | — | Art runner · content:write | Command | — | routeArtLab | 645 |
| 17 | POST | `/api/v1/admin/art/jobs/:param/cancel` | — | Art editor · content:write, human for brand publication | Command | — | routeArtLab | 654 |
| 18 | POST | `/api/v1/admin/art/candidates/:param/feedback` | — | Art editor · content:write, human for brand publication | Command | — | routeArtLab | 663 |
| 19 | POST | `/api/v1/admin/art/candidates/:param/approve` | — | Art editor · content:write, human for brand publication | Command | — | routeArtLab | 672 |
| 20 | POST | `/api/v1/admin/art/candidates/:param/reject` | — | Art editor · content:write, human for brand publication | Command | — | routeArtLab | 681 |
| 21 | POST | `/api/v1/admin/art/candidates/:param/publish` | — | Art editor · content:write, human for brand publication | Command | — | routeArtLab | 690 |
| 22 | POST | `/api/v1/admin/art/candidates/:param/render` | — | Art editor · content:write, human for brand publication | Command | — | routeArtLab | 699 |
| 23 | GET | `/api/v1/admin/art/candidates/:param/file` | — | Art visibility · content:read or content:write | Read | — | routeArtLab | 708 |
| 24 | POST | `/api/v1/admin/art/approvals/:param/rollback` | — | Art editor · content:write, human for brand publication | Command | — | routeArtLab | 717 |
| 25 | GET | `/api/v1/collections` | — | Public or member visibility, current catalogue | Read | — | filter, listCollections, listPublicCollections | 730 |
| 26 | GET | `/api/v1/collections/:param` | — | Public or member visibility, current catalogue | Read | — | getCollection, listCollectionCards, collectionProgress | 736 |
| 27 | GET | `/api/v1/catalogue` | — | Public or member visibility, current catalogue | Read | — | get, isSafeInteger, listCards, map, activeRelease | 748 |
| 28 | GET | `/api/v1/cards/:param` | — | Public or member visibility, current catalogue | Read | — | publicCard, getCatalogueCard | 762 |
| 29 | GET | `/api/v1/sets` | — | Public or member visibility, current catalogue | Read | — | filter, listSets, map | 765 |
| 30 | GET | `/api/v1/pools` | requireScope | Member + inventory:read | Read | — | installationScopeFor, get, listEligiblePools, poolScopeFromDiscord, map | 771 |
| 31 | GET | `/api/v1/pools/:param` | — | Member · eligible pool, optional installation and channel | Read | — | installationScopeFor, get, getPoolPreview, poolScopeFromDiscord, publicPoolPreview | 804 |
| 32 | GET | `/api/v1/me/preferences` | requireScope | Member + profile:read | Read | — | getPreferences | 823 |
| 33 | PATCH | `/api/v1/me/preferences` | requireScope | Member + profile:write | Command | `{ hideTags?:array, hiddenCollectionIds?:array, reducedMotion?:boolean, soundEnabled?:boolean, sharingEnabled?:boolean, profileLook?:enum, profileBio?:string, profilePresentation?:string, profilePresentationVersion?:number }` | optional, max, nullable, positive, int, updatePreferences | 833 |
| 34 | GET | `/api/v1/me/avatar` | requireScope | Member + profile:read | Read | — | loadAccountAvatar, accountBannerView | 869 |
| 35 | POST | `/api/v1/me/avatar/default` | requireScope | Member + profile:write | Command | `{ key:string }` | max, min, setDefaultAvatar | 903 |
| 36 | POST | `/api/v1/me/avatar/discord` | requireScope | Member + profile:write | Command | — | setDiscordAvatar | 915 |
| 37 | POST | `/api/v1/me/avatar/upload` | requireScope | Member + profile:write | Command | `{ renditions?:object }` | max, min, int, optional, setUploadedAvatar | 926 |
| 38 | DELETE | `/api/v1/me/avatar` | requireScope | Member + profile:write | Command | — | removeAccountAvatar | 952 |
| 39 | POST | `/api/v1/me/banner/upload` | requireScope | Member + profile:write | Command | `{ renditions?:object }` | max, min, int, optional, setUploadedBanner | 962 |
| 40 | DELETE | `/api/v1/me/banner` | requireScope | Member + profile:write | Command | — | removeAccountBanner | 988 |
| 41 | GET | `/api/v1/wallet` | requireScope | Member + economy:read | Read | — | getWalletSummary | 999 |
| 42 | GET | `/api/v1/ledger` | requireScope | Member + economy:read | Read | — | getLedger, get | 1004 |
| 43 | GET | `/api/v1/inventory` | requireScope | Member + inventory:read | Read | — | min, max, get, getInventory, countInventory | 1009 |
| 44 | GET | `/api/v1/instances/:param` | requireScope | Member + inventory:read | Read | — | getInstance | 1037 |
| 45 | POST | `/api/v1/instances/:param/favourite` | requireScope | Member + inventory:write | Command | `{ favourite:boolean }` | toggleFavourite | 1042 |
| 46 | POST | `/api/v1/instances/:param/lock` | requireScope | Member + inventory:write | Command | `{ locked:boolean }` | setLocked | 1054 |
| 47 | GET | `/api/v1/members` | requireScope | Member + inventory:read | Read | — | listTenantMembers | 1066 |
| 48 | GET | `/api/v1/members/:param/trade-items` | requireScope | Member + inventory:read | Read | — | getMemberTradeInventory | 1071 |
| 49 | GET | `/api/v1/wishlist` | requireScope | Member + inventory:read | Read | — | getWishlist | 1082 |
| 50 | POST | `/api/v1/wishlist` | requireScope | Member + inventory:write | Command | `{ cardId:idSchema, wanted:boolean, targetVariantId?:idSchema, targetMaterialKey?:string, targetEffectKey?:string }` | optional, nullable, max, toggleWishlist | 1087 |
| 51 | POST | `/api/v1/rewards/claim` | requireScope | Member + reward:claim | Command | `{  }` | claimDailyReward | 1108 |
| 52 | POST | `/api/v1/draws/receipt` | requireScope | Member + draw:execute | Receipt lookup | `drawRequest` | installationScopeFor, readDrawReceipt | 1120 |
| 53 | POST | `/api/v1/draws` | requireScope | Member + draw:execute | Command | `drawRequest` | installationScopeFor, executeDraw, poolScopeFromDiscord | 1130 |
| 54 | POST | `/api/v1/recycle/preview` | requireScope | Member + inventory:read | Preview | `{ instanceId:idSchema }` | recyclePreview | 1157 |
| 55 | POST | `/api/v1/recycle` | requireScope | Member + recycle:write | Command | `{ instanceId:idSchema, expectedCredit:number }` | nonnegative, int, recycleCommit | 1168 |
| 56 | POST | `/api/v1/sets/:param/claim` | requireScope | Member + reward:claim | Command | `{  }` | claimSetCompletion | 1184 |
| 57 | GET | `/api/v1/trades` | requireScope | Member + trade:write | Read | — | listTrades | 1197 |
| 58 | POST | `/api/v1/trades` | requireScope | Member + trade:write | Command | `{ recipientId?:idSchema, recipientEmail?:string, proposerInstanceIds:array, recipientInstanceIds:array, expiresInHours?:number, note?:string }` | optional, max, email, min, int, createTrade | 1202 |
| 59 | GET | `/api/v1/trades/:param` | requireScope | Member + trade:write | Read | — | getTrade | 1218 |
| 60 | POST | `/api/v1/trades/:param/accept` | requireScope | Member + trade:write | Command | — | acceptTrade, declineTrade, cancelTrade | 1223 |
| 61 | POST | `/api/v1/trades/:param/decline` | requireScope | Member + trade:write | Command | — | acceptTrade, declineTrade, cancelTrade | 1223 |
| 62 | POST | `/api/v1/trades/:param/cancel` | requireScope | Member + trade:write | Command | — | acceptTrade, declineTrade, cancelTrade | 1223 |
| 63 | POST | `/api/v1/trades/expire` | ensureOps, requireScope, ensureStepUp | Operations · ops:read + ops:maintain · human step-up | Command | — | expireTrades | 1237 |
| 64 | GET | `/api/v1/gifts` | requireScope | Member + trade:write | Read | — | listGifts | 1248 |
| 65 | POST | `/api/v1/gifts` | requireScope | Member + trade:write | Command | `{ recipientEmail:string, instanceId:idSchema, note?:string }` | max, email, optional, createGift | 1253 |
| 66 | GET | `/api/v1/me/memberships` | requireScope | Member + profile:read | Read | — | getMyMemberships | 1267 |
| 67 | POST | `/api/v1/me/join` | — | Human album admission | Command | — | joinMainAlbum | 1277 |
| 68 | POST | `/api/v1/admin/members/:param/status` | ensureMemberAdmin, ensureStepUp | Human owner, Super Admin or members capability · human step-up | Command | `{ status:enum, reason:string }` | max, min, setMemberStatus | 1292 |
| 69 | GET | `/api/v1/achievements` | requireScope | Member + profile:read | Read | — | listAchievements | 1311 |
| 70 | POST | `/api/v1/achievements/evaluate` | requireScope | Member + reward:claim | Command | — | evaluateAchievements | 1316 |
| 71 | GET | `/api/v1/gifts/received` | requireScope | Member + trade:write | Read | — | listMyGiftReceipts | 1326 |
| 72 | GET | `/api/v1/shares` | requireScope | Member + profile:read | Read | — | listShareLinks | 1336 |
| 73 | POST | `/api/v1/shares` | requireScope | Member + profile:write | Command | `{ expiresInDays?:number, kind?:z, targetId?:idSchema }` | optional, max, min, int, createShareLink | 1341 |
| 74 | POST | `/api/v1/shares/:param/revoke` | requireScope | Member + profile:write | Command | — | revokeShareLink | 1356 |
| 75 | POST | `/api/v1/missions/inspect/:param` | — | Human session and owned copy | Command | — | recordOwnedInspection | 1369 |
| 76 | GET | `/api/v1/missions/daily` | requireScope | Member + missions:read | Read | — | getDailyMissions | 1379 |
| 77 | POST | `/api/v1/missions/daily/claim` | requireScope | Member + missions:claim | Command | `{ key:string }` | max, min, claimDailyMission, get | 1389 |
| 78 | GET | `/api/v1/npcs/lounge` | requireNpcRead | Member · npc:read | Read | — | listNpcProfiles | 1406 |
| 79 | GET | `/api/v1/npcs/presets` | requireNpcManager | NPC manager · npc:read + npc:write | Read | — | listNpcPresets | 1415 |
| 80 | GET | `/api/v1/npcs/admin` | — | NPC manager · npc:read + npc:write | Read | — | getNpcAdminOverview | 1424 |
| 81 | GET | `/api/v1/npcs` | requireNpcManager | NPC manager · npc:read + npc:write | Read | — | listNpcs | 1432 |
| 82 | POST | `/api/v1/npcs` | requireNpcManager | NPC manager · npc:read + npc:write | Command | `{ name:string, presetKey:string, bio?:string, avatarUrl?:string, goalCollectionId?:idSchema, poolSlug?:string, startingBalance?:number, scheduleEnabled?:boolean, intervalMinutes?:number }` | max, min, optional, nullable, int, createNpc | 1437 |
| 83 | POST | `/api/v1/npcs/batch` | requireNpcManager | NPC manager · npc:read + npc:write | Command | `{ presetKeys:array, prefix?:string, goalCollectionId?:idSchema }` | max, min, optional, nullable, createNpcBatch | 1455 |
| 84 | PATCH | `/api/v1/npcs/limits` | requireNpcManager | NPC manager · npc:read + npc:write | Command | `{ maxNpcs?:number, maxDrawsPerDay?:number, pausedAll?:boolean }` | optional, max, min, int, setNpcLimits | 1472 |
| 85 | POST | `/api/v1/npcs/run-scheduled` | requireNpcManager | NPC manager · npc:read + npc:write | Command | — | runDueNpcs | 1489 |
| 86 | GET | `/api/v1/npcs/:param` | requireNpcRead | Member · npc:read | Read | — | getNpc | 1500 |
| 87 | PATCH | `/api/v1/npcs/:param` | requireNpcManager | NPC manager · npc:read + npc:write | Command | `{ name?:string, bio?:string, avatarUrl?:string, presetKey?:string, goalCollectionId?:idSchema, poolSlug?:string, scheduleEnabled?:boolean, intervalMinutes?:number }` | optional, max, min, nullable, int, updateNpc | 1504 |
| 88 | GET | `/api/v1/npcs/:param/actions` | — | Member · npc:read | Read | — | listNpcActions | 1521 |
| 89 | GET | `/api/v1/npcs/:param/compare` | — | Member · npc:read | Read | — | compareNpc | 1524 |
| 90 | GET | `/api/v1/npcs/:param/trade-offers` | requireNpcRead | Member · npc:read | Read | — | npcTradeOffers | 1527 |
| 91 | POST | `/api/v1/npcs/:param/trade-preview` | requireScope | Member + trade:write | Preview | `{ giveInstanceIds:array, takeInstanceIds:array }` | max, min, previewNpcTrade | 1531 |
| 92 | POST | `/api/v1/npcs/:param/trades` | requireScope | Member + trade:write | Command | `{ giveInstanceIds:array, takeInstanceIds:array, idempotencyKey?:string }` | max, min, optional, createNpcTrade, get | 1543 |
| 93 | POST | `/api/v1/npcs/:param/preview` | — | Member · npc:read | Preview | — | previewNpcAction | 1564 |
| 94 | POST | `/api/v1/npcs/:param/play` | — | NPC manager · npc:read + npc:write | Command | `{ idempotencyKey?:string } (optional)` | optional, max, min, playNpcOnce | 1567 |
| 95 | POST | `/api/v1/npcs/:param/run` | — | NPC manager · npc:read + npc:write | Command | `{ count:number }` | default, max, min, int, runNpcBatch | 1574 |
| 96 | POST | `/api/v1/npcs/:param/pause` | — | NPC manager · npc:read + npc:write | Command | — | setNpcStatus | 1581 |
| 97 | POST | `/api/v1/npcs/:param/resume` | — | NPC manager · npc:read + npc:write | Command | — | setNpcStatus | 1581 |
| 98 | POST | `/api/v1/npcs/:param/retire` | — | NPC manager · npc:read + npc:write | Command | — | setNpcStatus | 1581 |
| 99 | GET | `/api/v1/npc-trades` | requireScope | Member + trade:write | Read | — | listNpcTrades | 1598 |
| 100 | GET | `/api/v1/npc-trades/:param` | requireScope | Member + trade:write | Read | — | getNpcTrade | 1603 |
| 101 | POST | `/api/v1/npc-trades/:param/confirm` | requireScope | Member + trade:write | Command | — | confirmNpcTrade | 1608 |
| 102 | POST | `/api/v1/npc-trades/:param/cancel` | requireScope | Member + trade:write | Command | — | cancelNpcTrade | 1619 |
| 103 | GET | `/api/v1/admin/cards` | ensureStudioCatalogueRead, ensureContentRead | Editorial or scoped Studio catalogue reader · content:read | Read | — | isGlobalCollectionAdmin, listCards, get, join, map, filter, has | 1632 |
| 104 | POST | `/api/v1/admin/cards` | ensureContentWrite | Editorial · content:write | Command | `cardBody` | createCard | 1685 |
| 105 | POST | `/api/v1/admin/cards/bulk` | ensureContentWrite, ensureStepUp | Editorial · content:write · human step-up | Command | `{ ids:array, status:enum }` | max, bulkSetStatus | 1696 |
| 106 | PATCH | `/api/v1/admin/cards/:param` | ensureContentWrite | Editorial · content:write | Command | `cardPatch` | updateCard | 1715 |
| 107 | DELETE | `/api/v1/admin/cards/:param` | ensureContentWrite | Editorial · content:write | Command | — | archiveCard | 1720 |
| 108 | POST | `/api/v1/admin/cards/:param/editions` | ensureContentWrite, ensureStepUp | Editorial · content:write · human step-up | Command | `{ name:string, subjectAssetId:idSchema, backgroundAssetId?:idSchema, recipeId?:idSchema, materials:array, effects?:array, variants?:object, status?:enum, parentEditionId?:idSchema, composition?:enum }` | max, min, optional, nullable, createEditionForCard | 1726 |
| 109 | GET | `/api/v1/admin/cards/:param/prints` | ensureContentRead | Editorial · content:read | Read | — | listPrintProposals, printCoverageForCard | 1779 |
| 110 | POST | `/api/v1/admin/cards/:param/prints` | ensureContentWrite, ensureStepUp | Editorial · content:write · human step-up | Command | `{ printNumber:string, role:enum, title:string, creativeDirection:string, sourceAssetId:idSchema, artworkAssetId?:idSchema, backgroundAssetId?:idSchema, rightsNote?:string, sourceRefs?:array, provenance?:record, finishKeys?:enum, status?:enum }` | max, min, optional, nullable, url, unknown, createPrintProposal | 1787 |
| 111 | POST | `/api/v1/admin/cards/:param/merge` | ensureContentWrite, ensureStepUp | Editorial · content:write · human step-up | Command | `{ targetId:idSchema }` | mergeCards | 1825 |
| 112 | GET | `/api/v1/admin/prints/:param` | ensureContentRead | Editorial · content:read | Read | — | getPrintProposal, listPrintProposalReviews | 1839 |
| 113 | PATCH | `/api/v1/admin/prints/:param` | ensureContentWrite, ensureStepUp | Editorial · content:write · human step-up | Command | `{ role?:z, title?:string, creativeDirection?:string, sourceAssetId?:idSchema, artworkAssetId?:idSchema, backgroundAssetId?:idSchema, rightsNote?:string, sourceRefs?:array, finishKeys?:enum, expectedRevision?:number, note?:string }` | optional, max, min, nullable, url, positive, int, revisePrintProposal | 1847 |
| 114 | POST | `/api/v1/admin/prints/:param/submit` | ensureContentWrite, ensureStepUp | Editorial · content:write · human step-up | Command | `{ expectedRevision?:number, note?:string }` | optional, positive, int, max, submitPrintProposal | 1886 |
| 115 | POST | `/api/v1/admin/prints/:param/review` | ensureContentWrite, ensureStepUp | Editorial · content:write + print:review · human step-up | Command | `{ decision:enum, note?:string, expectedRevision?:number }` | optional, max, positive, int, reviewPrintProposal | 1907 |
| 116 | POST | `/api/v1/admin/prints/:param/link` | ensureContentWrite, ensureStepUp | Editorial · content:write + print:review · human step-up | Command | `{ editionId:idSchema, expectedRevision?:number }` | optional, positive, int, linkApprovedEdition | 1929 |
| 117 | GET | `/api/v1/admin/recipes` | ensureContentRead | Editorial · content:read | Read | — | — | 1952 |
| 118 | POST | `/api/v1/admin/cards/:param/status` | ensureContentWrite, ensureStepUp | Editorial · content:write · human step-up | Command | `{ status:enum }` | setCardStatus | 1967 |
| 119 | GET | `/api/v1/admin/tenant` | ensureContentRead | Editorial · content:read | Read | — | getTenantPublication | 1983 |
| 120 | PATCH | `/api/v1/admin/tenant` | ensureContentWrite | Editorial · content:write | Command | `{ publicCatalogue?:boolean, blockedTags?:array }` | optional, max, updateTenantPublication | 1992 |
| 121 | GET | `/api/v1/admin/taxonomy` | ensureContentRead | Editorial · content:read | Read | — | getTaxonomy | 2008 |
| 122 | POST | `/api/v1/admin/taxonomy` | ensureContentWrite | Editorial · content:write | Command | `{ kind:enum, key:string, name:string, description?:string, parentId?:string, config?:unknown }` | max, min, optional, unknown, createTaxonomyItem | 2017 |
| 123 | DELETE | `/api/v1/admin/taxonomy/:param/:param` | ensureContentWrite | Editorial · content:write | Command | — | archiveTaxonomyItem | 2037 |
| 124 | GET | `/api/v1/admin/sets` | ensureContentRead | Editorial · content:read | Read | — | listSets | 2049 |
| 125 | POST | `/api/v1/admin/sets` | ensureContentWrite | Editorial · content:write | Command | `{ slug:string, name:string, description:string, rewardAmount:number }` | max, min, nonnegative, int, createSet | 2058 |
| 126 | PUT | `/api/v1/admin/sets/:param/members` | ensureContentWrite | Editorial · content:write | Command | `{ cardIds:array }` | max, replaceSetMembership | 2076 |
| 127 | POST | `/api/v1/admin/sets/:param/publish` | ensureContentWrite | Editorial · content:write | Command | — | publishSet | 2088 |
| 128 | POST | `/api/v1/admin/catalogue/publish` | ensureContentWrite, ensureStepUp, requireScope | Editorial · content:write + catalogue:publish · human step-up | Command | — | publishCatalogue | 2099 |
| 129 | GET | `/api/v1/admin/catalogue/status` | ensureContentRead | Editorial · content:read | Read | — | activeRelease | 2111 |
| 130 | GET | `/api/v1/admin/pools` | ensureContentRead | Editorial · content:read | Read | — | listPools | 2123 |
| 131 | POST | `/api/v1/admin/pools` | ensureContentWrite | Editorial · content:write | Command | `{ slug:string, name:string, description:string, price:number, channelKey?:string, entries:object }` | max, min, nonnegative, int, optional, positive, createPool | 2132 |
| 132 | GET | `/api/v1/admin/pools/:param` | ensureContentRead | Editorial · content:read | Read | — | getPoolDetail | 2155 |
| 133 | PATCH | `/api/v1/admin/pools/:param` | ensureContentWrite | Editorial · content:write | Command | `{ expectedRevision:number, name?:string, description?:string, price?:number, entries?:object }` | positive, int, optional, max, min, nonnegative, updatePool | 2165 |
| 134 | POST | `/api/v1/admin/pools/:param/publish` | ensureContentWrite | Editorial · content:write | Command | — | publishPool | 2189 |
| 135 | POST | `/api/v1/admin/pools/:param/retire` | ensureContentWrite | Editorial · content:write | Command | — | retirePool | 2200 |
| 136 | GET | `/api/v1/admin/wallet-recipients` | ensureEconomyWrite | Economy editor · economy:write | Read | — | listGrantRecipients | 2214 |
| 137 | GET | `/api/v1/admin/economy` | ensureEconomyRead | Economy reader · economy:read | Read | — | getEconomy | 2223 |
| 138 | PATCH | `/api/v1/admin/economy` | ensureEconomyWrite, requireRecentStrongAuth | Human economy editor · strong 30 min | Command | `{ expectedVersion:number, currencyName?:string, currencySymbol?:string, starterGrant?:number, dailyReward?:number, dailyCooldownSeconds?:number, recycleEnabled?:boolean, recycleRates?:record }` | positive, int, optional, max, min, nonnegative, updateEconomy | 2232 |
| 139 | POST | `/api/v1/admin/wallets/:param/adjust` | ensureEconomyWrite, ensureStepUp | Human grants authority · recent strong proof | Command | `{ amount:z, reason:string }` | refine, int, max, min, adjustWallet | 2260 |
| 140 | GET | `/api/v1/admin/wallets/:param` | ensureEconomyRead | Economy reader · economy:read | Read | — | getWalletSummary | 2290 |
| 141 | GET | `/api/v1/admin/audit` | ensureEconomyRead | Economy reader · economy:read | Read | — | listAudit, get | 2300 |
| 142 | GET | `/api/v1/admin/agents` | ensureOwner | Human owner or Super Admin | Read | — | listAgentGrants | 2311 |
| 143 | POST | `/api/v1/admin/agents` | ensureOwner | Human owner of this Bot | Command | `{ agentName:string, representedUserId:idSchema, scopes:array, expiresInDays:number }` | max, min, int, createAgentGrant | 2320 |
| 144 | POST | `/api/v1/admin/agents/:param/revoke` | ensureOwner | Human owner of this Bot | Command | — | revokeAgentGrant | 2338 |
| 145 | GET | `/api/v1/admin/people` | ensureOps | Operations · ops:read | Read | — | listTenantMembers | 2353 |
| 146 | GET | `/api/v1/admin/members` | ensureMemberAdmin | Human owner, Super Admin or members capability | Read | — | listMembers | 2362 |
| 147 | GET | `/api/v1/admin/team` | ensureMemberAdmin | Human owner, Super Admin or members capability | Read | — | botForTenant, listBotAdmins, listBotInvitations | 2371 |
| 148 | GET | `/api/v1/admin/assets` | ensureCollectionsRead | Collection reader · content:read | Read | — | listAssets, get | 2395 |
| 149 | POST | `/api/v1/admin/assets` | ensureCollectionsWrite, ensureStepUp, requireScope | Collection editor · content:write + import:write · human step-up | Command | — | formData, get, isGlobalCollectionAdmin, includes, safeParse, optional, parse, unknown, uploadAsset, arrayBuffer, isArray | 2406 |
| 150 | POST | `/api/v1/admin/variants/:param/back` | ensureContentWrite, requireScope | Editorial · content:write + render:write | Command | — | formData, get, createBackRenderAsset, arrayBuffer | 2503 |
| 151 | POST | `/api/v1/admin/assets/:param/derivatives` | ensureContentWrite, requireScope | Editorial · content:write + render:write | Command | — | formData, get, includes, createDerivative, arrayBuffer | 2535 |
| 152 | GET | `/api/v1/admin/assets/:param/bytes` | ensureContentRead | Editorial · content:read | Read | — | getAsset, readAsset | 2562 |
| 153 | POST | `/api/v1/admin/imports/preview` | ensureContentRead | Editorial · content:read | Preview | `importManifest` | previewImport | 2582 |
| 154 | GET | `/api/v1/admin/imports` | ensureContentRead | Editorial · content:read | Read | — | importRuns | 2593 |
| 155 | POST | `/api/v1/admin/imports` | ensureContentWrite, requireScope | Editorial · content:write + import:write | Command | `importManifest` | commitImport | 2604 |
| 156 | POST | `/api/v1/admin/renders/queue` | ensureContentWrite, requireScope | Editorial · content:write + render:write | Command | `{ force?:boolean, collection?:string }` | catch, optional, max, min, trim, createRenderJobs | 2615 |
| 157 | GET | `/api/v1/admin/jobs` | ensureOps | Operations · ops:read | Read | — | listRenderJobs, get | 2638 |
| 158 | POST | `/api/v1/admin/jobs/:param/claim` | ensureOps, requireScope | Operations · ops:read + render:write | Command | — | claimRenderJob | 2647 |
| 159 | POST | `/api/v1/admin/jobs/:param/complete` | ensureOps, requireScope | Operations · ops:read + render:write | Command | — | formData, get, isInteger, completeRenderJob, arrayBuffer | 2661 |
| 160 | POST | `/api/v1/admin/jobs/:param/fail` | ensureOps, requireScope | Operations · ops:read + render:write | Command | `{ message:string, attempt:number }` | max, min, int, failRenderJob | 2690 |
| 161 | POST | `/api/v1/admin/generation/plan` | ensureContentWrite | Editorial · content:write | Command | `{ prompt:string, model?:string, count?:number }` | max, min, optional, int, planGeneration | 2709 |
| 162 | GET | `/api/v1/admin/generation/jobs` | ensureContentRead | Editorial · content:read | Read | — | listGenerationJobs | 2728 |
| 163 | GET | `/api/v1/admin/generation/jobs/:param` | ensureContentRead | Editorial · content:read | Read | — | getGenerationJob | 2738 |
| 164 | POST | `/api/v1/admin/generation/jobs/:param/submit` | ensureContentWrite | Editorial · content:write | Command | — | submitGeneration | 2749 |
| 165 | POST | `/api/v1/admin/generation/jobs/:param/review` | ensureContentWrite | Editorial · content:write | Command | `{ decision:enum }` | reviewGeneration | 2761 |
| 166 | POST | `/api/v1/admin/generation/jobs/:param/adopt` | ensureContentWrite | Editorial · content:write | Command | — | adoptGeneration | 2774 |
| 167 | GET | `/api/v1/admin/topics` | ensureContentRead | Editorial · content:read | Read | — | listTopicPolicies | 2788 |
| 168 | POST | `/api/v1/admin/topics` | ensureContentWrite | Editorial · content:write | Command | `{ channelKey:string, name:string, excludeTags:array }` | max, min, createTopicPolicy | 2797 |
| 169 | PATCH | `/api/v1/admin/topics/:param` | ensureContentWrite | Editorial · content:write | Command | `{ active:boolean }` | setTopicPolicyActive | 2814 |
| 170 | GET | `/api/v1/admin/backup/manifest` | ensureOps | Operations · ops:read | Read | — | backupManifest | 2826 |
| 171 | POST | `/api/v1/admin/outbox/process` | ensureOps, requireScope, ensureStepUp | Operations · ops:read + ops:maintain · human step-up | Command | — | processOutbox | 2836 |
| 172 | GET | `/api/v1/ops/status` | ensureOps | Operations · ops:read | Read | — | operationsStatus | 2848 |
| 173 | GET | `/api/v1/admin/status` | ensureOps | Operations · ops:read | Read | — | operationsStatus | 2848 |
| 174 | GET | `/api/v1/bots` | — | Member · own Bots | Read | — | listBotsForUser | 2859 |
| 175 | POST | `/api/v1/bots` | ensureStepUp | Protected account · human step-up | Command | `{ name:string, slug?:string, description?:string }` | max, min, optional, createBot | 2863 |
| 176 | POST | `/api/v1/invitations/accept` | — | Protected account and matching invitation | Command | `{ token:string }` | max, min, acceptBotInvitation | 2876 |
| 177 | GET | `/api/v1/admin/bot` | ensureOps | Operations · ops:read | Read | — | botForTenant | 2885 |
| 178 | PATCH | `/api/v1/admin/bot` | ensureContentWrite | Editorial · content:write | Command | `{ aiArtEnabled:boolean }` | botForTenant, batch, bind, prepare, stringify | 2900 |
| 179 | POST | `/api/v1/admin/bot/invitations` | ensureStepUp | Owner or members capability · human step-up | Command | `{ email:string, capabilities:array, expiresInDays?:number }` | botForTenant, max, email, min, optional, int, createBotInvitation | 2946 |
| 180 | PATCH | `/api/v1/admin/bot/admins/:param` | ensureOwner, ensureStepUp | Human owner or Super Admin · human step-up | Command | `{ capabilities:array, selfGrantsEnabled:boolean, grantLimit:number, reason:string }` | botForTenant, max, min, int, validateCapabilities, includes, batch, bind, prepare, stringify, trim | 2968 |
| 181 | POST | `/api/v1/admin/bot/admins/:param/revoke` | ensureStepUp | Bot owner · human step-up | Command | — | botForTenant, revokeBotAdmin | 3075 |
| 182 | GET | `/api/v1/admin/collections` | ensureCollectionsRead | Collection reader · content:read | Read | — | listCollections | 3094 |
| 183 | POST | `/api/v1/admin/collections` | ensureCollectionsWrite, ensureStepUp | Collection editor · content:write · human step-up | Command | `{ name:string, slug?:string, description?:string, scope:enum, logoUrl?:string, bannerUrl?:string, backUrl?:string, accent?:string, status?:enum, viewAudience?:enum, sourceWork?:string, sourceContext?:string, contentAdvisory?:string, featured?:boolean }` | max, min, optional, default, createCollection | 3103 |
| 184 | GET | `/api/v1/admin/collections/:param` | ensureCollectionsRead | Collection reader · content:read | Read | — | catch, getCollection, listCollectionCards | 3132 |
| 185 | PATCH | `/api/v1/admin/collections/:param` | ensureCollectionsWrite, ensureStepUp | Collection editor · content:write · human step-up | Command | `{ name?:string, description?:string, logoUrl?:string, bannerUrl?:string, backUrl?:string, accent?:string, status?:enum, sort?:number, viewAudience?:enum, sourceWork?:string, sourceContext?:string, contentAdvisory?:string, featured?:boolean, expectedVersion?:number }` | optional, max, min, nullable, int, positive, updateCollection | 3150 |
| 186 | POST | `/api/v1/admin/collections/:param/cards` | ensureCollectionsWrite, ensureStepUp | Collection editor · content:write · human step-up | Command | `{ cardIds:array }` | max, min, addCollectionCards | 3180 |
| 187 | DELETE | `/api/v1/admin/collections/:param/cards/:param` | ensureCollectionsWrite, ensureStepUp | Collection editor · content:write · human step-up | Command | — | removeCollectionCard | 3193 |
| 188 | POST | `/api/v1/admin/collections/:param/enable` | ensureContentWrite, ensureStepUp | Editorial · content:write · human step-up | Command | `{ enabled:boolean }` | enableCollection | 3207 |
| 189 | GET | `/api/v1/admin/collections/:param/viewers` | ensureCollectionsRead | Collection reader · content:read | Read | — | listCollectionViewers | 3221 |
| 190 | POST | `/api/v1/admin/collections/:param/viewers` | ensureCollectionsWrite, ensureStepUp | Collection editor · content:write · human step-up | Command | `{ userIds:array }` | max, setCollectionViewers | 3232 |
| 191 | GET | `/api/v1/admin/collections/:param/progress` | ensureCollectionsRead | Collection reader · content:read | Read | — | collectionProgress | 3245 |
| 192 | GET | `/api/v1/admin/achievements` | ensureContentRead | Editorial · content:read | Read | — | listAchievements | 3258 |
| 193 | POST | `/api/v1/admin/achievements/backfill` | ensureContentWrite, ensureStepUp | Editorial · content:write · human step-up | Command | — | min, max, get, backfillAchievements | 3267 |
| 194 | POST | `/api/v1/admin/achievements` | ensureContentWrite, ensureStepUp | Editorial · content:write · human step-up | Command | `{ scope:enum, key:string, name:string, description:string, criteria:record, reward?:record, visibility?:enum, artKey?:string, category?:string }` | default, max, min, unknown, optional, createAchievement | 3280 |
| 195 | GET | `/api/v1/admin/gifts` | ensureEconomyRead | Economy reader · economy:read | Read | — | listAdminGiftCampaigns | 3304 |
| 196 | POST | `/api/v1/admin/gifts/preview` | ensureEconomyWrite | Human economy editor · strong 15 min | Preview | `giftSchema` | previewAdminGift | 3313 |
| 197 | POST | `/api/v1/admin/gifts` | ensureEconomyWrite, ensureStepUp | Human economy editor · strong 15 min | Command | `giftSchema` | sendAdminGift | 3329 |
| 198 | POST | `/api/v1/admin/gifts/:param/retry` | ensureEconomyWrite, ensureStepUp | Human economy editor · strong 15 min | Command | — | processGiftCampaign | 3343 |
| 199 | GET | `/api/v1/platform/overview` | requireSuperAdmin | Human Super Admin | Read | — | — | 3357 |
| 200 | GET | `/api/v1/platform/accounts` | requireSuperAdmin | Human Super Admin | Read | — | — | 3409 |
| 201 | GET | `/api/v1/platform/people` | requireSuperAdmin | Human Super Admin | Read | — | listPlatformPeople, get | 3427 |
| 202 | GET | `/api/v1/platform/roles` | requireSuperAdmin | Human Super Admin | Read | — | listPlatformRoleAssignments | 3442 |
| 203 | POST | `/api/v1/platform/roles` | requireSuperAdmin, ensureStepUp | Human Super Admin · human step-up | Command | `{ userId:idSchema, role:enum, scopes?:boolean, reason:string }` | optional, max, min, assignPlatformRole | 3451 |
| 204 | POST | `/api/v1/platform/roles/:param/revoke` | requireSuperAdmin, ensureStepUp | Human Super Admin · human step-up | Command | `{ role:enum, reason:string }` | max, min, revokePlatformRole | 3475 |
| 205 | PATCH | `/api/v1/platform/installations/:param` | requireSuperAdmin, ensureStepUp | Human Super Admin · human step-up | Command | `{ channelAllowlist?:string, gameEnabled?:boolean, websiteEnabled?:boolean, apiEnabled?:boolean, publicCatalogueEnabled?:boolean, adminGuiEnabled?:boolean, active?:boolean }` | optional, max, regex, push, stringify, replace, toLowerCase, run, bind, prepare, join | 3494 |
| 206 | POST | `/api/v1/platform/bots/:param/status` | requireSuperAdmin, ensureStepUp | Human Super Admin · human step-up | Command | `{ status:enum }` | run, bind, prepare, stringify | 3569 |
| 207 | GET | `/api/v1/platform/collections` | requireSuperAdmin | Human Super Admin | Read | — | filter, listCollections | 3611 |

## Direct Astro routes

| Method | Path | Permission |
|---|---|---|
| POST | `/api/cabinet-visit` | Same-origin visitor, empty event, edge limits |
| POST | `/api/discord/interactions` | Signed Discord interaction, installation, channel and member |
| GET | `/api/discord/interactions` | Method refused (405) |
| GET | `/api/portfolio-analytics` | Public aggregate reporting |
| GET | `/api/probe` | Public liveness |
| GET | `/api/v1/admin/access-session` | Access identity and session binding |
| POST | `/api/v1/auth/login` | Sign-in proof |
| POST | `/api/v1/auth/logout` | Current session |
| POST | `/api/v1/auth/magic-link` | Sign-in request, rate limited |
| POST | `/api/v1/auth/passkey/login/options` | Public passkey challenge |
| POST | `/api/v1/auth/passkey/login/verify` | Passkey proof and challenge |
| POST | `/api/v1/auth/passkey/register/options` | Member enrolment challenge |
| POST | `/api/v1/auth/passkey/register/verify` | Member enrolment proof and challenge |
| POST | `/api/v1/bootstrap` | Local bootstrap token |
| POST | `/api/v1/bots/:param/switch` | Member session and target membership |
| POST | `/api/v1/dev/demo-album` | Local platform owner fixture only |
| POST | `/api/v1/dev/login` | Local fixture only |
| GET | `/api/v1/me` | Current member and own grant |
| GET | `/api/v1/platform/access-session` | Platform Access identity and session binding |
| ALL | `/api/v1/security` | Account security method dispatch |
| GET | `/api/v1/security` | Current member security overview |
| POST | `/api/v1/security` | Account security action, per-action proof and session checks |
| GET | `/api/v1/status` | Public runtime summary |

## MCP tools

| Tool | Method | Path | Permission |
|---|---|---|---|
| `foilbury_status` | GET | `/api/v1/status` | Public runtime summary |
| `foilbury_whoami` | GET | `/api/v1/me` | Current member and own grant |
| `foilbury_catalogue_list` | GET | `/api/v1/admin/cards` | Editorial or scoped Studio catalogue reader · content:read |
| `foilbury_prints_list` | GET | `/api/v1/admin/cards/:param/prints` | Editorial · content:read |
| `foilbury_print_propose` | POST | `/api/v1/admin/cards/:param/prints` | Editorial · content:write · human step-up |
| `foilbury_print_submit` | POST | `/api/v1/admin/prints/:param/submit` | Editorial · content:write · human step-up |
| `foilbury_print_review` | POST | `/api/v1/admin/prints/:param/review` | Editorial · content:write + print:review · human step-up |
| `foilbury_print_link` | POST | `/api/v1/admin/prints/:param/link` | Editorial · content:write + print:review · human step-up |
| `foilbury_art_briefs` | GET | `/api/v1/admin/art/agent` | Art visibility · content:read or content:write |
| `foilbury_art_brief` | GET | `/api/v1/admin/art/briefs/:param` | Art visibility · content:read or content:write |
| `foilbury_art_feedback` | GET | `/api/v1/admin/art/agent` | Art visibility · content:read or content:write |
| `foilbury_content_create` | POST | `/api/v1/admin/cards` | Editorial · content:write |
| `foilbury_content_update` | PATCH | `/api/v1/admin/cards/:param` | Editorial · content:write |
| `foilbury_content_publish` | POST | `/api/v1/admin/cards/:param/status` | Editorial · content:write · human step-up |
| `foilbury_content_merge` | POST | `/api/v1/admin/cards/:param/merge` | Editorial · content:write · human step-up |
| `foilbury_taxonomy_list` | GET | `/api/v1/admin/taxonomy` | Editorial · content:read |
| `foilbury_taxonomy_create` | POST | `/api/v1/admin/taxonomy` | Editorial · content:write |
| `foilbury_sets_list` | GET | `/api/v1/admin/sets` | Editorial · content:read |
| `foilbury_set_publish` | POST | `/api/v1/admin/sets/:param/publish` | Editorial · content:write |
| `foilbury_pools_list` | GET | `/api/v1/admin/pools` | Editorial · content:read |
| `foilbury_pool_preview` | GET | `/api/v1/pools/:param` | Member · eligible pool, optional installation and channel |
| `foilbury_pool_update` | PATCH | `/api/v1/admin/pools/:param` | Editorial · content:write |
| `foilbury_pool_publish` | POST | `/api/v1/admin/pools/:param/publish` | Editorial · content:write |
| `foilbury_global_collections_list` | GET | `/api/v1/admin/collections` | Collection reader · content:read |
| `foilbury_global_collection_update` | PATCH | `/api/v1/admin/collections/:param` | Collection editor · content:write · human step-up |
| `foilbury_global_collection_add_cards` | POST | `/api/v1/admin/collections/:param/cards` | Collection editor · content:write · human step-up |
| `foilbury_shares_list` | GET | `/api/v1/shares` | Member + profile:read |
| `foilbury_share_create` | POST | `/api/v1/shares` | Member + profile:write |
| `foilbury_inventory_list` | GET | `/api/v1/inventory` | Member + inventory:read |
| `foilbury_wallet` | GET | `/api/v1/wallet` | Member + economy:read |
| `foilbury_reward_claim` | POST | `/api/v1/rewards/claim` | Member + reward:claim |
| `foilbury_draw_execute` | POST | `/api/v1/draws` | Member + draw:execute |
| `foilbury_missions_daily` | GET | `/api/v1/missions/daily` | Member + missions:read |
| `foilbury_mission_claim` | POST | `/api/v1/missions/daily/claim` | Member + missions:claim |
| `foilbury_recycle_preview` | POST | `/api/v1/recycle/preview` | Member + inventory:read |
| `foilbury_recycle_commit` | POST | `/api/v1/recycle` | Member + recycle:write |
| `foilbury_npc_admin` | GET | `/api/v1/npcs/admin` | NPC manager · npc:read + npc:write |
| `foilbury_npc_create` | POST | `/api/v1/npcs` | NPC manager · npc:read + npc:write |
| `foilbury_npc_preview` | POST | `/api/v1/npcs/:param/preview` | Member · npc:read |
| `foilbury_npc_play` | POST | `/api/v1/npcs/:param/play` | NPC manager · npc:read + npc:write |
| `foilbury_npc_run` | POST | `/api/v1/npcs/:param/run` | NPC manager · npc:read + npc:write |
| `foilbury_npc_lifecycle` | POST | `/api/v1/npcs/:param/pause` | NPC manager · npc:read + npc:write |
| `foilbury_npc_lifecycle` | POST | `/api/v1/npcs/:param/resume` | NPC manager · npc:read + npc:write |
| `foilbury_npc_lifecycle` | POST | `/api/v1/npcs/:param/retire` | NPC manager · npc:read + npc:write |
| `foilbury_npc_actions` | GET | `/api/v1/npcs/:param/actions` | Member · npc:read |
| `foilbury_npc_lounge` | GET | `/api/v1/npcs/lounge` | Member · npc:read |
| `foilbury_npc_trade_offers` | GET | `/api/v1/npcs/:param/trade-offers` | Member · npc:read |
| `foilbury_npc_trade_preview` | POST | `/api/v1/npcs/:param/trade-preview` | Member + trade:write |
| `foilbury_npc_trade_create` | POST | `/api/v1/npcs/:param/trades` | Member + trade:write |
| `foilbury_npc_trade_confirm` | POST | `/api/v1/npc-trades/:param/confirm` | Member + trade:write |
| `foilbury_npc_trade_cancel` | POST | `/api/v1/npc-trades/:param/cancel` | Member + trade:write |
| `foilbury_npc_trades` | GET | `/api/v1/npc-trades` | Member + trade:write |
| `foilbury_trade_list` | GET | `/api/v1/trades` | Member + trade:write |
| `foilbury_trade_create` | POST | `/api/v1/trades` | Member + trade:write |
| `foilbury_trade_accept` | POST | `/api/v1/trades/:param/accept` | Member + trade:write |
| `foilbury_gift_create` | POST | `/api/v1/gifts` | Member + trade:write |
| `foilbury_agents_list` | GET | `/api/v1/admin/agents` | Human owner or Super Admin |
| `foilbury_agent_create` | POST | `/api/v1/admin/agents` | Human owner of this Bot |
| `foilbury_agent_revoke` | POST | `/api/v1/admin/agents/:param/revoke` | Human owner of this Bot |
| `foilbury_imports_preview` | POST | `/api/v1/admin/imports/preview` | Editorial · content:read |
| `foilbury_imports_apply` | POST | `/api/v1/admin/imports` | Editorial · content:write + import:write |
| `foilbury_renders_queue` | POST | `/api/v1/admin/renders/queue` | Editorial · content:write + render:write |
| `foilbury_generation_plan` | POST | `/api/v1/admin/generation/plan` | Editorial · content:write |
| `foilbury_generation_jobs` | GET | `/api/v1/admin/generation/jobs` | Editorial · content:read |
| `foilbury_generation_submit` | POST | `/api/v1/admin/generation/jobs/:param/submit` | Editorial · content:write |
| `foilbury_generation_review` | POST | `/api/v1/admin/generation/jobs/:param/review` | Editorial · content:write |
| `foilbury_generation_adopt` | POST | `/api/v1/admin/generation/jobs/:param/adopt` | Editorial · content:write |
| `foilbury_catalogue_publish` | POST | `/api/v1/admin/catalogue/publish` | Editorial · content:write + catalogue:publish · human step-up |
| `foilbury_ops_status` | GET | `/api/v1/admin/status` | Operations · ops:read |
| `foilbury_outbox_process` | POST | `/api/v1/admin/outbox/process` | Operations · ops:read + ops:maintain · human step-up |

## Precedence check

No earlier dispatcher branch accepts a later branch's example path.

## Consumer reconciliation

All 398 browser, CLI and MCP paths resolve to a dispatcher or direct Astro route.

## OpenAPI reconciliation

All 72 documented operations resolve to a dispatcher or direct Astro route.
