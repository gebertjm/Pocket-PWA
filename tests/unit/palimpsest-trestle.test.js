// The Trestle's outlines, and that the clues to where rooms stood have one answer.
import { test } from "node:test";
import assert from "node:assert/strict";
import { CONTENT } from "../../app/palimpsest/content/index.js";
import { signature, stand } from "../../app/palimpsest/engine/grid.js";
import { trueRooms } from "../../app/palimpsest/engine/ink.js";
import * as T from "../../app/palimpsest/trestle.js";
import { arrangements, check } from "../../scripts/palimpsest-checks.mjs";
import { CLUES, WHERE } from "../../scripts/palimpsest-clues.mjs";

const spot = (t, i = 0) => [t.rooms[i].plate, ...t.rooms[i].at, t.rooms[i].turn];

test("outlines go on clear ground, move, turn and rub out, and never leave the sheet", () => {
  const start = T.emptyTrestle();
  let t = T.pencil(CONTENT, T.pencil(CONTENT, start, "records"), "laboratory");
  assert.deepEqual(start, T.emptyTrestle(), "nothing is changed in place");
  assert.deepEqual([spot(t), spot(t, 1)], [["records", 0, 4, 0], ["laboratory", 2, 4, 0]]);
  t = T.move(CONTENT, t, 0, [1, 1]);
  assert.deepEqual(spot(t), ["records", 1, 1, 0]);
  assert.deepEqual(spot(T.move(CONTENT, t, 0, [4, 5])), ["records", 3, 4, 0], "over the edge, as near as it can");
  assert.deepEqual(T.move(CONTENT, t, 1, [1, 1]).rooms[1].at, [1, 1], "over another outline");
  // A long room turned in the corner is nudged back in.
  let p = T.move(CONTENT, T.pencil(CONTENT, start, "drawing"), 0, [0, 5]);
  for (let i = 0; i < 4; i++) { p = T.turn(CONTENT, p, 0); assert.ok(stand(CONTENT, p.rooms[0]).cells.every(([x, y]) => x < 5 && y < 6)); }
  // The Passage looks the same both ways up only if its doors do.
  for (const plate of Object.keys(CONTENT.plates)) {
    const one = { rooms: [{ plate, at: [2, 2], turn: 0 }], under: false };
    const next = T.turn(CONTENT, one, 0);
    if (next !== one) assert.notEqual(signature(stand(CONTENT, next.rooms[0])), signature(stand(CONTENT, one.rooms[0])), plate);
  }
  assert.deepEqual(T.rubOut(t, 0).rooms.map((o) => o.plate), ["laboratory"]);
});

test("every place on the sheet can be reached by tapping", () => {
  for (const plate of ["passage", "records", "lodge"]) for (const turn of [0, 1]) {
    const at = new Set();
    for (let x = 0; x < 5; x++) for (let y = 0; y < 6; y++) at.add(String(T.move(CONTENT, { rooms: [{ plate, at: [0, 0], turn }], under: false }, 0, [x, y]).rooms[0].at));
    const { cells } = stand(CONTENT, { plate, at: [0, 0], turn });
    const [w, h] = [0, 1].map((k) => Math.max(...cells.map((c) => c[k])) + 1);
    assert.equal(at.size, (6 - w) * (7 - h), `${plate} ${turn}`);
  }
});

test("the trestle has a limit, and loading keeps only what is good", () => {
  let t = T.emptyTrestle();
  for (let i = 0; i < T.OUTLINES_KEPT; i++) t = T.pencil(CONTENT, t, "records");
  assert.equal(t.rooms.length, T.OUTLINES_KEPT, "even when there is no clear ground left");
  assert.equal(T.pencil(CONTENT, t, "records"), t);
  const good = { plate: "records", at: [0, 4], turn: 3 };
  assert.deepEqual(T.cleanTrestle(CONTENT, { rooms: [good, { ...good, at: [4, 5] }, { ...good, plate: "toString" }, { ...good, turn: 4 }, { ...good, at: "04" }, null, { ...good, at: [0.5, 1] }], under: "yes" }), { rooms: [good], under: false });
  for (const bad of [null, 7, [], { rooms: {} }]) assert.deepEqual(T.cleanTrestle(CONTENT, bad), T.emptyTrestle());
});

// Spoilers.
test("the clues to where four rooms stood leave exactly one arrangement, the true one", () => {
  const all = arrangements(CONTENT, WHERE);
  assert.equal(all.length, 1);
  const ids = [...trueRooms(CONTENT, [CONTENT.start, ...Object.values(all[0]).map(({ plate, at, turn }) => ({ plate, at, turn }))]).values()];
  assert.deepEqual(ids.sort(), Object.values(WHERE.rooms).sort());
  // The visitors' plan is a red herring: it has the Darkroom at the front.
  assert.ok(!all.some((a) => a.darkroom.cells.some(([, y]) => y === 0)));
});

test("the check finds clues that can't be read, or leave room for doubt", () => {
  const few = { ...WHERE, clues: WHERE.clues.filter((c) => c.source[1] !== "standing-door") };
  assert.match(check(CONTENT, CLUES, few).join(), /12 arrangements fit/);
  const lost = { ...CONTENT, survivals: CONTENT.survivals.filter((s) => s.id !== "standing-door") };
  assert.match(check(lost, CLUES, WHERE).join(), /there is no survival "standing-door"/);
  const moved = { ...CONTENT, truth: { 1941: { ...CONTENT.truth[1941], records: { plate: "records", at: [0, 0], turn: 0 } } } };
  assert.match(check(moved, CLUES, WHERE).join(), /records in the wrong place/);
});
