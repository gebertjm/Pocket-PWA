# Lattice

An original strategy/puzzle/RPG on a node graph. Its look borrows from the
glowing grids and era-by-era tech trees of RPG and strategy games, but its
rules, art and levels are its own.

## Idea

You are a seeker on a web of nodes. Every move along an edge is one **step**.
Everything you do on a node (attune, upgrade, rest, place a rune) is free.
You win by reaching and beating the **Warden**. The puzzle is the order: which
nodes to grow first, which fights to take, and which path to spend steps on.

Nothing is random. Before a fight the sheet shows exactly what it will cost.

## Rules

| Node | What it does |
| --- | --- |
| Start | Where you begin. |
| Might / Guard / Vigor | Stat nodes. Spend shards to **attune** (tier 1), then stand on one again to **upgrade** (tier 2). Gains and costs are shown on the node. Vigor raises max HP and heals by the same amount. |
| Shard cache | Shards when you first arrive. |
| Foe | Blocks its node until beaten. Drops shards (loot). |
| Warden | The last foe. Beating it wins the level. |
| Spring | Refills HP, once. |
| Key / Lock | A key opens one lock, which then stays open. |
| Rune | Carried until placed in a socket. |
| Socket | Holds one rune. Might, guard and vigor runes give +2 atk, +2 def or +4 HP, plus +1/+1/+2 for each **attuned** stat node of the same kind next to the socket. A **link** rune opens the socket's dashed paths. |
| Relic | Optional; the second star. |
| Junction | Nothing; just a crossing. |
| Seal | Enter only once a stat reaches its number (Might, Guard, or max HP for Vigor). Stats never drop, so an open seal stays open. Like a tech-tree prerequisite. |

| Edge | What it does |
| --- | --- |
| Line (`a-b`) | Either way, as often as you like. |
| Current (`a>b`, chevrons) | Only from `a` to `b`. |
| Crumbling bridge (`a~b`, planks) | Either way, but only once: it falls when you cross it. |
| Dashed link | Opens when a link rune goes in its socket. |

**Waxing foes** (`wax: n`) gain 1 might for every `n` steps you've taken, so
every detour makes them stronger. A badge on the node shows their might now.

**Fights.** You strike first. Each blow deals `max(1, atk − foe def)`. The foe
needs `ceil(hp / dealt)` blows, and hits back once for every blow it survives
for `max(0, foe atk − def)`. You can only enter if you'd survive. HP doesn't
regenerate except at springs and from vigor.

**Stars.** Beat the Warden; take the relic; finish in par steps or fewer. The
relic is always off the shortest path, so the stars come from different runs
and add up (the save keeps the relic and the best step count separately).
**Par is the proven minimum**: `scripts/lattice-solve.mjs` searches every
reachable state breadth-first by steps, so par is the true fewest steps.

## Chapters

All 28 current stages are **tutorial stages**: each chapter introduces one new
idea and ends with a stage that mixes it with what came before.

1. **Dawn** (1-1 to 1-4): moving, fights, attuning, upgrading, the spring.
2. **Keys and runes** (2-1 to 2-4): locks, sockets and adjacency, link runes,
   a guard-stacking crossroads.
3. **Masterworks** (3-1 to 3-4), **optional**: everything at once, and a
   big step up in difficulty; 3-4 needs a rest, an upgrade, a key, a link and
   socket adjacency in the right order. Winning 2-4 opens 3-1 and 4-1
   together, so the main path never waits on it (0.5.1).
4. **Currents** (4-1 to 4-4): one-way edges. 4-1 strands you if you drift
   down the wrong current; 4-2 is a whirlpool you must go round twice;
   4-4's best route loops back through a current to the spring.
5. **Frail bridges** (5-1 to 5-4): crumbling edges. Take everything before
   you cross; 5-2 is an order puzzle where every bridge crumbles.
6. **Seals** (6-1 to 6-4): stat prerequisites. 6-2's guard seal can be
   entered from behind; 6-3 and 6-4 reach their numbers with socketed runes.
7. **Waxing** (7-1 to 7-4): foes that grow with time. Rushing and building
   pull against each other; 7-4 uses every mechanic in the game.

Stages open one at a time along a path. A chapter marked `optional` is a side
path: its first stage and the next chapter's first stage both open from the
stage before it, and "Next stage" follows the main path (an optional chapter's
last stage leads back to it).

New stages were tuned with a lab script (solver, random-play win rate, and the
step count with each mechanic switched off, to check the mechanic matters).

## Screen

- The board is SVG: era bands behind, edges, nodes with icons, tier pips and
  labels. It turns so eras run top to bottom when that shows it larger (phones
  in portrait). Drag to pan, pinch or scroll to zoom.
- Tap a node to see it in the sheet below; tap a glowing neighbour again (or
  **Go** / **Fight**) to step there. The sheet offers the node's actions.
- Undo (every action), restart, hints on the early levels.
- Light theme: inked lines on parchment. Dark theme: a glowing web.

## Adding a level

Add it to `app/lattice/levels.js`, then:

```sh
node scripts/lattice-solve.mjs <id>        # fewest steps, with and without the relic
node scripts/lattice-solve.mjs --write     # regenerate tests/unit/lattice-solutions.js
```

Set `par` to the target steps it prints. The unit tests replay both solutions.
Make sure the relic isn't on the fewest-steps path, or the second star is free.
