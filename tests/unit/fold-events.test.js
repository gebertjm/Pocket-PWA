// Fold 1.13.0: Faults, Storms and Booms, from the design's list of what
// changes a network's world: "a connection becomes temporarily unusable",
// Insulated links that "protect resources from environmental interference",
// and "a previously unimportant product becomes highly valuable".
import { test } from "node:test";
import assert from "node:assert/strict";
import * as F from "../../app/fold/sim.js";
import { generate } from "../../app/fold/gen.js";
import { UNLOCKABLE, BOOM_REWARD, EVENTS } from "../../app/fold/content.js";
import { GUIDE_FEATURES } from "../../app/fold/guide.js";

const ALL = Object.fromEntries(UNLOCKABLE.map((k) => [k, 1]));
function run(event, actions, supply = { spark: 2, quarry: 2, spring: 2 }) {
  const plan = {
    kind: "seeded", seed: 1, features: GUIDE_FEATURES, unlocks: ALL,
    turns: [1, 2].map((i) => ({ name: `T${i}`, text: "", supply: { ...supply }, goals: [], ...(i === 1 && event ? { event } : {}) })),
  };
  let st = { ...F.newRun(plan), insight: 30, slots: 9 };
  for (const a of actions) st = { ...F.applyAction(st, a), acted: false, upgraded: false };
  return st;
}
const cellLine = [["build", "s11", "binder"], ["link", "s01", "s11"], ["link", "s02", "s11"], ["link", "s11", "s31"]];
const got = (st) => F.execute(st).delivered.map((d) => `${d.res}@${d.at}`);

test("a Fault: the part on its site does nothing and its links carry nothing; moved off, it works", () => {
  assert.deepEqual(got(run(null, cellLine)), ["cell@clinic", "cell@clinic"]);
  const hit = run({ kind: "fault", site: "s11" }, cellLine);
  const tr = F.execute(hit);
  assert.deepEqual(tr.delivered, []);
  assert.deepEqual(tr.ops, []);
  assert.ok(tr.frames.every((f) => f.moves.length === 0), "nothing crosses a link to it");
  // Moved one site over (◆1, keeping its links), it works again.
  const moved = F.move(hit, "s11", "s12");
  assert.deepEqual(got(moved), ["cell@clinic", "cell@clinic"]);
  // A Fault on an empty site, or another one, changes nothing.
  assert.deepEqual(got(run({ kind: "fault", site: "s22" }, cellLine)), ["cell@clinic", "cell@clinic"]);
});

test("a Storm over a fixture: only its Insulated links carry anything", () => {
  const stormy = run({ kind: "storm", at: "clinic" }, cellLine);
  assert.deepEqual(got(stormy), []);
  const tr = F.execute(stormy);
  assert.ok(tr.ops.length > 0, "the Binder still works; its Cells can't leave");
  const insulated = F.upgradeLink(stormy, F.linkIndex(stormy, "s11", "s31"), "insulated");
  assert.deepEqual(got(insulated), ["cell@clinic", "cell@clinic"]);
  // A Storm over a source stops what leaves it, the same way.
  assert.deepEqual(got(run({ kind: "storm", at: "spark" }, cellLine)), []);
  // A storm somewhere else is no matter.
  assert.deepEqual(got(run({ kind: "storm", at: "beacon" }, cellLine)), ["cell@clinic", "cell@clinic"]);
});

test("events survive a save, and nonsense in them is dropped", () => {
  const st = run({ kind: "fault", site: "s11" }, []);
  assert.deepEqual(F.cleanPlan(JSON.parse(JSON.stringify(st.plan))).turns[0].event, { kind: "fault", site: "s11" });
  const bad = { ...st.plan, turns: st.plan.turns.map((t, i) => (i ? t : { ...t, event: { kind: "fault", site: "s01", res: "gold" } })) };
  assert.deepEqual(F.cleanPlan(bad).turns[0].event, { kind: "fault" }, "a fixture's site can't fail");
  const boom = { ...st.plan, turns: st.plan.turns.map((t, i) => (i ? t : { ...t, event: { kind: "boom", at: "clinic", res: "cell" } })) };
  assert.deepEqual(F.cleanPlan(boom).turns[0].event, { kind: "boom", at: "clinic", res: "cell" });
  for (const k of ["fault", "storm", "boom"]) assert.ok(EVENTS[k].name && EVENTS[k].text("Clinic", "cell"));
});

test("in seeded runs, a Fault lands on one of the ghost's parts, a Storm on a fixture it uses, and a Boom pays for something wanted", () => {
  const seen = { fault: 0, storm: 0, boom: 0, moved: 0, insulated: 0 };
  for (let seed = 1; seed <= 120; seed++) {
    const { plan, witness } = generate(seed * 104729);
    let st = F.newRun(plan);
    plan.turns.forEach((t, i) => {
      const e = t.event;
      if (e?.kind === "fault") {
        seen.fault++;
        assert.ok(st.nodes[e.site], `${seed} turn ${i + 1}: the Fault hits a part the ghost has`);
        if (witness[i].some((a) => a[0] === "move" && a[1] === e.site)) seen.moved++;
      }
      if (e?.kind === "storm") {
        seen.storm++;
        const f = plan.features.find((x) => x.id === e.at);
        assert.ok(f && st.links.some((l) => l.from === f.site || l.to === f.site), `${seed} turn ${i + 1}: the Storm is over a fixture in use`);
        assert.ok(plan.unlocks.insulated < i + 1, "there's been a turn to make Insulated links");
        if (witness[i].some((a) => a[0] === "upgrade" && a[3] === "insulated")) seen.insulated++;
      }
      if (e?.kind === "boom") {
        seen.boom++;
        const goal = t.goals.find((g) => g.reward === BOOM_REWARD && g.at === e.at && g.res === e.res);
        assert.ok(goal && !goal.must, `${seed} turn ${i + 1}: the Boom pays ◆${BOOM_REWARD}, optional`);
      }
      st = F.runTurn(witness[i].reduce(F.applyAction, st)).state;
    });
  }
  for (const k of ["fault", "storm", "boom"]) assert.ok(seen[k] >= 15, `${k}: ${seen[k]}`);
  // The ghost weathers them: moves off a Fault, and Insulates against a Storm, most times it helps.
  assert.ok(seen.moved >= seen.fault * 0.3, `moved ${seen.moved}/${seen.fault}`);
  assert.ok(seen.insulated >= seen.storm * 0.6, `insulated ${seen.insulated}/${seen.storm}`);
});
