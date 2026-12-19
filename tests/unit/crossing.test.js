// The Crossing (1.1.0): once The Whole Cloth is won, from the Gate of the
// Pattern to the Heart again with the map dark and no laid lines, against
// the fewest Beats the solver finds from there and then.
import { test } from "node:test";
import assert from "node:assert/strict";
import { LOOM } from "../../app/lattice/loom-map.js";
import {
  parseLoom, createLoom, sanitizeLoom, weave, step, walk, hold, reelIn, hook, recall, travel, seenSet, walkRoute,
  crossingRoute, crossingBlocker, beginCrossing, abandonCrossing, crossingNow, tieBlocker, doctrineBlocker,
  trialBlocker, skirmishBlocker,
} from "../../app/lattice/loom.js";

const L = parseLoom(LOOM);
const ALL = { chapters: new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]), tutorialStars: 1200 };
const PATTERN = Object.values(L.nodes).filter((n) => n.era === 3);
const done = { done: true, relic: true, par: true, pure: true, best: 9, exits: {} };
const LAID = { "hP-p10_1": ["hP", "p10_1"] };

// Every era done (The Whole Cloth only if `cloth`), every node woven and
// Knot untied, standing at the Gate of the Pattern at Beat `beat`.
function finished({ doctrine = "patient", drifters = true, cloth = true, beat = 300, ...extra } = {}) {
  const st = createLoom();
  for (const n of Object.values(L.nodes)) {
    if (n.kind === "hub" || n.kind === "pattern") continue;
    if (n.kind === "trial") {
      if (n.id !== "p10_11" || cloth) st.trials[n.id] = { ...done, exits: Object.fromEntries((n.exits || []).map((x) => [x, true])) };
    } else st.woven[n.id] = true;
  }
  st.drifters = drifters ? Object.fromEntries(L.drifters.map((d) => [d.id, true])) : {};
  st.untied = Object.fromEntries(L.threads.filter((t) => t.kind === "knot").map((t) => [t.pair, true]));
  let s = sanitizeLoom(L, { ...st, at: "hO", beat: 0, gateBeat: 0, doctrine });
  s = weave(L, s, "hP", ALL);
  for (const n of PATTERN) {
    if (n.kind !== "trial") s.woven[n.id] = true;
    else if (n.id !== "p10_11" || cloth) s.trials[n.id] = done;
  }
  return sanitizeLoom(L, { ...s, at: "hP", line: ["hP"], beat, deep: 200, laid: LAID, ...extra });
}
const play = (s, m) => (m.step ? step(L, s, m.step, ALL) : m.walk ? walk(L, s, m.walk, ALL) : m.hold ? hold(L, s, ALL) : m.reel ? reelIn(L, s) : hook(L, s, m.hook));
const replay = (s, moves) => moves.reduce(play, s);

test("the par route replays through the rules into the Heart in exactly its Beats, and is never slower than the walk planner", () => {
  for (const doctrine of ["patient", "swift", "searching"]) {
    for (const drifters of [true, false]) {
      for (const beat of [300, 301, 302, 303]) {
        const st = beginCrossing(L, finished({ doctrine, drifters, beat }));
        const r = crossingRoute(L, st);
        const label = `${doctrine}, Drifters ${drifters ? "beaten" : "walking"}, Beat ${beat}`;
        assert.ok(r, label);
        assert.equal(st.run.par, r.beats, label);
        const end = replay(st, r.moves);
        assert.equal(L.nodes[end.at].region, "heart", label);
        assert.equal(end.beat - beat, r.beats, label);
        assert.equal(end.run, null, `${label}: the run is over`);
        assert.deepEqual(end.crossBest, { beats: r.beats, par: r.beats }, label);
        // Knowing the whole map, the walk planner's route is no quicker.
        const plain = walkRoute(L, abandonCrossing(L, st), "p11_9");
        assert.ok(plain && plain.beats >= r.beats, label);
      }
    }
  }
});

test("the Crossing opens at the Gate of the Pattern once The Whole Cloth is won", () => {
  assert.equal(crossingBlocker(L, finished({ cloth: false })), "heart");
  assert.equal(crossingBlocker(L, sanitizeLoom(L, { ...finished(), at: "p10_1", line: ["p10_1"] })), "place");
  const st = finished();
  assert.equal(crossingBlocker(L, st), null);
  assert.equal(crossingBlocker(L, beginCrossing(L, st)), "running");
  assert.throws(() => beginCrossing(L, finished({ cloth: false })));
});

test("on the Crossing the map is dark but where you've stood, and there are no laid lines, travel, tying off, Doctrines, trials or skirmishes", () => {
  const before = finished();
  assert.equal(seenSet(L, before).size, PATTERN.length);
  const st = beginCrossing(L, before);
  assert.deepEqual(st.laid, {});
  assert.deepEqual(st.run.laid, LAID);
  assert.deepEqual(crossingNow(st), { beats: 0, par: st.run.par });
  // From the Gate you see only within sight of it (2 threads, with
  // Lamplighter).
  assert.deepEqual([...seenSet(L, st)].sort(), ["p10_1", "p9_1"]);
  // The walk planner knows only what you've seen: no route to the Heart.
  assert.equal(walkRoute(L, st, "p11_9"), null);
  assert.throws(() => travel(L, st, "p10_11"));
  assert.equal(doctrineBlocker(L, st, "swift", ALL), "crossing");
  assert.equal(trialBlocker(L, st, "p10_11", ALL), "crossing");
  assert.equal(skirmishBlocker(L, st, L.drifters[0].id), "crossing");
  // A step in: what you pass is seen, and the Beats count.
  let s = step(L, st, "p10_1", ALL);
  assert.ok(s.run.seen.p10_1);
  assert.ok(seenSet(L, s).size > 1 && seenSet(L, s).size < 10);
  assert.equal(crossingNow(s).beats, s.beat - st.beat);
  assert.equal(tieBlocker(L, s), "crossing");
  // A Beacon lights its ring only once you've stood on it this run.
  const beacon = PATTERN.find((n) => n.kind === "beacon");
  assert.ok(!seenSet(L, s).has(beacon.id));
  s = hold(L, s, ALL);
  assert.equal(crossingNow(s).beats, s.beat - st.beat);
});

test("giving up, or leaving the Pattern, brings the map and the laid lines back; reaching the Heart keeps your best", () => {
  const st = beginCrossing(L, finished());
  const back = abandonCrossing(L, step(L, st, "p10_1", ALL));
  assert.equal(back.run, null);
  assert.deepEqual(back.laid, LAID);
  assert.equal(back.at, "p10_1");
  assert.equal(seenSet(L, back).size, PATTERN.length);
  // Out through the Gate (onto The Long Count, cleared), or Recall from it.
  const out = walk(L, st, "hO", ALL);
  assert.equal(out.run, null);
  assert.deepEqual(out.laid, LAID);
  assert.deepEqual(recall(st).laid, LAID);
  assert.equal(recall(st).run, null);
  // Best kept: a slower run doesn't replace it, a quicker one does.
  const r = crossingRoute(L, st);
  const first = replay(st, r.moves);
  assert.deepEqual(first.crossBest, { beats: r.beats, par: r.beats });
  const late = holdFirst(first);
  const slow = replay(late, crossingRoute(L, late).moves);
  assert.ok(slow.beat - late.run.start > r.beats - 1);
  assert.deepEqual(slow.crossBest, first.crossBest);
  const worse = sanitizeLoom(L, { ...first, crossBest: { beats: r.beats + 9, par: r.beats } });
  const again = beginCrossing(L, travelBack(worse));
  const quick = replay(again, crossingRoute(L, again).moves);
  assert.ok(quick.crossBest.beats < r.beats + 9);
});
// From the Heart back to the Gate (it's a waystone).
function travelBack(st) {
  return sanitizeLoom(L, { ...st, at: "hP", line: ["hP"] });
}
// A run begun, with one Beat held at the Gate first.
function holdFirst(st) {
  return hold(L, beginCrossing(L, travelBack(st)), ALL);
}

test("saves keep a run (its laid lines with it) and the best; a run that can't stand gives its laid lines back", () => {
  const st = step(L, beginCrossing(L, finished()), "p10_1", ALL);
  const kept = sanitizeLoom(L, JSON.parse(JSON.stringify(st)));
  assert.deepEqual(kept.run, st.run);
  assert.deepEqual(kept.laid, {});
  // The Whole Cloth not won: the run goes, its laid lines come back.
  const raw = JSON.parse(JSON.stringify(st));
  delete raw.trials.p10_11;
  const gone = sanitizeLoom(L, raw);
  assert.equal(gone.run, null);
  assert.deepEqual(gone.laid, LAID);
  assert.equal(gone.crossBest, null);
  // Junk.
  assert.equal(sanitizeLoom(L, { ...raw, run: "yes" }).run, null);
  assert.equal(sanitizeLoom(L, { ...st, run: { ...st.run, start: st.beat + 1 } }).run, null);
  const seen = sanitizeLoom(L, { ...st, run: { ...st.run, seen: { hub: true, p10_1: true, nope: true } } }).run.seen;
  assert.deepEqual(Object.keys(seen).sort(), ["hP", "p10_1"]);
  // A 1.0.0 save has neither.
  const old = sanitizeLoom(L, { ...finished() });
  assert.deepEqual([old.run, old.crossBest], [null, null]);
  assert.deepEqual(sanitizeLoom(L, { ...finished(), crossBest: { beats: 40, par: 34 } }).crossBest, { beats: 40, par: 34 });
});
