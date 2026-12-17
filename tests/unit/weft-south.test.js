// Era II, the south of the Weft: Snags, frayed threads and mending, the
// Hollow road and its Drifter, the Gate of the Pattern, and saves.
import { test } from "node:test";
import assert from "node:assert/strict";
import { LOOM, FRAY_HOLDS, MEND_THREAD } from "../../app/lattice/loom-map.js";
import {
  parseLoom, createLoom, weave, walk, walkRoute, approach, thread, sanitizeLoom, snagToll, crossingsLeft,
  mendCost, mend, mendBlocker, threadOpen, pairKey, chooseDoctrine, weaveBlocker, drifterAt, goToTrial, recordTrial,
} from "../../app/lattice/loom.js";

const L = parseLoom(LOOM);
const ALL = { chapters: new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]), tutorialStars: 1200 };

// Everything woven and cleared but the two south roots (so Snags and mending
// cost their usual Thread), standing at `at`.
function southOpen(at, extra = {}) {
  const st = createLoom();
  for (const n of Object.values(L.nodes)) {
    if (n.kind === "hub" || n.kind === "pattern" || n.era === 3 || ["fe", "ne"].includes(n.id)) continue;
    if (n.kind === "trial") {
      st.trials[n.id] = { done: true, relic: true, par: true, pure: true, best: 5, exits: Object.fromEntries((n.exits || []).map((x) => [x, true])) };
    } else st.woven[n.id] = true;
  }
  return { ...st, at, beat: 100, gateBeat: 100, ...extra };
}
const withRoot = (st, id) => ({ ...st, woven: { ...st.woven, [id]: true } });

test("Snags: a shortcut that costs Thread instead of Beats, and only if you choose it", () => {
  const st = southOpen("fa");
  assert.equal(L.between("fa", "fh").kind, "snag");
  const free = walkRoute(L, st, "fh");
  assert.ok(free.beats > 0, "the free route goes round");
  assert.equal(free.toll, 0);
  assert.notDeepEqual(free.path, ["fh"]);
  const paid = walkRoute(L, st, "fh", { snags: true });
  assert.deepEqual(paid.path, ["fh"]);
  assert.equal(paid.beats, 0);
  assert.equal(paid.toll, 1);
  const after = walk(L, st, "fh", ALL, { snags: true });
  assert.equal(after.spent, st.spent + 1);
  assert.equal(after.beat, st.beat);
  // The Patient Hand pays 2; the Tinker root pays nothing.
  assert.equal(snagToll(L, { ...st, doctrine: "patient" }), 2);
  assert.equal(snagToll(L, withRoot(st, "fe")), 0);
  assert.equal(walk(L, withRoot(st, "fe"), "fh", ALL, { snags: true }).spent, st.spent);
  // Without the Thread, the Snag can't be paid.
  assert.throws(() => walk(L, { ...st, spent: st.spent + thread(L, st, ALL) }, "fh", ALL, { snags: true }), /Snags/);
});

test("frayed threads hold for two crossings, then snap until mended", () => {
  let st = southOpen("nb");
  const t = L.between("nb", "n2");
  assert.equal(t.kind, "frayed");
  assert.equal(crossingsLeft(st, t), FRAY_HOLDS);
  st = walk(L, st, "n2");
  assert.equal(crossingsLeft(st, t), 1);
  st = walk(L, st, "nb");
  assert.equal(crossingsLeft(st, t), 0);
  assert.equal(threadOpen(L, st, t), false);
  const round = walkRoute(L, st, "n2");
  assert.ok(round, "the way round still works");
  assert.notDeepEqual(round.path, ["n2"]);
  // Mend it from either end, for Thread.
  assert.equal(mendBlocker(L, { ...st, at: "fa" }, "nb", "n2", ALL), "far");
  assert.equal(mendBlocker(L, st, "fa", "fh", ALL), "kind");
  assert.equal(mendBlocker(L, southOpen("nb"), "nb", "n2", ALL), "whole");
  const mended = mend(L, st, "nb", "n2", ALL);
  assert.equal(mended.spent, st.spent + MEND_THREAD);
  assert.equal(crossingsLeft(mended, t), FRAY_HOLDS);
  assert.deepEqual(walkRoute(L, mended, "n2").path, ["n2"]);
  // The Mender root mends for nothing.
  assert.equal(mendCost(L, withRoot(st, "ne")), 0);
});

test("a route may cross a frayed thread only as often as it still holds", () => {
  const st = southOpen("nb", { worn: { [pairKey("nb", "n2")]: FRAY_HOLDS - 1 } });
  const r = walkRoute(L, st, "n2");
  assert.deepEqual(r.path, ["n2"]);
  // Weaving across it, or entering a trial by it, wears it too.
  const trial = goToTrial(L, { ...st, at: "nb" }, "n2");
  const won = recordTrial(L, trial, "n2", { steps: 5 });
  assert.equal(trial.at, "nb");
  assert.equal(crossingsLeft(won, L.between("nb", "n2")), 0);
});

test("the Hollow: entered by the south X trials, walked by the Gleaner", () => {
  assert.equal(L.between("nX", "hL").kind, "exit");
  assert.equal(L.between("fX", "hR").kind, "exit");
  assert.equal(L.between("nh", "nX").kind, "plain", "the X trial is entered from the reach");
  const g = L.drifters.find((d) => d.id === "dGleaner");
  assert.deepEqual([0, 1, 2, 3, 4].map((b) => drifterAt(g, b)), ["hL", "hW", "hR", "hW", "hL"]);
  assert.ok(approach(L, southOpen("hW"), "hO"));
});

test("the Gate of the Pattern opens with three reach seals", () => {
  const st = southOpen("hO");
  assert.equal(L.nodes.hP.seals, 3);
  assert.equal(weaveBlocker(L, st, "hP", ALL), null, "all four reach seals");
  const trials = { ...st.trials };
  for (const id of ["rW", "sW"]) delete trials[id];
  const two = { ...st, trials };
  assert.equal(weaveBlocker(L, two, "hP", ALL), "seals");
  assert.throws(() => weave(L, two, "hP", ALL), /seals/);
  const open = weave(L, st, "hP", ALL);
  assert.equal(open.at, "hP");
});

test("saved frayed threads are checked", () => {
  const st = southOpen("nb");
  const nb2 = pairKey("nb", "n2");
  const ok = sanitizeLoom(L, { ...st, worn: { [nb2]: 1, [pairKey("fa", "fh")]: 1, "x-y": 2, [pairKey("nf", "nh")]: 9 } });
  assert.deepEqual(ok.worn, { [nb2]: 1 }, "only frayed threads, worn 1 to FRAY_HOLDS");
  assert.deepEqual(sanitizeLoom(L, { ...st, worn: undefined }).worn, {});
  // Without the Gate, nothing is worn.
  const raw = { ...createLoom(), worn: { [nb2]: 1 } };
  assert.deepEqual(sanitizeLoom(L, raw).worn, {});
  // A Doctrine choice still works with the south woven.
  assert.equal(chooseDoctrine(L, { ...st, at: "gD" }, "patient", ALL).doctrine, "patient");
});
