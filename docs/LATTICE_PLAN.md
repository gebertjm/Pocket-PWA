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
| Gear | Its spokes are edges, but only its **arms** connect. It turns one notch each time you step onto it, so where you can leave depends on how often you've entered, and you can only come back by an arm. Faint spokes are shut; dashed ones swing in next. |

| Edge | What it does |
| --- | --- |
| Line (`a-b`) | Either way, as often as you like. |
| Current (`a>b`, chevrons) | Only from `a` to `b`. |
| Crumbling bridge (`a~b`, planks) | Either way, but only once: it falls when you cross it. |
| Dashed link | Opens when a link rune goes in its socket. |
| Thorns (`a^b`, barbs) | Either way, but each crossing costs `thorns` HP (2 unless the level says). You can't cross with only that much left. |

**Waxing foes** (`wax: n`) gain 1 might for every `n` steps you've taken, so
every detour makes them stronger. A badge on the node shows their might now.

**Patrols** (`patrols: [{ id, name, hp, atk, def, loot, route }]`) are foes
that walk `route` in a loop, one node for each step you take. You fight one if
your step ends where it ends, or if you pass it on the same edge. Its token,
its dotted beat and a dashed ring where it goes next are drawn on the board.
Like any fight, a meeting you'd lose is refused. Since only `steps % clock`
matters (`clock` is the length after which every patrol is back at its start),
the solver adds that to its state key.

**Flanks** (`sides: { neighbour: n }` on a foe or Warden) change its guard by
`n` when you strike from that neighbour: an arc on that side, blue for a
shield (+), red and dashed for a soft side (−).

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

All 52 stages are **tutorial stages**, in two parts: each chapter introduces
one new idea and ends with a stage that mixes it with what came before.
**Part 1** is chapters 1–8.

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

8. **Masterworks II** (8-1 to 8-4), **optional**: currents, bridges, seals
   and waxing together, with keys, sockets and links. Opens with 9-1 (0.6.0).

**Part 2** (0.6.0) adds things that move, and things that care where you
come from:

9. **Gears** (9-1 to 9-4): 9-1 walks you round a one-arm gear; 9-2's two
   arms let you leave by one and come back by the other; 9-3 meshes two
   gears; 9-4 is a six-spoke clock with a key on the far side.
10. **Patrols** (10-1 to 10-4): time a crossing past a Sentry; walk in a
    Ringwalker's wake; meet a Courier where it pays (its loot buys your
    upgrade); and a gear plus a watchman pacing the gate.
11. **Flanks** (11-1 to 11-4): go round a shield; reach a soft side down a
    current; a Warden shielded from one door and soft from another; and a
    pincer with a gear and an outrider guarding the relic.
12. **Thorns** (12-1 to 12-4): one thorny crossing is worth it, two aren't;
    a spring after the briars; thorns against a vigor seal; and the grand
    clockwork, with every Part 2 idea.
13. **Masterworks III** (13-1 to 13-4), **optional**: gears, patrols,
    flanks and thorns together, with keys, seals, sockets and waxing. Opens
    with 12-4 (0.6.1).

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
