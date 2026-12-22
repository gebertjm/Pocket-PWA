// Fold 1.14.0: the design's other goal types. "Deliver two different
// products simultaneously", "sustain a reaction over three consecutive
// turns", and a Grand Work over the final turns.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as F from "../../app/fold/sim.js";
import { generate, grandPart, GRAND_TWO, KEEP_REWARD } from "../../app/fold/gen.js";
import { UNLOCKABLE } from "../../app/fold/content.js";
import { GUIDE_FEATURES } from "../../app/fold/guide.js";

const ALL = Object.fromEntries(UNLOCKABLE.map((k) => [k, 1]));
const supply = { spark: 2, quarry: 2, spring: 2 };
function plan(goalsFor, n = 3) {
  return {
    kind: "seeded", seed: 1, features: GUIDE_FEATURES, unlocks: ALL,
    turns: Array.from({ length: n }, (_, i) => ({ name: `T${i + 1}`, text: "", supply: { ...supply }, goals: goalsFor(i + 1) })),
  };
}
const direct = (st) => [["link", "s00", "s31"], ["link", "s01", "s30"]].reduce((s, a) => ({ ...F.applyAction(s, a), acted: false }), st);

test("a same-beat goal counts the beats in which both products arrived", () => {
  const st = direct(F.newRun(plan(() => [
    { pair: ["cell", "charge"], n: 2, by: 3, must: false, reward: 2 },
    { pair: ["cell", "charge"], n: 2, by: 1, must: false, reward: 2 },
    { pair: ["cell", "signal"], n: 1, by: 3, must: false, reward: 2 },
  ], 1)));
  const tr = F.execute(st);
  assert.deepEqual(F.pairBeats(tr, ["cell", "charge"]), [1, 2]);
  assert.deepEqual(F.goalCounts(st, tr), [2, 1, 0]);
  assert.deepEqual(F.goalsMet(st, tr), [true, false, false]);
  assert.equal(F.goalText(st, st.plan.turns[0].goals[0]), "a Cell and a Charge delivered in the same beat, in 2 beats");
  assert.equal(F.runTurn(st).gain, 2);
});

test("a kept-up goal pays on its last turn only if it was met on every turn before", () => {
  const keep = (t) => [{ at: "clinic", res: "cell", n: 2, by: 3, must: false, reward: t === 3 ? KEEP_REWARD : 0, keep: { from: 1, k: t, of: 3 } }];
  let st = direct(F.newRun(plan(keep)));
  assert.equal(F.goalText(st, st.plan.turns[0].goals[0]), "2 Cells to the Clinic, three turns running (1 of 3)");
  let r = F.runTurn(st);
  assert.deepEqual([r.met, r.gain, r.state.kept], [[true], 0, { "1:clinic:cell": 1 }]);
  r = F.runTurn(r.state);
  assert.deepEqual([r.met, r.state.kept], [[true], { "1:clinic:cell": 2 }]);
  r = F.runTurn(r.state);
  assert.deepEqual([r.met, r.gain, r.state.kept], [[true], KEEP_REWARD, {}]);

  // Slip on turn 2 and turn 3 can't be met, whatever arrives.
  st = direct(F.newRun(plan(keep)));
  r = F.runTurn(st);
  const cut = F.removeLink(r.state, F.linkIndex(r.state, "s00", "s31"));
  r = F.runTurn(cut);
  assert.deepEqual([r.met, r.state.kept], [[false], {}]);
  const back = F.addLink(r.state, "s00", "s31");
  assert.deepEqual(F.goalCounts(back, F.execute(back)), [2], "the Cells arrive");
  r = F.runTurn(back);
  assert.deepEqual([r.met, r.gain], [[false], 0]);
});

test("same-beat and kept-up goals, and the run's kept count, survive a save; nonsense is dropped", () => {
  const goals = (t) => [
    { pair: ["cell", "charge"], n: 1, by: 3, must: true, reward: 2 },
    { pair: ["cell", "cell"], n: 1, by: 3, reward: 2 },
    { pair: ["cell", "gold"], n: 1, by: 3, reward: 2 },
    { at: "clinic", res: "cell", n: 2, by: 3, must: true, reward: 0, keep: { from: 1, k: t, of: 3 } },
    { at: "clinic", res: "cell", n: 2, by: 3, reward: 0, keep: { from: 5, k: t, of: 3 } },
  ];
  const clean = F.cleanPlan(JSON.parse(JSON.stringify(plan(goals))));
  assert.deepEqual(clean.turns[1].goals, [
    { pair: ["cell", "charge"], n: 1, by: 3, must: false, reward: 2 },
    { at: "clinic", res: "cell", n: 2, by: 3, must: false, reward: 0, keep: { from: 1, k: 2, of: 3 } },
    { at: "clinic", res: "cell", n: 2, by: 3, must: false, reward: 0 },
  ]);
  const st = { ...F.newRun(clean), kept: { "1:clinic:cell": 2, "x:y": 1, "2:clinic:cell": 9 } };
  assert.deepEqual(F.cleanRun(JSON.parse(JSON.stringify(st))).kept, { "1:clinic:cell": 2 });
  assert.deepEqual(F.cleanRun({ ...JSON.parse(JSON.stringify(st)), kept: undefined }).kept, {}, "an older save keeps nothing running");
});

test("a long run's Grand Work is its last two turns: no events, more supply, and the first asks for less", () => {
  let two = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const { plan: p } = generate(seed * 15485863);
    const L = p.turns.length;
    const of = L >= GRAND_TWO ? 2 : 1;
    assert.deepEqual(grandPart(p, L), { k: of, of });
    if (of === 1) continue;
    two++;
    const [a, b] = [p.turns[L - 2], p.turns[L - 1]];
    assert.ok(a.grand && b.grand && !a.event && !b.event);
    assert.deepEqual(grandPart(p, L - 1), { k: 1, of: 2 });
    assert.equal(a.name, b.name, "one Grand Work, one name");
    assert.match(a.text, /part 1 of 2/);
    assert.ok(a.goals.filter((g) => g.must).length >= 1);
  }
  assert.ok(two >= 15, `two-turn Grand Works: ${two}`);
});
