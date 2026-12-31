// Last Ferry: the rules, the pretend skippers, codes and the save.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { CAST, CHANCE, COLS, CROSSINGS, DROPS, EMPTY, KINDS, ON, SEATS, WAIT, ashore, extra, isLost, limit, move, moveTo, night, pays, places, pot, random, replay, seat, seatIn, seatsOf, waveBrings, withWave } from "../../app/ferry/rules.js";
import { best, couldBe, instead, lastChoice, odds, sail } from "../../app/ferry/skippers.js";
import { fromCode, nightOf, toCode } from "../../app/ferry/code.js";
import { NIGHTS, sanitizeFerry, withBoat } from "../../app/ferry/save.js";
import * as words from "../../app/ferry/words.js";
import { BEAT, CHORDS, LINE, ROUND, SOUNDS, beat, heard, soundOf } from "../../app/ferry/tune.js";
import { LOOKS, lookNow, soundNow } from "../../app/ferry/looks.js";

const app = fileURLToPath(new URL("../../app/", import.meta.url));
const source = (path) => readFileSync(app + path, "utf8");
const files = readdirSync(`${app}ferry`);

// People put in seats by row and column (from 0), in order: [["goat", 0, 1], …].
const sit = (people, boat = EMPTY) => people.reduce((b, [kind, row, col]) => seat(b, kind, (KINDS[kind].wide ? 3 : 1) << (row * COLS + col)), boat);
// A night with everybody somewhere at random, waiting whenever there's a choice.
function wander(seed) {
  const r = random(seed ^ 0xabcdef);
  const states = [night(seed)];
  while (states.at(-1).stage !== "over") {
    const g = states.at(-1);
    const open = g.stage === "seat" ? places(g.boat, g.queue[g.at]) : [];
    states.push(move(g, g.stage === "seat" ? moveTo(open[Math.floor(r() * open.length)]) : g.stage === "choose" ? (r() < 0.12 ? CAST : WAIT) : ON));
  }
  return states;
}
const WANDERS = Array.from({ length: 400 }, (_, i) => wander(i * 9973));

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
  assert.deepEqual([0, 3, 4, 11, 24, 28].map((load) => limit({ load })), [6, 6, 5, 4, 0, -1]);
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
  assert.deepEqual([0, -2, 3, -5, 6].map((lean) => waveBrings({ lean })), [1, 1, 2, 2, 3]);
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
  for (const states of WANDERS) {
    for (const g of states) {
      assert.ok(Number.isInteger(g.boat.lean), "leans by whole steps");
      assert.equal(g.boat.taken, g.boat.who.reduce((all, p) => all + p.at, 0));
      assert.equal(g.boat.load, g.boat.who.reduce((all, p) => all + KINDS[p.kind].weight, 0));
      if (g.stage === "choose" || g.stage === "seat") assert.ok(!isLost(g.boat) && g.at < g.queue.length);
      if (g.stage === "seat") assert.ok(places(g.boat, g.queue[g.at]).length);
    }
    const over = states.at(-1);
    assert.equal(over.at, over.landed.reduce((all, b) => all + b.aboard, 0));
    assert.deepEqual(replay(over.seed, over.moves), over);
    for (const { how, pay } of over.landed) { ends.add(how); assert.equal(pay === null, ["wave", "goats", "lean"].includes(how)); }
  }
  assert.deepEqual([...ends].sort(), ["cast", "goats", "lean", "wave"]);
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
  let casts = 0;
  for (const states of WANDERS) for (const g of states) {
    if (g.stage !== "ashore") continue;
    const was = lastChoice(g);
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
  assert.ok(casts > 300);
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
    assert.equal(fromCode(code), seed);
    assert.equal(fromCode(` ${code.toLowerCase().replace("-", " ")} `), seed);
  }
  assert.equal(fromCode(toCode(6064).replace(/0/g, "o").replace(/1/g, "l")), 6064);
  const LETTERS = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
  for (const seed of [77, 6064, 4000000]) {
    const code = toCode(seed).replace("-", "");
    for (let i = 0; i < 6; i++) {
      for (const c of LETTERS) if (c !== code[i]) assert.equal(fromCode(code.slice(0, i) + c + code.slice(i + 1)), null);
      if (i && code[i] !== code[i - 1]) assert.equal(fromCode(code.slice(0, i - 1) + code[i] + code[i - 1] + code.slice(i + 1)), null);
    }
  }
  for (const odd of ["", "ABC", "ABC-DEFG", "ABC-DE!", null, undefined, 12]) assert.equal(fromCode(odd), null);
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
    const save = { night: { seed: 3 * 9973, moves, again: false }, daily: { day: "2026-12-31", seed: 4, moves, again: true }, done: [{ seed: 3, pays: [4, null, 0] }, { seed: 4, pays: [9], day: "2026-12-30" }], earned: 500 };
    assert.deepEqual(sanitizeFerry(JSON.parse(JSON.stringify(save))), save);
  }
});

test("a broken save loses only what's broken, and never a coin", () => {
  const empty = { night: null, daily: null, done: [], earned: 0 };
  for (const odd of [null, undefined, 5, "x", [], { night: 1, daily: [], done: {}, earned: "9" }, { night: { seed: -1, moves: "" } }, { night: { seed: NIGHTS, moves: "" } }, { night: { seed: 1, moves: "a?" } }, { night: { seed: 1, moves: "a".repeat(121) } }, { daily: { day: "2026-13-99", seed: 1, moves: "" } }, { earned: -4 }, { earned: 1.5 }]) assert.deepEqual(sanitizeFerry(odd), empty);
  const good = { seed: 2, pays: [10, 11, 12] };
  const kept = sanitizeFerry({ night: { seed: 1, moves: "a.", more: 1 }, done: [good, { ...good, pays: [99] }, { seed: 3, pays: [] }, { seed: 4, pays: [1, 2, 3, 4] }, { seed: 5, pays: ["1"] }, { seed: 6, pays: [5], day: "soon", more: 1 }, null], earned: 3 });
  assert.deepEqual(kept, { night: { seed: 1, moves: "a.", again: false }, daily: null, done: [good, { seed: 6, pays: [5] }], earned: 38 });
  const many = sanitizeFerry({ done: Array.from({ length: 2500 }, (_, i) => ({ seed: i, pays: [1] })), earned: 9000 });
  assert.deepEqual([many.done.length, many.done.at(-1).seed, many.earned], [2000, 2499, 9000]);
});

test("everybody aboard has a drawing and is said what they pay", () => {
  const art = source("ferry/art.js");
  assert.deepEqual(Object.keys(words.WHO).sort(), Object.keys(KINDS).sort());
  assert.deepEqual([...words.EVERYBODY].sort(), Object.keys(KINDS).sort());
  for (const kind of Object.keys(KINDS)) assert.match(art, new RegExp(`^  ${kind}: `, "m"));
  assert.equal(DROPS, 4);
  assert.equal(SEATS, 15);
  assert.doesNotMatch(files.map((f) => source(`ferry/${f}`)).join(""), /style="|<script|innerHTML/);
});

test("what's said matches the rules", () => {
  const said = JSON.stringify(words.RULES);
  assert.match(said, new RegExp(CHANCE.map((n) => `1 in ${n}`).join(".*")));
  assert.match(words.WHO.gambler, /every gambler/);
  assert.equal(words.cameIn(["wave", "wave"]), "A wave: 2 drops in.");
  assert.equal(words.cameIn(["lean", "goats", "goats", "goats"]), "The goats fought: 4 drops in.");
  assert.equal(words.atStake(1, 19), "One more loses all 19 coins.");
  assert.equal(words.atStake(3, 1), "3 more lose all 1 coin.");
  for (const text of Object.values(words).flatMap((v) => JSON.stringify(v) ?? "")) assert.doesNotMatch(text, /[a-z]'[a-z]|undefined|NaN/, "its own quotes");
});

test("the game loads only when it's opened, stays within 140 KB, and shares only what builds a page", () => {
  assert.doesNotMatch(source("ferry/save.js"), /^import/m);
  const shell = source("app.js").match(/^import .*$/gm).filter((line) => line.includes("/ferry/"));
  assert.deepEqual(shell.map((line) => line.match(/"(.+)"/)[1]), ["./ferry/save.js"]);
  assert.ok(files.reduce((sum, f) => sum + statSync(`${app}ferry/${f}`).size, 0) < 140_000 /* three looks and three sounds */);
  for (const f of files.filter((name) => name.endsWith(".js"))) {
    const text = source(`ferry/${f}`);
    for (const [, from] of text.matchAll(/from "([^"]+)"/g)) assert.match(from, f === "main.js" || f === "sound.js" ? /^\.\/[a-z]+\.js$|^\.\.\/quiet\/(dom|ring)\.js$|^\.\.\/game\/audio\.js$/ : /^\.\/[a-z]+\.js$|^\.\.\/quiet\/dom\.js$/, f);
    if (!["main.js", "play.js", "save.js", "sound.js"].includes(f)) assert.doesNotMatch(text, /Math\.random|Date\b|localStorage|setTimeout/, `${f} is pure`);
  }
});

// ---------- Looks ----------
test("three looks, each by evening and after dark, with every colour the screen asks for", () => {
  const css = source("ferry/looks.css");
  const asked = new Set([...source("ferry/ferry.css").matchAll(/var\((--lf-[a-z-]+)/g)].map(([, name]) => name));
  for (const own of ["--lf-seat"]) asked.delete(own); // a size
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
    ...["try", "next", "on", "cast"].flatMap((what) => heard(what).notes), ...["wave", "lean", "goats"].flatMap((what) => heard(what, { drops: 4, lost: true }).notes),
  ];
  for (const note of notes) {
    assert.ok(known.has(note.play), note.play);
    assert.ok(note.at >= 0 && Number.isFinite(note.at));
    if ("loud" in note) assert.ok(note.loud > 0 && note.loud <= 0.45, JSON.stringify(note));
    if ("secs" in note) assert.ok(note.secs > 0 && note.secs < 4 * BEAT * 3);
  }
});
