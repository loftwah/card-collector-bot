# Foilbury specialist instructions

These instructions apply to the named task. Keep current owner holds and task permissions. Paths in code spans start at the repository root.

## Delivery showcase

The owner's Discord showcase is the running record of delivered project work.
The integrator alone announces one coherent outcome per meaningful stage, not
individual worker activity or every commit. Follow the shared
[showcase contract](https://github.com/loftwah/woodhouse-new/blob/main/docs/DISCORD_SHOWCASE.md)
tracked in [Woodhouse #171](https://github.com/loftwah/woodhouse-new/issues/171).

- Use `MERGED_TO_MAIN` for integrated code, never as a shipped claim.
  `PRODUCTION_VERIFIED` requires the actual released source/version and a real
  affected-flow live check. `DOCS_TOOLING_DONE` means non-runtime work is on
  `main` with its focused check; do not redeploy an unchanged product.
  Use `BLOCKED` or `RELEASE_FAILED` with the exact reason and next action.
- Include the project, issue/PR links and real issue state, source/version,
  what changed, why it matters, where/how to inspect it, verified scope and
  remaining limits. Include relevant inspected, public-safe screenshots when
  useful; never secrets, private content or unapproved artwork.
- Use a trusted local Woodhouse checkout, with this repository as the working
  directory: `node /path/to/woodhouse-new/scripts/showcase-delivery.mjs /path/to/public-safe-event.json --send`.
  Omit `--send` for the default dry run; inspect the result first. Never
  download and execute moving remote code. Check the canonical implementation
  is available and verified before use; these instructions are not send proof.
- `WOODHOUSE_DISCORD_CHANNEL` is a secret webhook URL, not a numeric channel ID
  (`WOODHOUSE_DISCORD_WEBHOOK_URL` is an optional alias). Supply it through
  the actual runtime's shared host environment/private store, never tracked
  files, payloads, screenshots or logs. Missing configuration/send failure is a
  notification fault to report, not a reason to block an otherwise safe product
  release or claim the notification succeeded. Reconcile uncertain sends before
  retrying; do not duplicate posts.
- Keep issue/release evidence authoritative and preserve this project's release,
  safety and explicit hold boundaries. Do not add GitHub Actions, infrastructure
  or a second deployment system for announcements.

## Image generation and artwork

The owner has explicitly rejected the earlier flat vector avatar set, the
procedural paper render and any "designed in code" substitute for real
character artwork. Do not ship SVG avatars, flat geometric portraits or
procedural stand-ins. When the task calls for character or illustration work,
use the configured image models, inspect the actual output and iterate.

**Current card-art production decision (2026-11-12): generate the whole
card in Codex ImageGen.** Prompts and an owner-selected set reference keep
cards consistent. Give ImageGen the real character art, actual collection mark
and exact catalogue copy. Generate finished fronts and matching backs,
including visibly distinct finishes and special editions. Use Studio for
side-by-side comparisons, recorded selections and publication. Keep existing
layered work as a comparison and for already published prints; it is no
longer a requirement for new cards.

Read [the artwork prompts](ARTWORK_PROMPTS.md) before starting a batch.
Use the same reference-led approach for icons, covers, banners and brand art.
The catalogue, exact copy, provenance, audience and issued-copy history still
belong to Foilbury.

- **Exact copy:** put the card name, role, collection, rarity, finish, print
  code (when verified) and provenance in the prompt word for word. Do not
  invent other lettering, Japanese text, fake serials, watermarks or official
  marks. Inspect the actual output at 400, 214 and 128 px. A card with
  gibberish or invented text is a failed card; regenerate or fix the prompt.
- **Real references:** use the real source subject and the real collection
  mark. If the selected model cannot accept an image reference, say so and use
  the closest authorized method; do not silently degrade to a text-only card or
  a different provider.
- **Models:** Use native Codex ImageGen. Record the exact resolved model and
  seed only if the tool reports them. Any separately billed API or alternate
  provider requires its own recorded authority.
- **Record provenance:** model, prompt, references, seed, dimensions, SHA-256,
  audience, `official:false`, status and cost. No silent provider fallback and
  no silent top-up.
- **Runner boundary:** generation runs in the local/worker agent, never in the
  public Worker. For production, use the existing trusted production-agent and
  Cloudflare Access service-token workflow; never commit the token or put it in
  a payload, screenshot or log.
- **Art Lab surface:** an image-first proof wall, not a text dashboard. Cards
  and candidates lead in a masonry grid; brief titles, status and spend are
  small captions. Creation, filters, intent, jobs and metadata are progressive
  disclosure. Do not add repeated page headings, explanatory paragraphs or a
  dashboard of equal-weight text cards above the work.
- Generate one base character, then edit that exact base for family variants so
  the character, paper, lighting and palette stay coherent. Review identity
  work at 32, 64, 128 and 256 pixels and in a circular Discord crop. For cards,
  review at 750, 400, 214 and 128. Record the model and prompts in the relevant
  domain doc. See `docs/IMAGE_MODELS.md`, `docs/ART_LAB.md` and
  `docs/ACCOUNT_IDENTITY.md`.
