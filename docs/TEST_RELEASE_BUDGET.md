# Test and release budget

**Routine changes have 120 seconds from the first relevant edit through
verified production.** Include checks, integration, build, upload and affected
live verification. Run a focused regression only when the change warrants it.

- `pnpm check` and `pnpm test` run the same dependency-free release and Access
  checks. The pull-request workflow runs that command only when its inputs
  change. Use the existing targeted Worker or browser test when the affected
  behavior warrants one.
- `pnpm deploy:production` builds once. It verifies the tracked source and
  emitted artifact, checks for schema drift and concurrent releases, and
  records the previous Worker for rollback. It verifies the active version,
  build identity and public access boundaries after upload. It uses one
  deadline for preparation, upload and verification.
- Read the private `.foilbury/evidence/release-receipt-*.json` for the exact
  source, Worker version, rollback target, elapsed time and live results.
  Exercise the affected live behavior within the same budget. If upload status
  is uncertain, reconcile the active Worker before any retry.
- To carry the original start into the existing receipt, capture it when you
  start editing with `export FOILBURY_FIRST_EDIT_AT=$(node -p 'new Date().toISOString()')`.
  Keep the same value across checks, handoffs and retries. The receipt field
  `first_edit_to_release_result` includes time before the release command when
  a valid start is supplied.
  Missing or invalid timestamps are recorded as unavailable. The existing command
  deadline is unchanged. On success the recorded end is release smoke. Record
  the affected-flow result, true end time and any overrun in the owning issue.
- Schema changes use the existing backup and migration workflow. The two-minute
  ceiling does not change its data safeguards.
