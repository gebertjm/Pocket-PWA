// Loom rules. Pure and deterministic, like sim.js: a map plus a state plus an
// action always gives the same new state.
//
// The Needle walks freely along threads between woven nodes. Weaving a new
// node (paying its Thread) or clearing a trial advances the Beat by one; so
// does holding. On each Beat a shuttle turns one notch and, every TIDE
// Beats, the tide turns and every tidal thread flips direction.
//
// Thread is earned, never stored as a balance: every trial star (first time),
// a share of the tutorial stars, caches woven and the Tithe root, less what
// you've spent. So a fixed save can always be re-checked.
import { TIDE, COSTS, CACHE_THREAD, ERA_ONE_SLOTS } from "./loom-map.js";

export { TIDE };

export function parseLoom(def) {
  const nodes = {};
  for (const [id, n] of Object.entries(def.nodes)) {
    if (!/^[A-Za-z]\w*$/.test(id)) throw new Error(`loom: node id "${id}" must be a word`);
    if (!Array.isArray(n.at) || n.at.length !== 2) throw new Error(`loom: node ${id} needs at`);
    nodes[id] = { id, ...n };
  }
  if (nodes.hub?.kind !== "hub") throw new Error("loom: no hub");
  // Each thread: { a, b, kind: "plain" | "tide" | "exit" | "spoke", trial, exit, shuttle, k }.
  const threads = [];
  const seen = new Set();
  const add = (t) => {
    if (!nodes[t.a] || !nodes[t.b]) throw new Error(`loom: thread ${t.a}-${t.b} names a missing node`);
    const pair = [t.a, t.b].sort().join(" ");
    if (t.a === t.b || seen.has(pair)) throw new Error(`loom: thread ${t.a}-${t.b} repeats a pair`);
    seen.add(pair);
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
    m = token.match(/^(\w+)([->])(\w+)$/);
    if (!m) throw new Error(`loom: bad thread "${token}"`);
    add({ a: m[1], b: m[3], kind: m[2] === ">" ? "tide" : "plain" });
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
  return { nodes, threads, at };
}

export function createLoom() {
  return { at: "hub", beat: 0, spent: 0, woven: {}, trials: {} };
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
export const seals = (L, st) => Object.values(L.nodes).filter((n) => n.seal && isWoven(L, st, n.id)).map((n) => n.seal);
export const charmSlots = () => ERA_ONE_SLOTS;

export function trialStars(rec) {
  if (!rec?.done) return 0;
  return 1 + (rec.relic ? 1 : 0) + (rec.par ? 1 : 0);
}

// Thread earned and spent. `ctx.tutorialStars`: every 12 tutorial stars give 1.
export function threadEarned(L, st, ctx = {}) {
  let n = Math.floor((ctx.tutorialStars || 0) / 12);
  for (const rec of Object.values(st.trials)) n += trialStars(rec);
  n += wovenOf(L, st, "cache").length * CACHE_THREAD;
  if (ownedRoots(L, st).has("tithe")) n += 2 * seals(L, st).length;
  return n;
}
export const thread = (L, st, ctx) => threadEarned(L, st, ctx) - st.spent;

export function nodeCost(L, st, n) {
  const base = COSTS[n.kind] ?? 0;
  if (base > 1 && ownedRoots(L, st).has("thrift")) return base - 1;
  return base;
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

// Whether thread `t` is there at all now (an exit thread once its exit is
// taken; a spoke while an arm points along it).
export function threadOpen(L, st, t, extra = 0) {
  if (t.kind === "exit") return Boolean(st.trials[t.trial]?.exits?.[t.exit]);
  if (t.kind === "spoke") return shuttleArms(L, st, t.shuttle, extra).includes(t.b);
  return true;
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
    const to = t.a === id ? t.b : t.a;
    if (canCross(L, st, t, id)) out.push(to);
  }
  return out;
}

// Woven nodes the Needle can walk to now, each with its path (excluding the
// start). Walking is free and takes no Beat.
export function walkable(L, st) {
  const paths = new Map([[st.at, []]]);
  const queue = [st.at];
  while (queue.length) {
    const id = queue.shift();
    for (const to of stepsFrom(L, st, id)) {
      if (paths.has(to) || !isWoven(L, st, to)) continue;
      paths.set(to, [...paths.get(id), to]);
      queue.push(to);
    }
  }
  return paths;
}

// Where you'd stand to weave or enter node `id`: the nearest node you can
// walk to that has an open way into it. Null if there's none now.
export function approach(L, st, id) {
  const paths = walkable(L, st);
  let best = null;
  for (const [from, path] of paths) {
    if (from === id) continue;
    if (!stepsFrom(L, st, from).includes(id)) continue;
    if (!best || path.length < best.path.length) best = { from, path };
  }
  return best;
}

// Whether `id` is next to anything woven (open or not): the edge of your weave.
export function onFrontier(L, st, id) {
  if (isWoven(L, st, id)) return false;
  return L.at[id].some((t) => {
    const other = t.a === id ? t.b : t.a;
    return isWoven(L, st, other) && (t.kind !== "exit" || threadOpen(L, st, t));
  });
}

const chaptersMissing = (n, ctx) => (n.needs || []).filter((c) => !ctx.chapters?.has(c));

// Why node `id` can't be woven now (null if it can). Trials are woven by
// clearing them: use trialBlocker for those.
export function weaveBlocker(L, st, id, ctx = {}) {
  const n = L.nodes[id];
  if (!n || n.kind === "trial" || n.kind === "hub") return "kind";
  if (isWoven(L, st, id)) return "woven";
  if (!onFrontier(L, st, id)) return "far";
  if (n.kind === "gate" && seals(L, st).length < n.seals) return "seals";
  if (!approach(L, st, id)) return "closed";
  if (thread(L, st, ctx) < nodeCost(L, st, n)) return "thread";
  return null;
}

export function weave(L, st, id, ctx = {}) {
  const why = weaveBlocker(L, st, id, ctx);
  if (why) throw new Error(`can't weave ${id}: ${why}`);
  const n = L.nodes[id];
  return {
    ...st,
    at: id,
    beat: st.beat + 1,
    spent: st.spent + nodeCost(L, st, n),
    woven: { ...st.woven, [id]: true },
  };
}

// Why trial `id` can't be entered now (null if it can).
export function trialBlocker(L, st, id, ctx = {}) {
  const n = L.nodes[id];
  if (n?.kind !== "trial") return "kind";
  if (chaptersMissing(n, ctx).length) return "chapters";
  if (st.at === id && isWoven(L, st, id)) return null;
  if (!isWoven(L, st, id) && !onFrontier(L, st, id)) return "far";
  if (walkable(L, st).has(id)) return null;
  if (!approach(L, st, id)) return "closed";
  return null;
}
export const missingChapters = (L, id, ctx) => chaptersMissing(L.nodes[id], ctx);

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
  return { ...st, at: id, beat: st.beat + 1, trials: { ...st.trials, [id]: rec } };
}

// ---------- Moving ----------

export function walk(L, st, to) {
  if (!walkable(L, st).has(to)) throw new Error(`can't walk to ${to}`);
  return { ...st, at: to };
}

export const holdCost = (L, st) => (ownedRoots(L, st).has("stillness") ? 0 : 1);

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

// ---------- Saved state ----------

export function sanitizeLoom(L, raw) {
  const input = raw && typeof raw === "object" ? raw : {};
  const st = createLoom();
  if (Number.isInteger(input.beat) && input.beat >= 0 && input.beat < 1e6) st.beat = input.beat;
  if (Number.isInteger(input.spent) && input.spent >= 0 && input.spent < 1e6) st.spent = input.spent;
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
  st.at = typeof input.at === "string" && isWoven(L, st, input.at) ? input.at : "hub";
  return st;
}
