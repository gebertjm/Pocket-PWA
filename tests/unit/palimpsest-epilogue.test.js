// That the epilogue can be solved, by the clues that are there to read, and that
// the part of it still on paper goes on being possible. Spoilers.
import { test } from "node:test";
import assert from "node:assert/strict";
import { PLACES, faults, pleases } from "../../scripts/epilogue/check.mjs";
import { CLUES } from "../../scripts/epilogue/clues.mjs";
import { HOUSES } from "../../scripts/epilogue/houses.mjs";
import { TRUE_ROOMS, arrangements, copied, reason } from "../../scripts/epilogue/search.mjs";

test("the missing sheet fills the ground, can be walked, and agrees with the sheets on either side of it", () => assert.deepEqual(faults.sheet(), []));

test("each paper hangs on something that's in the game, and each clue is there to read in two places", () => assert.deepEqual(faults.words(), []));

test("the clues leave one sheet, the true one; none can be spared, and it can be reasoned out", () => assert.deepEqual(faults.answer(), []));

test("the check notices a clue that's too weak, and one that says something false", () => {
  assert.ok(arrangements(CLUES.slice(0, -1), 5).length > 1);
  assert.equal(reason(CLUES.slice(0, -1)).done, false);
  const false_ = { text: "The Cold Store is on the west wall", of: ["cold"], holds: ({ cold }) => cold.some(([x]) => x === 0) };
  assert.equal(arrangements([...CLUES, false_]).length, 0);
  assert.deepEqual(copied(), []);
  assert.equal(Object.keys(TRUE_ROOMS).length, 12);
});

test("wherever the first house has Miss Lorne's room, there's a second that pleases everybody", () => {
  assert.equal(PLACES.length, 17);
  assert.deepEqual(Object.keys(HOUSES), ["ends", "corner", "bay"]);
  assert.deepEqual(faults.houses(), []);
  // A house for one place doesn't pass for another that it isn't over.
  assert.equal(pleases("ends", "D4-D5", HOUSES.ends["B2-B3"]), "your room isn't over it");
});
