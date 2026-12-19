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

Past the Gate (3 of 4 Warden seals) lies the Weft. 0.8.0 built its north:
**Gatefield** (a waystone, a Spring, the Doctrine node, The First Weave and a
vault behind a Knot), and two reaches up the Warden stairs: **the Ramparts**
above the Bulwarden (Knots and approaches; charm Vanguard, root Locksmith)
and **the Shoals** above the Tidewarden (Drifters and deep tides; charm
Undertow, root Stride). 0.9.0 builds the south: **the Foundry** above the
Clockwarden (Snags; charm Escapement, root Tinker) and **the Tangle** above
the Wildwarden (frayed threads; charm Briarwalk, root Mender), the ring road
down both sides of the map, and **the Hollow** between them, entered by the
south reaches' X trials: two trials, The Long Count and the Gate of the
Pattern (the way to era III). The Gleaner walks the Hollow road.

- **Beats.** Each step along a Weft thread takes a Beat; a Warden stair takes
  3. Era I stays free to walk.
- **The Fray** rises one level every 10 Beats after the Gate is woven, to 4.
  Each level gives Weft wardens +1 might. Each Spring woven and each Ordeal
  cleared lowers it by 1 for good. Since 1.2.0 a woven Spring can be drawn
  on again, standing on it, to lower it by 1 more: 4✦ for the first draw,
  then 6✦ more for each after it (half with Mender; 6 more since 1.2.1). Each Beat counts at the pace of the Doctrine
  held when it passed, so changing Doctrine never moves the Fray at once.
- **Snags** are shortcuts that cost 1✦ instead of a Beat. You choose them:
  the sheet offers "by the Snag" next to the free way.
- **Frayed threads** hold for 2 crossings, then snap. Mend one from either
  end for 2✦ (free with Mender, which also halves drawing on a Spring).
- **Motifs.** Each reach has four motif nodes (a small diamond). Weave all
  four for a bonus in every Weft trial: the Ramparts +1 Might, the Shoals +2
  max HP, the Foundry 2 shards, the Tangle +1 Guard.
- **Two charm slots** in Weft trials (one with the Thrifty Hand). Some trials
  have a lower par for a pair of charms.
- **Doctrines**, one at a time; the first is free at the Gate, changing costs
  4✦ at the Doctrine node.

  | Doctrine | Gain | Cost |
  | --- | --- | --- |
  | The Swift Hand | A Beat only every second Weft step (not in the Pattern, since 1.2.0) | Holding costs 1 more |
  | The Patient Hand | The Fray rises every 14 Beats | Snags cost 2 Thread |
  | The Thrifty Hand | Weft caches and vaults give 1 more | One charm slot in Weft trials |

- **Knots** tie 10 threads shut; untie one with a Key, standing at its woven
  end. Keys: each Weft Warden's relic, each Ordeal and Locksmith.
- **Drifters** (Wrack and Brine in the Shoals, the Gleaner in the Hollow)
  walk a loop one node a Beat.
  You can't enter their node or their next step. Fight one from beside it
  (a short skirmish, no par) to remove it for good, for 3✦.
- **Approaches.** Some trials can be entered from different neighbours, and
  each side starts the trial differently (a door already open, a guard
  already down, a different start).
- **Ordeals** have no par: they start you with 8 HP and 2 more per root. The
  First Weave's third star is a win with no charm; The Long Count's is a win
  at Fray 1 or lower.

### Weft pars by Fray (0·1·2·3·4)

| Trial | Par | With a charm (or a pair) |
| --- | --- | --- |
| The First Weave | Ordeal: no par | — |
| Sally port | 11·11·11·16·17 | Second wind 11·11·11·15·17, Vanguard 6·11·11·12·17, Signet 5·11·11·16·17 |
| Barbican | 8·8·8·10·14 | Vanguard 6·8·8·8·12, Picklock 6·8·8·8·12, Vanguard + Picklock 5·8·8·8·12 |
| The bailey (from the yard) | 7·9·10·11·12 | Vanguard 6·8·10·11·11, Second wind + Vanguard 6·8·9·9·11 |
| The bailey (from the wall walk) | 8·9·9·9·11 | Vanguard 7·9·9·9·10 |
| Sapper's breach (from the yard) | 10·14·14·18·18 | Second wind 10·12·12·16·16, Vanguard 8·12·12·16·16, Signet 8·10·10·14·14, Second wind + Signet 8·8·8·14·14 |
| Sapper's breach (through the breach) | 12·14·14·16·16 | Signet 12·12·12·16·16 |
| The Wallwarden (by the gate) | 17·17·19·20·23 | Second wind 17·17·17·17·21, Vanguard 15·15·17·18·21, Second wind + Vanguard 15·15·15·15·19 |
| The Wallwarden (from the vault) | 14·14·14·16·18 | Second wind 12·14·14·16·16 |
| Tidepool | 9·9·13·13·13 | Ferryman 7·9·11·11·11, Undertow 7·9·11·11·11, Oar 7·9·11·11·11 |
| Breakwater | 5·5·5·7·9 | Ferryman 5·5·5·7·7, Undertow 5·5·5·7·7, Second wind + Oar 5·5·5·7·7 |
| Riptide | 9·9·13·15·15 | Ferryman 5·7·13·15·15, Undertow 5·7·13·15·15, Escapement 9·9·12·14·14, Oar 7·7·9·9·15, Ferryman + Second wind 5·7·11·15·15, Second wind + Undertow 5·7·11·15·15, Second wind + Oar 5·7·9·9·15, Ferryman + Undertow 5·7·9·9·15 |
| The wreck | 9·9·13·13·13 | Ferryman 9·9·9·9·9, Undertow 9·9·9·9·9, Oar 9·9·9·9·9 |
| The Shoalwarden | 13·13·15·17·17 | Second wind 11·13·13·17·17, Ferryman 9·11·13·15·15, Undertow 9·13·13·15·15, Oar 11·11·11·13·13, Ferryman + Second wind 9·9·11·11·15, Second wind + Undertow 9·9·13·15·15, Second wind + Oar 9·11·11·11·13, Ferryman + Undertow 9·11·11·13·13, Undertow + Oar 9·11·11·11·13 |
| Slag stair | 7·8·9·10·13 | Second wind 7·8·9·9·13, Linchpin 7·8·9·10·11, Escapement 7·8·9·10·12, Unwind 7·8·9·10·11 |
| Bellows | 7·9·10·11·13 | Second wind 7·9·10·11·11, Linchpin 7·9·10·11·12, Escapement 6·9·10·11·12 |
| The crucible | 9·11·12·13·15 | Second wind 7·9·11·13·15, Linchpin 9·10·12·13·14, Escapement 7·10·12·13·14, Unwind 9·10·12·13·14 |
| Cogwork | 12·14·16·16·18 | Second wind 12·12·16·16·18, Linchpin 10·12·14·14·16, Escapement 11·13·15·15·15, Picklock 10·10·14·14·14, Linchpin + Second wind 10·10·14·14·16, Second wind + Escapement 11·11·15·15·15, Linchpin + Escapement 9·11·13·13·15, Linchpin + Picklock 8·10·12·12·14, Escapement + Picklock 9·10·13·13·13 |
| The Forgewarden | 11·13·14·15·16 | Second wind 11·13·13·15·15, Escapement 9·12·13·14·15, Second wind + Escapement 9·12·12·14·14 |
| Bramble gate | 7·7·9·11·13 | Second wind 5·7·9·9·13, Briarwalk 5·7·7·9·11, Second wind + Briarwalk 5·7·7·9·9 |
| Thornfield | 7·7·7·11·12 | Second wind 7·7·7·8·8, Briarwalk 7·7·7·8·8, Second wind + Briarwalk 6·7·7·8·8 |
| The snarl | 10·10·10·12·14 | Mason 10·10·10·12·13, Briarwalk 8·8·8·9·11 |
| Rotten bridge | 11·11·13·15·17 | Second wind 11·11·11·15·17, Briarwalk 9·11·11·13·15, Mason + Picklock 11·11·13·13·15 |
| The Briarwarden | 12·14·14·16·18 | Second wind 12·12·14·16·16, Briarwalk 10·12·14·14·16, Picklock 8·10·12·14·16, Mason + Second wind 10·12·14·14·16, Second wind + Briarwalk 10·10·12·14·14, Second wind + Picklock 6·10·10·12·15, Mason + Picklock 8·10·12·14·15, Briarwalk + Picklock 6·10·12·12·14 |
| The hollow way | 9·9·11·12·13 | Second wind 9·9·10·10·12, Briarwalk 9·9·10·10·10, Linchpin + Second wind 9·9·10·10·11, Second wind + Unwind 9·9·10·10·11 |
| Last light | 9·11·12·12·13 | Second wind 8·9·12·12·13, Escapement 8·10·12·12·12, Briarwalk 8·10·12·12·12, Second wind + Escapement 7·8·12·12·12, Second wind + Briarwalk 8·8·12·12·12, Escapement + Briarwalk 7·10·12·12·12 |
| The Long Count | Ordeal: no par | — |

### Adding or changing a Weft trial

1. Edit it in `app/lattice/weft-trials.js` (stage format, plus
   `approaches`, `exit` on wardens, `ordeal`).
2. `node scripts/lattice-solve.mjs --weft --write` proves every par at every
   Fray level, approach, charm and pair of charms, and writes `app/lattice/weft-pars.js` and
   `tests/unit/weft-solutions.js`.
3. `npm test` checks every replay, that the Fray matters, that approaches
   differ, and that the reach's charm helps.

## Era III: the Pattern

The Gate of the Pattern opens with 3 reach seals. The Pattern is a labyrinth:
less about trials, more about finding your way. 0.10.0 builds its first two
regions (73 nodes): **the Threshold**, a tight maze just past the Gate (the
root Lamplighter, a Beacon, lore), and **the Selvage**, a ring of floats
round the edge of the cloth (the root Bobbin, three caches, a Spring, two
Beacons) with **the Selvagewarden** in its south yard and **the Unpicker**
walking the road beneath it. 0.11.0 adds two regions inside the ring (60
nodes, 133 in all): **the Heddles** to the west, threads raised and lowered
by treadles, with **the Heddlewarden**, and **the Floats** to the east, one-way
water with eddies partway along, with **the Floatwarden**. 0.12.0 adds the
**Reverse**, a second layer under the Face (96 nodes with its stitches, 229
in all): **the Underweave**, under the Heddles and the Floats, with **the
Underwarden** and **the Moth**, and **the Knotwork** under the Heart, three
Knots round **the Lost Stitch**, a Spring and a cache. 1.0.0 finishes it
with **the Heart** (24 nodes, 253 in all): walled in on the Face round
**The Whole Cloth**, reached only by a stitch up from the Knotwork past
three Heart Knots.

- **The Dark.** You see only what lies within 1 thread of what you've woven
  there (2 with Lamplighter; a woven Beacon lights 3 round it, for good).
- **Passages** are bare: stepping onto one weaves it, free.
- **The Spool.** Your line runs from the last Anchor you left to where you
  stand, and it can't pay out more lengths than your Spool holds: 12, +6
  with Bobbin, +2 for each Pattern Warden's first relic, +2 for the Selvage
  motif, and 2 fewer for each level of the Fray above 1. Stepping back onto
  your line winds it in; stepping onto an Anchor is always allowed.
- **Reel in** to your line's Anchor for no Beats. **Tie off** on another
  Anchor to lay a line between them: it runs Anchor to Anchor in 1 Beat.
  Cut a laid line from either end.
- **Floats** carry you past their beads in one step; you can't stop on a
  bead. A tidal float runs one way while the tide is out and the other while
  it's in. Catches are stops partway along.
- **No Recall** in the Pattern; walk back to its Gate (a waystone), reel in,
  or run a laid line. **Waiting is free** anywhere there, so you can always
  let a tide or a Drifter pass. Since 1.2.1 every Anchor has a walk to the
  Gate of the Pattern and back on the shortest Spool, so no one is stranded.
- **Beats in the Pattern count half toward the Fray.**
- **The Unpicker** cuts your line where it stands on it: you keep the part
  from the cut to you, which reaches no Anchor until you step onto one. Beat
  it in a skirmish to stop it for good.
- **The step pad** moves one thread at a time (and the view follows you);
  the map button shows all you've seen.
- **Treadles (the Heddles).** Some threads belong to a set (solid, dashed
  or dotted). Stepping onto a treadle raises its set and lowers the others;
  only the raised set's threads are open, except where a laid line runs
  along one: that holds it open whatever the treadles do. Three treadles,
  one per set, each at the end of its own thread.
- **The map as last seen.** A thread that changes out of your sight stays
  on your map as you last saw it, faded, until you see it again. A route
  planned on an old map stops where you find the way shut. The Heddles motif
  keeps your map true.
- **Heddle-hook** (root): work a treadle next to you without stepping onto
  it, for 1 Beat.
- **Eddies (the Floats).** An eddy is still water partway along a float. A
  float carries you past its eddies to the far end in one Beat; with
  **Grip** (root) you can stop at an eddy, step off its side, or ride on.
  The Floats motif makes every float free.
- **Charms**: *Unwind* (once, turn a gear you stand on back a notch) and
  *Oar* (row against any current for 1 HP each time; the Ferryman goes
  first).
- **The Reverse.** The cloth's underside, at the same spots as the Face,
  with its own walls. A **stitch** is a node on both layers: stepping
  through is Up or Down on the pad and costs no Beat (a length of line, like
  any step). One layer shows at a time, the other faint beneath; the view
  follows you, and the layer button in the header switches it.
- **Sight through a stitch** reaches only its other end, unless you've
  woven the **Underweave motif**: then it goes on through.
- **Hidden trials.** The Blind Weave (in the Underweave) and the Lost
  Stitch (in the Knotwork) look like passages until you stand next to one.
  Lore hints at both. They're never needed. Each gives a charm: *Signet*
  (seals ask 2 less of you) and *Picklock* (once, open a lock without a
  key); the Lost Stitch also lowers the Fray by 1.
- **The Knotwork's Knots** take Keys. Eras I and II use all of theirs, so
  these come from the Pattern's four Wardens (one left over).
- **The Moth** walks a ring in the Underweave and shows only when it's in
  view. Skirmish it as any Drifter.
- **Frayed threads** on the Reverse hold for 2 crossings, as in the Weft.
- **The Heart.** In the middle of the Face, with no way in from it: you
  come up by the stitch from the Knotwork. Its three **Heart Knots** take a
  Pattern Warden's seal each, not a Key, so beat three of the four
  Wardens first.
- **The Whole Cloth**, the Heart's Ordeal: no par, four approaches, 8 HP
  and 2 more for each Pattern root. Fewest steps at 8 HP by Fray (0·1·2·3·4):
  from the stitch 10·10·10·10·11, the east turn 9·10·10·14·15, the south
  turn 10·13·13·15·16, the end of the spiral 9·9·11·12·14. The third star
  is a win with all 16 of the Pattern's motifs found. Winning it ends the
  era: the whole Pattern lights up and the Heart becomes a waystone.
- **Era records**, shown at the Gate and in the Heart: Beats in the Pattern
  from the Gate to the Heart the first time, nodes seen when you won The
  Whole Cloth, and motifs found.
- **The Crossing** (1.1.0), once The Whole Cloth is won: begin it at the
  Gate of the Pattern and walk to the Heart again with the map dark, no
  laid lines and no travel, against par (the fewest Beats the solver finds
  from there and then, knowing the whole map). Your best is kept, with its
  par. Give it up any time; your map and laid lines come back.
- **The Searching Hand**, a fourth Doctrine, opens with the Gate of the
  Pattern: you see 1 thread further in the Pattern, but your Spool holds 4
  fewer lengths (never below what Fray 4 leaves anyone). You can change
  Doctrine at the Gate of the Pattern too; what it showed you stays on
  your map.

### Pattern pars by Fray (0·1·2·3·4)

| Trial | Par | With a charm (or a pair) |
| --- | --- | --- |
| The Selvagewarden (from the anchor) | 14·16·19·21·23 | Second wind 13·13·17·20·20, Vanguard 12·12·16·19·19, Briarwalk 13·13·15·20·20, Second wind + Vanguard 10·12·16·18·18, Second wind + Briarwalk 12·13·15·20·20, Vanguard + Briarwalk 10·12·15·18·18 |
| The Selvagewarden (from the west lane) | 14·16·18·19·22 | Second wind 13·13·17·19·19, Vanguard 12·12·16·18·18, Briarwalk 13·13·15·19·19, Second wind + Vanguard 10·12·14·16·16, Second wind + Briarwalk 12·13·15·18·19, Vanguard + Briarwalk 10·12·14·16·16 |
| The Selvagewarden (from the east lane) | 12·14·17·19·21 | Second wind 11·13·17·19·19, Briarwalk 11·13·17·19·19, Second wind + Vanguard 11·13·16·19·19, Vanguard + Briarwalk 11·13·16·19·19, Vanguard + Picklock 12·14·16·19·21 |
| The Selvagewarden (from the road) | 13·16·17·18·21 | Second wind 13·16·16·18·18, Vanguard 13·15·16·17·17, Briarwalk 13·16·16·18·18, Second wind + Vanguard 9·13·13·15·15, Second wind + Briarwalk 13·16·16·17·18, Vanguard + Briarwalk 9·13·13·15·15 |
| The Heddlewarden (from the north lane) | 10·12·16·16·17 | Second wind 10·12·15·16·16, Linchpin 10·12·16·16·16 |
| The Heddlewarden (from the treadles) | 8·10·12·13·14 | Second wind 8·10·11·13·13 |
| The Heddlewarden (from the south lane) | 9·11·13·14·20 | Second wind 9·11·13·14·19, Linchpin 9·11·12·14·18, Escapement 8·11·13·14·19, Linchpin + Escapement 8·11·12·14·17 |
| The Floatwarden (from the north lane) | 8·9·12·13·17 | Second wind 8·9·11·12·16, Ferryman 8·9·10·10·12, Undertow 8·9·11·11·13, Oar 8·9·10·10·12, Ferryman + Second wind 8·9·9·9·11, Second wind + Undertow 8·9·10·10·12, Second wind + Oar 8·9·9·9·11, Ferryman + Undertow 8·9·10·10·11, Ferryman + Oar 8·9·10·10·11, Undertow + Oar 8·9·10·10·11 |
| The Floatwarden (from the eddy) | 11·13·15·15·16 | Second wind 11·13·15·15·15, Ferryman 9·10·11·11·13, Undertow 9·11·12·12·13, Oar 9·10·10·11·13, Ferryman + Second wind 9·10·10·10·13, Second wind + Undertow 9·11·11·11·13, Second wind + Oar 9·9·9·10·12, Ferryman + Undertow 9·9·10·10·13, Ferryman + Oar 9·9·10·10·13, Undertow + Oar 9·9·10·10·12 |
| The Floatwarden (from the south lane) | 11·12·13·14·18 | Second wind 10·11·12·13·17, Ferryman 10·11·11·12·13, Undertow 11·12·12·12·14, Oar 9·10·10·12·13, Ferryman + Second wind 10·10·10·11·12, Second wind + Undertow 10·11·11·12·13, Second wind + Oar 9·9·9·10·12, Ferryman + Undertow 9·10·11·11·12, Ferryman + Oar 9·10·10·11·12, Undertow + Oar 9·10·10·11·12 |
| The Underwarden (from the Knotwork) | 9·11·13·14·14 | Second wind 9·10·12·14·14, Mason 9·11·13·13·13, Signet 7·11·13·14·14, Second wind + Signet 7·10·12·13·14 |
| The Underwarden (from the west road) | 12·12·14·14·16 | Second wind 12·12·12·12·16, Mason 12·12·12·14·14, Signet 9·12·12·14·14, Second wind + Signet 9·12·12·12·12 |
| The Underwarden (from the east road) | 9·12·12·14·14 | Second wind 9·12·12·12·14, Mason 9·11·12·13·13, Signet 7·12·12·14·14, Second wind + Signet 7·11·12·12·12 |
| The Underwarden (from the south pocket) | 10·12·12·14·14 | Second wind 10·12·12·12·14, Second wind + Signet 10·12·12·12·12 |
| The Blind Weave (from the east wall) | 6·6·8·8·12 | Second wind 6·6·8·8·10, Escapement 6·6·8·8·11, Briarwalk 6·6·8·8·10, Second wind + Escapement 6·6·8·8·9 |
| The Blind Weave (from the Moth's ring) | 8·8·10·10·12 | Second wind 8·8·8·8·10, Escapement 8·8·10·10·11, Briarwalk 8·8·10·10·10 |
| The Lost Stitch (from the north) | 10·10·12·12·18 | Picklock 10·10·12·12·16 |
| The Lost Stitch (from the east) | 8·10·10·12·16 | Picklock 8·10·10·12·14 |
| The Whole Cloth | Ordeal: no par | — |

### Changing the Pattern's map

1. Edit `PATTERN_FACE` or `PATTERN_REVERSE` in `app/lattice/loom-map.js`
   (the legend is beside them) and `FACE_SPECIAL` or `REVERSE_SPECIAL` for
   named nodes, roots and trials. A stitch is an `X` on both drawings at
   the same cell.
2. `npm test` checks that no node is further from an Anchor than the
   shortest Spool, that every Anchor reaches the Gate and back on the
   shortest Spool with no laid line (`pattern-strand.test.js`), that the
   only way in is the Gate, and that the whole Pattern can be woven greedily
   at Fray 0 and Fray 4.
