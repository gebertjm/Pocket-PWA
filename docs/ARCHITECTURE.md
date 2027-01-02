# Architecture

## Files

| Path | Role |
| --- | --- |
| `app/index.html` | The single page: header, banners, Home and Settings views, tab bar. One inline script applies the saved mode and colour theme before first paint. |
| `app/styles.css` | Mobile-first styles; light/dark via `html[data-theme]`, colour themes via `[data-palette]`; safe-area insets. |
| `app/themes.js` | The colour themes Settings offers, and colour helpers (`themeColors`, `mix`). |
| `app/app.js` | Shell behaviour: preferences, hash routing, install guidance, service-worker updates, backup, toasts. |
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

## Game: Lattice (0.4.0; tutorial stages 4–7 in 0.5.0; Part 2 in 0.6.0)

Design and rules: [LATTICE_PLAN.md](LATTICE_PLAN.md).

| Path | Role |
| --- | --- |
| `app/lattice/sim.js` | Pure rules: graph parsing, moves, certain fights, attune/upgrade, keys, runes and links, currents, crumbling bridges, seals, waxing foes, gears, patrols, flanks, thorns, stars. `apply` returns a new state, so undo is a stack of states. |
| `app/lattice/levels.js` | Chapters (grouped; all are "Tutorial stages" for now) and stages: node positions (era column, row), kinds, edges, dashed links, par. |
| `app/lattice/main.js` | Level list, SVG board, pan/zoom, node sheet, undo, results, `#/lattice/<id>` routes. Reuses Stash & Dash's sound and its sound/vibration settings. |
| `app/lattice/save.js` | Progress `{ levels: { id: { done, relic, best } } }` in `localStorage["pocket-lattice-v1"]`; which stages are open (`latticePrereq`) and where "Next stage" goes (`latticeNext`). |

- **Optional chapters (0.5.1).** Masterworks (chapter 3) is a side path, so
  the jump in difficulty doesn't hold up the new mechanics. Unlocking is
  derived from saved wins (each stage names the one stage before it on its
  path), never stored, so no save changed shape and players already part-way
  through Masterworks simply find chapter 4 open.
- **Part 2 mechanics (0.6.0).** Gears, patrols, flanks and thorns all live in
  `sim.js`. A gear's spokes are ordinary entries in `edges` (kind `spoke`)
  whose openness depends on the gear's turn, kept as a mark; a full turn
  deletes the mark so equal states stay equal. `arrival()` is the one place
  that works out a step's cost in order (thorns, then any patrol met, then
  the node's foe), and both `moveBlocker` and `apply` use it, so the sheet's
  preview and the result can't disagree. Patrol positions follow from
  `steps`, so the solver's state key gains `steps % clock`; the dominance
  argument below still holds within one phase of the clock.
- **Edges have kinds (0.5.0).** `a-b`, `a>b` (current) and `a~b` (crumbles).
  `parseLevel` keeps `adj` (who is next to whom, for socket bonuses) apart
  from `moves` (where you can step, `[to, edge]`); a fallen bridge is a mark
  under the edge's token, so the solver's state key covers it with no change.
  Waxing foes read `steps`, which the state key leaves out: that's safe
  because the breadth-first search reaches each state first at its fewest
  steps, and fewer steps never makes a foe stronger.
- Every game lives under the Play tab. Since 1.39.0 the tab opens a list of games
  (`#/games`), and each game's page has a way back to it; a fourth name didn't fit
  the switcher that used to sit at the top of each. `#/play` is still Stash &
  Dash, so old links work.
- **Turn-free and deterministic** rather than real-time: the board is a graph,
  and it suits tapping on a phone. Since a state is small, a breadth-first
  search (`scripts/lattice-solve.mjs`) proves each level's fewest steps, which
  is its par. `tests/unit/lattice-solutions.js` holds a fewest-steps replay and
  a relic replay for every level.
- **Board touches are claimed** (`touchstart`/`touchmove` `preventDefault`,
  0.4.1). iOS Safari ignores `touch-action` on SVG, so a drag became a page
  gesture, the board got `pointercancel` and couldn't be panned past the first
  view. Pointer events still arrive, and taps are read from them (not clicks).
  A browser test mimics iOS by removing `touch-action` from the board.
- **The board's size comes from a stage `div`** (0.4.2). iOS Safari resolved
  the SVG's `height: 100%` against the whole screen instead of its grid row,
  so the board ran down behind the sheet; the view, measuring that oversized
  SVG, thought it already showed most of the board and allowed only a little
  panning. Now `#lattice-stage` takes the grid row and the SVG is absolutely
  positioned in it with its width and height set in pixels from the stage
  (`sizeBoard`). Everything is measured from the stage, and a
  `ResizeObserver` refits when it changes. A browser test mimics iOS by
  giving the SVG `height: 100vh`, then drags to bring the Warden into view.
- The board is SVG, built once per level and restyled by class each move, so
  the themes are plain CSS. Node colours come from per-kind custom properties.
- Backups are version 3 and add `lattice`; versions 1 and 2 still import and
  leave Lattice progress alone. **Reset app** clears it.

## Game: Lattice, the Loom (0.7.0)

Design: [LOOM_PLAN.md](LOOM_PLAN.md).

| Path | Role |
| --- | --- |
| `app/lattice/loom-map.js` | The era I map, built from a short table of lanes and crossroads: node positions in map units, kinds, threads (plain, tidal, exit, shuttle spokes), costs, and charm and root text. |
| `app/lattice/loom.js` | Pure Loom rules, like `sim.js`: Thread, the Beat, tides and shuttles, walking, weaving, holding, travel, recall, trial access and results, and `sanitizeLoom`. |
| `app/lattice/trials.js` | The 16 trials, one per trial node, in the stage format plus warden `exit`s and per-charm `pars`. |
| `app/lattice/loom-save.js` | The Loom save in `localStorage["pocket-loom-v1"]`, when the Loom opens, and the tutorial facts it needs (`loomContext`). |
| `app/lattice/loom-ui.js` | The Loom screen (`#/loom`): SVG map, pan and zoom, sheet, and the entry card on the Lattice page. |

- **Trials play on the stage board.** `#/loom/<id>[/<charm>]` starts a trial
  in `main.js` with that charm, so trials get every board feature for free.
  A win records the result in the Loom save and offers "Back to the Loom".
  Both screens check access again from the saves, so an address can't skip
  ahead or bring a charm you don't own.
- **Charms are rules in `sim.js`** (`createState(level, { charm })`): Ferryman
  and Mason act on their own; Linchpin and Second wind are actions (`.t`,
  `.w` in replays). `charmUsed` is in the solver's state key. A trial's par
  for a loadout is `parFor(level, charm)`.
- **Several wardens per stage**, each with a distinct `exit`; beating any one
  wins and records `s.exit`. A lone warden needs no exit (all tutorial stages).
- **Thread is derived, not stored**: earned from stars, caches and seals,
  minus `spent`. A save holds only `{ at, beat, spent, woven, trials }`;
  everything else follows from the map, so `sanitizeLoom` can check it.
- **The Beat is the Loom's only clock.** Tides and shuttles are functions of
  `beat`, never stored, so a save can't disagree with the map. Recall is
  free and takes no Beat, so no Beat can strand the Needle.
- **The Loom opens after chapter 7**, the end of the tutorial's first part:
  the Tides lane opens then, and the other lanes open with the Part 2
  chapters they need.
- Backups are version 4 and add `loom`; versions 1–3 still import and leave
  the Loom alone. **Reset app** clears it.

## Game: Lattice, the Loom era II, the Weft (0.8.0)

Design: [LOOM_PLAN.md](LOOM_PLAN.md#era-ii-the-weft) and the "The Loom: Era
II, the Weft" design doc. 0.8.0 builds the north of the Weft: Gatefield, the
Ramparts and the Shoals, joined to era I by the Gate and two Warden stairs.

| Path | Role |
| --- | --- |
| `app/lattice/loom-map.js` | Adds Gatefield and the reaches, built from one reach template (`REACH_NODES`, `REACH_THREADS`) placed by `REACHES` (the Shoals mirrored); long threads (`>` tide, `*` knot, `^` stair); Drifters; Doctrines and Weft costs. |
| `app/lattice/loom.js` | Adds Beats per Weft step, the Fray, Springs, Doctrines, Knots and Keys, Drifters and skirmishes, approaches, and a time-aware route search (`walkStates`). |
| `app/lattice/weft-trials.js` | The 11 Weft trials (10 and The First Weave, an Ordeal) and the 2 Drifter skirmishes. |
| `app/lattice/weft-pars.js` | Generated: each Weft trial's par for every approach, charm and Fray level. |

- **Walking in the Weft takes Beats**, so routes are found by a search over
  (node, Beat): tides, shuttles and Drifters move while you walk. States that
  repeat a whole `period` (the lcm of every cycle, 40) later are pruned, and
  results are cached per state object. The sheet previews each route's Beats
  and the Fray on arrival, and the map lights it.
- **The Fray is derived**, like Thread: `floor((beat − gateBeat) / 10)` (14
  with the Patient Hand), less one per Spring woven and per Ordeal cleared,
  clamped to 0–4. It adds to Weft wardens' might only (`createState(level,
  { fray })`), so the same trial gets harder the longer you take.
- **Pars are a table**, `parTable[approach][charm][fray]`, proven by the
  solver (`--weft --write`) at every Fray level and approach. A charm row is
  kept only where it beats the plain par. An Ordeal has no par: its third
  star is a win with no charm.
- **Approaches** are trial terms (`at`, `open`, `down` in the trial's
  `approaches`), chosen by the side you enter from. `goToTrial` walks there
  and pays the Beats before the board opens.
- **Two new charms are sim rules**: Undertow flips a one-way edge (`.f:a>b`
  in replays) and Vanguard fights the weakest guard first.
- **Keys are derived**: each Weft Warden's relic, each Ordeal and the
  Locksmith root give one; each Knot untied spends one. The save stores only
  `untied`.
- **Drifters** walk fixed loops (functions of the Beat, like tides). You
  can't enter the node a Drifter stands on or its next step; beating its
  skirmish removes it for good (`drifters` in the save).
- **0.8.0 choices against the design doc**: only the two north stairs and
  their reaches are built (the south stairs, the Gleaner and the ring road
  come in 0.9.0); one charm slot until 0.9.0; Doctrines' costs use 0.8.0
  mechanics (Swift: holding costs 1 more; Patient: Springs don't lower the
  Fray; Thrifty: Weft charms and roots cost 1 more); 5 Knots and 4 Keys in
  the north.
- **Saves migrate**: a 0.7.0 save gains `gateBeat` (the Beat it loads at, if
  the Gate is already woven), `doctrine`, `paces`, `untied` and `drifters`.
  Backups are version 5; version 4 Looms import and migrate the same way.

## Game: Lattice, the Loom era II, the south of the Weft (0.9.0)

0.9.0 finishes the Weft: the Foundry above the Clockwarden and the Tangle
above the Wildwarden (two more Warden stairs), the ring road down both sides,
and the Hollow between the south reaches, with The Long Count and the Gate of
the Pattern. `weft-trials.js` now holds 24 trials (13 new: 5 per south reach,
two in the Hollow and The Long Count) and 3 skirmishes (the Gleaner is new).

- **Two charm slots in the Weft.** The sim's state holds `charms` (in
  `CHARMS` order) and `used`, replacing `charm`/`charmUsed`. `parFor` takes a
  charm, a list or null and returns the lowest of the plain row, each
  charm's row and the pair's row (`charmKey`, "a+b"). The solver writes a
  pair row only where it beats both singles; routes are `#/loom/<id>/a+b`.
  Era I trials keep one slot; the Thrifty Hand keeps one in the Weft too
  (`charmSlots`).
- **Escapement and Briarwalk** are sim rules: Escapement is a `wait` action
  (`.e` in replays) that lets patrols step and every gear turn a notch;
  Briarwalk makes thorns free.
- **Snags** (`a=b` in the map) cost Thread instead of a Beat. Route searches
  skip them unless asked (`{ snags: true }`), so the screen never spends
  Thread on its own: it offers "by the Snag" as a second button wherever it
  is quicker than the free way. `walkRoute` and `approach` report the toll.
- **Frayed threads** hold for 2 crossings, then snap until mended (2✦, free
  with the Mender root). The save stores only `worn` (crossings per thread);
  the route search counts crossings along each path, so a route never plans
  to cross a thread more often than it still holds.
- **Motifs**: weaving all four of a reach's motif nodes gives a bonus at the
  start of every Weft trial (`createState(level, { bonus })`); they're
  derived from `woven`, like Thread.
- **The Long Count** is an Ordeal (`ordeal: "count"`) whose third star is a
  win at Fray 1 or lower (`thirdStar`). **The Gate of the Pattern** was
  built but shut until era III (0.10.0 opens it).
- **Doctrine costs are the design doc's own** now that their mechanics
  exist: Swift, holding costs 1 more; Patient, Snags cost 2; Thrifty, one
  charm slot in Weft trials. Springs lower the Fray for every Doctrine (by 2
  with Mender until 1.2.0; see the balance pass).
- **The south X trials** have no road from Gatefield: they're entered from
  their reach's road cache, and their "on" exit leads down to the Hollow.
- **A cleared trial is a woven node** (0.9.1): its sheet offers "Walk here"
  beside "Play again", so going back never means replaying it. Replays are
  only for stars, other exits and a better best.
- **Saves migrate**: a 0.8.0 save gains `worn: {}`. Backups are version 6;
  versions 4 and 5 import and migrate the same way.

## Game: Lattice, the Loom era III, the Pattern (0.10.0)

0.10.0 opens the Gate of the Pattern (3 reach seals) and builds the first
two regions of era III: **the Threshold**, a small maze just past the Gate,
and **the Selvage**, a ring of floats round the edge of the cloth with the
Selvagewarden in its south yard: 73 nodes, most of them bare passages. The
map is drawn as text (`PATTERN_FACE` in `loom-map.js`, parsed by
`parseMaze`): each character cell is a node, a link or a float bead, so the
labyrinth can grow to the planned 240 nodes without hand-placing each one.

- **The Dark is derived, never stored.** `seenSet` is everything within
  sight (1 thread, 2 with Lamplighter, 3 round a woven Beacon) of what you've
  woven in the Pattern or its Gate. The screen hides unseen nodes and any
  thread with an unseen end; nothing in the save says what was seen.
- **The Spool and the line.** The state holds `line` (the path from the last
  Anchor to the Needle) and `cut`. `lineStep` is the one rule for what a step
  does: onto the line winds it back, off an Anchor starts a new line, onto an
  Anchor is always allowed, anything else pays out a length and is refused
  past `spoolLength` (12, +6 Bobbin, +2 per Pattern Warden relic, +2 for the
  Selvage motif, −2 per Fray level above 1; at least `SPOOL_MIN`, which the
  map is checked against: no node is further from an Anchor). Reel in is
  free; tie off stores a laid line (`laid[pair] = path`) that runs Anchor to
  Anchor in 1 Beat.
- **The search carries the line.** Walk states are keyed by node, Beat in
  the period, swift parity, line and cut, so a route never plans a step the
  Spool won't allow and may reel in (0 Beats) or run a laid line (1 Beat) on
  the way. That multiplies states, so the search is lazy (`walkIter` grows it
  one Beat at a time and `approach`/`walkRoute` stop at the first hit), and
  the period only counts Drifters still walking. A greedy weave of the whole
  Pattern takes about a second and a half.
- **Waiting is free anywhere in the Pattern**, and there is no Recall. Both
  follow from the line: without Recall you must never be stranded waiting for
  a tidal float or a Drifter, and an early test map did strand the Needle
  in a dead end beside the Unpicker's road. The Gate of the Pattern counts as
  a waystone, so you can travel there and back.
- **Beats in the Pattern count half toward the Fray** (`deep` counts them;
  `fray` subtracts half). The Fray also shortens the Spool, so a slow walk
  still costs reach.
- **The Unpicker** is a Drifter with `cuts`: standing on your line, it cuts
  it there; you keep the part to you, which reaches no Anchor until you step
  onto one. Its skirmish removes it like any Drifter.
- **The step pad** (`stepBlocker`/`step`) takes one thread at a time and
  weaves what it steps onto. The screen sets neighbours out by compass (a
  float by the way it leaves) round a Wait button, and the view follows the
  Needle; the map button zooms out to all you've seen. Tapping a seen node
  still offers Weave or Walk by the quickest route.
- **The Selvagewarden** sits in `weft-trials.js` with the Weft's trials, so
  `lattice-solve.mjs --weft --write` proves its 4 approaches × charms × Fray
  levels too. Its first relic gives a Key and 2 Spool lengths.
- **Saves migrate**: a 0.9 save gains `deep: 0, line: [], cut: false,
  laid: {}`. `sanitizeLoom` drops Pattern progress without its Gate, laid
  lines that don't run Anchor to Anchor along threads, and a line that isn't
  a path ending where you stand. Backups are version 7; 4–6 import and
  migrate the same way.

## Game: Lattice, the Loom era III, the Heddles and the Floats (0.11.0)

0.11.0 adds two regions inside the Selvage ring: **the Heddles** (32 nodes,
west) and **the Floats** (28 nodes, east), each joined only to the Selvage.
The Pattern is now 133 nodes. The proposal planned 53 for this phase; the
two regions needed the extra room to hold their mechanics without dead
ends, and later phases shrink to keep the total near 240. The proposal's
root "Catch" is named **Grip** here, because a catch is already a kind of
node, and the gear charm is **Unwind**, because the Weft already has a
patrol called the Ratchet.

- **Treadle sets.** A link digit in `PATTERN_FACE` (`1`–`3`) makes a set
  thread (`kind: "set"`); `L.sets` lists each region's sets. A set thread is
  open while its set is raised (`raisedSet`, from `st.treadles`; the first
  set by default) or while a laid line runs along it (`heldPairs`), so tying
  off is how you keep a way open. Stepping or weaving onto a treadle
  presses it (`press`). The Heddle-hook root works a treadle next to you
  from where you stand for 1 Beat (`hookBlocker`/`hook`).
- **Treadles are leaves.** Every treadle hangs off one thread. The planner
  never routes *through* a treadle that isn't raised (pressing it would
  change the map mid-route), so a treadle on a corridor made some routes
  impossible to plan. A unit test checks the leaf rule, and a search over
  (node, raised set) checks that no setting can shut you in.
- **The map as last seen.** `st.memo` holds only the set threads your map
  has wrong: `{pair: what you believe}`. After a press, tie-off or cut,
  `remap` clears anything in view (`inView`: your sight round where you
  stand plus lit Beacons) or unseen, and records the rest that changed.
  Every walk passes through `look`, which clears what comes into view. Plans
  use belief (`canCross(..., believe)`); `follow` runs a plan for real and
  stops before a thread that turns out closed, returning `wrong: pair` so
  the screen can say why (`wrong` is never saved). Storing only the wrong
  beliefs keeps saves small and means an empty memo is a true map. The
  Heddles motif keeps it empty.
- **Rides and eddies.** `buildExits` turns each float into exits: a `ride`
  carries you from one end to the other past any eddies, and with Grip a
  `grip` exit stops at each eddy too. Each exit is `{to, t, threads}`, and
  the search, the pad, lines and laid lines all move by exits, so a ride is
  one length of line and one Beat (none with the Floats motif). Eddies sit on
  straight one-way floats (checked when parsing) so a ride never turns back
  on itself.
- **Search cost.** The walk search no longer keys states by the whole line:
  the key is node, phase, parity, line start and cut, and a state is kept
  only if its line is shorter than any seen with that key. Pattern nodes
  use the Pattern's own tide period (8) rather than the whole Loom's. With
  the bigger map this took a full search from about 18,000 states and 600
  ms to about 7,000 and 150 ms.
- **Charms never hurt.** *Unwind* turns a gear you stand on back a notch,
  once (Linchpin's opposite, script token `.b`). A first draft made every
  gear you stepped onto turn back instead; that could make a trial worse
  and even unwinnable, which breaks the par table's rule that a charm's par
  is never above the plain one (where a charm doesn't beat the plain par
  the solver proves the row with the plain replay, which then failed). So
  it became a choice, like every other charm. *Oar* lets you go against a
  current for 1 HP when the Ferryman isn't ready (the Ferryman goes first).
  The solver tries Unwind wherever a trial has spokes and Oar wherever it
  has one-way edges.
- **The Heddlewarden and the Floatwarden** join `weft-trials.js`, three
  approaches each, tuned with the same hill climb as the Weft's trials.
- **Saves migrate**: a 0.10 save gains `treadles: {}` and `memo: {}`.
  `sanitizeLoom` drops unknown sets and any memo entry that isn't a set
  thread, isn't a boolean, or matches what is true. Backups are version 8;
  4–7 import and migrate the same way.

## Game: Lattice, the Loom era III, the Reverse (0.12.0)

0.12.0 adds the Pattern's second layer, **the Reverse**, under the Face:
**the Underweave** (65 nodes, under the Heddles and the Floats and round
under the Selvagewarden's yard) and **the Knotwork** (26, under the Heart).
Five stitches join the layers, each a new spur node on the Face with its
twin below. The Pattern is now 229 nodes (96 new, not the proposal's 83:
the Reverse needed the room for every node to sit within the shortest
Spool of an Anchor without its own Anchor on every corner).

- **Layers.** `PATTERN_REVERSE` is drawn like the Face (from row 6, by
  `parseMaze`'s `top`), with prefix `r`, and every Pattern node carries
  `layer: "face"` or `"reverse"`. Positions repeat across layers, so the
  "no two nodes share a spot" tests are per layer. Two new link characters
  in maze drawings: `~` (frayed) and `x` (a Knot).
- **Stitches.** A stitch thread (`"a/b"`, `kind: "stitch"`) joins two
  `stitch` nodes at one spot on different layers (checked when parsing).
  `stepCost` and `stepOnto` make it cost no Beat; it still pays out a
  length of line, so the Spool and the "within reach of an Anchor" test
  treat it as any thread.
- **Sight.** `sightPast` cuts sight to 0 across a stitch: from a stitch
  you see its twin and no further, unless the Underweave motif is woven
  (`perks().underweave`). Both `seenSet` and `inView` use it.
- **Hidden trials.** A trial with `hidden` is `revealed` once a node next
  to it is woven (or it's cleared). Until then the screen draws and
  describes it as a passage. Nothing else about it is hidden: since you
  only reach it from a neighbour, the rules never need to know.
- **Trial rewards.** A trial's `charm` joins `ownedCharms` once it's
  cleared, and its `eases` adds to `frayRelief`. The Blind Weave gives
  **Signet** (seals ask 2 less of you, never below 1: `sealNeed`) and the
  Lost Stitch gives **Picklock** (once, a lock opens without a key; a key
  you hold is used first). Both can only help, so the par table's "a
  charm's par is never above the plain one" still holds; the solver tries
  Signet wherever a trial has a seal and Picklock wherever it has a lock,
  which added rows to some Weft trials' tables. Era I trials keep their
  hand-set `pars`, so the new charms don't change them.
- **Keys.** Eras I and II earn 7 Keys for 10 Knots, so none are left over.
  The four Pattern Wardens (Selvage, Heddles, Floats and now the
  Underwarden) give 4, and the Knotwork has 3 Knots, which leaves 1. So in
  1.0.0 the Heart's Knots must open with Warden seals, not Keys, or there
  won't be enough. A unit test does this accounting.
- **The Moth** walks a ring of eight in the Underweave (so the Pattern's
  period stays 8). It has `hidden: true`: the screen draws it only while
  it's in view. To the rules it's an ordinary Drifter, beaten in a
  skirmish.
- **The screen.** Each layer is an SVG group of its threads and nodes. The
  shown layer goes on top and the other is faded (and can't be tapped), so
  stitches line up. The view follows the Needle's layer after every move,
  and the layer button (shown once you've seen the Reverse) switches it.
  Stitch threads aren't drawn (they have no length); the pad shows them as
  a full-width "Down, stitch to the Reverse" or "Up, stitch to the Face"
  button. Knot and frayed marks now hide in the Dark like other threads.
- **No save change.** The new state is all derived (layers, reveals,
  rewards), so `BACKUP_VERSION` stays 8.

## Game: Lattice, the Loom era III, the Heart (1.0.0)

1.0.0 finishes era III with **the Heart**: 21 nodes in the middle of the
Face round **The Whole Cloth**, and a 3-node spur up to it from the
Knotwork lore on the Reverse. The Pattern is 253 nodes (162 on the Face,
91 on the Reverse). The proposal's "24 for the Heart" counted the spur
with the Face; the totals match.

- **Walled in.** On the Face no thread crosses into the Heart: its only way
  in is the stitch at p11_9, from the Reverse. A unit test checks this.
- **Heart Knots.** A new link character, `+` in maze drawings (`"a%b"` in
  thread lists), makes a Knot with `heart: true`. `untieBlocker` asks for a
  Pattern Warden's seal (`heartSeals`: Pattern seals held, less Heart Knots
  untied), not a Key; `keys` now counts only the other Knots against what
  you've earned. There are four Pattern Wardens for three Heart Knots, so
  any three will do. This is why 0.12.0's Key accounting left one over.
- **The Whole Cloth** is an Ordeal (`ordeal: "cloth"`): no par, four
  approaches (from the four ways into the middle of the spiral), and every
  region's mechanics on one board: a gear, a lock and key, a seal, a
  crumble, a patrol. It starts at 8 HP and 2 more per **Pattern** root
  (`ordealHp`). The other Ordeals count every root, which would start this
  one past 30 HP. The solver proves a win at 8 HP from every approach at
  every Fray. The third star is a win with all 16 Pattern motifs found:
  `createState` takes `whole`, which the screen sets from
  `patternRecords`, and `thirdStar` reads it.
- **The end of the era.** Once The Whole Cloth is cleared (`heartDone`),
  `seenSet` returns every Pattern node, and the trial node counts as a
  waystone (`isStone`: `heart: true`), linked to the Gate of the Pattern
  and the other waystones. Travel into the Pattern starts your line at the
  node you land on (cut unless it's an Anchor), and you may only travel
  from a woven node.
- **Records.** `crossing`: Beats in the Pattern (`deep`) the first time you
  stand in the Heart, set by `reachHeart`, which wraps every step and
  weave. `seenAtEnd`: how many Pattern nodes you'd seen when you first won
  The Whole Cloth, recorded by `recordTrial`. Motifs found are derived.
  `patternRecords` gathers them; the Gate's and the Heart's sheets show
  them.
- **The Searching Hand**, a fourth Doctrine (`pattern: true`), opens once
  the Gate of the Pattern is woven: 1 more thread of sight in the Pattern
  (`sightOf`), and a Spool 4 shorter. The Fray's cuts still stop at
  `SPOOL_MIN`, so at Fray 4 it costs nothing more. Doctrines can now be
  changed at the Gate of the Pattern as well as the Doctrine node, so
  you needn't walk back through the Weft for it. When you give it up, every
  woven Pattern node goes into `searched`, which keeps the sight it gave
  there, so your map doesn't shrink.
- **Saves.** `searched`, `crossing` and `seenAtEnd` are new, so
  `BACKUP_VERSION` is 9. `sanitizeLoom` keeps `searched` only for woven
  Pattern nodes (and the Gate), `crossing` only if it's no more than `deep`
  and a Heart node is woven, and `seenAtEnd` only if The Whole Cloth is won
  and it fits the Pattern. Older saves start with none.

## Game: Lattice, the Loom after era III, the Crossing (1.1.0)

1.1.0 adds **the Crossing**, the proposal's after-the-era replay: once The
Whole Cloth is won, begin it at the Gate of the Pattern and walk to the
Heart again with the map dark and no laid lines, scored against par.

- **A run** is `st.run`: `{ start (the Beat it began), par, laid (your
  laid lines, put by), seen (nodes stood on this run) }`. `beginCrossing`
  sets it, clears `laid` and `memo` and starts your line at the Gate.
  `crossed` runs after every move (`step`, `walk`, `weave`, `reelIn`): it
  adds what you passed to `seen`, ends the run in the Heart (keeping
  `crossBest`, `{ beats, par }`, if quicker), and gives it up if you left
  the Pattern. `recall` and `abandonCrossing` give it up too. Giving up or
  finishing always puts the laid lines back.
- **The dark.** On a run `seenSet` is worked out from `run.seen` alone
  (sight round each node, a Beacon's ring only if you stood on it), not
  from what's woven, and not lit by The Whole Cloth. The walk planner
  (`grow`) won't route through a Pattern node you haven't seen, so tap-to-walk
  can't find the way for you.
- **While on a run** there is no travel, tying off, changing Doctrine,
  playing trials or fighting Drifters (`"crossing"`): each would change
  what par was worked out for. A cleared trial can still be walked through
  from its sheet.
- **Par** is `crossingRoute`: a search like the walk planner's (states by
  node, point in the cycle, Swift pace, line Anchor and cut, keeping the
  shortest line), but knowing the whole map, with holds (free in the
  Pattern), treadles (stepped on or worked with the Heddle-hook, the raised
  sets part of the state) and walks through cleared trials, and no laid
  lines. It's worked out when the run begins, for that save at that Beat,
  so Doctrine, roots, Motifs, Drifters still walking and the Fray all
  count. Every route it finds is real (a unit test replays them through
  the rules, for three Doctrines, Drifters walking or not, four start
  Beats); like the planner's pruning, it could rarely miss a quicker route
  that winds its line back on itself, so a run under par is possible in
  principle and is simply recorded.
- **Speed.** The search calls `fray` for every state, and `frayRelief`
  scans every node, so it took about a second. `frayWith` takes the relief
  worked out once; the search now takes under 0.1 s in Node.
- **Saves.** `run` and `crossBest` are new: `BACKUP_VERSION` 10. A run
  is kept only with The Whole Cloth won and you in the Pattern or at its
  Gate; if it can't stand, its laid lines go back into `laid`, so none are
  ever lost.

## Tool: the Loom's balancing bot (after 1.1.0)

`scripts/loom-balance.mjs` checks the Loom as a whole, where the trial
solvers check one trial at a time. Decisions:

- **A bot, not a formula.** Thread, Beats, the Fray and the Spool feed each
  other (Beats raise the Fray, the Fray shortens the Spool and raises pars,
  Springs lower it), so the tool plays the game through the real rules in
  `loom.js` rather than modelling them. It plays greedily: the nearest
  thing it can do, each era's gate and the Heart left for last, a Knot
  untied only when a node needs it, waiting only for what time can lift (a
  tide, a shuttle, a Drifter), never for the Spool, since waiting only
  raises the Fray. It knows the map, brings no charms and takes no Snags, so
  its Beats are a lower bound for a careful player. It never explores the
  Dark, so the Searching Hand only costs it.
- **Profiles** vary what a player wins (every star; relics only; just the
  win plus the Wardens' relics for the Keys), the Doctrine and the tutorial
  stars. A profile that runs out of Thread goes back for missing stars, and
  the report counts them.
- **Plain data.** A run is JSON (no Maps or states), so each profile runs in
  its own process, four at a time; the whole run takes about four minutes.
  The unit test checks only the static analyses and era I, which take
  seconds.
- **The report is generated.** `docs/LOOM_BALANCE.md` is rewritten by
  `--write` and never edited by hand; recommendations go in pull requests.
  A static check that every Pattern node lies within the shortest Spool
  (`SPOOL_MIN`) of an Anchor is also a unit test, so a map change can't
  shut a node away at Fray 4.

## Game: Lattice, the Loom's balance pass (1.2.0)

The balancing tool's first run (`docs/LOOM_BALANCE.md`) flagged five things;
the owner approved all five fixes.

- **The Fray is banked at a change of Doctrine.** The Fray was worked out
  afresh from every Beat since the Gate at the current Doctrine's pace, so
  leaving the Patient Hand at the Gate of the Pattern took it from 0 to 3
  at once. Now `chooseDoctrine` stores `frayBank` ({ beat, deep, units }):
  progress so far in FRAY_UNIT (70) parts of a level, so 14 and 10 Beats a
  level both count in whole numbers. The Fray counts on from there at the
  new pace. A save without a bank counts from the Gate, as before, so no
  existing Fray changes until the next change of Doctrine.
- **The Swift Hand is for the Weft.** Pattern threads count as Weft threads
  for Beats (`t.weft`), so Swift halved Pattern walking too, where its cost
  (holding costs more) is nothing: the Crossing's par was 17 with it, 30
  without. A thread into the Pattern now has `t.pattern`, and `stepCost`
  skips Swift on it. A Crossing record made before keeps its own par.
- **A Thread sink: drawing on Springs.** Every profile ended with 21–145
  Thread unspent. Cutting income would hurt the players who already run dry
  in eras I and II, so instead a woven Spring can be drawn on again, once,
  standing on it, for no Beat, to lower the Fray by 1 more: SPRING_DRAW (4)
  Thread, 4 more for each draw before (6 more since 1.2.1). Stars buy easier late trials. Stored
  as `drawn`.
- **The Mender no longer doubles Springs.** With it, a Patient player
  entered 23 of 24 Weft trials at Fray 0. Springs lower the Fray by 1 each;
  the Mender keeps free mending and halves drawing on a Spring.
- **The Whole Cloth gives no Key.** It ends the era after the last Knot.
- **Saves.** `frayBank` and `drawn` are new: `BACKUP_VERSION` 11.
- **Stranding in the Pattern** was found here and fixed in 1.2.1 (below).

## Game: Lattice, no stranding in the Pattern (1.2.1)

- **The bug.** There is no Recall in the Pattern, and the Fray can shorten
  the Spool to SPOOL_MIN (6) while you stand far out. From 12 of the
  Pattern's 23 Anchors no line of 6 reached the Gate of the Pattern, so a
  player there with no laid line back (the Unpicker cut it, or they never
  tied off) was stuck for good. The balancing tool stranded its Searching
  player at p10_17 on Beat 301. (1.2.0's note said it took a Spool of 9 to
  join every Anchor; that count was off by one and ignored one-way floats.
  The real rules need 8.)
- **Why the map, not the Spool.** A minimum Spool of 8 would also fix it,
  but the Searching Hand's base Spool is 8, so its cost would vanish from
  Fray 3 up, and Fray 4 would shorten the Spool no more than Fray 3. Four
  passages became Anchors instead: p10_9 (the Heart), r7_17 (the
  Underweave, above the stitch to p7_18), r9_12 (the Knotwork) and r15_11
  (the Underweave). None is on the Unpicker's patrol (p8_20 to p12_20), so
  it cuts as much line as before. Node ids, saves and every trial are
  unchanged; the Spool keeps all its pressure on the walks between Anchors.
- **The test.** `tests/unit/pattern-strand.test.js` walks, by the real rules
  (`walkRoute`), from every Pattern Anchor to the Gate of the Pattern and
  back on the shortest Spool there is (Fray 4, the Searching Hand, no
  Bobbin, no relics, no laid lines), with and without the Grip. It failed
  on the old map (12 Anchors) and passes now. The balancing tool uses the
  same check (`strandedAnchors`) for its flag. It assumes treadle sets as
  the save starts them; a map change that hides a needed set behind its
  own treadle is not caught.
- **Drawing on Springs costs more after the first.** The first draw is
  still SPRING_DRAW (4) Thread, but each after it is SPRING_DRAW_STEP (6)
  more, not 4 (half with the Mender). Thorough players ended with 42–72
  Thread unspent; now 14–60. Hasty players, who can afford only a draw or
  two, pay about what they did.

## Colour themes (1.3.0)

- **Mode and colour are separate.** `prefs.theme` stays System, Light or
  Dark (`html[data-theme]`); `prefs.palette` picks one of six colour themes
  (`html[data-palette]`): Lavender (the default and the original look),
  Ocean, Forest, Ember, Rose and Graphite. Every theme has a light and a
  dark version, so twelve looks in all.
- **Plain CSS.** Each palette is two rule blocks in `styles.css` that set the
  ten colour properties (`--bg`, `--surface`, `--surface-2`, `--text`,
  `--muted`, `--accent`, `--accent-text`, `--accent-soft`, `--danger`,
  `--border`). The selectors don't need `:root`, so a Settings swatch
  carrying `data-palette` shows its own theme in the current mode with no
  extra code. `:root` keeps Lavender's colours as the fallback.
- **No flash.** The inline head script sets `data-palette` with the mode
  (any lower-case word; `app.js` then sanitises it against `themes.js`), so
  its CSP hash changed. The browser bar (`theme-color`) takes the palette's
  `--bg`.
- **What follows the theme.** The shell; the Lattice board's glow (the start
  ring, the path walked) via `--l-glow: var(--accent)`; and Stash & Dash's
  sky, walls, player and ghosts, which `render.js` derives from the theme's
  colours (`themed`) once per theme. Lavender gives back, near enough, the
  old hand-picked game palette. Colours that carry meaning stay as they
  were: Lattice node kinds, the Loom's map, hazards, gems and stars.
- **Checked.** `tests/unit/themes.test.js` holds every palette to WCAG
  contrast in both modes: text 7:1 on every surface, muted text, button
  text, accent and danger 4.5:1, and the Stash & Dash player 3:1 against
  its sky. It also checks that each palette sets every colour, that the
  CSS themes no palette the picker lacks, and that `:root` still matches
  Lavender. To add a theme, add it to `PALETTES` in `themes.js` and add its
  two blocks to `styles.css`; the test says what's missing.
- Backups are version 12 and carry `preferences.palette`; older backups
  import with the default theme.

## Graphical themes: the Loom as a loom, and board scenes (1.4.0)

- **The Loom is drawn as a floor loom** (`app/lattice/loom-art.js`).
  `boardSize()` adds `FRAME` units round the map. The frame is drawn behind
  everything: posts at the sides; at the top a warp beam wound with yarn,
  lease sticks and two heddle shafts; at the bottom the reed in its beater,
  the breast beam with its cloth roll, and six treadles. Warp threads run
  down the whole board. Until the Pattern opens, the cloth lies below the
  Weft and creeps up toward it with the fraction woven, and the roll
  thickens. Once it opens, the Pattern *is* the cloth: the reed sits on its
  top edge, the fell, just under the Gate of the Pattern.
- **Era I is a hoop loom**: 48 warp spokes from the Hub to a pegged wooden
  hoop. The old faint rings are its weft, passing over one spoke and under
  the next, each ring on the other foot (`hoopWeft`). The Hub is the boss.
- **What you weave becomes cloth.** Each era I and II node has a patch, and
  each thread a band, of plain-weave cloth dyed by its lane or reach
  (`weaveFill`: one `<pattern>` per dye, coloured from CSS through an
  `lm--<dye>` class on the pattern). They show once woven (patch) or lit
  (band, both ends woven). Patterns share user space, so they join into one
  fabric, and the cloth group's opacity is applied once, so overlaps don't
  darken. Pattern nodes get none: their ground is the cloth already, and
  the extra 250 patterned shapes doubled the slowest panning frames on a
  throttled phone profile.
- **Trials are little frame looms** (a square frame with two wooden beams
  and its warp, still `.lm__ring` for taps and tests), Ordeals have a gilded
  outer frame, region panels hang as faint tapestries with fringes, and the
  Needle is a steel needle with yarn through its eye.
- **Board scenes** (`app/lattice/scenes.js`). Every Lattice board gets a
  scene behind it: `sceneFor(def, trial)` picks it, `buildBoard()` sets
  `data-scene` on `#lattice` and draws a tile over the whole view plus a
  large motif. Stages take their chapter's (dawn sky and sun, keyholes,
  waves, planks and rope, stone, moon phases, blueprint gears, cobbles and
  lantern glow, heraldry, vines; Masterworks are gilded). Trials take their
  lane's or reach's (tides are currents, clockwork gears, wilds thorns,
  bulwark and ramparts stone, the foundry iron and embers, the Hollow dusk,
  the crossroads a compass rose), Pattern trials woven cloth or its back
  (floats and knots), and each Ordeal its own: the First Weave a frame loom,
  the Long Count a clock at night, the Whole Cloth a gilded tapestry.
  Skirmishes take the scene of where their Drifter walks.
- **Colours are CSS.** Each scene is two blocks in `styles.css` (light and
  dark) setting the board's ground `--l-bg` (and `--l-halo`, so labels keep
  their halo) and two inks, `--s-a` and `--s-b`. Node kind colours never
  change: they carry meaning. The art is SVG built in JS (no inline styles;
  CSP unchanged), and everything in it ignores taps.
- **Checked.** `tests/unit/scenes.test.js`: every stage, trial and
  skirmish has a scene, each chapter one scene, the Ordeals' scenes are
  theirs alone, every scene has both palettes, and the board's ink keeps
  7:1 contrast on every scene's ground. Two browser tests check the frame,
  hoop, needle, trial frames and that weaving adds cloth, and that boards
  wear the right scene.

## Yarn and a worn loom (1.5.0)

- **Threads are yarn** (`app/lattice/yarn.js`), on the Loom and on every
  Lattice board. A thread not yet woven (a board edge not yet walked) is a
  fine filament that sags between its ends: down, more when long and level,
  a near-vertical one bowing a little to the side. Once woven it is pulled
  taut into a heavy two-ply cord with a shadow under it: the plies are two
  half-wave strands winding round its middle, half a turn apart, one light
  and one dark. On the Loom the cord is dyed by where it runs.
- **One element still carries the state.** The core path keeps the old
  classes (`lt`/`le`, kinds, `is-open`, `is-lit`, `is-near`, `is-route`,
  data attributes), so rules, tests and taps are unchanged; its shadow and
  plies show only while it's woven (`setWoven`, which also swaps the core
  between its slack and taut paths). Kinds whose dashes carry meaning
  (treadle sets 2 and 3, Warden stairs, snags, frayed threads, crumbling
  planks) keep their dashes and get no twist, and threads with marks along
  them (tides, knots, thorns, one-way currents) stay taut so the marks sit
  on them.
- **Weaving shows.** A thread woven just now has its cord run along it from
  end to end, and its twist and shadow settle in after (CSS, off with
  reduced motion).
- **The loom is old and mended.** Its wood is weathered grey-brown, and it
  is out of true: posts lean, the beams and lease sticks sit a fraction of a
  degree off level, and the second heddle shaft sags at one end on its
  cords. Joints are lashed with cord; the posts are cracked and knotted.
  The warp is fine and hand-strung (four ends to a tile, each its own
  weight), a few ends have gone slack and bow out of line, broken ends hang
  and curl, and cobwebs fill the corners. One treadle hangs askew on a
  frayed cord, another has lost its peg. On the hoop loom a few spokes are
  slack, two are broken, a peg is gone, and the hoop is spliced and lashed.
  All of it is seeded, so it's worn the same way every time.
- **The dark closes in** at the edges of the view, with a low mist on the
  Loom and a gentler dark on the boards. It's a CSS overlay on the stage,
  not part of the SVG: drawn in the board, the large gradients made the
  slowest panning frames about a third slower on a throttled phone profile.
  As an overlay it is never repainted by panning. The dark theme also no
  longer puts a glow filter on every woven thread, only on the way ahead.
- **Checked.** `tests/unit/yarn.test.js` checks that slack threads sag down
  (either way round) and less when short, and that the plies alternate
  sides within the cord. Browser tests check that a woven thread is a taut
  cord with its twist and the rest hang slack, on the Loom and on a stage.
  Panning was measured against 1.4.0 at 4x CPU throttle: about level in
  the Weft, and level or faster in the Pattern.

## Game: Fold, a prototype (1.6.0)

A third game, from the owner's design document; see
[FOLD_PLAN.md](FOLD_PLAN.md) for the rules and the run. Lattice and the Loom
are untouched.

- **Files.** `app/fold/content.js` (resources, parts, sites, fixtures, the
  eight turns), `app/fold/sim.js` (the rules: pure and deterministic, every
  action returns a new run), `app/fold/save.js` (the run and the Journal)
  and `app/fold/main.js` (the screen). Routes: `#/fold` (the run card, how
  to play, the Journal) and `#/fold/play` (the board), under the Play tab.
- **One execution, three uses.** `execute(run)` runs the three beats and
  returns frames (what each node holds after each beat, and what crossed
  which link), deliveries, and every operation with the token ids it
  consumed and made. The screen calls it on every change for the preview;
  **Run turn** calls it once more to score; and the operations, kept as
  `lastRun`, are what folding reads. Because the preview is the real run,
  there is nothing to drift between what's shown and what happens.
- **Folding from lineage.** Each token knows the operation that made it, so
  the operations of the chosen parts join into reactions (union-find on
  "this op consumed that op's output"). The first reaction that touches
  every chosen part is the recipe: tokens consumed from outside it in, and
  tokens made and not consumed within it out. A property test builds
  thousands of random networks (and mutations of the reference run), folds
  every linked pair and triple it can, and checks that every recipe
  conserves Charge and Matter and that no network delivers more than its
  sources released.
- **Proof the fold matters.** A unit test searches every wiring of every
  single part added to turn 2's network, in every send order, and finds no
  way to deliver turn 3's two Signals without folding.
- **The board** is a fixed 16-site SVG, with no pan or zoom: it fits a phone.
  Resources have shapes as well as colours (Charge a triangle, Matter a
  square, a Cell a circle, a Signal a star). Links show their direction, send
  order and filter. Animation moves token glyphs along links one beat at a
  time; with reduced motion the beats step without travel.
- **Saves.** `pocket-fold-v1` holds `{ run, journal, runs, wins }`. Runs are
  passed through `cleanRun`, which drops anything that doesn't fit the rules.
  Journal entries are keyed by what they are (recipe and parts, folded parts
  described the same way all the way down), so the same invention made in
  two runs is one entry. Backup version 13 adds `fold`; older backups leave
  it alone.

## Game: Fold, seeded runs (1.7.0)

Phase 2 of [FOLD_PLAN.md](FOLD_PLAN.md): runs made from a seed.

- **A run carries its plan.** The fixtures and turns were constants in
  1.6.0. Now `newRun(plan)` copies a plan into the run (`TUTORIAL` by
  default), and the sim reads fixtures, supply, goals and events from
  `st.plan`. One sim serves the tutorial and every seed, and a saved run
  plays the same after an update that adds content.
- **The generator is part of the game, not a tool.** `app/fold/gen.js` makes
  a plan from a seed with its own small RNG (mulberry32), so it is pure and
  deterministic, and the screen calls it on the phone. The goals aren't
  random numbers: a ghost engineer plays each turn with the real sim, and
  the goals are cut from what it delivered. Its moves are the witness, and
  a unit test replays it for 160 seeds, which is the proof that every seed
  can be won. If the rules change and a seed can't be won, the test fails.
- **Seeds are shown, not hidden.** Six characters from a 32-letter alphabet
  (about a billion runs). The screen picks one with `crypto.getRandomValues`.
  The sim never does.
- **Expand** is the first Insight sink: +1 part slot for ◆3, ◆5, ◆7 (up to
  nine), as the turn's one change. The ghost needs it too: without it, a
  network with every slot full could stall on a late terminal.
- **Plans are checked on load.** `cleanPlan` validates a stored plan
  (fixture ids and sites, resources, turn count, goals that name live
  fixtures, events) and `cleanRun` drops a run whose plan fails, rather than
  playing a broken one. A run with no plan (1.6.0) is the tutorial.
- **Saves.** `pocket-fold-v1` adds `history` (the last 12 runs; a run
  abandoned before its first turn is played isn't kept), and the run adds
  `plan` and `slots`. Journal entries may carry `where` (which run). Backup
  version 14; a version 13 backup imports, and its run reads as the
  tutorial.
- **The ancestry tree** is drawn in SVG from the Journal's keys: each
  folded part points at the entry it came from, so the tree goes all the
  way down without storing it twice.

## Game: Fold, depth (1.8.0)

Phase 3 of [FOLD_PLAN.md](FOLD_PLAN.md): Cores, the Synchronizer and the
Catalyst, link upgrades, folds that hold folds, and a bot for each build
style.

- **The beat loop works on channels, not links.** Each link is one channel
  (two for Two-way), with a capacity (two for Reinforced, or next to a
  primed Catalyst) and a filter. Instant channels send in repeated passes
  after parts work, so the far end can work again in the same beat.
  Capacitive leftovers and Reservoir holds are kept on the run between
  turns. The sim stays pure; `execute` returns what was lost and which
  Catalysts are primed, frame by frame, for the screen.
- **New things are part of the plan.** A seeded plan carries `unlocks`
  (part or upgrade → turn). A plan without it (the tutorial, a 1.7.0 run)
  offers nothing new, so old runs play exactly as they did.
- **Upgrades are their own allowance**, one a turn, beside the change (see
  the plan for why). `st.upgraded` tracks it like `st.acted`.
- **A fold merges links that become one** into a Reinforced link rather
  than dropping the second. Without it, folding a line fed twice from one
  source halved its supply.
- **Build styles are bots in the generator.** `playPlan(plan, style)` in
  `app/fold/gen.js` plays a plan with one of four styles (`STYLES`), using
  the same ghost as the generator with different choices. The generator
  still sets the goals with the Adaptive Engineer, so the witness stays the
  proof that a seed can be won. `scripts/fold-styles.mjs` measures each
  style over 200 seeds and writes `docs/FOLD_BALANCE.md`; a unit test keeps
  every style above half its runs over 160 seeds, so a rule change that
  ruins a style fails CI.
- **Saves.** The run adds `charged`, `folded`, `upgraded`, link `up` and a
  Catalyst's `primed`, all checked by `cleanRun` (an upgrade is dropped if
  it can't be on that link). Backup version 15; a version 14 backup imports,
  and its run plays with nothing new offered.

## Fold: the guide (1.9.0)

- **One guide, three ways in.** The guide is a sheet over the page
  (`#fold-guide`), opened from a card on the Fold home view, the board's ?
  button, or a tutorial turn's "Guide: …" button (turns carry a `guide`
  section id in `content.js`). A sheet rather than a route, so opening it
  from the board keeps the selection, the preview beat and undo history.
  Everything behind it is `inert` while it's open; Escape or ✕ closes it and
  focus goes back to the button that opened it.
- **The examples are run, not drawn by hand.** `app/fold/guide.js` holds the
  text and five worked folds as action lists on a small board of its own.
  `runExample` builds each network, runs a turn and folds it with the real
  sim; the screen draws the before and after with the board's own link and
  part drawing (`drawLinks`, `drawPart`), and prints the recipe and what was
  delivered from the trace. `fold-guide.test.js` checks each recipe and
  delivery against what the text says, and that the parts and upgrade
  tables match the costs in `content.js`, so a rule change that makes the
  guide wrong fails a test.

## Fold: Overtime and moving parts (1.10.0)

- **Overtime.** Once the turn's change is made, Insight buys one more, once
  a turn: ◆6 the first time in a run, ◆3 more each time after
  (`overtimeCost`). It answers the owner's playtest note that Insight piles
  up while the one change is the real limit: Insight now buys tempo, and the
  rising price keeps it from replacing the limit. The run keeps `overtime`
  (bought this turn) and `overtimes` (bought this run). With two folds in a
  turn, `folded` keeps the deeper, so a fold goal met by the first stays met.
- **Moving a part** costs ◆1 (`MOVE_COST`, 1.10.1; it was free in 1.10.0)
  and isn't a change. The owner asked for a small cost: enough that moving
  is a choice, not a fidget, and that a primed Catalyst roaming the board
  each turn has a price. It keeps
  everything about the part: links (rewritten to the new site, in the same
  order, with upgrades and filters), `held`, Capacitive `charged` keys, a
  Catalyst's `primed`, and its `uid`, with last turn's ops rewritten to the
  new site so it can still be folded. Where a part stands changes nothing
  but the Catalyst's neighbours; a property test checks that moving parts
  in networks without one never changes what they deliver.
- **Goals still assume one change a turn.** The generator's ghost never
  buys Overtime, so seeds make the same runs as before and the witness
  still proves each one winnable without it. `playPlan(..., { overtime })`
  lets the style bots buy it; `docs/FOLD_BALANCE.md` reports both, and the
  viability test stays on the no-Overtime results.
- **Saves.** Backup version 16 (the run's two new fields); a version 15
  backup imports, and its run reads as no Overtime bought.

## Fold: Wonders (1.18.0)

- **Terms.** `wondersOf(st, sites, inv, plan)` in sim.js, run by `fold` on
  the network as it stands before the fold. `WONDERS` in content.js has each
  Wonder's name, mark, how and words. A Triad's sharing is read from the
  trace: `operate` marks an op `shared` when it drew on a partner's hold,
  `lastRun` keeps the mark, and `foldPlan` says whether the folded reaction
  had one. A Living Core needs a primed Catalyst beside one of the parts.
- **Not identity.** A Wonder is stored on the invention (`wonders`, in
  `WONDER_IDS` order) and its Journal entry, but isn't in `partsKey` or the
  Journal key: the same parts folded the Wonder's way later add the title
  to the known invention and entry (`recordDiscovery` merges it).
- **No power.** A Wonder changes nothing about what an invention does, so
  balance is untouched; the unit test holds the ghost to at most a quarter
  of runs with one, so they stay earned.
- **Saves.** Backup version 24: inventions and Journal entries may carry
  `wonders`, and `lastRun` ops `shared`.
- **Fix: the Journal's name field widened the page (1.17.0).** An `<input>`
  keeps an intrinsic width (its `size`, 20 characters) even with
  `min-width: 0`, and the Journal's list is a grid whose items grew to fit
  it: on an iPhone the home view scrolled 28px sideways once an entry was
  open. The field now has `width: 0; flex: 1 1 0` and the list a
  `minmax(0, 1fr)` column; a browser test checks the page doesn't scroll
  sideways.

## Fold: Lantern Row, Act III (1.22.0)

Act III of the campaign: 11 jobs (c1 to cg) in `campaign.js`, played on a
board five sites wide, with three new rules in `sim.js` and the screens
for them. Every job has a winning and a three-star replay, as before.

- **Bigger boards.** `plan.board {cols, rows}` (up to 5×5) sets a campaign
  job's board; `boardOf` falls back to 4×4 for everything else.
  `content.js` now lists `ALL_SITES` (25), and `SITES` is still the 16 of
  4×4 in the same order, so seeded runs, the generator and old saves see
  exactly what they did. `NEIGHBOURS` covers all 25. `onBoard` guards
  building, installing, moving and `cleanRun`, which drops anything off
  the board. The screen sizes its viewBox from the board (`boardBox`) and
  draws `boardSites`.
- **Fine work.** The Lens Grinder (`lens`, a pass part, cost 2) is the
  second part in `CAMPAIGN_UNLOCKS`. Tokens carry `fine`; it survives
  Relays, Reservoirs and other Lens Grinders, but anything a recipe part
  makes is plain, and held or charged tokens are kept plain overnight.
  `worth(d)` is 2 for a Fine delivery: goals, books and stall pay all use
  it, and a goal with `fine: true` counts only Fine ones. The Lens
  Grinder isn't in `FOLDABLE`, so no invention keeps Fine.
- **Day and Night.** A turn with `night: true` is a night. A terminal with
  `night: true` is a Lamp: by day, links to it carry nothing and the
  tokens wait (they aren't lost). A source with `day: true` is a Skylight,
  giving nothing at night. They're called Lamps, not Lanterns, so Act IV's
  Lantern part keeps its name.
- **Wear and Oil.** With `plan.wear`, each work adds 1 to `st.wear[uid]`
  for recipe parts, Lens Grinders and inventions (Relays and Reservoirs
  don't wear). At `WEAR` (6), or 12 for an invention (`wearLimit`), the
  part seizes and does nothing. Oil, a resource from an Oil source,
  reaching a part that wears resets it at once and goes no further; it
  crosses Relays. Wear is keyed by the part's uid, so a moved part keeps
  it and a new invention starts at 0.
- **Stars.** New: Fine only, Fine at every terminal, n kept from a day
  into a night, every Lamp lit every night, no seize, oiled at most n,
  shielded n times, an invention n folds deep, a Bridge, and two Wonders.
  Cassius is a recorded replay (`CAMPAIGN_SOLUTIONS.c6.win`), and a test
  checks `CASSIUS.depth` against it.
- **Screens.** Oil is a drop. A Fine token has a gold rim and a glint. A
  part that wears has a bar above it (red, with a cross, when seized), and
  its sheet gives its Wear now and after this turn. A gauge counts a Fine
  delivery as two. Lamps have a moon and Skylights a sun, and either greys
  while shut; a night tints the board and the turn sheet says "Night". The
  Lantern Row map sits at V–VI, and the guide has a section, "Fine, Night
  and Wear". On the narrowest phones (320 across) the beats bar tightens
  and "Run turn" reads "Run", keeping its accessible name and 44px targets;
  before, the bar ran off both sides of the screen. Its beat buttons are a
  fixed 44px there, so it fits whatever font the phone has (CI's fallback
  font is wider than Inter, and a padding-only fix passed here but not
  there).
- **Saves.** Wear and the new stats live in the run, and `cleanRun` bounds
  them; the save's shape is otherwise unchanged, so the backup version
  stays 26.

## Fold: the tutorial coach (1.27.0)

The tutorial can be followed a step at a time along one of three ways
through it (`fold/coach.js`), each a full solution played and checked by
unit tests. All three share turns 1 to 6, which are already as lean as
the best result allows; they part on turns 7 and 8.

- **The ways.** *The lessons' way* (33 steps) is the reference solution
  (`FOLD_SOLUTION`), doing what each turn's text suggests. *Two Looms*
  (28) installs a second Signal Loom from the Journal on turn 7. *Most
  efficient* (28) adds two Tuners and reroutes the second Binder and the
  Spring rather than relinking. All three win with 16 of 17 goals and ◆14.
  That is the best there is: turn 3's Clinic can't be met (its Spark and
  Quarry make exactly the two Cells the Beacon's must-have Signals need),
  and at least 8 Insight must be spent (a part on turns 1, 2, 4 and 5, the
  fold on turn 3, and two more makers of Signals for turns 7 and 8). Most
  efficient ties Two Looms on steps; a search from its turn 7 found no
  finish of turn 8 in three steps or fewer, but its five aren't proved the
  least, so it claims only "as few steps as any way here", which a unit
  test holds it to.
- **Following.** `whereOnRoute(route, st, start)` compares networks by
  `networkKey` (the parts, and each sender's links in order; the order
  of links between different senders doesn't matter), against the way's
  states for this turn. `start` is the network as the turn began, the
  first undo (`history[0]`), so it can tell *astray* (this turn began on
  the way, the network has left it: Undo puts it right) from *off* (the
  turn began on no state of the way, so it can't be followed; the coach
  offers a way that matches, from `routesAt`, or to start again on it).
- **On the board.** `#fold-coach`, under the beats, shows only in the
  tutorial: the step in words (`stepText`), the way and step, and what
  to tap. `coachTarget()` works out that tap from the step and `ui` (a
  site, or a button: buttons that can be pointed at carry `data-coach`);
  a site gets a dashed ring (`circle.fb-coach`, with `data-for`) and a
  button the `is-coach` pulse. *Do it* takes the step through the same
  `commit` (or `doFold`) as a tap, so undo, sound and the Journal work as
  usual. The panel is two lines and two buttons so the board keeps its
  room on a phone; why the turn goes as it does, the other ways and
  *Stop following* are in the Ways sheet (`ui.mode = "ways"`). In a short
  landscape screen it sits over the sheet, beside the board.
- **Saves.** `coach` in the Fold save is the way followed (a `ROUTE_IDS`
  id) or null. It's optional, and `sanitizeFold` drops anything else, so
  older saves and backups read as before and the backup version stays 26.

## Fold: the Ledger (1.26.0)

Master Vance's twenty pages (`LEDGER` in `campaign.js`), four to each of
the five acts: one each from its restoration, duel and trial, found by
finishing them (`needs: 1`), and one from its Grand Work at three stars
(`needs: 3`). Each page names its job, and its act and `needs` are worked
out from that job, so a page can't drift from where it's found.

- **Nothing is saved.** `pageFound(page, progress)` reads the job's stars,
  as the Curios do, so a page can't be lost, can't be earned twice, and
  an old save or an imported backup shows exactly the pages its stars
  have found. The backup version stays 26.
- **Telling the person.** `main.js` counts the pages found before and
  after `recordJob` and the result lists any new one. The job card says
  whether a job holds a page and for what; each district's card
  (`#fold-ledger-act`) holds its four; the Journal (`#fold-ledger`) holds
  all twenty, by act, once the campaign has begun. `ledgerList` in
  `campaign-ui.js` draws both lists. A missing page names its job only
  once that job is open, so the list doesn't give the story away.
- **Proof.** A unit test plays each page's job from its best replay and
  checks the page is found, so every page can be had.

## Fold: the post-game (1.25.0)

After the story: Masterwork, the Hours, the Curios and the Regulator
style, all opened by the Heartspring's Grand Work (`storyDone`).

- **Masterwork.** `jobPlan(id, { masterwork: true })` takes `MASTERWORK`
  (1) Stability, never below 1, and drops the assist; `planOf` rebuilds it
  from a saved run's `plan.masterwork`. `startJob` starts at Masterwork when
  `campaign.masterwork` is on and the story is told, and keeps no
  checkpoint, so a Grand Work can't be begun again from a movement (the
  card's and the result's movement buttons check `plan.masterwork` too).
  The engraved star is `masterStar(st)`: won at Masterwork with every one
  of the job's stars at once, where a Stability star is read with the
  Stability Masterwork took given back (so it asks the same of the job,
  not one more). It is the one rule the post-game adds, and a unit test
  proves every job's best replay earns it. `recordJob(c, id, stars,
  master)` keeps `master: true` once earned. Tighter budgets were planned;
  as built, one less Stability is the whole of it, since many jobs' best
  replays already sit on their budgets.
- **The Hours.** Twelve jobs (h1 to h12, `act: "hours"`, `hour: 1..12`,
  `needs: ["eg"]`, none `main`, so `nextJob` never points at them), each
  combining two or three acts' rules; XII, Midnight, is a ten-turn Grand
  Work in two movements. All have win and best replays. On the dial they
  have no arc (the districts fill all twelve hours): the Heartspring at the
  centre becomes a button that opens them, and their map is a clock face
  (`MAPS.hours.clock`). The minute hand ignores taps so it can't cover the
  Heartspring. Until an Hour is played the screen stays on the Belltower,
  so the ending's card isn't hidden. `LATER` is empty and its card is gone.
- **Curios.** `CURIOS` in `campaign.js`: twelve, each with `needs` in
  stars, Masterwork stars or Hours finished (`tally`, `curiosEarned`). Six
  decorate the Great Machine (drawn in `campaign-ui.js` from what is
  earned, nothing saved); six are board looks in `LOOKS` (jewels, plate,
  lamp), chosen in the Curios card and saved as `campaign.look`. `lookOf`
  shows a chosen look only if its Curio is earned, so a stale or imported
  save can't show one early. `applyStyle` writes them as
  `data-fold-jewels`, `data-fold-plate` and `data-fold-lamp`; CSS does the
  rest. No rule reads a Curio.
- **The Regulator style.** `STYLES.regulator`, offered once the story is
  told (`STYLE_LOCKED`). It is Springworks (`data-fold-style` stays
  "springworks", so every Springworks rule applies) plus
  `data-fold-regulator="on"`, which overrides the palette to night-blue
  steel and gold in both themes and shows `.fsw-heartspring`, a new
  element `mountWorks` adds behind the train, drawn from
  `fold/art/heartspring.svg` (precached) and turning slowly unless motion
  is reduced. Chosen but not yet open, it reads as Springworks.
- **Saves.** `campaign.masterwork`, `campaign.look` and a job's `master`
  are new, all optional with defaults that `cleanCampaign` fills, so a
  1.24.0 save reads as before. As with 1.24.0's `choice`, the backup's
  shape only gains optional keys inside the Fold blob, which the
  sanitizer defaults, so the backup version stays 26.

## Fold: The Belltower, Act V (1.24.0)

Act V of the campaign: 10 jobs (e1 to eg) in `campaign.js`, on a square
board five by five (`SQUARE`), with three new rules in `sim.js`, a fifth
Wonder, a Scene with no board, and the endings. Every job with a board has
a winning and a three-star replay, as before.

- **The Fourth Beat.** A turn with `chime` runs `CHIME_BEATS` (4) beats:
  `beatsOf(st, t)` says how many, and `execute` runs that many and returns
  `beats`. Goals can say `on: 4` (that beat exactly) or `by: 4`; `goalText`
  words them. The screen reads `trace.beats` everywhere it used `BEATS`
  (the beat bar, the preview's last frame, the guide's mini boards), and
  the beat bar adds a bronze fourth button. On a phone under 430 across a
  chiming turn's beat buttons take fixed 44px widths and Run says only
  "Run", without its key (CI's fallback font is wider than ours, and an
  earlier, text-sized bar ran off a 375 screen there); under 360 the bar
  wraps and Run takes a row of its own, so every target stays 44px.
- **Moments and Rewind.** `RES.moment` (an hourglass) comes from an
  Escapement (a source) and is kept, up to `MOMENT_MAX` (3), when it
  reaches a Chronometer (a terminal with `chrono`). Where a job has a
  Chronometer (`rewinds(st)`), each new turn stores `mark`, a snapshot of
  the run at its start, and `back`, the turn before's mark. `rewind`
  returns `back` with Moments the fewer of what it held and one less than
  now (so the Moment the undone turn banked can pay), counts the Rewind and
  clears `back`: one turn, once. A lost run can rewind; a won one can't.
  `cleanRun` rebuilds `mark` and `back` as inner states (no nesting) and
  refuses any that don't sit at the right turn.
- **Echoes.** `KINDS.echo` passes one token a beat and records the first
  it passes each beat; `execute` returns that as `trace.echo` (uid → one
  entry a beat), `runTurn` keeps it as `st.echo`, and next turn the Echo
  pushes a plain copy of each into its outbox at the start of the same
  beat. Echoes can't be folded (`foldPlan`). `echoLoops` finds Echoes whose
  links lead back to themselves, for a star. The board shows "↺n", the
  copies it will send; its sheet says what they are.
- **The Heartspring.** `WONDERS.heart` (`campaign: true`): `wondersOf`
  walks the inventions folded into a new one and, where `plan.heart`, adds
  "heart" when all four Wonders are held. `st.wondered` (the Wonders
  earned this turn) lets a goal `{wonder}` count a fold. The Journal shows
  five Wonders, the fifth marked as the last Grand Work's.
- **The Choice and the endings.** A job of `type: "scene"` has no `plan`
  and no stars: `jobPlan` returns null, the card plays its scene and then
  offers its `choice.options`. The answer is `campaign.choice` in the save
  (`cleanCampaign` keeps only the three ids; a Scene's entry in `jobs` is
  dropped). `progressOf(campaign)` adds `{chosen}` for the Scene, which
  `isOpen` and `nextJob` count as done. The Grand Work's `endings` are
  keyed by choice; its closing scene plays `after` then the ending chosen,
  and an epilogue card plays them again. `STARS_MAX` counts only jobs
  with a board (171).
- **Stars and stats.** New stats: Rewinds, Moments banked, Echo copies
  sent, deliveries on beat 4 and the turns they came on. New stars count
  them, plus Echoes on the board, an echo loop, Pell's parts (a recorded
  replay, `PELL.parts` checked against it) and the Heartspring with ◆
  left.
- **Sound.** The fourth beat rings a bronze bell (`chime`), and a Rewind
  runs the train backwards a few teeth (`rewind`), in both sound sets.
- **Saves.** `echo`, `moments`, `mark`, `back`, `wondered` and the new
  stats live in the run, and `campaign.choice` in the campaign; all are
  bounded by `cleanRun` and `cleanCampaign`. The backup version stays 26.
- **Fix on the way.** The stats row read "null" on a job with no
  Chronometer (a `null` child in `replaceChildren` is drawn as text),
  caught before release; it has a regression test.

## Fold: The Undercroft, Act IV (1.23.0)

Act IV of the campaign: 11 jobs (d1 to dg) in `campaign.js`, five wide,
with three new rules in `sim.js` and their screens. Every job has a
winning and a three-star replay, as before.

- **Decks and Shafts.** `content.js` adds a lower deck: `u{r}{c}` sites
  with `deck: 1` at the same places as the upper ones, in `ALL_SITES` but
  never in `SITES`, so seeded runs and old saves are untouched. `onBoard`
  admits them only when `plan.decks`, and `NEIGHBOURS` never crosses a
  deck. A Shaft is a fixture `{kind: "shaft", site (mouth), to (foot)}`:
  `featureAt` finds it at either end; what reaches the mouth goes to the
  foot's inbox and leaves the foot the next beat; Steam is lost in it.
  `linkCheck` refuses a link between decks, and `moveCheck` a linked part
  moved to the other deck. Topology treats a Shaft as a mouth-to-foot
  edge, so Circuits, Bridges and Redundancy run through it. With up to 40
  sites, a route's site set (`SITE_BIT`) is a BigInt.
- **Fog.** With `plan.fog`, a site is seen if it is found (`st.found`, kept
  in the run) or next to a part (two round for a Lantern, `KINDS.lantern
  .light`) or to a link's end. Unhidden fixtures and the sites next to
  sources and Shafts start seen, plus `plan.fog.open`. Building,
  installing, moving and linking refuse unseen sites; `discover` adds
  what's seen to `found` after each of them and each turn, and records when
  a hidden fixture was found. The screen draws an unseen site as a wisp,
  with nothing of what's there.
- **Mites.** `turn.mites` lists walks, site by next-door site.
  `miteWalks` skips a cleared or inactive Nest's walks and stops a walk
  before a site that is a Sentry's or next to one. `chewedLinks` lists the
  same-deck, non-Insulated links that a step crosses, runs along or
  touches between its ends; they make no channel that turn. With
  `plan.wear`, every part on a walk gains `MITE_WEAR` (2). Oil delivered to
  a Nest (`f.nest`) adds to `st.nests`; at `NEST_CLEAR` (3) it is cleared.
  Lanterns and Sentries (`still` parts) take no links and are the third
  and fourth `CAMPAIGN_UNLOCKS`.
- **Stars and stats.** New stats: chewed, chewed twice (by link), the peak
  number of shapes at once, Nexus turns, when each hidden fixture was
  found and each Nest cleared. New stars count them, plus Sentries, Shafts
  in use, a Circuit through both decks and n different Wonders. Ines is a
  recorded replay; `INES.shapes` is checked against it.
- **Screens.** The stats row gains an Upper/Lower switch on a two-deck job
  (it was a row of its own at first, which took the board's flexible grid
  row and hid the switch under the board on an iPhone SE). The board draws
  only the deck shown. Mites' walks are dotted red, with the Mite where it
  stops, and next turn's are faint; a chewed link fades with a red cross.
  A Shaft is a dashed square with a stair, "in" at its mouth and "out" at
  its foot, and its sheet can show the other deck. A Nest carries a mark
  and its Oil count. The guide has "Fog, Mites and Decks", and the map
  sits at VII–IX.
- **Fixes on the way.** "Run turn" read "Runturn" in the Plain style (a
  flex item drops its leading space); a site's sheet said "holds 2 Cell";
  goals asked for "2 Steams" (Matter, Steam, Alloy and Oil now take no s).
  Each has a regression test.
- **Saves.** `found`, `nests` and the new stats live in the run, and
  `cleanRun` bounds them (found sites must be on the board, Nest counts
  1 to 3, chews and times checked against the plan). The backup version
  stays 26.

## Fold: The Steamworks, Act II (1.21.0)

Act II of the campaign: 11 jobs (b1 to bg) in `campaign.js`, three new
rules in `sim.js`, and the screens for them. As with Act I, every job has
a winning and a three-star replay in `tests/unit/fold-campaign-solutions.js`.

- **Steam won't wait.** `RES.steam` is `fleeting`: at the end of every beat,
  Steam still in a built part's inbox or outbox is lost (`lost` entries
  marked `fleeting`). So a Relay, which holds a token a beat, loses it, an
  Instant link beats that, and Reservoirs and Capacitive links keep none.
  Steam sent to a part that can't use it is the way to vent.
- **Pressure.** A Boiler is a Steam source marked `boiler`. After a
  campaign turn, Steam still in it adds to `st.pressure[id]`; a turn it
  ends empty takes one off. At `BURST` (6) it bursts: −1 Stability,
  pressure 0, and `st.cold[id] = turn + 1` makes `supplyOf` give nothing
  next turn. `plan.pressure` starts a job's gauge (The Burst Main starts
  at 4). The trace's `left` says what each Boiler still holds, so the
  board shows the gauge after the turn before it is run.
- **The Press and Alloy.** The Press (2 Matter + Steam → Alloy) is the
  first part in `CAMPAIGN_UNLOCKS`: only a job's `unlocks` offers it, and
  `cleanRun` drops one from any run that doesn't. It isn't in
  `UNLOCKABLE`, so seeded runs, the daily and the tutorial never meet it,
  and the tutorial's random-fold test leaves it out. `RES.alloy` is
  `heavy`: only Reinforced channels carry it, and only one a beat.
  `resInPlay` keeps Steam and Alloy out of the filter chips where they
  can't appear.
- **Slots and Relays.** `plan.slots` sets a job's board (7 here); Expand
  then goes to three more (`expandMax`). `plan.noRelays` refuses Relays.
- **Stars.** New: Pressure never past n, no burst, n links of an upgrade,
  Overtime at most n, a Circuit, the Clockwork of Time, delivered more than
  Magda (her own replay is `CAMPAIGN_SOLUTIONS.b6.win`, and a test checks
  `MAGDA.delivered` against it), and `allBooked`, which counts Order Books
  as goals (`allGoals` doesn't, and Act I's stars stay as they were).
- **Screens.** A Boiler draws a column of six pips at its left: solid for
  its Pressure, dashed for what this turn will add, red near the burst,
  grey and "cold" after one; its sheet says the same in words. Steam is a
  puff and Alloy an ingot (`--r-steam`, `--r-alloy`, and a pearl jewel and
  steel in Springworks). The turn's result notes bursts, the gauge and
  Steam lost. The Steamworks map sits at III–IV on the dial, and the guide
  has a section on the three rules.
- **Saves.** Pressure, cold turns and the new stats live in the run, and
  `cleanRun` bounds them; the campaign save's shape is unchanged, so the
  backup version stays 26.

## Fold: The Regulator, a campaign (1.20.0)

The plan is [FOLD_CAMPAIGN.md](FOLD_CAMPAIGN.md); 1.20.0 builds its frame,
the Prologue and Act I (15 jobs, 45 stars).

- **Content is code, proven by replays.** `fold/campaign.js` holds the
  cast, acts and jobs as pure data: each job is a hand-made plan (the same
  shape the generator makes, with `kind: "campaign"`) plus its letter,
  scenes, gate (`needs`, any of) and two star tests on the finished run.
  `tests/unit/fold-campaign-solutions.js` keeps a win and a best replay for
  every job; a test proves the best earns all three stars, the win fewer,
  and that the assist still allows three. Change a job, re-solve it.
- **Its own save slot.** A campaign job is played on the same board as a
  run, but lives in `data.campaign.run`, never `data.run`, so a seeded run
  under way is untouched (`#/fold/job` versus `#/fold/play`). A saved
  campaign run stores only the job id's plan as it was; `cleanRun` rebuilds
  the plan from code (`planOf`), so a job fixed in a later version is the
  fixed job, and its riveted parts come only from the plan, never the save.
  Stars once earned are kept (`recordJob`); `checkpoint` holds the run at
  the start of the current movement of a Grand Work, to begin it again.
- **New rules only where a plan asks.** Order Books (`plan.books`: so many
  of a resource by a turn, across turns, paid when full, a must book costs
  Stability if missed), Market Stalls (a feature that buys a resource at a
  falling price, reset each turn), Rhythm goals (`g.rhythm`: how many on
  each beat, exactly), and Restorations (`plan.prebuilt` with riveted parts
  and links, and `plan.budget`, a count of changes for the whole job in
  place of one a turn). Riveted things can't be moved, taken down, folded
  or rewired, and neither can a part a riveted link holds. A link can be
  reversed as one change. Seeded and daily runs never set these, so they
  play exactly as before (the owner chose campaign-only).
- **Pike is a recorded replay.** The duel's rival plays a fixed replay
  (3 parts), not a live style bot: the bots in gen.js play generated plans
  and lost on hand-made ones. His count is `PIKE.parts`, tested to match.
- **Assist.** Off by default: +1 Stability in every job (`plan.assist`),
  and no star is withheld for it.
- **Screens.** `fold/campaign-ui.js` draws the dial (SVG: districts as
  arcs, the Great Machine's gears waking act by act, a minute hand set with
  `style.setProperty`), each district's map, the job list and card, the
  assist and the districts still asleep; scenes are one line at a time over
  it, each seen once. Gears turn only without reduced motion.
- **Saves.** Backup version 26: Fold data carries `campaign`; an older save
  or backup gets an empty one.

## Fold: Springworks (1.19.0)

- **A style, not a look.** Looks change words; a style changes how the board
  is drawn and sounds. `data.style` in the Fold save is `springworks` (the
  default) or `plain`, set on `<html>` as `data-fold-style`. Every
  Springworks rule in styles.css is scoped to it, and `drawPart` and
  `drawFeature` add the cogs, barrels and gauges only when it is on, so
  Plain draws exactly what 1.18.0 drew. Rules, seeds and the Journal don't
  know about it.
- **The machine is pure, then driven.** `fold/machine.js` has the physics
  (an escapement stepped by a swinging balance; the train following each
  step on an underdamped spring, ζ 0.38, so steps land, overshoot and
  settle) and the gear layout (centres a pitch-radius sum apart, ratios
  from tooth counts, phases that put a tooth in a gap), all unit tested.
  The driver puts the art (`fold/art/*.svg`, made by
  `scripts/fold-art.mjs` from `machine-specs.js`) behind the board as
  images, and turns them from one requestAnimationFrame loop with
  `style.setProperty` (CSP allows CSSOM, not style attributes). The loop
  runs only while the board is open, the page visible and motion allowed;
  with reduced motion the works are drawn still and nothing shakes.
- **Weight from the game's own moments.** A beat kicks the train (harder
  when something arrives), Run winds the mainspring in three ratchet clicks
  before the preview, a fold slams (shake, flash, sparks on an overlay SVG
  that shares the board's viewBox), a won run spins up, a lost one lurches
  back and jams. Board pieces swing from where they were drawn last (Web
  Animations, keyed by site): cogs turn two teeth each time their part
  works, gauge needles swing to the share delivered, barrels click round.
  Tokens ease with a slow pull-off and a small overshoot (`heavyEase`).
- **Layering.** The stage is `isolation: isolate`, so the works (z 0),
  board (z 1), lamp and dust (z 2) and sparks (z 3) stack inside it and the
  result dialog stays above everything. The works fade out under the
  middle of the board (a mask), so the network stays readable.
- **Sound.** `fold/springsound.js` synthesizes clockwork with Web Audio
  (filtered noise for ticks and ratchets, inharmonic partials for the
  press, bell partials for deliveries and wins) through a generated room
  reverb. It shares the app's AudioContext (`audioContext()` from
  game/audio.js), so it starts only after a tap; any cue it lacks falls
  back to the plain tones. The idle escapement ticks very quietly while the
  board is open and sound is on. Haptics are heavier in Springworks.
- **Saves.** Backup version 25: Fold data may carry `style`. Older saves
  and backups read as Springworks.
- **Type (1.20.1).** Springworks first used a book serif (Iowan Old Style,
  Georgia on Android), which read as dated. It now uses Archivo, a
  grotesque from the same industrial-type tradition as the brass plates
  it sits on, self-hosted as `fonts/archivo.woff2` (one variable file,
  width 62–125% and weight 100–900, Latin only, 90 KB, SIL OFL in
  `fonts/OFL.txt`) and precached, so it works offline with no third-party
  request (CSP stays `default-src 'self'`). Body text is set at full
  width; titles, stats, buttons and board labels at 85–87% width and
  weight 650 so they read like engraved plates, with tabular figures for
  counts. The italic file would double the download for three uses, so
  in Springworks those are set upright instead. Symbols (◆ ★ ♥ ⚙) fall
  through to the system fonts. Plain keeps the phone's system font.

## Fold: pacing and names (1.17.0)

- **A link's start beat.** `link.wait` (2 or 3, absent for beat 1) is set
  by `setWait` (the `wait` action, free). `send` skips a channel before its
  beat, so round-robin moves on to the next link; tokens stay in the
  outbox, which is what makes it pacing rather than a loss. Capacitive
  stores carry the link's `wait` and cross on that beat instead of beat 1.
  `wait` survives Reverse, folding (moved links) and `cleanRun`, which drops
  any other value. Chosen over holding tokens back at a source: it uses the
  existing link sheet and round-robin, and needs no new kind of state.
- **Names.** `renameInvention` (the `name` action, free) and
  `renameDiscovery` in save.js. `cleanName` trims, folds spaces, strips
  control characters and `<>`, and caps at `NAME_MAX` (24). The Journal key
  doesn't use the name, so a renamed invention is still the same discovery.
  Renaming in a run renames its Journal entry too.
- **Saves.** Backup version 23: links may carry `wait`.

## Fold: deeper reactions from the design (1.16.0)

- **Fusion.** `execute` keeps a `catalysed` set (parts next to a primed
  Catalyst, alongside `boosted`). A Synchronizer there that can't join a
  Cell and a Signal uses `FUSION` (two Cells into a Core) instead. The op
  records what it used, so folding it captures that recipe; atoms are
  conserved, so the fold's check needs nothing new.
- **Circuit inventions.** `fold` asks `topology` whether every folded site
  is in one Circuit and, if so, marks the invention `loop`. `keepOf` gives
  a loop invention two leftovers wherever it stands. `loop` is part of the
  invention's identity (`partsKey`, and `|loop` on the Journal key), so a
  plain fold of the same parts stays a separate discovery.
- **Bridge.** `bridgesOf` (in `topology`, once unlocked): for each part that
  makes things, the network's other parts and live fixtures without it, as
  an undirected graph; it is a Bridge if two or more of the pieces each hold
  a source, a terminal and one of its feeders. It is boosted from beat 1.
  Requiring feeders on both sides matters: without it, a quarter of the
  ghost's turns had one, goals rose, and the Architect fell below half.
- **Saves.** Backup version 22: inventions and Journal entries may carry
  `loop`.

## Fold: growth from the design (1.15.0)

- **Deepen** (`deepen(st, id)`, action `["deepen", id]`) adds to
  `st.deep[id]`; `supplyOf(st, f)` is the plan's supply plus that, capped
  at `SUPPLY_MAX`, and 0 on the source's Drought. Everything that reads a
  source's supply (the sim, the board label, the sheet) goes through it.
  It is the turn's change; its price rises with every Deepen in the run.
- **Study** (`study(st, key)`) adds an unlock key to `st.studied`, and
  `isUnlocked` counts it, so every check that gates a part, upgrade or
  shape lets it through without knowing about Study. It isn't the change.
- **Bots.** The generator never uses either: goals are set without them,
  so they can only make a run easier. `playPlan(…, { growth: true })` has a
  style Deepen when it has no change to make and Insight to spare; the
  balance report shows the difference.
- **Saves.** Backup version 21: the run gains `deep` and `studied`, kept
  only when they name a source or an unlock of the run.

## Fold: goals from the design (1.14.0)

- **Same beat.** A goal `{pair: [a, b], n, by}` counts the beats up to
  `by` in which both arrived anywhere (`pairBeats`). The generator asks for
  the ghost's best pair (by priority) on a quarter of turns from turn 4.
- **Kept up.** A kept-up goal is an ordinary delivery goal with
  `keep: {from, k, of}`, written on each of its `of` turns. `goalsMet`
  needs this turn's count and `st.kept[from:at:res] >= k - 1`; `runTurn`
  writes the new run, and drops any that end or slip. Only the last pays
  (`KEEP_REWARD`). They're laid in a pass after the ghost has played the
  whole run (`keepGoals`), over three non-Grand turns where it made the same
  delivery each time, so they stay winnable; their Insight comes after the
  ghost's actions and can't make one fail.
- **A Grand Work over the final turns.** Runs of `GRAND_TWO` (15) turns or
  more mark their last two turns `grand`. `grandPart(plan, t)` says which
  part a turn is; the first asks `GRAND_EARLY` (70%) of each delivery, the
  last `GRAND_SHARE` (75%). Both have the extra supply and no event.
- **Saves.** Backup version 20: the run gains `kept`, and goals may carry
  `pair` or `keep`; `cleanPlan` and `cleanRun` keep them only when valid.
  An older run reads as nothing kept up.

## Fold: events from the design (1.13.0)

The design's gap list, worked from the top (one release each). This one
adds three events, so the world pushes back in the second half of a run.

- **Fault, Storm, Boom.** A Fault (`{kind, site}`) kills one site for a
  turn: in `execute`, its part never operates and every link touching it is
  left out of the channels, so nothing crosses. A Storm (`{kind, at}`) over
  a fixture drops its links unless Insulated: Insulated now protects, as
  the design's "insulated links protect from environmental interference".
  A Boom (`{kind, at, res}`) is goal-only: an optional goal paying
  `BOOM_REWARD` (◆4) for everything of `res` delivered at `at`.
- **Aimed at the ghost's network, decided in advance.** `pickEvent` only
  chooses the kind; when the ghost reaches the turn, `aimEvent` points a
  Fault at one of its parts and a Storm at a fixture it links to (with
  nothing to hit, the event is dropped). The plan, events aimed, is still
  complete before the player starts, so the forecast shows the site a turn
  ahead and every run stays winnable: the ghost plays under the event and
  its goals come from what it delivered. Storms come only after Insulated
  has unlocked (by at least a turn), Faults and Storms from turn 5.
- **The ghost weathers it.** `weather` moves a part off a Fault to the free
  site that delivers most (◆1, not its change), and spends the turn's
  upgrade on Insulating the Storm's best link. A Boom picks what the ghost
  made least of over the last three turns.
- **The board** marks a Fault's site (a crack) and a Storm's fixture (a
  cloud), solid this turn and dashed for next turn, and fades the links
  they stop (`.is-blocked`). Sheets say what it means for a site or link.
- **Saves.** Backup version 19: a turn's event may carry `site` (a
  site with no fixture) and `res`; `cleanPlan` keeps them only when valid.
  Older backups import unchanged.

## Fold: theme and polish (1.12.0)

- **Looks are words only.** The Laws of reality look (`fold/words.js`)
  maps whole capitalised words (and a few whole lines) to new ones. It is
  applied to the DOM, not the data: a MutationObserver on Fold's home
  view, board and guide passes every text node, title and aria-label
  through `say()` as it is drawn, before it is painted, and remembers what
  it replaced so switching back restores it. `say()` never produces a word
  it would change, so the observer's own edits settle at once (a unit test
  checks this on every part, tutorial and guide text). Nothing saved
  changes, so seeds, backups and the Journal are look-free.
- **Sound.** `fold/sound.js` decides cues with pure functions (tested) and
  plays them with the shared `tone()` from `game/audio.js`, on the same
  Sound and Vibration settings as the other games. Audio starts on the
  first tap on Fold, as browsers require.
- **Today's run** is `dailySeed(day)` in `gen.js`: FNV-1a over the local
  date and a mix, so it needs no server, and the plan carries `daily`
  through saves. The day comes from the phone's clock in `main.js`, never
  in the rules. Results live in the Fold save (`daily`, the last 60 days).
- **Saves.** Backup version 18 (the Fold save gains `daily` and `look`); a
  version 17 backup imports, with no daily results and the Engineering
  look.

## Fold: topology (1.11.0)

Four effects from the graph's shape (Triad, Circuit, Nexus, Redundancy;
see `docs/FOLD_PLAN.md`), all in `sim.js` and all pure.

- **Graph, not layout.** `topology(st)` works from the links alone: Tarjan's
  strongly connected components (a Two-way link counts both ways) for
  Circuits, and every set of three linked makers of different kinds for
  Triads. Its lists are sorted by site so they are stable.
- **Where tokens came from.** Each token carries two bitmasks through
  `execute`: the kinds of source it came from and the sites it passed. A
  part's work ORs those of what it takes (and adds its own site), so a
  Nexus is a recipe part whose work's mask covers all three kinds of
  source, and two deliveries to a terminal are independent when their
  route masks share no bit. Tokens kept or stored overnight start with an
  empty source mask and their site's bit.
- **Order by uid.** Parts now act in the order they were built (fixtures
  first, by site), not by where they stand. With Triads sharing inputs,
  the order decides who takes a waiting token; tying it to the board
  position would make moving a part change what happens, which the
  topology section of the PDF rules out. The Catalyst's neighbours are
  still the one thing position decides.
- **Unlocks and saves.** Shapes are unlock keys (`TOPOLOGY_IDS` in
  `UNLOCKABLE`), so the tutorial and runs saved before 1.11.0 have none.
  A shape goal is `{ topo, n: 1, by: 3, must: false, reward }`; the log
  records goals `shielded` by Redundancy. Backup version 17; a version 16
  backup imports unchanged.
- **The guide's shape examples** are run with every unlock and again
  without the shapes, so the guide can say what each changed; a unit test
  holds each to its text.

## The Palimpsest, a preview (since 1.28.0)

The fourth game, about laying a lost building's rooms on its empty
footprint. The plan is in [palimpsest/](palimpsest/README.md). Stage 1 was the
drafting alone; the owner passed it at gate 1. Stage 2 adds rooms to enter
(the Vestibule in 1.29.0, four more in 1.30.0), a journal (1.31.0), and ink and pins (1.32.0); its
gate was passed too. Stage 3 added puzzles (1.33.0 to 1.35.0), and stage 4 ends
the first story: the Trestle in 1.36.0, the last room in 1.37.0, a beginning and an ending in
1.38.0, and its release in 1.39.0. Stage 6 adds a second ground, the Annexe
(1.42.0), and stage 7 a third of two sheets (1.44.0).

- **Released in 1.39.0.** Until then it sat behind Settings → Preview, off by
  default (`pocket-preview-v1`, now ignored, and removed by a reset).
- **Loaded when opened.** `app.js` imports `palimpsest/main.js` and adds its
  stylesheet the first time the route is visited, so the start of the app does
  no more work than before. Its files are still precached for offline use.
- **Three layers.** `engine/` is pure and imports only itself (a unit test
  checks this); `content/` is data; `ui/` asks the engine and draws. An
  expedition is plain data and `apply()` returns a new one. Costs, conditions
  and reachable rooms are worked out each time and never saved, so they can't
  disagree with the layout.
- **Rooms are drawn by code, not stored as pictures.** `scenes/sketch.js` turns
  positions in metres into a one-point perspective sketch, and each room is a
  short file that says what stands where. So a door in the drawing opens on
  whatever stands behind it on the plan, the radiator is warm when the room is,
  and a new room costs a few kilobytes. The plan's own door order names the
  doors, so a drawing is right whichever way its plate was turned. Drawings are
  loaded on first entry.
- **More than one ground (1.42.0).** Each has a content object of its own:
  plates, scenes, puzzles, truth, footprint, start. Everything in `engine/` is
  handed one and knows no other, so the second needed no new rules but water
  and air. `engine/grounds.js` has the few questions that are about all of them:
  which there are, which an expedition is on (by its sheet's name) and how a
  save names one. The first is saved without a name, so older saves are read as
  they were. Documents are shared, as the journal is one. Pins are counted on
  each ground, and each has a Trestle.
- **A ground of two sheets has two contents (1.44.0).** `faces` holds one for
  each sheet, and `run.on` says which is in view. Everything in `engine/` is
  given that one (`facing()`), so drafting on two sheets is the same code as on
  one. The run has the tray, cabinet, cuts and pockets of the sheet in view, and
  `other` has those of the other; turning swaps them. Only what is about both is
  given the ground itself: beginning, ending, saving, replaying. A run or plan
  without `on` or `over` is read as before.
- **What comes up is worked out from the older sheet as it stands,** through the
  same door as before, `engine/history.js`: pipes under Passages and Crossings,
  and hollows in walls. The older content has no reference to the newer
  (`beneath` points one way), so it can't read it, and a test plays both ways.
- **The newer sheet goes by the first ground's name,** as it is the same house, so
  a room put in ink on one is in ink on the other.
- **A pipe doesn't ask how a room came by its warmth.** All rooms over one run
  share it, which is what the rules say in the game. The draft let only the source
  itself feed a pipe, and was wrong for a room warmed through a wall.
- **A room that stands for good leaves the cabinet.** The two before had no plate
  to leave; the third has.
- **A ground opens by a condition** (`content.opens`), looked up in what is
  saved, so nothing records that it has been found. Until then nothing on
  screen mentions it.
- **Water goes through walls and air through doors.** `spread()` in
  `engine/conditions.js` takes what counts as next to a room, so the two are one
  rule. A room can need several things, and can need a thing to be absent.
- **A lay is recognised by the whole room**, cells, doors and windows. Until
  1.42.0 doors alone were compared, and a room with the same doors either way
  round could be checked against the cost of the other way. No plate on the first
  ground could show it.
- **Making a room (1.41.0).** `npm run room` writes a first drawing from a plate
  and makes a sheet of pictures of a room in every state (how to:
  `palimpsest/3-technical-design.md`, section 8). The drawings are plain calls
  to `draw()`, so `scripts/palimpsest-paper.mjs` can stand in for the page and
  check all of them in a moment without a browser; what needs a real layout is
  measured in the browser by `scripts/palimpsest-measure.mjs`, which shows a
  room by itself, without an expedition that leads to it. Both run in the tests
  for every room in `content/scenes.js`. What rooms share (doors with the light
  they let in, windows, the lamp, a named part) lives in `sketch.js`; moving it
  there changed no line of any drawing.
- **Things in a room** are listed in `content/scenes.js` and documents in
  `content/documents.js`. A test checks that every part is drawn, every document
  can be found, and none is over 120 words. Tap targets are sized from the
  drawing and never under 44px.
- **The journal can't give anything away.** `journal.js` holds its rules and
  imports nothing, and `openJournal()` is handed a few parts of the content by
  name; a unit test pins both lists, so truth or puzzle data added later can't
  reach it. It never sorts by relevance.
- **It is a dialog and not a route,** so the plate you had chosen or the
  document you were reading is still there when it closes. Typing is saved half
  a second after it stops, and at once when the app is hidden or closed. Each
  save reads the stored notes first, so two writers can't undo each other.
- **Limits:** 200 notes of 1,000 characters, 200 links, 40 plans. Past 40, the
  oldest plan without a note or a link goes first.
- **Puzzles are data** (`content/puzzles.js`): small state machines run by
  `engine/puzzles.js`, with conditions written in the few words of
  `engine/rules.js`. A new one changes only `content/`, plus a picture if it is
  a new thing in a room. A machine's state is a short text in the expedition,
  so a half-thrown switch survives closing the app. A wrong move can only go
  back a step: nothing is used up or broken.
- **Actions in rooms return grants.** `outcome()` gives the new run, what to
  say, and what lasts (a document found, a puzzle solved for good).
  `keepGrants()` in `save.js` writes those before the run; keeping one twice
  changes nothing.
- **What an expedition begins with is in it.** Puzzles solved earlier are part
  of `from`, so rules such as "the dynamo runs once started" read only the run,
  and a seed and a log still replay it.
- **`npm run check:palimpsest` checks the content**: every reference exists,
  every puzzle can be solved and is taught first, none wait for each other,
  the rooms each needs can stand together, and each deduction has one answer.
  A unit test runs the same checks, and feeds them content broken on purpose.
- **Things you pick up are never used up** and stay until you leave, so there
  is no way to lose one, and trying something in the wrong place only says so.
- **Tools are found once and kept in the world**; the one chosen goes into
  `from` with the pins. Finding one with empty hands uses it at once. The Chisel
  allows a second cut, so `used.cut` is a list since 1.35.0; one cut or none, as
  saved before, is still read in runs and past plans.
- **A number the cabinet has no plate for may get an answer**
  (`content.answers`), and never costs a slip. Numbers work without having found
  the register: knowledge isn't locked behind a save.
- **The Trestle never answers** (`trestle.js`, `ui/trestle.js`). Outlines may
  overlap, nothing is refused or coloured, and it is given only what the journal
  is given, so it can't know a true place. A unit test checks its imports. It is
  kept with the notes; notes from before 1.36.0 get an empty one.
- **What stands in the grass always has its words:** on the plan, in the list
  and on the Trestle. Rooms and doorways are tapped in front of it, so a phone
  never has to tell two small targets apart.
- **Where rooms stood has one answer, by trying them all.** `WHERE` in
  `scripts/palimpsest-clues.mjs` has each clue as a test, with the document or
  thing it is learned from; `npm run check:palimpsest` fails if one can't be
  read, or if they leave more than one arrangement.
- **Tools over the cabinet, and two at a time (1.43.0).** `withdraw` in a tool
  lets the `withdraw` action take a tray plate out of the expedition, and
  `ahead` shows the cabinet's next plates (`ahead()`; the inspector already
  had them). Withdrawn plates are kept in `used.withdrawn`, because a saved
  expedition is refused unless every plate is somewhere exactly once. Once the
  puzzle in `rules.two` is solved, a second tool goes along: `second`, beside
  `tool` and not a list in its place, so older saves read as they are and a
  save without one hasn't changed. `toolOf` joins what the two do.
- **Pins and tools are changed from what is saved,** not from the page's copy, so
  two panels on one page can't undo each other.
- **Puzzles about order are proved by trying every arrangement.** Their clues
  are written as tests in `scripts/palimpsest-clues.mjs`, outside the app;
  exactly one arrangement may fit. The keys' handles are drawn from the plates'
  own outlines and doors (`scenes/key.js`), so they can't disagree with them.
- **An expedition begun before 1.33.0 keeps its power.** The dynamo then ran by
  itself, so such a run is read as having it started, for that expedition only.
- **Ink is worked out, not granted.** A layout shows it, so `engine/ink.js` compares the layout with
  `content/truth.js` after every action, and whatever is true is added to
  `pocket-palimpsest-world-v1` if it isn't there. Doing that twice changes
  nothing, and a write that was missed is made good by the next one.
- **Some rooms have no plate** (spoiler: how they come to stand is `restore()` in
  `engine/ink.js`). It runs after every lay and at the start of an expedition.
  The rooms it adds are part of the sheet, so they are saved, counted and
  replayed like any other; they cost nothing and can't be pinned. The rule is
  general, so more such rooms need only content.
- **Older sheets are read through one door.** `engine/history.js` says what came
  up from a sheet below: for now, hiding places. Nothing in it reads a newer
  sheet, and a plate laid on an older one is a puzzle of kind `place`, with every
  spot tried by the checks.
- **The first expedition has a fixed seed** (`content.first`), the same for
  everyone. It opens with the Trustees' letter, and the line under the plan says
  how to lay, go in and leave, once each. The goals shown while testing are gone:
  the game names none, and the bots keep theirs in `scripts/palimpsest-bots.mjs`.
- **What the player finds out is asked on a form** (puzzles of kind `form`). It
  offers only people and days that something they have read mentions, takes one
  try an expedition, and never says which part is wrong. The checks try every
  way to fill it in.
- **A room can stand for good** once a puzzle is solved (`content.stays`). It is
  worked out from what an expedition began with, so nothing more is saved.
- **Help is a letter, and off by default** (`letters.js`; decision D10). After
  three expeditions with nothing new it names a paper worth rereading, and not
  why. How long it has been is worked out from the numbers on what was found.
- **Leaving a screen closes what is open over it.** Until 1.38.0, the phone's
  back with a paper open left a hidden dialog that held every tap.
- **A place is only ever "wrong",** never "wrong in this way", as with every
  board.
- **Rules never mention a true place.** Costs, misfits and lays are the same
  with the truth emptied out; a test plays both side by side. The only sign is
  the drawing, after the lay, and the words "Drawn in ink" for a screen reader
  or a tap.
- **How an expedition began is saved in it** (`from`: pins, gifts, and whether
  a Passage was sure), so a seed and a log still replay it exactly.
- **`content/truth.js` holds the solution** and opens with a warning. Anyone
  can read it in a browser; hiding it would take a server.
- **Nothing random after the shuffle.** Plates go back to the bottom of the
  cabinet, so a seed and a log replay an expedition exactly.
- **Saves** are `pocket-palimpsest-run-v1` (written after every action), the
  world (above), and
  `pocket-palimpsest-notes-v1` (the last 40 plans, the documents found, and the
  journal's notes and links). They use `localStorage`, not the IndexedDB
  suggested under Storage below: full to every limit they are under 300 KB,
  and writing at once is what lets the app close at any moment. An
  expedition that can't be read is closed and its plan kept. Backup
  version 27 and later carry all three in one `palimpsest` entry, or null if the game
  was never played (28 marks saves that may name a second ground, so an older
  app refuses them and doesn't drop that part; 30 marks saves of two sheets, and 31 the last two grounds and the signed house); an older backup, or a null, leaves the game as it is.
  `app.js` copies the saves as they are, so exporting doesn't load the game;
  importing loads `restore.js`, before anything is written, to clean them. It
  is all or nothing: if the phone is full, what was there is put back. The
  largest file it takes went from 1 MB to 4 MB, since a full journal alone can
  pass the old limit.
- **Playing without touch or sight.** The plan's cards and buttons are drawn
  afresh after every action, so `ui/expedition.js` puts focus back on the same
  control, or on what it was about. Papers are sized in `rem`, and on an iPhone
  from its own body style, which is the only way its text size reaches a page.
- **Taps just after a lay are ignored** for a third of a second, so a double
  tap can't spend anything.
- **A third thing comes up from an older sheet: chimneys (1.45.0).** `fluesOf()`
  in `engine/history.js` gives the cells over a lit fire, and conditions read
  those as they read pipes. A new condition, `cold`, is only "not warm".
- **The last ground is a sheet with no truth (1.45.0).** `content.blank` makes
  every lay ink by itself, for that ground alone: nothing of it is added to
  what is known of the others. What people ask for there (`content.wishes`) is a
  list of ordinary conditions, so the plan, the list and the last puzzle all
  read the same thing.
- **A room can be rubbed out where `rules.rub` says so** (spoiler: why, in
  `palimpsest/10-act-three.md`). It is an action in the log like any other, so a
  seed and a log still replay an expedition exactly. A room
  it cuts off from the door stays on the sheet, but nobody in it counts as
  pleased until it can be reached again.
- **The signed house is kept in the world** (`world.signed`: the expedition's
  number, its rooms and doorways). It is cleaned on reading like the rest, can be
  signed over, and marks the end of the story for the first screen.
- **The game's files may come to 820 KB** (D19, D24, D25; 812 KB in 1.51.0). They stay in one precache: files
  fetched only when a ground is found would not be there offline.
- **Developer tools** are at `#/palimpsest/inspect`, linked from nowhere.
- **Balance.** `npm run balance:palimpsest` rewrites
  [palimpsest/BALANCE.md](palimpsest/BALANCE.md) with bots, and a unit test
  runs a quick version.
- **What comes after the end was released in 1.48.0** (`docs/palimpsest/11-epilogue.md`).
  In 1.46.0 and 1.47.0 it sat behind Settings → Preview, off by default
  (`pocket-palimpsest-preview-v1`, now ignored, and removed by a reset). `main.js` asks one
  question, `after()`: does the player have the letter that comes with the last signature?
  Before that nothing reads the new content.
- **New words are added, never changed.** What a thing says as well is in `ALSO`
  (`content/epilogue.js`), hung on the scenes as `also`, and said after what it says now.
- **A third sheet with rules of its own** (spoiler: which) is `DEEP.middle`, with its rules
  in `engine/middle.js` and its screen in `ui/middle.js`. It has no log: it is
  `world.pencil`, judged by `settle` when an expedition ends, and it never writes to the
  sheets of an expedition. `run.up` says that the player is on it. Backup version 32.
- **A ground can have variants** (1.47.0; spoiler: which). `ground.over` holds them, whole
  grounds made from the first by `content/index.js`. `over()` in `engine/grounds.js` picks
  one from the world when an expedition starts. After that `run.yours` says which it is on, so
  a change in the world never alters an expedition under way. The variant's `beneath` is a
  sheet the player signed, copied into the run.
- **What the player chooses to keep is in the world, not the run**: `world.yours`,
  `world.over` and `world.things`, all optional. Conditions ask with `kept`. The house that
  was signed first stays in `world.signed`, which nothing in the epilogue writes to. Backup
  version 33.
- **`scripts/epilogue/` holds proofs, not content**: the solutions and the checks that use
  them. They aren't deployed. They read the app's own files, so a unit test fails if a
  change breaks them.
- **Bare Ground was released in 1.51.0** (`docs/palimpsest/12-bare-ground.md`). In 1.49.0 and
  1.50.0 it sat behind Settings → Preview, off by default
  (`pocket-palimpsest-bare-preview-v1`, now ignored, and removed by a reset). `field()` in
  `main.js` asks for `world.signed`, so there's no sign of it before the first game's end. Its
  screen is `#/palimpsest/bare`.
- **It keeps a record of its own** (`pocket-palimpsest-bare-v1`, `palimpsest.bare` in a
  backup; backup version 34, 35 for all four buildings, 36 with the end) and writes to
  nothing else. An older backup leaves the record as it is. Only the rooms lifted are kept, in
  order: what stands, what it has cost and what can go next are worked out from them again
  (`after()` in `engine/bare.js`), so a record that can't have happened stops where it goes
  wrong.
- **It has no drawings or room words of its own.** `standing()` in `ui/bare.js` makes a run
  out of the rooms left standing, with every puzzle solved, and the plan, the rooms and their
  words are made from that as in the first game.
- **Its four buildings are in the game** (1.50.0; `content/bare.js` and
  `content/bare-rest.js`), as data, down to what each line of a card means (`so`, read by
  `says()` in the engine). A building opens for good once the one before it is down
  (`openHouses()`), and the record's `on` names the one in hand. `scripts/bareground/` holds
  proofs, not content: it reads all of it from the app, so there's one copy, and a unit test
  fails if a change to the first game breaks any of it.
- **The end is a copy of the player's own house** (1.51.0; `engine/bare-end.js`,
  `ui/bare-end.js`). `world.signed` is copied into the record (`own`) and never written to. The
  copy is a building like the others (`ownField()`), so the same screen takes it down; until
  some of it is down it follows the latest house signed. One that couldn't have been signed is
  dropped (`cleanOwn()`).
- **It works on any house that can be signed.** `survey()` never guesses, so what it puts down
  is so, and `marksOf()` adds an outline in the grass until all the papers together are
  enough. A unit test compares it with trying every arrangement of small houses, and others
  try the 17 houses of the first game's own checks with rooms added at random. A doorway that
  was cut is on no plate, so papers leave it out.
- **The fewest papers are worked out a little at a time** (`fewest()` is a generator), because
  a slow phone may need a second for it.

CI runs the browser tests as two jobs per device, each with half of them
(`--shard`), side by side, because one job per device had come close to its time
limit.

## Quiet Hours (a preview since 1.52.0, released in 1.56.0)

The fifth game, about sound. The rules, and why they are as they are, are in
[quiet/README.md](quiet/README.md). Phase 1 (1.52.0) was 18 puzzles; phase 2
(1.53.0) added a whole night, the town's people and slips, a map, bells aloud and
three looks, which all stay; phase 3 (1.54.0) adds 22 puzzles with people who only
hear two sounds at once, snow, and people out walking; phase 4 (1.55.0) adds 22
more with a frozen river, a dog, a second clock and an echo; phase 5 (1.56.0) adds
the last part and the ending, and releases it; phase 6 (1.57.0) adds what comes after
it, and a puzzle for every date.

- **Released in 1.56.0.** Until then it sat behind Settings → Preview, off by
  default. The old switch (`pocket-quiet-preview-v1`) is no longer read, and a
  reset clears it. The names Quiet Hours and Tolling were looked up first: no other
  puzzle game was found with either.
- **The last part is found, not listed.** `quiet/stray.js` decides when it can be
  looked for and what is open. Until then it isn't on the map and its addresses
  lead to the list. It keeps rules of its own in the same `judge()`, picked by the
  town's data, so the screen, the hints and the proofs needed no second engine.
- **Loaded when opened**, like The Palimpsest: both are now entries in
  `FETCHED` in `app.js`, each a module with `enter(id, { fresh })` and `exit()`.
  Only `quiet/save.js` loads with the app, for the backup. The
  whole game must stay under 300 KB (a unit test), and is 289 KB. It was 220 until
  phase 6; the owner chose to raise it rather than leave the almanac out.
- **The almanac is content, not a generator** (`quiet/pages.js`, read by
  `quiet/almanac.js`). Making a puzzle takes seconds to minutes of a desktop
  processor, and proving one has to be done before it's seen. So 366 are made and
  proved beforehand, and written as letters, a quarter of a step to a letter, about
  a tenth of the size of the same in `towns.js`. A page becomes a town through the
  same `town()`, so nothing else knows where it came from. Its puzzles are named by
  date (`d-0229`), which is also how the save has them.
- **One map draws and judges.** `quiet/sound.js` works out how long sound takes
  from the clock and each tower to every eighth of a step, and the water, the
  strip and the result all read that. So a bed that looks calm is calm.
- **The same on every phone.** The rules use only `+ - * /`, square roots and
  comparisons, which every browser rounds alike, so a puzzle proved in Node is
  proved everywhere. A unit test lists the `Math` functions allowed.
- **Save** `pocket-quiet-v1`, `{ done, tries, listened, last, choice, streak }`, always passed
  through `sanitizeQuiet` and read afresh on entry, so an import or a reset
  needs nothing more. Backups have it since version 37. On a whole night a bell
  has a time for each hour, `[tower, late, late, late]`, which is version 38,
  39 adds `choice`, from the end, and 40 `streak`, the almanac's nights in a row
  (`{ last, run, best }`, by the phone's own date); older ones are read as they are.
- **A look paints whole pictures.** `water.js` works out the heights and a look
  in `looks.js` turns them into colours in one loop of its own. Asking a look for
  one pixel at a time halved the frame rate. With the processor slowed six
  times, a strike with four sounds runs mostly at 60 frames a second in Lamplight and
  Cut paper; Engraved draws lines and is slower where there is no graphics chip.
  Which look is chosen is this device's own (`pocket-quiet-look-v1`), and isn't
  in a backup.
- **Hearing belongs to a house, not a place.** `hear()` takes `{ place, walk }`,
  so somebody out walking is heard for with the same code as somebody at home:
  the time is where the sound catches up with them. Slow ground is a weight in the
  one map of travel times, so the water, the strip and the result all follow it
  too, and nothing else knows about snow.
- **A sound can come of a sound.** `soundsOf()` takes the maps, because the echo
  sets off when the clock reaches the rock face, and the dog barks when the first
  sound reaches her. Each has a map of travel times like any tower's, so drawing
  and judging them needed nothing new. Whatever isn't a bell says what it is in
  `by`. The echo is one more wave from every cell beside the face, each starting
  when the clock gets there, which is what a reflection is; a unit test holds it
  against the mirror image. The river's curve is made once, in `bed()`, for the
  rules and for the picture.
- **The Sound switch is shared.** `quiet/ring.js` is the one file that reaches
  outside the game, for the audio context and the switch every game follows. What
  is rung comes from `score()`, which is pure and tested.

## Stopover (since 1.58.0)

The sixth game, about working out a language. The rules, and why they are as they
are, are in [stopover/README.md](stopover/README.md).

- **Loaded when opened**, through `FETCHED` in `app.js`. Only `stopover/save.js` comes
  with the app. It was behind Settings → Preview until 1.60.0; a reset still clears that
  switch (`pocket-stopover-preview-v1`).
- **Four looks, one set of shapes.** A look is an object with the same eleven parts
  (`backdrop`, `birdMark`, `rowOf`…), as SVG text made from `shapes.js`, and a unit test
  holds them to that. `looks.css` colours each under `[data-look]`. Answers are poses, in
  the groups `shapes.js` makes, so a look can't change what a bird does. Which one is in
  use is this device's own (`pocket-stopover-look-v1`), not in a backup.
- **No SVG filters.** The notebook's samples used them, and they can be slow on phones.
  `pen.js` moves the points of a path instead, and keeps what it made.
- **Sound** is `song.js`: pure notes from `song()` and `reply()`, played by `sing()`. The
  switch and the audio context are the ones every game uses.
- **A flock is a number.** `makeFlock(seed)` makes the language, the writing, the
  forty birds and the letter, always the same, so the number is all that's saved and
  flocks never run out. The price is that `flock.js` can't change under somebody's
  week or atlas: a unit test pins eight flocks. When the generator has to change, new
  flocks need a new kind of number. 1.59.0 did that for its new habits: numbers from
  2^30 (`LATE`) are made the new way, and those below it exactly as 1.58.0 made them.
  1.62.0 did it again: from 2^31 (`SEEDS`) a number is an advanced flock's, 2^31 times
  its mix of six traits plus an ordinary number, up to 2^37. `makeFlock` sends those to
  `deep.js`, and another test pins seven. `habits.on` is there only on an advanced flock.
- **Proved on the phone, before it lands.** `fair.js` plays each flock's week with two
  pretend players and turns away any that can't be worked out. About a fifth of
  a second with a desktop slowed six times, so it happens as the button is tapped.
- **The week is derived, not stored.** The save has the offers made and the orders
  sent; `whereIs()` in `week.js` works out the day, the bird and the screen from how
  many there are. So a save can't contradict itself, and a broken one is caught by
  counting.
- **Save** `pocket-stopover-v1`, `{ week, done, daily }`, always passed through
  `sanitizeStopover`. In backups since version 41, `daily` since 42, and
  a week's `rules` and `asked` since 43. Since 44 there's also `on`, the traits the next
  flock is to have, and an advanced flock's offers have five parts instead of three: how it
  was offered and where from. A week with the wrong kind for its number is dropped.
- **Advanced flocks have their own proof**, `proof.js`. There are too many languages to
  list, so it holds partial ones and decides only what a phrase makes it decide.
- **A mark is a symbol like any other**, one of the flock's sixteen, that `flock.joins`
  says goes on the one before it. Only the screens put the two together (`written` in
  `pieces.js`), so phrases, orders and guesses are still lists of symbols.
- **The flock of a day comes from its date** (`dailyFlock`), with nothing fetched. It
  has a week of its own in the save, so it never pushes out the one on the roof. It's
  the same for everybody only while `isFair` turns away the same flocks: a unit test
  pins three days. Change that, and a day's flock must keep the old rule.
- **The player's rules are tried with the flock's own grammar.** `rules.js` turns what
  they've written down into habits, and `say()` makes the line. A rule or a guess that's
  missing leaves a gap, and nothing compares it with the real one until the crate has gone.
- **Pointing is an order the flock writes.** It's kept in `orders` like any other, with the
  evening in `asked`, so the morning, the notebook and the save treat it the same.
- **The atlas keeps only a number and a score** for each flock, and makes the rest
  again. A code (`code.js`) is that number with bits that check it, and longer for an
  advanced flock.
- **The picture is redrawn only when it would be another one.** Everything else is
  rebuilt after each tap. A bird's answer is an attribute on the picture
  (`data-pose`) that the CSS turns into where its parts end up; motion only gets it
  there, so nothing is lost without it.
- **The buttons at the bottom rest for 0.3 seconds after one is used**, because they
  change under the player's thumb. A double tap would otherwise skip an answer, waste
  a try, order nothing or lose the results.
- **`quiet/dom.js` is shared.** It only builds elements and icons.

## Last Ferry

The seventh game, about when to stop. The rules, the numbers behind them and the
landings are in [ferry/README.md](ferry/README.md).

- **Released in 1.65.0**, and loaded when opened, through `FETCHED` in `app.js`. Only
  `ferry/save.js` comes with the app. In 1.63.0 and 1.64.0 it was behind Settings →
  Preview. A reset still clears that switch (`pocket-ferry-preview-v1`).
- **A night is a landing, what the boat is fitted with, a number and a string of moves**, one character each: a seat,
  wait, cast off, or on to the next crossing. `rules.js` is pure, and `replay()` makes everything on
  screen from those four, so a save can't contradict itself and a reload shows the same
  moment. Moves that can't have happened are left out, with everything after them.
- **So the crowd and the rolls can't change under a night.** Codes, nights begun and
  nightly dates would all mean something else. A unit test pins four nights from home, one
  from each landing and three dates. If a crowd has to change, new nights need a new kind
  of number.
- **What's different at a landing is data** (`landings.js`): its crowd, its waves, the seats
  its boat hasn't got, and how that starts and leans. `rules.js` knows the few keys it can
  use. Home is the empty one, so nothing there can change a night from home. A new
  passenger goes at the end of `KINDS` with none in the usual crowd, for the same reason.
- **So is what's fitted to the boat** (`fittings.js`, since 1.66.0): who it brings, whose
  places they take, and the seats, the cabin or the lean it gives. A fitting's people have
  none in any other crowd, so nights without one are as they were, and the fitting is part
  of the night, not of the boat it's sailed in later. At most five kinds of any one size can
  be on the quay, because that's what fits under an outline. A test holds every landing with
  every fitting to that, and to 34. One fitting at a time keeps it at 81 crowds to check
  and not 2,304, and makes it a choice.
- **Ask `near()` who is beside whom on a boat**, and not `beside()`, which only knows the seats.
  At the long table (1.67.0) everybody is beside everybody. The geese are taken all together
  there, because geese don't mind each other. Taken one by one they would.
- **A pirate and an acrobat are paid by the lean as they sit**, kept as `tilt` on the boat and
  made again by every replay. Paying by the lean of the moment was tried, and careful play
  earned less than careless: it's everybody after them who moves the boat.
- **The pen is one seat, and free.** With two seats, or with fares from it, it paid far more
  than any other fitting and there was nothing to weigh up.
- **A drop can go as well as come** since the pump. `letIn()` says what came in between two
  boats, and everything that shows, says or sounds a drop asks it. Don't compare how many
  there are.
- **Two lists come from the number**: the queue, and one roll for each wait. How anybody
  is seated doesn't change either, which is what makes the same night a fair comparison.
- **The skippers only know what the player does.** `odds()` counts who it could be from
  the outline and what's left of the crowd, never who is next. A test swaps the next
  passenger for another of that size and expects the same odds.
- **Water is always whole drops.** The sleeper's two seats would make half steps of lean
  with an odd weight, so a test holds lean and drops to whole numbers.
- **Codes** (`code.js`) are the number times 251 plus 97 in 32 letters, so any one wrong
  letter, or two next to each other the wrong way round, is always caught. A landing puts
  its place in `LAMPS` in front, which makes a seventh letter, so older codes are the same
  and that order can't change. A fitting goes in front in the same way, with an eighth
  letter, so the order of `FITS` can't change either, and new ones go at its end.
- **The nightly crossing** comes from the date (`nightOf`), with nothing fetched, and has a
  slot of its own in the save. There's no streak.
- **Save** `pocket-ferry-v1`, `{ night, daily, done, earned, lit, told, fits, fit }`, always passed
  through `sanitizeFerry`, and in backups since version 45. Version 46 (1.65.0) added `lit`,
  the lamps in the order they were lit, `told`, how much of each regular's story has been
  heard, and `from` on a night that isn't from home. A save without them has no lamps lit.
  Version 47 (1.66.0) added `fits`, what has been bought for the boat, `fit`, the one that's
  on it, and `fit` on a night that sailed with one. Version 48 (1.67.0) added four more
  names those can hold, which an older version would leave out. `done` has what each crossing of a
  night paid, and `withBoat` lets each pay once, so a night can be sailed again for fun but
  not for fares. `earned` only grows, and is never less than `done` adds up to or the
  lit lamps and the fittings cost. The purse is worked out from it and never saved, so the two can't differ.
- **The map is drawn once, in full, and shown through a mask** with a hole for each lit lamp
  (`map.js`). A landing's page shows the same drawing close up. The names on it are links
  laid over the picture, so they can be tapped, read out and tabbed to.
- **What a drop did is said four ways**: it's stamped on the boat as it rocks, it lands in
  one of four boxes with its cause, the water in the boat rises, and the panel says what
  one more would cost. Only the first needs motion. The rest stays until the next move.
- **The buttons at the bottom rest for 0.3 seconds** after one is used, as in Stopover.
- **Three looks over one drawing** (since 1.64.0). `art.js` draws each passenger once, with
  a class for each part (coat, skin, hair…), and three times over: what lies under them, the
  paper they're cut from, and themselves. `looks.css` colours the parts under `[data-look]`
  and shows the copies each look needs. `ferry.css` has the layout and no look of its own.
  A test holds every rule in `looks.css` to this game's own `lf-` classes, because the
  styles of every game that has been opened stay on the page.
- **Every look has to pass the same tests**: everything in sight at four sizes of screen,
  at home and at the fullest moments of a night from each landing and with each fitting,
  and contrast by evening and after dark. A new look only needs its id in the lists.
- **The look and the sound are kept on the device** (`pocket-ferry-look-v1`,
  `pocket-ferry-sound-v1`), not in the save or a backup.
- **The sound is notes first.** `tune.js` is pure and says what's heard, by the beat or by
  what happened, and `sound.js` plays it with Web Audio. So tests can count that every
  fiddler adds a line and every drop is heard. There are no audio files.
- **Only a boat on screen makes a sound.** `sound.js` builds everything when a boat opens,
  after the first tap, and takes it apart when it's left or the app goes out of sight. The
  audio context is the one every game shares, so it's never suspended or closed from here.

## Locksmiths (a preview since 1.68.0)

The eighth game, about cracking locks and building them. The rules, the numbers behind them
and what is still to come are in [locks/README.md](locks/README.md).

- **Behind Settings → Preview** (`pocket-locks-preview-v1`, on this device only and not in a
  backup) and loaded when opened, through `FETCHED` in `app.js`. `locks/save.js` and
  `locks/rules.js` come with the app, because a save is checked by playing it through the
  rules. With the switch off, its address shows Home, and what's saved stays.
- **A lock is one number** (`numberOf` and `lockOf` in `rules.js`): how many pins, and where
  each part is or that it's left out. Saves, codes, the first six and the daily lock all hold
  that number, so what it means can't change. New kinds of lock go after the 66,551 there are.
  A unit test pins one of them, its code and three daily locks.
- **A go is a list of tries, each the pins in the order they were pressed.** What happened is
  always worked out again from the rules, so a save or a reply can't claim something that the
  lock wouldn't have done. A try that couldn't have been made is left out, with all after it.
- **Codes** (`code.js`) are a number times 251 plus 97 in 32 letters, as in Last Ferry. A lock
  is six letters. Locks are spread over all that six letters have room for, so two that are
  nearly the same don't look it. There's room for 4,277,856, and every kit that's planned
  needs fewer. A reply is the lock's code with its tries after it, with a check of their own.
- **Everything travels in a message that somebody copies and pastes.** `read()` finds the codes
  in it, so the words around them don't matter. There's no link to tap: on an iPhone that
  opens Safari, whose saves aren't the installed app's.
- **Each lock is tried once**, wherever it came from. `plays` holds one go for each number, and
  a lock that comes again keeps the go it had.
- **Fair numbers are worked out beforehand** (`scripts/locks/fairs.mjs`, into `fairs.js`): the
  average of 400 goes by a pretend careful player at each of 697 shapes. A lock with its pins
  in another order is the same shape, and `fairOf` finds it by trying every order.
- **The daily lock** comes from the date, with nothing fetched. It has one go and no streak.
- **Save** `pocket-locks-v1`, `{ plays, bench, shelf, swaps }`, always passed through
  `sanitizeLocks`, and in backups since version 49.
- **What a slip did is said three ways**, and stays until the next press: on the pins, in
  words, and in the list of tries. The pins can't be pressed for a second after it, so
  somebody tapping fast doesn't begin another try. A rod and a spring look just the same when
  a pin falls, and sound will have to as well.

## Opposite Number

A game in the manner of Blue Prince, in 3D. What's in it is in
[opposite/README.md](opposite/README.md).

- **Behind Settings → Preview**, for the device alone, and loaded when opened, through
  `FETCHED` in `app.js`. Only `opposite/save.js` comes with the app, with the rules it needs
  to tell a good save from a broken one (`story.js`, `plan.js`, `nights.js`, `threads.js` and `deck.js`).
- **WebGL 2 by hand, with no library**, because the app has no runtime dependencies and one
  house doesn't need an engine. `build.js` makes shapes, `paint.js` paints textures on a
  canvas, `shell.js` is a room's walls and doors, `furniture.js`, `upstairs.js` and `pieces.js` fill it,
  `sets.js` says how each is decorated, `house.js` is the outside, `shaders.js` lights, and
  `stage.js` draws.
- **The rules know nothing of the picture.** `deck.js` is the rooms, `plan.js` one day's
  drafting, and `story.js` what's kept between days. They're plain data, and a day goes the
  same way from its seed, so bots can play thousands. `play.js` turns taps into moves, and
  asks `stage.js` for the picture.
- **No more than two rooms are ever really there**: the one you're in and what's through the
  door you're at. Other doors have their blinds down. That's what keeps nine floors within
  a phone's reach.
- **Rooms are made in a worker** (`maker.js`) when a door could lead to them, and kept. Each
  takes about a tenth of a second here, which would otherwise be seen as a stutter.
- **Time never goes back.** Each room walked into takes an equal share of the daylight that's
  left, so gaining some slows the rest of the day rather than putting the sun back up.
- **Everything's kept as it happens**, under `pocket-opposite-v1` and in backups from version 50.
  A save is read field by field: a day that makes no sense is dropped, and what was found stays.
  What a later version adds begins empty, so an older save carries on from where it was. The
  save grew in every version from 1.71.0 to 1.75.0, so backups are version 55, which an older copy of the
  app won't take rather than lose part of.
- **Each day leaves a record** (since 1.73.0): its number, when the evening came, what was lit,
  which way you went and how the house stood. Nothing says so on screen. It's there for what a
  later version may want to know about the days before it. It stops at 200 days and 300 steps
  a day, which is at most a few hundred kilobytes of a phone's storage.
- **The save has a second, smaller set of rooms beside the day's** (since 1.74.0). What it's for
  is in [opposite/spoilers.md](opposite/spoilers.md). A save from an earlier version hasn't one
  until its next morning, and everything that reads it has to do without.
- **An ending's kept before it's shown.** The save has the outcome from the moment the scene
  begins, so leaving, a call or a flat battery in the middle of it loses nothing.
- **`stage.draw(state)` is the whole interface.** A state says where you look from, how late
  it is, what the dial says and what's lit. Nothing is remembered between pictures, so any
  moment can be drawn by itself, and `scripts/opposite/look.mjs` does.
- **One pass, straight to the screen.** No float textures and no effects afterwards, so that
  there's little for phones to disagree on. Shadows are depth maps: one for the sun, and a
  cube unrolled into an atlas for each lamp, drawn again only when something has moved.
  Corners are darkened when the shapes are made.
- **Slats have three faces, and only the one that shows is drawn while they're still.** The
  others meet it at its edges, and a renderer that guesses depth there shows them as thin
  lines. The same goes for anything seen edge-on: leave out faces nobody can see.
- **Sunbeams are worked out, not sampled.** Slid along the sunlight to the window, a line of
  sight is a straight line there, so how much of it lies between the bars is exact. Sampling
  the shadow map along it cost more and left a pattern of dots.
- **The wet square is the scene drawn again upside down** under the ground, which lets it
  through where there's water.
- **Sharpness follows the phone** (`pace.js`): up to two dots a pixel, and fewer when pictures
  come slower than 45 a second. If that doesn't help, as on a phone saving its battery, which
  draws 30 whatever it's asked for, it goes back to sharp.
- **No more than two pictures wait to be drawn** (`gate` in `pace.js`), and a very slow phone
  rests between them. Left to pile up, they kept a tap waiting for as long as six pictures
  take, and on GitHub's machines for minutes.
- **Everything moves by time passed, in `pass()`**, never by counting pictures, so a slow
  phone sees the same evening in fewer steps. Nothing moves while the app is out of sight.
- **What's tapped is real buttons** laid over the picture where things are, so they can be
  reached by a screen reader or a keyboard, and the arrow keys look around. What's out of sight
  isn't drawn but can still be reached, and choosing it turns you to it.
- **Indoors, the street is drawn only when a window could be on the screen**, and the sun's
  shadows every fourth picture while nothing but the curtains is moving.
- **A unit test looks every way from inside every room**, with different doors in it, and fails
  if a look gets out except by the window or a door. A gap of 2 cm by the door's frame let the
  sky in, and only showed from one corner.
- **Tests run it without a graphics chip**, at the roughest sharpness. They play a
  day, and check the layout and that what's behind the glass changes. How it looks is for a person.

## Why no build step

The owner chose plain HTML/JS: nothing to compile, nothing to break between
dependency upgrades, and any static host can serve `app/` directly. Revisit
only if features genuinely need a bundler.

## Routing

Hash routes (`#/home`, `#/settings`). Unknown routes show Home. Hash routing
needs no server rewrites and works offline from the cached `index.html`.

## Storage

- `localStorage["pocket-preferences-v1"]`: `{ appName, theme, palette }`, always passed
  through `sanitizePrefs` on read, write and import.
- Future feature data should go in IndexedDB with a versioned schema, and be
  included in the backup.
- Backup file: `{ format: "pocket-backup", version: 55, exportedAt, data: {
  preferences, game, lattice, loom, fold, palimpsest, quiet, stopover, ferry, locks, opposite } }`. Imports reject other formats and newer versions. Exports use
  the share sheet where file sharing is supported (iOS), otherwise a download.

## Offline and updates

- `install` precaches every shell file into `pocket-shell-<VERSION>`, bypassing
  the HTTP cache. It does **not** call `skipWaiting`, except to replace a
  known-broken version (below).
- **An update downloads only what changed (1.40.0).** `PRECACHE` gives each file
  the start of its SHA-256. While installing, the worker copies each file that
  is the very same from a version already on the phone, and fetches the rest. It
  reads the old files themselves, so it works from any past version. Every
  version still has one whole cache of its own. The plan had been a second
  cache for The Palimpsest's art; this does the same for every file, and code
  can never run with another version's art, since a room is code too. A small fix
  went from about 600 KB to about 12 KB. The page is always fetched, because its
  headers (the CSP) can change when it doesn't.
- **What is fetched must match its fingerprint**, or the install fails, the
  version in use stays, and the browser tries again on a later visit. A host
  that is halfway through publishing would otherwise leave two versions mixed
  until the next release. So the host must serve `app/` byte for byte: a setting
  that rewrites HTML or scripts on the way would stop updates.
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

Releasing means `npm run stamp -- <version>`, which sets `VERSION` in `sw.js` (and
`package.json`) and refreshes the fingerprints; a unit test fails if they are stale. Without it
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
