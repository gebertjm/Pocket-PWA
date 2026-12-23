// Fold: seeded runs. A seed makes a plan of 12 to 20 turns: fixtures that
// arrive over the run, each turn's supply, events, and goals. Pure and
// deterministic: the same seed always makes the same run.
//
// Every run carries its own proof. While the plan is made, a ghost engineer
// plays it with the same rules and limits as the player (one change a turn,
// Insight, ports, slots), and each turn's goals are set from what the
// ghost's network really delivered. So every goal, must or not, was met by
// someone; the tests replay the ghost's actions to check it.
import { RES, SITES, SITE, EVENTS, KINDS, UPGRADES, TOPOLOGY, TOPOLOGY_IDS, BOOM_REWARD } from "./content.js";
import {
  newRun, execute, runTurn, applyAction, buildCheck, installCheck, linkCheck, foldPlan, portsUsed, slotsUsed, isActive,
  expandCheck, isUnlocked, NEIGHBOURS, onBoard, goalsMet, turnDef, overtimeCheck, overtimeCost, topoCount, pairBeats, deepenCheck, deepenCost,
} from "./sim.js";

export const MIN_TURNS = 12;
export const MAX_RUN = 20;

// ---------- Seeds ----------

export function rng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (n) => Math.floor(next() * n),
    chance: (p) => next() < p,
    pick: (list) => list[Math.floor(next() * list.length)],
  };
}

// Seeds are shown as six letters and digits (no 0, 1, I or O).
const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
export const SEED_LIMIT = 32 ** 6;

export function seedCode(seed) {
  let n = seed % SEED_LIMIT;
  let out = "";
  for (let i = 0; i < 6; i++) {
    out = ALPHABET[n % 32] + out;
    n = Math.floor(n / 32);
  }
  return out;
}

// Today's run: the same seed for everyone on the same calendar day, from
// the date alone, so it needs no server and works offline. `day` is a
// local date as "YYYY-MM-DD". FNV-1a, then a mix, so neighbouring days
// land far apart.
export const DAY_RE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
export function dailySeed(day) {
  if (!DAY_RE.test(day)) throw new Error(`Not a day: ${day}`);
  let h = 0x811c9dc5;
  for (const ch of `fold-daily:${day}`) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) % SEED_LIMIT;
}

// The daily run's plan: an ordinary seeded run, marked with its day.
export const dailyPlan = (day) => ({ ...generateRun(dailySeed(day)), daily: day });

export function parseSeed(code) {
  const s = String(code || "").trim().toUpperCase();
  if (!/^[2-9A-HJ-NP-Z]{6}$/.test(s)) return null;
  return [...s].reduce((n, ch) => n * 32 + ALPHABET.indexOf(ch), 0);
}

// ---------- Fixtures ----------

const NAMES = {
  source: { charge: ["Spark", "Ember", "Flint"], matter: ["Quarry", "Scree", "Loam"], cell: ["Spring", "Well"] },
  terminal: {
    cell: ["Clinic", "Ward", "Nursery"], signal: ["Beacon", "Tower", "Lantern"], charge: ["Forge", "Kiln"], matter: ["Mill", "Mason"],
    core: ["Engine", "Reactor", "Orrery"],
  },
};
const GRAND = {
  signal: ["The Lighthouse", "The Observatory", "The Signal Fire"],
  cell: ["The Hospice", "The Garden"],
  charge: ["The Furnace", "The Dynamo"],
  matter: ["The Cathedral", "The Causeway"],
  core: ["The Heart Engine", "The Starforge"],
};
const PLURAL = { charge: "Charge", matter: "Matter", cell: "Cells", signal: "Signals", core: "Cores" };

// Sources stand on the top row and terminals on the bottom; the parts go
// between them.
function layout(r, length) {
  const top = SITES.filter((s) => s.r === 0).map((s) => s.id);
  const bottom = SITES.filter((s) => s.r === 3).map((s) => s.id);
  const shuffle = (list) => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = r.int(i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  // Keep the two first sources side by side, as in the tutorial.
  const firstPair = r.int(3);
  const tops = [top[firstPair], top[firstPair + 1], ...shuffle(top.filter((_, i) => i !== firstPair && i !== firstPair + 1))];
  const bottoms = shuffle(bottom);
  const used = new Set();
  const name = (kind, res) => {
    const choice = NAMES[kind][res].filter((n) => !used.has(n));
    const n = r.pick(choice.length ? choice : NAMES[kind][res]);
    used.add(n);
    return n;
  };
  const sources = [
    { res: "charge", from: 1 },
    { res: "matter", from: 1 },
    { res: "cell", from: 4 + r.int(3) },
    { res: r.pick(["charge", "matter"]), from: Math.floor(length * 0.6) + r.int(2) },
  ];
  const cm = r.pick(["charge", "matter"]);
  const terminals = [
    { accepts: ["cell"], from: 1 },
    { accepts: ["signal"], from: 2 + r.int(2) },
    { accepts: [cm], from: 5 + r.int(3) },
    // The fourth wants Cores, the third tier: a Synchronizer's work.
    { accepts: ["core"], from: coreFrom(length) + r.int(2) },
  ];
  const features = [];
  sources.forEach((s, i) => {
    const n = name("source", s.res);
    features.push({ id: n.toLowerCase(), kind: "source", res: s.res, site: tops[i], from: s.from, name: n });
  });
  terminals.forEach((t, i) => {
    const n = name("terminal", t.accepts[0]);
    features.push({ id: n.toLowerCase(), kind: "terminal", accepts: t.accepts, site: bottoms[i], from: t.from, name: n });
  });
  return features;
}

const coreFrom = (length) => Math.floor(length * 0.5);

// When the new parts and upgrades arrive: a few at a time, the
// Synchronizer and Insulated links two turns before Cores are wanted.
function unlocksFor(length, features) {
  const core = features.find((f) => f.kind === "terminal" && f.accepts.includes("core"));
  const at = (p) => Math.max(2, Math.ceil(length * p));
  const sync = Math.max(2, core.from - 2);
  return {
    twoway: 3, reinforced: 4, instant: at(0.3), catalyst: at(0.4), capacitive: at(0.45), synchronizer: sync, insulated: sync,
    // Topology, from a third of the way in: the Nexus last, once Cell
    // sources and Cores are about.
    triad: at(0.35), redundancy: at(0.45), bridge: at(0.5), circuit: at(0.55), nexus: Math.min(length - 1, Math.max(sync + 1, at(0.65))),
  };
}

// What a turn brings: fixtures that arrive and parts or upgrades unlocked.
function newsFor(plan, t) {
  const parts = Object.entries(plan.unlocks).filter(([, at]) => at === t)
    .map(([key]) => (KINDS[key] ? `the ${KINDS[key].name}` : TOPOLOGY[key] ? TOPOLOGY[key].news : `${UPGRADES[key].name} links`));
  return parts.length ? `New: ${parts.join(" and ")}.` : "";
}

function supplyFor(r, features, t) {
  const supply = {};
  for (const f of features) {
    if (f.kind !== "source" || !isActive(f, t)) continue;
    let n;
    if (f.res === "cell") n = Math.min(3, 1 + Math.floor((t - f.from) / 4));
    else if (f.from > 1) n = Math.min(3, 1 + Math.floor((t - f.from) / 3));
    else n = t === 1 ? 1 : Math.min(5, 2 + Math.floor((t - 2) / 3));
    if (t > 2 && r.chance(0.25)) n = Math.min(5, n + 1);
    supply[f.id] = n;
  }
  return supply;
}

// ---------- The ghost engineer ----------

const PRIORITY = { core: 4, signal: 3, cell: 2, charge: 1, matter: 1 };
const centre = { x: 1.75, y: 1.35 };

function freeSites(st) {
  return SITES.filter((s) => s.r === 1 || s.r === 2).map((s) => s.id)
    .filter((id) => !st.nodes[id] && !st.plan.features.some((f) => f.site === id));
}

// The free site nearest to the given sites (and then nearest the middle).
function siteNear(st, near) {
  const free = freeSites(st);
  if (!free.length) return null;
  const pts = near.map((s) => SITE[s]);
  const d = (id) => {
    const p = SITE[id];
    const sum = pts.reduce((a, q) => a + Math.hypot(p.x - q.x, p.y - q.y), 0);
    return sum + 0.01 * Math.hypot(p.x - centre.x, p.y - centre.y);
  };
  return free.sort((a, b) => d(a) - d(b) || a.localeCompare(b))[0];
}

function liveSources(st, res) {
  return st.plan.features.filter((f) => f.kind === "source" && f.res === res && isActive(f, st.turn))
    .filter((f) => portsUsed(st, f.site) < 4)
    .sort((a, b) => portsUsed(st, a.site) - portsUsed(st, b.site) || a.site.localeCompare(b.site));
}

// Try a list of actions; keep them only if every one is allowed.
function attempt(g, actions) {
  let st = g.st;
  for (const a of actions) {
    try {
      st = applyAction(st, a);
    } catch {
      return false;
    }
  }
  g.st = st;
  g.log.push(...actions);
  return true;
}

// Like attempt, but only if the preview still meets every must-goal it met
// before: a careful player's change.
function attemptSafe(g, actions) {
  const before = g.st;
  const mustMet = (st) => {
    const met = goalsMet(st, execute(st));
    return turnDef(st).goals.map((goal, i) => !goal.must || met[i]);
  };
  const was = mustMet(before);
  if (!attempt(g, actions)) return false;
  const now = mustMet(g.st);
  if (was.every((ok, i) => !ok || now[i])) return true;
  g.st = before;
  g.log.splice(g.log.length - actions.length, actions.length);
  return false;
}

const loomOf = (st) => st.inventions.find((i) => i.in.charge === 1 && i.in.matter === 1 && i.out.signal === 1 && Object.keys(i.out).length === 1);

// Ways to feed a terminal, from what is standing. Each returns its actions
// for this turn, or null; `then` is work left for a later turn.
function lineFor(g, term, res) {
  const st = g.st;
  const c = liveSources(st, "charge")[0];
  const m = liveSources(st, "matter")[0];
  const cellSrc = liveSources(st, "cell")[0];
  const t = term.site;
  if (res === "core") return null; // the Core line is built by coreStep
  if (res === "cell") {
    if (c && m && !st.acted) {
      const s = siteNear(st, [c.site, m.site, t]);
      if (s && !buildCheck(st, s, "binder")) return { kind: "cellBind", parts: [s], actions: [["build", s, "binder"], ["link", c.site, s], ["link", m.site, s], ["link", s, t]] };
    }
    if (cellSrc && !linkCheck(st, cellSrc.site, t)) return { kind: "direct", parts: [], actions: [["link", cellSrc.site, t]] };
    return null;
  }
  if (res === "signal") {
    const loom = loomOf(st);
    if (loom && c && m && !st.acted) {
      const s = siteNear(st, [c.site, m.site, t]);
      if (s && !installCheck(st, s, loom.id)) return { kind: "loom", parts: [s], actions: [["install", s, loom.id], ["link", c.site, s], ["link", m.site, s], ["link", s, t]] };
    }
    if (cellSrc && !st.acted && g.r.chance(0.5)) {
      const s = siteNear(st, [cellSrc.site, t]);
      if (s && !buildCheck(st, s, "tuner")) return { kind: "springTuner", parts: [s], actions: [["build", s, "tuner"], ["link", cellSrc.site, s], ["link", s, t]] };
    }
    if (c && m && !st.acted) {
      const s = siteNear(st, [c.site, m.site]);
      if (s && !buildCheck(st, s, "binder")) {
        return { kind: "chain", parts: [s], actions: [["build", s, "binder"], ["link", c.site, s], ["link", m.site, s]], then: "tuner" };
      }
    }
    return null;
  }
  // Charge or Matter: straight from a source, or split from a Spring's Cells.
  if (cellSrc && !st.acted && g.r.chance(0.6)) {
    const s = siteNear(st, [cellSrc.site, t]);
    if (s && !buildCheck(st, s, "splitter")) {
      return { kind: "split", parts: [s], actions: [["build", s, "splitter"], ["link", cellSrc.site, s], ["link", s, t], ["filter", s, t, res]] };
    }
  }
  const src = liveSources(st, res)[0];
  if (src && !linkCheck(st, src.site, t)) return { kind: "direct", parts: [], actions: [["link", src.site, t]] };
  return null;
}

// The four build styles from the design. The generator's ghost is the
// Adaptive Engineer; scripts/fold-styles.mjs plays every style against the
// goals it set, to check that each one can win.
export const STYLES = {
  adaptive: {
    name: "Adaptive Engineer", text: "Folds what works and grows wider when it must.",
    expand: "need", fold: true, lines: 3,
  },
  minimalist: {
    name: "Minimalist", text: "Never grows wider: folds all it can, and gives a terminal two lines at most.",
    expand: "never", fold: true, lines: 2,
  },
  industrialist: {
    name: "Industrialist", text: "Grows wider first: expands at every chance, makes its Signals in time with Instant links, and folds only when it is about to run out of room.",
    expand: "eager", fold: "full", roomy: 1, lines: 3,
  },
  architect: {
    name: "Architect", text: "Strong links before more parts: Reinforces what it has, and puts a Catalyst by a line that has tokens to spare.",
    expand: "need", fold: true, lines: 2, boost: true, catalyst: true,
  },
};

const CORE_STEPS = ["sync", "loom", "binder", "insulate", "nest"];
const NEEDS_SOURCES = new Set(["loom", "binder"]);

// Room for a line fed by Charge and Matter: if the sources' ports or the
// slots are full, take down a line from a terminal that has another.
function makeRoom(g) {
  const st = g.st;
  if (liveSources(st, "charge").length && liveSources(st, "matter").length && slotsUsed(st) < st.slots) return;
  const count = (l) => g.lines.filter((x) => x.term.id === l.term.id).length;
  const spare = g.lines.filter((l) => ["cellBind", "loom", "chain", "quickChain"].includes(l.kind) && count(l) >= 2 && !l.then && !l.boost)
    .sort((a, b) => count(b) - count(a) || PRIORITY[a.term.accepts[0]] - PRIORITY[b.term.accepts[0]] || a.parts.length - b.parts.length)[0];
  if (spare && attempt(g, spare.parts.map((p) => ["demolish", p]))) g.lines = g.lines.filter((l) => l !== spare);
}

// The Core line, one change a turn. In the usual way: a Synchronizer near
// the terminal; a Signal Loom and a Binder feeding it, so a Signal and a
// Cell reach it together on beat 2; an Insulated link on to the terminal
// once it opens; and once it has worked, all three folded into one part, an
// invention that holds an invention. Without folding, a Binder and a Tuner
// joined by an Instant link make the Signal in time instead.
function coreStep(g) {
  const st = g.st;
  const term = st.plan.features.find((f) => f.kind === "terminal" && f.accepts.includes("core"));
  if (!term || !isUnlocked(st, "synchronizer")) return;
  const c = g.core || (g.core = { stage: 0 });
  const step = CORE_STEPS[c.stage];
  if (!step || (step === "insulate" ? st.upgraded : st.acted)) return;
  if (NEEDS_SOURCES.has(step)) makeRoom(g);
  const now = g.st;
  const C = liveSources(now, "charge")[0];
  const M = liveSources(now, "matter")[0];
  const near = (...sites) => siteNear(now, sites);
  const feed = (part, to = c.sync) => [["link", C.site, part], ["link", M.site, part], ...(to ? [["link", part, to]] : [])];
  const done = (extra = {}) => Object.assign(c, extra, { stage: c.stage + 1 });
  if (step === "sync") {
    const s = near(term.site);
    if (s && attempt(g, [["build", s, "synchronizer"]])) done({ sync: s });
  } else if (step === "loom") {
    const loom = loomOf(now);
    const s = loom && C && M && near(C.site, M.site, c.sync);
    if (s && attempt(g, [["install", s, loom.id], ...feed(s)])) done({ loom: s });
  } else if (step === "binder") {
    const s = C && M && near(C.site, M.site, c.sync);
    if (s && attempt(g, [["build", s, "binder"], ...feed(s)])) done({ binder: s });
  } else if (step === "insulate") {
    if (isActive(term, now.turn) && attempt(g, [["link", c.sync, term.site], ["upgrade", c.sync, term.site, "insulated"]])) {
      done();
      g.lines.push({ kind: "core", parts: [c.sync], term });
    }
  } else if (step === "nest") {
    const parts = [c.sync, c.loom, c.binder];
    if (foldPlan(now, parts).ok && attempt(g, [["fold", parts]])) done();
  }
}

// The Architect's way to more from a line: a Catalyst beside its part,
// primed by a Signal from anywhere in the network, then Reinforced links
// in and out. One change a turn; returns true if it made one.
function boostStep(g, line) {
  const st = g.st;
  const part = line.parts[0];
  if (!st.nodes[part]) return false;
  const b = line.boost || { stage: 0 };
  const ins = st.links.filter((l) => l.to === part);
  const out = st.links.find((l) => l.from === part && l.to === line.term.site);
  if (b.stage === 0) {
    if (!g.style.catalyst || !isUnlocked(st, "catalyst") || st.acted || g.lines.some((l) => l.boost?.stage === 1) || slotsUsed(st) >= st.slots - 1) return false;
    // Only worth it when what feeds the line has tokens to spare.
    const left = execute(st).frames[3].hold;
    const feeders = ins.map((l) => l.from);
    if (!feeders.length || feeders.some((f) => !(left[f] || []).some((t) => t.ready))) return false;
    const signal = Object.keys(st.nodes).find((s) => s !== part && recipeOutputs(st, s, "signal") && portsUsed(st, s) < 4);
    const site = NEIGHBOURS[part].find((s) => onBoard(st, s) && !st.nodes[s] && !st.plan.features.some((f) => f.site === s));
    if (!signal || !site || !attemptSafe(g, [["build", site, "catalyst"], ["link", signal, site], ["first", signal, site]])) return false;
    line.boost = Object.assign(b, { stage: 1, cat: site, from: signal });
    return true;
  }
  if (b.stage === 1) {
    if (!st.nodes[b.cat]?.primed) return false;
    attempt(g, [["unlink", b.from, b.cat]]);
    b.stage = 9;
    // Primed, it may draw so much to its neighbours that a must-goal
    // elsewhere goes short: if the preview says so, take it down.
    const met = goalsMet(g.st, execute(g.st));
    if (turnDef(g.st).goals.some((goal, i) => goal.must && !met[i])) attempt(g, [["demolish", b.cat]]);
    return false;
  }
  const todo = [...ins, out].filter((l) => l && !l.up);
  if (!todo.length && line.boost) b.stage = 9;
  if (!todo.length || g.st.upgraded || !isUnlocked(g.st, "reinforced")) return false;
  return attempt(g, [["upgrade", todo[0].from, todo[0].to, "reinforced"]]);
}

// The Architect's work on what stands, before it adds a line: Reinforce a
// direct link from a source, or boost a part's line with a Catalyst and
// Reinforced links. A Catalyst is the turn's change; an upgrade is the
// turn's upgrade.
function strengthen(g) {
  const order = [...g.lines].sort((a, b) => PRIORITY[b.term.accepts[0]] - PRIORITY[a.term.accepts[0]]);
  for (const line of order) {
    const st = g.st;
    if (line.kind === "direct") {
      const l = st.links.find((k) => k.to === line.term.site && !st.nodes[k.from] && !k.up);
      if (l && !st.upgraded && isUnlocked(st, "reinforced")) attempt(g, [["upgrade", l.from, l.to, "reinforced"]]);
    } else if (["cellBind", "loom", "springTuner", "split"].includes(line.kind) && line.boost?.stage !== 9) {
      boostStep(g, line);
    }
  }
  // A source with tokens left at the end of the turn: bank two of them on a
  // Capacitive link, to cross first next turn.
  const st = g.st;
  if (st.upgraded || !isUnlocked(st, "capacitive")) return;
  const left = execute(st).frames[3].hold;
  const link = st.links.find((l) => !l.up && st.plan.features.some((f) => f.site === l.from && f.kind === "source")
    && (left[l.from] || []).filter((t) => t.ready && (!l.filter || t.res === l.filter)).length >= 2);
  if (link) attempt(g, [["upgrade", link.from, link.to, "capacitive"]]);
}

// Topology: link a source into a part so its work draws on all three kinds
// of source (a Nexus); add the missing link of three parts that make
// things (a Triad); close a loop of two of them with a Two-way link, the
// turn's upgrade (a Circuit). A step is kept only if it makes the shape,
// every must-goal the preview met is still met, and the network delivers no
// less, weighed as the goals weigh it.
function look(st) {
  const trace = execute(st);
  return { trace, met: goalsMet(st, trace), weight: trace.delivered.reduce((sum, d) => sum + PRIORITY[d.res], 0) };
}
function tryShape(g, key, steps) {
  const before = g.st;
  const was = look(before);
  const had = topoCount(was.trace, key);
  for (const step of steps) {
    let st;
    try {
      st = applyAction(before, step);
    } catch {
      continue;
    }
    const now = look(st);
    if (topoCount(now.trace, key) <= had || now.weight < was.weight) continue;
    if (turnDef(st).goals.some((goal, i) => goal.must && was.met[i] && !now.met[i])) continue;
    g.st = st;
    g.log.push(step);
    return true;
  }
  return false;
}
const isMaker = (st, x) => st.nodes[x] && (st.nodes[x].kind === "fold" || Boolean(KINDS[st.nodes[x].kind]?.recipe));
const ins = (st, x) => {
  const r = st.nodes[x].kind === "fold" ? st.inventions.find((i) => i.id === st.nodes[x].inv) : KINDS[st.nodes[x].kind].recipe;
  return Object.keys(r?.in || {}).length;
};
function shapeStep(g) {
  const st = g.st;
  const makers = Object.keys(st.nodes).sort().filter((x) => isMaker(st, x));
  if (makers.length < 2) return;
  const linked = (a, b) => st.links.some((l) => (l.from === a && l.to === b) || (l.from === b && l.to === a));
  const tech = (x) => (st.nodes[x].kind === "fold" ? st.nodes[x].inv : st.nodes[x].kind);
  const now = topoCount.bind(null, execute(st));
  if (isUnlocked(st, "nexus") && !now("nexus")) {
    const sources = st.plan.features.filter((f) => f.kind === "source" && isActive(f, st.turn));
    if (sources.some((f) => f.res === "cell")) {
      tryShape(g, "nexus", makers.filter((m) => ins(st, m) >= 2).flatMap((m) => sources.map((f) => ["link", f.site, m])));
    }
  }
  if (isUnlocked(g.st, "triad") && !now("triad")) {
    const steps = [];
    for (const a of makers) {
      for (const b of makers) {
        if (a === b || linked(a, b) || tech(a) === tech(b)) continue;
        if (makers.some((c) => c !== a && c !== b && tech(c) !== tech(a) && tech(c) !== tech(b) && linked(a, c) && linked(b, c))) steps.push(["link", a, b]);
      }
    }
    tryShape(g, "triad", steps);
  }
  if (isUnlocked(g.st, "circuit") && isUnlocked(g.st, "twoway") && !g.st.upgraded && !now("circuit")) {
    const s2 = g.st;
    tryShape(g, "circuit", s2.links.filter((l) => !l.up && isMaker(s2, l.from) && isMaker(s2, l.to)).map((l) => ["upgrade", l.from, l.to, "twoway"]));
  }
}

function recipeOutputs(st, site, res) {
  const n = st.nodes[site];
  if (!n) return false;
  const r = n.kind === "fold" ? st.inventions.find((i) => i.id === n.inv) : KINDS[n.kind].recipe;
  return Boolean(r?.out?.[res]);
}

// ---------- Weather ----------

// A Fault or a Storm lands on the ghost's own network: it picks the site
// or fixture when the turn comes (the plan is still made in advance, so
// the forecast shows it a turn ahead). With nothing to land on, there's
// no event.
function aimEvent(g, turn) {
  const e = turn.event;
  if (!e || (e.kind !== "fault" && e.kind !== "storm")) return;
  const st = g.st;
  if (e.kind === "fault") {
    const parts = Object.keys(st.nodes).sort();
    if (parts.length) e.site = g.r.pick(parts);
    else delete turn.event;
    return;
  }
  const used = st.plan.features.filter((f) => isActive(f, st.turn) && st.links.some((l) => l.from === f.site || l.to === f.site))
    .sort((a, b) => a.id.localeCompare(b.id));
  if (used.length) e.at = g.r.pick(used).id;
  else delete turn.event;
}

// How the ghost weathers it: a part on a Fault moves to the best free site
// (◆1, not its change), and a Storm gets one of its links Insulated.
function weather(g) {
  const st = g.st;
  const e = turnDef(st).event;
  if (e?.kind === "fault" && st.nodes[e.site]) {
    let best = null;
    for (const to of freeSites(st)) {
      let next;
      try {
        next = applyAction(st, ["move", e.site, to]);
      } catch {
        continue;
      }
      const w = look(next).weight;
      if (!best || w > best.w) best = { to, w };
    }
    if (best && best.w > look(st).weight && attempt(g, [["move", e.site, best.to]])) {
      for (const line of g.lines) line.parts = line.parts.map((p) => (p === e.site ? best.to : p));
    }
  }
  if (e?.kind === "storm" && !st.upgraded && isUnlocked(st, "insulated")) {
    const at = st.plan.features.find((f) => f.id === e.at)?.site;
    const was = look(st).weight;
    let best = null;
    for (const l of st.links) {
      if ((l.from !== at && l.to !== at) || l.up) continue;
      let next;
      try {
        next = applyAction(st, ["upgrade", l.from, l.to, "insulated"]);
      } catch {
        continue;
      }
      const w = look(next).weight;
      if (w > was && (!best || w > best.w)) best = { l, w };
    }
    if (best) attempt(g, [["upgrade", best.l.from, best.l.to, "insulated"]]);
  }
}

function ghostTurn(g) {
  const st = () => g.st;
  const style = g.style;
  weather(g);
  // 1. Finish a Binder waiting for its Tuner.
  const waiting = g.lines.find((l) => l.then === "tuner");
  if (waiting) {
    const b = waiting.parts[0];
    const s = siteNear(st(), [b, waiting.term.site]);
    if (s && attempt(g, [["build", s, "tuner"], ["link", b, s], ["link", s, waiting.term.site]])) {
      waiting.parts.push(s);
      delete waiting.then;
    }
  }
  // 2. Fold a Binder and Tuner that ran together (or, never folding, join
  // them with an Instant link, which makes their Signals as quickly).
  const chain = g.lines.find((l) => (l.kind === "chain" || l.kind === "quickChain") && l.parts.length === 2 && !l.then);
  const full = slotsUsed(st()) >= st().slots - (style.roomy ?? 0) && (freeSites(st()).length === 0 || style.expand === "never" || expandCheck(st()) || style.roomy);
  if (!st().acted && chain && (style.fold === true || (style.fold === "full" && (full || (isUnlocked(st(), "synchronizer") && !loomOf(st())))))) {
    if (foldPlan(st(), chain.parts).ok && attempt(g, [["fold", chain.parts]])) {
      chain.kind = "loom";
      chain.parts = [chain.parts[0]];
    }
  }
  const slow = g.lines.find((l) => l.kind === "chain" && l.parts.length === 2 && !l.then);
  if (slow && style.fold !== true && !st().upgraded && isUnlocked(st(), "instant") && attempt(g, [["upgrade", slow.parts[0], slow.parts[1], "instant"]])) {
    slow.kind = "quickChain";
  }
  // 3. Feed every live terminal; then 4. add to the one that matters most.
  const terms = st().plan.features.filter((f) => f.kind === "terminal" && isActive(f, st().turn))
    .map((f) => ({ f, lines: g.lines.filter((l) => l.term.id === f.id).length }))
    .sort((a, b) => a.lines - b.lines || PRIORITY[b.f.accepts[0]] - PRIORITY[a.f.accepts[0]] || a.f.site.localeCompare(b.f.site));
  // With every slot in use and a terminal still unfed, grow wider.
  // Or, with Insight to spare, grow wider to keep up with demand.
  const spare = style.expand === "eager" || st().insight >= 3 + 2 * (st().slots - 6) + 3;
  if (style.expand !== "never" && !st().acted && slotsUsed(st()) >= st().slots && freeSites(st()).length >= 2
    && (terms.some((x) => !x.lines) || spare) && !expandCheck(st())) {
    attempt(g, [["expand"]]);
  }
  coreStep(g);
  if (style.boost) strengthen(g);
  shapeStep(g);
  for (const { f, lines } of terms) {
    if (f.accepts[0] === "core") continue;
    if (lines >= style.lines || portsUsed(st(), f.site) >= 4) continue;
    if (lines > 0 && st().acted) continue;
    if (lines > 0 && slotsUsed(st()) >= st().slots - 1 && f.accepts[0] !== "signal") continue;
    const line = lineFor(g, f, f.accepts[0]);
    if (line && attempt(g, line.actions)) {
      g.lines.push({ ...line, term: f });
      if (lines > 0 || st().acted) break;
    }
  }
}

// ---------- Goals ----------

// How much of what the ghost delivered a must-goal asks for: from about
// half at the start to MUST_LATE at the end (the rest is an optional goal).
// The Grand Work asks for GRAND_SHARE of everything, must, and all of it as
// optional goals. Tuned with scripts/fold-styles.mjs so that every build
// style can win, not only the ghost's own (docs/FOLD_BALANCE.md).
export const MUST_EARLY = 0.5;
export const MUST_LATE = 0.8;
export const GRAND_SHARE = 0.75;
// A run this long has a Grand Work of two turns; the first asks for less.
export const GRAND_TWO = 15;
export const GRAND_EARLY = 0.7;
// Kept-up goals: three turns running, paying KEEP_REWARD on the last.
export const KEEP_TURNS = 3;
export const KEEP_REWARD = 3;

// Which part of the Grand Work turn `t` is, and of how many (0 if none).
export function grandPart(plan, t) {
  const turns = plan.turns.map((x, i) => (x.grand ? i + 1 : 0)).filter(Boolean);
  return { k: turns.indexOf(t) + 1, of: turns.length };
}

function deriveGoals(g, trace, t, length, turn) {
  const st = g.st;
  const feat = (id) => st.plan.features.find((f) => f.id === id);
  const p = length > 1 ? (t - 1) / (length - 1) : 1;
  const lull = turn.event?.kind === "lull";
  const byTerm = new Map();
  for (const d of trace.delivered) {
    const key = `${d.at}:${d.res}`;
    if (!byTerm.has(key)) byTerm.set(key, { at: d.at, res: d.res, beats: [] });
    byTerm.get(key).beats.push(d.beat);
  }
  const entries = [...byTerm.values()].map((e) => ({ ...e, beats: e.beats.sort((a, b) => a - b) }))
    .sort((a, b) => PRIORITY[b.res] * b.beats.length - PRIORITY[a.res] * a.beats.length || a.at.localeCompare(b.at));
  if (turn.event?.kind === "rush") {
    const target = entries.find((e) => e.beats[0] <= 2);
    if (target) turn.event.at = target.at;
    else delete turn.event;
  }
  const goals = [];
  const add = (goal) => {
    if (!goals.some((x) => x.at === goal.at && x.res === goal.res && x.n === goal.n && x.by === goal.by)) goals.push(goal);
  };
  const part = grandPart(st.plan, t);
  const share = part.k && part.k < part.of ? GRAND_EARLY : GRAND_SHARE;
  entries.forEach((e, i) => {
    const count = e.beats.length;
    if (turn.grand) {
      const n = Math.max(1, Math.floor(count * share));
      add({ at: e.at, res: e.res, n, by: 3, must: true, reward: 2 });
      if (count > n) add({ at: e.at, res: e.res, n: count, by: 3, must: false, reward: 1 });
      return;
    }
    const rush = turn.event?.kind === "rush" && turn.event.at === e.at;
    // A rush asks for what arrived by beat 2; otherwise a share of it all,
    // rising from about half to all of it over the run.
    const early = e.beats.filter((x) => x <= 2).length;
    const n = rush ? early : Math.max(1, Math.round(count * (MUST_EARLY + (MUST_LATE - MUST_EARLY) * p)));
    const by = rush ? 2 : 3;
    // A terminal that opens later asks nothing it must have for two turns.
    const fresh = (feat(e.at)?.from || 1) > 1 && t - feat(e.at).from < 2;
    const must = !lull && !fresh && (i === 0 || g.r.chance(0.3 + 0.5 * p));
    add({ at: e.at, res: e.res, n, by, must, reward: (n >= 4 ? 2 : 1) + (lull ? 1 : 0) });
    if (count > n) add({ at: e.at, res: e.res, n: count, by: 3, must: false, reward: 1 + (lull ? 1 : 0) });
    else if (!rush && e.beats[count - 1] < 3 && g.r.chance(0.5)) {
      add({ at: e.at, res: e.res, n: count, by: e.beats[count - 1], must: false, reward: 1 + (lull ? 1 : 0) });
    }
  });
  turn.goals = turn.grand ? goals : goals.slice(0, 4);
  // What the ghost delivered, for kept-up goals (set once the run is made).
  g.deliv = g.deliv || [];
  g.deliv[t] = turn.grand ? null : new Map(entries.map((e) => [`${e.at}:${e.res}`, e]));
  // Two products in the same beat, once the network makes a few.
  if (!turn.grand && t >= 4 && g.r.chance(0.25)) {
    const made = [...new Set(trace.delivered.map((d) => d.res))].sort((a, b) => PRIORITY[b] - PRIORITY[a] || a.localeCompare(b));
    let best = null;
    for (let a = 0; a < made.length; a++) {
      for (let b = a + 1; b < made.length; b++) {
        const n = pairBeats(trace, [made[a], made[b]]).length;
        const w = PRIORITY[made[a]] + PRIORITY[made[b]];
        if (n && (!best || w > best.w)) best = { pair: [made[a], made[b]], n: Math.min(n, 2), w };
      }
    }
    if (best) turn.goals.push({ pair: best.pair, n: best.n, by: 3, must: false, reward: 2 });
  }
  // A Boom: something the ghost made little of lately is suddenly wanted.
  // All of this turn's, delivered anywhere it went, pays BOOM_REWARD.
  if (turn.event?.kind === "boom") {
    const recent = (res) => (g.made || []).slice(-3).reduce((n, m) => n + (m[res] || 0), 0);
    const pick = entries.slice().sort((a, b) => recent(a.res) - recent(b.res) || PRIORITY[b.res] - PRIORITY[a.res] || a.at.localeCompare(b.at))[0];
    if (pick) {
      turn.event.at = pick.at;
      turn.event.res = pick.res;
      turn.goals = turn.goals.filter((x) => !(x.at === pick.at && x.res === pick.res && !x.must));
      turn.goals.push({ at: pick.at, res: pick.res, n: pick.beats.length, by: 3, must: false, reward: BOOM_REWARD });
    } else delete turn.event;
  }
  // What it made, for a later Boom.
  g.made = [...(g.made || []), Object.fromEntries(entries.map((e) => [e.res, e.beats.length]))];
  // The ghost folded an invention that holds an invention: ask for one.
  if ((st.folded || 0) >= 2 && !turn.grand) turn.goals.push({ fold: 2, n: 1, by: 3, must: false, reward: 2 });
  // The first time the ghost's network has a shape it has unlocked, ask for
  // it (an optional goal): the run's way of pointing it out.
  g.asked = g.asked || new Set();
  for (const key of TOPOLOGY_IDS) {
    if (turn.grand || g.asked.has(key) || !isUnlocked(st, key) || !topoCount(trace, key)) continue;
    g.asked.add(key);
    turn.goals.push({ topo: key, n: 1, by: 3, must: false, reward: 2 });
  }
  // Name the turn for what it asks most.
  const lead = turn.goals[0];
  if (turn.grand) turn.name = g.grandName = part.k > 1 && g.grandName ? g.grandName : g.r.pick(GRAND[lead?.res || "signal"]);
  else if (turn.event) turn.name = EVENTS[turn.event.kind].name;
  else if (lead) {
    const T = feat(lead.at).name;
    turn.name = g.r.pick([`${PLURAL[lead.res]} for the ${T}`, `The ${T} Waits`, `Demand at the ${T}`, `The ${T}'s Turn`, `${PLURAL[lead.res]}, and More`]);
  } else turn.name = "A Quiet Turn";
  const arrivals = st.plan.features.filter((f) => f.from === t && t > 1)
    .map((f) => (f.kind === "source" ? `The ${f.name} rises: it gives ${RES[f.res].name}.` : `The ${f.name} opens: it takes ${PLURAL[f.accepts[0]]}.`));
  const ev = turn.event ? EVENTS[turn.event.kind].text(feat(turn.event.at)?.name, turn.event.res) : "";
  const news = newsFor(st.plan, t);
  turn.text = (turn.grand
    ? [part.of > 1
      ? (part.k < part.of ? `The Grand Work begins, part ${part.k} of ${part.of}: much of what your network can make.` : `The Grand Work, part ${part.k} of ${part.of}: everything your network can make, all at once.`)
      : "The Grand Work: everything your network can make, all at once.", ...arrivals, news]
    : [...arrivals, news, ev, !turn.goals.length ? "Nothing is asked: a turn to build." : ""]).filter(Boolean).join(" ") || "Keep the network running.";
}

// Kept-up goals, once the whole run is played: a delivery the ghost made
// three turns running, asked for on each of them, paying on the last. The
// ghost met each, so these stay winnable.
function keepGoals(g, plan) {
  const L = plan.turns.length;
  for (let t = 4; t + KEEP_TURNS - 1 <= L; t++) {
    const span = Array.from({ length: KEEP_TURNS }, (_, k) => g.deliv[t + k]);
    if (span.some((m) => !m) || !g.r.chance(0.2)) continue;
    const keys = [...span[0].keys()].filter((key) => span.every((m) => m.has(key))).sort();
    if (!keys.length) continue;
    const key = keys.sort((a, b) => PRIORITY[span[0].get(b).res] - PRIORITY[span[0].get(a).res] || a.localeCompare(b))[0];
    const { at, res } = span[0].get(key);
    const n = Math.min(...span.map((m) => m.get(key).beats.length));
    for (let k = 1; k <= KEEP_TURNS; k++) {
      plan.turns[t + k - 2].goals.push({ at, res, n, by: 3, must: false, reward: k === KEEP_TURNS ? KEEP_REWARD : 0, keep: { from: t, k, of: KEEP_TURNS } });
    }
    t += KEEP_TURNS;
  }
}

// ---------- The run ----------

function pickEvent(r, plan, t, length, prev) {
  if (t < 3 || plan.turns[t - 1].grand || prev || !r.chance(0.3)) return null;
  const kinds = ["drought", "drought", "surge", "surge", "rush", "rush", "windfall", "lull", "boom", "boom"];
  if (t >= 5) kinds.push("respite", "fault", "fault");
  // A Storm comes only once there's been a turn to make Insulated links.
  if (plan.unlocks?.insulated && plan.unlocks.insulated < t) kinds.push("storm", "storm");
  const kind = r.pick(kinds);
  const turn = plan.turns[t - 1];
  const sources = plan.features.filter((f) => f.kind === "source" && isActive(f, t));
  if (kind === "drought") {
    const dry = sources.filter((f) => f.res !== "cell" && (turn.supply[f.id] || 0) >= 2);
    if (!dry.length) return null;
    const f = r.pick(dry);
    turn.supply[f.id] = 0;
    return { kind, at: f.id };
  }
  if (kind === "surge") {
    const f = r.pick(sources);
    turn.supply[f.id] = Math.min(7, (turn.supply[f.id] || 0) + 2);
    return { kind, at: f.id };
  }
  return { kind };
}

// Make the run for `seed`: the plan, and the ghost's actions turn by turn.
export function generate(seed) {
  const r = rng(seed);
  const length = MIN_TURNS + r.int(MAX_RUN - MIN_TURNS + 1);
  const features = layout(r, length);
  const plan = { kind: "seeded", seed, features, unlocks: unlocksFor(length, features), turns: [] };
  for (let t = 1; t <= length; t++) {
    plan.turns.push({ name: `Turn ${t}`, text: "", supply: supplyFor(r, features, t), goals: [] });
  }
  for (let k = 0; k < (length >= GRAND_TWO ? 2 : 1); k++) {
    plan.turns[length - 1 - k].grand = true;
    for (const f of features) if (f.kind === "source" && isActive(f, length - k)) plan.turns[length - 1 - k].supply[f.id] += 1;
  }
  let prev = false;
  for (let t = 1; t <= length; t++) {
    const ev = pickEvent(r, plan, t, length, prev);
    if (ev) plan.turns[t - 1].event = ev;
    prev = Boolean(ev);
  }
  const g = { r, st: newRun(plan), lines: [], log: [], style: STYLES.adaptive };
  const witness = [];
  for (let t = 1; t <= length; t++) {
    g.log = [];
    aimEvent(g, g.st.plan.turns[t - 1]);
    ghostTurn(g);
    const trace = execute(g.st);
    deriveGoals(g, trace, t, length, g.st.plan.turns[t - 1]);
    witness.push(g.log);
    const res = runTurn(g.st);
    g.st = res.state;
  }
  // The plan as played, with every turn's goals in place.
  const out = g.st.plan;
  keepGoals(g, out);
  const t1 = out.turns[0];
  const [c, m] = out.features;
  const cell = out.features.find((f) => f.kind === "terminal" && f.from === 1);
  t1.name = "First Cell";
  t1.text = `The ${cell.name} needs a Cell. Build a Binder, link the ${c.name} and the ${m.name} into it, and link it on to the ${cell.name}.`;
  return { plan: out, witness, ghost: { insight: g.st.insight, stability: g.st.stability, phase: g.st.phase, core: g.core?.stage ?? null } };
}

export const generateRun = (seed) => generate(seed).plan;

// With `overtime`, a bot that has made its change and has Insight to spare
// (OVERTIME_RESERVE left after paying) buys Overtime and plays on, keeping
// it only if it makes a second change with it. The generator never does:
// goals are set by one change a turn.
export const OVERTIME_RESERVE = 6;
function overtimeTurn(g) {
  const st = g.st;
  if (overtimeCheck(st) || st.insight - overtimeCost(st) < OVERTIME_RESERVE) return;
  const at = g.log.length;
  const lines = JSON.stringify(g.lines);
  const core = JSON.stringify(g.core ?? null);
  if (!attempt(g, [["overtime"]])) return;
  ghostTurn(g);
  if (g.st.acted) return;
  g.st = st;
  g.log.splice(at);
  g.lines = JSON.parse(lines);
  g.core = JSON.parse(core) ?? undefined;
}

// With `growth`, a bot that has no change to make this turn and would keep
// GROWTH_RESERVE after paying Deepens the source that delivers most more.
// The generator never does: goals are set without it.
export const GROWTH_RESERVE = 6;
function growthTurn(g) {
  const st = g.st;
  if (st.acted || st.phase !== "play") return;
  const cost = deepenCost(st);
  if (st.insight - cost < GROWTH_RESERVE) return;
  const was = look(st).weight;
  let best = null;
  for (const f of st.plan.features) {
    if (f.kind !== "source" || deepenCheck(st, f.id)) continue;
    const w = look(applyAction(st, ["deepen", f.id])).weight;
    if (w > was && (!best || w > best.w)) best = { id: f.id, w };
  }
  if (best) attempt(g, [["deepen", best.id]]);
}

// Play a plan as one of the styles, with its own dice: what the balancing
// tool runs. The goals were set by the Adaptive Engineer's own play, so
// this asks whether another way of building meets them too.
export function playPlan(plan, style = "adaptive", seed = 1, { overtime = false, growth = false } = {}) {
  const g = { r: rng(seed), st: newRun(plan), lines: [], log: [], style: STYLES[style] };
  const turns = [];
  while (g.st.phase === "play") {
    g.log = [];
    ghostTurn(g);
    if (overtime) overtimeTurn(g);
    if (growth) growthTurn(g);
    const res = runTurn(g.st);
    const shapes = Object.fromEntries(TOPOLOGY_IDS.map((key) => [key, topoCount(res.trace, key)]));
    turns.push({ turn: g.st.turn, actions: g.log, met: res.met, gain: res.gain, loss: res.loss, shielded: res.shielded, shapes });
    g.st = res.state;
  }
  return { state: g.st, turns, core: g.core?.stage ?? null };
}
