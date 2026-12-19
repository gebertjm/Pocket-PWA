// The Loom's balancing tool: plays the whole Loom, from a fresh save through
// all three eras to the Crossing's par, as a handful of player profiles, and
// adds up what each spent and earned: Beats, Thread, Keys, the Fray at every
// trial, the Spool. Then it checks the map's numbers on their own (what each
// era costs against what it can pay, Keys against Knots, how deep the
// Pattern's pockets run against the Spool, how much the Fray raises pars)
// and flags whatever looks out of line.
//
//   node scripts/loom-balance.mjs             summary on the console
//   node scripts/loom-balance.mjs --write     ...and docs/LOOM_BALANCE.md
//   node scripts/loom-balance.mjs --profile thorough-patient --verbose
//   node scripts/loom-balance.mjs --quick     two profiles only
//
// The bot knows the whole map (it never explores the Dark), takes the
// nearest thing it can do each time (fewest Beats; a trial or a cache before
// a node that costs Thread), clears every trial by every exit, saves each
// era's gate (and the Heart) for last, unties a Knot only when a node needs
// it, fights a Drifter when it stands next to one, and waits when nothing
// is open. It brings no charms, never takes a Snag, and wins every trial
// first time with the stars its profile gives. When it runs out of Thread
// with nothing left to earn it, it goes back for missing stars (counted as
// "replays for stars"). So its Beats are a fair lower bound for a careful
// player, not what a first-time player will spend.
import { writeFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { availableParallelism } from "node:os";
import { fileURLToPath } from "node:url";
import {
  LOOM, COSTS, WEFT_COSTS, CACHE_THREAD, VAULT_THREAD, DRIFTER_THREAD, SPOOL, SPOOL_MIN, SPOOL_FRAY, BOBBIN_SPOOL,
  WARDEN_SPOOL, SEARCHING_SPOOL, FRAY_EVERY, FRAY_PATIENT, PATTERN_SLOW, DOCTRINE_CHANGE,
} from "../app/lattice/loom-map.js";
import * as M from "../app/lattice/loom.js";
import { WEFT_PARS } from "../app/lattice/weft-pars.js";

export const L = M.parseLoom(LOOM);
const NODES = Object.values(L.nodes);
const ALL_CHAPTERS = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
const TUTORIAL_MAX = 156; // 52 tutorial stages, three stars each

// What a profile wins in a trial, first time: { relic, par }.
const OUTCOMES = {
  // Every relic and every par.
  thorough: () => ({ relic: true, par: true }),
  // Every relic, no pars.
  steady: () => ({ relic: true, par: false }),
  // Just the win, but back for each Warden's relic (the Keys).
  hasty: (n) => ({ relic: Boolean(n.seal), par: false }),
};

export const PROFILES = [
  { key: "thorough-patient", outcome: "thorough", doctrine: "patient", stars: TUTORIAL_MAX },
  { key: "thorough-swift", outcome: "thorough", doctrine: "swift", stars: TUTORIAL_MAX },
  { key: "thorough-thrifty", outcome: "thorough", doctrine: "thrifty", stars: TUTORIAL_MAX },
  { key: "thorough-searching", outcome: "thorough", doctrine: "patient", searching: true, stars: TUTORIAL_MAX },
  { key: "steady-patient", outcome: "steady", doctrine: "patient", stars: 104 },
  { key: "hasty-patient", outcome: "hasty", doctrine: "patient", stars: 28 },
  { key: "hasty-thrifty", outcome: "hasty", doctrine: "thrifty", stars: 28 },
];
// The bot draws on a Spring again only with this much Thread left after,
// and only one this many Beats away at most.
const DRAW_RESERVE = 12;
const DRAW_REACH = 3;
// The Fray right after changing to Doctrine `d` where you stand.
function frayIfChanged(st, d) {
  if (st.doctrine === d) return M.fray(L, st);
  try {
    return M.fray(L, M.chooseDoctrine(L, { ...st, at: NODES.find((n) => n.kind === "pattern").id, spent: -1e6 }, d, {}));
  } catch {
    return null;
  }
}
const DOCTRINE_KEYS = ["swift", "patient", "thrifty", "searching"];
const QUICK = ["thorough-patient", "hasty-patient"];

const clean = (s) => {
  if (!s || !("wrong" in s)) return s;
  const { wrong, ...rest } = s;
  return rest;
};
const eraOf = (st) => (M.heartDone(L, st) ? 4 : M.patternOpen(L, st) ? 3 : M.gateWoven(L, st) ? 2 : 1);
const isGateLike = (n) => n.kind === "gate" || n.kind === "pattern" || Boolean(n.heart);
// Blockers that time can lift (a tide, a shuttle, a Drifter moving on). Not
// "spool": waiting only raises the Fray, and the Fray shortens the Spool.
const TIMED = new Set(["closed", "drifter"]);

// ---------- The bot ----------

export function play(profile, { verbose = false, limit = 6000, state = false } = {}) {
  const ctx = { chapters: ALL_CHAPTERS, tutorialStars: profile.stars };
  const outcome = OUTCOMES[profile.outcome];
  const R = {
    profile: profile.key,
    stars: profile.stars,
    doctrine: profile.doctrine + (profile.searching ? " → searching" : ""),
    actions: 0,
    waits: { 1: { free: 0, replay: 0, paid: 0 }, 2: { free: 0, replay: 0, paid: 0 }, 3: { free: 0, replay: 0, paid: 0 } },
    spend: { nodes: 0, holds: 0, doctrine: 0, mends: 0, draws: 0 },
    draws: [],
    minThread: { 1: Infinity, 2: Infinity, 3: Infinity },
    stalls: new Map(), // node → largest Thread shortfall seen while it was the only way on
    upgrades: [],
    entries: [], // first clears in eras II and III: { id, era, fray, approach, par, par0, beat }
    untied: [],
    skirmishes: [],
    spoolBlocked: new Set(),
    maxLine: 0,
    minSpool: Infinity,
    tightest: 0,
    frayMaxBeat: null,
    marks: {},
    stuck: null,
  };
  let st = M.createLoom();
  const say = (...a) => verbose && console.log(`[${st.beat}]`, ...a);
  const threadNow = () => M.thread(L, st, ctx);
  const note = () => {
    const e = Math.min(eraOf(st), 3);
    R.minThread[e] = Math.min(R.minThread[e], threadNow());
    if (M.inPattern(L, st.at)) {
      R.maxLine = Math.max(R.maxLine, M.lineLength(st));
      const sp = M.spoolLength(L, st);
      R.minSpool = Math.min(R.minSpool, sp);
      R.tightest = Math.max(R.tightest, M.lineLength(st) / sp);
    }
    if (R.frayMaxBeat === null && M.fray(L, st) >= M.FRAY_MAX) R.frayMaxBeat = st.beat;
    for (const [k, test] of [
      ["gate", () => M.gateWoven(L, st)],
      ["pattern", () => M.patternOpen(L, st)],
      ["heart", () => M.heartDone(L, st)],
    ]) {
      if (!R.marks[k] && test()) {
        R.marks[k] = { beat: st.beat, deep: st.deep || 0, fray: M.fray(L, st), thread: threadNow(), keys: M.keys(L, st) };
        // The Fray there if you changed Doctrine on the spot (changing may
        // not be allowed there: the rules' own change is used, with the
        // place and the Thread set aside).
        R.marks[k].frayIf = Object.fromEntries(DOCTRINE_KEYS.map((d) => [d, frayIfChanged(st, d)]));
      }
    }
  };
  const spentBy = (kind, before) => {
    R.spend[kind] += st.spent - before;
  };

  // The trial `id` won by `exit`, entered by `way`.
  const clear = (id, way, exit, result) => {
    const n = L.nodes[id];
    const first = !st.trials[id]?.done;
    const at = M.goToTrial(L, st, id, way);
    if (at.wrong) {
      st = clean(at);
      return false;
    }
    const terms = M.trialTerms(L, at, id);
    if (first && n.era >= 2) {
      const pars = WEFT_PARS[id]?.[terms.approach ?? "_"]?.[""];
      R.entries.push({ id, name: n.name, era: n.era, fray: terms.fray, approach: terms.approach, par: pars?.[terms.fray] ?? null, par0: pars?.[0] ?? null, beat: at.beat });
    }
    const before = st.spent;
    st = M.recordTrial(L, at, id, { ...result, steps: 5, exit, pure: result.par });
    spentBy("nodes", before); // Snag tolls on the way in, if any
    return true;
  };

  // Everything that can be done now, each with the Beats it takes.
  const look = () => {
    const can = [];
    const blocked = [];
    for (const n of NODES) {
      if (n.kind === "hub") continue;
      if (n.kind === "trial") {
        const rec = st.trials[n.id];
        const exits = n.exits?.length ? n.exits : [null];
        const todo = exits.filter((x) => !rec?.done || (x !== null && !rec.exits[x]));
        if (!todo.length) continue;
        const ways = n.approaches ? Object.keys(n.approaches) : [null];
        let best = null;
        for (const w of ways) {
          const why = M.trialBlocker(L, st, n.id, ctx, w);
          if (why) {
            if (why !== "far" && why !== "chapters") blocked.push({ id: n.id, why });
            continue;
          }
          const from = w ? n.approaches[w] : null;
          const a = st.at === n.id && rec?.done && !from ? { beats: 0 } : M.approach(L, st, n.id, { from });
          if (a && (!best || a.beats < best.beats)) best = { beats: a.beats, way: w };
        }
        if (best) can.push({ type: "trial", id: n.id, way: best.way, exit: todo[0], beats: best.beats + 1, rank: rec?.done ? 1 : 0, defer: isGateLike(n) });
      } else if (!M.isWoven(L, st, n.id) && M.onFrontier(L, st, n.id)) {
        const why = M.weaveBlocker(L, st, n.id, ctx);
        if (why) {
          blocked.push({ id: n.id, why });
          if (why === "spool") R.spoolBlocked.add(n.id);
          if (why === "thread") {
            const short = M.nodeCost(L, st, n) + (M.approach(L, st, n.id)?.toll ?? 0) - threadNow();
            R.stalls.set(n.id, Math.max(R.stalls.get(n.id) ?? 0, short));
          }
          continue;
        }
        const a = M.approach(L, st, n.id);
        const cost = M.nodeCost(L, st, n);
        const gives = n.kind === "cache" || n.kind === "vault";
        can.push({ type: "weave", id: n.id, beats: a.beats + 1, rank: gives ? 0 : 1 + cost, defer: isGateLike(n) });
      }
    }
    // Knots in the way of a node: untie one from an end you can reach.
    for (const b of blocked) {
      if (b.why !== "knot") continue;
      for (const t of M.knotsAt(L, st, b.id)) {
        const end = t.a === b.id ? t.b : t.a;
        if (t.heart ? M.heartSeals(L, st) < 1 : M.keys(L, st) < 1) continue;
        const r = end === st.at ? { beats: 0 } : M.walkRoute(L, st, end);
        if (r) can.push({ type: "untie", a: t.a, b: t.b, end, beats: r.beats, rank: 0, defer: false });
      }
    }
    for (const d of L.drifters) if (!M.skirmishBlocker(L, st, d.id)) can.push({ type: "skirmish", id: d.id, beats: 1, rank: 0, defer: false });
    // A Spring close by to draw on again, while the Fray is up and the
    // Thread is there to spare.
    if (!st.run && M.fray(L, st) >= 1 && threadNow() - M.drawCost(L, st) >= DRAW_RESERVE) {
      for (const n of NODES) {
        if (n.kind !== "spring" || !M.isWoven(L, st, n.id) || st.drawn?.[n.id] || skipDraw.has(n.id)) continue;
        const r = n.id === st.at ? { beats: 0 } : M.walkRoute(L, st, n.id);
        if (r && r.beats <= DRAW_REACH) can.push({ type: "draw", id: n.id, beats: r.beats, rank: 0, defer: false });
      }
    }
    return { can, blocked };
  };

  const pick = (can) => {
    const now = can.filter((c) => !c.defer);
    const pool = now.length ? now : can;
    return pool.reduce((a, c) => (!a || c.beats < a.beats || (c.beats === a.beats && c.rank < a.rank) ? c : a), null);
  };

  // One Beat passes: hold for free if you can, else replay the trial you
  // stand on, else hold for Thread, else walk somewhere you can.
  const wait = () => {
    const e = Math.min(eraOf(st), 3);
    if (!M.holdBlocker(L, st, ctx) && M.holdCost(L, st) === 0) {
      st = M.hold(L, st, ctx);
      R.waits[e].free++;
      return true;
    }
    const n = L.nodes[st.at];
    if (n.kind === "trial" && st.trials[st.at]?.done && !M.trialBlocker(L, st, st.at, ctx)) {
      st = M.recordTrial(L, st, st.at, { ...outcome(n), steps: 5, exit: n.exits?.[0] ?? null });
      R.waits[e].replay++;
      return true;
    }
    if (!M.holdBlocker(L, st, ctx)) {
      const before = st.spent;
      st = M.hold(L, st, ctx);
      spentBy("holds", before);
      R.waits[e].paid++;
      return true;
    }
    // Walk to the nearest place to wait: a waystone, the Gate of the
    // Pattern, or a cleared trial (no approach needed to replay it).
    let best = null;
    for (const m of NODES) {
      if (m.id === st.at || !M.isWoven(L, st, m.id)) continue;
      const spot = M.isStone(m) || (m.kind === "trial" && !m.approaches && st.trials[m.id]?.done);
      if (!spot) continue;
      const r = M.walkRoute(L, st, m.id);
      if (r && (!best || r.beats < best.beats)) best = { id: m.id, beats: r.beats };
    }
    if (best) {
      st = clean(M.walk(L, st, best.id, ctx));
      return true;
    }
    if (!M.inPattern(L, st.at) && st.at !== "hub") {
      st = M.recall(st);
      return true;
    }
    return false;
  };

  // Out of Thread with nothing left to earn it: replay the nearest trial
  // still missing stars, for all of them.
  const upgrade = () => {
    let best = null;
    for (const n of NODES) {
      const rec = st.trials[n.id];
      if (n.kind !== "trial" || !rec?.done || (rec.relic && rec.par)) continue;
      const ways = n.approaches ? Object.keys(n.approaches) : [null];
      for (const w of ways) {
        if (M.trialBlocker(L, st, n.id, ctx, w)) continue;
        const from = w ? n.approaches[w] : null;
        const a = st.at === n.id && !from ? { beats: 0 } : M.approach(L, st, n.id, { from });
        if (a && (!best || a.beats < best.beats)) best = { id: n.id, way: w, beats: a.beats, gain: (rec.relic ? 0 : 1) + (rec.par ? 0 : 1) };
      }
    }
    if (!best) return false;
    if (clear(best.id, best.way, L.nodes[best.id].exits?.[0] ?? null, { relic: true, par: true })) {
      R.upgrades.push({ id: best.id, gain: best.gain, era: L.nodes[best.id].era });
      say("replays", best.id, "for", best.gain, "stars");
    }
    return true;
  };

  // In the Pattern, when stuck: walk to a thread you last saw from afar,
  // or to the treadle that opens the most.
  const patternUnstick = () => {
    if (!M.inPattern(L, st.at)) return false;
    const stale = Object.keys(st.memo || {})
      .map((pair) => pair.split("-").find((id) => id !== st.at && M.isWoven(L, st, id) && M.walkRoute(L, st, id)))
      .find(Boolean);
    if (stale) {
      say("walks to look again at", stale);
      st = clean(M.walk(L, st, stale, ctx));
      return true;
    }
    let best = null;
    for (const n of NODES) {
      if (n.kind !== "treadle" || !M.isWoven(L, st, n.id) || M.raisedSet(L, st, n.region) === n.treadle || !M.walkRoute(L, st, n.id)) continue;
      const s2 = clean(M.walk(L, st, n.id, ctx));
      // Judged on the true map: the threads the treadle changed out of
      // sight still look shut until seen (the bot then walks to look).
      const seen = { ...s2, memo: {} };
      const k = NODES.filter((m) => m.era === 3 && m.kind !== "trial" && !M.isWoven(L, s2, m.id) && M.onFrontier(L, s2, m.id) && !M.weaveBlocker(L, seen, m.id, ctx)).length;
      if (k && (!best || k > best.k)) best = { s: s2, k };
    }
    if (best) {
      say("works the treadle at", best.s.at, `(${best.k} to weave)`);
      st = best.s;
      return true;
    }
    // Out at the end of a line with nothing in reach: reel back to its
    // Anchor (free) and look again from there.
    if (!M.reelBlocker(L, st) && !reeled) {
      st = M.reelIn(L, st);
      say("reels in to", st.at);
      reeled = true;
      return true;
    }
    return false;
  };
  let reeled = false;
  const skipDraw = new Set();
  let unsticks = 0;

  let idle = 0;
  for (let i = 0; i < limit; i++) {
    note();
    // The Doctrine: chosen the moment the Gate is woven; the Searching Hand
    // taken at the Gate of the Pattern.
    if (M.gateWoven(L, st) && !st.doctrine) st = M.chooseDoctrine(L, st, profile.doctrine, ctx);
    if (profile.searching && !R.gaveUpSearching && st.doctrine !== "searching" && L.nodes[st.at].kind === "pattern" && !M.doctrineBlocker(L, st, "searching", ctx)) {
      const before = st.spent;
      const was = M.fray(L, st);
      st = M.chooseDoctrine(L, st, "searching", ctx);
      spentBy("doctrine", before);
      R.tookSearching = { beat: st.beat, frayBefore: was, frayAfter: M.fray(L, st) };
      say("takes the Searching Hand");
    }
    if (M.inPattern(L, st.at) && !M.tieBlocker(L, st)) st = M.tieOff(L, st);
    const { can, blocked } = look();
    const c = pick(can);
    // Keep waiting while something in this era will open with time, before
    // taking a gate (the Fray, or the next era, starts there).
    const waitable = blocked.some((b) => TIMED.has(b.why) && !isGateLike(L.nodes[b.id]));
    if (c && !(c.defer && waitable && idle < 3 * L.period)) {
      idle = 0;
      reeled = false;
      unsticks = 0;
      if (c.type !== "draw") skipDraw.clear();
      R.actions++;
      if (c.type === "weave") {
        const before = st.spent;
        st = M.weave(L, st, c.id, ctx);
        spentBy("nodes", before);
        if (st.wrong) say("finds", st.wrong, "changed on the way to", c.id);
        st = clean(st);
        say("weaves", c.id, `(thread ${threadNow()})`);
      } else if (c.type === "trial") {
        const n = L.nodes[c.id];
        const res = st.trials[c.id]?.done ? { relic: false, par: false } : outcome(n);
        clear(c.id, c.way, c.exit, res);
        say("clears", c.id, c.exit ?? "", `(fray ${M.fray(L, st)})`);
      } else if (c.type === "untie") {
        if (c.end !== st.at) st = clean(M.walk(L, st, c.end, ctx));
        if (!M.untieBlocker(L, st, c.a, c.b)) {
          st = M.untie(L, st, c.a, c.b);
          R.untied.push(M.pairKey(c.a, c.b));
          say("unties", c.a, c.b);
        }
      } else if (c.type === "draw") {
        if (c.id !== st.at) st = clean(M.walk(L, st, c.id, ctx));
        if (!M.drawBlocker(L, st, c.id, ctx)) {
          const before = st.spent;
          const was = M.fray(L, st);
          st = M.draw(L, st, c.id, ctx);
          spentBy("draws", before);
          R.draws.push({ id: c.id, beat: st.beat, cost: st.spent - before, fray: was });
          say("draws on", c.id);
        } else {
          // The walk fell short (a thread changed out of sight): don't try
          // that Spring again until something else has been done.
          say("can't draw on", c.id, M.drawBlocker(L, st, c.id, ctx), "at", st.at);
          skipDraw.add(c.id);
        }
      } else if (c.type === "skirmish") {
        st = M.recordSkirmish(L, st, c.id);
        R.skirmishes.push({ id: c.id, beat: st.beat });
        say("beats", c.id);
      }
      continue;
    }
    if (M.heartDone(L, st) && !can.length && !blocked.some((b) => TIMED.has(b.why))) break;
    // Nothing to do. Mend a snapped thread in the way, if any.
    const snapped = !M.inPattern(L, st.at) && L.threads.find((t) => t.kind === "frayed" && M.crossingsLeft(st, t) === 0 && (st.at === t.a || st.at === t.b || M.walkRoute(L, st, M.isWoven(L, st, t.a) ? t.a : t.b)));
    if (snapped && threadNow() >= M.mendCost(L, st)) {
      const end = st.at === snapped.a || st.at === snapped.b ? st.at : M.isWoven(L, st, snapped.a) ? snapped.a : snapped.b;
      if (end !== st.at) st = clean(M.walk(L, st, end, ctx));
      const before = st.spent;
      st = M.mend(L, st, snapped.a, snapped.b, ctx);
      spentBy("mends", before);
      say("mends", snapped.pair);
      continue;
    }
    const starved = blocked.some((b) => b.why === "thread") || (M.holdBlocker(L, st, ctx) === "thread");
    if (starved && upgrade()) continue;
    // A few unsticking moves in a row at most: two treadles can each look
    // like the way on, and the bot would walk between them for ever.
    if (unsticks < 6 && patternUnstick()) {
      unsticks++;
      continue;
    }
    // Out of the line's reach with the Searching Hand: walk back to the Gate
    // of the Pattern and take the profile's own Doctrine again.
    if (st.doctrine === "searching" && blocked.some((b) => b.why === "spool")) {
      const gate = NODES.find((n) => n.kind === "pattern").id;
      if (st.at === gate || M.walkRoute(L, st, gate)) {
        if (st.at !== gate) st = clean(M.walk(L, st, gate, ctx));
        if (!M.doctrineBlocker(L, st, profile.doctrine, ctx)) {
          const before = st.spent;
          st = M.chooseDoctrine(L, st, profile.doctrine, ctx);
          spentBy("doctrine", before);
          R.gaveUpSearching = { beat: st.beat, fray: M.fray(L, st) };
          say("gives up the Searching Hand");
          continue;
        }
      }
    }
    // In the Pattern only tides and Drifters move with time (every
    // patternPeriod Beats); elsewhere shuttles too, over L.period.
    if (idle > (M.inPattern(L, st.at) ? 3 * L.patternPeriod : 6 * L.period + 40)) {
      if (upgrade()) {
        idle = 0;
        continue;
      }
      // Stranded: in the Pattern with no way back to its Gate.
      const gate = NODES.find((n) => n.kind === "pattern").id;
      const stranded = M.inPattern(L, st.at) && st.at !== gate && !M.walkRoute(L, st, gate);
      R.stuck = { beat: st.beat, at: st.at, blocked: blocked.slice(0, 12), why: stranded ? "stranded" : "nothing open", spool: M.spoolLength(L, st), fray: M.fray(L, st) };
      break;
    }
    idle++;
    if (!wait()) {
      R.stuck = { beat: st.beat, at: st.at, blocked: blocked.slice(0, 12), why: "can't wait" };
      break;
    }
  }
  note();
  R.done = M.heartDone(L, st);
  R.beat = st.beat;
  R.unwoven = NODES.filter((n) => n.kind !== "hub" && !M.isWoven(L, st, n.id)).map((n) => n.id);
  R.threadEnd = threadNow();
  R.earned = M.threadEarned(L, st, ctx);
  R.spent = st.spent;
  R.keysLeft = M.keys(L, st);
  R.keysEarned = M.keysEarned(L, st);
  R.drifters = L.drifters.filter((d) => st.drifters?.[d.id]).map((d) => d.id);
  R.fray = M.fray(L, st);
  R.spool = M.spoolLength(L, st);
  if (R.done) {
    const atGate = M.travel(L, st, M.isStone(L.nodes[st.at]) ? "hP" : st.at);
    const route = M.crossingRoute(L, atGate);
    R.crossingPar = route?.beats ?? null;
    // ...and what it would be under each Doctrine (the Swift Hand's half
    // Beats count in the Pattern too).
    R.crossingIf = Object.fromEntries(DOCTRINE_KEYS.map((d) => [d, M.crossingRoute(L, { ...atGate, doctrine: d })?.beats ?? null]));
  }
  // Plain data from here, so a run can come back from a worker as JSON.
  R.stalls = Object.fromEntries(R.stalls);
  R.spoolBlocked = R.spoolBlocked.size;
  R.minSpool = R.minSpool === Infinity ? null : R.minSpool;
  for (const e of [1, 2, 3]) if (R.minThread[e] === Infinity) R.minThread[e] = null;
  if (state) R.state = st;
  return R;
}

// ---------- The map on its own ----------

export function economy() {
  const eras = {};
  for (const e of [1, 2, 3]) {
    const nodes = NODES.filter((n) => n.era === e);
    const cost = (n, thrift) => {
      const base = e >= 2 ? WEFT_COSTS[n.kind] ?? COSTS[n.kind] ?? 0 : COSTS[n.kind] ?? 0;
      return thrift && base > 1 ? base - 1 : base;
    };
    const trials = nodes.filter((n) => n.kind === "trial");
    const caches = nodes.filter((n) => n.kind === "cache").length;
    const vaults = nodes.filter((n) => n.kind === "vault").length;
    const drifters = L.drifters.filter((d) => L.nodes[d.route[0]]?.era === e).length;
    const kinds = {};
    for (const n of nodes) {
      const c = cost(n, false);
      if (!c) continue;
      kinds[n.kind] = kinds[n.kind] || { count: 0, each: c, total: 0 };
      kinds[n.kind].count++;
      kinds[n.kind].total += c;
    }
    eras[e] = {
      nodes: nodes.length,
      trials: trials.length,
      cost: nodes.reduce((s, n) => s + cost(n, false), 0),
      costThrift: nodes.reduce((s, n) => s + cost(n, true), 0),
      kinds,
      income: {
        win: trials.length,
        relic: trials.length,
        par: trials.length,
        caches: caches * CACHE_THREAD,
        vaults: vaults * VAULT_THREAD,
        thrifty: e >= 2 ? caches + vaults : 0,
        drifters: drifters * DRIFTER_THREAD,
        tithe: e === 1 ? 0 : 0, // counted below: it pays per era I seal, once owned
      },
      seals: nodes.filter((n) => n.seal).length,
    };
  }
  const titheSeals = NODES.filter((n) => n.era === 1 && n.seal).length;
  return { eras, tithe: 2 * titheSeals, tutorial: Math.floor(TUTORIAL_MAX / 12) };
}

export function keyLedger() {
  const rows = [];
  for (const e of [2, 3]) {
    const wardens = NODES.filter((n) => n.era === e && n.kind === "trial" && n.seal).length;
    // The Whole Cloth gives no Key (it ends the era).
    const ordeals = NODES.filter((n) => n.era === e && n.kind === "trial" && n.ordeal && !n.heart).map((n) => n.id);
    const locksmith = NODES.filter((n) => n.era === e && n.kind === "root" && n.root === "locksmith").length;
    const knots = L.threads.filter((t) => t.kind === "knot" && !t.heart && (L.nodes[t.a].era === e || L.nodes[t.b].era === e));
    const heart = L.threads.filter((t) => t.kind === "knot" && t.heart && L.nodes[t.a].era === e);
    rows.push({ era: e, wardens, ordeals, locksmith, knots: knots.map((t) => t.pair), heart: heart.map((t) => t.pair) });
  }
  return rows;
}

// How far each Pattern node lies from the nearest Anchor, along threads
// (every set open, floats one step): the line it takes to get there.
// The Pattern's Anchors you could be stranded at: from each, on the shortest
// Spool there is (Fray 4, the Searching Hand, no Bobbin, no relics) and with
// no laid line to run, is there a walk to the Gate of the Pattern and back,
// by the real rules? Everything else is woven, beaten and untied; `grip`
// says whether you own the Grip (you can stop at eddies). There is no Recall
// in the Pattern, so an Anchor listed here is a soft-lock.
export function strandedAnchors({ grip = false } = {}) {
  const L2 = M.parseLoom(LOOM);
  const drop = ["bobbin", ...(grip ? [] : ["grip"])];
  for (const n of Object.values(L2.nodes)) if (n.kind === "root" && drop.includes(n.root)) n.root = "none";
  const st = M.createLoom();
  for (const n of Object.values(L2.nodes)) {
    if (n.kind === "hub") continue;
    if (n.kind === "trial") {
      st.trials[n.id] = { done: true, relic: false, par: true, pure: true, best: 5, exits: Object.fromEntries((n.exits || []).map((x) => [x, true])) };
    } else st.woven[n.id] = true;
  }
  st.drifters = Object.fromEntries(L2.drifters.map((d) => [d.id, true]));
  st.untied = Object.fromEntries(L2.threads.filter((t) => t.kind === "knot").map((t) => [t.pair, true]));
  const gate = Object.values(L2.nodes).find((n) => n.kind === "pattern").id;
  const base = M.sanitizeLoom(L2, { ...st, at: gate, beat: 1000, gateBeat: 0, doctrine: "searching" });
  const at = (id) => ({ ...base, at: id, line: [id], cut: false, laid: {}, memo: {} });
  const out = [];
  for (const n of Object.values(L2.nodes)) {
    if (n.era !== 3 || !M.isAnchor(n)) continue;
    const home = Boolean(M.walkRoute(L2, at(n.id), gate));
    const away = Boolean(M.walkRoute(L2, at(gate), n.id));
    if (!home || !away) out.push({ id: n.id, home, away });
  }
  return { fray: M.fray(L2, base), spool: M.spoolLength(L2, base), anchors: Object.values(L2.nodes).filter((n) => n.era === 3 && M.isAnchor(n)).length, stranded: out };
}

export function pockets() {
  const P = NODES.filter((n) => n.era === 3 || n.kind === "pattern");
  const dist = new Map();
  const queue = [];
  for (const n of P) if (M.isAnchor(n)) {
    dist.set(n.id, 0);
    queue.push(n.id);
  }
  while (queue.length) {
    const id = queue.shift();
    for (const e of L.exits.grip[id] ?? []) {
      const to = e.to;
      if (dist.has(to) || !(L.nodes[to].era === 3 || L.nodes[to].kind === "pattern")) continue;
      dist.set(to, dist.get(id) + 1);
      queue.push(to);
    }
  }
  const byRegion = {};
  for (const n of P) {
    const r = n.region || "gate";
    const d = dist.get(n.id) ?? null;
    byRegion[r] = byRegion[r] || { region: r, nodes: 0, anchors: 0, deepest: 0, at: null, unreached: 0 };
    byRegion[r].nodes++;
    if (M.isAnchor(n)) byRegion[r].anchors++;
    if (d === null) byRegion[r].unreached++;
    else if (d > byRegion[r].deepest) {
      byRegion[r].deepest = d;
      byRegion[r].at = n.id;
    }
  }
  return Object.values(byRegion).sort((a, b) => b.deepest - a.deepest);
}

// How much the Fray raises each Weft and Pattern trial's plain par.
export function parSpread() {
  const rows = [];
  for (const [id, ways] of Object.entries(WEFT_PARS)) {
    for (const [way, charms] of Object.entries(ways)) {
      const p = charms[""];
      if (!p) continue;
      rows.push({ id, name: L.nodes[id]?.name ?? id, way, pars: p, rise: p[4] - p[0], pct: Math.round((100 * (p[4] - p[0])) / p[0]) });
    }
  }
  return rows;
}

// ---------- Flags ----------

export function flags(runs, eco, ledger, pock) {
  const out = [];
  const byKey = Object.fromEntries(runs.map((r) => [r.profile, r]));
  for (const r of runs) {
    if (!r.done && r.stuck?.why !== "stranded") out.push(`**${r.profile}** never finished: stuck at ${r.stuck?.at} on Beat ${r.stuck?.beat} (${(r.stuck?.blocked || []).map((b) => `${b.id}:${b.why}`).join(", ") || "nothing open"}).`);
    if (r.upgrades.length) out.push(`**${r.profile}** ran out of Thread and had to replay ${r.upgrades.length} trial(s) for ${r.upgrades.reduce((s, u) => s + u.gain, 0)} missing star(s) (eras ${[...new Set(r.upgrades.map((u) => u.era))].join(", ")}).`);
    if (r.marks.pattern && r.marks.pattern.fray >= M.FRAY_MAX) out.push(`**${r.profile}** reaches the Pattern already at Fray ${M.FRAY_MAX}: every Pattern trial is at its hardest.`);
    if (r.tightest && r.tightest < 0.6) out.push(`**${r.profile}**'s line never ran past ${Math.round(r.tightest * 100)}% of the Spool: the Spool barely binds.`);
  }
  for (const r of runs) {
    const weft = r.entries.filter((e) => e.era === 2);
    const calm = weft.filter((e) => e.fray === 0).length;
    if (weft.length && calm >= 0.8 * weft.length) {
      out.push(`**${r.profile}** entered ${calm} of ${weft.length} Weft trials at Fray 0: in the Weft the Fray hardly bites (Springs count double with the Mender, and two Ordeals lower it too).`);
    }
  }
  const glut = runs.filter((r) => r.done && r.threadEnd >= 20);
  if (glut.length) out.push(`Thread piles up: ${glut.map((r) => `${r.profile} ends with ${r.threadEnd}`).join(", ")} unspent, with nothing left to buy.`);
  const spare = runs.filter((r) => r.done && r.keysLeft >= 2);
  if (spare.length) out.push(`Keys to spare: ${spare.map((r) => `${r.profile} ${r.keysLeft}`).join(", ")} unused at the end.`);
  for (const r of runs) {
    const fi = r.marks.pattern?.frayIf;
    if (!fi) continue;
    const jump = Math.max(...Object.values(fi)) - Math.min(...Object.values(fi));
    if (jump >= 2) {
      out.push(`Changing Doctrine at the Gate of the Pattern moves the Fray at once: for ${r.profile} it would be ${DOCTRINE_KEYS.map((d) => `${fi[d]} (${d})`).join(", ")}. The Fray is recomputed from every Beat since the Gate at the new Doctrine's pace, so leaving the Patient Hand costs all the Beats it saved.`);
      break;
    }
  }
  for (const r of runs) {
    const ci = r.crossingIf;
    if (!ci || ci.swift === null) continue;
    const others = DOCTRINE_KEYS.filter((d) => d !== "swift" && ci[d] !== null).map((d) => ci[d]);
    if (others.length && ci.swift < 0.75 * Math.min(...others)) {
      out.push(`The Swift Hand counts in the Pattern: the Crossing's par for ${r.profile} is ${ci.swift} with it against ${Math.min(...others) === Math.max(...others) ? Math.min(...others) : `${Math.min(...others)}–${Math.max(...others)}`} without, and its cost (holding costs 1 more Thread) is nothing there, where holding is free.`);
      break;
    }
  }
  const fin = runs.filter((r) => r.done && r.profile.startsWith("thorough-") && r.profile !== "thorough-searching");
  if (fin.length >= 2) {
    const beats = fin.map((r) => r.beat);
    const lo = Math.min(...beats), hi = Math.max(...beats);
    if (hi > lo * 1.25) out.push(`Doctrines differ by more than 25% in total Beats (${lo}–${hi}).`);
  }
  for (const grip of [false, true]) {
    const sa = strandedAnchors({ grip });
    if (sa.stranded.length) out.push(`On the shortest Spool (${sa.spool}) ${sa.stranded.length} of the Pattern's ${sa.anchors} Anchors (${grip ? "with" : "without"} the Grip) have no walk to the Gate of the Pattern and back: ${sa.stranded.map((x) => x.id).join(", ")}. A player there with no laid line (a cut line, or no tie-off) is stranded: there is no Recall in the Pattern.`);
  }
  for (const r of runs) if (r.stuck?.why === "stranded") out.push(`**${r.profile}** was stranded at ${r.stuck.at} on Beat ${r.stuck.beat}: Spool ${r.stuck.spool} at Fray ${r.stuck.fray}, no laid line back to the Gate of the Pattern.`);
  // The Spool never runs shorter than SPOOL_MIN, whatever the Fray or the Doctrine.
  const shallow = pock.filter((p) => p.deepest > 0 && p.deepest <= SPOOL_MIN / 2);
  if (shallow.length) out.push(`The Spool never binds in ${shallow.map((p) => p.region).join(", ")}: no node is more than ${Math.max(...shallow.map((p) => p.deepest))} threads from an Anchor, and the Spool is never shorter than ${SPOOL_MIN}.`);
  const deep = pock.filter((p) => p.deepest > SPOOL_MIN);
  if (deep.length) out.push(`At its shortest (${SPOOL_MIN}) the Spool can't reach ${deep.map((p) => `${p.at} in ${p.region} (${p.deepest})`).join(", ")} straight from an Anchor.`);
  for (const k of ledger) {
    const supply = k.wardens + k.ordeals.length + k.locksmith;
    const needed = Math.max(0, ...runs.filter((r) => r.done).map((r) => r.untied.filter((pair) => k.knots.includes(pair)).length));
    if (supply !== k.knots.length) out.push(`Era ${k.era === 2 ? "II" : "III"}: ${supply} Keys can be earned against ${k.knots.length} Knots, of which the runs needed at most ${needed}.`);
  }
  void byKey;
  void eco;
  return out;
}

// ---------- Report ----------

const pad = (s, n) => String(s).padEnd(n);
const fmt = (n) => (n === Infinity || n === null || n === undefined ? "–" : String(n));

export function report(runs, { eco, ledger, pock, spread, fl, ms }) {
  const lines = [];
  const P = (s = "") => lines.push(s);
  P("# Loom balance report");
  P();
  P("Generated by `node scripts/loom-balance.mjs --write`. Do not edit by hand: rerun it after changing the Loom's map or rules, and read the flags at the end.");
  P();
  P("A bot plays the whole Loom from a fresh save, as each profile below, through all three eras and the Heart, then works out the Crossing's par. It knows the map (it never explores the Dark), takes the nearest thing it can do, clears every trial by every exit, leaves each era's gate and the Heart for last, unties a Knot only when a node needs it, fights a Drifter when it stands next to one, draws on a Spring within 3 Beats while the Fray is up and it has 12 Thread to spare after, brings no charms and takes no Snags. Its Beats are a lower bound for a careful player.");
  P();
  P("Profiles: **thorough** wins every relic and par; **steady** every relic, no pars; **hasty** only the win, but goes back for each Warden's relic (the Keys). Tutorial stars give 1 Thread per 12: 156 (all), 104, or 28 (just opened).");
  P();
  P("## The runs");
  P();
  P("| Profile | Doctrine | Tutorial ★ | Done | Beats: era I | Weft | Pattern | Total | Fray at Pattern | Fray at Heart | Fray max at | Thread min I / II / III | Thread left | Paid holds | Replays for ★ | Keys left | Drifters | Crossing par |");
  P("|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|");
  for (const r of runs) {
    const g = r.marks.gate, p = r.marks.pattern, h = r.marks.heart;
    const e1 = g ? g.beat : r.beat;
    const e2 = g && p ? p.beat - g.beat : null;
    const e3 = p && h ? h.beat - p.beat : null;
    P(`| ${r.profile} | ${r.doctrine} | ${r.stars} | ${r.done ? "yes" : "**no**"} | ${e1} | ${fmt(e2)} | ${fmt(e3)} | ${r.beat} | ${p ? p.fray : "–"} | ${h ? h.fray : "–"} | ${fmt(r.frayMaxBeat)} | ${fmt(r.minThread[1])} / ${fmt(r.minThread[2])} / ${fmt(r.minThread[3])} | ${r.threadEnd} | ${r.waits[1].paid + r.waits[2].paid} | ${r.upgrades.length ? `${r.upgrades.length} (${r.upgrades.reduce((s, u) => s + u.gain, 0)}★)` : 0} | ${r.keysLeft} of ${r.keysEarned} | ${r.drifters.length}/${L.drifters.length} | ${fmt(r.crossingPar)} |`);
  }
  P();
  P("Beats per era run from the start to the Gate, the Gate to the Gate of the Pattern, and on to clearing the Heart. Beats in the Pattern count half toward the Fray. \"Fray max at\" is the Beat the Fray first reached 4.");
  P();
  P("### Thread spent");
  P();
  P("| Profile | Earned | Nodes (and Snag tolls) | Holds | Doctrine changes | Mends | Spring draws | Left |");
  P("|---|---|---|---|---|---|---|---|");
  for (const r of runs) P(`| ${r.profile} | ${r.earned} | ${r.spend.nodes} | ${r.spend.holds} | ${r.spend.doctrine} | ${r.spend.mends} | ${r.spend.draws ?? 0} (${(r.draws ?? []).length}) | ${r.threadEnd} |`);
  P();
  P("### Waiting");
  P();
  P("Beats passed waiting, by era: free holds (in the Pattern, or with Stillness), replays of the trial the Needle stands on, holds paid for in Thread.");
  P();
  P("| Profile | Era I free / replay / paid | Weft | Pattern |");
  P("|---|---|---|---|");
  for (const r of runs) P(`| ${r.profile} | ${[1, 2, 3].map((e) => `${r.waits[e].free} / ${r.waits[e].replay} / ${r.waits[e].paid}`).join(" | ")} |`);
  P();
  P("### Changing Doctrine");
  P();
  P("The Fray at the moment the Gate of the Pattern opened, as it was and as it would be right after changing to each Doctrine there, and the Crossing's par under each Doctrine.");
  P();
  P(`| Profile | Fray at the Gate of the Pattern | ${DOCTRINE_KEYS.map((d) => `if ${d}`).join(" | ")} | Crossing par | ${DOCTRINE_KEYS.map((d) => `if ${d}`).join(" | ")} |`);
  P(`|---|---|${DOCTRINE_KEYS.map(() => "---").join("|")}|---|${DOCTRINE_KEYS.map(() => "---").join("|")}|`);
  for (const r of runs) {
    const fi = r.marks.pattern?.frayIf ?? {};
    const ci = r.crossingIf ?? {};
    P(`| ${r.profile} | ${fmt(r.marks.pattern?.fray)} | ${DOCTRINE_KEYS.map((d) => fmt(fi[d])).join(" | ")} | ${fmt(r.crossingPar)} | ${DOCTRINE_KEYS.map((d) => fmt(ci[d])).join(" | ")} |`);
  }
  const took = runs.filter((r) => r.tookSearching);
  for (const r of took) {
    P();
    P(`**${r.profile}** took the Searching Hand on Beat ${r.tookSearching.beat}: the Fray went from ${r.tookSearching.frayBefore} to ${r.tookSearching.frayAfter} at once.` +
      (r.gaveUpSearching ? ` Out of the line's reach, it walked back and gave it up on Beat ${r.gaveUpSearching.beat} (Fray ${r.gaveUpSearching.fray}).` : ""));
  }
  P();
  const stallRuns = runs.filter((r) => Object.keys(r.stalls).length);
  if (stallRuns.length) {
    P("### Short of Thread");
    P();
    P("Nodes the bot could reach but not pay for, at some point, and by how much at worst (it then did something else first).");
    P();
    for (const r of stallRuns) {
      const top = Object.entries(r.stalls).sort((a, b) => b[1] - a[1]).slice(0, 8);
      P(`- **${r.profile}**: ${top.map(([id, d]) => `${id} (${L.nodes[id].kind}, ${d} short)`).join(", ")}`);
    }
    P();
  }
  const ref = runs.find((r) => r.profile === "thorough-patient" && r.done) || runs.find((r) => r.done);
  if (ref) {
    P(`## The Fray at each trial (${ref.profile})`);
    P();
    P("The Fray when the bot first entered each Weft and Pattern trial, and the trial's plain par (no charm) then and at Fray 0.");
    P();
    P("| Trial | Era | Beat | Approach | Fray | Par then | Par at Fray 0 |");
    P("|---|---|---|---|---|---|---|");
    for (const e of ref.entries) P(`| ${e.name} (${e.id}) | ${e.era === 2 ? "II" : "III"} | ${e.beat} | ${e.approach ?? "–"} | ${e.fray} | ${fmt(e.par)} | ${fmt(e.par0)} |`);
    P();
    P("Trials first entered at each Fray level (0 · 1 · 2 · 3 · 4), per profile, in the Weft and in the Pattern:");
    P();
    P("| Profile | Weft | Pattern |");
    P("|---|---|---|");
    const spread = (r, era) => [0, 1, 2, 3, 4].map((f) => r.entries.filter((e) => e.era === era && e.fray === f).length).join(" · ");
    for (const r of runs.filter((x) => x.done)) P(`| ${r.profile} | ${spread(r, 2)} | ${spread(r, 3)} |`);
    P();
  }
  P("## The map's numbers");
  P();
  P("### Thread by era");
  P();
  P("What it costs to weave every node of an era (with the Thrift root: 1 less for anything over 1), against the most the era can pay: three stars a trial, caches and vaults (1 more each in eras II and III with the Thrifty Hand), and Drifters. Era I also has the tutorial stars (up to " + eco.tutorial + ") and the Tithe root (" + eco.tithe + " once all four era I seals are held).");
  P();
  P("| Era | Nodes | Trials | Cost | With Thrift | Trial stars (max) | Caches | Vaults | Thrifty extra | Drifters |");
  P("|---|---|---|---|---|---|---|---|---|---|");
  for (const [e, x] of Object.entries(eco.eras)) {
    P(`| ${["", "I", "II", "III"][e]} | ${x.nodes} | ${x.trials} | ${x.cost} | ${x.costThrift} | ${x.income.win + x.income.relic + x.income.par} | ${x.income.caches} | ${x.income.vaults} | ${x.income.thrifty} | ${x.income.drifters} |`);
  }
  P();
  P("Where the cost goes:");
  P();
  for (const [e, x] of Object.entries(eco.eras)) {
    P(`- Era ${["", "I", "II", "III"][e]}: ${Object.entries(x.kinds).map(([k, v]) => `${v.count} ${k} × ${v.each} = ${v.total}`).join(", ")}`);
  }
  P();
  P("### Keys and Knots");
  P();
  P("| Era | Warden relics | Ordeals | Locksmith | Keys | Knots | Heart Knots (Pattern seals) |");
  P("|---|---|---|---|---|---|---|");
  for (const k of ledger) P(`| ${k.era === 2 ? "II" : "III"} | ${k.wardens} | ${k.ordeals.join(", ") || "–"} | ${k.locksmith} | ${k.wardens + k.ordeals.length + k.locksmith} | ${k.knots.length} (${k.knots.join(", ")}) | ${k.heart.length} |`);
  P();
  P("Knots the bot untied (only when a node needed one):");
  P();
  for (const r of runs) P(`- **${r.profile}**: ${r.untied.join(", ") || "none"}`);
  P();
  P("### Spool and pockets");
  P();
  P(`The Spool is ${SPOOL} lengths, ${SPOOL_FRAY} fewer for each Fray level above 1, ${WARDEN_SPOOL} more per Pattern Warden's first relic, ${BOBBIN_SPOOL} more with the Bobbin, ${SEARCHING_SPOOL} fewer with the Searching Hand, and never fewer than ${SPOOL_MIN}. The deepest node of each region, counted in threads from the nearest Anchor (every set open, floats one step):`);
  P();
  P("| Region | Nodes | Anchors | Deepest | At |");
  P("|---|---|---|---|---|");
  for (const p of pock) P(`| ${p.region} | ${p.nodes} | ${p.anchors} | ${p.deepest}${p.unreached ? ` (+${p.unreached} unreached)` : ""} | ${p.at ?? "–"} |`);
  P();
  {
    const sa = [false, true].map((grip) => strandedAnchors({ grip }));
    const n = sa.map((x) => x.stranded.length);
    P(`Anchor to Anchor: on the shortest Spool (${SPOOL_MIN}), with no laid lines, ${n[0] || n[1] ? `${n[0]} (without the Grip) and ${n[1]} (with it) of the Pattern's ${sa[0].anchors} Anchors have no walk to the Gate of the Pattern and back.` : `every one of the Pattern's ${sa[0].anchors} Anchors has a walk to the Gate of the Pattern and back, with or without the Grip, so no one can be stranded.`}`);
  }
  P();
  P("What the runs used: longest line, shortest Spool, and the line's largest share of the Spool (over 100% when the Fray rose and shortened the Spool under a line already paid out), and how many nodes were ever reachable but out of the line's reach.");
  P();
  P("| Profile | Longest line | Shortest Spool | Line ÷ Spool, at most | Out of reach |");
  P("|---|---|---|---|---|");
  for (const r of runs) P(`| ${r.profile} | ${r.maxLine} | ${fmt(r.minSpool)} | ${Math.round(r.tightest * 100)}% | ${r.spoolBlocked} |`);
  P();
  P("### How much the Fray raises pars");
  P();
  P("Plain par (no charm) at Fray 0 and 4 for every Weft and Pattern trial approach. Averages: " +
    `${Math.round(spread.reduce((s, r) => s + r.pct, 0) / spread.length)}% higher at Fray 4; ` +
    `largest rises: ${[...spread].sort((a, b) => b.pct - a.pct).slice(0, 5).map((r) => `${r.name} ${r.way === "_" ? "" : `(${r.way}) `}${r.pars[0]}→${r.pars[4]}`).join(", ")}; ` +
    `flattest: ${[...spread].sort((a, b) => a.pct - b.pct).slice(0, 5).map((r) => `${r.name} ${r.way === "_" ? "" : `(${r.way}) `}${r.pars[0]}→${r.pars[4]}`).join(", ")}.`);
  P();
  P("## Flags");
  P();
  if (fl.length) for (const f of fl) P(`- ${f}`);
  else P("Nothing out of line.");
  P();
  P(`Fray rules: one level every ${FRAY_EVERY} Beats after the Gate (${FRAY_PATIENT} with the Patient Hand), Pattern Beats count 1/${PATTERN_SLOW}; a Doctrine change costs ${DOCTRINE_CHANGE} Thread. The runs took ${(ms / 1000).toFixed(1)} s.`);
  return lines.join("\n") + "\n";
}

// ---------- Main ----------

async function main() {
  const args = process.argv.slice(2);
  const only = args.includes("--profile") ? args[args.indexOf("--profile") + 1] : null;
  const list = PROFILES.filter((p) => (only ? p.key === only : args.includes("--quick") ? QUICK.includes(p.key) : true));
  if (!list.length) throw new Error(`no profile ${only}; try ${PROFILES.map((p) => p.key).join(", ")}`);
  const t0 = Date.now();
  const verbose = args.includes("--verbose");
  if (args.includes("--json")) {
    process.stdout.write(JSON.stringify(play(list[0], { verbose: false })));
    return;
  }
  // Each profile in its own process, a few at a time: a run takes a minute or two.
  const one = (p) =>
    verbose || list.length === 1
      ? Promise.resolve(play(p, { verbose }))
      : new Promise((resolve, reject) => {
          const child = spawn(process.execPath, [fileURLToPath(import.meta.url), "--json", "--profile", p.key], { stdio: ["ignore", "pipe", "inherit"] });
          let out = "";
          child.stdout.on("data", (d) => (out += d));
          child.on("close", (code) => (code === 0 ? resolve(JSON.parse(out)) : reject(new Error(`${p.key} failed (${code})`))));
        });
  const runs = new Array(list.length);
  let next = 0;
  const lanes = Array.from({ length: Math.min(list.length, Math.max(1, availableParallelism())) }, async () => {
    while (next < list.length) {
      const i = next++;
      const t = Date.now();
      const r = await one(list[i]);
      runs[i] = r;
      const g = r.marks.gate, pt = r.marks.pattern, h = r.marks.heart;
      console.log(
        `${pad(r.profile, 20)} ${r.done ? "done" : "STUCK"}  beats ${pad(r.beat, 4)} (I ${g?.beat ?? "–"}, II ${g && pt ? pt.beat - g.beat : "–"}, III ${pt && h ? h.beat - pt.beat : "–"})` +
          `  fray@pattern ${pt?.fray ?? "–"}  thread left ${pad(r.threadEnd, 3)} replays★ ${r.upgrades.length}  keys left ${r.keysLeft}  crossing par ${fmt(r.crossingPar)}  ${((Date.now() - t) / 1000).toFixed(0)}s`,
      );
    }
  });
  await Promise.all(lanes);
  const eco = economy();
  const ledger = keyLedger();
  const pock = pockets();
  const spread = parSpread();
  const fl = flags(runs, eco, ledger, pock);
  console.log("\nFlags:");
  for (const f of fl) console.log(" -", f.replace(/\*\*/g, ""));
  if (!fl.length) console.log(" (none)");
  if (args.includes("--write")) {
    const path = fileURLToPath(new URL("../docs/LOOM_BALANCE.md", import.meta.url));
    writeFileSync(path, report(runs, { eco, ledger, pock, spread, fl, ms: Date.now() - t0 }));
    console.log(`\nWrote ${path}`);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
