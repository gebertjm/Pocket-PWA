// Era III, the Pattern: its map (the Threshold and the Selvage) and the rules
// it adds: the Dark, the Spool and its line, Anchors and laid lines, floats,
// the Unpicker, and Beats that count half toward the Fray.
import { test } from "node:test";
import assert from "node:assert/strict";
import { LOOM, SPOOL, SPOOL_MIN, BOBBIN_SPOOL, WARDEN_SPOOL, SPOOL_FRAY, TIDE } from "../../app/lattice/loom-map.js";
import {
  parseLoom, createLoom, isWoven, weave, weaveBlocker, walk, walkRoute, hold, holdBlocker, holdCost, recall, recallBlocker,
  travel, waystones, sanitizeLoom, fray, spoolLength, lineLength, isAnchor, seenSet, isSeen, reelIn, reelBlocker, tieOff,
  tieBlocker, cutLaid, laidAt, step, stepBlocker, recordTrial, trialBlocker, drifterAt, patternOpen, canCross, recordSkirmish,
  keysEarned, threadEarned, raisedSet,
} from "../../app/lattice/loom.js";

const L = parseLoom(LOOM);
const ALL = { chapters: new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]), tutorialStars: 1200 };
const PATTERN = Object.values(L.nodes).filter((n) => n.era === 3);
const other = (t, id) => (t.a === id ? t.b : t.a);
const unpicker = L.drifters.find((d) => d.id === "dUnpicker");

// Eras I and II done (the other Drifters beaten, every Knot untied), standing
// at the foot of the Gate of the Pattern (the Long Count), then through it.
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
// Steps along `ids`, one thread at a time.
const steps = (st, ids) => ids.reduce((s, id) => step(L, s, id, ALL), st);
// All of the Pattern woven but its trial, standing at `at` with `line`.
function wovenPattern(at, line = [at], extra = {}) {
  const st = atPattern();
  const woven = { ...st.woven };
  for (const n of PATTERN) if (n.kind !== "trial") woven[n.id] = true;
  return sanitizeLoom(L, { ...st, woven, at, line, ...extra });
}

test("the Face: the Threshold, the Selvage, the Heddles, the Floats and the Heart, 159 nodes and 6 stitches", () => {
  const FACE = PATTERN.filter((n) => n.layer === "face");
  assert.equal(FACE.length, 159);
  assert.equal(PATTERN.length, 253, "the whole Pattern");
  const kinds = {};
  for (const n of FACE) kinds[n.kind] = (kinds[n.kind] || 0) + 1;
  // 1.2.1 made p10_9 (the Heart) an Anchor, so no one is stranded.
  assert.deepEqual(kinds, {
    passage: 94, anchor: 17, beacon: 5, cache: 8, catch: 5, lore: 5, root: 4, spring: 2, trial: 4, treadle: 3, eddy: 4, charm: 2, stitch: 6,
  });
  const regions = {};
  for (const n of FACE) regions[n.region] = (regions[n.region] || 0) + 1;
  assert.deepEqual(regions, { threshold: 27, selvage: 47, heddles: 34, floats: 30, heart: 21 });
  assert.deepEqual(PATTERN.filter((n) => n.kind === "root").map((n) => n.root).sort(), ["bobbin", "grip", "heddlehook", "lamplighter"]);
  assert.equal(L.nodes.p10_18.seal, "selvage");
  assert.deepEqual(Object.keys(L.nodes.p10_18.approaches).sort(), ["east", "north", "south", "west"]);
  // Floats: 21, six of them tidal.
  const floats = L.threads.filter((t) => t.kind === "float");
  assert.equal(floats.length, 21);
  assert.equal(floats.filter((t) => t.flow).length, 6);
  for (const t of floats) assert.ok(t.beads.length > 0, `${t.pair} carries you past beads`);
  // The only way in is the Gate of the Pattern.
  const ins = L.threads.filter((t) => (L.nodes[t.a].era === 3) !== (L.nodes[t.b].era === 3));
  assert.deepEqual(ins.map((t) => t.pair), ["hP-p10_1"]);
  assert.equal(L.nodes.p10_1.kind, "anchor");
  const spots = new Set(Object.values(L.nodes).map((n) => `${n.layer ?? ""}:${n.at.join(",")}`));
  assert.equal(spots.size, Object.keys(L.nodes).length, "no two nodes share a spot on one layer");
});

test("no node in the Pattern is further from an Anchor than the shortest Spool", () => {
  const dist = new Map();
  const queue = [];
  for (const n of PATTERN) if (isAnchor(n)) {
    dist.set(n.id, 0);
    queue.push(n.id);
  }
  while (queue.length) {
    const id = queue.shift();
    for (const t of L.at[id]) {
      const o = other(t, id);
      if (L.nodes[o].era !== 3 || dist.has(o)) continue;
      dist.set(o, dist.get(id) + 1);
      queue.push(o);
    }
  }
  for (const n of PATTERN) assert.ok(dist.get(n.id) <= SPOOL_MIN, `${n.id} is ${dist.get(n.id)} from an Anchor`);
  assert.equal(SPOOL_MIN, SPOOL - SPOOL_FRAY * 3);
});

test("the Dark: you see one thread round what you've woven, two with Lamplighter", () => {
  const st = atPattern();
  assert.ok(patternOpen(L, st));
  assert.deepEqual([...seenSet(L, st)], ["p10_1"], "from the Gate, only its Anchor");
  assert.ok(isSeen(L, st, "hO"), "outside the Pattern everything is seen");
  const in1 = steps(st, ["p10_1"]);
  assert.deepEqual([...seenSet(L, in1)].sort(), ["p10_1", "p9_1"]);
  // Lamplighter (p13_2) widens sight to 2.
  let lit = steps(atPattern(), ["p10_1", "p9_1", "p9_2", "p10_2", "p11_2", "p11_1", "p12_1", "p13_1"]);
  const before = seenSet(L, lit).size;
  lit = steps(lit, ["p13_2"]);
  assert.equal(L.nodes.p13_2.root, "lamplighter");
  assert.ok(seenSet(L, lit).has("p13_4"), "two threads from the root");
  assert.ok(seenSet(L, lit).size > before + 2);
  // A woven Beacon lights three threads round it.
  const far = wovenPattern("p11_3");
  assert.equal(seenSet(L, far).size, PATTERN.length, "everything woven is seen");
});

test("the Spool: your line pays out from the last Anchor and stops at its length", () => {
  let st = steps(atPattern(), ["p10_1"]);
  assert.deepEqual(st.line, ["hP", "p10_1"], "the Gate is an Anchor: its line reaches this one");
  assert.equal(tieBlocker(L, st), null, "so you could tie off here");
  assert.equal(spoolLength(L, st), SPOOL);
  st = steps(st, ["p9_1", "p9_2", "p10_2"]);
  assert.deepEqual(st.line, ["p10_1", "p9_1", "p9_2", "p10_2"], "stepping off an Anchor starts a new line");
  assert.equal(lineLength(st), 3);
  // Stepping back onto your line winds it back to there.
  const back = steps(st, ["p9_2"]);
  assert.deepEqual(back.line, ["p10_1", "p9_1", "p9_2"]);
  // At the Spool's length, the next step is refused unless it's an Anchor.
  const full = { ...st, line: ["p10_1", ...Array(SPOOL - 3).fill("x"), "p9_1", "p9_2", "p10_2"] };
  assert.equal(lineLength(full), SPOOL);
  assert.equal(stepBlocker(L, full, "p10_3", ALL), "spool");
  assert.equal(stepBlocker(L, full, "p9_2", ALL), null, "winding back is always allowed");
  // Weaving it from the sheet finds a way: reel in (free), then walk out
  // again on a fresh line.
  const woven = weave(L, full, "p10_3", ALL);
  assert.deepEqual(woven.line, ["p10_1", "p9_1", "p9_2", "p10_2", "p10_3"]);
});

test("the Fray shortens the Spool; Bobbin, the Selvage motif and Pattern Wardens lengthen it", () => {
  const st = atPattern();
  assert.equal(spoolLength(L, st, 1), SPOOL);
  assert.equal(spoolLength(L, st, 4), SPOOL_MIN);
  const bobbin = { ...st, woven: { ...st.woven, p19_7: true } };
  assert.equal(spoolLength(L, bobbin, 0), SPOOL + BOBBIN_SPOOL);
  const warden = { ...st, trials: { ...st.trials, p10_18: { done: true, relic: true, exits: {} } } };
  assert.equal(spoolLength(L, warden, 0), SPOOL + WARDEN_SPOOL);
  assert.equal(keysEarned(L, warden), keysEarned(L, st) + 1, "its first relic gives a Key too");
  const plain = { ...warden, trials: { ...warden.trials, p10_18: { done: true, relic: false, exits: {} } } };
  assert.equal(spoolLength(L, plain, 0), SPOOL, "no relic, no lengths");
  const motif = PATTERN.filter((n) => n.motif === "selvage");
  assert.equal(motif.length, 4);
  const all = { ...st, woven: { ...st.woven, ...Object.fromEntries(motif.map((n) => [n.id, true])) } };
  assert.equal(spoolLength(L, all, 0), SPOOL + 2);
});

test("Beats in the Pattern count half toward the Fray", () => {
  // No Springs or Ordeals to ease it, and the Swift Hand's Fray.
  const done = atPattern();
  const st = {
    ...done,
    doctrine: "swift",
    woven: Object.fromEntries(Object.entries(done.woven).filter(([id]) => L.nodes[id].kind !== "spring")),
    trials: Object.fromEntries(Object.entries(done.trials).filter(([id]) => !L.nodes[id].ordeal)),
  };
  for (const b of [10, 20, 30, 40]) {
    assert.equal(fray(L, { ...st, beat: st.gateBeat + b, deep: b }), fray(L, { ...st, beat: st.gateBeat + b / 2, deep: 0 }), `${b} Beats`);
  }
  assert.equal(fray(L, { ...st, beat: st.gateBeat + 40, deep: 0 }), 4);
  assert.equal(fray(L, { ...st, beat: st.gateBeat + 40, deep: 40 }), 2);
  const in3 = steps(st, ["p10_1", "p9_1", "p9_2"]);
  assert.equal(in3.deep, 3, "each step in the Pattern is a Pattern Beat");
});

test("reel in (free) to your Anchor, tie off on another to lay a line, and run it in 1 Beat", () => {
  let st = steps(atPattern(), ["p10_1", "p9_1", "p9_2", "p10_2"]);
  assert.equal(tieBlocker(L, st), "place", "tie off only on an Anchor");
  assert.equal(reelBlocker(L, st), null);
  const reeled = reelIn(L, st);
  assert.equal(reeled.at, "p10_1");
  assert.equal(reeled.beat, st.beat, "reeling in takes no Beat");
  assert.deepEqual(reeled.line, ["p10_1"]);
  // On round to the Anchor at p11_3, and tie off.
  st = steps(st, ["p9_2", "p9_3", "p8_3", "p8_4", "p9_4", "p10_4", "p11_4", "p11_3"]);
  assert.equal(L.nodes.p11_3.kind, "anchor");
  assert.equal(tieBlocker(L, st), null);
  st = tieOff(L, st);
  assert.deepEqual(laidAt(L, st, "p11_3").map((w) => w.to), ["p10_1"]);
  assert.deepEqual(st.line, ["p11_3"], "a new line starts at the Anchor tied to");
  // Walking back to the Gate's Anchor runs the laid line: 1 Beat.
  const r = walkRoute(L, st, "p10_1");
  assert.equal(r.beats, 1);
  const there = walk(L, st, "p10_1");
  assert.equal(there.at, "p10_1");
  assert.equal(there.beat, st.beat + 1);
  // Cut it, and the walk takes the long way.
  const cut = cutLaid(L, st, Object.keys(st.laid)[0]);
  assert.deepEqual(cut.laid, {});
  assert.ok(walkRoute(L, cut, "p10_1").beats > 1);
  assert.throws(() => cutLaid(L, { ...st, at: "p10_3" }, Object.keys(st.laid)[0]), /can't cut/);
});

test("the Unpicker cuts your line where it stands on it", () => {
  assert.equal(unpicker.cuts, true);
  // Beat 8k: the Unpicker is at p8_20; next Beat at p9_20, on your line.
  const line = ["p5_20", "p6_20", "p7_20", "p8_20", "p9_20", "p10_20", "p10_19"];
  const beat = 64;
  assert.equal(drifterAt(unpicker, beat + 1), "p9_20");
  const st = wovenPattern("p10_19", line, { beat, gateBeat: beat });
  assert.deepEqual(st.line, line);
  assert.equal(holdBlocker(L, st, ALL), null, "you can wait anywhere in the Pattern");
  assert.equal(holdCost(L, st), 0, "for free");
  const after = hold(L, st, ALL);
  assert.deepEqual(after.line, ["p10_20", "p10_19"], "you keep the part past the cut");
  assert.equal(after.cut, true);
  assert.equal(reelBlocker(L, after), "cut");
  // Reaching an Anchor starts a new line.
  const loose = { ...after, at: "p6_20", line: ["p7_20", "p6_20"], cut: true };
  const anchored = step(L, loose, "p5_20", ALL);
  assert.deepEqual(anchored.line, ["p5_20"]);
  assert.equal(anchored.cut, false);
  // Beat the Unpicker in a skirmish and it cuts no more.
  const gone = recordSkirmish(L, { ...st, at: "p10_20", line: line.slice(0, 6) }, "dUnpicker");
  assert.equal(hold(L, { ...gone, beat }, ALL).cut, false);
});

test("the step pad: one thread at a time, weaving as you go", () => {
  const st = atPattern();
  assert.equal(stepBlocker(L, st, "p9_1", ALL), "far", "not a neighbour");
  assert.equal(stepBlocker(L, st, "hO", ALL), "trial", "trials are entered from their sheet");
  const in1 = step(L, st, "p10_1", ALL);
  assert.equal(in1.beat, st.beat + 1);
  assert.ok(isWoven(L, in1, "p10_1"));
  assert.equal(stepBlocker(L, in1, "hP", ALL), null, "back out to the Gate");
  const out = step(L, in1, "hP", ALL);
  assert.deepEqual(out.line, ["hP"], "the Gate is an Anchor too");
  // A tidal float runs one way while the tide is out, the other while it's in.
  const t = L.threads.find((x) => x.flow);
  const wov = wovenPattern(t.a);
  const outTide = { ...wov, beat: 0 };
  const inTide = { ...wov, beat: TIDE };
  assert.ok(canCross(L, outTide, t, t.a));
  assert.ok(!canCross(L, inTide, t, t.a));
  assert.equal(stepBlocker(L, inTide, t.b, ALL), "closed");
});

test("no Recall in the Pattern; the Gate of the Pattern is a waystone", () => {
  const st = steps(atPattern(), ["p10_1", "p9_1"]);
  assert.equal(recallBlocker(L, st), "pattern");
  const gate = atPattern();
  assert.equal(recallBlocker(L, gate), null, "on the Gate itself you may recall");
  assert.ok(waystones(L, gate).includes("hP"));
  const away = travel(L, gate, waystones(L, gate).find((w) => w !== "hP"));
  assert.deepEqual(away.line, []);
  assert.ok(travel(L, { ...away }, "hP"));
  assert.deepEqual(recall(st).line, []);
});

test("the Selvagewarden: four approaches, the region's seal, and more Spool", () => {
  const st = wovenPattern("p10_17");
  assert.equal(trialBlocker(L, st, "p10_18", ALL), null);
  for (const w of ["north", "west", "east", "south"]) assert.equal(trialBlocker(L, st, "p10_18", ALL, w), null, w);
  const won = recordTrial(L, st, "p10_18", { relic: true, steps: 15, par: true, pure: true });
  assert.ok(isWoven(L, won, "p10_18"));
  assert.equal(spoolLength(L, won, 0), spoolLength(L, st, 0) + WARDEN_SPOOL);
  assert.equal(threadEarned(L, won, ALL) > threadEarned(L, st, ALL), true);
});

test("saved Pattern state is checked", () => {
  const st = steps(atPattern(), ["p10_1", "p9_1", "p9_2"]);
  assert.deepEqual(sanitizeLoom(L, st), st, "a good save is kept as it is");
  // A line that doesn't end where you stand, or skips a thread, starts again.
  assert.deepEqual(sanitizeLoom(L, { ...st, line: ["p10_1", "p9_2"] }).line, ["p9_2"]);
  assert.equal(sanitizeLoom(L, { ...st, line: ["p10_1", "p9_2"] }).cut, true, "and it reaches no Anchor");
  // Laid lines must run Anchor to Anchor along threads.
  const laid = { "p10_1-p9_1": ["p10_1", "p9_1"] };
  assert.deepEqual(sanitizeLoom(L, { ...st, laid }).laid, {});
  // Without the Gate of the Pattern, nothing in the Pattern is kept.
  const raw = { ...st, woven: { ...st.woven, hP: false } };
  delete raw.woven.hP;
  const clean = sanitizeLoom(L, raw);
  assert.equal(PATTERN.some((n) => isWoven(L, clean, n.id)), false);
  assert.deepEqual(clean.line, []);
});

// Weave the whole Pattern greedily (its trial aside) at Fray 0 and at Fray 4
// (the shortest Spool): nothing may be out of reach, and you can always wait.
// Weaves everything it can, tying off at each Anchor; when it can weave
// nothing more, it goes to look at a thread its map may have wrong, then
// works the treadle that opens most, and only then holds.
function weaveAll(st) {
  const done = () => PATTERN.every((n) => n.kind === "trial" || isWoven(L, st, n.id));
  const clean = (s) => {
    const { wrong, ...rest } = s;
    return rest;
  };
  for (let round = 0; round < 600 && !done(); round++) {
    let moved = false;
    for (const n of PATTERN) {
      if (n.kind === "trial" || isWoven(L, st, n.id) || weaveBlocker(L, st, n.id, ALL)) continue;
      st = clean(weave(L, st, n.id, ALL));
      if (!tieBlocker(L, st)) st = tieOff(L, st);
      moved = true;
    }
    if (moved) continue;
    const stale = Object.keys(st.memo).map((pair) => pair.split("-").find((id) => id !== st.at && isWoven(L, st, id) && walkRoute(L, st, id))).find(Boolean);
    if (stale) {
      st = clean(walk(L, st, stale, ALL));
      continue;
    }
    let best = null;
    for (const n of PATTERN) {
      if (n.kind !== "treadle" || !isWoven(L, st, n.id) || raisedSet(L, st, n.region) === n.treadle || !walkRoute(L, st, n.id)) continue;
      const s2 = clean(walk(L, st, n.id, ALL));
      const k = PATTERN.filter((m) => m.kind !== "trial" && !isWoven(L, s2, m.id) && !weaveBlocker(L, s2, m.id, ALL)).length;
      if (!best || k > best.k) best = { s: s2, k };
    }
    st = best ? best.s : hold(L, st, ALL);
  }
  return st;
}

test("all of the Pattern can be woven, even at Fray 4", () => {
  for (const early of [0, 400]) {
    let st = atPattern();
    st = weaveAll({ ...st, gateBeat: st.gateBeat - early });
    assert.deepEqual(PATTERN.filter((n) => n.kind !== "trial" && !isWoven(L, st, n.id)).map((n) => n.id), [], `Fray ${fray(L, st)}`);
    if (early) assert.equal(fray(L, st), 4);
  }
});
