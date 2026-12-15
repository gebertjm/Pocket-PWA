# Architecture

## Files

| Path | Role |
| --- | --- |
| `app/index.html` | The single page: header, banners, Home and Settings views, tab bar. One inline script applies the saved theme before first paint. |
| `app/styles.css` | Mobile-first styles; light/dark via `html[data-theme]`; safe-area insets. |
| `app/app.js` | All behaviour: preferences, hash routing, install guidance, service-worker updates, backup, toasts. |
| `app/sw.js` | Service worker: precaches the shell, serves it offline, waits for explicit update acceptance. |
| `app/manifest.webmanifest`, `app/icons/` | Install metadata and icons (any + maskable + Apple). |
| `app/_headers` | Cloudflare Pages headers (CSP, `sw.js` no-cache). Not served by the app itself. |
| `scripts/serve.mjs` | Local static server; mirrors `_headers` so tests see production headers. |
| `tests/unit/` | Node test runner: precache list, versions, manifest, CSP hash, relative paths. |
| `tests/e2e/` | Playwright on iPhone 15 and Pixel 7 emulation. |

## Game: Stash & Dash

Design and rules: [GAME_PLAN.md](GAME_PLAN.md).

| Path | Role |
| --- | --- |
| `app/game/sim.js` | Pure, deterministic simulation: integer sub-pixels, fixed 60 Hz steps, no DOM, clocks or randomness. |
| `app/game/levels.js` | Level grids, placement goals and optional one-line hints. |
| `app/game/render.js` | Canvas drawing and effects (effects may use randomness; they never touch the simulation). |
| `app/game/input.js` | Touch buttons (multi-touch, sliding between directions) and keyboard → one input per step; presses shorter than a step are latched. |
| `app/game/main.js` | Level select, game loop (fixed-step accumulator), pause, results, `#/play/<id>` routes. |
| `app/game/audio.js`, `save.js` | Synthesized sound and vibration; progress in `localStorage["pocket-game-v1"]`. |

- `app.js` is an ES module and imports the game. Routes: `#/play` lists levels,
  `#/play/<id>` opens one, so the Android back button leaves a level.
- Progress `{ levels: { id: { done, gem, best } }, sound, vibrate }` is always
  passed through `sanitizeProgress`. Backups are version 2 and include it;
  version 1 backups still import and leave progress alone. **Reset app** clears
  it too.
- **Every level has two replays** in `tests/unit/solutions.js`: one finishing
  within the placement goal, one collecting the gem. Because the simulation is
  deterministic, unit tests replay them; a change to physics or a level that
  breaks either fails the tests. Replays come from `scripts/solve.mjs`, a
  best-first search over inputs (dev tool, not shipped); collect them with
  `scripts/collect-solutions.mjs`.
- **Doors (0.3.0).** `s` opens `D` and closes `d`; `t` opens `T`. A door stays
  open while any body (player, block, spring, weight, balloon) overlaps one of
  its tiles, and because a door kind shares one state, a balloon jammed into a
  ceiling `D` keeps every `D` open. Weights carried by belts can pulse a
  switch, so levels keep doors well away from switches a belt runs across.
- **Belts and balloons are part of the simulation** (`stepWeights`,
  `stepBalloons`); the solver's state key includes the three door states.
  Levels may be up to 20 rows tall; the camera scrolls vertically.
- **Touches on the controls and canvas are claimed** (`touchstart`
  `preventDefault`). Without it, iOS reads a thumb held on a direction as a
  long press: it starts a text selection, shows the magnifier and cancels the
  touch, so the controls stop responding (fixed in 0.2.1). Pointer events still
  arrive. HUD and dialog buttons are not claimed, because on iOS a claimed
  touch never becomes a click. The game screen also blocks `selectstart`, sets
  `user-select`/`-webkit-touch-callout: none` on every element, and clears any
  text selection when a level starts.

## Why no build step

The owner chose plain HTML/JS: nothing to compile, nothing to break between
dependency upgrades, and any static host can serve `app/` directly. Revisit
only if features genuinely need a bundler.

## Routing

Hash routes (`#/home`, `#/settings`). Unknown routes show Home. Hash routing
needs no server rewrites and works offline from the cached `index.html`.

## Storage

- `localStorage["pocket-preferences-v1"]`: `{ appName, theme }`, always passed
  through `sanitizePrefs` on read, write and import.
- Future feature data should go in IndexedDB with a versioned schema, and be
  included in the backup.
- Backup file: `{ format: "pocket-backup", version: 1, exportedAt, data: {
  preferences } }`. Imports reject other formats and newer versions. Exports use
  the share sheet where file sharing is supported (iOS), otherwise a download.

## Offline and updates

- `install` precaches every shell file into `pocket-shell-<VERSION>`, bypassing
  the HTTP cache. It does **not** call `skipWaiting`, except to replace a
  known-broken version (below).
- The page is cached as `./`, never `index.html`: Cloudflare redirects
  `/index.html` to `/`, and browsers refuse a redirected response for a
  navigation. Any redirected response is stored as a clean copy as a second
  guard. The local test server redirects the same way so tests catch this.
- Navigations get the cached `./`; other same-origin GETs are
  cache-first with network fallback. Cross-origin requests are untouched.
- `activate` deletes older `pocket-shell-*` caches and claims clients.
- When a new worker is waiting, the page shows **Update**. Tapping it sends
  `SKIP_WAITING`; on `controllerchange` the page reloads once. Dismissing keeps
  the old version until the next visit.
- The page asks the active worker for `{ version, ready }` to show the version
  and **Offline access: Ready**.

Releasing means bumping `VERSION` in `sw.js` (and `package.json`). Without it
the bytes of `sw.js` don't change and installed copies never update.

## Security

CSP `default-src 'self'` with a hash for the single inline theme script; no
third-party requests; all user-provided text is written with `textContent`.

## Incident: 0.1.0 broke every load after the first (2026-12-12)

0.1.0 cached `index.html`. Cloudflare served it as a redirect to `/`, and the
service worker replayed that redirect for navigations, which browsers reject.
The first visit worked; every later load failed, online or offline. The
local server didn't redirect, so the tests passed.

0.1.1 caches `./`, stores clean copies, and the test server now mirrors
Cloudflare's redirect. Recovery: a failed load still triggers the browser's
update check, and since 0.1.0's pages can't load to show the Update banner,
0.1.1 calls `skipWaiting` when it finds the `pocket-shell-0.1.0` cache
(`BROKEN_CACHES`). Chromium would activate it anyway, as no page is using the
old worker; the explicit step is insurance for Safari. A browser test installs
the frozen 0.1.0 worker (`tests/e2e/fixtures/sw-0.1.0.js`) and checks recovery.
Saved settings are in `localStorage` and are untouched.
