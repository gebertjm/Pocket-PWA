// Lattice rules. Pure and deterministic: no DOM, clocks or randomness, so a
// level plus a list of actions always gives the same result (tests replay them).
//
// The board is a graph. You stand on one node and spend a step to move along
// an edge. Foes block their node until you beat them, locks need a key, and
// stat nodes can be attuned and upgraded with shards. Sockets take a rune you
// carry; a link rune opens that socket's dashed edges. Beat the Warden to win.

export const KINDS = [
  "start", "atk", "def", "hp", "cache", "foe", "warden", "rest",
  "key", "lock", "rune", "socket", "relic", "empty",
];
export const STAT_KINDS = ["atk", "def", "hp"];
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
  let warden = null;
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
    if (n.kind === "warden") {
      if (warden) throw new Error(`${def.id}: more than one warden`);
      warden = id;
    }
  }
  if (!start) throw new Error(`${def.id}: no start`);
  if (!warden) throw new Error(`${def.id}: no warden`);
  const adj = Object.fromEntries(ids.map((id) => [id, []]));
  const edges = [];
  for (const [a, b] of parsePairs(def.edges)) {
    if (!nodes[a] || !nodes[b]) throw new Error(`${def.id}: edge ${a}-${b} names a missing node`);
    adj[a].push(b);
    adj[b].push(a);
    edges.push([a, b]);
  }
  // Dashed edges: the first end is the socket that opens them.
  const links = [];
  for (const [a, b] of parsePairs(def.links)) {
    if (nodes[a]?.kind !== "socket" || !nodes[b]) throw new Error(`${def.id}: link ${a}-${b} must start at a socket`);
    links.push([a, b]);
  }
  return { ...def, nodes, adj, edges, links, start, warden };
}

export function createState(level) {
  const st = level.startStats || {};
  const hp = st.hp ?? 10;
  const runes = Object.fromEntries(RUNES.map((r) => [r, 0]));
  for (const r of st.runes || []) runes[r] += 1;
  return {
    at: level.start,
    hp,
    maxHp: hp,
    atk: st.atk ?? 1,
    def: st.def ?? 0,
    shards: st.shards ?? 0,
    keys: st.keys ?? 0,
    runes,
    steps: 0,
    relic: false,
    won: false,
    // Per node: stat tier (1, 2), "down" (foe), "taken", "used" (rest),
    // "open" (lock) or a rune name (socket).
    marks: {},
    visited: { [level.start]: true },
  };
}

const clone = (s) => ({
  ...s,
  runes: { ...s.runes },
  marks: { ...s.marks },
  visited: { ...s.visited },
});

export function neighbours(level, s, id) {
  const out = [...level.adj[id]];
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

// The fight against foe node `n` from state `s`: you strike first each round.
export function fightPreview(s, n) {
  const dealt = Math.max(1, s.atk - (n.def || 0));
  const rounds = Math.ceil(n.hp / dealt);
  const hit = Math.max(0, (n.atk || 0) - s.def);
  const taken = (rounds - 1) * hit;
  return { dealt, rounds, hit, taken, survives: taken < s.hp };
}

const isFoe = (n) => n.kind === "foe" || n.kind === "warden";

// Why a move to `to` is impossible, or null if it is allowed.
export function moveBlocker(level, s, to) {
  if (s.won) return "done";
  if (!neighbours(level, s, s.at).includes(to)) return "far";
  const n = level.nodes[to];
  if (n.kind === "lock" && s.marks[to] !== "open" && s.keys < 1) return "key";
  if (isFoe(n) && s.marks[to] !== "down" && !fightPreview(s, n).survives) return "fight";
  return null;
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
    s.steps += 1;
    if (n.kind === "lock" && s.marks[n.id] !== "open") {
      s.keys -= 1;
      s.marks[n.id] = "open";
    }
    if (isFoe(n) && s.marks[n.id] !== "down") {
      s.hp -= fightPreview(s, n).taken;
      s.marks[n.id] = "down";
      s.shards += n.loot || 0;
      if (n.kind === "warden") s.won = true;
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
    s.at = n.id;
    s.visited[n.id] = true;
    return s;
  }
  const n = level.nodes[s.at];
  const found = nodeActions(level, s).find(
    (a) => a.type === action.type && (action.type !== "place" || a.rune === action.rune),
  );
  if (!found || !found.ok) throw new Error(`can't ${action.type} at ${s.at}`);
  if (action.type === "attune" || action.type === "upgrade") {
    s.shards -= found.cost;
    s.marks[n.id] = (s.marks[n.id] || 0) + 1;
    addStat(s, n.kind, found.gain);
  } else if (action.type === "rest") {
    s.hp = s.maxHp;
    s.marks[n.id] = "used";
  } else if (action.type === "place") {
    s.runes[action.rune] -= 1;
    s.marks[n.id] = action.rune;
    if (RUNE_EFFECT[action.rune]) addStat(s, RUNE_EFFECT[action.rune].stat, found.gain);
  }
  return s;
}

// Replay scripts: space-separated tokens. A node id moves there; ".a"
// attunes, ".u" upgrades, ".r" rests and ".<rune>" places that rune.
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
      if (RUNES.includes(w)) return { type: "place", rune: w };
      throw new Error(`bad token ${t}`);
    });
}

export function actionToken(a) {
  if (a.type === "move") return a.to;
  if (a.type === "attune") return ".a";
  if (a.type === "upgrade") return ".u";
  if (a.type === "rest") return ".r";
  return `.${a.rune}`;
}

export function runScript(level, text) {
  let s = createState(level);
  for (const a of parseScript(text)) s = apply(level, s, a);
  return s;
}

// Stars: finished, relic found, and steps within par.
export function starsFor(level, s) {
  if (!s.won) return 0;
  return 1 + (s.relic ? 1 : 0) + (s.steps <= level.par ? 1 : 0);
}
