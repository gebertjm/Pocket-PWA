// That Bare Ground is worth playing, and its end can be worked out, on the game as it
// is. The rest of what its screens go by is in palimpsest-bare.test.js, and the rest of
// the end in palimpsest-bare-end.test.js.
// Spoilers.
import { test } from "node:test";
import assert from "node:assert/strict";
import { FAIR } from "../../app/palimpsest/content/index.js";
import { building } from "../../app/palimpsest/engine/bare.js";
import { marksOf, papersOf, placesOf, survey } from "../../app/palimpsest/engine/bare-end.js";
import { beyond, inside, layout, through } from "../../app/palimpsest/engine/grid.js";
import { step } from "../../app/palimpsest/engine/puzzles.js";
import { paperWords } from "../../app/palimpsest/ui/words.js";
import { FIELDS, FIRST, byLift, ending, faults, firsts, needed, odds, once, right, shutdown } from "../../scripts/bareground/check.mjs";
import { houses, nameOf } from "../../scripts/bareground/house.mjs";
import { solve } from "../../scripts/bareground/lift.mjs";
import { MACHINES } from "../../scripts/bareground/machines.mjs";
import { farewells } from "../../scripts/bareground/own.mjs";
import { BUILDINGS, CARDS } from "../../scripts/bareground/plan.mjs";
import { harmless, hopeful } from "../../scripts/bareground/players.mjs";

test("every building can be taken down by thinking of each room, and not by luck or habit", () => {
  assert.equal(FIELDS.length, 4);
  assert.deepEqual(faults.lifting(), []);
  assert.equal(odds(FIRST, hopeful), 1);
  assert.ok(odds(FIRST, harmless) < 0.15);
});

test("with no jobs, any order that you can walk works: the jobs are what makes it a puzzle", () => {
  for (const { content, start, rooms, b } of BUILDINGS.map((plan, i) => ({ ...plan, b: FIELDS[i].b }))) assert.equal(solve(building(content, start, rooms, {}, b)).luck(b.full), 1);
});

test("a room can't go if it would leave another with no way in, or with its job undone", () => {
  const no = (name) => FIRST.why(FIRST.full, FIRST.names.indexOf(name));
  assert.equal(no("passage-north"), "cuts off");
  assert.equal(no("furnace"), "job");
  assert.equal(no("yard"), "no way in");
  assert.equal(no("records"), null);
});

test("a last job can wait for another room to go, or need one that still stands", () => {
  const { b } = FIELDS.find((f) => f.id === "1937");
  const bit = (name) => 1 << b.names.indexOf(name);
  const why = (name, ...lifted) => b.why(lifted.reduce((m, n) => m & ~bit(n), b.full), b.names.indexOf(name));
  assert.equal(why("old-library"), null);
  assert.equal(why("old-library", "old-study"), "job");
  assert.equal(why("old-waiting"), "job");
  assert.equal(why("old-waiting", "old-study"), null);
});

test("the weather is counted after every lift: paid once a doorway, every order would cost the same", () => {
  for (const field of FIELDS) {
    const [least, most] = byLift(field);
    assert.ok(least < field.weather && field.weather < most, field.id);
  }
  const [lo, hi] = once();
  assert.equal(lo, hi);
});

test("each card has one right choice, no shorter one, and isn't found by taking the strongest lines", () => {
  assert.deepEqual(faults.cards(), []);
  assert.equal(Object.keys(CARDS).length, 6);
  for (const card of Object.values(CARDS)) assert.deepEqual([right(card).length, card.lines.length, card.room], [1, 9, 5]);
});

test("three machines can be shut down from wherever they've been left, and not by going back the way they were started", () => {
  assert.deepEqual(faults.machines(), []);
  assert.deepEqual(Object.values(MACHINES).map((m) => shutdown(m).way.length), [3, 5, 3]);
  const after = (m, ...moves) => moves.reduce((state, on) => step(m, state, on, () => true).to, m.start);
  assert.equal(after(MACHINES.dynamo, "lamps", "main"), "running");
  assert.equal(after(MACHINES.pump, "middle"), "111");
  assert.equal(after(MACHINES.fire, "damper"), "lit");
});

test("the end has an answer for a player's own house: a few papers are enough, and not just any", () => {
  assert.deepEqual(ending(firsts().filter((_, i) => i % 3 === 0)), []);
});

test("somebody's own house can always be taken down, and most of the seven can leave with what they asked for", () => {
  for (const [place, sheet] of firsts().slice(0, 4)) {
    const f = farewells(sheet);
    assert.ok(f.best() >= 5 && f.best() <= 7, place);
    assert.ok(solve(f).luck(f.full) === 1, place);
  }
});

// A second way of telling, without the surveyor's reasoning: put the rooms
// everywhere they'll go, and read what their papers would say from the game's plan.
test("the next surveyor puts down what has to be so, and nothing else", () => {
  const small = { ...FAIR, footprint: { columns: 4, rows: 3 } };
  const hall = { plate: "vestibule", at: [2, 0], turn: 0 };
  const said = (sheet) => { const plan = layout(small, sheet); return plan.rooms.map((r) => `${r.plate} ${r.doors.map((d) => { const next = plan.on(beyond(d.at, d.side)); return `${d.side}${"NS".includes(d.side) ? d.at[0] - r.at[0] : d.at[1] - r.at[1]}${next ? next.plate + !!through(plan, d) : ""}`; }).sort().join()}`); };
  let one = 0;
  let more = 0;
  for (const sheet of [
    [hall, { plate: "crossing", at: [2, 1], turn: 0 }, { plate: "study", at: [1, 1], turn: 0 }, { plate: "passage", at: [3, 1], turn: 2 }],
    [hall, { plate: "lodge", at: [1, 0], turn: 0 }, { plate: "crossing", at: [2, 1], turn: 0 }, { plate: "study", at: [1, 1], turn: 0 }],
  ]) {
    const truth = said(sheet);
    const marks = marksOf(small, sheet);
    const all = [];
    const lay = (list) => {
      if (list.length === sheet.length) { all.push([said(list), nameOf(placesOf(small, list)), placesOf(small, list)]); return; }
      const { plate } = sheet[list.length];
      for (let turn = 0; turn < 4; turn++) for (let x = 0; x < 4; x++) for (let y = 0; y < 3; y++) {
        const next = [...list, { plate, at: [x, y], turn }];
        const { rooms } = layout(small, next);
        const cells = rooms.flatMap((r) => r.cells);
        if (cells.every((c) => inside(small, c)) && new Set(cells.map(String)).size === cells.length) lay(next);
      }
    };
    lay([hall]);
    const papers = papersOf(small, sheet);
    for (let mask = 0; mask < 1 << papers.length; mask++) {
      const set = papers.filter((_, i) => (mask >> i) & 1);
      const could = all.filter(([says, , rooms]) => says.every((s, i) => (i && !((mask >> (i - 1)) & 1)) || s === truth[i]) && marks.every((m) => rooms.some((r) => r.plate === m.plate && r.mask === m.mask)));
      const names = [...new Set(could.map(([, name]) => name))].sort();
      assert.deepEqual(houses(small, sheet, set, 1e6).map(nameOf).sort(), names);
      const { done, placed } = survey(small, sheet, set);
      for (const r of placed) assert.ok(could.every(([, , rooms]) => rooms.some((o) => o.plate === r.plate && o.mask === r.mask)));
      if (done) { assert.equal(names.length, 1); one++; }
      if (names.length > 1) more++;
    }
  }
  assert.ok(one > 2 && more > 2);
});

test("a paper says what is through each door, and which of two doors is which", () => {
  const [, sheet] = firsts()[0];
  const lines = papersOf(FAIR, sheet).map((p) => paperWords(FAIR, p));
  assert.ok(lines.every((l) => /^[A-Z].*\. (North|East|South|West)/.test(l)), lines.join("\n"));
  const two = { plate: "furnace", doors: [{ side: "E", to: "passage" }, { side: "E", to: "middle", wall: true }] };
  assert.equal(paperWords(FAIR, two), "Furnace Room. East, the south one: a Passage. East, the north one: Miss Lorne's wall.");
  assert.ok(needed(FAIR, sheet).room >= 2);
});

test("there are words for all of it, and none of them gives away what the first game leaves unsaid", () => {
  assert.deepEqual(faults.words(), []);
});
