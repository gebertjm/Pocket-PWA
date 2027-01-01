// Opposite Number: the rules of a day, what's kept from one to the next, and that the whole of
// it can be done. SPOILERS: it knows what the evenings ask for.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ROOM, ROOMS } from "../../app/opposite/deck.js";
import { DOOR, beside, cellAt, dice, distances, goThrough, goTo, mirrored, newDay, offerAt, openWall, pathTo, redraw, setLamp, shaftFrom, take, unlock, wallsHere, wayOut, waysOut } from "../../app/opposite/plan.js";
import * as story from "../../app/opposite/story.js";
import { MARKS, PAPERS, TOUCH, THINGS, ABOUT } from "../../app/opposite/words.js";
import { nextMove, play } from "../../scripts/opposite/bots.mjs";

// ---------- A day ----------
test("a day goes the same way whenever it's played the same way, and differently on the next", () => {
  const rooms = (number) => JSON.stringify(play([16, 17, 18], { seed: 5, number }).day.rooms);
  assert.equal(rooms(2), rooms(2));
  assert.notEqual(rooms(2), rooms(3));
});

test("every door offers three different rooms that can be got into, and one of them's free", () => {
  for (let seed = 1; seed <= 150; seed++) {
    const roll = dice(seed, "test");
    const { day } = play([cellAt(Math.floor(roll() * 5), 8)], { seed, skilled: false, roll });
    for (const cell of day.came) for (const way of ["L", "R", "U"]) {
      const out = wayOut(day, cell, way);
      if (!out || out.built) continue;
      const { to, rooms } = offerAt(day, cell, way);
      assert.equal(to, beside(cell, way));
      assert.equal(new Set(rooms.map((r) => r.id)).size, 3);
      assert.ok(rooms.some((r) => ROOM[r.id].cost === 0), `seed ${seed}`);
      for (const r of rooms) { assert.ok(ROOM[r.id]); if (way !== "U") assert.ok(r.doors.includes(way === "L" ? "R" : "L"), `${r.id} can't be got into going ${way}`); }
      assert.equal(offerAt(day, cell, way).rooms, rooms); // and it doesn't change when you look again
    }
  }
});

test("daylight, fuses and keys are spent, and never go below nothing", () => {
  for (let seed = 1; seed <= 200; seed++) {
    const roll = dice(seed, "spend");
    const day = newDay(seed, 1);
    let clock = 0;
    for (let i = 0; i < 60; i++) {
      const was = { ...day };
      const outs = waysOut(day);
      const out = outs[Math.floor(roll() * outs.length)];
      const way = ["L", "R", "U", "D"].find((w) => wayOut(day, day.at, w)?.to === out?.to);
      if (!out) break;
      if (out.built) { const went = goTo(day, way); assert.equal(Boolean(went) || day.at !== was.at, was.light > 0); } else {
        const offer = offerAt(day, day.at, way);
        if (offer.locked) { const had = day.keys; unlock(day, day.at, way); assert.equal(offer.locked, had === 0); assert.equal(day.keys, Math.max(0, had - 1)); }
        const pick = Math.floor(roll() * 3);
        const { cost } = ROOM[offer.rooms[pick].id];
        const can = !offer.locked && was.fuses >= cost && was.light > 0;
        const went = goThrough(day, way, pick);
        assert.equal(Boolean(went), can);
        if (can) { assert.equal(day.fuses, was.fuses - cost); assert.equal(day.light, was.light - 1); assert.equal(day.at, offer.to); take(day); assert.equal(take(day), null, "it's only given once"); }
      }
      assert.ok(day.light >= 0 && day.fuses >= 0 && day.keys >= 0);
      assert.ok(day.clock >= clock && day.clock <= 1, "time only goes forward");
      clock = day.clock;
      if (!day.light) assert.ok(day.clock > 0.999);
    }
  }
});

test("any room you've been in can be walked back to, for what the map says", () => {
  for (let seed = 1; seed <= 60; seed++) {
    const { day } = play([36], { seed });
    for (const [cell, steps] of distances(day)) assert.equal(pathTo(day, cell).length, steps);
    const cell = day.came.at(-1);
    const [light, path] = [day.light, pathTo(day, DOOR, cell)];
    if (day.at !== cell || path.length > light) continue;
    for (const next of path) goTo(day, ["L", "R", "U", "D"].find((w) => { const out = wayOut(day, day.at, w); return out?.built && out.to === next; }));
    assert.deepEqual([day.at, day.light], [DOOR, light - path.length]);
  }
});

test("a wall can be opened once a day, and a door's three asked for again if you've the means", () => {
  const day = newDay(3, 1, { redraws: 1 });
  const way = ["L", "R"].find((w) => wayOut(day, DOOR, w) && !offerAt(day, DOOR, w).locked) ?? "U";
  const before = offerAt(day, DOOR, way).rooms.map((r) => r.id);
  const after = redraw(day, DOOR, way).rooms.map((r) => r.id);
  assert.equal(after.length, 3);
  assert.ok(after.every((id) => !before.includes(id)));
  assert.ok(after.some((id) => ROOM[id].cost === 0));
  assert.equal(redraw(day, DOOR, way), null);
  let opened = 0;
  for (let seed = 1; seed < 40; seed++) {
    const { day: d } = play([7], { seed });
    const wall = wallsHere(d)[0];
    if (!wall || d.walls < 1) continue;
    opened += 1;
    openWall(d, wall);
    assert.ok(wayOut(d, d.at, wall));
    assert.equal(d.walls, 0);
    assert.ok(!openWall(d, wallsHere(d)[0] ?? "L"));
  }
  assert.ok(opened > 10);
});

test("the dumb waiter goes down for as long as the rooms under it have it", () => {
  const day = newDay(1, 1);
  const r = (id) => ({ id, doors: "LR", lit: false, took: false });
  Object.assign(day.rooms, { 11: r("landing"), 6: r("kitchen"), 1: r("laundry"), 12: r("study"), 13: r("landing") });
  assert.equal(shaftFrom(day, 11), -1);
  assert.equal(shaftFrom(day, 13), 2);
  assert.equal(shaftFrom(day, 12), null);
  day.rooms[6] = r("study");
  assert.equal(shaftFrom(day, 11), 2);
  assert.equal(shaftFrom(day, 1), -1);
});

// ---------- From one day to the next ----------
const light = (life, cells) => { for (const cell of cells) { life.day.rooms[cell] ??= { id: "corridor", doors: "LR", lit: false, took: false }; setLamp(life.day, true, cell); } };
const evening = (life, cells) => { story.morning(life); light(life, cells); return story.evening(life); };

test("each evening's answered by what it should be, and by nothing else", () => {
  const all = story.ASKS.map(({ one }) => one);
  for (const [n, ask] of story.ASKS.entries()) {
    assert.ok(ask.answers(ask.one));
    assert.ok(!ask.answers([]));
    for (const [m, one] of all.entries()) if (m !== n && !(ask.id === "count" && one.length === 1)) assert.ok(!ask.answers(one), `${ask.id} is answered by ${story.ASKS[m].id}`);
    for (const cell of [0, 24, 39]) if (!ask.one.includes(cell) && ask.id !== "count") assert.ok(!ask.answers([...ask.one, cell].sort((a, b) => a - b)), "one too many");
    // Nobody can be caught out by which way round it is, where the thing looks the same.
    if (["row", "cross", "arrow", "face"].includes(ask.id)) assert.ok(ask.answers(mirrored(ask.one)));
  }
});

test("the first evening can't be an answer, and the right lights on the next one are", () => {
  const life = story.fresh(9);
  const { one } = story.ASKS[0];
  assert.equal(evening(life, one).answered, false);
  assert.equal(life.asked, 0);
  assert.equal(life.misses, 0);
  assert.deepEqual(life.last.lit, [DOOR, ...one].sort((a, b) => a - b));
  const second = evening(life, one);
  assert.equal(second.answered, true);
  assert.deepEqual(second.before, story.ASKS[0].shows);
  assert.deepEqual(second.shows, story.ASKS[1].shows);
  assert.equal(life.step.length, 1);
});

test("somebody who's stuck is told a little more, and only then", () => {
  const life = story.fresh(4);
  evening(life, []);
  story.morning(life);
  assert.equal(life.ring, "first");
  story.answerPhone(life);
  for (let n = 0; n < 2; n++) { light(life, [0]); story.evening(life); story.morning(life); assert.equal(life.ring, ""); }
  story.evening(life);
  story.morning(life);
  const said = life.ring;
  assert.equal(said, story.ASKS[0].id);
  assert.equal(story.answerPhone(life), said);
  assert.ok(PAPERS[`phone-${said}`] && life.papers.includes(`phone-${said}`));
});

test("everything that can be found or said has its words", () => {
  for (const { id } of ROOMS) assert.ok(TOUCH[id] || ROOM[id].found || id === "music", id);
  for (const { id } of story.ASKS) assert.ok(PAPERS[`phone-${id}`], id);
  for (const id of Object.keys(THINGS)) assert.ok(ABOUT[id], id);
  const life = story.fresh(2);
  life.asked = story.LAST;
  story.morning(life);
  for (const { id } of ROOMS) { const mark = story.markIn(life, id); if (mark) assert.ok(MARKS[mark], id); }
});

test("it can all be done, by drafting alone, in a reasonable number of days", () => {
  const days = [];
  for (let seed = 1; seed <= 60; seed++) {
    const life = story.fresh(seed * 7919);
    while (life.asked < story.LAST && life.number < 60) {
      story.morning(life);
      while (life.step.length) assert.ok(PAPERS[story.takeStep(life)]);
      const goal = story.ASKS[life.asked].one;
      if (play(goal, { day: life.day }).done) for (const cell of goal) setLamp(life.day, true, cell);
      story.evening(life);
      assert.deepEqual(story.readLife(JSON.parse(JSON.stringify(life))), life, "a save is the same when it's read back");
    }
    assert.equal(life.asked, story.LAST);
    days.push(life.number);
  }
  days.sort((a, b) => a - b);
  assert.ok(days[30] <= 9 && days.at(-1) <= 30, `the middle one took ${days[30]} and the longest ${days.at(-1)}`);
});

test("what's too heavy to carry can be got to where it's wanted, and makes its difference", () => {
  const life = story.fresh(11);
  story.morning(life);
  const r = (id) => ({ id, doors: "LRU", lit: false, took: false });
  Object.assign(life.day.rooms, { 0: r("workshop"), 1: r("kitchen"), 6: r("boxroom") });
  life.day.at = 0;
  const item = story.heavyIn(life);
  assert.ok(item);
  story.lift(life);
  assert.equal(story.heavyIn(life), "");
  assert.equal(story.send(life), null); // there's nothing to send it by here
  life.day.at = 1;
  assert.equal(story.send(life), -1);
  assert.equal(life.day.carry, "");
  const [before, after] = [newDay(1, 1), newDay(1, 1, story.extras(life))];
  assert.equal(after.fuses, before.fuses + 1);
  assert.equal(story.openTrunk(life), false);
  life.day.at = 6;
  story.lift(life);
  story.send(life);
  assert.equal(story.openTrunk(life), true);
  assert.ok(PAPERS.trunk);
  // Once it's gone down, it's not in its room any more.
  life.day.at = 0;
  assert.equal(story.heavyIn(life), "");
});

test("a save that's been spoiled is mended or refused, and never breaks anything", () => {
  const life = story.fresh(21);
  evening(life, story.ASKS[0].one);
  evening(life, story.ASKS[0].one);
  story.morning(life);
  play([12], { day: life.day });
  const good = JSON.parse(JSON.stringify(life));
  assert.deepEqual(story.readLife(good), life);
  for (const bad of [null, 4, "x", [], {}, { v: 9, seed: 1 }, { v: 1 }]) assert.equal(story.readLife(bad), null);
  for (const key of Object.keys(good)) for (const v of [null, -1, "zz", [1, {}], { a: 1 }, 1e99]) {
    const back = story.readLife({ ...good, [key]: v });
    if (!back) { assert.ok(["v", "seed"].includes(key), key); continue; }
    assert.deepEqual(story.readLife(JSON.parse(JSON.stringify(back))), back);
    if (!back.day) story.morning(back);
    story.evening(back);
  }
  for (const key of Object.keys(good.day)) for (const v of [null, -1, "zz", { 7: { id: "nowhere", doors: "L" } }, [999]]) {
    const back = story.readLife({ ...good, day: { ...good.day, [key]: v } });
    if (back.day) { nextMove(back.day, [22]); assert.ok(back.day.rooms[back.day.at] && back.day.rooms[DOOR]); story.evening(back); } else assert.equal(back.time, "before");
  }
});
