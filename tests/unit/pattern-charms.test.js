// The two charms found in the Pattern (0.11.0): Unwind turns a gear back,
// and the Oar rows against any current for HP.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseLevel, createState, apply, neighbours, moveBlocker, arrival, parseScript, nodeActions, actionToken, OAR } from "../../app/lattice/sim.js";
import { CHARM_INFO } from "../../app/lattice/loom-map.js";
import { relevantCharms } from "../../scripts/lattice-solve.mjs";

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
const W = { at: [3, 0], kind: "warden", hp: 1, atk: 1 };

test("unwind: once, turn a gear you stand on back a notch", () => {
  const level = board(
    { G: { at: [1, 0], kind: "gear", spokes: ["s", "a", "b", "W"] }, a: { at: [1, 1], kind: "empty" }, b: { at: [2, 0], kind: "empty" }, W },
    "",
  );
  // Stepping onto a gear turns it on a notch, as ever; Unwind changes nothing
  // until you use it.
  let s = go(level, createState(level, { charm: "unwind" }), "G");
  assert.equal(s.marks.G, 1);
  assert.ok(nodeActions(level, s).some((a) => a.type === "unwind"));
  s = go(level, s, ".b");
  assert.equal(s.marks.G, undefined, "back to where it started");
  assert.equal(s.used.unwind, true);
  assert.equal(s.steps, 1, "turning it takes no step");
  assert.ok(!nodeActions(level, s).some((a) => a.type === "unwind"), "once a run");
  // From the start position, back a notch wraps round to the last spoke.
  const fresh = createState(level, { charm: "unwind" });
  const at = { ...fresh, at: "G" };
  const back = apply(level, at, { type: "unwind" });
  assert.equal(back.marks.G, 3);
  assert.deepEqual(neighbours(level, back, "G"), ["W"]);
  assert.equal(actionToken({ type: "unwind" }), ".b");
  // Without it there is no such action.
  assert.ok(!nodeActions(level, go(level, createState(level), "G")).some((a) => a.type === "unwind"));
});

test("oar: row against any current for 1 HP a time; the Ferryman goes first, free", () => {
  const level = board({ a: { at: [1, 0], kind: "empty" }, b: { at: [2, 0], kind: "empty" }, W }, "a>s b>a b-W");
  assert.equal(OAR, 1);
  assert.deepEqual(neighbours(level, createState(level), "s"), []);
  let s = createState(level, { charm: "oar" });
  assert.deepEqual(neighbours(level, s, "s"), ["a"]);
  assert.equal(arrival(level, s, "a").rowed, 1);
  s = go(level, s, "a", "b");
  assert.equal(s.hp, 8, "two currents rowed");
  // With the Ferryman too, the first crossing is the Ferryman's.
  const both = go(level, createState(level, { charms: ["ferryman", "oar"] }), "a", "b");
  assert.equal(both.hp, 9);
  assert.equal(both.used.ferryman, true);
  // Rowing that would take your last HP is refused.
  const frail = board({ a: { at: [1, 0], kind: "empty" }, W }, "a>s a-W", { startStats: { hp: 1, atk: 2 } });
  assert.equal(moveBlocker(frail, createState(frail, { charm: "oar" }), "a"), "row");
  // A current with its flow costs nothing.
  const down = board({ a: { at: [1, 0], kind: "empty" }, W }, "s>a a-W");
  assert.equal(go(down, createState(down, { charm: "oar" }), "a").hp, 10);
});

test("the new charms are named, and the solver tries them where they matter", () => {
  assert.ok(CHARM_INFO.unwind.name && CHARM_INFO.oar.name);
  const gears = board({ G: { at: [1, 0], kind: "gear", spokes: ["s", "W"] }, W }, "");
  assert.ok(relevantCharms(gears).includes("unwind"));
  assert.ok(!relevantCharms(gears).includes("oar"));
  const water = board({ W }, "s>W");
  assert.ok(relevantCharms(water).includes("oar"));
});
