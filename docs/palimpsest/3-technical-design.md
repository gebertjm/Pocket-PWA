# C. Technical design

> **Light spoilers:** the hidden rule is named, and no solution is given.

## 1. Principles

1. **Same stack.** Plain JavaScript modules, no build step, no new
   dependency. Nothing in the design needs more.
2. **The rules never touch the screen.** Pure functions, no DOM, no clock, no
   `Math.random()`.
3. **Rooms, documents and puzzles are data.** Adding one shouldn't mean
   editing the engine.
4. **Build only what the current stage needs.** The formats below are the
   smallest that serve the slice.

## 2. Files

This is the whole plan. Stage 1 built the parts it needed: `engine/` without
truth, rules, puzzles and history; `content/plates.js`; and in `ui/`, `hub.js`,
`expedition.js`, `plan.js`, `words.js`, `dom.js` and `inspector.js`. The bots
are in `scripts/palimpsest-bots.mjs`, so a unit test can use them.

```
app/palimpsest/
  main.js          entry: loads the save, routes between screens
  palimpsest.css
  save.js          three stores, clean-up on load, migrations
  engine/          pure
    rng.js         named random streams from one seed
    grid.js        cells, turning, fits, misfits, reachability
    conditions.js  warm, powered, daylit, dark
    cabinet.js     deck, tray, slips
    truth.js       attested rooms, the lacuna rule
    rules.js       evaluates conditions written as data
    puzzles.js     runs puzzle state machines
    expedition.js  newExpedition, apply, the can-functions
    history.js     carries lasting things from an older sheet (stage 4)
  scenes/          sketch.js (the perspective kit), pictures.js, one file a room
  content/
    plates.js  documents.js  puzzles.js  scenes.js  truth.js
  ui/
    plan.js  tray.js  scene.js  journal.js  summary.js  trestle.js
    inspector.js   developer tools, loaded only on request
scripts/
  palimpsest-check.mjs     content validator
  palimpsest-balance.mjs   bots; writes docs/palimpsest/BALANCE.md
```

`app.js` gains one route and a dynamic `import("./palimpsest/main.js")`, run on
the first visit. The other games keep loading as they do now.

**Boundaries.** `engine/` imports only from `engine/`. Content is passed in as
an argument, so tests can use tiny made-up buildings. `ui/` reads state and
sends actions. A unit test checks these import rules.

## 3. The four kinds of state

| | Expedition | World | Investigation | Content |
|---|---|---|---|---|
| **Holds** | Layout, tray, cabinet, coherence, slips, pockets, machine states | Attested rooms, tools, pinning places, solved mechanisms, opened hiding places | Evidence found, notes, links, questions, the Trestle, past plans | Plates, documents, puzzles, scenes, true places |
| **Lives** | One expedition | For good | For good | In the app's files |
| **Changed by** | The player's actions | Only by the engine's *grants* | The player's notes; the engine's *grants* | Releases |
| **Stored in** | `pocket-palimpsest-run-v1` | `pocket-palimpsest-world-v1` | `pocket-palimpsest-notes-v1` | Not saved |

`apply()` changes only the expedition. When something lasting happens it
returns a **grant**, and one function records it:

```js
const { run, grants } = apply(content, world, run, action);
// grants: [{ type: "evidence", id: "rounds-log" }, { type: "attest", id: "crossing", at: "B4", turn: 0 }]
```

**As built (1.32.0):** ink needs no grant. The engine works out which rooms
stand true from the layout, and records any that are new. Puzzles do return
grants, from `outcome()` (1.33.0), because a layout can't show their results.

So there is a single, testable place where temporary turns into permanent.
Grants are safe to apply twice, which matters if the app closes between two
writes.

## 4. Data

### A plate

```js
furnace: {
  number: "IV", name: "Furnace Room", department: "works", copies: 1,
  cells: [[0, 0], [0, 1]],            // column, row; south-west first
  doors: [[0, "E"], [1, "E"]],        // cell index, side
  windows: [],
  emits: "warm",                      // or needs: "warm", conducts: true
  onLay: null,                        // or { coherence: 5 }, { slips: 1 }
  scene: "furnace-1941",
}
```

Cost isn't stored; it follows from the number of cells.

### An expedition

```js
{
  v: 1, content: 1, seed: "K7M2QX", number: 5,
  sheets: { 1941: [{ plate: "vestibule", at: [2, 0], turn: 0 }, …] },
  coherence: 6, slips: 0, tray: ["crossing", "passage", "darkroom", "crossing"],
  cabinet: ["lodge", "records", …],
  pockets: ["negative-19"], tool: "paperweight", // and `second`, if two go along
  machines: { "dynamo-start": "running" },
  tools: ["paperweight"], held: 0, // the tray place under the paperweight, or null
  used: { cut: [] },               // doorways cut: a list since 1.35.0
                                   // and `withdrawn`, plates stamped, if any
  log: ["lay 1 furnace B1 0", "slip works", "change", "hold 1", "cut B2 N", …]
}
```

The saved layout is the truth. The log is for bug reports and for replays in
tests, and is limited to the current expedition.

Conditions (warm, powered and so on), reachable rooms and costs are always
worked out and never saved, so they can't disagree with the layout.

### Conditions as data

Puzzles, scenes and documents share one small vocabulary:

```js
{ all: [{ powered: "laboratory" }, { knows: "survey-1941" }] }
```

The slice needs `all`, `any`, `not`, `stands`, `reachable`, `warm`, `powered`,
`daylit`, `dark`, `beside`, `throughDoor`, `has`, `knows`, `attested` and
`solved`. A puzzle that needs something stranger names a function in one
registry file, so special cases are easy to find and count.

Room conditions are worked out in a fixed order: daylight and warmth, then
power, then darkness. Each step reads only earlier ones, so there is one answer
and no loops.

### A puzzle

```js
"develop-negative": {
  room: "darkroom", scope: "expedition",       // or "forever"
  start: "idle",
  steps: [
    { from: "idle", on: "use negative-19", when: { dark: "darkroom" }, to: "done",
      give: ["photo-north-front"], say: "The image comes up slowly." },
    { from: "idle", on: "use negative-19", when: { not: { dark: "darkroom" } }, to: "idle",
      say: "There is light under the door. It would spoil." },
  ],
  needs: ["negative-19"], gives: ["photo-north-front"], teaches: ["dark"],
}
```

The negative isn't used up by a failed attempt. **As built (1.33.0):** what a puzzle
needs and gives is read from its steps, so it can't disagree with them. Only
`uses` (what the player must have learned) is written down, and documents say
what they `teach`. Puzzles about order are `{ order: { begin, answer } }`.

Puzzles with a board of their own, such as the porter's keys, use a small
view module and the same state machine for "solved".

### True places

```js
truth: { 1941: [{ plate: "vestibule", at: [2, 0], turn: 0 }, …] }
```

A lay is true if its cells, doors and windows match an entry. Matching by
outcome means that a Crossing, which looks the same in all four turns, is true
in any of them.

**Players can read the source.** The solution will be in a file that anyone
could open in a browser. Hiding it properly would need a server, which isn't
worth it. The file will carry a spoiler warning.

## 5. Randomness

One seed per expedition makes several independent streams (`cabinet`,
`contents`, and so on). Adding a draw to one leaves the others alone, so old
seeds and tests survive most content changes. The cabinet is shuffled once and
plates go back to the bottom, so there is no place in a sequence to save.

## 6. Saving

**Recommendation: `localStorage`, as in the other games.** `ARCHITECTURE.md`
suggests IndexedDB for new data, so this needs the owner's agreement (decision
D4).

| | `localStorage` | IndexedDB |
|---|---|---|
| Save finishes before the app is suspended | Yes, it is synchronous | Not certain |
| Fits this data | Yes, with a budget of 300 KB | Yes, far more |
| Matches the backup code | Yes | Needs new asynchronous code |
| Good for images or recordings | No | Yes; not planned |

- **When.** After every action. Notes save half a second after typing stops,
  and when the app is hidden.
- **Budget.** Up to 200 notes of 1,000 characters and the last 40 plans. The
  game says so when a limit is near. A test fills everything and measures it.
- **Order.** Notes and world are written before the expedition, so a crash can
  repeat a harmless grant but never lose one.
- **Cleaning.** Loading drops unknown or damaged fields and keeps the rest. A
  damaged expedition is dropped without touching the other two stores.
- **Versions.** Each store has its own number and a list of steps, one per
  version, each with a saved example from that version as a test.
- **Changed content.** Each expedition records the content version. If a
  release changes a plate on the table, the expedition is brought up to date
  when every room still fits. Otherwise it closes with its summary, and all
  evidence is kept.
- **Backup.** One `palimpsest` entry holds all three. `BACKUP_VERSION` goes to
  27, and older backups still import.

## 7. Presentation

- **The plan** is one SVG, redrawn per action. 30 cells need no optimising.
- **Doors, windows and walls** come from plate data, so the picture can't
  disagree with the rules.
- **Room scenes** are drawn by code from a shared perspective kit, a few KB
  each, with named parts to touch. (The first plan was hand-made SVG of 10 to
  20 KB; code keeps doors, light and warmth true to the plan.) They load when first opened. Sizes are checked by a
  test.
- **Budget for the slice** (500 KB from 1.42.0, 600 KB from 1.45.0, 700 KB from 1.46.0, 800 KB from 1.49.0, 820 KB since 1.51.0; D14, D19, D24, D25)**:** 400 KB for all the game's files, before
  compression. This grows the app's download by about a quarter.
- **A code fix doesn't download the art again** (1.40.0): an update fetches only
  the files that changed. See "Offline and updates" in `../ARCHITECTURE.md`.
- **Resume** goes straight to the last screen, from saved state.

## 8. Adding content

To add a room:

1. Add its plate (`content/plates.js`), what is in it (`content/scenes.js`), its
   documents, and its true place if it has one.
2. `npm run room -- new <plate>` writes a first drawing: the walls, doors and
   windows where the plate has them, and a plain box for each part. It can be
   played like that, so a puzzle can be tried before anything is drawn.
3. Draw the parts in `scenes/<plate>.js`, and look with `npm run room -- <plate>`.
   It makes a sheet of the room in four states, both themes and four sizes of
   phone, and lists what is wrong: a part that's missing or drawn twice, a
   misspelt style, anything too small to tap or under something else.
4. `npm run stamp`.

The same checks run in `npm run check` for every room, with no list to keep.
Then run `node scripts/palimpsest-check.mjs`, which reports:

| Check | How |
|---|---|
| Every puzzle can be solved | Start with nothing and repeatedly add what can be reached until nothing changes. Whatever is left over is unreachable |
| No circular needs | Follows from the check above; the report prints the loop |
| Every hidden rule is taught | Each piece of knowledge a puzzle needs has something that `teaches` it, available earlier |
| Key clues aren't fragile | Each has two sources, or is permanent |
| Rooms that must stand together can | Searches for a layout within budget |
| Chance can't block a puzzle | Bots with the needed knowledge finish it in at least 95% of 200 seeds, within three expeditions |
| No permanent dead end | Nothing permanent removes an option. Checked by type: grants can only add |
| Deductions have one answer | Tries every arrangement against the clues |
| References exist | Every id is defined and used; every file is precached |

**Knowledge isn't a lock.** The validator treats facts the player learns apart
from facts the game stores. Typing a plate number without having read the
register is allowed, so a check never assumes a player *can't* know something.
What must hold is that skipping ahead never breaks anything.

## 9. Testing

| Layer | What |
|---|---|
| Unit, engine | Turning, fits, misfits, conditions, tray and deck rules, truth, lacuna |
| Unit, random play | Thousands of random legal actions: coherence never negative, no overlapping rooms, no plate lost or copied, save and load gives the same state |
| Unit, content | The validator; one solving replay per puzzle; one replay of the whole slice |
| Unit, saves | An example from every version; damaged data; the size budget |
| Bots | Written report, like Fold's; a few fast checks in CI |
| Browser | At most 12 tests per device in the slice: lay a room, suspend and resume, read and note, one puzzle, the ending, both themes, screen reader list, offline |

CI ran close to its time limit, so stage 1.0 split the browser suite into one
job per device.

## 10. Developer tools

Opened at `#/palimpsest/inspect`; never linked from the game, and not
loaded otherwise.

- Start from a seed; copy the seed and log.
- Paste a log to replay it step by step.
- Overlay conditions, reachability and misfits.
- Set coherence, slips, evidence and tools.
- Show why each condition holds.

Seeing true places needs a second tap on a button that says it spoils the
game, because the owner is also a player.

## 11. What is deliberately left out

No event bus, no entity system, no plug-in system, no content editor, no
scripting language and no server. Each would cost more than it saves at this
size. Look again if the content passes about 40 rooms.
