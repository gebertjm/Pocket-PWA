// Fold: what the network is made of. Resources, the parts you can build,
// the board's sites and fixtures, and the eight turns of the prototype run.
// Pure data, read by sim.js (rules) and main.js (screen).

export const BEATS = 3; // an execution is three beats
// The Belltower (1.24.0, campaign only): a turn that chimes has a fourth.
export const CHIME_BEATS = 4;
export const PORTS = 4; // links per node, in and out together
export const SLOTS = 6; // processing nodes the network can hold (relays are free)
export const START = Object.freeze({ insight: 2, stability: 3 });

// Every resource is made of two primitives: charge (q) and matter (m). No
// part, and so no fold, can make more of either than went in.
export const RES = {
  charge: { name: "Charge", atoms: { q: 1, m: 0 } },
  matter: { name: "Matter", atoms: { q: 0, m: 1 } },
  cell: { name: "Cell", atoms: { q: 1, m: 1 } },
  signal: { name: "Signal", atoms: { q: 1, m: 1 } },
  // The third tier: a Cell and a Signal joined. Cores are volatile: they
  // only cross Insulated links.
  core: { name: "Core", atoms: { q: 2, m: 2 }, volatile: true },
  // The Steamworks (1.21.0, campaign only). Steam comes from a Boiler and
  // is fleeting: outside its Boiler it is lost at the end of any beat it
  // isn't used in. Alloy, pressed from two Matter and a Steam, is heavy:
  // only a Reinforced link carries it, one a beat.
  steam: { name: "Steam", atoms: { q: 1, m: 0 }, fleeting: true },
  alloy: { name: "Alloy", atoms: { q: 1, m: 2 }, heavy: true },
  // Lantern Row (1.22.0, campaign only). Oil, from an Oil source, oils the
  // first part it reaches: that part's Wear goes back to nothing.
  oil: { name: "Oil", atoms: { q: 0, m: 1 }, oil: true },
  // The Belltower (1.24.0, campaign only). A Moment, from an Escapement, is
  // borrowed time: banked in a Chronometer, it pays for a Rewind. It holds
  // no Charge or Matter, and no part works it.
  moment: { name: "Moment", atoms: { q: 0, m: 0 }, moment: true },
};
export const RES_IDS = Object.keys(RES);

// Parts you can build. `recipe` parts perform one operation a beat once
// their inputs are all there; `pass` parts move one token a beat unchanged.
export const KINDS = {
  binder: {
    name: "Binder", cost: 1, slot: true,
    recipe: { in: { charge: 1, matter: 1 }, out: { cell: 1 } },
    text: "Binds a Charge and a Matter into a Cell.",
  },
  tuner: {
    name: "Tuner", cost: 1, slot: true,
    recipe: { in: { cell: 1 }, out: { signal: 1 } },
    text: "Tunes a Cell into a Signal.",
  },
  splitter: {
    name: "Separator", cost: 1, slot: true,
    recipe: { in: { cell: 1 }, out: { charge: 1, matter: 1 } },
    text: "Splits a Cell back into a Charge and a Matter.",
  },
  synchronizer: {
    name: "Synchronizer", cost: 2, slot: true, sync: true, unlock: true,
    recipe: { in: { cell: 1, signal: 1 }, out: { core: 1 } },
    text: "Joins a Cell and a Signal into a Core, but only if they arrive in the same beat. Whatever is left at the end of a beat is lost. Next to a Catalyst that holds a Signal, it also fuses two Cells into a Core.",
  },
  catalyst: {
    name: "Catalyst", cost: 2, slot: true, catalyst: true, unlock: true,
    text: "Takes in one Signal and keeps it for good. While it holds one, the parts next to it work twice a beat, and their links carry two; a Synchronizer next to it can fuse two Cells into a Core.",
  },
  press: {
    name: "Press", plural: "Presses", cost: 2, slot: true, unlock: true,
    recipe: { in: { matter: 2, steam: 1 }, out: { alloy: 1 } },
    text: "Presses two Matter and a Steam into Alloy. Steam won't wait, so it has to arrive in the beat the Press works. Alloy is heavy: only a Reinforced link carries it, one a beat.",
  },
  reservoir: {
    name: "Reservoir", cost: 1, slot: true, pass: true, keep: 2,
    text: "Passes one token a beat. Up to 2 left inside at the end of a turn are kept for the next.",
  },
  relay: {
    name: "Relay", cost: 0, slot: false, pass: true, minor: true,
    text: "Passes one token a beat. Free to build, and building one isn't your turn's change.",
  },
  lens: {
    name: "Lens Grinder", cost: 2, slot: true, pass: true, grind: true, unlock: true,
    text: "Passes one token a beat, ground Fine. A Fine delivery counts twice toward a goal or an Order Book, and a Market Stall pays twice for it. It stays Fine through Relays, Reservoirs and other Lens Grinders, but a part that works it makes something plain, and nothing stays Fine overnight. It can't be folded: fine work is done by hand.",
  },
  // The Undercroft (1.23.0, campaign only). Neither takes links: a Lantern
  // lights the fog for two sites round, and a Sentry turns Mites away from
  // the sites next to it.
  lantern: {
    name: "Lantern", cost: 1, slot: true, still: true, light: 2, unlock: true,
    text: "Lights the fog two sites round, for good. It takes no links.",
  },
  sentry: {
    name: "Sentry", plural: "Sentries", cost: 1, slot: true, still: true, guard: true, unlock: true,
    text: "Mites won't come next to it: one heading that way stops where it is. It takes no links.",
  },
  // The Belltower (1.24.0, campaign only): a part with a memory of the turn
  // before.
  echo: {
    name: "Echo", plural: "Echoes", cost: 2, slot: true, pass: true, echo: true, unlock: true,
    text: "Passes one token a beat, and remembers it. Next turn, in the same beat, it sends a copy of what it passed, as well as whatever it passes then. Copies are plain, and an Echo can't be folded: echoes don't fold.",
  },
};
export const BUILDABLE = ["binder", "tuner", "splitter", "synchronizer", "catalyst", "press", "lens", "lantern", "sentry", "echo", "reservoir", "relay"];
// Parts and resources only a campaign job offers: never in seeded runs.
export const CAMPAIGN_UNLOCKS = ["press", "lens", "lantern", "sentry", "echo"];
// A Boiler's Pressure: Steam left in it at the end of a turn adds to it, a
// turn that draws it dry lets one off, and at BURST it bursts.
export const BURST = 6;
// Wear (1.22.0): in a job with Wear, a part that works wears one a work,
// and at WEAR it seizes until Oil reaches it. Relays and Reservoirs don't.
export const WEAR = 6;
// Mites (1.23.0): a Nest that has taken NEST_CLEAR Oil is cleared, and no
// more Mites come from it. A part a Mite walks over gains MITE_WEAR Wear.
export const NEST_CLEAR = 3;
export const MITE_WEAR = 2;
// Moments (1.24.0): a Chronometer holds MOMENT_MAX at most.
export const MOMENT_MAX = 3;


// Link upgrades. Besides its one change, a turn may upgrade one link; a
// link has at most one upgrade. Filters are free, as before.
export const UPGRADES = {
  reinforced: { name: "Reinforced", cost: 2, text: "Carries two tokens a beat." },
  twoway: { name: "Two-way", cost: 1, text: "Carries a token each way every beat, on one port at each end." },
  insulated: { name: "Insulated", cost: 1, text: "Carries Cores, which no other link will, and carries through a Storm." },
  capacitive: { name: "Capacitive", cost: 2, text: "Up to two tokens still waiting to cross it when the turn ends are kept, and cross first next turn." },
  instant: { name: "Instant", cost: 3, text: "Tokens cross at once, so the part at the far end can work on them in the same beat." },
};
export const UPGRADE_IDS = Object.keys(UPGRADES);
// The new parts and upgrades are unlocked turn by turn in a seeded run
// (its plan's `unlocks`). The tutorial unlocks none of them.
// Topology (1.11.0): effects that come from the shape of the network, the
// links between parts, never where the parts stand. Each is unlocked turn
// by turn in a seeded run, like the parts and upgrades.
export const TOPOLOGY = {
  triad: {
    name: "Triad", news: "Triads", goal: "make a Triad",
    text: "Three different parts that make things, each linked to the other two (either way round). Each can work on what waits inside any of the three.",
  },
  circuit: {
    name: "Circuit", news: "Circuits", goal: "close a Circuit",
    text: "Parts linked in a closed loop, so that each can reach the others and back, with two or more that make things (a Two-way link between two of them is the smallest). What's left inside the parts that make things at the end of a turn stays, up to two each.",
  },
  redundancy: {
    name: "Redundancy", news: "Redundancy", goal: "make a terminal Redundant",
    text: "A terminal that two deliveries reached by routes sharing no source and no part. A must-goal there that falls short costs no Stability.",
  },
  bridge: {
    name: "Bridge", news: "Bridges", goal: "make a Bridge",
    text: "A part that is the only join between two networks that would otherwise be separate, each with a source and a terminal of its own. Powered by both, it works twice a beat all turn, and its links carry two.",
  },
  nexus: {
    name: "Nexus", news: "the Nexus", goal: "make a Nexus",
    text: "A part whose work draws on a Charge source, a Matter source and a Cell source at once. From then on this turn it works twice a beat, and its links carry two.",
  },
};
export const TOPOLOGY_IDS = Object.keys(TOPOLOGY);

// Wonders (1.18.0): the design's "extraordinary inventions like artificial
// life, time manipulation, dream architecture, or intelligent ecosystems".
// An invention earns one by how it was folded; the Journal keeps the title.
export const WONDERS = {
  life: { name: "Living Core", goal: "fold a Living Core", mark: "❦", how: "Fold parts that make a Core while they form one Circuit, beside a Catalyst that holds a Signal.", text: "A loop that makes the heart of things, with a spark beside it: artificial life." },
  time: { name: "Clockwork of Time", goal: "fold a Clockwork of Time", mark: "⧗", how: "Fold parts joined by an Instant or Capacitive link.", text: "It bends the beat: what it makes arrives before, or after, its time." },
  dream: { name: "Dream Architecture", goal: "fold a Dream Architecture", mark: "◈", how: "Fold an invention three folds deep.", text: "Rooms inside rooms inside rooms." },
  ecosystem: { name: "Thinking Ecosystem", goal: "fold a Thinking Ecosystem", mark: "✿", how: "Fold the three parts of a Triad together, once one has worked on what waited in another.", text: "Three that share what they hold, now one mind." },
  // The fifth (1.24.0): only the campaign makes it, and the Journal keeps it.
  heart: { name: "Heartspring", goal: "fold the Heartspring", mark: "◎", campaign: true, how: "Fold an invention that holds all four Wonders at once: in itself, or in the inventions folded into it.", text: "A spring that keeps time without taking it." },
};
export const WONDER_IDS = Object.keys(WONDERS);
export const UNLOCKABLE = ["synchronizer", "catalyst", ...UPGRADE_IDS, ...TOPOLOGY_IDS];

// The board: four rows of four sites, every other row set half a step in.
// A campaign job may be wider or deeper (`plan.board`, 1.22.0), up to
// MAX_COLS by MAX_ROWS; ALL_SITES holds every site any board can have, and
// SITES the standard four by four, in the order it always had.
export const COLS = 4;
export const ROWS = 4;
export const MAX_COLS = 5;
export const MAX_ROWS = 5;
export const ALL_SITES = [];
for (let r = 0; r < MAX_ROWS; r++) {
  for (let c = 0; c < MAX_COLS; c++) ALL_SITES.push({ id: `s${r}${c}`, r, c, x: c + (r % 2 ? 0.5 : 0), y: r * 0.9 });
}
// The lower deck (1.23.0): a job with `plan.decks` has a second board under
// the first, the same shape, its sites `u` for under. Only Shafts join them.
for (let r = 0; r < MAX_ROWS; r++) {
  for (let c = 0; c < MAX_COLS; c++) ALL_SITES.push({ id: `u${r}${c}`, r, c, x: c + (r % 2 ? 0.5 : 0), y: r * 0.9, deck: 1 });
}
export const SITES = ALL_SITES.filter((s) => !s.deck && s.r < ROWS && s.c < COLS);
export const SITE = Object.fromEntries(ALL_SITES.map((s) => [s.id, s]));

// Fixtures: sources and terminals, placed in advance. Each arrives on turn
// `from`; until then its site is reserved (and shown on the forecast).
export const FEATURES = [
  { id: "spark", kind: "source", res: "charge", site: "s01", from: 1, name: "Spark" },
  { id: "quarry", kind: "source", res: "matter", site: "s02", from: 1, name: "Quarry" },
  { id: "clinic", kind: "terminal", accepts: ["cell"], site: "s31", from: 1, name: "Clinic" },
  { id: "beacon", kind: "terminal", accepts: ["signal"], site: "s33", from: 2, name: "Beacon" },
  { id: "spring", kind: "source", res: "cell", site: "s00", from: 5, name: "Spring" },
  { id: "forge", kind: "terminal", accepts: ["charge"], site: "s30", from: 5, name: "Forge" },
];
export const FEATURE = Object.fromEntries(FEATURES.map((f) => [f.id, f]));
export const FEATURE_AT = Object.fromEntries(FEATURES.map((f) => [f.site, f]));

// The run. `supply` is what each source releases this turn; a goal asks for
// `n` of `res` at terminal `at` by the end of beat `by`. Missing a goal that
// `must` be met costs a point of Stability; met goals pay `reward` Insight.
export const TURNS = [
  {
    name: "First Cell",
    guide: "turn",
    text: "The Clinic needs a Cell. Build a Binder, link the Spark and the Quarry into it, and link it on to the Clinic.",
    supply: { spark: 1, quarry: 1 },
    goals: [{ at: "clinic", res: "cell", n: 1, by: 3, must: true, reward: 1 }],
  },
  {
    name: "A Signal",
    guide: "links",
    text: "The Beacon wants a Signal. A node with two ways out sends its outputs down them in turn: choose which goes first.",
    supply: { spark: 2, quarry: 2 },
    goals: [
      { at: "beacon", res: "signal", n: 1, by: 3, must: true, reward: 1 },
      { at: "clinic", res: "cell", n: 1, by: 3, must: false, reward: 1 },
    ],
  },
  {
    name: "Two Signals",
    guide: "folding",
    text: "Two Signals by the end of the turn. Three beats aren't enough for a Binder and a Tuner to make two. Fold what worked into one part.",
    supply: { spark: 2, quarry: 2 },
    goals: [
      { at: "beacon", res: "signal", n: 2, by: 3, must: true, reward: 2 },
      { at: "clinic", res: "cell", n: 1, by: 3, must: false, reward: 1 },
    ],
  },
  {
    name: "Separate Ways",
    guide: "folding",
    text: "A folded part does one thing. The Clinic still needs a Cell.",
    supply: { spark: 3, quarry: 3 },
    goals: [
      { at: "beacon", res: "signal", n: 2, by: 3, must: true, reward: 1 },
      { at: "clinic", res: "cell", n: 1, by: 3, must: true, reward: 1 },
    ],
  },
  {
    name: "The Spring",
    guide: "parts",
    text: "The Spark is dry this turn. A Spring of Cells rises, and the Forge wants Charge.",
    supply: { spark: 0, quarry: 2, spring: 3 },
    goals: [
      { at: "forge", res: "charge", n: 2, by: 3, must: true, reward: 1 },
      { at: "clinic", res: "cell", n: 1, by: 3, must: false, reward: 1 },
    ],
  },
  {
    name: "All at Once",
    text: "Three terminals, each by the end of beat 2.",
    supply: { spark: 2, quarry: 2, spring: 1 },
    goals: [
      { at: "beacon", res: "signal", n: 1, by: 2, must: true, reward: 1 },
      { at: "clinic", res: "cell", n: 1, by: 2, must: true, reward: 1 },
      { at: "forge", res: "charge", n: 1, by: 2, must: true, reward: 1 },
    ],
  },
  {
    name: "Three Signals",
    guide: "links",
    text: "Three Signals. Every link carries one token a beat.",
    supply: { spark: 3, quarry: 3, spring: 1 },
    goals: [
      { at: "beacon", res: "signal", n: 3, by: 3, must: true, reward: 2 },
      { at: "forge", res: "charge", n: 1, by: 3, must: false, reward: 1 },
    ],
  },
  {
    name: "The Lighthouse",
    grand: true,
    text: "The Grand Work: five Signals to the Beacon, with the Clinic and the Forge served too.",
    supply: { spark: 4, quarry: 4, spring: 3 },
    goals: [
      { at: "beacon", res: "signal", n: 5, by: 3, must: true, reward: 3 },
      { at: "clinic", res: "cell", n: 1, by: 3, must: true, reward: 1 },
      { at: "forge", res: "charge", n: 1, by: 3, must: true, reward: 1 },
    ],
  },
];

// Inventions are named for what they make.
export const INVENTION_NAMES = {
  signal: "Signal Loom",
  cell: "Cell Press",
  charge: "Charge Still",
  matter: "Matter Sieve",
  core: "Core Crucible",
  alloy: "Alloy Forge",
  steam: "Steam Still",
  oil: "Oil Press",
  moment: "Moment Glass",
};

// A run's plan: its fixtures and its turns. The tutorial is the eight turns
// above; seeded runs are made by gen.js.
export const TUTORIAL = { kind: "tutorial", seed: 0, features: FEATURES, turns: TURNS };
export const MAX_TURNS = 20;

// Events change one turn, and are known two turns ahead. Most are written
// into the turn's supply or goals when the run is made; windfall and
// respite act as the turn begins.
export const BOOM_REWARD = 4;
export const EVENTS = {
  drought: { name: "Drought", text: (f) => `The ${f} is dry this turn.` },
  surge: { name: "Surge", text: (f) => `The ${f} surges: two more this turn.` },
  rush: { name: "Rush", text: (f) => `The ${f} needs it early.` },
  windfall: { name: "Windfall", text: () => "Two Insight as the turn begins." },
  respite: { name: "Respite", text: () => "A point of Stability back as the turn begins." },
  lull: { name: "Lull", text: () => "Nothing must be met this turn, and every goal pays one more." },
  // 1.13.0: the design's "a connection becomes temporarily unusable",
  // "protects resources from environmental interference" and "a
  // previously unimportant product becomes highly valuable".
  fault: { name: "Fault", text: () => "One site fails this turn (marked on the board): a part there does nothing, and links to it carry nothing. Move it, or go round." },
  storm: { name: "Storm", text: (f) => `A storm over the ${f}: of its links, only Insulated ones carry anything this turn.` },
  boom: { name: "Boom", text: (f, res) => `${res ? `${RES[res].name} is` : "Something is"} wanted at the ${f}: all of it pays ◆${BOOM_REWARD}.` },
};
