// Last Ferry: the rules, the pretend skippers, codes and the save.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { CAST, CHANCE, COLS, CROSSINGS, DROPS, EMPTY, KINDS, ON, SEATS, STEADY, WAIT, ashore, crowd, emptyBoat, extra, gone, isLost, letIn, limit, move, moveTo, night, oneIn, pays, places, pot, random, replay, seat, seatIn, seatsOf, waveBrings, withWave } from "../../app/ferry/rules.js";
import { best, couldBe, instead, lastChoice, odds, sail } from "../../app/ferry/skippers.js";
import { fromCode, nightOf, toCode } from "../../app/ferry/code.js";
import { FITS, LAMPS, NIGHTS, PARTS, SHORES, canFit, canLight, findNight, fitOut, fitPrice, inReach, light, price, purse, sanitizeFerry, withBoat } from "../../app/ferry/save.js";
import { FITTINGS } from "../../app/ferry/fittings.js";
import { LANDINGS } from "../../app/ferry/landings.js";
import { ENDING, REGULARS, regularAboard } from "../../app/ferry/stories.js";
import { SPOTS } from "../../app/ferry/map.js";
import * as words from "../../app/ferry/words.js";
import { BEAT, CHORDS, LINE, ROUND, SOUNDS, beat, heard, soundOf } from "../../app/ferry/tune.js";
import { LOOKS, lookNow, soundNow } from "../../app/ferry/looks.js";

const app = fileURLToPath(new URL("../../app/", import.meta.url));
const source = (path) => readFileSync(app + path, "utf8");
const files = readdirSync(`${app}ferry`);

// People put in seats by row and column (from 0), in order: [["goat", 0, 1], …].
const sit = (people, boat = EMPTY) => people.reduce((b, [kind, row, col]) => seat(b, kind, (KINDS[kind].wide ? 3 : 1) << (row * COLS + col)), boat);
// A night with everybody somewhere at random, waiting whenever there's a choice.
function wander(seed, from = "home", fit = "") {
  const r = random(seed ^ 0xabcdef);
  const states = [night(seed, from, fit)];
  while (states.at(-1).stage !== "over") {
    const g = states.at(-1);
    const open = g.stage === "seat" ? places(g.boat, g.queue[g.at]) : [];
    states.push(move(g, g.stage === "seat" ? moveTo(open[Math.floor(r() * open.length)]) : g.stage === "choose" ? (r() < 0.12 ? CAST : WAIT) : ON));
  }
  return states;
}
const WANDERS = Array.from({ length: 400 }, (_, i) => wander(i * 9973));
const AFAR = Object.fromEntries(LAMPS.map((from) => [from, Array.from({ length: 60 }, (_, i) => wander(i * 9973, from))]));
const FITTED = FITS.flatMap((fit) => ["home", ...LAMPS].flatMap((from) => Array.from({ length: 12 }, (_, i) => wander(i * 9973, from, fit))));
const EVERYWHERE = [...WANDERS, ...Object.values(AFAR).flat(), ...FITTED];

test("a crowd of 34, always the same people in an order of their own", () => {
  const sorted = (seed) => [...night(seed).queue].sort().join();
  assert.equal(night(5).queue.length, 34);
  assert.equal(sorted(5), sorted(6));
  assert.notEqual(night(5).queue.join(), night(6).queue.join());
});

test("the same number and moves always give the same night, from one version to the next", () => {
  const PINNED = [
    [0, "c.m.h.g.n.l.d.k.i.j!|m.h.C.g.i!|m.a.n.h.c!|", [39, 17, 13]],
    [6064, "m.h.o.b.i.l.c.g!|m.c.o.h.g.i.f.e.l.n.d.b!|m.h.c.A.d.j.i.l!|", [26, 49, 30]],
    [26729, "h.m.c.l.n.g.f.i.b!|a.i.g.h.c.l.m.n.k.d!|h.c.e.b.m.n.K.|", [30, 44, null]],
    [1000003, "h.m.C.g.k.i.N.a.b.l.j.f!|m.h.c.g.d.f.o.l.i.b!|m.g.n.h.c.l.i!|", [53, 41, 17]],
  ];
  for (const [seed, moves, paid] of PINNED) {
    const g = replay(seed, moves);
    assert.deepEqual([g.stage, g.moves, g.landed.map((l) => l.pay)], ["over", moves, paid], `night ${seed}`);
    assert.equal(sail(seed, "odds").moves, moves);
  }
});

test("leaning is weight by distance from the middle, and a heavier boat bears less", () => {
  assert.equal(sit([["smith", 0, 0]]).lean, -8);
  assert.equal(sit([["clerk", 1, 3], ["goat", 2, 4]]).lean, 4);
  assert.equal(sit([["smith", 1, 2]]).lean, 0);
  assert.equal(sit([["sleeper", 0, 1]]).lean, -1); // one in each of two seats
  assert.deepEqual([0, 3, 4, 11, 24, 28].map((load) => limit({ ...EMPTY, load })), [6, 6, 5, 4, 0, -1]);
});

test("each step past the safe lean is a drop, whenever somebody sits", () => {
  const dipped = sit([["smith", 0, 0]]);
  assert.deepEqual(dipped.drops, ["lean", "lean", "lean"]); // 8 of 5
  const again = sit([["clerk", 1, 2]], dipped);
  assert.deepEqual(again.drops, ["lean", "lean", "lean", "lean", "lean", "lean"]); // still 8 of 5
  assert.ok(isLost(again) && !isLost(dipped));
  assert.deepEqual(sit([["clerk", 0, 0], ["clerk", 0, 4]]).drops, []);
});

test("a second goat brings three drops, unless it's put beside an inspector", () => {
  assert.deepEqual(sit([["goat", 0, 1], ["goat", 2, 3]]).drops, ["goats", "goats", "goats"]);
  assert.deepEqual(sit([["goat", 0, 1], ["inspector", 1, 2], ["goat", 1, 3]]).drops, []);
  assert.deepEqual(sit([["goat", 0, 1], ["inspector", 1, 2], ["goat", 2, 3]]).drops.length, 3); // a corner isn't beside
  assert.deepEqual(sit([["inspector", 1, 2], ["goat", 1, 1], ["goat", 2, 4]]).drops.length, 3); // it's the new one that counts
});

test("everybody pays by who sits beside them, as they say they do", () => {
  const pay = (people) => pays(sit(people));
  assert.deepEqual(pay([["twin", 0, 0], ["twin", 0, 2]]), [1, 1]);
  assert.deepEqual(pay([["twin", 0, 0], ["twin", 0, 1], ["twin", 2, 4]]), [4, 4, 1]);
  assert.deepEqual(pay([["fiddler", 1, 2], ["clerk", 0, 2], ["clerk", 1, 1], ["sleeper", 1, 3], ["clerk", 0, 1]])[0], 3);
  assert.deepEqual(pay([["goose", 1, 2], ["clerk", 1, 1], ["clerk", 0, 1]]), [3, 0, 2]);
  assert.deepEqual(pay([["goose", 1, 2], ["clerk", 1, 1], ["inspector", 0, 2]]), [3, 2, 2]);
  assert.deepEqual(pay([["goose", 1, 2], ["goose", 1, 1]]), [3, 3]); // geese don't mind each other
  assert.deepEqual(pay([["smuggler", 0, 0], ["clerk", 2, 4]]), [6, 2]);
  assert.deepEqual(pay([["smuggler", 0, 0], ["inspector", 2, 4]]), [0, 2]);
  assert.deepEqual(pay([["gambler", 0, 0], ["gambler", 2, 4], ["gambler", 1, 2]]), [3, 3, 3]);
  assert.deepEqual(pay([["sleeper", 0, 0], ["smith", 1, 2], ["goat", 2, 0]]), [5, 5, 4]);
});

test("beside is never round the end of a row", () => {
  assert.deepEqual(pays(sit([["twin", 0, 4], ["twin", 1, 0]])), [1, 1]);
  assert.ok(!places(EMPTY, "sleeper").some((at) => seatsOf(at)[0] % COLS === COLS - 1));
  assert.deepEqual([places(EMPTY, "clerk").length, places(EMPTY, "sleeper").length], [15, 12]);
});

test("from the eighth passenger on, each adds three", () => {
  assert.deepEqual([6, 7, 8, 12].map((n) => extra({ who: Array(n) })), [0, 0, 3, 15]);
});

test("a wave brings a drop, and one more for every 3 of lean", () => {
  assert.deepEqual([0, -2, 3, -5, 6].map((lean) => waveBrings({ ...EMPTY, lean })), [1, 1, 2, 2, 3]);
  assert.deepEqual(withWave({ ...EMPTY, lean: -4, drops: ["lean"] }).drops, ["lean", "wave", "wave"]);
});

test("waves come as often as they're said to, and only when you wait", () => {
  const seen = CHANCE.map(() => [0, 0]);
  for (const states of WANDERS) states.slice(1).forEach((g, i) => {
    const waited = g.moves.endsWith(WAIT);
    assert.ok(waited || !g.wave);
    if (waited) { seen[g.crossing][1]++; if (g.wave) seen[g.crossing][0]++; assert.equal(g.wave, g.boat.drops.length - states[i].boat.drops.length); }
  });
  seen.forEach(([waves, waits], i) => assert.ok(Math.abs(waves / waits - 1 / CHANCE[i]) < 0.025, `crossing ${i + 1}: ${waves} of ${waits}`));
});

test("however it's played, water comes in whole drops and nobody is lost or seated twice", () => {
  const ends = new Set();
  for (const states of EVERYWHERE) {
    for (const g of states) {
      assert.ok(Number.isInteger(g.boat.lean), "leans by whole steps");
      assert.equal(g.boat.taken, g.boat.who.reduce((all, p) => all + p.at, gone(g.from, g.fit)));
      assert.equal(g.boat.load, g.boat.who.reduce((all, p) => all + KINDS[p.kind].weight, 0));
      if (g.stage === "choose" || g.stage === "seat") assert.ok(!isLost(g.boat) && g.at < g.queue.length);
      if (g.stage === "seat") assert.ok(places(g.boat, g.queue[g.at]).length);
    }
    const over = states.at(-1);
    assert.equal(over.at, over.landed.reduce((all, b) => all + b.aboard, 0));
    assert.deepEqual(replay(over.seed, over.moves, over.from, over.fit), over);
    for (const { how, pay } of over.landed) { ends.add(how); assert.equal(pay === null, ["wave", "goats", "lean"].includes(how)); }
  }
  assert.deepEqual([...ends].sort(), ["cast", "goats", "lean", "no room", "wave"]);
});

test("when nobody else fits the boat leaves with its fares, and they're first in line for the next", () => {
  const full = replay(32, "m.g.c.i.h.n.a.j|k.n.l.c.i.h.b.d.g.m!|h.a.i.d.l.g.n.b.");
  assert.deepEqual([full.stage, full.landed.at(-1).how, full.queue[full.at]], ["ashore", "no room", "sleeper"]);
  assert.equal(full.landed.at(-1).pay, pot(full.boat));
  assert.equal(full.crossing, 2);
});

test("the quay can empty on the last crossing, and then the boat leaves", () => {
  // Nobody has been seen to do it, so a queue is cut short instead.
  let g = night(7);
  g = { ...g, queue: g.queue.slice(0, 1) };
  const landed = move(g, moveTo(places(g.boat, g.queue[0]).find((at) => seatsOf(at)[0] === 7)));
  assert.deepEqual([landed.stage, landed.landed[0].how, landed.landed[0].aboard], ["ashore", "last", 1]);
  assert.equal(move(landed, ON).stage, "over");
});

test("a move that can't be made isn't, and changes nothing", () => {
  const g = night(3);
  const before = JSON.stringify(g);
  for (const m of [WAIT, CAST, ON, "z", "", "ab"]) assert.equal(move(g, m), null, m);
  assert.equal(JSON.stringify(g), before);
  assert.equal(replay(3, "c.cm").moves, "c."); // the seat is taken, and nothing after it counts
  assert.equal(replay(3, "|||").moves, "");
});

test("a move is one character, for one seat or two", () => {
  for (const kind of ["clerk", "sleeper"]) for (const at of places(EMPTY, kind)) assert.equal(seatIn(moveTo(at)), at);
  assert.equal(moveTo(1), "a");
  assert.equal(moveTo(3), "A");
});

test("the odds are those of who it could be, and don't depend on who it is", () => {
  let checked = 0;
  for (const states of WANDERS.slice(0, 60)) for (const g of states) {
    if (g.stage !== "choose") continue;
    const left = couldBe(g);
    const { size } = KINDS[g.queue[g.at]];
    assert.deepEqual(Object.keys(left).sort(), [...new Set(g.queue.slice(g.at).filter((k) => KINDS[k].size === size))].sort());
    // Swap whoever is next for somebody else of that size: nothing the skippers know changes.
    const other = g.queue.findIndex((k, i) => i > g.at && KINDS[k].size === size && k !== g.queue[g.at]);
    if (other < 0) continue;
    const queue = [...g.queue];
    [queue[g.at], queue[other]] = [queue[other], queue[g.at]];
    const [a, b] = [odds(g), odds({ ...g, queue })];
    assert.ok(Math.abs(a.wait - b.wait) < 1e-9 && Math.abs(a.sunk - b.sunk) < 1e-9);
    assert.equal(a.now, pot(g.boat));
    checked++;
  }
  assert.ok(checked > 500);
});

test("the best seat never sinks a boat that another would keep afloat", () => {
  for (const states of WANDERS.slice(0, 100)) for (const g of states) {
    if (g.stage !== "seat") continue;
    const kind = g.queue[g.at];
    const dry = places(g.boat, kind).some((at) => !isLost(seat(g.boat, kind, at)));
    assert.equal(!isLost(best(g.boat, kind)), dry);
  }
});

test("what's said after a boat lands is what waiting would have done", () => {
  let [casts, first] = [0, 0];
  for (const states of EVERYWHERE) for (const g of states) {
    if (g.stage !== "ashore") continue;
    const was = lastChoice(g);
    if (!was) { // somebody heavy, on a boat that couldn't bear them
      first++;
      assert.ok(isLost(g.boat) && g.boat.who.length === 1 && g.from !== "home");
      continue;
    }
    assert.equal(was.stage, "choose");
    assert.equal(was.crossing, g.crossing);
    if (g.landed.at(-1).how !== "cast") continue;
    casts++;
    assert.deepEqual(was.boat, g.boat);
    const { kind, wave, boat, sunk } = instead(g);
    const waited = move(was, WAIT);
    assert.equal(kind, g.queue[g.at]);
    assert.equal(wave, waited.wave > 0);
    if (boat) assert.equal(boat.who.at(-1).kind, kind);
    else assert.notEqual(waited.stage, "seat");
    assert.equal(sunk, isLost(boat ?? waited.boat));
  }
  assert.ok(casts > 300 && first > 0);
});

test("thinking pays: the old hand beats force of habit, and loses fewer boats", () => {
  const run = (who) => { const all = Array.from({ length: 500 }, (_, i) => sail(i * 7919, who)); return { coins: all.reduce((n, g) => n + ashore(g), 0) / 500, lost: all.flatMap((g) => g.landed).filter((b) => b.pay === null).length / (500 * CROSSINGS) }; };
  const [odds_, habit] = [run("odds"), run("habit")];
  assert.ok(odds_.coins > 80 && odds_.coins < 90, `${odds_.coins}`);
  assert.ok(habit.coins > 68 && habit.coins < 78, `${habit.coins}`);
  assert.ok(odds_.lost < 0.1 && habit.lost > 0.17 && habit.lost < 0.28, `${odds_.lost} ${habit.lost}`);
});

test("a night's code comes back as its number, and any one slip is noticed", () => {
  for (const seed of [0, 1, 6064, 2345678, NIGHTS - 1]) {
    const code = toCode(seed);
    assert.match(code, /^[0-9A-Z]{3}-[0-9A-Z]{3}$/);
    assert.deepEqual(fromCode(code), { from: "home", fit: "", seed });
    assert.deepEqual(fromCode(` ${code.toLowerCase().replace("-", " ")} `), { from: "home", fit: "", seed });
  }
  assert.deepEqual(fromCode(toCode(6064).replace(/0/g, "o").replace(/1/g, "l")), { from: "home", fit: "", seed: 6064 });
  const LETTERS = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
  for (const [seed, from, fit] of [[77], [6064], [4000000], [6064, "mill"], [77, "isle"], [6064, "home", "stove"], [77, "isle", "pump"]]) {
    const code = toCode(seed, from, fit).replace("-", "");
    for (let i = 0; i < code.length; i++) {
      for (const c of LETTERS) if (c !== code[i]) assert.equal(fromCode(code.slice(0, i) + c + code.slice(i + 1)), null);
      if (i && code[i] !== code[i - 1]) assert.equal(fromCode(code.slice(0, i - 1) + code[i] + code[i - 1] + code.slice(i + 1)), null);
    }
  }
  for (const odd of ["", "ABC", "ABC-DEFG", "ABC-DE!", null, undefined, 12]) assert.equal(fromCode(odd), null);
  // From a landing it has one more, and says which.
  for (const from of LAMPS) for (const seed of [0, 6064, NIGHTS - 1]) {
    assert.match(toCode(seed, from), /^[0-9A-Z]{3}-[0-9A-Z]{4}$/);
    assert.deepEqual(fromCode(toCode(seed, from)), { from, fit: "", seed });
  }
  // With a fitting it has two more, wherever it's from.
  for (const fit of FITS) for (const from of ["home", ...LAMPS]) for (const seed of [0, 6064, NIGHTS - 1]) {
    assert.match(toCode(seed, from, fit), /^[0-9A-Z]{3}-[0-9A-Z]{5}$/);
    assert.deepEqual(fromCode(toCode(seed, from, fit)), { from, fit, seed });
  }
  assert.deepEqual([toCode(5000, "home", "stove"), toCode(12, "mill", "pump")], ["090-169YS", "150-00465"]);
  assert.deepEqual([toCode(6064), toCode(6064, "mill"), toCode(6064, "isle")], ["01E-EFH", "101-EEGH", "801-EEQH"]); // the same from one version to the next
  // The next number would need a seventh character.
  assert.ok(NIGHTS * 251 + 97 >= 32 ** 6 && (NIGHTS - 1) * 251 + 97 < 32 ** 6);
});

test("everybody has the same night on a date, from one version to the next", () => {
  assert.deepEqual([20818, 20819, 21243].map(nightOf), [2339100, 2947135, 1241372]);
  const year = Array.from({ length: 366 }, (_, i) => nightOf(20818 + i));
  assert.equal(new Set(year).size, 366);
  assert.ok(year.every((n) => Number.isInteger(n) && n >= 0 && n < NIGHTS));
});

test("each crossing of a night pays once, however often it's played", () => {
  let save = sanitizeFerry(null);
  const land = (seed, crossing, pay, day) => { save = withBoat(save, { seed, crossing, pay, day }); };
  land(5, 0, 30, "2026-12-31");
  land(5, 1, null);
  land(8, 0, 12);
  land(5, 2, 20);
  assert.deepEqual(save.done, [{ seed: 8, pays: [12] }, { seed: 5, pays: [30, null, 20], day: "2026-12-31" }]);
  assert.equal(save.earned, 62);
  const was = save;
  for (const crossing of [0, 1, 2]) land(5, crossing, 90);
  assert.equal(save, was);
  // One that was left early goes on from where it was.
  land(8, 0, 40);
  land(8, 1, 9);
  assert.deepEqual([save.done.at(-1), save.earned], [{ seed: 8, pays: [12, 9] }, 71]);
});

test("a save is read back as it was, at every point of a night", () => {
  for (const { moves } of WANDERS[3]) {
    const save = { night: { seed: 3 * 9973, moves, again: false }, daily: { day: "2026-12-31", seed: 4, moves, again: true }, done: [{ seed: 3, pays: [4, null, 0] }, { from: "eel", seed: 3, pays: [2, 2, 2], told: 1 }, { fit: "pump", seed: 3, pays: [1] }, { from: "eel", fit: "pump", seed: 3, pays: [1] }, { seed: 4, pays: [9], day: "2026-12-30" }], earned: 750, lit: ["sands", "eel"], told: { home: 5, eel: 1 }, fits: ["pump", "keel"], fit: "keel" };
    assert.deepEqual(sanitizeFerry(JSON.parse(JSON.stringify(save))), save);
  }
});

test("a broken save loses only what's broken, and never a coin", () => {
  const empty = { night: null, daily: null, done: [], earned: 0, lit: [], told: {}, fits: [], fit: "" };
  for (const odd of [null, undefined, 5, "x", [], { night: 1, daily: [], done: {}, earned: "9" }, { night: { seed: -1, moves: "" } }, { night: { seed: NIGHTS, moves: "" } }, { night: { seed: 1, moves: "a?" } }, { night: { seed: 1, moves: "a".repeat(121) } }, { daily: { day: "2026-13-99", seed: 1, moves: "" } }, { earned: -4 }, { earned: 1.5 }, { lit: "mill", told: 3 }, { fits: "stove", fit: "stove" }, { fits: ["oven", null], fit: 3 }, { lit: ["moon", null, "home"], told: { moon: 2, home: 0, mill: 6, eel: "1" } }]) assert.deepEqual(sanitizeFerry(odd), empty);
  const good = { seed: 2, pays: [10, 11, 12] };
  const kept = sanitizeFerry({ night: { seed: 1, moves: "a.", more: 1 }, done: [good, { ...good, pays: [99] }, { seed: 3, pays: [] }, { seed: 4, pays: [1, 2, 3, 4] }, { seed: 5, pays: ["1"] }, { seed: 6, pays: [5], day: "soon", more: 1 }, null], earned: 3 });
  assert.deepEqual(kept, { night: { seed: 1, moves: "a.", again: false }, daily: null, done: [good, { seed: 6, pays: [5] }], earned: 38, lit: [], told: {}, fits: [], fit: "" });
  // A lamp stays lit, whatever has become of the coins it cost, and a night keeps to its landing.
  const lamps = sanitizeFerry({ night: { from: "moon", seed: 1, moves: "" }, done: [good, { ...good, from: "mill" }, { ...good, from: "mill" }], lit: ["mill", "sands", "mill"], earned: 9 });
  assert.deepEqual(lamps, { night: { seed: 1, moves: "", again: false }, daily: null, done: [good, { from: "mill", ...good }], earned: 250, lit: ["mill", "sands"], told: {}, fits: [], fit: "" });
  // So is a fitting, and tonight's crossing never has one.
  const boat = sanitizeFerry({ night: { fit: "oven", seed: 1, moves: "" }, daily: { day: "2026-12-31", from: "mill", fit: "keel", seed: 1, moves: "" }, fits: ["keel", "keel", "stove"], fit: "pump", earned: 9 });
  assert.deepEqual(boat, { ...empty, night: { seed: 1, moves: "", again: false }, daily: { day: "2026-12-31", seed: 1, moves: "", again: false }, fits: ["keel", "stove"], earned: 350 });
  const many = sanitizeFerry({ done: Array.from({ length: 2500 }, (_, i) => ({ seed: i, pays: [1] })), earned: 9000 });
  assert.deepEqual([many.done.length, many.done.at(-1).seed, many.earned], [2000, 2499, 9000]);
});

test("everybody aboard has a drawing and is said what they pay", () => {
  const art = source("ferry/art.js");
  assert.deepEqual(Object.keys(words.WHO).sort(), Object.keys(KINDS).sort());
  for (const kind of Object.keys(KINDS)) assert.match(art, new RegExp(`^  ${kind}: `, "m"));
  assert.equal(DROPS, 4);
  assert.equal(SEATS, 15);
  assert.doesNotMatch(files.map((f) => source(`ferry/${f}`)).join(""), /style="|<script|innerHTML/);
  for (const from of ["home", ...LAMPS]) for (const fit of ["", ...FITS]) assert.deepEqual(words.everybody(from, fit).sort(), Object.keys(crowd(from, fit)).sort());
  assert.deepEqual(Object.keys(words.FITTED), FITS);
  for (const fit of FITS) assert.match(art, new RegExp(`^  ${fit}: `, "m"));
});

test("what's said matches the rules", () => {
  const said = JSON.stringify(words.rulesAt("home"));
  assert.match(said, new RegExp(CHANCE.map((n) => `1 in ${n}`).join(".*")));
  assert.match(words.WHO.gambler, /every gambler/);
  assert.equal(words.cameIn(["wave", "wave"]), "A wave: 2 drops in.");
  assert.equal(words.cameIn(["lean", "goats", "goats", "goats"]), "The goats fought: 4 drops in.");
  assert.equal(words.atStake(1, 19), "One more loses all 19 coins.");
  assert.equal(words.atStake(3, 1), "3 more lose all 1 coin.");
  for (const text of Object.values(words).flatMap((v) => JSON.stringify(v) ?? "")) assert.doesNotMatch(text, /[a-z]'[a-z]|undefined|NaN/, "its own quotes");
});

test("the game loads only when it's opened, stays within 240 KB, and shares only what builds a page", () => {
  assert.doesNotMatch(source("ferry/save.js"), /^import/m);
  const shell = source("app.js").match(/^import .*$/gm).filter((line) => line.includes("/ferry/"));
  assert.deepEqual(shell.map((line) => line.match(/"(.+)"/)[1]), ["./ferry/save.js"]);
  assert.ok(files.reduce((sum, f) => sum + statSync(`${app}ferry/${f}`).size, 0) < 240_000 /* three looks, three sounds, nine landings and eight fittings with their people */);
  for (const f of files.filter((name) => name.endsWith(".js"))) {
    const text = source(`ferry/${f}`);
    for (const [, from] of text.matchAll(/from "([^"]+)"/g)) assert.match(from, f === "main.js" || f === "sound.js" ? /^\.\/[a-z]+\.js$|^\.\.\/quiet\/(dom|ring)\.js$|^\.\.\/game\/audio\.js$/ : /^\.\/[a-z]+\.js$|^\.\.\/quiet\/dom\.js$/, f);
    if (!["main.js", "play.js", "save.js", "sound.js"].includes(f)) assert.doesNotMatch(text, /Math\.random|Date\b|localStorage|setTimeout/, `${f} is pure`);
  }
});

// ---------- The landings ----------
const at = (from, people) => sit(people, emptyBoat(from));

test("a night from a landing is always the same too, from one version to the next", () => {
  const PINNED = [
    ["mill", 5000, "c.m!|h.c.m.d.f!|a.i.m.c.h.g.o.l.n!|", [8, 16, 31]],
    ["yard", 5777, "c.G.m.o.k.d.b.i!|h.m.c.n.A.e.l.o!|h.m.c.g.i.a.n!|", [32, 32, 18]],
    ["rock", 6554, "c.m.d.b.n.i.l.e.g.j.f.o!|n.b.d.c.l.j.F.e.i.a!|M.l.g.d.b!|", [46, 43, 22]],
    ["light", 7331, "a.i.c.m.n.l.h!|m.h.c!|h.n.c.g!|", [26, 10, 15]],
    ["sands", 8108, "c.h.m.e.g.i.f.n.b.o.l.d!|m.G.c.i.f.o.l.e.b.k.d!|h.m.c!|", [53, 55, 11]],
    ["eel", 8885, "k.i.l.n.h.c.g.d.b.a.o.m!|h.b.n.c!|h.C.l.n.m.b!|", [49, 16, 25]],
    ["fair", 9662, "f.i.L.c.h.j.g.n.a.d!|g.i.a.c.l.n.h.e.m.k.d!|k.m.l.h.c.n.g!|", [49, 40, 19]],
    ["isle", 10439, "g.j.i.b.n.o.k.f.a.d.l.e!|n.A.d.k.f!|b.d.l.i!|", [52, 21, 10]],
  ];
  assert.deepEqual(PINNED.map(([from]) => from), LAMPS);
  for (const [from, seed, moves, paid] of PINNED) {
    const g = replay(seed, moves, from);
    assert.deepEqual([g.stage, g.from, g.moves, g.landed.map((l) => l.pay)], ["over", from, moves, paid], from);
    assert.equal(sail(seed, "odds", from).moves, moves);
  }
});

test("every landing has a crowd of 34, with somebody who boards nowhere else", () => {
  assert.deepEqual(Object.keys(LANDINGS), ["home", ...LAMPS]);
  const guests = LAMPS.map((from) => {
    const here = crowd(from);
    assert.equal(night(5, from).queue.length, 34, from);
    const [guest, ...more] = Object.keys(here).filter((kind) => !KINDS[kind].many);
    assert.deepEqual([more, words.guestOf(from), REGULARS[from].kind], [[], guest, guest]);
    // What an outline could be fits one row of five.
    for (const size of [0, 1, 2]) assert.ok(Object.keys(here).filter((kind) => KINDS[kind].size === size).length <= 5, from);
    return guest;
  });
  assert.equal(new Set(guests).size, 8);
  assert.deepEqual(Object.keys(crowd("home")).filter((kind) => !KINDS[kind].many), []);
});

test("everybody new pays as they say they do", () => {
  const pay = (people, boat) => pays(sit(people, boat));
  assert.deepEqual(pay([["baker", 0, 0], ["clerk", 1, 2], ["baker", 2, 4]]), [5, 2, 7]);
  assert.equal(pay([["baker", 1, 2], ...[0, 1, 3, 4].flatMap((col) => [["clerk", 0, col], ["clerk", 2, col]])])[0], 0); // and never less
  assert.deepEqual([pay([["hermit", 1, 2]]), pay([["hermit", 0, 0]]), pay([["hermit", 1, 2], ["clerk", 1, 1]])[0]], [[8], [4], 6]);
  assert.equal(pays(at("rock", [["hermit", 1, 1]]))[0], 6); // a mast isn't a free seat
  assert.deepEqual(pay([["reporter", 0, 0], ["clerk", 1, 1], ["reporter", 2, 2], ["goat", 2, 4]]), [3, 2, 3, 4]);
  assert.deepEqual(pay([["child", 0, 0], ["child", 1, 1], ["child", 1, 2], ["child", 2, 4]]), [5, 0, 0, 5]);
  assert.deepEqual([pays(at("home", [["fisher", 1, 2]]))[0], pays(at("eel", [["fisher", 1, 2]]))[0]], [2, 4]);
  assert.equal(pay([["goose", 1, 2], ["baker", 1, 1]])[1], 0); // a goose is a goose
});

test("balloons lift their side, and a pilot lets the boat lean further", () => {
  const up = sit([["balloonist", 1, 4]]);
  assert.deepEqual([up.lean, up.load], [-4, -2]);
  assert.equal(limit(up), 6); // no more than an empty boat
  assert.equal(limit(sit([["pilot", 1, 2]])), 6 + STEADY);
  assert.deepEqual(sit([["pilot", 1, 2], ["smith", 0, 0]]).drops.length, 1); // 8 of 7
});

test("a cat has one seat in mind: the one beside the most people", () => {
  const seatOf = (boat) => places(boat, "cat").map((one) => seatsOf(one)[0]);
  assert.deepEqual(seatOf(EMPTY), [0]);
  assert.deepEqual(seatOf(sit([["clerk", 1, 1], ["clerk", 0, 2]])), [1]);
  assert.deepEqual(seatOf(at("isle", [["clerk", 2, 4]])), [9]); // where there's no seat there's nobody to sit beside
  for (const states of AFAR.isle) for (const g of states) if (g.stage === "seat" && g.queue[g.at] === "cat") assert.equal(places(g.boat, "cat").length, 1);
});

test("each landing's boat is as it's said to be", () => {
  const boats = Object.fromEntries(["home", ...LAMPS].map((from) => [from, emptyBoat(from)]));
  const bears = Object.fromEntries(Object.entries(boats).map(([from, boat]) => [from, limit(boat) - 6]).filter(([, more]) => more));
  assert.deepEqual(bears, { yard: -3, rock: 1, eel: 2, isle: 2 });
  for (const [from, more] of Object.entries(bears)) assert.match(words.PLACES[from].about, new RegExp(`lean ${Math.abs(more)} ${more < 0 ? "less" : "more"} than yours`));
  assert.deepEqual([boats.eel.drops, boats.fair.lean, seatsOf(boats.rock.taken), seatsOf(boats.isle.taken)], [["leak"], 3, [7], [2, 7, 12]]);
  // Every crossing begins with it so, not only the first.
  for (const from of LAMPS) for (const states of AFAR[from]) for (const g of states) if (g.stage === "seat" && !g.boat.who.length) assert.deepEqual(g.boat, boats[from]);
});

test("the waves at each landing are as they're said to be", () => {
  const now = (from, crossing, aboard, lean = 0) => oneIn({ crossing, boat: { ...emptyBoat(from), lean, who: Array(aboard) } });
  assert.deepEqual([5, 6, 7, 12].map((n) => now("mill", 0, n)), [Infinity, 1, Infinity, 1]);
  assert.deepEqual([[1, 4], [1, 5], [2, 3], [2, 4]].map(([c, n]) => now("mill", c, n)), [1, Infinity, 1, Infinity]);
  assert.equal(now("yard", 2, 9), Infinity);
  assert.deepEqual([now("light", 0, 1), now("light", 1, 8), now("light", 2, 12)], [14, 3, 2]);
  assert.deepEqual([0, 1, 2].map((c) => [now("home", c, 3), now("sands", c, 3), now("eel", c, 3)]), [[12, 6, 20], [8, 4, 14], [5, 3, 9]]);
  assert.deepEqual([waveBrings({ ...emptyBoat("sands"), lean: 6 }), waveBrings({ ...emptyBoat("eel"), lean: 6 })], [1, 3]);
  for (const [from, nights] of Object.entries(AFAR)) for (const states of nights) states.slice(1).forEach((g, i) => {
    if (!g.moves.endsWith(WAIT)) return;
    const n = oneIn(states[i]);
    if (n === 1) assert.ok(g.wave, from);
    if (n === Infinity) assert.equal(g.wave, 0, from);
  });
  for (const [from, { often, every, wind }] of Object.entries(LANDINGS)) for (const n of often ?? every ?? wind ?? []) assert.ok(words.PLACES[from].about.includes(String(n)) && words.PLACES[from].rule[1].includes(String(n)), `${from}, ${n}`);
});

test("what's said about the next wave is what the next wave does", () => {
  for (const nights of [WANDERS.slice(0, 60), ...Object.values(AFAR)]) for (const states of nights) for (const g of states) {
    if (g.stage !== "choose") continue;
    const { text, brings } = words.waveSays(g);
    const n = oneIn(g);
    if (n === Infinity) {
      assert.equal(brings, undefined);
      const waits = Number(text.match(/^(\d+) quiet/)?.[1]);
      if (g.from === "mill") for (let i = 0; i <= waits; i++) assert.equal(oneIn({ ...g, boat: { ...g.boat, who: Array(g.boat.who.length + i) } }), i === waits ? 1 : Infinity, text);
      else assert.equal(g.from, "yard");
    } else {
      assert.equal(brings, `brings ${words.count(waveBrings(g.boat), "drop")}.`);
      assert.match(text, n === 1 ? /steamer/ : new RegExp(`1 in ${n},`));
    }
  }
});

test("no landing pays better than another: they're different, never better", () => {
  for (const from of LAMPS) {
    const run = (who) => Array.from({ length: 200 }, (_, i) => ashore(sail(i * 7919, who, from))).reduce((a, b) => a + b) / 200;
    const [odds_, habit] = [run("odds"), run("habit")];
    assert.ok(odds_ > 79 && odds_ < 96, `${from}: ${odds_}`);
    assert.ok(habit > 57 && habit < 86 && odds_ > habit + 5, `${from}: ${habit}`);
  }
});

test("there are always two lamps in reach, until the last, and all eight can be lit in any such order", () => {
  assert.deepEqual([SHORES.length, LAMPS.length, new Set(LAMPS).size], [2, 8, 8]);
  const seen = new Set();
  const go = (lit) => {
    const key = [...lit].sort().join();
    if (seen.has(key)) return;
    seen.add(key);
    const near = inReach({ lit });
    assert.equal(near.length, Math.min(2, LAMPS.length - lit.length), key);
    for (const id of near) { assert.ok(!lit.includes(id)); go([...lit, id]); }
  };
  go([]);
  assert.ok(seen.has([...LAMPS].sort().join()));
  assert.deepEqual(inReach({ lit: SHORES[0] }), SHORES[1].slice(0, 2));
});

test("a lamp costs 100, and each after it 50 more, and takes no more than that from the purse", () => {
  assert.deepEqual(LAMPS.map((_, i) => price(i)), [100, 150, 200, 250, 300, 350, 400, 450]);
  let save = sanitizeFerry({ earned: 99 });
  assert.equal(light(save, "mill"), save); // too dear
  save = sanitizeFerry({ earned: 2200 });
  assert.ok(!canLight(save, "yard")); // out of reach
  for (const id of ["mill", "yard", "sands", "rock", "light", "eel", "fair", "isle"]) {
    const [had, cost] = [purse(save), price(save.lit.length)];
    save = light(save, id);
    assert.deepEqual([save.lit.at(-1), purse(save)], [id, had - cost]);
    assert.deepEqual(sanitizeFerry(JSON.parse(JSON.stringify(save))), save);
  }
  assert.deepEqual([purse(save), inReach(save)], [0, []]);
});

test("a regular's story goes on by a part each new night they're brought ashore", () => {
  let save = sanitizeFerry(null);
  const land = (seed, more = {}) => { save = withBoat(save, { from: "mill", seed, crossing: 0, pay: 10, regular: true, ...more }); return save.told.mill; };
  assert.equal(land(1), 1);
  assert.equal(land(1), 1); // sailed again
  assert.equal(land(1, { crossing: 1 }), 1); // or later the same night
  assert.equal(land(2, { regular: false }), 1);
  assert.equal(land(3, { pay: null }), 1); // lost
  assert.deepEqual([4, 5, 6, 7, 8].map((seed) => land(seed)), [2, 3, 4, 5, 5]);
  assert.deepEqual(save.done.map((d) => d.told), [1, undefined, undefined, 2, 3, 4, 5, undefined]);
  // The same number from another landing is another night.
  assert.deepEqual([withBoat(save, { seed: 1, crossing: 0, pay: 3, regular: true }).told, save.done.length], [{ mill: 5, home: 1 }, 8]);
});

test("the regular is the first of their kind to board in a night, and no other", () => {
  let [aboard, not] = [0, 0];
  for (const states of EVERYWHERE) {
    const over = states.at(-1);
    const landed = states.filter((g) => g.stage === "ashore");
    const with_ = landed.filter(regularAboard);
    const first = over.queue.indexOf(REGULARS[over.from].kind);
    assert.equal(with_.length, first >= 0 && first < over.at ? 1 : 0);
    if (with_.length) { aboard++; assert.ok(with_[0].at > first && with_[0].at - with_[0].boat.who.length <= first); } else not++;
  }
  assert.ok(aboard > 500 && not > 5);
});

test("nine regulars, each with a story in five short parts, and everywhere has a name and a spot", () => {
  assert.deepEqual(Object.keys(REGULARS).sort(), ["home", ...LAMPS].sort());
  assert.deepEqual(Object.keys(SPOTS).sort(), ["home", ...LAMPS].sort());
  assert.deepEqual(Object.keys(words.PLACES).sort(), ["home", ...LAMPS].sort());
  for (const { parts, name } of Object.values(REGULARS)) {
    assert.equal(parts.length, PARTS);
    assert.ok(parts[0].toLowerCase().includes(name.toLowerCase()), name);
    for (const part of [...parts, ...ENDING]) { assert.ok(part.split(" ").length <= 45, part); assert.doesNotMatch(part, /[a-z]'[a-z]|"|--/, "its own quotes"); }
  }
});

test("a save from 1.64.0 is read with no lamps lit and every coin still there", () => {
  const old = { night: { seed: 9, moves: "h.", again: false }, daily: null, done: [{ seed: 3, pays: [40, null, 30] }, { seed: 4, pays: [50, 40, 20], day: "2026-12-30" }], earned: 180 };
  assert.deepEqual(sanitizeFerry(old), { ...old, lit: [], told: {}, fits: [], fit: "" });
  assert.equal(purse(sanitizeFerry(old)), 180);
});

// ---------- What's fitted to the boat ----------
test("a fitting brings two kinds of its own, and the crowd is still 34 with the landing's own passenger in it", () => {
  assert.deepEqual(Object.keys(FITTINGS), FITS);
  const brought = FITS.flatMap((fit) => Object.keys(FITTINGS[fit].brings));
  assert.deepEqual([brought.length, new Set(brought).size], [16, 16]);
  for (const from of ["home", ...LAMPS]) {
    for (const kind of brought) assert.equal(crowd(from)[kind], undefined, `${kind}: only for its fitting`);
    for (const fit of FITS) {
      const here = crowd(from, fit);
      const where = `${from}, ${fit}`;
      assert.equal(Object.values(here).reduce((a, b) => a + b), 34, where);
      assert.equal(night(5, from, fit).queue.length, 34, where);
      assert.deepEqual(brought.filter((kind) => here[kind]), Object.keys(FITTINGS[fit].brings), where);
      assert.ok(here[REGULARS[from].kind], where);
      // Nobody else comes in greater numbers for it.
      for (const [kind, many] of Object.entries(crowd(from))) assert.ok((here[kind] ?? 0) <= many, `${where}: ${kind}`);
      for (const size of [0, 1, 2]) assert.ok(Object.keys(here).filter((kind) => KINDS[kind].size === size).length <= 5, where);
    }
  }
});

test("a night with a fitting is always the same too, from one version to the next", () => {
  for (const [fit, from, seed, moves, paid] of [
    ["stove", "home", 5000, "h.m.c.l.b!|c.h.n.l.d.m.a.i.|H.k.e.d.b.o.a.m!|", [26, 33, 40]],
    ["cabin", "home", 5777, "c.h.g.o.m.K.i.d!|m.G.n.c.i.d.f.e!|h.d.g.n.b.e.a.f.i.m.c!|", [28, 37, 62]],
    ["keel", "home", 6064, "m.B.N.h.k.D!|l.c.f.m.h.g.i.b!|a.k.C.m.G.o.i.b.n!|", [49, 30, 51]],
    ["pump", "home", 77, "h.c.m.n.l.b.g.d.k.i.f!|h.c.m.l.i.g.d.k.b.e.f.|M.g.c.h.l!|", [44, null, 29]],
    ["keel", "isle", 9, "f.a.I.k.g.l.b.n!|f.a.o.d.k!|d.a.I.K!|", [39, 20, 29]],
    ["pump", "mill", 12, "m.c.o.a.j.b.g.d.h.l.n!|h.c.m.g.n.a.d.b.i.l!|h.c.m.g.i!|", [46, 33, 16]],
    ["clock", "home", 5000, "c.h.m.l.e.b.g!|h.i.l.m.e.A.n.g.d.j.c!|h.m.c.i.g.D!|", [33, 51, 31]],
    ["sail", "home", 5777, "j.f.g.m.n.k.d.a.e.B.l.h.i!|o.k.f!|c.m.h.g.n.k!|", [57, 19, 31]],
    ["table", "home", 6064, "m.c.h.i.g.d.f!|h.i.f.e.M.g.b.c!|h.l.d.g.i.f.j.M.b!|", [25, 37, 40]],
    ["pen", "home", 77, "h.n.m.l.d.c.i.b.o.g!|h.c.m.l.k.j.n.f.d.o.g.i!|G.d.n.l.c.k!|", [39, 41, 15]],
    ["table", "isle", 9, "i.d.n.f.g.j.K.e.b.a|i.K.o.b.e!|i.d.f.g.o!|", [null, 20, 18]],
    ["sail", "rock", 12, "g.i.c.m.o.l.e.k.a.n!|g.d.M.b.j.c.a.e.K.o.i.f!|c.o.a.k!|", [39, 47, 24]],
  ]) {
    const g = replay(seed, moves, from, fit);
    assert.deepEqual([g.stage, g.fit, g.moves, g.landed.map((l) => l.pay)], ["over", fit, moves, paid], fit);
    assert.equal(sail(seed, "odds", from, fit).moves, moves);
  }
});

test("everybody who comes for a fitting pays as they say they do", () => {
  const with_ = (fit, people) => sit(people, emptyBoat("home", fit));
  const pay = (fit, people) => pays(with_(fit, people));
  // The stove is left of the middle.
  assert.equal(emptyBoat("home", "stove").taken, 1 << 6);
  assert.deepEqual(pay("stove", [["swimmer", 0, 1], ["swimmer", 1, 2], ["swimmer", 2, 4]]), [8, 8, 1]);
  assert.deepEqual(pay("stove", [["snowman", 0, 3]]), [9]);
  assert.deepEqual(pay("stove", [["snowman", 0, 3], ["clerk", 0, 2], ["clerk", 0, 4]])[0], 5);
  assert.equal(pay("stove", [["snowman", 1, 0]])[0], 0);
  assert.equal(pay("stove", [["child", 1, 0]])[0], 5); // a stove isn't company
  assert.deepEqual(pay("cabin", [["duchess", 0, 4], ["duchess", 1, 4], ["poodle", 0, 3], ["poodle", 2, 0]]), [10, 1, 6, 2]);
  assert.deepEqual(pay("keel", [["elephant", 0, 0], ["mouse", 1, 1], ["elephant", 2, 3]]), [0, 3, 18]);
  assert.deepEqual([limit(emptyBoat("home", "keel")), limit(emptyBoat("yard", "keel"))].map((n, i) => n - limit(emptyBoat(["home", "yard"][i]))), [2, 2]);
  assert.equal(pay("pump", [["bride", 1, 2]])[0], 14);
  assert.equal(pays({ ...with_("pump", [["bride", 1, 2]]), drops: ["wave"] })[0], 0);
});

test("a judge wants the boat to themselves and a reveller wants it full", () => {
  const boat = (people) => sit(people, emptyBoat("home", "clock"));
  const crew = [0, 1, 2, 3, 4].flatMap((col) => [["clerk", 1, col], ["clerk", 2, col]]);
  assert.equal(pays(boat([["judge", 0, 2], ...crew.slice(0, 7)]))[0], 12); // eight aboard
  assert.equal(pays(boat([["judge", 0, 2], ...crew.slice(0, 8)]))[0], 0);
  // A reveller pays for those there before them, whoever comes after.
  assert.deepEqual(pays(boat([["reveller", 0, 0], ["clerk", 0, 4], ["clerk", 2, 2], ["reveller", 1, 2], ["clerk", 1, 3]])), [0, 2, 2, 3, 2]);
});

test("a pirate and an acrobat pay by the lean as they sit, whatever it does later, and a sail keeps a wave to one drop", () => {
  const boat = (people) => sit(people, emptyBoat("home", "sail"));
  assert.deepEqual(pays(boat([["pirate", 1, 4]])), [12]); // 6 to the right
  assert.deepEqual(pays(boat([["smith", 1, 0], ["pirate", 1, 4]])), [5, 4]); // 8 to the left, and back to 2
  assert.deepEqual(pays(boat([["pirate", 1, 4], ["pirate", 1, 0]])), [12, 0]); // the first keeps what it had
  assert.deepEqual(pays(boat([["acrobat", 1, 2], ["smith", 1, 1]])), [8, 5]);
  assert.deepEqual(pays(boat([["acrobat", 1, 1], ["clerk", 1, 3]])), [2, 2]);
  const leaning = boat([["pirate", 1, 0]]);
  assert.deepEqual([leaning.lean, waveBrings(leaning), waveBrings({ ...leaning, fit: "" })], [-6, 1, 3]);
  // Every landing's waves are one drop with it, at every step of a night.
  for (const states of FITTED) for (const g of states) if (g.fit === "sail" && g.wave) assert.equal(g.wave, 1);
});

test("everybody at the long table is beside everybody else at it, for better or worse", () => {
  const [plain, boat] = ["", "table"].map((fit) => (people) => sit(people, emptyBoat("home", fit)));
  const ends = [["twin", 1, 0], ["twin", 1, 4]];
  assert.deepEqual([pays(plain(ends)), pays(boat(ends))], [[1, 1], [4, 4]]);
  assert.deepEqual(pays(boat([["goose", 1, 0], ["clerk", 1, 4], ["clerk", 0, 4], ["goose", 1, 2]])), [3, 0, 2, 3]);
  assert.deepEqual(pays(boat([["goose", 1, 0], ["clerk", 1, 4], ["inspector", 1, 2]])), [3, 2, 2]);
  assert.equal(boat([["goat", 0, 0], ["inspector", 1, 0], ["goat", 1, 4]]).drops.length, 0);
  // A cook counts the kinds, not the people, and a neighbour in front of the table is one too.
  assert.equal(pays(boat([["cook", 1, 2], ["clerk", 1, 0], ["clerk", 1, 4], ["twin", 1, 1], ["fiddler", 0, 2], ["baker", 0, 0]]))[0], 6);
  // A granny waits for the last seat at it.
  const four = [["granny", 1, 0], ["clerk", 1, 1], ["clerk", 1, 2], ["clerk", 1, 3]];
  assert.deepEqual([pays(boat(four))[0], pays(boat([...four, ["clerk", 1, 4]]))[0]], [2, 12]);
  assert.deepEqual([pays(boat([["granny", 0, 0], ...four.slice(1), ["clerk", 1, 0], ["clerk", 1, 4]]))[0], pays(plain([...four, ["clerk", 1, 4]]))[0]], [2, 2]);
});

test("a goat in the pen doesn't fight and a goose in it bothers nobody, but the pen is free", () => {
  const [plain, boat] = ["", "pen"].map((fit) => (people) => sit(people, emptyBoat("home", fit)));
  const goats = [["goat", 2, 0], ["goat", 2, 4]];
  assert.deepEqual([plain(goats).drops.length, boat(goats).drops.length, boat([...goats].reverse()).drops.length], [3, 0, 0]);
  assert.equal(boat([...goats, ["goat", 0, 2]]).drops.length, 3); // two outside it
  assert.deepEqual(pays(boat(goats)), [0, 4]);
  assert.deepEqual(pays(boat([["goose", 2, 0], ["clerk", 1, 0]])), [0, 2]);
  assert.deepEqual(pays(boat([["clerk", 2, 0]])), [2]); // anybody else may sit there and pay
  // A farmer counts them all, and a fox only those outside it.
  assert.deepEqual(pays(boat([["farmer", 1, 2], ["goat", 2, 0], ["goose", 0, 4], ["fox", 2, 2]])), [4, 0, 3, 0]);
  assert.deepEqual(pays(boat([["farmer", 1, 2], ["goat", 2, 0], ["fox", 2, 2]])), [2, 0, 8]);
});

test("the rules on the boat say what the fitting changes, and never the wrong thing about a wave", () => {
  for (const from of ["home", ...LAMPS]) {
    for (const fit of FITS) {
      const said = words.rulesAt(from, fit);
      assert.deepEqual(said[0], words.FITTED[fit].rule);
      assert.equal(JSON.stringify(said).includes("one more for every 3 of lean"), fit !== "sail" && JSON.stringify(words.rulesAt(from)).includes("one more for every 3 of lean"), `${from}, ${fit}`);
    }
  }
});

test("a plumber pumps one drop out before they sit, and what comes in then still counts", () => {
  const wet = { ...emptyBoat("home", "pump"), drops: ["wave", "lean", "lean"] };
  const dry = seat(wet, "plumber", 1 << 7);
  assert.deepEqual([dry.drops, letIn(wet, dry)], [["wave", "lean"], []]);
  assert.deepEqual(seat(emptyBoat("home", "pump"), "plumber", 1 << 7).drops, []); // none to pump
  const tipped = sit([["smith", 0, 0]], emptyBoat("home", "pump")); // 8 of 5: three drops
  const after = seat(tipped, "plumber", 1 << 5);
  assert.deepEqual([tipped.drops.length, after.drops.length, letIn(tipped, after).length], [3, 9, 7]);
  // At every step of a night with a pump, the drops are those there were, less the one, and those let in.
  let out = 0;
  for (const states of FITTED) for (let i = 1; i < states.length; i++) {
    const [was, now] = [states[i - 1], states[i]];
    if (was.stage !== "seat") continue;
    const less = was.queue[was.at] === "plumber" && was.boat.drops.length ? 1 : 0;
    assert.equal(now.boat.drops.length, was.boat.drops.length - less + letIn(was.boat, now.boat).length);
    out += less;
  }
  assert.ok(out > 5);
});

test("a fitting costs 150, and each after it 50 more, from the same purse as the lamps", () => {
  assert.deepEqual(FITS.map((_, had) => fitPrice(had)), [150, 200, 250, 300, 350, 400, 450, 500]);
  let save = { ...sanitizeFerry(null), earned: 149 };
  assert.equal(canFit(save, "stove"), false);
  assert.equal(fitOut(save, "stove"), save);
  save = fitOut({ ...save, earned: 450 }, "keel");
  assert.deepEqual([save.fits, save.fit, purse(save)], [["keel"], "keel", 300]); // it goes straight on
  assert.equal(fitOut(save, "keel"), save);
  save = light(save, "mill");
  assert.equal(purse(save), 200);
  save = fitOut(save, "stove");
  assert.deepEqual([save.fits, save.fit, purse(save), canFit(save, "pump"), save.earned], [["keel", "stove"], "stove", 0, false, 450]);
  assert.equal(canFit({ ...save, earned: 9000 }, "oven"), false);
  // A night with a fitting is a night of its own, and pays once like any other.
  save = withBoat(save, { fit: "stove", seed: 5, crossing: 0, pay: 10 });
  save = withBoat(save, { seed: 5, crossing: 0, pay: 20 });
  save = withBoat(save, { fit: "stove", seed: 5, crossing: 0, pay: 99 });
  assert.deepEqual([save.done, save.earned], [[{ fit: "stove", seed: 5, pays: [10] }, { seed: 5, pays: [20] }], 480]);
  assert.equal(findNight(save, { from: "home", fit: "stove", seed: 5 }), save.done[0]);
});

test("a fitting pays a little better if you think, and never makes the choice for you", () => {
  const mean = (who, from, fit) => Array.from({ length: 100 }, (_, i) => ashore(sail(i * 7919, who, from, fit))).reduce((a, b) => a + b) / 100;
  const all = ["home", ...LAMPS];
  const over = (who, fit) => all.reduce((sum, from) => sum + mean(who, from, fit), 0) / all.length;
  const [plain, plainHabit] = [over("odds", ""), over("habit", "")];
  for (const fit of FITS) {
    const [odds_, habit] = [over("odds", fit), over("habit", fit)];
    assert.ok(odds_ > plain * 1.02 && odds_ < plain * 1.25, `${fit}: ${odds_} for ${plain}`);
    assert.ok(odds_ > habit + 8, `${fit}: ${habit}`);
    assert.ok(habit < plainHabit * 1.3, `${fit}: ${habit} for ${plainHabit}`);
  }
});

// ---------- Looks ----------
test("three looks, each by evening and after dark, with every colour the screen asks for", () => {
  const css = source("ferry/looks.css");
  const asked = new Set([...source("ferry/ferry.css").matchAll(/var\((--lf-[a-z-]+)/g)].map(([, name]) => name));
  for (const own of ["--lf-seat"]) asked.delete(own); // a size
  // The map is as dark by day.
  for (const { id } of LOOKS) for (const name of [...asked].filter((n) => n.startsWith("--lf-map-"))) assert.match(css.slice(css.indexOf(`\n.lf-art[data-look="${id}"] {`)).split("\n}")[0], new RegExp(`${name}:`), `${id} has no ${name}`);
  for (const name of [...asked]) if (name.startsWith("--lf-map-")) asked.delete(name);
  const block = (start) => { const at = css.indexOf(start); assert.ok(at >= 0, start); return css.slice(at, css.indexOf("\n}", at)); };
  assert.equal(LOOKS.length, 3);
  for (const { id } of LOOKS) {
    const evening = block(`\n:is(.lf, .lf-art)[data-look="${id}"] {`);
    const dark = block(`\n[data-theme="dark"] :is(.lf, .lf-art)[data-look="${id}"] {`);
    for (const name of asked) assert.ok(evening.includes(`${name}:`), `${id} has no ${name}`);
    for (const name of ["--lf-bg", "--lf-ink", "--lf-soft", "--lf-paper"]) assert.ok(dark.includes(`${name}:`), `${id} after dark has no ${name}`);
  }
  // Nothing here can reach another game: every rule is about one of this game's own parts.
  const rules = css.replace(/\/\*[\s\S]*?\*\//g, "").match(/^[^\s@}][^{]*(?= \{)/gm);
  assert.ok(rules.length > 100);
  for (const rule of rules) assert.match(rule, /\.lf\b/, rule);
});

test("without a choice, or with one that no longer exists, it's Lamplight with everybody playing", () => {
  assert.deepEqual([lookNow(), soundNow()], ["lamp", "band"]);
  assert.equal(soundOf("gone").id, "band");
});

// ---------- Sound ----------
const round = (kind, boat) => Array.from({ length: ROUND }, (_, i) => beat(kind, i, boat));
const voices = (notes) => notes.flat().map((n) => n.play);
const many = (list, one) => list.filter((x) => x === one).length;

test("the tune fills its sixteen bars, and its second line keeps to the chord", () => {
  assert.equal(CHORDS.length, 16);
  assert.equal(LINE.reduce((sum, { beats }) => sum + beats, 0), ROUND);
  for (const { on, note, under } of LINE) {
    assert.ok(note - under >= 3 && note - under <= 14, `${note} over ${under}`);
    assert.ok(CHORDS[Math.floor(on / 3)].some((c) => (under - c) % 12 === 0));
  }
});

test("each fiddler aboard adds a line, and nobody else is heard unless everybody plays", () => {
  const bows = [0, 1, 2, 3].map((fiddler) => many(voices(round("fiddles", { aboard: { fiddler } })), "fiddle"));
  assert.deepEqual(bows, [0, LINE.length, LINE.length * 2, LINE.length * 2 + 16]);
  const all = Object.fromEntries(Object.keys(KINDS).map((kind) => [kind, 1]));
  assert.deepEqual(round("fiddles", { aboard: all }), round("fiddles", { aboard: { fiddler: 1 } }));
  const alone = voices(round("band", {})).length;
  for (const kind of Object.keys(KINDS)) assert.ok(voices(round("band", { aboard: { [kind]: 1 } })).length > alone, `${kind} has a part`);
});

test("just water has no tune, creaks more the further it leans, and has a buoy when it's rough", () => {
  const calm = round("water", { aboard: { fiddler: 3, goose: 2 } });
  assert.deepEqual([...new Set(voices(calm))].sort(), ["creak", "horn", "plink"]);
  assert.ok(voices(round("water", { crossing: 2 })).includes("bell"));
  const loudest = (lean) => Math.max(...round("water", { lean }).flat().filter((n) => n.play === "creak").map((n) => n.loud));
  assert.ok(loudest(-5) > loudest(1));
});

test("every passenger says something as they sit, and every drop is heard", () => {
  for (const kind of Object.keys(KINDS)) assert.ok(heard("sit", { kind }).notes.length >= 3, kind);
  for (const cause of ["wave", "lean", "goats"]) for (const drops of [1, 2, 3, 4]) assert.equal(many(voices(heard(cause, { drops }).notes), "drop"), drops, `${cause}, ${drops}`);
  const lost = heard("wave", { drops: 2, lost: true });
  assert.ok(lost.lost && lost.room > heard("wave", { drops: 2 }).room);
  assert.ok(voices(lost.notes).includes("sorry"));
});

test("sound.js can play everything the tune asks for, and it's all in earshot", () => {
  const known = new Set([...source("ferry/sound.js").matchAll(/^ {2}([a-z]+)(?:\(t, to|: \(t, to)/gm)].map(([, name]) => name));
  const crews = [{}, Object.fromEntries(Object.keys(KINDS).map((kind) => [kind, 3]))];
  const notes = [
    ...SOUNDS.flatMap(({ id }) => crews.flatMap((aboard) => [0, 1, 2].flatMap((crossing) => round(id, { aboard, crossing, lean: 4 }).flat()))),
    ...Object.keys(KINDS).flatMap((kind) => heard("sit", { kind }).notes),
    ...["try", "next", "on", "cast", "lamp", "fit"].flatMap((what) => heard(what).notes), ...["wave", "lean", "goats"].flatMap((what) => heard(what, { drops: 4, lost: true }).notes),
  ];
  for (const note of notes) {
    assert.ok(known.has(note.play), note.play);
    assert.ok(note.at >= 0 && Number.isFinite(note.at));
    if ("loud" in note) assert.ok(note.loud > 0 && note.loud <= 0.45, JSON.stringify(note));
    if ("secs" in note) assert.ok(note.secs > 0 && note.secs < 4 * BEAT * 3);
  }
});
