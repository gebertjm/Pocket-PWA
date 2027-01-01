import { test } from "node:test";
import assert from "node:assert/strict";
import { KINDS, LOCKS, MOST, cleanTries, isGood, isOpen, keys, lockOf, numberOf, pinsOf, run, score, textOf, tryOf } from "../../app/locks/rules.js";
import { fairOf, shapeOf } from "../../app/locks/fair.js";
import { read, toCode, toReply } from "../../app/locks/code.js";
import { LEARN, dayLock, makeLock } from "../../app/locks/more.js";
import { EMPTY_BENCH, begin, isDone, sanitizeLocks, withPlay } from "../../app/locks/save.js";
import { after, backMessage, dayMessage, locksMessage, said } from "../../app/locks/words.js";

const lock = (pins, ...parts) => ({ pins, parts });
const end = (l, text) => tryOf(l, text).end;
// Some locks that open, spread over all of them.
const SOME = Array.from({ length: LOCKS }, (_, n) => n).filter((n) => n % 211 === 0 && isGood(n));
// A try at a lock that ends like this.
function ending(n, how, so = "") {
  const l = lockOf(n);
  for (let p = 1; p <= l.pins; p++) {
    if (so.includes(String(p))) continue;
    const out = end(l, so + p);
    const found = out === how ? so + p : out ? null : ending(n, how, so + p);
    if (found) return found;
  }
  return null;
}
const FULL = LEARN[4];
const way = (n) => textOf(keys(lockOf(n))[0]);

test("locks: a rod knocks its pin down, and only if it's up", () => {
  const l = lock(4, ["rod", 0, 1]);
  assert.deepEqual(run(l, pinsOf("321")), { end: "fell", fell: [1], up: [2, 1] });
  assert.equal(end(l, "1234"), "open");
  assert.equal(said(tryOf(l, "321"), 0, 4), "2 fell when you pressed 1.");
});

test("locks: a stop won't move until its pin is up, and doesn't say which", () => {
  const l = lock(4, ["stop", 2, 0]);
  assert.deepEqual(run(l, pinsOf("23")), { end: "stuck", fell: [], up: [1] });
  assert.equal(end(l, "2134"), "open");
  assert.equal(said(tryOf(l, "23"), 2, 4), "3 wouldn’t move.");
});

test("locks: a spring drops at the second press after it, and is told just like a rod", () => {
  const l = lock(5, ["spring", 0]);
  assert.equal(end(l, "12"), null);
  assert.deepEqual(run(l, pinsOf("123")).fell, [0]);
  for (const text of ["23415", "23451"]) assert.equal(end(l, text), "open");
  assert.equal(end(l, "23145"), "fell");
  const rod = lock(5, ["rod", 2, 0]);
  assert.deepEqual(tryOf(rod, "123"), tryOf(l, "123"));
});

test("locks: a false catch says nothing until they're all up", () => {
  const l = lock(4, ["false", 0, 1]);
  for (const text of ["1", "13", "134"]) assert.equal(end(l, text), null);
  assert.equal(end(l, "1342"), "shut");
  assert.equal(end(l, "3214"), "open");
  assert.equal(said(tryOf(l, "1342"), 1, 4), "All four up, and still shut.");
});

test("locks: a rod and a spring can go off at once, and a slip ends the try", () => {
  const l = lock(5, ["rod", 3, 1], ["spring", 0]);
  assert.deepEqual(run(l, pinsOf("132")).fell, [0]);
  assert.deepEqual(run(l, pinsOf("2314")).fell, [1]);
  assert.deepEqual(run(l, pinsOf("124")).fell, [0, 1]);
  assert.equal(said(run(l, pinsOf("124")), 3, 5), "1 and 2 fell when you pressed 4.");
  assert.equal(run(l, pinsOf("1324")), null, "nothing can be pressed after a slip");
  for (const text of ["11", "6"]) assert.equal(tryOf(l, text), null);
  for (const text of ["", "1a", null, 12]) assert.equal(tryOf(l, text), null);
});

test("locks: what's said after a slip is so: nothing drops when nothing else was up", () => {
  const l = lock(4, ["stop", 0, 1]);
  assert.equal(after(tryOf(l, "1")), "That’s a try gone.");
  assert.equal(after(tryOf(l, "31")), "They all dropped.");
});

test("locks: every lock has a number, and every number a lock", () => {
  for (let n = 0; n < LOCKS; n += 1) assert.equal(numberOf(lockOf(n)), n);
  for (const n of [-1, LOCKS, 1.5, "3", null, undefined]) assert.equal(lockOf(n), null);
  assert.deepEqual(lockOf(EMPTY_BENCH), { pins: 5, parts: [] });
  assert.equal(numberOf(lock(4)), 0);
});

// Codes and saves hold these numbers, so they can't ever mean another lock.
test("locks: the numbers and codes that have been sent still mean the same locks", () => {
  assert.equal(LOCKS, 66551);
  assert.deepEqual(lockOf(12345), { pins: 5, parts: [["stop", 2, 1], ["spring", 3], ["false", 3, 4]] });
  assert.equal(toCode(41630), "N5K-0QZ");
  assert.deepEqual([20454, 20455, 20456].map(dayLock), [52906, 38397, 46675]);
});

test("locks: a lock is good if it has two parts and some order opens it", () => {
  assert.equal(isGood(numberOf(lock(5, ["rod", 0, 1]))), false);
  assert.equal(isGood(numberOf(lock(5, ["stop", 0, 1], ["false", 1, 0]))), false, "each waits for the other");
  assert.equal(isGood(numberOf(lock(5, ["stop", 0, 1], ["rod", 0, 1]))), false);
  for (const n of SOME) {
    const all = keys(lockOf(n));
    assert.ok(all.length);
    for (const so of all) assert.equal(run(lockOf(n), so).end, "open");
  }
});

test("locks: every lock that opens has a fair number, the same whichever pin is which", () => {
  for (const n of SOME) {
    const fair = fairOf(n);
    assert.ok(Number.isInteger(fair) && fair >= 2 && fair <= 6, `${n}`);
    const { pins, parts } = lockOf(n);
    const turned = numberOf({ pins, parts: parts.map(([kind, ...at]) => [kind, ...at.map((p) => (p + 1) % pins)]) });
    assert.equal(shapeOf(turned), shapeOf(n));
    assert.equal(fairOf(turned), fair);
  }
  assert.equal(fairOf(numberOf(lock(5, ["stop", 0, 1], ["false", 1, 0]))), undefined);
});

test("locks: the first six open, get harder, and bring in a part at a time", () => {
  assert.deepEqual(LEARN.map((n) => lockOf(n).pins), [4, 4, 4, 5, 5, 5]);
  assert.deepEqual(LEARN.slice(0, 3).map((n) => lockOf(n).parts.map(([kind]) => kind)), [["rod", "stop"], ["rod", "stop", "spring"], KINDS]);
  const fairs = LEARN.map(fairOf);
  assert.deepEqual(fairs, [...fairs].sort());
  for (const n of LEARN) for (const so of ["12345", "54321"]) assert.notEqual(tryOf(lockOf(n), [...so].filter((c) => c <= lockOf(n).pins).join(""))?.end, "open");
});

test("locks: a made-up lock has one of each part, opens, and isn't one that's been had before", () => {
  const had = new Set();
  for (const pins of [4, 5]) for (let i = 0; i < 40; i++) {
    const n = makeLock(pins, Math.random, (x) => had.has(x));
    assert.ok(isGood(n) && !had.has(n));
    had.add(n);
    assert.deepEqual([lockOf(n).pins, lockOf(n).parts.length], [pins, 4]);
  }
});

test("locks: the lock of the day is the same for everybody, and another each day", () => {
  const days = Array.from({ length: 200 }, (_, i) => dayLock(20400 + i));
  assert.deepEqual(days, days.map((_, i) => dayLock(20400 + i)));
  assert.ok(new Set(days).size > 190);
  days.forEach((n, i) => assert.notEqual(n, days[i - 1]));
  for (const n of days) assert.ok(isGood(n) && lockOf(n).pins === 5);
});

test("locks: a lock's code is six letters, found anywhere in a message", () => {
  for (const n of SOME) {
    const code = toCode(n);
    assert.match(code, /^[0-9A-HJKMNP-TV-Z]{3}-[0-9A-HJKMNP-TV-Z]{3}$/);
    for (const text of [code, ` ${code.toLowerCase()} `, code.replace("-", ""), code.replace("-", " "), code.replace("-", "\u2011"), `Hi! Well-made one-two-three: ${code}.`]) assert.deepEqual(read(text).locks, [n], text);
  }
  const typed = SOME.find((n) => /[01]/.test(toCode(n)));
  assert.deepEqual(read(toCode(typed).replace(/0/g, "o").replace(/1/g, "l")).locks, [typed]);
});

test("locks: one wrong letter in a code is always noticed, and so are two the wrong way round", () => {
  const LETTERS = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
  const codes = [...SOME.slice(0, 8).map(toCode), toReply(FULL, [ending(FULL, "fell"), ending(FULL, "shut"), way(FULL)])];
  for (const code of codes) {
    const at = [...code.replace(/-/g, "")];
    const wrong = (letters) => { const out = read(letters.join("").match(/.{1,3}/g).join("-")); assert.deepEqual([out.locks, out.replies, out.broken], [[], [], 1], letters.join("")); };
    at.forEach((c, i) => {
      for (const other of LETTERS) if (other !== c) wrong(at.with(i, other));
      if (i && at[i - 1] !== c) wrong(at.with(i, at[i - 1]).with(i - 1, c));
    });
  }
});

test("locks: a reply has every press of every try, and is short", () => {
  const slips = ["stuck", "fell", "shut"].map((how) => ending(FULL, how));
  for (const [many, longest] of [[1, 10], [4, 15], [10, 25]]) {
    const tries = [...Array.from({ length: many - 1 }, (_, i) => slips[i % 3]), way(FULL)];
    const code = toReply(FULL, tries);
    assert.ok(code.startsWith(toCode(FULL)));
    assert.ok(code.replace(/-/g, "").length <= longest, code);
    assert.deepEqual(read(`Here:\n${code}\nbye`).replies, [{ n: FULL, tries, gave: false }]);
  }
  assert.deepEqual(read(toReply(FULL, slips)).replies, [{ n: FULL, tries: slips, gave: true }]);
});

test("locks: a reply that the lock wouldn't have gone along with is refused", () => {
  const slip = ending(FULL, "fell");
  for (const tries of [[slip.slice(0, -1)], [way(FULL), slip], [slip, way(FULL).slice(0, 2), way(FULL)]]) assert.deepEqual(read(toReply(FULL, tries)), { locks: [], replies: [], broken: 1 });
  // A code for a lock that can't be opened isn't a lock to open.
  assert.deepEqual(read(toCode(numberOf(lock(5, ["stop", 0, 1], ["false", 1, 0])))), { locks: [], replies: [], broken: 1 });
});

test("locks: the messages that are sent can be read, and say how it went", () => {
  const ns = SOME.slice(5, 8);
  assert.deepEqual(read(locksMessage(ns.map(toCode))), { locks: ns, replies: [], broken: 0 });
  assert.match(locksMessage([toCode(ns[0])]), /^One lock for you to crack\. /);
  const plays = [{ n: FULL, tries: [ending(FULL, "fell"), way(FULL)], gave: false }, { n: LEARN[5], tries: [ending(LEARN[5], "stuck")], gave: true }];
  const text = backMessage(plays, plays.map((p) => toReply(p.n, p.tries)));
  assert.match(text, /^Your two locks: open in 2 and gave up after 1\. /);
  assert.deepEqual(read(text), { locks: [], replies: plays, broken: 0 });
  const day = { ...plays[0], day: "2027-01-01" };
  assert.match(dayMessage(day, toReply(day.n, day.tries)), /^Lock of the day, 1 January 2027: open in 2 tries, fair number \d\./);
  assert.equal(read(dayMessage(day, toReply(day.n, day.tries))).replies.length, 1);
});

test("locks: nonsense in a message does nothing", () => {
  for (const text of ["", "hello", "SIX-TRY", "x".repeat(30000), "12 34 56", "See you at SIX", null, undefined, "-".repeat(500), "ABC-".repeat(4000)]) {
    const out = read(text);
    assert.deepEqual([out.locks, out.replies], [[], []]);
  }
  assert.equal(read("See you at SIX").broken, 0, "words aren't a code that went wrong");
});

test("locks: giving up counts as five more", () => {
  assert.equal(score({ tries: ["1", "2"], gave: true }), 7);
  assert.equal(score({ tries: ["1", "2"], gave: false }), 2);
});

// ---------- Saves ----------
const play = (n, tries, more = {}) => ({ n, as: "more", tries, now: "", gave: false, ...more });
const swap = (more) => ({ id: 1, day: "2027-01-01", mine: [], theirs: [], back: [], ...more });

test("locks: a save comes through whole", () => {
  const [a, b, c] = LEARN.slice(3);
  const save = {
    plays: [play(a, [ending(a, "fell")], { now: way(a).slice(0, 2) }), play(b, [way(b)], { as: "day", day: "2027-01-01" }), play(c, [ending(c, "shut")], { as: "post", gave: true })],
    bench: 12345,
    shelf: [{ n: a, way: way(a) }],
    swaps: [swap({ mine: [a], theirs: [b, c], back: [{ tries: [ending(a, "stuck"), way(a)], gave: false }] }), swap({ id: 2, mine: [a, b], back: [null, null] })],
  };
  assert.deepEqual(sanitizeLocks(JSON.parse(JSON.stringify(save))), save);
  assert.deepEqual(save.plays.map(isDone), [false, true, true]);
});

test("locks: a broken save loses only what's broken", () => {
  const empty = { plays: [], bench: EMPTY_BENCH, shelf: [], swaps: [] };
  for (const raw of [null, undefined, 3, "x", [], { plays: {}, bench: -1, shelf: 4, swaps: "no" }, { plays: [null, 4, {}], shelf: [null, {}], swaps: [null, {}, swap({}), swap({ id: -1, mine: [FULL] }), swap({ day: "x", mine: [FULL] })] }]) assert.deepEqual(sanitizeLocks(raw), empty);
  const clean = (p) => sanitizeLocks({ plays: [p] }).plays[0];
  // Tries stop at the first that couldn't have been made.
  assert.deepEqual(clean(play(FULL, [ending(FULL, "fell"), "99", way(FULL)])).tries, [ending(FULL, "fell")]);
  assert.deepEqual(clean(play(FULL, [way(FULL), ending(FULL, "fell")])).tries, [way(FULL)]);
  // Nothing is under way in a lock that's open, and nobody gave up on one they opened.
  assert.deepEqual(clean(play(FULL, [way(FULL)], { now: "1", gave: true })), play(FULL, [way(FULL)]));
  assert.equal(clean(play(FULL, [], { now: way(FULL) })).now, "");
  assert.equal(clean(play(FULL, [], { gave: true })).gave, false);
  assert.equal(clean(play(FULL, [], { as: "day" })), undefined);
  assert.equal(clean(play(1, [])), undefined, "a lock with one part");
  assert.deepEqual(sanitizeLocks({ shelf: [{ n: FULL, way: ending(FULL, "fell") }, { n: FULL }] }).shelf, []);
  assert.equal(sanitizeLocks({ plays: [play(FULL, [way(FULL)]), play(FULL, [])] }).plays.length, 1);
  assert.equal(cleanTries(lockOf(FULL), Array(MOST + 50).fill(ending(FULL, "fell"))).length, MOST);
});

test("locks: a swap has three locks each way at most, and what came back stays with its lock", () => {
  const ns = SOME.slice(20, 25);
  const went = (n) => ({ tries: [way(n)], gave: false });
  const [kept] = sanitizeLocks({ swaps: [swap({ mine: [ns[0], 1, ns[1]], back: [null, null, went(ns[1])], theirs: [...ns] })] }).swaps;
  assert.deepEqual(kept.mine, [ns[0], ns[1]]);
  assert.deepEqual(kept.back, [null, went(ns[1])]);
  assert.deepEqual(kept.theirs, [ns[2]], "the first three, less any that were mine");
});

test("locks: the first go at a lock is the one that's kept", () => {
  const first = begin(sanitizeLocks(null), FULL, "more");
  const done = withPlay(first, play(FULL, [way(FULL)]));
  assert.equal(begin(done, FULL, "post"), done);
  assert.ok(isOpen(lockOf(FULL), done.plays[0].tries));
});
