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
  | Fault | one of the ghost's sites fails: its part and links do nothing (from turn 5, 1.13.0) |
  | Storm | only Insulated links to one fixture carry (once Insulated is a turn old, 1.13.0) |
  | Boom | one product at one terminal pays ◆4, an optional goal (1.13.0) |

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

## Phase 3: depth (1.8.0)

Seeded runs gain a fifth resource, two parts, five link upgrades and goals
for folds that hold folds. The tutorial is unchanged: it offers none of
them.

### Cores

A **Core** (two quanta, two units of matter) is the third tier of product:
Charge and Matter make a Cell, a Cell makes a Signal, and a Cell with a
Signal makes a Core. Cores are volatile: they cross only **Insulated**
links. Every seeded run has a Core terminal (Engine, Reactor or Orrery)
that opens about halfway through, and the Grand Work wants Cores in every
run.

### New parts

| Part | Cost | What it does |
| --- | --- | --- |
| Synchronizer | ◆2 | Joins a Cell and a Signal into a Core, but only if they arrive in the same beat. Whatever is still in it at the end of a beat is lost. |
| Catalyst | ◆2 | Takes the first Signal it is sent and keeps it for good (anything else sent to it is lost). Once it holds one, the parts next to it work twice a beat, and the links into and out of them carry two a beat. |

The Synchronizer is the timing puzzle: a Cell straight from a spring
arrives a beat before the Signal a Tuner makes from the same spring. An
Instant link, a Reservoir or a longer path fixes it. A fold fixes it too: a
folded Synchronizer line takes its inputs together, so a Core Crucible is
one way to stop worrying about beats.

### Link upgrades

Besides the turn's one change, **one link a turn** can be upgraded, for
Insight. A link has one upgrade at a time; a new one replaces the old.
Filters stay free, as before, so "filtered" from the original list is
already in the game.

| Upgrade | Cost | Effect |
| --- | --- | --- |
| Reinforced | ◆2 | Carries two tokens a beat. |
| Two-way | ◆1 | Carries a token each way every beat, on one port at each end. Only between two parts. |
| Insulated | ◆1 | Carries Cores, which no other link will. |
| Capacitive | ◆2 | Up to two tokens still waiting to cross when the turn ends are kept, and cross first next turn. |
| Instant | ◆3 | Tokens cross at once, so the far end works on them in the same beat. |

Upgrades are a separate allowance, not the turn's change, because the
playtest bots showed that charging a change for them made every upgrade a
loss: a part is worth more than a faster link. With their own allowance,
the Architect's Reinforced links and the Industrialist's Instant links pay
for themselves.

### Folds that hold folds

- A fold that contains a fold is **two deep**; one that contains that is
  three deep. Folding a Synchronizer line whose Signals come from a Signal
  Loom makes a two-deep Core Crucible.
- **Fold goals:** when the ghost folds two deep on a turn, that turn gets
  an optional goal, "fold an invention that holds an invention" (+◆2).
  About 97% of runs have one.
- **Links that become one.** When a fold makes two links into one, the
  same way round, they become one Reinforced link, so the invention keeps
  the flow its parts had. (Before, the second was dropped, and a folded
  Synchronizer line starved.)

### Arrivals

New things come turn by turn, and the turn text says so ("New: the
Synchronizer and Insulated links."). In a run of L turns: Two-way on turn
3, Reinforced on 4, Instant at 30% of the way, the Catalyst at 40%,
Capacitive at 45%, and the Synchronizer and Insulated links two turns
before the Core terminal opens. A part or upgrade the run hasn't reached is
greyed, and its button says when it comes. A terminal that opens later asks
nothing it must have for two turns.

### The build styles and the balancing bot

`scripts/fold-styles.mjs` (`npm run balance:fold`) plays 200 seeded runs
with four bots, each a build style, against the goals the generator set,
and writes [FOLD_BALANCE.md](FOLD_BALANCE.md). A style is viable if it wins
60% of runs.

| Style | How the bot plays | Won |
| --- | --- | --- |
| Adaptive Engineer | Folds what works, grows wider when it must. The ghost that sets the goals. | 82% |
| Minimalist | Never expands; folds all it can, two lines a terminal. | 73% |
| Industrialist | Expands at every chance, makes its Signals in time with Instant links, folds only when it's about to run out of room. | 72% |
| Architect | Reinforces what it has, and puts a Catalyst by a line that has tokens to spare. | 68% |

What tuning it took: must-meet goals ask for 50% of what the ghost delivered
early, rising to 80%, and the Grand Work 75% (the rest optional), rather
than everything; the Catalyst's neighbours' links carry two as well, or
doubling a part did nothing; and the Industrialist folds a little before it
is full. A unit test keeps every style above half its runs.

### Saves

The run adds `charged`, `folded` and `upgraded`; a link may carry `up`; a
Catalyst may be `primed`; a plan may carry `unlocks`. A 1.7.0 run has none
of them and plays as it did, with nothing new offered. Backup version 15.
Seeds are the same six characters, but the generator changed, so a seed
from a 1.7.0 history makes a different run now.

### Tuning notes

- Insight still piles up: the ghost ends a run with ◆46 at the median. The
  upgrades are the new sink, but the Adaptive Engineer barely buys any.
  If it still piles up after a playtest, raise upgrade costs before parts.
- No bot uses Two-way or Capacitive links, and only the Architect uses a
  Catalyst, rarely. They are there for players; the report flags them so a
  later bot can try.
- The board has 8 middle sites and 4 ports a source, and a Core line takes
  four of them. If late runs feel cramped, a fifth row is the lever.
- The owner's playtest of the tutorial (1.8.0): Insight is a lot less
  restrictive than the one change a turn. This matches the bots (◆36 to ◆42
  left in a won run). Answered in 1.10.0 by Overtime, below.

### Overtime and moving parts (1.10.0)

- **Overtime:** once the turn's change is made, buy one more for Insight,
  once a turn. ◆6, then ◆9, ◆12… over a run: more than a turn's goals pay
  early on, so it is a real decision, not a habit. The bots, given it, buy
  it in about four runs in five, about once a run, and still end with ◆29
  to ◆33. The goals are still set by one change a turn, so it is a way to
  get ahead or catch up, never a requirement.
- **Move:** tap a part, Move, then an empty site. ◆1 (free in 1.10.0; the
  owner asked for a small cost in 1.10.1), not a change, and
  the part keeps everything (links and their upgrades, what it holds, a
  Catalyst's Signal, its claim to be folded). Before, the only way was to
  take it down and build it again, which lost all of that and cost the
  turn's change, for a position that mostly matters for how the board
  reads. Position still matters for the Catalyst, whose neighbours are the
  ones it helps; moving a primed Catalyst to where it's needed is allowed.

### The guide (1.9.0)

How a turn works, the parts, links and upgrades, folding and seeded runs,
in the game: from a card on the Fold home view, the ? button on the board,
or a button on the tutorial turns that teach each topic. The folding
section explains how a recipe is worked out (the reaction, what it takes
from outside, what it makes and doesn't use) with five worked examples run
by the real rules: a chain, work that didn't join, two outputs, two inputs
that must meet, and a fold inside a fold.

## Phase 4: topology (1.11.0)

The PDF's "Topology Mechanics" (section 9): effects that come from the
real shape of the graph, not where the nodes stand on the screen. Each is
worked out from the links (and, for the Nexus and Redundancy, from where
tokens actually came from) every time the turn is previewed.

| Shape | What makes one | What it does |
|---|---|---|
| Triad | Three parts that make things, of three different kinds (each invention is its own kind), each linked to the other two, either way round | Each works on what waits inside any of the three |
| Circuit | A closed loop (a strongly connected group) of two or more parts, with two or more that make things; a Two-way link between two is the smallest | What's left inside its makers at the end of the turn stays, up to two each |
| Nexus | A part with a recipe whose work draws, through any parts on the way, on a Charge, a Matter and a Cell source at once | From then on that turn it works twice a beat; its links carry two |
| Redundancy | A terminal two accepted deliveries reached by routes sharing no source and no part | A must-goal there that falls short costs no Stability |

- **The PDF's words and what was built.** "A closed loop recycles a
  particular resource": a Circuit keeps leftovers, so nothing made late in
  a turn is wasted. "Different connected resource types enhance a central
  node": the Nexus. "Three interconnected technologies unlock a shared
  reaction": a Triad's parts share their inputs. "Multiple independent
  routes increase resilience": Redundancy.
- **Circuit was first three makers in a loop.** In play (and for the
  ghost) that almost never happened: four ports a part, and loops waste
  tokens. Two makers joined both ways is a real choice (a Two-way upgrade,
  or a link back) and already rare enough to ask for.
- **Arrivals.** Seeded runs unlock the Triad about a third of the way in,
  Redundancy, then the Circuit, and the Nexus after the Synchronizer. The
  tutorial has none of them, and runs saved before 1.11.0 keep their plan
  (no shapes).
- **Goals.** The first turn after a shape unlocks on which the ghost's
  network has it (never the Grand Work) asks for it once: optional, +◆2.
  Over 200 seeds every run asks for a Triad, about nine in ten for a
  Circuit and Redundancy, and about one in five for a Nexus.
- **The ghost.** After its usual work it tries a free link (or a Two-way
  upgrade) that makes a shape, and keeps it only if that costs no
  deliveries and no must-goal.
- **The screen.** A soft band under a Circuit's links and ↻ on its parts,
  a dotted band under a Triad's and △, a dotted ring round a Nexus from the
  beat it forms, and a shield on a Redundant terminal at the last beat. The
  part and terminal sheets say what the shape does for them; the turn
  sheet lists the shapes in the preview, and explains a shape on the turn
  it arrives, with the guide's new "Shapes in the network" section (four
  examples run by the real rules) a tap away. A shielded goal says so in
  the goal list and the turn's result.
- **Balance.** Win rates barely move (71% to 84% across styles); the
  report counts how often each style's networks have each shape.

## Phase 5: theme and polish (1.12.0)

### Laws of reality

The PDF's "Possible theming" (section 11): "You aren't necessarily
constructing machines. You are discovering how the universe operates."
Fold now has two looks, chosen on its home view: **Engineering** (the game
as it was) and **Laws of reality**, built from the PDF's Heat, Stone,
Motion and Light.

| Engineering | Laws of reality |
|---|---|
| Charge, Matter | Motion, Stone |
| Cell, Signal, Core | Flame, Light, Seed |
| Binder, Tuner, Separator | Striker, Lamp, Damper |
| Synchronizer, Catalyst | Cradle, Mirror |
| Reservoir, Relay | Hearth, Conduit |

Each part's line is said as a law ("Strikes Motion against Stone, and a
Flame catches."), and inventions follow their words (a Signal Loom is a
Light Loom). Only words change: the rules, saves, seeds and Journal are
the same, so the look can be switched at any time and back. Places keep
their names (the Spark, the Beacon); the PDF's later wonders (artificial
life, time, dream architecture) would need new mechanics, not new words,
and are left for the owner to choose.

### Sound and haptics

Synthesized tones (no audio files), on the shared **Sound** and
**Vibration** switches in Settings (now titled "Games"): a tick each beat
of the preview, a note for each kind of resource delivered (on a
pentatonic scale, so a busy beat is a chord), a low note for anything
lost, a sound for each kind of change, an arpeggio for a fold (a longer
one for a new invention), a sparkle when a change makes a new shape, a
chime for goals met, a low note for a must-goal missed (softer when
shielded), and the run's end. Android phones also buzz for builds, folds,
missed goals and the end of a run (iPhones have no vibration for web
pages).

### Today's run

A seed from the phone's own date, the same for everyone that day and
needing no connection (nothing is sent anywhere). The home view shows it,
its seed code and its result: the first finish (won or lost; giving up
doesn't count) is the day's result, and playing again never changes it. A
streak counts days won in a row, standing from yesterday until today ends.
A unit test checks the ghost wins a sample of every week's daily runs for
the next two years.

### Not done: online scores

Comparing daily results between players needs a server, which is the
owner's call (it would be the app's first external service).

## Phase 6: the design's remaining ideas (1.13.0 onwards)

A pass over the design for what wasn't built yet, worked from the top, one
release each:

1. **1.13.0, events.** Fault (a site fails for a turn: "a connection
   becomes temporarily unusable"), Storm (only Insulated links to a fixture
   carry: "protects resources from environmental interference") and Boom
   (one product at one terminal pays ◆4: "a previously unimportant product
   becomes highly valuable"). Done.
2. **1.14.0, goals.** Two products in the same beat ("deliver two
   different products simultaneously"): optional, +◆2, on a quarter of
   turns from turn 4. A delivery kept up three turns running ("sustain a
   reaction over three consecutive turns"): asked on each of the three,
   paying ◆3 on the last if met on all. A Grand Work over the final turns:
   a run of 15 or more turns ends with two, the first asking 70% where the
   last asks 75%. Done; win rates rose about five points (the turn before
   a long run's last is now part of the Grand Work, so it has no event and
   more supply), and Insight at the end about ten.
3. **1.15.0, growth.** Deepen a source ("increase resource generation"):
   one more every turn for the rest of the run, as the turn's change, ◆8
   and ◆6 more each time, twice a source at most. Study ahead ("discover
   new fundamental operations" by research): an unlock now, ◆2 a turn
   early, not the change. Done. The generator's ghost uses neither, so
   both only make a run easier; the balance report plays every style again
   with Deepen, and it adds 2 to 11 points to the win rate, because Insight
   is plentiful (◆52 to ◆58 left at the end of a won run). A later tune
   might trim Insight income rather than raise these prices.
4. **1.16.0, deeper reactions.** A catalysed reaction ("a Catalyst that
   enables reactions without being consumed"): next to a primed Catalyst a
   Synchronizer also fuses two Cells into a Core, and folding it keeps the
   recipe. Circuit inventions ("inventions eligible only inside a closed
   circuit"): parts folded while they form one Circuit make an invention
   that keeps two leftovers wherever it stands (↻ in the Journal). A Bridge
   ("a node powered by connecting independent subnetworks"): a part fed by
   two networks, each with a source and a terminal, that only it joins; it
   works twice a beat all turn. Done. A first Bridge, any part that alone
   joined two networks, came in a quarter of all turns and pushed the
   Architect below half its runs (the ghost made them by accident, so goals
   rose); it now must be fed by both, which comes in about 4% of turns.
5. **1.17.0, pacing and names.** "Control how quickly resources are
   released": a link's **Starts** beat (1, 2 or 3, free, like a filter). A
   link that waits carries nothing until then, so a source's tokens go down
   its other links first; what a Capacitive link kept crosses when it
   opens. "Name your inventions": Rename on an invention's sheet and in the
   Journal, up to 24 letters, saved with the run and the Journal entry (the
   name isn't part of its identity). Done.
6. **1.18.0, Wonders.** "Extraordinary inventions like artificial life,
   time manipulation, dream architecture, or intelligent ecosystems": four
   Wonders, each earned by how an invention is folded. Living Core (a Core
   made in a Circuit, beside a primed Catalyst), Clockwork of Time (parts
   joined by an Instant or Capacitive link), Dream Architecture (three folds
   deep), Thinking Ecosystem (a Triad's three parts, once one worked on what
   waited in another). A title and a mark, not a power. The Journal lists all
   four, found or not, with how to fold the rest. Done. First terms (any Core
   Circuit, any Triad) came in 44% and 91% of the ghost's runs, by accident;
   each now asks for the gift used on purpose, and the ghost finds one in
   about one run in ten.

7. **1.19.0, Springworks.** Theming "over the top and dramatic... animated
   springpunk vibes that feel realistic and weighty". The board as a
   working clockwork: a gear train behind it that ticks with a balance
   wheel and lurches on each beat, brass cogs on parts, mainspring barrels
   for sources, gauges with weighted needles for terminals, chains for
   links, jewels for tokens, a mainspring wound before each run, a press
   that slams and sparks on a fold, clockwork sounds, a daylight workshop
   (light) and iron by lamplight (dark). The default; Plain keeps the flat
   board. Done.

Online daily scores still need a server, which is the owner's call.

The campaign that follows is planned in [FOLD_CAMPAIGN.md](FOLD_CAMPAIGN.md).

8. **1.20.0, The Regulator.** The campaign's frame (the dial of Coilhaven,
   district maps, job cards, scenes, an assist) with the Prologue and Act I,
   Brasswick: 15 hand-made jobs and 45 stars, bringing Order Books, Riveted
   parts in Restorations, Market Stalls and Rhythm goals. Done.
9. **1.21.0, The Steamworks.** Act II: 11 jobs and 33 more stars, bringing
   Boilers (Steam that won't wait, Pressure that bursts), the Press and
   heavy Alloy, a Duel with Magda Furnace and the Great Furnace. Done.
10. **1.22.0, Lantern Row.** Act III: 11 jobs and 33 more stars on boards
   five wide, bringing the Lens Grinder and Fine work, Day and Night (Lamps
   and Skylights), Wear and Oil, a Duel of depth with Cassius Vane, the
   midpoint reveal and the Lighthouse at World's End. Done.
11. **1.23.0, The Undercroft.** Act IV: 11 jobs and 33 more stars, on two
   decks joined by Shafts, in fog that Lanterns light, with Mites that chew
   links and Sentries that turn them away, a Duel of shapes with Ines Lark,
   the twist (the Unwinder is Master Vance) and the Roots of the Regulator.
   Done.
12. **1.24.0, The Belltower.** Act V: 10 jobs (9 with boards, 27 more
   stars) on square boards five by five, bringing turns that chime a
   fourth beat, Moments and the Chronometer's Rewind, the Echo, a Duel of
   parts with Guildmaster Pell, a trial of every Wonder, The Choice (who
   keeps the key), and the Heartspring: 18 turns, the fifth Wonder, and one
   of three endings. The story is done; the Hours come after it. Done.
13. **1.25.0, the post-game.** Masterwork (one less Stability, its own
   engraved star for every job), the Hours (twelve jobs, one an hour,
   opened from the Heartspring, 36 more stars), twelve Curios for stars
   (six on the Great Machine, six board looks) and the Regulator style.
   Done.
14. **1.26.0, the Ledger.** Master Vance's twenty pages, four to an act,
   from the side jobs and from each Grand Work at three stars, read in the
   Journal. Done.
