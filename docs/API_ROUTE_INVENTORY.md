# HTTP API route inventory

Generated from `src/server/api/router.ts` and the direct Astro routes under `src/pages/api`. Regenerate with `pnpm api:inventory`. The inventory records the first matching branch, not a second copy of the route table.

- Dispatcher routes: **207**
- Direct Astro routes: **23**
- Shadowed or duplicate branches: **0**
- Consumer paths without a route: **0**
- OpenAPI operations without a route: **0**

`/api/v1/studio/*` is dispatched as `/api/v1/admin/*` after a live Studio role check; studio-alias branches are listed under the administrator path they execute.

The `/api/v1/admin/art/*` branches delegate to `src/server/api/art-lab-routes.ts`. That module enforces the live Art Lab role, category and collection scope, CSRF, job claim state and audit events on every request; the table below records the delegation rather than expanding the module's checks.

## Dispatcher routes

| # | Method | Path | Guards | Agent scopes | Request schema | Side effects | Line |
|---:|---|---|---|---|---|---|---:|
| 1 | GET | `/api/v1/admin/art` | — | — | — | reads: routeArtLab | 575 |
| 2 | GET | `/api/v1/admin/art/options` | — | — | — | reads: routeArtLab | 578 |
| 3 | GET | `/api/v1/admin/art/taste` | — | — | — | reads: routeArtLab | 581 |
| 4 | POST | `/api/v1/admin/art/taste` | — | — | — | reads: routeArtLab | 584 |
| 5 | GET | `/api/v1/admin/art/count` | — | — | — | reads: routeArtLab | 587 |
| 6 | GET | `/api/v1/admin/art/agent` | — | — | — | reads: routeArtLab | 590 |
| 7 | GET | `/api/v1/admin/art/brand` | — | — | — | reads: routeArtLab | 593 |
| 8 | POST | `/api/v1/admin/art/brand/selection` | — | — | — | reads: routeArtLab | 596 |
| 9 | POST | `/api/v1/admin/art/briefs` | — | — | — | reads: routeArtLab | 604 |
| 10 | GET | `/api/v1/admin/art/briefs/:param` | — | — | — | reads: routeArtLab | 607 |
| 11 | POST | `/api/v1/admin/art/briefs/:param/generate` | — | — | — | reads: routeArtLab | 610 |
| 12 | POST | `/api/v1/admin/art/briefs/:param/import` | — | — | — | reads: routeArtLab | 610 |
| 13 | POST | `/api/v1/admin/art/jobs/claim` | — | — | — | reads: routeArtLab | 619 |
| 14 | POST | `/api/v1/admin/art/jobs/:param/candidates` | — | — | — | reads: routeArtLab | 627 |
| 15 | POST | `/api/v1/admin/art/jobs/:param/complete` | — | — | — | reads: routeArtLab | 636 |
| 16 | POST | `/api/v1/admin/art/jobs/:param/fail` | — | — | — | reads: routeArtLab | 645 |
| 17 | POST | `/api/v1/admin/art/jobs/:param/cancel` | — | — | — | reads: routeArtLab | 654 |
| 18 | POST | `/api/v1/admin/art/candidates/:param/feedback` | — | — | — | reads: routeArtLab | 663 |
| 19 | POST | `/api/v1/admin/art/candidates/:param/approve` | — | — | — | reads: routeArtLab | 672 |
| 20 | POST | `/api/v1/admin/art/candidates/:param/reject` | — | — | — | reads: routeArtLab | 681 |
| 21 | POST | `/api/v1/admin/art/candidates/:param/publish` | — | — | — | reads: routeArtLab | 690 |
| 22 | POST | `/api/v1/admin/art/candidates/:param/render` | — | — | — | reads: routeArtLab | 699 |
| 23 | GET | `/api/v1/admin/art/candidates/:param/file` | — | — | — | reads: routeArtLab | 708 |
| 24 | POST | `/api/v1/admin/art/approvals/:param/rollback` | — | — | — | reads: routeArtLab | 717 |
| 25 | GET | `/api/v1/collections` | — | — | — | reads: filter, listCollections, listPublicCollections | 730 |
| 26 | GET | `/api/v1/collections/:param` | — | — | — | reads: getCollection, listCollectionCards, collectionProgress | 736 |
| 27 | GET | `/api/v1/catalogue` | — | — | — | reads: get, isSafeInteger, listCards, map, activeRelease | 748 |
| 28 | GET | `/api/v1/cards/:param` | — | — | — | reads: publicCard, getCatalogueCard | 762 |
| 29 | GET | `/api/v1/sets` | — | — | — | reads: filter, listSets, map | 765 |
| 30 | GET | `/api/v1/pools` | requireScope | inventory:read | — | reads: installationScopeFor, get, listEligiblePools, poolScopeFromDiscord, map | 771 |
| 31 | GET | `/api/v1/pools/:param` | — | — | — | reads: installationScopeFor, get, getPoolPreview, poolScopeFromDiscord, publicPoolPreview | 804 |
| 32 | GET | `/api/v1/me/preferences` | requireScope | profile:read | — | reads: getPreferences | 823 |
| 33 | PATCH | `/api/v1/me/preferences` | requireScope | profile:write | `{ hideTags?:array, hiddenCollectionIds?:array, reducedMotion?:boolean, soundEnabled?:boolean, sharingEnabled?:boolean, profileLook?:enum, profileBio?:string, profilePresentation?:string, profilePresentationVersion?:number }` | writes: updatePreferences; reads: optional, max, nullable, positive, int | 833 |
| 34 | GET | `/api/v1/me/avatar` | requireScope | profile:read | — | reads: loadAccountAvatar, accountBannerView | 869 |
| 35 | POST | `/api/v1/me/avatar/default` | requireScope | profile:write | `{ key:string }` | writes: setDefaultAvatar; reads: max, min | 903 |
| 36 | POST | `/api/v1/me/avatar/discord` | requireScope | profile:write | — | writes: setDiscordAvatar | 915 |
| 37 | POST | `/api/v1/me/avatar/upload` | requireScope | profile:write | `{ renditions?:object }` | writes: setUploadedAvatar; reads: max, min, int, optional | 926 |
| 38 | DELETE | `/api/v1/me/avatar` | requireScope | profile:write | — | reads: removeAccountAvatar | 952 |
| 39 | POST | `/api/v1/me/banner/upload` | requireScope | profile:write | `{ renditions?:object }` | writes: setUploadedBanner; reads: max, min, int, optional | 962 |
| 40 | DELETE | `/api/v1/me/banner` | requireScope | profile:write | — | reads: removeAccountBanner | 988 |
| 41 | GET | `/api/v1/wallet` | requireScope | economy:read | — | reads: getWalletSummary | 999 |
| 42 | GET | `/api/v1/ledger` | requireScope | economy:read | — | reads: getLedger, get | 1004 |
| 43 | GET | `/api/v1/inventory` | requireScope | inventory:read | — | reads: min, max, get, getInventory, countInventory | 1009 |
| 44 | GET | `/api/v1/instances/:param` | requireScope | inventory:read | — | reads: getInstance | 1037 |
| 45 | POST | `/api/v1/instances/:param/favourite` | requireScope | inventory:write | `{ favourite:boolean }` | writes: toggleFavourite | 1042 |
| 46 | POST | `/api/v1/instances/:param/lock` | requireScope | inventory:write | `{ locked:boolean }` | writes: setLocked | 1054 |
| 47 | GET | `/api/v1/members` | requireScope | inventory:read | — | reads: listTenantMembers | 1066 |
| 48 | GET | `/api/v1/members/:param/trade-items` | requireScope | inventory:read | — | reads: getMemberTradeInventory | 1071 |
| 49 | GET | `/api/v1/wishlist` | requireScope | inventory:read | — | reads: getWishlist | 1082 |
| 50 | POST | `/api/v1/wishlist` | requireScope | inventory:write | `{ cardId:idSchema, wanted:boolean, targetVariantId?:idSchema, targetMaterialKey?:string, targetEffectKey?:string }` | writes: toggleWishlist; reads: optional, nullable, max | 1087 |
| 51 | POST | `/api/v1/rewards/claim` | requireScope | reward:claim | `{  }` | writes: claimDailyReward | 1108 |
| 52 | POST | `/api/v1/draws/receipt` | requireScope | draw:execute | `drawRequest` | reads: installationScopeFor, readDrawReceipt | 1120 |
| 53 | POST | `/api/v1/draws` | requireScope | draw:execute | `drawRequest` | writes: executeDraw; reads: installationScopeFor, poolScopeFromDiscord | 1130 |
| 54 | POST | `/api/v1/recycle/preview` | requireScope | inventory:read | `{ instanceId:idSchema }` | reads: recyclePreview | 1157 |
| 55 | POST | `/api/v1/recycle` | requireScope | recycle:write | `{ instanceId:idSchema, expectedCredit:number }` | writes: recycleCommit; reads: nonnegative, int | 1168 |
| 56 | POST | `/api/v1/sets/:param/claim` | requireScope | reward:claim | `{  }` | writes: claimSetCompletion | 1184 |
| 57 | GET | `/api/v1/trades` | requireScope | trade:write | — | reads: listTrades | 1197 |
| 58 | POST | `/api/v1/trades` | requireScope | trade:write | `{ recipientId?:idSchema, recipientEmail?:string, proposerInstanceIds:array, recipientInstanceIds:array, expiresInHours?:number, note?:string }` | writes: createTrade; reads: optional, max, email, min, int | 1202 |
| 59 | GET | `/api/v1/trades/:param` | requireScope | trade:write | — | reads: getTrade | 1218 |
| 60 | POST | `/api/v1/trades/:param/accept` | requireScope | trade:write | — | writes: acceptTrade, declineTrade, cancelTrade | 1223 |
| 61 | POST | `/api/v1/trades/:param/decline` | requireScope | trade:write | — | writes: acceptTrade, declineTrade, cancelTrade | 1223 |
| 62 | POST | `/api/v1/trades/:param/cancel` | requireScope | trade:write | — | writes: acceptTrade, declineTrade, cancelTrade | 1223 |
| 63 | POST | `/api/v1/trades/expire` | ensureOps | — | — | writes: expireTrades | 1237 |
| 64 | GET | `/api/v1/gifts` | requireScope | trade:write | — | reads: listGifts | 1246 |
| 65 | POST | `/api/v1/gifts` | requireScope | trade:write | `{ recipientEmail:string, instanceId:idSchema, note?:string }` | writes: createGift; reads: max, email, optional | 1251 |
| 66 | GET | `/api/v1/me/memberships` | requireScope | profile:read | — | reads: getMyMemberships | 1265 |
| 67 | POST | `/api/v1/me/join` | — | — | — | writes: joinMainAlbum | 1275 |
| 68 | POST | `/api/v1/admin/members/:param/status` | ensureMemberAdmin, ensureStepUp | — | `{ status:enum, reason:string }` | writes: setMemberStatus; reads: max, min | 1290 |
| 69 | GET | `/api/v1/achievements` | requireScope | profile:read | — | reads: listAchievements | 1309 |
| 70 | POST | `/api/v1/achievements/evaluate` | requireScope | reward:claim | — | reads: evaluateAchievements | 1314 |
| 71 | GET | `/api/v1/gifts/received` | requireScope | trade:write | — | reads: listMyGiftReceipts | 1324 |
| 72 | GET | `/api/v1/shares` | requireScope | profile:read | — | reads: listShareLinks | 1334 |
| 73 | POST | `/api/v1/shares` | requireScope | profile:write | `{ expiresInDays?:number, kind?:z, targetId?:idSchema }` | writes: createShareLink; reads: optional, max, min, int | 1339 |
| 74 | POST | `/api/v1/shares/:param/revoke` | requireScope | profile:write | — | writes: revokeShareLink | 1354 |
| 75 | POST | `/api/v1/missions/inspect/:param` | — | — | — | writes: recordOwnedInspection | 1367 |
| 76 | GET | `/api/v1/missions/daily` | requireScope | missions:read | — | reads: getDailyMissions | 1377 |
| 77 | POST | `/api/v1/missions/daily/claim` | requireScope | missions:claim | `{ key:string }` | writes: claimDailyMission; reads: max, min, get | 1387 |
| 78 | GET | `/api/v1/npcs/lounge` | requireNpcRead | — | — | reads: listNpcProfiles | 1404 |
| 79 | GET | `/api/v1/npcs/presets` | requireNpcManager | — | — | reads: listNpcPresets | 1413 |
| 80 | GET | `/api/v1/npcs/admin` | — | — | — | reads: getNpcAdminOverview | 1422 |
| 81 | GET | `/api/v1/npcs` | requireNpcManager | — | — | reads: listNpcs | 1430 |
| 82 | POST | `/api/v1/npcs` | requireNpcManager | — | `{ name:string, presetKey:string, bio?:string, avatarUrl?:string, goalCollectionId?:idSchema, poolSlug?:string, startingBalance?:number, scheduleEnabled?:boolean, intervalMinutes?:number }` | writes: createNpc; reads: max, min, optional, nullable, int | 1435 |
| 83 | POST | `/api/v1/npcs/batch` | requireNpcManager | — | `{ presetKeys:array, prefix?:string, goalCollectionId?:idSchema }` | writes: createNpcBatch; reads: max, min, optional, nullable | 1453 |
| 84 | PATCH | `/api/v1/npcs/limits` | requireNpcManager | — | `{ maxNpcs?:number, maxDrawsPerDay?:number, pausedAll?:boolean }` | writes: setNpcLimits; reads: optional, max, min, int | 1470 |
| 85 | POST | `/api/v1/npcs/run-scheduled` | requireNpcManager | — | — | reads: runDueNpcs | 1487 |
| 86 | GET | `/api/v1/npcs/:param` | requireNpcRead, requireNpcManager, requireScope | — | — | reads: getNpc | 1498 |
| 87 | PATCH | `/api/v1/npcs/:param` | requireNpcRead, requireNpcManager, requireScope | — | `{ name?:string, bio?:string, avatarUrl?:string, presetKey?:string, goalCollectionId?:idSchema, poolSlug?:string, scheduleEnabled?:boolean, intervalMinutes?:number }` | writes: updateNpc; reads: optional, max, min, nullable, int | 1502 |
| 88 | GET | `/api/v1/npcs/:param/actions` | requireNpcRead, requireNpcManager, requireScope | — | — | reads: listNpcActions | 1519 |
| 89 | GET | `/api/v1/npcs/:param/compare` | requireNpcRead, requireNpcManager, requireScope | — | — | reads: compareNpc | 1522 |
| 90 | GET | `/api/v1/npcs/:param/trade-offers` | requireNpcRead, requireNpcManager, requireScope | — | — | reads: npcTradeOffers | 1525 |
| 91 | POST | `/api/v1/npcs/:param/trade-preview` | requireNpcRead, requireNpcManager, requireScope | trade:write | `{ giveInstanceIds:array, takeInstanceIds:array }` | reads: max, min, previewNpcTrade | 1529 |
| 92 | POST | `/api/v1/npcs/:param/trades` | requireNpcRead, requireNpcManager, requireScope | trade:write | `{ giveInstanceIds:array, takeInstanceIds:array, idempotencyKey?:string }` | writes: createNpcTrade; reads: max, min, optional, get | 1541 |
| 93 | POST | `/api/v1/npcs/:param/preview` | requireNpcRead, requireNpcManager, requireScope | — | — | reads: previewNpcAction | 1562 |
| 94 | POST | `/api/v1/npcs/:param/play` | requireNpcRead, requireNpcManager, requireScope | — | `{ idempotencyKey?:string } (optional)` | reads: optional, max, min, playNpcOnce | 1565 |
| 95 | POST | `/api/v1/npcs/:param/run` | requireNpcRead, requireNpcManager, requireScope | — | `{ count:number }` | reads: default, max, min, int, runNpcBatch | 1572 |
| 96 | POST | `/api/v1/npcs/:param/pause` | requireNpcRead, requireNpcManager, requireScope | — | — | writes: setNpcStatus | 1579 |
| 97 | POST | `/api/v1/npcs/:param/resume` | requireNpcRead, requireNpcManager, requireScope | — | — | writes: setNpcStatus | 1579 |
| 98 | POST | `/api/v1/npcs/:param/retire` | requireNpcRead, requireNpcManager, requireScope | — | — | writes: setNpcStatus | 1579 |
| 99 | GET | `/api/v1/npc-trades` | requireScope | trade:write | — | reads: listNpcTrades | 1596 |
| 100 | GET | `/api/v1/npc-trades/:param` | requireScope | trade:write | — | reads: getNpcTrade | 1601 |
| 101 | POST | `/api/v1/npc-trades/:param/confirm` | requireScope | trade:write | — | reads: confirmNpcTrade | 1606 |
| 102 | POST | `/api/v1/npc-trades/:param/cancel` | requireScope | trade:write | — | writes: cancelNpcTrade | 1617 |
| 103 | GET | `/api/v1/admin/cards` | ensureStudioCatalogueRead, ensureContentRead | — | — | writes: join; reads: isGlobalCollectionAdmin, listCards, get, map, filter | 1630 |
| 104 | POST | `/api/v1/admin/cards` | ensureContentWrite | — | `cardBody` | writes: createCard | 1683 |
| 105 | POST | `/api/v1/admin/cards/bulk` | ensureContentWrite, ensureStepUp | — | `{ ids:array, status:enum }` | writes: bulkSetStatus; reads: max | 1694 |
| 106 | PATCH | `/api/v1/admin/cards/:param` | ensureContentWrite | — | `cardPatch` | writes: updateCard | 1713 |
| 107 | DELETE | `/api/v1/admin/cards/:param` | ensureContentWrite | — | — | writes: archiveCard | 1718 |
| 108 | POST | `/api/v1/admin/cards/:param/editions` | ensureContentWrite, ensureStepUp | — | `{ name:string, subjectAssetId:idSchema, backgroundAssetId?:idSchema, recipeId?:idSchema, materials:array, effects?:array, variants?:object, status?:enum, parentEditionId?:idSchema, composition?:enum }` | writes: createEditionForCard; reads: max, min, optional, nullable | 1724 |
| 109 | GET | `/api/v1/admin/cards/:param/prints` | ensureContentRead, ensureContentWrite, ensureStepUp | — | — | reads: listPrintProposals, printCoverageForCard | 1777 |
| 110 | POST | `/api/v1/admin/cards/:param/prints` | ensureContentRead, ensureContentWrite, ensureStepUp | — | `{ printNumber:string, role:enum, title:string, creativeDirection:string, sourceAssetId:idSchema, artworkAssetId?:idSchema, backgroundAssetId?:idSchema, rightsNote?:string, sourceRefs?:array, provenance?:record, finishKeys?:enum, status?:enum }` | writes: createPrintProposal; reads: max, min, optional, nullable, url | 1785 |
| 111 | POST | `/api/v1/admin/cards/:param/merge` | ensureContentWrite, ensureStepUp | — | `{ targetId:idSchema }` | writes: mergeCards | 1823 |
| 112 | GET | `/api/v1/admin/prints/:param` | ensureContentRead, ensureContentWrite, ensureStepUp | — | — | reads: getPrintProposal, listPrintProposalReviews | 1837 |
| 113 | PATCH | `/api/v1/admin/prints/:param` | ensureContentRead, ensureContentWrite, ensureStepUp | — | `{ role?:z, title?:string, creativeDirection?:string, sourceAssetId?:idSchema, artworkAssetId?:idSchema, backgroundAssetId?:idSchema, rightsNote?:string, sourceRefs?:array, finishKeys?:enum, expectedRevision?:number, note?:string }` | reads: optional, max, min, nullable, url | 1845 |
| 114 | POST | `/api/v1/admin/prints/:param/submit` | ensureContentWrite, ensureStepUp | — | `{ expectedRevision?:number, note?:string }` | writes: submitPrintProposal; reads: optional, positive, int, max | 1884 |
| 115 | POST | `/api/v1/admin/prints/:param/review` | ensureContentWrite, ensureStepUp | — | `{ decision:enum, note?:string, expectedRevision?:number }` | writes: reviewPrintProposal; reads: optional, max, positive, int | 1905 |
| 116 | POST | `/api/v1/admin/prints/:param/link` | ensureContentWrite, ensureStepUp | — | `{ editionId:idSchema, expectedRevision?:number }` | writes: linkApprovedEdition; reads: optional, positive, int | 1927 |
| 117 | GET | `/api/v1/admin/recipes` | ensureContentRead | — | — | — | 1950 |
| 118 | POST | `/api/v1/admin/cards/:param/status` | ensureContentWrite, ensureStepUp | — | `{ status:enum }` | writes: setCardStatus | 1965 |
| 119 | GET | `/api/v1/admin/tenant` | ensureContentRead | — | — | reads: getTenantPublication | 1981 |
| 120 | PATCH | `/api/v1/admin/tenant` | ensureContentWrite | — | `{ publicCatalogue?:boolean, blockedTags?:array }` | writes: updateTenantPublication; reads: optional, max | 1990 |
| 121 | GET | `/api/v1/admin/taxonomy` | ensureContentRead | — | — | reads: getTaxonomy | 2006 |
| 122 | POST | `/api/v1/admin/taxonomy` | ensureContentWrite | — | `{ kind:enum, key:string, name:string, description?:string, parentId?:string, config?:unknown }` | writes: createTaxonomyItem; reads: max, min, optional, unknown | 2015 |
| 123 | DELETE | `/api/v1/admin/taxonomy/:param/:param` | ensureContentWrite | — | — | writes: archiveTaxonomyItem | 2035 |
| 124 | GET | `/api/v1/admin/sets` | ensureContentRead | — | — | reads: listSets | 2047 |
| 125 | POST | `/api/v1/admin/sets` | ensureContentWrite | — | `{ slug:string, name:string, description:string, rewardAmount:number }` | writes: createSet; reads: max, min, nonnegative, int | 2056 |
| 126 | PUT | `/api/v1/admin/sets/:param/members` | ensureContentWrite | — | `{ cardIds:array }` | writes: replaceSetMembership; reads: max | 2074 |
| 127 | POST | `/api/v1/admin/sets/:param/publish` | ensureContentWrite | — | — | writes: publishSet | 2086 |
| 128 | POST | `/api/v1/admin/catalogue/publish` | ensureContentWrite, ensureStepUp, requireScope | catalogue:publish | — | writes: publishCatalogue | 2097 |
| 129 | GET | `/api/v1/admin/catalogue/status` | ensureContentRead | — | — | reads: activeRelease | 2109 |
| 130 | GET | `/api/v1/admin/pools` | ensureContentRead | — | — | reads: listPools | 2121 |
| 131 | POST | `/api/v1/admin/pools` | ensureContentWrite | — | `{ slug:string, name:string, description:string, price:number, channelKey?:string, entries:object }` | writes: createPool; reads: max, min, nonnegative, int, optional | 2130 |
| 132 | GET | `/api/v1/admin/pools/:param` | ensureContentRead | — | — | reads: getPoolDetail | 2153 |
| 133 | PATCH | `/api/v1/admin/pools/:param` | ensureContentWrite | — | `{ expectedRevision:number, name?:string, description?:string, price?:number, entries?:object }` | writes: updatePool; reads: positive, int, optional, max, min | 2163 |
| 134 | POST | `/api/v1/admin/pools/:param/publish` | ensureContentWrite | — | — | writes: publishPool | 2187 |
| 135 | POST | `/api/v1/admin/pools/:param/retire` | ensureContentWrite | — | — | writes: retirePool | 2198 |
| 136 | GET | `/api/v1/admin/wallet-recipients` | ensureEconomyWrite | — | — | reads: listGrantRecipients | 2212 |
| 137 | GET | `/api/v1/admin/economy` | ensureEconomyRead | — | — | reads: getEconomy | 2221 |
| 138 | PATCH | `/api/v1/admin/economy` | ensureEconomyWrite, requireRecentStrongAuth | — | `{ expectedVersion:number, currencyName?:string, currencySymbol?:string, starterGrant?:number, dailyReward?:number, dailyCooldownSeconds?:number, recycleEnabled?:boolean, recycleRates?:record }` | writes: updateEconomy; reads: positive, int, optional, max, min | 2230 |
| 139 | POST | `/api/v1/admin/wallets/:param/adjust` | ensureEconomyWrite, ensureStepUp | — | `{ amount:z, reason:string }` | writes: adjustWallet; reads: refine, int, max, min | 2258 |
| 140 | GET | `/api/v1/admin/wallets/:param` | ensureEconomyRead | — | — | reads: getWalletSummary | 2288 |
| 141 | GET | `/api/v1/admin/audit` | ensureEconomyRead | — | — | reads: listAudit, get | 2298 |
| 142 | GET | `/api/v1/admin/agents` | ensureOwner | — | — | reads: listAgentGrants | 2309 |
| 143 | POST | `/api/v1/admin/agents` | ensureOwner | — | `{ agentName:string, representedUserId:idSchema, scopes:array, expiresInDays:number }` | writes: createAgentGrant; reads: max, min, int | 2318 |
| 144 | POST | `/api/v1/admin/agents/:param/revoke` | ensureOwner | — | — | writes: revokeAgentGrant | 2336 |
| 145 | GET | `/api/v1/admin/people` | ensureOps | — | — | reads: listTenantMembers | 2351 |
| 146 | GET | `/api/v1/admin/members` | ensureMemberAdmin | — | — | reads: listMembers | 2360 |
| 147 | GET | `/api/v1/admin/team` | ensureMemberAdmin | — | — | reads: botForTenant, listBotAdmins, listBotInvitations | 2369 |
| 148 | GET | `/api/v1/admin/assets` | ensureCollectionsRead | — | — | reads: listAssets, get | 2393 |
| 149 | POST | `/api/v1/admin/assets` | ensureCollectionsWrite, ensureStepUp, requireScope | import:write | — | writes: uploadAsset; reads: formData, get, isGlobalCollectionAdmin, includes, safeParse | 2404 |
| 150 | POST | `/api/v1/admin/variants/:param/back` | ensureContentWrite, requireScope | render:write | — | writes: createBackRenderAsset; reads: formData, get, arrayBuffer | 2501 |
| 151 | POST | `/api/v1/admin/assets/:param/derivatives` | ensureContentWrite, requireScope | render:write | — | writes: createDerivative; reads: formData, get, includes, arrayBuffer | 2533 |
| 152 | GET | `/api/v1/admin/assets/:param/bytes` | ensureContentRead | — | — | reads: getAsset, readAsset | 2560 |
| 153 | POST | `/api/v1/admin/imports/preview` | ensureContentRead | — | `importManifest` | reads: previewImport | 2580 |
| 154 | GET | `/api/v1/admin/imports` | ensureContentRead | — | — | reads: importRuns | 2591 |
| 155 | POST | `/api/v1/admin/imports` | ensureContentWrite, requireScope | import:write | `importManifest` | writes: commitImport | 2602 |
| 156 | POST | `/api/v1/admin/renders/queue` | ensureContentWrite, requireScope | render:write | `{ force?:boolean, collection?:string }` | writes: createRenderJobs; reads: catch, optional, max, min, trim | 2613 |
| 157 | GET | `/api/v1/admin/jobs` | ensureOps | — | — | reads: listRenderJobs, get | 2636 |
| 158 | POST | `/api/v1/admin/jobs/:param/claim` | ensureOps, requireScope | render:write | — | writes: claimRenderJob | 2645 |
| 159 | POST | `/api/v1/admin/jobs/:param/complete` | ensureOps, requireScope | render:write | — | writes: completeRenderJob; reads: formData, get, isInteger, arrayBuffer | 2659 |
| 160 | POST | `/api/v1/admin/jobs/:param/fail` | ensureOps, requireScope | render:write | `{ message:string, attempt:number }` | writes: failRenderJob; reads: max, min, int | 2688 |
| 161 | POST | `/api/v1/admin/generation/plan` | ensureContentWrite | — | `{ prompt:string, model?:string, count?:number }` | reads: max, min, optional, int, planGeneration | 2707 |
| 162 | GET | `/api/v1/admin/generation/jobs` | ensureContentRead | — | — | reads: listGenerationJobs | 2726 |
| 163 | GET | `/api/v1/admin/generation/jobs/:param` | ensureContentRead | — | — | reads: getGenerationJob | 2736 |
| 164 | POST | `/api/v1/admin/generation/jobs/:param/submit` | ensureContentWrite | — | — | writes: submitGeneration | 2747 |
| 165 | POST | `/api/v1/admin/generation/jobs/:param/review` | ensureContentWrite | — | `{ decision:enum }` | writes: reviewGeneration | 2759 |
| 166 | POST | `/api/v1/admin/generation/jobs/:param/adopt` | ensureContentWrite | — | — | writes: adoptGeneration | 2772 |
| 167 | GET | `/api/v1/admin/topics` | ensureContentRead | — | — | reads: listTopicPolicies | 2786 |
| 168 | POST | `/api/v1/admin/topics` | ensureContentWrite | — | `{ channelKey:string, name:string, excludeTags:array }` | writes: createTopicPolicy; reads: max, min | 2795 |
| 169 | PATCH | `/api/v1/admin/topics/:param` | ensureContentWrite | — | `{ active:boolean }` | writes: setTopicPolicyActive | 2812 |
| 170 | GET | `/api/v1/admin/backup/manifest` | ensureOps | — | — | reads: backupManifest | 2824 |
| 171 | POST | `/api/v1/admin/outbox/process` | ensureOps | — | — | writes: processOutbox | 2834 |
| 172 | GET | `/api/v1/ops/status` | ensureOps | — | — | reads: operationsStatus | 2844 |
| 173 | GET | `/api/v1/admin/status` | ensureOps | — | — | reads: operationsStatus | 2844 |
| 174 | GET | `/api/v1/bots` | — | — | — | reads: listBotsForUser | 2855 |
| 175 | POST | `/api/v1/bots` | ensureStepUp | — | `{ name:string, slug?:string, description?:string }` | writes: createBot; reads: max, min, optional | 2859 |
| 176 | POST | `/api/v1/invitations/accept` | — | — | `{ token:string }` | writes: acceptBotInvitation; reads: max, min | 2872 |
| 177 | GET | `/api/v1/admin/bot` | ensureOps | — | — | reads: botForTenant | 2881 |
| 178 | PATCH | `/api/v1/admin/bot` | ensureContentWrite | — | `{ aiArtEnabled:boolean }` | reads: botForTenant, batch, bind, prepare, stringify | 2896 |
| 179 | POST | `/api/v1/admin/bot/invitations` | ensureStepUp | — | `{ email:string, capabilities:array, expiresInDays?:number }` | writes: createBotInvitation; reads: botForTenant, max, email, min, optional | 2942 |
| 180 | PATCH | `/api/v1/admin/bot/admins/:param` | ensureOwner, ensureStepUp | — | `{ capabilities:array, selfGrantsEnabled:boolean, grantLimit:number, reason:string }` | reads: botForTenant, max, min, int, validateCapabilities | 2964 |
| 181 | POST | `/api/v1/admin/bot/admins/:param/revoke` | ensureStepUp | — | — | writes: revokeBotAdmin; reads: botForTenant | 3071 |
| 182 | GET | `/api/v1/admin/collections` | ensureCollectionsRead | — | — | reads: listCollections | 3090 |
| 183 | POST | `/api/v1/admin/collections` | ensureCollectionsWrite, ensureStepUp | — | `{ name:string, slug?:string, description?:string, scope:enum, logoUrl?:string, bannerUrl?:string, backUrl?:string, accent?:string, status?:enum, viewAudience?:enum, sourceWork?:string, sourceContext?:string, contentAdvisory?:string, featured?:boolean }` | writes: createCollection; reads: max, min, optional, default | 3099 |
| 184 | GET | `/api/v1/admin/collections/:param` | ensureCollectionsRead | — | — | reads: catch, getCollection, listCollectionCards | 3128 |
| 185 | PATCH | `/api/v1/admin/collections/:param` | ensureCollectionsWrite, ensureStepUp | — | `{ name?:string, description?:string, logoUrl?:string, bannerUrl?:string, backUrl?:string, accent?:string, status?:enum, sort?:number, viewAudience?:enum, sourceWork?:string, sourceContext?:string, contentAdvisory?:string, featured?:boolean, expectedVersion?:number }` | writes: updateCollection; reads: optional, max, min, nullable, int | 3146 |
| 186 | POST | `/api/v1/admin/collections/:param/cards` | ensureCollectionsWrite, ensureStepUp | — | `{ cardIds:array }` | reads: max, min, addCollectionCards | 3176 |
| 187 | DELETE | `/api/v1/admin/collections/:param/cards/:param` | ensureCollectionsWrite, ensureStepUp | — | — | reads: removeCollectionCard | 3189 |
| 188 | POST | `/api/v1/admin/collections/:param/enable` | ensureContentWrite, ensureStepUp | — | `{ enabled:boolean }` | reads: enableCollection | 3203 |
| 189 | GET | `/api/v1/admin/collections/:param/viewers` | ensureCollectionsRead | — | — | reads: listCollectionViewers | 3217 |
| 190 | POST | `/api/v1/admin/collections/:param/viewers` | ensureCollectionsWrite, ensureStepUp | — | `{ userIds:array }` | writes: setCollectionViewers; reads: max | 3228 |
| 191 | GET | `/api/v1/admin/collections/:param/progress` | ensureCollectionsRead | — | — | reads: collectionProgress | 3241 |
| 192 | GET | `/api/v1/admin/achievements` | ensureContentRead | — | — | reads: listAchievements | 3254 |
| 193 | POST | `/api/v1/admin/achievements/backfill` | ensureContentWrite, ensureStepUp | — | — | writes: backfillAchievements; reads: min, max, get | 3263 |
| 194 | POST | `/api/v1/admin/achievements` | ensureContentWrite, ensureStepUp | — | `{ scope:enum, key:string, name:string, description:string, criteria:record, reward?:record, visibility?:enum, artKey?:string, category?:string }` | writes: createAchievement; reads: default, max, min, unknown, optional | 3276 |
| 195 | GET | `/api/v1/admin/gifts` | ensureEconomyRead | — | — | reads: listAdminGiftCampaigns | 3300 |
| 196 | POST | `/api/v1/admin/gifts/preview` | ensureEconomyWrite | — | `giftSchema` | reads: previewAdminGift | 3309 |
| 197 | POST | `/api/v1/admin/gifts` | ensureEconomyWrite, ensureStepUp | — | `giftSchema` | writes: sendAdminGift | 3325 |
| 198 | POST | `/api/v1/admin/gifts/:param/retry` | ensureEconomyWrite, ensureStepUp | — | — | writes: processGiftCampaign | 3339 |
| 199 | GET | `/api/v1/platform/overview` | requireSuperAdmin | — | — | — | 3353 |
| 200 | GET | `/api/v1/platform/accounts` | requireSuperAdmin | — | — | — | 3405 |
| 201 | GET | `/api/v1/platform/people` | requireSuperAdmin | — | — | reads: listPlatformPeople, get | 3423 |
| 202 | GET | `/api/v1/platform/roles` | requireSuperAdmin | — | — | reads: listPlatformRoleAssignments | 3438 |
| 203 | POST | `/api/v1/platform/roles` | requireSuperAdmin, ensureStepUp | — | `{ userId:idSchema, role:enum, scopes?:boolean, reason:string }` | writes: assignPlatformRole; reads: optional, max, min | 3447 |
| 204 | POST | `/api/v1/platform/roles/:param/revoke` | requireSuperAdmin, ensureStepUp | — | `{ role:enum, reason:string }` | writes: revokePlatformRole; reads: max, min | 3471 |
| 205 | PATCH | `/api/v1/platform/installations/:param` | requireSuperAdmin, ensureStepUp | — | `{ channelAllowlist?:string, gameEnabled?:boolean, websiteEnabled?:boolean, apiEnabled?:boolean, publicCatalogueEnabled?:boolean, adminGuiEnabled?:boolean, active?:boolean }` | writes: replace, join; reads: optional, max, regex, push, stringify | 3490 |
| 206 | POST | `/api/v1/platform/bots/:param/status` | requireSuperAdmin, ensureStepUp | — | `{ status:enum }` | reads: run, bind, prepare, stringify | 3565 |
| 207 | GET | `/api/v1/platform/collections` | requireSuperAdmin | — | — | reads: filter, listCollections | 3607 |

## Direct Astro routes

| Method | Path |
|---|---|
| POST | `/api/cabinet-visit` |
| POST | `/api/discord/interactions` |
| GET | `/api/discord/interactions` |
| GET | `/api/portfolio-analytics` |
| GET | `/api/probe` |
| GET | `/api/v1/admin/access-session` |
| POST | `/api/v1/auth/login` |
| POST | `/api/v1/auth/logout` |
| POST | `/api/v1/auth/magic-link` |
| POST | `/api/v1/auth/passkey/login/options` |
| POST | `/api/v1/auth/passkey/login/verify` |
| POST | `/api/v1/auth/passkey/register/options` |
| POST | `/api/v1/auth/passkey/register/verify` |
| POST | `/api/v1/bootstrap` |
| POST | `/api/v1/bots/:param/switch` |
| POST | `/api/v1/dev/demo-album` |
| POST | `/api/v1/dev/login` |
| GET | `/api/v1/me` |
| GET | `/api/v1/platform/access-session` |
| ALL | `/api/v1/security` |
| GET | `/api/v1/security` |
| POST | `/api/v1/security` |
| GET | `/api/v1/status` |

## Precedence check

No earlier dispatcher branch accepts a later branch's example path.

## Consumer reconciliation

All 392 browser, CLI and MCP paths resolve to a dispatcher or direct Astro route.

## OpenAPI reconciliation

All 71 documented operations resolve to a dispatcher or direct Astro route.
