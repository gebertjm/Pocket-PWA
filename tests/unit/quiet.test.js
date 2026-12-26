// Quiet Hours: the rules of sound, a proof of every puzzle, its save and words.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { CLOCK_REACH, COLS, HIGH, LATEST, LOW, ROWS, at, groundOf, hear, judge, mapsOf, soundsOf, travel, wakes } from "../../app/quiet/sound.js";
import { CHAPTERS, TOWNS } from "../../app/quiet/towns.js";
import { townArt } from "../../app/quiet/art.js";
import { openIds, sanitizeQuiet, solved } from "../../app/quiet/save.js";
import { arrivals, atWindow, bellName, halves, hintsOf, lateness, result, where } from "../../app/quiet/words.js";
import { parseHex } from "../../app/themes.js";
import { prove } from "../../scripts/quiet/check.mjs";

const app = fileURLToPath(new URL("../../app/", import.meta.url));
const files = readdirSync(`${app}quiet`);
const read = (f) => readFileSync(`${app}${f}`, "utf8");
const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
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
test("there are eight on High Street with one low bell, and ten on Church Row that add to it", () => {
  assert.deepEqual(CHAPTERS.map((c) => [c.id, c.from, c.to]), [["high-street", 0, 8], ["church-row", 8, 18]]);
  assert.equal(TOWNS.length, 18);
  const voices = TOWNS.map((t) => t.bells.map((b) => (b.voice === HIGH ? "H" : "L")).join(""));
  assert.deepEqual(voices, [...Array(8).fill("L"), ...Array(5).fill("LL"), ...Array(4).fill("LH"), "LLH"]);
  assert.equal(new Set(TOWNS.map((t) => t.id)).size, 18);
  assert.equal(new Set(TOWNS.map((t) => t.name)).size, 18);
});

for (const town of TOWNS) {
  test(`${town.name}: one answer, the one it lists, and it needs every bell`, () => {
    const { right, close, spare } = prove(town);
    const answer = town.answer.flat();
    assert.deepEqual(right, [answer]);
    // Nothing else comes close, but for the same towers half a tick out.
    for (const p of close) assert.ok(p.every((v, i) => (i % 2 ? Math.abs(v - answer[i]) <= 0.5 : v === answer[i])), `${p} nearly works`);
    assert.equal(spare, false, "fewer bells would do");
    // Sleepers lie close to the middle of the calm, so nothing rests on a last digit.
    const maps = mapsOf(town);
    for (const { place, asleep, who } of town.houses) {
      const heard = hear(maps, soundsOf(town, answerOf(town)), place);
      if (asleep) for (const s of heard) assert.ok(Math.abs(s.time - heard[s.gone].time) <= 0.12, `${who}: ${Math.abs(s.time - heard[s.gone].time).toFixed(2)}`);
    }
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
    assert.ok(town.houses.some((h) => h.asleep) && town.houses.some((h) => !h.asleep), town.id);
    assert.equal(new Set(town.houses.map((h) => h.who)).size, town.houses.length, `${town.id}: nobody lives twice`);
    for (const [tower, late] of town.answer) assert.ok(tower < town.towers.length && late >= 0 && late <= LATEST && Number.isInteger(late * 2));
  }
});

// ---------- Hints and words ----------
test("the hints give a tower and then a time for every bell, and are the answer", () => {
  for (const town of TOWNS) {
    const hints = hintsOf(town);
    assert.equal(hints.length, town.bells.length * 2);
    town.answer.forEach(([tower, late], i) => {
      assert.equal(hints[2 * i].tower, tower);
      assert.equal(hints[2 * i + 1].tower, tower);
      assert.ok(hints[2 * i + 1].says.endsWith(late ? `rings ${lateness(late)}.` : "rings with the clock."));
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
  assert.deepEqual(at0([{ tower: null, late: 0 }]), ["The baker, asleep. Hears the clock.", "The clock arrives at 4.3."]);
  assert.equal(at0([{ tower: 0, late: 0 }])[0], "The baker, asleep. Hears the low bell and the clock.");
  assert.equal(at0(answerOf(one))[0], "The baker, asleep. The sounds cancel out, so it’s quiet here.");
  assert.equal(atWindow(two, { who: "The twins", asleep: true }, []), "The twins, asleep. Nothing reaches this window.");
  assert.equal(atWindow(two, { who: "The twins", asleep: true }, [{ bell: 1, gone: null }]), "The twins, asleep. Hear the second low bell.");
});

test("a strike is told in names", () => {
  const town = TOWNS[7];
  const all = (fn) => town.houses.map((h) => ({ right: fn(h) }));
  const names = (asleep) => town.houses.filter((h) => h.asleep === asleep).length;
  assert.ok(names(true) === 3 && names(false) === 3);
  assert.equal(result(town, all(() => true)), "Everyone slept, and everyone awake heard the hour.");
  assert.match(result(town, all((h) => !h.asleep)), /^The \w+, the \w+ and the \w+ woke up\.$/);
  assert.match(result(town, all((h) => h.asleep)), /^The [\w ]+, the [\w ]+ and the [\w ]+ never heard the hour\.$/);
  assert.match(result(town, all(() => false)), /woke up\. The .* never heard the hour\.$/);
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

test("the game stands alone, stays within 220 KB, and loads only when it's opened", () => {
  for (const f of files.filter((n) => n.endsWith(".js"))) for (const [, from] of read(`quiet/${f}`).matchAll(/from "([^"]+)"/g)) assert.match(from, /^\.\/[a-z]+\.js$/, `${f} imports ${from}`);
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
    const art = townArt(town, { plan, hand: 0, heard: null, listening: null, hints: new Map([[tower, label]]) });
    const y = Number(art.match(/<text y="(-?\d+)"[^>]*class="qh-hint"/)[1]) + town.towers[tower][1] * 100;
    if (town.towers[tower][1] > 8) near++;
    assert.ok(y >= 26 && y <= 890, `${town.id}: ${label} at ${y} of 900`);
  }
  assert.ok(near, "some stand by the bottom edge");
});
