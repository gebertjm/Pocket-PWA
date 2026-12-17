# Pocket — maintained by Claude Code

The owner asked Claude Code to build and run this app **on its own**. No other
coding assistant works in this repository. Read `README.md` and
`docs/ARCHITECTURE.md` before starting.

## What this is

A mobile-first, offline-first PWA in plain HTML, CSS and JavaScript. **There is
no build step**: `app/` is exactly what gets deployed. Keep it that way unless
the owner agrees to add one. No frameworks or runtime dependencies; dev
dependencies only for testing.

## Workflow

- Branch from the latest `origin/main` for each task; one focused PR per task.
- `main` is production (Cloudflare Pages deploys it), so never push to it
  directly.
- Before every push, run `npm run check` (unit + browser tests on iPhone and
  Android emulation) and report the results. Rerun when the head or base
  changes.
- Every bug fix comes with a regression test, shown failing before the fix and
  passing after. Report both.
- Rerun an intermittent failure to confirm it, then fix the test or the race.
  Never skip or weaken a test to get green.
- Claude may merge its own routine PRs once CI passes on the current head.
  The owner's standing approval (2026-12-17): for Claude's own PRs in this
  repository, merge without asking once `npm run check` and CI pass on the
  current head, then deploy `main` and check the live version. This never
  covers anyone else's PR or code taken from one.
  Ask the owner first for anything that touches production settings, secrets,
  billing, external services, or that could lose data on their devices.

## Rules that keep installed copies healthy

- **Release = bump the version.** Any change under `app/` needs `VERSION` in
  `app/sw.js` and `version` in `package.json` bumped together (a unit test
  enforces the match). Without it, installed phones never see the change.
- Every file in `app/` (except `sw.js` and `_*` host files) must be listed in
  `PRECACHE`. A unit test enforces this.
- Updates wait for the person to tap **Update**. Never call `skipWaiting()`
  without that message, except to replace a version listed in
  `BROKEN_CACHES` (one that can't show the banner; see the incident in
  `docs/ARCHITECTURE.md`).
- Cache the page as `./`, never `index.html`: Cloudflare redirects it, and a
  cached redirect breaks every navigation.
- Use relative paths only, so the app works from any subpath.
- Local data is the owner's: keep `pocket-preferences-v1` readable, migrate
  rather than reset, and bump `BACKUP_VERSION` (keeping old imports working)
  when the backup shape changes.
- No inline scripts or styles beyond the one theme script. If you change that
  script, update its `sha256-` hash in `app/_headers` (a unit test tells you the
  value).
- Design for a phone first: 44px touch targets, safe-area insets, 16px inputs
  (stops iOS zoom), light and dark themes. Check both themes at iPhone size
  when changing UI.
- Record significant decisions in `docs/ARCHITECTURE.md`.

## Game rules

- `app/game/sim.js` stays pure and deterministic: no DOM, `Date`,
  `performance.now()` or `Math.random()`. Randomness is fine in `render.js`.
- Every level keeps a passing target replay and gem replay in
  `tests/unit/solutions.js`. After changing physics or a level, re-solve it
  (`scripts/solve.mjs`) rather than loosening the test.
- Never lower a level's `target` below what a replay proves, and never remove a
  level's gem (the second star would become impossible).
- Saved progress is the owner's: keep `pocket-game-v1` readable and migrate it
  if its shape changes.
