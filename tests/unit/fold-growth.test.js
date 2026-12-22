// Fold 1.15.0: the design's "increase resource generation" (Deepen a
// source) and "discover new fundamental operations" by research (Study an
// unlock early).
import { test } from "node:test";
import assert from "node:assert/strict";
import * as F from "../../app/fold/sim.js";
import { GUIDE_FEATURES } from "../../app/fold/guide.js";

const plan = (event) => ({
  kind: "seeded", seed: 1, features: GUIDE_FEATURES, unlocks: { synchronizer: 4, insulated: 6, triad: 9 },
  turns: [1, 2, 3, 4, 5, 6].map((i) => ({ name: `T${i}`, text: "", supply: { spark: 2, quarry: 2, spring: 2 }, goals: [], ...(i === 2 && event ? { event } : {}) })),
});
const spring = GUIDE_FEATURES[0];

test("Deepen: the source gives one more every turn after, as the turn's change, dearer each time", () => {
  let st = { ...F.newRun(plan()), insight: 40 };
  st = F.addLink(st, "s00", "s31");
  assert.equal(F.supplyOf(st, spring), 2);
  assert.equal(F.deepenCost(st), F.DEEPEN_COST);
  st = F.deepen(st, "spring");
  assert.equal(st.insight, 40 - F.DEEPEN_COST);
  assert.equal(st.acted, true, "it is the turn's change");
  assert.match(F.deepenCheck(st, "spark"), /this turn's change/);
  assert.equal(F.supplyOf(st, spring), 3);
  assert.equal(F.execute(st).delivered.length, 3, "this turn, too");
  st = F.runTurn(st).state;
  assert.equal(F.supplyOf(st, spring), 3, "and every turn after");
  assert.equal(F.deepenCost(st), F.DEEPEN_COST + F.DEEPEN_STEP);
  st = F.runTurn(F.deepen(st, "spring")).state;
  assert.equal(F.supplyOf(st, spring), 4);
  assert.match(F.deepenCheck(st, "spring"), /as deep as it goes/);
  assert.match(F.deepenCheck(st, "clinic"), /Only a source/);
  // Undo is the old state: nothing to unwind.
  assert.match(F.deepenCheck({ ...st, insight: 3 }, "spark"), /Needs/);
});

test("a Drought still dries a Deepened source", () => {
  const st = F.deepen({ ...F.newRun(plan({ kind: "drought", at: "spring" })), turn: 2, insight: 20 }, "spring");
  assert.equal(F.supplyOf(st, spring), 0);
  assert.equal(F.supplyOf(st, spring, 3), 3);
});

test("Study: an unlock now, for ◆2 a turn early, without using the change", () => {
  let st = { ...F.newRun(plan()), insight: 20 };
  assert.equal(F.isUnlocked(st, "synchronizer"), false);
  assert.equal(F.studyCost(st, "synchronizer"), 6);
  assert.match(F.buildCheck(st, "s11", "synchronizer"), /comes on turn 4/);
  st = F.study(st, "synchronizer");
  assert.deepEqual([st.insight, st.acted, F.isUnlocked(st, "synchronizer")], [14, false, true]);
  assert.equal(F.buildCheck(st, "s11", "synchronizer"), null);
  assert.match(F.studyCheck(st, "synchronizer"), /here already/);
  assert.match(F.studyCheck(st, "capacitive"), /doesn't have it/);
  assert.match(F.studyCheck(st, "triad"), /Needs 16/);
  st = F.runTurn(F.runTurn(st).state).state;
  assert.equal(F.studyCost(st, "insulated"), 6, "closer is cheaper");
});

test("Deepens and Studies survive a save; nonsense is dropped, and an older save has neither", () => {
  let st = { ...F.newRun(plan()), insight: 40 };
  st = F.study(F.deepen(st, "spring"), "insulated");
  const back = F.cleanRun(JSON.parse(JSON.stringify(st)));
  assert.deepEqual([back.deep, back.studied], [{ spring: 1 }, ["insulated"]]);
  const bad = F.cleanRun({ ...JSON.parse(JSON.stringify(st)), deep: { spring: 7, clinic: 1, nowhere: 1 }, studied: ["insulated", "insulated", "capacitive", 3] });
  assert.deepEqual([bad.deep, bad.studied], [{}, ["insulated"]]);
  const old = F.cleanRun({ ...JSON.parse(JSON.stringify(st)), deep: undefined, studied: undefined });
  assert.deepEqual([old.deep, old.studied], [{}, []]);
});
