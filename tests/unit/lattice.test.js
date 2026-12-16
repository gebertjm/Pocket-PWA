// Rules of Lattice, level validity, every level's replays and saved progress.
import { test } from "node:test";
import assert from "node:assert/strict";
import { LEVELS, CHAPTERS } from "../../app/lattice/levels.js";
import {
  parseLevel, createState, apply, neighbours, moveBlocker, fightPreview, nodeActions,
  runeGain, parseScript, runScript, starsFor, KINDS, foeMight,
} from "../../app/lattice/sim.js";
import {
  sanitizeLattice, recordLatticeWin, isLatticeUnlocked, latticeStars, latticePrereq, latticeNext,
} from "../../app/lattice/save.js";
import { SOLUTIONS } from "./lattice-solutions.js";

// A small board for rule tests: s - a - b - W, plus whatever `extra` adds.
const board = (nodes, edges, extra = {}) =>
  parseLevel({
    id: "test",
    par: 0,
    startStats: { hp: 10, atk: 2 },
    nodes: { s: { at: [0, 0], kind: "start" }, W: { at: [9, 0], kind: "warden", name: "W", hp: 1, atk: 0 }, ...nodes },
    edges,
    ...extra,
  });
const go = (level, s, ...script) => {
  for (const a of parseScript(script.join(" "))) s = apply(level, s, a);
  return s;
};

// ---------- Levels ----------

test("levels have unique ids in chapter order, and every chapter has levels", () => {
  const ids = LEVELS.map((l) => l.id);
  assert.equal(new Set(ids).size, ids.length);
  let prev = [0, 0];
  for (const id of ids) {
    const [c, n] = id.split("-").map(Number);
    assert.ok(c > prev[0] || (c === prev[0] && n === prev[1] + 1), `${id} out of order`);
    assert.ok(n === 1 || c === prev[0], `${id} skips a number`);
    assert.ok(CHAPTERS.some((ch) => ch.id === c), `${id} has no chapter`);
    prev = [c, n];
  }
  for (const ch of CHAPTERS) assert.ok(ids.some((id) => id.startsWith(`${ch.id}-`)), `chapter ${ch.id} is empty`);
});

test("every level parses, has a relic, eras, and nodes on distinct spots", () => {
  for (const def of LEVELS) {
    const level = parseLevel(def);
    const nodes = Object.values(level.nodes);
    assert.equal(nodes.filter((n) => n.kind === "relic").length, 1, `${def.id} needs one relic for its second star`);
    assert.ok(Number.isInteger(def.par) && def.par > 0, `${def.id} par`);
    assert.ok(def.name && def.name.length <= 20, `${def.id} name`);
    assert.ok(Array.isArray(def.eras) && def.eras.length >= 1, `${def.id} eras`);
    const spots = nodes.map((n) => n.at.join(","));
    assert.equal(new Set(spots).size, spots.length, `${def.id} has two nodes on one spot`);
    for (const n of nodes) {
      assert.ok(n.at.every((v) => Number.isInteger(v) && v >= 0), `${def.id}.${n.id} position`);
      if (["atk", "def", "hp"].includes(n.kind)) {
        assert.ok(n.cost.length >= 1 && n.cost.length === n.gain.length, `${def.id}.${n.id} tiers`);
      }
      if (n.kind === "foe" || n.kind === "warden") assert.ok(n.name && n.hp > 0, `${def.id}.${n.id} foe`);
      if (n.kind === "rune") assert.ok(["might", "guard", "vigor", "link"].includes(n.rune), `${def.id}.${n.id} rune`);
    }
    // Every node can be reached from the start, following one-way edges.
    const seen = new Set([level.start]);
    const queue = [level.start];
    while (queue.length) {
      const id = queue.shift();
      const next = [...level.moves[id].map(([to]) => to), ...level.links.filter(([a]) => a === id).map(([, b]) => b)];
      for (const m of next) if (!seen.has(m)) seen.add(m), queue.push(m);
    }
    assert.equal(seen.size, nodes.length, `${def.id} has unreachable nodes`);
  }
});

test("every level has a replay that beats the Warden within par", () => {
  for (const def of LEVELS) {
    const sol = SOLUTIONS[def.id];
    assert.ok(sol, `${def.id} has no replay`);
    const s = runScript(parseLevel(def), sol.target);
    assert.ok(s.won, `${def.id} target replay doesn't win`);
    assert.ok(s.steps <= def.par, `${def.id} replay takes ${s.steps} steps, par is ${def.par}`);
  }
});

test("every level has a replay that takes the relic and wins, off the shortest route", () => {
  for (const def of LEVELS) {
    const s = runScript(parseLevel(def), SOLUTIONS[def.id].relic);
    assert.ok(s.won && s.relic, `${def.id} relic replay`);
    // The relic is a detour, never on the fewest-steps route (else the star is free).
    assert.ok(s.steps > def.par, `${def.id}: the relic is on a par route`);
    assert.equal(starsFor(parseLevel(def), s), 2);
  }
});

// ---------- Rules ----------

test("moving costs a step and only goes along edges", () => {
  const level = board({ a: { at: [1, 0], kind: "empty" } }, "s-a a-W");
  let s = createState(level);
  assert.deepEqual(neighbours(level, s, "s"), ["a"]);
  assert.equal(moveBlocker(level, s, "W"), "far");
  assert.throws(() => apply(level, s, { type: "move", to: "W" }));
  s = go(level, s, "a");
  assert.equal(s.steps, 1);
  assert.equal(s.at, "a");
  assert.ok(s.visited.a);
});

test("apply never changes the state it is given (undo relies on it)", () => {
  const level = board({ c: { at: [1, 0], kind: "cache", shards: 3 } }, "s-c c-W");
  const s0 = createState(level);
  const copy = structuredClone(s0);
  go(level, s0, "c");
  assert.deepEqual(s0, copy);
});

test("fights are certain: you strike first and take a hit each round the foe survives", () => {
  const foe = { hp: 7, atk: 4, def: 1 };
  // atk 3 deals 2, so 4 rounds; the foe hits 3 times for 4 - 1 = 3 each.
  assert.deepEqual(fightPreview({ atk: 3, def: 1, hp: 10 }, foe), { dealt: 2, rounds: 4, hit: 3, taken: 9, survives: true });
  assert.equal(fightPreview({ atk: 3, def: 1, hp: 9 }, foe).survives, false);
  // A blow always deals at least 1; guard can block a foe entirely.
  assert.equal(fightPreview({ atk: 1, def: 0, hp: 1 }, { hp: 2, atk: 0, def: 5 }).dealt, 1);
  assert.equal(fightPreview({ atk: 1, def: 9, hp: 1 }, { hp: 5, atk: 4 }).taken, 0);
});

test("a foe you can't survive blocks the way; beating one drops loot and stays beaten", () => {
  const level = board(
    {
      f: { at: [1, 0], kind: "foe", name: "F", hp: 4, atk: 3, loot: 2 },
      g: { at: [1, 1], kind: "foe", name: "G", hp: 99, atk: 9 },
    },
    "s-f f-W s-g",
  );
  let s = createState(level);
  assert.equal(moveBlocker(level, s, "g"), "fight");
  s = go(level, s, "f");
  assert.equal(s.hp, 10 - 3);
  assert.equal(s.shards, 2);
  assert.equal(s.marks.f, "down");
  s = go(level, s, "s", "f");
  assert.equal(s.hp, 7, "no second fight");
  assert.equal(s.shards, 2, "no second loot");
});

test("stat nodes attune then upgrade for shards, adding their gain", () => {
  const level = board(
    {
      c: { at: [1, 0], kind: "cache", shards: 5 },
      a: { at: [2, 0], kind: "atk", cost: [2, 3], gain: [1, 2] },
      h: { at: [2, 1], kind: "hp", cost: [1], gain: [4] },
    },
    "s-c c-a a-W a-h",
  );
  let s = go(level, createState(level), "c", "a");
  assert.deepEqual(nodeActions(level, s).map((x) => [x.type, x.cost, x.gain, x.ok]), [["attune", 2, 1, true]]);
  s = go(level, s, ".a");
  assert.equal(s.atk, 3);
  assert.equal(s.shards, 3);
  s = go(level, s, ".u");
  assert.equal(s.atk, 5);
  assert.equal(s.shards, 0);
  assert.deepEqual(nodeActions(level, s), [], "fully upgraded");
  s = go(level, createState(level), "c", "a", "h", ".a");
  assert.equal(s.maxHp, 14);
  assert.equal(s.hp, 14);
  assert.throws(() => go(level, go(level, createState(level), "c", "a"), ".u"), "can't upgrade before attuning");
});

test("attuning without enough shards is refused", () => {
  const level = board({ a: { at: [1, 0], kind: "def", cost: [2], gain: [1] } }, "s-a a-W");
  const s = go(level, createState(level), "a");
  assert.equal(nodeActions(level, s)[0].ok, false);
  assert.throws(() => apply(level, s, { type: "attune" }));
});

test("a key opens one lock for good", () => {
  const level = board(
    {
      k: { at: [1, 0], kind: "key" },
      L: { at: [2, 0], kind: "lock" },
      M: { at: [2, 1], kind: "lock" },
    },
    "s-k k-L L-W k-M",
  );
  let s = createState(level);
  s = go(level, s, "k");
  assert.equal(s.keys, 1);
  s = go(level, s, "L");
  assert.equal(s.keys, 0);
  assert.equal(s.marks.L, "open");
  s = go(level, s, "k");
  assert.equal(moveBlocker(level, s, "M"), "key");
  s = go(level, s, "L");
  assert.equal(s.steps, 4, "an open lock needs no key");
});

test("a spring refills HP once", () => {
  const level = board(
    { f: { at: [1, 0], kind: "foe", name: "F", hp: 4, atk: 3 }, r: { at: [2, 0], kind: "rest" } },
    "s-f f-r r-W",
  );
  let s = go(level, createState(level), "f", "r");
  assert.equal(s.hp, 7);
  s = go(level, s, ".r");
  assert.equal(s.hp, 10);
  assert.deepEqual(nodeActions(level, s), []);
});

test("rune sockets grow beside attuned nodes of their kind", () => {
  const level = board(
    {
      c: { at: [1, 0], kind: "cache", shards: 9 },
      d1: { at: [2, 0], kind: "def", cost: [1], gain: [1] },
      d2: { at: [2, 1], kind: "def", cost: [1], gain: [1] },
      x: { at: [3, 0], kind: "socket" },
      g: { at: [1, 1], kind: "rune", rune: "guard" },
    },
    "s-c c-d1 s-g d1-x d2-x x-W c-d2",
  );
  let s = go(level, createState(level), "g", "s", "c", "d1", ".a", "x");
  assert.equal(runeGain(level, s, level.nodes.x, "guard"), 3);
  s = go(level, s, "d2", ".a", "x");
  assert.equal(runeGain(level, s, level.nodes.x, "guard"), 4);
  const def = s.def;
  s = go(level, s, ".guard");
  assert.equal(s.def, def + 4);
  assert.equal(s.marks.x, "guard");
  assert.equal(s.runes.guard, 0);
  assert.deepEqual(nodeActions(level, s), [], "a socket holds one rune");
});

test("a link rune opens its socket's dashed paths, both ways", () => {
  const level = board(
    {
      l: { at: [1, 0], kind: "rune", rune: "link" },
      x: { at: [2, 0], kind: "socket" },
      y: { at: [2, 1], kind: "socket" },
      far: { at: [5, 0], kind: "empty" },
    },
    "s-l l-x l-y far-W",
    { links: "x-far" },
  );
  let s = go(level, createState(level), "l", "x");
  assert.equal(moveBlocker(level, s, "far"), "far");
  s = go(level, s, ".link");
  assert.ok(neighbours(level, s, "x").includes("far"));
  assert.ok(neighbours(level, s, "far").includes("x"));
  s = go(level, s, "far", "W");
  assert.ok(s.won);
  // A socket with no dashed path isn't offered the link rune.
  const t = go(level, createState(level), "l", "y");
  assert.deepEqual(nodeActions(level, t), []);
});

test("one-way edges go only from the first node to the second", () => {
  const level = board({ a: { at: [1, 0], kind: "empty" }, b: { at: [2, 0], kind: "empty" } }, "s>a a-b b>s a>W");
  let s = createState(level);
  assert.deepEqual(neighbours(level, s, "s"), ["a"]);
  s = go(level, s, "a");
  assert.deepEqual(neighbours(level, s, "a").sort(), ["W", "b"]);
  assert.equal(moveBlocker(level, s, "s"), "far", "can't go back against the arrow");
  s = go(level, s, "b", "s", "a", "W");
  assert.ok(s.won);
});

test("a crumbling bridge can be crossed once, either way, then it's gone", () => {
  const level = board({ a: { at: [1, 0], kind: "empty" }, b: { at: [1, 1], kind: "empty" } }, "s~a a-W s-b b-a");
  // Forwards: s to a. The bridge falls behind you.
  let s = go(level, createState(level), "a");
  assert.equal(s.marks["s~a"], "gone");
  assert.equal(moveBlocker(level, s, "s"), "far");
  s = go(level, s, "b", "s");
  assert.ok(!neighbours(level, s, "s").includes("a"));
  // Backwards: a to s counts as its one crossing too.
  s = go(level, createState(level), "b", "a");
  assert.equal(moveBlocker(level, s, "s"), null, "it stands until crossed");
  s = go(level, s, "s");
  assert.equal(s.marks["s~a"], "gone");
  assert.ok(!neighbours(level, s, "s").includes("a"));
});

test("seals let you in only once the stat is high enough, and stay open", () => {
  const level = board(
    {
      c: { at: [1, 0], kind: "cache", shards: 2 },
      a: { at: [2, 0], kind: "atk", cost: [2], gain: [2] },
      g: { at: [3, 0], kind: "seal", stat: "atk", need: 4 },
      h: { at: [3, 1], kind: "seal", stat: "hp", need: 12 },
    },
    "s-c c-a a-g g-W a-h",
  );
  let s = go(level, createState(level), "c", "a");
  assert.equal(moveBlocker(level, s, "g"), "seal");
  assert.equal(moveBlocker(level, s, "h"), "seal", "vigor seals check max HP");
  s = go(level, s, ".a", "g", "W");
  assert.ok(s.won);
  assert.throws(() => parseLevel({ ...level, edges: "s-W", nodes: { ...level.nodes, g: { at: [3, 0], kind: "seal", stat: "luck", need: 1 } } }), /seal/);
});

test("waxing foes gain might as your steps pass, and fights use it", () => {
  const level = board(
    {
      a: { at: [1, 0], kind: "empty" },
      b: { at: [1, 1], kind: "empty" },
      f: { at: [2, 0], kind: "foe", name: "F", hp: 4, atk: 2, wax: 2 },
    },
    "s-a s-b b-a a-f f-W",
  );
  const n = level.nodes.f;
  let s = go(level, createState(level), "a");
  assert.equal(foeMight(s, n), 2);
  // atk 2 vs hp 4: 2 blows, so one hit back, of the foe's might when you step in.
  assert.equal(fightPreview(s, n).taken, 2);
  assert.equal(go(level, s, "f").hp, 8);
  s = go(level, createState(level), "b", "a");
  assert.equal(s.steps, 2);
  assert.equal(foeMight(s, n), 3);
  assert.equal(go(level, s, "f").hp, 7);
  s = go(level, createState(level), "b", "s", "a", "b", "a");
  assert.equal(foeMight(s, n), 4);
  assert.equal(go(level, s, "f").hp, 6);
});

test("beating the Warden wins; nothing happens after", () => {
  const level = board({ r: { at: [1, 0], kind: "relic" } }, "s-r r-W");
  const s = go(level, createState(level), "r", "W");
  assert.ok(s.won && s.relic);
  assert.equal(moveBlocker(level, s, "r"), "done");
  assert.throws(() => apply(level, s, { type: "move", to: "r" }));
  assert.deepEqual(nodeActions(level, s), []);
});

test("stars: win, relic, and steps within par", () => {
  const level = board({ r: { at: [1, 0], kind: "relic" }, e: { at: [1, 1], kind: "empty" } }, "s-r r-W s-e e-W", { par: 2 });
  assert.equal(starsFor(level, createState(level)), 0);
  assert.equal(starsFor(level, go(level, createState(level), "e", "W")), 2);
  assert.equal(starsFor(level, go(level, createState(level), "r", "W")), 3);
  assert.equal(starsFor(level, go(level, createState(level), "r", "s", "e", "W")), 2);
});

test("levels are checked when parsed", () => {
  const base = { id: "t", nodes: { s: { at: [0, 0], kind: "start" }, W: { at: [1, 0], kind: "warden", hp: 1 } } };
  assert.doesNotThrow(() => parseLevel({ ...base, edges: "s-W" }));
  assert.throws(() => parseLevel({ ...base, edges: "s-X" }), /missing/);
  assert.throws(() => parseLevel({ ...base, edges: "s-W-s" }), /bad edge/);
  assert.throws(() => parseLevel({ ...base, edges: "s=W" }), /bad edge/);
  assert.throws(() => parseLevel({ ...base, edges: "s-W W>s" }), /repeats/);
  assert.doesNotThrow(() => parseLevel({ ...base, edges: "s>W" }));
  assert.doesNotThrow(() => parseLevel({ ...base, edges: "s~W" }));
  assert.throws(() => parseLevel({ ...base, links: "s-W" }), /socket/);
  assert.throws(() => parseLevel({ ...base, nodes: { ...base.nodes, "2x": { at: [2, 0], kind: "empty" } } }), /word/);
  assert.throws(() => parseLevel({ ...base, nodes: { ...base.nodes, q: { at: [2, 0], kind: "dragon" } } }), /kind/);
  assert.throws(() => parseLevel({ ...base, nodes: { s: base.nodes.s } }), /warden/);
  assert.equal(KINDS.includes("socket"), true);
});

test("the replay format rejects bad tokens", () => {
  assert.deepEqual(parseScript("a .a .u .r .might b"), [
    { type: "move", to: "a" }, { type: "attune" }, { type: "upgrade" }, { type: "rest" },
    { type: "place", rune: "might" }, { type: "move", to: "b" },
  ]);
  assert.throws(() => parseScript(".zap"), /bad token/);
});

test("the rules never read clocks, randomness or the page", async () => {
  const { readFile } = await import("node:fs/promises");
  const src = (await readFile(new URL("../../app/lattice/sim.js", import.meta.url), "utf8")).replace(/\/\/.*$/gm, "");
  for (const banned of ["Math.random", "Date", "performance", "document", "window", "localStorage"]) {
    assert.ok(!src.includes(banned), `sim.js uses ${banned}`);
  }
});

// ---------- Saved progress ----------

test("saved progress is cleaned: unknown levels and bad values are dropped", () => {
  assert.deepEqual(sanitizeLattice(null), { levels: {} });
  assert.deepEqual(sanitizeLattice("nope"), { levels: {} });
  const clean = sanitizeLattice({
    levels: {
      "1-1": { done: true, relic: true, best: 4 },
      "1-2": { done: true, best: -3 },
      "1-3": { done: false, best: 2 },
      "9-9": { done: true, best: 1 },
    },
  });
  assert.deepEqual(clean, { levels: { "1-1": { done: true, relic: true, best: 4 }, "1-2": { done: true, relic: false, best: 9999 } } });
});

test("Masterworks is optional: chapter 4 opens alongside it, and the main path skips it", () => {
  assert.ok(CHAPTERS.find((c) => c.id === 3).optional);
  const done = (...ids) => ({ levels: Object.fromEntries(ids.map((id) => [id, { done: true, relic: false, best: 99 }])) });
  const through24 = ["1-1", "1-2", "1-3", "1-4", "2-1", "2-2", "2-3", "2-4"];
  // Winning 2-4 opens both 3-1 and 4-1, and nothing further.
  let p = done(...through24.slice(0, -1));
  assert.ok(!isLatticeUnlocked(p, "3-1"));
  assert.ok(!isLatticeUnlocked(p, "4-1"));
  p = done(...through24);
  assert.ok(isLatticeUnlocked(p, "3-1"));
  assert.ok(isLatticeUnlocked(p, "4-1"));
  assert.ok(!isLatticeUnlocked(p, "3-2"));
  assert.ok(!isLatticeUnlocked(p, "4-2"));
  // Within each path, stages still open one at a time.
  assert.equal(latticePrereq("3-2"), "3-1");
  assert.equal(latticePrereq("3-1"), "2-4");
  assert.equal(latticePrereq("4-1"), "2-4");
  assert.equal(latticePrereq("5-1"), "4-4");
  assert.equal(latticePrereq("1-1"), null);
  // The rest of the tutorial never waits on Masterworks.
  p = done(...through24, "4-1", "4-2", "4-3", "4-4", "5-1", "5-2", "5-3", "5-4", "6-1", "6-2", "6-3", "6-4", "7-1", "7-2", "7-3");
  for (const l of LEVELS.filter((l) => !l.id.startsWith("3-"))) assert.ok(isLatticeUnlocked(p, l.id), l.id);
  assert.ok(!isLatticeUnlocked(p, "3-2"));
  // Every stage is still reachable, each from exactly one earlier stage.
  for (const [i, l] of LEVELS.entries()) {
    const before = latticePrereq(l.id);
    if (i > 0) assert.ok(LEVELS.findIndex((x) => x.id === before) < i, l.id);
  }
  assert.ok(!isLatticeUnlocked(p, "9-9"));
});

test("Next stage follows the main path, and leaves Masterworks back onto it", () => {
  assert.equal(latticeNext("1-1"), "1-2");
  assert.equal(latticeNext("2-4"), "4-1");
  assert.equal(latticeNext("3-1"), "3-2");
  assert.equal(latticeNext("3-4"), "4-1");
  assert.equal(latticeNext("4-4"), "5-1");
  assert.equal(latticeNext(LEVELS.at(-1).id), null);
  // Wherever Next leads is open once the stage you just won is.
  for (const l of LEVELS.slice(0, -1)) {
    const n = latticeNext(l.id);
    assert.ok(n, l.id);
    const p = { levels: Object.fromEntries(LEVELS.slice(0, LEVELS.indexOf(l) + 1).map((x) => [x.id, { done: true, relic: false, best: 99 }])) };
    assert.ok(isLatticeUnlocked(p, n), `${l.id} -> ${n}`);
  }
});

test("a win keeps the best of each run, and unlocks the next level", () => {
  const store = new Map();
  globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) };
  try {
    let p = sanitizeLattice(null);
    const [first, second] = LEVELS;
    assert.ok(isLatticeUnlocked(p, first.id));
    assert.ok(!isLatticeUnlocked(p, second.id));
    p = recordLatticeWin(p, first.id, { relic: true, steps: first.par + 5 });
    assert.ok(isLatticeUnlocked(p, second.id));
    assert.equal(latticeStars(p, first), 2);
    p = recordLatticeWin(p, first.id, { relic: false, steps: first.par });
    assert.deepEqual(p.levels[first.id], { done: true, relic: true, best: first.par });
    assert.equal(latticeStars(p, first), 3);
    assert.ok(store.has("pocket-lattice-v1"));
  } finally {
    delete globalThis.localStorage;
  }
});
