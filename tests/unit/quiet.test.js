// Quiet Hours: the rules of sound, a proof of every puzzle, its save and words.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { BARK, BEHIND, CLOCK_REACH, COLS, HIGH, ICE, LATEST, LOW, ROWS, STRIDE, TOGETHER, along, at, bed, dryUntil, dueAt, fromBed, groundOf, hear, judge, mapsOf, soundsOf, startOf, travel, wakes } from "../../app/quiet/sound.js";
import { CHAPTERS, TOWNS, atHour, hoursIn } from "../../app/quiet/towns.js";
import { LEDGER } from "../../app/quiet/after.js";
import { SIGNS, townArt } from "../../app/quiet/art.js";
import { earOf, frameOf } from "../../app/quiet/hub.js";
import { LOOKS, lookOf } from "../../app/quiet/looks.js";
import { PEOPLE } from "../../app/quiet/people.js";
import { pitch, score } from "../../app/quiet/ring.js";
import { ALMANAC, INTRO, LASTPAGE, NOTES } from "../../app/quiet/later.js";
import { CHOICES, FOUND, LETTER, MORNING, REPORTS, SLIPS, STRAY } from "../../app/quiet/story.js";
import { ACROSS, AFTER, DOWN, LATER, LIGHTS, PARTS, PLACES } from "../../app/quiet/tolling.js";
import { openIds, sanitizeQuiet, solved } from "../../app/quiet/save.js";
import { FIND, PAGES, SQUARE, THAW, allOf, chaptersOf, doubt, isFinding, isOver, openNow } from "../../app/quiet/stray.js";
import { arrivals, atWindow, bellName, halves, hintsOf, lateness, result, where, whoIs } from "../../app/quiet/words.js";
import { parseHex } from "../../app/themes.js";
import { prove, proveWhole } from "../../scripts/quiet/check.mjs";
import { WITNESSES, heardAt as reported, placesLeft } from "../../scripts/quiet/stray.mjs";

const app = fileURLToPath(new URL("../../app/", import.meta.url));
const files = readdirSync(`${app}quiet`);
const read = (f) => readFileSync(`${app}${f}`, "utf8");
const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
// The whole story, and then what comes after it.
const STORY = TOWNS.slice(0, 68);
const EVERY = [...TOWNS, ...LEDGER];
const viewsOf = (town) => Array.from({ length: hoursIn(town) }, (_, h) => atHour(town, h));
const answerOf = (town) => town.answer.map(([tower, late]) => ({ tower, late }));

// ---------- Sound ----------
test("sound spreads in rings: over open ground it takes a tick to a step, whichever way it goes", () => {
  const map = travel(groundOf([]), [3.5, 4.5]);
  for (const to of [[6.5, 4.5], [3.5, 8.5], [6, 7], [1, 2], [0.5, 0.5], [5.5, 1.25]]) {
    const straight = apart([3.5, 4.5], to);
    // A place is heard from the middle of its cell, which is up to 0.09 away.
    assert.ok(Math.abs(at(map, to) - straight) < 0.09 + 0.015 * straight, `${to}: ${at(map, to).toFixed(2)} for ${straight.toFixed(2)}`);
  }
});

test("the rings stay round: nowhere on open ground is a time more than 1.5% out", () => {
  for (const from of [[3.5, 4.5], [1.25, 6.5]]) {
    const map = travel(groundOf([]), from);
    for (let y = 0.0625; y < ROWS; y += 0.125) for (let x = 0.0625; x < COLS; x += 0.125) {
      const straight = apart(from, [x, y]);
      assert.ok(Math.abs(at(map, [x, y]) - straight) <= 0.015 * straight, `${x},${y} from ${from}`);
    }
  }
});

test("sound goes round walls, not through them, and takes as long back as there", () => {
  const walls = [[2, 4, 3, 0.5]];
  const ground = groundOf(walls);
  const [above, below] = [[3.5, 3], [3.5, 5.5]];
  const there = at(travel(ground, above), below);
  const round = 2 * Math.hypot(1.5, 1) + 0.5;
  assert.ok(Math.abs(there - round) < 0.2, `${there.toFixed(2)} round the end, ${round.toFixed(2)} by ruler`);
  assert.ok(Math.abs(there - at(travel(ground, below), above)) < 0.12);
  assert.equal(at(travel(ground, above), [3.5, 4.25]), Infinity, "nothing inside a wall");
});

const open = (bells, towers = [[1, 4.5], [6, 4.5]]) => ({ walls: [], clock: [3.5, 1.5], towers, bells: bells.map((voice) => ({ voice, reach: 4.75 })), houses: [] });
const heardAt = (town, plan, place) => { const maps = mapsOf(town); return hear(maps, soundsOf(town, plan, maps), { place }); };

test("a low bell cancels the clock where they arrive together, and only there", () => {
  const town = open([LOW], [[3.5, 7.5]]);
  const plan = [{ tower: 0, late: 0 }];
  assert.equal(wakes(mapsOf(town), soundsOf(town, plan), { place: [3.5, 4.5] }), null, "halfway between them");
  assert.ok(wakes(mapsOf(town), soundsOf(town, plan), { place: [3.5, 5.5] }) < 2.2, "nearer the bell, the bell is heard first");
  assert.ok(wakes(mapsOf(town), soundsOf(town, [{ tower: 0, late: 1 }]), { place: [3.5, 5] }) === null, "a tick late, the calm is half a step nearer the bell");
});

test("a high bell can't cancel the clock, but it can cancel a low bell", () => {
  const two = open([HIGH], [[3.5, 7.5]]);
  assert.notEqual(wakes(mapsOf(two), soundsOf(two, [{ tower: 0, late: 0 }]), { place: [3.5, 4.5] }), null);
  const far = { ...open([LOW, HIGH], [[1, 8], [6, 8]]), clock: [3.5, 0.75] };
  const heard = heardAt(far, [{ tower: 0, late: 1 }, { tower: 1, late: 1 }], [3.5, 8]);
  assert.deepEqual(heard.map((s) => [s.bell, s.gone !== null]).sort(), [[0, true], [1, true]], "the clock doesn't reach, and they hide each other");
});

test("one bell cancels one sound: a second low bell is heard", () => {
  const town = open([LOW, LOW], [[1.75, 3.25], [5.25, 3.25]]);
  const heard = heardAt(town, [{ tower: 0, late: 0 }, { tower: 1, late: 0 }], [3.5, 3.25]);
  assert.equal(heard.length, 3);
  assert.equal(heard.filter((s) => s.gone === null).length, 1);
  for (const [i, s] of heard.entries()) if (s.gone !== null) assert.equal(heard[s.gone].gone, i, "pairs agree");
});

test("a sound stops at its reach, and a bell that isn't hung makes none", () => {
  const town = open([LOW], [[3.5, 8.5]]);
  assert.equal(soundsOf(town, [{ tower: null, late: 0 }]).length, 1);
  assert.deepEqual(heardAt(town, [{ tower: 0, late: 0 }], [3.5, 3]).map((s) => s.bell), [null], "the bell is over 4.75 steps away");
  assert.ok(CLOCK_REACH === 6);
});

// Two low bells either side of somebody in the middle, with the clock far off.
const pair = (late) => ({ ...open([LOW, LOW], [[1.5, 6], [5.5, 6]]), clock: [3.5, 0.75], late });
const heardTwice = (late, two) => { const town = pair(late); return wakes(mapsOf(town), soundsOf(town, [{ tower: 0, late: 0 }, { tower: 1, late }]), { place: [3.5, 7], two }); };

test("somebody who only hears two sounds at once hears two of one voice together, and nothing less", () => {
  assert.ok(heardTwice(0, true) > 2, "both low bells, at the same moment");
  assert.equal(heardTwice(1, true), null, "a tick apart they are two single sounds");
  assert.ok(heardTwice(1, false) > 2, "which anybody else would hear");
  // The clock is a high sound, so with a high bell it makes two.
  const town = open([HIGH], [[3.5, 7.5]]);
  const at0 = (late, two) => wakes(mapsOf(town), soundsOf(town, [{ tower: 0, late }]), { place: [3.5, 4.5], two });
  assert.ok(at0(0, true) !== null);
  assert.equal(at0(2, true), null);
  // A high and a low sound that meet cancel, and don't count as two.
  const low = open([LOW], [[3.5, 7.5]]);
  assert.equal(wakes(mapsOf(low), soundsOf(low, [{ tower: 0, late: 0 }]), { place: [3.5, 4.5], two: true }), null);
});

test("somebody asleep who needs two sounds may be left with one, and somebody awake may not", () => {
  const town = { ...open([LOW], [[3.5, 7.5]]), houses: [{ place: [3.5, 6], asleep: true, two: true }, { place: [3.5, 6], asleep: false, two: true }, { place: [3.5, 6], asleep: true }, { place: [3.5, 6], asleep: false }] };
  assert.deepEqual(judge(town, mapsOf(town), [{ tower: 0, late: 0 }]).map((h) => h.right), [true, false, false, true]);
});

test("snow takes two ticks a step, so sound gets half as far in it and bends round it", () => {
  const drift = [[3.5, 4.5, 1]];
  const map = travel(groundOf([], drift), [3.5, 2.5]);
  assert.ok(Math.abs(at(map, [3.5, 4.5]) - 3) < 0.15, `into the middle: ${at(map, [3.5, 4.5]).toFixed(2)}`);
  assert.ok(Math.abs(at(map, [6.5, 2.5]) - 3) < 0.1, "past it nothing changes");
  const behind = at(map, [3.5, 6.5]);
  assert.ok(behind > 4.2 && behind < 5, `round it, and not the 6 ticks through it: ${behind.toFixed(2)}`);
  // A field of it, and a bell that carries 4.75: heard two steps in, not three.
  const field = { ...open([LOW], [[3.5, 7.5]]), clock: [3.5, 0.75], snow: [[3.5, 7.5, 9]] };
  const hears = (y) => hear(mapsOf(field), soundsOf(field, [{ tower: 0, late: 0 }]), { place: [3.5, y] }).some((s) => s.bell === 0);
  assert.deepEqual([hears(5.5), hears(4.5)], [true, false]);
  // Walls stay walls, with snow against them.
  assert.equal(at(travel(groundOf([[2, 4, 3, 0.5]], drift), [3.5, 2.5]), [3.5, 4.25]), Infinity);
});

test("somebody walking hears each sound where it catches up with them", () => {
  const walk = [[1, 4.5], [4, 4.5], [4, 6]];
  assert.deepEqual([0, 2, 6, 8, 9, 40].map((t) => along(walk, t)), [[1, 4.5], [2, 4.5], [4, 4.5], [4, 5.5], [4, 6], [4, 6]], `${STRIDE} steps a tick, and then they stop`);
  const town = { ...open([LOW], [[6, 8]]), clock: [6, 4.5] };
  const [clock] = hear(mapsOf(town), soundsOf(town, [{ tower: null, late: 0 }]), { place: walk[0], walk });
  // Five steps apart, and closing at a step and a half a tick.
  assert.ok(Math.abs(clock.time - 5 / 1.5) < 0.1, `they meet at ${clock.time.toFixed(2)}`);
  // Where they are when it arrives is where the sound has got to.
  const maps = mapsOf(town);
  for (const s of hear(maps, soundsOf(town, [{ tower: 0, late: 2 }]), { place: walk[0], walk })) {
    const from = s.bell === null ? 0 : 2;
    assert.ok(Math.abs(at(maps[s.bell === null ? 0 : 1], along(walk, s.time)) + from - s.time) < 0.2, `${s.bell}: ${s.time.toFixed(2)}`);
  }
  // The same person, standing still, hears it later.
  const [stood] = hear(maps, soundsOf(town, [{ tower: null, late: 0 }]), { place: walk[0] });
  assert.ok(stood.time > clock.time + 1);
});

const straight = { through: [[3.5, -0.5], [3.5, 9.5]], wide: 1.5 };
test("the frozen river takes half a tick a step, so a sound along it goes twice as fast and twice as far", () => {
  const map = travel(groundOf([], [], straight), [3.5, 1]);
  assert.ok(Math.abs(at(map, [3.5, 8]) - 7 * ICE) < 0.08, `down the ice: ${at(map, [3.5, 8]).toFixed(2)}`);
  // Beside it, the quick way is to go along the ice and come off it at a slant.
  const beside = at(map, [5.5, 7]);
  const out = 1.25; // from the bank
  const least = Math.min(...Array.from({ length: 600 }, (_, i) => { const y = 1 + i / 100; return ICE * Math.hypot(0.75, y - 1) + Math.hypot(out, 7 - y); }));
  assert.ok(Math.abs(beside - least) < 0.12, `${beside.toFixed(2)} beside it, ${least.toFixed(2)} by ruler`);
  // A bell that carries 4.75 is heard over nine steps of ice, and not off it.
  const town = { ...open([LOW], [[3.5, 0.75]]), clock: [0.5, 0.5], river: straight };
  const hears = (place) => heardAt(town, [{ tower: 0, late: 0 }], place).some((s) => s.bell === 0);
  assert.deepEqual([hears([3.5, 8.5]), hears([6.75, 8.5])], [true, false]);
});

test("a river runs through each of its points, and what is drawn is what is judged", () => {
  const river = { through: [[2, -0.5], [4, 3], [2.5, 6], [5, 9.5]], wide: 1.5 };
  const pieces = bed(river);
  for (const p of river.through) assert.ok(fromBed(pieces, p) < 1e-12);
  const ground = groundOf([], [], river);
  for (let y = 0.0625; y < ROWS; y += 0.125) for (let x = 0.0625; x < COLS; x += 0.125) {
    const near = Math.min(...pieces.slice(1).map((p, i) => { for (let k = 0, m = Infinity; ; k++) { const q = [0, 1].map((n) => pieces[i][n] + ((p[n] - pieces[i][n]) * k) / 40); m = Math.min(m, apart(q, [x, y])); if (k === 40) return m; } }));
    if (Math.abs(near - 0.75) > 0.02) assert.equal(at(ground, [x, y]), near < 0.75 ? ICE : 1, `${x},${y}`);
  }
});

test("a second clock strikes a tick after the first, and takes a bell of its own to hide", () => {
  const town = { ...open([LOW, LOW], [[1, 4.5], [6, 4.5]]), clock: [3.5, 1.5], second: [3.5, 7.5] };
  const heard = heardAt(town, [{ tower: null, late: 0 }, { tower: null, late: 0 }], [3.5, 4.5]);
  assert.deepEqual(heard.map((s) => s.by), ["clock", "second"]);
  assert.ok(Math.abs(heard[1].time - heard[0].time - BEHIND) < 0.13, "but for the size of a cell");
  const left = (plan) => heardAt(town, plan, [3.5, 4.5]).filter((s) => s.gone === null).length;
  assert.deepEqual([left([{ tower: 0, late: 0.5 }, { tower: null, late: 0 }]), left([{ tower: 0, late: 0.5 }, { tower: 1, late: 1.5 }])], [1, 0]);
  // Where the two of them arrive at once, they are two sounds of one voice.
  const maps = mapsOf(town);
  const none = soundsOf(town, [{ tower: null }, { tower: null }], maps);
  assert.deepEqual([[3.5, 5], [3.5, 3]].map((place) => wakes(maps, none, { place, two: true }) !== null), [true, false]);
});

test("a rock face sends the clock back as if from as far behind it, within the clock's own reach", () => {
  const town = { ...open([LOW], [[1, 7]]), clock: [3.5, 4.5], cliff: [6.5, 0, 0.5, 9] };
  const maps = mapsOf(town);
  for (const place of [[5, 4.5], [5.5, 2], [4, 6], [2.5, 4.5], [6, 7]]) {
    const image = apart([9.5, 4.5], place);
    // It turns round in the last cell before the face, half a cell early each way.
    assert.ok(Math.abs(at(maps.echo, place) - image) < 0.2 + 0.015 * image, `${place}: ${at(maps.echo, place).toFixed(2)} for ${image.toFixed(2)}`);
  }
  const plan = [{ tower: 0, late: 0 }];
  const sounds = soundsOf(town, plan, maps);
  const echo = sounds.find((s) => s.by === "echo");
  assert.ok(Math.abs(startOf(echo) - 3) < 0.1, `it starts when the clock gets there: ${startOf(echo).toFixed(2)}`);
  const hears = (place) => heardAt(town, plan, place).some((s) => s.by === "echo");
  assert.deepEqual([hears([4, 4.5]), hears([3, 4.5])], [true, false], "six steps there and back");
  assert.equal(sounds.filter((s) => s.by === "echo").length, 1, "only the clock is loud enough to come back");
  assert.equal(at(maps[0], [6.75, 4.5]), Infinity, "and the face is a wall");
});

test("the dog barks once, low, at the first sound to get to her, and not if it's hidden from her", () => {
  const button = { place: [3.5, 4.5], asleep: true, dog: true };
  const town = { ...open([LOW], [[3.5, 7.5]]), houses: [button] };
  const maps = mapsOf(town);
  const with0 = (plan) => soundsOf(town, plan, maps);
  const alone = with0([{ tower: null, late: 0 }]);
  assert.deepEqual(alone.map((s) => s.by), ["clock", "dog"]);
  assert.ok(Math.abs(alone[1].late - 3) < 0.1 && alone[1].voice === LOW, "as the clock arrives");
  assert.deepEqual(with0([{ tower: 0, late: 0 }]).map((s) => s.by), ["clock", undefined], "halfway between the clock and the bell");
  assert.ok(Math.abs(with0([{ tower: 0, late: 4 }]).at(-1).late - 3) < 0.1, "once, for the clock, and not again for the bell");
  // She carries 3.5 steps, can hide the clock for somebody, and doesn't hear herself.
  const hears = (place) => hear(maps, alone, { place }).some((s) => s.by === "dog");
  assert.ok(BARK === 3.5);
  assert.deepEqual([hears([3.5, 7.5]), hears([3.5, 8.5])], [true, false]);
  assert.deepEqual(hear(maps, alone, button).map((s) => s.by), ["clock"]);
  // Whatever she does is all right by the strike, and out of doors she's no trouble.
  assert.deepEqual(judge(town, maps, [{ tower: 0, late: 0 }]).map((h) => h.right), [true]);
  assert.deepEqual(judge(town, maps, [{ tower: null, late: 0 }]).map((h) => h.right), [true]);
  assert.deepEqual(soundsOf({ ...town, houses: [{ ...button, out: true }] }, [{ tower: null, late: 0 }], maps).map((s) => s.by), ["clock"]);
});

// ---------- The puzzles ----------
test("each part of town has its puzzles in a row, and from the second on ends with a whole night", () => {
  assert.deepEqual(CHAPTERS.map((c) => [c.id, c.from, c.to]), [["high-street", 0, 8], ["church-row", 8, 19], ["the-lanes", 19, 30], ["midwinter", 30, 41], ["the-waterside", 41, 52], ["the-far-bank", 52, 63], ["the-thaw", 63, 68], ["the-square", 68, 78]]);
  assert.equal(TOWNS.length, 78);
  assert.equal(LEDGER.length, 12);
  assert.deepEqual(TOWNS.flatMap((t, i) => (t.flood ? [i] : [])), [63, 64, 65, 66, 67], "the last part has rules of its own");
  assert.deepEqual(TOWNS.filter((t) => t.real), [STORY.at(-1)]);
  assert.deepEqual(TOWNS.filter((t) => t.stand), TOWNS.slice(68), "and so has what comes after it");
  assert.deepEqual(TOWNS.flatMap((t, i) => (hoursIn(t) === 3 ? [i] : [])), CHAPTERS.slice(1, -2).map((c) => c.to - 1));
  assert.ok(TOWNS.every((t) => [1, 3].includes(hoursIn(t))));
  const voices = TOWNS.map((t) => t.bells.map((b) => (b.voice === HIGH ? "H" : "L")).join(""));
  assert.deepEqual(voices.slice(0, 19), [...Array(8).fill("L"), ...Array(5).fill("LL"), ...Array(4).fill("LH"), "LLH", "LL"]);
  for (const { to } of CHAPTERS.slice(1, -2)) assert.deepEqual(voices.slice(to - 2, to), ["LLH", "LL"], "three bells for the last one, and then the night");
  assert.equal(new Set(EVERY.map((t) => t.id)).size, 90);
  assert.equal(new Set(EVERY.map((t) => t.name)).size, 90);
});

test("each part of town brings in two new things at most, and the first puzzle with one says what it is", () => {
  const news = {
    deaf: (t) => t.houses.some((h) => h.two && (h.asleep === false || /a/.test(h.night ?? ""))),
    heavy: (t) => t.houses.some((h) => h.two && (h.asleep || /z/.test(h.night ?? ""))),
    snow: (t) => Boolean(t.snow),
    walks: (t) => t.houses.some((h) => h.walk),
    river: (t) => Boolean(t.river),
    dog: (t) => t.houses.some((h) => h.dog),
    second: (t) => Boolean(t.second),
    echo: (t) => Boolean(t.cliff),
  };
  const first = Object.fromEntries(Object.entries(news).map(([k, has]) => [k, TOWNS.findIndex(has)]));
  assert.deepEqual(first, { deaf: 19, heavy: 23, snow: 30, walks: 33, river: 41, dog: 44, second: 52, echo: 55 });
  for (const i of Object.values(first)) assert.ok(TOWNS[i].tip, TOWNS[i].id);
  // One at a time: whatever is new comes without the others the first time.
  for (const [k, i] of Object.entries(first)) assert.deepEqual(Object.keys(news).filter((n) => news[n](TOWNS[i])), [k], TOWNS[i].id);
  // Snow and walkers do matter wherever they are, bed by bed or as a whole.
  for (const whole of EVERY.filter((t) => t.snow)) {
    const bare = { ...whole, snow: [] };
    assert.ok(viewsOf(bare).some((v) => judge(v, mapsOf(bare), answerOf(v)).some((h) => !h.right)), `${whole.id}: the answer would do without the snow`);
  }
  // So do the river, the second clock and the echo. Without the dog the answer is
  // either wrong or not the only one.
  const without = { river: { river: null }, second: { second: null }, echo: { cliff: null } };
  for (const [name, none] of Object.entries(without)) for (const whole of EVERY.filter(news[name])) {
    const bare = { ...whole, ...none, ...(name === "echo" && { walls: [...whole.walls, whole.cliff] }) };
    assert.ok(viewsOf(bare).some((v) => judge(v, mapsOf(bare), answerOf(v)).some((h) => !h.right)), `${whole.id}: the answer would do without the ${name}`);
  }
  for (const whole of EVERY.filter((t) => news.dog(t) && !t.hours)) {
    const { right } = prove({ ...whole, houses: whole.houses.filter((h) => !h.dog) });
    assert.notDeepEqual(right, [whole.answer.flat()], `${whole.id}: she might as well not be there`);
  }
  for (const whole of EVERY.filter(news.walks)) {
    const stood = viewsOf({ ...whole, houses: whole.houses.map((h) => ({ ...h, walk: undefined })) });
    assert.ok(stood.some((v) => judge(v, mapsOf(whole), answerOf(v)).some((h, i) => !h.right && whole.houses[i].walk)), `${whole.id}: they might as well stand still`);
  }
});

// Sleepers lie close to the middle of the calm, so nothing rests on a last digit.
function calm(town) {
  const maps = mapsOf(town);
  for (const house of town.houses) {
    const { asleep, out, two, who, dog } = house;
    if (out || dog) continue;
    const heard = hear(maps, soundsOf(town, answerOf(town), maps), house);
    const left = heard.filter((s) => s.gone === null);
    const gaps = left.slice(1).map((s, i) => s.time - left[i].time);
    if (two) assert.ok(asleep ? gaps.every((g) => g > 0.5) : gaps.some((g) => g <= 0.12), `${who.name}: ${gaps.map((g) => g.toFixed(2))}`);
    else if (asleep) for (const s of heard) assert.ok(Math.abs(s.time - heard[s.gone].time) <= 0.12, `${who.name}: ${Math.abs(s.time - heard[s.gone].time).toFixed(2)}`);
  }
}

for (const town of EVERY.filter((t) => t.hours)) {
  test(`${town.name}: one way to hang the bells serves every hour, and no hour gives it away`, () => {
    const { one, all, close, spare, alone, judged } = proveWhole(town);
    assert.deepEqual({ one, all, close, spare, judged }, { one: true, all: 1, close: 0, spare: false, judged: true });
    assert.equal(alone.length, 3);
    for (const ways of alone) assert.ok(ways > 1, `an hour alone leaves ${ways} ways to hang them`);
    viewsOf(town).forEach((view, h) => {
      calm(view);
      assert.ok(view.houses.some((x) => x.asleep), `somebody sleeps at ${town.hours[h]}`);
      assert.ok(view.houses.some((x) => !x.asleep && !x.out), `somebody is up at ${town.hours[h]}`);
    });
    for (const { night, who } of town.houses) assert.ok(/^[za-]{3}$/.test(night) && /[za]/.test(night), who.name);
  });
}

for (const town of EVERY.filter((t) => !t.hours)) {
  test(`${town.name}: one answer, the one it lists, and it needs every bell`, () => {
    const { right, close, spare, sure } = prove(town);
    const answer = town.answer.flat();
    assert.deepEqual(right, [answer]);
    // Nothing else comes close, but for the same towers half a tick out.
    for (const p of close) assert.ok(p.every((v, i) => (i % 2 ? Math.abs(v - answer[i]) <= 0.5 : v === answer[i])), `${p} nearly works`);
    assert.equal(spare, false, "fewer bells would do");
    if (town.flood || town.stand) assert.ok(sure, "nobody is right by a hair");
    else calm(town);
    assert.ok(judge(town, mapsOf(town), town.bells.map(() => ({ tower: null, late: 0 }))).some((h) => !h.right), "it isn't right before you start");
  });
}

test("the towns are sound: nothing in a wall, off the map or too close to tap", () => {
  for (const town of EVERY) {
    const places = [town.clock, ...(town.second ? [town.second] : []), ...town.towers, ...town.houses.map((h) => h.place)];
    const walls = town.cliff ? [...town.walls, town.cliff] : town.walls;
    const river = town.river ?? town.flood;
    const ground = groundOf(walls, town.snow, town.river);
    for (const [i, [x, y]] of places.entries()) {
      assert.ok(x >= 0.5 && x <= COLS - 0.5 && y >= 0.75 && y <= ROWS - 0.5, `${town.id}: ${x},${y}`);
      for (const [a, b, w, h] of walls) assert.ok(x <= a - 0.45 || y <= b - 0.45 || x >= a + w + 0.45 || y >= b + h + 0.45, `${town.id}: ${x},${y} is clear of the walls`);
      for (const other of places.slice(i + 1)) assert.ok(apart([x, y], other) >= 1, `${town.id}: ${x},${y} and ${other}`);
      assert.ok(at(travel(ground, town.clock), [x, y]) < 99, `${town.id}: ${x},${y} can be reached`);
    }
    // A walk keeps to the streets: off the walls, and not through a tower.
    for (const { walk, who } of town.houses) for (let t = 0; walk && t <= 12; t += 0.25) {
      const [x, y] = along(walk, t);
      assert.ok(x >= 0.5 && x <= COLS - 0.5 && y >= 0.75 && y <= ROWS - 0.5, `${town.id}: ${who.name} at ${x},${y}`);
      for (const [a, b, w, h] of walls) assert.ok(x <= a - 0.3 || y <= b - 0.3 || x >= a + w + 0.3 || y >= b + h + 0.3, `${town.id}: ${who.name} walks through a wall at ${x},${y}`);
      for (const p of [town.clock, ...town.towers]) assert.ok(apart(p, [x, y]) >= 0.75, `${town.id}: ${who.name} walks into ${p}`);
    }
    // Nobody lives on the river, and no wall stands in it.
    if (river) {
      const pieces = bed(river);
      const dry = (p) => Math.sqrt(fromBed(pieces, p)) - river.wide / 2;
      for (const p of places) assert.ok(dry(p) >= 0.3, `${town.id}: ${p} is on the river`);
      for (const [x, y, w, h] of walls) for (const p of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) assert.ok(dry(p) > 0, `${town.id}: a wall in the river at ${p}`);
      const sides = river.through.map(([x, y]) => x < 0 || y < 0 || x > COLS || y > ROWS);
      assert.ok(sides[0] && sides.at(-1), `${town.id}: the river comes from somewhere and goes somewhere`);
    }
    // The clock and the towers stand clear of the snow.
    for (const [x, y, r] of town.snow ?? []) for (const p of [town.clock, ...town.towers]) assert.ok(apart(p, [x, y]) > r + 0.25, `${town.id}: snow over ${p}`);
    for (const { who } of town.houses) assert.ok(who?.name && who.label, `${town.id}: somebody lives in each house`);
    assert.equal(new Set(town.houses.map((h) => h.who)).size, town.houses.length, `${town.id}: nobody lives twice`);
    for (const view of viewsOf(town)) {
      if (town.flood) assert.ok(view.houses.every((h) => h.asleep), `${town.id}: everybody is asleep`);
      else assert.ok((town.stand || view.houses.some((h) => h.asleep)) && view.houses.some((h) => !h.asleep), town.id);
      for (const [tower, late] of view.answer) assert.ok(tower < town.towers.length && late >= 0 && late <= LATEST && Number.isInteger(late * 2));
    }
  }
});

// ---------- Hints and words ----------
test("the hints give a tower and then a time for every bell, and are the answer", () => {
  for (const town of EVERY.filter((t) => !t.hours)) {
    const hints = hintsOf(town);
    assert.equal(hints.length, town.bells.length * 2);
    town.answer.forEach(([tower, late], i) => {
      assert.equal(hints[2 * i].tower, tower);
      assert.equal(hints[2 * i + 1].tower, tower);
      assert.ok(hints[2 * i + 1].says.endsWith(town.flood || town.stand ? `rings ${lateness(late, true)}.` : late ? `rings ${lateness(late)}.` : "rings with the clock."));
    });
    assert.ok(hints.every((h) => h.hour === null));
  }
  // On a whole night the towers come first, then the times an hour at a time.
  for (const town of EVERY.filter((t) => t.hours)) {
    const hints = hintsOf(town);
    const bells = town.bells.length;
    assert.equal(hints.length, bells * (1 + town.hours.length));
    town.answer.forEach(([tower, late], i) => {
      assert.deepEqual([hints[i].tower, hints[i].hour], [tower, null]);
      late.forEach((l, h) => {
        const hint = hints[bells * (1 + h) + i];
        assert.deepEqual([hint.tower, hint.hour], [tower, h]);
        assert.ok(hint.says.startsWith(`At ${town.hours[h]}, the low bell`) && hint.says.endsWith(`rings ${lateness(l)}.`), hint.says);
      });
    });
  }
});

test("lateness, names and windows read as a person would say them", () => {
  assert.deepEqual([0, 0.5, 1, 1.5, 5].map(halves), ["0", "½", "1", "1½", "5"]);
  assert.deepEqual([0, 0.5, 1, 1.5].map((n) => lateness(n)), ["with the clock", "½ tick late", "1 tick late", "1½ ticks late"]);
  assert.deepEqual([0, 1, 1.5].map((n) => lateness(n, true)), ["at once", "1 tick in", "1½ ticks in"], "when there’s no clock to be late after");
  const [one, two, three] = [TOWNS[0], TOWNS[8], TOWNS[17]];
  assert.equal(bellName(one.bells, 0), "low bell");
  assert.deepEqual(two.bells.map((_, i) => bellName(two.bells, i)), ["first low bell", "second low bell"]);
  assert.deepEqual(three.bells.map((_, i) => bellName(three.bells, i)), ["first low bell", "second low bell", "high bell"]);
  assert.deepEqual([[1, 1], [3.5, 4.5], [6, 8], [6, 5]].map(where), ["top left", "in the middle", "bottom right", "middle right"]);

  const maps = mapsOf(one);
  const at0 = (plan) => { const heard = hear(maps, soundsOf(one, plan), one.houses[0]); return [atWindow(one, one.houses[0], heard), arrivals(one, heard)]; };
  assert.deepEqual(at0([{ tower: null, late: 0 }]), ["Bram the baker, asleep. Hears the clock.", "The clock arrives at 4.3."]);
  assert.equal(at0([{ tower: 0, late: 0 }])[0], "Bram the baker, asleep. Hears the low bell and the clock.");
  assert.equal(at0(answerOf(one))[0], "Bram the baker, asleep. The sounds cancel out, so it’s quiet here.");
  assert.equal(atWindow(two, { who: PEOPLE.twins, asleep: true }, []), "The Pell twins, asleep. Nothing reaches this window.");
  assert.equal(atWindow(two, { who: PEOPLE.twins, asleep: true }, [{ bell: 1, gone: null }]), "The Pell twins, asleep. Hear the second low bell.");
  assert.equal(atWindow(two, { who: PEOPLE.osk, out: true }, [{ bell: 1, gone: null }]), "Osk the cobbler, out for now. Nothing here can wake them.");
});

test("the windows of people with something new about them say what it is, and what gets through", () => {
  const at0 = (id, name, plan) => { const town = TOWNS.find((t) => t.id === id); const house = town.houses.find((h) => h.who === PEOPLE[name]); const maps = mapsOf(town); return atWindow(town, house, hear(maps, soundsOf(town, plan ?? answerOf(town), maps), house)); };
  const none = [{ tower: null, late: 0 }, { tower: null, late: 0 }];
  assert.equal(at0("the-sexton", "harrow"), "Harrow the sexton, awake. Hard of hearing: it takes two at once. Hears both low bells together.");
  assert.equal(at0("the-sexton", "harrow", none), "Harrow the sexton, awake. Hard of hearing: it takes two at once. The clock arrives alone.");
  assert.equal(at0("with-the-clock", "harrow"), "Harrow the sexton, awake. Hard of hearing: it takes two at once. Hears the clock and the high bell together.");
  assert.equal(at0("the-coalman", "goss"), "Goss the coalman, asleep. A heavy sleeper: it takes two at once. Three sounds arrive, one at a time.");
  assert.equal(at0("heavy-sleepers", "marls"), "The Marl brothers, asleep. Heavy sleepers: it takes two at once. The clock and the second low bell arrive apart.");
  assert.equal(at0("the-lamplighter", "wick"), "Wick the lamplighter, awake and walking. Hears the clock and the low bell.");
  assert.equal(at0("the-sleepwalker", "sedge"), "Sedge the clerk, walking asleep. The sounds cancel out, so it’s quiet.");
  assert.equal(atWindow(TOWNS[33], TOWNS[33].houses[0], []), "Wick the lamplighter, awake and walking. No sound catches up.");
  assert.equal(at0("button", "button"), "Button, Tam’s dog, asleep. The clock reaches her, and she barks once.");
  assert.equal(at0("let-her-lie", "button"), "Button, Tam’s dog, asleep. The sounds cancel out, so she sleeps on.");
  assert.equal(at0("button", "tam"), "Tam the ferryman, awake. Hears Button.");
  assert.equal(at0("two-clocks", "mabb", none), "Mabb from the quarry, asleep. Hears the clock and the second clock.");
  assert.equal(at0("the-quarry", "mabb", none), "Mabb from the quarry, asleep. Hears the clock and the echo.");
  assert.equal(at0("twice-told", "goss"), "Goss the coalman, asleep. A heavy sleeper: it takes two at once. Four sounds arrive, one at a time.");
  const is = (who, more) => whoIs({ who: PEOPLE[who], asleep: false, place: [1, 1], two: Boolean(PEOPLE[who].two), ...more });
  assert.equal(is("harrow"), "Harrow the sexton, awake, hears only two sounds at once, top left");
  assert.equal(is("marls", { asleep: true }), "The Marl brothers, asleep, hear only two sounds at once, top left");
  assert.equal(is("wick", { walk: [[1, 1], [3.5, 4.5]] }), "Wick the lamplighter, awake, walking from the top left to the middle");
  assert.equal(is("button", { asleep: true }), "Button, Tam’s dog, asleep, top left");
  assert.equal(is("sedge", { out: true, walk: [[1, 1], [3.5, 4.5]] }), "Sedge the clerk, out, top left");
});

test("a strike is told in names", () => {
  const town = TOWNS[7];
  const all = (fn) => town.houses.map((h) => ({ right: fn(h) }));
  const names = (asleep) => town.houses.filter((h) => h.asleep === asleep).length;
  assert.ok(names(true) === 3 && names(false) === 3);
  assert.equal(result(town, all(() => true)), "Everyone slept, and everyone awake heard the hour.");
  assert.equal(result(town, all((h) => !h.asleep)), "The Pell twins, Miss Lorne and Osk woke up.");
  assert.equal(result(town, all((h) => h.asleep)), "Abel, Ines and Hettie never heard the hour.");
  assert.equal(result(town, all(() => false)), "The Pell twins, Miss Lorne and Osk woke up. Abel, Ines and Hettie never heard the hour.");
  // On a whole night, it says at which hour.
  assert.equal(result(town, all((h) => !h.asleep), "one"), "At one, the Pell twins, Miss Lorne and Osk woke up.");
  assert.equal(result(town, all((h) => h.asleep), "three"), "At three, Abel, Ines and Hettie never heard the hour.");
  assert.equal(result(town, all(() => true), "three"), "Three hours went by, and nobody lost a wink.");
});

// ---------- The save ----------
test("a save is cleaned, whatever is in it", () => {
  const none = { last: null, run: 0, best: 0 };
  const blank = { done: {}, tries: {}, listened: [], last: null, choice: null, streak: none };
  for (const raw of [null, 7, "x", [], {}, { done: [], tries: 3, listened: {}, last: 4 }]) assert.deepEqual(sanitizeQuiet(raw), blank);
  const good = { done: { "one-window": { first: true } }, tries: { "two-beds": { bells: [[1, 2.5], [null, 0]], strikes: 3, hints: 1 } }, listened: ["two-beds"], last: "two-beds", choice: "rest", streak: { last: "2027-02-28", run: 3, best: 8 } };
  assert.deepEqual(sanitizeQuiet(good), good);
  assert.deepEqual(sanitizeQuiet(JSON.parse(JSON.stringify(good))), good);
  const bad = { done: { "<b>": { first: true }, ok: { first: "yes", more: 1 } }, tries: { a: { bells: [[1, 2.3]] }, b: { bells: [[-1, 1]] }, c: { bells: "x" }, d: { bells: [[0, 1]], strikes: -4, hints: 1.5 } }, listened: ["ok", "ok", 4], last: "NO", choice: "<b>", streak: { last: "2027-13-40", run: 5, best: 9 } };
  assert.deepEqual(sanitizeQuiet(bad), { done: { ok: { first: false } }, tries: { d: { bells: [[0, 1]], strikes: 0, hints: 0 } }, listened: ["ok"], last: null, choice: null, streak: none });
  assert.deepEqual(sanitizeQuiet({ streak: { last: "2027-02-28", run: 3, best: 1 } }).streak, { last: "2027-02-28", run: 3, best: 3 });
  for (const streak of [7, null, [], { last: "2027-02-28", run: -1 }, { last: "<b>", run: 2 }, { run: 2 }]) assert.deepEqual(sanitizeQuiet({ streak }).streak, none);
});

test("a whole night keeps a time for each hour, and a save from before there were any reads the same", () => {
  const tries = { "the-first-night": { bells: [[0, 1.5, 2, 0], [null, 0, 0, 0]], strikes: 1, hints: 0 }, "two-beds": { bells: [[1, 2.5]], strikes: 0, hints: 0 } };
  assert.deepEqual(sanitizeQuiet({ tries }).tries, tries);
  for (const bells of [[[0]], [[0, 1, 2, 9]], [[0, 1, "2", 0]], [[0, 1, 1, 1, 1, 1, 1, 1]]]) assert.deepEqual(sanitizeQuiet({ tries: { a: { bells } } }).tries, {});
});

test("a star stays once it's earned, and solving ends the try", () => {
  let save = sanitizeQuiet({ tries: { a: { bells: [[0, 1]], strikes: 2, hints: 0 } } });
  save = solved(save, "a", false);
  assert.deepEqual([save.done, save.tries], [{ a: { first: false } }, {}]);
  save = solved(solved(save, "a", true), "a", false);
  assert.deepEqual(save.done, { a: { first: true } });
});

test("the next three unsolved puzzles are open, and every solved one", () => {
  const ids = ["a", "b", "c", "d", "e", "f"];
  assert.deepEqual([...openIds({ done: {} }, ids)], ["a", "b", "c"]);
  assert.deepEqual([...openIds({ done: { b: {}, c: {} } }, ids)], ["a", "b", "c", "d", "e"]);
  assert.deepEqual([...openIds({ done: Object.fromEntries(ids.map((i) => [i, {}])) }, ids)], ids);
});

// ---------- How it is put together ----------
test("the rules know no screen, clock or chance, and nothing whose last digit differs between browsers", () => {
  const code = read("quiet/sound.js").replace(/\/\/.*$/gm, "");
  assert.doesNotMatch(code, /\b(document|window|localStorage|Date|performance|crypto|import)\b/);
  assert.deepEqual([...new Set(code.match(/Math\.\w+/g))].sort(), ["Math.abs", "Math.floor", "Math.max", "Math.min", "Math.sqrt"]);
});

test("the game stands alone but for the sound every game shares, stays within 300 KB, and loads only when it's opened", () => {
  const shared = [];
  for (const f of files.filter((n) => n.endsWith(".js"))) for (const [, from] of read(`quiet/${f}`).matchAll(/from "([^"]+)"/g)) {
    if (from.startsWith("../")) shared.push(`${f} ${from}`);
    else assert.match(from, /^\.\/[a-z]+\.js$/, `${f} imports ${from}`);
  }
  assert.deepEqual(shared, ["ring.js ../game/audio.js", "ring.js ../game/save.js"]);
  const size = files.reduce((n, f) => n + statSync(`${app}quiet/${f}`).size, 0);
  assert.ok(size < 300_000, `${size} bytes`);
  const main = read("app.js");
  assert.deepEqual([...main.matchAll(/^import .*quiet\/(\w+)/gm)].map((m) => m[1]), ["save"], "only the save comes with the app");
  assert.match(main, /import\("\.\/quiet\/main\.js"\)/);
  assert.doesNotMatch(read("index.html"), /quiet\.css/);
  assert.doesNotMatch(read("quiet/save.js"), /^import/m);
});

test("the bell in the hand can be read on its button, in both modes", () => {
  const css = read("quiet/quiet.css");
  const light = (hex) => { const [r, g, b] = parseHex(hex).map((v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const pairs = [...css.matchAll(/--qh-hand: (#\w+);[^}]*?--qh-hand-text: (#\w+);/g)];
  assert.equal(pairs.length, 2);
  for (const [, a, b] of pairs) {
    const [x, y] = [light(a), light(b)].sort((p, q) => q - p);
    assert.ok((x + 0.05) / (y + 0.05) >= 4.5, `${a} on ${b}`);
  }
});

test("a hint's label is whole wherever its tower stands", () => {
  let near = 0;
  for (const town of EVERY) for (const { tower, label } of hintsOf(town)) {
    const plan = town.bells.map(() => ({ tower: null, late: 0 }));
    const art = townArt(town, { plan, hand: 0, heard: null, listening: null, hints: new Map([[tower, label]]) }, LOOKS[0].light["high-street"].art);
    const y = Number(art.match(/<text y="(-?\d+)"[^>]*class="qh-hint"/)[1]) + town.towers[tower][1] * 100;
    if (town.towers[tower][1] > 8) near++;
    assert.ok(y >= 26 && y <= 890, `${town.id}: ${label} at ${y} of 900`);
  }
  assert.ok(near, "some stand by the bottom edge");
});

// ---------- What is heard, seen and told ----------
test("what you hear at a window is what gets there: cancelled sounds are silent, and far ones fainter", () => {
  const town = TOWNS[0];
  const at0 = (plan, place) => score(town.bells, hear(mapsOf(town), soundsOf(town, plan), { place }));
  const [bed, up] = town.houses.map((h) => h.place);
  assert.deepEqual(at0(answerOf(town), bed), [], "quiet over the bed");
  const heard = at0([{ tower: 0, late: 0 }], bed);
  assert.equal(heard.length, 2);
  assert.ok(heard[0].at < heard[1].at, "in the order they arrive");
  assert.notEqual(heard[0].pitch, heard[1].pitch);
  const near = at0([{ tower: null, late: 0 }], up)[0];
  const far = at0([{ tower: null, late: 0 }], bed)[0];
  assert.ok(near.at < far.at && near.loud > far.loud, "the clock is fainter further away");
});

test("a second clock, an echo and a bark don't sound like the clock, or like each other", () => {
  const sounds = ["clock", "second", "echo", "dog"].map((by, i) => ({ bell: null, by, voice: by === "dog" ? LOW : HIGH, time: i, faint: 0, gone: null }));
  const [clock, second, echo, dog] = score([], sounds);
  assert.ok(second.pitch !== clock.pitch && dog.pitch < clock.pitch / 2);
  assert.ok(echo.pitch === clock.pitch && echo.loud < clock.loud, "the echo is the clock again, fainter");
  assert.deepEqual([clock, second, echo, dog].map((n) => Boolean(n.bark)), [false, false, false, true]);
});

test("every bell in a town has its own pitch, low ones under the clock and high ones over it", () => {
  for (const { id, bells } of EVERY) {
    const pitches = bells.map((_, i) => pitch(bells, i));
    assert.equal(new Set(pitches).size, bells.length, id);
    bells.forEach((b, i) => assert.ok(b.voice === HIGH ? pitches[i] > pitch(bells, null) : pitches[i] < pitch(bells, null), id));
  }
});

test("every puzzle has a slip and a line for afterwards, short, in order, and about the people who live there", () => {
  assert.deepEqual(Object.keys(SLIPS), TOWNS.map((t) => t.id));
  assert.deepEqual(Object.keys(NOTES), PAGES);
  const when = (date) => Date.parse(`${date} ${/November|December/.test(date) ? 2001 : 2002}`);
  let before = when(LETTER.date);
  for (const town of EVERY) {
    const { date, slip, after } = SLIPS[town.id] ?? { ...NOTES[town.id], date: null };
    if (date) { // the ledger's have none
      assert.ok(when(date) > before, `${town.id}: ${date}`);
      before = when(date);
    }
    assert.ok(slip.length <= 260 && after.length <= 120, `${town.id}: ${slip.length}, ${after.length}`);
    for (const text of [slip, after]) assert.doesNotMatch(text, /[<>"']|—|\s{2}/, `${town.id}: its own quotes, and no markup`);
    // Anyone a slip names is in the town that night.
    const here = town.houses.map((h) => h.who.name);
    for (const { name } of Object.values(PEOPLE)) {
      if (new RegExp(`\\b${name.replace("the ", "")}\\b`).test(slip)) assert.ok(here.includes(name), `${town.id}: ${name} isn’t there`);
    }
  }
});

test("what people have heard fits the long story, which more of them will settle", () => {
  REPORTS.forEach((r, i) => {
    assert.deepEqual([r.at, r.late], [WITNESSES[i].at, reported(WITNESSES[i].at)]);
    assert.equal(r.who, PEOPLE[WITNESSES[i].who].name);
    const { to } = CHAPTERS.find((c) => c.id === WITNESSES[i].chapter);
    assert.equal(r.after, TOWNS[to - 1].id, "told after the chapter's last puzzle");
  });
  // Each says it in words too, and the clerk has something to say after each.
  const words = { 5: "ive ticks", 7: "even ticks", 5.5: "ive and a half ticks", 7.5: "even and a half ticks", 9.5: "ine and a half ticks" };
  for (const r of REPORTS) assert.ok(r.says.includes(words[r.late]), `${r.who}: ${r.late}`);
  assert.equal(STRAY.clerk.length, REPORTS.length);
  assert.equal(REPORTS.length, CHAPTERS.length - 3, "one for each whole night");
  const left = WITNESSES.map((_, i) => placesLeft(i + 1).length);
  assert.equal(left[0], PLACES.length, "one report says nothing about where");
  assert.ok(left.every((n, i) => !i || n <= left[i - 1]));
  assert.equal(left.at(-1), 1);
  const homes = PARTS.flatMap((p) => p.roofs.map(String));
  for (const w of WITNESSES) assert.ok(homes.includes(String(w.at)), `${w.chapter}: they live in a house on the map`);
});

test("the map has a part for each chapter, big enough to tap, on the map and apart", () => {
  const all = [...PARTS, LATER, AFTER];
  for (const c of CHAPTERS) assert.equal(all.find((p) => p.id === c.id)?.name, c.name);
  const frames = all.map(frameOf);
  const step = 288 / ACROSS; // pixels, on the narrowest phone
  frames.forEach((f, i) => {
    assert.ok(f.left >= 0 && f.top >= 0 && f.left + f.wide <= ACROSS && f.top + f.tall <= DOWN, all[i].id);
    assert.ok(f.wide * step >= 44 && f.tall * step >= 44, `${all[i].id}: ${f.wide * step} by ${f.tall * step}`);
  });
  // The ones that come later too: their names are there from the start.
  const clear = (a, b) => a.left + a.wide <= b.left || b.left + b.wide <= a.left || a.top + a.tall <= b.top || b.top + b.tall <= a.top;
  frames.forEach((a, i) => frames.forEach((b, j) => assert.ok(i === j || clear(a, b), `${all[i].id} and ${all[j].id} overlap`)));
  // What somebody heard is written on the map, and off everybody's roofs and names.
  for (const { at, who } of REPORTS) {
    const ear = earOf(at);
    assert.ok(ear.left >= 0.2 && ear.top >= 0 && ear.left + ear.wide <= ACROSS && ear.top + ear.tall <= DOWN, `${who}: on the map`);
    // By the time the Square is there, these are gone.
    frames.forEach((f, i) => assert.ok(all[i] === AFTER || clear(ear, f), `${who}’s is over ${all[i].name}`));
    // A name can be wider than its frame, so the ear starts below it.
    const home = frames[all.findIndex((p) => p.roofs.some((r) => String(r) === String(at)))];
    assert.ok(ear.top >= home.top + 0.54, `${who}’s is over the name of the street`);
  }
});

// SPOILERS from here on: how the last part opens, and what is in it.
test("the last part opens when it should, and not before", () => {
  const done = Object.fromEntries(TOWNS.slice(0, 63).map((t) => [t.id, { first: true }]));
  const some = { ...done };
  delete some[REPORTS[0].after];
  assert.equal(isFinding(sanitizeQuiet({ done: some })), false);
  const all = sanitizeQuiet({ done });
  assert.ok(isFinding(all));
  assert.equal(openNow(all).size, 63, "nothing of the last part, however much is solved");
  const right = PLACES.filter((p) => !doubt(p.id));
  assert.equal(right.length, 1);
  for (const p of PLACES.filter((x) => x !== right[0])) {
    const [a, b] = doubt(p.id);
    assert.ok(b.at - a.at >= 1.5, `${p.id}: two people can’t have heard it from there`);
  }
  const found = solved(all, FIND, true);
  assert.equal(isFinding(found), false);
  assert.deepEqual([...openNow(found)].slice(63), THAW.slice(0, 3));
  const four = { ...found, done: { ...found.done, ...Object.fromEntries(THAW.slice(1, 4).map((id) => [id, {}])) } };
  assert.equal(openNow(four).has(THAW[4]), false, "the last puzzle waits for the other four");
  assert.ok(openNow(solved(four, THAW[0], false)).has(THAW[4]));
  assert.equal(isOver(found), false);
});

test("the last part keeps its own rules", () => {
  const town = { walls: [], clock: [6, 4], flood: { through: [[6.5, -0.5], [6.5, 9.5]], wide: 1 }, towers: [[2, 2], [2, 6]], bells: [{ voice: LOW, reach: 4.75 }, { voice: HIGH, reach: 4.75 }], houses: [{ place: [2, 4], asleep: true, who: PEOPLE.bram }] };
  const maps = mapsOf(town);
  assert.deepEqual(soundsOf(town, [{ tower: null, late: 0 }, { tower: null, late: 0 }], maps), []);
  const at0 = (a, b) => judge(town, maps, [{ tower: a[0], late: a[1] }, { tower: b[0], late: b[1] }])[0];
  // The bank is at 6, the house 4 steps from it, and a step takes 2 ticks.
  assert.equal(dryUntil(maps, [2, 4]), at0([0, 0], [null, 0]).last);
  assert.ok(Math.abs(at0([0, 0], [null, 0]).last - 8) <= 0.5);
  assert.equal(at0([0, 0], [null, 0]).right, true);
  assert.equal(at0([0, 6.5], [null, 0]).right, false, "too late");
  assert.deepEqual([at0([0, 0], [1, 0]).time, at0([0, 0], [1, 0]).right], [null, false], "they hide each other");
  assert.equal(at0([0, 0], [1, 1]).right, true);
  // Walls keep water out as they do sound.
  const behind = mapsOf({ ...town, walls: [[3, 2.5, 0.5, 3]] });
  assert.ok(dryUntil(behind, [2, 4]) > dryUntil(maps, [2, 4]));
});

test("what is said in the last part reads as a person would say it", () => {
  const town = TOWNS[63];
  const maps = mapsOf(town);
  const say = (i, plan) => { const h = { ...town.houses[i], last: dryUntil(maps, town.houses[i].place) }; return [atWindow(town, h, hear(maps, soundsOf(town, plan, maps), h)), whoIs(h)]; };
  const none = town.bells.map(() => ({ tower: null, late: 0 }));
  assert.deepEqual(say(0, none), ["Goss the coalman, asleep. A heavy sleeper: it takes two at once. Dry until 3½. No bell gets here.", "Goss the coalman, asleep, hears only two sounds at once, top right, dry until 3½"]);
  assert.match(say(0, answerOf(town))[0], /Hears both low bells together, in time\.$/);
  assert.match(say(1, answerOf(town))[0], /Hears the .*low bell, in time\.$|Hears both low bells, in time\.$/);
  const judged = (list) => town.houses.map((_, i) => ({ right: !list[i], time: list[i] === "late" ? 9 : null }));
  assert.equal(result(town, judged([])), "That would get everybody up in time.");
  assert.equal(result(town, judged(["deaf"])), "Goss would sleep through it.");
  assert.equal(result(town, judged(["late"])), "The water would get to Goss first.");
  assert.equal(result(town, judged(["deaf", "late"])), "Goss would sleep through it. The water would get to Mabb first.");
  assert.equal(result(TOWNS[67], TOWNS[67].houses.map(() => ({ right: true, time: 1 }))), "Everybody is up, and out of doors.");
});

test("what comes after opens with the end, and counts from then on", () => {
  const all = sanitizeQuiet({ done: Object.fromEntries([FIND, ...STORY.map((t) => t.id)].map((id) => [id, { first: true }])) });
  const before = { ...all, done: { ...all.done } };
  delete before.done[THAW.at(-1)];
  const shown = (save) => chaptersOf(save).map((c) => c.id);
  assert.deepEqual([shown(sanitizeQuiet({})).length, shown(before).at(-1), shown(all).at(-1)], [6, "the-thaw", "the-square"]);
  assert.deepEqual([allOf(before).length, allOf(all).length], [68, 78]);
  for (const id of [...SQUARE, ...PAGES]) assert.equal(openNow(before).has(id), false, id);
  assert.deepEqual([...openNow(all)].slice(68), [...SQUARE.slice(0, 3), ...PAGES.slice(0, 3)]);
  assert.deepEqual([...openNow(solved(all, PAGES[0], true))].slice(68), [...SQUARE.slice(0, 3), ...PAGES.slice(0, 4)], "each goes at its own pace");
});

test("the extra part keeps its own rule", () => {
  const town = { stand: true, walls: [], clock: [1, 4.5], towers: [[5, 4.5], [3, 1]], bells: [{ voice: LOW, reach: 4.75 }, { voice: HIGH, reach: 4.75 }], houses: [{ place: [4, 4.5], asleep: false, who: PEOPLE.bram }, { place: [6.5, 8], asleep: true, who: PEOPLE.osk }] };
  const maps = mapsOf(town);
  const plan = (low, high = null) => [{ tower: 0, late: low }, { tower: high === null ? null : 1, late: high ?? 0 }];
  assert.deepEqual(soundsOf(town, plan(0), maps).map((s) => s.bell), [0], "no clock");
  assert.ok(Math.abs(dueAt(maps, town.houses[0]) - 3) < 0.1);
  const at0 = (...p) => { const j = judge(town, maps, plan(...p)); return [j[0].right, atWindow(town, town.houses[0], hear(maps, soundsOf(town, plan(...p), maps), town.houses[0]), j[0].due).split("awake. ")[1]]; };
  // The bell is one step off and the clock was three, so it's two ticks behind.
  assert.deepEqual(at0(2), [true, "Hears the low bell, right on the hour."]);
  assert.deepEqual(at0(1), [false, "Hears the low bell, too early."]);
  assert.deepEqual(at0(3.5), [false, "Hears the low bell, too late."]);
  // Asleep, it's as it always was.
  assert.equal(judge(town, maps, plan(2))[1].right, false);
  assert.equal(judge({ ...town, houses: [{ ...town.houses[0], asleep: true }] }, maps, [{ tower: null, late: 0 }, { tower: null, late: 0 }])[0].right, true);
  // For somebody who needs two sounds, it's the pair that has to be on the hour.
  const deaf = { ...town, towers: [[5, 4.5], [4, 2.5]], bells: [town.bells[0], town.bells[0]], houses: [{ ...town.houses[0], two: true, who: PEOPLE.harrow }] };
  const pair = (a, b) => judge(deaf, mapsOf(deaf), [{ tower: 0, late: a }, { tower: 1, late: b }])[0].right;
  assert.deepEqual([pair(2, 1), pair(1, 0), pair(2, 0)], [true, false, false]);
});

test("what is said in the extra part reads as a person would say it", () => {
  const town = TOWNS[70];
  const judged = (list) => town.houses.map((_, i) => ({ right: !list[i], time: list[i] === "never" ? null : list[i] === "early" ? 1 : 9, due: 4 }));
  assert.equal(result(town, judged([])), "They all had the hour when it was due.");
  const [a, b, c] = town.houses.map((h) => h.who.name);
  assert.equal(result(town, judged(["early"])), `The hour came too early for ${a}.`);
  assert.equal(result(town, judged(["early", "late", "never"])), `The hour came too early for ${a}. The hour came too late for ${b}. ${c} never heard the hour.`);
  const [bed, dog] = [TOWNS[71], TOWNS[75]].map((t) => [t, t.houses.map(() => ({ right: true, time: 4, due: 4 }))]);
  assert.equal(result(...bed), "They all had the hour when it was due, and the rest slept.");
  assert.ok(dog[0].houses.some((h) => h.dog));
  assert.equal(result(...dog), "They all had the hour when it was due.", "a dog with something to bark at isn't the rest");
  assert.match(hintsOf(town)[1].says, / (at once|ticks? in)\.$/);
});

test("the end is plain text, and what the save keeps of it is kept", () => {
  assert.deepEqual(Object.keys(CHOICES), ["strike", "rest"]);
  for (const id of Object.keys(CHOICES)) assert.equal(sanitizeQuiet({ choice: id }).choice, id);
  for (const text of [ALMANAC.says, INTRO.says, ...LASTPAGE.lines, ...FOUND.lines, ...MORNING.lines, ...Object.values(CHOICES).flatMap((c) => [c.says, ...c.lines])]) assert.doesNotMatch(text, /[<>"']|—|\s{2}/, text);
  // Each puzzle of the last part lights somebody's windows again, and in the end all.
  assert.deepEqual(Object.keys(LIGHTS), THAW);
  assert.deepEqual(Object.values(LIGHTS).flat().sort(), PARTS.map((p) => p.id).sort());
});

test("each look has a light for every part of town, and tells everything by shape", () => {
  assert.equal(lookOf("nonsense"), LOOKS[0]);
  assert.equal(lookOf(null), LOOKS[0]);
  const town = atHour(STORY.at(-1), 0);
  for (const look of LOOKS) for (const { id } of CHAPTERS) {
    const light = look.light[id];
    assert.ok(light?.art && (light.paint || light.lines), `${look.id}: ${id}`);
    const { house, tower } = light.art;
    const shapes = (svg) => svg.replace(/(fill|stroke|opacity)="[^"]*"/g, "");
    const state = { asleep: true, out: false, heard: null };
    assert.notEqual(house(state), house({ ...state, asleep: false }), look.id);
    assert.notEqual(shapes(tower(null)), shapes(tower("#ffffff")), `${look.id}: a tower with a bell isn’t dashed`);
    const drawn = (heard) => shapes(townArt(town, { plan: [{ tower: null, late: 0 }, { tower: null, late: 0 }], hand: 0, heard: heard && town.houses.map(() => heard), listening: null, hints: new Map() }, light.art));
    assert.notEqual(drawn(null), drawn([true]), `${look.id}: waking somebody changes more than a colour`);
    assert.doesNotMatch(drawn(null), /undefined|NaN/);
  }
});

test("each look draws snow, a walk, and people who need two sounds, all by shape", () => {
  const shapes = (svg) => svg.replace(/(fill|stroke|opacity)="[^"]*"/g, "");
  const base = { ...open([LOW]), houses: [] };
  const plan = [{ tower: null, late: 0 }];
  for (const look of LOOKS) {
    const { art } = look.light.midwinter;
    const drawn = (town, more) => shapes(townArt({ ...base, ...town }, { plan, hand: 0, heard: null, listening: null, hints: new Map(), ...more }, art));
    const one = (more) => ({ houses: [{ place: [2, 2], asleep: false, who: PEOPLE.wick, ...more }] });
    assert.notEqual(drawn({ snow: [[3, 3, 1]] }), drawn({}), `${look.id}: snow`);
    assert.match(drawn(one({ two: true })), /×2/);
    assert.doesNotMatch(drawn(one({ two: true, out: true })), /×2/, "nobody is in to hear anything");
    const walk = [[2, 2], [5, 2]];
    const [awake, asleep] = [false, true].map((a) => drawn(one({ walk, asleep: a })));
    assert.notEqual(awake.replace(/<path d="M8 -62[^>]*>/, ""), asleep.replace(/<path d="M8 -62[^>]*>/, ""), `${look.id}: a sleepwalker isn’t told by the moon alone`);
    assert.equal(awake.match(/r="5"/g).length, 5, "a dot a tick, and a ring at the end");
    assert.match(drawn(one({ walk }), { now: 2 }), /class="qh-walker" data-house="0" transform="translate\(300 200\)"/);
    // Out for the hour, they stay in the picture and don't set off.
    assert.doesNotMatch(drawn(one({ walk, out: true }), { now: 2 }), /qh-walker/);
    // At a walker's window, each sound is marked where it catches up.
    const here = [{ bell: null, by: "clock", voice: HIGH, time: 2, gone: null }];
    assert.match(drawn(one({ walk }), { listening: 0, here }), /translate\(300 200\)"><circle r="30"/);
    for (const svg of [awake, asleep]) assert.doesNotMatch(svg, /undefined|NaN/);
  }
});

test("each look draws a river, a rock face, a second clock and a dog, all by shape", () => {
  const shapes = (svg) => svg.replace(/(fill|stroke|opacity)="[^"]*"/g, "");
  const base = { ...open([LOW]), houses: [] };
  for (const look of LOOKS) for (const part of ["the-waterside", "the-far-bank"]) {
    const { art } = look.light[part];
    const drawn = (town, more) => townArt({ ...base, ...town }, { plan: [{ tower: null, late: 0 }], hand: 0, heard: null, listening: null, hints: new Map(), ...more }, art);
    const plain = shapes(drawn({}));
    const river = { through: [[2, -0.5], [4, 3], [2.5, 6], [5, 9.5]], wide: 1.5 };
    for (const more of [{ river }, { cliff: [6.5, 1, 0.5, 5] }, { cliff: [0, 1, 0.5, 5] }, { cliff: [1, 0, 5, 0.5] }, { second: [5, 7] }]) {
      assert.notEqual(shapes(drawn(more)), plain, `${look.id}: ${Object.keys(more)}`);
      assert.doesNotMatch(drawn(more), /undefined|NaN/);
    }
    assert.ok((drawn({ river }).match(/rotate\(/g) ?? []).length >= 5, `${look.id}: cracks, so the ice isn’t told by colour alone`);
    // The two clocks aren't alike, and nor are a dog that sleeps and one that barks.
    assert.notEqual(shapes(art.clock), shapes(art.second));
    const dog = { houses: [{ place: [2, 2], asleep: true, dog: true, who: PEOPLE.button }] };
    for (const heard of [[false], [true]]) assert.doesNotMatch(drawn(dog, { heard }), /style=/, "the app allows no inline styles");
    assert.notEqual(shapes(drawn(dog, { heard: [false] })), shapes(drawn(dog, { heard: [true] })), look.id);
  }
  const signs = Object.values(SIGNS);
  assert.equal(new Set(signs).size, 3);
});

test("a lamp that somebody carries isn't painted on the street where they set off", () => {
  const { paint } = LOOKS[0].light.midwinter;
  const [wide, tall] = [70, 90];
  const flat = new Float32Array(wide * tall);
  const painted = (houses) => { const px = new Uint32Array(wide * tall); paint.light({ clock: [6, 8], houses }, wide, tall); paint.plan(px, flat, flat); return px; };
  const home = { place: [2, 2], asleep: false };
  assert.notDeepEqual(painted([home]), painted([]), "a house with somebody up lights the street");
  assert.deepEqual(painted([{ ...home, walk: [[2, 2], [5, 2]] }]), painted([]));
});
