# The Loom

The Loom is Lattice's map: a slow, lasting layer over the tutorial stages,
laid out like a sphere grid. You weave a path out from a hub; trials (stages
like the tutorial ones) open new threads, and what you weave stays woven. The
full proposal, with later eras, is the owner's "The Loom" doc. This file
describes **era I as built (0.7.0)**.

## Opening

The Loom opens once tutorial chapter 7 (Waxing) is won, from a card at the top
of the Lattice page (`#/loom`). Each lane's trials also need the two tutorial
chapters that teach its mechanics, so the lanes open as you work through
Part 2 of the tutorial:

| Lane | Teaches | Needs chapters | Charm | Root | Centre |
| --- | --- | --- | --- | --- | --- |
| Tides (top right) | currents, waxing | 4, 7 | Ferryman | Stillness | waystone with tidal threads |
| Clockwork (bottom right) | gears, patrols | 9, 10 | Linchpin | Wayfarer | shuttle, two arms |
| Wilds (bottom left) | bridges, thorns | 5, 12 | Mason | Thrift | waystone with one tidal thread |
| Bulwark (top left) | seals, flanks | 6, 11 | Second wind | Tithe | shuttle, two arms |

## Shape

Each lane runs out from the hub: trial 1, then a ring of four (lore, cache,
charm, root) around its centre, then trial 2, then the Warden trial. Four
**crossroads** trials sit between neighbouring lanes (Tidemill, Rusted
orchard, Fallen keep, Floodgate); they mix both lanes' mechanics and need both
lanes' chapters. Beyond the Floodgate is the **Gate of the Weft**, which needs
two Warden seals and leads to era II (not built yet).

## Exits: where you go depends on how you win

A lane's trial 1 and trial 2 each have **two Wardens**. Whichever you beat
opens a different thread:

- Trial 1: the **on** exit opens the lane's lore stone (the way into the lane);
  the **side** exit opens the crossroads clockwise of it.
- Trial 2: the **deep** exit opens the lane's Warden trial; the **cross** exit
  opens the crossroads anticlockwise of it.
- A crossroads trial has one exit per lane. Each opens a thread into that
  lane's ring (the cache of the lane it comes from, the charm of the lane it
  leads to).

So the lanes interconnect: a player can cross from one lane to the next
through a crossroads instead of always returning to the hub, and replaying a
trial by its other exit opens the other path.

## Movement and the Beat

- The **Needle** walks freely along open threads between woven nodes.
- **Weaving** a node (paying its Thread), **clearing a trial**, or
  **holding** advances the **Beat** by one.
- **Tides:** a tidal thread flows one way while the tide is out and the other
  way while it is in. The tide turns every 4 Beats.
- **Shuttles** turn one notch every Beat; only their arms connect, and the map
  shows which spoke opens next.
- **Hold** (pass a Beat) at a waystone, for 1 Thread. **Travel** between
  woven waystones is free. **Recall** to the hub is always free, so the Needle
  can't be stranded.

## Thread

Thread is earned, never stored as a balance, so a save can always be
re-checked: 1 per 12 tutorial stars, each trial star, 2 per woven cache, and
(with the Tithe root) 2 per Warden seal; less what you've spent.
Costs: lore 1, cache free, charm 3, root 3, waystone 2, shuttle 1, gate free.

## Charms and roots

**Charms** are brought into a trial, one at a time in era I. Each trial has a
plain par and a lower par for the charms that help it (`pars` in
`trials.js`); a run earns the par star against the par for its loadout.

| Charm | Effect in a trial |
| --- | --- |
| Ferryman | cross one current against its flow |
| Mason | the first crumbling bridge you cross holds |
| Linchpin | once, turn a gear you stand on by one notch (no step) |
| Second wind | once, regain up to 4 HP anywhere |

**Roots** last for good on the Loom: Stillness (holding is free), Wayfarer
(hold anywhere), Thrift (weaving costs 1 less, never below 1), Tithe (+2
Thread per Warden seal).

## Trials

16 trials, all solved by the breadth-first solver:

| Trial | Par | Charm pars | Relic |
| --- | --- | --- | --- |
| Low water | 8 | Ferryman 7, Second wind 7 | 10 |
| Undertow | 11 | Ferryman 8 | 13 |
| The Tidewarden | 17 | Ferryman 15, Second wind 13 | 19 |
| Mainspring | 10 | Linchpin 8 | 14 |
| Night watch | 12 | Linchpin 10 | 15 |
| The Clockwarden | 19 | Linchpin 17 | 21 |
| Rope and bramble | 10 | Mason 9 | 12 |
| Briar hollow | 15 | Mason 13, Second wind 13 | 17 |
| The Wildwarden | 18 | Mason 16 | 20 |
| Postern | 9 | — | 11 |
| Curtain wall | 11 | Second wind 10 | 13 |
| The Bulwarden | 14 | — | 16 |
| Tidemill | 11 | Ferryman 9, Linchpin 10 | 13 |
| Rusted orchard | 11 | Linchpin 9, Mason 9 | 12 |
| Fallen keep | 10 | Mason 8, Second wind 8 | 12 |
| Floodgate | 11 | Ferryman 9 | 14 |

Every exit of every trial can be won, the relic is always off the par route,
and in each trial the lane's mechanics change the best route (checked by
switching each mechanic off and re-solving while designing).

## Adding or changing a trial

1. Edit it in `app/lattice/trials.js` (same format as `levels.js`, plus
   `exit` on wardens and `pars`).
2. `node scripts/lattice-solve.mjs --trials` prints fewest-steps replays;
   set `par` to the plain minimum and `pars` to each charm that beats it.
3. `node scripts/lattice-solve.mjs --trials --write` regenerates
   `tests/unit/trial-solutions.js`; `npm test` checks every replay, exit and
   charm par.
