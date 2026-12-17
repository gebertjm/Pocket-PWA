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
// Thread and Keys are earned, never stored as balances: trial stars (first
// time), a share of the tutorial stars, caches, vaults, beaten Drifters and
// the Tithe root, less what you've spent (Keys: relics, Ordeals and the
// Locksmith root, less the Knots you've untied). So a fixed save can always
// be re-checked.
import {
  TIDE, COSTS, WEFT_COSTS, CACHE_THREAD, VAULT_THREAD, ERA_ONE_SLOTS, STAIR_BEATS, FRAY_EVERY, FRAY_PATIENT,
  DOCTRINES, DOCTRINE_CHANGE, DRIFTER_THREAD, FRAY_HOLDS, MEND_THREAD, MOTIFS,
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
  // "stair" | "snag" | "frayed", trial, exit, shuttle, k, weft (a step along
  // it takes Beats) }.
  const threads = [];
  const seen = new Set();
  const add = (t) => {
    if (!nodes[t.a] || !nodes[t.b]) throw new Error(`loom: thread ${t.a}-${t.b} names a missing node`);
    const pair = pairKey(t.a, t.b);
    if (t.a === t.b || seen.has(pair)) throw new Error(`loom: thread ${t.a}-${t.b} repeats a pair`);
    seen.add(pair);
    t.weft = nodes[t.a].era === 2 || nodes[t.b].era === 2;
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
    m = token.match(/^(\w+)([->*^=~])(\w+)$/);
    if (!m) throw new Error(`loom: bad thread "${token}"`);
    const kind = { "-": "plain", ">": "tide", "*": "knot", "^": "stair", "=": "snag", "~": "frayed" }[m[2]];
    if (kind === "stair" && !(nodes[m[1]]?.kind === "trial" && nodes[m[1]].seal)) {
      throw new Error(`loom: stair ${token} must start at a Warden trial`);
    }
    add({ a: m[1], b: m[3], kind });
  }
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
  let period = 2 * TIDE;
  for (const n of Object.values(nodes)) if (n.kind === "shuttle") period = lcm(period, n.spokes.length);
  for (const d of drifters) period = lcm(period, d.route.length);
  return { nodes, threads, at, drifters, between, period };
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
export const ownedCharms = (L, st) => wovenOf(L, st, "charm").map((n) => n.charm);
export const ownedRoots = (L, st) => new Set(wovenOf(L, st, "root").map((n) => n.root));
// Seals held: era I's Warden seals (the default), or era II's reach seals.
export const seals = (L, st, era = 1) =>
  Object.values(L.nodes).filter((n) => n.seal && n.era === era && isWoven(L, st, n.id)).map((n) => n.seal);
// Charms you can bring into one trial: one in era I; two in the Weft, or
// one with the Thrifty Hand.
export const charmSlots = (L, st, era = 1) => (era === 2 ? (st?.doctrine === "thrifty" ? 1 : 2) : ERA_ONE_SLOTS);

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
export const gateWoven = (L, st) => Object.values(L.nodes).some((n) => n.kind === "gate" && n.era === 1 && isWoven(L, st, n.id));
export const doctrine = (st) => st.doctrine;

export function trialStars(rec) {
  if (!rec?.done) return 0;
  return 1 + (rec.relic ? 1 : 0) + (rec.par ? 1 : 0);
}

const cacheGives = (L, st, n) => {
  const base = n.kind === "vault" ? VAULT_THREAD : CACHE_THREAD;
  return base + (n.era === 2 && st.doctrine === "thrifty" ? 1 : 0);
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

// Keys: the first relic from each reach's Warden trial, each Ordeal cleared,
// and the Locksmith root; less the Knots untied.
export function keysEarned(L, st) {
  let n = 0;
  for (const node of Object.values(L.nodes)) {
    if (node.kind !== "trial" || node.era !== 2) continue;
    const rec = st.trials[node.id];
    if (node.seal && rec?.relic) n += 1;
    if (node.ordeal && rec?.done) n += 1;
  }
  if (ownedRoots(L, st).has("locksmith")) n += 1;
  return n;
}
export const keys = (L, st) => Math.max(0, keysEarned(L, st) - Object.keys(st.untied || {}).length);

export function nodeCost(L, st, n) {
  const base = n.era === 2 ? WEFT_COSTS[n.kind] ?? COSTS[n.kind] ?? 0 : COSTS[n.kind] ?? 0;
  if (base > 1 && ownedRoots(L, st).has("thrift")) return base - 1;
  return base;
}

// ---------- The Fray ----------

const frayEvery = (st) => (st.doctrine === "patient" ? FRAY_PATIENT : FRAY_EVERY);

// What lowers the Fray: each Spring woven (2 with the Mender root) and each
// Ordeal cleared.
export function frayRelief(L, st) {
  let n = 0;
  const spring = ownedRoots(L, st).has("mender") ? 2 : 1;
  for (const node of Object.values(L.nodes)) {
    if (node.kind === "spring" && isWoven(L, st, node.id)) n += spring;
    if (node.kind === "trial" && node.ordeal && st.trials[node.id]?.done) n += 1;
  }
  return n;
}

// The Fray at a Beat (now by default): 0 before the Gate, then one level for
// every FRAY_EVERY Beats since, less relief, from 0 to FRAY_MAX.
export function fray(L, st, beat = st.beat) {
  if (st.gateBeat === null || st.gateBeat === undefined) return 0;
  const raw = Math.floor(Math.max(0, beat - st.gateBeat) / frayEvery(st)) - frayRelief(L, st);
  return Math.max(0, Math.min(FRAY_MAX, raw));
}

// Beats until the Fray next rises, or null if it can't rise any more (or
// hasn't started).
export function frayRisesIn(L, st) {
  if (st.gateBeat === null || st.gateBeat === undefined || fray(L, st) >= FRAY_MAX) return null;
  const per = frayEvery(st);
  const now = fray(L, st);
  for (let k = 1; k <= per; k++) if (fray(L, st, st.beat + k) > now) return k;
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

// Whether you can go along `t` starting from node `from` now.
export function canCross(L, st, t, from, extra = 0) {
  if (!threadOpen(L, st, t, extra)) return false;
  if (t.kind !== "tide") return true;
  const out = tideOut(st.beat + extra);
  return out ? t.a === from : t.b === from;
}

export function stepsFrom(L, st, id) {
  const out = [];
  for (const t of L.at[id]) {
    if (canCross(L, st, t, id)) out.push(otherEnd(t, id));
  }
  return out;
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

// ---------- Routes ----------

// What one step along `t` from `from` costs: { beats, paces }. A Snag
// costs Thread instead (see snagToll).
function stepCost(L, st, t, from, paces) {
  if (t.kind === "stair") return { beats: STAIR_BEATS, paces };
  if (!t.weft || t.kind === "snag") return { beats: 0, paces };
  if (t.kind === "tide" && ownedRoots(L, st).has("stride")) return { beats: 0, paces };
  if (st.doctrine === "swift") return { beats: (paces + 1) % 2 === 0 ? 1 : 0, paces: paces + 1 };
  return { beats: 1, paces: paces + 1 };
}

// The nodes walked to reach a walk state (excluding the start).
export function pathOf(s) {
  const out = [];
  for (let x = s; x.prev; x = x.prev) out.push(x.id);
  return out.reverse();
}

// Every way the Needle can walk now along open threads between woven nodes,
// as states { id, beat, paces, prev } in order of arrival (earliest Beat
// first, then fewest steps). Walking in era I is free; in the Weft each step
// takes a Beat, so tides, shuttles and Drifters move as you go. A state that
// repeats an earlier one a whole `period` later is never better, so the
// search ends. Cached per state object (states are never changed in place).
// `snags`: whether routes may cross Snags (paying Thread); off by default,
// so the free way is the default and paying is a choice.
const walkCache = new WeakMap();
// How many times the path to walk state `s` crossed the thread `pair`.
function usedOnPath(s, pair) {
  let n = 0;
  for (let x = s; x.prev; x = x.prev) if (pairKey(x.prev.id, x.id) === pair) n += 1;
  return n;
}
export function walkStates(L, st, { snags = false } = {}) {
  let byState = walkCache.get(L);
  if (!byState) walkCache.set(L, (byState = new WeakMap()));
  let cached = byState.get(st);
  if (!cached) byState.set(st, (cached = {}));
  const which = snags ? "snags" : "free";
  if (cached[which]) return cached[which];
  const swift = st.doctrine === "swift";
  const out = [];
  const seen = new Set();
  const buckets = new Map([[st.beat, [{ id: st.at, beat: st.beat, paces: st.paces || 0, prev: null }]]]);
  let pending = 1;
  for (let b = st.beat; b <= st.beat + HORIZON && pending > 0; b++) {
    const q = buckets.get(b);
    if (!q) continue;
    buckets.delete(b);
    for (let i = 0; i < q.length; i++) {
      pending -= 1;
      const cur = q[i];
      const key = `${cur.id}|${b % L.period}|${swift ? cur.paces % 2 : 0}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(cur);
      for (const t of L.at[cur.id]) {
        const to = otherEnd(t, cur.id);
        if (!isWoven(L, st, to) || !canCross(L, st, t, cur.id, b - st.beat)) continue;
        if (t.kind === "snag" && !snags) continue;
        if (t.kind === "frayed" && usedOnPath(cur, t.pair) >= crossingsLeft(st, t)) continue;
        if (L.drifters.length && drifterBlocks(L, st, to, b).length) continue;
        const cost = stepCost(L, st, t, cur.id, cur.paces);
        const nb = b + cost.beats;
        if (nb > st.beat + HORIZON) continue;
        const next = { id: to, beat: nb, paces: cost.paces, prev: cur };
        if (nb === b) q.push(next);
        else {
          if (!buckets.has(nb)) buckets.set(nb, []);
          buckets.get(nb).push(next);
        }
        pending += 1;
      }
    }
  }
  cached[which] = out;
  return out;
}

// Woven nodes the Needle can walk to now, each with its path (excluding the
// start), the quickest way.
export function walkable(L, st, opts = {}) {
  const paths = new Map();
  for (const s of walkStates(L, st, opts)) if (!paths.has(s.id)) paths.set(s.id, pathOf(s));
  return paths;
}

// The quickest walk to woven node `id`: { path, beats, paces, toll (Thread
// for Snags) }, or null. `opts.snags`: may cross Snags.
export function walkRoute(L, st, id, opts = {}) {
  const s = walkStates(L, st, opts).find((x) => x.id === id);
  if (!s) return null;
  const path = pathOf(s);
  return { path, beats: s.beat - st.beat, paces: s.paces, toll: tollOf(L, st, threadsOf(L, st.at, path)) };
}

// Where you'd stand to weave or enter node `id`, the quickest way: the node
// you walk to that has an open way into it at the Beat you get there.
// `from`: only these neighbours count (a trial's approach). `drifters`:
// false to ignore them (to tell "closed" from "a Drifter is in the way").
// `snags`: may cross Snags. { from, path, beats, paces, thread, toll (Thread
// for the Snags on the way, the last thread included) } or null.
export function approach(L, st, id, { from = null, drifters = true, snags = false } = {}) {
  for (const s of walkStates(L, st, { snags })) {
    if (s.id === id || (from && !from.includes(s.id))) continue;
    const t = L.between(s.id, id);
    if (!t || !canCross(L, st, t, s.id, s.beat - st.beat)) continue;
    if (t.kind === "snag" && !snags) continue;
    if (t.kind === "frayed" && usedOnPath(s, t.pair) >= crossingsLeft(st, t)) continue;
    if (drifters && drifterBlocks(L, st, id, s.beat).length) continue;
    const path = pathOf(s);
    const toll = tollOf(L, st, [...threadsOf(L, st.at, path), t]);
    return { from: s.id, path, beats: s.beat - st.beat, paces: s.paces, thread: t, toll };
  }
  return null;
}

// Whether `id` is next to anything woven (open or not): the edge of your weave.
export function onFrontier(L, st, id) {
  if (isWoven(L, st, id)) return false;
  return L.at[id].some((t) => {
    const other = otherEnd(t, id);
    return isWoven(L, st, other) && (t.kind !== "exit" || threadOpen(L, st, t)) && (t.kind !== "stair" || threadOpen(L, st, t));
  });
}

// The Knots between `id` and woven nodes, still tied.
export function knotsAt(L, st, id) {
  return L.at[id].filter((t) => t.kind === "knot" && !threadOpen(L, st, t) && isWoven(L, st, otherEnd(t, id)));
}

const chaptersMissing = (n, ctx) => (n.needs || []).filter((c) => !ctx.chapters?.has(c));

// Why `id` can't be reached now, for weaving or entering: "knot" (only a
// tied Knot leads in), "drifter" (a Drifter is in the way), "closed".
function reachBlocker(L, st, id, opts = {}) {
  if (approach(L, st, id, opts)) return null;
  if (approach(L, st, id, { ...opts, drifters: false })) return "drifter";
  const open = L.at[id].some((t) => t.kind !== "knot" && isWoven(L, st, otherEnd(t, id)) && threadOpen(L, st, t));
  if (!open && knotsAt(L, st, id).length) return "knot";
  return "closed";
}

// Why node `id` can't be woven now (null if it can). Trials are woven by
// clearing them: use trialBlocker for those. `opts.snags`: by a route that
// may cross Snags. The Gate of the Pattern stays "shut" until era III.
export function weaveBlocker(L, st, id, ctx = {}, opts = {}) {
  const n = L.nodes[id];
  if (!n || n.kind === "trial" || n.kind === "hub") return "kind";
  if (isWoven(L, st, id)) return "woven";
  if (!onFrontier(L, st, id)) return "far";
  if (n.kind === "gate" && seals(L, st).length < n.seals) return "seals";
  if (n.kind === "pattern") return "shut";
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
  const beat = st.beat + way.beats + 1;
  const worn = wear(L, st, [...threadsOf(L, st.at, way.path), way.thread]);
  const next = {
    ...worn,
    at: id,
    beat,
    paces: way.paces,
    spent: worn.spent + nodeCost(L, st, n),
    woven: { ...st.woven, [id]: true },
  };
  if (n.kind === "gate" && n.era === 1) next.gateBeat = beat;
  return next;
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
  if (chaptersMissing(n, ctx).length) return "chapters";
  if (n.era === 2 && !gateWoven(L, st)) return "far";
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
  return { ...wear(L, st, threadsOf(L, st.at, r.path)), at: r.from, beat: st.beat + r.beats, paces: r.paces };
}

// What a trial entered now would be: its approach (from where the Needle
// stands) and the Fray it would be played at.
export function trialTerms(L, st, id) {
  const n = L.nodes[id];
  return { approach: st.at === id ? null : approachFrom(L, id, st.at), fray: n?.era === 2 ? fray(L, st) : 0 };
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
  const into = st.at !== id ? L.between(st.at, id) : null;
  const after = into ? wear(L, st, [into]) : st;
  return { ...after, at: id, beat: st.beat + 1, trials: { ...st.trials, [id]: rec } };
}

// ---------- Moving ----------

// Walk to woven node `to`, the quickest way. `opts.snags`: may cross Snags,
// if `ctx` shows the Thread for them.
export function walk(L, st, to, ctx = {}, opts = {}) {
  const r = walkRoute(L, st, to, opts);
  if (!r || to === st.at) throw new Error(`can't walk to ${to}`);
  if (r.toll > thread(L, st, ctx)) throw new Error(`can't pay the Snags to ${to}`);
  return { ...wear(L, st, threadsOf(L, st.at, r.path)), at: to, beat: st.beat + r.beats, paces: r.paces };
}

export const holdCost = (L, st) => (ownedRoots(L, st).has("stillness") ? 0 : 1) + (st.doctrine === "swift" ? 1 : 0);

// Why you can't hold (pass one Beat) here, or null.
export function holdBlocker(L, st, ctx = {}) {
  const here = L.nodes[st.at];
  if (here.kind !== "waystone" && !ownedRoots(L, st).has("wayfarer")) return "place";
  if (thread(L, st, ctx) < holdCost(L, st)) return "thread";
  return null;
}

export function hold(L, st, ctx = {}) {
  const why = holdBlocker(L, st, ctx);
  if (why) throw new Error(`can't hold: ${why}`);
  return { ...st, beat: st.beat + 1, spent: st.spent + holdCost(L, st) };
}

export const waystones = (L, st) => Object.values(L.nodes).filter((n) => n.kind === "waystone" && isWoven(L, st, n.id)).map((n) => n.id);

// From one woven waystone to another, free.
export function travel(L, st, to) {
  if (L.nodes[st.at].kind !== "waystone" || !waystones(L, st).includes(to) || to === st.at) {
    throw new Error(`can't travel to ${to}`);
  }
  return { ...st, at: to };
}

// Back to the hub from anywhere, free: you can never be stranded.
export const recall = (st) => ({ ...st, at: "hub" });

// ---------- Knots, Doctrines and Drifters ----------

// Why the Knot between `a` and `b` can't be untied now (null if it can).
// You untie it standing at either end, with a Key; it takes no Beat.
export function untieBlocker(L, st, a, b) {
  const t = L.between(a, b);
  if (t?.kind !== "knot") return "kind";
  if (threadOpen(L, st, t)) return "untied";
  if (st.at !== a && st.at !== b) return "far";
  if (keys(L, st) < 1) return "keys";
  return null;
}

export function untie(L, st, a, b) {
  const why = untieBlocker(L, st, a, b);
  if (why) throw new Error(`can't untie ${a}-${b}: ${why}`);
  return { ...st, untied: { ...st.untied, [pairKey(a, b)]: true } };
}

// Why you can't take Doctrine `key` now (null if you can). The first is
// free once the Gate is woven; changing it later costs Thread, at the
// Doctrine node.
export function doctrineBlocker(L, st, key, ctx = {}) {
  if (!DOCTRINES[key]) return "kind";
  if (!gateWoven(L, st)) return "gate";
  if (st.doctrine === key) return "same";
  if (!st.doctrine) return null;
  if (L.nodes[st.at]?.kind !== "doctrine") return "place";
  if (thread(L, st, ctx) < DOCTRINE_CHANGE) return "thread";
  return null;
}
export const doctrineCost = (st) => (st.doctrine ? DOCTRINE_CHANGE : 0);

export function chooseDoctrine(L, st, key, ctx = {}) {
  const why = doctrineBlocker(L, st, key, ctx);
  if (why) throw new Error(`can't take ${key}: ${why}`);
  return { ...st, doctrine: key, spent: st.spent + doctrineCost(st) };
}

// Why you can't challenge Drifter `id` to a skirmish now (null if you can):
// stand on its node or next to it, along an open thread.
export function skirmishBlocker(L, st, id) {
  const d = L.drifters.find((x) => x.id === id);
  if (!d) return "kind";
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
  return { ...st, beat: st.beat + 1, drifters: { ...st.drifters, [id]: true } };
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
  // Nothing woven in the Weft is reachable without the Gate.
  if (st.gateBeat === null) {
    for (const id of Object.keys(st.woven)) if (L.nodes[id].era === 2) delete st.woven[id];
    for (const id of Object.keys(st.trials)) if (L.nodes[id].era === 2) delete st.trials[id];
    st.untied = {};
    st.drifters = {};
    st.worn = {};
  }
  st.at = typeof input.at === "string" && isWoven(L, st, input.at) ? input.at : "hub";
  return st;
}
