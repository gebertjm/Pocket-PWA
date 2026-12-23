// Fold's campaign, "The Regulator" (1.20.0): the Prologue and Act I,
// Brasswick. docs/FOLD_CAMPAIGN.md has the whole tale; this is the part that
// plays. Each job is a hand-made plan for the same engine as a run (sim.js),
// with a letter, a scene before and after, and its stars. Every job has a
// winning replay and a three-star replay in
// tests/unit/fold-campaign-solutions.js, so none of them can be made
// impossible by a change to the rules.

import { topology, depthOf, boardSites, seenSites } from "./sim.js";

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
  // Lantern Row (1.22.0).
  ida: { name: "Ida Quell", short: "Ida", role: "Daughter of Lantern Row's last lens grinder" },
  fen: { name: "Fen Lattimer", short: "Fen", role: "Lamplighter of Lantern Row" },
  gussie: { name: "Gussie Brand", short: "Gussie", role: "Oils every works on the Row, for a fee" },
  opaline: { name: "Sister Opaline", short: "Opaline", role: "Glazier to the Chapel of Hours" },
  rhee: { name: "Captain Rhee", short: "Rhee", role: "Commands the Nightwatch" },
  cassius: { name: "Cassius Vane", short: "Cassius", role: "Chair of Glass: folds inside folds" },
  penhallow: { name: "Tobias Penhallow", short: "Penhallow", role: "Archivist of the Observatory" },
  nell: { name: "Nell Marrow", short: "Nell", role: "Keeper of the lighthouse at World's End" },
  // The Undercroft (1.23.0).
  kit: { name: "Kit Wick", short: "Kit", role: "Guides people down the Undercroft stair" },
  grue: { name: "Ottilie Grue", short: "Grue", role: "Ratcatcher, lately a mitecatcher" },
  moss: { name: "Moss Underhill", short: "Moss", role: "The last pumpman of the Drowned Pumps" },
  ines: { name: "Ines Lark", short: "Ines", role: "Chair of the Undercroft surveys: sees shapes in everything" },
  unwinder: { name: "The Unwinder", short: "The Unwinder", role: "Signs with a key, winding the wrong way" },
  // The Belltower (1.24.0).
  tallis: { name: "Mother Tallis", short: "Tallis", role: "Keeper of the Belltower's bells" },
  pell: { name: "Guildmaster Aurelian Pell", short: "Pell", role: "Head of the Guild: the fewest parts, the cleanest lines" },
  lettie2: { name: "Lettie Crane", short: "Lettie", role: "Speaks for the Commons now" },
};

// The kinds of job, and the mark each has on the map.
export const TYPES = {
  commission: { name: "Commission", mark: "⚙" },
  restoration: { name: "Restoration", mark: "⚒" },
  duel: { name: "Duel", mark: "⚔" },
  trial: { name: "Trial", mark: "⧖" },
  grand: { name: "Grand Work", mark: "⛭" },
  scene: { name: "Scene", mark: "✉" },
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
// Lantern Row (1.22.0): Lamps take only at night, Skylights give only by
// day; a Fine goal counts only Fine deliveries. The Row's boards are five
// sites wide.
const lamp = (id, res, site, name, from = 1) => ({ ...term(id, res, site, name, from), night: true });
const skylight = (id, res, site, name, from = 1) => ({ ...src(id, res, site, name, from), day: true });
const fine = (at, res, n, extra = {}) => ({ ...goal(at, res, n, extra), fine: true });
const night = (name, text, supply, goals, extra = {}) => turn(name, text, supply, goals, { night: true, ...extra });
const WIDE = { cols: 5, rows: 4 };
// The Undercroft (1.23.0): Shafts join the upper deck to the lower; a
// hidden fixture is found in the fog; a Nest is a terminal for Oil, which
// clears it. Mites walk the routes a turn gives (`mites`).
const shaft = (id, site, to, name = "Shaft", from = 1) => ({ id, kind: "shaft", site, to, from, name });
const hide = (f) => ({ ...f, hidden: true });
const nest = (id, site, name = "Nest", from = 1) => ({ ...term(id, "oil", site, name, from), nest: true });
// The Belltower (1.24.0): a turn that chimes has a fourth beat, and its
// goals run to the end of it unless they say otherwise; a goal `on` a beat
// counts only that beat. An Escapement gives Moments; a Chronometer banks
// them, for Rewinds. Its boards are five by five.
const chime = (name, text, supply, goals, extra = {}) => turn(name, text, supply, goals.map((g) => (g.by === 3 && !g.early && !g.topo && !g.wonder ? { ...g, by: 4 } : g)), { chime: true, ...extra });
const on4 = (at, res, extra = {}) => ({ ...goal(at, res, 1, { must: false, reward: 2, by: 4, ...extra }), on: 4 });
const escapement = (id, site, name = "Escapement", from = 1) => src(id, "moment", site, name, from);
const chronometer = (id, site, name = "Chronometer", from = 1) => ({ ...term(id, "moment", site, name, from), chrono: true });
const wonderGoal = (w, extra = {}) => ({ wonder: w, n: 1, by: 3, must: false, reward: 3, ...extra });
const SQUARE = { cols: 5, rows: 5 };

// The Duel's rival: the most parts Wendell Pike had built at once when he
// finished the job. His own replay (tests/unit/fold-campaign-solutions.js)
// is played by a test, which checks the number. He folds nothing he hasn't
// seen work twice.
export const PIKE = { job: "a5", parts: 3 };
// Magda Furnace, the Industrialist: everything she delivered in the Duel of
// Act II, by her own replay, which a test plays to check the number.
export const MAGDA = { job: "b6", delivered: 41 };
// Cassius Vane, the Architect: the deepest invention he folded in the Duel
// of Act III, by his own replay, which a test plays to check it.
export const CASSIUS = { job: "c6", depth: 2 };
// Ines Lark, the Topologist: the most shapes her network made at once in the
// Duel of Act IV, by her own replay, which a test plays to check it.
export const INES = { job: "d7", shapes: 3 };
// Guildmaster Pell, the true Minimalist: the most parts he had at once when
// he finished the Duel of Act V, by his own replay, which a test plays.
export const PELL = { job: "e6", parts: 4 };

// An Echo loop (1.24.0): Echoes whose links lead from one back to itself,
// each Echo in it listed once.
export function echoLoops(st) {
  const echoes = Object.keys(st.nodes).filter((x) => st.nodes[x].kind === "echo").sort();
  return echoes.filter((e) => {
    const seen = new Set();
    const queue = st.links.filter((l) => l.from === e).map((l) => l.to);
    while (queue.length) {
      const x = queue.shift();
      if (x === e) return true;
      if (seen.has(x) || !st.nodes[x]) continue;
      seen.add(x);
      for (const l of st.links) {
        if (l.from === x) queue.push(l.to);
        if (l.up === "twoway" && l.to === x) queue.push(l.from);
      }
    }
    return st.links.some((l) => l.up === "twoway" && l.to === e && st.nodes[l.from]);
  });
}

// Stars: the first is for finishing the job; the other two each have a
// test on the job's last state, and the words the job card shows.
const won = (st) => st.phase === "won";
const parts = (st) => Object.values(st.nodes).filter((n) => n.kind !== "relay").length;
const allMet = (st) => st.log.every((e) => e.met.every(Boolean));
const deepest = (st) => Math.max(0, ...st.inventions.map((i) => depthOf(st, i)));
const hasWonder = (st, w) => st.inventions.some((i) => i.wonders?.includes(w));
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
  timeWonder: star("Fold the Clockwork of Time", (st) => hasWonder(st, "time")),
  // Lantern Row (1.22.0).
  fine: (n) => star(`${n} Fine deliveries`, (st) => st.stats.fine >= n),
  fineOnly: star("Nothing delivered that isn't Fine", (st) => st.stats.plain === 0 && st.stats.fine > 0),
  fineAll: star("Something Fine at every terminal", (st) => st.plan.features.filter((f) => f.kind === "terminal").every((f) => st.stats.fineAt.includes(f.id))),
  carried: (n) => star(`${n} kept from day into night`, (st) => st.stats.carried >= n),
  nightsLit: star("Every Lamp lit, every night", (st) => st.stats.nights > 0 && st.stats.nightLit === st.stats.nights),
  noSeize: star("No part ever seized", (st) => st.stats.seized === 0),
  oiled: (n) => star(`Oiled ${n} times at most`, (st) => st.stats.oiled <= n),
  shielded: (n) => star(`Shielded ${n} times`, (st) => st.log.reduce((sum, e) => sum + (e.shielded || 0), 0) >= n),
  depth: (n, text = `An invention ${n} folds deep`) => star(text, (st) => deepest(st) >= n),
  bridge: star("Finish with a Bridge", (st) => topology(st).bridges.length > 0),
  ecoWonder: star("Fold a Thinking Ecosystem", (st) => hasWonder(st, "ecosystem")),
  lifeWonder: star("Fold a Living Core", (st) => hasWonder(st, "life")),
  // The Undercroft (1.23.0).
  found: (id, name, t) => star(`Find the ${name} by turn ${t}`, (st) => (st.stats.foundAt[id] || 99) <= t),
  allFound: star("Every site found", (st) => {
    const seen = seenSites(st);
    return boardSites(st).every((x) => seen.has(x.id));
  }),
  noChewTwice: star("No link chewed twice", (st) => st.stats.chewedTwice === 0),
  noChew: star("No link ever chewed", (st) => st.stats.chewed === 0),
  sentries: (n) => star(`${n} Sentr${n > 1 ? "ies" : "y"} at most`, (st) => Object.values(st.nodes).filter((x) => x.kind === "sentry").length <= n),
  shafts: (n) => star(`${n} Shafts in use at the end`, (st) => st.plan.features.filter((f) => f.kind === "shaft" && st.links.some((l) => l.to === f.site) && st.links.some((l) => l.from === f.to)).length >= n),
  deepCircuit: star("Finish with a Circuit through both decks", (st) => topology(st).circuits.some((c) => c.some((x) => x[0] === "s") && c.some((x) => x[0] === "u"))),
  cleared: (id, t) => star(`The Nest cleared by turn ${t}`, (st) => (st.stats.cleared[id] || 99) <= t),
  nexusTurns: (n) => star(`A Nexus on ${n} turns`, (st) => st.stats.nexusTurns >= n),
  matchInes: star(`As many shapes at once as Ines's ${INES.shapes}`, (st) => st.stats.shapesPeak >= INES.shapes),
  beatInes: star(`Two more shapes at once than Ines`, (st) => st.stats.shapesPeak >= INES.shapes + 2),
  matchPell: star(`No more parts at once than Pell's ${PELL.parts}`, (st) => st.stats.peak <= PELL.parts),
  beatPell: star(`Fewer parts at once than Pell`, (st) => st.stats.peak < PELL.parts),
  wonders: (n) => star(`${n} different Wonders in one run`, (st) => new Set(st.inventions.flatMap((i) => i.wonders || [])).size >= n),
  // The Belltower (1.24.0).
  beat4Turns: (n) => star(`Something delivered on beat 4, on ${n} turns`, (st) => st.stats.beat4Turns >= n),
  rewinds: (n) => star(`${n} Rewind${n > 1 ? "s" : ""} at most`, (st) => st.stats.rewinds <= n),
  noRewind: star("No Rewind", (st) => st.stats.rewinds === 0),
  metRewinds: (n) => star(`Every goal met, with ${n ? `${n} Rewind${n > 1 ? "s" : ""} at most` : "no Rewind"}`, (st) => allMet(st) && st.stats.rewinds <= n),
  banked: (n) => star(`${n} Moments banked`, (st) => st.stats.banked >= n),
  echoes: (n) => star(`${n} Echoes on the board at the end`, (st) => Object.values(st.nodes).filter((x) => x.kind === "echo").length >= n),
  echoed: (n) => star(`${n} echoes sent`, (st) => st.stats.echoed >= n),
  echoLoop: star("Finish with an Echo loop", (st) => echoLoops(st).length > 0),
  heart: (n) => star(`Fold the Heartspring, with ◆${n} or more left`, (st) => hasWonder(st, "heart") && st.insight >= n),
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
      features: [boiler("boilerA", "s01", "Low Boiler"), boiler("boilerB", "s03", "High Boiler", 2), src("spark", "charge", "s00", "Spark"), src("quarry", "matter", "s02", "Quarry"), term("low", "steam", "s30", "Low Pipe"), term("clinic", "cell", "s31", "Clinic"), term("high", "steam", "s33", "High Pipe", 2)],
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
      features: [src("spark", "charge", "s00", "Spark"), boiler("furnace", "s01", "Furnace"), src("quarry", "matter", "s02", "Quarry"), src("scrap", "matter", "s03", "Scrap Heap"), term("engine", "steam", "s30", "Engine House"), term("clinic", "cell", "s31", "Clinic"), term("foundry", "alloy", "s32", "Foundry"), term("beacon", "signal", "s33", "Beacon", 6)],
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
  // ===== Act III: Lantern Row =====
  {
    id: "c1", act: "lantern", type: "commission", main: true, client: "ida", needs: ["bg"],
    name: "The Lens Grinder's Daughter",
    letter: "My father ground every lens on the Row. His wheel still turns: whatever passes through it comes out Fine, and a Fine piece is worth two plain ones to anyone who knows. Help me keep his customers. — Ida Quell",
    before: [["ida", "The Guild says hand-ground glass is a waste of hours. Father said the hours were the point."], ["tamsin", "Lantern Row works by day and by night. Mind the clocks."]],
    after: [["ida", "Fine, every one. Father would have said so."], ["ida", "Professor Ash at the Observatory wants a word with you. They asked for you by name."]],
    plan: {
      insight: 5, slots: 7, board: WIDE, unlocks: { lens: 1 },
      features: [src("spark", "charge", "s01", "Spark"), src("quarry", "matter", "s03", "Quarry"), term("optician", "charge", "s30", "Optician"), term("clinic", "cell", "s34", "Clinic", 3)],
      turns: [
        turn("The wheel", "Build a Lens Grinder between the Spark and the Optician. It passes one token a beat, ground Fine, and a Fine delivery counts twice.", { spark: 1 }, [goal("optician", "charge", 2)]),
        turn("Spectacles", "The Optician wants one Fine Charge, and will take more besides.", { spark: 3, quarry: 1 }, [fine("optician", "charge", 1), opt("optician", "charge", 3)]),
        turn("The Clinic", "A Clinic opens at the far end of the Row and wants a Cell.", { spark: 3, quarry: 2 }, [goal("clinic", "cell", 1), fine("optician", "charge", 1)]),
        turn("Two for one", "Two Cells, or one Fine Cell: a part that works a Fine token makes something plain, so grind the Cell after the Binder.", { spark: 3, quarry: 2 }, [goal("clinic", "cell", 2), fine("optician", "charge", 1)]),
        turn("A busy shop", "Everyone at once.", { spark: 4, quarry: 3 }, [goal("clinic", "cell", 2), goal("optician", "charge", 3), opt("clinic", "cell", 1, { fine: true })]),
        turn("Ida's own", "The last order of the day: Fine, for the Clinic.", { spark: 4, quarry: 3 }, [fine("clinic", "cell", 1, { reward: 3 }), goal("optician", "charge", 2)]),
      ],
    },
    stars: [S.allGoals, S.fineOnly],
  },
  {
    id: "c2", act: "lantern", type: "commission", main: true, client: "fen", needs: ["c1"],
    name: "Lamplight",
    letter: "The Row's Skylights give Charge only while the sun's up, and my Lamps want it only after dark. What you save in the day is what we see by at night. Reservoirs keep two each overnight. — Fen Lattimer, lamplighter",
    before: [["fen", "Day, night, day, night. The Lamps don't care how you manage it."], ["tamsin", "The nights are getting longer here. Fen says the Guild clock agrees."]],
    after: [["fen", "Lit, end to end. First time this winter."], ["fen", "The Observatory's lamp too. Ash keeps late hours."]],
    plan: {
      insight: 4, slots: 7, board: WIDE,
      features: [skylight("sky", "charge", "s01", "Skylight"), src("coal", "matter", "s03", "Coal Store"), lamp("west", "charge", "s30", "West Lamp"), term("glass", "cell", "s32", "Glassworks"), lamp("east", "charge", "s34", "East Lamp")],
      turns: [
        turn("Afternoon", "Cells for the Glassworks, from the Skylight's Charge and the Coal Store's Matter.", { sky: 3, coal: 1 }, [goal("glass", "cell", 1)]),
        turn("Dusk", "The Lamps are shut by day: whatever you send them waits. A Reservoir keeps two of whatever's in it overnight.", { sky: 3, coal: 1 }, [goal("glass", "cell", 1)]),
        night("First night", "The Skylight is dark. The West Lamp wants a Charge from what you kept.", { coal: 1 }, [goal("west", "charge", 1), opt("east", "charge", 1)]),
        turn("Morning", "Sun again.", { sky: 4, coal: 2 }, [goal("glass", "cell", 1)]),
        night("Second night", "Both Lamps, and the West wants two.", { coal: 2 }, [goal("west", "charge", 2), goal("east", "charge", 1)]),
        turn("Bright day", "A long day: save what you can.", { sky: 6, coal: 2 }, [goal("glass", "cell", 2)]),
        night("Longest night", "Both Lamps, twice.", { coal: 2 }, [goal("west", "charge", 2), goal("east", "charge", 2, { reward: 2 })]),
      ],
    },
    stars: [S.nightsLit, S.carried(8)],
  },
  {
    id: "c3", act: "lantern", type: "commission", main: true, client: "gussie", needs: ["c2"],
    name: "Squeak",
    letter: "Every part wears. Six works and it seizes, and stays seized till Oil gets to it. Oil from my can oils the first working part it reaches; Relays and Reservoirs don't wear, so it passes them by. Inventions wear half as fast. — Gussie Brand",
    before: [["gussie", "Hear that? That's a Binder on its fifth. One more and it's scrap till I've been round."]],
    after: [["gussie", "Not a squeak. You'll put me out of work."], ["gussie", "The Guild's machines never squeak. Nobody's seen them oiled, either."]],
    plan: {
      insight: 4, slots: 7, board: WIDE, wear: true,
      features: [src("spark", "charge", "s00", "Spark"), src("oil", "oil", "s02", "Oil Can"), src("quarry", "matter", "s04", "Quarry"), term("clinic", "cell", "s30", "Clinic"), term("beacon", "signal", "s34", "Beacon", 3)],
      turns: [
        turn("Oiled and ready", "Cells for the Clinic. Each time a part works, it wears.", { spark: 2, quarry: 2 }, [goal("clinic", "cell", 2)]),
        turn("Wearing", "The Oil Can gives one a turn. A part that works three times a turn seizes on its second; one that works twice, on its third.", { spark: 2, quarry: 2, oil: 1 }, [goal("clinic", "cell", 2)]),
        turn("The Beacon", "The Beacon wants a Signal, and a Tuner wears too.", { spark: 3, quarry: 3, oil: 1 }, [goal("clinic", "cell", 1), goal("beacon", "signal", 1)]),
        turn("Grinding", "The same again.", { spark: 3, quarry: 3, oil: 1 }, [goal("clinic", "cell", 1), goal("beacon", "signal", 1)]),
        turn("Long hours", "More Cells.", { spark: 3, quarry: 3, oil: 1 }, [goal("clinic", "cell", 2), goal("beacon", "signal", 1)]),
        turn("Knocking off", "The last of it.", { spark: 3, quarry: 3, oil: 1 }, [goal("clinic", "cell", 1), goal("beacon", "signal", 1, { reward: 2 })]),
      ],
    },
    stars: [S.noSeize, S.oiled(2)],
  },
  {
    id: "c4", act: "lantern", type: "restoration", main: true, client: "ash", needs: ["c3"],
    name: "The Orrery",
    letter: "The Observatory's orrery has stood still for a year. Its Binder and Tuner are joined by an Instant link, the old way, so the Tuner works in the beat the Cell is made. Something's missing between them and the world. Three changes: the Guild won't pay for more. — Professor H. Ash",
    before: [["ash", "Four Wonders, the old texts say. And a fifth they only hint at: a spring that keeps time without taking it."], ["tamsin", "Taking it from where?"], ["ash", "That is the question, isn't it."]],
    after: [["ash", "It turns. And you folded a Wonder doing it: the Clockwork of Time."], ["ash", "Vance studied here, you know. Her pages are in our archive, or were. Some have gone missing."]],
    plan: {
      insight: 4, slots: 7, board: WIDE, budget: 3, unlocks: { instant: 1 },
      features: [src("spark", "charge", "s00", "Spark"), src("quarry", "matter", "s02", "Quarry"), term("orrery", "signal", "s34", "Orrery")],
      prebuilt: {
        nodes: { s11: { kind: "binder" }, s12: { kind: "tuner" }, s23: { kind: "relay", riveted: true } },
        links: [{ from: "s00", to: "s11" }, { from: "s11", to: "s12", up: "instant" }, { from: "s23", to: "s34", riveted: true }],
      },
      turns: [
        turn("Still", "A Signal for the Orrery, and two if you can. Every edit is a change here: a link, a filter, a part.", { spark: 2, quarry: 2 }, [goal("orrery", "signal", 1), opt("orrery", "signal", 2)]),
        turn("A Wonder", "Fold the two parts the Instant link joins, and see what you have.", { spark: 2, quarry: 2 }, [goal("orrery", "signal", 1), opt("orrery", "signal", 2)]),
        turn("The planets", "Two, if you can.", { spark: 2, quarry: 2 }, [goal("orrery", "signal", 1), opt("orrery", "signal", 2)]),
        turn("The moons", "Again.", { spark: 3, quarry: 3 }, [goal("orrery", "signal", 1), opt("orrery", "signal", 2)]),
        turn("Turning", "The Orrery turns for Ash.", { spark: 3, quarry: 3 }, [goal("orrery", "signal", 1, { reward: 3 }), opt("orrery", "signal", 2)]),
      ],
    },
    stars: [S.allGoals, S.wonder],
  },
  {
    id: "c5a", act: "lantern", type: "commission", main: true, client: "opaline", needs: ["c4"], branch: "c5",
    name: "Stained Glass",
    letter: "Three windows for the Chapel of Hours: the Rose wants Cells, the Saint wants Signals, the Lily wants Charge. Each should have something Fine before we're done. And if three parts share their work as one, a Triad, fold them: the chapel would have a mind. — Sister Opaline",
    before: [["opaline", "Every pane catches the light a different way. So should every part."], ["tamsin", "A Triad's three parts, each linked to the other two."]],
    after: [["opaline", "The windows sing. Fine light, all three."], ["opaline", "The Chair of Glass came to see them. Cassius Vane. He asked who taught you to fold."]],
    plan: {
      insight: 6, slots: 7, board: WIDE, unlocks: { lens: 1, triad: 1, reinforced: 3 },
      features: [src("kiln", "cell", "s02", "Kiln"), term("rose", "cell", "s30", "Rose Window"), term("saint", "signal", "s32", "Saint's Window"), term("lily", "charge", "s34", "Lily Window")],
      turns: [
        turn("The Rose", "A Cell for the Rose Window, straight from the Kiln.", { kiln: 2 }, [goal("rose", "cell", 1)]),
        turn("The Saint", "A Signal for the Saint's Window: a Tuner makes one from a Cell.", { kiln: 2 }, [goal("saint", "signal", 1), goal("rose", "cell", 1)]),
        turn("The Lily", "Charge for the Lily Window: a Separator splits a Cell into Charge and Matter. A Binder can put them back together. Link those three each to each, and they make a Triad.", { kiln: 3 }, [goal("lily", "charge", 1), goal("saint", "signal", 1), opt("rose", "cell", 1)]),
        turn("Fine light", "Something Fine for each window before the end: one Lens Grinder can serve them all, a turn at a time.", { kiln: 5 }, [goal("saint", "signal", 1), goal("rose", "cell", 1), opt("lily", "charge", 1)]),
        turn("Evensong", "Two for the Saint.", { kiln: 5 }, [goal("saint", "signal", 2), goal("rose", "cell", 1), opt("lily", "charge", 1)]),
        turn("Consecration", "The chapel opens.", { kiln: 6 }, [goal("saint", "signal", 1, { reward: 2 }), goal("rose", "cell", 2), opt("lily", "charge", 1)]),
      ],
    },
    stars: [S.fineAll, S.ecoWonder],
  },
  {
    id: "c5b", act: "lantern", type: "commission", main: true, client: "rhee", needs: ["c4"], branch: "c5",
    name: "The Nightwatch",
    letter: "My watch posts want Charge after dark, more than the Row can always give. If two deliveries reach a post by routes that share no source and no part, it's Redundant, and a short night there costs us nothing. Twice would be a fine record. — Captain Rhee, the Nightwatch",
    before: [["rhee", "Someone's been at the street lamps. Not thieves. They take nothing but the light."], ["tamsin", "The Guild says it's anarchists."], ["rhee", "The Guild says a lot."]],
    after: [["rhee", "Not a post dark, and not a point of Stability lost. My watch thanks you."], ["rhee", "A Guild carriage stops at the Observatory archive every night. It leaves heavier."]],
    plan: {
      insight: 5, slots: 7, board: WIDE, unlocks: { redundancy: 1 },
      features: [src("spark", "charge", "s00", "Spark"), src("quarry", "matter", "s02", "Quarry"), skylight("sky", "charge", "s04", "Skylight"), lamp("north", "charge", "s30", "North Post"), term("house", "cell", "s32", "Watch House"), lamp("south", "charge", "s34", "South Post")],
      turns: [
        turn("The day watch", "A Cell for the Watch House. The Posts are shut by day.", { spark: 2, quarry: 2, sky: 2 }, [goal("house", "cell", 1)]),
        night("First watch", "Charge for the North Post: the Spark still gives at night, the Skylight doesn't.", { spark: 2, quarry: 1 }, [goal("north", "charge", 1), opt("south", "charge", 1)]),
        turn("Rounds", "Keep some of the Skylight's Charge for tonight: what a Reservoir keeps comes from the Reservoir, not the Spark, so it's a second route.", { spark: 2, quarry: 2, sky: 3 }, [goal("house", "cell", 1)]),
        night("Long watch", "Three for the North Post. Short of it, a Redundant post costs nothing.", { spark: 2, quarry: 1 }, [goal("north", "charge", 3), goal("south", "charge", 1)]),
        turn("Changing the guard", "Two Cells.", { spark: 3, quarry: 3, sky: 4 }, [goal("house", "cell", 2)]),
        night("Dead of night", "A Fault in the middle of the Row, and three for the South Post.", { spark: 2, quarry: 1 }, [goal("north", "charge", 1), goal("south", "charge", 3, { reward: 2 })], { event: { kind: "fault", site: "s22" } }),
      ],
    },
    stars: [S.full(3), S.shielded(2)],
  },
  {
    id: "c6", act: "lantern", type: "duel", main: true, client: "cassius", needs: ["c5a", "c5b"],
    name: "Cassius Vane",
    letter: "They tell me you fold. So do I: inventions inside inventions, rooms inside rooms. The same works, the same eight turns, and we'll compare the deepest thing each of us made. — Cassius Vane, Chair of Glass",
    before: [["cassius", "Anyone can build. Folding is understanding."], ["tamsin", "He's folded two deep on this floor. Nobody's done better."]],
    after: [["cassius", "Deeper than mine. I didn't think the Commons had it in them."], ["cassius", "Ask Penhallow in the archive what Vance was folding when she left the Guild. Ask what's missing."]],
    plan: {
      insight: 5, slots: 7, board: WIDE,
      features: [src("spark", "charge", "s00", "Spark"), src("quarry", "matter", "s02", "Quarry"), src("kiln", "cell", "s04", "Kiln"), term("glass", "signal", "s31", "Glassworks"), term("clinic", "cell", "s33", "Clinic")],
      turns: [
        turn("The challenge", "A Cell for the Clinic, to begin. The deepest invention wins.", { spark: 2, quarry: 2, kiln: 1 }, [goal("clinic", "cell", 1)]),
        turn("Glass", "A Signal for the Glassworks.", { spark: 2, quarry: 2, kiln: 1 }, [goal("glass", "signal", 1), goal("clinic", "cell", 1)]),
        turn("The first fold", "Fold what works: two parts that worked together become one that works in a beat.", { spark: 2, quarry: 2, kiln: 2 }, [goal("glass", "signal", 1), goal("clinic", "cell", 1)]),
        turn("Rooms", "An invention can be folded again, with a part that feeds it or one it feeds.", { spark: 2, quarry: 2, kiln: 2 }, [goal("glass", "signal", 1), goal("clinic", "cell", 1)]),
        turn("Rooms in rooms", "Cassius folds his second.", { spark: 3, quarry: 3, kiln: 2 }, [goal("glass", "signal", 2), goal("clinic", "cell", 1)]),
        turn("Galleries", "More.", { spark: 3, quarry: 3, kiln: 3 }, [goal("glass", "signal", 2), goal("clinic", "cell", 1)]),
        turn("The vault", "Deeper, if you can.", { spark: 3, quarry: 3, kiln: 3 }, [goal("glass", "signal", 2), goal("clinic", "cell", 1)]),
        turn("The judging", "The last turn. Then the comparison.", { spark: 3, quarry: 3, kiln: 3 }, [goal("glass", "signal", 2, { reward: 3 }), goal("clinic", "cell", 1)]),
      ],
    },
    stars: [S.depth(CASSIUS.depth, `As deep as Cassius's: ${CASSIUS.depth} folds`), S.depth(CASSIUS.depth + 1, "One fold deeper than Cassius")],
  },
  {
    id: "c7", act: "lantern", type: "trial", main: false, client: "gussie", needs: ["c6"],
    name: "Oil Shortage",
    letter: "A Guild trial, and a mean one: the Oil Can gives one a turn, the works run hard, and every part wears. Nothing seizes, and ◆10 left in the purse at the end. Inventions wear half as fast, if that helps. — Gussie",
    before: [["gussie", "The Guild bought up the Row's oil. Every drop. Ask them why."]],
    after: [["gussie", "Not one seized. I'll write it up for the Guild, and send them the bill."], ["tamsin", "Ash wants us at the Observatory. Now. Something's been found in the archive."]],
    plan: {
      insight: 5, slots: 7, board: WIDE, wear: true,
      features: [src("spark", "charge", "s00", "Spark"), src("oil", "oil", "s02", "Oil Can"), src("quarry", "matter", "s04", "Quarry"), term("clinic", "cell", "s30", "Clinic"), term("beacon", "signal", "s34", "Beacon")],
      turns: [
        turn("Dry", "A Cell for the Clinic. No Oil yet.", { spark: 2, quarry: 2 }, [goal("clinic", "cell", 1)]),
        turn("A drop", "One Oil a turn from here on. A Signal for the Beacon.", { spark: 3, quarry: 3, oil: 1 }, [goal("clinic", "cell", 1), goal("beacon", "signal", 1)]),
        turn("Hard running", "Two Signals. A new invention is a new part: it starts with no Wear at all.", { spark: 3, quarry: 3, oil: 1 }, [goal("beacon", "signal", 2), opt("clinic", "cell", 1)]),
        turn("Harder", "Two of each.", { spark: 4, quarry: 4, oil: 1 }, [goal("beacon", "signal", 2), goal("clinic", "cell", 2)]),
        turn("Grinding on", "The same.", { spark: 4, quarry: 4, oil: 1 }, [goal("beacon", "signal", 2), goal("clinic", "cell", 2)]),
        turn("Squealing", "Again.", { spark: 4, quarry: 4, oil: 1 }, [goal("beacon", "signal", 2), goal("clinic", "cell", 2)]),
        turn("Last drops", "The end of the trial.", { spark: 4, quarry: 4, oil: 1 }, [goal("beacon", "signal", 2, { reward: 2 }), goal("clinic", "cell", 2)]),
      ],
    },
    stars: [S.noSeize, S.left(10)],
  },
  {
    id: "c8", act: "lantern", type: "commission", main: true, client: "penhallow", needs: ["c6"],
    name: "The Missing Pages",
    letter: "Two works share this floor and nothing else: my archive's reading room on the west side, Professor Ash's telescope on the east. One part, fed by both and the only thing joining them, works twice as hard: a Bridge. And while you work, read what we found in the stacks. — T. Penhallow, Archivist",
    before: [["penhallow", "Vance's missing pages. They were filed under the wrong year, by someone who meant them to be lost."], ["ash", "Read them aloud. Slowly."]],
    after: [["penhallow", "\"The Regulator does not keep time. It takes it. It is wound by drawing hours from the districts, and the Guild sells what it takes as Guild Time.\""], ["ash", "Brasswick runs slow because it is being drained. The Steamworks' short hours, the Row's long nights. All of it, wound into one clock."], ["tamsin", "And Vance found out."], ["ash", "And then Vance disappeared."]],
    plan: {
      insight: 5, slots: 7, board: WIDE, unlocks: { bridge: 3 },
      features: [src("spark", "charge", "s00", "Spark"), src("quarry", "matter", "s01", "Quarry"), src("kiln", "cell", "s04", "Kiln"), term("reading", "cell", "s30", "Reading Room"), term("telescope", "signal", "s34", "Telescope")],
      turns: [
        turn("The reading room", "Cells for the archive's reading room, on the west side.", { spark: 2, quarry: 2 }, [goal("reading", "cell", 1)]),
        turn("The telescope", "A Signal for Ash's telescope, on the east side. The Kiln gives Cells.", { spark: 2, quarry: 2, kiln: 2 }, [goal("telescope", "signal", 1), goal("reading", "cell", 1)]),
        turn("A Bridge", "Bridges arrive. A part fed by both sides that is the only join between them works twice a beat all turn, and its links carry two.", { spark: 2, quarry: 2, kiln: 2 }, [goal("telescope", "signal", 2), goal("reading", "cell", 1)]),
        turn("Filed wrongly", "Three Signals.", { spark: 3, quarry: 3, kiln: 2 }, [goal("telescope", "signal", 3), goal("reading", "cell", 1)]),
        turn("The wrong year", "Four.", { spark: 3, quarry: 3, kiln: 3 }, [goal("telescope", "signal", 4), goal("reading", "cell", 1)]),
        turn("Read aloud", "The last pages.", { spark: 3, quarry: 3, kiln: 3 }, [goal("telescope", "signal", 4, { reward: 3 }), goal("reading", "cell", 1)]),
      ],
    },
    stars: [S.allGoals, S.bridge],
  },
  {
    id: "c9", act: "lantern", type: "commission", main: true, client: "ida", needs: ["c8"],
    name: "The Kaleidoscope",
    letter: "Father's last commission: a kaleidoscope for the Observatory, Fine Signals only, and fast, because each must pass my wheel and still arrive in time. Fold what works, then fold it again. Rooms in rooms, he called it. — Ida Quell",
    before: [["ida", "A Signal made the long way is too slow to grind. A folded one isn't."], ["ash", "If the Regulator takes time, we must learn to make things that need less of it."]],
    after: [["ida", "Look through it. Every piece Fine."], ["ash", "The lighthouse at World's End keeps the Row's last free hours. The Guild wants it dark by the Festival. Will you go?"]],
    plan: {
      insight: 5, slots: 7, board: WIDE, unlocks: { lens: 1 },
      features: [src("spark", "charge", "s00", "Spark"), src("quarry", "matter", "s02", "Quarry"), src("kiln", "cell", "s04", "Kiln"), term("clinic", "cell", "s30", "Clinic"), term("scope", "signal", "s33", "Kaleidoscope")],
      turns: [
        turn("Father's bench", "A Cell for the Clinic.", { spark: 2, quarry: 2, kiln: 1 }, [goal("clinic", "cell", 1)]),
        turn("The first piece", "A Signal for the Kaleidoscope.", { spark: 2, quarry: 2, kiln: 1 }, [goal("scope", "signal", 1), goal("clinic", "cell", 1)]),
        turn("Too slow", "Binder, Tuner, Lens Grinder: three beats, and a Signal made that way arrives too late. Fold the Binder and Tuner into one.", { spark: 2, quarry: 2, kiln: 1 }, [goal("scope", "signal", 1), goal("clinic", "cell", 1)]),
        turn("Fine pieces", "A Fine Signal from here on. A Lens Grinder passes one a beat, and a Fine piece counts twice.", { spark: 2, quarry: 2, kiln: 2 }, [fine("scope", "signal", 1), goal("clinic", "cell", 1)]),
        turn("Turning", "Fold again, with a part that feeds your invention: it must give it everything it works on.", { spark: 3, quarry: 3, kiln: 2 }, [goal("clinic", "cell", 1), opt("scope", "signal", 1, { fine: true })]),
        turn("Patterns", "Two pieces, or one Fine.", { spark: 3, quarry: 3, kiln: 2 }, [fine("scope", "signal", 1), goal("scope", "signal", 2), goal("clinic", "cell", 1)]),
        turn("Rooms in rooms", "And again.", { spark: 3, quarry: 3, kiln: 3 }, [fine("scope", "signal", 1), goal("clinic", "cell", 1)]),
        turn("For the Observatory", "The last turn, and three pieces' worth if you can.", { spark: 3, quarry: 3, kiln: 3 }, [fine("scope", "signal", 1, { reward: 3 }), goal("clinic", "cell", 1), opt("scope", "signal", 3)]),
      ],
    },
    stars: [S.depth(2), S.depth(3)],
  },
  {
    id: "cg", act: "lantern", type: "grand", main: true, client: "nell", needs: ["c9"],
    name: "The Lighthouse at World's End",
    letter: "The lighthouse keeps the Row's last free hours: it runs on nobody's clock but its own. The Guild wants it dark by the Festival. Build by day, light it Fine by night, then hold it through the storms. Twelve turns, in three movements. — Nell Marrow, keeper",
    before: [["nell", "My lamp has never once gone dark. Not in forty years."], ["ash", "The old texts say a Living Core is a loop that makes the heart of things, with a spark beside it. If anything could keep time without taking it..."], ["tamsin", "Storms coming in off the sea. And Guild boats."]],
    after: [["nell", "Lit, every night, storm or none."], ["ash", "Vance's last page, in Nell's log: she came here before she vanished. She was going down, under the city, to the Regulator's roots."], ["tamsin", "Then so are we."]],
    plan: {
      insight: 6, slots: 7, board: WIDE, movements: [1, 5, 9],
      unlocks: { lens: 1, synchronizer: 5, catalyst: 5, circuit: 5, insulated: 9 },
      features: [src("spark", "charge", "s00", "Spark"), src("quarry", "matter", "s02", "Quarry"), skylight("sky", "charge", "s04", "Skylight"), term("house", "cell", "s30", "Keeper's House"), lamp("lamp", "signal", "s34", "Great Lamp")],
      turns: [
        turn("I. Landfall", "A Cell for the Keeper's House.", { spark: 2, quarry: 2, sky: 2 }, [goal("house", "cell", 1)]),
        turn("I. The tower", "The Great Lamp is shut by day. Make Signals now and keep them: a Reservoir keeps two overnight.", { spark: 2, quarry: 2, sky: 2 }, [goal("house", "cell", 1)]),
        night("I. First light", "Night: a Signal for the Great Lamp.", { spark: 2, quarry: 2 }, [goal("lamp", "signal", 1), opt("house", "cell", 1)]),
        turn("I. Morning", "The first movement ends.", { spark: 3, quarry: 3, sky: 3 }, [goal("house", "cell", 1)]),
        night("II. Fine light", "The second movement: the Lamp wants its Signal Fine. Synchronizers, Catalysts and Circuits arrive.", { spark: 3, quarry: 3 }, [fine("lamp", "signal", 1), opt("house", "cell", 1)]),
        turn("II. Mending", "Two Cells.", { spark: 3, quarry: 4, sky: 3 }, [goal("house", "cell", 2)]),
        night("II. Long night", "Fine, and two pieces' worth.", { spark: 3, quarry: 3 }, [fine("lamp", "signal", 1), goal("lamp", "signal", 2), opt("house", "cell", 1)]),
        turn("II. Last calm", "The second movement ends. Storms are coming.", { spark: 3, quarry: 4, sky: 4 }, [goal("house", "cell", 2)]),
        night("III. The storm", "The third movement: a Storm over the Great Lamp. Only Insulated links reach it, and they arrive now.", { spark: 3, quarry: 3 }, [fine("lamp", "signal", 1), opt("house", "cell", 1)], { event: { kind: "storm", at: "lamp" } }),
        turn("III. Lull", "A grey day.", { spark: 4, quarry: 4, sky: 2 }, [goal("house", "cell", 2)]),
        night("III. Gale", "The storm again.", { spark: 3, quarry: 3 }, [fine("lamp", "signal", 1), goal("lamp", "signal", 2), opt("house", "cell", 1)], { event: { kind: "storm", at: "lamp" } }),
        night("III. World's End", "The Grand Work: the longest night, and the worst of the storm.", { spark: 4, quarry: 4 }, [fine("lamp", "signal", 1, { reward: 3 }), goal("lamp", "signal", 2), goal("house", "cell", 1)], { event: { kind: "storm", at: "lamp" }, grand: true }),
      ],
    },
    stars: [S.nightsLit, S.lifeWonder],
  },
  // ===== Act IV: The Undercroft =====
  {
    id: "d1", act: "undercroft", type: "commission", main: true, client: "kit", needs: ["cg"],
    name: "Down the Stair",
    letter: "Nobody goes down the Undercroft stair without a light, and nobody sees far with one. You'll only build where you can see, and you'll see a site once you build or link next to it. Lanterns light two sites round. There's said to be a coal seam down there somewhere. — Kit Wick, guide",
    before: [["kit", "Mind the third step. And the fourth. Mind all of them, really."], ["tamsin", "Vance came down here. Nell's log says so."]],
    after: [["kit", "You found the seam! Nobody's worked it since the Guild sealed the stair."], ["kit", "There are scratches in the walls further down. Little ones. Like something small is looking for a way out."]],
    plan: {
      insight: 5, slots: 8, board: WIDE, fog: true, unlocks: { lantern: 1 },
      features: [src("spark", "charge", "s00", "Spark"), hide(src("seam", "matter", "s13", "Coal Seam")), term("landing", "charge", "s30", "Landing"), term("pump", "cell", "s34", "Pump Room", 3)],
      turns: [
        turn("The stair", "Charge to the Landing. Only what you can see can be built on or linked to: build or link next to the dark, and it's found.", { spark: 2 }, [goal("landing", "charge", 1)]),
        turn("A Lantern", "A Lantern lights everything two sites round, for good. It takes no links.", { spark: 2 }, [goal("landing", "charge", 2)]),
        turn("The Pump Room", "The Pump Room wants a Cell: Matter is somewhere in the dark.", { spark: 3, seam: 2 }, [goal("pump", "cell", 1), opt("landing", "charge", 1)]),
        turn("Deeper", "The same again.", { spark: 3, seam: 2 }, [goal("pump", "cell", 1), goal("landing", "charge", 1)]),
        turn("Damp", "Two Cells.", { spark: 3, seam: 3 }, [goal("pump", "cell", 2), opt("landing", "charge", 1)]),
        turn("Dripping", "Two Cells, and Charge for the Landing.", { spark: 4, seam: 3 }, [goal("pump", "cell", 2), goal("landing", "charge", 1)]),
        turn("The dark below", "The same.", { spark: 4, seam: 3 }, [goal("pump", "cell", 2), goal("landing", "charge", 1)]),
        turn("Up the stair", "The last of it.", { spark: 4, seam: 3 }, [goal("pump", "cell", 2, { reward: 2 }), goal("landing", "charge", 1)]),
      ],
    },
    stars: [S.found("seam", "Coal Seam", 3), S.allFound],
  },
  {
    id: "d2", act: "undercroft", type: "commission", main: true, client: "grue", needs: ["d1"],
    name: "Something in the Walls",
    letter: "Mites. Clockwork, size of a thumbnail, and they chew. Each turn some walk a route, and the routes are known a turn ahead if you know how to listen. A link they cross carries nothing all turn. Move your links out of the way, or they'll go hungry on your Cells. — Ottilie Grue, ratcatcher",
    before: [["grue", "Rats I understand. These have keyholes in their backs."], ["tamsin", "Someone winds them."]],
    after: [["grue", "Not one link chewed twice. They'll go and bother someone else."], ["grue", "The keys in their backs turn the wrong way. Whoever winds them winds backwards."]],
    plan: {
      insight: 5, slots: 8, board: WIDE,
      features: [src("spark", "charge", "s00", "Spark"), src("quarry", "matter", "s04", "Quarry"), term("lamp", "charge", "s30", "Gallery Lamp"), term("house", "cell", "s34", "Pump House")],
      turns: [
        turn("Quiet", "A Cell for the Pump House.", { spark: 2, quarry: 2 }, [goal("house", "cell", 1)]),
        turn("Scratching", "A Mite crosses the board this turn: its walk is drawn. A link it crosses carries nothing all turn.", { spark: 2, quarry: 2 }, [goal("house", "cell", 1), opt("lamp", "charge", 1)], { mites: [["s10", "s11", "s12", "s13"]] }),
        turn("The Gallery", "Charge for the Gallery Lamp too. Next turn's walks are in the forecast.", { spark: 3, quarry: 2 }, [goal("house", "cell", 1), goal("lamp", "charge", 1)], { mites: [["s24", "s23", "s22", "s21"]] }),
        turn("Along the wall", "A link that ends where a Mite walks is safe: it only chews what it crosses.", { spark: 3, quarry: 2 }, [goal("house", "cell", 1), goal("lamp", "charge", 1)], { mites: [["s20", "s21", "s22", "s23"]] }),
        turn("Down the middle", "Straight down the middle.", { spark: 3, quarry: 3 }, [goal("house", "cell", 1), opt("lamp", "charge", 1)], { mites: [["s02", "s12", "s22"]] }),
        turn("Further over", "And again, further over.", { spark: 3, quarry: 3 }, [goal("house", "cell", 1), goal("lamp", "charge", 1)], { mites: [["s03", "s13", "s23"]] }),
        turn("Two at once", "Two Mites, two walks.", { spark: 3, quarry: 3 }, [goal("house", "cell", 1), goal("lamp", "charge", 1)], { mites: [["s10", "s11", "s12"], ["s24", "s23", "s22"]] }),
        turn("Gone quiet", "The last turn, and no Mites at all.", { spark: 4, quarry: 4 }, [goal("house", "cell", 2, { reward: 2 }), goal("lamp", "charge", 1)]),
      ],
    },
    stars: [S.noChewTwice, S.full(3)],
  },
  {
    id: "d3", act: "undercroft", type: "commission", main: true, client: "grue", needs: ["d2"],
    name: "Sentries",
    letter: "A Sentry is a little brass watchman. Mites won't come next to one: a Mite that's headed that way stops where it stands. Put one where their walks cross and you'll save yourself a lot of rewiring. — Grue",
    before: [["grue", "My old dog did the same job. Ate less, too."]],
    after: [["grue", "Not a link chewed. I'll take a Sentry home for the larder."], ["ines", "Neat work. I survey the Undercroft for the Guild: Ines Lark. Come and see me when you're done with the vermin."]],
    plan: {
      insight: 5, slots: 8, board: WIDE, unlocks: { sentry: 1 },
      features: [src("spark", "charge", "s00", "Spark"), src("quarry", "matter", "s02", "Quarry"), src("kiln", "cell", "s04", "Kiln"), term("lamp", "signal", "s31", "Signal Lamp"), term("house", "cell", "s34", "Pump House")],
      turns: [
        turn("Watchmen", "A Sentry: Mites won't come next to it. It takes no links.", { spark: 2, quarry: 2, kiln: 1 }, [goal("house", "cell", 1)], { mites: [["s20", "s21", "s22"]] }),
        turn("From the crack", "Cells and a Signal.", { spark: 2, quarry: 2, kiln: 2 }, [goal("house", "cell", 1), goal("lamp", "signal", 1)], { mites: [["s20", "s21", "s22", "s23"]] }),
        turn("Doubling back", "The same.", { spark: 2, quarry: 2, kiln: 2 }, [goal("house", "cell", 1), goal("lamp", "signal", 1)], { mites: [["s20", "s21", "s11", "s12", "s13"]] }),
        turn("Upward", "Two Cells.", { spark: 3, quarry: 3, kiln: 2 }, [goal("house", "cell", 2), goal("lamp", "signal", 1)], { mites: [["s20", "s10", "s11", "s12", "s13"]] }),
        turn("A second crack", "A Mite from the other wall too.", { spark: 3, quarry: 3, kiln: 2 }, [goal("house", "cell", 2), goal("lamp", "signal", 1)], { mites: [["s20", "s21", "s22"], ["s24", "s23", "s22"]] }),
        turn("Swarming", "Two Signals.", { spark: 3, quarry: 3, kiln: 2 }, [goal("house", "cell", 1), goal("lamp", "signal", 2)], { mites: [["s20", "s21", "s22", "s23", "s24"], ["s24", "s14", "s13"]] }),
        turn("Last of them", "The end of the job.", { spark: 3, quarry: 3, kiln: 3 }, [goal("house", "cell", 2, { reward: 2 }), goal("lamp", "signal", 1)], { mites: [["s20", "s21", "s11", "s12"], ["s24", "s23", "s13"]] }),
      ],
    },
    stars: [S.sentries(1), S.noChew],
  },
  {
    id: "d4", act: "undercroft", type: "commission", main: true, client: "ines", needs: ["d3"],
    name: "The Two Decks",
    letter: "The Undercroft has two decks, one over the other, and the Guild's old Shafts join them. What goes down a Shaft arrives on the other deck a beat later. Links can't cross between decks. The slots are the same slots, whichever deck you build on. Show me you can work both. — Ines Lark, Chair of the Undercroft surveys",
    before: [["ines", "Everything down here is a shape, if you look. A loop, a triangle, a bridge."], ["tamsin", "She's a Chair. Like Pike, Magda, Cassius."], ["ines", "Unlike them, I'm curious."]],
    after: [["ines", "Up and down and round again. You see it too."], ["ines", "The Drowned Pumps are on my survey. The pumpman won't let the Guild near them. He might let you."]],
    plan: {
      insight: 5, slots: 8, board: WIDE, decks: true, unlocks: { circuit: 4, twoway: 4 },
      features: [src("spark", "charge", "s00", "Spark"), src("quarry", "matter", "s04", "Quarry"), shaft("down", "s21", "u21", "Down Shaft"), shaft("up", "u23", "s23", "Up Shaft"), src("seep", "matter", "u03", "Seep"), term("cistern", "cell", "u30", "Cistern"), term("works", "signal", "s33", "Upper Works", 3)],
      turns: [
        turn("Going down", "The Cistern is on the lower deck: switch decks to see it. There's Matter down there, but no Charge: send the Spark's down the Down Shaft.", { spark: 2, quarry: 1, seep: 2 }, [goal("cistern", "cell", 1)]),
        turn("A beat later", "A Shaft takes a beat: what reaches its mouth leaves its foot the next beat.", { spark: 2, quarry: 1, seep: 2 }, [goal("cistern", "cell", 1)]),
        turn("Upstairs", "The Upper Works want a Signal. The slots are the same slots, on either deck.", { spark: 3, quarry: 2, seep: 2 }, [goal("works", "signal", 1), goal("cistern", "cell", 1)]),
        turn("Round", "Circuits arrive: a loop of links through two parts that make things. A loop can run down one Shaft and up the other.", { spark: 3, quarry: 2, seep: 2 }, [goal("works", "signal", 1), goal("cistern", "cell", 1)]),
        turn("Both decks", "The same, on both decks.", { spark: 3, quarry: 2, seep: 3 }, [goal("works", "signal", 1), goal("cistern", "cell", 1)]),
        turn("Busy", "Two Signals above, if you can.", { spark: 4, quarry: 3, seep: 3 }, [goal("works", "signal", 1), goal("cistern", "cell", 1), opt("works", "signal", 2)]),
        turn("The survey", "Ines writes it up.", { spark: 4, quarry: 3, seep: 3 }, [goal("works", "signal", 1, { reward: 2 }), goal("cistern", "cell", 1)]),
      ],
    },
    stars: [S.shafts(2), S.deepCircuit],
  },
  {
    id: "d5", act: "undercroft", type: "restoration", main: true, client: "moss", needs: ["d4"],
    name: "The Drowned Pumps",
    letter: "The Drowned Pumps kept the Undercroft dry for a hundred years. The Guild let them flood. The Binder and its Relay are riveted, the old way; the rest is yours to mend, five changes and no more, and every edit counts. Something down in the dark is gurgling. — Moss Underhill, pumpman",
    before: [["moss", "I've kept these pumps since before the Guild had a Chair for the Undercroft. They'll not touch them while I'm breathing."], ["tamsin", "We're not the Guild."], ["moss", "No. You're worse. You're curious."]],
    after: [["moss", "Listen to that. Dry as a sermon."], ["moss", "Grue's found a Nest by the old cistern. And there's a vault under the Echo Stair that sings when you walk in it. Ines wants it surveyed."]],
    plan: {
      insight: 5, slots: 8, board: WIDE, fog: true, budget: 5, unlocks: { lantern: 1 },
      features: [src("spark", "charge", "s00", "Spark"), src("quarry", "matter", "s02", "Quarry"), term("drain", "charge", "s20", "Drain"), hide(term("sump", "cell", "s30", "Sump")), term("pumps", "cell", "s34", "Pump Engine")],
      prebuilt: {
        nodes: { s11: { kind: "binder", riveted: true }, s22: { kind: "relay", riveted: true } },
        links: [{ from: "s00", to: "s11", riveted: true }, { from: "s02", to: "s11", riveted: true }, { from: "s11", to: "s22", riveted: true }],
      },
      turns: [
        turn("Flooded", "A Cell for the Pump Engine. Every edit is a change here, a link as much as a part.", { spark: 2, quarry: 2 }, [goal("pumps", "cell", 1)]),
        turn("Draining", "The Drain takes Charge, if you want to spare it some.", { spark: 3, quarry: 2 }, [goal("pumps", "cell", 1), opt("drain", "charge", 1)]),
        turn("Gurgling", "Something below the Drain wants Cells. Find it.", { spark: 3, quarry: 3 }, [goal("pumps", "cell", 1), opt("sump", "cell", 1, { reward: 2 }), opt("drain", "charge", 1)]),
        turn("The Sump", "The Sump must drain now, or the pumps flood again.", { spark: 3, quarry: 3 }, [goal("pumps", "cell", 1), goal("sump", "cell", 1, { reward: 2 })]),
        turn("Pumping", "The same.", { spark: 3, quarry: 3 }, [goal("pumps", "cell", 1), goal("sump", "cell", 1, { reward: 2 }), opt("drain", "charge", 1)]),
        turn("Low water", "And again.", { spark: 4, quarry: 3 }, [goal("pumps", "cell", 1), goal("sump", "cell", 1, { reward: 2 }), opt("drain", "charge", 1)]),
        turn("Dry", "The last of the flood.", { spark: 4, quarry: 3 }, [goal("pumps", "cell", 1, { reward: 2 }), goal("sump", "cell", 1, { reward: 2 }), opt("drain", "charge", 1)]),
      ],
    },
    stars: [S.changes(3), S.allGoals],
  },
  {
    id: "d6a", act: "undercroft", type: "commission", main: true, client: "grue", needs: ["d5"], branch: "d6",
    name: "The Mite Queen",
    letter: "Found it: a Nest, under the old cistern, and it breeds. More Mites every turn, and here every part wears, so one they walk over gains two Wear. Three Oil down its throat and it's done for. You'll want Oil for your parts too. Choose. — Grue",
    before: [["grue", "Every Mite in the Undercroft comes out of a hole like this one."], ["tamsin", "Someone built a Nest?"], ["grue", "Someone built a factory."]],
    after: [["grue", "Quiet. Listen to it. Quiet."], ["grue", "There was a key in the Nest, an old one, filed down. It's marked with a V."]],
    plan: {
      insight: 5, slots: 8, board: WIDE, wear: true,
      features: [src("spark", "charge", "s00", "Spark"), src("quarry", "matter", "s01", "Quarry"), src("oil", "oil", "s02", "Oil Can", 2), src("kiln", "cell", "s04", "Kiln", 3), nest("nest", "s22", "Nest"), term("clinic", "cell", "s30", "Clinic"), term("beacon", "signal", "s34", "Beacon", 3)],
      turns: [
        turn("The Nest", "Mites walk out of the Nest each turn. In this job a part they walk over gains two Wear.", { spark: 2, quarry: 1 }, [goal("clinic", "cell", 1)], { mites: [["s22", "s21", "s20"]] }),
        turn("Oil", "The Oil Can gives one a turn. Three Oil delivered to the Nest clears it, and its Mites stop coming.", { spark: 2, quarry: 1, oil: 1 }, [goal("clinic", "cell", 1)], { mites: [["s22", "s12", "s13"]] }),
        turn("Breeding", "Two walks now. The Beacon wants a Signal: the Kiln gives Cells.", { spark: 2, quarry: 1, kiln: 1, oil: 1 }, [goal("clinic", "cell", 1), goal("beacon", "signal", 1)], { mites: [["s22", "s23", "s24"], ["s22", "s21", "s11"]] }),
        turn("More", "The Nest keeps breeding.", { spark: 2, quarry: 1, kiln: 1, oil: 1 }, [goal("clinic", "cell", 1), goal("beacon", "signal", 1)], { mites: [["s22", "s32", "s31"], ["s22", "s12", "s02"]] }),
        turn("Three walks", "Three.", { spark: 2, quarry: 1, kiln: 1, oil: 1 }, [goal("clinic", "cell", 1), goal("beacon", "signal", 1)], { mites: [["s22", "s21", "s20"], ["s22", "s23", "s13"], ["s22", "s31", "s30"]] }),
        turn("Swarm", "Three more.", { spark: 3, quarry: 2, kiln: 1, oil: 1 }, [goal("clinic", "cell", 2), goal("beacon", "signal", 1)], { mites: [["s22", "s11", "s10"], ["s22", "s23", "s33"], ["s22", "s32", "s33"]] }),
        turn("The Queen", "Everything she has.", { spark: 3, quarry: 2, kiln: 1, oil: 1 }, [goal("clinic", "cell", 2), goal("beacon", "signal", 1)], { mites: [["s22", "s21", "s30"], ["s22", "s12", "s03"], ["s22", "s23", "s24", "s34"]] }),
        turn("Last of the brood", "The end of the job.", { spark: 3, quarry: 2, kiln: 1, oil: 1 }, [goal("clinic", "cell", 2, { reward: 2 }), goal("beacon", "signal", 1)], { mites: [["s22", "s11", "s01"], ["s22", "s32", "s31"], ["s22", "s23", "s13", "s14"]] }),
      ],
    },
    stars: [S.cleared("nest", 6), S.noSeize],
  },
  {
    id: "d6b", act: "undercroft", type: "commission", main: true, client: "ines", needs: ["d5"], branch: "d6",
    name: "The Echoing Vault",
    letter: "There's a vault under the Echo Stair that hums when you walk in. My survey says there's a kiln in it nobody has seen since the Guild sealed it. Find it. Then make something that draws on all three kinds of source at once, a Nexus: an invention that works on Charge, Matter and the kiln's Cells together works twice as hard. — Ines Lark",
    before: [["ines", "A Nexus is my favourite shape. Everything meets in one place."], ["tamsin", "That's not a shape. That's a crossroads."], ["ines", "Every crossroads is a shape."]],
    after: [["ines", "Hear that? The vault's singing back."], ["ines", "My Chair wants a contest, the old Guild way: shapes against shapes. Don't make me look bad. Make me look good."]],
    plan: {
      insight: 6, slots: 8, board: WIDE, fog: true, unlocks: { lantern: 1, synchronizer: 3, insulated: 3, nexus: 3 },
      features: [src("spark", "charge", "s00", "Spark"), src("quarry", "matter", "s02", "Quarry"), hide(src("kiln", "cell", "s33", "Vault Kiln")), { ...term("echo", "signal", "s30", "Echo Stair"), accepts: ["cell", "signal"] }, term("heart", "core", "s34", "Vault Heart", 4)],
      turns: [
        turn("The Echo Stair", "A Cell for the Echo Stair, and next turn a Signal.", { spark: 2, quarry: 2, kiln: 1 }, [goal("echo", "cell", 1)]),
        turn("Humming", "A Signal for the Echo Stair. The Vault Kiln is somewhere in the dark, east and down.", { spark: 2, quarry: 2, kiln: 2 }, [goal("echo", "signal", 1)]),
        turn("The kiln", "Synchronizers, Insulated links and Nexus arrive. A Synchronizer joins a Cell and a Signal into a Core, in the same beat.", { spark: 2, quarry: 2, kiln: 3 }, [opt("echo", "signal", 1)]),
        turn("The Heart", "The Vault Heart wants a Core: Cores cross only Insulated links. Fold the Tuner and Synchronizer, and it works in one beat.", { spark: 3, quarry: 3, kiln: 3 }, [goal("heart", "core", 1), opt("echo", "signal", 1)]),
        turn("A crossroads", "A Nexus: an invention that works on what came from all three kinds of source, a Charge, a Matter and a Cell, works twice a beat.", { spark: 3, quarry: 3, kiln: 3 }, [goal("heart", "core", 1)]),
        turn("Singing", "A Core, and two if you can.", { spark: 3, quarry: 3, kiln: 3 }, [goal("heart", "core", 1), opt("heart", "core", 2)]),
        turn("Resonance", "The same.", { spark: 3, quarry: 3, kiln: 3 }, [goal("heart", "core", 1), opt("heart", "core", 2)]),
        turn("The survey", "Ines writes the vault into her survey.", { spark: 4, quarry: 4, kiln: 4 }, [goal("heart", "core", 1, { reward: 3 }), opt("heart", "core", 2)]),
      ],
    },
    stars: [S.found("kiln", "Vault Kiln", 3), S.nexusTurns(3)],
  },
  {
    id: "d7", act: "undercroft", type: "duel", main: true, client: "ines", needs: ["d6a", "d6b"],
    name: "Ines Lark",
    letter: "The Guild's contest for the Undercroft Chair, the old way: the same works, the same eight turns, and we count shapes. A Triad, a Circuit, a Redundant terminal, a Bridge, a Nexus: each one your network makes at once counts one. The most at once wins. — Ines Lark",
    before: [["ines", `I made ${INES.shapes} at once, the last time anyone asked. Nobody has asked since.`], ["tamsin", "She's not trying to beat you. She wants to see what you see."]],
    after: [["ines", "More than mine. I'll write that in the survey, in ink."], ["ines", "Something you should know. The Mites: I've mapped every walk for a year. They all lead to the same place, the Regulator's roots. Someone's sending them there. Someone who knows the way."]],
    plan: {
      insight: 6, slots: 8, board: WIDE, unlocks: { triad: 1, circuit: 1, redundancy: 1, twoway: 1, bridge: 3, synchronizer: 3, nexus: 3 },
      features: [src("spark", "charge", "s00", "Spark"), src("quarry", "matter", "s02", "Quarry"), src("kiln", "cell", "s04", "Kiln"), term("clinic", "cell", "s30", "Clinic"), term("lamp", "signal", "s32", "Survey Lamp"), term("depot", "charge", "s34", "Depot")],
      turns: [
        turn("The contest", "A Cell for the Clinic. Shapes count from the first turn.", { spark: 2, quarry: 2, kiln: 1 }, [goal("clinic", "cell", 1)]),
        turn("A Triad", "Three parts that make things, each linked to the other two: a Triad. A Separator splits a Cell back into Charge and Matter.", { spark: 2, quarry: 2, kiln: 1 }, [goal("clinic", "cell", 1), opt("depot", "charge", 1)]),
        turn("The Survey Lamp", "A Signal for the Survey Lamp. Bridges, Synchronizers and Nexus arrive.", { spark: 3, quarry: 3, kiln: 2 }, [goal("lamp", "signal", 1), goal("clinic", "cell", 1)]),
        turn("Two routes", "A terminal fed by two routes that share no source and no part is Redundant.", { spark: 3, quarry: 3, kiln: 3 }, [goal("lamp", "signal", 1), goal("clinic", "cell", 1)]),
        turn("Crossroads", "A part that works on what came from all three kinds of source is a Nexus.", { spark: 3, quarry: 3, kiln: 4 }, [goal("lamp", "signal", 1), goal("clinic", "cell", 1), opt("depot", "charge", 1)]),
        turn("Counting", "The judges count.", { spark: 3, quarry: 3, kiln: 4 }, [goal("lamp", "signal", 1), goal("clinic", "cell", 2)]),
        turn("Recounting", "And count again.", { spark: 4, quarry: 4, kiln: 4 }, [goal("lamp", "signal", 1), goal("clinic", "cell", 2), opt("depot", "charge", 1)]),
        turn("The Chair", "The last turn of the contest.", { spark: 4, quarry: 4, kiln: 4 }, [goal("lamp", "signal", 1, { reward: 3 }), goal("clinic", "cell", 2)]),
      ],
    },
    stars: [S.matchInes, S.beatInes],
  },
  {
    id: "d8", act: "undercroft", type: "trial", main: false, client: "kit", needs: ["d7"],
    name: "Lights Out",
    letter: "A Guild trial, the Undercroft way: no Lanterns at all, Mites in the walls, and the whole floor in the dark. Find every site by feel, keep ◆8 in your purse, and don't get chewed. There's a cache down there that pays well, if you find it. — Kit Wick",
    before: [["kit", "I learned the stair in the dark. You count steps and you listen."], ["tamsin", "Listen for what?"], ["kit", "Little feet."]],
    after: [["kit", "Every site, and not a light lit. I'll tell the Guild you cheated."], ["tamsin", "Ines left a note at the stair. The Mite walks all lead to one door. She wants us to open it."]],
    plan: {
      insight: 4, slots: 8, board: WIDE, fog: true,
      features: [src("spark", "charge", "s00", "Spark"), src("quarry", "matter", "s04", "Quarry"), hide(term("cache", "cell", "s21", "Lost Cache")), term("clinic", "cell", "s32", "Clinic")],
      turns: [
        turn("Dark", "A Cell for the Clinic. No Lanterns: build or link next to the dark to find it.", { spark: 2, quarry: 2 }, [goal("clinic", "cell", 1)]),
        turn("Feeling the way", "The same. The Mites' walks are in the forecast.", { spark: 2, quarry: 2 }, [goal("clinic", "cell", 1), opt("cache", "cell", 1, { reward: 2 })], { mites: [["s10", "s11", "s12"]] }),
        turn("Little feet", "Again.", { spark: 3, quarry: 3 }, [goal("clinic", "cell", 1), opt("cache", "cell", 1, { reward: 2 })], { mites: [["s24", "s23", "s22"]] }),
        turn("Further in", "Again.", { spark: 3, quarry: 3 }, [goal("clinic", "cell", 1), opt("cache", "cell", 1, { reward: 2 })], { mites: [["s30", "s31"], ["s14", "s13"]] }),
        turn("Two walks", "Again.", { spark: 3, quarry: 3 }, [goal("clinic", "cell", 1), opt("cache", "cell", 1, { reward: 2 })], { mites: [["s20", "s21", "s22"], ["s14", "s24", "s23"]] }),
        turn("Deep dark", "Two Cells.", { spark: 3, quarry: 3 }, [goal("clinic", "cell", 2), opt("cache", "cell", 1, { reward: 2 })], { mites: [["s30", "s31", "s32"], ["s34", "s33"]] }),
        turn("Out", "The end of the trial.", { spark: 3, quarry: 3 }, [goal("clinic", "cell", 2, { reward: 2 }), opt("cache", "cell", 1, { reward: 2 })], { mites: [["s10", "s20", "s30"]] }),
      ],
    },
    stars: [S.left(8), S.allFound],
  },
  {
    id: "d9", act: "undercroft", type: "commission", main: true, client: "unwinder", needs: ["d7"],
    name: "The Unwinder",
    letter: "You've followed my Mites far enough. Come down to the Regulator's roots. On the lower deck you'll find works of mine, riveted, feeding the roots their Signals; keep them running, and don't let my Mites chew what I've built, or yours. Bring Cells down the Shaft for my Cistern. And if you would fold something that bends the beat, I'd like to see it. — U.",
    before: [["tamsin", "The handwriting. Look at the handwriting."], ["unwinder", "Hello, apprentice."]],
    after: [["vance", "Yes. It was me. Every Mite, every chewed link, every slow clock in Coilhaven."], ["vance", "Pell means to overwind the Regulator at the Festival of Hours. It would freeze Coilhaven's time entirely. So I've been starving it, Mite by Mite."], ["vance", "I can't stop it, and I won't wind it. But you could help me rebuild it. Come to the roots."]],
    plan: {
      insight: 5, slots: 8, board: WIDE, decks: true, unlocks: { sentry: 1, insulated: 1, instant: 3 },
      features: [src("spark", "charge", "s00", "Spark"), src("quarry", "matter", "s02", "Quarry"), src("kiln", "cell", "s04", "Kiln"), shaft("down", "s13", "u13", "Shaft"), term("clinic", "cell", "s30", "Clinic"), term("lamp", "signal", "s34", "Lamp", 3),
        src("well", "cell", "u00", "Vance's Kiln"), nest("nest", "u24", "Vance's Nest"), term("roots", "signal", "u30", "Roots"), term("cistern", "cell", "u33", "Cistern")],
      prebuilt: {
        nodes: { u11: { kind: "tuner", riveted: true } },
        links: [{ from: "u00", to: "u11", riveted: true }, { from: "u11", to: "u30", riveted: true }],
      },
      turns: [
        turn("The roots", "A Cell for the Clinic. Below, Vance's Tuner feeds the Roots: keep its links clear of the Mites.", { spark: 2, quarry: 2, kiln: 1, well: 1 }, [goal("clinic", "cell", 1), goal("roots", "signal", 1)], { mites: [["s20", "s21", "s22"]] }),
        turn("Down the Shaft", "A Cell for the Cistern on the lower deck: send it down the Shaft.", { spark: 2, quarry: 2, kiln: 1, well: 1 }, [goal("cistern", "cell", 1), goal("roots", "signal", 1)], { mites: [["u24", "u23", "u22", "u21"]] }),
        turn("Both decks", "Both decks at once. Instant links arrive: they carry what a part makes in the beat it makes it. Fold two parts an Instant link joins, and see what you have.", { spark: 3, quarry: 3, kiln: 1, well: 1 }, [goal("clinic", "cell", 1), goal("cistern", "cell", 1), goal("roots", "signal", 1)], { mites: [["s20", "s21", "s11", "s12"], ["u24", "u14", "u13"]] }),
        turn("The Lamp", "A Signal for the Lamp.", { spark: 3, quarry: 3, kiln: 1, well: 1 }, [goal("lamp", "signal", 1), goal("cistern", "cell", 1), goal("roots", "signal", 1)], { mites: [["u24", "u23", "u12", "u11"]] }),
        turn("Busy roots", "Everything.", { spark: 3, quarry: 3, kiln: 1, well: 2 }, [goal("lamp", "signal", 1), goal("clinic", "cell", 1), goal("roots", "signal", 1)], { mites: [["s20", "s10", "s11"], ["u24", "u23", "u22"]] }),
        turn("Starving it", "The same.", { spark: 3, quarry: 3, kiln: 1, well: 2 }, [goal("lamp", "signal", 1), goal("cistern", "cell", 1), goal("roots", "signal", 1)], { mites: [["s20", "s21", "s22", "s23"], ["u24", "u34", "u33"]] }),
        turn("Down to the roots", "Vance's last request.", { spark: 4, quarry: 4, kiln: 1, well: 2 }, [goal("lamp", "signal", 1), goal("clinic", "cell", 1), goal("cistern", "cell", 1, { reward: 2 }), goal("roots", "signal", 1)], { mites: [["s20", "s21", "s31"], ["u24", "u23", "u22", "u21", "u20"]] }),
      ],
    },
    stars: [S.noChew, S.wonder],
  },
  {
    id: "dg", act: "undercroft", type: "grand", main: true, client: "vance", needs: ["d9"],
    name: "The Roots of the Regulator",
    letter: "This is where the Regulator drinks: two decks of roots in the dark, a Boiler below that must never be left full, my Mites and Pell's, and somewhere the Heart of it all. Fourteen turns, in three movements. Don't stop it. Don't wind it. Learn how it works, so we can rebuild it. — Odile Vance",
    before: [["vance", "I taught you to fold. Now fold something the Guild has never seen. Two Wonders, if you can."], ["tamsin", "You let us think you were dead."], ["vance", "I let the Guild think so. You were meant to keep the Ledger. You did."]],
    after: [["vance", "Do you hear it? It's running slower. Not starving: resting."], ["vance", "Pell will overwind it at the Festival of Hours, from the Belltower. We go up, then. All the way up, inside the clock."], ["tamsin", "Into the Regulator itself."], ["vance", "Bring the Ledger."]],
    plan: {
      insight: 6, slots: 8, board: WIDE, decks: true, fog: true, movements: [1, 6, 11],
      unlocks: { lantern: 1, sentry: 1, instant: 1, insulated: 6 },
      features: [src("spark", "charge", "s00", "Spark"), src("quarry", "matter", "s02", "Quarry"), src("kiln", "cell", "s04", "Kiln"), shaft("down", "s21", "u21", "Root Shaft"), term("clinic", "cell", "s30", "Clinic"), term("lamp", "signal", "s34", "Lamp", 3),
        boiler("boiler", "u02", "Root Boiler", 6), term("engine", "steam", "u32", "Root Engine", 6), nest("nest", "u24", "Pell's Nest", 6), hide(term("heart", "cell", "u34", "Heart", 11))],
      turns: [
        turn("I. The roots", "A Cell for the Clinic. The roots are dark on both decks.", { spark: 2, quarry: 2, kiln: 1 }, [goal("clinic", "cell", 1)]),
        turn("I. Feeling for them", "The same.", { spark: 2, quarry: 2, kiln: 1 }, [goal("clinic", "cell", 1)]),
        turn("I. The Lamp", "A Signal for the Lamp. An Instant link carries what a part makes in the beat it makes it; fold two parts it joins for the Clockwork of Time.", { spark: 3, quarry: 3, kiln: 1 }, [goal("lamp", "signal", 1), goal("clinic", "cell", 1)]),
        turn("I. Rooms", "Fold, and fold again: three folds deep is a Wonder of its own.", { spark: 3, quarry: 3, kiln: 2 }, [goal("lamp", "signal", 1), goal("clinic", "cell", 1)]),
        turn("I. The first movement ends", "The same.", { spark: 3, quarry: 3, kiln: 2 }, [goal("lamp", "signal", 1), goal("clinic", "cell", 1)]),
        turn("II. Pressure from below", "The second movement: the Root Boiler lights on the lower deck. Draw its Steam to the Root Engine, or its Pressure builds. Pell's Mites come out of a Nest below. Insulated links arrive.", { spark: 3, quarry: 3, kiln: 2, boiler: 2 }, [goal("engine", "steam", 1), goal("lamp", "signal", 1)], { mites: [["u24", "u23", "u22"]] }),
        turn("II. Steam", "Two Steam for the Engine.", { spark: 3, quarry: 3, kiln: 2, boiler: 3 }, [goal("engine", "steam", 2), goal("clinic", "cell", 1)], { mites: [["u24", "u14", "u13", "u12"]] }),
        turn("II. Gnawing", "The same.", { spark: 3, quarry: 3, kiln: 2, boiler: 3 }, [goal("engine", "steam", 2), goal("lamp", "signal", 1)], { mites: [["u24", "u23", "u32", "u31"]] }),
        turn("II. Full fire", "Everything.", { spark: 4, quarry: 4, kiln: 2, boiler: 3 }, [goal("engine", "steam", 2), goal("lamp", "signal", 1), goal("clinic", "cell", 1)], { mites: [["u24", "u23", "u22", "u21"], ["u24", "u34", "u33"]] }),
        turn("II. The second movement ends", "The same.", { spark: 4, quarry: 4, kiln: 2, boiler: 3 }, [goal("engine", "steam", 2), goal("lamp", "signal", 1), goal("clinic", "cell", 1)], { mites: [["u24", "u14", "u13"], ["u24", "u23", "u22", "u12"]] }),
        turn("III. The Heart", "The third movement: the Heart of the Regulator is somewhere on the lower deck, and it wants Cells. Mites on both decks now.", { spark: 4, quarry: 4, kiln: 3, boiler: 3 }, [goal("heart", "cell", 1, { reward: 2 }), goal("engine", "steam", 2)], { mites: [["u24", "u23", "u22"], ["s20", "s21", "s22"]] }),
        turn("III. Beating", "Two for the Heart.", { spark: 4, quarry: 4, kiln: 3, boiler: 3 }, [goal("heart", "cell", 1, { reward: 2 }), goal("engine", "steam", 2), goal("lamp", "signal", 1)], { mites: [["u24", "u34", "u33"], ["s20", "s10", "s11", "s12"]] }),
        turn("III. Slowing", "The same.", { spark: 4, quarry: 4, kiln: 3, boiler: 3 }, [goal("heart", "cell", 1, { reward: 2 }), goal("engine", "steam", 2), goal("clinic", "cell", 1)], { mites: [["u24", "u14", "u13"], ["s20", "s21", "s31"]] }),
        turn("III. The roots of the Regulator", "The Grand Work: both decks, the Heart, the Engine and the Lamp, all at once.", { spark: 5, quarry: 5, kiln: 3, boiler: 3 }, [goal("heart", "cell", 2, { reward: 3 }), goal("engine", "steam", 2), goal("lamp", "signal", 1), goal("clinic", "cell", 1)], { mites: [["u24", "u23", "u22", "u21"], ["s20", "s21", "s22", "s23"]], grand: true }),
      ],
    },
    stars: [S.full(2), S.wonders(2)],
  },
  // ===== Act V: The Belltower =====
  {
    id: "e1", act: "belltower", type: "commission", main: true, client: "tallis", needs: ["dg"],
    name: "The Bell Rope",
    letter: "The Belltower keeps the hours by bells, and up here the hours run long: some turns chime, and have a fourth beat. I'll tell you which, ahead of time. Keep the Clinic in Cells, and my Great Bell in Signals, on the fourth beat itself when you can. — Mother Tallis",
    before: [["vance", "Inside the Regulator, a beat isn't fixed. Listen for the chime."], ["tallis", "Pull the rope gently. It pulls back."]],
    after: [["tallis", "Four beats and not a Signal wasted. The Bell hasn't rung that true in years."], ["tamsin", "Pell's men are on the stair. They know we're here."]],
    plan: {
      insight: 4, slots: 9, board: SQUARE,
      features: [src("spark", "charge", "s00", "Spark"), src("quarry", "matter", "s02", "Quarry"), src("kiln", "cell", "s04", "Kiln"), term("clinic", "cell", "s40", "Clinic"), term("bell", "signal", "s44", "Great Bell")],
      turns: [
        turn("The rope", "A Cell for the Clinic.", { spark: 2, quarry: 2, kiln: 1 }, [goal("clinic", "cell", 1)]),
        chime("The first chime", "The tower chimes: this turn has four beats. A Signal for the Great Bell by the end of beat 4.", { spark: 2, quarry: 2, kiln: 1 }, [goal("bell", "signal", 1), opt("clinic", "cell", 1)]),
        turn("Three again", "Three beats. Both.", { spark: 2, quarry: 2, kiln: 1 }, [goal("bell", "signal", 1), goal("clinic", "cell", 1)]),
        chime("On the fourth", "A chime, and the Bell would like a Signal on beat 4 itself. Two Signals in time, one of them late: a Relay on the way makes anything a beat later.", { spark: 2, quarry: 2, kiln: 2 }, [goal("bell", "signal", 2), on4("bell", "signal"), goal("clinic", "cell", 1)]),
        turn("Between bells", "Two Cells for the Clinic.", { spark: 3, quarry: 3, kiln: 2 }, [goal("clinic", "cell", 2), goal("bell", "signal", 1)]),
        chime("The half hour", "A chime: everything, and the fourth beat for the Bell.", { spark: 3, quarry: 3, kiln: 2 }, [goal("bell", "signal", 2), on4("bell", "signal"), goal("clinic", "cell", 2)]),
        turn("Quiet", "Three beats.", { spark: 3, quarry: 3, kiln: 2 }, [goal("clinic", "cell", 2), goal("bell", "signal", 1)]),
        chime("The hour", "The hour strikes. The fourth beat for the Clinic too.", { spark: 2, quarry: 2, kiln: 2 }, [goal("bell", "signal", 2), on4("bell", "signal"), goal("clinic", "cell", 2), on4("clinic", "cell")]),
      ],
    },
    stars: [S.beat4Turns(2), S.allGoals],
  },
  {
    id: "e2", act: "belltower", type: "commission", main: true, client: "vance", needs: ["e1"],
    name: "Borrowed Time",
    letter: "The Regulator's Escapement lets time out a tick at a time. Catch the ticks in a Chronometer: each is a Moment, and a Moment buys a Rewind, the last turn undone, its change and all, to play again. It's an undo you have to earn. Earn some, and try not to need them. — V.",
    before: [["vance", "Pell has spent the city's hours for years. We'll borrow a few, and pay them back."], ["tamsin", "A turn, undone? That's cheating."], ["vance", "It's clockwork. Clockwork can run backwards."]],
    after: [["vance", "You banked them and didn't spend them. That's more than the Guild ever managed."], ["ash", "The old texts say the fifth Wonder keeps time without taking it. Moments like these are how."]],
    plan: {
      insight: 4, slots: 9, board: SQUARE,
      features: [src("spark", "charge", "s00", "Spark"), src("quarry", "matter", "s02", "Quarry"), escapement("esc", "s04", "Escapement"), term("clinic", "cell", "s40", "Clinic"), term("bell", "signal", "s42", "Great Bell", 3), chronometer("chrono", "s44", "Chronometer")],
      turns: [
        turn("Tick", "A Cell for the Clinic. The Escapement gives Moments: link it to the Chronometer to bank them, three at most.", { spark: 2, quarry: 2, esc: 1 }, [goal("clinic", "cell", 1), opt("chrono", "moment", 1)]),
        turn("Tock", "Two Cells. Bank another Moment.", { spark: 2, quarry: 2, esc: 1 }, [goal("clinic", "cell", 2), opt("chrono", "moment", 1)]),
        turn("The Bell", "The Great Bell wants a Signal. If a turn goes wrong, spend a Moment on a Rewind, and play it again.", { spark: 2, quarry: 2, esc: 1 }, [goal("bell", "signal", 1), goal("clinic", "cell", 1)]),
        chime("A long hour", "A chime: four beats. Two Signals, and two Cells.", { spark: 4, quarry: 4, esc: 1 }, [goal("bell", "signal", 2), goal("clinic", "cell", 2)]),
        turn("Borrowed", "Three beats again: a Signal, and two Cells.", { spark: 3, quarry: 3, esc: 1 }, [goal("bell", "signal", 1), goal("clinic", "cell", 2)]),
        turn("Repaid", "Two Signals in three beats, and a Cell.", { spark: 4, quarry: 4, esc: 1 }, [goal("bell", "signal", 2), goal("clinic", "cell", 1)]),
        chime("On time", "The last: four beats, and everything, a Signal on beat 4 itself.", { spark: 4, quarry: 4, esc: 1 }, [goal("bell", "signal", 2), goal("clinic", "cell", 2), on4("bell", "signal")]),
      ],
    },
    stars: [S.metRewinds(1), S.metRewinds(0)],
  },
  {
    id: "e3", act: "belltower", type: "commission", main: true, client: "ash", needs: ["e2"],
    name: "Echoes",
    letter: "In the Belltower the walls remember. Build an Echo: it passes what you send it, and next turn, in the same beat, sends it again. My sources here are failing, turn by turn, and the Clinic's needs aren't. Make the past pay. — Professor Ash",
    before: [["ash", "An Echo is a part with a memory. Nothing else in Fold has one."], ["tamsin", "What does it remember?"], ["ash", "Whatever you taught it last turn."]],
    after: [["ash", "The hall is ringing with it. Last turn's work, this turn's Cells."], ["vance", "Pell keeps his bench on the floor above. He'll have heard."]],
    plan: {
      insight: 5, slots: 9, board: SQUARE, unlocks: { echo: 1, twoway: 4 },
      features: [src("spark", "charge", "s00", "Spark"), src("quarry", "matter", "s02", "Quarry"), src("kiln", "cell", "s04", "Kiln"), term("clinic", "cell", "s40", "Clinic"), term("bell", "signal", "s44", "Great Bell")],
      turns: [
        turn("The hall", "A Cell for the Clinic. Build an Echo on the way, and it will send it again next turn.", { spark: 2, quarry: 2, kiln: 1 }, [goal("clinic", "cell", 1)]),
        turn("Answer", "Two Cells, from a Spark and a Quarry with one each.", { spark: 1, quarry: 1, kiln: 1 }, [goal("clinic", "cell", 2)]),
        turn("The Bell", "A Signal for the Great Bell, and the Clinic's two.", { spark: 1, quarry: 1, kiln: 2 }, [goal("clinic", "cell", 2), goal("bell", "signal", 1)]),
        chime("A long echo", "A chime. An Echo hears four beats now, and next turn has only three. Two-way links arrive.", { spark: 1, quarry: 1, kiln: 2 }, [goal("clinic", "cell", 2), goal("bell", "signal", 2)]),
        turn("Fading", "The Kiln is failing.", { spark: 1, quarry: 1, kiln: 1 }, [goal("clinic", "cell", 2), goal("bell", "signal", 1)]),
        turn("Faint", "The Spark and the Quarry too.", { spark: 0, quarry: 0, kiln: 1 }, [goal("clinic", "cell", 2), goal("bell", "signal", 1)]),
        turn("Last echo", "Almost nothing comes in, and the Clinic still wants two. Echoes that hear each other keep it going.", { spark: 0, quarry: 0, kiln: 1 }, [goal("clinic", "cell", 2, { reward: 2 }), goal("bell", "signal", 1)]),
      ],
    },
    stars: [S.echoes(2), S.echoLoop],
  },
  {
    id: "e4", act: "belltower", type: "restoration", main: true, client: "vance", needs: ["e3"],
    name: "The Master's Bench",
    letter: "My bench in the Belltower, as I left it the night I went under the city. The Binder and the Echo are riveted; the rest was never finished. Four changes, no more, and I'd rather you used two. I'll talk you through it. — V.",
    before: [["vance", "I built this to answer the bells. I never got it right."], ["vance", "The Echo hears what the Binder sends it. Think about what it will say next turn."]],
    after: [["vance", "Two changes. I spent a year on it."], ["tamsin", "You spent a year starving a clock. This was the easy part."]],
    plan: {
      insight: 4, slots: 9, board: SQUARE, budget: 4, unlocks: { echo: 1 },
      features: [src("spark", "charge", "s00", "Spark"), src("quarry", "matter", "s02", "Quarry"), src("kiln", "cell", "s04", "Kiln"), term("clinic", "cell", "s40", "Clinic"), term("bell", "signal", "s44", "Great Bell")],
      prebuilt: {
        nodes: { s11: { kind: "binder", riveted: true }, s22: { kind: "echo", riveted: true }, s23: { kind: "tuner" } },
        links: [{ from: "s00", to: "s11", riveted: true }, { from: "s02", to: "s11", riveted: true }, { from: "s11", to: "s22", riveted: true }, { from: "s22", to: "s40" }, { from: "s22", to: "s23" }],
      },
      turns: [
        turn("The bench", "A Cell for the Clinic, and a Signal for the Bell. The Tuner was never linked on.", { spark: 2, quarry: 2, kiln: 1 }, [goal("clinic", "cell", 1), goal("bell", "signal", 1)]),
        chime("Her chime", "A chime: four beats.", { spark: 1, quarry: 1, kiln: 1 }, [goal("clinic", "cell", 2), goal("bell", "signal", 1), on4("bell", "signal")]),
        turn("Answering", "Two Signals.", { spark: 1, quarry: 1, kiln: 2 }, [goal("clinic", "cell", 1), goal("bell", "signal", 2)]),
        chime("The bells", "Everything, on four beats.", { spark: 2, quarry: 2, kiln: 1 }, [goal("clinic", "cell", 2), goal("bell", "signal", 2), on4("bell", "signal")]),
        turn("Quiet bench", "Little comes in.", { spark: 1, quarry: 1, kiln: 1 }, [goal("clinic", "cell", 2), goal("bell", "signal", 1)]),
        chime("Her hour", "The last chime.", { spark: 2, quarry: 2, kiln: 2 }, [goal("clinic", "cell", 2), goal("bell", "signal", 2), on4("bell", "signal"), on4("clinic", "cell")]),
      ],
    },
    stars: [S.changes(3), S.changes(2)],
  },
  {
    id: "e5a", act: "belltower", type: "commission", main: true, client: "tamsin", needs: ["e4"], branch: "e5",
    name: "The Guild Vault",
    letter: "Under the bells is the Guild Vault, where Pell keeps the hours he took from us. We're taking them back: Signals, a great many, into the Vault's own counting-house, so the ledger shows them returned. Lots of them, and soon. — Tamsin",
    before: [["tamsin", "Every Signal we put in that Vault is an hour back to Brasswick. Pell's own books will say so."], ["vance", "It's a big order. Fold what works, and make it work twice."]],
    after: [["tamsin", "The Vault's ledger says the hours are ours. In Pell's own hand."], ["ash", "He'll know by morning. He'll want to meet you himself."]],
    plan: {
      insight: 5, slots: 9, board: SQUARE, unlocks: { echo: 1, reinforced: 3, instant: 5 },
      features: [src("spark", "charge", "s00", "Spark"), src("quarry", "matter", "s02", "Quarry"), src("kiln", "cell", "s04", "Kiln"), term("clinic", "cell", "s40", "Clinic"), term("vault", "signal", "s43", "Guild Vault"), term("house", "signal", "s24", "Counting-house", 4)],
      books: [{ id: "hours", name: "The hours returned", res: "signal", n: 20, from: 1, until: 8, must: true, reward: 6 }],
      turns: [
        turn("The Vault door", "The order book: twenty Signals, at the Vault or its counting-house, by the end of turn 8. A Cell for the Clinic first.", { spark: 2, quarry: 2, kiln: 1 }, [goal("clinic", "cell", 1)]),
        turn("First hours", "Signals count toward the book wherever they're taken.", { spark: 2, quarry: 2, kiln: 2 }, [opt("vault", "signal", 1)]),
        chime("A long hour", "A chime: four beats, four chances.", { spark: 3, quarry: 3, kiln: 2 }, [opt("vault", "signal", 2)]),
        turn("The counting-house", "The counting-house opens beside the Vault. Reinforced links arrive.", { spark: 3, quarry: 3, kiln: 2 }, [opt("house", "signal", 1), goal("clinic", "cell", 1)]),
        turn("Heavy hours", "Instant links arrive.", { spark: 3, quarry: 3, kiln: 3 }, [opt("vault", "signal", 2)]),
        chime("The Guild sleeps", "A chime.", { spark: 4, quarry: 4, kiln: 3 }, [opt("vault", "signal", 2), goal("clinic", "cell", 1)]),
        turn("Before dawn", "The book closes at the end of turn 8.", { spark: 4, quarry: 4, kiln: 3 }, [opt("house", "signal", 2)]),
        chime("Dawn bell", "The last chance to fill it.", { spark: 4, quarry: 4, kiln: 3 }, [goal("clinic", "cell", 1), opt("vault", "signal", 2)]),
      ],
    },
    stars: [S.peak(5), S.bookBy("hours", 6)],
  },
  {
    id: "e5b", act: "belltower", type: "commission", main: true, client: "lettie2", needs: ["e4"], branch: "e5",
    name: "The Commons' Clock",
    letter: "Brasswick's people have built a clock of their own in the Commons, to keep their own time. Pell's weather is coming for it: storms off the Belltower and faults in the works, every turn. Feed it Cells by two roads that share nothing, so when one fails, the Clock holds. — Lettie Crane, for the Commons",
    before: [["lettie2", "The Guild says a clock that isn't licensed isn't a clock. We say it's ours."], ["vance", "Two roads to it, that share nothing. Then no one fault can stop it."]],
    after: [["lettie2", "It held. Through all of it, it held."], ["tamsin", "Pell's sent a card. He'd like a game, he says. At his own bench."]],
    plan: {
      insight: 5, slots: 9, board: SQUARE, unlocks: { redundancy: 1, insulated: 3 },
      features: [src("spark", "charge", "s00", "Spark"), src("quarry", "matter", "s01", "Quarry"), src("kiln", "cell", "s04", "Kiln"), src("well", "cell", "s20", "Commons Well"), term("clock", "cell", "s42", "Commons' Clock"), term("lamp", "signal", "s44", "Lamp")],
      turns: [
        turn("Our own time", "Two Cells for the Commons' Clock. Two deliveries there by roads that share no source and no part make it Redundant: a goal it misses then costs nothing.", { spark: 2, quarry: 2, kiln: 1, well: 1 }, [goal("clock", "cell", 2)]),
        turn("A fault", "A Fault in the middle of the Commons, and four Cells wanted: more than two roads can bring. Keep the Clock Redundant, and it costs nothing.", { spark: 2, quarry: 2, kiln: 1, well: 1 }, [goal("clock", "cell", 4), goal("lamp", "signal", 1)], { event: { kind: "fault", site: "s21" } }),
        turn("Storm", "A storm over the Clock: only Insulated links reach it, and they arrive now.", { spark: 2, quarry: 2, kiln: 2, well: 1 }, [goal("clock", "cell", 2), goal("lamp", "signal", 1)], { event: { kind: "storm", at: "clock" } }),
        turn("Another fault", "A Fault a site over.", { spark: 3, quarry: 3, kiln: 1, well: 1 }, [goal("clock", "cell", 4), goal("lamp", "signal", 1)], { event: { kind: "fault", site: "s22" } }),
        chime("Storm on the Lamp", "A chime, and a storm over the Lamp.", { spark: 3, quarry: 3, kiln: 2, well: 1 }, [goal("clock", "cell", 3), goal("lamp", "signal", 1)], { event: { kind: "storm", at: "lamp" } }),
        turn("The Well runs dry", "No water from the Commons Well this turn.", { spark: 3, quarry: 3, kiln: 2, well: 2 }, [goal("clock", "cell", 4), goal("lamp", "signal", 1)], { event: { kind: "drought", at: "well" } }),
        turn("The great storm", "A storm over the Clock again.", { spark: 3, quarry: 3, kiln: 2, well: 2 }, [goal("clock", "cell", 3), goal("lamp", "signal", 1)], { event: { kind: "storm", at: "clock" } }),
        chime("Commons' hour", "The last: a chime, and a Fault at the Kiln's door.", { spark: 3, quarry: 3, kiln: 2, well: 2 }, [goal("clock", "cell", 4), goal("lamp", "signal", 2)], { event: { kind: "fault", site: "s14" } }),
      ],
    },
    stars: [S.full(3), S.shielded(3)],
  },
  {
    id: "e6", act: "belltower", type: "duel", main: true, client: "pell", needs: ["e5a", "e5b"],
    name: "Guildmaster Pell",
    letter: "Apprentice. Your master taught you to fold; let me teach you economy. My own bench, my own commission: Cells for the Clinic, Signals for the Great Bell, through the chimes. I finished it with the fewest parts anyone has. Match me, if you can. Better me, and I'll listen to what you have to say about my Regulator. — Aurelian Pell, Guildmaster",
    before: [["pell", "Every part is a cost. Every link, a risk. The Guild sells time because time is scarce; I simply keep it tidy."], ["vance", "He's very good. He's also never had to make do."]],
    after: [["pell", "Fewer than mine. With an Echo, of all things: last turn's work, spent again."], ["pell", "Very well. The Festival of Hours is tomorrow. Come to the Belltower, and show me your answer."]],
    plan: {
      insight: 5, slots: 9, board: SQUARE, unlocks: { echo: 1, twoway: 1, reinforced: 1 },
      features: [src("spark", "charge", "s00", "Spark"), src("quarry", "matter", "s02", "Quarry"), src("kiln", "cell", "s04", "Kiln"), term("clinic", "cell", "s40", "Clinic"), term("bell", "signal", "s44", "Great Bell")],
      turns: [
        turn("His bench", "A Cell for the Clinic. Pell measures the most parts you have at once.", { spark: 2, quarry: 2, kiln: 1 }, [goal("clinic", "cell", 1)]),
        turn("The Bell", "A Signal for the Great Bell.", { spark: 2, quarry: 2, kiln: 1 }, [goal("bell", "signal", 1), goal("clinic", "cell", 1)]),
        chime("A chime", "Four beats: two Cells, and a Signal.", { spark: 3, quarry: 3, kiln: 1 }, [goal("bell", "signal", 1), goal("clinic", "cell", 2)]),
        turn("Economy", "Two Signals in three beats.", { spark: 2, quarry: 2, kiln: 2 }, [goal("bell", "signal", 2), goal("clinic", "cell", 1)]),
        turn("Tidy", "Two of each.", { spark: 3, quarry: 3, kiln: 1 }, [goal("bell", "signal", 2), goal("clinic", "cell", 2)]),
        chime("The Guild's hour", "Three Signals, on four beats.", { spark: 3, quarry: 3, kiln: 2 }, [goal("bell", "signal", 3), goal("clinic", "cell", 2)]),
        turn("Scarce", "The Kiln gives one.", { spark: 3, quarry: 3, kiln: 1 }, [goal("bell", "signal", 2), goal("clinic", "cell", 2)]),
        chime("His last word", "The last: three of each.", { spark: 4, quarry: 4, kiln: 2 }, [goal("bell", "signal", 3), goal("clinic", "cell", 3)]),
      ],
    },
    stars: [S.matchPell, S.beatPell],
  },
  {
    id: "e7", act: "belltower", type: "trial", main: false, client: "ash", needs: ["e6"],
    name: "Every Wonder",
    letter: "Before the Festival, a trial of my own. The old texts name four Wonders: a Living Core, a Clockwork of Time, a Dream Architecture, a Thinking Ecosystem. Fold all four in one job, and you'll know every way the fifth is made. — Professor Ash",
    before: [["ash", "Each Wonder is a shape's gift, used on purpose. None of them comes by chance."], ["vance", "And the fifth holds all four at once."]],
    after: [["ash", "All four. I've waited my whole life to see one."], ["ash", "The Heartspring is those four, folded into one. You know how now."]],
    plan: {
      insight: 8, slots: 9, board: SQUARE,
      unlocks: { synchronizer: 1, catalyst: 1, instant: 1, twoway: 1, insulated: 1, reinforced: 1, capacitive: 1, triad: 1, circuit: 1 },
      features: [src("spark", "charge", "s00", "Spark"), src("quarry", "matter", "s02", "Quarry"), src("kiln", "cell", "s04", "Kiln"), term("clinic", "cell", "s40", "Clinic"), term("crucible", "core", "s42", "Crucible"), term("bell", "signal", "s44", "Great Bell")],
      turns: [
        turn("The texts", "A Cell for the Clinic.", { spark: 2, quarry: 2, kiln: 1 }, [goal("clinic", "cell", 1)]),
        turn("A Signal", "A Signal for the Great Bell.", { spark: 2, quarry: 2, kiln: 1 }, [goal("bell", "signal", 1), opt("clinic", "cell", 1)]),
        turn("A spark", "A Catalyst that holds a Signal makes the parts beside it work twice, and their links carry two.", { spark: 3, quarry: 3, kiln: 1 }, [goal("clinic", "cell", 1), opt("bell", "signal", 1)]),
        turn("Two roads", "A Cell for the Clinic, and a Signal if you can.", { spark: 3, quarry: 3, kiln: 1 }, [goal("clinic", "cell", 1), opt("bell", "signal", 1)]),
        turn("A Core", "A Synchronizer joins a Cell and a Signal that arrive in the same beat into a Core. An Instant link carries what a part makes in the beat it makes it.", { spark: 3, quarry: 3, kiln: 1 }, [goal("clinic", "cell", 1)]),
        turn("The loop", "A Triad shares what waits in its three parts; a Circuit is a loop. The parts that make a Core can be both.", { spark: 3, quarry: 3, kiln: 1 }, [goal("clinic", "cell", 1)]),
        turn("Living, timely, thinking", "Fold them: made in a Circuit beside a primed Catalyst, a Core is a Living Core; an Instant link inside is a Clockwork of Time; a Triad that shared is a Thinking Ecosystem.", { spark: 3, quarry: 3, kiln: 2 }, [wonderGoal("life"), wonderGoal("time"), wonderGoal("ecosystem")]),
        turn("A room", "Feed the invention from a new part.", { spark: 3, quarry: 3, kiln: 2 }, [goal("clinic", "cell", 1)]),
        turn("A room inside it", "Fold it with what feeds it.", { spark: 3, quarry: 3, kiln: 2 }, [{ fold: 2, n: 1, by: 3, must: false, reward: 2 }, goal("clinic", "cell", 1)]),
        turn("Another", "Again.", { spark: 3, quarry: 3, kiln: 3 }, [goal("clinic", "cell", 1)]),
        turn("Every Wonder", "Three folds deep.", { spark: 3, quarry: 3, kiln: 3 }, [wonderGoal("dream"), goal("clinic", "cell", 1)]),
      ],
    },
    stars: [S.wonders(3), S.wonders(4)],
  },
  {
    id: "e8", act: "belltower", type: "scene", main: true, client: "vance", needs: ["e6"],
    name: "The Choice",
    letter: "Before we make it, we have to decide who keeps its key. The Heartspring will keep Coilhaven's time without taking it, but someone will hold the key that winds it. I won't choose for you. — V.",
    before: [["vance", "The Guild could hold it: order, and Pell's people reformed from inside."], ["tamsin", "Or the Commons: every district keeps its own time, its own way."], ["ash", "Or no one. The key goes in the furnace, and the Regulator runs free."]],
    choice: {
      prompt: "Who keeps the Heartspring's key?",
      options: [
        { id: "guild", name: "The Guild", text: "Order, and reform from inside. Pell keeps the key, and answers for it." },
        { id: "commons", name: "The Commons", text: "The districts keep their own time. The key passes from ward to ward." },
        { id: "free", name: "No one", text: "The key goes into the furnace. The Regulator runs free, and so does the city." },
      ],
    },
    after: [["vance", "Then that's what we'll build toward. Up the tower, apprentice. The Festival of Hours starts at dusk."]],
    stars: [],
  },
  {
    id: "eg", act: "belltower", type: "grand", main: true, client: "vance", needs: ["e8"],
    name: "The Heartspring",
    letter: "The Festival of Hours. Pell winds the Regulator at midnight, and we won't let him. Eighteen turns, in three movements: unwind the old works below without a burst; rebuild by day and by night when the fog lifts; then, while every turn chimes, fold the Heartspring, all four Wonders at once, and send its Core up to the Belltower. — Odile Vance",
    before: [["pell", "You've come to stop me winding it."], ["vance", "We've come to make it so no one has to."], ["tamsin", "Pull the rope gently. It pulls back."]],
    after: [["pell", "It's... keeping time. And taking none."], ["vance", "A spring that keeps time without taking it. My master told me about it when I was your age. I never believed her."], ["ash", "The fifth Wonder. In the Journal, for good."]],
    endings: {
      guild: [["pell", "The key, then. I'll keep it, and I'll answer for every hour."], ["vance", "See that you do. Coilhaven's watching now."], ["tamsin", "The Guild's clocks run on time. Its books are open. It's a start."]],
      commons: [["lettie2", "Brasswick keeps it this year. The Steamworks next, then Lantern Row, then the Undercroft."], ["vance", "Every district its own hours. The Regulator just keeps them in step."], ["tamsin", "Nobody's selling time any more. Nobody's buying it, either."]],
      free: [["ash", "The key's gone in the Great Furnace. Magda lit it herself."], ["vance", "No one winds it now. The Heartspring keeps it, and nothing else."], ["tamsin", "The clocks are all a little different. Nobody minds."]],
    },
    plan: {
      insight: 7, slots: 9, board: SQUARE, decks: true, fog: true, movements: [1, 7, 13], heart: true,
      pressure: { boiler: 5 },
      unlocks: { insulated: 1, echo: 1, lens: 7, catalyst: 8, synchronizer: 11, instant: 11, twoway: 11, triad: 11, circuit: 11 },
      features: [src("spark", "charge", "s00", "Spark"), src("quarry", "matter", "s02", "Quarry"), src("kiln", "cell", "s04", "Kiln"), term("clinic", "cell", "s40", "Clinic"), term("belfry", "signal", "s44", "Belfry"), lamp("lantern", "signal", "s34", "Tower Lantern", 7), term("tower", "core", "s42", "Belltower", 13),
        boiler("boiler", "u02", "Old Boiler"), term("engine", "steam", "u42", "Old Engine"), nest("nest", "u44", "Pell's Nest")],
      turns: [
        turn("I. Unwind", "The first movement: the old Regulator. Its Boiler below stands at Pressure 5, and at 6 it bursts: draw its Steam to the Old Engine, every turn. Pell's Mites are loose on the lower deck. A Cell for the Clinic.", { spark: 2, quarry: 2, kiln: 1, boiler: 2 }, [goal("engine", "steam", 2), goal("clinic", "cell", 1)], { mites: [["u44", "u33", "u23", "u22", "u21"]] }),
        turn("I. The old works", "A Signal for the Belfry, if you can.", { spark: 2, quarry: 2, kiln: 1, boiler: 2 }, [goal("engine", "steam", 2), goal("clinic", "cell", 1), opt("belfry", "signal", 1)], { mites: [["u44", "u34", "u24", "u23", "u22"]] }),
        turn("I. Gnawing", "Two Cells.", { spark: 3, quarry: 3, kiln: 1, boiler: 3 }, [goal("engine", "steam", 2), goal("clinic", "cell", 2)], { mites: [["u44", "u33", "u32", "u31", "u21"]] }),
        turn("I. Slower", "A Signal for the Belfry.", { spark: 3, quarry: 3, kiln: 1, boiler: 3 }, [goal("engine", "steam", 2), goal("belfry", "signal", 1), goal("clinic", "cell", 1)], { mites: [["u44", "u33", "u23", "u13", "u12"]] }),
        turn("I. Slower still", "Everything.", { spark: 3, quarry: 3, kiln: 2, boiler: 3 }, [goal("engine", "steam", 2), goal("belfry", "signal", 1), goal("clinic", "cell", 1)], { mites: [["u44", "u33", "u23", "u22", "u12"]] }),
        turn("I. Unwound", "The first movement ends.", { spark: 3, quarry: 3, kiln: 2, boiler: 2 }, [goal("engine", "steam", 2), goal("belfry", "signal", 1), goal("clinic", "cell", 1)], { mites: [["u44", "u33", "u32", "u22", "u21"]] }),
        turn("II. Rebuild", "The second movement: the fog lifts for good. Lens Grinders arrive: a Fine Signal for the Belfry counts twice.", { spark: 3, quarry: 3, kiln: 2, boiler: 2 }, [goal("engine", "steam", 2), fine("belfry", "signal", 1, { must: false, reward: 2 }), goal("clinic", "cell", 1)], { lift: true }),
        night("II. Night", "Night: the Tower Lantern takes Signals. Catalysts arrive.", { spark: 3, quarry: 3, kiln: 2, boiler: 2 }, [goal("engine", "steam", 2), goal("lantern", "signal", 1), goal("clinic", "cell", 1)]),
        turn("II. Day", "A Fine Signal for the Belfry.", { spark: 3, quarry: 3, kiln: 2, boiler: 2 }, [goal("engine", "steam", 1), fine("belfry", "signal", 1), goal("clinic", "cell", 1)]),
        night("II. Night again", "The Lantern.", { spark: 3, quarry: 3, kiln: 2, boiler: 2 }, [goal("engine", "steam", 1), goal("lantern", "signal", 1), goal("clinic", "cell", 1)]),
        turn("II. Dawn", "Synchronizers arrive, with Instant and Two-way links, Triads and Circuits: everything the Heartspring needs.", { spark: 3, quarry: 3, kiln: 2, boiler: 2 }, [goal("engine", "steam", 1), fine("belfry", "signal", 1, { must: false, reward: 2 }), goal("clinic", "cell", 1)]),
        night("II. The last night", "The second movement ends.", { spark: 3, quarry: 3, kiln: 2, boiler: 2 }, [goal("engine", "steam", 1), goal("lantern", "signal", 1), goal("clinic", "cell", 1)]),
        chime("III. Wind", "The third movement: every turn chimes. The Belltower opens, and wants Cores.", { spark: 3, quarry: 3, kiln: 2, boiler: 2 }, [goal("engine", "steam", 1), goal("clinic", "cell", 1), opt("tower", "core", 1, { reward: 2 })]),
        chime("III. A Core", "Make a Core in a Circuit, a Triad, beside a primed Catalyst, with an Instant link inside.", { spark: 3, quarry: 3, kiln: 2, boiler: 2 }, [goal("engine", "steam", 1), goal("clinic", "cell", 1), opt("tower", "core", 1, { reward: 2 })]),
        chime("III. Three Wonders", "Fold it.", { spark: 3, quarry: 3, kiln: 3, boiler: 2 }, [goal("engine", "steam", 1), goal("clinic", "cell", 1), wonderGoal("life"), wonderGoal("time"), wonderGoal("ecosystem")]),
        chime("III. Rooms", "Fold again.", { spark: 3, quarry: 3, kiln: 3, boiler: 2 }, [goal("engine", "steam", 1), goal("clinic", "cell", 1), { fold: 2, n: 1, by: 4, must: false, reward: 2 }]),
        chime("III. The fifth", "Three folds deep, holding all four: the Heartspring.", { spark: 3, quarry: 3, kiln: 3, boiler: 2 }, [goal("engine", "steam", 1), goal("clinic", "cell", 1), wonderGoal("heart", { reward: 4 })]),
        chime("III. The Heartspring", "The Grand Work: a Core up to the Belltower at midnight.", { spark: 3, quarry: 3, kiln: 3, boiler: 2 }, [goal("tower", "core", 1, { reward: 3 }), goal("engine", "steam", 1), goal("clinic", "cell", 1)], { grand: true }),
      ],
    },
    stars: [S.full(3), S.heart(30)],
  },

  // ===== The Hours (1.25.0): after the story, one job for each hour of the
  // dial, each a hard puzzle that brings two or three acts together. They
  // all open once the Heartspring is folded, in any order.
  {
    id: "h1", act: "hours", type: "commission", client: "pawn", needs: ["eg"], hour: 1,
    name: "The Night Market",
    letter: "Brasswick has a market by night now the lamps keep time. My stalls pay for what they get, and the Lamp in the square wants Charge after dark, when the Skylight's no use to anyone. Keep some back. — Silas Wren",
    before: [["pawn", "One o'clock, and the stalls still open. Never thought I'd see it."]],
    after: [["pawn", "Lamps lit, tills full. I'll make a merchant of you yet."]],
    plan: {
      insight: 4, slots: 7, board: WIDE,
      features: [skylight("sky", "charge", "s01", "Skylight"), src("quarry", "matter", "s03", "Quarry"), stall("cells", "cell", "s30", "Cell Stall"), lamp("lamp", "charge", "s32", "Market Lamp"), stall("wire", "signal", "s34", "Wireman's Stall")],
      turns: [
        turn("Morning", "The stalls pay ◆2 for the first token they take in a turn, ◆1 for the second. A Cell for the Cell Stall.", { sky: 3, quarry: 2 }, [goal("cells", "cell", 1)]),
        turn("Noon", "Keep some Charge back for tonight: a Reservoir keeps two.", { sky: 4, quarry: 2 }, [goal("cells", "cell", 1), opt("wire", "signal", 1)]),
        night("Lamps lit", "The Skylight is dark. The Market Lamp wants Charge.", { quarry: 2 }, [goal("lamp", "charge", 1)]),
        turn("Market day", "A Signal for the Wireman, and a Cell.", { sky: 4, quarry: 3 }, [goal("wire", "signal", 1), goal("cells", "cell", 1)]),
        night("Night market", "The Lamp again, and a Cell if you kept the Charge for it.", { quarry: 2 }, [goal("lamp", "charge", 1), opt("cells", "cell", 1)]),
        turn("Last light", "The last day of the market.", { sky: 4, quarry: 3 }, [goal("wire", "signal", 1), goal("cells", "cell", 1, { reward: 2 })]),
        night("Closing", "The Lamp, twice, as the stalls pack up.", { quarry: 1 }, [goal("lamp", "charge", 2, { reward: 2 })]),
      ],
    },
    stars: [S.nightsLit, S.sold(15)],
  },
  {
    id: "h2", act: "hours", type: "commission", client: "hob", needs: ["eg"], hour: 2,
    name: "The Long Shift",
    letter: "Two o'clock, and the Steamworks never stops now. The Press wears like anything else on this shift, and a seized Press costs us a pour. The Oil Can's by the door. Keep the Boiler drawn down, and keep it all moving. — Hob Danner, foreman",
    before: [["hob", "The night shift's yours. Mind the gauge, mind the Press."]],
    after: [["hob", "A full shift and nothing seized. Magda will want your name."]],
    plan: {
      insight: 5, slots: 8, board: WIDE, wear: true, unlocks: { press: 1, reinforced: 1 },
      features: [boiler("boiler", "s00"), src("quarry", "matter", "s02", "Quarry"), src("oil", "oil", "s04", "Oil Can", 2), term("engine", "steam", "s30", "Engine House"), term("foundry", "alloy", "s34", "Foundry")],
      turns: [
        turn("Clocking on", "Steam for the Engine House, and Alloy for the Foundry. Each time a part works, it wears; six works and it seizes.", { boiler: 2, quarry: 2 }, [goal("engine", "steam", 1), opt("foundry", "alloy", 1)]),
        turn("The Press", "Alloy: two Matter and a Steam at once, and only a Reinforced link carries it. The Oil Can gives one a turn.", { boiler: 3, quarry: 2, oil: 1 }, [goal("foundry", "alloy", 1), goal("engine", "steam", 1)]),
        turn("Grinding", "The same again.", { boiler: 3, quarry: 2, oil: 1 }, [goal("foundry", "alloy", 1), goal("engine", "steam", 1)]),
        turn("Hot", "More Steam: draw the Boiler dry, or its Pressure climbs.", { boiler: 4, quarry: 2, oil: 1 }, [goal("foundry", "alloy", 1), goal("engine", "steam", 2)]),
        turn("Overtime", "Two pours.", { boiler: 4, quarry: 4, oil: 1 }, [goal("foundry", "alloy", 2), goal("engine", "steam", 1)]),
        turn("Still going", "Two pours again.", { boiler: 4, quarry: 4, oil: 1 }, [goal("foundry", "alloy", 2), goal("engine", "steam", 1)]),
        turn("The whistle", "The last of the shift.", { boiler: 4, quarry: 4, oil: 1 }, [goal("foundry", "alloy", 2, { reward: 3 }), goal("engine", "steam", 1)]),
      ],
    },
    stars: [S.noSeize, S.noSteamLost],
  },
  {
    id: "h3", act: "hours", type: "commission", client: "rhee", needs: ["eg"], hour: 3,
    name: "Alloy by Night",
    letter: "Three in the morning. The Nightwatch's forge works only after dark, and it wants Alloy, through a fog off the sea so thick you can't see your own Quarry. By day, the Clinic wants Cells. Find the Matter first. — Captain Rhee",
    before: [["rhee", "Fog on the Row again. My watch can't see the end of the street."]],
    after: [["rhee", "Alloy by night, Cells by day, and not a soul saw how. The watch is grateful."]],
    plan: {
      insight: 7, slots: 8, board: WIDE, fog: true, unlocks: { press: 1, reinforced: 1, lantern: 1 },
      features: [boiler("boiler", "s00"), skylight("sky", "charge", "s04", "Skylight"), hide(src("quarry", "matter", "s22", "Quarry")), term("clinic", "cell", "s30", "Clinic"), lamp("forge", "alloy", "s34", "Night Forge")],
      turns: [
        turn("Fog", "The Quarry is somewhere in the fog. Build or link next to the dark to find it; a Lantern finds everything two sites round.", { sky: 2, quarry: 1 }, [opt("clinic", "cell", 1)]),
        turn("Dusk", "A Cell for the Clinic, from the Skylight's Charge and the Quarry's Matter.", { sky: 3, quarry: 2 }, [goal("clinic", "cell", 1)]),
        night("First watch", "The Night Forge is open: Alloy, pressed from two Matter and a Steam, carried on a Reinforced link.", { boiler: 1, quarry: 3 }, [goal("forge", "alloy", 1)]),
        turn("Grey morning", "Two Cells, and the Boiler is still lit: what's left in it builds Pressure.", { sky: 3, quarry: 3, boiler: 1 }, [goal("clinic", "cell", 2)]),
        night("Second watch", "Two Alloy before morning.", { boiler: 2, quarry: 5 }, [goal("forge", "alloy", 2)]),
        turn("Sea fret", "Two Cells again.", { sky: 3, quarry: 3, boiler: 1 }, [goal("clinic", "cell", 2)]),
        night("Last watch", "Two Alloy, and the watch goes home.", { boiler: 2, quarry: 5 }, [goal("forge", "alloy", 2, { reward: 3 })]),
      ],
    },
    stars: [S.found("quarry", "Quarry", 1), S.noSteamLost],
  },
  {
    id: "h4", act: "hours", type: "commission", client: "ida", needs: ["eg"], hour: 4,
    name: "Fine from Below",
    letter: "Four o'clock, and my best Matter seeps up from the old pumps, a deck below the shop. The Optician wants Fine Cells, and the Cistern down there wants Charge in return. Two Shafts, two decks, and a Lens Grinder in the right place. — Ida Quell",
    before: [["ida", "Father ground lenses over the pumps for the damp. Said it kept the glass honest."]],
    after: [["ida", "Fine, every one of them, and up from the dark. Father would have liked you."]],
    plan: {
      insight: 5, slots: 8, board: WIDE, decks: true, unlocks: { lens: 1 },
      features: [src("spark", "charge", "s00", "Spark"), shaft("down", "s10", "u10", "Down Shaft"), shaft("up", "u24", "s24", "Up Shaft"), src("seep", "matter", "u04", "Seep"), term("optician", "cell", "s30", "Optician"), term("cistern", "charge", "u30", "Cistern")],
      turns: [
        turn("Below", "The Cistern is on the lower deck, and wants Charge: send the Spark's down the Down Shaft.", { spark: 2, seep: 2 }, [goal("cistern", "charge", 1)]),
        turn("Up the Shaft", "The Optician wants a Cell, and the Matter is below: send the Seep's up the Up Shaft.", { spark: 3, seep: 2 }, [goal("optician", "cell", 1), goal("cistern", "charge", 1)]),
        turn("Damp", "It's a long way up. A Reservoir keeps two of whatever's in it overnight, ready for the first beat.", { spark: 3, seep: 3 }, [goal("optician", "cell", 1), opt("cistern", "charge", 1)]),
        turn("The Lens", "A Fine Cell: grind it after the Binder.", { spark: 3, seep: 3 }, [fine("optician", "cell", 1), goal("cistern", "charge", 1)]),
        turn("Busy", "Two Cells, or one Fine: a Fine delivery counts twice.", { spark: 4, seep: 3 }, [goal("optician", "cell", 2), fine("optician", "cell", 1), goal("cistern", "charge", 1)]),
        turn("Ida's order", "The last, and the finest.", { spark: 4, seep: 4 }, [goal("optician", "cell", 2), fine("optician", "cell", 1, { reward: 3 }), goal("cistern", "charge", 1)]),
      ],
    },
    stars: [S.fine(4), S.allGoals],
  },
  {
    id: "h5", act: "hours", type: "commission", client: "tallis", needs: ["eg"], hour: 5,
    name: "Fine Chimes",
    letter: "Five o'clock is the hour the bells were cast for. The Chapel Glass wants Fine Charge, ground true, and the Great Bell wants Signals, on the chime itself when the hour runs long. A Lens Grinder is slow: plan for it. — Mother Tallis",
    before: [["tallis", "Fine glass and a true bell. The Chapel asked for both, once, and got neither."]],
    after: [["tallis", "Listen to that. Every chime on the beat, and the glass singing with it."]],
    plan: {
      insight: 5, slots: 9, board: SQUARE, unlocks: { lens: 1 },
      features: [src("spark", "charge", "s00", "Spark"), src("quarry", "matter", "s04", "Quarry"), term("glass", "charge", "s40", "Chapel Glass"), term("bell", "signal", "s44", "Great Bell")],
      turns: [
        turn("Matins", "Charge for the Chapel Glass.", { spark: 2, quarry: 1 }, [goal("glass", "charge", 1)]),
        chime("First chime", "A chime: four beats. Fine Charge for the Glass: a Lens Grinder grinds what passes it.", { spark: 3, quarry: 2 }, [fine("glass", "charge", 1)]),
        turn("Lauds", "A Signal for the Great Bell, and Fine Charge still.", { spark: 3, quarry: 2 }, [goal("bell", "signal", 1), fine("glass", "charge", 1)]),
        chime("The long hour", "A Signal, and Fine Charge on beat 4 itself.", { spark: 4, quarry: 3 }, [goal("bell", "signal", 1), fine("glass", "charge", 1), on4("glass", "charge", { fine: true })]),
        turn("Vespers", "Three beats again.", { spark: 4, quarry: 3 }, [goal("bell", "signal", 1), fine("glass", "charge", 1)]),
        chime("Five o'clock", "Two Signals, one on the chime, and the Glass.", { spark: 4, quarry: 3 }, [goal("bell", "signal", 2), on4("bell", "signal"), fine("glass", "charge", 1, { reward: 3 })]),
      ],
    },
    stars: [S.beat4Turns(3), S.allGoals],
  },
  {
    id: "h6", act: "hours", type: "commission", client: "grue", needs: ["eg"], hour: 6,
    name: "Echoes in the Walls",
    letter: "Six o'clock, and the Mites are back in the Undercroft walls, chewing whatever they cross. The Clinic wants more Cells than one Binder makes. An Echo sends each one again next turn, if the Mites leave it the links to do it. — Ottilie Grue, mitecatcher",
    before: [["grue", "Hear that? Scratching. And something answering it, a beat behind."]],
    after: [["grue", "Not a link lost. The walls can echo all they like now."]],
    plan: {
      insight: 7, slots: 8, board: WIDE, unlocks: { echo: 1, sentry: 1 },
      features: [src("spark", "charge", "s00", "Spark"), src("quarry", "matter", "s04", "Quarry"), term("clinic", "cell", "s30", "Clinic"), src("kiln", "cell", "s14", "Kiln", 4), term("beacon", "signal", "s34", "Beacon", 4)],
      turns: [
        turn("Quiet", "A Cell for the Clinic.", { spark: 2, quarry: 2 }, [goal("clinic", "cell", 1)]),
        turn("An echo", "An Echo passes one token a beat, and next turn sends a copy of it too, in the same beat.", { spark: 2, quarry: 2 }, [goal("clinic", "cell", 2)]),
        turn("Scratching", "Three Cells, and a Mite walks: a link it crosses carries nothing all turn. A Sentry turns Mites away from the sites next to it.", { spark: 2, quarry: 2 }, [goal("clinic", "cell", 3)], { mites: [["s10", "s11", "s12", "s13"]] }),
        turn("The Beacon", "The Beacon wants a Signal too, and the Kiln gives Cells for it.", { spark: 3, quarry: 3, kiln: 1 }, [goal("clinic", "cell", 2), goal("beacon", "signal", 1)], { mites: [["s04", "s13", "s23", "s33"]] }),
        turn("Down the middle", "Two Cells and a Signal.", { spark: 3, quarry: 3, kiln: 1 }, [goal("clinic", "cell", 2), goal("beacon", "signal", 1)], { mites: [["s02", "s12", "s22"]] }),
        turn("Two at once", "Two Mites.", { spark: 3, quarry: 3, kiln: 1 }, [goal("clinic", "cell", 2), goal("beacon", "signal", 1)], { mites: [["s20", "s21", "s22"], ["s24", "s23", "s22"]] }),
        turn("Six o'clock", "The last of it.", { spark: 3, quarry: 3, kiln: 1 }, [goal("clinic", "cell", 3, { reward: 2 }), goal("beacon", "signal", 1, { reward: 2 })], { mites: [["s01", "s11", "s21", "s31"]] }),
      ],
    },
    stars: [S.noChew, S.echoed(5)],
  },
  {
    id: "h7", act: "hours", type: "commission", client: "ash", needs: ["eg"], hour: 7,
    name: "The Ledger Closes",
    letter: "Seven o'clock, and the Ledger closes at the end of turn five. Four Signals in it, at the Beacon, or the Guild's accounts don't balance. Keep the Clinic in Cells, and bank what Moments you can: a closing day goes wrong. — Professor Ash",
    before: [["ash", "Every hour of the city, written down. Tonight we balance it."]],
    after: [["ash", "Balanced, and with time to spare. I've never written that before."]],
    plan: {
      insight: 5, slots: 9, board: SQUARE,
      features: [src("spark", "charge", "s00", "Spark"), src("quarry", "matter", "s02", "Quarry"), escapement("esc", "s04", "Escapement"), term("clinic", "cell", "s40", "Clinic"), chronometer("chrono", "s24", "Chronometer"), term("beacon", "signal", "s44", "Beacon")],
      books: [{ id: "ledger", name: "The Ledger", res: "signal", n: 4, from: 1, until: 5, must: true, reward: 4 }],
      turns: [
        turn("Opening the books", "The Ledger: four Signals, at the Beacon, by the end of turn 5. A Cell for the Clinic first.", { spark: 2, quarry: 2, esc: 1 }, [goal("clinic", "cell", 1), opt("chrono", "moment", 1)]),
        turn("Entries", "The Escapement gives Moments: bank them in the Chronometer, for a Rewind.", { spark: 2, quarry: 2, esc: 1 }, [goal("clinic", "cell", 1), opt("chrono", "moment", 1)]),
        turn("Columns", "Signals count toward the Ledger.", { spark: 3, quarry: 3, esc: 1 }, [goal("clinic", "cell", 1)]),
        chime("Long hour", "A chime: four beats to fill the book.", { spark: 3, quarry: 3, esc: 1 }, [goal("clinic", "cell", 1)]),
        turn("Closing", "The Ledger closes at the end of this turn.", { spark: 3, quarry: 3, esc: 1 }, [goal("clinic", "cell", 1)]),
        chime("Seven o'clock", "A last chime: two Signals for the Beacon, to see it out.", { spark: 3, quarry: 3, esc: 1 }, [goal("beacon", "signal", 2, { reward: 3 }), goal("clinic", "cell", 1)]),
      ],
    },
    stars: [S.bookBy("ledger", 4), S.peak(3)],
  },
  {
    id: "h8", act: "hours", type: "restoration", client: "magda", needs: ["eg"], hour: 8,
    name: "The Old Boiler",
    letter: "Eight o'clock, the shift whistle, and the old boiler house is a wreck. Riveted Press, riveted main, a plain link where the Alloy should go and a Whistle nobody piped. It chimes now, like everything. Five changes, and make the Whistle keep time. — Magda Furnace",
    before: [["magda", "Vance's apprentice, in my boiler house. Show me the Belltower taught you something."]],
    after: [["magda", "Whistle on the beat, gauge steady, Alloy out. Fine. Better than fine."]],
    plan: {
      insight: 4, slots: 8, board: SQUARE, budget: 5, unlocks: { press: 1, reinforced: 1 }, pressure: { boiler: 3 },
      features: [boiler("boiler", "s00"), src("quarry", "matter", "s02", "Quarry"), term("whistle", "steam", "s20", "Whistle"), term("engine", "steam", "s40", "Engine House"), term("foundry", "alloy", "s44", "Foundry")],
      prebuilt: {
        nodes: { s12: { kind: "press", riveted: true }, s31: { kind: "relay", riveted: true } },
        links: [
          { from: "s00", to: "s12", riveted: true }, { from: "s02", to: "s12", riveted: true }, { from: "s12", to: "s44" },
          { from: "s00", to: "s31", riveted: true }, { from: "s31", to: "s40", riveted: true },
        ],
      },
      turns: [
        turn("Three on the gauge", "The Whistle wants Steam on beat 3 only. The Alloy needs a Reinforced link. Every edit counts against the five.", { boiler: 8, quarry: 2 }, [rhythm("whistle", "steam", [0, 0, 1]), goal("engine", "steam", 1), goal("foundry", "alloy", 1)]),
        chime("A chime", "Four beats, and the Whistle wants Steam any time in them.", { boiler: 10, quarry: 2 }, [goal("whistle", "steam", 1), goal("engine", "steam", 1), goal("foundry", "alloy", 1)]),
        turn("Shift change", "Beat 3 again.", { boiler: 8, quarry: 2 }, [rhythm("whistle", "steam", [0, 0, 1]), goal("engine", "steam", 1), goal("foundry", "alloy", 1)]),
        chime("Eight o'clock", "The shift whistle, the last of it.", { boiler: 10, quarry: 2 }, [goal("whistle", "steam", 1), goal("engine", "steam", 1), goal("foundry", "alloy", 1, { reward: 3 })]),
      ],
    },
    stars: [S.full(3), S.left(16)],
  },
  {
    id: "h9", act: "hours", type: "commission", client: "ringer", needs: ["eg"], hour: 9,
    name: "Rhythm in the Dark",
    letter: "Nine o'clock, and the fog's in Brasswick square so thick I ring by feel. The Bell takes Charge in the rhythm I give, and the Chime a Cell. The Matter for the Cells is out there somewhere. Find it, and keep time. — Brother Coil",
    before: [["ringer", "I can't see the rope. I can hear it, though. Listen with me."]],
    after: [["ringer", "Every stroke where it should be, and not a soul could see. That's ringing."]],
    plan: {
      insight: 5, slots: 8, board: WIDE, fog: true, unlocks: { lantern: 1 },
      features: [src("spark", "charge", "s00", "Spark"), hide(src("quarry", "matter", "s24", "Quarry")), term("bell", "charge", "s30", "Bell"), term("chime", "cell", "s34", "Chime")],
      turns: [
        turn("Strike", "The Bell takes Charge on beats 1 and 2, and none on beat 3.", { spark: 2 }, [rhythm("bell", "charge", [1, 1, 0])]),
        turn("Late", "Beats 2 and 3 now: a link can wait for a beat before it carries.", { spark: 2 }, [rhythm("bell", "charge", [0, 1, 1])]),
        turn("The Chime", "The Chime wants a Cell on beat 3 only, and the Matter is in the fog.", { spark: 3, quarry: 1 }, [rhythm("bell", "charge", [1, 1, 0]), rhythm("chime", "cell", [0, 0, 1])]),
        turn("Peal", "Beats 2 and 3, and the Chime on beat 3.", { spark: 3, quarry: 1 }, [rhythm("bell", "charge", [0, 1, 1]), rhythm("chime", "cell", [0, 0, 1])]),
        turn("Changes", "Beats 1 and 2, and the Chime on beat 2.", { spark: 3, quarry: 1 }, [rhythm("bell", "charge", [1, 1, 0]), rhythm("chime", "cell", [0, 1, 0])]),
        turn("Nine o'clock", "Every beat, and the Chime on beat 3.", { spark: 5, quarry: 1 }, [rhythm("bell", "charge", [1, 1, 1]), rhythm("chime", "cell", [0, 0, 1], { reward: 3 })]),
      ],
    },
    stars: [S.rhythms, S.allFound],
  },
  {
    id: "h10", act: "hours", type: "trial", client: "pike", needs: ["eg"], hour: 10,
    name: "The Four Chairs",
    letter: "Ten o'clock, and the four Chairs of the Guild want one table between them: a Core on it, made with no Relays and four parts at most. I count parts. Magda counts output, Cassius counts folds, Ines counts shapes. Satisfy all of us. — Wendell Pike",
    before: [["pike", "Four Chairs, one apprentice. We don't agree on anything else."]],
    after: [["pike", "Not a part too many. Cassius says the fold is pretty. I'll allow it."]],
    plan: {
      insight: 8, slots: 4, board: SQUARE, noRelays: true, unlocks: { synchronizer: 1, insulated: 1, instant: 1 },
      features: [src("spark", "charge", "s00", "Spark"), src("quarry", "matter", "s02", "Quarry"), src("kiln", "cell", "s04", "Kiln", 3), term("clinic", "cell", "s40", "Clinic"), term("table", "core", "s42", "Chairs' Table", 4), term("beacon", "signal", "s44", "Beacon")],
      turns: [
        turn("Pike's test", "A Cell for the Clinic. No Relays in this job, and four parts at most.", { spark: 2, quarry: 2 }, [goal("clinic", "cell", 1)]),
        turn("Magda's test", "A Signal for the Beacon, and a Cell if you can.", { spark: 2, quarry: 2 }, [goal("beacon", "signal", 1), opt("clinic", "cell", 1)]),
        turn("Cassius's test", "Fold what works: a fold is one part. The Kiln gives Cells.", { spark: 3, quarry: 3, kiln: 2 }, [goal("beacon", "signal", 1)]),
        turn("Ines's test", "The Table wants a Core: a Synchronizer joins a Cell and a Signal that arrive in the same beat, and only an Insulated link carries it.", { spark: 3, quarry: 3, kiln: 2 }, [goal("table", "core", 1)]),
        turn("All four", "A Core and a Signal.", { spark: 3, quarry: 3, kiln: 2 }, [goal("table", "core", 1), goal("beacon", "signal", 1)]),
        chime("Ten o'clock", "The hour chimes: four beats, a Core for the Table, and a Signal.", { spark: 3, quarry: 3, kiln: 2 }, [goal("table", "core", 1, { reward: 3 }), goal("beacon", "signal", 1)]),
      ],
    },
    stars: [S.timeWonder, S.peak(3)],
  },
  {
    id: "h11", act: "hours", type: "commission", client: "moss", needs: ["eg"], hour: 11,
    name: "The Nest Below",
    letter: "Eleven o'clock, and there's a Nest on the lower deck, under the Clinic's works. The Oil Well's down there too, one can a turn: it oils the Binder upstairs, or it goes in the Nest, and three cans clear it. Not both, not every turn. — Moss Underhill, pumpman",
    before: [["moss", "One Oil Well, two jobs for it. The pumps never had enough of anything."]],
    after: [["moss", "Nest's quiet, Binder's sweet. I'll sleep tonight, for once."]],
    plan: {
      insight: 6, slots: 8, board: WIDE, decks: true, wear: true, unlocks: { sentry: 2 },
      features: [src("spark", "charge", "s00", "Spark"), src("quarry", "matter", "s04", "Quarry"), shaft("up", "u10", "s10", "Up Shaft"), src("well", "oil", "u00", "Oil Well", 2), nest("nest", "u23", "Nest"), term("clinic", "cell", "s30", "Clinic")],
      turns: [
        turn("Upstairs", "Cells for the Clinic. Each time a part works, it wears; six works and it seizes.", { spark: 2, quarry: 2 }, [goal("clinic", "cell", 1)]),
        turn("The Well", "The Oil Well is on the lower deck: send its Oil up the Shaft to oil the Binder, or to the Nest to clear it.", { spark: 2, quarry: 2, well: 1 }, [goal("clinic", "cell", 1)], { mites: [["u23", "u22", "u21"]] }),
        turn("Wearing", "Two Cells. Inventions wear half as fast.", { spark: 3, quarry: 3, well: 1 }, [goal("clinic", "cell", 2)], { mites: [["u23", "u13", "u03"]] }),
        turn("Breeding", "Two walks below now.", { spark: 3, quarry: 3, well: 1 }, [goal("clinic", "cell", 2)], { mites: [["u23", "u22", "u12", "u02"], ["u23", "u33", "u32"]] }),
        turn("Grinding", "Two Cells.", { spark: 3, quarry: 3, well: 1 }, [goal("clinic", "cell", 2)], { mites: [["u23", "u24", "u14"], ["u23", "u22", "u21", "u20"]] }),
        turn("Late", "Two Cells.", { spark: 3, quarry: 3, well: 1 }, [goal("clinic", "cell", 2)], { mites: [["u23", "u13", "u12", "u11"], ["u23", "u32", "u31"]] }),
        turn("Eleven o'clock", "The last of it.", { spark: 3, quarry: 3, well: 1 }, [goal("clinic", "cell", 2, { reward: 3 })], { mites: [["u23", "u22", "u21", "u11"], ["u23", "u24"]] }),
      ],
    },
    stars: [S.noSeize, S.cleared("nest", 5)],
  },
  {
    id: "h12", act: "hours", type: "grand", client: "vance", needs: ["eg"], hour: 12,
    name: "Midnight",
    letter: "The last hour of the dial, and the one we fought for. A year to the night since the Festival. Ten turns in two movements: keep the city through an evening of day and night with the old Boiler under you, then, while every turn chimes, send the Regulator its Cores by midnight. No one winds it. We just keep it company. — Odile Vance",
    before: [["vance", "Midnight again. A year, near enough."], ["tamsin", "It's never once stopped. I check."]],
    after: [["vance", "Twelve strokes, and the Regulator keeps them itself. That's every hour on the dial, apprentice."], ["tamsin", "So what do we do now?"], ["vance", "Now? We mend clocks. Somebody has to."]],
    plan: {
      insight: 5, slots: 9, board: SQUARE, movements: [1, 6],
      pressure: { boiler: 3 },
      unlocks: { synchronizer: 6, insulated: 6 },
      features: [src("spark", "charge", "s00", "Spark"), src("quarry", "matter", "s02", "Quarry"), boiler("boiler", "s04", "Boiler"), term("engine", "steam", "s40", "Engine House"), term("clinic", "cell", "s42", "Clinic"), lamp("lamp", "signal", "s44", "Square Lamp"), term("regulator", "core", "s20", "Regulator", 6)],
      turns: [
        turn("I. Evening", "The first movement: day and night, with the Boiler at Pressure 3; at 6 it bursts. Steam for the Engine House, and a Cell for the Clinic.", { spark: 2, quarry: 2, boiler: 2 }, [goal("engine", "steam", 2), goal("clinic", "cell", 1)]),
        night("I. Dusk", "Night: the Square Lamp takes Signals.", { spark: 2, quarry: 2, boiler: 2 }, [goal("engine", "steam", 2), goal("lamp", "signal", 1)]),
        turn("I. A late day", "Two Cells.", { spark: 3, quarry: 3, boiler: 2 }, [goal("engine", "steam", 2), goal("clinic", "cell", 2)]),
        night("I. Night", "Everything.", { spark: 3, quarry: 3, boiler: 2 }, [goal("engine", "steam", 2), goal("lamp", "signal", 1), goal("clinic", "cell", 1)]),
        turn("I. The last light", "The first movement ends.", { spark: 3, quarry: 3, boiler: 3 }, [goal("engine", "steam", 2), goal("clinic", "cell", 2)]),
        chime("II. The chimes", "The second movement: every turn chimes. The Regulator wants a Core: a Synchronizer joins a Cell and a Signal in the same beat, and only an Insulated link carries it.", { spark: 3, quarry: 3, boiler: 2 }, [goal("engine", "steam", 1), goal("clinic", "cell", 1), opt("regulator", "core", 1, { reward: 2 })]),
        chime("II. Night", "Night, and the Lamp.", { spark: 3, quarry: 3, boiler: 2 }, [goal("engine", "steam", 1), goal("lamp", "signal", 1), goal("regulator", "core", 1)], { night: true }),
        chime("II. Quarter to", "A Core and a Cell.", { spark: 3, quarry: 3, boiler: 2 }, [goal("engine", "steam", 1), goal("clinic", "cell", 1), goal("regulator", "core", 1)]),
        chime("II. Five to", "Night, and the Lamp.", { spark: 3, quarry: 3, boiler: 2 }, [goal("engine", "steam", 1), goal("lamp", "signal", 1), goal("regulator", "core", 1)], { night: true }),
        chime("II. Midnight", "The Grand Work: a Core for the Regulator on the stroke of midnight, and the Engine House kept.", { spark: 3, quarry: 3, boiler: 2 }, [goal("regulator", "core", 1, { reward: 4 }), goal("engine", "steam", 1), goal("clinic", "cell", 1)], { grand: true }),
      ],
    },
    stars: [S.full(3), S.left(28)],
  },
];

export const JOB = Object.fromEntries(JOBS.map((j) => [j.id, j]));

// The acts, and the hour of the dial each district sits under.
export const ACTS = [
  { id: "prologue", name: "Prologue", place: "Vance's Workshop", hours: "XII", text: "Coilhaven, the city of springs. Its Great Regulator keeps every clock in time. You are Master Vance's new apprentice.", jobs: JOBS.filter((j) => j.act === "prologue").map((j) => j.id) },
  { id: "brasswick", name: "Act I", place: "Brasswick", hours: "I–II", text: "The market district, where the springs run slowest. The Market Clock has stopped, and Brasswick with it.", jobs: JOBS.filter((j) => j.act === "brasswick").map((j) => j.id) },
  { id: "steamworks", name: "Act II", place: "The Steamworks", hours: "III–IV", text: "The furnaces that heat the city. The shifts run long, the stokers say the hours are shorter than they were, and a strike is coming.", jobs: JOBS.filter((j) => j.act === "steamworks").map((j) => j.id) },
  { id: "lantern", name: "Act III", place: "Lantern Row", hours: "V–VI", text: "The glassworks, the lens grinders and the Observatory, where the Row works by day and by night. The nights are getting longer, and only the Guild's clock agrees.", jobs: JOBS.filter((j) => j.act === "lantern").map((j) => j.id) },
  { id: "undercroft", name: "Act IV", place: "The Undercroft", hours: "VII–IX", text: "Below the city: flooded pumps, works on two decks in the dark, and mites in the walls. Somewhere down here are the Regulator's roots, and Master Vance.", jobs: JOBS.filter((j) => j.act === "undercroft").map((j) => j.id) },
  { id: "belltower", name: "Act V", place: "The Belltower", hours: "X–XI", text: "Inside the Regulator itself, under the bells, where beats run long and the walls remember. Pell means to overwind it at the Festival of Hours.", jobs: JOBS.filter((j) => j.act === "belltower").map((j) => j.id) },
  { id: "hours", name: "After the story", place: "The Hours", hours: "◎", text: "The story is told and the Regulator keeps time. Twelve jobs, one for each hour of the dial, each bringing the acts together. They open in any order.", jobs: JOBS.filter((j) => j.act === "hours").map((j) => j.id) },
];
export const ACT = Object.fromEntries(ACTS.map((a) => [a.id, a]));

// The districts still to come, shown dark on the dial: none, now.
export const LATER = [];

// ---------- Plans and progress ----------

// The plan a job is played with: the job's, marked as a campaign job, with
// one more Stability when the assist is on (it costs no star).
export const ASSIST = 1;
// Masterwork (1.25.0), once the story is told: every job again with
// MASTERWORK less Stability (never below 1), no assist, and a Grand Work in
// one go, with no movement to begin again from.
export const MASTERWORK = 1;
export function jobPlan(id, { assist = false, masterwork = false } = {}) {
  const job = JOB[id];
  if (!job?.plan) return null; // a Scene has no board
  const plan = JSON.parse(JSON.stringify(job.plan));
  const base = plan.stability ?? 3;
  if (masterwork) return { ...plan, kind: "campaign", job: id, stability: Math.max(1, base - MASTERWORK), masterwork: true };
  return {
    ...plan, kind: "campaign", job: id,
    stability: base + (assist ? ASSIST : 0),
    ...(assist ? { assist: true } : {}),
  };
}
// For cleanRun: a saved campaign plan, rebuilt from the code.
export const planOf = (raw) => (raw && typeof raw.job === "string" && JOB[raw.job] ? jobPlan(raw.job, { assist: raw.assist === true, masterwork: raw.masterwork === true }) : null);

// The stars a finished job earned: [finished, second, third].
export function starsOf(st) {
  const job = JOB[st.plan.job];
  if (!job || st.phase !== "won") return [false, false, false];
  return [true, ...job.stars.map((s) => Boolean(s.test(st)))];
}
export const starCount = (stars) => stars.filter(Boolean).length;
// The Masterwork star (1.25.0): the job finished at Masterwork with both
// its stars, a Stability star counting the Stability Masterwork took.
export function masterStar(st) {
  const job = JOB[st.plan.job];
  if (!job?.plan || !st.plan.masterwork || st.phase !== "won") return false;
  const taken = (job.plan.stability ?? 3) - st.plan.stability;
  const as = { ...st, stability: st.stability + taken };
  return job.stars.every((s) => Boolean(s.test(as)));
}
// Masterwork opens once the story is told: the job that ends it has a star.
export const masterworkOpen = (progress) => JOBS.filter((j) => j.endings).every((j) => (progress[j.id]?.stars || 0) >= 1);
// The story is told once the Heartspring's Grand Work has a star: Masterwork,
// the Hours and the Regulator style open with it.
export const storyDone = masterworkOpen;

// ---------- Curios (1.25.0) ----------
// Rewards for stars, and nothing else: they add no power. Some decorate the
// Great Machine at the heart of the dial; the rest change how the board
// looks (its jewels, its plate, its lamp), and can be swapped at will.
// `needs` counts stars, Masterwork stars (`masters`) or Hours finished.
export const BOARDED_JOBS = JOBS.filter((j) => j.plan);
export const HOURS = JOBS.filter((j) => j.act === "hours");
export const CURIOS = Object.freeze([
  { id: "cuckoo", kind: "machine", name: "The Cuckoo", text: "A brass bird that calls the hour from the Great Machine.", needs: { stars: 25 } },
  { id: "orrery", kind: "machine", name: "The Orrery", text: "Three planets on wires, turning round the Heartspring.", needs: { stars: 75 } },
  { id: "rose", kind: "plate", name: "Rose-gold plate", text: "The board's plate in warm rose gold.", needs: { stars: 120 } },
  { id: "pendulum", kind: "machine", name: "The Gilded Pendulum", text: "A long pendulum that swings beneath the Great Machine.", needs: { stars: 150 } },
  { id: "moon", kind: "machine", name: "The Moon Dial", text: "The moon's phase, for every star in Coilhaven.", needs: { stars: BOARDED_JOBS.length * 3 } },
  { id: "blued", kind: "plate", name: "Blued-steel plate", text: "The board's plate in heat-blued steel.", needs: { hours: 3 } },
  { id: "enamel", kind: "jewels", name: "Enamel jewels", text: "Tokens in flat, bright enamel instead of cut stones.", needs: { hours: 6 } },
  { id: "gaslight", kind: "lamp", name: "Gaslight", text: "A cold white lamp over the board.", needs: { hours: 9 } },
  { id: "bells", kind: "machine", name: "The Twelve Bells", text: "A bell for every Hour, round the rim of the Great Machine.", needs: { hours: HOURS.length } },
  { id: "burin", kind: "machine", name: "The Engraver's Burin", text: "The Masterwork stars engraved round the Heartspring's case.", needs: { masters: 12 } },
  { id: "moonstone", kind: "jewels", name: "Moonstone jewels", text: "Tokens in pale, milky moonstone.", needs: { masters: 30 } },
  { id: "green", kind: "lamp", name: "The Green Shade", text: "A banker's lamp, green-shaded, over the board.", needs: { masters: 50 } },
]);
export const CURIO = Object.freeze(Object.fromEntries(CURIOS.map((c) => [c.id, c])));
// The board's looks, each with the default first and the Curios that change it.
export const LOOKS = Object.freeze({
  jewels: { name: "Jewels", options: [["gems", "Cut stones"], ["enamel", "Enamel"], ["moonstone", "Moonstone"]] },
  plate: { name: "Plate", options: [["gilt", "Gilt brass"], ["rose", "Rose gold"], ["blued", "Blued steel"]] },
  lamp: { name: "Lamp", options: [["warm", "Oil lamp"], ["gaslight", "Gaslight"], ["green", "Green shade"]] },
});
export const LOOK_DEFAULT = Object.freeze(Object.fromEntries(Object.entries(LOOKS).map(([k, v]) => [k, v.options[0][0]])));

// What the stars come to: stars, Masterwork stars and Hours finished.
export function tally(progress) {
  const jobs = BOARDED_JOBS.map((j) => progress?.[j.id]).filter(Boolean);
  return {
    stars: jobs.reduce((n, p) => n + (p.stars || 0), 0),
    masters: jobs.filter((p) => p.master).length,
    hours: HOURS.filter((j) => (progress?.[j.id]?.stars || 0) >= 1).length,
  };
}
export const curioEarned = (curio, t) => Object.entries(curio.needs).every(([k, n]) => (t[k] || 0) >= n);
export const curiosEarned = (progress) => {
  const t = tally(progress);
  return CURIOS.filter((c) => curioEarned(c, t)).map((c) => c.id);
};
export function curioNeeds(curio) {
  const [k, n] = Object.entries(curio.needs)[0];
  if (k === "stars") return `${n} stars`;
  if (k === "masters") return `${n} Masterwork stars`;
  return n === HOURS.length ? "every Hour finished" : `${n} Hours finished`;
}
// A board look in force: the one chosen if its Curio has been earned, else the default.
export function lookOf(look, progress) {
  const earned = new Set(curiosEarned(progress));
  return Object.fromEntries(Object.keys(LOOKS).map((k) => {
    const v = look?.[k];
    return [k, v && v !== LOOK_DEFAULT[k] && earned.has(v) ? v : LOOK_DEFAULT[k]];
  }));
}

// Whether a job can be played: the Prologue's first always; any other once
// one of the jobs it follows has a star (a branch needs only one of its
// arms).
export function isOpen(id, progress) {
  const job = JOB[id];
  if (!job) return false;
  if (!job.needs?.length) return true;
  return job.needs.some((a) => done(progress[a]));
}
// A job is done once it has a star; a Scene (1.24.0), once its choice is made.
const done = (p) => (p?.stars || 0) >= 1 || Boolean(p?.chosen);
// Each job's progress, with the Scene's choice as its own entry: what
// isOpen and nextJob read.
export function progressOf(campaign) {
  const out = { ...(campaign?.jobs || {}) };
  for (const j of JOBS) if (j.choice && campaign?.choice) out[j.id] = { stars: 0, chosen: campaign.choice };
  return out;
}
export const CHOICES = Object.freeze(JOBS.find((j) => j.choice)?.choice.options.map((o) => o.id) || []);
// The act a job belongs to is open when its first job is.
export const actOpen = (actId, progress) => ACT[actId]?.jobs.some((id) => isOpen(id, progress)) ?? false;
// The job to play next: the first open main-line job without a star.
export function nextJob(progress) {
  return JOBS.find((j) => j.main && isOpen(j.id, progress) && !done(progress[j.id]) && !(j.branch && JOBS.some((k) => k.branch === j.branch && k !== j && progress[k.id]?.stars >= 1)))?.id ?? null;
}
// The turn a movement of a Grand Work starts on, at or before `turn`.
export function movementStart(plan, turn) {
  const starts = (plan.movements || [1]).filter((t) => t <= turn);
  return starts.length ? starts[starts.length - 1] : 1;
}

// ---------- The Ledger (1.26.0) ----------
// Master Vance's own pages: twenty, four to each act. Three come from the
// act's side jobs (its restoration, duel and trial), found by finishing
// them; the fourth from its Grand Work, found with all three stars. They
// are read in the Journal, and nothing in play depends on them. Whether a
// page is found is worked out from the stars, so nothing new is saved.
export const LEDGER = Object.freeze([
  // Brasswick
  { id: "l1", job: "a8", title: "The Music Box", text: "I made this box for the Regulator's winding room, to play while the Guild wound it. They wind it forwards, always forwards. Played backwards, the tune is a map of the way down. If it ever comes back to you, wind it backwards." },
  { id: "l2", job: "a5", title: "The Clerk", text: "Wendell Pike fined me today for a repair I hadn't licensed. He counts parts the way a miser counts coins, and I like him for it, whatever he thinks of me. A clock with fewer parts takes less to keep. Remember that when you meet his master." },
  { id: "l3", job: "a7", title: "The Narrow Way", text: "Halloran set me the same trial twenty years ago. I failed it twice. The third time I stopped trying to impress the Guild and built only what the job asked for. Ash wrote one word in the margin: noticed." },
  { id: "l4", job: "ag", title: "Brasswick's Spare Hours", text: "I built the Market Clock the year I left the Guild, and I built it to run a little fast, so that Brasswick would always have an hour to spare. Now it runs slow, and I didn't make it so. Something is drinking from it." },
  // The Steamworks
  { id: "l5", job: "b4", title: "The Plans", text: "The Guild's surveyor brought new plans for the Steamworks mains: every pipe laid to bleed into the deep main under Furnace Street. I asked where the deep main goes. He said, \"Down.\" I copied the plans before he took them back." },
  { id: "l6", job: "b6", title: "Magda", text: "Magda Furnace and I were apprentices on the same floor. She wanted output; I wanted to know why. We were both right, which is the worst way to quarrel. If she ever hands you one of my pages, she has forgiven me." },
  { id: "l7", job: "b7", title: "Nine Hours in Seven", text: "Hob's shift runs seven hours by the Guild's clock and nine in the men's bones. I timed one with my own watch. The Regulator's hours are short, and somebody is keeping the difference." },
  { id: "l8", job: "bg", title: "Guild Time", text: "The hours go down the Furnace pipes into the roots of the city, and up again into the Belltower. The Guild sells them back to the districts by the quarter hour and calls it Guild Time. I have seen the accounts. I have to stop it, and I don't yet know how." },
  // Lantern Row
  { id: "l9", job: "c4", title: "My Master", text: "My master kept this orrery, and she told me of a fifth Wonder: a spring that keeps time without taking it. I laughed at her. She said a clockmaker who laughs at a spring has never been wound by one." },
  { id: "l10", job: "c6", title: "Rooms in Rooms", text: "Cassius asked me what I was folding when I left the Guild. A Living Core, I told him, inside a Clockwork of Time, inside something I hadn't a name for yet. He said it couldn't be done. He'd had a glass of wine, and he was very nearly right." },
  { id: "l11", job: "c7", title: "Long Nights", text: "The Guild bought up the Row's oil the week I asked Penhallow for the Regulator's old drawings. Every part that seizes is a lamp that can't be lit, and a dark night is a long one. Long nights are hours too. They take those as well." },
  { id: "l12", job: "cg", title: "Nell's Lamp", text: "Nell let me sleep in the lamp room. Her light runs on nobody's clock: it makes its own time and gives it away. It's the nearest thing to the fifth Wonder I have ever seen. Tomorrow I go under the city. If I don't come back, the Ledger is yours." },
  // The Undercroft
  { id: "l13", job: "d5", title: "The First Mite", text: "I built the first Mite in Moss's pump house, from a broken escapement and a spoonful of spite. It eats one tooth from a gear and goes home. A clock that loses a tooth a night runs slow, but it never breaks. Forgive me, Moss." },
  { id: "l14", job: "d7", title: "Ines", text: "Ines Lark has mapped my Mites' walks all the way to the roots. Of course she has: she sees shapes where the rest of us see tunnels. I left her a note in the Echo vault. If she reads it she'll know, and I think she'll keep it to herself." },
  { id: "l15", job: "d8", title: "Counting Steps", text: "Kit taught me the stair in the dark: count the steps and listen. Down here you can hear the Regulator drink. It sounds like a kettle that never boils. Every night it drinks a little less, and that is my doing." },
  { id: "l16", job: "dg", title: "The Festival of Hours", text: "Pell means to overwind it at the Festival of Hours: every district's time, all at once, wound into one spring. It would hold Coilhaven still for good, and he would call it order. I can slow it. I can't stop it. Someone must rebuild it, and it can't be me: they know my hands." },
  // The Belltower
  { id: "l17", job: "e4", title: "The Bench", text: "I built this bench to answer the bells, and it never once agreed with them. An Echo hears what you send it and says it again the turn after. That is all the Heartspring is, really: a clock that listens to itself instead of to the city." },
  { id: "l18", job: "e6", title: "Aurelian", text: "Aurelian Pell was the best student the Guild ever had, and the loneliest. He believes time is scarce, so he keeps it. He has never had to make do, and so he has never learned that making do is where new things come from." },
  { id: "l19", job: "e7", title: "Four, Then Five", text: "A Living Core, a Clockwork of Time, a Dream Architecture, a Thinking Ecosystem: each is a shape, used on purpose. Fold all four into one and the fifth keeps time without taking it. I worked it out on the back of a coal bill. I'm almost sure." },
  { id: "l20", job: "eg", title: "The Last Page", text: "If you are reading this, it is wound, and nobody wound it. I left you the shop, the bench and the Ledger because you answer every commission, even the dull ones. That is all a clockmaker is. Keep the Ledger. Write the next page yourself." },
].map((p) => Object.freeze({ ...p, act: JOB[p.job].act, needs: JOB[p.job].type === "grand" ? 3 : 1 })));
export const PAGE_OF = Object.freeze(Object.fromEntries(LEDGER.map((p) => [p.job, p])));
export const pageFound = (page, progress) => (progress?.[page.job]?.stars || 0) >= page.needs;
export const pagesFound = (progress) => LEDGER.filter((p) => pageFound(p, progress)).map((p) => p.id);
