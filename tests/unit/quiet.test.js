// Quiet Hours: the rules of sound, a proof of every puzzle, its save and words.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { CLOCK_REACH, COLS, HIGH, LATEST, LOW, ROWS, at, groundOf, hear, judge, mapsOf, soundsOf, travel, wakes } from "../../app/quiet/sound.js";
import { CHAPTERS, TOWNS, atHour, hoursIn } from "../../app/quiet/towns.js";
import { townArt } from "../../app/quiet/art.js";
import { frameOf } from "../../app/quiet/hub.js";
import { LOOKS, lookOf } from "../../app/quiet/looks.js";
import { PEOPLE } from "../../app/quiet/people.js";
import { pitch, score } from "../../app/quiet/ring.js";
import { LETTER, REPORTS, SLIPS } from "../../app/quiet/story.js";
import { ACROSS, DOWN, PARTS, PLACES } from "../../app/quiet/tolling.js";
import { openIds, sanitizeQuiet, solved } from "../../app/quiet/save.js";
import { arrivals, atWindow, bellName, halves, hintsOf, lateness, result, where } from "../../app/quiet/words.js";
import { parseHex } from "../../app/themes.js";
import { prove, proveWhole } from "../../scripts/quiet/check.mjs";
import { WITNESSES, heardAt as reported, placesLeft } from "../../scripts/quiet/stray.mjs";

const app = fileURLToPath(new URL("../../app/", import.meta.url));
const files = readdirSync(`${app}quiet`);
const read = (f) => readFileSync(`${app}${f}`, "utf8");
const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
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
const heardAt = (town, plan, place) => hear(mapsOf(town), soundsOf(town, plan), place);

test("a low bell cancels the clock where they arrive together, and only there", () => {
  const town = open([LOW], [[3.5, 7.5]]);
  const plan = [{ tower: 0, late: 0 }];
  assert.equal(wakes(mapsOf(town), soundsOf(town, plan), [3.5, 4.5]), null, "halfway between them");
  assert.ok(wakes(mapsOf(town), soundsOf(town, plan), [3.5, 5.5]) < 2.2, "nearer the bell, the bell is heard first");
  assert.ok(wakes(mapsOf(town), soundsOf(town, [{ tower: 0, late: 1 }]), [3.5, 5]) === null, "a tick late, the calm is half a step nearer the bell");
});

test("a high bell can't cancel the clock, but it can cancel a low bell", () => {
  const two = open([HIGH], [[3.5, 7.5]]);
  assert.notEqual(wakes(mapsOf(two), soundsOf(two, [{ tower: 0, late: 0 }]), [3.5, 4.5]), null);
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

// ---------- The puzzles ----------
test("there are eight on High Street with one low bell, and eleven on Church Row that add to it, up to a whole night", () => {
  assert.deepEqual(CHAPTERS.map((c) => [c.id, c.from, c.to]), [["high-street", 0, 8], ["church-row", 8, 19]]);
  assert.equal(TOWNS.length, 19);
  assert.deepEqual(TOWNS.map(hoursIn), [...Array(18).fill(1), 3]);
  const voices = TOWNS.map((t) => t.bells.map((b) => (b.voice === HIGH ? "H" : "L")).join(""));
  assert.deepEqual(voices, [...Array(8).fill("L"), ...Array(5).fill("LL"), ...Array(4).fill("LH"), "LLH", "LL"]);
  assert.equal(new Set(TOWNS.map((t) => t.id)).size, 19);
  assert.equal(new Set(TOWNS.map((t) => t.name)).size, 19);
});

// Sleepers lie close to the middle of the calm, so nothing rests on a last digit.
function calm(town) {
  const maps = mapsOf(town);
  for (const { place, asleep, out, who } of town.houses) {
    if (out || !asleep) continue;
    const heard = hear(maps, soundsOf(town, answerOf(town)), place);
    for (const s of heard) assert.ok(Math.abs(s.time - heard[s.gone].time) <= 0.12, `${who.name}: ${Math.abs(s.time - heard[s.gone].time).toFixed(2)}`);
  }
}

for (const town of TOWNS.filter((t) => t.hours)) {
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

for (const town of TOWNS.filter((t) => !t.hours)) {
  test(`${town.name}: one answer, the one it lists, and it needs every bell`, () => {
    const { right, close, spare } = prove(town);
    const answer = town.answer.flat();
    assert.deepEqual(right, [answer]);
    // Nothing else comes close, but for the same towers half a tick out.
    for (const p of close) assert.ok(p.every((v, i) => (i % 2 ? Math.abs(v - answer[i]) <= 0.5 : v === answer[i])), `${p} nearly works`);
    assert.equal(spare, false, "fewer bells would do");
    calm(town);
    assert.ok(judge(town, mapsOf(town), town.bells.map(() => ({ tower: null, late: 0 }))).some((h) => !h.right), "it isn't right before you start");
  });
}

test("the towns are sound: nothing in a wall, off the map or too close to tap", () => {
  for (const town of TOWNS) {
    const places = [town.clock, ...town.towers, ...town.houses.map((h) => h.place)];
    const ground = groundOf(town.walls);
    for (const [i, [x, y]] of places.entries()) {
      assert.ok(x >= 0.5 && x <= COLS - 0.5 && y >= 0.75 && y <= ROWS - 0.5, `${town.id}: ${x},${y}`);
      for (const [a, b, w, h] of town.walls) assert.ok(x <= a - 0.45 || y <= b - 0.45 || x >= a + w + 0.45 || y >= b + h + 0.45, `${town.id}: ${x},${y} is clear of the walls`);
      for (const other of places.slice(i + 1)) assert.ok(apart([x, y], other) >= 1, `${town.id}: ${x},${y} and ${other}`);
      assert.ok(at(travel(ground, town.clock), [x, y]) < 99, `${town.id}: ${x},${y} can be reached`);
    }
    for (const { who } of town.houses) assert.ok(who?.name && who.label, `${town.id}: somebody lives in each house`);
    assert.equal(new Set(town.houses.map((h) => h.who)).size, town.houses.length, `${town.id}: nobody lives twice`);
    for (const view of viewsOf(town)) {
      assert.ok(view.houses.some((h) => h.asleep) && view.houses.some((h) => !h.asleep), town.id);
      for (const [tower, late] of view.answer) assert.ok(tower < town.towers.length && late >= 0 && late <= LATEST && Number.isInteger(late * 2));
    }
  }
});

// ---------- Hints and words ----------
test("the hints give a tower and then a time for every bell, and are the answer", () => {
  for (const town of TOWNS.filter((t) => !t.hours)) {
    const hints = hintsOf(town);
    assert.equal(hints.length, town.bells.length * 2);
    town.answer.forEach(([tower, late], i) => {
      assert.equal(hints[2 * i].tower, tower);
      assert.equal(hints[2 * i + 1].tower, tower);
      assert.ok(hints[2 * i + 1].says.endsWith(late ? `rings ${lateness(late)}.` : "rings with the clock."));
    });
    assert.ok(hints.every((h) => h.hour === null));
  }
  // On a whole night the towers come first, then the times an hour at a time.
  for (const town of TOWNS.filter((t) => t.hours)) {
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
  assert.deepEqual([0, 0.5, 1, 1.5].map(lateness), ["with the clock", "½ tick late", "1 tick late", "1½ ticks late"]);
  const [one, two, three] = [TOWNS[0], TOWNS[8], TOWNS[17]];
  assert.equal(bellName(one.bells, 0), "low bell");
  assert.deepEqual(two.bells.map((_, i) => bellName(two.bells, i)), ["first low bell", "second low bell"]);
  assert.deepEqual(three.bells.map((_, i) => bellName(three.bells, i)), ["first low bell", "second low bell", "high bell"]);
  assert.deepEqual([[1, 1], [3.5, 4.5], [6, 8], [6, 5]].map(where), ["top left", "in the middle", "bottom right", "middle right"]);

  const maps = mapsOf(one);
  const at0 = (plan) => { const heard = hear(maps, soundsOf(one, plan), one.houses[0].place); return [atWindow(one, one.houses[0], heard), arrivals(one, heard)]; };
  assert.deepEqual(at0([{ tower: null, late: 0 }]), ["Bram the baker, asleep. Hears the clock.", "The clock arrives at 4.3."]);
  assert.equal(at0([{ tower: 0, late: 0 }])[0], "Bram the baker, asleep. Hears the low bell and the clock.");
  assert.equal(at0(answerOf(one))[0], "Bram the baker, asleep. The sounds cancel out, so it’s quiet here.");
  assert.equal(atWindow(two, { who: PEOPLE.twins, asleep: true }, []), "The Pell twins, asleep. Nothing reaches this window.");
  assert.equal(atWindow(two, { who: PEOPLE.twins, asleep: true }, [{ bell: 1, gone: null }]), "The Pell twins, asleep. Hear the second low bell.");
  assert.equal(atWindow(two, { who: PEOPLE.osk, out: true }, [{ bell: 1, gone: null }]), "Osk the cobbler, out for now. Nothing here can wake them.");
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
  const blank = { done: {}, tries: {}, listened: [], last: null };
  for (const raw of [null, 7, "x", [], {}, { done: [], tries: 3, listened: {}, last: 4 }]) assert.deepEqual(sanitizeQuiet(raw), blank);
  const good = { done: { "one-window": { first: true } }, tries: { "two-beds": { bells: [[1, 2.5], [null, 0]], strikes: 3, hints: 1 } }, listened: ["two-beds"], last: "two-beds" };
  assert.deepEqual(sanitizeQuiet(good), good);
  assert.deepEqual(sanitizeQuiet(JSON.parse(JSON.stringify(good))), good);
  const bad = { done: { "<b>": { first: true }, ok: { first: "yes", more: 1 } }, tries: { a: { bells: [[1, 2.3]] }, b: { bells: [[-1, 1]] }, c: { bells: "x" }, d: { bells: [[0, 1]], strikes: -4, hints: 1.5 } }, listened: ["ok", "ok", 4], last: "NO" };
  assert.deepEqual(sanitizeQuiet(bad), { done: { ok: { first: false } }, tries: { d: { bells: [[0, 1]], strikes: 0, hints: 0 } }, listened: ["ok"], last: null });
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

test("the game stands alone but for the sound every game shares, stays within 220 KB, and loads only when it's opened", () => {
  const shared = [];
  for (const f of files.filter((n) => n.endsWith(".js"))) for (const [, from] of read(`quiet/${f}`).matchAll(/from "([^"]+)"/g)) {
    if (from.startsWith("../")) shared.push(`${f} ${from}`);
    else assert.match(from, /^\.\/[a-z]+\.js$/, `${f} imports ${from}`);
  }
  assert.deepEqual(shared, ["ring.js ../game/audio.js", "ring.js ../game/save.js"]);
  const size = files.reduce((n, f) => n + statSync(`${app}quiet/${f}`).size, 0);
  assert.ok(size < 220_000, `${size} bytes`);
  const main = read("app.js");
  assert.deepEqual([...main.matchAll(/^import .*quiet\/(\w+)/gm)].map((m) => m[1]), ["save"], "only the save comes with the app");
  assert.match(main, /import\("\.\/quiet\/main\.js"\)/);
  assert.doesNotMatch(read("index.html"), /quiet\.css/);
  assert.doesNotMatch(read("quiet/save.js"), /^import/m);
});

test("the bell in the hand can be read on its button, in both modes", () => {
  const css = read("quiet/quiet.css");
  const light = (hex) => { const [r, g, b] = parseHex(hex).map((v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const pairs = [...css.matchAll(/--qh-hand: (#\w+);\s*--qh-hand-text: (#\w+);/g)];
  assert.equal(pairs.length, 2);
  for (const [, a, b] of pairs) {
    const [x, y] = [light(a), light(b)].sort((p, q) => q - p);
    assert.ok((x + 0.05) / (y + 0.05) >= 4.5, `${a} on ${b}`);
  }
});

test("a hint's label is whole wherever its tower stands", () => {
  let near = 0;
  for (const town of TOWNS) for (const { tower, label } of hintsOf(town)) {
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
  const at0 = (plan, place) => score(town.bells, hear(mapsOf(town), soundsOf(town, plan), place));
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

test("every bell in a town has its own pitch, low ones under the clock and high ones over it", () => {
  for (const { id, bells } of TOWNS) {
    const pitches = bells.map((_, i) => pitch(bells, i));
    assert.equal(new Set(pitches).size, bells.length, id);
    bells.forEach((b, i) => assert.ok(b.voice === HIGH ? pitches[i] > pitch(bells, null) : pitches[i] < pitch(bells, null), id));
  }
});

test("every puzzle has a slip and a line for afterwards, short, in order, and about the people who live there", () => {
  assert.deepEqual(Object.keys(SLIPS), TOWNS.map((t) => t.id));
  let before = Date.parse(`${LETTER.date} 2001`);
  for (const town of TOWNS) {
    const { date, slip, after } = SLIPS[town.id];
    const day = Date.parse(`${date} 2001`);
    assert.ok(day > before, `${town.id}: ${date}`);
    before = day;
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
  const left = WITNESSES.map((_, i) => placesLeft(i + 1).length);
  assert.equal(left[0], PLACES.length, "one report says nothing about where");
  assert.ok(left.every((n, i) => !i || n <= left[i - 1]));
  assert.equal(left.at(-1), 1);
  const homes = PARTS.flatMap((p) => p.roofs.map(String));
  for (const w of WITNESSES) assert.ok(homes.includes(String(w.at)), `${w.chapter}: they live in a house on the map`);
});

test("the map has a part for each chapter, big enough to tap, on the map and apart", () => {
  for (const c of CHAPTERS) assert.equal(PARTS.find((p) => p.id === c.id)?.name, c.name);
  const frames = PARTS.map(frameOf);
  const step = 288 / ACROSS; // pixels, on the narrowest phone
  frames.forEach((f, i) => {
    assert.ok(f.left >= 0 && f.top >= 0 && f.left + f.wide <= ACROSS && f.top + f.tall <= DOWN, PARTS[i].id);
    assert.ok(f.wide * step >= 44 && f.tall * step >= 44, `${PARTS[i].id}: ${f.wide * step} by ${f.tall * step}`);
  });
  const built = frames.filter((_, i) => CHAPTERS.some((c) => c.id === PARTS[i].id));
  for (const [i, a] of built.entries()) for (const b of built.slice(i + 1)) assert.ok(a.left + a.wide <= b.left || b.left + b.wide <= a.left || a.top + a.tall <= b.top || b.top + b.tall <= a.top, "frames don’t overlap");
});

test("each look has a light for every part of town, and tells everything by shape", () => {
  assert.equal(lookOf("nonsense"), LOOKS[0]);
  assert.equal(lookOf(null), LOOKS[0]);
  const town = atHour(TOWNS.at(-1), 0);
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
