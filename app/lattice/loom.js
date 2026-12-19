// Loom rules. Pure and deterministic, like sim.js: a map plus a state plus an
// action always gives the same new state.
//
// The Needle walks along threads between woven nodes. Weaving a new node
// (paying its Thread) or clearing a trial advances the Beat by one; so does
// holding. On each Beat a shuttle turns one notch and, every TIDE Beats, the
// tide turns and every tidal thread flips direction.
//
// Era I is free to walk. Era II, the Weft, is not: each step along a Weft
// thread takes a Beat, and a Warden stair takes STAIR_BEATS. Beats spent
// since the Gate was woven raise the Fray, which makes Weft wardens
// stronger; Springs and Ordeals lower it. Knots tie threads shut until a Key
// unties them, and Drifters walk fixed loops, blocking where they stand and
// where they step next. In the south of the Weft, a Snag is a shortcut that
// costs Thread instead of a Beat, and a frayed thread holds for FRAY_HOLDS
// crossings, then snaps until mended.
//
// Era III, the Pattern, is a maze. You see only what is near you (the Dark:
// what you've seen is worked out from what you've woven, so it is never
// stored). You carry a Spool: your line runs from the last Anchor you left
// to where you stand, one length a step, and can't run longer than the
// Spool. Stepping back onto it winds it in; reeling in takes you back to its
// Anchor for no Beats; tying it off at another Anchor lays a road between
// the two that takes 1 Beat end to end. A float carries you from stop to
// stop in one step. Beats in the Pattern count half toward the Fray, and
// the Fray shortens the Spool. The Unpicker cuts a loose line it crosses.
// Three Heart Knots on the way up into the Heart take a Pattern Warden's
// seal each, not a Key. Clearing the Heart's Ordeal, The Whole Cloth, ends
// the era: the whole Pattern is seen, and the Heart becomes a waystone.
// After it, the Crossing: from the Gate of the Pattern to the Heart again
// with the map dark and no laid lines, scored against the fewest Beats.
//
// Thread and Keys are earned, never stored as balances: trial stars (first
// time), a share of the tutorial stars, caches, vaults, beaten Drifters and
// the Tithe root, less what you've spent (Keys: relics, Ordeals and the
// Locksmith root, less the Knots you've untied). So a fixed save can always
// be re-checked.
import {
  TIDE, COSTS, WEFT_COSTS, CACHE_THREAD, VAULT_THREAD, ERA_ONE_SLOTS, STAIR_BEATS, FRAY_EVERY, FRAY_PATIENT,
  DOCTRINES, DOCTRINE_CHANGE, DRIFTER_THREAD, FRAY_HOLDS, MEND_THREAD, MOTIFS, SPRING_DRAW, SPRING_DRAW_STEP,
  SPOOL, BOBBIN_SPOOL, WARDEN_SPOOL, SPOOL_FRAY, SPOOL_MIN, SIGHT, BEACON_SIGHT, PATTERN_SLOW, SEARCHING_SPOOL,
} from "./loom-map.js";
import { FRAY_MAX } from "./sim.js";

export { TIDE, FRAY_MAX };

// How far ahead (in Beats) a route is searched, at most.
const HORIZON = 120;
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const lcm = (a, b) => (a * b) / gcd(a, b);

export function parseLoom(def) {
  const nodes = {};
  for (const [id, n] of Object.entries(def.nodes)) {
    if (!/^[A-Za-z]\w*$/.test(id)) throw new Error(`loom: node id "${id}" must be a word`);
    if (!Array.isArray(n.at) || n.at.length !== 2) throw new Error(`loom: node ${id} needs at`);
    nodes[id] = { era: 1, id, ...n };
  }
  if (nodes.hub?.kind !== "hub") throw new Error("loom: no hub");
  for (const n of Object.values(nodes)) {
    if (n.motif && !MOTIFS[n.motif]) throw new Error(`loom: node ${n.id} has unknown motif ${n.motif}`);
  }
  // Each thread: { a, b, kind: "plain" | "tide" | "exit" | "spoke" | "knot" |
  // "stair" | "snag" | "frayed" | "stitch" | "set" | "float", trial, exit, shuttle, k, weft (a step along
  // it takes Beats), pattern (it runs into the Pattern), heart (a Heart
  // Knot: untied with a Warden's seal) }.
  const threads = [];
  const seen = new Set();
  const add = (t) => {
    if (!nodes[t.a] || !nodes[t.b]) throw new Error(`loom: thread ${t.a}-${t.b} names a missing node`);
    const pair = pairKey(t.a, t.b);
    if (t.a === t.b || seen.has(pair)) throw new Error(`loom: thread ${t.a}-${t.b} repeats a pair`);
    seen.add(pair);
    t.weft = nodes[t.a].era >= 2 || nodes[t.b].era >= 2;
    t.pattern = nodes[t.a].era === 3 || nodes[t.b].era === 3;
    t.pair = pair;
    threads.push(t);
  };
  for (const token of def.threads.split(/\s+/).filter(Boolean)) {
    let m = token.match(/^(\w+):(\w+)-(\w+)$/);
    if (m) {
      const [, a, exit, b] = m;
      if (nodes[a]?.kind !== "trial" || !(nodes[a].exits || []).includes(exit)) {
        throw new Error(`loom: thread ${token} needs a trial with exit ${exit}`);
      }
      add({ a, b, kind: "exit", trial: a, exit });
      continue;
    }
    // A treadle set's thread: "a#2b" is open while set 2 is raised.
    m = token.match(/^(\w+)#(\d)(\w+)$/);
    if (m) {
      add({ a: m[1], b: m[3], kind: "set", set: m[2] });
      continue;
    }
    m = token.match(/^(\w+)([->*^=~/%])(\w+)$/);
    if (!m) throw new Error(`loom: bad thread "${token}"`);
    const kind = { "-": "plain", ">": "tide", "*": "knot", "^": "stair", "=": "snag", "~": "frayed", "/": "stitch", "%": "knot" }[m[2]];
    if (kind === "stair" && !(nodes[m[1]]?.kind === "trial" && nodes[m[1]].seal)) {
      throw new Error(`loom: stair ${token} must start at a Warden trial`);
    }
    // A stitch joins a node on the Face to its twin on the Reverse.
    if (kind === "stitch") {
      const [p, q] = [nodes[m[1]], nodes[m[3]]];
      if (p?.kind !== "stitch" || q?.kind !== "stitch" || p.layer === q.layer || p.at.join() !== q.at.join()) {
        throw new Error(`loom: stitch ${token} must join two stitch nodes, one on each layer, at one spot`);
      }
    }
    add(m[2] === "%" ? { a: m[1], b: m[3], kind, heart: true } : { a: m[1], b: m[3], kind });
  }
  // Floats: one step from stop to stop, past the beads between. A tidal one
  // (`flow`) runs a to b while the tide is out, like a tide.
  for (const f of def.floats || []) add({ a: f.a, b: f.b, kind: "float", flow: Boolean(f.flow), beads: f.beads || [] });
  for (const n of Object.values(nodes)) {
    if (n.kind !== "shuttle") continue;
    if (!Array.isArray(n.spokes) || n.spokes.length < 2) throw new Error(`loom: shuttle ${n.id} needs spokes`);
    n.spokes.forEach((x, k) => add({ a: n.id, b: x, kind: "spoke", shuttle: n.id, k }));
  }
  const at = Object.fromEntries(Object.keys(nodes).map((id) => [id, []]));
  for (const t of threads) {
    at[t.a].push(t);
    at[t.b].push(t);
  }
  const between = (a, b) => at[a].find((t) => t.a === b || t.b === b);
  // Approaches name threads into their trial.
  for (const n of Object.values(nodes)) {
    for (const [k, list] of Object.entries(n.approaches || {})) {
      for (const x of list) if (!between(n.id, x)) throw new Error(`loom: ${n.id} approach ${k} names ${x}, not a neighbour`);
    }
  }
  const drifters = (def.drifters || []).map((d) => {
    if (!/^[A-Za-z]\w*$/.test(d.id) || nodes[d.id]) throw new Error(`loom: drifter id "${d.id}" must be a new word`);
    if (!Array.isArray(d.route) || d.route.length < 2) throw new Error(`loom: drifter ${d.id} needs a route`);
    d.route.forEach((x, i) => {
      const next = d.route[(i + 1) % d.route.length];
      if (!nodes[x] || !between(x, next)) throw new Error(`loom: drifter ${d.id} jumps ${x} to ${next}`);
    });
    return { phase: 0, ...d };
  });
  // Every Beat-driven thing repeats after `period` Beats: tides, shuttles
  // and Drifters. Routes use it to stop searching.
  for (const n of Object.values(nodes)) if (n.era === 3 && !n.region) throw new Error(`loom: ${n.id} has no region`);
  // Treadles: each region's sets, in order (the first is raised to begin
  // with), and its set threads.
  const sets = {};
  const setThreads = {};
  for (const t of threads) {
    if (t.kind !== "set") continue;
    const region = nodes[t.a].region;
    if (!region || nodes[t.b].region !== region) throw new Error(`loom: set thread ${t.pair} must stay in one region`);
    t.loom = region;
    (sets[region] ??= new Set()).add(t.set);
    (setThreads[region] ??= []).push(t);
  }
  for (const k of Object.keys(sets)) sets[k] = [...sets[k]].sort();
  for (const n of Object.values(nodes)) {
    if (n.kind === "treadle" && !sets[n.region]?.includes(n.treadle)) throw new Error(`loom: treadle ${n.id} raises no set`);
  }
  const exits = buildExits(nodes, at);
  let basePeriod = 2 * TIDE;
  for (const n of Object.values(nodes)) if (n.kind === "shuttle") basePeriod = lcm(basePeriod, n.spokes.length);
  let period = basePeriod;
  for (const d of drifters) period = lcm(period, d.route.length);
  // In the Pattern only its own tides and Drifters move (no shuttles).
  let patternPeriod = 2 * TIDE;
  for (const d of drifters) if (d.route.every((id) => nodes[id].era === 3)) patternPeriod = lcm(patternPeriod, d.route.length);
  return { nodes, patternPeriod, threads, at, drifters, between, period, basePeriod, sets, setThreads, exits };
}

// Where one move from each node can take you: { to, t (the first thread),
// threads (all crossed) }. Along a float, the move runs to the float's end,
// past any eddies on the way (an eddy is a still spot partway along); with
// the Grip root you may also stop at an eddy. Without Grip no move ends on
// an eddy. Two tables: `ride` (without Grip) and `grip`.
function buildExits(nodes, at) {
  const isEddy = (id) => nodes[id].kind === "eddy";
  const floatsAt = (id) => at[id].filter((t) => t.kind === "float");
  for (const n of Object.values(nodes)) {
    if (!isEddy(n.id)) continue;
    const fl = floatsAt(n.id);
    if (fl.length !== 2) throw new Error(`loom: eddy ${n.id} must sit on one float`);
    const ends = fl.map((t) => (t.a === n.id ? t.b : t.a));
    const [p, q] = [nodes[ends[0]].at, nodes[ends[1]].at];
    const [x, y] = n.at;
    if ((p[0] - x) * (q[1] - y) !== (p[1] - y) * (q[0] - x)) throw new Error(`loom: the float through eddy ${n.id} must run straight`);
    if (fl[0].flow !== fl[1].flow || (fl[0].flow && (fl[0].b === n.id) === (fl[1].b === n.id))) {
      throw new Error(`loom: the float through eddy ${n.id} must flow one way`);
    }
  }
  const ride = {};
  const grip = {};
  for (const id of Object.keys(nodes)) {
    ride[id] = [];
    grip[id] = [];
    for (const t of at[id]) {
      let to = t.a === id ? t.b : t.a;
      if (t.kind !== "float") {
        const e = { to, t, threads: [t] };
        grip[id].push(e);
        if (!isEddy(to) && !isEddy(id)) ride[id].push(e);
        continue;
      }
      // Follow the float on through its eddies.
      const crossed = [t];
      let from = id;
      for (;;) {
        grip[id].push({ to, t, threads: [...crossed] });
        if (!isEddy(to)) break;
        const next = floatsAt(to).find((u) => u !== crossed.at(-1));
        from = to;
        to = next.a === from ? next.b : next.a;
        crossed.push(next);
      }
      if (!isEddy(id)) ride[id].push({ to, t, threads: crossed });
    }
  }
  return { ride, grip };
}

export const pairKey = (a, b) => [a, b].sort().join("-");
const otherEnd = (t, id) => (t.a === id ? t.b : t.a);

export function createLoom() {
  return {
    at: "hub", beat: 0, spent: 0, woven: {}, trials: {},
    // Era II: the Beat the Gate was woven (null before), the Doctrine, Weft
    // steps walked (the Swift Hand counts them), Knots untied, Drifters
    // beaten, and crossings made on each frayed thread since it was mended.
    gateBeat: null, doctrine: null, paces: 0, untied: {}, drifters: {}, worn: {},
    // Era III: Beats spent in the Pattern, your line (from its Anchor to
    // where you stand; `cut` if the Unpicker cut it from its Anchor), and the
    // laid lines you've tied off, by the pair of Anchors they join.
    deep: 0, line: [], cut: false, laid: {},
    // The raised set of each region's treadles (missing: its first set), and
    // the map as you last saw it: the open state you believe each set thread
    // has, where that is wrong (the thread changed while out of sight).
    treadles: {}, memo: {},
    // 1.0.0: nodes you saw round further while you held the Searching Hand
    // (so the map keeps them when you give it up), and the era's records:
    // Pattern Beats when you first reached the Heart, and nodes seen when
    // you first cleared The Whole Cloth.
    searched: {}, crossing: null, seenAtEnd: null, run: null, crossBest: null,
    // 1.2.0: the Fray's progress banked at the last change of Doctrine
    // ({ beat, deep, units } or null), and the Springs drawn on again.
    frayBank: null, drawn: {},
  };
}

// ---------- What you have ----------

export const isWoven = (L, st, id) => {
  const n = L.nodes[id];
  if (!n) return false;
  if (n.kind === "hub") return true;
  if (n.kind === "trial") return Boolean(st.trials[id]?.done);
  return Boolean(st.woven[id]);
};

const wovenOf = (L, st, kind) => Object.values(L.nodes).filter((n) => n.kind === kind && isWoven(L, st, n.id));
// Charms: woven charm nodes, and the trials that give one once cleared.
export const ownedCharms = (L, st) => [
  ...wovenOf(L, st, "charm").map((n) => n.charm),
  ...wovenOf(L, st, "trial").filter((n) => n.charm).map((n) => n.charm),
];
export const ownedRoots = (L, st) => new Set(wovenOf(L, st, "root").map((n) => n.root));
// An Ordeal's starting HP before Motif bonuses: its own, and 2 for every
// root you own. The Whole Cloth counts only the Pattern's roots: with every
// root of three eras it would start past 30 and be no Ordeal at all.
export const ordealHp = (L, st, def) =>
  def.startStats.hp + 2 * wovenOf(L, st, "root").filter((n) => def.ordeal !== "cloth" || n.era === 3).length;
// Seals held: era I's Warden seals (the default), or era II's reach seals.
export const seals = (L, st, era = 1) =>
  Object.values(L.nodes).filter((n) => n.seal && n.era === era && isWoven(L, st, n.id)).map((n) => n.seal);
// Charms you can bring into one trial: one in era I; two in the Weft, or
// one with the Thrifty Hand.
export const charmSlots = (L, st, era = 1) => (era >= 2 ? (st?.doctrine === "thrifty" ? 1 : 2) : ERA_ONE_SLOTS);

// Motifs: a reach's pattern nodes. Weave all of one and its bonus applies at
// the start of every Weft trial.
export function motifNodes(L, key) {
  return Object.values(L.nodes).filter((n) => n.motif === key).map((n) => n.id);
}
export function motifsWoven(L, st) {
  return Object.keys(MOTIFS).filter((k) => {
    const ids = motifNodes(L, k);
    return ids.length > 0 && ids.every((id) => isWoven(L, st, id));
  });
}
export function motifBonus(L, st) {
  const out = {};
  for (const k of motifsWoven(L, st)) {
    for (const [stat, v] of Object.entries(MOTIFS[k].bonus)) out[stat] = (out[stat] || 0) + v;
  }
  return out;
}
export const inWeft = (L, id) => L.nodes[id]?.era === 2;
export const inPattern = (L, id) => L.nodes[id]?.era === 3;
export const gateWoven = (L, st) => Object.values(L.nodes).some((n) => n.kind === "gate" && n.era === 1 && isWoven(L, st, n.id));
export const doctrine = (st) => st.doctrine;

export function trialStars(rec) {
  if (!rec?.done) return 0;
  return 1 + (rec.relic ? 1 : 0) + (rec.par ? 1 : 0);
}

const cacheGives = (L, st, n) => {
  const base = n.kind === "vault" ? VAULT_THREAD : CACHE_THREAD;
  return base + (n.era >= 2 && st.doctrine === "thrifty" ? 1 : 0);
};

// Thread earned and spent. `ctx.tutorialStars`: every 12 tutorial stars give 1.
export function threadEarned(L, st, ctx = {}) {
  let n = Math.floor((ctx.tutorialStars || 0) / 12);
  for (const rec of Object.values(st.trials)) n += trialStars(rec);
  for (const c of [...wovenOf(L, st, "cache"), ...wovenOf(L, st, "vault")]) n += cacheGives(L, st, c);
  if (ownedRoots(L, st).has("tithe")) n += 2 * seals(L, st).length;
  n += DRIFTER_THREAD * L.drifters.filter((d) => st.drifters?.[d.id]).length;
  return n;
}
export const thread = (L, st, ctx) => threadEarned(L, st, ctx) - st.spent;

// Keys: the first relic from each reach's Warden trial, each Ordeal cleared
// (but The Whole Cloth), and the Locksmith root; less the Knots untied.
export function keysEarned(L, st) {
  let n = 0;
  for (const node of Object.values(L.nodes)) {
    if (node.kind !== "trial" || node.era < 2) continue;
    const rec = st.trials[node.id];
    if (node.seal && rec?.relic) n += 1;
    // The Whole Cloth ends the era, after the last Knot: it gives no Key.
    if (node.ordeal && !node.heart && rec?.done) n += 1;
  }
  if (ownedRoots(L, st).has("locksmith")) n += 1;
  return n;
}
// Untied Knots: Heart Knots (`heart`) or the rest.
const untiedOf = (L, st, heart) => Object.keys(st.untied || {}).filter((pair) => Boolean(L.between(...pair.split("-"))?.heart) === heart).length;
export const keys = (L, st) => Math.max(0, keysEarned(L, st) - untiedOf(L, st, false));
// Warden seals left for the Heart Knots: one for each Pattern Warden beaten,
// less the Heart Knots untied.
export const heartSeals = (L, st) => Math.max(0, seals(L, st, 3).length - untiedOf(L, st, true));

export function nodeCost(L, st, n) {
  const base = n.era >= 2 ? WEFT_COSTS[n.kind] ?? COSTS[n.kind] ?? 0 : COSTS[n.kind] ?? 0;
  if (base > 1 && ownedRoots(L, st).has("thrift")) return base - 1;
  return base;
}

// ---------- The Fray ----------

const frayEvery = (st) => (st.doctrine === "patient" ? FRAY_PATIENT : FRAY_EVERY);

// What lowers the Fray: each Spring woven, and again once drawn on, each
// Ordeal cleared, and each trial that `eases` it, cleared.
export function frayRelief(L, st) {
  let n = 0;
  for (const node of Object.values(L.nodes)) {
    if (node.kind === "spring" && isWoven(L, st, node.id)) n += st.drawn?.[node.id] ? 2 : 1;
    if (node.kind === "trial" && node.ordeal && st.trials[node.id]?.done) n += 1;
    if (node.kind === "trial" && node.eases && st.trials[node.id]?.done) n += node.eases;
  }
  return n;
}

// The Fray at a Beat (now by default): 0 before the Gate, then one level for
// every FRAY_EVERY Beats since (FRAY_PATIENT with the Patient Hand), less
// relief, from 0 to FRAY_MAX. `deep` Beats of them were spent in the
// Pattern, where a Beat counts only 1/PATTERN_SLOW. Each Beat counts at the
// pace of the Doctrine held when it passed: a change of Doctrine banks the
// Fray's progress so far (`frayBank`, in FRAY_UNIT parts of a level) and
// the new pace counts from then on.
export function fray(L, st, beat = st.beat, deep = st.deep || 0) {
  if (st.gateBeat === null || st.gateBeat === undefined) return 0;
  return frayWith(st, frayRelief(L, st), beat, deep);
}
const FRAY_UNIT = lcm(FRAY_EVERY, FRAY_PATIENT);
// Progress toward the next levels, in FRAY_UNIT parts of a level.
function frayUnits(st, beat, deep) {
  const from = st.frayBank ?? { beat: st.gateBeat, deep: 0, units: 0 };
  const slow = (d) => d - Math.ceil(d / PATTERN_SLOW);
  const counted = beat - from.beat - (slow(deep) - slow(from.deep));
  return from.units + Math.max(0, counted) * (FRAY_UNIT / frayEvery(st));
}
// The same, with the relief already worked out (searches call it often).
function frayWith(st, relief, beat, deep) {
  if (st.gateBeat === null || st.gateBeat === undefined) return 0;
  const raw = Math.floor(frayUnits(st, beat, deep) / FRAY_UNIT) - relief;
  return Math.max(0, Math.min(FRAY_MAX, raw));
}

// Beats until the Fray next rises, or null if it can't rise any more (or
// hasn't started). In the Pattern, counting Pattern Beats.
export function frayRisesIn(L, st) {
  if (st.gateBeat === null || st.gateBeat === undefined || fray(L, st) >= FRAY_MAX) return null;
  const per = frayEvery(st) * (inPattern(L, st.at) ? PATTERN_SLOW : 1);
  const now = fray(L, st);
  const deeper = inPattern(L, st.at) ? 1 : 0;
  for (let k = 1; k <= per; k++) if (fray(L, st, st.beat + k, (st.deep || 0) + deeper * k) > now) return k;
  return per;
}

// ---------- Threads that change with the Beat ----------

export const tideOut = (beat) => Math.floor(beat / TIDE) % 2 === 0;
// Beats until the tide next turns.
export const tideIn = (beat) => TIDE - (beat % TIDE);
export const shuttleTurn = (st, n) => st.beat % n.spokes.length;

// The spokes a shuttle's arms point at, `extra` Beats from now.
export function shuttleArms(L, st, id, extra = 0) {
  const n = L.nodes[id];
  const turn = (st.beat + extra) % n.spokes.length;
  return (n.arms ?? [0]).map((k) => n.spokes[(k + turn) % n.spokes.length]);
}

// Whether a stair is open: you hold its lane's seal and the Gate is woven.
const stairOpen = (L, st, t) => isWoven(L, st, t.a) && gateWoven(L, st);

// Whether thread `t` is there at all now (an exit thread once its exit is
// taken; a spoke while an arm points along it; a knot once untied; a stair
// once you may climb it).
export function threadOpen(L, st, t, extra = 0) {
  if (t.kind === "set") return raisedSet(L, st, t.loom) === t.set || heldPairs(st).has(t.pair);
  if (t.kind === "exit") return Boolean(st.trials[t.trial]?.exits?.[t.exit]);
  if (t.kind === "spoke") return shuttleArms(L, st, t.shuttle, extra).includes(t.b);
  if (t.kind === "knot") return Boolean(st.untied?.[t.pair]);
  if (t.kind === "stair") return stairOpen(L, st, t);
  if (t.kind === "frayed") return crossingsLeft(st, t) > 0;
  return true;
}

// ---------- Snags and frayed threads ----------

// Thread to cross a Snag: 1, 2 with the Patient Hand, none with Tinker.
export const snagToll = (L, st) => (ownedRoots(L, st).has("tinker") ? 0 : st.doctrine === "patient" ? 2 : 1);
// Crossings left on a frayed thread before it snaps.
export const crossingsLeft = (st, t) => Math.max(0, FRAY_HOLDS - (st.worn?.[t.pair] || 0));
// Thread to mend a frayed thread: MEND_THREAD, or none with Mender.
export const mendCost = (L, st) => (ownedRoots(L, st).has("mender") ? 0 : MEND_THREAD);

// The threads a path crosses, from `from` through each node of `path`.
export function threadsOf(L, from, path) {
  const out = [];
  let at = from;
  for (const id of path) {
    out.push(L.between(at, id));
    at = id;
  }
  return out;
}

// What crossing these threads does to a state: Snags take their toll,
// frayed threads wear.
function wear(L, st, crossed) {
  let spent = st.spent;
  let worn = st.worn || {};
  for (const t of crossed) {
    if (t.kind === "snag") spent += snagToll(L, st);
    if (t.kind === "frayed") worn = { ...worn, [t.pair]: (worn[t.pair] || 0) + 1 };
  }
  return { ...st, spent, worn };
}
const tollOf = (L, st, crossed) => crossed.filter((t) => t.kind === "snag").length * snagToll(L, st);

// Why the frayed thread between `a` and `b` can't be mended now (null if it
// can): stand at either end; it must have been crossed at least once.
export function mendBlocker(L, st, a, b, ctx = {}) {
  const t = L.between(a, b);
  if (t?.kind !== "frayed") return "kind";
  if (!st.worn?.[t.pair]) return "whole";
  if (st.at !== a && st.at !== b) return "far";
  if (thread(L, st, ctx) < mendCost(L, st)) return "thread";
  return null;
}

// Mend it: it holds for FRAY_HOLDS crossings again. Takes no Beat.
export function mend(L, st, a, b, ctx = {}) {
  const why = mendBlocker(L, st, a, b, ctx);
  if (why) throw new Error(`can't mend ${a}-${b}: ${why}`);
  const worn = { ...st.worn };
  delete worn[pairKey(a, b)];
  return { ...st, worn, spent: st.spent + mendCost(L, st) };
}

// Drawing on a woven Spring again lowers the Fray by 1 more, for good: once
// for each Spring, standing on it, for no Beat. The first draw costs
// SPRING_DRAW and each after it SPRING_DRAW_STEP more (half, rounded up, with
// the Mender root): a way to spend the Thread late on, on easier trials,
// that a player with little to spare can still afford once or twice.
export function drawCost(L, st) {
  const cost = SPRING_DRAW + SPRING_DRAW_STEP * Object.keys(st.drawn || {}).length;
  return ownedRoots(L, st).has("mender") ? Math.ceil(cost / 2) : cost;
}
// Why you can't draw on Spring `id` now (null if you can): "kind", "woven"
// (not yet), "far" (stand on it), "drawn", "crossing", "thread".
export function drawBlocker(L, st, id, ctx = {}) {
  if (L.nodes[id]?.kind !== "spring") return "kind";
  if (!isWoven(L, st, id)) return "woven";
  if (st.at !== id) return "far";
  if (st.drawn?.[id]) return "drawn";
  if (st.run) return "crossing";
  if (thread(L, st, ctx) < drawCost(L, st)) return "thread";
  return null;
}
export function draw(L, st, id, ctx = {}) {
  const why = drawBlocker(L, st, id, ctx);
  if (why) throw new Error(`can't draw on ${id}: ${why}`);
  return { ...st, drawn: { ...st.drawn, [id]: true }, spent: st.spent + drawCost(L, st) };
}

// Whether you can go along `t` starting from node `from` now. `believe`:
// as your map shows it (a set thread that changed out of sight looks as you
// last saw it); routes are planned this way.
export function canCross(L, st, t, from, extra = 0, believe = false) {
  if (!(believe ? believedOpen(L, st, t) : threadOpen(L, st, t, extra))) return false;
  if (t.kind !== "tide" && !t.flow) return true;
  const out = tideOut(st.beat + extra);
  return out ? t.a === from : t.b === from;
}

export function stepsFrom(L, st, id) {
  const out = [];
  for (const e of exitsOf(L, st, id)) {
    if (canMove(L, st, e, id)) out.push(e.to);
  }
  return out;
}

// ---------- Treadles and floats ----------

// Lasting things that change how you move, worked out once per state.
const perkCache = new WeakMap();
export function perks(L, st) {
  let byState = perkCache.get(L);
  if (!byState) perkCache.set(L, (byState = new WeakMap()));
  let p = byState.get(st);
  if (!p) {
    const roots = ownedRoots(L, st);
    const motifs = new Set(motifsWoven(L, st));
    p = {
      stride: roots.has("stride"), grip: roots.has("grip"), hook: roots.has("heddlehook"),
      floats: motifs.has("floats"), heddles: motifs.has("heddles"), underweave: motifs.has("underweave"),
    };
    byState.set(st, p);
  }
  return p;
}

// The moves out of node `id` (see buildExits), and the one to `to`.
export const exitsOf = (L, st, id) => (perks(L, st).grip ? L.exits.grip : L.exits.ride)[id] ?? [];
export const exitTo = (L, st, from, to) => exitsOf(L, st, from).find((e) => e.to === to) ?? null;
// Whether a move can be made now: every thread on the way open, the right
// way. `believe`: as your map shows it.
function canMove(L, st, e, from, extra = 0, believe = false) {
  let at = from;
  for (const t of e.threads) {
    if (!canCross(L, st, t, at, extra, believe)) return false;
    at = otherEnd(t, at);
  }
  return true;
}
// The nodes a move passes over before it stops (eddies on a float).
export const passedOn = (e, from) => {
  const out = [];
  let at = from;
  for (const t of e.threads.slice(0, -1)) out.push((at = otherEnd(t, at)));
  return out;
};

// The set raised in `region` now.
export const raisedSet = (L, st, region) => st.treadles?.[region] ?? L.sets[region]?.[0] ?? null;
// Set threads a laid line runs along are held open, whatever the treadles say.
const heldCache = new WeakMap();
const NO_LAID = {};
function heldPairs(st) {
  const laid = st.laid || NO_LAID;
  let out = heldCache.get(laid);
  if (!out) {
    out = new Set();
    for (const path of Object.values(laid)) for (let i = 1; i < path.length; i++) out.add(pairKey(path[i - 1], path[i]));
    heldCache.set(laid, out);
  }
  return out;
}
export const isHeld = (st, t) => heldPairs(st).has(t.pair);
// Whether your map shows thread `t` open (stale: it changed out of sight).
export const isStale = (st, t) => t.kind === "set" && st.memo && t.pair in st.memo;
export const believedOpen = (L, st, t) => (isStale(st, t) ? st.memo[t.pair] : threadOpen(L, st, t));

// Threads you see along in the Pattern: SIGHT, one more with Lamplighter
// and one more with the Searching Hand. `plain`: without the Hand.
export const sightOf = (L, st, plain = false) =>
  SIGHT + (ownedRoots(L, st).has("lamplighter") ? 1 : 0) + (!plain && st.doctrine === "searching" ? 1 : 0);

// How far sight goes on past thread `t` with `left` threads of it to spare:
// one less, but a stitch shows you only the node it goes through to (unless
// the Underweave motif is woven: then sight goes on through it).
const sightPast = (L, st, t, left) => (t.kind === "stitch" && !perks(L, st).underweave ? 0 : left - 1);

// Nodes in view now from where the Needle stands (or `from`): within sight
// of it, and round woven beacons.
export function inView(L, st, from = st.at) {
  const out = new Set();
  if (!inPattern(L, from) && L.nodes[from]?.kind !== "pattern") return out;
  const sight = sightOf(L, st);
  const ball = (id, r) => {
    const best = new Map([[id, r]]);
    const queue = [id];
    while (queue.length) {
      const x = queue.shift();
      out.add(x);
      const left = best.get(x);
      if (left <= 0) continue;
      for (const t of L.at[x]) {
        const y = otherEnd(t, x);
        const r2 = sightPast(L, st, t, left);
        if ((best.get(y) ?? -1) < r2) {
          best.set(y, r2);
          queue.push(y);
        }
      }
    }
  };
  ball(from, sight);
  const lit = (id) => (st.run ? Boolean(st.run.seen[id]) : isWoven(L, st, id));
  for (const n of Object.values(L.nodes)) if (n.kind === "beacon" && n.era === 3 && lit(n.id)) ball(n.id, BEACON_SIGHT);
  return out;
}
const threadInView = (view, t) => view.has(t.a) && view.has(t.b);

// What you see as you pass `nodes`: any set thread you misremembered there
// is put right on your map.
export function look(L, st, nodes = [st.at]) {
  if (!st.memo || !Object.keys(st.memo).length) return st;
  if (perks(L, st).heddles) return { ...st, memo: {} };
  const memo = { ...st.memo };
  for (const id of nodes) {
    const view = inView(L, st, id);
    for (const pair of Object.keys(memo)) {
      const t = L.between(...pair.split("-"));
      if (threadInView(view, t)) delete memo[pair];
    }
  }
  return { ...st, memo };
}

// Work treadle `id` (stepping onto it, or reaching it from `from` with the
// Heddle-hook): its set is raised and the region's other sets lowered.
// Threads that change where you can't see them stay on your map as you last
// saw them (not with the Heddles motif).
export function press(L, st, id, from = id) {
  const n = L.nodes[id];
  if (n?.kind !== "treadle" || raisedSet(L, st, n.region) === n.treadle) return st;
  return remap(L, st, { ...st, treadles: { ...st.treadles, [n.region]: n.treadle } }, from);
}

// Your map after set threads may have changed, from `st` to `next`, seen
// from `from`: a change in view (or round a beacon) you see; one out of
// view leaves the thread on your map as you last saw it.
function remap(L, st, next, from = next.at) {
  if (!Object.keys(L.setThreads).length) return next;
  if (perks(L, st).heddles) return { ...next, memo: {} };
  const view = inView(L, st, from);
  const seen = seenSet(L, st);
  const memo = { ...st.memo };
  for (const list of Object.values(L.setThreads)) {
    for (const t of list) {
      const now = threadOpen(L, next, t);
      if (threadInView(view, t) || !(seen.has(t.a) || seen.has(t.b))) {
        delete memo[t.pair];
        continue;
      }
      const was = t.pair in memo ? memo[t.pair] : threadOpen(L, st, t);
      if (was === now) delete memo[t.pair];
      else memo[t.pair] = was;
    }
  }
  return { ...next, memo };
}

// Why you can't work treadle `id` from where you stand (null if you can):
// with the Heddle-hook root, from a node next to it, once it is woven.
export function hookBlocker(L, st, id) {
  const n = L.nodes[id];
  if (n?.kind !== "treadle") return "kind";
  if (!perks(L, st).hook) return "root";
  if (!isWoven(L, st, id)) return "unwoven";
  if (st.at === id || !L.between(st.at, id)) return "far";
  if (raisedSet(L, st, n.region) === n.treadle) return "raised";
  return null;
}
// Work it: one Beat.
export function hook(L, st, id) {
  const why = hookBlocker(L, st, id);
  if (why) throw new Error(`can't work ${id}: ${why}`);
  return press(L, passBeat(L, st), id, st.at);
}

// ---------- Drifters ----------

export const drifterActive = (st, d) => !st.drifters?.[d.id];
// Where Drifter `d` stands at a Beat.
export const drifterAt = (d, beat) => d.route[(beat + d.phase) % d.route.length];

// The Drifters that block node `id` at a Beat: you can't enter the node a
// Drifter stands on or the one it steps into next.
export function drifterBlocks(L, st, id, beat = st.beat) {
  return L.drifters.filter((d) => drifterActive(st, d) && (drifterAt(d, beat) === id || drifterAt(d, beat + 1) === id));
}

// ---------- The Pattern ----------

export const isAnchor = (n) => n?.kind === "anchor" || n?.kind === "pattern";
const patternGateId = (L) => (L.patternGate ??= Object.values(L.nodes).find((n) => n.kind === "pattern")?.id ?? null);
export const patternOpen = (L, st) => Boolean(patternGateId(L) && isWoven(L, st, patternGateId(L)));
// Whether a step between two nodes is taken in the Pattern (its Beats count
// toward the Fray at half weight).
const deepStep = (L, a, b) => L.nodes[a].era === 3 || L.nodes[b].era === 3;

// Lengths on your Spool at Fray `f`: SPOOL, more with Bobbin, each Pattern
// Warden's first relic and the Pattern's Motifs, fewer with the Searching
// Hand, less SPOOL_FRAY for each level of the Fray above 1; never below
// SPOOL_MIN (what Fray 4 leaves you with nothing to help).
export const spoolLength = (L, st, f = fray(L, st)) => spoolAt(spoolBase(L, st), f);
function spoolBase(L, st) {
  let n = SPOOL + (ownedRoots(L, st).has("bobbin") ? BOBBIN_SPOOL : 0);
  for (const node of Object.values(L.nodes)) if (node.era === 3 && node.seal && st.trials[node.id]?.relic) n += WARDEN_SPOOL;
  for (const k of motifsWoven(L, st)) n += MOTIFS[k].spool || 0;
  if (st.doctrine === "searching") n -= SEARCHING_SPOOL;
  return n;
}
const spoolAt = (base, f) => Math.max(SPOOL_MIN, base - SPOOL_FRAY * Math.max(0, f - 1));
// Lengths paid out on your line now.
export const lineLength = (st) => Math.max(0, (st.line?.length || 0) - 1);

const NO_LINE = Object.freeze({ line: Object.freeze([]), cut: false });
// At an Anchor, a cut line starts again from it.
function arrive(L, line, cut) {
  if (cut && isAnchor(L.nodes[line.at(-1)])) return { line: [line.at(-1)], cut: false };
  return { line, cut: cut && !isAnchor(L.nodes[line[0]]) };
}

// What one step from `from` to `to` does to a line `cur` ({ line, cut }),
// with `cap` lengths on the Spool; null if the Spool won't reach. Stepping
// onto the line winds it back to there; stepping off an Anchor starts a new
// line from it; any other step pays out a length (a step onto an Anchor
// always may). Leaving the Pattern drops the line.
export function lineStep(L, cur, from, to, cap) {
  const tn = L.nodes[to];
  if (tn.era !== 3 && !isAnchor(tn)) return NO_LINE;
  const fn = L.nodes[from];
  const line = cur.line.length ? cur.line : fn.era === 3 ? [from] : [];
  const cut = cur.line.length ? cur.cut : fn.era === 3 && !isAnchor(fn);
  const i = line.indexOf(to);
  if (i >= 0) return arrive(L, line.slice(0, i + 1), cut);
  if (isAnchor(fn)) return arrive(L, [from, to], false);
  if (!line.length) return arrive(L, [to], !isAnchor(tn));
  if (line.length - 1 >= cap && !isAnchor(tn)) return null;
  return arrive(L, [...line, to], cut);
}

// A Drifter that cuts (the Unpicker) standing on your line at `beat` cuts
// it there: you keep the part from there to you, but not its Anchor.
export function cutLine(L, st, cur, beat) {
  if (cur.line.length < 2) return cur;
  let at = -1;
  for (const d of L.drifters) {
    if (!d.cuts || !drifterActive(st, d)) continue;
    const i = cur.line.indexOf(drifterAt(d, beat));
    if (i >= 0 && i < cur.line.length - 1) at = Math.max(at, i);
  }
  if (at < 0) return cur;
  const line = cur.line.slice(at + 1);
  return { line, cut: !isAnchor(L.nodes[line[0]]) };
}

// The laid lines that end at Anchor `id`: { to, pair, path }.
export function laidAt(L, st, id) {
  const out = [];
  for (const [pair, path] of Object.entries(st.laid || {})) {
    if (path[0] === id) out.push({ to: path.at(-1), pair, path });
    else if (path.at(-1) === id) out.push({ to: path[0], pair, path });
  }
  return out;
}

// The Pattern's nodes you've seen: everything within sight (SIGHT threads,
// one more with Lamplighter) of a node you've woven there or the Gate of
// the Pattern, and within BEACON_SIGHT of a woven beacon. Worked out, never
// stored. Cached per state.
const seenCache = new WeakMap();
export function seenSet(L, st) {
  let byState = seenCache.get(L);
  if (!byState) seenCache.set(L, (byState = new WeakMap()));
  const hit = byState.get(st);
  if (hit) return hit;
  const out = new Set();
  if (st.run) {
    // The Crossing: only round where you've stood on this run.
    const sight = sightOf(L, st);
    const best = new Map();
    const queue = [];
    const light = (id, r) => {
      if ((best.get(id) ?? -1) >= r) return;
      best.set(id, r);
      queue.push(id);
    };
    for (const id of Object.keys(st.run.seen)) light(id, L.nodes[id].kind === "beacon" ? Math.max(sight, BEACON_SIGHT) : sight);
    while (queue.length) {
      const id = queue.shift();
      if (L.nodes[id].era === 3) out.add(id);
      const r = best.get(id);
      if (r <= 0) continue;
      for (const t of L.at[id]) light(otherEnd(t, id), sightPast(L, st, t, r));
    }
  } else if (heartDone(L, st)) {
    for (const n of Object.values(L.nodes)) if (n.era === 3) out.add(n.id);
  } else if (patternOpen(L, st)) {
    // Nodes woven while you held the Searching Hand keep its reach.
    const sight = sightOf(L, st);
    const searched = sightOf(L, st, true) + 1;
    const reach = (id) => Math.max(sight, st.searched?.[id] ? searched : 0);
    const best = new Map();
    const queue = [];
    const light = (id, r) => {
      if ((best.get(id) ?? -1) >= r) return;
      best.set(id, r);
      queue.push(id);
    };
    light(patternGateId(L), reach(patternGateId(L)));
    for (const n of Object.values(L.nodes)) {
      if (n.era !== 3 || !isWoven(L, st, n.id)) continue;
      light(n.id, n.kind === "beacon" ? Math.max(reach(n.id), BEACON_SIGHT) : reach(n.id));
    }
    while (queue.length) {
      const id = queue.shift();
      if (L.nodes[id].era === 3) out.add(id);
      const r = best.get(id);
      if (r <= 0) continue;
      for (const t of L.at[id]) light(otherEnd(t, id), sightPast(L, st, t, r));
    }
  }
  byState.set(st, out);
  return out;
}
export const isSeen = (L, st, id) => L.nodes[id]?.era !== 3 || seenSet(L, st).has(id);

// ---------- The Heart and the era's records ----------

const heartId = (L) => (L.heart ??= Object.values(L.nodes).find((n) => n.heart)?.id ?? null);
// Whether The Whole Cloth is cleared: the era is won.
export const heartDone = (L, st) => Boolean(heartId(L) && st.trials[heartId(L)]?.done);
const patternMotifNodes = (L) => (L.patternMotifs ??= Object.values(L.nodes).filter((n) => n.era === 3 && n.motif).map((n) => n.id));
// The era's records: Pattern Beats from the Gate to the Heart on your first
// crossing, nodes seen when you first cleared The Whole Cloth (null until
// then) and the Pattern's motif nodes found, of how many.
export function patternRecords(L, st) {
  const motifs = patternMotifNodes(L);
  return {
    crossing: st.crossing ?? null,
    seen: st.seenAtEnd ?? null,
    nodes: Object.values(L.nodes).filter((n) => n.era === 3).length,
    motifs: motifs.filter((id) => isWoven(L, st, id)).length,
    of: motifs.length,
  };
}
// The first time you stand in the Heart, the crossing is recorded.
function reachHeart(L, st) {
  if (st.crossing !== null && st.crossing !== undefined) return st;
  return L.nodes[st.at]?.region === "heart" ? { ...st, crossing: st.deep || 0 } : st;
}
// Whether a hidden trial shows as one (else it looks like a passage): once
// you've stood next to it (a node next to it is woven), or cleared it.
export const revealed = (L, st, id) => {
  const n = L.nodes[id];
  if (!n?.hidden || isWoven(L, st, id)) return true;
  return L.at[id].some((t) => isWoven(L, st, otherEnd(t, id)));
};

// ---------- Routes ----------

// What one step along `t` from `from` costs: { beats, paces }. A Snag
// costs Thread instead (see snagToll).
function stepCost(L, st, t, from, paces) {
  if (t.kind === "stair") return { beats: STAIR_BEATS, paces };
  if (t.kind === "stitch") return { beats: 0, paces };
  if (!t.weft || t.kind === "snag") return { beats: 0, paces };
  const p = perks(L, st);
  if (t.kind === "float" && p.floats) return { beats: 0, paces };
  if ((t.kind === "tide" || t.flow) && p.stride) return { beats: 0, paces };
  // The Swift Hand is for the Weft: in the Pattern every step takes a Beat.
  if (st.doctrine === "swift" && !t.pattern) return { beats: (paces + 1) % 2 === 0 ? 1 : 0, paces: paces + 1 };
  return { beats: 1, paces: paces + 1 };
}

// The nodes walked to reach a walk state (excluding the start).
export function pathOf(s) {
  const out = [];
  for (let x = s; x.prev; x = x.prev) out.push(x.id);
  return out.reverse();
}
// The threads crossed to reach a walk state (a reel or a laid line crosses
// none; a ride along a float, each part of it).
export function crossedOf(s) {
  const out = [];
  for (let x = s; x.prev; x = x.prev) if (x.via && typeof x.via === "object") out.push(...(x.via.threads ? [...x.via.threads].reverse() : [x.via]));
  return out.reverse();
}
// Whether `id` is a treadle whose set isn't raised.
const unraised = (L, st, id) => L.nodes[id].kind === "treadle" && raisedSet(L, st, L.nodes[id].region) !== L.nodes[id].treadle;

// Every way the Needle can walk now along open threads between woven nodes,
// as states { id, beat, paces, prev } in order of arrival (earliest Beat
// first, then fewest steps). Walking in era I is free; in the Weft each step
// takes a Beat, so tides, shuttles and Drifters move as you go. A state that
// repeats an earlier one a whole `period` later is never better, so the
// search ends. Cached per state object (states are never changed in place).
// `snags`: whether routes may cross Snags (paying Thread); off by default,
// so the free way is the default and paying is a choice. In the Pattern a
// state also carries your line (the Spool limits where it can go), and may
// reel in (no Beats) or run a laid line (1 Beat); `via` says how each state
// was reached: a thread, "reel" or "laid".
const walkCache = new WeakMap();
// How many times the path to walk state `s` crossed the thread `pair`.
function usedOnPath(s, pair) {
  let n = 0;
  for (let x = s; x.prev; x = x.prev) if (pairKey(x.prev.id, x.id) === pair) n += 1;
  return n;
}
// The search runs lazily: callers that stop at the first state they want
// (approach, walkRoute) only grow it that far.
function search(L, st, snags) {
  let byState = walkCache.get(L);
  if (!byState) walkCache.set(L, (byState = new WeakMap()));
  let cached = byState.get(st);
  if (!cached) byState.set(st, (cached = {}));
  const which = snags ? "snags" : "free";
  if (cached[which]) return cached[which];
  const first = { id: st.at, beat: st.beat, paces: st.paces || 0, deep: st.deep || 0, line: st.line || [], cut: Boolean(st.cut), prev: null, via: null };
  // Everything Beat-driven repeats after `period` Beats: the tide, the
  // shuttles and the Drifters still walking.
  let period = L.period;
  if (L.drifters.length) {
    period = L.basePeriod;
    for (const d of L.drifters) if (drifterActive(st, d)) period = lcm(period, d.route.length);
  }
  cached[which] = {
    snags, out: [], seen: new Map(), buckets: new Map([[st.beat, [first]]]), b: st.beat, pending: 1, done: false,
    swift: st.doctrine === "swift", period, spool: spoolBase(L, st),
  };
  return cached[which];
}

// Process the next Beat's worth of the search; false once it is over.
function grow(L, st, S) {
  while (!S.done) {
    if (S.b > st.beat + HORIZON || S.pending <= 0) {
      S.done = true;
      return false;
    }
    const b = S.b;
    S.b += 1;
    const q = S.buckets.get(b);
    if (!q) continue;
    S.buckets.delete(b);
    const push = (next) => {
      S.pending += 1;
      if (next.beat === b) q.push(next);
      else {
        if (!S.buckets.has(next.beat)) S.buckets.set(next.beat, []);
        S.buckets.get(next.beat).push(next);
      }
    };
    for (let i = 0; i < q.length; i++) {
      S.pending -= 1;
      const cur = q[i];
      // A state is kept only if it gets here with a shorter line (from the
      // same Anchor) than any earlier one at the same point in the cycle:
      // a later arrival with a line as long is no better. (Which nodes the
      // line passes could let a later step wind it back further; the planner
      // doesn't count on that.)
      const key = `${cur.id}|${b % (L.nodes[cur.id].era === 3 ? L.patternPeriod : S.period)}|${S.swift ? cur.paces % 2 : 0}|${cur.line[0] ?? ""}|${cur.cut ? 1 : 0}`;
      if ((S.seen.get(key) ?? Infinity) <= cur.line.length) continue;
      S.seen.set(key, cur.line.length);
      S.out.push(cur);
      // A treadle whose set isn't raised ends a route: stepping on it would
      // change the threads round it.
      if (cur.prev && unraised(L, st, cur.id)) continue;
      const cap = cur.line.length || L.nodes[cur.id].era === 3 ? spoolAt(S.spool, fray(L, st, b, cur.deep)) : 0;
      for (const e of exitsOf(L, st, cur.id)) {
        const { to, t } = e;
        if (!isWoven(L, st, to) || !canMove(L, st, e, cur.id, b - st.beat, true)) continue;
        if (st.run && inPattern(L, to) && !seenSet(L, st).has(to)) continue;
        if (t.kind === "snag" && !S.snags) continue;
        if (t.kind === "frayed" && usedOnPath(cur, t.pair) >= crossingsLeft(st, t)) continue;
        if (L.drifters.length && drifterBlocks(L, st, to, b).length) continue;
        const cost = stepCost(L, st, t, cur.id, cur.paces);
        const nb = b + cost.beats;
        if (nb > st.beat + HORIZON) continue;
        const ls = lineStep(L, cur, cur.id, to, cap);
        if (!ls) continue;
        const lc = cutLine(L, st, ls, nb);
        const deep = cur.deep + (deepStep(L, cur.id, to) ? cost.beats : 0);
        push({ id: to, beat: nb, paces: cost.paces, deep, line: lc.line, cut: lc.cut, prev: cur, via: e.threads.length > 1 ? e : t });
      }
      // Reel in: back to your line's Anchor, no Beats.
      if (cur.line.length > 1 && !cur.cut && cur.line.at(-1) === cur.id) {
        const to = cur.line[0];
        push({ id: to, beat: b, paces: cur.paces, deep: cur.deep, line: [to], cut: false, prev: cur, via: "reel" });
      }
      // Run a laid line: one Beat, Anchor to Anchor.
      if (isAnchor(L.nodes[cur.id]) && b + 1 <= st.beat + HORIZON) {
        for (const w of laidAt(L, st, cur.id)) {
          if (L.drifters.length && drifterBlocks(L, st, w.to, b).length) continue;
          const lc = cutLine(L, st, { line: [w.to], cut: false }, b + 1);
          push({ id: w.to, beat: b + 1, paces: cur.paces, deep: cur.deep + 1, line: lc.line, cut: lc.cut, prev: cur, via: "laid" });
        }
      }
    }
    return true;
  }
  return false;
}

// Walk states one by one, in order, growing the search as needed.
export function* walkIter(L, st, { snags = false } = {}) {
  const S = search(L, st, snags);
  for (let i = 0; ; i++) {
    while (i >= S.out.length) if (!grow(L, st, S)) return;
    yield S.out[i];
  }
}

// All of them.
export function walkStates(L, st, { snags = false } = {}) {
  const S = search(L, st, snags);
  while (grow(L, st, S));
  return S.out;
}

// Woven nodes the Needle can walk to now, each with its path (excluding the
// start), the quickest way.
export function walkable(L, st, opts = {}) {
  const paths = new Map();
  // Stop once every woven node is found.
  let left = Object.keys(L.nodes).filter((id) => isWoven(L, st, id)).length;
  for (const s of walkIter(L, st, opts)) {
    if (paths.has(s.id)) continue;
    paths.set(s.id, pathOf(s));
    if (--left <= 0) break;
  }
  return paths;
}

// The quickest walk to woven node `id`: { path, beats, paces, toll (Thread
// for Snags) }, or null. `opts.snags`: may cross Snags.
export function walkRoute(L, st, id, opts = {}) {
  let s = null;
  for (const x of walkIter(L, st, opts)) if (x.id === id) {
    s = x;
    break;
  }
  if (!s) return null;
  const path = pathOf(s);
  return { path, beats: s.beat - st.beat, paces: s.paces, deep: s.deep - (st.deep || 0), toll: tollOf(L, st, crossedOf(s)), state: s };
}

// Where you'd stand to weave or enter node `id`, the quickest way: the node
// you walk to that has an open way into it at the Beat you get there.
// `from`: only these neighbours count (a trial's approach). `drifters`:
// false to ignore them (to tell "closed" from "a Drifter is in the way").
// `snags`: may cross Snags. `spool`: false to ignore the Spool (to tell
// "closed" from "your line won't reach"). { from, path, beats, paces, deep,
// thread, toll (Thread for the Snags on the way, the last thread included),
// state (the walk state you'd step from) } or null.
export function approach(L, st, id, { from = null, drifters = true, snags = false, spool = true } = {}) {
  for (const s of walkIter(L, st, { snags })) {
    if (s.id === id || (from && !from.includes(s.id)) || (s.prev && unraised(L, st, s.id))) continue;
    const e = exitTo(L, st, s.id, id);
    const t = e?.t;
    if (!e || !canMove(L, st, e, s.id, s.beat - st.beat, true)) continue;
    if (t.kind === "snag" && !snags) continue;
    if (t.kind === "frayed" && usedOnPath(s, t.pair) >= crossingsLeft(st, t)) continue;
    if (drifters && drifterBlocks(L, st, id, s.beat).length) continue;
    if (spool && !lineStep(L, s, s.id, id, spoolLength(L, st, fray(L, st, s.beat, s.deep)))) continue;
    const path = pathOf(s);
    const toll = tollOf(L, st, [...crossedOf(s), ...e.threads]);
    return { from: s.id, path, beats: s.beat - st.beat, paces: s.paces, deep: s.deep - (st.deep || 0), thread: t, move: e, toll, state: s };
  }
  return null;
}

// One more step, from walk state `s` onto node `id`, taking a Beat (none
// through a stitch): the Beat, Pattern Beats and line you'd have after it.
function stepOnto(L, st, s, id) {
  const beats = L.between(s.id, id)?.kind === "stitch" ? 0 : 1;
  const beat = s.beat + beats;
  const deep = s.deep + (deepStep(L, s.id, id) ? beats : 0);
  const cap = spoolLength(L, st, fray(L, st, s.beat, s.deep));
  const ls = lineStep(L, s, s.id, id, cap) ?? { line: [id], cut: !isAnchor(L.nodes[id]) };
  const lc = cutLine(L, st, ls, beat);
  return { beat, deep, line: lc.line, cut: lc.cut };
}
const here = (st) => ({ id: st.at, beat: st.beat, deep: st.deep || 0, line: st.line || [], cut: Boolean(st.cut) });

// Whether `id` is next to anything woven (open or not): the edge of your weave.
export function onFrontier(L, st, id) {
  if (isWoven(L, st, id)) return false;
  return exitsOf(L, st, id).some(
    (e) => isWoven(L, st, e.to) && e.threads.every((t) => (t.kind !== "exit" && t.kind !== "stair") || threadOpen(L, st, t)),
  );
}

// The Knots between `id` and woven nodes, still tied.
export function knotsAt(L, st, id) {
  return L.at[id].filter((t) => t.kind === "knot" && !threadOpen(L, st, t) && isWoven(L, st, otherEnd(t, id)));
}

const chaptersMissing = (n, ctx) => (n.needs || []).filter((c) => !ctx.chapters?.has(c));

// Why `id` can't be reached now, for weaving or entering: "knot" (only a
// tied Knot leads in), "drifter" (a Drifter is in the way), "spool" (your
// line won't reach), "closed".
function reachBlocker(L, st, id, opts = {}) {
  if (approach(L, st, id, opts)) return null;
  if (approach(L, st, id, { ...opts, spool: false })) return "spool";
  if (approach(L, st, id, { ...opts, drifters: false })) return "drifter";
  if (approach(L, st, id, { ...opts, drifters: false, spool: false })) return "spool";
  const open = L.at[id].some((t) => t.kind !== "knot" && isWoven(L, st, otherEnd(t, id)) && threadOpen(L, st, t));
  if (!open && knotsAt(L, st, id).length) return "knot";
  return "closed";
}

// Why node `id` can't be woven now (null if it can). Trials are woven by
// clearing them: use trialBlocker for those. `opts.snags`: by a route that
// may cross Snags. The Gate of the Pattern needs reach seals.
export function weaveBlocker(L, st, id, ctx = {}, opts = {}) {
  const n = L.nodes[id];
  if (!n || n.kind === "trial" || n.kind === "hub") return "kind";
  if (isWoven(L, st, id)) return "woven";
  if (n.kind === "eddy" && !perks(L, st).grip) return "grip";
  if (!onFrontier(L, st, id)) return "far";
  if (n.kind === "gate" && seals(L, st).length < n.seals) return "seals";
  if (n.kind === "pattern" && seals(L, st, 2).length < n.seals) return "seals";
  const why = reachBlocker(L, st, id, { snags: opts.snags });
  if (why) return why;
  const way = approach(L, st, id, { snags: opts.snags });
  if (thread(L, st, ctx) < nodeCost(L, st, n) + way.toll) return "thread";
  return null;
}

// Weave `id`: walk to where you can reach it (Beats in the Weft), then one
// Beat to weave it. Weaving the Gate starts the Fray.
export function weave(L, st, id, ctx = {}, opts = {}) {
  const why = weaveBlocker(L, st, id, ctx, opts);
  if (why) throw new Error(`can't weave ${id}: ${why}`);
  const n = L.nodes[id];
  const way = approach(L, st, id, { snags: opts.snags });
  const f = follow(L, st, way.state, way.move);
  if (f.wrong) return { ...crossed(L, arriveAt(L, st, f.s, f.nodes), f.nodes), wrong: f.wrong };
  const step = stepOnto(L, st, way.state, id);
  const worn = wear(L, st, [...crossedOf(way.state), ...way.move.threads]);
  const next = {
    ...worn,
    ...step,
    at: id,
    paces: way.paces,
    spent: worn.spent + nodeCost(L, st, n),
    woven: { ...st.woven, [id]: true },
  };
  if (n.kind === "gate" && n.era === 1) next.gateBeat = step.beat;
  const passed = [...f.nodes, ...passedOn(way.move, way.from), id];
  return crossed(L, reachHeart(L, press(L, look(L, next, passed), id)), passed);
}

// Follow a planned route to walk state `s` (then `last`, a move from it),
// as far as the threads really are open. Routes are planned on your map,
// and a set thread that changed out of sight stops you at its near end.
// { s (the walk state you stop at), nodes (passed on the way), wrong (the
// thread that stopped you, or null) }.
function follow(L, st, s, last = null) {
  const chain = [];
  for (let x = s; x; x = x.prev) chain.push(x);
  chain.reverse();
  const nodes = [];
  const bad = (threads) => threads.find((t) => isStale(st, t) && !threadOpen(L, st, t));
  for (let i = 0; i < chain.length; i++) {
    const via = chain[i].via;
    const threads = via && typeof via === "object" ? via.threads ?? [via] : [];
    const wrong = bad(threads);
    if (wrong) return { s: chain[i - 1], nodes, wrong: wrong.pair };
    if (via?.threads) nodes.push(...passedOn(via, chain[i - 1].id));
    nodes.push(chain[i].id);
  }
  const wrong = last ? bad(last.threads) : null;
  return { s, nodes, wrong: wrong ? wrong.pair : null };
}
// The state after walking to walk state `s`, having seen `nodes` on the way.
function arriveAt(L, st, s, nodes) {
  const next = { ...wear(L, st, crossedOf(s)), at: s.id, beat: s.beat, paces: s.paces, deep: s.deep, line: s.line, cut: s.cut };
  return look(L, next, nodes);
}

// The approach a trial is entered by from node `from` (a key of the trial
// node's approaches), or null for a trial without approaches.
export function approachFrom(L, id, from) {
  const ways = L.nodes[id]?.approaches;
  if (!ways) return null;
  for (const [k, list] of Object.entries(ways)) if (list.includes(from)) return k;
  return Object.keys(ways)[0];
}

// Why trial `id` can't be entered now (null if it can). `way`: a key of its
// approaches, to ask about entering from that side only. `opts.snags`: by a
// route that may cross Snags.
export function trialBlocker(L, st, id, ctx = {}, way = null, opts = {}) {
  const n = L.nodes[id];
  if (n?.kind !== "trial") return "kind";
  if (st.run) return "crossing";
  if (chaptersMissing(n, ctx).length) return "chapters";
  if (n.era >= 2 && !gateWoven(L, st)) return "far";
  const from = way ? n.approaches?.[way] ?? null : null;
  // Standing on a trial you've cleared: play it again from here (a trial
  // with approaches is entered from a side).
  if (st.at === id && isWoven(L, st, id) && !from) return null;
  if (!isWoven(L, st, id) && !onFrontier(L, st, id)) return "far";
  const why = reachBlocker(L, st, id, { from, snags: opts.snags });
  if (why) return why;
  if (thread(L, st, ctx) < approach(L, st, id, { from, snags: opts.snags }).toll) return "thread";
  return null;
}
export const missingChapters = (L, id, ctx) => chaptersMissing(L.nodes[id], ctx);

// Walk to where trial `id` is entered from (by approach `way`, if given),
// paying the Beats (and any Snags: the last thread's toll is paid on the
// win). The trial itself is played on its own screen.
export function goToTrial(L, st, id, way = null, opts = {}) {
  const n = L.nodes[id];
  const from = way ? n.approaches?.[way] ?? null : null;
  if (st.at === id && isWoven(L, st, id) && !from) return st;
  const r = approach(L, st, id, { from, snags: opts.snags });
  if (!r) throw new Error(`can't reach ${id}`);
  const f = follow(L, st, r.state, r.move);
  const next = arriveAt(L, st, f.s, f.nodes);
  return f.wrong ? { ...next, wrong: f.wrong } : next;
}

// What a trial entered now would be: its approach (from where the Needle
// stands) and the Fray it would be played at.
export function trialTerms(L, st, id) {
  const n = L.nodes[id];
  return { approach: st.at === id ? null : approachFrom(L, id, st.at), fray: n?.era >= 2 ? fray(L, st) : 0 };
}

// A trial won: { relic, steps, exit, par (within par for the charm used),
// pure (within the plain par, with no charm) }. The Needle ends on the trial
// and the Beat advances.
export function recordTrial(L, st, id, result) {
  const n = L.nodes[id];
  if (n?.kind !== "trial") throw new Error(`${id} is not a trial`);
  const old = st.trials[id] || {};
  const exits = { ...(old.exits || {}) };
  if (result.exit && (n.exits || []).includes(result.exit)) exits[result.exit] = true;
  const rec = {
    done: true,
    relic: Boolean(old.relic || result.relic),
    par: Boolean(old.par || result.par),
    pure: Boolean(old.pure || result.pure),
    best: Math.min(old.best ?? 9999, result.steps ?? 9999),
    exits,
  };
  // The thread into the trial is crossed now: a frayed one wears.
  const into = st.at !== id ? exitTo(L, st, st.at, id)?.threads ?? [L.between(st.at, id)].filter(Boolean) : [];
  const after = wear(L, st, into);
  const step = st.at !== id
    ? stepOnto(L, st, here(st), id)
    : { beat: st.beat + 1, deep: (st.deep || 0) + (n.era === 3 ? 1 : 0), line: st.line || [], cut: Boolean(st.cut) };
  // Clearing The Whole Cloth the first time records how much you'd seen.
  const end = n.heart && !old.done ? { seenAtEnd: seenSet(L, st).size } : {};
  return look(L, { ...after, ...step, ...end, at: id, trials: { ...st.trials, [id]: rec } });
}

// ---------- Moving ----------

// Walk to woven node `to`, the quickest way. `opts.snags`: may cross Snags,
// if `ctx` shows the Thread for them.
export function walk(L, st, to, ctx = {}, opts = {}) {
  const r = walkRoute(L, st, to, opts);
  if (!r || to === st.at) throw new Error(`can't walk to ${to}`);
  if (r.toll > thread(L, st, ctx)) throw new Error(`can't pay the Snags to ${to}`);
  const f = follow(L, st, r.state);
  const next = crossed(L, arriveAt(L, st, f.s, f.nodes), f.nodes);
  return f.wrong ? { ...next, wrong: f.wrong } : press(L, next, to);
}

// Why you can't take one step from where you stand to neighbour `to` now
// (null if you can): the step pad's single move. Onto a node not yet woven,
// the step weaves it (its cost in Thread, one Beat). Trials are entered from
// their sheet ("trial"). "far" (not a neighbour), "knot", "closed" (the
// thread isn't open this way now), "snag", "drifter", "spool", "seals",
// "thread".
export function stepBlocker(L, st, to, ctx = {}) {
  const n = L.nodes[to];
  const e = n && to !== st.at ? exitTo(L, st, st.at, to) : null;
  if (!e) return n?.kind === "eddy" && L.between(st.at, to) ? "grip" : "far";
  if (n.kind === "trial") return "trial";
  if (n.kind === "hub") return "kind";
  if (e.threads.some((t) => t.kind === "knot" && !threadOpen(L, st, t))) return "knot";
  if (!canMove(L, st, e, st.at)) return "closed";
  if (e.threads.some((t) => t.kind === "snag")) return "snag";
  if (L.drifters.length && drifterBlocks(L, st, to).length) return "drifter";
  if (!lineStep(L, here(st), st.at, to, spoolLength(L, st))) return "spool";
  if (isWoven(L, st, to)) return null;
  if (n.kind === "gate" && seals(L, st).length < n.seals) return "seals";
  if (n.kind === "pattern" && seals(L, st, 2).length < n.seals) return "seals";
  if (thread(L, st, ctx) < nodeCost(L, st, n)) return "thread";
  return null;
}

// Take that step: along the thread to `to`, weaving it if it isn't yet.
export function step(L, st, to, ctx = {}) {
  const why = stepBlocker(L, st, to, ctx);
  if (why) throw new Error(`can't step to ${to}: ${why}`);
  const n = L.nodes[to];
  const e = exitTo(L, st, st.at, to);
  const worn = wear(L, st, e.threads);
  const seen = [...passedOn(e, st.at), to];
  if (!isWoven(L, st, to)) {
    const s = stepOnto(L, st, here(st), to);
    const next = { ...worn, ...s, at: to, spent: worn.spent + nodeCost(L, st, n), woven: { ...st.woven, [to]: true } };
    if (n.kind === "gate" && n.era === 1) next.gateBeat = s.beat;
    return crossed(L, reachHeart(L, press(L, look(L, next, seen), to)), seen);
  }
  const cost = stepCost(L, st, e.t, st.at, st.paces || 0);
  const beat = st.beat + cost.beats;
  const deep = (st.deep || 0) + (deepStep(L, st.at, to) ? cost.beats : 0);
  const lc = cutLine(L, st, lineStep(L, here(st), st.at, to, spoolLength(L, st)), beat);
  return crossed(L, press(L, look(L, { ...worn, at: to, beat, paces: cost.paces, deep, line: lc.line, cut: lc.cut }, seen), to), seen);
}

// Thread to hold. In the Pattern waiting is free anywhere: the Beat is the
// cost (there is no recall there, so you must never be stuck waiting for a
// tide or a Drifter).
export const holdCost = (L, st) =>
  inPattern(L, st.at) ? 0 : (ownedRoots(L, st).has("stillness") ? 0 : 1) + (st.doctrine === "swift" ? 1 : 0);

// Why you can't hold (pass one Beat) here, or null. You hold at a waystone
// or the Gate of the Pattern (anywhere with Wayfarer), and anywhere in the
// Pattern.
export function holdBlocker(L, st, ctx = {}) {
  const kind = L.nodes[st.at].kind;
  if (!inPattern(L, st.at) && kind !== "waystone" && kind !== "pattern" && !ownedRoots(L, st).has("wayfarer")) return "place";
  if (thread(L, st, ctx) < holdCost(L, st)) return "thread";
  return null;
}

// One Beat passes where you stand (the Unpicker may cut your line).
function passBeat(L, st) {
  const beat = st.beat + 1;
  const deep = (st.deep || 0) + (inPattern(L, st.at) ? 1 : 0);
  const lc = cutLine(L, st, { line: st.line || [], cut: Boolean(st.cut) }, beat);
  return { ...st, beat, deep, line: lc.line, cut: lc.cut };
}

export function hold(L, st, ctx = {}) {
  const why = holdBlocker(L, st, ctx);
  if (why) throw new Error(`can't hold: ${why}`);
  return { ...passBeat(L, st), spent: st.spent + holdCost(L, st) };
}

// Waystones you can travel between: woven waystones, the Gate of the
// Pattern once woven (no further: past it there is no travel), and the
// Heart once The Whole Cloth is cleared.
export const isStone = (n) => n.kind === "waystone" || n.kind === "pattern" || Boolean(n.heart);
export const waystones = (L, st) => Object.values(L.nodes).filter((n) => isStone(n) && isWoven(L, st, n.id)).map((n) => n.id);

// From one woven waystone to another, free. In the Pattern your line starts
// again where you land.
export function travel(L, st, to) {
  if (st.run || !isStone(L.nodes[st.at]) || !isWoven(L, st, st.at) || !waystones(L, st).includes(to) || to === st.at) {
    throw new Error(`can't travel to ${to}`);
  }
  if (inPattern(L, to)) return { ...st, at: to, line: [to], cut: !isAnchor(L.nodes[to]) };
  return { ...st, at: to, line: [], cut: false };
}

// Back to the hub, free, from anywhere but the Pattern (there, your line and
// its Anchors are the way back).
export const recallBlocker = (L, st) => (inPattern(L, st.at) ? "pattern" : null);
export const recall = (st) => ({ ...st, at: "hub", line: [], cut: false, ...(st.run ? { run: null, laid: st.run.laid } : {}) });

// ---------- The Spool ----------

// Why you can't reel in now (null if you can): your line must run back to
// an Anchor, uncut, from where you stand.
export function reelBlocker(L, st) {
  const line = st.line || [];
  if (line.length < 2 || line.at(-1) !== st.at) return "short";
  if (st.cut) return "cut";
  return null;
}
// Back along your line to its Anchor, for no Beats.
export function reelIn(L, st) {
  const why = reelBlocker(L, st);
  if (why) throw new Error(`can't reel in: ${why}`);
  return crossed(L, look(L, { ...st, at: st.line[0], line: [st.line[0]], cut: false }), [st.line[0]]);
}

// Why you can't tie your line off here (null if you can): stand on an
// Anchor that isn't the one your line starts from, the line uncut.
export function tieBlocker(L, st) {
  if (st.run) return "crossing";
  const line = st.line || [];
  if (!isAnchor(L.nodes[st.at])) return "place";
  if (line.length < 2 || line.at(-1) !== st.at) return "short";
  if (st.cut) return "cut";
  return null;
}
// Tie it off: your line becomes a laid line between its two Anchors (it
// replaces any laid line between them), and a new line starts here.
export function tieOff(L, st) {
  const why = tieBlocker(L, st);
  if (why) throw new Error(`can't tie off: ${why}`);
  return remap(L, st, { ...st, laid: { ...st.laid, [pairKey(st.line[0], st.at)]: [...st.line] }, line: [st.at], cut: false });
}
// Cut a laid line, standing at either of its Anchors. Free.
export function cutLaid(L, st, pair) {
  const path = st.laid?.[pair];
  if (!path || (path[0] !== st.at && path.at(-1) !== st.at)) throw new Error(`can't cut ${pair}`);
  const laid = { ...st.laid };
  delete laid[pair];
  return remap(L, st, { ...st, laid });
}

// ---------- The Crossing ----------

// The fewest Beats from where you stand into the Heart, knowing the whole
// map: the Crossing's par. Unlike the walk planner it may hold (free in the
// Pattern), step onto a treadle (or work one with the Heddle-hook) and go on
// with the new set raised, and it uses no laid lines. It walks only woven
// nodes. A state is kept only if it reaches its node, at that point in the
// cycle, with those treadles, from the same Anchor, on a shorter line than
// any earlier arrival (as the planner does), so what it finds is always a
// real route but could, rarely, miss a shorter one that winds its line back
// onto itself. { beats, moves } (each move: { step: id } | { walk: id }, a
// cleared trial next to you | { hold: true } | { reel: true } | { hook: id }),
// or null.
const CROSSING_HORIZON = 400;
const isHeartNode = (L, id) => L.nodes[id]?.region === "heart";
export function crossingRoute(L, st) {
  const base = { ...st, laid: {}, memo: {} };
  const regions = Object.keys(L.sets);
  const trKey = (tr) => regions.map((r) => tr[r] ?? "").join(",");
  const variants = new Map();
  const variant = (tr) => {
    const k = trKey(tr);
    if (!variants.has(k)) variants.set(k, { ...base, treadles: tr });
    return variants.get(k);
  };
  const treadles0 = Object.fromEntries(regions.map((r) => [r, raisedSet(L, base, r)]));
  // A treadle you arrive on (or work) raises its set.
  const pressed = (tr, id) => {
    const n = L.nodes[id];
    return n.kind === "treadle" && tr[n.region] !== n.treadle ? { ...tr, [n.region]: n.treadle } : tr;
  };
  let period = L.basePeriod;
  for (const d of L.drifters) if (drifterActive(base, d)) period = lcm(period, d.route.length);
  const swift = base.doctrine === "swift";
  const spool = spoolBase(L, base);
  const hookOn = perks(L, base).hook;
  const relief = frayRelief(L, base);
  const first = { id: st.at, beat: st.beat, paces: st.paces || 0, deep: st.deep || 0, line: st.line || [], cut: Boolean(st.cut), tr: treadles0, prev: null, move: null };
  const buckets = new Map([[st.beat, [first]]]);
  const seen = new Map();
  for (let b = st.beat; b <= st.beat + CROSSING_HORIZON; b++) {
    const q = buckets.get(b);
    if (!q) continue;
    buckets.delete(b);
    const push = (next) => {
      if (next.beat === b) q.push(next);
      else {
        if (!buckets.has(next.beat)) buckets.set(next.beat, []);
        buckets.get(next.beat).push(next);
      }
    };
    for (let i = 0; i < q.length; i++) {
      const cur = q[i];
      if (isHeartNode(L, cur.id)) {
        const moves = [];
        for (let x = cur; x.prev; x = x.prev) moves.push(x.move);
        return { beats: cur.beat - st.beat, moves: moves.reverse() };
      }
      const phase = b % (L.nodes[cur.id].era === 3 ? L.patternPeriod : period);
      const key = `${cur.id}|${phase}|${swift ? cur.paces % 2 : 0}|${cur.line[0] ?? ""}|${cur.cut ? 1 : 0}|${trKey(cur.tr)}`;
      if ((seen.get(key) ?? Infinity) <= cur.line.length) continue;
      seen.set(key, cur.line.length);
      const V = variant(cur.tr);
      const extra = b - st.beat;
      const cap = spoolAt(spool, frayWith(base, relief, b, cur.deep));
      for (const e of exitsOf(L, V, cur.id)) {
        const { to, t } = e;
        const n = L.nodes[to];
        // A cleared trial is walked through, not played ("Walk here").
        if (n.kind === "hub" || !isWoven(L, V, to)) continue;
        if (!canMove(L, V, e, cur.id, extra)) continue;
        if (e.threads.some((x) => x.kind === "snag")) continue;
        if (t.kind === "frayed" && usedOnPath(cur, t.pair) >= crossingsLeft(V, t)) continue;
        if (L.drifters.length && drifterBlocks(L, V, to, b).length) continue;
        const ls = lineStep(L, cur, cur.id, to, cap);
        if (!ls) continue;
        const cost = stepCost(L, V, t, cur.id, cur.paces);
        const nb = b + cost.beats;
        const lc = cutLine(L, V, ls, nb);
        const deep = cur.deep + (deepStep(L, cur.id, to) ? cost.beats : 0);
        push({ id: to, beat: nb, paces: cost.paces, deep, line: lc.line, cut: lc.cut, tr: pressed(cur.tr, to), prev: cur, move: n.kind === "trial" ? { walk: to } : { step: to } });
      }
      // Hold: one Beat passes (the Unpicker may cut your line).
      if (inPattern(L, cur.id) || L.nodes[cur.id].kind === "pattern") {
        const lc = cutLine(L, V, { line: cur.line, cut: cur.cut }, b + 1);
        const deep = cur.deep + (inPattern(L, cur.id) ? 1 : 0);
        push({ ...cur, beat: b + 1, deep, line: lc.line, cut: lc.cut, prev: cur, move: { hold: true } });
      }
      // Reel in: back to your line's Anchor, no Beats.
      if (cur.line.length > 1 && !cur.cut && cur.line.at(-1) === cur.id) {
        const to = cur.line[0];
        push({ ...cur, id: to, line: [to], cut: false, prev: cur, move: { reel: true } });
      }
      // The Heddle-hook: work a treadle next to you, one Beat.
      if (hookOn) {
        for (const t of L.at[cur.id]) {
          const id = otherEnd(t, cur.id);
          const n = L.nodes[id];
          if (n.kind !== "treadle" || !isWoven(L, V, id) || cur.tr[n.region] === n.treadle) continue;
          const lc = cutLine(L, V, { line: cur.line, cut: cur.cut }, b + 1);
          const deep = cur.deep + (inPattern(L, cur.id) ? 1 : 0);
          push({ ...cur, beat: b + 1, deep, line: lc.line, cut: lc.cut, tr: pressed(cur.tr, id), prev: cur, move: { hook: id } });
        }
      }
    }
  }
  return null;
}

// Why you can't begin the Crossing now (null if you can): The Whole Cloth
// must be won ("heart"), you stand at the Gate of the Pattern ("place"),
// and you aren't on one already ("running").
export function crossingBlocker(L, st) {
  if (!heartDone(L, st)) return "heart";
  if (st.run) return "running";
  if (st.at !== patternGateId(L)) return "place";
  return null;
}
// Begin it: the map goes dark but for the Gate, your laid lines are put
// by (they come back when the run ends), and the par is worked out from
// here and now.
export function beginCrossing(L, st) {
  const why = crossingBlocker(L, st);
  if (why) throw new Error(`can't begin the Crossing: ${why}`);
  const gate = patternGateId(L);
  const next = { ...st, line: [gate], cut: false, laid: {}, memo: {} };
  const route = crossingRoute(L, next);
  return { ...next, run: { start: st.beat, par: route ? route.beats : null, laid: { ...(st.laid || {}) }, seen: { [gate]: true } } };
}
// Beats so far on this run, and its par: { beats, par }, or null.
export const crossingNow = (st) => (st.run ? { beats: st.beat - st.run.start, par: st.run.par } : null);
// Give it up: the map and your laid lines come back, and you stay where you
// are.
export function abandonCrossing(L, st) {
  if (!st.run) throw new Error("not on the Crossing");
  return { ...st, run: null, laid: st.run.laid, memo: {} };
}
// After any move on a run: what you passed is seen; arriving in the Heart
// ends it (your best is kept, with its par); leaving the Pattern gives it
// up.
function crossed(L, st, passed) {
  if (!st.run) return st;
  const at = st.at;
  if (!inPattern(L, at) && L.nodes[at].kind !== "pattern") return abandonCrossing(L, st);
  const seen = { ...st.run.seen };
  for (const id of [...passed, at]) if (inPattern(L, id) || L.nodes[id].kind === "pattern") seen[id] = true;
  if (!isHeartNode(L, at)) return { ...st, run: { ...st.run, seen } };
  const beats = st.beat - st.run.start;
  const old = st.crossBest;
  const best = !old || beats < old.beats ? { beats, par: st.run.par } : old;
  return { ...st, run: null, laid: st.run.laid, memo: {}, crossBest: best };
}

// ---------- Knots, Doctrines and Drifters ----------

// Why the Knot between `a` and `b` can't be untied now (null if it can).
// You untie it standing at either end, with a Key (a Heart Knot: with a
// Pattern Warden's seal); it takes no Beat.
export function untieBlocker(L, st, a, b) {
  const t = L.between(a, b);
  if (t?.kind !== "knot") return "kind";
  if (threadOpen(L, st, t)) return "untied";
  if (st.at !== a && st.at !== b) return "far";
  if (t.heart ? heartSeals(L, st) < 1 : keys(L, st) < 1) return t.heart ? "seals" : "keys";
  return null;
}

export function untie(L, st, a, b) {
  const why = untieBlocker(L, st, a, b);
  if (why) throw new Error(`can't untie ${a}-${b}: ${why}`);
  return { ...st, untied: { ...st.untied, [pairKey(a, b)]: true } };
}

// Why you can't take Doctrine `key` now (null if you can). The first is
// free once the Gate is woven; changing it later costs Thread, at the
// Doctrine node or the Gate of the Pattern. The Searching Hand opens with
// the Gate of the Pattern.
export function doctrineBlocker(L, st, key, ctx = {}) {
  if (!DOCTRINES[key]) return "kind";
  if (st.run) return "crossing";
  if (!gateWoven(L, st)) return "gate";
  if (DOCTRINES[key].pattern && !patternOpen(L, st)) return "pattern";
  if (st.doctrine === key) return "same";
  if (!st.doctrine) return null;
  const here = L.nodes[st.at]?.kind;
  if (here !== "doctrine" && here !== "pattern") return "place";
  if (thread(L, st, ctx) < DOCTRINE_CHANGE) return "thread";
  return null;
}
export const doctrineCost = (st) => (st.doctrine ? DOCTRINE_CHANGE : 0);

export function chooseDoctrine(L, st, key, ctx = {}) {
  const why = doctrineBlocker(L, st, key, ctx);
  if (why) throw new Error(`can't take ${key}: ${why}`);
  const next = { ...st, doctrine: key, spent: st.spent + doctrineCost(st) };
  // The Beats so far keep the pace they passed at.
  if (st.gateBeat !== null && st.gateBeat !== undefined) {
    next.frayBank = { beat: st.beat, deep: st.deep || 0, units: frayUnits(st, st.beat, st.deep || 0) };
  }
  // Giving up the Searching Hand: what you saw with it stays on your map.
  if (st.doctrine === "searching") {
    const searched = { ...st.searched };
    for (const n of Object.values(L.nodes)) if ((n.era === 3 || n.kind === "pattern") && isWoven(L, st, n.id)) searched[n.id] = true;
    next.searched = searched;
  }
  return next;
}

// Why you can't challenge Drifter `id` to a skirmish now (null if you can):
// stand on its node or next to it, along an open thread.
export function skirmishBlocker(L, st, id) {
  const d = L.drifters.find((x) => x.id === id);
  if (!d) return "kind";
  if (st.run) return "crossing";
  if (!drifterActive(st, d)) return "gone";
  const where = drifterAt(d, st.beat);
  if (where === st.at) return null;
  const t = L.between(st.at, where);
  if (!t || !canCross(L, st, t, st.at)) return "far";
  return null;
}

// A skirmish won: the Drifter is gone for good (worth DRIFTER_THREAD), and
// the Beat advances.
export function recordSkirmish(L, st, id) {
  if (!L.drifters.some((d) => d.id === id)) throw new Error(`${id} is not a drifter`);
  const gone = { ...st, drifters: { ...st.drifters, [id]: true } };
  return passBeat(L, gone);
}

// ---------- Saved state ----------

const count = (v) => (Number.isInteger(v) && v >= 0 && v < 1e6 ? v : null);

export function sanitizeLoom(L, raw) {
  const input = raw && typeof raw === "object" ? raw : {};
  const st = createLoom();
  st.beat = count(input.beat) ?? 0;
  st.spent = count(input.spent) ?? 0;
  st.paces = count(input.paces) ?? 0;
  const woven = input.woven && typeof input.woven === "object" ? input.woven : {};
  for (const [id, v] of Object.entries(woven)) {
    const n = L.nodes[id];
    if (v === true && n && n.kind !== "trial" && n.kind !== "hub") st.woven[id] = true;
  }
  const trials = input.trials && typeof input.trials === "object" ? input.trials : {};
  for (const [id, r] of Object.entries(trials)) {
    const n = L.nodes[id];
    if (n?.kind !== "trial" || !r || r.done !== true) continue;
    const exits = {};
    for (const x of n.exits || []) if (r.exits?.[x] === true) exits[x] = true;
    const best = Number.isInteger(r.best) && r.best >= 0 && r.best < 10000 ? r.best : 9999;
    st.trials[id] = { done: true, relic: r.relic === true, par: r.par === true, pure: r.pure === true, best, exits };
  }
  // Era II. An era I save (0.7.0) may have the Gate woven already: its Fray
  // starts counting from now.
  if (gateWoven(L, st)) {
    const g = count(input.gateBeat);
    st.gateBeat = g !== null && g <= st.beat ? g : st.beat;
    if (typeof input.doctrine === "string" && DOCTRINES[input.doctrine]) st.doctrine = input.doctrine;
  }
  const untied = input.untied && typeof input.untied === "object" ? input.untied : {};
  for (const [pair, v] of Object.entries(untied)) {
    if (v === true && L.threads.some((t) => t.kind === "knot" && t.pair === pair)) st.untied[pair] = true;
  }
  const drifters = input.drifters && typeof input.drifters === "object" ? input.drifters : {};
  for (const d of L.drifters) if (drifters[d.id] === true) st.drifters[d.id] = true;
  const worn = input.worn && typeof input.worn === "object" ? input.worn : {};
  for (const [pair, v] of Object.entries(worn)) {
    if (Number.isInteger(v) && v >= 1 && v <= FRAY_HOLDS && L.threads.some((t) => t.kind === "frayed" && t.pair === pair)) st.worn[pair] = v;
  }
  // Nothing woven in the Weft is reachable without the Gate, nor in the
  // Pattern without the Gate of the Pattern.
  if (st.gateBeat === null) {
    for (const id of Object.keys(st.woven)) if (L.nodes[id].era >= 2) delete st.woven[id];
    for (const id of Object.keys(st.trials)) if (L.nodes[id].era >= 2) delete st.trials[id];
    st.untied = {};
    st.drifters = {};
    st.worn = {};
  }
  if (!patternOpen(L, st)) {
    for (const id of Object.keys(st.woven)) if (L.nodes[id].era === 3) delete st.woven[id];
    for (const id of Object.keys(st.trials)) if (L.nodes[id].era === 3) delete st.trials[id];
  }
  // Era III (0.10.0): an older save has none of this, and starts with none.
  const deep = count(input.deep);
  st.deep = deep !== null && deep <= st.beat ? deep : 0;
  st.laid = cleanLaid(L, st, input.laid);
  // 1.2.0 (older saves: none): the Fray banked at a change of Doctrine, and
  // Springs drawn on again.
  const bank = input.frayBank && typeof input.frayBank === "object" ? input.frayBank : null;
  if (bank && st.gateBeat !== null && st.doctrine) {
    const [b, d, u] = [count(bank.beat), count(bank.deep), count(bank.units)];
    if (b !== null && d !== null && u !== null && b >= st.gateBeat && b <= st.beat && d <= st.deep && d <= b) st.frayBank = { beat: b, deep: d, units: u };
  }
  const drawn = input.drawn && typeof input.drawn === "object" ? input.drawn : {};
  for (const [id, v] of Object.entries(drawn)) if (v === true && L.nodes[id]?.kind === "spring" && isWoven(L, st, id)) st.drawn[id] = true;
  // 0.11.0: treadles and the map as last seen (older saves: every region's
  // first set raised, and a true map).
  const treadles = input.treadles && typeof input.treadles === "object" ? input.treadles : {};
  for (const [region, set] of Object.entries(treadles)) if (L.sets[region]?.includes(set)) st.treadles[region] = set;
  const memo = input.memo && typeof input.memo === "object" ? input.memo : {};
  if (!perks(L, st).heddles) {
    for (const [pair, v] of Object.entries(memo)) {
      const t = L.threads.find((x) => x.kind === "set" && x.pair === pair);
      if (t && typeof v === "boolean" && v !== threadOpen(L, st, t)) st.memo[pair] = v;
    }
  }
  // 1.0.0 (older saves have none): nodes seen round with the Searching
  // Hand, and the era's records.
  const searched = input.searched && typeof input.searched === "object" ? input.searched : {};
  for (const [id, v] of Object.entries(searched)) {
    const n = L.nodes[id];
    if (v === true && n && (n.era === 3 || n.kind === "pattern") && isWoven(L, st, id)) st.searched[id] = true;
  }
  const crossing = count(input.crossing);
  if (crossing !== null && crossing <= st.deep && Object.values(L.nodes).some((n) => n.region === "heart" && isWoven(L, st, n.id))) st.crossing = crossing;
  const seenAtEnd = count(input.seenAtEnd);
  if (seenAtEnd !== null && heartDone(L, st) && seenAtEnd <= Object.values(L.nodes).filter((n) => n.era === 3).length) st.seenAtEnd = seenAtEnd;
  st.at = typeof input.at === "string" && isWoven(L, st, input.at) ? input.at : "hub";
  // 1.1.0: the Crossing. A run is kept only with The Whole Cloth won and
  // you in the Pattern (or at its Gate); its laid lines are never lost: if
  // the run goes, they come back.
  const run = input.run && typeof input.run === "object" ? input.run : null;
  const runLaid = run ? cleanLaid(L, st, run.laid) : {};
  const start = run ? count(run.start) : null;
  const par = run ? count(run.par) : null;
  if (run && heartDone(L, st) && start !== null && start <= st.beat && (inPattern(L, st.at) || L.nodes[st.at].kind === "pattern")) {
    const seen = { [patternGateId(L)]: true };
    const raw = run.seen && typeof run.seen === "object" ? run.seen : {};
    for (const [id, v] of Object.entries(raw)) {
      const n = L.nodes[id];
      if (v === true && n && (n.era === 3 || n.kind === "pattern") && isWoven(L, st, id)) seen[id] = true;
    }
    seen[st.at] = true;
    st.run = { start, par, laid: { ...runLaid, ...st.laid }, seen };
    st.laid = {};
  } else st.laid = { ...runLaid, ...st.laid };
  const cb = input.crossBest && typeof input.crossBest === "object" ? input.crossBest : null;
  if (cb && heartDone(L, st) && count(cb.beats) !== null) st.crossBest = { beats: count(cb.beats), par: count(cb.par) };
  // Your line must run to where you stand; if it can't, it starts here.
  const line = input.line;
  if (isLine(L, st, line) && line.at(-1) === st.at && (inPattern(L, line[0]) || isAnchor(L.nodes[line[0]]))) {
    st.line = [...line];
    st.cut = !isAnchor(L.nodes[line[0]]);
  } else if (inPattern(L, st.at)) {
    st.line = [st.at];
    st.cut = !isAnchor(L.nodes[st.at]);
  }
  return st;
}

// Whether `path` is a line through the Pattern: woven nodes (the Gate of
// the Pattern may end it), each next to the one before, none twice.
// Laid lines that still run between two Anchors along woven nodes.
function cleanLaid(L, st, raw) {
  const out = {};
  const laid = raw && typeof raw === "object" ? raw : {};
  for (const [pair, path] of Object.entries(laid)) {
    if (!isLine(L, st, path) || path.length < 2) continue;
    const [a, b] = [path[0], path.at(-1)];
    if (isAnchor(L.nodes[a]) && isAnchor(L.nodes[b]) && pair === pairKey(a, b)) out[pair] = [...path];
  }
  return out;
}
function isLine(L, st, path) {
  if (!Array.isArray(path) || path.length < 1 || path.length > 99 || new Set(path).size !== path.length) return false;
  for (let i = 0; i < path.length; i++) {
    const n = L.nodes[path[i]];
    if (typeof path[i] !== "string" || !n || !isWoven(L, st, n.id) || (n.era !== 3 && !isAnchor(n))) return false;
    if (i && !L.exits.grip[path[i - 1]].some((e) => e.to === path[i])) return false;
  }
  return true;
}
