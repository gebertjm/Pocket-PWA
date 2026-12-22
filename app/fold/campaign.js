// Fold's campaign, "The Regulator" (1.20.0): the Prologue and Act I,
// Brasswick. docs/FOLD_CAMPAIGN.md has the whole tale; this is the part that
// plays. Each job is a hand-made plan for the same engine as a run (sim.js),
// with a letter, a scene before and after, and its stars. Every job has a
// winning replay and a three-star replay in
// tests/unit/fold-campaign-solutions.js, so none of them can be made
// impossible by a change to the rules.

import { topology } from "./sim.js";

// Who writes the letters and speaks in the scenes. Pronouns are given in the
// plan; the game names people, it doesn't need pronouns for them.
export const CAST = {
  vance: { name: "Master Odile Vance", short: "Vance", role: "Clockmaster of Coilhaven, and your master" },
  tamsin: { name: "Tamsin Rook", short: "Tamsin", role: "Vance's other apprentice, quick and careless" },
  ash: { name: "Professor Halloran Ash", short: "Ash", role: "Keeper of the Ledger at the Guild" },
  pike: { name: "Wendell Pike", short: "Pike", role: "Brasswick's Minimalist: never one part too many" },
  lamplighter: { name: "Old Merrow", short: "Merrow", role: "The lamplighter of Brasswick" },
  cobbler: { name: "Hesk the Cobbler", short: "Hesk", role: "Mends shoes, and once, a clock" },
  baker: { name: "Dorrit Mains", short: "Dorrit", role: "Bakes for the whole of Brasswick" },
  fish: { name: "Saltmarsh Ada", short: "Ada", role: "Sells fish, and the ice to keep them" },
  ringer: { name: "Brother Coil", short: "Coil", role: "Rings the bell in Brasswick's square" },
  pawn: { name: "Silas Wren", short: "Wren", role: "The pawnbroker on Tallow Lane" },
  // Act II, the Steamworks (1.21.0).
  magda: { name: "Magda Furnace", short: "Magda", role: "Chair of the Steamworks: output above all" },
  hob: { name: "Hob Danner", short: "Hob", role: "Shift foreman at the Steamworks" },
  lettie: { name: "Lettie Crane", short: "Lettie", role: "A stoker, and the strike's loudest voice" },
  brann: { name: "Brannagh Toll", short: "Brann", role: "Runs the Press floor" },
  freight: { name: "Ezra Hale", short: "Ezra", role: "Master of the night freight" },
  tram: { name: "Conductor Pim", short: "Pim", role: "Runs the tram that crosses the Steamworks" },
  vox: { name: "Madame Vox", short: "Vox", role: "Plays the calliope at the Steamworks gate" },
};

// The kinds of job, and the mark each has on the map.
export const TYPES = {
  commission: { name: "Commission", mark: "⚙" },
  restoration: { name: "Restoration", mark: "⚒" },
  duel: { name: "Duel", mark: "⚔" },
  trial: { name: "Trial", mark: "⧖" },
  grand: { name: "Grand Work", mark: "⛭" },
};

// ---------- Building blocks ----------

const src = (id, res, site, name, from = 1) => ({ id, kind: "source", res, site, from, name });
const boiler = (id, site, name = "Boiler", from = 1) => ({ ...src(id, "steam", site, name, from), boiler: true });
const term = (id, res, site, name, from = 1) => ({ id, kind: "terminal", accepts: [res], site, from, name });
const stall = (id, res, site, name, prices = [2, 1, 0]) => ({ ...term(id, res, site, name), stall: prices });
const goal = (at, res, n, { by = 3, must = true, reward = 1 } = {}) => ({ at, res, n, by, must, reward });
const opt = (at, res, n, extra = {}) => goal(at, res, n, { must: false, ...extra });
const rhythm = (at, res, beats, { must = true, reward = 2 } = {}) => ({ at, res, rhythm: beats, n: 1, by: 3, must, reward });
const turn = (name, text, supply, goals, extra = {}) => ({ name, text, supply, goals, ...extra });

// The Duel's rival: the most parts Wendell Pike had built at once when he
// finished the job. His own replay (tests/unit/fold-campaign-solutions.js)
// is played by a test, which checks the number. He folds nothing he hasn't
// seen work twice.
export const PIKE = { job: "a5", parts: 3 };
// Magda Furnace, the Industrialist: everything she delivered in the Duel of
// Act II, by her own replay, which a test plays to check the number.
export const MAGDA = { job: "b6", delivered: 41 };

// Stars: the first is for finishing the job; the other two each have a
// test on the job's last state, and the words the job card shows.
const won = (st) => st.phase === "won";
const parts = (st) => Object.values(st.nodes).filter((n) => n.kind !== "relay").length;
const allMet = (st) => st.log.every((e) => e.met.every(Boolean));
const star = (text, test) => ({ text, test });
const S = {
  noRelays: star("No Relays", (st) => st.stats.relays === 0),
  allGoals: star("Every goal met, the optional ones too", allMet),
  allBooked: star("Every goal met and every order book filled", (st) => allMet(st) && (st.plan.books || []).every((b) => st.stats.books[b.id])),
  peak: (n) => star(`${n} part${n > 1 ? "s" : ""} at most`, (st) => st.stats.peak <= n),
  left: (n) => star(`◆${n} or more left at the end`, (st) => st.insight >= n),
  clean: star("No token turned away or lost", (st) => st.stats.rejected === 0 && st.stats.lost === 0),
  full: (n) => star(`Stability ${n} at the end`, (st) => st.stability >= n),
  changes: (n) => star(`${n} change${n > 1 ? "s" : ""} at most`, (st) => (st.changes || 0) <= n),
  noNewLinks: star("No new links", (st) => st.stats.linksAdded === 0),
  sold: (n) => star(`◆${n} earned at the stalls`, (st) => st.stats.sold >= n),
  everyStall: star("Sell at every stall", (st) => st.stats.stalls.length === st.plan.features.filter((f) => f.stall).length),
  bookBy: (id, t) => star(`The order book filled by turn ${t}`, (st) => (st.stats.books[id] || 99) <= t),
  rhythms: star("Every rhythm kept", (st) => st.stats.rhythmMissed === 0),
  noOvertime: star("No Overtime", (st) => (st.overtimes || 0) === 0),
  moves: (n) => star(`${n} moves at most`, (st) => st.stats.moves <= n),
  wonder: star("Fold a Wonder", (st) => st.inventions.some((i) => i.wonders?.length)),
  reservoirs: (n) => star(`${n} Reservoir at most`, (st) => Object.values(st.nodes).filter((x) => x.kind === "reservoir").length <= n),
  beat: star(`Fewer parts than Pike's ${PIKE.parts}`, (st) => st.stats.peak < PIKE.parts),
  beatClean: star("Fewer parts than Pike, and Stability 3 at the end", (st) => st.stats.peak < PIKE.parts && st.stability >= 3),
  // The Steamworks (1.21.0).
  noSteamLost: star("No Steam lost, and nothing turned away", (st) => st.stats.steamLost === 0 && st.stats.rejected === 0),
  noPressure: star("Never any Pressure", (st) => st.stats.pressurePeak === 0),
  pressure: (n) => star(`Pressure never past ${n}`, (st) => st.stats.pressurePeak <= n),
  noBurst: star("No burst, ever", (st) => st.stats.bursts === 0),
  ups: (up, name, n) => star(`${n} ${name} link${n > 1 ? "s" : ""} at most`, (st) => st.links.filter((l) => l.up === up).length <= n),
  overtimes: (n) => star(`Overtime ${n === 1 ? "once" : `${n} times`} at most`, (st) => (st.overtimes || 0) <= n),
  delivered: (n, text) => star(text, (st) => st.stats.delivered >= n),
  circuit: star("Finish with a Circuit", (st) => topology(st).circuits.length > 0),
  outdo: (more) => star(`${more} more delivered than Magda's ${MAGDA.delivered}`, (st) => st.stats.delivered >= MAGDA.delivered + more),
  timeWonder: star("Fold the Clockwork of Time", (st) => st.inventions.some((i) => i.wonders?.includes("time"))),
};

// ---------- The jobs ----------

export const JOBS = [
  // ===== Prologue: Vance's workshop =====
  {
    id: "p1", act: "prologue", type: "commission", main: true, client: "vance",
    name: "Sweeping Up",
    letter: "Before you touch a clock of mine, show me you can make a Cell. The Clinic downstairs is always short. Spark, Quarry, one Binder between them. Don't make it clever.",
    before: [["vance", "The shop's yours tonight. Don't burn it down."], ["tamsin", "Tamsin. The other apprentice. I'll be watching you sweep."]],
    after: [["vance", "Cells, on time. Good. Tomorrow, the second hand."]],
    plan: {
      safe: true,
      features: [src("spark", "charge", "s01", "Spark"), src("quarry", "matter", "s02", "Quarry"), term("clinic", "cell", "s31", "Clinic")],
      turns: [
        turn("Sweep", "A Cell for the Clinic: build a Binder, link the Spark and the Quarry into it, and link it on.", { spark: 1, quarry: 1 }, [goal("clinic", "cell", 1)]),
        turn("Two", "Two Cells. The Binder makes one a beat, once it has both halves.", { spark: 2, quarry: 2 }, [goal("clinic", "cell", 2)]),
        turn("Quickly", "Two again, and one of them by the end of beat 2 if you can.", { spark: 2, quarry: 2 }, [goal("clinic", "cell", 2), opt("clinic", "cell", 1, { by: 2 })]),
      ],
    },
    stars: [S.noRelays, S.allGoals],
  },
  {
    id: "p2", act: "prologue", type: "commission", main: true, client: "vance", needs: ["p1"],
    name: "The Second Hand",
    letter: "The Beacon in the yard keeps the second hand honest, and it eats Signals. A Tuner makes one from a Cell. Feed it first, or it'll be too late.",
    before: [["tamsin", "A Tuner's slow. Send it the first Cell, not the second."]],
    after: [["vance", "Two parts, two jobs. Most of Coilhaven never learns that much."]],
    plan: {
      safe: true,
      features: [src("spark", "charge", "s01", "Spark"), src("quarry", "matter", "s02", "Quarry"), term("clinic", "cell", "s30", "Clinic"), term("beacon", "signal", "s33", "Beacon")],
      turns: [
        turn("Cells first", "The Clinic first: a Binder, as before.", { spark: 1, quarry: 1 }, [goal("clinic", "cell", 1)]),
        turn("A Signal", "A Tuner turns a Cell into a Signal. Link the Binder to it, and choose which link goes first.", { spark: 2, quarry: 2 }, [goal("beacon", "signal", 1), opt("clinic", "cell", 1)]),
        turn("Both", "A Signal and a Cell, from the one Binder.", { spark: 2, quarry: 2 }, [goal("beacon", "signal", 1), goal("clinic", "cell", 1)]),
      ],
    },
    stars: [S.peak(2), S.allGoals],
  },
  {
    id: "p3", act: "prologue", type: "commission", main: true, client: "vance", needs: ["p2"],
    name: "A Note in the Drawer",
    letter: "I've left a note in the drawer of my bench. Read it, then fold. — V.",
    before: [["vance", "Parts that work together can be made one. That's folding. That's the whole of the craft."], ["tamsin", "She's never shown me that."]],
    after: [["vance", "Keep what you fold. You'll need every one of them before this is over."], ["tamsin", "Before what's over?"]],
    plan: {
      safe: true,
      features: [src("spark", "charge", "s01", "Spark"), src("quarry", "matter", "s02", "Quarry"), term("clinic", "cell", "s30", "Clinic"), term("beacon", "signal", "s32", "Beacon")],
      turns: [
        turn("The bench", "A Cell for the Clinic.", { spark: 1, quarry: 1 }, [goal("clinic", "cell", 1)]),
        turn("The Tuner", "A Signal for the Beacon. Send the Tuner the first Cell.", { spark: 2, quarry: 2 }, [goal("beacon", "signal", 1), opt("clinic", "cell", 1)]),
        turn("The note", "Two Signals. A Binder and a Tuner can't make two in three beats; fold the two that worked into one part.", { spark: 2, quarry: 2 }, [goal("beacon", "signal", 2, { reward: 2 })]),
        turn("And a Cell", "Two Signals, and a Cell. A folded part does one thing.", { spark: 3, quarry: 3 }, [goal("beacon", "signal", 2), goal("clinic", "cell", 1)]),
      ],
    },
    stars: [S.left(2), S.clean],
  },
  {
    id: "p4", act: "prologue", type: "commission", main: true, client: "vance", needs: ["p3"],
    name: "The Knock at the Door",
    letter: "Someone's coming to the shop tonight. Have the Forge lit and the Kiln fed before they knock. The Spring gives Cells; a Separator splits them. Filter the links, or the halves go astray.",
    before: [["vance", "When the knock comes, let me answer it."]],
    after: [["ash", "Master Vance. The Guild needs you. The Great Regulator has stopped."], ["vance", "Then the whole city is running down."], ["vance", "Pack your tools. You're coming to Brasswick."]],
    plan: {
      safe: true,
      features: [src("spring", "cell", "s00", "Spring"), term("forge", "charge", "s30", "Forge"), term("kiln", "matter", "s33", "Kiln"), term("clinic", "cell", "s03", "Clinic", 4)],
      turns: [
        turn("The Forge", "Charge for the Forge. A Separator splits a Cell into a Charge and a Matter; filter its link so only Charge goes.", { spring: 1 }, [goal("forge", "charge", 1)]),
        turn("The Kiln", "Matter for the Kiln as well: a second link from the Separator, filtered for Matter.", { spring: 2 }, [goal("forge", "charge", 1), goal("kiln", "matter", 1)]),
        turn("Both, twice", "Two of each.", { spring: 2 }, [goal("forge", "charge", 2), goal("kiln", "matter", 2)]),
        turn("The knock", "The Clinic opens upstairs. A Cell for it, straight from the Spring.", { spring: 3 }, [goal("forge", "charge", 2), goal("kiln", "matter", 2), goal("clinic", "cell", 1)]),
      ],
    },
    stars: [S.clean, S.allGoals],
  },

  // ===== Act I: Brasswick =====
  {
    id: "a1", act: "brasswick", type: "commission", main: true, client: "lamplighter", needs: ["p4"],
    name: "The Lamplighter's Errand",
    letter: "Eight Signals for my lamps before the fifth night is out, and I don't mind which lamp gets them, so long as Brasswick isn't dark. — Merrow",
    before: [["ash", "Brasswick's springs are winding down with the rest. Its people need help first."], ["lamplighter", "Eight, now. Not seven."]],
    after: [["lamplighter", "Every lamp lit. You'll do."]],
    plan: {
      insight: 3,
      features: [src("spark", "charge", "s01", "Spark"), src("quarry", "matter", "s02", "Quarry"), term("north", "signal", "s30", "North Lamp"), term("south", "signal", "s33", "South Lamp"), term("clinic", "cell", "s20", "Clinic")],
      books: [{ id: "lamps", name: "Lamp oil", res: "signal", n: 8, from: 1, until: 5, must: true, reward: 4 }],
      turns: [
        turn("Dusk", "The order book: eight Signals, at either lamp, by the end of turn 5. A Cell for the Clinic first.", { spark: 2, quarry: 2 }, [goal("clinic", "cell", 1)]),
        turn("First lamp", "Signals count toward the book whichever lamp they reach.", { spark: 2, quarry: 2 }, [opt("north", "signal", 1)]),
        turn("Night", "Fold what works: it makes Signals twice as fast.", { spark: 3, quarry: 3 }, [opt("north", "signal", 2)]),
        turn("Deep night", "An invention you've folded can be built again, for ◆1.", { spark: 3, quarry: 3 }, [opt("south", "signal", 1)]),
        turn("Last night", "The book closes at the end of this turn. The Clinic wants a Cell too.", { spark: 4, quarry: 4 }, [goal("clinic", "cell", 1), opt("south", "signal", 1)]),
      ],
    },
    stars: [S.clean, S.left(7)],
  },
  {
    id: "a2", act: "brasswick", type: "restoration", main: true, client: "cobbler", needs: ["a1"],
    name: "The Cobbler's Clock",
    letter: "My clock's been wrong since my nephew 'fixed' it. It's all riveted in, I daren't touch it. Three changes and no more, mind: it's an old clock. — Hesk",
    before: [["cobbler", "The rivets stay. My father put them in."], ["tamsin", "Restorations. You don't build; you mend. Every change counts, all job long."]],
    after: [["cobbler", "Ticking right for the first time in a year."]],
    plan: {
      budget: 3, insight: 2,
      features: [src("spark", "charge", "s01", "Spark"), src("quarry", "matter", "s02", "Quarry"), term("bench", "cell", "s30", "Cobbler's Bench"), term("face", "signal", "s33", "Clock Face")],
      prebuilt: {
        nodes: { s11: { kind: "binder", riveted: true }, s22: { kind: "tuner", riveted: true } },
        links: [
          { from: "s22", to: "s11" },
          { from: "s01", to: "s11", riveted: true },
          { from: "s02", to: "s11", riveted: true },
          { from: "s11", to: "s30", riveted: true },
          { from: "s22", to: "s33", riveted: true },
        ],
      },
      turns: [
        turn("Wrong", "The Clock Face wants a Signal and the Bench a Cell. Something in the clock is the wrong way round.", { spark: 2, quarry: 2 }, [goal("face", "signal", 1), goal("bench", "cell", 1)]),
        turn("Tick", "The same again.", { spark: 2, quarry: 2 }, [goal("face", "signal", 1), goal("bench", "cell", 1)]),
        turn("Tock", "The same again.", { spark: 2, quarry: 2 }, [goal("face", "signal", 1), goal("bench", "cell", 1)]),
        turn("On the hour", "And once more, on the hour.", { spark: 2, quarry: 2 }, [goal("face", "signal", 1), goal("bench", "cell", 1, { reward: 2 })]),
      ],
    },
    stars: [S.full(3), S.changes(1)],
  },
  {
    id: "a3", act: "brasswick", type: "commission", main: true, client: "ash", needs: ["a2"],
    name: "Market Day",
    letter: "The Guild can't pay you, but Brasswick's market can. Sell at the stalls: the first sale of the day pays ◆2, the second ◆1, and after that they only take. They reset every morning. — H. Ash",
    before: [["ash", "Insight buys parts. The stalls buy what you make."]],
    after: [["ash", "You've a head for trade. Vance never did."]],
    plan: {
      insight: 2,
      features: [src("spark", "charge", "s01", "Spark"), src("quarry", "matter", "s02", "Quarry"), stall("coal", "charge", "s20", "Coal Stall"), stall("cells", "cell", "s30", "Cell Stall"), stall("wire", "signal", "s33", "Wireman's Stall")],
      turns: [
        turn("Morning market", "Every stall pays ◆2 for the first token it takes today, ◆1 for the second, and nothing after.", { spark: 3, quarry: 2 }, [goal("cells", "cell", 1)]),
        turn("Busy", "Charge sells straight from the Spark.", { spark: 3, quarry: 2 }, [goal("cells", "cell", 1)]),
        turn("Noon", "The Wireman pays for Signals.", { spark: 3, quarry: 3 }, [goal("cells", "cell", 1)]),
        turn("Afternoon", "Sell what you can.", { spark: 3, quarry: 3 }, [goal("wire", "signal", 1)]),
        turn("Closing", "The last sales of the day.", { spark: 3, quarry: 3 }, [goal("wire", "signal", 1), goal("cells", "cell", 1)]),
      ],
    },
    stars: [S.everyStall, S.sold(32)],
  },
  {
    id: "a4a", act: "brasswick", type: "commission", main: true, client: "fish", needs: ["a3"], branch: "a4",
    name: "The Fishmonger's Ice",
    letter: "Ice for the fish, Matter for the icehouse, and nothing wasted: I can't abide waste. — Ada",
    before: [["fish", "Every Charge on my floor is a Charge you didn't need."]],
    after: [["fish", "Not a drop wasted. You'd make a fishmonger."]],
    plan: {
      insight: 3,
      features: [src("spring", "cell", "s00", "Spring"), src("quarry", "matter", "s03", "Quarry"), term("ice", "matter", "s30", "Icehouse"), term("brine", "charge", "s33", "Brine Pump"), term("stall", "cell", "s31", "Fish Stall")],
      turns: [
        turn("Ice", "Matter for the Icehouse, straight from the Quarry or split from a Cell.", { spring: 1, quarry: 1 }, [goal("ice", "matter", 1)]),
        turn("Brine", "The Brine Pump wants Charge. Split Cells and filter the halves.", { spring: 2, quarry: 1 }, [goal("ice", "matter", 1), goal("brine", "charge", 1)]),
        turn("Busy", "Two of each.", { spring: 2, quarry: 1 }, [goal("ice", "matter", 2), goal("brine", "charge", 2)]),
        turn("The stall", "Two Cells for the Fish Stall too, straight from the Spring. A source sends down every link each beat, in the order you set.", { spring: 4, quarry: 1 }, [goal("ice", "matter", 3), goal("brine", "charge", 2), goal("stall", "cell", 2)]),
        turn("Closing", "And once more.", { spring: 4, quarry: 1 }, [goal("ice", "matter", 3), goal("brine", "charge", 2), goal("stall", "cell", 2, { reward: 2 })]),
      ],
    },
    stars: [S.noRelays, S.clean],
  },
  {
    id: "a4b", act: "brasswick", type: "commission", main: true, client: "baker", needs: ["a3"], branch: "a4",
    name: "The Baker's Ovens",
    letter: "The Spark only runs in the mornings now. My ovens need Cells every turn, sunrise or not. — Dorrit",
    before: [["baker", "I heard you can keep a morning in a jar."], ["tamsin", "A Reservoir keeps two tokens overnight."]],
    after: [["baker", "Bread, in the dark. Take a loaf."]],
    plan: {
      insight: 3,
      features: [src("spark", "charge", "s01", "Spark"), src("quarry", "matter", "s02", "Quarry"), term("ovens", "cell", "s31", "Ovens")],
      unlocks: {},
      turns: [
        turn("First bake", "Cells for the Ovens.", { spark: 3, quarry: 3 }, [goal("ovens", "cell", 1)]),
        turn("Plenty", "More than enough today. A Reservoir keeps up to 2 tokens for tomorrow.", { spark: 3, quarry: 3 }, [goal("ovens", "cell", 1)]),
        turn("Dry", "The Spark is dry. What did you keep?", { spark: 0, quarry: 1 }, [goal("ovens", "cell", 1)]),
        turn("Plenty", "Plenty again: keep some.", { spark: 3, quarry: 3 }, [goal("ovens", "cell", 2)]),
        turn("Dark", "Nothing from either. Bake from what you kept.", { spark: 0, quarry: 0 }, [goal("ovens", "cell", 1, { reward: 2 })]),
      ],
    },
    stars: [S.reservoirs(1), S.allGoals],
  },
  {
    id: "a5", act: "brasswick", type: "duel", main: true, client: "pike", needs: ["a4a", "a4b"],
    name: "Wendell Pike",
    letter: "I'm told the Clockmaster's apprentice builds wide. I build narrow. Same job, same market, and we'll count the parts. — W. Pike",
    before: [["pike", "Every part's a debt. I pay none I needn't."], ["tamsin", "He used three. Use fewer. And he doesn't fold until he's sure."]],
    after: [["pike", "Hm. Fewer than me. I'll remember you."]],
    plan: {
      insight: 3,
      features: [src("spark", "charge", "s01", "Spark"), src("quarry", "matter", "s02", "Quarry"), term("clinic", "cell", "s30", "Clinic"), term("beacon", "signal", "s33", "Beacon")],
      turns: [
        turn("Opening", "A Cell for the Clinic. Pike's watching.", { spark: 2, quarry: 2 }, [goal("clinic", "cell", 1)]),
        turn("Signal", "A Signal for the Beacon.", { spark: 2, quarry: 2 }, [goal("beacon", "signal", 1), opt("clinic", "cell", 1)]),
        turn("Two Signals", "Two Signals now. The Clinic can wait a turn.", { spark: 3, quarry: 3 }, [goal("beacon", "signal", 2), opt("clinic", "cell", 1)]),
        turn("More", "Two Signals and two Cells.", { spark: 4, quarry: 4 }, [goal("beacon", "signal", 2), goal("clinic", "cell", 2)]),
        turn("Last count", "The same, and he's counting.", { spark: 4, quarry: 4 }, [goal("beacon", "signal", 2), goal("clinic", "cell", 2, { reward: 2 })]),
      ],
    },
    stars: [S.beat, S.beatClean],
  },
  {
    id: "a6", act: "brasswick", type: "commission", main: true, client: "ringer", needs: ["a5"],
    name: "The Bell That Rang Thirteen",
    letter: "The bell rang thirteen last night. It must ring on the beats I set, no more and no less, or the square thinks the world is ending. — Brother Coil",
    before: [["ringer", "Too early is as bad as too late. An extra stroke is worst."], ["tamsin", "A link can wait for beat 2 or 3 before it carries anything."]],
    after: [["ringer", "Twelve, and twelve only. Bless you."]],
    plan: {
      insight: 3,
      features: [src("spark", "charge", "s01", "Spark"), src("quarry", "matter", "s02", "Quarry"), term("bell", "charge", "s30", "Bell"), term("chime", "cell", "s33", "Chime")],
      unlocks: {},
      turns: [
        turn("Strike", "The Bell takes Charge: one on beat 1 and one on beat 3, and none on beat 2.", { spark: 2, quarry: 1 }, [rhythm("bell", "charge", [1, 0, 1])]),
        turn("Chime", "The Chime wants a single Cell, on beat 3 only.", { spark: 3, quarry: 1 }, [rhythm("bell", "charge", [1, 0, 1]), rhythm("chime", "cell", [0, 0, 1])]),
        turn("Peal", "Two strokes in a row, then quiet.", { spark: 3, quarry: 1 }, [rhythm("bell", "charge", [1, 1, 0]), rhythm("chime", "cell", [0, 0, 1])]),
        turn("Thirteen", "Every beat, once each. Mind what the waiting links carry.", { spark: 4, quarry: 2 }, [rhythm("bell", "charge", [1, 1, 1]), rhythm("chime", "cell", [0, 1, 0])]),
        turn("Vespers", "Back to the first.", { spark: 3, quarry: 2 }, [rhythm("bell", "charge", [1, 0, 1]), rhythm("chime", "cell", [0, 0, 1])]),
      ],
    },
    stars: [S.noRelays, S.rhythms],
  },
  {
    id: "a7", act: "brasswick", type: "trial", main: false, client: "ash", needs: ["a6"],
    name: "The Narrow Way",
    letter: "A Guild trial, if you want one: the board as it is, and no growing wider. It isn't needed. It is noticed. — H. Ash",
    before: [["ash", "The Guild judges with its eyes, not its heart."]],
    after: [["ash", "Noticed. I'll write it in the Ledger."]],
    plan: {
      insight: 4, noExpand: true,
      features: [src("spark", "charge", "s01", "Spark"), src("quarry", "matter", "s02", "Quarry"), src("spring", "cell", "s20", "Spring", 3), term("clinic", "cell", "s30", "Clinic"), term("beacon", "signal", "s33", "Beacon"), term("forge", "charge", "s03", "Forge", 2)],
      turns: [
        turn("Begin", "A Cell for the Clinic.", { spark: 2, quarry: 2 }, [goal("clinic", "cell", 1), opt("beacon", "signal", 1)]),
        turn("Forge", "A Signal, and Charge for the Forge.", { spark: 3, quarry: 2 }, [goal("beacon", "signal", 1), goal("forge", "charge", 1)]),
        turn("Spring", "Two Signals. A Spring of Cells rises in the corner.", { spark: 3, quarry: 3, spring: 2 }, [goal("beacon", "signal", 2), goal("forge", "charge", 1)]),
        turn("All three", "All three terminals.", { spark: 3, quarry: 3, spring: 2 }, [goal("beacon", "signal", 2), goal("clinic", "cell", 1), goal("forge", "charge", 1)]),
        turn("Harder", "More of everything.", { spark: 4, quarry: 3, spring: 2 }, [goal("beacon", "signal", 2), goal("clinic", "cell", 2), goal("forge", "charge", 2)]),
        turn("Last", "Three Signals: the last turn of the trial.", { spark: 4, quarry: 3, spring: 3 }, [goal("beacon", "signal", 3, { reward: 2 }), goal("clinic", "cell", 2), goal("forge", "charge", 2)]),
      ],
    },
    stars: [S.peak(2), S.left(14)],
  },
  {
    id: "a8", act: "brasswick", type: "restoration", main: true, client: "pawn", needs: ["a6"],
    name: "The Pawnbroker's Music Box",
    letter: "A music box, pawned and never fetched. It plays, but out of time. Make it keep its tune; three changes, it's delicate. — S. Wren",
    before: [["pawn", "Whoever pawned it said it once played for the Regulator."], ["tamsin", "That's Vance's mark on the lid."]],
    after: [["pawn", "Keep it. It wants to go home, I think."], ["tamsin", "There's a note inside. 'Wind it backwards.'"]],
    plan: {
      budget: 3, insight: 3,
      features: [src("spark", "charge", "s01", "Spark"), src("quarry", "matter", "s02", "Quarry"), term("comb", "cell", "s30", "Comb"), term("drum", "charge", "s33", "Drum")],
      prebuilt: {
        nodes: { s11: { kind: "binder", riveted: true }, s12: { kind: "relay" } },
        links: [
          { from: "s01", to: "s12" },
          { from: "s12", to: "s33", riveted: true },
          { from: "s01", to: "s11", riveted: true },
          { from: "s02", to: "s11", riveted: true },
          { from: "s11", to: "s30", riveted: true },
          { from: "s01", to: "s33", riveted: true },
        ],
      },
      turns: [
        turn("Wind", "The Comb wants a Cell on beat 2 only; the Drum a Charge on beats 1 and 3.", { spark: 3, quarry: 1 }, [rhythm("comb", "cell", [0, 1, 0]), rhythm("drum", "charge", [1, 0, 1])]),
        turn("Play", "The tune again.", { spark: 3, quarry: 1 }, [rhythm("comb", "cell", [0, 1, 0]), rhythm("drum", "charge", [1, 0, 1])]),
        turn("Again", "And again.", { spark: 3, quarry: 1 }, [rhythm("comb", "cell", [0, 1, 0]), rhythm("drum", "charge", [1, 0, 1])]),
        turn("Fade", "The last bars.", { spark: 3, quarry: 1 }, [rhythm("comb", "cell", [0, 1, 0]), rhythm("drum", "charge", [1, 0, 1], { reward: 3 })]),
      ],
    },
    stars: [S.changes(2), S.changes(1)],
  },
  {
    id: "a9", act: "brasswick", type: "commission", main: true, client: "tamsin", needs: ["a8"],
    name: "Tamsin's Shortcut",
    letter: "I found a quicker way to the Regulator, under the market, and I built us a line down there. It's slow. Make it quick. Bring the box. — T.",
    before: [["tamsin", "A Catalyst holds one Signal for good, and everything next to it runs twice as fast."], ["tamsin", "Where a part stands only matters next to one. Moving a part costs ◆1, and it isn't your change."]],
    after: [["tamsin", "Told you it was quicker."], ["vance", "Tamsin. Where did you learn that way?"]],
    plan: {
      insight: 3,
      unlocks: { catalyst: 1 },
      features: [src("spark", "charge", "s01", "Spark"), src("quarry", "matter", "s02", "Quarry"), term("clinic", "cell", "s30", "Clinic"), term("beacon", "signal", "s33", "Beacon")],
      prebuilt: {
        nodes: { s13: { kind: "binder" }, s20: { kind: "tuner" } },
        links: [{ from: "s01", to: "s13" }, { from: "s02", to: "s13" }, { from: "s13", to: "s20" }, { from: "s13", to: "s30" }, { from: "s20", to: "s33" }],
      },
      turns: [
        turn("Under", "Tamsin's line: a Signal and a Cell.", { spark: 2, quarry: 2 }, [goal("beacon", "signal", 1), goal("clinic", "cell", 1)]),
        turn("The Catalyst", "Build a Catalyst and give it a Signal. The Beacon can do without this turn.", { spark: 2, quarry: 2 }, [goal("clinic", "cell", 1), opt("beacon", "signal", 1)]),
        turn("Quicker", "Two of each. Move the parts next to the Catalyst.", { spark: 4, quarry: 4 }, [goal("beacon", "signal", 2), goal("clinic", "cell", 2)]),
        turn("Quicker still", "Keep it up.", { spark: 4, quarry: 4 }, [goal("beacon", "signal", 2), goal("clinic", "cell", 2)]),
        turn("Out", "Out the other side.", { spark: 4, quarry: 4 }, [goal("beacon", "signal", 2, { reward: 2 }), goal("clinic", "cell", 2, { reward: 2 })]),
      ],
    },
    stars: [S.moves(2), S.full(3)],
  },
  {
    id: "ag", act: "brasswick", type: "grand", main: true, client: "ash", needs: ["a9"],
    name: "The Market Clock",
    letter: "Brasswick's market clock drives the springs of the whole district. Wake it, and Brasswick runs again. Eight turns, in two movements; if the second goes wrong, you can begin it again. — H. Ash",
    before: [["ash", "This is a Grand Work. The Guild will watch."], ["vance", "The Market Clock is mine. I built it."]],
    after: [["vance", "It runs."], ["ash", "One district wakes. Five to go."], ["tamsin", "Vance, what's in the music box?"]],
    plan: {
      insight: 3, movements: [1, 5],
      features: [src("spark", "charge", "s01", "Spark"), src("quarry", "matter", "s02", "Quarry"), term("clinic", "cell", "s30", "Clinic"), term("beacon", "signal", "s33", "Beacon"), src("spring", "cell", "s20", "Spring", 5), term("forge", "charge", "s03", "Forge", 5)],
      unlocks: { reinforced: 3, instant: 6 },
      turns: [
        turn("I. Winding", "Cells for the Clinic.", { spark: 2, quarry: 2 }, [goal("clinic", "cell", 1)]),
        turn("I. Escapement", "A Signal.", { spark: 2, quarry: 2 }, [goal("beacon", "signal", 1), opt("clinic", "cell", 1)]),
        turn("I. Train", "Two Signals.", { spark: 3, quarry: 3 }, [goal("beacon", "signal", 2), opt("clinic", "cell", 1)]),
        turn("I. Hands", "Two Signals and a Cell. The first movement ends.", { spark: 3, quarry: 3 }, [goal("beacon", "signal", 2), goal("clinic", "cell", 1)]),
        turn("II. Spring", "The second movement: a Spring of Cells and the Forge.", { spark: 3, quarry: 3, spring: 2 }, [goal("beacon", "signal", 2), goal("forge", "charge", 1)]),
        turn("II. Chime", "Instant links arrive: what crosses one arrives in the same beat. Fold two parts joined by one, and see.", { spark: 3, quarry: 3, spring: 2 }, [goal("beacon", "signal", 2), goal("clinic", "cell", 1), goal("forge", "charge", 1)]),
        turn("II. Strike", "Nearly there.", { spark: 4, quarry: 3, spring: 2 }, [goal("beacon", "signal", 3), goal("clinic", "cell", 1), goal("forge", "charge", 1)]),
        turn("II. The Market Clock", "The Grand Work: everything at once.", { spark: 6, quarry: 4, spring: 3 }, [goal("beacon", "signal", 3, { reward: 3 }), goal("clinic", "cell", 2), goal("forge", "charge", 2)], { grand: true }),
      ],
    },
    stars: [S.full(3), S.wonder],
  },

  // ===== Act II: the Steamworks =====
  {
    id: "b1", act: "steamworks", type: "commission", main: true, client: "hob", needs: ["ag"],
    name: "First Shift",
    letter: "You'll want to know two things about Steam. It won't wait, and it won't be ignored. Whatever leaves the Boiler gets used in that beat or it's gone. Whatever stays in the Boiler builds Pressure. — Hob Danner, foreman",
    before: [["hob", "Vance's apprentice? The Guild sent word you'd come. Magda didn't."], ["tamsin", "The shifts here run long. Everyone says so."]],
    after: [["hob", "Not a breath wasted. The stokers will want to meet you."], ["lettie", "The clocks in here run fast. Ask anyone. We work an hour and the hooter says two."]],
    plan: {
      insight: 3, slots: 7,
      features: [src("spark", "charge", "s00", "Spark"), boiler("boiler", "s01"), src("quarry", "matter", "s02", "Quarry"), term("whistle", "steam", "s03", "Safety Whistle"), term("clinic", "cell", "s30", "Clinic"), term("engine", "steam", "s32", "Engine House"), term("hammer", "steam", "s33", "Steam Hammer", 3)],
      turns: [
        turn("Lighting up", "The Boiler gives Steam. Link it straight to the Engine House: Steam lost on the way can't be got back.", { boiler: 2 }, [goal("engine", "steam", 2)]),
        turn("The day shift", "Four Steam, and a link carries one a beat. What's still in the Boiler at the end of the turn builds Pressure. The Safety Whistle takes what you can spare.", { boiler: 4, spark: 1, quarry: 1 }, [goal("engine", "steam", 2), goal("clinic", "cell", 1)]),
        turn("The Hammer", "The Steam Hammer starts work. The Boiler sends down its links in turn: if the Whistle comes before the Hammer, it takes the Hammer's share.", { boiler: 5, spark: 2, quarry: 2 }, [goal("engine", "steam", 2), goal("hammer", "steam", 2), opt("clinic", "cell", 1)]),
        turn("Won't wait", "Steam through a Relay arrives a beat late, and so not at all.", { boiler: 6, spark: 2, quarry: 2 }, [goal("engine", "steam", 2, { by: 2 }), goal("hammer", "steam", 2), goal("clinic", "cell", 2)]),
        turn("Full head", "Eight Steam. Three links draw nine at most.", { boiler: 8, spark: 3, quarry: 3 }, [goal("engine", "steam", 3), goal("hammer", "steam", 3), goal("clinic", "cell", 2)]),
        turn("End of shift", "The last of it.", { boiler: 7, spark: 3, quarry: 3 }, [goal("engine", "steam", 3), goal("hammer", "steam", 2), goal("clinic", "cell", 2, { reward: 2 })]),
      ],
    },
    stars: [S.allGoals, S.noPressure],
  },
  {
    id: "b2", act: "steamworks", type: "commission", main: true, client: "hob", needs: ["b1"],
    name: "The Pressure Gauge",
    letter: "No Relays on my floor, not since the last one went up. If the Boiler gives more than the floor can take, vent it into a part: Steam that reaches a part it's no use to is simply gone. Keep the needle down. — Hob",
    before: [["hob", "Six on the gauge and she blows. I've seen it."]],
    after: [["hob", "The needle never moved. Magda's asking who you are."], ["magda", "An apprentice with a Guild letter and no Guild licence. Interesting."]],
    plan: {
      insight: 3, slots: 7, noRelays: true,
      features: [src("spark", "charge", "s00", "Spark"), boiler("boiler", "s02"), src("quarry", "matter", "s03", "Quarry"), term("engine", "steam", "s20", "Engine House"), term("clinic", "cell", "s31", "Clinic"), term("beacon", "signal", "s33", "Gate Lamp", 3)],
      turns: [
        turn("The gauge", "Five Steam, and the Engine House takes one a beat. Vent the rest into a part, or watch the needle climb.", { boiler: 5, spark: 1, quarry: 1 }, [goal("engine", "steam", 2), goal("clinic", "cell", 1)]),
        turn("Climbing", "Six.", { boiler: 6, spark: 2, quarry: 2 }, [goal("engine", "steam", 3), goal("clinic", "cell", 2)]),
        turn("The Gate Lamp", "The Gate Lamp wants a Signal.", { boiler: 7, spark: 2, quarry: 2 }, [goal("engine", "steam", 3), goal("beacon", "signal", 1), opt("clinic", "cell", 1)]),
        turn("Eight", "Eight Steam.", { boiler: 8, spark: 2, quarry: 2 }, [goal("engine", "steam", 3), goal("beacon", "signal", 1), goal("clinic", "cell", 1)]),
        turn("Nine", "As much as a Boiler gives.", { boiler: 9, spark: 3, quarry: 3 }, [goal("engine", "steam", 3), goal("beacon", "signal", 1), goal("clinic", "cell", 1)]),
        turn("Banked down", "The fires banked for the night. Let the needle fall.", { boiler: 4, spark: 3, quarry: 3 }, [goal("engine", "steam", 2), goal("beacon", "signal", 1), goal("clinic", "cell", 1, { reward: 2 })]),
      ],
    },
    stars: [S.pressure(4), S.pressure(2)],
  },
  {
    id: "b3", act: "steamworks", type: "commission", main: true, client: "brann", needs: ["b2"],
    name: "The Press",
    letter: "The Press takes two Matter and a Steam, all at once, and gives Alloy. Alloy's heavy: a plain link won't take it, only a Reinforced one, and that only one a beat. — Brannagh Toll, Press floor",
    before: [["brann", "The Matter can wait in the Press. The Steam can't. Time it."]],
    after: [["brann", "Alloy by the second beat. Magda will hear of that."], ["lettie", "Ask her where the hours go."]],
    plan: {
      insight: 5, slots: 7, unlocks: { press: 1, reinforced: 1 },
      features: [boiler("boiler", "s01"), src("quarry", "matter", "s02", "Quarry"), src("scrap", "matter", "s03", "Scrap Heap", 3), term("engine", "steam", "s30", "Engine House"), term("foundry", "alloy", "s32", "Foundry")],
      turns: [
        turn("The Press", "Build a Press, feed it Matter and Steam, and Reinforce the link from it to the Foundry.", { boiler: 2, quarry: 2 }, [goal("foundry", "alloy", 1)]),
        turn("Steam for the engine", "The Engine House wants Steam too.", { boiler: 3, quarry: 2 }, [goal("foundry", "alloy", 1), goal("engine", "steam", 1)]),
        turn("The Scrap Heap", "A second heap of Matter. Two Matter in the first beat, and the Press can work at once.", { boiler: 4, quarry: 2, scrap: 2 }, [goal("foundry", "alloy", 2), goal("engine", "steam", 1)]),
        turn("Early", "The Foundry would like one by the end of beat 2.", { boiler: 4, quarry: 2, scrap: 2 }, [goal("foundry", "alloy", 2), goal("engine", "steam", 1), opt("foundry", "alloy", 1, { by: 2 })]),
        turn("Two and two", "Two Alloy, two Steam.", { boiler: 5, quarry: 3, scrap: 2 }, [goal("foundry", "alloy", 2), goal("engine", "steam", 2), opt("foundry", "alloy", 1, { by: 2 })]),
        turn("Pour", "The last pour.", { boiler: 5, quarry: 3, scrap: 2 }, [goal("foundry", "alloy", 2, { reward: 3 }), goal("engine", "steam", 2), opt("foundry", "alloy", 1, { by: 2 })]),
      ],
    },
    stars: [S.ups("reinforced", "Reinforced", 1), S.allGoals],
  },
  {
    id: "b4", act: "steamworks", type: "restoration", main: true, client: "hob", needs: ["b3"],
    name: "The Burst Main",
    letter: "The east main's riveted up and the gauge reads four. Somebody laid it so the Steam goes through a Relay and dies there, and the Press's link to the Foundry is plain. Three changes, no more: the fitters are on strike. — Hob",
    before: [["hob", "Four on the gauge already. Don't dawdle."], ["lettie", "We laid that main. The plans we were given were wrong. On purpose, I'd say."]],
    after: [["hob", "Held. Not a whisper over five."], ["lettie", "Who drew those plans? The Guild did."]],
    plan: {
      insight: 3, slots: 7, budget: 3, unlocks: { press: 1, reinforced: 1 }, pressure: { boiler: 4 },
      features: [boiler("boiler", "s01"), src("quarry", "matter", "s02", "Quarry"), term("engine", "steam", "s30", "Engine House"), term("foundry", "alloy", "s33", "Foundry")],
      prebuilt: {
        nodes: { s12: { kind: "press", riveted: true }, s11: { kind: "relay", riveted: true } },
        links: [
          { from: "s01", to: "s12", riveted: true }, { from: "s01", to: "s11", riveted: true }, { from: "s11", to: "s30", riveted: true },
          { from: "s02", to: "s12", riveted: true }, { from: "s12", to: "s33", riveted: true },
        ],
      },
      turns: [
        turn("Four on the gauge", "Eight Steam, and two links draw six. Two left in the Boiler and the needle hits six.", { boiler: 8, quarry: 2 }, [goal("engine", "steam", 2), goal("foundry", "alloy", 1)]),
        turn("The main holds", "Again.", { boiler: 8, quarry: 2 }, [goal("engine", "steam", 2), goal("foundry", "alloy", 1)]),
        turn("Full bore", "Again.", { boiler: 8, quarry: 2 }, [goal("engine", "steam", 2), goal("foundry", "alloy", 1)]),
        turn("Shift's end", "The main has to last the shift.", { boiler: 8, quarry: 2 }, [goal("engine", "steam", 2), goal("foundry", "alloy", 1, { reward: 3 })]),
      ],
    },
    stars: [S.changes(2), S.noBurst],
  },
  {
    id: "b5a", act: "steamworks", type: "commission", main: true, client: "freight", needs: ["b4"], branch: "b5",
    name: "Night Freight",
    letter: "The night freight takes Alloy: seven bars, to either yard, between the second turn and the fifth, and it doesn't wait for anyone. — Ezra Hale",
    before: [["freight", "Seven bars. The train leaves at the end of the fifth turn, full or not."]],
    after: [["freight", "Full, and early. I'll tell Magda it was the apprentice."], ["magda", "Tell me yourself. My floor, tomorrow."]],
    plan: {
      insight: 6, slots: 7, unlocks: { press: 1, reinforced: 1 },
      features: [boiler("boiler", "s01"), src("quarry", "matter", "s02", "Quarry"), src("scrap", "matter", "s03", "Scrap Heap"), term("yard", "alloy", "s30", "Rail Yard"), term("depot", "alloy", "s33", "Freight Depot"), term("engine", "steam", "s31", "Engine House")],
      books: [{ id: "freight", name: "Night freight", res: "alloy", n: 7, from: 2, until: 5, must: true, reward: 5 }],
      turns: [
        turn("Loading", "A bar of Alloy for the Depot, to begin. The book opens next turn.", { boiler: 2, quarry: 2 }, [goal("depot", "alloy", 1)]),
        turn("The book opens", "Seven bars of Alloy by the end of turn 5, at either yard.", { boiler: 4, quarry: 3, scrap: 2 }, [goal("engine", "steam", 1)]),
        turn("Night", "One Press makes two a turn at most.", { boiler: 5, quarry: 3, scrap: 3 }, [goal("engine", "steam", 1)]),
        turn("Small hours", "More Matter.", { boiler: 6, quarry: 4, scrap: 3 }, [goal("engine", "steam", 1)]),
        turn("The train leaves", "The book closes at the end of this turn.", { boiler: 6, quarry: 4, scrap: 4 }, [goal("engine", "steam", 1)]),
        turn("Morning", "The day shift wants its Steam.", { boiler: 5, quarry: 2, scrap: 2 }, [goal("engine", "steam", 2), goal("yard", "alloy", 1, { reward: 2 })]),
      ],
    },
    stars: [S.peak(2), S.bookBy("freight", 4)],
  },
  {
    id: "b5b", act: "steamworks", type: "commission", main: true, client: "tram", needs: ["b4"], branch: "b5",
    name: "The Tram Line",
    letter: "The tram crosses the Steamworks corner to corner, and the signal box at the far end wants its Signal sooner every week. Instant links are dear. Find a way that needs only one. — Conductor Pim",
    before: [["tram", "A Signal by the first beat. The timetable's been cut again."], ["tamsin", "Cut by whom?"]],
    after: [["tram", "First beat. I've never seen it."], ["tamsin", "The timetables come from the Guild. Every week, shorter."]],
    plan: {
      insight: 4, slots: 7, unlocks: { instant: 2 },
      features: [src("spark", "charge", "s00", "Spark"), boiler("boiler", "s01"), src("quarry", "matter", "s03", "Quarry"), term("tram", "steam", "s20", "Tram Shed"), term("box", "signal", "s33", "Signal Box")],
      turns: [
        turn("First tram", "Steam for the tram. The signal box wants Signals from next turn: a Binder now, a Tuner then.", { spark: 1, quarry: 1, boiler: 3 }, [goal("tram", "steam", 2)]),
        turn("Instant links", "Instant links arrive: what crosses one arrives in the same beat, and the part there can work on it at once.", { spark: 2, quarry: 2, boiler: 3 }, [goal("box", "signal", 1), goal("tram", "steam", 2), opt("box", "signal", 1, { by: 2 })]),
        turn("Sooner", "A Signal by the end of beat 2.", { spark: 2, quarry: 2, boiler: 3 }, [goal("box", "signal", 1, { by: 2 }), goal("tram", "steam", 3)]),
        turn("Sooner still", "By beat 1, if you can. A folded part works in one beat.", { spark: 2, quarry: 2, boiler: 3 }, [goal("box", "signal", 1, { by: 2 }), goal("tram", "steam", 3), opt("box", "signal", 1, { by: 1 })]),
        turn("Rush hour", "Two Signals.", { spark: 3, quarry: 3, boiler: 3 }, [goal("box", "signal", 2), goal("tram", "steam", 3), opt("box", "signal", 1, { by: 1 })]),
        turn("Last tram", "The last of the day.", { spark: 3, quarry: 3, boiler: 3 }, [goal("box", "signal", 2, { reward: 2 }), goal("tram", "steam", 3), opt("box", "signal", 1, { by: 1 })]),
      ],
    },
    stars: [S.ups("instant", "Instant", 1), S.allGoals],
  },
  {
    id: "b6", act: "steamworks", type: "duel", main: true, client: "magda", needs: ["b5a", "b5b"],
    name: "Magda Furnace",
    letter: "You've been fixing my floor without my leave. Very well: the same floor, the same six turns, and we'll count what each of us delivers. Everything counts. — M. Furnace, Chair of the Steamworks",
    before: [["magda", "Output, apprentice. Not elegance. Output."], ["tamsin", "She's never been beaten on her own floor."]],
    after: [["magda", "More than mine. On my own floor."], ["magda", "The Furnace hours go somewhere, under the city. I don't ask where. You might."]],
    plan: {
      insight: 4, slots: 7, unlocks: { press: 1, reinforced: 1 },
      features: [src("spark", "charge", "s00", "Spark"), boiler("boiler", "s01"), src("quarry", "matter", "s02", "Quarry"), src("scrap", "matter", "s03", "Scrap Heap"), term("engine", "steam", "s30", "Engine House"), term("clinic", "cell", "s31", "Clinic"), term("foundry", "alloy", "s33", "Foundry")],
      turns: [
        turn("The bell", "Everything delivered counts, wherever it goes.", { spark: 2, quarry: 2, boiler: 3 }, [goal("clinic", "cell", 1), goal("engine", "steam", 2)]),
        turn("Heat", "Alloy for the Foundry.", { spark: 2, quarry: 3, scrap: 2, boiler: 4 }, [goal("foundry", "alloy", 1), goal("engine", "steam", 2)]),
        turn("Pace", "Magda's pace.", { spark: 3, quarry: 3, scrap: 3, boiler: 5 }, [goal("foundry", "alloy", 1), goal("clinic", "cell", 1), goal("engine", "steam", 2)]),
        turn("Overtime", "Faster.", { spark: 3, quarry: 4, scrap: 3, boiler: 6 }, [goal("foundry", "alloy", 2), goal("clinic", "cell", 1), goal("engine", "steam", 3)]),
        turn("Full furnace", "Everything she has.", { spark: 3, quarry: 4, scrap: 4, boiler: 7 }, [goal("foundry", "alloy", 2), goal("clinic", "cell", 2), goal("engine", "steam", 3)]),
        turn("The count", "The last turn. Then the count.", { spark: 3, quarry: 4, scrap: 4, boiler: 7 }, [goal("foundry", "alloy", 2, { reward: 3 }), goal("clinic", "cell", 2), goal("engine", "steam", 3)]),
      ],
    },
    stars: [S.outdo(2), S.outdo(5)],
  },
  {
    id: "b7", act: "steamworks", type: "trial", main: false, client: "hob", needs: ["b6"],
    name: "No Relays",
    letter: "A Guild trial, the Steamworks way: no Relays on the floor, not one. Every part has four ports and every Boiler too. Count them. — Hob",
    before: [["hob", "The old hands did it with what they had. So can you."]],
    after: [["hob", "Not a Relay in sight. I'll write it up for the Guild."], ["lettie", "Write up the hours while you're at it."]],
    plan: {
      insight: 4, slots: 7, noRelays: true,
      features: [src("spark", "charge", "s00", "Spark"), boiler("boiler", "s01"), src("quarry", "matter", "s03", "Quarry"), term("clinic", "cell", "s30", "Clinic"), term("engine", "steam", "s31", "Engine House"), term("hammer", "steam", "s32", "Steam Hammer", 3), term("beacon", "signal", "s33", "Beacon")],
      turns: [
        turn("Clocking on", "Steam for the Engine House and a Cell for the Clinic.", { spark: 2, quarry: 2, boiler: 2 }, [goal("engine", "steam", 2), goal("clinic", "cell", 1)]),
        turn("Lamps", "A Signal for the Beacon.", { spark: 2, quarry: 2, boiler: 3 }, [goal("engine", "steam", 2), goal("beacon", "signal", 1)]),
        turn("The Hammer", "The Steam Hammer starts.", { spark: 3, quarry: 3, boiler: 5 }, [goal("engine", "steam", 2), goal("hammer", "steam", 2), goal("clinic", "cell", 1)]),
        turn("Busy floor", "Everything at once.", { spark: 3, quarry: 3, boiler: 5 }, [goal("engine", "steam", 2), goal("hammer", "steam", 2), goal("beacon", "signal", 1), goal("clinic", "cell", 1)]),
        turn("Long shift", "More.", { spark: 4, quarry: 4, boiler: 6 }, [goal("engine", "steam", 3), goal("hammer", "steam", 2), goal("beacon", "signal", 2), goal("clinic", "cell", 1)]),
        turn("Clocking off", "The last turn of the trial.", { spark: 4, quarry: 4, boiler: 6 }, [goal("engine", "steam", 3), goal("hammer", "steam", 3), goal("beacon", "signal", 2, { reward: 2 }), goal("clinic", "cell", 1)]),
      ],
    },
    stars: [S.full(3), S.left(10)],
  },
  {
    id: "b8", act: "steamworks", type: "commission", main: true, client: "lettie", needs: ["b6"],
    name: "Strike!",
    letter: "We're out. The stokers walk on the third turn and the quarrymen on the fifth, and the Boiler goes cold when we do. Magda's quota still stands: five bars of Alloy by the end of turn 6. Keep the soup kitchen in Cells, and we'll come back. — Lettie Crane",
    before: [["lettie", "Twelve-hour shifts on clocks that run fast. We counted."], ["magda", "The quota stands, strike or no strike."]],
    after: [["lettie", "The kitchen never went short. We're going back."], ["magda", "Shorter shifts. I'll have the clocks looked at."], ["tamsin", "Looked at by whom?"]],
    plan: {
      insight: 5, slots: 7, unlocks: { press: 2, reinforced: 2 },
      features: [src("spark", "charge", "s00", "Spark"), boiler("boiler", "s01"), src("quarry", "matter", "s02", "Quarry"), src("scrap", "matter", "s03", "Scrap Heap"), term("kitchen", "cell", "s30", "Soup Kitchen"), term("engine", "steam", "s31", "Engine House"), term("foundry", "alloy", "s33", "Foundry")],
      books: [{ id: "quota", name: "Magda's quota", res: "alloy", n: 5, from: 2, until: 6, must: true, reward: 4 }],
      turns: [
        turn("Last shift", "Cells for the kitchen and Steam for the Engine House. The quota opens next turn.", { spark: 2, quarry: 2, scrap: 1, boiler: 3 }, [goal("kitchen", "cell", 1), goal("engine", "steam", 2)]),
        turn("Talk of a strike", "Five bars of Alloy at the Foundry by the end of turn 6.", { spark: 2, quarry: 3, scrap: 2, boiler: 4 }, [goal("kitchen", "cell", 1), goal("engine", "steam", 1)]),
        turn("The stokers walk", "No Boiler this turn, and no Steam. A Press can't work.", { spark: 3, quarry: 3, scrap: 2, boiler: 4 }, [goal("kitchen", "cell", 2)], { event: { kind: "drought", at: "boiler" } }),
        turn("A collection", "The strike fund pays for a turn's peace: a point of Stability back.", { spark: 3, quarry: 3, scrap: 3, boiler: 6 }, [goal("kitchen", "cell", 1), goal("engine", "steam", 1)], { event: { kind: "respite" } }),
        turn("The quarrymen walk", "No Quarry this turn. The Scrap Heap still gives.", { spark: 3, quarry: 3, scrap: 3, boiler: 6 }, [goal("kitchen", "cell", 1), goal("engine", "steam", 2)], { event: { kind: "drought", at: "quarry" } }),
        turn("The quota", "The quota closes at the end of this turn.", { spark: 3, quarry: 4, scrap: 3, boiler: 6 }, [goal("kitchen", "cell", 2), goal("engine", "steam", 2)]),
        turn("Back to work", "Everyone back, on shorter shifts.", { spark: 3, quarry: 3, scrap: 3, boiler: 5 }, [goal("kitchen", "cell", 2, { reward: 2 }), goal("engine", "steam", 2), goal("foundry", "alloy", 1)]),
      ],
    },
    stars: [S.overtimes(1), S.allBooked],
  },
  {
    id: "b9", act: "steamworks", type: "commission", main: true, client: "vox", needs: ["b8"],
    name: "The Calliope",
    letter: "My calliope plays on Steam, and Steam keeps no time unless you make it. Two Boilers, two pipes, and the tunes on the card. Play them true. — Madame Vox",
    before: [["vox", "Steam is a poor musician. It will not wait for the beat."], ["tamsin", "Then the links must wait for it."]],
    after: [["vox", "Every note. I have not heard it played so since the Guild tuned it."], ["vox", "They tuned the hooter too, you know. To run fast."]],
    plan: {
      insight: 3, slots: 7, unlocks: { circuit: 1 },
      features: [boiler("boilerA", "s01", "Low Boiler"), boiler("boilerB", "s02", "High Boiler", 2), src("spark", "charge", "s00", "Spark"), src("quarry", "matter", "s03", "Quarry"), term("low", "steam", "s30", "Low Pipe"), term("clinic", "cell", "s31", "Clinic"), term("high", "steam", "s33", "High Pipe", 2)],
      turns: [
        turn("Tuning", "The Low Pipe wants Steam on beats 1 and 2 and none on 3. Each link sends one a beat while the Boiler has any. And a Cell for the Clinic.", { boilerA: 2, spark: 1, quarry: 1 }, [rhythm("low", "steam", [1, 1, 0]), goal("clinic", "cell", 1)]),
        turn("The high pipe", "The High Pipe wants one note, on beat 3: a link can wait until then.", { boilerA: 2, boilerB: 1, spark: 2, quarry: 2 }, [rhythm("low", "steam", [1, 1, 0]), rhythm("high", "steam", [0, 0, 1]), goal("clinic", "cell", 1)]),
        turn("The waltz", "One, rest, three. Two Boilers make it easy.", { boilerA: 1, boilerB: 1, spark: 2, quarry: 2 }, [rhythm("low", "steam", [1, 0, 1]), goal("clinic", "cell", 1)]),
        turn("Fanfare", "Every beat low, and the last two high.", { boilerA: 3, boilerB: 2, spark: 2, quarry: 2 }, [rhythm("low", "steam", [1, 1, 1]), rhythm("high", "steam", [0, 1, 1]), goal("clinic", "cell", 1)]),
        turn("Nocturne", "High on one and three, low only on two.", { boilerA: 2, boilerB: 1, spark: 3, quarry: 3 }, [rhythm("high", "steam", [1, 0, 1]), rhythm("low", "steam", [0, 1, 0]), goal("clinic", "cell", 2)]),
        turn("Finale", "Everything. Then bow.", { boilerA: 1, boilerB: 4, spark: 3, quarry: 3 }, [rhythm("low", "steam", [1, 0, 1]), rhythm("high", "steam", [1, 1, 1]), goal("clinic", "cell", 2, { reward: 3 })]),
      ],
    },
    stars: [S.rhythms, S.circuit],
  },
  {
    id: "bg", act: "steamworks", type: "grand", main: true, client: "magda", needs: ["b9"],
    name: "The Great Furnace",
    letter: "The Great Furnace has been cold since the strike. Relight it, then hold it: someone on my own floor means it to burst, and I can't say who. Ten turns, in two movements. — M. Furnace",
    before: [["magda", "The Furnace drives every Engine House in the Steamworks."], ["lettie", "It wasn't us. We want the work, not the wreck."], ["hob", "Faults on the floor, boss. Somebody's cutting the parts dead."]],
    after: [["magda", "It holds."], ["tamsin", "Where do the pipes under the floor go? They're carrying hours, not Steam."], ["magda", "Under the city, to the Guild. Take this page of the Ledger, and don't say where you got it. Be careful, apprentice."]],
    plan: {
      insight: 4, slots: 7, movements: [1, 6], unlocks: { press: 2, reinforced: 2, instant: 6 },
      features: [src("spark", "charge", "s00", "Spark"), boiler("furnace", "s01", "Great Furnace"), src("quarry", "matter", "s02", "Quarry"), src("scrap", "matter", "s03", "Scrap Heap"), term("engine", "steam", "s30", "Engine House"), term("clinic", "cell", "s31", "Clinic"), term("foundry", "alloy", "s32", "Foundry"), term("beacon", "signal", "s33", "Beacon", 6)],
      turns: [
        turn("I. Kindling", "The Great Furnace, cold. Steam for the Engine House, and a Cell for the Clinic.", { spark: 2, quarry: 2, furnace: 2 }, [goal("engine", "steam", 2), goal("clinic", "cell", 1)]),
        turn("I. Draught", "Alloy for the Foundry.", { spark: 2, quarry: 2, scrap: 2, furnace: 3 }, [goal("engine", "steam", 2), goal("foundry", "alloy", 1)]),
        turn("I. Coal", "The fire takes.", { spark: 2, quarry: 3, scrap: 2, furnace: 4 }, [goal("engine", "steam", 2), goal("foundry", "alloy", 1), goal("clinic", "cell", 1)]),
        turn("I. Bellows", "More Steam than the Engine House can take: find it somewhere to go.", { spark: 3, quarry: 3, scrap: 3, furnace: 5 }, [goal("engine", "steam", 3), goal("foundry", "alloy", 1), goal("clinic", "cell", 1)]),
        turn("I. Alight", "The Furnace is lit. The first movement ends.", { spark: 3, quarry: 3, scrap: 3, furnace: 6 }, [goal("engine", "steam", 3), goal("foundry", "alloy", 2), goal("clinic", "cell", 1)]),
        turn("II. The Beacon", "The second movement: hold the Furnace. A Beacon on the Steamworks roof wants Signals.", { spark: 3, quarry: 3, scrap: 3, furnace: 8 }, [goal("engine", "steam", 3), goal("beacon", "signal", 1), goal("foundry", "alloy", 1)]),
        turn("II. Sabotage", "A Fault at the middle of the floor: whatever stands there does nothing this turn, and its links carry nothing.", { spark: 3, quarry: 3, scrap: 3, furnace: 9 }, [goal("engine", "steam", 3), goal("beacon", "signal", 1), goal("clinic", "cell", 1)], { event: { kind: "fault", site: "s12" } }),
        turn("II. Night shift", "Hold it.", { spark: 3, quarry: 4, scrap: 3, furnace: 9 }, [goal("engine", "steam", 3), goal("beacon", "signal", 1), goal("foundry", "alloy", 2), goal("clinic", "cell", 1)]),
        turn("II. Sabotage again", "Another Fault, a site over.", { spark: 3, quarry: 4, scrap: 3, furnace: 10 }, [goal("engine", "steam", 3), goal("beacon", "signal", 2), goal("clinic", "cell", 1)], { event: { kind: "fault", site: "s11" } }),
        turn("II. The Great Furnace", "The Grand Work: everything at once, at full fire.", { spark: 4, quarry: 4, scrap: 4, furnace: 10 }, [goal("engine", "steam", 3, { reward: 3 }), goal("beacon", "signal", 2), goal("foundry", "alloy", 2), goal("clinic", "cell", 1)], { grand: true }),
      ],
    },
    stars: [S.noBurst, S.timeWonder],
  },
];

export const JOB = Object.fromEntries(JOBS.map((j) => [j.id, j]));

// The acts, and the hour of the dial each district sits under.
export const ACTS = [
  { id: "prologue", name: "Prologue", place: "Vance's Workshop", hours: "XII", text: "Coilhaven, the city of springs. Its Great Regulator keeps every clock in time. You are Master Vance's new apprentice.", jobs: JOBS.filter((j) => j.act === "prologue").map((j) => j.id) },
  { id: "brasswick", name: "Act I", place: "Brasswick", hours: "I–II", text: "The market district, where the springs run slowest. The Market Clock has stopped, and Brasswick with it.", jobs: JOBS.filter((j) => j.act === "brasswick").map((j) => j.id) },
  { id: "steamworks", name: "Act II", place: "The Steamworks", hours: "III–IV", text: "The furnaces that heat the city. The shifts run long, the stokers say the hours are shorter than they were, and a strike is coming.", jobs: JOBS.filter((j) => j.act === "steamworks").map((j) => j.id) },
];
export const ACT = Object.fromEntries(ACTS.map((a) => [a.id, a]));

// The districts still to come, shown dark on the dial.
export const LATER = [
  { id: "lantern", name: "Act III", place: "Lantern Row", hours: "V–VI" },
  { id: "undercroft", name: "Act IV", place: "The Undercroft", hours: "VII–IX" },
  { id: "belltower", name: "Act V", place: "The Belltower", hours: "X–XI" },
  { id: "heart", name: "Finale", place: "The Heartspring", hours: "◎" },
];

// ---------- Plans and progress ----------

// The plan a job is played with: the job's, marked as a campaign job, with
// one more Stability when the assist is on (it costs no star).
export const ASSIST = 1;
export function jobPlan(id, { assist = false } = {}) {
  const job = JOB[id];
  if (!job) return null;
  const plan = JSON.parse(JSON.stringify(job.plan));
  return {
    ...plan, kind: "campaign", job: id,
    stability: (plan.stability ?? 3) + (assist ? ASSIST : 0),
    ...(assist ? { assist: true } : {}),
  };
}
// For cleanRun: a saved campaign plan, rebuilt from the code.
export const planOf = (raw) => (raw && typeof raw.job === "string" && JOB[raw.job] ? jobPlan(raw.job, { assist: raw.assist === true }) : null);

// The stars a finished job earned: [finished, second, third].
export function starsOf(st) {
  const job = JOB[st.plan.job];
  if (!job || st.phase !== "won") return [false, false, false];
  return [true, ...job.stars.map((s) => Boolean(s.test(st)))];
}
export const starCount = (stars) => stars.filter(Boolean).length;

// Whether a job can be played: the Prologue's first always; any other once
// one of the jobs it follows has a star (a branch needs only one of its
// arms).
export function isOpen(id, progress) {
  const job = JOB[id];
  if (!job) return false;
  if (!job.needs?.length) return true;
  return job.needs.some((a) => (progress[a]?.stars || 0) >= 1);
}
// The act a job belongs to is open when its first job is.
export const actOpen = (actId, progress) => ACT[actId]?.jobs.some((id) => isOpen(id, progress)) ?? false;
// The job to play next: the first open main-line job without a star.
export function nextJob(progress) {
  return JOBS.find((j) => j.main && isOpen(j.id, progress) && !(progress[j.id]?.stars >= 1) && !(j.branch && JOBS.some((k) => k.branch === j.branch && k !== j && progress[k.id]?.stars >= 1)))?.id ?? null;
}
// The turn a movement of a Grand Work starts on, at or before `turn`.
export function movementStart(plan, turn) {
  const starts = (plan.movements || [1]).filter((t) => t <= turn);
  return starts.length ? starts[starts.length - 1] : 1;
}
