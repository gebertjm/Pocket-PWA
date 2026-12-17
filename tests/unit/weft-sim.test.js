// What Weft trials add to the trial rules: the Fray, approaches, the
// undertow and vanguard charms, par tables and Ordeals.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  parseLevel, createState, apply, neighbours, moveBlocker, nodeActions, parseScript, actionToken,
  starsFor, parFor, foeMight, fightPreview, approachKey,
} from "../../app/lattice/sim.js";

const board = (nodes, edges, extra = {}) =>
  parseLevel({
    id: "test",
    par: 9,
    startStats: { hp: 10, atk: 2 },
    nodes: { s: { at: [0, 0], kind: "start" }, ...nodes },
    edges,
    ...extra,
  });
const go = (level, s, ...script) => {
  for (const a of parseScript(script.join(" "))) s = apply(level, s, a);
  return s;
};

test("the Fray gives every warden +1 might per level, and nothing else", () => {
  const level = board({ f: { at: [1, 0], kind: "foe", hp: 3, atk: 2 }, W: { at: [2, 0], kind: "warden", hp: 4, atk: 3 } }, "s-f f-W");
  const calm = createState(level);
  const frayed = createState(level, { fray: 3 });
  assert.equal(foeMight(calm, level.nodes.W), 3);
  assert.equal(foeMight(frayed, level.nodes.W), 6);
  assert.equal(foeMight(frayed, level.nodes.f), 2, "ordinary foes ignore the Fray");
  assert.ok(fightPreview(frayed, level.nodes.W).taken > fightPreview(calm, level.nodes.W).taken);
  assert.throws(() => createState(level, { fray: 5 }), /fray/);
  assert.throws(() => createState(level, { fray: -1 }), /fray/);
});

test("approaches: another start, locks already open, foes already beaten", () => {
  const level = board(
    {
      a: { at: [1, 0], kind: "empty" },
      L: { at: [2, 0], kind: "lock" },
      f: { at: [1, 1], kind: "foe", hp: 9, atk: 9, loot: 5 },
      W: { at: [3, 0], kind: "warden", hp: 1 },
    },
    "s-a a-L L-W s-f f-W",
    {
      approaches: {
        front: { name: "Front", text: "The long way." },
        wall: { name: "Over the wall", text: "Start inside.", at: "a", open: ["L"], down: ["f"] },
      },
    },
  );
  const front = createState(level, { approach: "front" });
  assert.equal(front.at, "s");
  assert.equal(moveBlocker(level, go(level, front, "a"), "L"), "key");
  const wall = createState(level, { approach: "wall" });
  assert.equal(wall.at, "a");
  assert.equal(wall.approach, "wall");
  assert.equal(moveBlocker(level, wall, "L"), null, "the lock is already open");
  assert.equal(wall.marks.f, "down");
  assert.equal(go(level, wall, "L", "W").won, true);
  // No approach named: the first one. An unknown one is refused.
  assert.equal(createState(level).approach, "front");
  assert.equal(approachKey(level, null), "front");
  assert.throws(() => createState(level, { approach: "moat" }), /approach/);
  assert.throws(() => board({ W: { at: [1, 0], kind: "warden", hp: 1 } }, "s-W", { approaches: { x: { at: "W" } } }), /bad node/);
  assert.throws(() => board({ W: { at: [1, 0], kind: "warden", hp: 1 } }, "s-W", { approaches: { x: { open: ["s"] } } }), /lock/);
});

test("undertow: turn one current next to you around, for good, once", () => {
  const level = board(
    { a: { at: [1, 0], kind: "empty" }, b: { at: [2, 0], kind: "empty" }, W: { at: [3, 0], kind: "warden", hp: 1 } },
    "a>s b>a b>W s-W",
  );
  const plain = createState(level);
  assert.deepEqual(neighbours(level, plain, "s"), ["W"]);
  let s = createState(level, { charm: "undertow" });
  const flips = nodeActions(level, s).filter((x) => x.type === "flip").map((x) => x.edge);
  assert.deepEqual(flips, ["a>s"]);
  s = go(level, s, ".f:a>s");
  assert.equal(s.used.undertow === true, true);
  assert.deepEqual(neighbours(level, s, "s").sort(), ["W", "a"]);
  s = go(level, s, "a");
  assert.equal(neighbours(level, s, "a").includes("s"), false, "the turned current now runs a→s only from s");
  assert.equal(neighbours(level, s, "a").includes("b"), false, "other currents still hold");
  assert.equal(nodeActions(level, s).some((x) => x.type === "flip"), false, "once per run");
  assert.equal(actionToken({ type: "flip", edge: "a>s" }), ".f:a>s");
  assert.throws(() => go(level, createState(level, { charm: "undertow" }), ".f:b>a"), /flip/);
});

test("ferryman can still go against a current the undertow did not touch", () => {
  const level = board({ a: { at: [1, 0], kind: "empty" }, W: { at: [2, 0], kind: "warden", hp: 1 } }, "a>s a-W");
  const s = createState(level, { charm: "ferryman" });
  assert.ok(neighbours(level, s, "s").includes("a"));
});

test("vanguard: the first fight strikes the weakest side, later fights don't", () => {
  const nodes = {
    a: { at: [1, 0], kind: "empty" },
    b: { at: [1, 1], kind: "empty" },
    f: { at: [2, 0], kind: "foe", hp: 6, atk: 2, def: 1, sides: { a: 2, b: -1 } },
    g: { at: [3, 0], kind: "foe", hp: 6, atk: 2, def: 1, sides: { f: 2, W: -1 } },
    W: { at: [4, 0], kind: "warden", hp: 1 },
  };
  const level = board(nodes, "s-a s-b a-f b-f f-g g-W", { startStats: { hp: 30, atk: 3 } });
  const plain = go(level, createState(level), "a");
  assert.equal(fightPreview(plain, level.nodes.f).dealt, 1, "the shield side");
  const van = go(level, createState(level, { charm: "vanguard" }), "a");
  assert.equal(fightPreview(van, level.nodes.f).dealt, 3, "strikes as if from the soft side");
  const after = go(level, van, "f");
  assert.equal(after.used.vanguard === true, true);
  assert.equal(fightPreview(after, level.nodes.g).dealt, 1, "the next fight is plain");
});

test("par tables: a par per approach, Fray level and charm", () => {
  const level = board({ W: { at: [1, 0], kind: "warden", hp: 1 } }, "s-W", {
    approaches: { low: { name: "Low" }, high: { name: "High", at: "s" } },
    parTable: { low: { "": [5, 5, 6, 7, 8], wind: [4, 4, 5, 6, 6] }, high: { "": [3, 3, 3, 4, 4] } },
  });
  assert.equal(parFor(level, null, "low", 0), 5);
  assert.equal(parFor(level, null, "low", 4), 8);
  assert.equal(parFor(level, "wind", "low", 3), 6);
  assert.equal(parFor(level, "wind", "high", 3), 4, "no charm par: the plain one");
  assert.equal(parFor(level, null, null, 2), 6, "no approach: the first");
  const won = go(level, createState(level, { approach: "high", fray: 3 }), "W");
  assert.equal(starsFor(level, won), 2, "1 step is within par 4 (no relic)");
});

test("an Ordeal has no par: its third star is a win with no charm, and the Loom sets its HP", () => {
  const level = board({ W: { at: [1, 0], kind: "warden", hp: 1 } }, "s-W", { ordeal: true, par: undefined });
  const s = createState(level, { hp: 14 });
  assert.equal(s.hp, 14);
  assert.equal(s.maxHp, 14);
  assert.equal(starsFor(level, go(level, s, "W")), 2);
  assert.equal(starsFor(level, go(level, createState(level, { charm: "wind" }), "W")), 1);
});
