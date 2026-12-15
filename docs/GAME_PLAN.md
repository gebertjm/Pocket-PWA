# Game plan: Stash & Dash (working title)

Status: **built** (version 0.3.0, 37 levels in 9 worlds). The owner asked for
the plan on 2026-12-12 and then asked for the game to be built. The owner's
open decisions below were taken as the recommendations. On 2026-12-15 the
owner asked for more levels, new mechanics and harder puzzles (see
[Expansion](#expansion-030)).

## Expansion (0.3.0)

Three new mechanics, a world each, then a finale that chains them:

| World | Adds | The idea players have to find |
| --- | --- | --- |
| 6. Belts | `<` `>` belts carry you and resting weights 1 px a frame; walking against one is slow | A block placed on a belt stops whatever rides it; a belt can deliver a weight over a ledge to smash cracked floor |
| 7. Balloons | `O` balloons rise until stopped, lifting you; anything on top holds them down | Ride up with a weight in your pocket; step off and pocket the balloon before it floats away; place one under your feet mid-air |
| 8. Gates | Teal switch/door pair (`t`/`T`) and the barred door `d`, open unless the normal switch is pressed | A door never closes on whatever stands in it, so stand in it yourself, or jam a balloon into a door set in the ceiling and every door of that colour stays open |
| 9. Masterworks | Nothing new | 9-1 rides, smashes and jams; 9-2 parks a balloon on a plate under a low ceiling, then uses a belt as a timer so the weight reaches the switch only after you are through the barred door; 9-3 needs all of that in one run |

- **Short text hints.** A level may carry a one-line `hint`, shown for six
  seconds when it starts. Only the first level of each new idea has one; the
  finale has none. This relaxes the old "never by text" rule because doors,
  plates and balloons interact in ways the layout alone can't show.
- **Taller levels.** Balloon climbs need height, so levels may be up to 20
  rows (was 14). The camera already follows the player vertically.
- **Placement goals are proven, not guessed.** Each new level was solved by
  hand or by the solver at its goal. One draft (9-1) was cheaper than
  intended, because standing on the switch yourself jams a balloon just as
  well as a weight, so its goal was lowered to what the replay proves. The
  solver also found that riding a balloon above the top of a level skips its
  walls, so 7-4 got a ceiling.

## What changed while building

- **Crates split in two.** A crate that falls when unsupported can't be a
  mid-air step (it falls away under you). So **blocks** stay exactly where they
  are placed, and **weights** fall, carry momentum and break cracked tiles.
  Springs and lanterns stay put like blocks.
- **No checkpoints.** Levels are short, and respawning into a world you already
  rearranged can leave it unsolvable. Death restarts the level instantly, and a
  Restart button is always on screen.
- **Pocket buffer.** Like the jump buffer, a Pocket press up to 8 frames before
  an object comes into reach still grabs it. This makes catching a falling
  weight a matter of timing, not luck.
- **Cracked tiles break both ways.** A fast weight going up smashes a cracked
  ceiling (level 3-3), not only floors.
- **Stars are kept per level across attempts:** the gem and the placement goal
  don't have to happen in the same run.
- **22 levels** (5, 5, 5, 4, 3) instead of about 24.
- **Every level is proven solvable.** A search tool (`scripts/solve.mjs`) and
  hand-written replays finish each level twice: once within its placement
  goal and once with the gem. This caught two broken drafts: 3-5's switch sat
  behind its own door (now the switch is in the chamber under the cracked
  floor, so the weight is relayed twice), and 4-3's gem hung over a spike pit
  with nothing to land on (it now floats above the stairs).
- **Placing in mid-air under your feet is a real move.** It works as a step
  you can jump off again, so expert routes can beat the placement goal (the
  last level can be finished with one placement against a goal of three).
  Goals stay generous on purpose and are never set below what a replay proves.
- **Portrait works too.** The camera always shows at least 15 columns, so the
  game is playable upright; a tip suggests turning sideways.

This is a short-level puzzle platformer inside Pocket. You play with your
thumbs, each level takes 30–90 seconds, and it works offline like the rest of
the app.

## Decisions waiting on the owner

| Question | Recommendation | Why |
| --- | --- | --- |
| Play in landscape? | Yes, for the Play screen only | Platformers need horizontal view distance; the rest of the app stays portrait. iOS ignores manifest orientation, so the game shows a "turn your phone" card in portrait. |
| Pocket as the core mechanic? | Yes | One button, one slot, instantly readable, and it grows into deep puzzles (see Worlds). |
| Title | "Stash & Dash" | Placeholder; any name works. |

## Core mechanic: the pocket

You can **pick up one piece of the level, carry it, and put it down
elsewhere.**

- The nearest pocketable object in front of you (within 2 tiles) glows.
  **Pocket** stores it; the slot in the top-right corner shows it.
- With something stored, **Pocket** places it one tile in front of you. An
  outline previews the spot: white if it fits, red if it's blocked, and the
  button does nothing on red.
- **In the air, placement goes directly under your feet.** You build your own
  step mid-jump. This is the main skill trick, and players discover it by
  accident.
- One slot only. You can't pocket something you're standing on or something
  overlapping you, and you can't place an object inside a wall or yourself.

Every new idea is taught by level layout, never by text. The first level has
a gap you can't jump and a crate behind you.

## Rules and objects

| Object | Behaviour |
| --- | --- |
| Crate | Solid, falls when unsupported, lands on switches, can be stood on. |
| Spring | Launches anything that lands on it (you or crates) to a fixed height. |
| Switch + door | A switch stays down while something rests on it; its door opens while it's down. |
| Cracked floor | Breaks when something hits it faster than a threshold. |
| Lantern | Lights a radius in dark rooms; hidden platforms are solid only while lit. |
| Gem | Optional collectible, one per level, for the second star. |
| Spikes / pits | Restart from last checkpoint, instantly. |

**Frozen momentum (World 3's twist, and the game's signature):** an object
keeps its velocity while pocketed and resumes it when placed. Pocket a crate
falling fast, carry it, and release it over a cracked floor: it smashes
through. Placed objects with stored speed show motion streaks on the preview
so the rule stays visible.

## Worlds

| World | Adds | Example puzzle |
| --- | --- | --- |
| 1. Crates | Pocketing, placing, mid-air steps | Carry a crate forward to plug a gap; stack two to reach a ledge |
| 2. Springs | Springs, switches, doors | Place a spring under a falling crate so it bounces onto a high switch |
| 3. Momentum | Frozen momentum, cracked floors | Drop a crate down a long shaft, pocket it near the bottom, release it on the cracked floor two rooms away |
| 4. Lantern | Darkness, lit-only platforms | Carry the lantern or the crate, not both; decide what to bring |
| 5. Everything | Combinations | Short, dense rooms using all rules |

About 24 levels: 5 in each of Worlds 1–4, 4 in World 5.

## Controls

```
 ┌──────────────────────────────────────────────┐
 │  [⏸]                              [pocket ▢] │
 │                                              │
 │                (game view)                   │
 │                                              │
 │  [ ◀ ] [ ▶ ]                  [Pocket] [Jump]│
 └──────────────────────────────────────────────┘
```

- Large semi-transparent buttons (at least 64px) placed inside the safe
  areas, so thumbs find them without looking. Multi-touch: you can hold a
  direction while pressing Jump or Pocket.
- Keyboard works too (arrows/WASD, Space, E) for testing and tablets with
  keyboards.
- Forgiving jumps:
  - hold Jump longer to jump higher (release early cuts the jump);
  - "coyote time": you can still jump about 0.1 s after running off a ledge;
  - "jump buffer": a jump pressed about 0.1 s before landing still happens.
- Dying restarts at the last checkpoint with no delay. Pausing is automatic
  when the app goes to the background.
- Android buzzes briefly on landing and pickup; iPhones don't allow website
  vibration, so they just get the sound.

## Goals

- Finishing a level unlocks the next.
- **Star 1:** finish. **Star 2:** collect the gem. **Star 3:** finish within
  the level's target number of placements.
- Level select shows each world's levels and stars.

## Look and sound

- Simple shapes in Pocket's lavender and cream (and its dark theme), drawn in
  code: no image files.
- The hero is a small round character. The pocket slot in the corner shows
  what you're carrying and whether it holds momentum.
- Sound effects are synthesized with the Web Audio API: no audio files. Sound
  starts after the first tap (an iOS rule). A mute switch goes in Settings.

## Technical design

### Where it lives

- A new **Play** tab in the tab bar.
- Code in `app/game/` as ES modules (`<script type="module">`), still no
  build step. Every new file is added to `PRECACHE` (the unit test enforces
  this) and each release bumps the version.

| File | Role |
| --- | --- |
| `game/main.js` | Screen setup, game loop, pause/resume |
| `game/sim.js` | Pure simulation: physics, objects, pocket rules. No DOM. |
| `game/input.js` | Touch buttons and keyboard → a per-frame input record |
| `game/render.js` | Canvas drawing, camera, effects |
| `game/levels.js` | Level data |
| `game/audio.js` | Synthesized sound effects |
| `game/save.js` | Progress storage |

### Simulation

- Fixed timestep at 60 updates per second, separate from drawing (which
  follows the screen's refresh rate). Positions use integer sub-pixels, so the
  simulation is **deterministic**: the same inputs always produce the same
  result on every device.
- Tiles are 16 units. The canvas scales by whole numbers for crisp edges and
  matches the screen's pixel density.
- Axis-separated collision against the tile grid; objects are axis-aligned
  boxes.

### Level format

Levels are small text grids, easy to read and edit:

```
{
  id: "1-1",
  name: "First step",
  target: 1,          // placements for star 3
  map: [
    "..............",
    "..............",
    "P.C......G..E.",
    "#####...######",
  ],
}
```

Key: `#` wall, `P` player start, `C` crate, `S` spring, `E` exit, `G` gem,
`^` spikes, `K` checkpoint, `=` cracked floor, `L` lantern, `s`/`D` switch and
door. Since 0.3.0 (the live key is the comment at the top of `levels.js`):
`<`/`>` belts, `O` balloon, `t`/`T` teal switch and door, `d` barred door. A unit test checks every level parses and has exactly one start and one
exit.

### Saving

- `localStorage["pocket-game-v1"]`: unlocked levels, stars and best placement
  count per level, plus the mute setting.
- Added to the backup file as backup **version 2**; version 1 backups still
  import (they just carry no game progress).

### Testing

- **Solution replays:** each level ships with a recorded input sequence.
  Because the simulation is deterministic, a unit test replays it and asserts
  the player reaches the exit. A physics change that breaks any level fails
  the tests before it ships.
- Unit tests for the pocket rules (can't place in walls, mid-air placement,
  momentum kept and restored), springs, switches and cracked floors.
- Browser tests on the emulated iPhone and Android screens: touch controls
  (including multi-touch), pause on background, progress saved across
  reloads, the game working offline, and no console errors.

## Milestones (one pull request each)

1. **Movement feel:** running, jumping, touch controls, one test room, the
   Play tab. The owner tries it on their phone and approves the feel before
   anything else is built.
2. **Pocket and crates:** the core mechanic, World 1, stars, level select,
   saving.
3. **Springs and frozen momentum:** Worlds 2 and 3.
4. **Lantern and finale:** Worlds 4 and 5.
5. **Polish:** sound, vibration, menus, unlock animations, backup version 2.

## Out of scope for now

Level editor, online leaderboards, accounts, music tracks, controller
support. Any of these can be planned later.
