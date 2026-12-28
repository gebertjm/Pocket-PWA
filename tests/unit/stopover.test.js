// Stopover: the languages, whether every flock can be worked out, the week and its save.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { BIG, COUNTS, FROM, MEANINGS, NOT, ONE, SMALL, WANT, WORDS, offersOn, react, read, say } from "../../app/stopover/tongue.js";
import { BIRDS, DAYS, LINES, PAINTS, SCRIPTS, SEEDS, SHAPES, kindOf, makeFlock, rng } from "../../app/stopover/flock.js";
import { Careful, HABITS, Notebook, isFair, isUnlike, nextFlock, playWeek } from "../../app/stopover/fair.js";
import { birdMark, crate, goodMark, plumage, rowOf } from "../../app/stopover/art.js";
import { freshWeek, sanitizeStopover } from "../../app/stopover/save.js";
import { HOW, NEWS, VERDICTS, brought, doing, habitsOf, inShort, thing, wordsBy } from "../../app/stopover/words.js";
import { addWord, answerTo, birdNow, cameOf, dropWord, heardSoFar, isRight, meantBy, nextBird, offer, openStall, pack, scoreOf, seal, sendOrder, symbolsHeard, whereIs } from "../../app/stopover/week.js";

const app = fileURLToPath(new URL("../../app/", import.meta.url));
const source = (path) => readFileSync(app + path, "utf8");
const files = readdirSync(`${app}stopover`);

// Forty flocks in a row, as somebody would meet them.
const LANDED = [];
{
  const r = rng(20261228);
  for (let last = null; LANDED.length < 40; LANDED.push(last)) last = nextFlock(last, r);
}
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
  assert.equal(HABITS.length, 48);
  for (const habits of HABITS) {
    const all = MEANINGS.map((m) => say(m, habits));
    assert.equal(new Set(all.map(String)).size, all.length);
    for (const m of MEANINGS) assert.equal(read(say(m, habits), habits), m);
    assert.ok(all.every((words) => words.length <= 5 && words.includes(WANT)));
  }
  assert.equal(read([WANT, WANT], HABITS[0]), undefined);
});

test("habits do what they're said to", () => {
  const plain = { want: false, num: false, size: false, not: false, count: "words" };
  assert.deepEqual(say({ g: 3, n: 3, z: BIG }, plain), [WANT, ONE + 2, BIG, 3]);
  assert.deepEqual(say({ g: 3, n: 3, z: BIG }, { ...plain, want: true, num: true, size: true }), [3, BIG, ONE + 2, WANT]);
  assert.deepEqual(say({ g: 3, n: 2, z: 0 }, { ...plain, count: "twice" }), [WANT, 3, 3]);
  assert.deepEqual(say({ g: 3, n: 3, z: 0 }, { ...plain, count: "adding" }), [WANT, ONE + 1, ONE, 3]);
  assert.deepEqual(say({ g: 3, n: 4, z: 0 }, { ...plain, count: "adding" }), [WANT, ONE + 1, ONE + 1, 3]);
  assert.deepEqual(say({ g: 3, n: 0, z: 0, not: true }, { ...plain, not: true }), [WANT, 3, NOT]);
  assert.deepEqual(habitsOf({ ...plain, want: true, num: true }).slice(0, 2), ["“Want” comes last.", "Numbers go after the thing."]);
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
  for (const seed of LANDED) {
    const flock = makeFlock(seed);
    for (let luck = 100; luck < 112; luck++) {
      const { words, heard, rarest, letter, sure } = playWeek(flock, Careful, luck);
      assert.deepEqual({ letter, sure, words }, { letter: LINES, sure: LINES, words: heard }, `flock ${seed}, luck ${luck}`);
      assert.ok(rarest >= 3, `flock ${seed}: every word is heard three times`);
    }
  }
});

test("and somebody with a notebook reads most of its letter", () => {
  const means = LANDED.map((seed) => { let sum = 0; for (let luck = 200; luck < 210; luck++) sum += playWeek(makeFlock(seed), Notebook, luck).letter; return sum / 10; });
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

test("each flock is unlike the one before, and the first counts the plain way", () => {
  assert.equal(kindOf(LANDED[0]).habits.count, "words");
  for (let i = 1; i < LANDED.length; i++) {
    const [was, now] = [kindOf(LANDED[i - 1]), kindOf(LANDED[i])];
    assert.notEqual(now.habits.count, was.habits.count);
    assert.notEqual(now.script, was.script);
    assert.notEqual(now.paint, was.paint);
    assert.notEqual(now.shape, was.shape);
    assert.ok(isUnlike(LANDED[i], LANDED[i - 1]) && !isUnlike(LANDED[i], LANDED[i]));
  }
  const kinds = LANDED.map(kindOf);
  const all = (n) => Array.from({ length: n }, (_, i) => i);
  assert.deepEqual([...new Set(kinds.map((k) => k.habits.count))].sort(), [...COUNTS].sort());
  assert.deepEqual([...new Set(kinds.map((k) => k.paint))].sort(), all(PAINTS));
  assert.deepEqual([...new Set(kinds.map((k) => k.shape))].sort(), all(SHAPES));
  assert.deepEqual([...new Set(kinds.map((k) => k.script))].sort(), all(SCRIPTS));
  for (const k of ["want", "num", "size", "not"]) assert.equal(new Set(kinds.map((x) => x.habits[k])).size, 2);
  assert.ok(new Set(LANDED).size === LANDED.length && LANDED.every((s) => Number.isInteger(s) && s >= 0 && s < SEEDS));
});

test("a week has forty birds, and each day's idea keeps to its day", () => {
  for (const seed of LANDED) {
    const { days, letter, phrase, symbolOf } = makeFlock(seed);
    assert.deepEqual(days.map((d) => d.length), Array(DAYS).fill(BIRDS));
    days.forEach((birds, day) => {
      for (const m of birds) for (const s of phrase(m)) assert.ok(FROM[symbolOf.indexOf(s)] <= day, `flock ${seed}, day ${day + 1}`);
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
  for (const seed of LANDED) {
    const { glyphs, sounds } = makeFlock(seed);
    assert.equal(new Set(glyphs.map((g) => JSON.stringify(g))).size, WORDS.length);
    assert.equal(new Set(sounds).size, WORDS.length);
    for (const { d, dots } of glyphs) {
      if (dots.length) continue;
      const strokes = d.split("M").filter(Boolean);
      assert.ok(!strokes.every((s) => /^[\d.]+ [\d.]+V[\d.]+$/.test(s)) && !strokes.every((s) => /^[\d.]+ [\d.]+H[\d.]+$/.test(s)), d);
    }
    for (const s of sounds) assert.match(s, /^[a-z]{2,6}$/);
    assert.ok(!sounds.some((s) => WORDS.includes(s)));
  }
});

// Only a flock's number is saved. If this fails, somebody in the middle of a week
// would come back to other birds: give new flocks a new kind of number instead.
const PINNED = ["Slatebacks 935660075", "Amberbacks 1240420138", "Amberwings 980897813", "Marshwings 3659390543"];
test("a number always gives the same flock", () => {
  const print = (seed) => {
    const { name, habits, script, paint, shape, days, letter, symbolOf, sounds, glyphs } = makeFlock(seed);
    let h = 7;
    for (const c of JSON.stringify([name, habits, script, paint, shape, days, letter, symbolOf, sounds, glyphs])) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0;
    return `${name} ${h >>> 0}`;
  };
  assert.deepEqual([0, 7, 1000003, SEEDS - 1].map(print), PINNED);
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
  week = addWord(addWord(week, 3), 5);
  assert.deepEqual(dropWord(week, 0).order, [5]);
  for (let i = 0; i < 9; i++) week = addWord(week, 1);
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
    for (const m of MEANINGS) {
      if (flock.habits.count === "twice" && m.n === 2) continue; // no word for two to look up
      assert.equal(cameOf(flock, flock.phrase(m)).m, m);
    }
    const want = flock.symbolOf[WANT];
    assert.equal(brought(cameOf(flock, [want, want])), "Nothing came. They couldn’t make sense of it.");
    assert.equal(brought(cameOf(flock, flock.phrase({ g: 2, n: 3, z: SMALL }))), "Three small berries came.");
    assert.equal(brought(cameOf(flock, flock.phrase({ g: 5, n: 0, z: 0, not: true }))), "One of everything came, except twigs.");
  }
  assert.equal(brought(cameOf(makeFlock(1), [])), "You didn’t order anything.");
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
    const at = { ...freshWeek(week.seed), birds: week.birds.slice(0, n), orders: week.orders.slice(0, nights), open: n % 8 > 0, notes: "x", guess: week.guess };
    points.push(at);
    if (n % 8 === 0 && n < 40) points.push({ ...at, orders: at.orders.slice(0, -1), order: [1, 2] }, { ...at, open: true }, { ...at, open: true, tries: [[0, 1, 0]] });
  }
  const done = [scoreOf(flock, week)];
  for (const point of points) {
    const save = { week: point, done };
    assert.deepEqual(sanitizeStopover(JSON.parse(JSON.stringify(save))), save);
    assert.deepEqual(whereIs(sanitizeStopover(save).week), whereIs(point));
  }
});

test("a broken save loses only what's broken", () => {
  const none = { week: null, done: [] };
  for (const raw of [null, 7, "x", [], {}, { week: [], done: {} }, { week: { seed: -1 } }, { week: { seed: 1.5, birds: [], orders: [] } }, { week: { seed: 1 } }]) assert.deepEqual(sanitizeStopover(raw), none);
  const good = freshWeek(9);
  const bird = [[0, 1, 0]];
  for (const bad of [{ birds: [[]] }, { birds: [[[9, 1, 0]]] }, { birds: [[[0, 5, 0]]] }, { birds: [[[0, 1, 3]]] }, { birds: Array(41).fill(bird) }, { orders: [[]] }, { birds: Array(8).fill(bird), orders: [[], []] }, { birds: Array(17).fill(bird), orders: [[]] }, { birds: Array(9).fill(bird), orders: [[99]] }]) {
    assert.deepEqual(sanitizeStopover({ week: { ...good, ...bad } }), none, JSON.stringify(bad).slice(0, 60));
  }
  const odd = sanitizeStopover({ week: { ...good, tries: [[0, 1, 0], 4], order: [77], guess: { 3: { words: [1, 1, 99, "2"], own: "y".repeat(99) }, 44: { words: [1] }, x: 1, 4: { words: [] } }, notes: 5, pack: [[0, 1, 13]], sealed: true, extra: 1 } }).week;
  assert.deepEqual(odd, { ...good, guess: { 3: { words: [1], own: "y".repeat(24) } } });
  const score = { seed: 3, letter: 5, sold: 30, first: 20, words: 12, heard: 15 };
  assert.deepEqual(sanitizeStopover({ done: [score, { ...score, letter: 7 }, null, { ...score, seed: "3" }, { ...score, note: "<b>" }] }).done, [score, score]);
});

test("the drawings are whole, and nothing in them needs an inline style", () => {
  const marks = [];
  for (let shape = 0; shape < SHAPES; shape++) for (let n = 0; n < 12; n++) marks.push(birdMark(shape, plumage(n * 31, n)), birdMark(shape, plumage(n, n), { asleep: true }));
  for (let g = 0; g < 8; g++) marks.push(goodMark(g), rowOf({ g, n: 4, z: BIG }), crate([{ g, z: SMALL }]));
  for (const mark of marks) {
    assert.doesNotMatch(mark, /undefined|NaN|style=|null/);
    assert.equal(mark.match(/<g[ >]/g)?.length ?? 0, mark.match(/<\/g>/g)?.length ?? 0);
  }
  const css = source("stopover/stopover.css");
  for (let p = 0; p < PAINTS; p++) assert.match(css, new RegExp(`\\.so\\[data-paint="${p}"\\]`));
});

test("its words are plain text with its own quotes", () => {
  const said = [...HOW, ...NEWS, ...VERDICTS, ...HABITS.flatMap(habitsOf), ...MEANINGS.filter((m) => !m.not).map((m) => brought({ m })), ...offersOn(4).map(thing)];
  for (const text of said) assert.doesNotMatch(text, /[<>"']|—|\s{2}|undefined/, text);
  assert.equal(NEWS.length, DAYS);
  assert.equal(VERDICTS.length, LINES + 1);
});

test("the game loads only when it's opened, stays within 100 KB, and shares only what builds a page", () => {
  const shared = new Set();
  for (const f of files.filter((n) => n.endsWith(".js"))) for (const [, from] of source(`stopover/${f}`).matchAll(/from "([^"]+)"/g)) {
    if (from.startsWith("../")) shared.add(from);
    else assert.match(from, /^\.\/[a-z]+\.js$/, `${f} imports ${from}`);
  }
  assert.deepEqual([...shared], ["../quiet/dom.js"]);
  const size = files.reduce((n, f) => n + statSync(`${app}stopover/${f}`).size, 0);
  assert.ok(size < 100_000, `${size} bytes`);
  const main = source("app.js");
  assert.deepEqual([...main.matchAll(/^import .*stopover\/(\w+)/gm)].map((m) => m[1]), ["save"], "only the save comes with the app");
  assert.match(main, /import\("\.\/stopover\/main\.js"\)/);
  assert.doesNotMatch(source("stopover/save.js"), /^import/m);
  for (const f of ["tongue", "flock", "fair", "week"]) {
    const code = source(`stopover/${f}.js`).replace(/\/\/.*$/gm, "");
    assert.doesNotMatch(code, /\b(document|window|localStorage|Date|performance|crypto)\b/, f);
    assert.deepEqual([...code.matchAll(/Math\.random/g)].length, f === "fair" ? 1 : 0, f);
  }
});
