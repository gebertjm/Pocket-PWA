// Ink, pins and what lasts. Spoilers: this reads content/truth.js.
import { test } from "node:test";
import assert from "node:assert/strict";
import { CONTENT } from "../../app/palimpsest/content/index.js";
import * as E from "../../app/palimpsest/engine/expedition.js";
import { behind, beyond, layout, reachable, stand } from "../../app/palimpsest/engine/grid.js";
import { conditions, works } from "../../app/palimpsest/engine/conditions.js";
import * as I from "../../app/palimpsest/engine/ink.js";
import { seedFrom } from "../../app/palimpsest/engine/rng.js";

const TRUTH = CONTENT.truth[CONTENT.sheet];
const lost = (e) => CONTENT.plates[e.plate].lost; // see palimpsest-lacuna.test.js
const all = Object.entries(TRUTH);
const world = (over = {}) => ({ ...I.emptyWorld(), ...over });
const inked = (...ids) => ids.map((id) => ({ id, number: 1 }));

test("the true plan stands: nothing overlaps, nothing misfits, everything works", () => {
  const sheet = E.checkSheet(CONTENT, [CONTENT.start, ...all.map(([, e]) => e)]);
  assert.equal(sheet.length, all.length + 1);
  const plan = layout(CONTENT, sheet);
  const now = conditions(CONTENT, plan);
  assert.equal(reachable(plan).size, plan.rooms.length - 1, "all but the yard");
  for (const room of plan.rooms) {
    if (CONTENT.plates[room.plate].needs) assert.ok(works(CONTENT, now, room), room.plate);
    for (const door of room.doors) assert.ok(["room", "ground"].includes(behind(CONTENT, plan, door).kind), `${room.plate} ${door.side}`);
    for (const w of room.windows) assert.equal(plan.on(beyond(w.at, w.side)), null, room.plate);
  }
  const count = {};
  for (const [, e] of all) count[e.plate] = (count[e.plate] || 0) + 1;
  for (const [plate, n] of Object.entries(count)) assert.ok(lost({ plate }) || CONTENT.plates[plate].copies >= n, plate);
});

test("a room is in ink only where, and as, it stood", () => {
  const start = CONTENT.start;
  const ids = (entry) => [...I.trueRooms(CONTENT, [start, entry]).values()];
  for (const [id, e] of all) assert.deepEqual(ids(e), [id]);
  assert.deepEqual(ids({ ...TRUTH.furnace, turn: 2 }), [], "right place, wrong way round");
  assert.deepEqual(ids({ ...TRUTH.furnace, at: [0, 1] }), []);
  // A Crossing is the same whichever way it's turned.
  for (const turn of [0, 1, 2, 3]) assert.deepEqual(ids({ ...TRUTH.crossing, turn }), ["crossing"]);
  assert.equal(I.trueRooms(CONTENT, [start]).size, 0, "the first room was never in doubt");
});

test("nothing about a lay gives a true place away beforehand", () => {
  // The same rules with no truth in them say the same about every lay.
  const blind = { ...CONTENT, truth: { [CONTENT.sheet]: {} } };
  let seen = 0;
  for (let n = 1; n <= 40; n++) {
    let run = E.newExpedition(CONTENT, { seed: seedFrom(n) });
    for (let i = 0; i < 4; i++) {
      const options = E.options(CONTENT, run);
      assert.deepEqual(options, E.options(blind, run));
      seen += options.filter((o) => I.trueRooms(CONTENT, [CONTENT.start, o]).size).length;
      if (!options.length) break;
      const o = options[(n * 7 + i) % options.length];
      const lay = { type: "lay", slot: o.slot, at: o.at, turn: o.turn };
      const next = E.apply(CONTENT, run, lay);
      assert.deepEqual(next, E.apply(blind, run, lay), "nor does it pay to be right");
      run = next;
    }
  }
  assert.ok(seen > 20, `true lays among them: ${seen}`);
});

test("attesting twice is attesting once", () => {
  const sheet = [CONTENT.start, TRUTH.lodge, { ...TRUTH.crossing, turn: 3 }, { plate: "darkroom", at: [3, 0], turn: 1 }];
  const once = I.attest(CONTENT, world(), sheet, 4);
  assert.deepEqual(once.attested, [{ id: "lodge", number: 4 }, { id: "crossing", number: 4 }]);
  assert.equal(I.attest(CONTENT, once, sheet, 5), once);
});

test("two pins, and only of rooms in ink", () => {
  let w = world({ attested: inked("lodge", "crossing", "furnace") });
  assert.equal(I.togglePin(CONTENT, w, "records"), w);
  for (const id of ["lodge", "crossing"]) w = I.togglePin(CONTENT, w, id);
  assert.equal(I.togglePin(CONTENT, w, "furnace"), w);
  assert.deepEqual(I.togglePin(CONTENT, w, "lodge").pins, ["crossing"]);
});

test("pinned rooms stand at the start, free, and leave the cabinet", () => {
  const from = I.beginning(CONTENT, world({ attested: inked("lodge", "passage-north", "refectory"), pins: ["passage-north", "refectory"] }));
  const run = E.newExpedition(CONTENT, { seed: "K7M2QX", number: 5, from });
  assert.deepEqual(E.sheetOf(CONTENT, run).map((r) => r.plate), ["vestibule", "passage", "refectory"]);
  const left = [...run.tray, ...run.cabinet];
  assert.equal(left.filter((p) => p === "refectory").length, 0);
  assert.equal(left.filter((p) => p === "passage").length, CONTENT.plates.passage.copies - 1);
  // The gifts come from ink and not from the pins, and laying's own aren't given.
  assert.equal(run.coherence, CONTENT.rules.coherence + 2);
  assert.equal(run.slips, CONTENT.rules.slips + 1);
  assert.deepEqual(E.checkRun(CONTENT, JSON.parse(JSON.stringify(run))), run);
  // A seed and a log still replay it.
  const o = E.options(CONTENT, run)[0];
  const next = E.apply(CONTENT, run, { type: "lay", slot: o.slot, at: o.at, turn: o.turn });
  assert.deepEqual(E.replay(CONTENT, run, next.log), next);
});

test("without anything lasting, expeditions are as they always were", () => {
  const plain = E.newExpedition(CONTENT, { seed: "K7M2QX" });
  assert.deepEqual(E.newExpedition(CONTENT, { seed: "K7M2QX", from: I.beginning(CONTENT, world()) }), plain);
  // One saved by 1.31.0 says nothing of how it began.
  const { from, ...old } = plain;
  assert.deepEqual(E.checkRun(CONTENT, old), plain);
});

test("after three dry expeditions the first tray always holds a Passage, until there is ink", () => {
  let w = world();
  for (let i = 0; i < 3; i++) { assert.equal(I.beginning(CONTENT, w).sure, null); w = I.endOn(w); }
  const { sure } = I.beginning(CONTENT, w);
  assert.equal(sure, "passage");
  for (let n = 1; n <= 60; n++) {
    const run = E.newExpedition(CONTENT, { seed: seedFrom(n), from: { sure } });
    assert.ok(run.tray.includes("passage"), `${n}`);
    assert.equal(run.tray.length + run.cabinet.length, 15);
  }
  const wet = { ...w, attested: inked("lodge") };
  assert.equal(I.beginning(CONTENT, wet).sure, null);
  assert.equal(I.endOn(wet), wet);
});

test("a damaged world keeps whatever is good", () => {
  const w = I.cleanWorld(CONTENT, { attested: [{ id: "lodge", number: 2 }, { id: "lodge", number: 3 }, { id: "constructor" }, null, { id: "crossing", number: "x" }], pins: ["crossing", "furnace", "crossing", 4], dry: -1 });
  assert.deepEqual(w, { v: 1, attested: [{ id: "lodge", number: 3 }, { id: "crossing", number: 0 }], pins: ["crossing"], dry: 0, solved: [], tools: [], tool: null, letters: false });
  assert.deepEqual(I.cleanWorld(CONTENT, { solved: [{ id: "dynamo", number: 2 }, { id: "toString" }, 4] }).solved, [{ id: "dynamo", number: 2 }]);
  for (const bad of [null, 5, [], "x"]) assert.deepEqual(I.cleanWorld(CONTENT, bad), I.emptyWorld());
  assert.deepEqual(I.cleanBeginning(CONTENT, { pins: ["lodge", "nonsense", "crossing", "furnace"], gifts: ["furnace"], sure: "laboratory" }), { pins: ["lodge", "crossing"], gifts: [], sure: null, solved: [], tools: [], tool: null });
});
