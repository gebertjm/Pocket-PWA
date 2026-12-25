# A. Existing application assessment

Inspected at version 1.27.0 (`4dd1b8a`). Sizes and timings were measured in
the development container, so treat timings as relative.

## 1. What is there

Pocket is a phone-first PWA in plain HTML, CSS and JavaScript. `app/` is what
gets deployed. There is no build step, no framework and no runtime
dependency; Playwright is the main development dependency.

| Part | Where | Notes |
|---|---|---|
| Shell | `app/app.js` (490 lines) | Hash routes, theme, backup, install and update prompts |
| Stash & Dash | `app/game/` | Real-time platformer, canvas |
| Lattice and the Loom | `app/lattice/` | Turn-based boards, SVG, a large map |
| Fold | `app/fold/` | Turn-based board, seeded runs, a story campaign |
| Offline | `app/sw.js` | Precaches every file; updates wait for a tap |
| Tests | `tests/unit`, `tests/e2e` | 510 unit tests; 324 browser tests on iPhone and Android emulation |

There are 23,030 lines of JavaScript. `app/` holds about 1.6 MB, and its
JavaScript is 1.17 MB raw or about 323 KB gzipped.

**How a game is wired in.** Each game has a `[data-view]` section in
`index.html`, a route in `ROUTES`, a start-up call from `app.js`, and entries
in the backup's build, import and reset code. Every game is imported when the
app starts, whichever one is opened.

**How the turn-based games are built.** A pure rules file takes a state and an
action and returns a new state. The screen redraws from it. Randomness comes
from a seed. This is the right pattern for The Palimpsest.

## 2. What can be reused

| Need | Already here | How to use it |
|---|---|---|
| Seeded randomness, shareable codes | `rng`, `seedCode`, `parseSeed` in `app/fold/gen.js` | Import, or move to a shared file. Prefer a copy at first, so that Fold isn't touched |
| Rules apart from the screen | `app/fold/sim.js` and `app/lattice/sim.js` | Copy the pattern: `apply(state, action)`, and `canX()` functions that say why not |
| Pan and zoom by touch | `app/lattice/main.js:429–565` | Not needed for the plan, which fits the screen; useful for a journal board later |
| Two layers with a switch | Fold's decks and the Loom's Reverse | Proven on phones here; the model for historical sheets |
| A bot that plays and writes a report | `npm run balance`, `npm run balance:fold` | Copy the approach for expeditions |
| Content proved by replay | Tests in every game | Every puzzle keeps a solving replay |
| Dialogs, sheets, toasts, themes, contrast tests | `styles.css`, `themes.js` | Use the tokens and the dialog pattern |
| Tutorial marks | Fold's `data-coach` | Use sparingly; this game teaches by discovery |
| Dev server that sends the real security headers | `scripts/serve.mjs` | As is |

## 3. Limits that affect this game

1. **A fourth tab doesn't fit.** The game switcher would need about 388px. It
   has 361px on an iPhone 15, 380px on a Pixel 7 and 288px on a 320px-wide
   iPhone SE. Its markup is also repeated in three views, and its items are
   36px tall, below the project's own 44px rule. The way into games needs a
   small redesign.
2. **Every game loads at start-up.** Page load already fetches 38 files,
   1.3 MB decoded. A large fourth game would slow the opening of the other
   three.
3. **Every update downloads every file again.** The service worker precaches
   the whole app, bypassing the browser cache, for each release. That is safe
   and simple for code. With a few megabytes of room art, each small fix
   would cost a full download, and one failed file fails the whole update.
4. **`styles.css` is one 145 KB file** shared by all games.
5. **Screens tend to grow into one file.** `app/fold/main.js` is 2,696 lines.
   This game has more screens than Fold.
6. **CI is close to its limit.** Runs usually take 3.5 to 6.6 minutes, but the
   latest took 13:07 against a 15-minute limit.
7. **The storage note is out of date.** `ARCHITECTURE.md` says future data
   should go in IndexedDB. Everything built since uses `localStorage`. It
   also says the backup is version 16; the code is at 26. See decision D4.
8. **Backups are capped at 1 MiB** on import, for all games together.

## 4. Integration points

| Point | Change needed |
|---|---|
| Route | Add `palimpsest` to `ROUTES` and `TAB_OF` |
| `index.html` | One view section and one empty root element; the game builds the rest |
| Loading | `import()` the game on first visit; its own stylesheet |
| Game switcher | Replace the tab strip (decision D5) |
| Service worker | List every new file in `PRECACHE` (a unit test enforces this) |
| Backup | A `palimpsest` entry; `BACKUP_VERSION` 26 → 27; older backups still import |
| Settings | Include the game in reset; a preview switch while it is unfinished |
| Security policy | No change. Dynamic import and a second stylesheet are allowed. Inline styles are not, so SVG must use classes and attributes |

Nothing in the other three games has to change.

## 5. Technical risks

| Risk | Size | What to do |
|---|---|---|
| Art makes updates heavy | High later, low in the slice | Draw rooms as SVG; cap the slice at 400 KB; split the art cache before Act II |
| Changing `sw.js` breaks installed copies, as 0.1.0 did | Low chance, high harm | Do it alone, in its own stage, with upgrade tests |
| Save data grows without limit (notes, evidence) | Medium | A size budget, capped notes, a test that fills every field |
| iOS clears site data after long disuse | Existing | Keep backup easy to find; already true of the other games |
| Browser tests outgrow CI | High | Few, broad browser tests; test rules in unit tests; split CI into shards |
| Content rules drift into the engine | Medium | Rooms and puzzles are data, checked by a validator |
