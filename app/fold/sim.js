// Fold: the rules. Pure and deterministic: no DOM, no clock, no randomness.
// A run is a plain object; every action returns a new one and leaves its
// input alone. See docs/FOLD_PLAN.md for the design and the rules in full.
import {
  BEATS, PORTS, SLOTS, START, RES, RES_IDS, KINDS, BUILDABLE, SITES, SITE, TUTORIAL, MAX_TURNS, EVENTS,
  INVENTION_NAMES, UPGRADES, UNLOCKABLE, TOPOLOGY, WONDERS, WONDER_IDS, CAMPAIGN_UNLOCKS, BURST,
  ALL_SITES, COLS, ROWS, MAX_COLS, MAX_ROWS, WEAR, NEST_CLEAR, MITE_WEAR, CHIME_BEATS, MOMENT_MAX,
} from "./content.js";

export const INSTALL_COST = 1;
const FOLDABLE = new Set(["binder", "tuner", "splitter", "synchronizer", "press", "relay", "fold"]);

const clone = (v) => JSON.parse(JSON.stringify(v));

// A new run on `plan` (the tutorial unless given): its fixtures and turns.
export function newRun(plan = TUTORIAL) {
  const st = {
    plan: clone(plan),
    turn: 1,
    phase: "play", // play, won or lost
    insight: Number.isInteger(plan.insight) ? plan.insight : START.insight,
    stability: maxStability({ plan }),
    acted: false, // the turn's one major change has been made
    upgraded: false, // the turn's one link upgrade has been made
    overtime: false, // Overtime was bought this turn
    overtimes: 0, // times Overtime was bought this run
    deep: {}, // source id -> how many times it was Deepened (1.15.0)
    studied: [], // unlocks Studied early (1.15.0)
    slots: baseSlots({ plan }), // processing parts the network holds; Expand adds one
    nodes: {}, // site -> { kind, uid, inv? }
    links: [], // { from, to, filter }, in the order each node sends
    held: {}, // site -> [res], what Reservoirs kept from the last turn
    charged: {}, // "from>to" -> [res], what Capacitive links kept from the last turn
    folded: 0, // how deep the invention folded this turn is (0: no fold)
    kept: {}, // "from:at:res" -> how many turns running a kept-up goal has been met
    inventions: [], // folded this run
    lastRun: null, // the last execution, for folding: { turn, ops, toks }
    log: [], // one entry per turn played
    uid: 1,
  };
  if (plan.kind !== "campaign") return st;
  // A campaign job (1.20.0): Order Books filled so far, changes spent in a
  // Restoration, and what its stars are judged on.
  st.books = {};
  st.changes = 0;
  st.stats = freshStats();
  // The Steamworks (1.21.0): each Boiler's Pressure, and the turn a burst
  // Boiler stays cold.
  st.pressure = {};
  st.cold = {};
  for (const f of boilersOf(st)) if (Number.isInteger(plan.pressure?.[f.id])) st.pressure[f.id] = Math.min(BURST - 1, plan.pressure[f.id]);
  // Lantern Row (1.22.0): each part's Wear, by uid.
  st.wear = {};
  // The Undercroft (1.23.0): the Oil each Nest has taken.
  st.nests = {};
  // The Belltower (1.24.0): what each Echo heard last turn, by uid, and in
  // a job with a Chronometer, the Moments banked.
  st.echo = {};
  if (rewinds(st)) st.moments = 0;
  const pre = plan.prebuilt;
  if (pre) {
    for (const [site, n] of Object.entries(pre.nodes || {})) st.nodes[site] = { kind: n.kind, uid: st.uid++, ...(n.riveted ? { riveted: true } : {}) };
    for (const l of pre.links || []) {
      st.links.push({ from: l.from, to: l.to, filter: l.filter || null, up: l.up || null, ...(l.wait ? { wait: l.wait } : {}), ...(l.riveted ? { riveted: true } : {}) });
    }
  }
  if (plan.fog) {
    st.found = [...firstSeen(st)].filter((x) => onBoard(st, x)).sort();
    discover(st);
  }
  if (rewinds(st)) st.mark = snapshot(st);
  return st;
}

// What a campaign job's stars are judged on (1.20.0).
export const freshStats = () => ({
  peak: 0, relays: 0, lost: 0, rejected: 0, missed: 0, rhythmMissed: 0, sold: 0, stalls: [], moves: 0, linksAdded: 0, firstFold: 0, books: {},
  delivered: 0, steamLost: 0, steamLeft: 0, pressurePeak: 0, bursts: 0,
  fine: 0, plain: 0, seized: 0, oiled: 0, carried: 0, nightLit: 0, nights: 0, fineAt: [],
  chewed: 0, chewedTwice: 0, chews: [], shapesPeak: 0, nexusTurns: 0, foundAt: {}, cleared: {},
  rewinds: 0, banked: 0, echoed: 0, beat4: 0, beat4Turns: 0,
});
// The board a run is played on (1.22.0): a campaign job may be wider or
// deeper than four by four. Every other run keeps the standard board.
export function boardOf(st) {
  const b = st.plan.board || {};
  const fit = (v, d, max) => (Number.isInteger(v) && v >= d && v <= max ? v : d);
  return { cols: fit(b.cols, COLS, MAX_COLS), rows: fit(b.rows, ROWS, MAX_ROWS) };
}
export const onBoard = (st, site) => {
  const s = SITE[site];
  if (!s) return false;
  if (s.deck && !st.plan.decks) return false;
  const b = boardOf(st);
  return s.c < b.cols && s.r < b.rows;
};
// Decks (1.23.0): 0 the upper, 1 the lower. Links stay on their deck.
export const deckOf = (site) => SITE[site]?.deck || 0;
export const boardSites = (st) => ALL_SITES.filter((s) => onBoard(st, s.id));
// Day and Night (1.22.0): a campaign turn may be a night. Lanterns take only
// at night, Skylights give only by day.
export const isNight = (st, t = st.turn) => Boolean(turnDef(st, t)?.night);
// The Fourth Beat (1.24.0): a turn that chimes has four beats, not three.
export const chimes = (st, t = st.turn) => Boolean(turnDef(st, t)?.chime);
export const beatsOf = (st, t = st.turn) => (chimes(st, t) ? CHIME_BEATS : BEATS);
// Wear (1.22.0): each part's wear, by its uid, in a job that has Wear.
export const wearOf = (st, node) => (st.plan.wear && node ? st.wear?.[node.uid] || 0 : 0);
export const wears = (node) => Boolean(node) && (node.kind === "fold" || Boolean(KINDS[node.kind]?.recipe) || Boolean(KINDS[node.kind]?.grind));
// An invention is well made: it seizes at twice the Wear.
export const wearLimit = (node) => (node?.kind === "fold" ? WEAR * 2 : WEAR);
export const isSeized = (st, node) => Boolean(st.plan.wear) && wears(node) && wearOf(st, node) >= wearLimit(node);
// Where a run's network starts: a campaign job may hold more parts (1.21.0).
export const baseSlots = (st) => (Number.isInteger(st.plan.slots) ? st.plan.slots : SLOTS);
// The Boilers on the board (1.21.0, campaign only).
export const boilersOf = (st) => st.plan.features.filter((f) => f.boiler);
export const pressureOf = (st, id) => st.pressure?.[id] || 0;
// Whether a resource can turn up in this run at all: Steam only with a
// Boiler, Alloy only with a Press. Seeded runs never have either.
export const pressureAfter = (st, f, left) => (left > 0 ? pressureOf(st, f.id) + left : Math.max(0, pressureOf(st, f.id) - 1));
export function resInPlay(st, res) {
  if (res === "steam") return st.plan.features.some((f) => f.res === "steam" || f.accepts?.includes("steam"));
  if (res === "alloy") return unlockTurn(st, "press") !== null || st.plan.features.some((f) => f.accepts?.includes("alloy"));
  if (res === "oil") return st.plan.features.some((f) => f.res === "oil");
  return Boolean(RES[res]);
}

// The most Stability a run can have: a campaign job may give more (the
// assist), or less.
export const maxStability = (st) => (Number.isInteger(st.plan.stability) ? st.plan.stability : START.stability);

export const runLength = (st) => st.plan.turns.length;

// The turn a new part or link upgrade becomes available, or null if this
// run never offers it (the tutorial, and runs made before 1.8.0).
export const unlockTurn = (st, key) => (Number.isInteger(st.plan.unlocks?.[key]) ? st.plan.unlocks[key] : null);
export const isUnlocked = (st, key) => {
  const t = unlockTurn(st, key);
  return t !== null && (t <= st.turn || Boolean(st.studied?.includes(key)));
};
export function lockedWhy(st, key, name) {
  const t = unlockTurn(st, key);
  return t === null ? `This run has no ${name}.` : `The ${name} comes on turn ${t}.`;
}
export const turnDef = (st, turn = st.turn) => st.plan.turns[Math.min(turn, runLength(st)) - 1];

// ---------- What stands where ----------

export const isActive = (feature, turn) => feature.from <= turn;
// A Shaft (1.23.0) stands at two sites: its mouth (`site`) on one deck and
// its foot (`to`) on the other.
export const featureAt = (st, site) => st.plan.features.find((f) => f.site === site || f.to === site) || null;
export const featureById = (st, id) => st.plan.features.find((f) => f.id === id) || null;

// What a site holds now: a fixture (live or still to come), a built node, or nothing.
export function siteInfo(st, site) {
  const f = featureAt(st, site);
  if (f) return { feature: f, live: isActive(f, st.turn) };
  const n = st.nodes[site];
  return n ? { node: n } : {};
}

export function inventionOf(st, id) {
  return st.inventions.find((i) => i.id === id) || null;
}

// The recipe a built node runs, or null for parts that pass tokens on.
export function recipeOf(st, node) {
  if (node.kind === "fold") {
    const inv = inventionOf(st, node.inv);
    return inv ? { in: inv.in, out: inv.out } : null;
  }
  return KINDS[node.kind]?.recipe || null;
}

export function nodeName(st, node) {
  if (node.kind === "fold") return inventionOf(st, node.inv)?.name || "Invention";
  return KINDS[node.kind].name;
}

export const portsUsed = (st, site) => st.links.filter((l) => l.from === site || l.to === site).length;
export const slotsUsed = (st) => Object.values(st.nodes).filter((n) => n.kind === "fold" || KINDS[n.kind]?.slot).length;
export const outsOf = (st, site) => st.links.filter((l) => l.from === site);
export const linkIndex = (st, from, to) => st.links.findIndex((l) => l.from === from && l.to === to);

function canSend(st, site) {
  const i = siteInfo(st, site);
  if (i.feature) return i.live && (i.feature.kind === "source" || (i.feature.kind === "shaft" && i.feature.to === site));
  return Boolean(i.node);
}

function canReceive(st, site) {
  const i = siteInfo(st, site);
  if (i.feature) return i.live && (i.feature.kind === "terminal" || (i.feature.kind === "shaft" && i.feature.site === site));
  return Boolean(i.node);
}

// ---------- Fog (1.23.0) ----------
// In a job with `plan.fog`, a site is unknown until it is found, and
// nothing can be built on it or linked to it. What can be seen from the
// start: every fixture that isn't `hidden`, and the sites next to the
// sources and Shafts. Building next to a site finds it, as does a link to a
// site next to it; a Lantern finds everything two sites round. Once found,
// a site stays found.
// A turn marked `lift` (1.24.0) lifts the fog for good.
export const foggy = (st) => Boolean(st.plan.fog) && !st.plan.turns.slice(0, st.turn).some((t) => t.lift);
const ring = (site, n) => {
  let seen = new Set([site]);
  let edge = [site];
  for (let k = 0; k < n; k++) {
    edge = edge.flatMap((x) => NEIGHBOURS[x]).filter((x) => !seen.has(x));
    edge.forEach((x) => seen.add(x));
  }
  return [...seen];
};
function firstSeen(st) {
  const out = new Set(Array.isArray(st.plan.fog?.open) ? st.plan.fog.open : []);
  for (const f of st.plan.features) {
    if (f.hidden) continue;
    for (const at of [f.site, f.to].filter(Boolean)) {
      out.add(at);
      if (f.kind === "source" || f.kind === "shaft") NEIGHBOURS[at].forEach((x) => out.add(x));
    }
  }
  return out;
}
export function seenSites(st) {
  const out = new Set(st.found || []);
  for (const [site, n] of Object.entries(st.nodes)) ring(site, KINDS[n.kind]?.light || 1).forEach((x) => out.add(x));
  for (const l of st.links) for (const end of [l.from, l.to]) ring(end, 1).forEach((x) => out.add(x));
  return new Set([...out].filter((x) => onBoard(st, x)));
}
export const isSeen = (st, site) => !foggy(st) || seenSites(st).has(site);
const FOG = "That site is still in the fog.";
// Keep what is found: after anything that can find more.
function discover(next) {
  if (!foggy(next)) return next;
  const seen = seenSites(next);
  next.found = [...seen].sort();
  if (next.stats) {
    for (const f of next.plan.features) if (f.hidden && !next.stats.foundAt[f.id] && seen.has(f.site)) next.stats.foundAt[f.id] = next.turn;
  }
  return next;
}

// ---------- Construction (one major change a turn) ----------

function playing(st) {
  return st.phase === "play" ? null : "This run is over.";
}

// ---------- Restorations (1.20.0) ----------
// A Restoration job has a budget of changes for the whole job instead of one
// a turn, and every edit counts: building, linking, unlinking, a filter, a
// wait, the order a part sends in. Riveted parts and links were there when
// you arrived: they can be upgraded, never moved, taken down or rewired.
export const budgeted = (st) => Number.isInteger(st.plan.budget);
export const changesLeft = (st) => (budgeted(st) ? st.plan.budget - (st.changes || 0) : null);
const NO_CHANGES = "No changes left. Run it as it stands, or undo.";
const TURN_DONE = "You've made this turn's change. Run the turn, or undo.";
// Why the turn's change can't be made: a spent budget, or a change made.
function changeWhy(st) {
  if (budgeted(st)) return changesLeft(st) > 0 ? null : NO_CHANGES;
  return st.acted ? TURN_DONE : null;
}
// Why a free edit (a link, a filter...) can't be made: in a Restoration it
// costs a change.
function editWhy(st) {
  return budgeted(st) && changesLeft(st) <= 0 ? NO_CHANGES : null;
}
// Record a change on the new state: the turn's change, or one of the budget.
function spend(next, { major = true } = {}) {
  if (budgeted(next)) next.changes = (next.changes || 0) + 1;
  else if (major) next.acted = true;
}
const RIVETED_PART = "It's riveted in place: it can't be moved, taken down or folded.";
const RIVETED_LINK = "That link is riveted: it can be upgraded, not rewired.";
const HELD = "A riveted link holds it: it can't be taken down or folded.";
export const isRiveted = (st, site) => Boolean(st.nodes[site]?.riveted);
// A part a riveted link is fixed to stays where it is, as the link does.
const heldWhy = (st, site) => (isRiveted(st, site) ? RIVETED_PART : st.links.some((l) => l.riveted && (l.from === site || l.to === site)) ? HELD : null);
export function linkEditWhy(st, index) {
  const l = st.links[index];
  if (!l) return "No such link.";
  if (l.riveted) return RIVETED_LINK;
  return editWhy(st) || playing(st);
}
export function demolishCheck(st, site) {
  if (!st.nodes[site]) return "Nothing to take down.";
  return heldWhy(st, site) || editWhy(st) || playing(st);
}

export function buildCheck(st, site, kind) {
  const k = KINDS[kind];
  if (!k || !BUILDABLE.includes(kind)) return "Unknown part.";
  if (k.unlock && !isUnlocked(st, kind)) return lockedWhy(st, kind, k.name);
  if (kind === "relay" && st.plan.noRelays) return "This job has no Relays.";
  if (!onBoard(st, site) || featureAt(st, site)) return "Nothing can be built there.";
  if (!isSeen(st, site)) return FOG;
  if (st.nodes[site]) return "That site is taken.";
  if (k.minor ? editWhy(st) : changeWhy(st)) return k.minor ? editWhy(st) : changeWhy(st);
  if (st.insight < k.cost) return `Needs ${k.cost} Insight.`;
  if (k.slot && slotsUsed(st) >= st.slots) return `The network holds ${st.slots} processing parts.`;
  return playing(st);
}

export function build(st, site, kind) {
  const why = buildCheck(st, site, kind);
  if (why) throw new Error(why);
  const next = clone(st);
  next.nodes[site] = { kind, uid: next.uid++ };
  next.insight -= KINDS[kind].cost;
  spend(next, { major: !KINDS[kind].minor });
  if (next.stats && kind === "relay") next.stats.relays += 1;
  return discover(next);
}

export function installCheck(st, site, invId) {
  if (!inventionOf(st, invId)) return "Unknown invention.";
  if (!onBoard(st, site) || featureAt(st, site)) return "Nothing can be built there.";
  if (!isSeen(st, site)) return FOG;
  if (st.nodes[site]) return "That site is taken.";
  if (changeWhy(st)) return changeWhy(st);
  if (st.insight < INSTALL_COST) return `Needs ${INSTALL_COST} Insight.`;
  if (slotsUsed(st) >= st.slots) return `The network holds ${st.slots} processing parts.`;
  return playing(st);
}

export function install(st, site, invId) {
  const why = installCheck(st, site, invId);
  if (why) throw new Error(why);
  const next = clone(st);
  next.nodes[site] = { kind: "fold", inv: invId, uid: next.uid++ };
  next.insight -= INSTALL_COST;
  spend(next);
  return discover(next);
}

// Expand: room for one more processing part. Growing wider costs more each
// time; growing deeper (folding) frees slots instead.
export const EXPAND_MAX = SLOTS + 3;
export const expandMax = (st) => baseSlots(st) + 3;
export const expandCost = (st) => 3 + 2 * (st.slots - baseSlots(st));

export function expandCheck(st) {
  if (st.plan.noExpand) return "This job can't grow wider.";
  if (changeWhy(st)) return changeWhy(st);
  if (st.slots >= expandMax(st)) return `The network can't grow past ${expandMax(st)} parts.`;
  if (st.insight < expandCost(st)) return `Needs ${expandCost(st)} Insight.`;
  return playing(st);
}

export function expand(st) {
  const why = expandCheck(st);
  if (why) throw new Error(why);
  const next = clone(st);
  next.insight -= expandCost(st);
  next.slots += 1;
  spend(next);
  return next;
}

// Overtime: once the turn's change is made, Insight buys one more, once a
// turn. It is dear, and dearer each time in a run.
export const OVERTIME_COST = 6;
export const OVERTIME_STEP = 3;
export const overtimeCost = (st) => OVERTIME_COST + OVERTIME_STEP * (st.overtimes || 0);

export function overtimeCheck(st) {
  if (st.phase !== "play") return playing(st);
  if (budgeted(st)) return "A Restoration has its own count of changes.";
  if (st.overtime) return "You've bought Overtime this turn.";
  if (!st.acted) return "Make this turn's change first.";
  if (st.insight < overtimeCost(st)) return `Needs ${overtimeCost(st)} Insight.`;
  return null;
}

export function overtime(st) {
  const why = overtimeCheck(st);
  if (why) throw new Error(why);
  const next = clone(st);
  next.insight -= overtimeCost(st);
  next.overtimes = (st.overtimes || 0) + 1;
  next.overtime = true;
  next.acted = false;
  return next;
}

// Moving a part to an empty site costs a little Insight and isn't the
// turn's change: it keeps its links (and their upgrades and filters), what
// it holds, a Catalyst's Signal, and its claim to have worked last turn, so
// it can still be folded. Where a part stands matters only for the
// Catalyst's neighbours.
// ---------- Growth (1.15.0) ----------

// Deepen a source: it gives one more every turn for the rest of the run.
// It is the turn's change, and dearer each time in a run.
export const DEEPEN_COST = 8;
export const DEEPEN_STEP = 6;
export const DEEPEN_MAX = 2; // a source at most
export const SUPPLY_MAX = 9;
export const deepenCost = (st) => DEEPEN_COST + DEEPEN_STEP * Object.values(st.deep || {}).reduce((a, b) => a + b, 0);
// What a source gives this turn: the plan's supply and what it was
// Deepened by, unless a Drought dries it.
export function supplyOf(st, f, t = st.turn) {
  const turn = turnDef(st, t);
  const base = turn.supply[f.id] || 0;
  if (turn.event?.kind === "drought" && turn.event.at === f.id) return 0;
  if (f.boiler && st.cold?.[f.id] === t) return 0; // burst last turn
  if (f.day && isNight(st, t)) return 0; // a Skylight, at night
  return Math.min(SUPPLY_MAX, base + (st.deep?.[f.id] || 0));
}

export function deepenCheck(st, id) {
  if (st.phase !== "play") return playing(st);
  const f = st.plan.features.find((x) => x.id === id);
  if (!f || f.kind !== "source" || !isActive(f, st.turn)) return "Only a source that's here can be Deepened.";
  if ((st.deep?.[id] || 0) >= DEEPEN_MAX) return `The ${f.name} is as deep as it goes.`;
  if (changeWhy(st)) return changeWhy(st);
  if (st.insight < deepenCost(st)) return `Needs ${deepenCost(st)} Insight.`;
  return null;
}

export function deepen(st, id) {
  const why = deepenCheck(st, id);
  if (why) throw new Error(why);
  const next = clone(st);
  next.insight -= deepenCost(st);
  next.deep = { ...(st.deep || {}), [id]: (st.deep?.[id] || 0) + 1 };
  spend(next);
  return next;
}

// Study ahead: something that arrives later in the run, now. Not the turn's
// change; it costs STUDY_COST for each turn early.
export const STUDY_COST = 2;
export const studyCost = (st, key) => STUDY_COST * Math.max(1, (unlockTurn(st, key) ?? st.turn) - st.turn);
export function studyCheck(st, key) {
  if (st.phase !== "play") return playing(st);
  if (unlockTurn(st, key) === null) return "This run doesn't have it.";
  if (isUnlocked(st, key)) return "It's here already.";
  if (st.insight < studyCost(st, key)) return `Needs ${studyCost(st, key)} Insight.`;
  return null;
}

export function study(st, key) {
  const why = studyCheck(st, key);
  if (why) throw new Error(why);
  const next = clone(st);
  next.insight -= studyCost(st, key);
  next.studied = [...(st.studied || []), key];
  return next;
}

export const MOVE_COST = 1;

export function moveCheck(st, from, to) {
  if (!st.nodes[from]) return "Nothing to move.";
  if (heldWhy(st, from)) return heldWhy(st, from);
  if (editWhy(st)) return editWhy(st);
  if (from === to) return "It's there already.";
  if (!onBoard(st, to) || featureAt(st, to)) return "Nothing can stand there.";
  if (!isSeen(st, to)) return FOG;
  // A part with links goes with them, so it stays on its deck.
  if (deckOf(from) !== deckOf(to) && st.links.some((l) => l.from === from || l.to === from)) return "Its links stay on its deck: unlink it first, or move it on this deck.";
  if (st.nodes[to]) return "That site is taken.";
  if (st.phase !== "play") return playing(st);
  if (st.insight < MOVE_COST) return `Needs ${MOVE_COST} Insight.`;
  return null;
}

export function move(st, from, to) {
  const why = moveCheck(st, from, to);
  if (why) throw new Error(why);
  const next = clone(st);
  const at = (s) => (s === from ? to : s);
  next.insight -= MOVE_COST;
  next.nodes[to] = next.nodes[from];
  delete next.nodes[from];
  if (next.held[from]) {
    next.held[to] = next.held[from];
    delete next.held[from];
  }
  next.links = next.links.map((l) => ({ ...l, from: at(l.from), to: at(l.to) }));
  next.charged = Object.fromEntries(Object.entries(next.charged).map(([key, list]) => [key.split(">").map(at).join(">"), list]));
  spend(next, { major: false });
  if (next.stats) next.stats.moves += 1;
  const uid = next.nodes[to].uid;
  if (next.lastRun) next.lastRun.ops = next.lastRun.ops.map((op) => (op.site === from && op.uid === uid ? { ...op, site: to } : op));
  return discover(next);
}

// Taking a part down is free, and gives nothing back.
export function demolish(st, site) {
  const why = demolishCheck(st, site);
  if (why) throw new Error(why);
  const next = clone(st);
  spend(next, { major: false });
  delete next.nodes[site];
  delete next.held[site];
  next.links = next.links.filter((l) => l.from !== site && l.to !== site);
  dropCharge(next, (key) => key.split(">").includes(site));
  return next;
}

// What a Capacitive link kept is keyed by its ends.
export const linkKey = (l) => `${l.from}>${l.to}`;
function dropCharge(st, test) {
  for (const key of Object.keys(st.charged)) if (test(key)) delete st.charged[key];
}

// Sites next to each other on the board, for the Catalyst.
// Every site's neighbours, on any board (1.22.0: ALL_SITES, in the order
// the standard board always had them, so a 4×4 run sees the same lists).
// The lower deck's sites (1.23.0) are next only to each other.
export const NEIGHBOURS = Object.fromEntries(ALL_SITES.map((a) => [a.id, ALL_SITES.filter((b) => b !== a && (a.deck || 0) === (b.deck || 0) && Math.hypot(a.x - b.x, a.y - b.y) < 1.1).map((b) => b.id)]));

// ---------- Wiring (free) ----------

export function linkCheck(st, from, to) {
  if (from === to) return "A part can't link to itself.";
  if (![from, to].every((x) => isSeen(st, x))) return FOG;
  if (deckOf(from) !== deckOf(to)) return "A link can't join the two decks: send it down a Shaft.";
  for (const [site, role] of [[from, "send"], [to, "take"]]) {
    const i = siteInfo(st, site);
    if (i.node && KINDS[i.node.kind]?.still) return `A ${KINDS[i.node.kind].name} takes no links.`;
    if (i.feature && !i.live) return `The ${i.feature.name} arrives on turn ${i.feature.from}.`;
    if (!i.feature && !i.node) return "Build something there first.";
    if (role === "send" && !canSend(st, site)) return `The ${i.feature.name} only takes.`;
    if (role === "take" && !canReceive(st, site)) return `The ${i.feature.name} only gives.`;
  }
  if (st.links.some((l) => (l.from === from && l.to === to) || (l.from === to && l.to === from))) {
    return "Those two are already linked.";
  }
  if (portsUsed(st, from) >= PORTS || portsUsed(st, to) >= PORTS) return `Each part has ${PORTS} ports.`;
  return editWhy(st) || playing(st);
}

export function addLink(st, from, to) {
  const why = linkCheck(st, from, to);
  if (why) throw new Error(why);
  const next = clone(st);
  next.links.push({ from, to, filter: null, up: null });
  spend(next, { major: false });
  if (next.stats) next.stats.linksAdded += 1;
  return discover(next);
}

// A link taken out, with no questions asked: for working out a reverse.
function dropLink(st, index) {
  const next = clone(st);
  const [l] = next.links.splice(index, 1);
  if (l) delete next.charged[linkKey(l)];
  return next;
}

export function removeLink(st, index) {
  const why = linkEditWhy(st, index);
  if (why) throw new Error(why);
  const next = dropLink(st, index);
  spend(next, { major: false });
  return next;
}

// Upgrade a link. One link a turn may be upgraded, on top of the turn's
// change. A link has one upgrade at most; a new one replaces the old.
export function upgradeCheck(st, index, up) {
  const l = st.links[index];
  const u = UPGRADES[up];
  if (!l) return "No such link.";
  if (!u) return "Unknown upgrade.";
  if (!isUnlocked(st, up)) return lockedWhy(st, up, `${u.name} link`);
  if (l.up === up) return `It's ${u.name} already.`;
  if (up === "twoway" && (featureAt(st, l.from) || featureAt(st, l.to))) return "Only a link between two parts can be Two-way.";
  if (budgeted(st)) {
    if (editWhy(st)) return editWhy(st);
  } else if (st.upgraded) return "You've upgraded a link this turn. Run the turn, or undo.";
  if (st.insight < u.cost) return `Needs ${u.cost} Insight.`;
  return playing(st);
}

export function upgradeLink(st, index, up) {
  const why = upgradeCheck(st, index, up);
  if (why) throw new Error(why);
  const next = clone(st);
  const l = next.links[index];
  if (l.up === "capacitive") delete next.charged[linkKey(l)];
  l.up = up;
  next.insight -= UPGRADES[up].cost;
  if (budgeted(next)) spend(next, { major: false });
  else next.upgraded = true;
  return next;
}

export function reverseCheck(st, index) {
  const l = st.links[index];
  if (!l) return "No such link.";
  return linkEditWhy(st, index) || linkCheck(dropLink(st, index), l.to, l.from);
}

export function reverseLink(st, index) {
  const why = reverseCheck(st, index);
  if (why) throw new Error(why);
  const next = clone(st);
  const l = next.links[index];
  delete next.charged[linkKey(l)];
  next.links[index] = { from: l.to, to: l.from, filter: l.filter, up: l.up, ...(l.wait ? { wait: l.wait } : {}) };
  spend(next, { major: false });
  return next;
}

export function setFilter(st, index, filter) {
  if (filter !== null && !RES[filter]) throw new Error("Unknown resource.");
  const why = linkEditWhy(st, index);
  if (why) throw new Error(why);
  const next = clone(st);
  next.links[index].filter = filter;
  spend(next, { major: false });
  return next;
}

// Pacing (1.17.0): a link may wait for a beat before it carries anything,
// so a source's tokens can be spent across the turn. Free, like a filter.
export function setWait(st, index, beat) {
  if (![1, 2, 3].includes(beat)) throw new Error("A link can wait until beat 2 or 3.");
  const why = linkEditWhy(st, index);
  if (why) throw new Error(why);
  const next = clone(st);
  if (beat === 1) delete next.links[index].wait;
  else next.links[index].wait = beat;
  spend(next, { major: false });
  return next;
}

// What a turn's names may be: printable, trimmed, at most NAME_MAX long.
export const NAME_MAX = 24;
export function cleanName(name) {
  const s = String(name ?? "").replace(/[\u0000-\u001f\u007f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, NAME_MAX).trim();
  return s || null;
}
// Name an invention (1.17.0). Not the turn's change, and free.
export function renameInvention(st, id, name) {
  const clean = cleanName(name);
  if (!clean) throw new Error("A name needs a letter or two.");
  if (!inventionOf(st, id)) throw new Error("No such invention.");
  const next = clone(st);
  inventionOf(next, id).name = clean;
  return next;
}

// A node sends down its links in turn, starting with the first. Move one to the front.
export function sendFirst(st, index) {
  const why = linkEditWhy(st, index);
  if (why) throw new Error(why);
  const next = clone(st);
  const [l] = next.links.splice(index, 1);
  next.links.unshift(l);
  spend(next, { major: false });
  return next;
}

// ---------- Topology ----------

// Parts that make things: the ones that count towards a Circuit or a Triad.
const makes = (node) => node.kind === "fold" || Boolean(KINDS[node.kind]?.recipe);
// The catalysed reaction (1.16.0): two Cells fused into a Core. Atoms are
// kept: a Core is a Cell and a Signal, and a Signal is a tuned Cell.
export const FUSION = Object.freeze({ in: { cell: 2 }, out: { core: 1 } });
const techOf = (node) => (node.kind === "fold" ? `fold:${node.inv}` : node.kind);

// The shape of the network as it stands, from its links alone (never from
// where parts stand). Circuits: groups of parts that can each reach every
// other along links and back (a strongly connected group), with two or more
// parts that make things (a Two-way link between two of them is a loop). Triads: three different parts that make
// things, each linked to the other two. Only what this run has unlocked.
export function topology(st) {
  const out = { circuits: [], triads: [], pool: {}, keeps: new Set() };
  const sites = Object.keys(st.nodes).sort();
  if (isUnlocked(st, "circuit")) {
    // A Shaft (1.23.0) carries a loop from one deck to the other: its mouth
    // and foot are stops on the way, never parts of the Circuit.
    const shafts = st.plan.features.filter((f) => f.kind === "shaft" && isActive(f, st.turn));
    const stops = [...sites, ...shafts.flatMap((f) => [f.site, f.to])];
    const next = Object.fromEntries(stops.map((x) => [x, []]));
    for (const f of shafts) next[f.site].push(f.to);
    for (const l of st.links) {
      if (!next[l.from] || !next[l.to]) continue;
      next[l.from].push(l.to);
      if (l.up === "twoway") next[l.to].push(l.from);
    }
    // Tarjan's strongly connected components.
    let index = 0;
    const idx = {};
    const low = {};
    const on = new Set();
    const stack = [];
    const visit = (v) => {
      idx[v] = low[v] = index++;
      stack.push(v);
      on.add(v);
      for (const w of next[v]) {
        if (idx[w] === undefined) {
          visit(w);
          low[v] = Math.min(low[v], low[w]);
        } else if (on.has(w)) low[v] = Math.min(low[v], idx[w]);
      }
      if (low[v] === idx[v]) {
        const group = [];
        let w;
        do {
          w = stack.pop();
          on.delete(w);
          group.push(w);
        } while (w !== v);
        const parts = group.filter((x) => st.nodes[x]);
        if (parts.length >= 2 && parts.filter((x) => makes(st.nodes[x])).length >= 2) out.circuits.push(parts.sort());
      }
    };
    for (const v of stops) if (idx[v] === undefined) visit(v);
    out.circuits.sort((a, b) => a[0].localeCompare(b[0]));
    for (const c of out.circuits) for (const x of c) if (makes(st.nodes[x])) out.keeps.add(x);
  }
  if (isUnlocked(st, "triad")) {
    const makers = sites.filter((x) => makes(st.nodes[x]));
    const linked = (a, b) => st.links.some((l) => (l.from === a && l.to === b) || (l.from === b && l.to === a));
    for (let i = 0; i < makers.length; i++) {
      for (let j = i + 1; j < makers.length; j++) {
        if (!linked(makers[i], makers[j])) continue;
        for (let k = j + 1; k < makers.length; k++) {
          const t = [makers[i], makers[j], makers[k]];
          if (new Set(t.map((x) => techOf(st.nodes[x]))).size < 3) continue;
          if (linked(t[0], t[2]) && linked(t[1], t[2])) out.triads.push(t);
        }
      }
    }
    for (const t of out.triads) {
      for (const x of t) out.pool[x] = [...new Set([...(out.pool[x] || []), ...t.filter((y) => y !== x)])];
    }
    // Partners are drawn on in the order they were built, so where they
    // stand never matters.
    for (const x of Object.keys(out.pool)) out.pool[x].sort((a, b) => st.nodes[a].uid - st.nodes[b].uid);
  }
  out.bridges = isUnlocked(st, "bridge") ? bridgesOf(st) : [];
  return out;
}

// Bridges (1.16.0): parts that are the only join between two networks that
// would otherwise be separate, each with a live source and terminal of its
// own. Links count either way round.
function bridgesOf(st) {
  const on = st.plan.features.filter((f) => isActive(f, st.turn));
  const live = new Set([...Object.keys(st.nodes), ...on.flatMap((f) => [f.site, f.to].filter(Boolean))]);
  const adj = Object.fromEntries([...live].map((x) => [x, new Set()]));
  const join = (a, b) => {
    adj[a].add(b);
    adj[b].add(a);
  };
  for (const l of st.links) if (live.has(l.from) && live.has(l.to)) join(l.from, l.to);
  for (const f of on) if (f.kind === "shaft") join(f.site, f.to);
  const kindAt = (x) => featureAt(st, x)?.kind;
  const out = [];
  for (const p of Object.keys(st.nodes).sort()) {
    if (!makes(st.nodes[p])) continue;
    // What feeds it, and which side (without it) each feeder is on.
    const feeders = new Set(st.links.filter((l) => l.to === p || (l.from === p && l.up === "twoway")).map((l) => (l.to === p ? l.from : l.to)));
    const seen = new Set([p]);
    let sides = 0;
    for (const start of [...adj[p]].sort()) {
      if (seen.has(start)) continue;
      const group = [start];
      seen.add(start);
      for (let i = 0; i < group.length; i++) {
        for (const y of adj[group[i]]) {
          if (!seen.has(y)) {
            seen.add(y);
            group.push(y);
          }
        }
      }
      // A side counts if it is a network of its own (a source and a
      // terminal) and feeds the part.
      if (group.some((x) => kindAt(x) === "source") && group.some((x) => kindAt(x) === "terminal") && group.some((x) => feeders.has(x))) sides++;
    }
    if (sides >= 2) out.push(p);
  }
  return out;
}

// How many tokens a part keeps at the end of a turn: a Reservoir's two, or
// two for any part that makes things on a Circuit.
function keepOf(st, site, topo) {
  const n = st.nodes[site];
  if (!n) return 0;
  // An invention folded from a Circuit keeps what's left, wherever it is.
  const loop = n.kind === "fold" && inventionOf(st, n.inv)?.loop ? 2 : 0;
  return Math.max(KINDS[n.kind]?.keep || 0, topo.keeps.has(site) ? 2 : 0, loop);
}

// The kinds of source a Nexus needs, as bits.
const SOURCE_BIT = { charge: 1, matter: 2, cell: 4 };
const NEXUS_MASK = 7;
// A route is a set of sites, as bits of a BigInt: with two decks there are
// more sites than a 32-bit number holds (1.23.0).
const SITE_BIT = Object.fromEntries([...SITES, ...ALL_SITES.filter((x) => !SITES.includes(x))].map((x, i) => [x.id, 1n << BigInt(i)]));

// ---------- Mites (1.23.0) ----------
// A turn may send Mites (`turn.mites`): each a walk from site to site next
// to it, on one deck, usually out of a Nest. A Mite turns away from a
// Sentry: it stops before a site that is a Sentry's or next to one. A
// Nest that has taken NEST_CLEAR Oil is cleared, and its Mites don't come.
export const nestCleared = (st, f) => (st.nests?.[f.id] || 0) >= NEST_CLEAR;
export function miteWalks(st, t = st.turn) {
  const turn = turnDef(st, t);
  if (!turn?.mites?.length) return [];
  const guarded = new Set();
  for (const [site, n] of Object.entries(st.nodes)) if (KINDS[n.kind]?.guard) [site, ...NEIGHBOURS[site]].forEach((x) => guarded.add(x));
  const out = [];
  for (const path of turn.mites) {
    const nest = st.plan.features.find((f) => f.nest && f.site === path[0]);
    if (nest && (nestCleared(st, nest) || !isActive(nest, t))) continue;
    const walk = [path[0]];
    for (const x of path.slice(1)) {
      if (guarded.has(x)) break;
      walk.push(x);
    }
    out.push(walk);
  }
  return out;
}
// Whether two segments meet anywhere but at an end they share: they cross,
// run along each other, or one touches the other between its ends.
function crosses(a, b, c, d) {
  const [p, q, r, t] = [a, b, c, d].map((x) => SITE[x]);
  const eps = 1e-9;
  const side = (o, u, v) => (u.x - o.x) * (v.y - o.y) - (u.y - o.y) * (v.x - o.x);
  const d1 = side(r, t, p);
  const d2 = side(r, t, q);
  const d3 = side(p, q, r);
  const d4 = side(p, q, t);
  const opp = (x, y) => (x > eps && y < -eps) || (x < -eps && y > eps);
  if (opp(d1, d2) && opp(d3, d4)) return true;
  if ([d1, d2, d3, d4].every((x) => Math.abs(x) <= eps)) {
    // In line: how long a stretch they share.
    const ax = Math.abs(q.x - p.x) > eps ? "x" : "y";
    const [lo1, hi1] = [p[ax], q[ax]].sort((m, n) => m - n);
    const [lo2, hi2] = [r[ax], t[ax]].sort((m, n) => m - n);
    if (Math.min(hi1, hi2) - Math.max(lo1, lo2) > eps) return true;
  }
  const within = (o, u, v) => Math.min(o.x, u.x) - eps <= v.x && v.x <= Math.max(o.x, u.x) + eps && Math.min(o.y, u.y) - eps <= v.y && v.y <= Math.max(o.y, u.y) + eps;
  const shared = (id) => (id === a || id === b) && (id === c || id === d);
  const touches = [[d1, r, t, p, a], [d2, r, t, q, b], [d3, p, q, r, c], [d4, p, q, t, d]];
  return touches.some(([dd, o, u, v, id]) => Math.abs(dd) <= eps && within(o, u, v) && !shared(id));
}
// The links this turn's Mites chew (they carry nothing all turn), by
// index. Insulated links are sheathed.
export function chewedLinks(st, walks = miteWalks(st)) {
  const out = [];
  st.links.forEach((l, i) => {
    if (l.up === "insulated") return;
    for (const w of walks) {
      if (deckOf(w[0]) !== deckOf(l.from)) continue;
      const steps = w.length > 1 ? w.slice(1).map((x, k) => [w[k], x]) : [];
      if (steps.some(([a, b]) => crosses(a, b, l.from, l.to))) {
        out.push(i);
        return;
      }
    }
  });
  return out;
}

// ---------- Execution ----------

// Run three beats on the network as it stands. Each beat:
//   1. every node sends what it has ready, one token per link (two on a
//      Reinforced link, one each way on a Two-way link), links in turn;
//   2. every token crosses its link and arrives at the end of the beat
//      (terminals take what they accept; the rest is lost);
//   3. every node with all its inputs performs one operation; outputs are
//      ready to leave next beat. Next to a Catalyst that holds a Signal, a
//      part works twice a beat, and its links carry two a beat;
//   4. Instant links carry what is ready at once, and the parts at their
//      far ends may work on it this beat, again and again until nothing
//      more crosses;
//   5. a Synchronizer loses whatever it couldn't join this beat.
// Whatever is left at the end is lost, except what Reservoirs and
// Capacitive links keep.
export function execute(st) {
  const turn = turnDef(st);
  const topo = topology(st);
  const nexusOn = isUnlocked(st, "nexus");
  const toks = []; // token id -> res
  // Where each token came from: the kinds of source behind it (for the
  // Nexus) and every source and part it, or what it was made from, passed
  // through (for Redundancy), as bits.
  const kinds = [];
  const route = [];
  const fine = []; // token id -> ground Fine by a Lens Grinder (1.22.0)
  const made = (res, kind = 0, path = 0n, isFine = false) => {
    kinds.push(kind);
    route.push(path);
    fine.push(isFine);
    return toks.push(res) - 1;
  };
  // Lantern Row (1.22.0): Wear, and whether this turn is a night.
  const wearOn = Boolean(st.plan.wear);
  const night = isNight(st);
  const seized = []; // sites whose part seized this turn
  const oiled = []; // { site, beat }
  const ops = [];
  const lost = []; // { site, beat, res }: dropped by a Synchronizer or a Catalyst
  const live = {};
  for (const f of st.plan.features) {
    if (!isActive(f, st.turn)) continue;
    if (f.kind === "source") {
      const n = supplyOf(st, f);
      live[f.site] = { source: f, inbox: [], outbox: Array.from({ length: n }, () => made(f.res, SOURCE_BIT[f.res] || 0, SITE_BIT[f.site])), rr: 0, rri: 0 };
    } else if (f.kind === "shaft") {
      // A Shaft (1.23.0): what reaches its mouth falls to its foot, and
      // leaves from there next beat, as from a Relay.
      live[f.site] = { mouth: f, inbox: [], outbox: [], rr: 0, rri: 0 };
      live[f.to] = { foot: f, inbox: [], outbox: [], rr: 0, rri: 0 };
    } else live[f.site] = { terminal: f };
  }
  const sites = Object.keys(st.nodes).sort();
  for (const site of sites) {
    const node = st.nodes[site];
    const kept = (st.held[site] || []).map((res) => made(res, 0, SITE_BIT[site]));
    const k = KINDS[node.kind] || {};
    live[site] = {
      node, recipe: recipeOf(st, node), pass: Boolean(k.pass), sync: Boolean(k.sync), catalyst: Boolean(k.catalyst),
      primed: Boolean(k.catalyst && node.primed), inbox: [], outbox: kept, rr: 0, rri: 0, worked: 0,
      pool: topo.pool[site] || [], nexus: false, grind: Boolean(k.grind),
      wears: wearOn && wears(node), wear: wearOf(st, node), wearMax: wearLimit(node),
      ...(k.echo ? { echo: true, was: st.echo?.[node.uid] || [], heard: [] } : {}),
    };
  }
  // Fixtures, then parts in the order they were built: a part's place on
  // the board never changes what it does.
  const order = [
    ...Object.keys(live).filter((x) => !live[x].node).sort(),
    ...sites.slice().sort((a, b) => st.nodes[a].uid - st.nodes[b].uid || a.localeCompare(b)),
  ];
  // Events on the network: a Fault kills one site (its part does nothing,
  // its links carry nothing); a Storm over a fixture lets only Insulated
  // links to it carry anything.
  const fault = turn.event?.kind === "fault" ? turn.event.site : null;
  const stormAt = turn.event?.kind === "storm" ? st.plan.features.find((f) => f.id === turn.event.at)?.site : null;
  if (fault && live[fault]?.node) live[fault].dead = true;
  // Mites (1.23.0): the links they cross carry nothing this turn.
  const walks = miteWalks(st);
  const chewed = chewedLinks(st, walks);
  // Each link is a channel one way; a Two-way link is two.
  const chans = [];
  st.links.forEach((l, i) => {
    if (!live[l.from] || !live[l.to]) return;
    if (l.from === fault || l.to === fault) return;
    if (chewed.includes(i)) return;
    if (stormAt && (l.from === stormAt || l.to === stormAt) && l.up !== "insulated") return;
    // A Lamp (a night terminal, 1.22.0) is shut by day: links to it carry
    // nothing, and what would have crossed waits.
    if (!night && live[l.to].terminal?.night) return;
    const wait = l.wait || 1;
    chans.push({ i, from: l.from, to: l.to, filter: l.filter, up: l.up || null, cap: l.up === "reinforced" ? 2 : 1, wait });
    if (l.up === "twoway") chans.push({ i, from: l.to, to: l.from, filter: l.filter, up: "twoway", cap: 1, back: true, wait });
  });
  const outs = Object.fromEntries(order.map((s) => [s, chans.filter((c) => c.from === s && c.up !== "instant")]));
  const instOuts = Object.fromEntries(order.map((s) => [s, chans.filter((c) => c.from === s && c.up === "instant")]));
  const carries = (c, res) => (!c.filter || res === c.filter) && (!RES[res].volatile || c.up === "insulated") && (!RES[res].heavy || c.up === "reinforced");
  // Catalysed parts: built parts next to a Catalyst that holds a Signal.
  const boosted = new Set();
  const catalysed = new Set(); // next to a primed Catalyst: a Synchronizer there can fuse
  const boost = (site) => NEIGHBOURS[site].forEach((s) => {
    if (!live[s]?.node) return;
    boosted.add(s);
    catalysed.add(s);
  });
  order.forEach((s) => live[s].primed && boost(s));
  // A Bridge is powered from the first beat.
  for (const s of topo.bridges) if (live[s]?.node) boosted.add(s);
  const primedNow = [];
  const nexusNow = [];
  const delivered = [];
  const rejected = [];
  const frames = [frame(0, [])];

  function frame(beat, moves) {
    const hold = {};
    for (const s of order) {
      const n = live[s];
      if (n.terminal) continue;
      const tag = (id) => (fine[id] ? { fine: true } : {});
      const list = [...n.inbox.map((id) => ({ id, res: toks[id], ...tag(id) })), ...n.outbox.map((id) => ({ id, res: toks[id], ready: true, ...tag(id) }))];
      if (list.length) hold[s] = list;
    }
    return {
      beat, moves, hold,
      got: delivered.filter((d) => d.beat <= beat).map((d) => ({ ...d })),
      lost: lost.filter((d) => d.beat === beat).map((d) => ({ ...d })),
      primed: order.filter((s) => live[s].primed).sort(),
      nexus: order.filter((s) => live[s].nexus).sort(),
    };
  }

  const heavyKeys = new Map();
  const heavyKey = (c) => {
    if (!heavyKeys.has(c)) heavyKeys.set(c, {});
    return heavyKeys.get(c);
  };
  // A node sends down its channels in turn, as many as each carries.
  function send(s, list, moves, used, rrKey, beat) {
    const n = live[s];
    if (n.terminal || !list.length || !n.outbox.length) return;
    let last = -1;
    for (let k = 0; k < list.length; k++) {
      const i = (n[rrKey] + k) % list.length;
      const c = list[i];
      if (beat < c.wait) continue; // a link that waits carries nothing yet
      const cap = c.cap === 1 && (boosted.has(c.from) || boosted.has(c.to)) ? 2 : c.cap;
      while ((used.get(c) || 0) < cap) {
        // Alloy is heavy: one a beat, even down a Reinforced link.
        const heavyGone = used.get(heavyKey(c)) > 0;
        const at = n.outbox.findIndex((id) => carries(c, toks[id]) && !(heavyGone && RES[toks[id]].heavy));
        if (at < 0) break;
        const [id] = n.outbox.splice(at, 1);
        moves.push({ id, res: toks[id], from: s, to: c.to, link: c.i, ...(c.up === "instant" ? { instant: true } : {}), ...(fine[id] ? { fine: true } : {}) });
        used.set(c, (used.get(c) || 0) + 1);
        if (RES[toks[id]].heavy) used.set(heavyKey(c), 1);
        last = i;
      }
    }
    if (last >= 0) n[rrKey] = (last + 1) % list.length;
  }

  function arrive(moves, beat) {
    for (const m of moves) {
      const dest = live[m.to];
      if (dest.terminal) {
        const ok = dest.terminal.accepts.includes(m.res);
        (ok ? delivered : rejected).push({ at: dest.terminal.id, res: m.res, beat, id: m.id, ...(fine[m.id] ? { fine: true } : {}) });
      } else dest.inbox.push(m.id);
    }
  }

  function operate(s, beat) {
    const n = live[s];
    if (n.mouth) {
      live[n.mouth.to].inbox.push(...n.inbox);
      n.inbox = [];
      return;
    }
    if (!n.node || n.dead || (!n.inbox.length && !n.pool.some((p) => live[p].inbox.length))) return;
    // Oil oils the first part that wears to reach it: its Wear goes back
    // to nothing, and it can work again at once.
    if (n.wears && n.inbox.some((id) => RES[toks[id]].oil)) {
      n.inbox = n.inbox.filter((id) => !RES[toks[id]].oil);
      n.wear = 0;
      oiled.push({ site: s, beat });
      if (!n.inbox.length && !n.pool.some((p) => live[p].inbox.length)) return;
    }
    if (n.catalyst) {
      for (const id of n.inbox) {
        if (!n.primed && toks[id] === "signal") {
          n.primed = true;
          primedNow.push(s);
          boost(s);
        } else lost.push({ site: s, beat, res: toks[id] });
      }
      n.inbox = [];
      return;
    }
    // In a Triad, a part may work on what waits inside its partners too.
    const boxes = [n, ...n.pool.map((p) => live[p])];
    while (n.worked < (boosted.has(s) ? 2 : 1)) {
      if (n.wears && n.wear >= n.wearMax) break; // seized
      let ins;
      let shared = false; // drew on what waited in a Triad partner
      let recipe = n.recipe;
      if (recipe) {
        const count = (r) => boxes.reduce((sum, b) => sum + b.inbox.filter((id) => toks[id] === r).length, 0);
        const can = (rec) => RES_IDS.every((r) => count(r) >= (rec.in[r] || 0));
        // A catalysed reaction: next to a primed Catalyst, a Synchronizer
        // that can't join a Cell and a Signal fuses two Cells instead.
        if (!can(recipe) && n.sync && catalysed.has(s) && can(FUSION)) recipe = FUSION;
        if (!can(recipe)) break;
        const want = recipe.in;
        ins = [];
        for (const r of RES_IDS) {
          for (let k = 0; k < (want[r] || 0); k++) {
            const box = boxes.find((b) => b.inbox.some((id) => toks[id] === r));
            if (box !== n) shared = true;
            const at = box.inbox.findIndex((id) => toks[id] === r);
            ins.push(box.inbox.splice(at, 1)[0]);
          }
        }
      } else if (n.pass && n.inbox.length) {
        // Oil only oils a part that wears: past a Relay it carries on.
        ins = [n.inbox.shift()];
        // An Echo remembers the first token it passes each beat.
        if (n.echo && !n.heard[beat - 1]) n.heard[beat - 1] = toks[ins[0]];
      } else break;
      const kind = ins.reduce((m, id) => m | kinds[id], 0);
      const path = ins.reduce((m, id) => m | route[id], SITE_BIT[s]);
      const outsMade = [];
      if (recipe) {
        for (const r of RES_IDS) for (let k = 0; k < (recipe.out[r] || 0); k++) outsMade.push(made(r, kind, path));
      } else outsMade.push(made(toks[ins[0]], kind, path, n.grind || fine[ins[0]]));
      n.outbox.push(...outsMade);
      n.worked++;
      if (n.wears) {
        n.wear++;
        if (n.wear === n.wearMax) seized.push(s);
      }
      ops.push({ site: s, uid: n.node.uid, beat, ins, outs: outsMade, ...(shared ? { shared: true } : {}) });
      // A Nexus: work that drew on all three kinds of source.
      if (nexusOn && n.recipe && !n.nexus && kind === NEXUS_MASK) {
        n.nexus = true;
        boosted.add(s);
        nexusNow.push(s);
      }
    }
  }

  // What Capacitive links kept crosses first, on beat 1.
  const stored = [];
  for (const c of chans) {
    if (c.up !== "capacitive") continue;
    for (const res of st.charged?.[`${c.from}>${c.to}`] || []) {
      if (carries(c, res)) stored.push({ id: made(res, 0, SITE_BIT[c.from]), res, from: c.from, to: c.to, link: c.i, stored: true, wait: c.wait });
    }
  }

  const beats = beatsOf(st);
  const echoes = []; // { site, beat, res }: copies an Echo sent (1.24.0)
  for (let beat = 1; beat <= beats; beat++) {
    for (const s of order) live[s].worked = 0;
    // An Echo sends a copy of what it passed in this beat last turn.
    for (const s of order) {
      const n = live[s];
      const res = n.echo && !n.dead ? n.was[beat - 1] : null;
      if (!res || !RES[res]) continue;
      n.outbox.push(made(res, 0, SITE_BIT[s]));
      echoes.push({ site: s, beat, res });
    }
    // What fell down a Shaft last beat is ready to leave its foot.
    for (const s of order) {
      const n = live[s];
      if (!n.foot || !n.inbox.length) continue;
      n.outbox.push(...n.inbox);
      n.inbox = [];
    }
    // What Capacitive links kept crosses as soon as the link opens.
    const moves = stored.filter((m) => m.wait === beat);
    // 1. Send, and 2. arrive.
    const used = new Map();
    const sent = [];
    for (const s of order) send(s, outs[s], sent, used, "rr", beat);
    moves.push(...sent);
    arrive(moves, beat);
    // 3. Operate.
    for (const s of order) operate(s, beat);
    // 4. Instant links, until nothing more crosses.
    const usedInstant = new Map();
    for (;;) {
      const quick = [];
      for (const s of order) send(s, instOuts[s], quick, usedInstant, "rri", beat);
      if (!quick.length) break;
      arrive(quick, beat);
      moves.push(...quick);
      for (const s of order) operate(s, beat);
    }
    // 5. A Synchronizer keeps nothing from one beat to the next.
    for (const s of order) {
      const n = live[s];
      if (!n.sync || !n.inbox.length) continue;
      n.inbox.forEach((id) => lost.push({ site: s, beat, res: toks[id] }));
      n.inbox = [];
    }
    // 6. Steam outside its Boiler is gone at the end of the beat (in a
    // Shaft too).
    for (const s of order) {
      const n = live[s];
      if (!n.node && !n.mouth && !n.foot) continue;
      for (const box of ["inbox", "outbox"]) {
        if (!n[box].some((id) => RES[toks[id]].fleeting)) continue;
        n[box] = n[box].filter((id) => {
          if (!RES[toks[id]].fleeting) return true;
          lost.push({ site: s, beat, res: toks[id], fleeting: true });
          return false;
        });
      }
    }
    frames.push(frame(beat, moves));
  }

  // Capacitive links keep up to two tokens still waiting to cross them.
  const charged = {};
  for (const c of chans) {
    if (c.up !== "capacitive") continue;
    const n = live[c.from];
    const keep = [];
    while (keep.length < 2) {
      const at = n.outbox.findIndex((id) => carries(c, toks[id]) && !RES[toks[id]].fleeting);
      if (at < 0) break;
      keep.push(toks[n.outbox.splice(at, 1)[0]]);
    }
    if (keep.length) charged[`${c.from}>${c.to}`] = keep;
  }
  const held = {};
  for (const s of sites) {
    const keep = keepOf(st, s, topo);
    if (!keep) continue;
    const left = [...live[s].outbox, ...live[s].inbox].slice(0, keep).map((id) => toks[id]);
    if (left.length) held[s] = left;
  }
  // Redundancy: two deliveries a terminal accepted by routes that share no
  // source and no part.
  const redundant = [];
  if (isUnlocked(st, "redundancy")) {
    for (const f of st.plan.features) {
      if (f.kind !== "terminal") continue;
      const paths = [...new Set(delivered.filter((d) => d.at === f.id).map((d) => route[d.id]))];
      if (paths.some((a, i) => paths.some((b, j) => j > i && (a & b) === 0n))) redundant.push(f.id);
    }
  }
  // What each Boiler still holds: it adds to the Pressure.
  const left = {};
  for (const f of st.plan.features) if (f.boiler && live[f.site]) left[f.id] = live[f.site].outbox.length;
  // Each part's Wear after the turn, by uid.
  const wear = {};
  // A part a Mite walks over gains Wear after the turn (1.23.0).
  const gnawed = [];
  if (wearOn) {
    const walked = new Set(walks.flat());
    for (const s of sites) {
      if (!live[s].wears) continue;
      if (walked.has(s)) {
        gnawed.push(s);
        const was = live[s].wear;
        live[s].wear = Math.min(live[s].wearMax, was + MITE_WEAR);
        if (was < live[s].wearMax && live[s].wear === live[s].wearMax) seized.push(s);
      }
      if (live[s].wear) wear[st.nodes[s].uid] = live[s].wear;
    }
  }
  // What each Echo heard this turn, by uid, for the next.
  const echo = {};
  for (const s of sites) {
    const n = live[s];
    if (!n.echo || !n.heard.some(Boolean)) continue;
    echo[n.node.uid] = Array.from({ length: beats }, (_, b) => n.heard[b] || null);
  }
  return {
    frames, delivered, rejected, lost, ops, toks, held, charged, primed: primedNow, left, fine, wear, seized, oiled,
    mites: walks, chewed, gnawed, echo, echoes, beats,
    topo: { circuits: topo.circuits, triads: topo.triads, nexus: [...nexusNow].sort(), redundant, bridges: topo.bridges },
  };
}

// How many of each goal's resource arrived in time. A fold goal (`fold`:
// how deep) counts 1 once an invention that deep is folded this turn.
export function goalCounts(st, trace) {
  return turnDef(st).goals.map((g) => {
    if (g.fold) return Number((st.folded || 0) >= g.fold);
    if (g.wonder) return Number((st.wondered || []).includes(g.wonder));
    if (g.topo) return topoCount(trace, g.topo);
    if (g.pair) return pairBeats(trace, g.pair, g.by).length;
    if (g.rhythm) return Number(rhythmKept(trace, g));
    // Fine work (1.22.0): a Fine goal counts only Fine deliveries; any
    // other counts a Fine one twice.
    // A goal `on` a beat (1.24.0) counts only what arrives in that beat.
    const got = trace.delivered.filter((d) => d.at === g.at && d.res === g.res && (g.on ? d.beat === g.on : d.beat <= g.by));
    return g.fine ? got.filter((d) => d.fine).length : got.reduce((n, d) => n + worth(d), 0);
  });
}

// What a delivery counts for: a Fine one counts twice (1.22.0).
export const worth = (d) => (d.fine ? 2 : 1);

// How many of a topology a turn's execution has: Circuits, Triads, parts
// that became a Nexus, or Redundant terminals.
export function topoCount(trace, key) {
  const t = trace.topo;
  return { circuit: t.circuits.length, triad: t.triads.length, nexus: t.nexus.length, redundancy: t.redundant.length, bridge: t.bridges?.length || 0 }[key] || 0;
}

// A Rhythm goal (1.20.0): exactly `rhythm[b]` of its resource at its
// terminal in each beat b, so an extra breaks it as surely as a gap.
export function rhythmKept(trace, g) {
  return g.rhythm.every((want, b) => trace.delivered.filter((d) => d.at === g.at && d.res === g.res && d.beat === b + 1).length === want);
}

// What a Market Stall pays this turn (1.20.0): each token it takes, in the
// order they arrive, at a falling price; past the end of the list, nothing.
export function stallPay(st, trace) {
  const by = {};
  for (const f of st.plan.features) {
    if (!f.stall) continue;
    const got = trace.delivered.filter((d) => d.at === f.id).sort((a, b) => a.beat - b.beat || a.id - b.id);
    by[f.id] = { n: got.length, pay: got.reduce((sum, d, k) => sum + (f.stall[k] || 0) * worth(d), 0) };
  }
  return by;
}

// Order Books (1.20.0): N of a resource over several turns, at any
// terminal that takes it (or at one), by the end of turn `until`. What this
// turn's execution adds to each open book, and where each stands with it.
export const bookOpen = (st, b) => b.from <= st.turn && st.turn <= b.until && (st.books?.[b.id] || 0) < b.n;
export function bookProgress(st, trace) {
  return (st.plan.books || []).map((b) => {
    const before = st.books?.[b.id] || 0;
    const add = bookOpen(st, b) ? trace.delivered.filter((d) => d.res === b.res && (!b.at || d.at === b.at)).reduce((n, d) => n + worth(d), 0) : 0;
    return { book: b, before, now: Math.min(b.n, before + add), add };
  });
}

// The must-goals a Redundant terminal shields: missed, but costing nothing.
export function shieldedGoals(st, trace, met = goalsMet(st, trace)) {
  return turnDef(st).goals.map((g, i) => Boolean(g.must && !met[i] && g.at && trace.topo.redundant.includes(g.at)));
}

// The beats, up to `by`, in which both resources of a pair were delivered
// (to any terminal that takes them).
export function pairBeats(trace, [a, b], by = BEATS) {
  const beats = [];
  for (let beat = 1; beat <= by; beat++) {
    const got = trace.delivered.filter((d) => d.beat === beat);
    if (got.some((d) => d.res === a) && got.some((d) => d.res === b)) beats.push(beat);
  }
  return beats;
}

// A goal kept up over turns: which turn of how many it is, and its key in
// `st.kept`.
export const keptKey = (g) => `${g.keep.from}:${g.at}:${g.res}`;
// How many turns running it has been met before this one.
export const keptSoFar = (st, g) => (st.kept?.[keptKey(g)] || 0);

export function goalsMet(st, trace) {
  const counts = goalCounts(st, trace);
  // A kept-up goal is met only if it was met on each turn before it too.
  return turnDef(st).goals.map((g, i) => counts[i] >= g.n && (!g.keep || keptSoFar(st, g) >= g.keep.k - 1));
}

// Execute the turn for real: score the goals, keep the trace for folding,
// and move on to the next turn (or end the run).
export function runTurn(st) {
  if (st.phase !== "play") throw new Error("This run is over.");
  const trace = execute(st);
  const goals = turnDef(st).goals;
  const met = goalsMet(st, trace);
  const gain = goals.reduce((sum, g, i) => sum + (met[i] ? g.reward : 0), 0);
  const shield = shieldedGoals(st, trace, met);
  const shielded = shield.filter(Boolean).length;
  let loss = goals.filter((g, i) => g.must && !met[i] && !shield[i]).length;
  const next = clone(st);
  // Campaign jobs (1.20.0): Market Stalls pay, Order Books fill, and what
  // the stars are judged on is kept.
  let sold = 0;
  let booked = [];
  const burst = [];
  if (st.plan.kind === "campaign") {
    const stalls = stallPay(st, trace);
    for (const [id, x] of Object.entries(stalls)) {
      sold += x.pay;
      if (x.n && !next.stats.stalls.includes(id)) next.stats.stalls.push(id);
    }
    booked = bookProgress(st, trace);
    for (const p of booked) {
      if (!bookOpen(st, p.book)) continue;
      next.books[p.book.id] = p.now;
      if (p.now >= p.book.n) {
        p.filled = true;
        next.stats.books[p.book.id] = st.turn;
      } else if (st.turn === p.book.until) {
        p.failed = true;
        if (p.book.must) loss += 1;
      }
    }
    const s = next.stats;
    s.peak = Math.max(s.peak, slotsUsed(st));
    s.lost += trace.lost.length;
    s.rejected += trace.rejected.length;
    s.missed += met.filter((m) => !m).length;
    s.rhythmMissed += goals.filter((g, i) => g.rhythm && !met[i]).length;
    s.sold += sold;
    s.delivered += trace.delivered.length;
    s.steamLost += trace.lost.filter((x) => x.fleeting).length;
    // Lantern Row (1.22.0): Fine work, Wear, and the nights.
    s.fine += trace.delivered.filter((d) => d.fine).length;
    for (const d of trace.delivered) if (d.fine && !s.fineAt.includes(d.at)) s.fineAt.push(d.at);
    s.plain += trace.delivered.filter((d) => !d.fine).length;
    s.seized += trace.seized.length;
    s.oiled += trace.oiled.length;
    // The Undercroft (1.23.0): Mites, Nests and shapes.
    s.chewed += trace.chewed.length;
    for (const i of trace.chewed) {
      const key = linkKey(st.links[i]);
      if (s.chews.includes(key)) s.chewedTwice += 1;
      else s.chews.push(key);
    }
    for (const f of st.plan.features.filter((x) => x.nest)) {
      const got = trace.delivered.filter((d) => d.at === f.id && d.res === "oil").length;
      if (!got || nestCleared(st, f)) continue;
      next.nests[f.id] = (st.nests?.[f.id] || 0) + got;
      if (nestCleared(next, f)) s.cleared[f.id] = st.turn;
    }
    // The Belltower (1.24.0): the fourth beat, Echoes and Moments.
    const fourth = trace.delivered.filter((d) => d.beat === 4).length;
    s.beat4 += fourth;
    if (fourth) s.beat4Turns += 1;
    s.echoed += trace.echoes.length;
    if (rewinds(st)) {
      const got = trace.delivered.filter((d) => d.res === "moment" && featureById(st, d.at)?.chrono).length;
      next.moments = Math.min(MOMENT_MAX, (st.moments || 0) + got);
      s.banked += next.moments - (st.moments || 0);
    }
    const t = trace.topo;
    if (t.nexus.length) s.nexusTurns += 1;
    s.shapesPeak = Math.max(s.shapesPeak, t.circuits.length + t.triads.length + t.nexus.length + t.redundant.length + t.bridges.length);
    if (!isNight(st) && st.turn < runLength(st) && isNight(st, st.turn + 1)) s.carried += Object.values(trace.held).reduce((n, h) => n + h.length, 0);
    if (isNight(st)) {
      s.nights += 1;
      const lanterns = st.plan.features.filter((f) => f.night && isActive(f, st.turn));
      if (lanterns.every((f) => trace.delivered.some((d) => d.at === f.id))) s.nightLit += 1;
    }
    // A Boiler's Pressure: what it still holds adds to it, a turn that
    // draws it dry lets one off, and at BURST it bursts.
    for (const f of boilersOf(st)) {
      const left = trace.left[f.id] || 0;
      s.steamLeft += left;
      const p = pressureAfter(st, f, left);
      if (p >= BURST) {
        loss += 1;
        s.bursts += 1;
        next.pressure[f.id] = 0;
        next.cold[f.id] = st.turn + 1;
        burst.push(f.id);
        s.pressurePeak = Math.max(s.pressurePeak, BURST);
      } else {
        next.pressure[f.id] = p;
        s.pressurePeak = Math.max(s.pressurePeak, p);
      }
    }
  }
  const bookGain = booked.reduce((sum, p) => sum + (p.filled ? p.book.reward : 0), 0);
  next.insight += gain + sold + bookGain;
  // The Prologue can't be lost: Stability stops at one.
  next.stability = Math.max(st.plan.safe ? 1 : 0, st.stability - loss);
  next.held = trace.held;
  next.charged = trace.charged;
  if (st.plan.wear) next.wear = trace.wear;
  if (st.plan.kind === "campaign") next.echo = trace.echo;
  for (const s of trace.primed) next.nodes[s].primed = true;
  next.folded = 0;
  delete next.wondered;
  // Kept-up goals: what's still running carries on to the next turn.
  next.kept = {};
  goals.forEach((g, i) => {
    if (g.keep && met[i] && g.keep.k < g.keep.of) next.kept[keptKey(g)] = g.keep.k;
  });
  next.lastRun = { turn: st.turn, ops: trace.ops.map(({ site, uid, ins, outs, shared }) => ({ site, uid, ins, outs, ...(shared ? { shared } : {}) })), toks: trace.toks };
  next.log.push({ turn: st.turn, met, gain, loss, ...(shielded ? { shielded } : {}) });
  next.acted = false;
  next.upgraded = false;
  next.overtime = false;
  discover(next);
  if (next.stability <= 0) next.phase = "lost";
  else if (st.turn >= runLength(st)) next.phase = "won";
  else {
    next.turn = st.turn + 1;
    // Events that act as a turn begins.
    const event = turnDef(next).event?.kind;
    if (event === "windfall") next.insight += 2;
    if (event === "respite") next.stability = Math.min(maxStability(next), next.stability + 1);
    discover(next); // the fog may have lifted
  }
  // Rewind (1.24.0): the turn just played can be undone, back to its start.
  if (rewinds(st)) {
    next.back = st.mark || null;
    next.mark = snapshot(next);
  }
  return { state: next, trace, met, gain, loss, shielded, sold, books: booked, bookGain, burst };
}

// ---------- Moments and Rewind (1.24.0) ----------
// In a job with a Chronometer, Moments delivered to it are banked, up to
// MOMENT_MAX. One pays for a Rewind: the turn just played is undone, its
// result too, back to its start before its change, and can be played
// again. A Moment the undone turn banked is lost with it, but can pay for
// the Rewind. Only the last turn can be undone, once; a lost job can be
// rewound, a won one can't.
export const rewinds = (st) => st.plan.kind === "campaign" && st.plan.features.some((f) => f.chrono);
// The state, for going back to: without its own past.
function snapshot(st) {
  const copy = clone(st);
  delete copy.mark;
  delete copy.back;
  return copy;
}
export function rewindCheck(st) {
  if (!rewinds(st)) return "There's no Chronometer here.";
  if (st.phase === "won") return "This job is finished.";
  if (!st.back) return "There's no turn to undo.";
  if ((st.moments || 0) < 1) return "Rewinding costs a Moment, and the Chronometer holds none.";
  return null;
}
export function rewind(st) {
  const why = rewindCheck(st);
  if (why) throw new Error(why);
  const next = clone(st.back);
  next.moments = Math.min(st.back.moments || 0, st.moments - 1);
  next.stats.rewinds = st.stats.rewinds + 1;
  next.mark = snapshot(next);
  next.back = null;
  return next;
}

// ---------- Folding ----------

const countRes = (ids, toks) => {
  const out = {};
  for (const id of ids) out[toks[id]] = (out[toks[id]] || 0) + 1;
  return Object.fromEntries(RES_IDS.filter((r) => out[r]).map((r) => [r, out[r]]));
};

// Whether the parts at `sites` can be folded, and into what. The first site
// is where the invention will sit. The parts must be linked to each other,
// at least two of them must do work (not just pass tokens on), and in the
// last execution they must all have taken part in one reaction: a chain of
// operations, each feeding the next. That reaction, exactly, is the recipe.
export function foldPlan(st, sites) {
  const set = new Set(sites);
  if (st.phase !== "play") return { ok: false, reason: "This run is over." };
  if (changeWhy(st)) return { ok: false, reason: changeWhy(st) };
  const held = sites.map((x) => heldWhy(st, x)).find(Boolean);
  if (held) return { ok: false, reason: held };
  if (set.size !== sites.length || sites.length < 2) return { ok: false, reason: "Choose two or more linked parts." };
  for (const s of sites) {
    const n = st.nodes[s];
    if (!n) return { ok: false, reason: "Only parts you built can be folded." };
    if (!FOLDABLE.has(n.kind)) return { ok: false, reason: `${/^[AEIOU]/.test(KINDS[n.kind].name) ? "An" : "A"} ${KINDS[n.kind].name} can't be folded.` };
  }
  const workers = sites.filter((s) => st.nodes[s].kind !== "relay");
  if (workers.length < 2) return { ok: false, reason: "At least two of them must do work, not just pass tokens on." };
  // Linked to each other (either way round).
  const seen = new Set([sites[0]]);
  const queue = [sites[0]];
  while (queue.length) {
    const s = queue.shift();
    for (const l of st.links) {
      const other = l.from === s ? l.to : l.to === s ? l.from : null;
      if (other && set.has(other) && !seen.has(other)) {
        seen.add(other);
        queue.push(other);
      }
    }
  }
  if (seen.size !== set.size) return { ok: false, reason: "The parts must be linked to each other." };
  const run = st.lastRun;
  if (!run) return { ok: false, reason: "Run the network first: you can only fold what has worked." };
  const ops = run.ops.filter((op) => set.has(op.site) && st.nodes[op.site].uid === op.uid);
  for (const s of sites) {
    if (!ops.some((op) => op.site === s)) {
      return { ok: false, reason: `The ${nodeName(st, st.nodes[s])} did nothing last turn.` };
    }
  }
  // Join operations that fed each other into reactions.
  const parent = ops.map((_, i) => i);
  const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  const madeBy = new Map();
  ops.forEach((op, i) => op.outs.forEach((t) => madeBy.set(t, i)));
  ops.forEach((op, i) => op.ins.forEach((t) => {
    if (madeBy.has(t)) parent[find(i)] = find(madeBy.get(t));
  }));
  const groups = new Map();
  ops.forEach((_, i) => {
    const root = find(i);
    if (!groups.has(root)) groups.set(root, []);
    groups.get(root).push(i);
  });
  const reaction = [...groups.values()]
    .sort((a, b) => a[0] - b[0])
    .find((g) => new Set(g.map((i) => ops[i].site)).size === set.size);
  if (!reaction) return { ok: false, reason: "These parts never worked together in one reaction." };
  const inGroup = new Set(reaction);
  const usedBy = new Map();
  reaction.forEach((i) => ops[i].ins.forEach((t) => usedBy.set(t, i)));
  const ins = reaction.flatMap((i) => ops[i].ins.filter((t) => !(madeBy.has(t) && inGroup.has(madeBy.get(t)))));
  const outs = reaction.flatMap((i) => ops[i].outs.filter((t) => !usedBy.has(t)));
  const recipe = { in: countRes(ins, run.toks), out: countRes(outs, run.toks) };
  if (!Object.keys(recipe.in).length || !Object.keys(recipe.out).length) {
    return { ok: false, reason: "That reaction has nothing to fold." };
  }
  const cost = workers.length;
  if (st.insight < cost) return { ok: false, reason: `Folding these needs ${cost} Insight.`, recipe, cost };
  // `shared`: some of this work drew on what waited in a Triad partner.
  return { ok: true, recipe, cost, ...(reaction.some((i) => ops[i].shared) ? { shared: true } : {}) };
}

function inventionName(st, out) {
  const kinds = RES_IDS.filter((r) => out[r]);
  const base = INVENTION_NAMES[kinds[0]] + (kinds.length > 1 ? " Works" : "");
  const same = st.inventions.filter((i) => i.name === base || i.name.startsWith(`${base} `)).length;
  return same ? `${base} ${["II", "III", "IV", "V", "VI", "VII", "VIII", "IX"][same - 1] || same + 1}` : base;
}

// How deep an invention is: 1, or one more than the deepest invention it
// was folded from.
export function depthOf(st, inv, seen = new Set()) {
  if (!inv || seen.has(inv.id)) return 1;
  seen.add(inv.id);
  return 1 + Math.max(0, ...inv.parts.filter((p) => p.kind === "fold").map((p) => depthOf(st, inventionOf(st, p.inv), seen)));
}

const partsKey = (inv) => JSON.stringify([inv.in, inv.out, inv.parts.map((p) => `${p.kind}:${p.inv || ""}`).sort(), Boolean(inv.loop)]);

// Fold the parts at `sites` into one invention at sites[0]. Links between
// them go; links from outside move to the invention, up to its ports.
export function fold(st, sites) {
  const plan = foldPlan(st, sites);
  if (!plan.ok) throw new Error(plan.reason);
  const next = clone(st);
  const set = new Set(sites);
  const parts = sites.map((s) => (st.nodes[s].kind === "fold" ? { kind: "fold", inv: st.nodes[s].inv } : { kind: st.nodes[s].kind }));
  const inner = st.links.filter((l) => set.has(l.from) && set.has(l.to)).map((l) => [sites.indexOf(l.from), sites.indexOf(l.to)]);
  // Folded while they formed one Circuit: the invention keeps the loop's
  // gift, two leftovers, wherever it goes (1.16.0).
  const loop = topology(st).circuits.some((c) => sites.every((x) => c.includes(x)));
  let inv = { in: plan.recipe.in, out: plan.recipe.out, parts, links: inner, ...(loop ? { loop: true } : {}) };
  const wonders = wondersOf(st, sites, inv, plan);
  const known = next.inventions.find((i) => partsKey(i) === partsKey(inv));
  if (known) inv = known;
  else {
    inv = { id: `i${next.inventions.length + 1}`, name: inventionName(next, inv.out), ...inv, turn: st.turn };
    next.inventions.push(inv);
  }
  // What this fold earned that the invention hadn't yet.
  const earned = wonders.filter((w) => !inv.wonders?.includes(w));
  if (earned.length) inv.wonders = WONDER_IDS.filter((w) => inv.wonders?.includes(w) || earned.includes(w));
  const anchor = sites[0];
  for (const s of sites) {
    delete next.nodes[s];
    delete next.held[s];
  }
  next.nodes[anchor] = { kind: "fold", inv: inv.id, uid: next.uid++ };
  const links = [];
  let dropped = 0;
  let merged = 0;
  for (const l of st.links) {
    if (set.has(l.from) && set.has(l.to)) continue;
    const moved = { from: set.has(l.from) ? anchor : l.from, to: set.has(l.to) ? anchor : l.to, filter: l.filter, up: l.up || null, ...(l.wait ? { wait: l.wait } : {}) };
    if (moved.up === "twoway" && (featureAt(st, moved.from) || featureAt(st, moved.to))) moved.up = null;
    // Two links that become one, the same way round, become one Reinforced
    // link, so the invention keeps what fed it (unless the first has an
    // upgrade of its own).
    const same = links.find((k) => k.from === moved.from && k.to === moved.to);
    if (same && (!same.up || same.up === "reinforced")) {
      if (same.filter !== moved.filter) same.filter = null;
      same.up = "reinforced";
      merged++;
      continue;
    }
    const dupe = same || links.some((k) => k.from === moved.to && k.to === moved.from);
    const full = (moved.from === anchor || moved.to === anchor) && links.filter((k) => k.from === anchor || k.to === anchor).length >= PORTS;
    if (dupe || full) dropped++;
    else links.push(moved);
  }
  next.links = links;
  dropCharge(next, (key) => key.split(">").some((x) => set.has(x)));
  next.insight -= plan.cost;
  spend(next);
  if (next.stats && !next.stats.firstFold) next.stats.firstFold = st.turn;
  // Two folds in a turn (with Overtime): the deeper one counts.
  next.folded = Math.max(st.folded || 0, depthOf(next, inv));
  // Each Wonder a fold of this turn earned, for a Wonder goal (1.24.0).
  if (wonders.length) next.wondered = WONDER_IDS.filter((w) => st.wondered?.includes(w) || wonders.includes(w));
  return { state: next, invention: inv, dropped, merged, wonders: earned };
}

// The Wonders a fold of these sites earns (1.18.0), from the network as it
// stands before the fold. `inv` is the invention it would make, `plan` its
// foldPlan. Each asks for a shape's gift used on purpose, not one that
// formed by chance (the ghost made plain Triads and Core Circuits in most
// runs).
export function wondersOf(st, sites, inv, plan = foldPlan(st, sites)) {
  const set = new Set(sites);
  const topo = topology(st);
  const out = [];
  const spark = sites.some((s) => NEIGHBOURS[s].some((x) => st.nodes[x]?.kind === "catalyst" && st.nodes[x].primed));
  if (inv.out.core && inv.loop && spark) out.push("life");
  if (st.links.some((l) => set.has(l.from) && set.has(l.to) && (l.up === "instant" || l.up === "capacitive"))) out.push("time");
  if (1 + Math.max(0, ...inv.parts.filter((p) => p.kind === "fold").map((p) => depthOf(st, inventionOf(st, p.inv)))) >= 3) out.push("dream");
  if (plan.shared && topo.triads.some((t) => t.every((x) => set.has(x)))) out.push("ecosystem");
  // The Heartspring (1.24.0): all four at once, in this fold or in the
  // inventions folded into it. Only the job that asks for it (`plan.heart`,
  // the last Grand Work) makes one.
  if (st.plan.kind === "campaign" && st.plan.heart) {
    const held = new Set(out);
    const walk = (i, seen) => {
      if (!i || seen.has(i.id)) return;
      seen.add(i.id);
      (i.wonders || []).forEach((w) => held.add(w));
      i.parts.filter((p) => p.kind === "fold").forEach((p) => walk(inventionOf(st, p.inv), seen));
    };
    const seen = new Set();
    inv.parts.filter((p) => p.kind === "fold").forEach((p) => walk(inventionOf(st, p.inv), seen));
    if (["life", "time", "dream", "ecosystem"].every((w) => held.has(w))) out.push("heart");
  }
  return out;
}

// ---------- Words ----------

export function recipeText(recipe) {
  const side = (m) => RES_IDS.filter((r) => m[r]).map((r) => (m[r] > 1 ? `${m[r]} ${RES[r].name}` : RES[r].name)).join(" + ");
  return `${side(recipe.in)} → ${side(recipe.out)}`;
}

const KEEP_WORDS = { 2: "two", 3: "three", 4: "four" };
// Matter, Steam, Alloy and Oil are counted without an s (1.23.0 fix).
const MASS = new Set(["matter", "steam", "alloy", "oil"]);
const many = (r) => (MASS.has(r) ? RES[r].name : `${RES[r].name}s`);
export function goalText(st, g) {
  if (g.topo) return TOPOLOGY[g.topo]?.goal || "shape the network";
  if (g.wonder) return WONDERS[g.wonder]?.goal || "fold a Wonder";
  if (g.fold) return g.fold >= 3 ? "fold an invention three folds deep" : "fold an invention that holds an invention";
  const one = (r) => `${/^[AEIOU]/.test(RES[r].name) ? "an" : "a"} ${RES[r].name}`;
  if (g.pair) return `${one(g.pair[0])} and ${one(g.pair[1])} delivered in the same beat${g.n > 1 ? `, in ${g.n} beats` : ""}`;
  if (g.rhythm) {
    const on = g.rhythm.map((n, b) => (n ? b + 1 : 0)).filter(Boolean);
    const off = g.rhythm.map((n, b) => (n ? 0 : b + 1)).filter(Boolean);
    const each = g.rhythm.some((n) => n > 1) ? `${g.rhythm.filter(Boolean).join(", then ")} ${many(g.res)}` : one(g.res);
    const list = (a) => (a.length > 1 ? `${a.slice(0, -1).join(", ")} and ${a.at(-1)}` : `${a[0]}`);
    return `${each} to the ${featureById(st, g.at)?.name || "terminal"} on beat${on.length > 1 ? "s" : ""} ${list(on)}${off.length ? `, and none on ${list(off)}` : ""}`;
  }
  const what = g.n > 1 ? `${g.n} ${many(g.res)}` : one(g.res);
  const when = g.on ? ` on beat ${g.on}` : g.by < beatsOf(st) ? ` by beat ${g.by}` : "";
  const base = `${what} to the ${featureById(st, g.at)?.name || "terminal"}${when}`;
  return g.keep ? `${base}, ${KEEP_WORDS[g.keep.of] || `${g.keep.of}`} turns running (${g.keep.k} of ${g.keep.of})` : base;
}

// One action, as the tests, the generator's witness and replays write it.
export function applyAction(st, [verb, ...a]) {
  switch (verb) {
    case "build": return build(st, a[0], a[1]);
    case "install": return install(st, a[0], a[1]);
    case "demolish": return demolish(st, a[0]);
    case "expand": return expand(st);
    case "overtime": return overtime(st);
    case "move": return move(st, a[0], a[1]);
    case "deepen": return deepen(st, a[0]);
    case "study": return study(st, a[0]);
    case "link": return addLink(st, a[0], a[1]);
    case "unlink": return removeLink(st, linkIndex(st, a[0], a[1]));
    case "reverse": return reverseLink(st, linkIndex(st, a[0], a[1]));
    case "first": return sendFirst(st, linkIndex(st, a[0], a[1]));
    case "filter": return setFilter(st, linkIndex(st, a[0], a[1]), a[2] ?? null);
    case "wait": return setWait(st, linkIndex(st, a[0], a[1]), a[2]);
    case "name": return renameInvention(st, a[0], a[1]);
    case "upgrade": return upgradeLink(st, linkIndex(st, a[0], a[1]), a[2]);
    case "fold": return fold(st, a[0]).state;
    case "rewind": return rewind(st);
    default: throw new Error(`Unknown action ${verb}.`);
  }
}

// A saved plan, checked. The tutorial always comes from the code, so it
// can be improved; a seeded plan is kept as it was made. A campaign job's
// plan comes from the code too, through `planOf` (its content isn't
// imported here): it is given the saved plan and returns the job's.
export function cleanPlan(raw, planOf = null) {
  if (raw === undefined || raw === null) return clone(TUTORIAL); // saved before 1.7.0
  if (typeof raw !== "object") return null;
  if (raw.kind === "tutorial") return clone(TUTORIAL);
  if (raw.kind === "campaign") return planOf?.(raw) || null;
  if (raw.kind !== "seeded" || !Number.isInteger(raw.seed) || raw.seed < 0) return null;
  const turns = Array.isArray(raw.turns) ? raw.turns : [];
  if (turns.length < 1 || turns.length > MAX_TURNS) return null;
  const features = [];
  for (const f of Array.isArray(raw.features) ? raw.features : []) {
    if (!f || typeof f.id !== "string" || !/^[a-z]{1,12}$/.test(f.id) || typeof f.name !== "string") return null;
    if (!SITE[f.site] || features.some((g) => g.site === f.site || g.id === f.id)) return null;
    if (!Number.isInteger(f.from) || f.from < 1 || f.from > turns.length) return null;
    const base = { id: f.id, name: f.name.slice(0, 20), site: f.site, from: f.from };
    if (f.kind === "source" && RES[f.res]) features.push({ ...base, kind: "source", res: f.res });
    else if (f.kind === "terminal" && Array.isArray(f.accepts) && f.accepts.length && f.accepts.every((r) => RES[r])) {
      features.push({ ...base, kind: "terminal", accepts: [...new Set(f.accepts)] });
    } else return null;
  }
  const plan = { kind: "seeded", seed: raw.seed, features, turns: [] };
  // A daily run keeps its day (1.12.0).
  if (typeof raw.daily === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.daily)) plan.daily = raw.daily;
  if (raw.unlocks && typeof raw.unlocks === "object") {
    const unlocks = {};
    for (const key of UNLOCKABLE) {
      const t = raw.unlocks[key];
      if (Number.isInteger(t) && t >= 1 && t <= turns.length) unlocks[key] = t;
    }
    plan.unlocks = unlocks;
  }
  turns.forEach((t, i) => {
    if (!t || typeof t !== "object") return;
    const turn = {
      name: String(t.name ?? `Turn ${i + 1}`).slice(0, 40),
      text: String(t.text ?? "").slice(0, 300),
      supply: {},
      goals: [],
    };
    for (const f of features) {
      const n = t.supply?.[f.id];
      if (f.kind === "source" && Number.isInteger(n) && n >= 0 && n <= 9) turn.supply[f.id] = n;
    }
    for (const g of Array.isArray(t.goals) ? t.goals : []) {
      if (g && TOPOLOGY[g.topo]) {
        turn.goals.push({ topo: g.topo, n: 1, by: BEATS, must: false, reward: Number.isInteger(g.reward) && g.reward >= 0 && g.reward <= 9 ? g.reward : 2 });
        continue;
      }
      if (g && Array.isArray(g.pair) && g.pair.length === 2 && g.pair.every((r) => RES[r]) && g.pair[0] !== g.pair[1]) {
        if (!Number.isInteger(g.n) || g.n < 1 || g.n > BEATS || !Number.isInteger(g.by) || g.by < 1 || g.by > BEATS) continue;
        turn.goals.push({ pair: [g.pair[0], g.pair[1]], n: g.n, by: g.by, must: false, reward: Number.isInteger(g.reward) && g.reward >= 0 && g.reward <= 9 ? g.reward : 2 });
        continue;
      }
      if (g && (g.fold === 2 || g.fold === 3)) {
        turn.goals.push({ fold: g.fold, n: 1, by: BEATS, must: false, reward: Number.isInteger(g.reward) && g.reward >= 0 && g.reward <= 9 ? g.reward : 2 });
        continue;
      }
      const f = features.find((x) => x.id === g?.at);
      if (!f || f.kind !== "terminal" || !f.accepts.includes(g.res) || f.from > i + 1) continue;
      if (!Number.isInteger(g.n) || g.n < 1 || g.n > 30 || !Number.isInteger(g.by) || g.by < 1 || g.by > BEATS) continue;
      const goal = { at: g.at, res: g.res, n: g.n, by: g.by, must: g.must === true, reward: Number.isInteger(g.reward) && g.reward >= 0 && g.reward <= 9 ? g.reward : 1 };
      const k = g.keep;
      if (k && Number.isInteger(k.of) && k.of >= 2 && k.of <= 4 && Number.isInteger(k.k) && k.k >= 1 && k.k <= k.of && k.from === i + 2 - k.k) {
        goal.keep = { from: k.from, k: k.k, of: k.of };
        goal.must = false;
      }
      turn.goals.push(goal);
    }
    if (t.event && EVENTS[t.event.kind]) {
      turn.event = { kind: t.event.kind };
      if (typeof t.event.at === "string" && features.some((f) => f.id === t.event.at)) turn.event.at = t.event.at;
      if (typeof t.event.site === "string" && SITE[t.event.site] && !features.some((f) => f.site === t.event.site)) turn.event.site = t.event.site;
      if (RES[t.event.res]) turn.event.res = t.event.res;
    }
    if (t.grand === true) turn.grand = true;
    plan.turns.push(turn);
  });
  return plan.turns.length === turns.length ? plan : null;
}

// Atoms in a multiset of resources: what no fold may create.
export function atomsOf(m) {
  const sum = { q: 0, m: 0 };
  for (const r of RES_IDS) {
    sum.q += (m[r] || 0) * RES[r].atoms.q;
    sum.m += (m[r] || 0) * RES[r].atoms.m;
  }
  return sum;
}

// A saved run, checked: anything that doesn't fit the rules is dropped.
export function cleanRun(raw, planOf = null, inner = false) {
  if (!raw || typeof raw !== "object") return null;
  const plan = cleanPlan(raw.plan, planOf);
  if (!plan) return null;
  const st = newRun(plan);
  // What stands on the board is what was saved, not the job's start.
  st.nodes = {};
  st.links = [];
  const len = plan.turns.length;
  const int = (v, lo, hi, d) => (Number.isInteger(v) && v >= lo && v <= hi ? v : d);
  st.turn = int(raw.turn, 1, len, 1);
  st.phase = ["play", "won", "lost"].includes(raw.phase) ? raw.phase : "play";
  st.insight = int(raw.insight, 0, 999, START.insight);
  st.stability = int(raw.stability, 0, maxStability(st), maxStability(st));
  st.acted = raw.acted === true;
  st.upgraded = raw.upgraded === true;
  st.overtime = raw.overtime === true;
  st.overtimes = int(raw.overtimes, 0, 99, 0);
  st.deep = {};
  for (const [id, n] of Object.entries(raw.deep && typeof raw.deep === "object" ? raw.deep : {})) {
    if (plan.features.some((f) => f.id === id && f.kind === "source") && Number.isInteger(n) && n >= 1 && n <= DEEPEN_MAX) st.deep[id] = n;
  }
  st.studied = (Array.isArray(raw.studied) ? raw.studied : []).filter((k, i, a) => typeof k === "string" && Number.isInteger(plan.unlocks?.[k]) && a.indexOf(k) === i);
  st.slots = int(raw.slots, baseSlots(st), expandMax(st), baseSlots(st));
  st.uid = int(raw.uid, 1, 1e6, 1);
  // Fog (1.23.0): what was found stays found.
  if (plan.fog) st.found = [...new Set([...st.found, ...(Array.isArray(raw.found) ? raw.found : []).filter((x) => typeof x === "string" && onBoard(st, x))])].sort();
  const invs = Array.isArray(raw.inventions) ? raw.inventions : [];
  for (const i of invs) {
    if (!i || typeof i.id !== "string" || typeof i.name !== "string" || !Array.isArray(i.parts)) continue;
    const m = (o) => Object.fromEntries(RES_IDS.filter((r) => Number.isInteger(o?.[r]) && o[r] > 0 && o[r] < 100).map((r) => [r, o[r]]));
    const inv = {
      id: i.id.slice(0, 8), name: i.name.slice(0, 40), in: m(i.in), out: m(i.out),
      parts: i.parts.filter((p) => p && FOLDABLE.has(p.kind)).map((p) => (p.kind === "fold" ? { kind: "fold", inv: String(p.inv) } : { kind: p.kind })),
      links: Array.isArray(i.links) ? i.links.filter((l) => Array.isArray(l) && l.length === 2 && l.every(Number.isInteger)) : [],
      turn: int(i.turn, 1, len, 1),
      ...(i.loop === true ? { loop: true } : {}),
      ...(Array.isArray(i.wonders) && i.wonders.some((w) => WONDERS[w]) ? { wonders: WONDER_IDS.filter((w) => i.wonders.includes(w)) } : {}),
    };
    if (Object.keys(inv.in).length && Object.keys(inv.out).length && !st.inventions.some((k) => k.id === inv.id)) st.inventions.push(inv);
  }
  const nodes = raw.nodes && typeof raw.nodes === "object" ? raw.nodes : {};
  for (const [site, n] of Object.entries(nodes)) {
    if (!onBoard(st, site) || featureAt(st, site) || !n) continue;
    if (n.kind === "fold" ? !inventionOf(st, n.inv) : !BUILDABLE.includes(n.kind)) continue;
    if (CAMPAIGN_UNLOCKS.includes(n.kind) && unlockTurn(st, n.kind) === null) continue;
    st.nodes[site] = n.kind === "fold" ? { kind: "fold", inv: n.inv, uid: int(n.uid, 0, 1e6, 0) } : { kind: n.kind, uid: int(n.uid, 0, 1e6, 0) };
    if (n.kind === "catalyst" && n.primed === true) st.nodes[site].primed = true;
    // Riveted only where the job riveted it.
    if (plan.prebuilt?.nodes?.[site]?.riveted && plan.prebuilt.nodes[site].kind === n.kind) st.nodes[site].riveted = true;
  }
  for (const l of Array.isArray(raw.links) ? raw.links : []) {
    if (!l || linkCheck({ ...st, phase: "play" }, l.from, l.to)) continue;
    let up = UPGRADES[l.up] ? l.up : null;
    if (up === "twoway" && (featureAt(st, l.from) || featureAt(st, l.to))) up = null;
    const riveted = plan.prebuilt?.links?.some((k) => k.riveted && k.from === l.from && k.to === l.to);
    st.links.push({ from: l.from, to: l.to, filter: RES[l.filter] ? l.filter : null, up, ...(l.wait === 2 || l.wait === 3 ? { wait: l.wait } : {}), ...(riveted ? { riveted: true } : {}) });
  }
  for (const [key, list] of Object.entries(raw.charged && typeof raw.charged === "object" ? raw.charged : {})) {
    if (st.links.some((l) => l.up === "capacitive" && linkKey(l) === key) && Array.isArray(list)) {
      const keep = list.filter((r) => RES[r]).slice(0, 2);
      if (keep.length) st.charged[key] = keep;
    }
  }
  st.folded = int(raw.folded, 0, 9, 0);
  st.kept = {};
  for (const [key, n] of Object.entries(raw.kept && typeof raw.kept === "object" ? raw.kept : {})) {
    if (/^\d+:[a-z0-9-]+:[a-z]+$/.test(key) && Number.isInteger(n) && n >= 1 && n <= 4) st.kept[key] = n;
  }
  const topo = topology(st);
  for (const [site, list] of Object.entries(raw.held && typeof raw.held === "object" ? raw.held : {})) {
    const keep = keepOf(st, site, topo);
    if (keep && Array.isArray(list)) st.held[site] = list.filter((r) => RES[r]).slice(0, keep);
  }
  const lr = raw.lastRun;
  if (lr && Array.isArray(lr.ops) && Array.isArray(lr.toks) && lr.toks.every((r) => RES[r])) {
    const okIds = (a) => Array.isArray(a) && a.every((t) => Number.isInteger(t) && t >= 0 && t < lr.toks.length);
    const ops = lr.ops.filter((o) => o && SITE[o.site] && Number.isInteger(o.uid) && okIds(o.ins) && okIds(o.outs));
    st.lastRun = { turn: int(lr.turn, 1, len, 1), ops: ops.map(({ site, uid, ins, outs, shared }) => ({ site, uid, ins, outs, ...(shared === true ? { shared } : {}) })), toks: lr.toks };
  }
  st.log = (Array.isArray(raw.log) ? raw.log : []).filter((e) => e && Number.isInteger(e.turn) && Array.isArray(e.met))
    .map((e) => ({ turn: e.turn, met: e.met.map(Boolean), gain: int(e.gain, 0, 99, 0), loss: int(e.loss, 0, 9, 0), ...(int(e.shielded, 0, 9, 0) ? { shielded: e.shielded } : {}) }));
  if (plan.kind === "campaign") {
    st.changes = int(raw.changes, 0, 99, 0);
    st.books = {};
    for (const b of plan.books || []) {
      const n = raw.books?.[b.id];
      if (Number.isInteger(n) && n >= 1) st.books[b.id] = Math.min(n, b.n);
    }
    const r = raw.stats && typeof raw.stats === "object" ? raw.stats : {};
    const stats = freshStats();
    for (const key of ["peak", "relays", "lost", "rejected", "missed", "rhythmMissed", "sold", "moves", "linksAdded", "firstFold", "delivered", "steamLost", "steamLeft", "pressurePeak", "bursts", "fine", "plain", "seized", "oiled", "carried", "nightLit", "nights", "chewed", "chewedTwice", "shapesPeak", "nexusTurns", "rewinds", "banked", "echoed", "beat4", "beat4Turns"]) stats[key] = int(r[key], 0, 9999, 0);
    stats.chews = (Array.isArray(r.chews) ? r.chews : []).filter((k, i, a) => typeof k === "string" && /^[su]\d\d>[su]\d\d$/.test(k) && a.indexOf(k) === i).slice(0, 200);
    const ids = (o, test) => Object.fromEntries(Object.entries(o && typeof o === "object" ? o : {}).filter(([id, n]) => plan.features.some((f) => f.id === id && test(f)) && Number.isInteger(n) && n >= 1 && n <= len));
    stats.foundAt = ids(r.foundAt, (f) => f.hidden);
    stats.cleared = ids(r.cleared, (f) => f.nest);
    stats.stalls = (Array.isArray(r.stalls) ? r.stalls : []).filter((id, i, a) => plan.features.some((f) => f.id === id && f.stall) && a.indexOf(id) === i);
    stats.fineAt = (Array.isArray(r.fineAt) ? r.fineAt : []).filter((id, i, a) => plan.features.some((f) => f.id === id && f.kind === "terminal") && a.indexOf(id) === i);
    for (const b of plan.books || []) if (st.books[b.id] >= b.n) stats.books[b.id] = int(r.books?.[b.id], 1, len, 1);
    st.stats = stats;
    for (const f of boilersOf(st)) {
      const p = int(raw.pressure?.[f.id], 0, BURST - 1, 0);
      if (p) st.pressure[f.id] = p;
      if (raw.cold?.[f.id] === st.turn) st.cold[f.id] = st.turn;
    }
    for (const f of plan.features.filter((x) => x.nest)) {
      const n = int(raw.nests?.[f.id], 1, NEST_CLEAR, 0);
      if (n) st.nests[f.id] = n;
    }
    // Wear, only for parts still on the board.
    if (plan.wear) {
      for (const n of Object.values(st.nodes)) {
        const w = int(raw.wear?.[n.uid], 1, wearLimit(n), 0);
        if (w && wears(n)) st.wear[n.uid] = w;
      }
    }
    // The Belltower (1.24.0): what each Echo heard, the Wonders folded this
    // turn, the Moments banked, and the turn that can be undone.
    for (const n of Object.values(st.nodes)) {
      const e = raw.echo?.[n.uid];
      if (n.kind !== "echo" || !Array.isArray(e) || e.length > CHIME_BEATS) continue;
      const list = e.map((r) => (RES[r] ? r : null));
      if (list.some(Boolean)) st.echo[n.uid] = list;
    }
    const wondered = WONDER_IDS.filter((w) => Array.isArray(raw.wondered) && raw.wondered.includes(w));
    if (wondered.length) st.wondered = wondered;
    if (rewinds(st)) {
      st.moments = int(raw.moments, 0, MOMENT_MAX, 0);
      delete st.mark;
      if (!inner) {
        const mark = raw.mark ? cleanRun(raw.mark, planOf, true) : null;
        st.mark = mark && mark.turn === st.turn ? mark : snapshot(st);
        const back = raw.back ? cleanRun(raw.back, planOf, true) : null;
        st.back = back && (back.turn === st.turn - 1 || back.turn === st.turn) && back.phase === "play" ? back : null;
      }
    }
  }
  return st;
}
