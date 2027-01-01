// Opposite Number: staying up. SPOILERS from the first line to the last, and nothing in the
// other tests needs it. docs/opposite/spoilers.md says what it's about.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ROOM } from "../../app/opposite/deck.js";
import { CELLS, DOOR, TALL, belongsIn, beside, cellAt, colOf, floorOf, goThrough, homeOf, mirrored, offerAt, setLamp, wayOut } from "../../app/opposite/plan.js";
import { PLATE } from "../../app/opposite/bells.js";
import { SAMPLERS } from "../../app/opposite/emblems.js";
import { CALLS, DUE, HATCH, LONG, PAUSE, TOWER, canKeep, downstairs, finished, hers, hourAt, howFar, isSewn, litBy, madeHere, move, movesTo, newNight, onRoof, sitsOut, swinging, waysBy, whereabouts } from "../../app/opposite/nights.js";
import { BELOWNIGHT, HATCH as OVERHEAD, KEEPER, MARKS, NIGHTS, PAINTED, PAPERS, PLATES, ROOF } from "../../app/opposite/words.js";
import { clockText } from "../../app/opposite/reckon.js";
import * as story from "../../app/opposite/story.js";
import { keepRound, paint, toTheBells, toTheEnd, toTheRoof, upAtNight, wholeClimb } from "../../scripts/opposite/climber.mjs";

const json = (v) => JSON.parse(JSON.stringify(v));
// Everything built and everything home, with a door on every side.
const whole = (lit = []) => Object.fromEntries(Array.from({ length: CELLS }, (_, cell) => [cell, { id: cell === DOOR ? "hall" : belongsIn(cell) || "corridor", doors: "LRU", lit: lit.includes(cell), right: cell === DOOR || Boolean(belongsIn(cell)) }]));
// Somebody who's been in her room, a day later, on the evening of it.
function lent(seed = 3) {
  const { life } = toTheBells(wholeClimb(seed).life);
  story.morning(life);
  while (life.step.length) story.takeStep(life);
  story.borrowLamp(life);
  story.evening(life);
  return life;
}
const goTo = (night, cell) => { for (const to of movesTo(night).way(cell)) assert.ok(move(night, to)); };
const waitFor = (night, beat) => { let came = null; while (night.beat < beat) came = move(night); return came; };

// ---------- The lamp ----------
test("the lamp can be had once its owner's written that it can, and not before", () => {
  const { life } = toTheBells(wholeClimb(3).life);
  assert.equal(life.under, 2);
  assert.equal(story.borrowLamp(life), false, "on the day it's found");
  assert.equal(story.canStayUp(life), false);
  story.morning(life);
  assert.equal(story.borrowLamp(life), true);
  assert.equal(story.borrowLamp(life), false, "once is enough");
  assert.equal(life.late, 1);
  assert.equal(story.stayUp(life), null, "there's an evening first");
  story.evening(life);
  assert.ok(story.stayUp(life));
  assert.equal(life.time, "late");
  // There's no going on from the night it's all turned off but to the morning after it.
  Object.assign(life, { time: "night", home: story.OFF });
  assert.equal(story.canStayUp(life), false);
  life.home = story.MET;
  assert.equal(story.canStayUp(life), true);
});

// ---------- The house ----------
test("the house at night is the one from the day before: its rooms, its doors and its lamps", () => {
  const life = lent();
  story.morning(life);
  const { day } = life;
  // Something that isn't there today and something that's lit, and then a night's sleep.
  const open = [DOOR, ...Object.keys(day.rooms).map(Number)].flatMap((cell) => ["L", "R", "U"].map((way) => [cell, way, wayOut(day, cell, way)])).find(([cell, way, out]) => out && !out.built && !offerAt(day, cell, way).locked);
  day.at = open[0];
  const went = goThrough(day, open[1], [0, 1, 2].find((i) => ROOM[offerAt(day, open[0], open[1]).rooms[i].id].cost <= day.fuses));
  setLamp(day, true);
  const then = json(day.rooms);
  story.evening(life);
  assert.notDeepEqual(story.stayUp(json(life)).rooms[went.cell], then[went.cell], "not tonight");
  story.morning(life);
  for (const cell of Object.keys(life.day.rooms)) if (Number(cell) !== DOOR) life.day.rooms[cell].lit = false;
  story.evening(life);
  const night = story.stayUp(life);
  assert.deepEqual(Object.keys(night.rooms), Object.keys(then));
  for (const [cell, r] of Object.entries(then)) assert.deepEqual(night.rooms[cell], { id: r.id, doors: r.doors, lit: r.lit, right: Boolean(r.right) });
  assert.ok(litBy(night).includes(went.cell));
  // And walking about in it changes nothing in the day, or in tomorrow.
  const before = json([life.day, life.left, life.right, life.log]);
  while (night.beat < LONG) move(night, waysBy(night)[night.beat % waysBy(night).length]?.to ?? night.at);
  assert.deepEqual(json([life.day, life.left, life.right, life.log]), before);
});

test("the ways about it are the ones with a room behind them, and go both ways", () => {
  const rooms = { ...whole(), 3: { id: "study", doors: "R", lit: false, right: false } };
  delete rooms[1];
  const night = newNight(rooms);
  assert.deepEqual(waysBy(night).map(({ way }) => way), ["U"], "nothing on the left, and no door on the right of the hall's other side");
  assert.equal(move(night, 1), null);
  assert.equal(move(night, 3), null);
  assert.equal(move(night, 30), null);
  assert.equal(night.beat, 0, "and trying costs nothing");
  const all = newNight(whole());
  for (let cell = 0; cell < CELLS; cell++) for (const { way, to } of waysBy(all, cell)) { assert.equal(beside(cell, way), to); assert.ok(waysBy(all, to).some((back) => back.to === cell)); }
  const { far, way } = movesTo(all);
  assert.equal(far.size, CELLS);
  for (let cell = 0; cell < CELLS; cell++) { assert.equal(way(cell).length, far.get(cell)); assert.equal(far.get(cell), Math.abs(colOf(cell) - colOf(DOOR)) + floorOf(cell)); }
  assert.equal(movesTo(newNight(rooms)).way(1), null);
});

// ---------- Her round ----------
test("she goes the same way every night, a room at a time, and is where she's seen to be", () => {
  let was = whereabouts(0);
  assert.equal(was, DOOR);
  for (let beat = 1; beat <= DUE.at(-1) + PAUSE; beat++) { const now = whereabouts(beat); assert.ok(now === was || ["L", "R", "U", "D"].some((way) => beside(was, way) === now), `at ${beat}`); was = now; }
  assert.equal(whereabouts(DUE.at(-1) + PAUSE + 1), -1);
  assert.deepEqual(DUE.map((beat) => clockText(hourAt(beat))), ["9:50", "11:00", "11:40", "12:40", "1:40", "2:50", "3:50"]);
  assert.deepEqual(DUE.map(whereabouts), CALLS.map(homeOf));
  assert.equal(clockText(hourAt(LONG)), "6:00");
  assert.ok(DUE.at(-1) < LONG - 6, "with time to go on up after it");
  // The letters, and what the last of them is under.
  assert.equal(CALLS.map((id) => PLATE[id][0]).join(""), "uphatch");
  assert.equal(beside(homeOf(CALLS.at(-1)), "U"), HATCH);
});

test("each can be got to from the one before, in a house that's all there, with a little to spare", () => {
  const night = newNight(whole());
  assert.ok(canKeep(night));
  for (const [i, id] of CALLS.entries()) { const far = movesTo(night, i ? homeOf(CALLS[i - 1]) : DOOR).far.get(homeOf(id)); assert.equal(DUE[i] - (i ? DUE[i - 1] : 0) - far, PAUSE); }
  // Not one of them can be left out of its place.
  for (const id of CALLS) { const rooms = whole(); delete rooms[homeOf(id)]; assert.ok(!canKeep(newNight(rooms)), id); rooms[homeOf(id)] = { id: "corridor", doors: "LRU", lit: false, right: false }; assert.ok(!canKeep(newNight(rooms))); }
});

test("being there when she comes in is what counts: early will do, and late won't", () => {
  const night = newNight(whole());
  const first = homeOf(CALLS[0]);
  goTo(night, first);
  assert.ok(night.beat < DUE[0]);
  const came = waitFor(night, DUE[0]);
  assert.deepEqual([came.rang, came.company, came.all], [0, true, false]);
  assert.deepEqual(night.kept, [0]);
  // A move behind her.
  const late = newNight(whole());
  waitFor(late, DUE[0] - 1);
  goTo(late, beside(first, "D"));
  const far = move(late, first);
  assert.ok(late.beat > DUE[0] && late.beat <= DUE[0] + PAUSE + 1);
  assert.deepEqual([far.company, far.late, late.kept], [false, 0, []]);
  waitFor(late, DUE[0] + PAUSE + 2);
  assert.equal(move(late).late, -1, "it's only just missed for so long");
  // And a room that's only built there isn't the one she looks in at.
  const other = newNight({ ...whole(), [first]: { id: CALLS[0], doors: "LRU", lit: false, right: false } });
  goTo(other, first);
  assert.equal(waitFor(other, DUE[0]).company, false);
});

test("what's heard of her from the next room is on the side she's on", () => {
  const night = newNight(whole());
  const stairs = homeOf(CALLS[1]);
  const before = DUE[1];
  // In the room under it, as she comes in overhead.
  goTo(night, stairs - 5);
  assert.equal(waitFor(night, before).near, "U");
  const over = newNight(whole());
  goTo(over, stairs + 5);
  assert.equal(waitFor(over, before).near, "D");
  for (const [side, back] of [["L", "R"], ["R", "L"]]) { const by = newNight(whole()); goTo(by, beside(stairs, back)); assert.equal(waitFor(by, before).near, side); }
  // Somewhere that she only goes through.
  const beat = Array.from({ length: LONG }, (_, i) => i).find((i) => i > DUE[1] && !CALLS.map(homeOf).includes(whereabouts(i)));
  const through = newNight(whole());
  goTo(through, whereabouts(beat));
  assert.equal(waitFor(through, beat).near, "here");
  const nowhere = newNight(whole());
  goTo(nowhere, 40);
  assert.equal(waitFor(nowhere, before).near, "");
});

test("from the cellar there's only the bells, and it takes as long to get down there as anywhere", () => {
  const night = newNight(whole());
  assert.equal(downstairs(night, false), null, "up from where?");
  downstairs(night);
  assert.deepEqual([night.beat, night.down], [1, true]);
  assert.equal(move(night, 1), null, "there's no way but up");
  for (const [i, due] of DUE.entries()) {
    const came = waitFor(night, due);
    assert.deepEqual([came.rang, came.company, came.near, came.late], [i, false, "", -1]);
    assert.equal(swinging(night), CALLS[i]);
  }
  assert.ok(finished(night));
  waitFor(night, DUE.at(-1) + PAUSE + 1);
  assert.equal(swinging(night), "");
  downstairs(night, false);
  assert.equal(night.down, false);
  move(night, 1);
  assert.equal(downstairs(night), null, "only from the hall");
  assert.equal(waitFor(night, LONG).over, true);
});

test("all seven in one night draws the bolt, and six of them don't", () => {
  const ready = () => Object.assign(lent(), { left: whole() });
  const life = ready();
  story.stayUp(life);
  assert.equal(keepRound(life), true);
  assert.deepEqual([life.late, life.night.kept], [2, [0, 1, 2, 3, 4, 5, 6]]);
  const missed = ready();
  const night = story.stayUp(missed);
  waitFor(night, DUE[0]);
  let last = null;
  for (const [i, id] of CALLS.entries()) if (i) { goTo(night, homeOf(id)); last = waitFor(night, DUE[i]) ?? last; }
  assert.equal(night.kept.length, 6);
  assert.equal(last.all, false);
  // And tomorrow night begins again from nothing.
  story.morning(missed);
  assert.equal(missed.night, null);
  story.evening(missed);
  assert.deepEqual(story.stayUp(missed).kept, []);
});

// What only the hall and two rooms made, with the rest of the house as it's built.
const sparse = (extra = {}) => ({ [DOOR]: { id: "hall", doors: "LRU", lit: true, right: true }, ...extra });
test("a room that's been walked through at night is there on later nights, unless yesterday put another there", () => {
  const life = lent();
  life.left = sparse({ 1: { id: "corridor", doors: "LR", lit: true, right: false }, 0: { id: "landing", doors: "RU", lit: false, right: false }, 3: { id: "corridor", doors: "LR", lit: false, right: false } });
  story.stayUp(life);
  assert.equal(madeHere(life, 1), false);
  goTo(life.night, 0);
  story.morning(life);
  assert.deepEqual(life.made, { 0: { id: "landing", doors: "RU" }, 1: { id: "corridor", doors: "LR" } }); // and not the one that wasn't gone into
  assert.deepEqual(story.readLife(json(life)), life);
  // The next night nothing was built there, or the same with another door, or something else.
  story.evening(life);
  life.left = sparse();
  let night = story.stayUp(life);
  assert.deepEqual([night.rooms[1], night.rooms[3], madeHere(life, 1)], [{ id: "corridor", doors: "LR", lit: false, right: false }, undefined, true]);
  goTo(night, 0);
  story.morning(life);
  story.evening(life);
  life.left = sparse({ 1: { id: "corridor", doors: "LU", lit: true, right: false }, 0: { id: "store", doors: "L", lit: false, right: false } });
  night = story.stayUp(life);
  assert.deepEqual([night.rooms[1], night.rooms[0].id, madeHere(life, 1), madeHere(life, 0)], [{ id: "corridor", doors: "LRU", lit: true, right: false }, "store", false, false]);
  // And it doesn't put a lamp on anywhere, which the roof goes by.
  assert.deepEqual(litBy(night), [1, DOOR]);
  // None of it's there by day.
  story.morning(life);
  assert.equal(life.day.rooms[0]?.id === "landing" && !life.right.landing, false);
});
test("whatever's wrong with what was left made up in a save, the rest of it's read", () => {
  const life = lent();
  for (const made of [null, 4, "x", [1], { 99: { id: "corridor", doors: "LR" } }, { 3: { id: "nowhere", doors: "L" } }, { 3: null }, { 3: { id: "corridor" } }]) assert.deepEqual(story.readLife({ ...json(life), made }).made, {});
  for (const card of [null, 4, "x", { to: "nowhere" }, { all: 1 }]) assert.equal(story.readLife({ ...json(life), card }).card, null);
  for (const card of [{ all: true }, { to: "larder" }, { missed: "stairs" }]) assert.deepEqual(story.readLife({ ...json(life), card }).card, card);
});
test("the morning after company there's word of how far it went, until it's gone all the way", () => {
  assert.deepEqual([[], [0], [0, 1, 2], [0, 2], [3], [0, 1, 2, 3, 4, 5, 6]].map(howFar), [null, { to: "larder" }, { to: "sewing" }, { missed: "stairs" }, { missed: "larder" }, { all: true }]);
  const the = (id) => ROOM[id].name.replace(/^(An?|The) /, "the ");
  assert.match(KEEPER.card({ to: "sewing" }, the), /as far as the sewing room\. I finished by myself/);
  assert.match(KEEPER.card({ missed: "stairs" }, the), /weren’t in the stair hall/);
  assert.match(KEEPER.card({ all: true }, the), /all the way round\. I’ve drawn the bolt/);
  const life = Object.assign(lent(), { left: whole() });
  story.stayUp(life);
  goTo(life.night, homeOf(CALLS[0]));
  waitFor(life.night, DUE[0]);
  story.morning(life);
  assert.deepEqual(life.card, { to: "larder" });
  assert.equal(life.day.plate, true); // it comes with the breakfast
  // A night asleep, and there's nothing to say.
  story.evening(life);
  story.morning(life);
  assert.equal(life.card, null);
  story.evening(life);
  life.left = whole();
  story.stayUp(life);
  assert.ok(keepRound(life));
  story.morning(life);
  assert.deepEqual(life.card, { all: true });
  story.evening(life);
  life.left = whole();
  story.stayUp(life);
  goTo(life.night, homeOf(CALLS[0]));
  waitFor(life.night, DUE[0]);
  assert.equal(life.night.kept.length, 1);
  story.morning(life);
  assert.equal(life.card, null);
});

test("the front the needlework makes is known for what it is, here or over there, and thanked for", () => {
  const rows = SAMPLERS.flatMap(({ band }) => band);
  const lit = rows.flatMap((row, i) => [...row].flatMap((v, col) => (v === "1" || v === "#" || v === 1 ? [cellAt(col, TALL - 1 - i)] : [])));
  assert.equal(rows.length, TALL);
  assert.equal(lit.length, 28);
  assert.ok(lit.includes(DOOR) && isSewn(lit) && isSewn(mirrored(lit)));
  assert.ok(!isSewn(lit.slice(1)) && !isSewn([...lit, cellAt(1, 1) === lit[0] ? 0 : cellAt(1, 2)]) && !isSewn([]));
  const life = lent();
  life.last.lit = lit;
  story.morning(life);
  assert.deepEqual(life.card, { lamp: true });
  assert.deepEqual(story.readLife(json(life)).card, { lamp: true });
  assert.match(KEEPER.card(life.card), /the lamp I sewed/);
  story.evening(life);
  story.morning(life);
  assert.equal(life.card, null);
  // Nobody who hasn't been in her room hears from her.
  const other = wholeClimb(3).life;
  other.last.lit = lit;
  story.morning(other);
  assert.equal(other.card, null);
});

// ---------- The roof ----------
test("the four windows are the painting's, either way round, and nothing else lit but the hall", () => {
  assert.deepEqual(TOWER.map((cell) => [floorOf(cell), colOf(cell) + 1]), [[1, 3], [3, 2], [5, 1], [8, 5]]);
  // paint.js's picture, whose rows go down from the top: every eleventh window from the fifth.
  const painted = [];
  for (let j = 0; j < TALL; j++) for (let i = 0; i < 5; i++) if ((j * 5 + i) % 11 === 4) painted.push(cellAt(i, TALL - 1 - j));
  assert.deepEqual(painted.sort((a, b) => a - b), [...TOWER]);
  for (const lit of [TOWER, mirrored(TOWER)]) { assert.ok(sitsOut(newNight(whole(lit)))); assert.ok(sitsOut(newNight(whole([...lit, DOOR])))); assert.ok(!sitsOut(newNight(whole([...lit, 30])))); assert.ok(!sitsOut(newNight(whole(lit.slice(1))))); }
  assert.ok(!sitsOut(newNight(whole())));
});

test("she's on the roof once she's been round, or all night if you know the way up", () => {
  const begin = (late) => { const life = Object.assign(lent(), { left: whole(TOWER) }); life.late = late; story.stayUp(life); return life; };
  const first = begin(1);
  assert.equal(first.night.out, false);
  assert.equal(onRoof(first.night), false);
  assert.ok(keepRound(first));
  assert.equal(upAtNight(first), true, "both in one night, for anybody who'd worked that out");
  assert.equal(first.late, 4);
  const later = begin(2);
  assert.equal(later.night.out, true);
  assert.ok(onRoof(later.night) && finished(later.night));
  assert.equal(hers(later.night), -1, "and nowhere else");
  downstairs(later.night);
  for (let i = 0; i < 50; i++) { const came = move(later.night); assert.deepEqual([came.rang, came.near, swinging(later.night)], [-1, "", ""]); }
  // On any other night there's nobody.
  const plain = Object.assign(lent(), { left: whole([7]), late: 2 });
  story.stayUp(plain);
  assert.equal(upAtNight(plain), false);
  assert.deepEqual([plain.late, plain.papers.includes("roof"), plain.things.includes("passkey")], [3, true, false]);
  // Without the bolt off there's no getting out at all.
  const shut = Object.assign(lent(), { left: whole(TOWER) });
  story.stayUp(shut);
  assert.equal(upAtNight(shut), null);
});

test("with her keys there isn't a locked door in the house again", () => {
  const life = lent();
  Object.assign(life, { left: whole(TOWER), late: 2 });
  story.stayUp(life);
  assert.equal(upAtNight(life), true);
  assert.ok(life.things.includes("passkey") && life.papers.includes("roof-letter"));
  assert.equal(story.goUp(life, true), false, "and it's only the first time once");
  for (let n = 0; n < 6; n++) {
    story.morning(life);
    const { day } = life;
    for (const cell of Object.keys(day.rooms).map(Number)) for (const way of ["L", "R", "U"]) { const out = wayOut(day, cell, way); if (out && !out.built) assert.ok(!offerAt(day, cell, way).locked, `${cell}${way}`); }
    story.evening(life);
  }
});

// ---------- All of it ----------
test("the whole of it can be done, by the rules, in every house and in a reasonable number of days", () => {
  for (let i = 0; i < 12; i++) {
    const { life } = toTheBells(wholeClimb(i * 7919 + 3).life);
    const { done, days } = toTheRoof(life, { most: 40, each: (now) => assert.deepEqual(story.readLife(json(now)), now) });
    assert.ok(done && days >= 4 && days <= 15, `house ${i}: ${days} days`);
  }
});

test("neither ending needs any of it, or is any different for it", () => {
  const { life } = toTheBells(wholeClimb(7922).life);
  const plain = json(life);
  toTheRoof(life);
  assert.equal(life.late, 4);
  // The days spent on it are days like any other, so an evening may be answered on the way.
  assert.ok(life.asked >= plain.asked && life.home === plain.home);
  assert.ok(toTheEnd(life).done);
  const end = toTheEnd(plain);
  assert.ok(end.done);
  assert.equal(plain.late, 0);
  assert.ok(!plain.things.includes("lamp"));
  // And it's still there to be found afterwards.
  assert.ok(toTheRoof(end.life).done);
});

test("it can be built and lit in a day, by the rules, either way round", () => {
  for (const want of [TOWER, mirrored(TOWER)]) {
    const { life } = toTheBells(wholeClimb(3).life);
    let done = false;
    for (let n = 0; n < 12 && !done; n++) { story.morning(life); while (life.step.length) story.takeStep(life); done = paint(life, want); story.evening(life); }
    assert.ok(done);
    assert.deepEqual(life.last.lit.filter((cell) => cell !== DOOR), [...want]);
  }
});

// ---------- Saves ----------
test("a night's kept as it's going on, and is gone back into", () => {
  const life = Object.assign(lent(), { left: whole() });
  const night = story.stayUp(life);
  goTo(night, homeOf(CALLS[0]));
  waitFor(night, DUE[0]);
  story.noteCall(life, 0);
  assert.deepEqual(story.readLife(json(life)), life);
  // One that can't be read is an evening that hasn't been gone on with, and the day's safe.
  for (const bad of [null, 4, {}, { ...night, at: 99 }, { ...night, at: "x" }, { ...night, rooms: null }, { ...night, rooms: { 2: { id: "nowhere", doors: "L" } } }, { ...night, rooms: {} }]) {
    const back = story.readLife({ ...json(life), night: bad });
    assert.deepEqual([back.time, back.night], ["night", null]);
    assert.deepEqual(back.day, life.day);
    assert.ok(story.canStayUp(back) && story.stayUp(back));
  }
  for (const key of Object.keys(night)) for (const v of [null, -1, "zz", [1, {}], 1e99]) {
    const back = story.readLife({ ...json(life), night: { ...json(night), [key]: v } });
    assert.deepEqual(story.readLife(json(back)), back);
    if (back.night) while (!move(back.night)?.over) assert.ok(back.night.beat <= LONG);
    story.morning(back);
  }
});

test("a save from any release before this one goes on, whatever it was in the middle of", () => {
  const older = (life) => { const old = json(life); for (const key of ["left", "night", "late", "calls", "made", "card"]) delete old[key]; return old; };
  const found = toTheBells(wholeClimb(3).life).life;
  const begun = story.fresh(5);
  story.morning(begun);
  for (const life of [story.fresh(5), begun, wholeClimb(3).life, found]) {
    const back = story.readLife(older(life));
    assert.deepEqual({ ...back, left: life.left }, life);
    if (back.time === "day") story.evening(back);
    story.morning(back);
    assert.ok(back.day);
  }
  // Somebody who'd been in her room already can have the lamp today. There's no yesterday for
  // the first night, so it's the hall and whatever's always there.
  const back = story.readLife(older(found));
  story.morning(back);
  const again = story.readLife(older(back));
  assert.ok(story.borrowLamp(again));
  story.evening(again);
  const night = story.stayUp(again);
  assert.deepEqual(Object.keys(night.rooms).map(Number).sort((a, b) => a - b), [DOOR, ...Object.keys(again.right).map(homeOf)].sort((a, b) => a - b));
  assert.ok(Object.values(night.rooms).every((r) => r.right));
  while (!move(night).over);
  story.morning(again);
  assert.ok(toTheRoof(again).done);
});

test("the notebook keeps what's been made out, in the order of the night, once there's a pencil", () => {
  const life = lent();
  for (const i of [5, 9, 0, 9]) story.noteCall(life, i);
  assert.deepEqual(life.calls, [0, 5, 9]);
  story.noteCall(life, -1);
  const bare = story.fresh(1);
  story.noteCall(bare, 2);
  assert.deepEqual([life.calls, bare.calls], [[0, 5, 9], []]);
  assert.deepEqual(story.readLife({ ...json(life), calls: [3, 3, "x", -1, 14, 13] }).calls, [3, 13]);
});

// ---------- The words ----------
test("everything that's said about it has its words, and none of them say how much there is", () => {
  const all = [NIGHTS.first, NIGHTS.again, NIGHTS.room("A study", true), NIGHTS.room("A study", false), NIGHTS.cellar, NIGHTS.away, NIGHTS.bolt, NIGHTS.late, ...Object.values(NIGHTS.near), NIGHTS.wall, NIGHTS.locked, NIGHTS.across("the first floor", 2), NIGHTS.dark, NIGHTS.light, NIGHTS.quiet, NIGHTS.nothing, NIGHTS.onway, NIGHTS.view, ...Object.values(OVERHEAD), ...Object.values(PAINTED), ROOF.view, ROOF.lights(0), ROOF.lights(1), ROOF.lights(4), ROOF.nobody, ROOF.sits, ROOF.waves, ROOF.again, ROOF.stays, ...KEEPER.since, KEEPER.round, KEEPER.chairs, KEEPER.sat, KEEPER.borrow, KEEPER.hung, BELOWNIGHT, ...PAPERS.roof.lines, ...PAPERS["roof-letter"].lines, ...["stairs", "bathroom", "ladder"].map((id) => MARKS[`${id}-late`])];
  for (let n = 1; n <= 7; n++) all.push(NIGHTS.company(n));
  for (const id of CALLS) all.push(NIGHTS.below(PLATE[id]), NIGHTS.plate(PLATE[id]));
  for (const words of all) { assert.ok(words && !/undefined|NaN/.test(words), words); assert.doesNotMatch(words, /secret|puzzle|all seven|of seven|more to find/i); }
  assert.equal(new Set(CALLS.map((id) => PLATES[PLATE[id]])).size, CALLS.length);
  // Somebody who's only read the household book isn't told what the letter says.
  for (const words of [...KEEPER.since, KEEPER.round, KEEPER.chairs, KEEPER.sat]) assert.doesNotMatch(words, /behind|third house|Ines|Varga/i);
});
