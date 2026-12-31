// Stopover: the languages, whether every flock can be worked out, the week and its save.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { BIG, COUNTS, FROM, MEANINGS, NOT, ONE, OTHER_THREE, OTHER_TWO, SMALL, SPLITS, WANT, WORDS, isJoined, offersOn, plain, react, read, say } from "../../app/stopover/tongue.js";
import { BIRDS, DAYS, LATE, LINES, PAINTS, SCRIPTS, SEEDS, SHAPES, kindOf, makeFlock, rng } from "../../app/stopover/flock.js";
import { Careful, HABITS, Notebook, WAYS, dailyFlock, isFair, isUnlike, nextFlock, playWeek, waysOf } from "../../app/stopover/fair.js";
import { DEEP_SEEDS, FLIPS, MATCH, MATCH_TOO, MINE, MIXES, POLITE, SHORE, TRAITS, YOURS, isDeep, mixFor, plainDeep, readDeep, sayDeep, traitsOf } from "../../app/stopover/deep.js";
import { Thorough, isDeepFair, nextDeep, playDeep } from "../../app/stopover/proof.js";
import { LOOKS } from "../../app/stopover/looks.js";
import { shaky } from "../../app/stopover/pen.js";
import { SHAPES as BIRD_SHAPES, WEARS_SCARF, dressed, plumage } from "../../app/stopover/shapes.js";
import { calls, chorus, reply, song } from "../../app/stopover/song.js";
import { ADVANCED, freshWeek, sanitizeStopover } from "../../app/stopover/save.js";
import { fromCode, toCode } from "../../app/stopover/code.js";
import { RULES, choicesFor, isRule, line, rulesOf, truthOf } from "../../app/stopover/rules.js";
import { deepKin, kinOf } from "../../app/stopover/kin.js";
import { EXTRAS, HOW, NEWS, RULE_NAMES, VERDICTS, WAY_NAMES, meaningOf, brought, deepHabits, deepNews, doing, extrasText, habitsOf, inShort, ruleText, speaker, thing, wholeThing, wordsBy } from "../../app/stopover/words.js";
import { POINTS, addWord, answerTo, birdNow, cameOf, canAdd, dropWord, heardSoFar, isRight, meantBy, nearly, nextBird, offer, openStall, pack, point, saidFor, scoreOf, seal, sendOrder, symbolsHeard, whereIs } from "../../app/stopover/week.js";

const app = fileURLToPath(new URL("../../app/", import.meta.url));
const source = (path) => readFileSync(app + path, "utf8");
const files = readdirSync(`${app}stopover`);

// Sixty flocks in a row, as somebody would meet them, and thirty of those that 1.58.0
// made, which people may be in the middle of.
const LANDED = [];
{
  const r = rng(20261228);
  while (LANDED.length < 60) LANDED.push(nextFlock(LANDED, r));
}
const OLD = [];
{
  const r = rng(7);
  while (OLD.length < 30) { const seed = Math.floor(r() * LATE); if (isFair(makeFlock(seed))) OLD.push(seed); }
}
const EVERY = [...LANDED, ...OLD];
const with_ = (test) => LANDED.map(makeFlock).filter(({ habits }) => test(habits));
const right = (m) => (m.not ? [(m.g + 1) % 8, 1, BIG] : [m.g, m.n || 1, m.z || BIG]);
// A whole week. `choose` gives the offers for a bird, and `lines` what is packed.
function played(seed, { offers = (m) => [right(m)], lines = right, order = () => [], guess = {} } = {}) {
  const flock = makeFlock(seed);
  let week = { ...freshWeek(seed), guess };
  for (let day = 0; day < DAYS; day++) {
    week = openStall(week);
    for (let b = 0; b < BIRDS; b++) {
      for (const o of offers(meantBy(flock, week.birds.length), week.birds.length)) week = offer(flock, week, o);
      week = nextBird(flock, week);
    }
    if (day < DAYS - 1) week = sendOrder(week, order(flock, day));
  }
  flock.letter.forEach((m, i) => { week = pack(week, i, lines(m, i)); });
  return { flock, week: seal(week) };
}

test("no phrase means two things, whatever a flock's habits", () => {
  assert.equal(HABITS.length, 160);
  assert.equal(new Set(HABITS.map((h) => JSON.stringify(h))).size, HABITS.length);
  for (const habits of HABITS) {
    const can = MEANINGS.filter((m) => say(m, habits));
    const all = can.map((m) => say(m, habits));
    assert.equal(can.length, habits.count === "kind" ? MEANINGS.length - 8 * 3 * 2 : MEANINGS.length);
    assert.equal(new Set(all.map(String)).size, all.length);
    for (const m of can) assert.equal(read(say(m, habits), habits), m);
    assert.ok(all.every((words) => words.length <= 5 && words.includes(WANT)));
  }
  assert.equal(read([WANT, WANT], HABITS[0]), undefined);
});

test("a mark always comes straight after a thing", () => {
  for (const habits of HABITS.filter((h) => h.join)) {
    for (const m of MEANINGS) {
      const words = say(m, habits) ?? [];
      words.forEach((w, i) => { if (isJoined(w, habits)) assert.ok(words[i - 1] < 8, `${words} in ${JSON.stringify(habits)}`); });
    }
  }
  assert.deepEqual([BIG, SMALL, NOT, WANT].map((w) => isJoined(w, { join: "size" })), [true, true, false, false]);
  assert.deepEqual([BIG, SMALL, NOT, WANT].map((w) => isJoined(w, { join: "not" })), [false, false, true, false]);
  assert.ok(![BIG, SMALL, NOT].some((w) => isJoined(w, { join: "" }) || isJoined(w, {})));
});

test("habits do what they're said to", () => {
  const plainly = { want: false, num: false, size: false, not: false, count: "words" };
  assert.deepEqual(say({ g: 3, n: 3, z: BIG }, plainly), [WANT, ONE + 2, BIG, 3]);
  assert.deepEqual(say({ g: 3, n: 3, z: BIG }, { ...plainly, want: true, num: true, size: true }), [3, BIG, ONE + 2, WANT]);
  assert.deepEqual(say({ g: 3, n: 2, z: 0 }, { ...plainly, count: "twice" }), [WANT, 3, 3]);
  assert.deepEqual(say({ g: 3, n: 3, z: 0 }, { ...plainly, count: "adding" }), [WANT, ONE + 1, ONE, 3]);
  assert.deepEqual(say({ g: 3, n: 4, z: 0 }, { ...plainly, count: "adding" }), [WANT, ONE + 1, ONE + 1, 3]);
  assert.deepEqual(say({ g: 3, n: 0, z: 0, not: true }, { ...plainly, not: true }), [WANT, 3, NOT]);
  const food = { ...plainly, count: "kind", split: "food" };
  assert.deepEqual(say({ g: 1, n: 2, z: 0 }, food), [WANT, ONE + 1, 1]);
  assert.deepEqual(say({ g: 3, n: 2, z: 0 }, food), [WANT, OTHER_TWO, 3]);
  assert.deepEqual(say({ g: 3, n: 3, z: SMALL }, { ...food, size: true, num: true }), [WANT, 3, SMALL, OTHER_THREE]);
  assert.deepEqual([say({ g: 3, n: 1, z: 0 }, food), say({ g: 3, n: 4, z: 0 }, food)], [null, null]);
  assert.deepEqual([OTHER_TWO, OTHER_THREE, BIG, 0].map(plain), [ONE + 1, ONE + 2, BIG, 0]);
  assert.deepEqual([ONE + 1, OTHER_TWO, BIG].map((w) => meaningOf(w, food)), ["two, for food", "two, for anything else", "big"]);
  assert.equal(meaningOf(ONE + 1, plainly), "two");
  assert.match(habitsOf(food).at(-1), /^Two and three change with the thing\. Food \(seeds, crusts and berries\) have their own/);
  assert.match(habitsOf({ ...plainly, join: "size" })[2], /marks on the thing/);
  assert.match(habitsOf({ ...plainly, join: "not" })[3], /mark on the thing/);
  assert.deepEqual(habitsOf({ ...plainly, want: true, num: true }).slice(0, 2), ["“Want” comes last.", "Numbers go after the thing."]);
});

test("a bird answers what was offered, and no more", () => {
  const small = { g: 1, n: 2, z: SMALL, not: false };
  assert.equal(doing(react(small, { g: 1, n: 2, z: SMALL })), "It bobs twice and pays.");
  assert.equal(doing(react(small, { g: 1, n: 1, z: SMALL })), "It holds out a foot. Too few.");
  assert.equal(doing(react(small, { g: 1, n: 4, z: BIG })), "It nudges some back. Too many, and the wrong size.");
  assert.equal(doing(react(small, { g: 1, n: 2, z: BIG })), "It turns it over and gives it back. Right number, wrong size.");
  assert.deepEqual(react(small, { g: 2, n: 1, z: BIG }), { ok: false, thing: true }, "the wrong thing says nothing of the rest");
  // A number or a size that wasn't said: one is enough, and either size will do.
  assert.ok(react({ g: 1, n: 0, z: 0, not: false }, { g: 1, n: 1, z: BIG }).ok);
  assert.ok(react({ g: 1, n: 0, z: 0, not: false }, { g: 1, n: 2, z: BIG }).many);
  const not = { g: 4, n: 0, z: 0, not: true };
  assert.equal(doing(react(not, { g: 4, n: 1, z: BIG })), "It turns its back. That’s the one thing it didn’t want.");
  assert.ok(react(not, { g: 5, n: 3, z: SMALL }).ok);
  assert.equal(inShort(small, [1, 4, BIG]), "Four big crusts: too many, wrong size.");
});

test("every flock that lands can be worked out by a careful player, whatever their luck", () => {
  for (const seed of EVERY) {
    const flock = makeFlock(seed);
    for (let luck = 100; luck < 108; luck++) {
      const { words, heard, rarest, letter, sure } = playWeek(flock, Careful, luck);
      assert.deepEqual({ letter, sure, words }, { letter: LINES, sure: LINES, words: heard }, `flock ${seed}, luck ${luck}`);
      assert.ok(rarest >= 3, `flock ${seed}: every word is heard three times`);
    }
  }
});

test("and somebody with a notebook reads most of its letter", () => {
  const means = EVERY.map((seed) => { let sum = 0; for (let luck = 200; luck < 210; luck++) sum += playWeek(makeFlock(seed), Notebook, luck).letter; return sum / 10; });
  assert.ok(Math.min(...means) >= 4, `the worst is ${Math.min(...means)}`);
  assert.ok(means.reduce((a, b) => a + b) / means.length > 5.5);
});

test("a flock that can't be worked out is turned away", () => {
  const flock = makeFlock(LANDED[0]);
  assert.ok(isFair(flock));
  // Nobody ever says one of the letter's words.
  const missing = flock.letter[0].g;
  assert.ok(!isFair({ ...flock, days: flock.days.map((birds) => birds.map((m) => (m.g === missing ? { ...m, g: (missing + 1) % 4 } : m))) }));
  // Sizes that nobody has said until the letter.
  assert.ok(!isFair({ ...flock, days: flock.days.map((birds) => birds.map((m) => ({ ...m, z: 0 }))) }));
});

test("each flock is unlike the one before, and brings a way of speaking that's new while there are any", () => {
  assert.deepEqual(waysOf(LANDED[0]), ["words"]);
  assert.ok(["twice", "adding"].includes(waysOf(LANDED[1]).join()), "nothing hard in the second");
  const met = new Set();
  LANDED.forEach((seed, i) => {
    const ways = waysOf(seed);
    if (met.size < WAYS.length) assert.ok(ways.some((w) => !met.has(w)), `flock ${i + 1} brings something`);
    ways.forEach((w) => met.add(w));
    if (!i) return;
    const [was, now] = [kindOf(LANDED[i - 1]), kindOf(seed)];
    assert.notEqual(now.habits.count, was.habits.count);
    assert.notEqual(now.script, was.script);
    assert.notEqual(now.paint, was.paint);
    assert.notEqual(now.shape, was.shape);
    assert.ok(isUnlike(seed, LANDED[i - 1]) && !isUnlike(seed, seed));
  });
  // Somebody who met only the old kind gets a new one next, unless they've just begun.
  const plays = OLD.filter((s) => ["words", "twice", "adding"].includes(waysOf(s).join())).slice(0, 12);
  assert.ok(waysOf(nextFlock(plays, rng(3))).some((w) => w === "kind" || w === "joined"));
  const kinds = LANDED.map(kindOf);
  const all = (n) => Array.from({ length: n }, (_, i) => i);
  assert.deepEqual([...new Set(kinds.map((k) => k.habits.count))].sort(), [...COUNTS].sort());
  assert.deepEqual([...new Set(kinds.map((k) => k.habits.join))].sort(), ["", "not", "size"]);
  assert.deepEqual([...new Set(kinds.map((k) => k.habits.split).filter(Boolean))].sort(), Object.keys(SPLITS).sort());
  assert.deepEqual([...new Set(kinds.map((k) => k.paint))].sort(), all(PAINTS));
  assert.deepEqual([...new Set(kinds.map((k) => k.shape))].sort(), all(SHAPES));
  assert.deepEqual([...new Set(kinds.map((k) => k.script))].sort(), all(SCRIPTS));
  for (const k of ["want", "num", "size", "not"]) assert.equal(new Set(kinds.map((x) => x.habits[k])).size, 2);
  assert.ok(new Set(LANDED).size === LANDED.length && LANDED.every((s) => Number.isInteger(s) && s >= LATE && s < SEEDS));
  assert.ok(OLD.every((s) => !kindOf(s).habits.join && kindOf(s).habits.count !== "kind"), "the old ones never do");
});

test("where numbers change with the thing, all four words are heard and nobody says one or four", () => {
  const some = with_((h) => h.count === "kind");
  assert.ok(some.length > 8);
  for (const { seed, days, letter, habits, symbolOf, wordOf } of some) {
    const all = [...days.flat(), ...letter];
    assert.ok(all.every((m) => [0, 2, 3].includes(m.n)), `flock ${seed}`);
    for (const w of [ONE + 1, ONE + 2, OTHER_TWO, OTHER_THREE]) assert.ok(all.filter((m) => say(m, habits).includes(w)).length >= 3, `flock ${seed}, word ${w}`);
    assert.equal(new Set(wordOf).size, 16);
    assert.ok(wordOf.every((w, s) => symbolOf[w] === s) && !wordOf.includes(ONE) && !wordOf.includes(ONE + 3));
  }
});

test("everybody has the same flock on a day, and it's fair and unlike the day before's", () => {
  const days = Array.from({ length: 45 }, (_, i) => 20818 + i);
  const flocks = days.map(dailyFlock);
  assert.deepEqual(days.slice(0, 5).map(dailyFlock), flocks.slice(0, 5));
  assert.equal(new Set(flocks).size, flocks.length);
  flocks.forEach((seed, i) => {
    assert.ok(seed >= LATE && isFair(makeFlock(seed)));
    if (!i) return;
    const [was, now] = [kindOf(flocks[i - 1]), kindOf(seed)];
    assert.ok(was.habits.count !== now.habits.count && was.script !== now.script && was.paint !== now.paint);
  });
});
// The same on every phone, whatever version it has: if this fails, so does that.
test("a day's flock doesn't change from one version to the next", () => assert.deepEqual([20818, 20819, 21000].map(dailyFlock), DAILY));

test("a flock's code comes back as its number, and a slip is noticed", () => {
  for (const seed of [0, 1, LATE - 1, LATE, SEEDS - 1, ...EVERY]) {
    const code = toCode(seed);
    assert.match(code, /^[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/);
    assert.equal(fromCode(code), seed);
    assert.equal(fromCode(` ${code.toLowerCase().replace("-", " ")} `), seed);
    assert.equal(fromCode(code.replace(/0/g, "O").replace(/1/g, "l")), seed);
  }
  let missed = 0;
  let slips = 0;
  for (const seed of EVERY) {
    const code = toCode(seed);
    for (const i of [0, 1, 2, 3, 5, 6, 7, 8]) { slips++; if (fromCode(code.slice(0, i) + (code[i] === "7" ? "8" : "7") + code.slice(i + 1)) !== null) missed++; }
  }
  assert.ok(missed / slips < 0.01, `${missed} of ${slips} slips missed`);
  for (const text of ["", "ABCD", "ABCD-EFG", "ABCD-EFGHJ", "ABCD-EFG!", "week", "UUUU-UUUU", null, undefined]) assert.equal(fromCode(text), null);
});

test("a week has forty birds, and each day's idea keeps to its day", () => {
  for (const seed of EVERY) {
    const { days, letter, phrase, wordOf } = makeFlock(seed);
    assert.deepEqual(days.map((d) => d.length), Array(DAYS).fill(BIRDS));
    days.forEach((birds, day) => {
      for (const m of birds) for (const s of phrase(m)) assert.ok(FROM[wordOf[s]] <= day, `flock ${seed}, day ${day + 1}`);
    });
    assert.ok(days[1].some((m) => m.n > 1) && days[2].some((m) => m.g > 3) && days[3].some((m) => m.z) && days[3].some((m) => m.not));
    assert.equal(letter.length, LINES);
    assert.equal(new Set(letter.map((m) => m.g)).size, LINES);
  }
  assert.deepEqual([0, 1, 2, 3, 4].map((d) => offersOn(d).length), [4, 16, 32, 64, 64]);
  assert.deepEqual([0, 1, 2, 3, 4].map((d) => wordsBy(d).length), [6, 9, 13, 16, 16]);
  // "One" is there from the start, though nobody says it: is that "want", or "one"?
  for (let d = 0; d < DAYS; d++) assert.ok(wordsBy(d).every((w) => FROM[w] <= d || w === ONE), "the notebook doesn't give away what's to come");
});

test("sixteen symbols to a flock, none alike, and none that looks like a number", () => {
  for (const seed of EVERY) {
    const { glyphs, sounds, wordOf, habits, joins } = makeFlock(seed);
    assert.equal(new Set(glyphs.map((g) => JSON.stringify(g))).size, WORDS.length);
    assert.equal(new Set(sounds).size, WORDS.length);
    glyphs.forEach(({ d, dots }, s) => {
      assert.equal(joins(s), isJoined(wordOf[s], habits));
      if (dots.length || joins(s)) return;
      const strokes = d.split("M").filter(Boolean);
      assert.ok(!strokes.every((x) => /^[\d.]+ [\d.]+V[\d.]+$/.test(x)) && !strokes.every((x) => /^[\d.]+ [\d.]+H[\d.]+$/.test(x)), d);
    });
    for (const s of sounds) assert.match(s, /^[a-z]{2,6}$/);
    assert.ok(!sounds.some((s) => WORDS.includes(s)));
  }
});

// Only a flock's number is saved. If this fails, somebody in the middle of a week
// would come back to other birds: give new flocks a new kind of number instead.
const DAILY = [1644445038, 1937581749, 1226497541];
const PINNED = ["Slatebacks 935660075", "Amberbacks 1240420138", "Amberwings 980897813", "Marshwings 3659390543", "Marshbacks 1003707400", "Marshwings 194701320", "Slatetails 4104770090", "Amberthroats 798728374"];
test("a number always gives the same flock", () => {
  const print = (seed) => {
    const { name, habits, script, paint, shape, days, letter, symbolOf, sounds, glyphs } = makeFlock(seed);
    let h = 7;
    for (const c of JSON.stringify([name, habits, script, paint, shape, days, letter, symbolOf, sounds, glyphs])) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0;
    return `${name} ${h >>> 0}`;
  };
  assert.deepEqual([0, 7, 1000003, LATE - 1, LATE, LATE + 7, LATE + 1000003, SEEDS - 1].map(print), PINNED);
  assert.ok(["kind", "joined"].every((way) => [LATE, LATE + 7, LATE + 1000003, SEEDS - 1].flatMap(waysOf).includes(way)), "with the newer habits among them");
});

test("a week goes by: birds, evenings, a letter and an end", () => {
  const seed = LANDED[0];
  const flock = makeFlock(seed);
  let week = freshWeek(seed);
  assert.deepEqual(whereIs(week), { phase: "morning", day: 0, bird: 0 });
  week = openStall(week);
  const m = meantBy(flock, 0);
  const wrong = [(m.g + 1) % 4, 1, 0];
  week = offer(flock, week, wrong);
  assert.equal(offer(flock, week, wrong), week, "it has just seen that");
  assert.equal(nextBird(flock, week), week, "it's still here");
  week = offer(flock, week, [(m.g + 2) % 4, 1, 0]);
  assert.deepEqual([birdNow(flock, week).over, birdNow(flock, week).pleased], [true, false]);
  assert.equal(offer(flock, week, [m.g, 1, 0]), week, "two tries, and no more");
  week = nextBird(flock, week);
  assert.deepEqual(whereIs(week), { phase: "bird", day: 0, bird: 1 });
  for (let b = 1; b < BIRDS; b++) week = nextBird(flock, offer(flock, week, right(meantBy(flock, b))));
  assert.deepEqual(whereIs(week), { phase: "evening", day: 0, bird: 7 });
  week = addWord(flock, addWord(flock, week, 3), 5);
  assert.deepEqual(dropWord(flock, week, 0).order, [5]);
  for (let i = 0; i < 9; i++) week = addWord(flock, week, 1);
  assert.equal(week.order.length, 6);
  week = sendOrder(week);
  assert.deepEqual([whereIs(week), week.order, week.orders.length], [{ phase: "morning", day: 1, bird: 0 }, [], 1]);

  const all = played(seed, { offers: (m2, i) => (i % 4 ? [right(m2)] : [[(m2.g + (m2.not ? 0 : 1)) % 8, 1, BIG], right(m2)]) });
  assert.deepEqual(whereIs(all.week), { phase: "over", day: 4, bird: 7 });
  const { letter, sold, first, words, heard } = scoreOf(all.flock, all.week);
  assert.deepEqual({ letter, sold, first, words }, { letter: 6, sold: 40, first: 30, words: 0 });
  assert.equal(heard, symbolsHeard(all.flock, all.week).length);
  assert.equal(scoreOf(flock, played(seed, { lines: (m2) => [(m2.g + 1) % 8, 1, BIG] }).week).letter, 0);
  const half = pack({ ...all.week, sealed: false, pack: Array(6).fill(null) }, 2, [1, 1, BIG]);
  assert.equal(seal(half), half, "not until every line is packed");
});

test("what comes is what was said, and nothing comes of nonsense", () => {
  for (const seed of LANDED.slice(0, 6)) {
    const flock = makeFlock(seed);
    for (const m of MEANINGS.filter((x) => say(x, flock.habits))) {
      assert.equal(cameOf(flock, flock.phrase(m)).m, m);
    }
    const want = flock.symbolOf[WANT];
    assert.equal(brought(cameOf(flock, [want, want])), "Nothing came. They couldn’t make sense of it.");
    assert.equal(brought(cameOf(flock, flock.phrase({ g: 2, n: 3, z: SMALL }))), "Three small berries came.");
    assert.equal(brought(cameOf(flock, flock.phrase({ g: 5, n: 0, z: 0, not: true }))), "One of everything came, except twigs.");
  }
  assert.equal(brought(cameOf(makeFlock(1), [])), "You didn’t order anything.");
});

test("a mark can only be written on a symbol, one to each, and goes when that does", () => {
  for (const flock of with_((h) => h.join).slice(0, 6)) {
    const marks = Array.from({ length: 16 }, (_, s) => s).filter(flock.joins);
    assert.equal(marks.length, flock.habits.join === "size" ? 2 : 1);
    const [a, b] = [flock.symbolOf[0], flock.symbolOf[1]];
    const mark = marks[0];
    let week = freshWeek(flock.seed);
    assert.ok(!canAdd(flock, week, mark) && addWord(flock, week, mark) === week);
    week = addWord(flock, addWord(flock, addWord(flock, week, a), mark), b);
    assert.deepEqual(week.order, [a, mark, b]);
    assert.ok(!canAdd(flock, addWord(flock, week, mark), mark), "one is enough");
    assert.deepEqual(dropWord(flock, week, 0).order, [b]);
    assert.deepEqual(dropWord(flock, week, 2).order, [a, mark]);
  }
});

test("either word for two is right as “two”", () => {
  const [flock] = with_((h) => h.count === "kind");
  for (const [w, guess] of [[ONE + 1, ONE + 1], [OTHER_TWO, ONE + 1], [OTHER_THREE, ONE + 2]]) {
    const s = flock.symbolOf[w];
    assert.ok(isRight(flock, { guess: { [s]: { words: [guess], own: "" } } }, s));
    assert.ok(isRight(flock, { guess: { [s]: { words: [], own: WORDS[guess] } } }, s));
    assert.ok(!isRight(flock, { guess: { [s]: { words: [ONE], own: "" } } }, s));
  }
});

test("pointing twice in a stay has the flock name something, and brings it", () => {
  for (const seed of LANDED.slice(0, 12)) {
    const flock = makeFlock(seed);
    let week = played(seed).week;
    week = { ...week, sealed: false, birds: week.birds.slice(0, 32), orders: week.orders.slice(0, 3), order: [1] };
    const what = [2, 3, SMALL];
    const next = point(flock, week, what);
    assert.deepEqual(next.orders[3], flock.phrase({ g: 2, n: 3, z: SMALL, not: false }));
    assert.deepEqual([next.asked, next.order, whereIs(next).phase], [[3], [], "morning"]);
    assert.equal(brought(cameOf(flock, next.orders[3])), "Three small berries came.");
    const entry = heardSoFar(flock, next).at(-1);
    assert.deepEqual([entry.order, entry.asked, entry.day], [true, true, 3]);
    const twice = { ...week, asked: [0, 1] };
    assert.equal(point(flock, twice, what), twice, `${POINTS} times and no more`);
    // They can't name a number they have no word for.
    assert.equal(saidFor(flock, [0, 1, 0]) === null, flock.habits.count === "kind");
    if (flock.habits.count === "kind") assert.equal(point(flock, week, [0, 4, 0]), week);
    assert.deepEqual(saidFor(flock, [0, 0, 0]), flock.phrase({ g: 0, n: 0, z: 0, not: false }));
  }
});

test("a player's rules and guesses, when they're all right, say a line as the flock does", () => {
  let tried = 0;
  for (const seed of EVERY) {
    const flock = makeFlock(seed);
    const { habits } = flock;
    const rules = Object.fromEntries(RULES.map(([key]) => [key, truthOf(key, habits)]));
    const guess = Object.fromEntries(flock.wordOf.map((w, s) => [s, { words: [plain(w)], own: "" }]));
    for (const m of MEANINGS.filter((x) => !x.not && (habits.count !== "kind" || !x.n))) {
      assert.deepEqual(line(rules, guess, m).map((x) => x.s), flock.phrase(m));
      tried++;
    }
    assert.ok(RULES.every(([key]) => isRule(key, rules[key], flock, WAYS)));
    // A rule left out leaves the line out, and an unknown word leaves a gap.
    assert.equal(line({ ...rules, want: undefined }, guess, MEANINGS[0]), null);
    assert.deepEqual(line(rules, {}, MEANINGS[0]).map((x) => x.s), [null, null]);
    // A way of counting that hasn't been met isn't given away, and "some other way" is right.
    const known = choicesFor("count", { ways: [] });
    assert.deepEqual(known, ["words", "other"]);
    assert.equal(isRule("count", "other", flock, []), habits.count !== "words");
    assert.equal(isRule("count", "other", flock, WAYS), false);
    assert.equal(isRule("want", undefined, flock, []), false);
  }
  assert.ok(tried > 5000);
  assert.deepEqual([choicesFor("size", { ways: [] }), choicesFor("size", { ways: [], marked: true }), choicesFor("want", { ways: WAYS, marked: true })], [[0, 1], [0, 1, 2], [0, 1]]);
});

test("phrases set side by side differ by one symbol, and only what's been answered counts", () => {
  for (const seed of LANDED.slice(0, 20)) {
    const { flock, week } = played(seed);
    const all = heardSoFar(flock, week);
    let found = 0;
    for (const s of symbolsHeard(flock, week)) {
      const two = nearly(all, s);
      assert.ok(two.length <= 4);
      found += two.length;
      for (const [a, b] of two) {
        assert.ok(a.tries.length && b.tries.length && a.phrase.includes(s));
        const gone = a.phrase.map((_, i) => a.phrase.filter((__, j) => j !== i).join());
        const swapped = a.phrase.length === b.phrase.length && a.phrase.filter((x, i) => x !== b.phrase[i]).length === 1;
        assert.ok(swapped || gone.includes(b.phrase.join()));
      }
    }
    assert.ok(found > 8, `${seed}: ${found}`);
  }
});

test("the notebook has everything heard, in order, and only ever says what was seen", () => {
  const { flock, week } = played(LANDED[1], { order: (f, day) => (day === 1 ? f.phrase({ g: 0, n: 2, z: 0 }) : []) });
  const all = heardSoFar(flock, week);
  assert.equal(all.length, 40 + 1 + 6);
  assert.deepEqual(all.filter((e) => e.order).map((e) => e.day), [1]);
  assert.equal(all.findIndex((e) => e.order), 16, "after the second day's birds");
  assert.deepEqual(all.slice(-6).map((e) => e.line), [0, 1, 2, 3, 4, 5]);
  const s = flock.symbolOf[WANT];
  const guess = (g) => isRight(flock, { guess: { [s]: g } }, s);
  assert.ok(guess({ words: [WANT], own: "" }) && guess({ words: [], own: " Want " }));
  assert.ok(!guess({ words: [WANT, 0], own: "" }) && !guess({ words: [0], own: "" }) && !guess({ words: [], own: "" }) && !isRight(flock, { guess: {} }, s));
});

test("a save is read back as it was, at every point of a week", () => {
  const { flock, week } = played(LANDED[2], { order: (f) => f.phrase({ g: 1, n: 0, z: 0 }), guess: { 3: { words: [2, 4], own: "" }, 15: { words: [], own: "hm" } } });
  const points = [freshWeek(5), openStall(freshWeek(5)), week, { ...week, sealed: false, pack: [[1, 2, BIG], null, null, null, null, null] }];
  for (let n = 1; n <= 40; n++) {
    const nights = Math.min(4, Math.floor(n / 8));
    const at = { ...freshWeek(week.seed), birds: week.birds.slice(0, n), orders: week.orders.slice(0, nights), open: n % 8 > 0, notes: "x", guess: week.guess, rules: { want: 1, size: 2, count: "other" }, asked: nights > 1 ? [0, nights - 1] : [] };
    points.push(at);
    if (n % 8 === 0 && n < 40) points.push({ ...at, orders: at.orders.slice(0, -1), asked: [], order: [1, 2] }, { ...at, open: true }, { ...at, open: true, tries: [[0, 1, 0]] });
  }
  const done = [scoreOf(flock, week)];
  for (const point of points) {
    const save = { week: point, done: [...done, { ...done[0], seed: SEEDS - 1, day: "2027-01-02" }], daily: { day: "2027-01-03", week: point }, on: ["shore", "liar"] };
    assert.deepEqual(sanitizeStopover(JSON.parse(JSON.stringify(save))), save);
    assert.deepEqual(whereIs(sanitizeStopover(save).week), whereIs(point));
  }
});

test("a broken save loses only what's broken", () => {
  const none = { week: null, done: [], daily: null, on: [] };
  for (const raw of [null, 7, "x", [], {}, { week: [], done: {} }, { week: { seed: -1 } }, { week: { seed: 1.5, birds: [], orders: [] } }, { week: { seed: 1 } }]) assert.deepEqual(sanitizeStopover(raw), none);
  const good = freshWeek(9);
  const bird = [[0, 1, 0]];
  for (const bad of [{ birds: [[]] }, { birds: [[[9, 1, 0]]] }, { birds: [[[0, 5, 0]]] }, { birds: [[[0, 1, 3]]] }, { birds: Array(41).fill(bird) }, { orders: [[]] }, { birds: Array(8).fill(bird), orders: [[], []] }, { birds: Array(17).fill(bird), orders: [[]] }, { birds: Array(9).fill(bird), orders: [[99]] }]) {
    assert.deepEqual(sanitizeStopover({ week: { ...good, ...bad } }), none, JSON.stringify(bad).slice(0, 60));
  }
  const odd = sanitizeStopover({ week: { ...good, tries: [[0, 1, 0], 4], order: [77], guess: { 3: { words: [1, 1, 99, "2"], own: "y".repeat(99) }, 44: { words: [1] }, x: 1, 4: { words: [] } }, notes: 5, rules: { want: 2, count: "x", num: 1 }, asked: [0, "1"], pack: [[0, 1, 13]], sealed: true, extra: 1 } }).week;
  assert.deepEqual(odd, { ...good, rules: { num: 1 }, guess: { 3: { words: [1], own: "y".repeat(24) } } });
  const { rules, asked, ...older } = good;
  assert.deepEqual(sanitizeStopover({ week: older, done: [] }), { ...none, week: good }, "a save from before 1.61.0");
  assert.deepEqual(sanitizeStopover({ week: { ...good, seed: DEEP_SEEDS } }), none);
  assert.deepEqual(sanitizeStopover({ on: ["liar", "x", 4, "manners", "liar"] }).on, ["manners", "liar"]);
  for (const daily of [7, [], {}, { day: "2027-01-03" }, { day: "2027-13-03", week: good }, { day: "today", week: good }, { day: "2027-01-03", week: { seed: 1 } }]) assert.deepEqual(sanitizeStopover({ daily }), none);
  const score = { seed: 3, letter: 5, sold: 30, first: 20, words: 12, heard: 15 };
  assert.deepEqual(sanitizeStopover({ done: [score, { ...score, letter: 7 }, null, { ...score, seed: "3" }, { ...score, note: "<b>" }, { ...score, day: "<b>" }] }).done, [score, score, score]);
});

test("every look draws every bird, thing and place, whole, with nothing that needs an inline style", () => {
  assert.equal(BIRD_SHAPES.length, SHAPES);
  const marks = [];
  const parts = Object.keys(LOOKS[0].art).sort();
  for (const { id, art } of LOOKS) {
    const { goodMark, birdMark, rowOf, crate, standing, backdrop, counter, tray, payment, lantern, goodDefs } = art;
    assert.deepEqual(Object.keys(art).sort(), parts, id);
    for (let shape = 0; shape < SHAPES; shape++) for (let n = 0; n < 12; n++) {
      const [awake, asleep] = [birdMark(shape, plumage(n * 31, n)), birdMark(shape, plumage(n, n), { asleep: true })];
      marks.push(awake, asleep);
      // The parts that move when it answers.
      for (const part of ["so-bird__turn", "so-bird__body", "so-foot", "so-head"]) assert.ok(awake.includes(part), `${id}: ${part}`);
    }
    for (let g = 0; g < 8; g++) {
      const row = rowOf({ g, n: 4, z: BIG });
      assert.equal(row.match(/so-item--last/g).length, 1, id);
      marks.push(goodMark(g), row, crate([{ g, z: SMALL }]));
      assert.equal(new Set(Array.from({ length: 8 }, (_, i) => goodMark(i))).size, 8, `${id}: things look different`);
    }
    marks.push(standing(""), backdrop(), backdrop(false, 7), counter, tray, payment, lantern, goodDefs);
    assert.match(tray, /so-goods/);
    assert.match(payment, /so-coin/);
    // Every pattern and gradient that's used is there.
    const whole = [goodDefs, backdrop(), backdrop(true), counter, tray, payment, lantern, birdMark(0, plumage(1, 1)), crate([{ g: 0, z: BIG }]), rowOf({ g: 1, n: 1, z: 0 }), ...Array.from({ length: 8 }, (_, g) => goodMark(g))].join("");
    const made = new Set([...whole.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
    for (const [, used] of whole.matchAll(/url\(#([^)]+)\)/g)) assert.ok(made.has(used), `${id}: ${used}`);
  }
  for (const mark of marks) {
    assert.doesNotMatch(mark, /undefined|NaN|style=|null/);
    assert.equal(mark.match(/<g[ >]/g)?.length ?? 0, mark.match(/<\/g>/g)?.length ?? 0);
  }
  const css = source("stopover/stopover.css");
  for (let p = 0; p < PAINTS; p++) assert.match(css, new RegExp(`\\.so\\[data-paint="${p}"\\]`));
  // Each look's own colours, except the flat one's, are under its id.
  const looks = source("stopover/looks.css");
  for (const { id } of LOOKS.filter((l) => l.id !== "flat")) assert.ok(looks.includes(`.so[data-look="${id}"] {`), id);
  assert.equal(shaky("M0 0L20 0L20 20z", 2, 1), shaky("M0 0L20 0L20 20z", 2, 1));
  assert.match(shaky("M0 0C5 5 9 9 20 0Q30 4 40 0H50V9", 2), /^M[-\d. MQL]+$/);
});

test("every symbol has a call of its own that says nothing about what it means", () => {
  for (const seed of [...LANDED, ...OLD]) {
    const flock = makeFlock(seed);
    const all = Array.from({ length: 16 }, (_, s) => JSON.stringify(song(flock, [s])));
    assert.equal(new Set(all).size, 16, "all different");
    // Without its words it sounds the same, so nothing about them can be heard.
    assert.deepEqual(song({ seed, shape: flock.shape }, [3, 1, 3]), song(flock, [3, 1, 3]));
    const [a, , c] = [0, 1, 2].map((i) => song(flock, [3, 1, 3]).filter((n) => Math.floor(n.at / 0.34 + 1e-9) === i));
    assert.deepEqual(a.map((n) => [n.from, n.to]), c.map((n) => [n.from, n.to]), "the same symbol, the same call");
  }
  // Which call means what isn't the same from flock to flock.
  const wants = new Set(LANDED.map((seed) => JSON.stringify(calls(seed)[makeFlock(seed).symbolOf[WANT]])));
  assert.ok(wants.size > 8, `${wants.size}`);
  const flock = makeFlock(LANDED[0]);
  for (const pose of ["ok", "thing", "back", "few", "many", "size", "few size", "many size"]) assert.ok(reply(flock, pose).length, pose);
  for (const n of [...chorus(flock), ...reply(flock, "few size"), ...reply(flock, "ok")]) assert.ok(n.from > 20 && n.to > 20 && n.from < 8000 && n.at >= 0 && n.secs > 0);
});

test("its words are plain text with its own quotes", () => {
  const said = [...HOW, ...NEWS, ...VERDICTS, ...Object.values(WAY_NAMES), ...HABITS.flatMap(habitsOf), ...HABITS.flatMap(kinOf), ...Object.values(RULE_NAMES), ...RULES.flatMap(([key]) => choicesFor(key, { ways: WAYS, marked: true }).map((v) => ruleText(key, v))), ...MEANINGS.filter((m) => !m.not).map((m) => brought({ m })), ...offersOn(4).map(thing)];
  for (const text of said) assert.doesNotMatch(text, /[<>"']|—|\s{2}|undefined/, text);
  assert.deepEqual(Object.keys(WAY_NAMES), WAYS);
  assert.ok(HABITS.every((h) => kinOf(h).length === habitsOf(h).length && kinOf(h).every(Boolean)));
  assert.equal(NEWS.length, DAYS);
  assert.equal(VERDICTS.length, LINES + 1);
});

test("the game loads only when it's opened, stays within 250 KB, and shares only what builds a page and the sound", () => {
  const shared = new Set();
  for (const f of files.filter((n) => n.endsWith(".js"))) for (const [, from] of source(`stopover/${f}`).matchAll(/from "([^"]+)"/g)) {
    if (from.startsWith("../")) shared.add(from);
    else assert.match(from, /^\.\/[a-z]+\.js$/, `${f} imports ${from}`);
  }
  assert.deepEqual([...shared].sort(), ["../game/audio.js", "../quiet/dom.js", "../quiet/ring.js"]);
  const size = files.reduce((n, f) => n + statSync(`${app}stopover/${f}`).size, 0);
  assert.ok(size < 250_000 /* four looks */, `${size} bytes`);
  const main = source("app.js");
  assert.deepEqual([...main.matchAll(/^import .*stopover\/(\w+)/gm)].map((m) => m[1]), ["save"], "only the save comes with the app");
  assert.match(main, /import\("\.\/stopover\/main\.js"\)/);
  assert.doesNotMatch(source("stopover/save.js"), /^import/m);
  for (const f of ["tongue", "flock", "fair", "week", "code", "deep", "proof", "rules"]) {
    const code = source(`stopover/${f}.js`).replace(/\/\/.*$/gm, "");
    assert.doesNotMatch(code, /\b(document|window|localStorage|Date|performance|crypto)\b/, f);
    assert.deepEqual([...code.matchAll(/Math\.random/g)].length, f === "fair" || f === "proof" ? 1 : 0, f);
  }
});

// ---------- Advanced flocks ----------
const DEEP_PINNED = ["Coppertails 1889659855", "Bramblethroats 3656680356", "Saltwings 345972068", "Frosttails 3324828581", "Bramblebacks 457706516", "Fenthroats 2311942377", "Fentails 1290720936"];
// One with each mix there is, and one more with each thing by itself and with all of them.
const DEEP = [];
{
  const r = rng(62);
  for (let mix = 1; mix < MIXES; mix++) DEEP.push(mix * SEEDS + Math.floor(r() * SEEDS));
  for (const on of [...TRAITS.map((t) => [t]), TRAITS]) DEEP.push(nextDeep(DEEP.slice(-1), on, r));
}

test("an advanced flock has what was asked for, and nothing else", () => {
  assert.deepEqual(ADVANCED, TRAITS);
  assert.deepEqual(Object.keys(EXTRAS), TRAITS);
  for (const seed of DEEP) {
    const on = traitsOf(seed);
    assert.equal(mixFor(on) * SEEDS + (seed % SEEDS), seed);
    const { days, letter, habits, regulars, glyphs, sounds, wordOf } = makeFlock(seed);
    const all = [...days.flat(), ...letter];
    const some = (test) => all.some(test);
    assert.deepEqual([some((m) => m.polite), some((m) => m.shore), some((m) => m.own), some((m) => m.lies), Boolean(habits.match), Boolean(habits.built)], TRAITS.map((t) => on.includes(t)), String(on));
    assert.ok(days.length === DAYS && days.every((d) => d.length === BIRDS) && letter.length === LINES);
    assert.equal(regulars.length, on.includes("liar") ? 3 : 0);
    assert.ok(wordOf.length <= 24 && new Set(glyphs.map((g) => JSON.stringify(g))).size === wordOf.length && new Set(sounds).size === wordOf.length);
    // Each thing waits for its day, and the three regulars come daily.
    assert.ok(!days[0].some((m) => m.shore || m.lies || m.polite || m.own) && !days[1].some((m) => m.polite || m.own));
    if (on.includes("liar")) for (const day of days.slice(1)) assert.deepEqual(day.map((m) => m.who).filter((w) => w !== undefined).sort(), [0, 1, 2]);
    for (const m of all) {
      assert.equal(Boolean(m.lies), m.who !== undefined && m.who === habits.liar);
      assert.ok(!(m.lies || m.not) || !(m.polite || m.own));
      assert.ok(makeFlock(seed).phrase(m).filter((s) => !glyphs[s].joins).length <= 6, "room for it on a small phone");
    }
    // Only birds from the shore wear scarves, and a regular always looks the same.
    if (on.includes("shore")) days.flat().forEach((m, n) => assert.equal(dressed({ seed, days, habits, regulars }, n).extra === WEARS_SCARF, Boolean(m.shore)));
    if (on.includes("liar")) assert.equal(new Set(days.flat().map((m, n) => [m.who, dressed({ seed, days, habits, regulars }, n)]).filter(([w]) => w !== undefined).map((x) => JSON.stringify(x))).size, 3);
  }
});

test("no phrase means two things in one dialect, and an order in either is understood", () => {
  for (const seed of DEEP) {
    const { habits } = makeFlock(seed);
    const own = habits.on.includes("mine") ? [0, MINE, YOURS] : [0];
    const polite = habits.on.includes("manners") ? [false, true] : [false];
    for (const shore of habits.shore ? [false, true] : [false]) {
      const seen = new Set();
      for (const m of MEANINGS) for (const o of m.not ? [0] : own) for (const p of polite) {
        const said = sayDeep({ ...m, own: o, polite: p, shore }, habits);
        if (!said) continue;
        const key = said.join();
        assert.ok(!seen.has(key), key);
        seen.add(key);
        if (m.g !== seed % 8 || p) continue; // a few of them, to be quick
        const { odd, ...heard } = readDeep(said, habits);
        assert.deepEqual([odd, heard.g, heard.n, heard.z, heard.not, heard.own], [undefined, m.g, m.n, m.z, m.not, o]);
      }
    }
    if (habits.match) {
      const said = sayDeep({ g: 2, n: 0, z: BIG }, habits).map((w) => (w === MATCH ? MATCH_TOO : w === MATCH_TOO ? MATCH : w));
      assert.deepEqual([readDeep(said, habits).odd, readDeep(said, habits).g], [true, 2]);
    }
    assert.equal(readDeep([WANT, WANT], habits), undefined);
  }
});

test("every advanced flock can be worked out, whatever is mixed, and the truth is never crossed off", () => {
  const { hear } = Thorough.prototype;
  let checked = 0;
  for (const seed of DEEP) {
    const flock = makeFlock(seed);
    const last = {};
    // What it's sure of has to be so.
    Thorough.prototype.hear = function (phrase, ...rest) { hear.call(this, phrase, ...rest); assert.ok(this.fits.length, "nothing fits"); last.mind = this; };
    try {
      for (const luck of [1, 2]) {
        const { words, heard, rarest, letter, sure } = playDeep(flock, luck);
        assert.deepEqual({ words, letter, sure }, { words: heard, letter: LINES, sure: LINES }, `${seed} ${traitsOf(seed)}`);
        assert.ok(rarest >= 3);
        const [{ a, liar }] = last.mind.fits;
        for (const [s, w] of Object.entries(a)) assert.equal(w >= 30 ? w - 30 : w === MATCH_TOO ? MATCH : w >= POLITE ? w : plain(w), plainDeep(flock.wordOf[s], flock.habits));
        if (flock.habits.liar !== undefined) assert.equal(liar, 1 << flock.habits.liar);
        checked++;
      }
    } finally { Thorough.prototype.hear = hear; }
  }
  assert.equal(checked, DEEP.length * 2);
});

test("an advanced flock that says too little is turned away", () => {
  const flock = makeFlock(DEEP.at(-1));
  assert.ok(isDeepFair(flock));
  assert.ok(!isDeepFair({ ...flock, days: flock.days.map((d) => d.map(() => d[0])) }));
});

test("the same number always gives the same advanced flock", () => {
  const print = (seed) => {
    const { name, habits, days, letter, wordOf, sounds, glyphs, regulars } = makeFlock(seed);
    let h = 0;
    for (const c of JSON.stringify([name, habits, days, letter, wordOf, sounds, glyphs, regulars])) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0;
    return `${name} ${h >>> 0}`;
  };
  assert.deepEqual([...TRAITS.map((t) => [t]), TRAITS].map((on) => print(mixFor(on) * SEEDS + 1000003)), DEEP_PINNED);
});

test("an advanced flock's code is longer, comes back as its number, and a slip is noticed", () => {
  for (const seed of [...DEEP, SEEDS, DEEP_SEEDS - 1]) {
    const code = toCode(seed);
    assert.match(code, /^[0-9A-Z]{5}-[0-9A-Z]{5}$/);
    assert.equal(fromCode(` ${code.toLowerCase()}`), seed);
  }
  const code = toCode(DEEP[5]);
  let noticed = 0;
  for (let i = 0; i < 11; i++) if (code[i] !== "-") { const other = code[i] === "7" ? "8" : "7"; if (fromCode(code.slice(0, i) + other + code.slice(i + 1)) === null) noticed++; }
  assert.ok(noticed >= 9, `${noticed}`);
});

test("manners, whose it is and a lie are answered, and only where they matter", () => {
  const says = (m, o) => answerTo({ g: 1, n: 2, z: 0, not: false, ...m }, o);
  assert.ok(says({}, [1, 2, BIG, 0, YOURS]).ok && says({}, [1, 2, BIG, 0, MINE]).ok, "from either place, when it doesn't say");
  assert.deepEqual(["ok", "curt", "grand"].map((k) => says({ polite: true }, [1, 2, BIG, 0, 0])[k]), [false, true, false]);
  assert.deepEqual(["ok", "curt", "grand"].map((k) => says({}, [1, 2, BIG, 1, 0])[k]), [false, false, true]);
  assert.deepEqual(["ok", "whose"].map((k) => says({ own: MINE }, [1, 2, BIG, 0, YOURS])[k]), [false, true]);
  assert.deepEqual(says({ polite: true, own: MINE }, [3, 2, BIG, 0, YOURS]), { ok: false, thing: true }, "a wrong thing says no more than that");
  assert.ok(says({ lies: true }, [3, 1, BIG, 1, YOURS]).ok && says({ lies: true }, [1, 2, BIG, 0, YOURS]).back);
  assert.ok(says({ not: true }, [3, 1, BIG, 1, MINE]).ok);
  const text = [doing(says({ polite: true, own: MINE }, [1, 1, BIG, 0, YOURS])), inShort({ g: 1, n: 2, z: 0, own: MINE }, [1, 2, BIG, 0, YOURS])];
  assert.deepEqual(text, ["It holds out a foot. Too few, too plain, from the wrong place.", "Two big crusts, from your shelf: from the wrong place."]);
});

test("“my” in an order is the player's, and in what they say when it's pointed at, theirs", () => {
  const seed = DEEP.find((s) => traitsOf(s).join() === "mine" && makeFlock(s).habits.count !== "kind");
  const flock = makeFlock(seed);
  const order = flock.phrase({ g: 1, n: 2, z: 0, own: MINE });
  assert.equal(brought(cameOf(flock, order)), "Two crusts came, off your own shelf.");
  assert.equal(brought(cameOf(flock, order), true), "Two crusts came, out of their own bags.");
  assert.deepEqual(saidFor(flock, [1, 2, 0, 0, YOURS]), flock.phrase({ g: 1, n: 2, z: 0, own: YOURS }));
});

test("an advanced week is played, saved and scored like any other", () => {
  for (const seed of DEEP.slice(-7)) {
    const how = (m) => [...(m.not || m.lies ? [(m.g + 1) % 8, 1, BIG] : [m.g, m.n || 1, m.z || BIG]), m.polite ? 1 : 0, m.own || (traitsOf(seed).includes("mine") ? YOURS : 0)];
    const probe = makeFlock(seed);
    const guess = Object.fromEntries(probe.wordOf.map((w, s) => [s, { words: [plainDeep(w, probe.habits)], own: "" }]));
    const { flock, week } = played(seed, { offers: (m) => [how(m)], lines: how, guess, order: (f) => f.phrase({ g: 1, n: 2, z: 0 }) });
    const score = scoreOf(flock, week);
    assert.deepEqual([score.letter, score.sold, score.first, score.words], [LINES, 40, 40, score.heard]);
    const save = { week: { ...week, rules: Object.fromEntries(rulesOf(flock).map(([key]) => [key, truthOf(key, flock.habits)])) }, done: [score], daily: null, on: TRAITS };
    assert.deepEqual(sanitizeStopover(JSON.parse(JSON.stringify(save))), save);
    assert.ok(rulesOf(flock).every(([key]) => isRule(key, save.week.rules[key], flock, WAYS)));
    // A base flock's offers aren't an advanced one's, or the other way round.
    assert.equal(sanitizeStopover({ week: { ...freshWeek(5), birds: [[[0, 1, 0, 0, 0]]] } }).week, null);
    assert.equal(sanitizeStopover({ week: { ...freshWeek(seed), birds: [[[0, 1, 0]]] } }).week, null);
  }
});

test("what's said of advanced flocks is plain text too", () => {
  for (const seed of DEEP) {
    const flock = makeFlock(seed);
    const said = [...deepHabits(flock).flatMap(({ trait, text }) => [text, deepKin(trait, flock.habits)]), ...[0, 1, 2, 3, 4].flatMap((d) => deepNews(flock, d)), ...flock.wordOf.map((w) => meaningOf(w, flock.habits)), extrasText(traitsOf(seed)),
      ...rulesOf(flock).flatMap(([key]) => [RULE_NAMES[key], ...choicesFor(key, { ways: WAYS }).map((v) => ruleText(key, v, flock))]), ...flock.letter.flatMap((m) => [speaker(flock, m) || "x", wholeThing(m)])];
    for (const text of said) { assert.ok(text, `${traitsOf(seed)}`); assert.doesNotMatch(text, /[<>"']|—|\s{2}|undefined|NaN/, text); }
    assert.equal(deepNews(flock, 0).length + deepNews(flock, 1).length + deepNews(flock, 2).length, traitsOf(seed).length);
    for (const [, from] of [[0, 0]]) assert.deepEqual(wordsBy(from, TRAITS).filter((w) => w > 15), [MATCH]);
    assert.equal(new Set(Array.from({ length: flock.wordOf.length }, (_, i) => JSON.stringify(song(flock, [i])))).size, flock.wordOf.length, "each has its own call");
  }
  assert.deepEqual(FLIPS.length, 2);
  assert.ok(isDeep(DEEP[0]) && !isDeep(LANDED[0]) && POLITE < SHORE);
});
