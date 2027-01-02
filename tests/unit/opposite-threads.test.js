// Opposite Number: what takes days. SPOILERS from the first line to the last, and nothing in
// the other tests needs it. docs/opposite/spoilers.md says what it's about.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CELLS, DOOR, WIDE, belongsIn, cellAt, dice, homeOf, mirrored } from "../../app/opposite/plan.js";
import { ROOMS } from "../../app/opposite/deck.js";
import { TOWER } from "../../app/opposite/nights.js";
import { BARK, GROWN, LEFT, OPENED, RUN, SEEN, TIN, album, chosen, counting, facing, hersOn, inBark, isAnother, isWished, lastIn, runOf } from "../../app/opposite/threads.js";
import { HEAVY, MARKS, PAPERS, THREADS } from "../../app/opposite/words.js";
import * as story from "../../app/opposite/story.js";
import { buildAt, lightUp, toTheBells, toTheRoof, toTheThird, walk, wholeClimb } from "../../scripts/opposite/climber.mjs";

const json = (v) => JSON.parse(JSON.stringify(v));
const met = (() => { const { life } = toTheRoof(toTheBells(wholeClimb(7 * 7919 + 3).life).life); return json(life); })();
const copy = (life = met) => story.readLife(json(life));
const day = (life) => { story.morning(life); while (life.step.length) story.takeStep(life); return life.day; };
const evening = (number, lit, last = "study") => ({ number, clock: 0.3, lit: [DOOR, ...lit].sort((a, b) => a - b), went: [7], house: { [DOOR]: "hall", 7: last } });
// Somebody who's got as far as the tin, and what's in it.
const opened = (() => { const life = copy(); toTheThird(life, { until: OPENED }); return json(life); })();

// ---------- The pear ----------
test("the pot's only to be lifted by somebody who's been met", () => {
  for (const [late, home, can] of [[3, 2, false], [4, 0, false], [4, 1, true], [4, 2, true], [4, story.OFF, false], [4, story.MET, true]]) {
    const life = copy();
    day(life);
    assert.ok(buildAt(life, homeOf("plants")));
    Object.assign(life, { late, home });
    assert.equal(story.heavyIn(life), can ? "pear" : "", `${late} ${home}`);
    assert.equal(story.markIn(life, "plants") === "plants-pear", can);
  }
});
test("it can't be sent down, and it's back in its place if it isn't put anywhere", () => {
  const life = copy();
  day(life);
  buildAt(life, homeOf("plants"));
  assert.equal(story.lift(life), "pear");
  assert.ok(story.shifted(life, "plants"));
  life.day.rooms[life.day.at].id = "kitchen";
  assert.equal(story.send(life), null);
  assert.equal(life.day.carry, "pear");
  story.evening(life);
  day(life);
  assert.equal(life.deep, 0);
  assert.equal(life.day.carry, "");
  assert.equal(story.shifted(life, "plants"), false);
});
test("left on her table, it's a tree by the morning", () => {
  const life = copy();
  day(life);
  assert.equal(story.leavePear(life), false, "without it");
  buildAt(life, homeOf("plants"));
  story.lift(life);
  assert.equal(story.leavePear(life), true);
  assert.deepEqual([life.deep, life.day.carry, life.wish], [LEFT, "", null]);
  assert.ok(story.shifted(life, "plants"));
  story.evening(life);
  assert.equal(copy(life).deep, LEFT, "not before the morning");
  day(life);
  assert.equal(life.deep, GROWN);
  assert.ok(life.wish.lit.length >= 3);
  assert.equal(story.heavyIn(life), "", "there isn't another");
});

// ---------- The tin ----------
test("the tin's outside a window that no room belongs behind, and can be had from nowhere else", () => {
  assert.equal(belongsIn(TIN), "");
  assert.equal(TIN, cellAt(4, 3));
  const life = copy();
  toTheThird(life, { until: LEFT });
  day(life);
  assert.equal(story.openTin(life), false);
  const wish = json(life.wish);
  assert.ok(buildAt(life, TIN));
  assert.equal(story.canPick(life), false);
  assert.equal(story.openTin(life), true);
  assert.equal(story.openTin(life), false, "once");
  assert.ok(life.papers.includes("tin"));
  assert.deepEqual(life.wish, wish, "it doesn't change its mind");
  // And then there's something to pick, once a day.
  const { light } = life.day;
  assert.equal(story.pick(life), 2);
  assert.equal(life.day.light, light + 2);
  assert.equal(story.pick(life), 0);
  story.evening(life);
  day(life);
  assert.equal(story.canPick(life), false, "not from the hall");
  assert.ok(buildAt(life, TIN));
  assert.equal(story.pick(life), 2);
});

// ---------- The evening ----------
// Somebody's evenings, of every kind, on `n` days.
function evenings(seed, n) {
  const roll = dice(seed, 1, "evenings");
  const last = () => ROOMS[Math.floor(roll() * ROOMS.length)].id;
  return Array.from({ length: n }, (_, i) => { const lit = new Set(); const many = Math.floor(roll() * 9); while (lit.size < many) { const cell = Math.floor(roll() * CELLS); if (cell !== DOOR) lit.add(cell); } return evening(i + 1, [...lit], last()); });
}
test("what's said about it is enough to tell it from every other, and mostly with one of the three missing", () => {
  let short = 0;
  const lives = 300;
  for (let seed = 1; seed <= lives; seed++) {
    const number = 12 + (seed % 70);
    const log = evenings(seed, number - 1);
    log[4] = evening(5, TOWER, "ladder"); // everybody's had this one
    const wish = chosen(log, number);
    const pages = album(log, number);
    const said = [(d) => counting(d.lit).length === wish.lit.length, (d) => lastIn(d) === wish.last, (d) => inBark({ lit: counting(d.lit) }).join() === inBark(wish).join()];
    const fits = (...which) => new Set(pages.filter((d) => which.every((i) => said[i](d))).map((d) => d.lit.join())).size;
    assert.equal(fits(0, 1, 2), 1, `seed ${seed}`);
    assert.ok(wish.lit.length >= 3 && wish.lit.length <= 7);
    assert.ok(pages.some((d) => d.number === wish.number), "it's in the album");
    if (fits(0, 1) > 1 || fits(0, 2) > 1 || fits(1, 2) > 1) short += 1;
  }
  assert.ok(short < lives * 0.25, `${short} of ${lives}`);
});
test("nobody's left without one", () => {
  assert.deepEqual(chosen([], 20), { number: 0, lit: [...TOWER], last: "hall", upto: 18 });
  const only = chosen([evening(3, [6]), evening(4, TOWER, "ladder"), evening(5, [8, 9, 10, 11, 12, 13, 14, 15])], 20);
  assert.deepEqual([only.number, only.lit, only.last], [4, [...TOWER], "ladder"]);
  // The last two haven't got as far as her.
  assert.equal(chosen([evening(3, TOWER, "ladder"), evening(18, [5, 19, 24], "study"), evening(19, [5, 19, 25], "study")], 20).number, 18);
  assert.deepEqual(album([evening(17, []), evening(18, []), evening(19, [])], 20).map((d) => d.number), [17, 18]);
  // The needlework's had its answer already.
  assert.equal(lastIn({ number: 1, went: [], house: {} }), "hall");
});
test("the bark only says what's on the lowest floors", () => {
  assert.deepEqual(inBark({ lit: [5, 19, 20, 44] }), [DOOR, 5, 19].sort((a, b) => a - b));
  assert.ok(inBark({ lit: [19, 20] }).every((cell) => cell < BARK * WIDE));
});

// ---------- Three evenings ----------
const wish = { number: 3, lit: [5, 19, 23], last: "study", upto: 10 };
test("it has to be exactly that, either way round, and the same way each time", () => {
  assert.ok(isWished(wish, [DOOR, 5, 19, 23]));
  assert.ok(isWished(wish, mirrored([DOOR, 5, 19, 23])));
  assert.equal(isWished(wish, [DOOR, 5, 19]), false);
  assert.equal(isWished(wish, [DOOR, 5, 19, 23, 24]), false);
  assert.equal(isWished(null, [5]), false);
  const log = [11, 12, 13, 14].map((n) => evening(n, [5, 19, 23]));
  assert.deepEqual([10, 11, 12, 13, 14].map((n) => runOf(log, wish, n)), [0, 1, 2, 3, 4]);
  assert.equal(runOf([log[0], log[2]], wish, 13), 1, "a day between breaks it");
  assert.equal(runOf([evening(11, mirrored([5, 19, 23])), log[1]], wish, 12), 1, "and so does turning it round");
});
test("another of the ones she's drawn is told from that one, and from anything else", () => {
  const log = [evening(3, [5, 19, 23]), evening(4, [6, 11, 30]), evening(5, [6])];
  assert.ok(isAnother(log, wish, [DOOR, 6, 11, 30]));
  assert.equal(isAnother(log, wish, [DOOR, 5, 19, 23]), false);
  assert.equal(isAnother(log, wish, [DOOR, 6, 12, 30]), false);
  assert.equal(isAnother(log, wish, [DOOR, 6]), false, "one window isn't anything");
});
test("three running, and all three houses have it on at once", () => {
  const life = copy(opened);
  const cards = [];
  for (let i = 1; i <= RUN; i++) {
    day(life);
    cards.push(life.card);
    assert.ok(lightUp(life, life.wish.lit), `evening ${i}`);
    const came = story.evening(life);
    assert.equal(came.run, i);
    assert.equal(came.third, i === RUN);
    assert.equal(story.running(life), i);
    if (i > 1) assert.ok(isWished(life.wish, life.last.shown), "theirs has yours from the day before");
  }
  assert.equal(life.deep, SEEN);
  assert.deepEqual(cards.slice(1), [{ word: "first" }, { word: "again" }]);
  // The third one has what you'd on two days before, as it's seen from here.
  assert.deepEqual(story.furthest(life), mirrored(life.log.at(-3).lit));
  assert.ok(isWished(life.wish, story.furthest(life)));
  assert.deepEqual(hersOn(life.log, life.number), story.furthest(life));
  // Its letter waits until it's been read.
  day(life);
  assert.deepEqual(life.card, { word: "three" });
  story.evening(life);
  day(life);
  assert.deepEqual(life.card, { word: "three" });
  life.papers.push("all-three");
  story.evening(life);
  day(life);
  assert.equal(life.card, null);
});
test("in between, the house is left as it was, lamps and all, and only then", () => {
  const life = copy(opened);
  Object.assign(life, { asked: story.LAST, misses: 6 }); // when there'd be a call about something else
  day(life);
  assert.equal(story.leftOn(life), false);
  assert.ok(lightUp(life, life.wish.lit));
  const was = json(life.day.rooms);
  for (const word of ["first", "again"]) {
    story.evening(life);
    life.misses = 6;
    day(life);
    assert.ok(story.leftOn(life));
    assert.deepEqual([life.card, life.ring], [{ word }, ""]);
    assert.deepEqual(Object.keys(life.day.rooms), Object.keys(was));
    for (const [cell, { id, doors, lit }] of Object.entries(was)) { const now = life.day.rooms[cell]; assert.deepEqual([now.id, now.lit], [id, lit]); assert.ok([...doors].every((way) => now.doors.includes(way))); assert.ok(now.right || now.took, "nothing in it's to be had twice"); }
    assert.deepEqual(json(copy(life)), json(life), "and it's kept like that");
  }
  // With nothing done but to let the evening come.
  assert.equal(story.evening(life).third, true);
  day(life);
  assert.equal(story.leftOn(life), false);
  assert.ok(Object.values(life.day.rooms).filter((r) => r.lit).length <= 1, "the next day's like any other");
});
test("a front that faces this one has its first window on the right", () => {
  assert.deepEqual([0, 2, 4, 10, 13].map(facing), [4, 2, 0, 14, 11]);
  for (let cell = 0; cell < CELLS; cell++) assert.equal(facing(facing(cell)), cell);
});
test("taken off too soon, or the wrong one, there's a card to say so", () => {
  const life = copy(opened);
  day(life);
  lightUp(life, life.wish.lit);
  story.evening(life);
  day(life);
  lightUp(life, []);
  assert.equal(story.evening(life).run, 0);
  day(life);
  assert.deepEqual(life.card, { word: "off" });
  const other = album(life.log, life.wish.upto + 2).map((d) => counting(d.lit)).find((lit) => lit.length > 2 && lit.length < 8 && !isWished(life.wish, lit));
  assert.ok(other, "there's another to try");
  assert.ok(lightUp(life, other));
  story.evening(life);
  day(life);
  assert.deepEqual(life.card, { word: "other" });
  assert.equal(life.deep, OPENED);
});
test("it works as well once she's gone home, when her house has ordinary lights", () => {
  const life = copy(opened);
  life.home = story.MET;
  day(life);
  lightUp(life, life.wish.lit);
  story.evening(life);
  day(life);
  lightUp(life, life.wish.lit);
  story.evening(life);
  assert.ok(isWished(life.wish, life.last.shown));
});
test("with everything turned off there's nothing on over there either", () => {
  const life = copy(opened);
  toTheThird(life);
  assert.equal(life.deep, SEEN);
  assert.ok(story.furthest(life));
  life.home = story.OFF;
  assert.equal(story.furthest(life), null);
});

// ---------- Kept ----------
test("a save from before any of this carries on, and a broken one's put right", () => {
  const old = json(met);
  for (const key of ["deep", "wish", "picked"]) delete old[key];
  const life = story.readLife(old);
  assert.deepEqual([life.deep, life.wish, life.picked], [0, null, 0]);
  assert.equal(toTheThird(life).done, true);
  assert.deepEqual(copy(life), json(life), "and it's the same when it's read back");
  for (const bad of [{ deep: 9 }, { deep: -1 }, { deep: "3" }]) assert.equal(story.readLife({ ...json(life), ...bad }).deep, 0);
  for (const bad of [null, { lit: "all" }, { lit: [99, -1] }, { lit: [DOOR] }]) { const back = story.readLife({ ...json(life), wish: bad }); assert.ok(back.wish.lit.length >= 3, "it has to be one of them"); }
  assert.equal(story.readLife({ ...json(life), wish: { ...life.wish, last: "nowhere" } }).wish.last, "hall");
  const carrying = copy();
  day(carrying);
  buildAt(carrying, homeOf("plants"));
  story.lift(carrying);
  assert.equal(copy(carrying).day.carry, "pear");
  walk(carrying.day, DOOR);
  assert.ok(story.leavePear(copy(carrying)));
  for (const word of ["first", "again", "off", "other", "three"]) assert.deepEqual(copy({ ...json(life), card: { word } }).card, { word });
  assert.equal(copy({ ...json(life), card: { word: "elephant" } }).card, null);
});
test("there's a word for all of it, and it never says how much there is", () => {
  for (const key of ["bark", "tin", "all-three"]) assert.ok(PAPERS[key].title && PAPERS[key].lines.length, key);
  assert.ok(MARKS["plants-pear"] && HEAVY.pear && THREADS.lifted.pear);
  for (const word of ["first", "again", "off", "other", "three"]) assert.ok(THREADS.card[word]);
  for (const n of [3, 4, 5, 6, 7]) assert.match(THREADS.flyleaf(n), /It had (three|four|five|six|seven) on/);
  for (const n of [1, 2, 3]) assert.ok(THREADS.ends[n]);
  const all = JSON.stringify(THREADS) + JSON.stringify([PAPERS.bark, PAPERS.tin, PAPERS["all-three"]]);
  assert.doesNotMatch(all, /secret|puzzle|\d+ of \d+|hint/i);
  assert.doesNotMatch(readFileSync(new URL("../../app/opposite/threads.js", import.meta.url), "utf8"), /Math\.random|Date\b|document|window\./, "it's plain sums");
});
test("it can be done from any house, in a week or so", () => {
  for (const seed of [3, 7922, 39598, 63355]) {
    const { life } = toTheRoof(toTheBells(wholeClimb(seed).life).life);
    const done = toTheThird(life);
    assert.ok(done.done && done.days <= 20, `${seed}: ${done.days} days`);
  }
});
