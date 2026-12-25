// That Bare Ground's first building and cards still work on the game as it is.
// Spoilers.
import { test } from "node:test";
import assert from "node:assert/strict";
import { CONTENT } from "../../app/palimpsest/content/index.js";
import { FIRST, byLift, doubt, faults, odds, once, papers, right } from "../../scripts/bareground/check.mjs";
import { building, solve } from "../../scripts/bareground/lift.mjs";
import { CARDS, JOBS, ROOMS, START, WEATHER } from "../../scripts/bareground/plan.mjs";
import { harmless, hopeful } from "../../scripts/bareground/players.mjs";
import { WHERE } from "../../scripts/palimpsest-clues.mjs";

test("the first building can be taken down by thinking of each room, and not by luck or habit", () => {
  assert.deepEqual(faults.lifting(), []);
  assert.equal(odds(FIRST, hopeful), 1);
  assert.ok(odds(FIRST, harmless) < 0.15);
});

test("with no jobs, any order that you can walk works: the jobs are what makes it a puzzle", () => {
  assert.equal(solve(building(CONTENT, START, ROOMS, {})).luck(FIRST.full), 1);
});

test("a room can't go if it would leave another with no way in, or with its job undone", () => {
  const no = (name) => FIRST.why(FIRST.full, FIRST.names.indexOf(name));
  assert.equal(no("passage-north"), "cuts off");
  assert.equal(no("furnace"), "job");
  assert.equal(no("yard"), "no way in");
  assert.equal(no("records"), null);
  assert.ok(Object.keys(JOBS).every((name) => ROOMS[name]));
});

test("the weather is counted after every lift: paid once a doorway, every order would cost the same", () => {
  const [least, most] = byLift();
  assert.ok(least < WEATHER && WEATHER < most);
  const [lo, hi] = once();
  assert.equal(lo, hi);
});

test("each card has one right choice, no shorter one, and isn't found by taking the strongest lines", () => {
  assert.deepEqual(faults.cards(), []);
  for (const card of Object.values(CARDS)) assert.deepEqual([right(card).length, card.lines.length, card.room], [1, 9, 5]);
});

test("whether papers are enough can be told, and the first story hasn't enough of them for an ending", () => {
  assert.equal(doubt(CONTENT, WHERE), 1);
  assert.equal(doubt(CONTENT, { rooms: WHERE.rooms, clues: [] }), 2);
  const { ids, fewest, ways } = papers();
  assert.deepEqual([ids.length, fewest, ways.length], [5, 3, 3]);
});
