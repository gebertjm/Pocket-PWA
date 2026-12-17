// The Pattern's 0.11.0 regions: the Heddles (treadles, their thread sets and
// the map as last seen; the Heddle-hook) and the Floats (eddies, the Grip,
// rides past eddies, the Floats motif).
import { test } from "node:test";
import assert from "node:assert/strict";
import { LOOM, MOTIFS, ROOT_INFO, CHARM_INFO } from "../../app/lattice/loom-map.js";
import {
  parseLoom, createLoom, isWoven, weave, weaveBlocker, walk, walkRoute, sanitizeLoom, step, stepBlocker, tieOff, tieBlocker,
  cutLaid, threadOpen, raisedSet, believedOpen, isStale, hook, hookBlocker, exitsOf, approach, goToTrial, lineLength,
  reelIn, spoolLength, perks, inView,
} from "../../app/lattice/loom.js";

const L = parseLoom(LOOM);
const ALL = { chapters: new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]), tutorialStars: 1200 };
const PATTERN = Object.values(L.nodes).filter((n) => n.era === 3);
const unpicker = L.drifters.find((d) => d.id === "dUnpicker");
const between = (a, b) => L.between(a, b);

// Eras I and II done, through the Gate of the Pattern.
function atPattern() {
  const st = createLoom();
  for (const n of Object.values(L.nodes)) {
    if (n.era === 3 || n.kind === "hub" || n.kind === "pattern") continue;
    if (n.kind === "trial") {
      st.trials[n.id] = { done: true, relic: true, par: true, pure: true, best: 5, exits: Object.fromEntries((n.exits || []).map((x) => [x, true])) };
    } else st.woven[n.id] = true;
  }
  st.drifters = Object.fromEntries(L.drifters.filter((d) => d !== unpicker).map((d) => [d.id, true]));
  st.untied = Object.fromEntries(L.threads.filter((t) => t.kind === "knot").map((t) => [t.pair, true]));
  const s = sanitizeLoom(L, { ...st, at: "hO", beat: 0, gateBeat: 0, doctrine: "patient" });
  return weave(L, s, "hP", ALL);
}
// All of the Pattern woven but its trials and `except`, standing at `at`.
function wovenPattern(at, { except = [], ...extra } = {}) {
  const st = atPattern();
  const woven = { ...st.woven };
  for (const n of PATTERN) if (n.kind !== "trial" && !except.includes(n.id)) woven[n.id] = true;
  return sanitizeLoom(L, { ...st, woven, at, line: [at], ...extra });
}
const steps = (st, ids) => ids.reduce((s, id) => step(L, s, id, ALL), st);
// No Lamplighter (sight 1) and one Heddles motif missing (a map that can
// be out of date).
const HEDDLES = { except: ["p13_2", "p3_6"] };

test("the Heddles and the Floats: 32 and 28 nodes inside the Selvage ring, and two stitches each", () => {
  const count = (r) => PATTERN.filter((n) => n.region === r).length;
  assert.equal(count("heddles"), 34);
  assert.equal(count("floats"), 30);
  assert.equal(count("selvage"), 47);
  assert.equal(count("threshold"), 27);
  const kinds = (r) => {
    const out = {};
    for (const n of PATTERN.filter((x) => x.region === r)) out[n.kind] = (out[n.kind] || 0) + 1;
    return out;
  };
  assert.deepEqual(kinds("heddles"), { passage: 19, cache: 2, root: 1, anchor: 3, trial: 1, treadle: 3, lore: 1, beacon: 1, charm: 1, stitch: 2 });
  assert.deepEqual(kinds("floats"), { lore: 1, eddy: 4, passage: 14, anchor: 2, spring: 1, trial: 1, catch: 1, cache: 2, root: 1, charm: 1, stitch: 2 });
  // Three treadle sets in the Heddles, one treadle each.
  assert.deepEqual(L.sets, { heddles: ["1", "2", "3"] });
  assert.deepEqual(PATTERN.filter((n) => n.kind === "treadle").map((n) => n.treadle).sort(), ["1", "2", "3"]);
  // Roots, charms, motifs and Wardens.
  assert.deepEqual(PATTERN.filter((n) => n.kind === "root").map((n) => n.root).sort(), ["bobbin", "grip", "heddlehook", "lamplighter"]);
  assert.deepEqual(PATTERN.filter((n) => n.kind === "charm").map((n) => n.charm).sort(), ["oar", "unwind"]);
  for (const k of ["heddles", "floats"]) {
    assert.equal(PATTERN.filter((n) => n.motif === k).length, 4, k);
    assert.ok(MOTIFS[k].text);
  }
  assert.ok(ROOT_INFO.grip && ROOT_INFO.heddlehook && CHARM_INFO.unwind && CHARM_INFO.oar);
  assert.equal(L.nodes.p6_9.seal, "heddles");
  assert.deepEqual(Object.keys(L.nodes.p6_9.approaches).sort(), ["north", "south", "west"]);
  assert.equal(L.nodes.p15_9.seal, "floats");
  assert.deepEqual(Object.keys(L.nodes.p15_9.approaches).sort(), ["east", "north", "south"]);
  // On the Face each joins the Selvage and nothing else (and its stitches go
  // through to the Underweave): the Heart's ground between them is empty.
  for (const r of ["heddles", "floats"]) {
    const out = L.threads.filter((t) => t.kind !== "stitch" && (L.nodes[t.a].region === r) !== (L.nodes[t.b].region === r));
    assert.ok(out.length >= 1);
    for (const t of out) assert.deepEqual([L.nodes[t.a].region, L.nodes[t.b].region].sort(), [r, "selvage"].sort(), t.pair);
  }
  for (const n of PATTERN) if (n.region === "heddles" || n.region === "floats") assert.ok(n.at[0] < -2.5 || n.at[0] > 3.8 || n.region === "heddles", n.id);
});

test("no treadle can shut you in: from every setting you can walk out of the Heddles", () => {
  const open = (t, set) => t.kind !== "set" || t.set === set;
  const succ = ([id, set]) => L.at[id]
    .filter((t) => open(t, set))
    .map((t) => (t.a === id ? t.b : t.a))
    .filter((to) => L.nodes[to].kind !== "trial")
    .map((to) => [to, L.nodes[to].kind === "treadle" ? L.nodes[to].treadle : set]);
  const reach = (starts) => {
    const seen = new Map(starts.map((s) => [s.join(), s]));
    const queue = [...starts];
    while (queue.length) for (const n of succ(queue.shift())) if (!seen.has(n.join())) seen.set(n.join(), n) && queue.push(n);
    return [...seen.values()];
  };
  const all = reach(L.sets.heddles.map((set) => ["p2_11", set]));
  for (const s of all) assert.ok(reach([s]).some(([id]) => id === "p2_11"), `stuck at ${s}`);
  // Treadles sit off the corridors (a route never has to cross one).
  for (const n of PATTERN.filter((x) => x.kind === "treadle")) assert.equal(L.at[n.id].length, 1, n.id);
});

test("a treadle raises its set and lowers the others; a laid line holds its threads open", () => {
  let st = wovenPattern("p3_11", HEDDLES);
  const north = between("p3_9", "p4_9"); // set 1
  const east = between("p5_11", "p5_10"); // set 2
  assert.equal(raisedSet(L, st, "heddles"), "1", "the first set is raised to begin with");
  assert.ok(threadOpen(L, st, north));
  assert.ok(!threadOpen(L, st, east));
  st = steps(st, ["p3_10", "p2_10"]);
  assert.equal(st.treadles.heddles, "2");
  assert.ok(!threadOpen(L, st, north));
  assert.ok(threadOpen(L, st, east));
  // Lay a line from the Heddles anchor to the north anchor over the set 1
  // thread, then lower set 1: the laid line keeps it open.
  st = wovenPattern("p3_11", HEDDLES);
  st = steps(st, ["p3_10", "p3_9", "p4_9", "p4_8", "p4_7"]);
  assert.equal(tieBlocker(L, st), null);
  st = tieOff(L, st);
  st = walk(L, st, "p2_10", ALL);
  assert.equal(raisedSet(L, st, "heddles"), "2");
  assert.ok(threadOpen(L, st, north), "held by the laid line");
  assert.ok(!stepBlocker(L, walk(L, st, "p4_7", ALL), "p4_6", ALL), "and set 2 opens the pocket beyond");
  // Cut the laid line and the thread falls with its set.
  const there = walk(L, st, "p4_7", ALL);
  const cut = cutLaid(L, there, Object.keys(there.laid).find((k) => k.includes("p4_7")));
  assert.ok(!threadOpen(L, cut, north));
});

test("the map as last seen: a thread that changes out of sight looks unchanged, faded", () => {
  let st = wovenPattern("p3_11", HEDDLES);
  const north = between("p3_9", "p4_9");
  st = steps(st, ["p3_10", "p2_10"]);
  // From the treadle you can't see the north thread change.
  assert.ok(!inView(L, st).has("p4_9"));
  assert.ok(isStale(st, north));
  assert.equal(believedOpen(L, st, north), true, "you last saw it open");
  assert.equal(threadOpen(L, st, north), false);
  // A route planned on that map stops where the thread is seen.
  const r = walkRoute(L, st, "p4_8");
  assert.ok(r, "the map shows a way");
  const next = walk(L, st, "p4_8", ALL);
  assert.equal(next.wrong, north.pair);
  assert.equal(next.at, "p3_9");
  assert.ok(!isStale(next, north), "now you've seen it");
  assert.equal(believedOpen(L, next, north), false);
  // Weaving and going to a trial stop the same way.
  const fresh = steps(wovenPattern("p3_11", { except: [...HEDDLES.except, "p4_9", "p4_8"] }), ["p3_10", "p2_10"]);
  assert.equal(weaveBlocker(L, fresh, "p4_9", ALL), null, "on your map it is open");
  const woven = weave(L, fresh, "p4_9", ALL);
  assert.equal(woven.wrong, north.pair);
  assert.ok(!isWoven(L, woven, "p4_9"));
  const trial = goToTrial(L, steps(wovenPattern("p3_11", HEDDLES), ["p3_10", "p2_10"]), "p6_9", "north");
  assert.equal(trial.wrong, north.pair);
  // A thread you can see changes on your map at once.
  const near = steps(wovenPattern("p3_11", HEDDLES), ["p4_11", "p5_11"]);
  assert.ok(!isStale(walk(L, near, "p6_11", ALL), between("p5_11", "p5_12")));
});

test("the Heddles motif keeps your map true", () => {
  let st = wovenPattern("p3_11", { except: ["p13_2"] });
  assert.ok(perks(L, st).heddles);
  st = steps(st, ["p3_10", "p2_10"]);
  assert.deepEqual(st.memo, {});
  assert.equal(believedOpen(L, st, between("p3_9", "p4_9")), false);
});

test("the Heddle-hook works a treadle from the node next to it, for a Beat", () => {
  const without = wovenPattern("p3_10", { except: ["p5_6"] });
  assert.equal(hookBlocker(L, without, "p2_10"), "root");
  const st = wovenPattern("p3_10");
  assert.equal(hookBlocker(L, st, "p2_13"), "far");
  assert.equal(hookBlocker(L, st, "p7_11"), "far");
  assert.equal(hookBlocker(L, st, "p3_10"), "kind");
  assert.equal(hookBlocker(L, st, "p2_10"), null);
  const next = hook(L, st, "p2_10");
  assert.equal(next.at, "p3_10", "you stay where you are");
  assert.equal(next.beat, st.beat + 1);
  assert.equal(raisedSet(L, next, "heddles"), "2");
  assert.equal(hookBlocker(L, next, "p2_10"), "raised");
});

test("a float carries you past an eddy to its end in one Beat; the Grip lets you stop", () => {
  const noGrip = wovenPattern("p17_7", { except: ["p13_15", "p16_5", "p17_9", "p15_11", "p15_15"] });
  assert.ok(!perks(L, noGrip).grip);
  assert.deepEqual(exitsOf(L, noGrip, "p17_7").map((e) => e.to).sort(), ["p16_7", "p17_11", "p17_6", "p18_7"]);
  assert.equal(weaveBlocker(L, noGrip, "p17_9", ALL), "grip");
  assert.equal(stepBlocker(L, noGrip, "p17_9", ALL), "grip");
  const rode = step(L, noGrip, "p17_11", ALL);
  assert.equal(rode.beat, noGrip.beat + 1);
  assert.deepEqual(rode.line, ["p17_7", "p17_11"], "one length for the whole ride");
  assert.equal(lineLength(rode), 1);
  assert.ok(!isWoven(L, rode, "p17_9"), "you passed the eddy by");
  // Back up the float, and reel in.
  assert.equal(step(L, rode, "p17_7", ALL).at, "p17_7");
  assert.equal(reelIn(L, rode).at, "p17_7");
  // An eddy's side door can't be stepped onto without Grip.
  assert.equal(stepBlocker(L, wovenPattern("p16_9", { except: ["p13_15"] }), "p17_9", ALL), "grip");
  // With Grip: stop at the eddy, or ride on.
  const grip = wovenPattern("p17_7", { except: ["p14_16"] }); // Floats motif unfinished: rides cost a Beat
  assert.ok(perks(L, grip).grip && !perks(L, grip).floats);
  assert.deepEqual(exitsOf(L, grip, "p17_7").map((e) => e.to).sort(), ["p16_7", "p17_11", "p17_6", "p17_9", "p18_7"]);
  assert.equal(step(L, grip, "p17_9", ALL).beat, grip.beat + 1);
  assert.equal(step(L, step(L, grip, "p17_9", ALL), "p17_11", ALL).beat, grip.beat + 2, "ride on from the eddy");
  assert.ok(!stepBlocker(L, step(L, grip, "p17_9", ALL), "p16_9", ALL), "and step off its side");
});

test("a tidal float through an eddy runs one way at a time; the Floats motif makes floats free", () => {
  // Row 11 flows west while the tide is out (Beats 0-3).
  const out = wovenPattern("p17_11", { except: ["p13_15"], beat: 0 });
  assert.equal(stepBlocker(L, out, "p13_11", ALL), null);
  const back = wovenPattern("p13_11", { except: ["p13_15"], beat: 0 });
  assert.equal(stepBlocker(L, back, "p17_11", ALL), "closed");
  const later = wovenPattern("p13_11", { except: ["p13_15"], beat: 4 });
  assert.equal(stepBlocker(L, later, "p17_11", ALL), null);
  // Without the Floats motif a ride takes a Beat; with it, none.
  const partial = wovenPattern("p17_7", { except: ["p14_16"] });
  assert.ok(!perks(L, partial).floats);
  assert.equal(step(L, partial, "p17_11", ALL).beat, partial.beat + 1);
  const free = wovenPattern("p17_7");
  assert.ok(perks(L, free).floats);
  assert.equal(step(L, free, "p17_11", ALL).beat, free.beat);
  assert.equal(walkRoute(L, free, "p17_13").beats, 0);
});

test("saved treadles and map are checked; older saves get every first set and a true map", () => {
  const st = wovenPattern("p3_11", HEDDLES);
  const moved = steps(st, ["p3_10", "p2_10"]);
  const back = sanitizeLoom(L, JSON.parse(JSON.stringify(moved)));
  assert.deepEqual(back.treadles, { heddles: "2" });
  assert.deepEqual(back.memo, moved.memo);
  const bad = sanitizeLoom(L, { ...moved, treadles: { heddles: "7", nowhere: "1" }, memo: { "p3_9-p4_9": "yes", "a-b": true, "p3_11-p4_11": true } });
  assert.deepEqual(bad.treadles, {});
  assert.deepEqual(bad.memo, {});
  // A memo that says what is true is dropped: it isn't stale.
  assert.deepEqual(sanitizeLoom(L, { ...moved, memo: { "p3_9-p4_9": false } }).memo, {});
  const old = { ...JSON.parse(JSON.stringify(st)) };
  delete old.treadles;
  delete old.memo;
  const migrated = sanitizeLoom(L, old);
  assert.deepEqual([migrated.treadles, migrated.memo], [{}, {}]);
  assert.equal(raisedSet(L, migrated, "heddles"), "1");
  // A wrong-map flag never lasts past a save.
  assert.equal(sanitizeLoom(L, { ...moved, wrong: "p3_9-p4_9" }).wrong, undefined);
});

test("routes still plan quickly with the whole Pattern woven", () => {
  const st = wovenPattern("p3_11");
  const t0 = Date.now();
  const r = approach(L, st, "p15_9", { from: ["p15_10"] });
  assert.ok(r);
  assert.ok(Date.now() - t0 < 2000, `${Date.now() - t0} ms`);
  assert.ok(spoolLength(L, st) >= 12);
});
