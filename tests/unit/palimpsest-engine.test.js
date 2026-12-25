// The Palimpsest's drafting rules (docs/palimpsest/2-game-design.md, section 3).
import { test } from "node:test";
import assert from "node:assert/strict";
import { CONTENT } from "../../app/palimpsest/content/index.js";
import * as E from "../../app/palimpsest/engine/expedition.js";
import { behind, cellName, misfits, parseCell, stand } from "../../app/palimpsest/engine/grid.js";
import { cleanSeed, seedFrom, stream } from "../../app/palimpsest/engine/rng.js";
import { doorsOf, roomWords } from "../../app/palimpsest/ui/words.js";
import { goals } from "../../scripts/palimpsest-bots.mjs";

const start = (seed = "K7M2QX", over = {}) => ({ ...E.newExpedition(CONTENT, { seed }), ...over });
// A run with these rooms already standing: "furnace B1 0".
function standing(rooms, over = {}) {
  const run = start();
  const sheet = [...E.sheetOf(CONTENT, run), ...rooms.map((r) => { const [plate, at, turn] = r.split(" "); return { plate, at: parseCell(at), turn: Number(turn) }; })];
  return { ...run, sheets: { [CONTENT.sheet]: sheet }, ...over };
}
const roomsOf = (run) => Object.fromEntries(E.look(CONTENT, run).rooms.map((r) => [r.plate, r]));
const now = (run, kind, plate) => E.look(CONTENT, run).now[kind].has(roomsOf(run)[plate]);
const kinds = (run, room) => misfits(CONTENT, E.look(CONTENT, run), stand(CONTENT, room)).map((m) => m.kind).sort();
const lay = (run, plate, at, cost) => {
  const o = E.options(CONTENT, run).find((q) => q.plate === plate && cellName(q.at) === at && q.cost === cost);
  assert.ok(o, `${plate} can be laid at ${at} for ${cost}`);
  return E.apply(CONTENT, run, { type: "lay", slot: o.slot, at: o.at, turn: o.turn });
};

test("the example expedition plays out as docs/palimpsest/4-example-expedition.md says", () => {
  const cabinet = ["crossing", "crossing", "laboratory", "passage", "passage", "lodge", "refectory", "records", "drawing", "passage", "crossing", "dynamo"];
  // The dynamo was started on an earlier expedition.
  let run = start("K7M2QX", { tray: ["passage", "furnace", "darkroom"], cabinet, from: { ...start().from, solved: ["dynamo"] } });
  // Tray, legal choices, plate, where, cost, coherence after.
  const moves = [
    ["passage furnace darkroom", 15, "furnace", "B1", 2, 18],
    ["darkroom crossing crossing", 7, "crossing", "C2", 1, 17],
    ["crossing laboratory passage", 14, "passage", "C3", 2, 15],
    ["laboratory passage lodge", 23, "laboratory", "D3", 5, 10],
    ["lodge refectory records", "slip"],
    ["lodge refectory records dynamo", 22, "dynamo", "D2", 3, 7],
    ["refectory records drawing", 7, "refectory", "C5", 4, 8],
    ["drawing passage crossing", 12, "drawing", "A5", 2, 6],
    ["crossing passage darkroom crossing", 15, "darkroom", "D1", 2, 4],
    ["passage crossing passage lodge", 12, "lodge", "A4", 1, 3],
    ["crossing passage records passage", 2, "crossing", "B4", 3, 0],
  ];
  for (const [tray, choices, plate, at, cost, left] of moves) {
    assert.equal(run.tray.join(" "), tray);
    if (choices === "slip") {
      run = E.apply(CONTENT, run, { type: "slip", department: "works" });
      assert.equal(run.slips, 0);
      continue;
    }
    assert.equal(E.options(CONTENT, run).length, choices, `choices before the ${plate}`);
    if (plate === "laboratory") assert.equal(now(run, "warm", "passage"), true);
    run = lay(run, plate, at, cost);
    assert.equal(run.coherence, left, `coherence after the ${plate}`);
    if (plate === "laboratory") assert.equal(now(run, "powered", "laboratory"), false, "no power yet");
    if (plate === "dynamo") assert.equal(now(run, "powered", "laboratory"), true, "the lights come on");
  }
  assert.equal(now(run, "dark", "darkroom"), true);
  assert.deepEqual(goals(CONTENT, run).map((g) => g.met), [false, true]);
  assert.equal(E.finished(CONTENT, run), true);
  // The log replays it, given the same cabinet.
  assert.equal(run.log.length, 11);
  let again = start("K7M2QX", { tray: ["passage", "furnace", "darkroom"], cabinet, from: run.from });
  for (const line of run.log) again = E.apply(CONTENT, again, E.readAction(line));
  assert.deepEqual(again, run);
});

test("seeds: the same one gives the same expedition, streams don't move each other", () => {
  assert.deepEqual(start("K7M2QX"), start("K7M2QX"));
  assert.notDeepEqual(start("K7M2QX").cabinet, start("K7M2QY").cabinet);
  assert.notEqual(stream("K7M2QX", "cabinet")(), stream("K7M2QX", "contents")());
  assert.equal(cleanSeed(" k7m-2qx "), "K7M2QX");
  for (const bad of ["", "K7M2Q", "K7M2QXX", "K0M2QX", null, {}]) assert.equal(cleanSeed(bad), null);
  for (const n of [0, 1, 99999, 4294967295]) assert.ok(cleanSeed(seedFrom(n)));
});

test("the first tray has three plates and always one that leads on", () => {
  for (let i = 0; i < 400; i++) {
    const run = start(seedFrom(i * 7919));
    assert.equal(run.tray.length, 3);
    assert.equal(run.tray.length + run.cabinet.length, 15);
    assert.ok(run.tray.some((p) => ["passage", "crossing"].includes(p)), run.tray.join());
  }
});

test("a plate turns clockwise and can be laid only with a door on an open doorway", () => {
  const at = (turn) => stand(CONTENT, { plate: "records", at: [0, 0], turn }).doors.map((d) => cellName(d.at) + d.side).join();
  assert.deepEqual([0, 1, 2, 3].map(at), ["B1S", "A1W", "A2N", "B2E"]);
  const run = start("K7M2QX", { tray: ["darkroom", "passage", "records"] });
  assert.equal(E.canLay(CONTENT, run, { slot: 0, at: [2, 1], turn: 0 }), null);
  assert.match(E.canLay(CONTENT, run, { slot: 0, at: [2, 1], turn: 1 }), /fit/, "its door isn't on the doorway");
  assert.match(E.canLay(CONTENT, run, { slot: 0, at: [2, 3], turn: 0 }), /fit/, "nowhere near a doorway");
  assert.match(E.canLay(CONTENT, run, { slot: 0, at: [2, 0], turn: 0 }), /fit/, "on another room");
  for (const turn of [-1, 4, 1.5, "0"]) assert.match(E.canLay(CONTENT, run, { slot: 0, at: [2, 1], turn }), /fit/);
  assert.match(E.canLay(CONTENT, run, { slot: 9, at: [2, 1], turn: 0 }), /tray/);
  assert.throws(() => E.apply(CONTENT, run, { type: "lay", slot: 0, at: [2, 3], turn: 0 }));
  assert.throws(() => E.apply(CONTENT, run, { type: "nonsense" }));
  // At most as many ways as it has doors.
  assert.ok(E.placements(CONTENT, run, "passage", [2, 1]).length <= 3);
});

test("each kind of misfit costs one, whichever room it belongs to", () => {
  const run = standing(["drawing D1 0"]); // door west at D1 meets the Vestibule's; door north at E1
  assert.deepEqual(kinds(run, { plate: "darkroom", at: [1, 0], turn: 0 }), ["edge", "shuts"], "door south off the footprint; the Vestibule's west door");
  assert.deepEqual(kinds(run, { plate: "darkroom", at: [4, 1], turn: 1 }), ["shuts"], "the Drawing Office's north door");
  assert.deepEqual(kinds(run, { plate: "darkroom", at: [3, 1], turn: 0 }), ["wall"], "its door meets the Drawing Office's wall");
  assert.deepEqual(kinds(standing(["refectory B2 0"]), { plate: "crossing", at: [3, 1], turn: 0 }), ["blinds", "edge", "wall"].filter((k) => k !== "edge"), "door against a window: it meets a wall and covers the window");
  assert.deepEqual(kinds(standing(["passage D1 0"]), { plate: "refectory", at: [2, 1], turn: 0 }).includes("covers"), false);
  const o = E.preview(CONTENT, run, stand(CONTENT, { plate: "darkroom", at: [1, 0], turn: 0 }));
  assert.equal(o.cost, 1 + 2);
});

test("warmth and power go through walls, and on through Passages and Crossings only", () => {
  assert.equal(now(standing(["furnace B1 0", "dynamo B3 0"]), "warm", "dynamo"), true, "sharing a wall");
  assert.equal(now(standing(["furnace B1 0", "crossing C2 0", "dynamo D2 0"]), "warm", "dynamo"), true, "through a Crossing");
  assert.equal(now(standing(["furnace B1 0", "lodge C2 0", "dynamo D2 0"]), "warm", "dynamo"), false, "a Lodge doesn't carry it");
  const cold = standing(["dynamo C2 0", "laboratory D2 0"]);
  assert.equal(now(cold, "powered", "laboratory"), false, "a cold Dynamo Room makes nothing");
  assert.equal(now(standing(["furnace A1 0", "crossing B1 0", "crossing B2 0", "dynamo C2 0", "laboratory D2 0"], { machines: { dynamo: "running" } }), "powered", "laboratory"), true);
});

test("daylight needs a window on open ground and spills through one door", () => {
  const lit = standing(["drawing D1 0"]);
  assert.equal(now(lit, "lit", "drawing"), true, "windows on the footprint's edge");
  assert.equal(now(lit, "lit", "vestibule"), true, "it spills through the door");
  const next = standing(["drawing D1 0", "darkroom B1 3"]); // Darkroom's door east, onto the Vestibule
  assert.equal(now(next, "dark", "darkroom"), true, "but not through a second door");
  const beside = standing(["drawing D1 0", "darkroom E2 0"]); // door south onto the Drawing Office's north door
  assert.equal(now(beside, "dark", "darkroom"), false);
  assert.match(roomWords(CONTENT, beside, roomsOf(beside).darkroom), /light comes in from the Drawing Office/);
  // A covered window lets nothing in. Turned twice, the Drawing Office's windows face north.
  const covered = standing(["drawing D1 2", "crossing D2 0", "crossing E2 0"]);
  assert.equal(now(covered, "dark", "drawing"), true);
});

test("the tray: the leftmost plate left goes back, new ones come on the right", () => {
  const run = start("K7M2QX", { tray: ["darkroom", "passage", "lodge"] });
  const next = lay(run, "passage", "C2", 2);
  assert.deepEqual(next.tray, ["lodge", ...run.cabinet.slice(0, 2)]);
  assert.equal(next.cabinet.at(-1), "darkroom");
  assert.deepEqual(run.tray, ["darkroom", "passage", "lodge"], "the old run isn't changed");
});

test("a daylit Drawing Office gives a fourth plate; the Refectory and Lodge pay on laying", () => {
  const run = start("K7M2QX", { tray: ["drawing", "refectory", "lodge"] });
  const o = E.options(CONTENT, run);
  const act = (plate) => { const q = o.filter((k) => k.plate === plate).sort((a, b) => a.cost - b.cost)[0]; return [q, E.apply(CONTENT, run, { type: "lay", slot: q.slot, at: q.at, turn: q.turn })]; };
  assert.equal(act("drawing")[1].tray.length, 4);
  const [refectory, fed] = act("refectory");
  assert.equal(fed.coherence, 20 - refectory.cost + 5);
  assert.equal(act("lodge")[1].slips, 2);
});

test("changing the tray costs one, and nothing when no plate fits", () => {
  const run = start();
  const next = E.apply(CONTENT, run, { type: "change" });
  assert.equal(next.coherence, 19);
  assert.deepEqual(next.tray, run.cabinet.slice(0, 3));
  // The one doorway, C2, has room for a single cell, so no room of four fits.
  const boxed = standing(["darkroom B1 3", "darkroom D1 1", "darkroom C3 0"], { tray: ["laboratory", "records", "refectory"], cabinet: ["passage", "lodge"] });
  assert.equal(E.look(CONTENT, boxed).doorways.length, 1);
  assert.equal(E.options(CONTENT, boxed).length, 0);
  assert.equal(E.changeCost(CONTENT, boxed), 0);
  const changed = E.apply(CONTENT, boxed, { type: "change" });
  assert.equal(changed.coherence, boxed.coherence);
  assert.ok(changed.tray.includes("lodge"));
  assert.match(E.canChange(CONTENT, { ...run, coherence: 0 }), /coherence/);
  assert.match(E.canChange(CONTENT, { ...run, cabinet: [] }), /empty/);
});

test("slips: by department or number, refused without being spent", () => {
  const run = start("K7M2QX", { tray: ["passage", "furnace", "lodge"], cabinet: ["crossing", "laboratory", "dynamo", "darkroom"] });
  assert.equal(E.apply(CONTENT, run, { type: "slip", department: "works" }).tray.at(-1), "dynamo");
  assert.equal(E.apply(CONTENT, run, { type: "slip", department: "research" }).tray.at(-1), "laboratory", "the next of its kind");
  const by = E.apply(CONTENT, run, { type: "slip", number: "XIII" });
  assert.equal(by.tray.at(-1), "darkroom");
  assert.equal(by.slips, 0);
  assert.equal(by.coherence, 20);
  assert.match(E.canSlip(CONTENT, run, { department: "house" }), /House/);
  assert.match(E.canSlip(CONTENT, run, { department: "nowhere" }), /Write/);
  assert.match(E.canSlip(CONTENT, run, { number: "XIV" }), /no plate/);
  // The numbers nobody listed get an answer, and keep the slip.
  for (const [number, words] of [["I", /never leaves/], ["XI", /Withdrawn, 1940/], ["XII", /blank/]]) assert.match(E.canSlip(CONTENT, run, { number }), words);
  assert.match(E.canSlip(CONTENT, run, { number: "constructor" }), /no plate/);
  assert.match(E.canSlip(CONTENT, run, {}), /Write/);
  assert.match(E.canSlip(CONTENT, by, { department: "works" }), /no slips/);
});

test("one doorway can be cut, in a plain wall onto open ground, and it works like a door", () => {
  const run = standing(["darkroom C2 0", "darkroom B1 3", "darkroom D1 1"]); // every way out is shut
  assert.equal(E.look(CONTENT, run).doorways.length, 0);
  assert.equal(E.canCut(CONTENT, run), null);
  const cut = E.apply(CONTENT, run, { type: "cut", at: [2, 1], side: "N" });
  assert.equal(cut.coherence, 18);
  assert.deepEqual(E.look(CONTENT, cut).doorways.map((d) => cellName(d.at) + d.side), ["C3S"]);
  assert.match(E.canCut(CONTENT, cut), /already/);
  assert.match(E.canCut(CONTENT, run, { at: [2, 1], side: "S" }), /can't cut/, "that's a door");
  assert.match(E.canCut(CONTENT, run, { at: [2, 0], side: "S" }), /can't cut/, "that's the edge");
  assert.match(E.canCut(CONTENT, { ...run, coherence: 1 }), /costs 2/);
});

test("the Standing Door counts as reached only from a room you can walk to", () => {
  const door = (run) => goals(CONTENT, run)[0].met;
  assert.equal(door(standing(["passage C2 0", "passage C4 0"])), true);
  assert.equal(door(standing(["passage C2 0"])), false);
  assert.equal(door(standing(["passage C4 0"])), false, "standing alone");
});

test("random play never breaks a rule, and every state reads back the same", () => {
  let actions = 0;
  for (let n = 0; n < 150; n++) {
    let run = start(seedFrom(n * 104729 + 7));
    const next = stream(run.seed, "test");
    const pick = (list) => list[Math.floor(next() * list.length)];
    for (let i = 0; i < 40; i++) {
      const all = E.options(CONTENT, run).map((o) => ({ type: "lay", slot: o.slot, at: o.at, turn: o.turn }));
      if (!E.canChange(CONTENT, run) && next() < 0.3) all.push({ type: "change" });
      for (const department of Object.keys(CONTENT.departments)) if (!E.canSlip(CONTENT, run, { department })) all.push({ type: "slip", department });
      if (!E.canCut(CONTENT, run)) all.push({ type: "cut", ...pick(E.cuttable(CONTENT, run)) });
      if (!all.length) break;
      const action = pick(all);
      assert.equal(E.can(CONTENT, run, action), null);
      const was = JSON.stringify(run);
      const after = E.apply(CONTENT, run, action);
      assert.equal(JSON.stringify(run), was, "the old run isn't changed");
      run = after;
      actions++;
      assert.ok(run.coherence >= 0 && run.slips >= 0);
      const { rooms } = E.look(CONTENT, run);
      const cells = rooms.flatMap((r) => r.cells.map(cellName));
      assert.equal(new Set(cells).size, cells.length, "no two rooms overlap");
      assert.equal(run.tray.length + run.cabinet.length + rooms.length - 1, 15, "no plate lost or copied");
      assert.deepEqual(E.checkRun(CONTENT, JSON.parse(JSON.stringify(run))), run);
    }
    assert.deepEqual(E.replay(CONTENT, run, run.log), run, "the log replays it from its seed");
  }
  assert.ok(actions > 1500, `${actions} actions`);
});

test("a room's doors are named by side and counted", () => {
  const say = (plate) => doorsOf(stand(CONTENT, { plate, at: [0, 0], turn: 0 }));
  assert.equal(say("darkroom"), "door south");
  assert.equal(say("furnace"), "two doors east");
  assert.equal(say("dynamo"), "doors north, south and west");
});

test("a door opens on what is really behind it", () => {
  // Vestibule doors: north, east, west.
  const seen = (rooms, plate = "vestibule") => { const run = standing(rooms); return Object.fromEntries(roomsOf(run)[plate].doors.map((d) => { const b = behind(CONTENT, E.look(CONTENT, run), d); return [d.side, b.room ? `${b.kind} ${b.room.plate}` : b.kind]; })); };
  assert.deepEqual(seen([]), { N: "ground", E: "ground", W: "ground" });
  assert.deepEqual(seen(["furnace B1 0", "darkroom D1 0"]), { N: "ground", E: "wall darkroom", W: "room furnace" });
  assert.deepEqual(seen(["darkroom D1 0"], "darkroom"), { S: "edge" });
});

test("finished: true only when nothing at all can still lead to a lay", () => {
  assert.equal(E.finished(CONTENT, start()), false);
  assert.equal(E.finished(CONTENT, start("K7M2QX", { coherence: 0 })), true);
  assert.equal(E.finished(CONTENT, start("K7M2QX", { coherence: 1, tray: ["laboratory"], cabinet: ["darkroom"], slips: 1 })), false, "a slip could bring the Darkroom");
  assert.equal(E.finished(CONTENT, start("K7M2QX", { coherence: 1, tray: ["laboratory"], cabinet: ["darkroom"], slips: 0 })), true, "a new tray would use the last of it");
});
