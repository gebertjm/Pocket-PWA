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
  the HTTP cache. It does **not** call `skipWaiting`.
- Navigations get the cached `index.html`; other same-origin GETs are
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
