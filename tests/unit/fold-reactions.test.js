// Fold 1.16.0: the design's "a Catalyst that enables reactions without
// being consumed", inventions eligible only inside a closed circuit, and
// "a node powered by connecting independent subnetworks".
import { test } from "node:test";
import assert from "node:assert/strict";
import * as F from "../../app/fold/sim.js";
import { UNLOCKABLE, TOPOLOGY_IDS } from "../../app/fold/content.js";
import { GUIDE_FEATURES, SHAPES, runShape } from "../../app/fold/guide.js";
import { recordDiscovery, inventionKey } from "../../app/fold/save.js";

const ALL = Object.fromEntries(UNLOCKABLE.map((k) => [k, 1]));
function run(supply, actions, unlocks = ALL) {
  const plan = {
    kind: "seeded", seed: 1, features: GUIDE_FEATURES, unlocks,
    turns: [1, 2, 3].map((i) => ({ name: `T${i}`, text: "", supply: { ...supply }, goals: [] })),
  };
  let st = { ...F.newRun(plan), insight: 40, slots: 9 };
  for (const a of actions) st = { ...F.applyAction(st, a), acted: false, upgraded: false };
  return st;
}
const at = (tr, res) => tr.delivered.filter((d) => d.res === res).map((d) => d.beat);

// The Spring sends Cells to a Synchronizer; a Catalyst stands next to it.
const FUSE = [["build", "s11", "synchronizer"], ["build", "s12", "catalyst"], ["link", "s00", "s11"], ["link", "s11", "s33"], ["upgrade", "s11", "s33", "insulated"]];

test("a catalysed reaction: next to a primed Catalyst, a Synchronizer fuses two Cells into a Core", () => {
  const cold = run({ spring: 4 }, FUSE);
  assert.deepEqual(at(F.execute(cold), "core"), [], "an unprimed Catalyst does nothing");
  const st = { ...cold, nodes: { ...cold.nodes, s12: { ...cold.nodes.s12, primed: true } } };
  const tr = F.execute(st);
  const fused = tr.ops.filter((o) => o.site === "s11");
  assert.ok(fused.length >= 1);
  for (const o of fused) assert.deepEqual([o.ins.map((id) => tr.toks[id]), o.outs.map((id) => tr.toks[id])], [["cell", "cell"], ["core"]]);
  assert.ok(at(tr, "core").length >= 1, "Cores reach the Engine");
  // Atoms are kept: two Cells are a Core.
  assert.deepEqual(F.atomsOf(F.FUSION.in), F.atomsOf(F.FUSION.out));
  // A Synchronizer elsewhere still needs its Cell and Signal.
  const far = run({ spring: 4 }, [["build", "s21", "synchronizer"], ["build", "s13", "catalyst"], ["link", "s00", "s21"], ["link", "s21", "s33"], ["upgrade", "s21", "s33", "insulated"]]);
  const farP = { ...far, nodes: { ...far.nodes, s13: { ...far.nodes.s13, primed: true } } };
  assert.deepEqual(at(F.execute(farP), "core"), []);
});

test("folding the catalysed reaction keeps it: the invention fuses Cells without the Catalyst", () => {
  let st = run({ spring: 4, spark: 2, quarry: 2 }, [...FUSE, ["build", "s10", "tuner"], ["link", "s00", "s10"], ["link", "s10", "s11"]]);
  st = { ...st, nodes: { ...st.nodes, s12: { ...st.nodes.s12, primed: true } } };
  st = F.runTurn(st).state;
  const plan = F.foldPlan(st, ["s11", "s10"]);
  assert.ok(plan.ok, plan.reason);
  const { state, invention } = F.fold(st, ["s11", "s10"]);
  assert.ok(invention.in.cell >= 2 && invention.out.core >= 1, JSON.stringify(invention));
  assert.deepEqual(F.atomsOf(invention.in), F.atomsOf(invention.out));
  void state;
});

test("an invention folded from a Circuit keeps two leftovers wherever it stands", () => {
  const loop = [["build", "s11", "binder"], ["build", "s12", "splitter"], ["link", "s01", "s11"], ["link", "s02", "s11"], ["link", "s11", "s12"], ["upgrade", "s11", "s12", "twoway"]];
  let st = F.runTurn(run({ spark: 3, quarry: 3 }, loop)).state;
  assert.deepEqual(F.topology(st).circuits, [["s11", "s12"]]);
  const { state, invention } = F.fold(st, ["s11", "s12"]);
  assert.equal(invention.loop, true);
  // Standing alone now, fed by the Spark and the Quarry (its links moved to
  // it), with no loop at all: it still keeps what's left, up to two.
  assert.deepEqual(F.topology(state).circuits, []);
  const kept = F.runTurn(state).state.held.s11 || [];
  assert.ok(kept.length >= 1 && kept.length <= 2, JSON.stringify(kept));
  // The same parts folded on a plan with no Circuits make a plain one.
  const plainSt = F.runTurn(run({ spark: 3, quarry: 3 }, loop, Object.fromEntries(UNLOCKABLE.filter((k) => k !== "circuit").map((k) => [k, 1])))).state;
  const plainInv = F.fold(plainSt, ["s11", "s12"]).invention;
  assert.equal(plainInv.loop, undefined);
  assert.deepEqual(F.runTurn(F.fold(plainSt, ["s11", "s12"]).state).state.held.s11, undefined, "and keeps nothing");
  // The flag survives a save and reaches the Journal, under its own key.
  assert.equal(F.cleanRun(JSON.parse(JSON.stringify(state))).inventions[0].loop, true);
  const { journal } = recordDiscovery([], state, invention, 1);
  assert.equal(journal[0].loop, true);
  assert.match(inventionKey(state, invention), /\|loop$/);
});

test("a Bridge: a part fed by two networks that only it joins works twice a beat; fed by one, it doesn't count", () => {
  const ex = runShape(SHAPES.bridge);
  assert.deepEqual(ex.topo.bridges, ["s21"]);
  assert.deepEqual(at(ex.trace, "signal"), [2, 2, 3]);
  assert.deepEqual(at(ex.plainTrace, "signal"), [2, 3]);
  assert.equal(F.topoCount(ex.trace, "bridge"), 1);
  // Join the two networks another way (the Spark also feeds the Clinic),
  // and the Tuner is no longer all that joins them.
  const joined = F.addLink(ex.st, "s01", "s31");
  assert.deepEqual(F.topology(joined).bridges, []);
  // Fed by one network only, a part between two isn't a Bridge.
  const one = F.removeLink(ex.st, F.linkIndex(ex.st, "s00", "s21"));
  assert.deepEqual(F.topology(one).bridges, []);
  // And none before it unlocks.
  const locked = run({ spring: 4, spark: 3, quarry: 2 }, SHAPES.bridge.setup, Object.fromEntries(UNLOCKABLE.filter((k) => !TOPOLOGY_IDS.includes(k)).map((k) => [k, 1])));
  assert.deepEqual(F.topology(locked).bridges, []);
});
