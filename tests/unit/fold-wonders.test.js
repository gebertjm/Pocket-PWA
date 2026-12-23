// Fold 1.18.0: Wonders, the design's "extraordinary inventions like
// artificial life, time manipulation, dream architecture, or intelligent
// ecosystems". Each is earned by how an invention is folded, and each can be.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as F from "../../app/fold/sim.js";
import { UNLOCKABLE, WONDERS, WONDER_IDS } from "../../app/fold/content.js";
import { GUIDE_FEATURES, EXAMPLES, runExample } from "../../app/fold/guide.js";
import { recordDiscovery, sanitizeFold, wondersFound } from "../../app/fold/save.js";
import { generate } from "../../app/fold/gen.js";

const ALL = Object.fromEntries(UNLOCKABLE.map((k) => [k, 1]));
function run(supply, actions) {
  const plan = {
    kind: "seeded", seed: 1, features: GUIDE_FEATURES, unlocks: ALL,
    turns: [1, 2, 3].map((i) => ({ name: `T${i}`, text: "", supply: { ...supply }, goals: [] })),
  };
  let st = { ...F.newRun(plan), insight: 40, slots: 9 };
  for (const a of actions) st = { ...F.applyAction(st, a), acted: false, upgraded: false };
  return st;
}
const foldAfter = (st, sites) => F.fold(F.runTurn(st).state, sites);

// A Tuner feeds a Synchronizer; the Spring feeds both.
const SYNC = [["build", "s11", "tuner"], ["link", "s00", "s11"], ["build", "s12", "synchronizer"], ["link", "s00", "s12"], ["link", "s11", "s12"]];
const ENGINE = [["link", "s12", "s33"], ["upgrade", "s12", "s33", "insulated"]];

test("Clockwork of Time: parts joined by an Instant link", () => {
  const r = foldAfter(run({ spring: 3 }, [...SYNC, ["upgrade", "s11", "s12", "instant"], ...ENGINE]), ["s11", "s12"]);
  assert.deepEqual(r.wonders, ["time"]);
  assert.deepEqual(r.invention.wonders, ["time"]);
});

test("Living Core: a Core made in a Circuit, beside a Catalyst that holds a Signal; without the spark, nothing", () => {
  // Two-way makes the Circuit; the Spring's link to the Synchronizer waits a
  // beat, so its Cell meets the Tuner's Signal.
  const loop = [...SYNC, ["wait", "s00", "s12", 2], ["upgrade", "s11", "s12", "twoway"], ...ENGINE];
  const plain = foldAfter(run({ spring: 3 }, loop), ["s11", "s12"]);
  assert.equal(plain.invention.loop, true);
  assert.ok(plain.invention.out.core);
  assert.deepEqual(plain.wonders, [], "a Core Circuit alone isn't a Wonder");
  let st = run({ spring: 3 }, [...loop, ["build", "s22", "catalyst"]]);
  st = F.runTurn(st).state;
  st = { ...st, nodes: { ...st.nodes, s22: { ...st.nodes.s22, primed: true } } };
  const r = F.fold(st, ["s11", "s12"]);
  assert.deepEqual(r.wonders, ["life"]);
});

test("Dream Architecture: three folds deep", () => {
  const ex = runExample(EXAMPLES.nested);
  assert.equal(ex.depth, 2);
  assert.deepEqual(ex.invention.wonders, undefined);
  // A Separator splits the Spring's Cells to feed the Crucible; fold the two.
  const plan = { ...ex.after.plan, turns: ex.after.plan.turns.map((t) => ({ ...t, supply: { spring: 2, spark: 1, quarry: 1 } })) };
  let st = { ...ex.after, plan, acted: false, insight: 30, turn: 1 };
  for (const a of [["build", "s12", "splitter"], ["link", "s00", "s12"], ["link", "s12", "s22"]]) st = { ...F.applyAction(st, a), acted: false };
  const r = foldAfter(st, ["s22", "s12"]);
  assert.equal(F.depthOf(r.state, r.invention), 3);
  assert.deepEqual(r.wonders, ["dream"]);
});

test("Thinking Ecosystem: a Triad folded once it has shared; a Triad that never shared isn't one", () => {
  const tri = [["build", "s21", "splitter"], ["build", "s11", "binder"], ["build", "s12", "tuner"], ["link", "s00", "s21"], ["link", "s21", "s11"], ["link", "s21", "s12"], ["link", "s11", "s12"], ["link", "s12", "s32"]];
  const st = run({ spring: 3 }, tri);
  assert.ok(F.execute(st).ops.some((o) => o.shared), "the Binder took Matter waiting in the Tuner");
  assert.deepEqual(foldAfter(st, ["s21", "s11", "s12"]).wonders, ["ecosystem"]);
  // The same three, had none of their work drawn on a partner: no Wonder.
  const plain = F.runTurn(st).state;
  const noShare = { ...plain, lastRun: { ...plain.lastRun, ops: plain.lastRun.ops.map(({ shared, ...o }) => o) } };
  assert.deepEqual(F.fold(noShare, ["s21", "s11", "s12"]).wonders, []);
});

test("a Wonder is kept: the run, its save, the Journal (and a later fold adds to a known entry)", () => {
  const st = run({ spring: 3 }, [...SYNC, ["upgrade", "s11", "s12", "instant"], ...ENGINE]);
  const r = foldAfter(st, ["s11", "s12"]);
  assert.deepEqual(F.cleanRun(JSON.parse(JSON.stringify(r.state))).inventions[0].wonders, ["time"]);
  const bad = JSON.parse(JSON.stringify(r.state));
  bad.inventions[0].wonders = ["nope"];
  assert.equal(F.cleanRun(bad).inventions[0].wonders, undefined);
  // First folded without its Wonder: then the Journal entry gains it.
  const before = foldAfter(run({ spring: 3 }, [...SYNC, ["wait", "s00", "s12", 2], ...ENGINE]), ["s11", "s12"]);
  assert.deepEqual(before.wonders, []);
  const first = recordDiscovery([], before.state, before.invention, 1);
  assert.equal(first.journal[0].wonders, undefined);
  const again = recordDiscovery(first.journal, r.state, r.invention, 2);
  assert.equal(again.isNew, false);
  assert.equal(first.journal[0].key, again.journal[0].key, "a Wonder isn't part of identity");
  assert.deepEqual(again.journal[0].wonders, ["time"]);
  assert.deepEqual(wondersFound(again.journal), ["time"]);
  assert.deepEqual(sanitizeFold({ journal: again.journal }).journal[0].wonders, ["time"]);
  // Four, and the Heartspring (1.24.0), which only the campaign makes.
  assert.deepEqual(WONDER_IDS, ["life", "time", "dream", "ecosystem", "heart"]);
  assert.deepEqual(WONDER_IDS.filter((w) => WONDERS[w].campaign), ["heart"]);
  for (const w of WONDER_IDS) assert.ok(WONDERS[w].name && WONDERS[w].how && WONDERS[w].mark && WONDERS[w].goal);
});

test("the ghost earns a Wonder in few runs: they ask for a shape's gift used on purpose", () => {
  let runs = 0;
  const N = 60;
  for (let seed = 1; seed <= N; seed++) {
    const { plan, witness } = generate(seed);
    let st = F.newRun(plan);
    let got = false;
    for (const turn of witness) {
      for (const a of turn) {
        if (a[0] === "fold") {
          const r = F.fold(st, a[1]);
          got ||= r.wonders.length > 0;
          st = r.state;
        } else st = F.applyAction(st, a);
      }
      st = F.runTurn(st).state;
      if (st.phase !== "play") break;
    }
    if (got) runs++;
  }
  assert.ok(runs <= N * 0.25, `${runs} of ${N}`);
});
