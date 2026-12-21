// Fold: seeded runs. A seed makes a plan of 12 to 20 turns: fixtures that
// arrive over the run, each turn's supply, events, and goals. Pure and
// deterministic: the same seed always makes the same run.
//
// Every run carries its own proof. While the plan is made, a ghost engineer
// plays it with the same rules and limits as the player (one change a turn,
// Insight, ports, slots), and each turn's goals are set from what the
// ghost's network really delivered. So every goal, must or not, was met by
// someone; the tests replay the ghost's actions to check it.
import { RES, SITES, SITE, EVENTS } from "./content.js";
import {
  newRun, execute, runTurn, applyAction, buildCheck, installCheck, linkCheck, foldPlan, portsUsed, slotsUsed, isActive,
  expandCheck,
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

export function parseSeed(code) {
  const s = String(code || "").trim().toUpperCase();
  if (!/^[2-9A-HJ-NP-Z]{6}$/.test(s)) return null;
  return [...s].reduce((n, ch) => n * 32 + ALPHABET.indexOf(ch), 0);
}

// ---------- Fixtures ----------

const NAMES = {
  source: { charge: ["Spark", "Ember", "Flint"], matter: ["Quarry", "Scree", "Loam"], cell: ["Spring", "Well"] },
  terminal: { cell: ["Clinic", "Ward", "Nursery"], signal: ["Beacon", "Tower", "Lantern"], charge: ["Forge", "Kiln"], matter: ["Mill", "Mason"] },
};
const GRAND = {
  signal: ["The Lighthouse", "The Observatory", "The Signal Fire"],
  cell: ["The Hospice", "The Garden"],
  charge: ["The Furnace", "The Dynamo"],
  matter: ["The Cathedral", "The Causeway"],
};
const PLURAL = { charge: "Charge", matter: "Matter", cell: "Cells", signal: "Signals" };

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
    { accepts: [r.pick(["signal", "cell", cm === "charge" ? "matter" : "charge"])], from: Math.floor(length * 0.5) + r.int(2) },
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

const PRIORITY = { signal: 3, cell: 2, charge: 1, matter: 1 };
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

const loomOf = (st) => st.inventions.find((i) => i.in.charge === 1 && i.in.matter === 1 && i.out.signal === 1 && Object.keys(i.out).length === 1);

// Ways to feed a terminal, from what is standing. Each returns its actions
// for this turn, or null; `then` is work left for a later turn.
function lineFor(g, term, res) {
  const st = g.st;
  const c = liveSources(st, "charge")[0];
  const m = liveSources(st, "matter")[0];
  const cellSrc = liveSources(st, "cell")[0];
  const t = term.site;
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

function ghostTurn(g) {
  const st = () => g.st;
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
  // 2. Fold a Binder and Tuner that ran together.
  if (!st().acted) {
    const chain = g.lines.find((l) => l.kind === "chain" && l.parts.length === 2 && !l.then);
    if (chain && foldPlan(st(), chain.parts).ok && attempt(g, [["fold", chain.parts]])) {
      chain.kind = "loom";
      chain.parts = [chain.parts[0]];
    }
  }
  // 3. Feed every live terminal; then 4. add to the one that matters most.
  const terms = st().plan.features.filter((f) => f.kind === "terminal" && isActive(f, st().turn))
    .map((f) => ({ f, lines: g.lines.filter((l) => l.term.id === f.id).length }))
    .sort((a, b) => a.lines - b.lines || PRIORITY[b.f.accepts[0]] - PRIORITY[a.f.accepts[0]] || a.f.site.localeCompare(b.f.site));
  // With every slot in use and a terminal still unfed, grow wider.
  // Or, with Insight to spare, grow wider to keep up with demand.
  const spare = st().insight >= 3 + 2 * (st().slots - 6) + 3;
  if (!st().acted && slotsUsed(st()) >= st().slots && freeSites(st()).length >= 2 && (terms.some((x) => !x.lines) || spare) && !expandCheck(st())) {
    attempt(g, [["expand"]]);
  }
  for (const { f, lines } of terms) {
    if (lines >= 3 || portsUsed(st(), f.site) >= 4) continue;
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

function deriveGoals(g, trace, t, length, turn) {
  const st = g.st;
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
  entries.forEach((e, i) => {
    const count = e.beats.length;
    if (turn.grand) {
      add({ at: e.at, res: e.res, n: count, by: 3, must: true, reward: 2 });
      return;
    }
    const rush = turn.event?.kind === "rush" && turn.event.at === e.at;
    // A rush asks for what arrived by beat 2; otherwise a share of it all,
    // rising from about half to all of it over the run.
    const early = e.beats.filter((x) => x <= 2).length;
    const n = rush ? early : Math.max(1, Math.round(count * (0.55 + 0.45 * p)));
    const by = rush ? 2 : 3;
    const must = !lull && (i === 0 || g.r.chance(0.3 + 0.5 * p));
    add({ at: e.at, res: e.res, n, by, must, reward: (n >= 4 ? 2 : 1) + (lull ? 1 : 0) });
    if (count > n) add({ at: e.at, res: e.res, n: count, by: 3, must: false, reward: 1 + (lull ? 1 : 0) });
    else if (!rush && e.beats[count - 1] < 3 && g.r.chance(0.5)) {
      add({ at: e.at, res: e.res, n: count, by: e.beats[count - 1], must: false, reward: 1 + (lull ? 1 : 0) });
    }
  });
  turn.goals = turn.grand ? goals : goals.slice(0, 4);
  // Name the turn for what it asks most.
  const lead = turn.goals[0];
  const feat = (id) => st.plan.features.find((f) => f.id === id);
  if (turn.grand) turn.name = g.r.pick(GRAND[lead?.res || "signal"]);
  else if (turn.event) turn.name = EVENTS[turn.event.kind].name;
  else if (lead) {
    const T = feat(lead.at).name;
    turn.name = g.r.pick([`${PLURAL[lead.res]} for the ${T}`, `The ${T} Waits`, `Demand at the ${T}`, `The ${T}'s Turn`, `${PLURAL[lead.res]}, and More`]);
  } else turn.name = "A Quiet Turn";
  const arrivals = st.plan.features.filter((f) => f.from === t && t > 1)
    .map((f) => (f.kind === "source" ? `The ${f.name} rises: it gives ${RES[f.res].name}.` : `The ${f.name} opens: it takes ${PLURAL[f.accepts[0]]}.`));
  const ev = turn.event ? EVENTS[turn.event.kind].text(feat(turn.event.at)?.name) : "";
  turn.text = (turn.grand
    ? ["The Grand Work: everything your network can make, all at once.", ...arrivals]
    : [...arrivals, ev, !turn.goals.length ? "Nothing is asked: a turn to build." : ""]).filter(Boolean).join(" ") || "Keep the network running.";
}

// ---------- The run ----------

function pickEvent(r, plan, t, length, prev) {
  if (t < 3 || t >= length || prev || !r.chance(0.3)) return null;
  const kinds = ["drought", "drought", "surge", "surge", "rush", "rush", "windfall", "lull"];
  if (t >= 5) kinds.push("respite");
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
  const plan = { kind: "seeded", seed, features, turns: [] };
  for (let t = 1; t <= length; t++) {
    plan.turns.push({ name: `Turn ${t}`, text: "", supply: supplyFor(r, features, t), goals: [] });
  }
  plan.turns[length - 1].grand = true;
  for (const f of features) if (f.kind === "source" && isActive(f, length)) plan.turns[length - 1].supply[f.id] += 1;
  let prev = false;
  for (let t = 1; t <= length; t++) {
    const ev = pickEvent(r, plan, t, length, prev);
    if (ev) plan.turns[t - 1].event = ev;
    prev = Boolean(ev);
  }
  const g = { r, st: newRun(plan), lines: [], log: [] };
  const witness = [];
  for (let t = 1; t <= length; t++) {
    g.log = [];
    ghostTurn(g);
    const trace = execute(g.st);
    deriveGoals(g, trace, t, length, g.st.plan.turns[t - 1]);
    witness.push(g.log);
    const res = runTurn(g.st);
    g.st = res.state;
  }
  // The plan as played, with every turn's goals in place.
  const out = g.st.plan;
  const t1 = out.turns[0];
  const [c, m] = out.features;
  const cell = out.features.find((f) => f.kind === "terminal" && f.from === 1);
  t1.name = "First Cell";
  t1.text = `The ${cell.name} needs a Cell. Build a Binder, link the ${c.name} and the ${m.name} into it, and link it on to the ${cell.name}.`;
  return { plan: out, witness, ghost: { insight: g.st.insight, stability: g.st.stability, phase: g.st.phase } };
}

export const generateRun = (seed) => generate(seed).plan;
