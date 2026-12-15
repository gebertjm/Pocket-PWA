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

1. **Dawn** (1-1 to 1-4): moving, fights, attuning, upgrading, the spring.
2. **Keys and runes** (2-1 to 2-4): locks, sockets and adjacency, link runes,
   a guard-stacking crossroads.
3. **Masterworks** (3-1 to 3-4): everything at once; 3-4 needs a rest,
   an upgrade, a key, a link and socket adjacency in the right order.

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
