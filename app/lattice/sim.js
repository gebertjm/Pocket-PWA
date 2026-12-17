// Lattice rules. Pure and deterministic: no DOM, clocks or randomness, so a
// level plus a list of actions always gives the same result (tests replay them).
//
// The board is a graph. You stand on one node and spend a step to move along
// an edge. Foes block their node until you beat them, locks need a key, and
// stat nodes can be attuned and upgraded with shards. Sockets take a rune you
// carry; a link rune opens that socket's dashed edges. Beat the Warden to win.
//
// Edges are two-way ("a-b"), one-way ("a>b": only from a to b), crumbling
// ("a~b": either way, once; it falls when you cross it) or thorny ("a^b":
// crossing costs `thorns` HP). Seals only let you in once a stat is high
// enough. Waxing foes gain might as your steps pass.
//
// Part 2 adds things that move or care where you come from:
//   gear    a node whose spokes turn one notch each time you step onto it;
//           only its open arms connect
//   patrol  a foe that walks a fixed beat, one node for each step you take;
//           you fight it if you end a step on the same node, or pass it
//           on an edge
//   sides   a foe's guard changes with the neighbour you strike it from
//
// Loom trials add two things:
//   exits   a level may have several wardens, each with an `exit` name;
//           beating any one wins, and the state records which
//   charms  abilities you bring in, each used once per run (see CHARMS): one
//           in era I trials, up to two in Weft trials
//
// Weft trials (era II) add three more:
//   fray        the Loom's Fray level: each one gives every warden +1 might
//   approaches  the thread you came in by changes the start: another start
//               node, locks already open, or foes already beaten
//   parTable    a proven par for each approach, Fray level and charm (or
//               pair of charms, "a+b" in CHARMS order)
//   bonus       Motifs woven on the Loom: extra start hp, atk, def, shards
//   ordeal      no par: "roots" (third star: no charm), "count" (third
//               star: won at Fray 1 or lower) or "cloth" (The Whole Cloth;
//               third star: won with `whole`, every Pattern motif found)

export const KINDS = [
  "start", "atk", "def", "hp", "cache", "foe", "warden", "rest",
  "key", "lock", "rune", "socket", "relic", "empty", "seal", "gear",
];
export const EDGE_KINDS = { "-": "two", ">": "one", "~": "crumble", "^": "thorn" };
// HP lost crossing a thorny edge, unless the level says otherwise.
export const THORNS = 2;
// Nodes a patrol can't walk through (they'd mean two fights or a blocker).
const NO_PATROL = ["foe", "warden", "lock", "seal"];
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
export const STAT_KINDS = ["atk", "def", "hp"];
// Charms, each usable once per run:
//   ferryman  cross one current against its flow
//   mason     the first crumbling bridge you cross holds
//   linchpin  turn a gear you stand on by one notch, once
//   wind      regain WIND HP anywhere (second wind), once
//   undertow  turn one current next to you around, for the rest of the run
//   vanguard  your first fight strikes the foe's weakest side
//   escapement  stand still for a step: patrols walk on and every gear
//               turns a notch, once
//   briarwalk   thorns cost you no HP (all run)
//   unwind      turn a gear you stand on back a notch, once
//   oar         cross any current against its flow, for OAR HP each time
//               (all run; an unspent ferryman crosses first, free)
export const CHARMS = ["ferryman", "mason", "linchpin", "wind", "undertow", "vanguard", "escapement", "briarwalk", "unwind", "oar", "signet", "picklock"];
export const CHARM_SLOTS = 2;
// The parTable key for a set of charms: "" (none), "a" or "a+b".
export const charmKey = (charms = []) => [...charms].sort((a, b) => CHARMS.indexOf(a) - CHARMS.indexOf(b)).join("+");
const asCharms = (c) => (c === null || c === undefined ? [] : Array.isArray(c) ? c : [c]);
export const FRAY_MAX = 4;
export const WIND = 4;
export const OAR = 1;
export const RUNES = ["might", "guard", "vigor", "link"];
// What a rune gives in a socket, and which neighbouring stat nodes add to it.
export const RUNE_EFFECT = {
  might: { stat: "atk", base: 2, per: 1 },
  guard: { stat: "def", base: 2, per: 1 },
  vigor: { stat: "hp", base: 4, per: 2 },
  link: null,
};

const parsePairs = (text = "") =>
  text
    .split(/\s+/)
    .filter(Boolean)
    .map((pair) => {
      const ends = pair.split("-");
      if (ends.length !== 2) throw new Error(`bad edge "${pair}"`);
      return ends;
    });

export function parseLevel(def) {
  const ids = Object.keys(def.nodes);
  const nodes = {};
  let start = null;
  const wardens = [];
  for (const id of ids) {
    const n = def.nodes[id];
    if (!/^[A-Za-z]\w*$/.test(id)) throw new Error(`${def.id}: node id "${id}" must be a word`);
    if (!KINDS.includes(n.kind)) throw new Error(`${def.id}: node ${id} has unknown kind ${n.kind}`);
    if (!Array.isArray(n.at) || n.at.length !== 2) throw new Error(`${def.id}: node ${id} needs at: [x, y]`);
    nodes[id] = { id, ...n };
    if (n.kind === "start") {
      if (start) throw new Error(`${def.id}: more than one start`);
      start = id;
    }
    if (n.kind === "warden") wardens.push(id);
  }
  if (!start) throw new Error(`${def.id}: no start`);
  if (!wardens.length) throw new Error(`${def.id}: no warden`);
  // Several wardens are several exits: each needs its own exit name.
  if (wardens.length > 1) {
    const names = wardens.map((id) => nodes[id].exit);
    if (names.some((x) => typeof x !== "string" || !x) || new Set(names).size !== names.length) {
      throw new Error(`${def.id}: more than one warden, so each needs its own exit`);
    }
  }
  const warden = wardens[0];
  const exits = wardens.filter((id) => nodes[id].exit).map((id) => ({ id, exit: nodes[id].exit }));
  for (const n of Object.values(nodes)) {
    if (n.kind === "seal" && !(STAT_KINDS.includes(n.stat) && n.need > 0)) {
      throw new Error(`${def.id}: seal ${n.id} needs a stat (atk, def or hp) and a need`);
    }
    if (n.kind === "gear") {
      const sp = n.spokes;
      if (!Array.isArray(sp) || sp.length < 2 || new Set(sp).size !== sp.length || sp.some((x) => !nodes[x] || x === n.id)) {
        throw new Error(`${def.id}: gear ${n.id} needs two or more different spokes`);
      }
      const arms = n.arms ?? [0];
      if (!arms.length || arms.some((i) => !Number.isInteger(i) || i < 0 || i >= sp.length) || new Set(arms).size !== arms.length) {
        throw new Error(`${def.id}: gear ${n.id} has bad arms`);
      }
    }
  }
  // `adj`: which nodes are next to each other, whatever the edge (socket
  // bonuses count these). `moves`: where you can step from each node, as
  // [to, edge index]. Each edge is [a, b, kind, key]; `key` names a fallen
  // crumbling edge in the state's marks.
  const adj = Object.fromEntries(ids.map((id) => [id, []]));
  const moves = Object.fromEntries(ids.map((id) => [id, []]));
  // `back`: steps against a current, which only the ferryman charm allows.
  const back = Object.fromEntries(ids.map((id) => [id, []]));
  const edges = [];
  const seen = new Set();
  for (const token of (def.edges || "").split(/\s+/).filter(Boolean)) {
    const m = token.match(/^(\w+)([->~^])(\w+)$/);
    if (!m) throw new Error(`${def.id}: bad edge "${token}"`);
    const [, a, sym, b] = m;
    if (!nodes[a] || !nodes[b]) throw new Error(`${def.id}: edge ${token} names a missing node`);
    const pair = [a, b].sort().join(" ");
    if (a === b || seen.has(pair)) throw new Error(`${def.id}: edge ${token} repeats a pair`);
    seen.add(pair);
    const kind = EDGE_KINDS[sym];
    const i = edges.length;
    edges.push([a, b, kind, token]);
    adj[a].push(b);
    adj[b].push(a);
    moves[a].push([b, i]);
    if (kind !== "one") moves[b].push([a, i]);
    else back[b].push([a, i]);
  }
  // Gear spokes are edges too: [gear, other, "spoke", key, spoke index].
  for (const g of Object.values(nodes)) {
    if (g.kind !== "gear") continue;
    g.spokes.forEach((x, k) => {
      const pair = [g.id, x].sort().join(" ");
      if (seen.has(pair)) throw new Error(`${def.id}: gear ${g.id} spoke ${x} repeats a pair`);
      seen.add(pair);
      const i = edges.length;
      edges.push([g.id, x, "spoke", `${g.id}*${x}`, k]);
      adj[g.id].push(x);
      adj[x].push(g.id);
      moves[g.id].push([x, i]);
      moves[x].push([g.id, i]);
    });
  }
  // Foes guarded differently from each side: `sides: { neighbour: change }`.
  for (const n of Object.values(nodes)) {
    if (!n.sides) continue;
    if (n.kind !== "foe" && n.kind !== "warden") throw new Error(`${def.id}: only foes have sides (${n.id})`);
    for (const [x, d] of Object.entries(n.sides)) {
      if (!adj[n.id].includes(x) || !Number.isInteger(d) || d === 0) throw new Error(`${def.id}: ${n.id} side ${x} is bad`);
    }
  }
  // Patrols: `route` is the beat, walked in a loop, one node per step.
  const patrols = (def.patrols || []).map((p) => {
    const route = typeof p.route === "string" ? p.route.split(/\s+/).filter(Boolean) : [...(p.route || [])];
    if (!/^[A-Za-z]\w*$/.test(p.id || "") || nodes[p.id]) throw new Error(`${def.id}: patrol id "${p.id}" must be a new word`);
    if (route.length < 2) throw new Error(`${def.id}: patrol ${p.id} needs a route`);
    route.forEach((id, i) => {
      if (!nodes[id] || NO_PATROL.includes(nodes[id].kind)) throw new Error(`${def.id}: patrol ${p.id} can't walk ${id}`);
      const next = route[(i + 1) % route.length];
      if (next !== id && !adj[id].includes(next)) throw new Error(`${def.id}: patrol ${p.id} jumps ${id} to ${next}`);
    });
    if (!(p.hp > 0)) throw new Error(`${def.id}: patrol ${p.id} needs hp`);
    return { kind: "patrol", def: 0, atk: 0, loot: 0, ...p, route };
  });
  if (new Set(patrols.map((p) => p.id)).size !== patrols.length) throw new Error(`${def.id}: patrol ids repeat`);
  // Steps after which every patrol is back where it began (0: no patrols).
  const clock = patrols.reduce((c, p) => (c * p.route.length) / gcd(c, p.route.length), patrols.length ? 1 : 0);
  // Dashed edges: the first end is the socket that opens them.
  const links = [];
  for (const [a, b] of parsePairs(def.links)) {
    if (nodes[a]?.kind !== "socket" || !nodes[b]) throw new Error(`${def.id}: link ${a}-${b} must start at a socket`);
    links.push([a, b]);
  }
  const thorns = def.thorns ?? THORNS;
  if (def.pars) {
    for (const [c, n] of Object.entries(def.pars)) {
      if (!CHARMS.includes(c) || !Number.isInteger(n) || n < 1) throw new Error(`${def.id}: bad par for ${c}`);
    }
  }
  // Approaches: { key: { name, text, at, open: [lock ids], down: [foe ids] } }.
  const approaches = def.approaches || null;
  for (const [k, a] of Object.entries(approaches || {})) {
    if (!/^[a-z]\w*$/.test(k)) throw new Error(`${def.id}: approach "${k}" must be a word`);
    if (a.at && (!nodes[a.at] || ["foe", "warden", "lock", "seal", "gear"].includes(nodes[a.at].kind))) {
      throw new Error(`${def.id}: approach ${k} starts on a bad node`);
    }
    for (const id of a.open || []) if (nodes[id]?.kind !== "lock") throw new Error(`${def.id}: approach ${k} opens ${id}, not a lock`);
    for (const id of a.down || []) if (nodes[id]?.kind !== "foe") throw new Error(`${def.id}: approach ${k} downs ${id}, not a foe`);
  }
  return { ...def, nodes, adj, moves, back, edges, links, start, warden, exits, patrols, clock, thorns, approaches };
}

// The step count for the third star, with the charms you brought (one, a
// list, or none), the approach you came in by and the Fray level (Weft
// trials). Bringing a charm never raises the par: it's the best of the
// plain par, each charm's and the pair's.
export function parFor(level, charm = null, approach = null, fray = 0) {
  const charms = asCharms(charm);
  if (level.parTable) {
    const row = level.parTable[approach ?? "_"] ?? level.parTable[Object.keys(level.parTable)[0]];
    const f = Math.max(0, Math.min(FRAY_MAX, fray));
    const keys = ["", ...charms, ...(charms.length > 1 ? [charmKey(charms)] : [])];
    return Math.min(...keys.map((k) => row[k]?.[f]).filter((x) => x > 0));
  }
  return Math.min(level.par, ...charms.map((c) => level.pars?.[c]).filter((x) => x > 0));
}

// The approach key a run uses: the one asked for, else the first (or none).
export function approachKey(level, approach = null) {
  if (!level.approaches) return null;
  if (approach && level.approaches[approach]) return approach;
  return Object.keys(level.approaches)[0];
}

// Options: charm (one charm) or charms (a list of up to CHARM_SLOTS), fray
// (0-4, Weft trials), approach (a key of the level's approaches), hp (a start
// HP set by the Loom, for an Ordeal) and bonus ({ hp, atk, def, shards } from
// the Loom's Motifs).
export function createState(level, { charm = null, charms = null, fray = 0, approach = null, hp: startHp = null, bonus = null, whole = false } = {}) {
  const list = charms ?? asCharms(charm);
  if (list.length > CHARM_SLOTS || new Set(list).size !== list.length) throw new Error(`bad charms ${list}`);
  for (const c of list) if (!CHARMS.includes(c)) throw new Error(`unknown charm ${c}`);
  if (!Number.isInteger(fray) || fray < 0 || fray > FRAY_MAX) throw new Error(`bad fray ${fray}`);
  if (approach !== null && !level.approaches?.[approach]) throw new Error(`unknown approach ${approach}`);
  const st = level.startStats || {};
  const b = bonus || {};
  const hp = (startHp ?? st.hp ?? 10) + (b.hp || 0);
  const runes = Object.fromEntries(RUNES.map((r) => [r, 0]));
  for (const r of st.runes || []) runes[r] += 1;
  const key = approachKey(level, approach);
  const way = key ? level.approaches[key] : {};
  const at = way.at || level.start;
  const marks = {};
  for (const id of way.open || []) marks[id] = "open";
  for (const id of way.down || []) marks[id] = "down";
  return {
    at,
    hp,
    maxHp: hp,
    atk: (st.atk ?? 1) + (b.atk || 0),
    def: (st.def ?? 0) + (b.def || 0),
    shards: (st.shards ?? 0) + (b.shards || 0),
    keys: st.keys ?? 0,
    runes,
    steps: 0,
    relic: false,
    won: false,
    exit: null, // the exit name of the warden you beat, in a level with several
    charms: charmKey(list) ? charmKey(list).split("+") : [],
    used: {}, // charm -> true once spent
    fray,
    approach: key,
    whole: Boolean(whole), // The Whole Cloth: every Pattern motif found
    // Per node: stat tier (1, 2), "down" (foe), "taken", "used" (rest),
    // "open" (lock) or a rune name (socket). Per edge token: "gone" (a fallen
    // bridge) or "flip" (a current turned by the undertow charm).
    marks,
    visited: { [at]: true },
  };
}

const clone = (s) => ({
  ...s,
  runes: { ...s.runes },
  marks: { ...s.marks },
  visited: { ...s.visited },
  used: { ...s.used },
});

// Whether charm `c` was brought and is still unspent.
export const charmReady = (s, c) => Boolean(s.charms?.includes(c) && !s.used?.[c]);
// Whether every charm brought has been spent.
export const charmsSpent = (s) => s.charms.every((c) => s.used[c]);

// How many notches gear `g` has turned (it turns as you step onto it).
export function gearTurn(s, g) {
  return s.marks[g.id] || 0;
}

// Whether an edge can be crossed now: a fallen bridge can't, and a gear's
// spoke only while one of its arms points along it.
export function isEdgeOpen(level, s, e) {
  if (e[2] === "crumble") return s.marks[e[3]] !== "gone";
  if (e[2] === "spoke") {
    const g = level.nodes[e[0]];
    const len = g.spokes.length;
    const k = (((e[4] - gearTurn(s, g)) % len) + len) % len;
    return (g.arms ?? [0]).includes(k);
  }
  return true;
}

const canFerry = (s) => charmReady(s, "ferryman") || Boolean(s.charms?.includes("oar"));
const isFlipped = (s, e) => e[2] === "one" && s.marks[e[3]] === "flip";

// The edge you'd use to step from `from` to `to`, if it's open. With the
// ferryman charm unused (or the oar), that can be a current taken against
// its flow. A current turned by the undertow charm flows the other way.
export function edgeBetween(level, s, from, to) {
  for (const [dest, i] of level.moves[from]) {
    if (dest !== to) continue;
    const e = level.edges[i];
    if (!isFlipped(s, e) && isEdgeOpen(level, s, e)) return e;
  }
  for (const [dest, i] of level.back[from]) {
    if (dest === to && isFlipped(s, level.edges[i])) return level.edges[i];
  }
  if (canFerry(s)) {
    for (const [dest, i] of level.back[from]) if (dest === to) return level.edges[i];
    for (const [dest, i] of level.moves[from]) if (dest === to && isFlipped(s, level.edges[i])) return level.edges[i];
  }
  return null;
}

// Whether stepping from `from` along edge `e` goes against its current.
export const isAgainst = (e, from, s = null) =>
  e[2] === "one" && (s && isFlipped(s, e) ? e[0] === from : e[1] === from);

// Where patrol `p` stands after `steps` steps.
export function patrolAt(p, steps) {
  return p.route[steps % p.route.length];
}

// Patrols still standing that your next step, to node `to`, would meet:
// ones that end the step there, and ones you'd pass on the same edge.
export function patrolsMeeting(level, s, to) {
  return level.patrols.filter((p) => {
    if (s.marks[p.id] === "down") return false;
    const next = patrolAt(p, s.steps + 1);
    return next === to || (next === s.at && patrolAt(p, s.steps) === to);
  });
}

export function neighbours(level, s, id) {
  const out = [];
  for (const [to] of [...level.moves[id], ...level.back[id]]) {
    if (!out.includes(to) && edgeBetween(level, s, id, to)) out.push(to);
  }
  for (const [sock, other] of level.links) {
    if (s.marks[sock] !== "link") continue;
    if (sock === id) out.push(other);
    else if (other === id) out.push(sock);
  }
  return out;
}

export function isLinkOpen(s, sock) {
  return s.marks[sock] === "link";
}

// A foe's might now. Waxing foes gain 1 for every `wax` steps you've taken,
// and in a Weft trial every warden gains 1 for each level of the Fray.
export function foeMight(s, n) {
  return (n.atk || 0) + (n.wax ? Math.floor(s.steps / n.wax) : 0) + (n.kind === "warden" ? s.fray || 0 : 0);
}

// The stat a seal checks (for vigor, your max HP).
export function sealValue(s, n) {
  return n.stat === "hp" ? s.maxHp : s[n.stat];
}
// What a seal asks of that stat: SIGNET less with the signet charm.
export const SIGNET = 2;
export const sealNeed = (s, n) => Math.max(1, n.need - (s.charms?.includes("signet") ? SIGNET : 0));
// Whether a lock can be opened now: with a key, or the picklock charm unspent.
const canPick = (s) => charmReady(s, "picklock");

// A foe's guard when you strike it from node `from` (its sides may differ).
export function foeGuard(n, from) {
  return Math.max(0, (n.def || 0) + (n.sides?.[from] || 0));
}

// A foe's guard on its weakest side (what the vanguard charm strikes).
export function weakestGuard(n) {
  return Math.max(0, (n.def || 0) + Math.min(0, ...Object.values(n.sides || {})));
}

const vanguardReady = (s) => charmReady(s, "vanguard");

// The fight against foe `n` from state `s`, striking from node `from`
// (where you stand): you strike first each round.
export function fightPreview(s, n, from = s.at) {
  const guard = vanguardReady(s) ? weakestGuard(n) : foeGuard(n, from);
  const dealt = Math.max(1, s.atk - guard);
  const rounds = Math.ceil(n.hp / dealt);
  const hit = Math.max(0, foeMight(s, n) - s.def);
  const taken = (rounds - 1) * hit;
  return { dealt, rounds, hit, taken, survives: taken < s.hp };
}

const isFoe = (n) => n.kind === "foe" || n.kind === "warden";

// What stepping from where you stand to `to` costs, in order: thorns on the
// way, then any patrol that meets you there, then the node's own foe.
// { thorns, fights: [{ foe, ...fightPreview }], hp (after), ok, why }.
export function arrival(level, s, to) {
  const out = { thorns: 0, rowed: 0, fights: [], hp: s.hp, ok: true, why: null };
  const e = edgeBetween(level, s, s.at, to);
  if (e && e[2] === "thorn" && !s.charms?.includes("briarwalk")) {
    out.thorns = level.thorns;
    out.hp -= level.thorns;
    if (out.hp <= 0) return { ...out, ok: false, why: "thorns" };
  }
  // Rowing against a current with the oar (the ferryman, unspent, is free).
  if (e && to !== s.at && isAgainst(e, s.at, s) && !charmReady(s, "ferryman")) {
    out.rowed = OAR;
    out.hp -= OAR;
    if (out.hp <= 0) return { ...out, ok: false, why: "row" };
  }
  const n = level.nodes[to];
  const foes = [...patrolsMeeting(level, s, to)];
  if (isFoe(n) && s.marks[to] !== "down") foes.push(n);
  for (const [k, foe] of foes.entries()) {
    // Only the first fight of a run gets the vanguard's strike.
    const f = fightPreview({ ...s, hp: out.hp, used: k > 0 ? { ...s.used, vanguard: true } : s.used }, foe, s.at);
    out.fights.push({ foe, ...f });
    out.hp -= f.taken;
    if (!f.survives) return { ...out, ok: false, why: "fight" };
  }
  return out;
}

// Why a move to `to` is impossible, or null if it is allowed.
export function moveBlocker(level, s, to, { wait = false } = {}) {
  if (s.won) return "done";
  if (wait) {
    const a = arrival(level, s, s.at);
    return a.ok ? null : a.why;
  }
  if (!neighbours(level, s, s.at).includes(to)) return "far";
  const n = level.nodes[to];
  if (n.kind === "lock" && s.marks[to] !== "open" && s.keys < 1 && !canPick(s)) return "key";
  if (n.kind === "seal" && sealValue(s, n) < sealNeed(s, n)) return "seal";
  const a = arrival(level, s, to);
  return a.ok ? null : a.why;
}

// Cost of attuning (tier 0 -> 1) or upgrading (1 -> 2) the stat node `n`.
export function tierCost(s, n) {
  const tier = s.marks[n.id] || 0;
  return tier < n.cost.length ? n.cost[tier] : null;
}

// What placing `rune` in socket `n` would add.
export function runeGain(level, s, n, rune) {
  const eff = RUNE_EFFECT[rune];
  if (!eff) return 0;
  let gain = eff.base;
  for (const id of level.adj[n.id]) {
    const m = level.nodes[id];
    if (m.kind === eff.stat && (s.marks[id] || 0) > 0) gain += eff.per;
  }
  return gain;
}

function turnGear(s, n, dir = 1) {
  const len = n.spokes.length;
  const turn = (gearTurn(s, n) + dir + len) % len;
  if (turn) s.marks[n.id] = turn;
  else delete s.marks[n.id];
}

function addStat(s, stat, gain) {
  if (stat === "hp") {
    s.maxHp += gain;
    s.hp += gain;
  } else {
    s[stat] += gain;
  }
}

// Actions available without moving, for the node you stand on.
export function nodeActions(level, s) {
  if (s.won) return [];
  const n = level.nodes[s.at];
  const out = [];
  if (STAT_KINDS.includes(n.kind)) {
    const tier = s.marks[n.id] || 0;
    const cost = tierCost(s, n);
    if (cost !== null) {
      out.push({
        type: tier === 0 ? "attune" : "upgrade",
        cost,
        gain: n.gain[tier],
        stat: n.kind,
        ok: s.shards >= cost,
      });
    }
  } else if (n.kind === "rest" && !s.marks[n.id]) {
    out.push({ type: "rest", gain: s.maxHp - s.hp, ok: s.hp < s.maxHp });
  } else if (n.kind === "socket" && !s.marks[n.id]) {
    for (const rune of RUNES) {
      if (s.runes[rune] < 1) continue;
      const opens = level.links.filter(([sock]) => sock === n.id).length;
      if (rune === "link" && !opens) continue;
      out.push({ type: "place", rune, gain: runeGain(level, s, n, rune), stat: RUNE_EFFECT[rune]?.stat, opens, ok: true });
    }
  }
  if (charmReady(s, "linchpin") && n.kind === "gear") out.push({ type: "turn", ok: true });
  if (charmReady(s, "unwind") && n.kind === "gear") out.push({ type: "unwind", ok: true });
  // Undertow: turn around any current that touches this node.
  if (charmReady(s, "undertow")) {
    for (const e of level.edges) {
      if (e[2] === "one" && (e[0] === n.id || e[1] === n.id)) out.push({ type: "flip", edge: e[3], ok: true });
    }
  }
  // Second wind works on any node.
  if (charmReady(s, "wind") && s.hp < s.maxHp) {
    out.push({ type: "wind", gain: Math.min(WIND, s.maxHp - s.hp), ok: true });
  }
  // Escapement: wait a step where you stand (a patrol may walk into you).
  if (charmReady(s, "escapement")) out.push({ type: "wait", ok: !moveBlocker(level, s, s.at, { wait: true }) });
  return out;
}

// Apply one action and return the new state. Throws on an illegal action.
//   { type: "move", to }  { type: "attune" }  { type: "upgrade" }
//   { type: "rest" }      { type: "place", rune }
export function apply(level, state, action) {
  const s = clone(state);
  if (s.won) throw new Error("level already won");
  if (action.type === "move") {
    const why = moveBlocker(level, s, action.to);
    if (why) throw new Error(`can't move to ${action.to}: ${why}`);
    const n = level.nodes[action.to];
    const e = edgeBetween(level, s, s.at, action.to);
    const met = arrival(level, state, action.to);
    if (e && isAgainst(e, s.at, s) && charmReady(s, "ferryman")) s.used.ferryman = true;
    if (met.fights.length && vanguardReady(s)) s.used.vanguard = true;
    if (e && e[2] === "crumble") {
      if (charmReady(s, "mason")) s.used.mason = true;
      else s.marks[e[3]] = "gone";
    }
    if (n.kind === "gear") turnGear(s, n);
    if (n.kind === "lock" && s.marks[n.id] !== "open") {
      // A key if you have one; else the picklock.
      if (s.keys >= 1) s.keys -= 1;
      else s.used.picklock = true;
      s.marks[n.id] = "open";
    }
    s.hp = met.hp;
    for (const { foe } of met.fights) {
      s.marks[foe.id] = "down";
      s.shards += foe.loot || 0;
      if (foe.kind === "warden") {
        s.won = true;
        s.exit = foe.exit ?? null;
      }
    }
    if (!s.marks[n.id]) {
      if (n.kind === "cache") {
        s.shards += n.shards;
        s.marks[n.id] = "taken";
      } else if (n.kind === "key") {
        s.keys += 1;
        s.marks[n.id] = "taken";
      } else if (n.kind === "rune") {
        s.runes[n.rune] += 1;
        s.marks[n.id] = "taken";
      } else if (n.kind === "relic") {
        s.relic = true;
        s.marks[n.id] = "taken";
      }
    }
    s.steps += 1;
    s.at = n.id;
    s.visited[n.id] = true;
    return s;
  }
  if (action.type === "wait") return wait(level, state);
  const n = level.nodes[s.at];
  const found = nodeActions(level, s).find(
    (a) => a.type === action.type && (action.type !== "place" || a.rune === action.rune) && (action.type !== "flip" || a.edge === action.edge),
  );
  if (!found || !found.ok) throw new Error(`can't ${action.type} at ${s.at}`);
  if (action.type === "attune" || action.type === "upgrade") {
    s.shards -= found.cost;
    s.marks[n.id] = (s.marks[n.id] || 0) + 1;
    addStat(s, n.kind, found.gain);
  } else if (action.type === "rest") {
    s.hp = s.maxHp;
    s.marks[n.id] = "used";
  } else if (action.type === "turn") {
    turnGear(s, n);
    s.used.linchpin = true;
  } else if (action.type === "unwind") {
    turnGear(s, n, -1);
    s.used.unwind = true;
  } else if (action.type === "wind") {
    s.hp += found.gain;
    s.used.wind = true;
  } else if (action.type === "flip") {
    s.marks[action.edge] = "flip";
    s.used.undertow = true;
  } else if (action.type === "place") {
    s.runes[action.rune] -= 1;
    s.marks[n.id] = action.rune;
    if (RUNE_EFFECT[action.rune]) addStat(s, RUNE_EFFECT[action.rune].stat, found.gain);
  }
  return s;
}

// Escapement: a step spent standing still. Patrols walk on (one may walk
// into you, and you fight it), waxing foes wax, and every gear turns.
function wait(level, state) {
  if (!charmReady(state, "escapement")) throw new Error(`can't wait at ${state.at}`);
  const why = moveBlocker(level, state, state.at, { wait: true });
  if (why) throw new Error(`can't wait at ${state.at}: ${why}`);
  const s = clone(state);
  const met = arrival(level, state, state.at);
  s.used.escapement = true;
  s.hp = met.hp;
  for (const { foe } of met.fights) {
    s.marks[foe.id] = "down";
    s.shards += foe.loot || 0;
  }
  for (const g of Object.values(level.nodes)) if (g.kind === "gear") turnGear(s, g);
  s.steps += 1;
  return s;
}

// Replay scripts: space-separated tokens. A node id moves there; ".a"
// attunes, ".u" upgrades, ".r" rests, ".w" takes a second wind, ".t" turns
// a gear (linchpin), ".b" turns it back (unwind), ".f:a>b" turns the
// current a>b (undertow), ".e" waits a step (escapement) and ".<rune>"
// places that rune.
export function parseScript(text) {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((t) => {
      if (!t.startsWith(".")) return { type: "move", to: t };
      const w = t.slice(1);
      if (w === "a") return { type: "attune" };
      if (w === "u") return { type: "upgrade" };
      if (w === "r") return { type: "rest" };
      if (w === "w") return { type: "wind" };
      if (w === "t") return { type: "turn" };
      if (w === "b") return { type: "unwind" };
      if (w === "e") return { type: "wait" };
      if (w.startsWith("f:")) return { type: "flip", edge: w.slice(2) };
      if (RUNES.includes(w)) return { type: "place", rune: w };
      throw new Error(`bad token ${t}`);
    });
}

export function actionToken(a) {
  if (a.type === "move") return a.to;
  if (a.type === "attune") return ".a";
  if (a.type === "upgrade") return ".u";
  if (a.type === "rest") return ".r";
  if (a.type === "wind") return ".w";
  if (a.type === "turn") return ".t";
  if (a.type === "unwind") return ".b";
  if (a.type === "wait") return ".e";
  if (a.type === "flip") return `.f:${a.edge}`;
  return `.${a.rune}`;
}

export function runScript(level, text, opts = {}) {
  let s = createState(level, opts);
  for (const a of parseScript(text)) s = apply(level, s, a);
  return s;
}

// Stars: finished, relic found, and steps within par (for the charms
// brought). An Ordeal has no par: The First Weave's third star is a win with
// no charm, The Long Count's a win at Fray 1 or lower, The Whole Cloth's a
// win with every Pattern motif found.
export function thirdStar(level, s) {
  if (level.ordeal === "count") return s.fray <= 1;
  if (level.ordeal === "cloth") return s.whole;
  if (level.ordeal) return !s.charms.length;
  return s.steps <= parFor(level, s.charms, s.approach, s.fray);
}

export function starsFor(level, s) {
  if (!s.won) return 0;
  const third = thirdStar(level, s);
  return 1 + (s.relic ? 1 : 0) + (third ? 1 : 0);
}
