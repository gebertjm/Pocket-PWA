// Opposite Number: the rules of a day, what's kept from one to the next, and that the whole of
// it can be done. SPOILERS: it knows what the evenings ask for.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ROOM, ROOMS } from "../../app/opposite/deck.js";
import { CELLS, DOOR, beside, belongsIn, call, callable, cellAt, dice, distances, floorOf, goThrough, goTo, homeOf, litWindows, mirrored, newDay, offerAt, openWall, pathTo, redraw, setLamp, shaftFrom, take, unlock, wallsHere, wayOut, waysOut } from "../../app/opposite/plan.js";
import { noteIn } from "../../app/opposite/bells.js";
import * as story from "../../app/opposite/story.js";
import { ABOUT, ACROSS, DOWN, END, HOME, MARKS, MORNING, PAPERS, STRUCK, THINGS, TOUCH, WHOLE } from "../../app/opposite/words.js";
import { nextMove, play } from "../../scripts/opposite/bots.mjs";
import { spend, toTheEnd, walk, wholeClimb } from "../../scripts/opposite/climber.mjs";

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
  // The ones with an answer that's the same every time. The others go by the day, below.
  const asks = story.ASKS.filter(({ one }) => one);
  assert.deepEqual(story.ASKS.filter(({ one }) => !one).map(({ id }) => id), ["clocks", "house", "both", "between", "wait"]);
  const all = asks.map(({ one }) => one);
  for (const [n, ask] of asks.entries()) {
    assert.ok(ask.answers(ask.one));
    assert.equal(ask.answers([]), ask.id === "dark");
    for (const [m, one] of all.entries()) if (m !== n && !(ask.id === "count" && one.length === 1)) assert.ok(!ask.answers(one), `${ask.id} is answered by ${asks[m].id}`);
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
  for (const [asked, home, late] of [[story.TOPMOST, 0, 0], [story.LAST, 2, 0], [story.LAST, 2, 1], [story.LAST, 2, 4]]) {
    Object.assign(life, { asked, home, late });
    for (const { id } of ROOMS) for (let n = 0; n < 3; n++) { const mark = story.markIn(life, id); if (mark) { assert.ok(MARKS[mark], mark); assert.equal(story.readMark(life, mark), mark); assert.ok(story.scrawledIn(life, id), "it's still there to be seen once it's been read"); } else break; }
    for (const { id } of ROOMS) { const note = noteIn(life, id); if (note) story.readMark(life, note); }
  }
  assert.deepEqual(Object.keys(MARKS).filter((mark) => !life.marks.includes(mark)), [], "every mark's there to be found");
});

test("the way in can all be done, by drafting alone, in a reasonable number of days", () => {
  const days = [];
  for (let seed = 1; seed <= 60; seed++) {
    const life = story.fresh(seed * 7919);
    while (life.asked < story.CLIMB && life.number < 60) {
      story.morning(life);
      while (life.step.length) assert.ok(PAPERS[story.takeStep(life)]);
      const goal = story.ASKS[life.asked].one;
      if (play(goal, { day: life.day }).done) for (const cell of goal) setLamp(life.day, true, cell);
      story.evening(life);
      assert.deepEqual(story.readLife(JSON.parse(JSON.stringify(life))), life, "a save is the same when it's read back");
    }
    assert.equal(life.asked, story.CLIMB);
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

// ---------- The climb ----------
// Somebody who's answered everything up to question `asked`, on their next morning.
const climbing = (seed, asked = story.CLIMB, more = {}) => {
  const life = story.fresh(seed);
  Object.assign(life, { asked, number: 8, nights: 8, things: ["pencil", "servicekey", "dial", "jemmy", "photograph", "lodestone", "watch", "cagekey", "roofkey"].slice(0, asked) }, more);
  story.morning(life);
  return life;
};
// A door that goes somewhere new, from the front hall.
const door = (day) => ["L", "R", "U"].find((w) => { const out = wayOut(day, DOOR, w); return out && !out.built; });

test("every room has one place it belongs, which its clock gives, and nowhere else does", () => {
  const all = ROOMS.map(({ id }) => homeOf(id));
  assert.equal(new Set(all).size, ROOMS.length);
  for (const { id, clock } of ROOMS) {
    const cell = homeOf(id);
    assert.ok(cell >= 0 && cell < CELLS, id);
    assert.equal(belongsIn(cell), id);
    if (id !== "hall" && id !== "top") assert.equal(cell, cellAt(clock[0] - 1, clock[1] / 5), id);
  }
});

test("a room comes home when it's put where it belongs, in the climb and not before it", () => {
  const home = homeOf("kitchen");
  const beneath = home - 5;
  const near = home - 1;
  for (const [asked, right] of [[4, false], [5, true]]) {
    const life = climbing(31, asked);
    const { day } = life;
    day.rooms[beneath] = { id: "stairs", doors: "LRU", lit: false, took: false, right: false };
    day.at = beneath;
    offerAt(day, beneath, "U").locked = false;
    day.offers[`${beneath}U`].rooms[0] = { id: "kitchen", doors: "L" };
    const went = goThrough(day, "U", 0);
    assert.equal(went.right, right);
    assert.equal(day.rooms[home].doors, right ? "LR" : "L");
    assert.equal(story.comeHome(day), right ? 1 : 0);
    story.evening(life);
    assert.deepEqual(life.right, right ? { kitchen: "LR" } : {});
    story.morning(life);
    assert.equal(life.day.rooms[home]?.id, right ? "kitchen" : undefined);
    if (!right) continue;
    // It's there from now on, in the dark, and it takes no daylight to go into it.
    assert.ok(life.day.rooms[home].right && !life.day.rooms[home].lit);
    life.day.rooms[near] = { id: "landing", doors: "LRU", lit: false, took: false, right: false };
    assert.equal(distances(life.day).get(home), 1, "only the room on the way");
    const { light } = life.day;
    assert.ok(walk(life.day, home));
    assert.equal(life.day.light, light - 1);
    assert.ok(walk(life.day, near));
    const { clock } = life.day;
    life.day.light = 0; // and it can still be got into when there's no light left
    assert.ok(walk(life.day, home));
    assert.deepEqual([life.day.light, life.day.clock], [0, clock]);
    assert.ok(!walk(life.day, near));
  }
});

test("the only one of a room is never offered again once it's home, and the new rooms aren't before the climb", () => {
  for (let seed = 1; seed <= 60; seed++) {
    const roll = dice(seed, "late");
    const before = play([cellAt(Math.floor(roll() * 5), 8)], { seed, skilled: false, roll }).day;
    for (const { rooms } of Object.values(before.offers)) for (const { id } of rooms) assert.ok(!ROOM[id].late && id !== "top", id);
    const life = climbing(seed, 5, { right: { gallery: "LRU", study: "LR" } });
    play([cellAt(Math.floor(roll() * 5), 8)], { day: life.day, skilled: false, roll });
    for (const { to, rooms } of Object.values(life.day.offers)) {
      assert.ok(rooms.some(({ id }) => ROOM[id].cost === 0));
      for (const { id } of rooms) { assert.ok(!["gallery", "study", "top"].includes(id), id); const [low, high] = ROOM[id].floors ?? [0, 8]; assert.ok(belongsIn(to) === id || (floorOf(to) >= low && floorOf(to) <= high), `${id} on floor ${floorOf(to)}`); }
    }
  }
});

test("a room can be called to a door once a day, if its clock's been read and it can go there", () => {
  const life = climbing(12, 6);
  const { day } = life;
  const way = door(day);
  offerAt(day, DOOR, way).locked = false;
  assert.deepEqual(callable(day, DOOR, way, []), []);
  const known = callable(day, DOOR, way, ROOMS.map(({ id }) => id));
  assert.ok(known.length > 8 && !known.includes("hall") && !known.includes("top"));
  const id = known.at(-1);
  assert.deepEqual(callable(day, DOOR, way, [id]), [id]);
  const where = call(day, DOOR, way, id, 2);
  const { rooms } = offerAt(day, DOOR, way);
  assert.equal(rooms[where].id, id);
  assert.equal(new Set(rooms.map((r) => r.id)).size, 3);
  assert.equal(day.calls, 0);
  assert.deepEqual(callable(day, DOOR, way, known), []);
  assert.equal(call(day, DOOR, way, known[0]), null);
  const none = climbing(12, 5);
  offerAt(none.day, DOOR, way).locked = false;
  assert.deepEqual(callable(none.day, DOOR, way, known), [], "not without the means");
});

test("what goes by where rooms are is answered by rooms at home, and not by any others", () => {
  const r = (id, right) => ({ id, doors: "LRU", lit: false, took: false, right });
  const at = (life, ids, right) => { for (const id of ids) life.day.rooms[homeOf(id)] = r(id, right); light(life, ids.map(homeOf)); return story.evening(life).answered; };
  assert.equal(at(climbing(3, 5), ["study"], true), true);
  assert.equal(at(climbing(3, 5), ["study"], false), false);
  assert.equal(at(climbing(3, 5), ["study", "kitchen"], true), false);
  const many = ["study", "kitchen", "laundry", "library", "gallery", "bedroom", "stairs", "workshop"];
  assert.equal(at(climbing(3, 8), many.slice(0, story.MANY - 1), true), false);
  assert.equal(at(climbing(3, 8), many.slice(0, story.MANY), true), true);
  assert.equal(at(climbing(3, 8), many, true), true);
  const one = climbing(3, 8);
  one.day.rooms[20] = r("corridor", false);
  light(one, [20]);
  assert.equal(at(one, many, true), false);
});

test("the top of the house is always behind its door once there's a key to it, and winds once", () => {
  const life = climbing(44, 9);
  const top = homeOf("top");
  const { day } = life;
  const under = top - 5;
  day.rooms[under] = { id: "stairs", doors: "LRU", lit: false, took: false, right: false };
  day.at = under;
  day.fuses = 9;
  const offer = offerAt(day, under, "U");
  const pick = offer.rooms.findIndex(({ id }) => id === "top");
  assert.ok(pick >= 0);
  assert.ok(redraw(day, under, "U").rooms.some(({ id }) => id === "top"), "and however often it's asked");
  offer.locked = false;
  assert.equal(story.canWind(life), false);
  const { number } = life;
  assert.ok(goThrough(day, "U", day.offers[`${under}U`].rooms.findIndex(({ id }) => id === "top")));
  assert.equal(story.canWind(life), true);
  assert.ok(story.wind(life));
  assert.deepEqual([life.time, life.home, life.number], ["night", 1, number]);
  assert.deepEqual(litWindows(life.day), [DOOR, top].sort((a, b) => a - b));
  assert.equal(story.wind(life), null);
  story.morning(life);
  assert.equal(life.ring, "home");
  story.answerPhone(life);
  story.evening(life);
  story.morning(life);
  assert.equal(life.ring, "");
  life.day.at = top;
  life.day.rooms[top] ??= { id: "top", doors: "LR", lit: false, took: false, right: true };
  assert.equal(story.canWind(life), false);
});

test("the telescope finds a room a day, and the notebook marks what there's reason to know", () => {
  const life = climbing(8, 5, { clocks: ["study"] });
  assert.deepEqual(story.knownHomes(life), {});
  const first = story.lookAcross(life);
  assert.deepEqual(story.lookAcross(life), first, "the same one all day");
  assert.equal(first.cell, homeOf(first.id));
  assert.deepEqual(story.knownHomes(life), { [first.cell]: first.id });
  life.things.push("watch");
  assert.equal(story.knownHomes(life)[homeOf("study")], "study");
  const seen = new Set([first.id]);
  for (let i = 0; i < 40; i++) { story.evening(life); story.morning(life); const next = story.lookAcross(life); if (next) seen.add(next.id); else break; }
  assert.equal(seen.size, ROOMS.length - 2);
  assert.ok(ACROSS.none && ACROSS.seen("A study", "third", 2).includes("A study".slice(2)));
});

test("the cage in the cellar wants its key, and what's to be read in a room is kept", () => {
  const life = climbing(5, 7);
  assert.equal(story.openCage(life), false);
  life.things.push("cagekey");
  assert.equal(story.openCage(life), true);
  assert.ok(life.papers.includes("crate") && PAPERS.crate);
  for (const { id } of ROOMS) { const find = story.findIn(life, id); if (find) assert.ok(PAPERS[find] && life.papers.includes(find), id); }
  assert.ok(STRUCK.length === 3 && HOME.lines.length && PAPERS["phone-home"]);
});

test("the climb can be done to its end, by somebody who knows it and somebody who doesn't", () => {
  for (const knows of [true, false]) {
    const days = [];
    for (let seed = 1; seed <= 40; seed++) {
      const { life, days: took, done } = wholeClimb(seed * 104729, { knows, each: (now) => { assert.deepEqual(story.readLife(JSON.parse(JSON.stringify(now))), now, "a save is the same when it's read back"); for (const item of now.step) assert.ok(PAPERS[item], item); } });
      assert.ok(done, `life ${seed} didn't get there`);
      assert.equal(life.asked, story.TOPMOST);
      days.push(took);
    }
    days.sort((a, b) => a - b);
    assert.ok(days[20] <= 15 && days.at(-1) <= 40, `the middle one took ${days[20]} and the longest ${days.at(-1)}`);
  }
});

// ---------- After the top ----------
const beyond = (seed, asked, more = {}) => climbing(seed, asked, { home: 2, things: ["pencil", "servicekey", "dial", "jemmy", "photograph", "lodestone", "watch", "cagekey", "roofkey", "lever", "meter", "envelope"].slice(0, asked), papers: ["crate"], last: { lit: [DOOR, homeOf("top")], shown: [homeOf("top")], answered: true }, ...more });
const some = (n, from = 0) => Array.from({ length: CELLS }, (_, i) => i).filter((cell) => cell !== DOOR).slice(from, from + n);

test("after the top, what's over there is what was here the evening before", () => {
  const life = beyond(6, 9);
  const first = evening(life, [10, 11, 17]);
  assert.deepEqual(first.shows, mirrored([DOOR, homeOf("top")]));
  const second = evening(life, [20]);
  assert.deepEqual(second.shows, mirrored([DOOR, 10, 11, 17]));
  assert.deepEqual(second.before, second.shows);
  assert.equal(life.asked, 9);
});

test("the last three are answered by two evenings together, or by a number", () => {
  const two = (asked, a, b) => { const life = beyond(6, asked); evening(life, a); assert.equal(life.asked, asked, "one evening isn't enough"); return evening(life, b).answered; };
  const picture = [10, 11, 17, 23];
  assert.equal(two(9, picture, picture), true);
  assert.equal(two(9, picture, mirrored(picture)), true);
  assert.equal(two(9, picture, [10, 11, 17]), false);
  assert.equal(two(9, [10, 11], [10, 11]), false);
  const [half, rest] = [some(22), some(22, 22)];
  assert.equal(two(10, half, rest), true);
  assert.equal(two(10, rest, half), true);
  assert.equal(two(10, half, mirrored(rest)), true, "and she's a mirror");
  assert.equal(two(10, half, [...rest.slice(1), half[0]]), false);
  assert.equal(two(10, some(30), some(14, 30)), false, "not half each");
  assert.equal(two(10, some(44), []), false);
  for (const [n, yes] of [[29, false], [30, true], [31, false]]) assert.equal(evening(beyond(6, 11), some(n)).answered, yes);
  // Each is asked once, and somebody who's stuck is told a little more.
  const life = beyond(6, 9);
  evening(life, [1]);
  assert.deepEqual(life.step, ["slip-both"]);
  for (let n = 0; n < 2; n++) evening(life, [1]);
  story.morning(life);
  assert.equal(life.ring, "both");
  assert.equal(life.step.filter((v) => v === "slip-both").length, 1);
});

test("the lever sees to every room that's home, and no others", () => {
  const life = beyond(6, 10, { right: { kitchen: "LR", study: "LR" } });
  life.day.rooms[20] = { id: "corridor", doors: "LR", lit: false, took: false, right: false };
  life.day.rooms[homeOf("study")].lit = true;
  assert.equal(story.pullLever(life), true);
  assert.deepEqual(story.counted(life.day), [homeOf("kitchen"), homeOf("study")]);
  assert.equal(story.pullLever(life), false);
  assert.deepEqual(litWindows(life.day), [DOOR]);
  assert.equal(story.pullLever(beyond(6, 10)), null);
});

test("the switch goes when it's thrown at the same time two days running, and not before", () => {
  assert.equal(story.throwSwitch(beyond(6, 11)).came, "stiff");
  const on = (life, clock) => { life.day.clock = clock; return story.throwSwitch(life).came; };
  const next = (life) => { story.evening(life); story.morning(life); };
  const life = beyond(6, 12);
  assert.equal(story.turnOff(beyond(6, 11)), false);
  assert.equal(on(life, 0), "once");
  assert.equal(on(life, 0.5), "once", "not twice on the same day");
  next(life);
  assert.equal(on(life, 0.25), "missed");
  assert.equal(on(life, 0.52), "goes");
  next(life);
  next(life);
  assert.equal(on(life, 0.52), "once", "and a day missed is a day missed");
  next(life);
  assert.equal(on(life, 0.5), "goes");
  assert.deepEqual(story.readLife(JSON.parse(JSON.stringify(life))), life);
  // Leaving it for now changes nothing. Turning it off is kept, and it's the morning after that's left.
  assert.equal(life.home, 2);
  assert.equal(story.turnOff(life), true);
  assert.deepEqual([life.home, life.time, life.last.lit], [story.OFF, "night", []]);
  assert.deepEqual(story.readLife(JSON.parse(JSON.stringify(life))), life);
  assert.equal(story.turnOff(life), false);
  assert.equal(story.meet(life), true);
  assert.equal(story.meet(life), false);
  // And then the days go on, with somebody else's lights over there, and nothing asked.
  story.morning(life);
  assert.equal(life.ring, "");
  const over = story.evening(life).shows;
  story.morning(life);
  assert.notDeepEqual(story.evening(life).shows, over);
  assert.ok(over.length > 4 && !life.step.length);
  assert.ok(PAPERS.opened && MORNING.length === 5 && END.lines.length && DOWN.once("one") && DOWN.missed("one", "two"));
});

test("ringing out is done once, and never when it's ringing", () => {
  const life = beyond(6, 9);
  assert.equal(story.ringOut(life), false);
  Object.assign(life, { asked: 10, ring: "both" });
  assert.equal(story.ringOut(life), false);
  life.ring = "";
  assert.equal(story.ringOut(life), true);
  assert.ok(PAPERS["phone-out"]);
  assert.equal(story.ringOut(life), false);
});

test("the whole house can be put as it was built", () => {
  const right = Object.fromEntries(ROOMS.filter(({ id }) => id !== "hall").map(({ id }) => [id, "LRU"]));
  assert.equal(story.complete(beyond(6, 9, { right }).day), true);
  delete right.kitchen;
  assert.equal(story.complete(beyond(6, 9, { right }).day), false);
  assert.ok(WHOLE);
});

test("it can be done from the first ending to the last, in a reasonable number of days", () => {
  const days = [];
  for (let seed = 1; seed <= 40; seed++) {
    const { life } = wholeClimb(seed * 104729);
    const { days: took, done } = toTheEnd(life, { each: (now) => { assert.deepEqual(story.readLife(JSON.parse(JSON.stringify(now))), now); for (const item of now.step) assert.ok(PAPERS[item], item); } });
    assert.ok(done, `life ${seed} didn't get there`);
    for (const id of ["slip-both", "lever", "slip-between", "meter", "slip-wait", "envelope", "opened"]) assert.ok(life.papers.includes(id), id);
    days.push(took);
  }
  days.sort((a, b) => a - b);
  assert.ok(days[20] <= 14 && days.at(-1) <= 70, `the middle one took ${days[20]} and the longest ${days.at(-1)}`);
});

test("a save from before the climb carries on into it, wherever it had got to", () => {
  // As 1.70.0 kept one: none of the climb's fields, in the life or in its day.
  const older = (life) => {
    const old = JSON.parse(JSON.stringify(life));
    for (const key of ["right", "spied", "looked", "home"]) delete old[key];
    if (old.day) { for (const key of ["calls", "climb", "top"]) delete old.day[key]; for (const r of Object.values(old.day.rooms)) delete r.right; }
    return old;
  };
  const life = story.fresh(77);
  evening(life, story.ASKS[0].one);
  evening(life, story.ASKS[0].one);
  story.morning(life);
  const back = story.readLife(older(life));
  assert.deepEqual(back, life);
  // At the end of what there was: everything answered, the photograph on the step or taken in.
  for (const taken of [false, true]) for (const time of ["night", "day"]) {
    const end = story.fresh(78);
    Object.assign(end, { asked: story.CLIMB, number: 9, nights: 8, shown: ["row", "cross", "count", "arrow", "face", "after"], papers: ["pencil", "slip-count"], things: ["pencil", "servicekey", "dial", "jemmy"] });
    end.day = newDay(78, 9, { walls: 2, redraws: 1 });
    end.time = time;
    if (taken) { end.things.push("photograph"); end.papers.push("photograph"); } else end.step.push("photograph");
    const on = story.readLife(older(end));
    assert.equal(on.asked, story.CLIMB);
    assert.equal(on.day.climb, false);
    if (time === "day") story.evening(on);
    story.morning(on);
    assert.equal(on.day.climb, true);
    assert.equal(on.step.filter((v) => v === "slip-clocks").length, 1);
    while (on.step.length) assert.ok(PAPERS[story.takeStep(on)]);
    assert.ok(on.things.includes("photograph"));
    story.evening(on);
    story.morning(on);
    assert.equal(on.step.length, 0, "and it's only told once");
    let won = false;
    for (let n = 0; n < 60 && !won; n++) { while (on.step.length) story.takeStep(on); won = spend(on); if (!won) { story.evening(on); story.morning(on); } }
    assert.ok(won);
  }
});

test("a save from 1.71.0, at the end of what there was, goes on from there", () => {
  for (const home of [1, 2]) {
    const { life } = wholeClimb(104729);
    Object.assign(life, { home });
    life.shown = [...new Set([...life.shown, "after"])];
    const old = JSON.parse(JSON.stringify(life));
    delete old.thrown;
    const back = story.readLife(old);
    assert.deepEqual(back, life);
    assert.equal(toTheEnd(back).done, true);
  }
});

test("a save that's been spoiled is mended or refused, and never breaks anything", () => {
  const life = story.fresh(21);
  evening(life, story.ASKS[0].one);
  evening(life, story.ASKS[0].one);
  story.morning(life);
  play([12], { day: life.day });
  Object.assign(life, { right: { kitchen: "LRU" }, spied: ["study"], looked: life.number, thrown: [{ number: life.number, clock: 0.25 }] });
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

test("the telephone doesn't say the same thing two mornings running", () => {
  const { life } = wholeClimb(3);
  const rung = [];
  for (let i = 0; i < 9; i++) { story.evening(life); story.morning(life); rung.push(life.ring); if (life.ring) story.answerPhone(life); while (life.step.length) story.takeStep(life); }
  assert.ok(rung.filter(Boolean).length > 1, "it goes on ringing for somebody who's stuck");
  assert.ok(rung.every((id, i) => !id || id !== rung[i - 1]), rung.join());
});
