// 1.2.0, the balance pass the Loom's balancing tool asked for
// (docs/LOOM_BALANCE.md): a change of Doctrine no longer moves the Fray at
// once, the Swift Hand is for the Weft only, a woven Spring can be drawn on
// again for Thread, the Mender halves that instead of doubling Springs, and
// The Whole Cloth gives no Key (see pattern-heart.test.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { LOOM, SPRING_DRAW, SPRING_DRAW_STEP } from "../../app/lattice/loom-map.js";
import {
  parseLoom, createLoom, sanitizeLoom, weave, step, hold, walkRoute, fray, frayRelief, chooseDoctrine, doctrineBlocker,
  draw, drawBlocker, drawCost, thread, ownedRoots,
} from "../../app/lattice/loom.js";

const L = parseLoom(LOOM);
const ALL = { chapters: new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]), tutorialStars: 1200 };
const unpicker = L.drifters.find((d) => d.id === "dUnpicker");
const WEFT_SPRINGS = Object.values(L.nodes).filter((n) => n.kind === "spring" && n.era === 2).map((n) => n.id);

// Eras I and II done (every Weft node woven, the Mender root among them),
// standing at the Gate of the Pattern, `beat` Beats after the Gate.
function atPattern(extra = {}) {
  const st = createLoom();
  for (const n of Object.values(L.nodes)) {
    if (n.era === 3 || n.kind === "hub" || n.kind === "pattern") continue;
    if (n.kind === "trial") {
      st.trials[n.id] = { done: true, relic: true, par: true, pure: true, best: 5, exits: Object.fromEntries((n.exits || []).map((x) => [x, true])) };
    } else st.woven[n.id] = true;
  }
  st.drifters = Object.fromEntries(L.drifters.filter((d) => d !== unpicker).map((d) => [d.id, true]));
  st.untied = Object.fromEntries(L.threads.filter((t) => t.kind === "knot").map((t) => [t.pair, true]));
  const s = sanitizeLoom(L, { ...st, at: "hO", beat: 0, gateBeat: 0, doctrine: "patient", ...extra });
  return weave(L, s, "hP", ALL);
}

test("Springs lower the Fray by 1 each, with the Mender too", () => {
  const st = atPattern();
  assert.ok(ownedRoots(L, st).has("mender"));
  // Five Springs and two Ordeals (the First Weave, the Long Count).
  assert.equal(frayRelief(L, st), WEFT_SPRINGS.length + 2);
});

test("changing Doctrine keeps the Fray where it is: Beats count at the pace they passed at", () => {
  const st = { ...atPattern(), beat: 140 };
  const before = fray(L, st);
  assert.equal(doctrineBlocker(L, st, "swift", ALL), null);
  const swift = chooseDoctrine(L, st, "swift", ALL);
  assert.equal(fray(L, swift), before, "no jump on the change");
  assert.equal(before, 3, "140 Beats at the Patient pace: 10 levels, less 7");
  assert.deepEqual(swift.frayBank, { beat: 140, deep: 0, units: 700 });
  // From now on, 10 Beats a level.
  let s = swift;
  for (let i = 0; i < 9; i++) s = hold(L, s, ALL);
  assert.equal(fray(L, s), before);
  assert.equal(fray(L, hold(L, s, ALL)), before + 1);
  // And back: the Swift Beats keep their pace too.
  const back = chooseDoctrine(L, hold(L, s, ALL), "patient", ALL);
  assert.equal(fray(L, back), before + 1);
  // A bank survives a save; a broken one is dropped.
  assert.deepEqual(sanitizeLoom(L, back).frayBank, back.frayBank);
  assert.equal(sanitizeLoom(L, { ...back, frayBank: { beat: 999, deep: 0, units: 1 } }).frayBank, null);
  assert.equal(sanitizeLoom(L, { ...back, frayBank: undefined }).frayBank, null, "an older save has none");
});

test("the Swift Hand doesn't hurry you in the Pattern", () => {
  let st = atPattern({ doctrine: "swift" });
  st = step(L, st, "p10_1", ALL);
  st = step(L, st, "p9_1", ALL);
  // Back along woven threads, one step at a time: a Beat each.
  const back = step(L, step(L, st, "p10_1", ALL), "hP", ALL);
  assert.equal(back.beat, st.beat + 2, "a Beat a step");
  // In the Weft it still halves the walk.
  const weft = walkRoute(L, { ...atPattern({ doctrine: "swift" }), at: "gW", line: [], paces: 0 }, "gD");
  const slow = walkRoute(L, { ...atPattern(), at: "gW", line: [], paces: 0 }, "gD");
  assert.ok(weft.beats < slow.beats, `${weft.beats} against ${slow.beats}`);
});

test("a woven Spring can be drawn on again, once, for more Thread each time", () => {
  const plain = { ...atPattern(), beat: 140 };
  // Without the Mender: the Weft's Mender root is ne.
  const st = sanitizeLoom(L, { ...plain, woven: { ...plain.woven, ne: false } });
  assert.equal(ownedRoots(L, st).has("mender"), false);
  const [a, b] = WEFT_SPRINGS;
  assert.equal(drawBlocker(L, st, a, ALL), "far");
  assert.equal(drawBlocker(L, st, "hP", ALL), "kind");
  const there = { ...st, at: a, line: [] };
  assert.equal(drawBlocker(L, there, a, ALL), null);
  assert.equal(drawCost(L, there), SPRING_DRAW);
  const once = draw(L, there, a, ALL);
  assert.equal(fray(L, once), fray(L, there) - 1);
  assert.equal(thread(L, once, ALL), thread(L, there, ALL) - SPRING_DRAW);
  assert.equal(drawBlocker(L, once, a, ALL), "drawn");
  const atB = { ...once, at: b };
  assert.equal(drawCost(L, atB), SPRING_DRAW + SPRING_DRAW_STEP, "each draw costs more");
  assert.equal(drawCost(L, { ...atB, drawn: { ...atB.drawn, [WEFT_SPRINGS[2]]: true } }), SPRING_DRAW + 2 * SPRING_DRAW_STEP);
  assert.equal(drawBlocker(L, { ...atB, spent: 1e6 }, b, ALL), "thread");
  // The Mender halves it.
  const mender = { ...plain, at: a, line: [] };
  assert.equal(drawCost(L, mender), Math.ceil(SPRING_DRAW / 2));
  // Saved: only woven Springs.
  assert.deepEqual(sanitizeLoom(L, { ...once, drawn: { [a]: true, p14_8: true, gD: true } }).drawn, { [a]: true });
  assert.deepEqual(sanitizeLoom(L, { ...once, drawn: undefined }).drawn, {}, "an older save has none");
});
