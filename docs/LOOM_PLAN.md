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

## Era II: the Weft

Past the Gate (3 of 4 Warden seals) lies the Weft. 0.8.0 builds its north:
**Gatefield** (a waystone, a Spring, the Doctrine node, The First Weave and a
vault behind a Knot), and two reaches up the Warden stairs: **the Ramparts**
above the Bulwarden (Knots and approaches; charm Vanguard, root Locksmith)
and **the Shoals** above the Tidewarden (Drifters and deep tides; charm
Undertow, root Stride). The south stairs, the Gleaner and the ring road come
in 0.9.0.

- **Beats.** Each step along a Weft thread takes a Beat; a Warden stair takes
  3. Era I stays free to walk.
- **The Fray** rises one level every 10 Beats after the Gate is woven, to 4.
  Each level gives Weft wardens +1 might. Each Spring woven and each Ordeal
  cleared lowers it by 1 for good.
- **Doctrines**, one at a time; the first is free at the Gate, changing costs
  4✦ at the Doctrine node.

  | Doctrine | Gain | Cost |
  | --- | --- | --- |
  | The Swift Hand | A Beat only every second Weft step | Holding costs 1 more |
  | The Patient Hand | The Fray rises every 14 Beats | Springs don't lower the Fray |
  | The Thrifty Hand | Weft caches and vaults give 1 more | Weft charms and roots cost 1 more |

- **Knots** tie 5 threads shut; untie one with a Key, standing at its woven
  end. Keys: each Weft Warden's relic, The First Weave and Locksmith (4 in
  the north).
- **Drifters** (Wrack and Brine, in the Shoals) walk a loop one node a Beat.
  You can't enter their node or their next step. Fight one from beside it
  (a short skirmish, no par) to remove it for good, for 3✦.
- **Approaches.** Some trials can be entered from different neighbours, and
  each side starts the trial differently (a door already open, a guard
  already down, a different start).
- **Ordeals** have no par: The First Weave starts you with 8 HP and 2 more per
  root, and its third star is a win with no charm.

### Weft pars by Fray (0·1·2·3·4)

| Trial | Par | With a charm |
| --- | --- | --- |
| The First Weave | Ordeal: no par | — |
| Sally port | 11·11·11·16·17 | Second wind 11·11·11·15·17, Vanguard 6·11·11·12·17 |
| Barbican | 8·8·8·10·14 | Vanguard 6·8·8·8·12 |
| The bailey (from the yard) | 7·9·10·11·12 | Vanguard 6·8·10·11·11 |
| The bailey (from the wall walk) | 8·9·9·9·11 | Vanguard 7·9·9·9·10 |
| Sapper's breach (from the yard) | 10·14·14·18·18 | Second wind 10·12·12·16·16, Vanguard 8·12·12·16·16 |
| Sapper's breach (through the breach) | 12·14·14·16·16 | — |
| The Wallwarden (by the gate) | 17·17·19·20·23 | Second wind 17·17·17·17·21, Vanguard 15·15·17·18·21 |
| The Wallwarden (from the vault) | 14·14·14·16·18 | Second wind 12·14·14·16·16 |
| Tidepool | 9·9·13·13·13 | Ferryman 7·9·11·11·11, Undertow 7·9·11·11·11 |
| Breakwater | 5·5·5·7·9 | Ferryman 5·5·5·7·7, Undertow 5·5·5·7·7 |
| Riptide | 9·9·13·15·15 | Ferryman 5·7·13·15·15, Undertow 5·7·13·15·15 |
| The wreck | 9·9·13·13·13 | Ferryman 9·9·9·9·9, Undertow 9·9·9·9·9 |
| The Shoalwarden | 13·13·15·17·17 | Second wind 11·13·13·17·17, Ferryman 9·11·13·15·15, Undertow 9·13·13·15·15 |

### Adding or changing a Weft trial

1. Edit it in `app/lattice/weft-trials.js` (stage format, plus
   `approaches`, `exit` on wardens, `ordeal`).
2. `node scripts/lattice-solve.mjs --weft --write` proves every par at every
   Fray level, approach and charm, and writes `app/lattice/weft-pars.js` and
   `tests/unit/weft-solutions.js`.
3. `npm test` checks every replay, that the Fray matters, that approaches
   differ, and that the reach's charm helps.
