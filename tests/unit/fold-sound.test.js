// Fold 1.12.0: what the sounds say. The playing is the browser's; which
// cue goes with what is worked out by pure functions, checked here.
import { test } from "node:test";
import assert from "node:assert/strict";
import { beatCues, changeCues, turnCues } from "../../app/fold/sound.js";
import * as F from "../../app/fold/sim.js";
import { SHAPES, runShape } from "../../app/fold/guide.js";

test("a preview beat ticks, sounds each kind of resource delivered once, and a low note for anything lost", () => {
  const { st } = runShape(SHAPES.nexus);
  const tr = F.execute(st);
  assert.deepEqual(beatCues(tr, 1).slice(0, 1), [["beat", 1]]);
  assert.deepEqual(beatCues(tr, 3).filter((c) => c[0] === "deliver"), [["deliver", "core"]], "two Cores, one note");
  assert.ok(beatCues(tr, 1).includes("lost") === tr.lost.some((l) => l.beat === 1));
  const empty = { delivered: [], lost: [], rejected: [{ beat: 2, res: "signal", at: "clinic" }] };
  assert.deepEqual(beatCues(empty, 2), [["beat", 2], "lost"], "a token a terminal refuses is lost too");
});

test("a change sounds as what it was, with a sparkle when it makes a new shape", () => {
  let st = { ...F.newRun(runShape(SHAPES.triad).st.plan), insight: 30 };
  const step = (a) => {
    const before = st;
    const bt = F.execute(before).topo;
    st = { ...F.applyAction(st, a), acted: false, upgraded: false };
    return changeCues(before, st, bt, F.execute(st).topo);
  };
  assert.deepEqual(step(["build", "s11", "binder"]), ["build"]);
  assert.deepEqual(step(["link", "s01", "s11"]), ["link"]);
  step(["build", "s12", "tuner"]);
  step(["build", "s21", "splitter"]);
  step(["link", "s11", "s12"]);
  step(["link", "s12", "s21"]);
  assert.deepEqual(step(["link", "s11", "s21"]), ["link", "shape"], "the third link closes the Triad");
  assert.deepEqual(step(["unlink", "s11", "s21"]), ["remove"]);
  assert.deepEqual(step(["upgrade", "s11", "s12", "reinforced"]), ["upgrade"]);
});

test("the end of a turn: a chime per goal met, a low note for a must missed, softer if shielded, and the run's end", () => {
  const goals = [{ must: true }, { must: true }, { must: false }, { must: true }];
  assert.deepEqual(turnCues({ met: [true, false, false, false] }, goals, [false, false, false, true], "play"), ["met", "missed", "shielded"]);
  assert.deepEqual(turnCues({ met: [true, true, true, true] }, goals, [false, false, false, false], "won"), ["met", "won"]);
  assert.deepEqual(turnCues({ met: [false, false, false, false] }, goals, [false, false, false, false], "lost"), ["missed", "failed"]);
  assert.deepEqual(turnCues({ met: [] }, [], [], "play"), []);
});

test("the fourth beat of a chiming turn rings the bell (1.24.0)", () => {
  const tr = { delivered: [], lost: [], rejected: [] };
  assert.ok(beatCues(tr, 4).includes("chime"));
  for (const b of [1, 2, 3]) assert.ok(!beatCues(tr, b).includes("chime"), `beat ${b}`);
});
