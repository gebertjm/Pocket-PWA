// The Pattern's 1.0.0: the Heart. Walled in on the Face and reached only by
// the stitch up from the Knotwork, past three Heart Knots that take a
// Pattern Warden's seal each. The Whole Cloth, its Ordeal, ends the era:
// the whole Pattern lights up and the Heart becomes a waystone. The
// Searching Hand, and the era's records.
import { test } from "node:test";
import assert from "node:assert/strict";
import { LOOM, DOCTRINES, SPOOL_MIN, SEARCHING_SPOOL, DOCTRINE_CHANGE } from "../../app/lattice/loom-map.js";
import {
  parseLoom, createLoom, isWoven, weave, sanitizeLoom, step, stepBlocker, seenSet, inView, recordTrial, keys,
  untie, untieBlocker, heartSeals, heartDone, patternRecords, waystones, travel, doctrineBlocker, chooseDoctrine,
  spoolLength, sightOf, trialBlocker, threadOpen, thread, ordealHp,
} from "../../app/lattice/loom.js";
import { parseLevel, createState, thirdStar, runScript } from "../../app/lattice/sim.js";
import { WEFT_TRIALS } from "../../app/lattice/weft-trials.js";
import { WEFT_SOLUTIONS } from "./weft-solutions.js";

const L = parseLoom(LOOM);
const ALL = { chapters: new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]), tutorialStars: 1200 };
const PATTERN = Object.values(L.nodes).filter((n) => n.era === 3);
const HEART = PATTERN.filter((n) => n.region === "heart");
const other = (t, id) => (t.a === id ? t.b : t.a);
const WARDENS = PATTERN.filter((n) => n.kind === "trial" && n.seal).map((n) => n.id);
const HEART_KNOTS = L.threads.filter((t) => t.heart);
const done = (extra = {}) => ({ done: true, relic: true, par: false, pure: false, best: 20, exits: {}, ...extra });

// Eras I and II done, through the Gate of the Pattern (its Knots tied).
function atPattern(extra = {}) {
  const st = createLoom();
  for (const n of Object.values(L.nodes)) {
    if (n.era === 3 || n.kind === "hub" || n.kind === "pattern") continue;
    if (n.kind === "trial") st.trials[n.id] = done({ exits: Object.fromEntries((n.exits || []).map((x) => [x, true])) });
    else st.woven[n.id] = true;
  }
  st.drifters = Object.fromEntries(L.drifters.filter((d) => L.nodes[d.route[0]].era !== 3).map((d) => [d.id, true]));
  st.untied = Object.fromEntries(L.threads.filter((t) => t.kind === "knot" && L.nodes[t.a].era !== 3).map((t) => [t.pair, true]));
  const s = sanitizeLoom(L, { ...st, at: "hO", beat: 0, gateBeat: 0, doctrine: "patient", ...extra });
  return weave(L, s, "hP", ALL);
}
// The Pattern woven but its trials, the Heart and `except`, with `wardens`
// beaten, standing at `at`.
function beforeHeart(at, { wardens = WARDENS, except = [], ...extra } = {}) {
  const st = atPattern();
  const woven = { ...st.woven };
  for (const n of PATTERN) if (n.kind !== "trial" && n.region !== "heart" && !except.includes(n.id)) woven[n.id] = true;
  const trials = { ...st.trials };
  for (const id of wardens) trials[id] = done();
  return sanitizeLoom(L, { ...st, woven, trials, at, line: [at], ...extra });
}

test("the Heart: 21 nodes walled in on the Face round The Whole Cloth, reached only by one stitch", () => {
  assert.equal(HEART.length, 21);
  assert.ok(HEART.every((n) => n.layer === "face"));
  // Every thread out of the Heart stays in it, but the stitch down.
  const out = L.threads.filter((t) => (L.nodes[t.a].region === "heart") !== (L.nodes[t.b].region === "heart"));
  assert.deepEqual(out.map((t) => [t.pair, t.kind]), [["p11_9-r11_9", "stitch"]]);
  // The way up: from the Knotwork lore, three Heart Knots in a row.
  assert.deepEqual(HEART_KNOTS.map((t) => t.pair).sort(), ["r10_10-r10_11", "r10_10-r10_9", "r10_9-r11_9"]);
  assert.ok(HEART_KNOTS.every((t) => t.kind === "knot" && L.nodes[t.a].region === "knotwork"));
  assert.equal(L.nodes.r10_11.kind, "lore");
  // The Whole Cloth: an Ordeal from four sides, each a turn of the spiral.
  const n = L.nodes.p10_11;
  assert.equal(n.name, "The Whole Cloth");
  assert.equal(n.ordeal, "cloth");
  assert.ok(n.heart);
  assert.deepEqual(Object.keys(n.approaches).sort(), ["east", "north", "south", "west"]);
  assert.equal(L.at.p10_11.length, 4);
  assert.equal(PATTERN.length, 253);
});

test("a Heart Knot takes a Pattern Warden's seal, not a Key", () => {
  const none = beforeHeart("r10_11", { wardens: [] });
  assert.ok(keys(L, { ...none, trials: { ...none.trials, gO: done() } }) >= 0);
  assert.equal(heartSeals(L, none), 0);
  assert.equal(untieBlocker(L, none, "r10_11", "r10_10"), "seals");
  // Three Wardens: three seals, and the Keys are left alone.
  const three = beforeHeart("r10_11", { wardens: WARDENS.slice(0, 3) });
  assert.equal(heartSeals(L, three), 3);
  const k = keys(L, three);
  let s = untie(L, three, "r10_11", "r10_10");
  assert.equal(heartSeals(L, s), 2);
  assert.equal(keys(L, s), k, "no Key spent");
  s = step(L, s, "r10_10", ALL);
  s = untie(L, s, "r10_10", "r10_9");
  s = step(L, s, "r10_9", ALL);
  s = untie(L, s, "r10_9", "r11_9");
  assert.equal(heartSeals(L, s), 0);
  assert.ok(HEART_KNOTS.every((t) => threadOpen(L, s, t)));
  s = step(L, s, "r11_9", ALL);
  // A Key can't untie a Heart Knot: with all three spent, none is left.
  const more = beforeHeart("r10_11", { wardens: WARDENS.slice(0, 1) });
  const one = untie(L, more, "r10_11", "r10_10");
  assert.equal(untieBlocker(L, { ...one, at: "r10_10" }, "r10_10", "r10_9"), "seals");
});

test("reaching the Heart records the crossing: Pattern Beats since the Gate", () => {
  const untied = Object.fromEntries(HEART_KNOTS.map((t) => [t.pair, true]));
  let st = beforeHeart("r11_9", { deep: 37, beat: 80 });
  st = sanitizeLoom(L, { ...st, untied: { ...st.untied, ...untied } });
  assert.equal(patternRecords(L, st).crossing, null);
  st = step(L, st, "p11_9", ALL);
  assert.equal(st.crossing, 37, "the stitch up takes no Beat");
  st = step(L, st, "p12_9", ALL);
  assert.equal(st.crossing, 37, "only the first time");
  assert.equal(patternRecords(L, st).crossing, 37);
});

test("The Whole Cloth: clearing it lights the whole Pattern and makes the Heart a waystone", () => {
  const untied = Object.fromEntries(HEART_KNOTS.map((t) => [t.pair, true]));
  // The Underweave left unwoven, so there is still cloth unseen.
  const under = PATTERN.filter((n) => n.region === "underweave").map((n) => n.id);
  const base = beforeHeart("p10_10", { deep: 50, beat: 120, except: under });
  const woven = { ...base.woven };
  for (const n of HEART) if (n.kind !== "trial") woven[n.id] = true;
  const st = sanitizeLoom(L, { ...base, woven, untied: { ...base.untied, ...untied }, crossing: 40, at: "p10_10", line: ["p10_10"] });
  assert.equal(trialBlocker(L, st, "p10_11", ALL), null);
  const seen = seenSet(L, st).size;
  assert.ok(seen < PATTERN.length);
  assert.ok(!heartDone(L, st));
  assert.ok(!waystones(L, st).includes("p10_11"));
  const won = recordTrial(L, st, "p10_11", { relic: true, steps: 12, par: false });
  assert.ok(heartDone(L, won));
  assert.equal(seenSet(L, won).size, PATTERN.length, "the whole Pattern is seen");
  assert.equal(won.seenAtEnd, seen, "the record keeps what you'd seen before");
  // A second win doesn't move the record.
  assert.equal(recordTrial(L, won, "p10_11", { relic: true, steps: 9 }).seenAtEnd, seen);
  // The Heart is a waystone now: to the Gate of the Pattern and back.
  assert.ok(waystones(L, won).includes("p10_11"));
  const gate = travel(L, won, "hP");
  assert.equal(gate.at, "hP");
  const back = travel(L, gate, "p10_11");
  assert.equal(back.at, "p10_11");
  assert.deepEqual(back.line, ["p10_11"], "your line starts again where you land");
  assert.equal(back.beat, gate.beat, "travel is free");
  // The Ordeal eases the Fray like the others, but gives no Key (1.2.0): it
  // comes after the last Knot.
  assert.equal(keys(L, won), keys(L, st));
  const r = patternRecords(L, won);
  assert.deepEqual([r.crossing, r.seen, r.nodes, r.of], [40, seen, 253, 16]);
});

test("The Whole Cloth can be won at 8 HP from every side at every Fray; its third star is every motif found", () => {
  const def = WEFT_TRIALS.find((t) => t.id === "p10_11");
  assert.equal(def.ordeal, "cloth");
  assert.equal(def.startStats.hp, 8);
  const level = parseLevel(def);
  const sol = WEFT_SOLUTIONS.p10_11;
  for (const w of Object.keys(def.approaches)) {
    for (let f = 0; f <= 4; f++) {
      const s = runScript(level, sol.pars[w][""][f], { approach: w, fray: f, hp: 8 });
      assert.ok(s.won, `${w} at Fray ${f}`);
      assert.equal(thirdStar(level, s), false, "not without every motif");
      const whole = runScript(level, sol.pars[w][""][f], { approach: w, fray: f, hp: 8, whole: true });
      assert.equal(thirdStar(level, whole), true);
    }
  }
  assert.equal(createState(level).whole, false);
});

test("the Searching Hand opens with the Gate of the Pattern: one more thread of sight, a shorter Spool", () => {
  assert.ok(DOCTRINES.searching.pattern);
  // Before the Pattern opens it can't be taken.
  const weft = sanitizeLoom(L, { ...atPattern(), woven: { ...atPattern().woven, hP: false } });
  assert.equal(doctrineBlocker(L, weft, "searching", ALL), "pattern");
  // At the Gate of the Pattern you may change your Doctrine (4 Thread).
  const st = atPattern();
  assert.equal(st.at, "hP");
  assert.equal(doctrineBlocker(L, st, "searching", ALL), null);
  const s = chooseDoctrine(L, st, "searching", ALL);
  assert.equal(thread(L, s, ALL), thread(L, st, ALL) - DOCTRINE_CHANGE);
  assert.equal(sightOf(L, s), sightOf(L, st) + 1);
  assert.equal(spoolLength(L, s, 0), spoolLength(L, st, 0) - SEARCHING_SPOOL);
  assert.equal(spoolLength(L, s, 4), SPOOL_MIN, "never below what Fray 4 leaves anyone");
  // Walk in a little: you see further than without it.
  let a = s;
  let b = st;
  for (const id of ["p10_1", "p9_1"]) {
    a = step(L, a, id, ALL);
    b = step(L, b, id, ALL);
  }
  assert.ok(seenSet(L, a).size > seenSet(L, b).size);
  assert.ok(inView(L, a).size > inView(L, b).size);
  // Giving it up (at the Gate) keeps what you saw on your map.
  const seen = seenSet(L, a);
  const back = chooseDoctrine(L, { ...a, at: "hP", line: ["hP"] }, "patient", ALL);
  assert.equal(sightOf(L, back), sightOf(L, st));
  for (const id of seen) assert.ok(seenSet(L, back).has(id), id);
  // Away from the Gate and the Doctrine node, no changing.
  assert.equal(doctrineBlocker(L, a, "patient", ALL), "place");
});

test("1.0.0 saves: records and the Searching Hand's map are kept, bad values dropped, older saves start with none", () => {
  const untied = Object.fromEntries(HEART_KNOTS.map((t) => [t.pair, true]));
  const base = beforeHeart("p10_10", { deep: 50, beat: 120 });
  const woven = { ...base.woven };
  for (const n of HEART) if (n.kind !== "trial") woven[n.id] = true;
  const won = { ...base, woven, untied: { ...base.untied, ...untied }, trials: { ...base.trials, p10_11: done() } };
  const st = sanitizeLoom(L, { ...won, crossing: 40, seenAtEnd: 180, searched: { p10_1: true, hP: true, hub: true, p99_9: true } });
  assert.equal(st.crossing, 40);
  assert.equal(st.seenAtEnd, 180);
  assert.deepEqual(Object.keys(st.searched).sort(), ["hP", "p10_1"], "only woven Pattern nodes (and its Gate)");
  // A crossing longer than the Beats spent there, or with no Heart reached.
  assert.equal(sanitizeLoom(L, { ...won, crossing: 51 }).crossing, null);
  assert.equal(sanitizeLoom(L, { ...base, crossing: 10 }).crossing, null);
  // A record of nodes seen needs The Whole Cloth won, and fits the Pattern.
  assert.equal(sanitizeLoom(L, { ...won, trials: base.trials, seenAtEnd: 100 }).seenAtEnd, null);
  assert.equal(sanitizeLoom(L, { ...won, seenAtEnd: 999 }).seenAtEnd, null);
  // A 0.12.0 save has none of these.
  const old = sanitizeLoom(L, { ...base });
  assert.deepEqual([old.crossing, old.seenAtEnd, old.searched], [null, null, {}]);
  assert.equal(stepBlocker(L, old, "p10_10", ALL), "far");
  assert.ok(!isWoven(L, old, "p10_10"));
});

test("The Whole Cloth's HP counts only the Pattern's roots; the other Ordeals count every root", () => {
  const cloth = WEFT_TRIALS.find((t) => t.id === "p10_11");
  const count = WEFT_TRIALS.find((t) => t.ordeal === "count");
  const st = beforeHeart("p10_10");
  const roots = Object.values(L.nodes).filter((n) => n.kind === "root" && isWoven(L, st, n.id));
  const pattern = roots.filter((n) => n.era === 3);
  assert.ok(pattern.length > 0 && roots.length > pattern.length);
  assert.equal(ordealHp(L, st, cloth), 8 + 2 * pattern.length);
  assert.equal(ordealHp(L, st, count), count.startStats.hp + 2 * roots.length);
});
