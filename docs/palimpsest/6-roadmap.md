# F. Phased roadmap

Stages 1 to 4 make the vertical slice. Stages 5 to 8 are an outline, because
what they should contain depends on what the slice teaches.

**Three gates** stop the work unless the owner says to go on: after stage 1
(is drafting fun?), after stage 2 (is discovery fun?) and after stage 4 (is it
worth making more?).

**Every substage** also has to:

- pass `npm run check` and CI, and leave the other three games unchanged;
- bump the version if it touches `app/`;
- work on iPhone and Android emulation, in both themes, offline;
- keep older saves and backups readable;
- record its decisions in `docs/ARCHITECTURE.md`.

Until stage 4.4 the game was behind a **Preview** switch in Settings, off by
default, so ordinary use of the app doesn't change (decision D6).

| Stage | You can play | Gate |
|---|---|---|
| 1. The drafting toy | Drafting with plain rooms and two goals | **1: is it fun?** |
| 2. Rooms worth entering | Rooms with things to read, a journal, ink and pins | **2: is finding out fun?** |
| 3. Puzzles | Seven puzzles, tools, plate numbers | |
| 4. The twelfth room | The whole slice, start to finish | **3: is it worth more?** |
| 5. Room to grow | Nothing new; smaller updates | |
| 6. Act I complete | 24 rooms, two mysteries | |
| 7. The 1937 sheet | Drafting on two sheets | |
| 8. The 1924 sheet and the end | The full game | |

---

## Stage 1: the drafting toy

**Goal:** find out whether laying rooms is enjoyable by itself.

**Built in 1.28.0; gate 1 passed on 2026-12-25.** What the bots say ([BALANCE.md](BALANCE.md)):

- Stay at 20 coherence. A skilled bot powers the Laboratory 76% of the time and
  a careless one almost never, with about 2% stuck. At 18 it is 70%, at 22 it
  is 80%, and dead ends rise with coherence.
- Don't add holding a plate yet. It helps a little (78% to 88%, by plate), which
  is safe, but the bots can't say whether players miss it. Ask at the gate.

### 1.0 Groundwork

- **Objective:** make space for a fourth game without slowing the others.
- **Scope:** split the browser tests in CI into two parallel jobs; add the
  Preview switch, the route, the loading on first visit, an empty screen and
  its stylesheet.
- **Depends on:** decisions D5 and D6.
- **Delivers:** an empty game that opens only when Preview is on.
- **Automated tests:** the game's files aren't fetched until it is opened; the
  route falls back to home with Preview off; every file is precached.
- **Accept when:** the app opens as fast as before, and CI finishes in under
  10 minutes.
- **Not included:** any rule or room. Any change to how updates work.

### 1.1 Rules engine

- **Objective:** the drafting rules, correct and with no screen.
- **Scope:** random streams, turning, fits, misfits, reachability, cost, tray,
  cabinet, slips by department and number, free change, cutting a doorway,
  warm, powered, daylit and dark. Plates for the 11 ordinary rooms.
- **Depends on:** 1.0.
- **Delivers:** `engine/`, `content/plates.js`.
- **Automated tests:** one per rule in the game design; random play that never
  breaks an invariant; same seed, same result; the
  [example expedition](4-example-expedition.md) replayed with the same costs
  and conditions at every step.
- **Accept when:** the example's numbers match the document.
- **Not included:** truth, puzzles, saves, a screen.

### 1.2 The drafting screen

- **Objective:** lay rooms comfortably with one thumb.
- **Scope:** plan, tray, Turn, Lay, cost and effect preview, condition marks
  with reasons, cabinet view, slips, and the list view for screen readers.
- **Depends on:** 1.1.
- **Delivers:** a playable expedition with plain rooms.
- **Automated tests:** lay a room by tap, and from the list; nothing scrolls at
  320px wide; targets are at least 44px; contrast in both themes.
- **Accept when:** on the owner's phone, a first lay takes under 30 seconds
  without instructions, and ten lays produce no wrong tap that mattered.
- **Not included:** room interiors, finished art, animation.

### 1.3 Expeditions and saving

- **Objective:** start, leave, resume, repeat.
- **Scope:** summary, next expedition, saving after every action, resume to the
  same screen, plan archive, damaged-save handling. Two plain goals shown for
  testing only: reach the Standing Door; power the Laboratory.
- **Depends on:** 1.2, decision D4.
- **Delivers:** the full loop.
- **Automated tests:** reload after each action and compare; damaged saves;
  size budget; offline start.
- **Accept when:** the app can be closed at any moment with nothing lost.
- **Not included:** backup (stage 4), pins, anything permanent except plans.

### 1.4 Bots, tuning and gate 1

- **Objective:** sensible numbers, then an honest decision.
- **Scope:** port the bots; write `BALANCE.md`; try 18, 20 and 22 coherence and
  the hold-one-plate idea; developer inspector.
- **Depends on:** 1.3.
- **Delivers:** a report and a recommendation.
- **Automated tests:** quick bot checks in CI: skilled success on the
  Laboratory between 60% and 85%, and fewer than 5% stuck.
- **Gate 1, by hand:** the owner plays at least five expeditions over a few
  days. Go on only if they would play a sixth. If not, change the rules or
  stop.
- **Not included:** story, puzzles, art.

---

## Stage 2: rooms worth entering

**Goal:** find out whether noticing things is enjoyable.

**Under way.** 2.1 is done: 1.29.0 had the scene view and the Vestibule, the
owner approved its look (D2) and the names (D3) on 2026-12-25, and 1.30.0 has
the other four rooms and nine documents in all. 2.2 is done in 1.31.0. Papers
arrive by being read, so nothing needs an "unread" dot yet. 2.3 is done in 1.32.0,
and its measurements are in [BALANCE.md](BALANCE.md).
**Gate 2 passed on 2026-12-25.**

### 2.1 Room scenes

- **Objective:** step into a room and look around.
- **Scope:** scene view, things to touch, exits strip, documents. Scenes for
  the Vestibule, Furnace Room, Lodge, Refectory and Records Room.
- **Depends on:** gate 1; decisions D2 (art direction) and D3 (names).
- **Delivers:** five illustrated rooms, about 10 documents.
- **Automated tests:** every scene's named parts exist; size limits; keyboard
  and screen reader use.
- **Accept when:** the owner approves the look before more scenes are made.
- **Not included:** puzzles.

### 2.2 The journal

- **Objective:** keep and arrange what was found.
- **Scope:** evidence, notes, links, questions, search, plan archive.
- **Depends on:** 2.1.
- **Delivers:** the journal, reachable from anywhere in one tap.
- **Automated tests:** notes survive closing mid-sentence; limits; nothing in
  the journal's code reads puzzle or truth data.
- **Accept when:** writing a note about a document takes under 10 seconds.
- **Not included:** the Trestle; any suggestion by the game.

### 2.3 Ink, pins and gate 2

- **Objective:** the hidden rule and permanent progress.
- **Scope:** true places, attesting, pencil and ink, pins, the two attested
  benefits, the guarantee after three expeditions without ink.
- **Depends on:** 2.2.
- **Delivers:** progress that lasts between expeditions.
- **Automated tests:** the preview is the same for true and untrue lays; grants
  are safe to repeat; pinned rooms leave the cabinet.
- **Gate 2, by hand:** someone who hasn't read these documents plays three
  expeditions. Do they notice ink, and do they wonder about it?
- **Not included:** the lacuna rule.

---

## Stage 3: puzzles

**Goal:** a way of making puzzles that is safe and quick, proved on seven.

**Done** in 1.33.0 to 1.35.0. 3.1 is in 1.33.0. Its puzzle asks for knowledge and costs
nothing else: the bots power the Laboratory as often as before. 3.2 is done in
1.34.0. The place cards as first planned had two answers; one more thing to
notice in the room settles it. Whether a new player solves the key board
without help is still to be seen. 3.3 is done in 1.35.0. Two things differ from
the plan: the plate book no longer says which plate has the lit window, so
dating the photograph takes some thought; and the draughtsman's maxim about
what is bounded on every side waits for stage 4, where it first means something.
[BALANCE.md](BALANCE.md) has what numbers and tools are worth to the bots.

### 3.1 Puzzle machines and the validator

- **Objective:** puzzles as data, checked automatically.
- **Scope:** the condition vocabulary, state machines, grants, pockets,
  `palimpsest-check`.
- **Depends on:** gate 2.
- **Delivers:** the validator and puzzle 1 (the dynamo).
- **Automated tests:** the validator catches made-up broken content: a loop, an
  unreachable need, an untaught rule, an impossible layout.
- **Accept when:** adding a simple puzzle changes only files in `content/`.
- **Not included:** an editor.

### 3.2 Local and architectural puzzles

- **Objective:** puzzles 2, 3, 6 and 7.
- **Scope:** the key board, the place cards, the survey lamp, the negative; the
  Laboratory, Darkroom and Dynamo Room scenes.
- **Depends on:** 3.1.
- **Delivers:** four puzzles, three scenes.
- **Automated tests:** a solving replay for each; one answer each, by trying
  them all; a failed attempt never uses anything up.
- **Accept when:** a new player solves the key board without help, or says
  afterwards that they should have.
- **Not included:** hints.

### 3.3 Numbers, dates and tools

- **Objective:** puzzles 4 and 5, and the two tools.
- **Scope:** the register, the *Number* box's answers, the plate book, the
  Paperweight and Chisel; the last ordinary scenes.
- **Depends on:** 3.2.
- **Delivers:** the slice's content, except its ending.
- **Automated tests:** numbers work on a new save; bots with and without the
  numbers, to confirm that knowledge helps.
- **Accept when:** a player who knows the numbers can feel the difference in
  one expedition.
- **Not included:** more tools.

---

## Stage 4: the twelfth room

**Goal:** a complete, releasable small game.

**Under way.** 4.1 is done in 1.36.0. The clues now stand in
`scripts/palimpsest-clues.mjs`, and the check tries every arrangement. 4.2 is
done in 1.37.0: a bot that knows the answer builds the last plan in all 200
seeds, with two pins or none, and a test plays the whole story in one
expedition. 4.3 is done in 1.38.0. The first expedition's seed brings the Furnace
Room early, and the Standing Door is within three lays.

### 4.1 The Trestle and the clues

- **Objective:** everything needed to work out the four places.
- **Scope:** the Trestle and its overlay, the remaining documents, the red
  herring.
- **Depends on:** 3.3.
- **Delivers:** a solvable metapuzzle.
- **Automated tests:** exactly one answer, by trying all arrangements against
  the clues; the Trestle's code reads no truth data.
- **Accept when:** the owner, or a tester if the owner has read the spoilers,
  can explain why each room goes where it does.
- **Not included:** the ending.

### 4.2 The lacuna and the older sheet

- **Objective:** the climax.
- **Scope:** the lacuna rule wherever it applies, the twelfth room, the single
  1937 plate,
  `history.js` for hiding places only.
- **Depends on:** 4.1.
- **Delivers:** the slice, playable to its last document.
- **Automated tests:** bots build the final layout in at least 95% of 200 seeds
  with two pins; a replay of the whole slice; one answer for the older plate.
- **Accept when:** the moment works without any explanation on screen.
- **Not included:** drafting on a 1937 sheet.

### 4.3 Beginning and ending

- **Objective:** a proper first minute and last minute.
- **Scope:** the opening letter, the fixed first seed, the entry form, the
  changed Vestibule, the optional Trustees' letter for stuck players.
- **Depends on:** 4.2.
- **Delivers:** a complete story.
- **Automated tests:** wrong entries never say which part is wrong; one entry
  per expedition; the state after the ending is stable.
- **Accept when:** a new player finishes the first expedition without a
  question about the controls.
- **Not included:** a second mystery.

### 4.4 Release and gate 3

- **Objective:** ship it.
- **Scope:** final art pass, accessibility pass, backup (`BACKUP_VERSION` 27),
  the new way into games, README; remove the Preview switch.
- **Depends on:** 4.3.
- **Delivers:** the slice, public.
- **Automated tests:** backup both ways with older versions; upgrade from the
  last release; full offline play.
- **Gate 3, by hand:** the five questions in the
  [slice document](5-vertical-slice.md#10-how-well-know).
- **Not included:** anything from stages 5 to 8.

4.4 is done in 1.39.0, except gate 3, which is for people to answer.

---

## Stages 5 to 8, in outline

| Stage | Objective | Main parts | Tests and acceptance | Not included |
|---|---|---|---|---|
| **5. Room to grow** | Updates that don't re-download art | 5.1 updates that download only what changed (done in 1.40.0; planned as a separate art cache); 5.2 faster scene making (done in 1.41.0: `npm run room`) | Upgrade tests from three past versions; a code fix downloads no art | New content |
| **6. Act I complete** | 1941 in full | 6.1 eleven more rooms, wet and ventilated, on a second ground (done in 1.42.0); 6.2 a second mystery (done in 1.42.0); 6.3 more tools and archive control (done in 1.43.0) | Validator and bots for all content; new testers finish the act | 1937 |
| **7. The 1937 sheet** | Draft on two sheets | 7.1 a paper prototype first; 7.2 the switch and carried things; 7.3 rooms and puzzles (all done in 1.44.0) | Older sheets never read newer ones; testers can predict what will carry | 1924, floors |
| **8. 1924 and the end** | The last layer and the last mystery | 8.1 decide on floors; 8.2 rooms and puzzles; 8.3 the final chain; 8.4 the end (all done in 1.45.0) | A replay of the full game; no permanent dead ends | Endless modes |

Stage 7 should begin with a paper test, as the slice did. If two sheets turn
out to be confusing rather than deep, 1937 can become a second footprint with
its own rooms, and most of its content will survive.

**Stage 7 is done in 1.44.0** ([9-act-two.md](9-act-two.md)). The paper test
threw out the first idea, in which the older sheet was needed in 2% of wins, and
settled the rules that were built. "Older sheets never read newer ones" is a
test. **"Testers can predict what will carry" is not met yet**, because nobody has
tested it. The game says what a lay will do above before it's made, and the
two questions to ask a player are in that document.

**Stage 8 is done in 1.45.0** ([10-act-three.md](10-act-three.md)). There are no
floors. Tests replay each of the four stories from its letter to its end, and the
last sheet to its signature; nothing the player carries can be lost for good.
That was the last stage of this plan. An epilogue has a plan of its own
([11-epilogue.md](11-epilogue.md)), and that is done too: on paper, then
built behind a switch in 1.46.0 and 1.47.0, and released in 1.48.0.

**Bare Ground** is a second way through, the other way round
([12-bare-ground.md](12-bare-ground.md)). All of it has been designed and tried on paper. Its
first building came out behind a Preview switch in 1.49.0 and the other three in 1.50.0. The
end came in 1.51.0, which also took it out of Preview. Nothing more is planned.
