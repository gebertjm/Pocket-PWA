// Quiet Hours' almanac: a proof of all 366 pages, the calendar and the streak.
import { test } from "node:test";
import assert from "node:assert/strict";
import { LEDGER } from "../../app/quiet/after.js";
import { DATES, NAMES, dateOf, pageOf, pageTown, read } from "../../app/quiet/almanac.js";
import { slipFor } from "../../app/quiet/later.js";
import { PAGES } from "../../app/quiet/pages.js";
import { PEOPLE } from "../../app/quiet/people.js";
import { dayOf, daysBefore, keptUp, runOn, sanitizeQuiet, solved } from "../../app/quiet/save.js";
import { COLS, LATEST, ROWS, along, bed, fromBed } from "../../app/quiet/sound.js";
import { TOWN, TOWNS } from "../../app/quiet/towns.js";
import { hintsOf } from "../../app/quiet/words.js";
import { buried, write } from "../../scripts/quiet/almanac.mjs";
import { prove, proveWhole } from "../../scripts/quiet/check.mjs";

const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

test("there is a page for every date, the 29th of February too, and no two are the same town", () => {
  assert.equal(DATES.length, 366);
  assert.equal(PAGES.length, 366);
  assert.equal(new Set(PAGES).size, 366);
  // A leap year goes through them all, in order.
  assert.deepEqual(Array.from({ length: 366 }, (_, n) => pageOf(daysBefore("2028-12-31", 365 - n))), DATES);
  assert.deepEqual([DATES[0], DATES[59], DATES.at(-1)], ["d-0101", "d-0229", "d-1231"]);
  assert.deepEqual(dateOf("d-0229"), { day: 29, month: "February" });
  assert.equal(pageTown("d-0230"), null);
  assert.equal(pageTown("constructor"), null);
  for (const id of DATES) assert.ok(!Object.hasOwn(TOWN, id));
});

for (let m = 0; m < 12; m++) {
  const ids = DATES.filter((id) => Number(id.slice(2, 4)) === m + 1);
  test(`every page for ${dateOf(ids[0]).month} has one answer, the one it lists, and needs every bell`, () => {
    for (const id of ids) {
      const town = pageTown(id);
      if (town.hours) {
        const { one, all, close, spare, judged } = proveWhole(town);
        assert.deepEqual({ one, all, close, spare, judged }, { one: true, all: 1, close: 0, spare: false, judged: true }, id);
        continue;
      }
      const { right, close, spare } = prove(town);
      const answer = town.answer.flat();
      assert.deepEqual(right, [answer], id);
      assert.equal(spare, false, `${id}: fewer bells would do`);
      for (const p of close) assert.ok(p.every((v, i) => (i % 2 ? Math.abs(v - answer[i]) <= 0.5 : v === answer[i])), `${id}: ${p} nearly works`);
    }
  });
}

test("every page is a town that can be tapped, with people who can hear what they have to", () => {
  for (const id of DATES) {
    const town = pageTown(id);
    const places = [town.clock, ...(town.second ? [town.second] : []), ...town.towers, ...town.houses.map((h) => h.place)];
    const walls = town.cliff ? [...town.walls, town.cliff] : town.walls;
    const pieces = town.river && bed(town.river);
    places.forEach(([x, y], i) => {
      assert.ok(x >= 0.5 && x <= COLS - 0.5 && y >= 0.75 && y <= ROWS - 0.5, `${id}: ${x},${y}`);
      for (const [a, b, w, h] of walls) assert.ok(x <= a - 0.45 || y <= b - 0.45 || x >= a + w + 0.45 || y >= b + h + 0.45, `${id}: ${x},${y} is in a wall`);
      for (const other of places.slice(i + 1)) assert.ok(apart([x, y], other) >= 1, `${id}: ${x},${y} and ${other}`);
      if (pieces) assert.ok(Math.sqrt(fromBed(pieces, [x, y])) - town.river.wide / 2 >= 0.3, `${id}: ${x},${y} is on the river`);
    });
    for (const { walk } of town.houses) for (let t = 0; walk && t <= 12; t += 0.25) {
      const [x, y] = along(walk, t);
      for (const [a, b, w, h] of walls) assert.ok(x <= a - 0.3 || y <= b - 0.3 || x >= a + w + 0.3 || y >= b + h + 0.3, `${id}: a walk through a wall`);
      for (const p of [town.clock, ...town.towers]) assert.ok(apart(p, [x, y]) >= 0.75, `${id}: a walk into ${p}`);
    }
    assert.equal(new Set(town.houses.map((h) => h.id)).size, town.houses.length, `${id}: nobody lives twice`);
    for (const { night } of town.houses) if (town.hours) assert.match(night, /^[za-]{3}$/, id);
    if (!town.hours) assert.ok(town.houses.some((h) => h.asleep && !h.dog) && town.houses.some((h) => !h.asleep), id);
    for (const [tower, late] of town.answer) for (const l of [late].flat()) assert.ok(tower < town.towers.length && l >= 0 && l <= LATEST && Number.isInteger(l * 2), id);
    assert.equal(hintsOf(town).length, town.bells.length * (town.hours ? 4 : 2), id);
  }
});

test("snow never lies on the river, where it would look like one thing and count as another", () => {
  for (const town of [...TOWNS, ...LEDGER, ...DATES.map(pageTown)]) assert.equal(buried(town), false, town.id);
  assert.equal(buried({ river: { through: [[-0.5, 4], [7.5, 4]], wide: 1 }, snow: [[3, 5, 0.75]] }), true);
});

test("snow and ice keep to the winter, and the last night of each month has three hours", () => {
  for (const id of DATES) {
    const { month } = dateOf(id);
    const town = pageTown(id);
    if (town.snow) assert.ok(["November", "December", "January", "February", "March"].includes(month), id);
    if (town.river) assert.ok(["December", "January", "February"].includes(month), id);
    assert.equal(Boolean(town.hours), DATES.findLast((d) => d.startsWith(id.slice(0, 4))) === id, id);
  }
});

test("each page has a slip about the people in it, short and in plain text", () => {
  for (const id of DATES) {
    const town = pageTown(id);
    const { date, slip, after } = slipFor(town);
    assert.equal(date, "From the almanac");
    assert.ok(slip.length <= 260 && after.length <= 120, `${id}: ${slip.length}, ${after.length}`);
    for (const text of [slip, after]) assert.doesNotMatch(text, /[<>"']|—|\s{2}|undefined/, id);
    const here = town.houses.map((h) => h.who.name);
    for (const { name } of Object.values(PEOPLE)) if (new RegExp(`\\b${name.replace("the ", "")}\\b`).test(slip)) assert.ok(here.includes(name), `${id}: ${name} isn’t there`);
  }
});

test("a page is read as it was written", () => {
  assert.equal(new Set(Object.values(NAMES)).size, Object.keys(PEOPLE).length);
  const town = { bells: "LLH", clock: [3.5, 1], towers: [[0.5, 0.75], [6.5, 8.5], [2.25, 4]], walls: [[1, 2, 3, 0.5]], snow: [[3, 6.5, 1.25]], river: { through: [[-0.5, 3], [2, 3.5], [5, 5], [7.5, 6]], wide: 1.5 }, second: [6, 6], cliff: [6.5, 0, 0.5, 4], houses: [{ place: [4, 5], asleep: true, who: "goss" }, { place: [2, 7], asleep: false, who: "wick", walk: [[2, 8], [5, 8]] }, { place: [1, 6], asleep: true, who: "button" }], answer: [[0, 0], [1, 5], [2, 2.5]] };
  const back = read("d-0101", write(town));
  assert.equal(back.name, "1 January");
  for (const k of ["clock", "towers", "walls", "snow", "river", "second", "cliff", "answer"]) assert.deepEqual(back[k], town[k], k);
  assert.deepEqual(back.houses.map((h) => [h.place, h.asleep, h.id]), town.houses.map((h) => [h.place, h.asleep, h.who]));
  assert.deepEqual(back.houses[1].walk, [[2, 7], [2, 8], [5, 8]]);
  assert.deepEqual([back.houses[0].two, back.houses[2].dog], [true, true]);
  const night = { ...town, houses: [{ place: [4, 5], night: "za-", who: "bram" }], answer: [[0, [0, 5, 1]], [1, [1, 1.5, 2]], [2, [4.5, 0, 3]]] };
  const read2 = read("d-0131", write(night));
  assert.deepEqual([read2.answer, read2.houses[0].night, read2.hours.length], [night.answer, "za-", 3]);
  assert.throws(() => write({ ...town, clock: [3.3, 1] }), /can't be written/);
});

test("days are counted by the calendar, over months, years and summer time", () => {
  assert.equal(dayOf(new Date(2026, 0, 5, 23, 59)), "2026-01-05");
  assert.equal(dayOf(new Date(2026, 0, 5, 0, 0)), "2026-01-05");
  assert.deepEqual(["2027-01-01", "2028-03-01", "2027-03-01", "2027-03-29"].map((d) => daysBefore(d, 1)), ["2026-12-31", "2028-02-29", "2027-02-28", "2027-03-28"]);
  assert.equal(daysBefore("2027-01-03", 6), "2026-12-28");
  assert.equal(daysBefore("2027-01-03", 0), "2027-01-03");
});

test("nights in a row go up a day at a time, and start again after a gap", () => {
  let save = sanitizeQuiet({});
  assert.equal(runOn(save, "2026-12-31"), 0);
  for (const day of ["2026-12-30", "2026-12-31", "2027-01-01"]) save = keptUp(save, day);
  assert.deepEqual(save.streak, { last: "2027-01-01", run: 3, best: 3 });
  assert.equal(keptUp(save, "2027-01-01"), save, "once a day");
  assert.equal(keptUp(save, "2026-12-25"), save, "a clock put back changes nothing");
  assert.deepEqual(["2027-01-01", "2027-01-02", "2027-01-03"].map((d) => runOn(save, d)), [3, 3, 0], "there's all of the next day to keep it up");
  save = keptUp(save, "2027-01-05");
  assert.deepEqual(save.streak, { last: "2027-01-05", run: 1, best: 3 });
  // It is kept with everything else, and a full year of pages fits in a save.
  save = { ...save, done: {} };
  for (const id of [...DATES, ...Object.keys(TOWN)]) save = solved(save, id, true);
  const back = sanitizeQuiet(JSON.parse(JSON.stringify(save)));
  assert.equal(Object.keys(back.done).length, 366 + Object.keys(TOWN).length);
  assert.deepEqual(back.streak, save.streak);
});
