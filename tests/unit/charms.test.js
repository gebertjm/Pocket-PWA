// Exits (several wardens) and charms, the two rules Loom trials add.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  parseLevel, createState, apply, neighbours, moveBlocker, nodeActions, parseScript, starsFor, parFor, CHARMS,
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
const W = (exit, extra = {}) => ({ at: [3, 0], kind: "warden", name: exit, hp: 1, exit, ...extra });

test("a level with several wardens needs a distinct exit on each", () => {
  const nodes = { A: { ...W("north"), at: [1, 0] }, B: { ...W("east"), at: [2, 0] } };
  assert.doesNotThrow(() => board(nodes, "s-A s-B"));
  assert.throws(() => board({ A: { ...nodes.A, exit: undefined }, B: nodes.B }, "s-A s-B"), /exit/);
  assert.throws(() => board({ A: nodes.A, B: { ...nodes.B, exit: "north" } }, "s-A s-B"), /exit/);
  const level = board(nodes, "s-A s-B");
  assert.deepEqual(level.exits, [{ id: "A", exit: "north" }, { id: "B", exit: "east" }]);
});

test("beating any warden wins, and the state names its exit", () => {
  const level = board({ A: { ...W("north"), at: [1, 0] }, B: { ...W("east"), at: [2, 0] } }, "s-A s-B");
  const a = go(level, createState(level), "A");
  assert.equal(a.won, true);
  assert.equal(a.exit, "north");
  const b = go(level, createState(level), "B");
  assert.equal(b.exit, "east");
});

test("a lone warden without an exit still wins, with no exit name", () => {
  const level = board({ W: { at: [1, 0], kind: "warden", name: "W", hp: 1 } }, "s-W");
  const s = go(level, createState(level), "W");
  assert.equal(s.won, true);
  assert.equal(s.exit, null);
});

test("unknown charms are refused", () => {
  const level = board({ W: W("x") }, "s-W");
  assert.throws(() => createState(level, { charm: "luck" }), /charm/);
  assert.deepEqual(CHARMS, ["ferryman", "mason", "linchpin", "wind", "undertow", "vanguard", "escapement", "briarwalk", "unwind", "oar", "signet", "picklock"]);
});

test("ferryman: one step against a current, then the current holds again", () => {
  const level = board({ a: { at: [1, 0], kind: "empty" }, b: { at: [2, 0], kind: "empty" }, W: W("x") }, "a>s b>a b-W s-W");
  const plain = createState(level);
  assert.deepEqual(neighbours(level, plain, "s"), ["W"]);
  let s = createState(level, { charm: "ferryman" });
  assert.ok(neighbours(level, s, "s").includes("a"));
  s = go(level, s, "a");
  assert.equal(s.used.ferryman === true, true);
  assert.equal(moveBlocker(level, s, "b"), "far", "only one crossing against the flow");
  // Going with a current doesn't use the charm.
  const with_ = go(level, createState(level, { charm: "ferryman" }), "W");
  assert.equal(with_.used.ferryman === true, false);
});

test("mason: the first crumbling bridge holds, the second falls", () => {
  const level = board({ a: { at: [1, 0], kind: "empty" }, b: { at: [2, 0], kind: "empty" }, W: W("x") }, "s~a a~b b-W");
  let s = go(level, createState(level, { charm: "mason" }), "a");
  assert.equal(s.used.mason === true, true);
  assert.equal(s.marks["s~a"], undefined);
  s = go(level, s, "b");
  assert.equal(s.marks["a~b"], "gone", "the second bridge falls as usual");
  const back = go(level, createState(level, { charm: "mason" }), "a", "s");
  assert.equal(back.marks["s~a"], "gone", "crossing the held bridge again drops it");
});

test("linchpin: once, turn the gear you stand on by a notch", () => {
  const level = board(
    { g: { at: [1, 0], kind: "gear", spokes: ["s", "a"], arms: [0] }, a: { at: [2, 0], kind: "empty" }, W: W("x") },
    "a-W",
  );
  const plain = go(level, createState(level), "g");
  assert.equal(plain.marks.g, 1);
  assert.ok(!nodeActions(level, plain).some((x) => x.type === "turn"), "only with the charm");
  let s = go(level, createState(level, { charm: "linchpin" }), "g");
  assert.equal(moveBlocker(level, s, "a"), null, "stepping on turned it to point at a");
  assert.ok(nodeActions(level, s).some((x) => x.type === "turn"));
  s = go(level, s, ".t");
  assert.equal(s.marks.g, undefined, "a second notch brings it round to s");
  assert.equal(s.used.linchpin === true, true);
  assert.equal(s.steps, 1, "turning takes no step");
  assert.ok(!nodeActions(level, s).some((x) => x.type === "turn"));
  const off = createState(level, { charm: "linchpin" });
  assert.ok(!nodeActions(level, off).some((x) => x.type === "turn"), "not off a gear");
});

test("second wind: regain up to 4 HP anywhere, once, only when hurt", () => {
  const level = board({ f: { at: [1, 0], kind: "foe", name: "F", hp: 4, atk: 3 }, g: { at: [2, 0], kind: "foe", name: "G", hp: 6, atk: 3 }, W: W("x") }, "s-f f-g g-W");
  let s = createState(level, { charm: "wind" });
  assert.ok(!nodeActions(level, s).some((a) => a.type === "wind"), "not at full HP");
  s = go(level, s, "f");
  assert.equal(s.hp, 7);
  assert.ok(nodeActions(level, s).some((a) => a.type === "wind"));
  s = go(level, s, ".w");
  assert.equal(s.hp, 10, "3 HP lost, 3 regained");
  assert.equal(s.used.wind === true, true);
  assert.ok(!nodeActions(level, s).some((a) => a.type === "wind"));
  assert.throws(() => go(level, s, ".w"));
  let deep = go(level, createState(level, { charm: "wind" }), "f", "g");
  assert.equal(deep.hp, 1);
  deep = go(level, deep, ".w");
  assert.equal(deep.hp, 5, "never more than 4");
});

test("par and stars follow the charm brought", () => {
  const level = board({ a: { at: [1, 0], kind: "empty" }, W: W("x") }, "s-a a-W", { par: 3, pars: { ferryman: 2 } });
  assert.equal(parFor(level), 3);
  assert.equal(parFor(level, "ferryman"), 2);
  assert.equal(parFor(level, "mason"), 3);
  const pure = go(level, createState(level), "a", "W");
  assert.equal(starsFor(level, pure), 2);
  const ferried = go(level, createState(level, { charm: "ferryman" }), "a", "W");
  assert.equal(starsFor(level, ferried), 2);
  assert.throws(() => board({ W: W("x") }, "s-W", { pars: { luck: 2 } }), /par/);
});
