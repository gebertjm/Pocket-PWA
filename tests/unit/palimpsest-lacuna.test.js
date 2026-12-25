// SPOILERS. Rooms that come back by themselves, the older sheet, and the whole
// story from an empty save to its last document.
import { test } from "node:test";
import assert from "node:assert/strict";
import { CONTENT } from "../../app/palimpsest/content/index.js";
import * as E from "../../app/palimpsest/engine/expedition.js";
import { layout, through } from "../../app/palimpsest/engine/grid.js";
import * as I from "../../app/palimpsest/engine/ink.js";
import { startOf } from "../../app/palimpsest/engine/puzzles.js";
import { build } from "../../scripts/palimpsest-bots.mjs";
import { CLUES, WHERE } from "../../scripts/palimpsest-clues.mjs";
import { answers } from "../../scripts/palimpsest-checks.mjs";

const TRUTH = CONTENT.truth[CONTENT.sheet];
const FOUR = Object.values(WHERE.rooms);
const LOST = Object.keys(TRUTH).filter((id) => CONTENT.plates[TRUTH[id].plate].lost);
const sheet = (...ids) => [CONTENT.start, ...ids.map((id) => TRUTH[id])];
const back = (list) => I.restore(CONTENT, list).slice(list.length).map((r) => r.plate);

// A run with these rooms standing where they stood, and the rest in the cabinet.
function standing(ids) {
  const base = E.newExpedition(CONTENT, { seed: "K7M2QX" });
  const rest = [...base.tray, ...base.cabinet];
  for (const id of ids) rest.splice(rest.indexOf(TRUTH[id].plate), 1);
  return { ...base, tray: rest.slice(0, 3), cabinet: rest.slice(3), sheets: { 1941: I.restore(CONTENT, sheet(...ids)) } };
}

test("a gap with no plate comes back once every side of it is true, and not before", () => {
  assert.deepEqual(back(sheet(...FOUR)), ["twelfth"]);
  for (const id of FOUR) assert.deepEqual(back(sheet(...FOUR.filter((o) => o !== id))), [], `without ${id}`);
  const yard = ["furnace", "dynamo", "lodge"];
  assert.deepEqual(back(sheet(...yard)), ["yard"]);
  for (const id of yard) assert.deepEqual(back(sheet(...yard.filter((o) => o !== id))), [], `without ${id}`);
  assert.deepEqual(back(sheet(...FOUR, ...yard)).sort(), ["twelfth", "yard"]);
  // Closed in, but by a room that never stood so: the Records Room turned round.
  assert.deepEqual(back([...sheet(...FOUR.filter((o) => o !== "records")), { ...TRUTH.records, turn: 1 }]), []);
  // Something else already lies there.
  assert.deepEqual(back([CONTENT.start, { plate: "crossing", at: [2, 5], turn: 0 }, ...sheet(...FOUR).slice(1)]), []);
  assert.equal(I.restore(CONTENT, sheet("lodge")).length, 2);
});

test("a gap whose plate is still about never fills itself", () => {
  const plates = Object.keys(TRUTH).filter((id) => !LOST.includes(id));
  for (const id of plates) assert.ok(!back(sheet(...plates.filter((o) => o !== id))).includes(TRUTH[id].plate), id);
});

test("it happens as the last of them is laid, in any order, and is kept and replayed", () => {
  for (const last of FOUR) {
    // Everything but the last stands, with what it takes to walk there.
    const base = standing(["passage-south", "crossing", "refectory", ...FOUR.filter((id) => id !== last)]);
    const rest = [...base.tray, ...base.cabinet];
    rest.splice(rest.indexOf(TRUTH[last].plate), 1);
    const run = { ...base, tray: [TRUTH[last].plate, ...rest.slice(0, 2)], cabinet: rest.slice(2) };
    assert.ok(E.checkRun(CONTENT, run), last);
    const next = E.apply(CONTENT, run, { type: "lay", slot: 0, at: TRUTH[last].at, turn: TRUTH[last].turn });
    assert.deepEqual(E.sheetOf(CONTENT, next).at(-1), { plate: "twelfth", at: [2, 5], turn: 0 }, last);
    assert.equal(next.coherence, run.coherence - CONTENT.plates[TRUTH[last].plate].cells.length + (CONTENT.plates[TRUTH[last].plate].onLay?.coherence || 0), "it costs nothing");
    const plan = E.look(CONTENT, next);
    const room = plan.rooms.at(-1);
    assert.ok(plan.reach.has(room) && through(plan, room.doors[0]).plate === "passage", "the Standing Door opens on it");
    assert.deepEqual(E.checkRun(CONTENT, JSON.parse(JSON.stringify(next))), next, "a save with it is good");
  }
});

test("a room with no plate can't be drawn, called or pinned, but it goes down in ink", () => {
  const run = E.newExpedition(CONTENT, { seed: "K7M2QX" });
  assert.ok(![...run.tray, ...run.cabinet].some((p) => CONTENT.plates[p].lost));
  assert.equal(E.canSlip(CONTENT, run, { number: "XII" }), CONTENT.answers.XII);
  const w = I.attest(CONTENT, I.emptyWorld(), I.restore(CONTENT, sheet(...FOUR)), 3);
  assert.ok(w.attested.some((a) => a.id === "twelfth"));
  assert.equal(I.togglePin(CONTENT, w, "twelfth"), w);
  assert.deepEqual(I.cleanWorld(CONTENT, { ...w, pins: ["twelfth", "records"] }).pins, ["records"]);
  assert.deepEqual(E.newExpedition(CONTENT, { seed: "K7M2QX", from: { pins: ["yard"] } }).from.pins, []);
});

// ---------- The older sheet ----------

test("the older plate has one place, by its clues, and only there does anything come through", () => {
  assert.deepEqual(answers(CONTENT.puzzles.study, CLUES.study, CONTENT), [["D4 0"]]);
  for (const c of CLUES.study) assert.ok(answers(CONTENT.puzzles.study, CLUES.study.filter((o) => o !== c), CONTENT).length > 1, c.text);
  const { spots } = CONTENT.puzzles.study.place;
  assert.equal(new Set(spots).size, 98);
  const hides = { hides: ["laboratory", 2, "W"] };
  const run = standing(["passage-south", "refectory", ...FOUR]);
  assert.ok(!E.so(CONTENT, run, hides));
  for (const spot of spots) {
    const done = E.outcome(CONTENT, run, { type: "use", puzzle: "study", on: `lay ${spot}` });
    assert.equal(E.so(CONTENT, done.run, hides), spot === "D4 0", spot);
    assert.deepEqual(done.grants, spot === "D4 0" ? [{ type: "solve", id: "study" }] : []);
    if (spot !== "D4 0") assert.equal(done.say, CONTENT.puzzles.study.say.wrong, "it never says how it's wrong");
    assert.deepEqual(E.checkRun(CONTENT, done.run).machines, { study: spot });
  }
  for (const bad of ["lay E6 0", "lay D4 4", "lay", "lay D4", "field"]) assert.ok(E.can(CONTENT, run, { type: "use", puzzle: "study", on: bad }), bad);
  // Next time it's in the wall only if the Laboratory stands where it did.
  const later = (entry) => E.so(CONTENT, { ...E.newExpedition(CONTENT, { seed: "K7M2QX", from: { solved: ["study"] } }), sheets: { 1941: [CONTENT.start, entry] } }, hides);
  assert.ok(later(TRUTH.laboratory));
  for (const turn of [1, 2, 3]) assert.ok(!later({ ...TRUTH.laboratory, turn }), `turned ${turn}`);
  assert.ok(!later({ ...TRUTH.laboratory, at: [2, 3] }));
});

// ---------- The whole story ----------

test("someone who knows where rooms stood can build the last plan nearly every time", () => {
  const want = ["passage-south", "crossing", "refectory", ...FOUR];
  const won = (count, from) => { let n = 0; for (let i = 1; i <= count; i++) { const { run, won: did } = build(CONTENT, i, want, from); if (did && E.sheetOf(CONTENT, run).some((r) => r.plate === "twelfth")) n++; } return n / count; };
  assert.ok(won(200, { pins: ["laboratory", "records"] }) >= 0.95);
  assert.ok(won(60, null) >= 0.75, "and usually with no pins");
});

test("the whole story can be played in one expedition from an empty save, and replayed", () => {
  const every = Object.keys(TRUTH).filter((id) => !LOST.includes(id));
  let run = null;
  for (let i = 1; !run && i < 400; i++) { const b = build(CONTENT, i, every); if (b.won) ({ run } = b); }
  assert.ok(run, "the whole Institute can stand");
  assert.deepEqual(E.sheetOf(CONTENT, run).map((r) => r.plate).filter((p) => CONTENT.plates[p].lost).sort(), ["twelfth", "yard"]);
  assert.equal(layout(CONTENT, E.sheetOf(CONTENT, run)).rooms.flatMap((r) => r.cells).length, 30, "and leaves no bare ground");
  const known = new Set();
  const read = () => {
    const attested = new Set(I.trueRooms(CONTENT, E.sheetOf(CONTENT, run)).values());
    for (const { plate } of E.sheetOf(CONTENT, run)) for (const part of Object.values(CONTENT.scenes[plate]?.parts || {})) {
      const now = { ...part, ...part.cases?.find((c) => E.so(CONTENT, run, c.when, { known, attested })) };
      if (now.gone) continue;
      if (now.document) known.add(now.document);
      if (now.reads) known.add(now.reads);
    }
  };
  const act = (line) => { const { grants, run: next } = E.outcome(CONTENT, run, E.readAction(line), { known }); run = next; for (const g of grants) if (g.type === "evidence") known.add(g.id); };
  // Puts a list in order by swapping.
  const sort = (id) => { const { answer, begin } = CONTENT.puzzles[id].order; const list = [...begin]; answer.forEach((want, i) => { const k = list.indexOf(want); if (k !== i) { act(`use ${id} swap ${i} ${k}`); [list[i], list[k]] = [list[k], list[i]]; } }); };
  read();
  assert.ok(!known.has("hale-note"));
  for (const line of ["use dynamo field", "use dynamo main", "use dynamo lamps", "take survey", "take negative", "use lamp with survey", "use develop with negative", "use mount entry 19"]) act(line);
  sort("keys");
  sort("seats");
  act("use study lay A5 0");
  act("use study lay D4 0");
  read();
  // The last question, asked once both halves of it are known.
  act("use entry send hale hale 2-march");
  read();
  const { log } = run;
  assert.deepEqual(E.checkRun(CONTENT, JSON.parse(JSON.stringify(run))), run);
  assert.deepEqual(E.replay(CONTENT, run, log), run, "the seed and the log are the whole of it");
  assert.ok(log.length > 25);
  // The survey they carried is back on the desk the next time, made good.
  run = E.newExpedition(CONTENT, { seed: "K7M2QX", number: 2, from: { solved: ["entry"] } });
  read();
  assert.deepEqual([...known].sort(), Object.keys(CONTENT.documents).sort(), "every document has been read");
});

test("starts of puzzles are states they can be in", () => {
  assert.equal(startOf(CONTENT.puzzles.study), "");
});
