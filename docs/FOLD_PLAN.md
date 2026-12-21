# Fold: a living technology tree

Fold is Pocket's third game, built from the owner's design document "FOLD —
A Living Technology Tree". It is a turn-based engineering game: build a
network of processing parts, route resources through it within a few beats,
and when a process works, **fold** it into one specialised part of its own.
That part is an invention: it does exactly that work, faster and in less
space, and nothing else. The Journal keeps every invention and what it was
folded from.

Lattice and the Loom are untouched by it.

## Phase 1: the prototype (1.6.0)

Its job is to answer the design's four questions in play:

1. Is routing satisfying?
2. Does inventing feel like an achievement?
3. Does folding create meaningful decisions?
4. Do players feel attached to their trees?

### The board

- 16 sites on four staggered rows. Six are taken by fixtures, placed in
  advance and arriving over the run: the **Spark** (Charge), the **Quarry**
  (Matter) and the **Spring** (Cells) are sources; the **Clinic** (takes
  Cells), the **Beacon** (Signals) and the **Forge** (Charge) are terminals.
  A fixture that hasn't arrived shows faded with the turn it comes.
- Links are directed and may join any two sites. Every part, source and
  terminal has **4 ports** (links in and out together).
- The network holds **6 processing parts** (Binder, Tuner, Separator,
  Reservoir, inventions). Relays don't count.

### Resources and parts

| Part | Does | Cost |
| --- | --- | --- |
| Binder | Charge + Matter → Cell | ◆1 |
| Tuner | Cell → Signal | ◆1 |
| Separator | Cell → Charge + Matter | ◆1 |
| Reservoir | passes one token a beat; keeps up to 2 between turns | ◆1 |
| Relay | passes one token a beat | free, and not the turn's change |
| Invention | its folded recipe, in one operation | ◆1 to install |

Every resource is made of two primitives (Charge q, Matter m: a Cell and a
Signal are each q + m). Every part conserves them, so no network, and no
fold, can make anything from nothing.

### A beat

An execution is **3 beats**. Each beat, in order:

1. Every node sends what it has ready: one token down each link, its links
   taken in turn (round robin, starting where it left off), each token the
   first one the link's filter allows.
2. Every token crosses its link and arrives at the end of the beat. A
   terminal takes what it accepts; anything else is lost.
3. Every part with all its inputs performs **one** operation. Its outputs
   are ready to leave next beat.

So the design's example holds exactly: Charge and Matter reach the Binder at
the end of beat 1, the Cell reaches the Tuner at the end of beat 2, and the
Signal reaches the Beacon at the end of beat 3. At the end of the turn
everything left is lost, except what Reservoirs keep.

The order a node sends in is the order of its links, shown as numbers on
them when it has more than one; **Send first** moves one to the front. A
link can be **filtered** to carry one resource only.

### A turn

- **Forecast:** the turn's goals, and the next turn's (and what arrives) in
  the sheet.
- **Construction:** one major change: build a part, fold, or install an
  invention. Relays, links, filters, order and taking parts down are free.
  Undo works within the turn.
- **Planning:** the preview is the real execution, run on every change. Scrub
  Start, 1, 2, 3, or play it; each goal shows its count as it stands.
- **Execution:** **Run turn** plays the beats and scores the goals.
- **Discovery:** what ran is recorded, so its parts can be folded next turn.

Each goal asks for `n` of a resource at a terminal by a beat. Met goals pay
Insight. A goal marked **must** costs 1 of 3 Stability if missed; at 0 the
network fails.

### Folding

Choose two or more parts (the first chosen is where the invention goes).
They must be linked to each other, at least two must do work (not only
relays), and in the **last execution** they must all have taken part in one
reaction: a chain of operations, each feeding the next, found by following
each token back to the operation that made it. The first such reaction is
the recipe, exactly: what came in from outside, and what went out. So
Binder + Tuner that made a Signal folds into a **Signal Loom**,
Charge + Matter → Signal, and a Separator + Binder that turned a Cell back
into a Cell folds into Cell → Cell, never more.

Folding costs ◆1 per working part. The parts go, the link between them goes
(and with it the Cell in between, which can no longer be sent to the
Clinic), and links from outside move to the invention, up to its ports. It
is faster (one operation, not a chain) and smaller (one slot, one site). An
invention can be installed again, and folded again into a larger one.

### The run: eight turns

| Turn | Goals | What it teaches |
| --- | --- | --- |
| 1 First Cell | Cell → Clinic | build, link |
| 2 A Signal | Signal → Beacon (must), Cell → Clinic | send order |
| 3 Two Signals | 2 Signals → Beacon | **folding**: no single new part can do it (a unit test searches every wiring) |
| 4 Separate Ways | 2 Signals → Beacon, Cell → Clinic | a fold does one thing |
| 5 The Spring | 2 Charge → Forge; Cell → Clinic | Separator, filters; the Spark is dry |
| 6 All at Once | Signal, Cell, Charge, each by beat 2 | routing under a deadline |
| 7 Three Signals | 3 Signals → Beacon; Charge → Forge | throughput: one token per link per beat |
| 8 The Lighthouse | 5 Signals, a Cell and a Charge | the Grand Work: every port in use |

A reference run that meets every must-goal (and all but turn 3's optional
Cell) is kept in `tests/unit/fold-solution.js` and replayed by the tests.

### Saves

`pocket-fold-v1`: `{ run, journal, runs, wins }`. The run is cleaned on load
(`cleanRun`); the Journal outlasts runs and gives no bonuses. Backup version
13 carries it (14 from 1.7.0, below).

### Tuning notes for the playtest

- Insight runs ahead late in the run (◆14 by the end of the reference run):
  turn rewards may want trimming once there are more things to spend on.
- Links may join any two sites. If routing feels too free, the next thing to
  try is a reach limit, which makes space matter and folds (one site) worth
  more.

## Phase 2: runs (1.7.0)

The tutorial stays as it was. **New run** makes a run from a seed: 12 to 20
turns, a two-turn forecast, events, and a Grand Work at the end.

### Seeds

A seed is six characters (no 0, O, 1 or I), so it can be read out and typed
on a phone. The same seed always makes the same run: `generate(seed)` in
`app/fold/gen.js` is pure and deterministic, like the sim. **Play seed** on
the home view plays one again, and so does **Play again** on a recent run.

### What a run is made of

- **Fixtures.** Sources along the top row, terminals along the bottom.
  Charge and Matter come in side by side from turn 1, a Cell spring between
  turns 4 and 6, and a second Charge or Matter source about 60% of the way
  in. The terminals: one that wants Cells from turn 1, Signals by turn 2 or
  3, Charge or Matter by turn 5 to 7, and a fourth about halfway. Names come
  from small pools (Spark, Ember, Flint; Clinic, Ward, Nursery; Beacon,
  Tower, Lantern…).
- **Supply** grows over the run, with a one-in-four chance of an extra token
  on any turn.
- **Events**, from turn 3 to the turn before the last, never two in a row,
  on about 30% of turns:

  | Event | Effect |
  | --- | --- |
  | Drought | a source gives nothing this turn |
  | Surge | a source gives two more |
  | Rush | a goal must be met by beat 2 |
  | Windfall | +◆2 as the turn begins |
  | Respite | a point of Stability back as the turn begins (from turn 5) |
  | Lull | nothing must be met, and every goal pays one more |

- **Goals come from a ghost engineer.** The generator plays each turn of its
  own run with the real sim, building the simplest line that feeds each
  terminal: a Binder for Cells, a direct link, a Binder and Tuner (folded
  into a Signal Loom once it has run), a Separator with filters. It expands
  when it runs out of room. The goals are drawn from what the ghost
  delivered: a share of it is must-meet (more as the run goes on), the rest
  optional, at most four a turn. The Grand Work asks for everything the ghost
  delivered on the last turn, all of it must-meet. Its name comes from a
  pool keyed by what it needs most.
- **So every seed is winnable.** The ghost's moves are kept as the witness,
  and a unit test replays it for 160 seeds: every run is won, at most one
  change a turn, every goal met. Over 400 seeds the ghost folds 1.25 times
  and expands 0.86 times a run, and must-meet demand grows from about one
  token a turn early to six late.

### Forecast

The turn sheet shows the next turn in full (its goals, what arrives, its
event) and the one after in outline (its name, what arrives, its event).

### Expand

The network starts with six part slots. **Expand** buys one more for ◆3,
then ◆5, then ◆7, up to nine. It is the turn's one change, like a build or a
fold. Folding frees room; expanding makes it, for Insight that could have
gone on parts. It works in the tutorial too.

### Recent runs and the Journal tree

The home view keeps the last 12 runs: the seed, the result (Complete,
Failed or Abandoned), the turn reached, goals met, Insight left and what
was invented, with **Play again** for a seed. A run abandoned before its
first turn is played is not kept. The Journal now draws each invention's
ancestry as a tree: the invention at the top, the parts it was folded from
below it, all the way down, and notes which run it was first folded in.

### Saves

`pocket-fold-v1` gains `history`, and the run carries its `plan` and
`slots`. A 1.6.0 run has no plan and loads as the tutorial. A plan is
checked when it's loaded (`cleanPlan`), and a run whose plan doesn't fit
the rules is dropped rather than half-loaded. Backup version 14.

### Tuning notes

- Insight runs ahead: the ghost ends a run with ◆48 at the median (18 to
  77). Expand is the first sink. If it still piles up, trim the rewards on
  optional goals or make parts cost more later in a run.
- The ghost is a simple player. Its goals should feel fair but not tight. A
  rush or Grand Work that feels too easy is the sign to push its share of
  must-meet goals higher.

## Later phases

3. **Depth:** Synchronizer and Catalyst parts, edge upgrades (reinforced,
   instantaneous, insulated, filtered, capacitive, two-way), nested folds as
   a goal, a balancing bot for the build styles (Architect, Minimalist,
   Industrialist, Adaptive Engineer).
4. **Topology:** effects from the real shape of the graph: Circuit, Nexus,
   Triad, Redundancy.
5. **Theme and polish:** the laws of reality, sound and haptics, a daily
   seed offline. Online scores would need a server, so the owner decides.
