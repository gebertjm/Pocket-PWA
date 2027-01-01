// Opposite Number: what's under it all. SPOILERS from the first line to the last, and nothing
// in the other tests needs it. docs/opposite/spoilers.md says what it's about.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ROOM, ROOMS } from "../../app/opposite/deck.js";
import { CELLS, DOOR, WENT, floorOf, goThrough, homeOf, litWindows, newDay, offerAt, openWall, setLamp } from "../../app/opposite/plan.js";
import { BOARD, PLATE, ROUND, bigness, goUnder, noteIn, pull, readSampler, samplerIn } from "../../app/opposite/bells.js";
import { EMBLEMS, SAMPLERS } from "../../app/opposite/emblems.js";
import { BELOW, BREAKFAST, KEEPER, MARKS, PAPERS, PEAL, PLATES, PULLED } from "../../app/opposite/words.js";
import * as story from "../../app/opposite/story.js";
import { toTheBells, toTheEnd, walk, wholeClimb } from "../../scripts/opposite/climber.mjs";

// A day of the climb with `rooms` at home, and somebody standing in the hall with a pencil.
function at(rooms, more = {}) {
  const life = story.fresh(11);
  Object.assign(life, { asked: 6, nights: 9, number: 9, things: ["pencil"], right: Object.fromEntries(rooms.map((id) => [id, "LR"])), ...more });
  story.morning(life);
  return life;
}
// What somebody in that room hears, wherever it is: 0 for nothing at all.
function rings(life, id) { life.day.at = homeOf(id); return pull(life).rang; }

test("every room's plate has a thing of its own, drawn and named, that isn't what the room is", () => {
  assert.deepEqual(Object.keys(PLATE).sort(), ROOMS.map(({ id }) => id).sort());
  const things = Object.values(PLATE);
  assert.equal(new Set(things).size, ROOMS.length);
  assert.deepEqual([...things].sort(), Object.keys(EMBLEMS).sort());
  assert.deepEqual(Object.keys(PLATES).sort(), Object.keys(EMBLEMS).sort());
  for (const [id, thing] of Object.entries(PLATE)) assert.ok(!ROOM[id].name.toLowerCase().includes(thing), `${id} says ${thing}`);
});

test("the board is the house: every bell where its room belongs, and nine of them polished, one to a floor", () => {
  assert.equal(BOARD.length, 31);
  for (const { id, cell } of BOARD) assert.equal(cell, homeOf(id));
  assert.deepEqual(BOARD.filter((v) => v.polished).map((v) => v.id).sort(), [...ROUND].sort());
  assert.deepEqual(ROUND.map((id) => floorOf(homeOf(id))).sort(), [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  // No two polished ones are the same size, and they go down in the order they're rung in.
  const sizes = ROUND.map(bigness);
  for (let i = 1; i < sizes.length; i++) assert.ok(sizes[i - 1] - sizes[i] > 0.05);
  assert.equal(new Set(BOARD.filter((v) => !v.polished).map((v) => bigness(v.id))).size, 1);
});

test("the order can be had three ways, and they all say the same", () => {
  const order = ROUND.map((id) => PLATE[id]);
  // The needlework, by its crosses, in pictures and in the rhyme.
  assert.deepEqual(SAMPLERS.flatMap((s) => s.things), order);
  const rhyme = [1, 2, 3].flatMap((i) => PAPERS[`sampler-${i}`].lines.slice(0, 2)).join(" ").toLowerCase();
  const places = order.map((thing) => rhyme.search(new RegExp(`\\b${thing}\\b`)));
  assert.ok(places.every((v, i) => v >= 0 && (!i || v > places[i - 1])), String(places));
  for (const [i, word] of ["one cross", "two crosses", "three crosses"].entries()) assert.ok(PAPERS[`sampler-${i + 1}`].title.includes(word));
  // The bells, by their size.
  assert.deepEqual(BOARD.filter((v) => v.polished).sort((a, b) => bigness(b.id) - bigness(a.id)).map((v) => v.plate), order);
  // And by ringing them, since each that's right says how many have been.
  const life = at(ROUND.slice(1));
  assert.deepEqual(ROUND.map((id) => rings(life, id)), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  // The pencil by one of them gives the first three.
  const note = MARKS["store-pull"].toLowerCase();
  assert.deepEqual(order.slice(0, 3).map((v) => note.indexOf(v)).sort((a, b) => a - b), order.slice(0, 3).map((v) => note.indexOf(v)));
});

test("what's worked along the top of the three of them makes one front", () => {
  const rows = SAMPLERS.flatMap((s) => s.band);
  assert.equal(rows.length, 9);
  assert.deepEqual(rows, [".###.", "#...#", "#####", "#...#", "#.#.#", "#.#.#", "#...#", "#####", ".###."]);
});

test("a pull does nothing until its room's home, and the front hall's always is", () => {
  const first = story.fresh(3);
  story.morning(first);
  assert.deepEqual(pull(first), { plate: "sun", rang: 1, opened: false, hushed: false });
  assert.deepEqual(first.plates, [], "it isn't marked down without a pencil");
  const life = at(["kitchen"]);
  assert.equal(rings(life, "kitchen"), 1);
  life.day.rooms[1] = { id: "study", doors: "LR", lit: false, took: false, right: false };
  life.day.at = 1;
  assert.deepEqual(pull(life), { plate: "star", rang: 0, opened: false });
  assert.deepEqual(life.day.swung, ["kitchen"], "and nothing swings for it, or stops");
  assert.deepEqual(life.plates, ["kitchen", "study"]);
  // It says so in words, either way.
  assert.match(PULLED({ plate: "star", rang: 0 }, 0), /nothing on the end of the wire/);
  assert.match(PULLED({ plate: "sun", rang: 1 }, 0), /under your feet a bell rings, once\./);
  assert.match(PULLED({ plate: "drum", rang: 1, hushed: true }, 2), /a bell rings, once, and the others go quiet\./);
  assert.match(PULLED({ plate: "moon", rang: 9, opened: true }, 4), /rings nine times\. Then all of them/);
});

test("a wrong one begins it again, the same one twice doesn't, and it goes back overnight", () => {
  const life = at([...ROUND.slice(1), "kitchen"]);
  assert.deepEqual(["hall", "bedroom", "bedroom", "store"].map((id) => rings(life, id)), [1, 2, 2, 3]);
  assert.deepEqual(life.day.swung, ["hall", "bedroom", "store"]);
  life.day.at = homeOf("kitchen");
  assert.deepEqual(pull(life), { plate: PLATE.kitchen, rang: 1, opened: false, hushed: true });
  assert.deepEqual([life.day.rung, life.day.swung], [0, ["kitchen"]], "and the rest have stopped swinging");
  life.day.at = homeOf("gallery");
  assert.deepEqual(pull(life), { plate: "boot", rang: 1, opened: false, hushed: false }, "what would have been next isn't any more");
  assert.deepEqual(life.day.swung, ["gallery"]);
  assert.deepEqual(["hall", "bedroom", "hall", "bedroom"].map((id) => rings(life, id)), [1, 2, 1, 2], "the first one's always a beginning");
  // One that's slack is neither here nor there.
  life.day.rooms[1] = { id: "study", doors: "LR", lit: false, took: false, right: false };
  life.day.at = 1;
  pull(life);
  assert.equal(rings(life, "store"), 3);
  story.evening(life);
  story.morning(life);
  assert.equal(life.day.rung, 0);
  assert.deepEqual(life.day.swung, []);
  assert.equal(rings(life, "gallery"), 1);
});

test("nine in order open the door for good, and somebody leaves breakfast from the next morning", () => {
  const life = at(ROUND.slice(1));
  assert.equal(goUnder(life), false, "it isn't open yet");
  const came = ROUND.map((id) => { life.day.at = homeOf(id); return pull(life).opened; });
  assert.deepEqual(came, [false, false, false, false, false, false, false, false, true]);
  assert.equal(life.under, 1);
  story.evening(life);
  story.morning(life);
  assert.equal(life.day.plate, false, "there's nobody to have left it, until you've been in");
  for (const id of ROUND) { life.day.at = homeOf(id); assert.equal(pull(life).opened, false, "it only opens once"); }
  assert.ok(goUnder(life));
  assert.equal(life.day.plate, false);
  for (const _ of [1, 2]) {
    story.evening(life);
    story.morning(life);
    const { light } = life.day;
    life.day.at = homeOf("store");
    assert.equal(story.eat(life), 0, "it's in the hall");
    life.day.at = DOOR;
    assert.equal(story.eat(life), story.BREAKFAST);
    assert.equal(story.eat(life), 0);
    assert.equal(life.day.light, light + story.BREAKFAST);
    assert.equal(life.under, 3, "and she's written it down");
    assert.ok(goUnder(life));
    assert.equal(life.under, 3);
  }
});

test("none of it has anything to do with the evenings", () => {
  const plain = wholeClimb(104729).life;
  const rung = wholeClimb(104729).life;
  for (const life of [plain, rung]) story.morning(life);
  for (const id of ROUND) { rung.day.at = homeOf(id); if (rung.day.rooms[rung.day.at]) pull(rung); }
  rung.day.at = DOOR;
  goUnder(rung);
  assert.equal(story.asking(rung)?.id, story.asking(plain)?.id);
  assert.deepEqual(litWindows(rung.day), litWindows(plain.day));
  assert.ok(toTheEnd(rung).done);
  assert.ok(toTheEnd(plain).done);
  assert.equal(plain.under, 0, "and it can all be finished without it");
});

test("it can be done, by the rules, soon after the first ending", () => {
  for (let i = 0; i < 15; i++) {
    const { life } = wholeClimb(i * 7919 + 3);
    const { done, days } = toTheBells(life, { most: 30 });
    assert.ok(done && days <= 10, `house ${i}: ${days} days`);
  }
});

test("everything there is to read and see about it has its words", () => {
  for (const id of ["nursery", "sewing", "school"]) {
    const life = at([]);
    assert.ok(PAPERS[samplerIn(id)]);
    readSampler(life, id);
    assert.ok(life.papers.includes(samplerIn(id)));
  }
  assert.equal(samplerIn("kitchen"), "");
  // The first of them is in a room that's there from the first day.
  assert.ok(!ROOM.nursery.late);
  for (const id of ["laundry", "store"]) {
    assert.ok(MARKS[noteIn(at([]), id)]);
    assert.equal(noteIn(story.fresh(1), id), "", "nobody's given you a pencil yet");
    assert.equal(noteIn(at([], { marks: [`${id}-pull`] }), id), "");
    assert.ok(!ROOM[id].late);
  }
  for (const words of [PAPERS.orme.title, ...PAPERS.orme.lines, ...PEAL.lines, PEAL.swinging(["sun"]), PEAL.swinging(["sun", "cat"]), KEEPER.shut, ...KEEPER.since, BELOW, KEEPER.inside, KEEPER.cups, KEEPER.hooks, KEEPER.calendar(true), KEEPER.calendar(false), KEEPER.fire, ...BREAKFAST]) assert.ok(words && !/undefined/.test(words));
  // Nothing that's said gives away anything that somebody who's only just got here mightn't know.
  for (const line of PAPERS.orme.lines) assert.doesNotMatch(line, /Ines|Varga|thirty|year/i);
});

// ---------- The record ----------
test("every day's kept: what was lit, when the evening came, and everywhere you went, in order", () => {
  const life = story.fresh(5);
  story.morning(life);
  const { day } = life;
  const went = [DOOR];
  const go = (way) => { const i = offerAt(day, day.at, way).rooms.findIndex((r) => ROOM[r.id].cost <= day.fuses); went.push(goThrough(day, way, i).cell); };
  go("L");
  setLamp(day, true);
  walk(day, DOOR);
  went.push(DOOR);
  go("R");
  walk(day, DOOR);
  went.push(DOOR);
  story.evening(life);
  assert.equal(life.log.length, 1);
  const [one] = life.log;
  assert.deepEqual([one.number, one.lit, one.went], [1, [1, DOOR], went]);
  assert.ok(one.clock > 0 && one.clock < 1);
  assert.deepEqual(one.house, { 1: day.rooms[1].id, 2: "hall", 3: day.rooms[3].id });
  // Winding the clock and throwing the switch end a day as well.
  const { life: whole } = wholeClimb(3);
  assert.equal(whole.home, 1);
  assert.equal(whole.log.at(-1).number, whole.number);
  toTheEnd(whole);
  assert.equal(whole.home, story.MET);
  assert.equal(whole.log.at(-1).number, whole.number);
  const numbers = whole.log.map((d) => d.number);
  assert.deepEqual(numbers, Array.from({ length: numbers.length }, (_, i) => numbers[0] + i), "with no day missed or kept twice");
  assert.deepEqual(story.readLife(JSON.parse(JSON.stringify(whole))), whole);
});

test("the record stops growing, and a day's wandering does too", () => {
  const life = story.fresh(5);
  life.log = Array.from({ length: story.LOGGED }, (_, i) => ({ number: i + 1, clock: 0, lit: [2], went: [2], house: { 2: "hall" } }));
  life.number = story.LOGGED;
  life.nights = story.LOGGED;
  story.morning(life);
  story.evening(life);
  assert.equal(life.log.length, story.LOGGED);
  assert.deepEqual([life.log[0].number, life.log.at(-1).number], [2, story.LOGGED + 1]);
  const day = newDay(5, 1);
  goThrough(day, "L", offerAt(day, DOOR, "L").rooms.findIndex((r) => !ROOM[r.id].cost));
  day.light = 1e9;
  for (let i = 0; i < 400; i++) walk(day, i % 2 ? 1 : DOOR);
  assert.equal(day.went.length, WENT);
  // A whole long life of it is a small part of what a phone will keep.
  const long = { number: 999, clock: 0.123, lit: Array.from({ length: 20 }, (_, i) => i), went: Array(60).fill(40), house: Object.fromEntries(Array.from({ length: CELLS }, (_, i) => [i, "backstairs"])) };
  assert.ok(JSON.stringify(Array(story.LOGGED).fill(long)).length < 300_000);
});

test("a save from before any of it goes on, in the middle of a day and between two", () => {
  for (const time of ["day", "night"]) {
    const { life } = wholeClimb(104729);
    story.morning(life);
    openWall(life.day, "L");
    if (time === "night") story.evening(life);
    const old = JSON.parse(JSON.stringify(life));
    for (const key of ["plates", "under", "log"]) delete old[key];
    for (const key of ["went", "rung", "swung", "plate"]) delete old.day[key];
    const back = story.readLife(old);
    assert.deepEqual({ ...back, log: [], day: null }, { ...life, log: [], day: null });
    assert.deepEqual([back.log, back.under, back.plates], [[], 0, []]);
    assert.deepEqual([back.day.went, back.day.rung, back.day.swung, back.day.plate], [[back.day.at], 0, [], false]);
    assert.equal(back.time, time);
    if (time === "day") story.evening(back);
    assert.equal(toTheBells(back, { most: 30 }).done, true);
  }
});

test("a record or a round that's been spoiled is mended", () => {
  const life = at(ROUND.slice(1));
  for (const id of ROUND.slice(0, 3)) rings(life, id);
  Object.assign(life, { under: 2, log: [{ number: 8, clock: 0.5, lit: [2, 7], went: [2, 7, 2], house: { 2: "hall", 7: "corridor" } }] });
  const good = JSON.parse(JSON.stringify(life));
  assert.deepEqual(story.readLife(good), life);
  const days = [{ ...good.log[0], lit: [2, "x", 99] }, { ...good.log[0], went: "all over" }, { ...good.log[0], house: { 2: "hall", 90: "hall", 3: "nowhere" } }, { ...good.log[0], clock: null }];
  for (const log of [days, [null, 4, "x", {}, { number: -3 }], "x", { a: 1 }, null]) {
    const back = story.readLife({ ...good, log });
    for (const d of back.log) { assert.ok(d.number > 0 && Number.isFinite(d.clock)); for (const cell of [...d.lit, ...d.went, ...Object.keys(d.house).map(Number)]) assert.ok(cell >= 0 && cell < CELLS); for (const id of Object.values(d.house)) assert.ok(ROOM[id]); }
    assert.equal(back.log.length, log === days ? 4 : 0);
    story.evening(back);
  }
  for (const [key, v] of [["under", 9], ["under", "x"], ["plates", ["nowhere", 3]]]) assert.deepEqual(story.readLife({ ...good, [key]: v })[key], key === "under" ? 0 : []);
  for (const [key, v, want] of [["rung", 44, 0], ["swung", ["nowhere"], []], ["plate", "yes", false], ["went", [2, 999, 7], [2, 7]]]) assert.deepEqual(story.readLife({ ...good, day: { ...good.day, [key]: v } }).day[key], want, key);
});
