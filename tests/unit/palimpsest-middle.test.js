// The sheet that isn't drafted: what an outline has to be to stand there, what is
// kept of it, and that none of it shows before the end. Spoilers.
import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { ALSO, EPILOGUE, EPILOGUE_DOCUMENTS } from "../../app/palimpsest/content/epilogue.js";
import { CONTENT, DEEP } from "../../app/palimpsest/content/index.js";
import { look, newExpedition } from "../../app/palimpsest/engine/expedition.js";
import { cellName, layout, misfits, reachable, stand, through } from "../../app/palimpsest/engine/grid.js";
import { facesOf, groundsOf } from "../../app/palimpsest/engine/grounds.js";
import * as I from "../../app/palimpsest/engine/ink.js";
import * as M from "../../app/palimpsest/engine/middle.js";
import { begun, letterFor, middleFound } from "../../app/palimpsest/letters.js";
import * as T from "../../app/palimpsest/trestle.js";
import * as S from "../../app/palimpsest/save.js";
import { alsoOf } from "../../app/palimpsest/ui/scene.js";
import { roomWords } from "../../app/palimpsest/ui/words.js";
import { build } from "../../scripts/palimpsest-bots-two.mjs";

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
beforeEach(() => store.clear());

const [older, newer] = facesOf(DEEP);
const { middle } = DEEP;
const TRUE = middle.truth[middle.sheet];
const ROOMS = Object.keys(TRUE).filter((id) => !middle.plates[TRUE[id].plate].lost);
const all = (face, not = []) => [face.start, ...Object.entries(face.truth[face.sheet]).filter(([id]) => !not.includes(id)).map(([, e]) => e)];
// An expedition with both sheets as they were, but for some rooms.
const over = (...not) => { const run = newExpedition(DEEP, { seed: "K7M2QX", number: 7 }); return { ...run, sheets: { [older.sheet]: all(older, not), [newer.sheet]: all(newer, not) } }; };
const FRESH = I.cleanWorld(CONTENT, null);
const penciled = (...ids) => ({ ...FRESH, pencil: ids.map((id) => ({ ...TRUE[id] })) });
const names = (map) => [...map.values()].sort();
// The rooms there were on those squares of a sheet, not counting garden.
const at = (face, id) => { const cells = stand(middle, TRUE[id]).cells.map(String); return Object.entries(face.truth[face.sheet]).filter(([, e]) => !face.plates[e.plate].lost && stand(face, e).cells.some((c) => cells.includes(String(c)))).map(([k]) => k); };

test("that sheet fits together, every room on it is reached, and each is caught between two that are known", () => {
  const plan = layout(middle, all(middle));
  assert.equal(plan.rooms.reduce((n, r) => n + r.cells.length, 0), 30);
  // One door has only ever opened on the edge: the one at the end of the Passage.
  assert.deepEqual(plan.rooms.flatMap((r) => misfits(middle, plan, r).map((m) => [r.plate, m.kind, m.side])), [["passage", "edge", "N"]]);
  const got = reachable(plan);
  assert.deepEqual(plan.rooms.filter((r) => !got.has(r)).map((r) => r.plate), ["garden"]);
  for (const id of ROOMS) {
    const { from } = middle.plates[TRUE[id].plate];
    if (from) assert.deepEqual([at(older, id), at(newer, id)].map((l, i) => l.some((k) => [older, newer][i].truth[[older, newer][i].sheet][k].plate === from[i])), [true, true], `${id} is between ${from}`);
  }
  // It's drafted by nobody: no number, and no part of the ground's own faces.
  assert.ok(Object.values(middle.plates).every((p) => p.number === undefined));
  assert.ok(!facesOf(DEEP).some((f) => f.sheet === middle.sheet));
  assert.equal(groundsOf(CONTENT).filter((g) => g.middle).length, 1);
});

test("a room pencilled where it was, with what was under it and over it in ink, is there from then on", () => {
  for (const id of ROOMS) {
    const world = penciled(id);
    assert.deepEqual(names(M.right(DEEP, over(), world)), [id]);
    const next = M.settle(DEEP, over(), world);
    assert.deepEqual(next.attested, [{ id, number: 7 }]);
    assert.equal(next.pencil, undefined);
    assert.deepEqual(M.standing(middle, next).map((e) => e.plate), ["vestibule", TRUE[id].plate]);
    // Take away any one room it's between, and it isn't.
    const between = [...at(older, id), ...at(newer, id)];
    assert.ok(between.length >= 1, id);
    for (const gone of between) assert.equal(M.settle(DEEP, over(gone), world), world, `${id} without ${gone}`);
  }
});

test("a room pencilled anywhere else never is, whatever stands, and nothing about it changes", () => {
  const bare = M.outlines(middle, FRESH);
  let tried = 0;
  for (const id of new Set(ROOMS.map((r) => TRUE[r].plate))) for (let turn = 0; turn < 4; turn++) for (let x = 0; x < 5; x++) for (let y = 0; y < 6; y++) {
    const rooms = T.cleanTrestle(bare, { rooms: [{ plate: id, at: [x, y], turn }] }).rooms;
    if (!rooms.length) continue;
    const cells = stand(middle, rooms[0]).cells.map(cellName).sort().join();
    const where = ROOMS.filter((r) => TRUE[r].plate === id).some((r) => stand(middle, TRUE[r]).cells.map(cellName).sort().join() === cells);
    const world = { ...FRESH, pencil: rooms };
    assert.equal(M.right(DEEP, over(), world).size, where ? 1 : 0, `${id} ${cells}`);
    if (!where) assert.equal(M.settle(DEEP, over(), world), world);
    tried++;
  }
  assert.ok(tried > 300);
});

test("bare ground needn't be in ink, and either Crossing will do for either", () => {
  // What came back of itself on the older sheet was only garden and air.
  const lost = Object.entries(older.truth[older.sheet]).filter(([, e]) => older.plates[e.plate].lost).map(([id]) => id);
  assert.ok(lost.length);
  assert.deepEqual(names(M.right(DEEP, over(...lost), penciled(...ROOMS))), [...ROOMS].sort());
  const [a, b] = ["mid-crossing", "mid-crossing-west"];
  assert.deepEqual(names(M.right(DEEP, over(), penciled(b, a))), [a, b].sort());
  // The same outline twice is one room.
  assert.equal(M.right(DEEP, over(), penciled(a, a)).size, 1);
});

test("the right ones come and the others wait, and one already there isn't added again", () => {
  const wrong = { plate: "cold", at: [0, 0], turn: 0 };
  const world = { ...FRESH, pencil: [wrong, { ...TRUE["mid-motor"] }, { ...TRUE["mid-reading"] }] };
  const next = M.settle(DEEP, over(...at(older, "mid-reading")), world);
  assert.deepEqual(next.attested.map((a) => a.id), ["mid-motor"]);
  assert.deepEqual(next.pencil, [wrong, TRUE["mid-reading"]]);
  assert.equal(M.settle(DEEP, over(...at(older, "mid-reading")), next), next);
  assert.deepEqual(M.left(middle, next).motor, 0);
  assert.deepEqual(M.left(middle, FRESH), Object.fromEntries(Object.entries(middle.plates).filter(([, p]) => p.copies).map(([id, p]) => [id, p.copies])));
});

test("the last of them closes in what nobody can pencil, and it's kept", () => {
  const some = M.settle(DEEP, over(), penciled(...ROOMS.slice(1)));
  const whole = M.settle(DEEP, over(), penciled(...ROOMS));
  assert.deepEqual(whole.attested.map((a) => a.id).sort(), Object.keys(TRUE).sort());
  assert.ok(some.attested.length < whole.attested.length);
  assert.equal(M.standing(middle, whole).length, 1 + Object.keys(TRUE).length);
  assert.deepEqual(I.cleanWorld(CONTENT, whole).attested, whole.attested, "and it's read back");
  // It is walked like any other: a door on every side, all open.
  const up = M.upThere(middle, over(), whole);
  const plan = look(middle, up);
  const space = plan.rooms.find((r) => r.plate === "space");
  assert.ok(plan.reach.has(space));
  assert.deepEqual(space.doors.map((d) => through(plan, d)?.plate), ["crossing", "passage", "committee", "apparatus"]);
});

test("nothing done with it touches an expedition's own sheets, and a fire below warms a wall there", () => {
  const run = over();
  const before = JSON.stringify(run);
  const world = M.settle(DEEP, run, penciled(...ROOMS));
  const up = M.upThere(middle, run, world);
  assert.equal(JSON.stringify(run), before);
  assert.deepEqual([up.on, up.tray, up.cabinet, up.other], [middle.sheet, [], [], undefined]);
  const warm = (machines) => { const there = M.upThere(middle, { ...run, machines }, world); const plan = look(middle, there); return [...plan.now.warm].map((r) => r.plate); };
  const lit = Object.entries(older.puzzles).map(([id, p]) => [id, p]).filter(([, p]) => p.on || p.states);
  assert.deepEqual(warm({}), []);
  // Whichever puzzle state lights it, its chimney goes up through the Reading Room.
  const fires = lit.flatMap(([id, p]) => Object.keys(p.states || {}).map((s) => ({ [id]: s }))).map(warm).filter((l) => l.length);
  for (const l of fires) assert.ok(l.includes("reading"), l.join());
  assert.ok(typeof roomWords(middle, up, look(middle, up).rooms[1]) === "string");
});

test("the pencil keeps to the ground that isn't in ink, and a turn finds the nearest room it has", () => {
  const world = M.settle(DEEP, over(), penciled("mid-motor", "mid-crossing"));
  const bare = M.outlines(middle, world);
  assert.deepEqual([...bare.taken].sort(), ["2,0", "2,1", "3,1", "4,1"]);
  assert.ok(Object.values(bare.plates).every((p) => !p.doors.length && !p.windows.length), "no outline shows a door");
  assert.ok(!bare.plates.space && !bare.plates.garden, "what isn't on the key isn't offered");
  let trestle = { rooms: [] };
  for (const id of ["cloakroom", "reading", "smoking"]) trestle = T.pencil(bare, trestle, id);
  for (let i = 0; i < 40; i++) {
    trestle = i % 2 ? T.turn(bare, trestle, i % 3) : T.move(bare, trestle, i % 3, [(i * 7) % 5, (i * 11) % 6]);
    for (const o of trestle.rooms) for (const c of stand(bare, o).cells) assert.ok(!bare.taken.has(String(c)) && c[0] >= 0 && c[0] < 5 && c[1] >= 0 && c[1] < 6);
  }
  // With no room left at all, there's nothing to add.
  const full = { ...bare, taken: new Set(Array.from({ length: 30 }, (_, i) => `${i % 5},${Math.floor(i / 5)}`)) };
  assert.deepEqual(T.pencil(full, { rooms: [] }, "landing"), { rooms: [] });
});

test("a save keeps the pencil and what is in ink, and drops what couldn't be so", () => {
  const save = (world) => { store.set(S.WORLD_KEY, JSON.stringify(world)); return S.loadWorld(CONTENT); };
  const good = [{ plate: "motor", at: [0, 3], turn: 1 }, { plate: "crossing", at: [1, 1], turn: 0 }, { plate: "crossing", at: [4, 4], turn: 0 }];
  assert.deepEqual(save({ ...FRESH, pencil: good }).pencil, good);
  assert.equal("pencil" in save(FRESH), false, "a world without one is as it was");
  const odd = [...good, { plate: "crossing", at: [3, 3], turn: 0 }, { plate: "space", at: [2, 2], turn: 0 }, { plate: "vestibule", at: [0, 0], turn: 0 }, { plate: "lodge", at: [0, 0], turn: 0 }, { plate: "motor", at: [9, 9], turn: 0 }, { plate: "landing", at: [2, 0], turn: 0 }, null, 7];
  assert.deepEqual(save({ ...FRESH, pencil: odd }).pencil, good);
  for (const rubbish of ["x", 4, {}, [[]]]) assert.equal(save({ ...FRESH, pencil: rubbish }).pencil, undefined);
  // Nothing over a room that has come since, and no more of it than there were.
  const inked = save({ ...FRESH, attested: [{ id: "mid-motor", number: 2 }], pencil: [...good, { plate: "cloakroom", at: [3, 1], turn: 0 }] });
  assert.deepEqual(inked.pencil, good.slice(1));
  assert.deepEqual(save({ ...FRESH, attested: [{ id: "mid-attic", number: 2 }] }).attested, []);
  // A pin on one of them, which no screen offers, is dropped and breaks nothing.
  assert.deepEqual(save({ ...FRESH, attested: [{ id: "mid-motor", number: 2 }], pins: ["mid-motor"] }).pins, []);
});

test("it's judged once an expedition ends, and only when what comes after has begun", () => {
  const world = penciled("mid-motor");
  const end = (options) => { store.clear(); S.saveWorld(world); S.saveNotes({ ...S.loadNotes(CONTENT), expeditions: 6 }); const run = over(); S.saveRun(run, true, null, true); S.endRun(DEEP, run, options); return S.loadWorld(CONTENT); };
  assert.deepEqual(end({ after: true }).attested.filter((a) => a.id.startsWith("mid-")).map((a) => a.id), ["mid-motor"]);
  assert.equal(end({ after: true }).pencil, undefined);
  for (const options of [undefined, { after: false }]) { const kept = end(options); assert.ok(!kept.attested.some((a) => a.id.startsWith("mid-"))); assert.deepEqual(kept.pencil, world.pencil); }
});

test("an expedition is saved on that sheet, and read back in the room it was in", () => {
  S.saveWorld({ ...FRESH, attested: [{ id: "mid-crossing", number: 2 }, { id: "mid-motor", number: 2 }] });
  const run = newExpedition(DEEP, { seed: "K7M2QX", number: 7 });
  const back = (inside, up) => { S.saveRun(run, true, inside, up); const { inside: i, up: u } = S.loadRun(CONTENT); return [i, u]; };
  assert.deepEqual(back(2, true), [2, true]);
  assert.deepEqual(back(3, true), [null, true], "a room that isn't there");
  assert.deepEqual(back(0, false), [0, undefined]);
  assert.deepEqual(back(null, true), [null, true]);
  // Not on a ground that has no such sheet.
  S.saveRun(newExpedition(CONTENT, { seed: "K7M2QX", number: 7 }), true, null, true);
  assert.equal(S.loadRun(CONTENT).up, undefined);
});

const known = (...ids) => ({ ...S.loadNotes(CONTENT), found: ids.map((id) => ({ id, number: 1 })) });
test("none of it is there before the last sheet's letter, and the next sheet not before its key", () => {
  const before = Object.keys(CONTENT.documents).filter((id) => id !== "last-letter" && !EPILOGUE_DOCUMENTS[id]);
  assert.equal(begun(CONTENT, known(...before), FRESH), false);
  assert.equal(begun(CONTENT, known("last-letter"), FRESH), true);
  assert.equal(middleFound(DEEP, known(...before, "last-letter"), FRESH), null);
  assert.equal(middleFound(DEEP, known("key-1931"), FRESH), middle);
  assert.equal(middleFound(CONTENT.grounds.below, known("key-1931"), FRESH), null);
});

test("what a thing says as well is said only after the end, and the stairs' only between two rooms", () => {
  const facts = (more) => ({ known: new Set(), attested: new Set(), inked: new Set(), after: true, ...more });
  let said = 0;
  for (const [ground, sheets] of Object.entries(ALSO)) for (const [sheet, plates] of Object.entries(sheets)) {
    const face = facesOf(CONTENT.grounds[ground]).find((f) => f.sheet === sheet);
    const run = newExpedition(CONTENT.grounds[ground], { seed: "K7M2QX" });
    for (const [plate, parts] of Object.entries(plates)) for (const [key, also] of Object.entries(parts)) {
      assert.equal(alsoOf(face, run, plate, key, facts({ after: false })), null, "not before");
      assert.equal(alsoOf(face, run, plate, key, facts()), also.when ? null : also);
      if (also.when && !also.take && !also.turn) { // those come later: palimpsest-second.test.js
        assert.equal(alsoOf(face, run, plate, key, facts({ inked: new Set(["early-stair"]) })), null);
        assert.equal(alsoOf(face, run, plate, key, facts({ inked: M.inkIn(DEEP, over()) })), also);
      }
      said++;
    }
  }
  assert.equal(said, 16);
  // The same thing on the other sheet of its ground says nothing more.
  assert.equal(facesOf(CONTENT.grounds.below).find((f) => f.sheet === "1941").also, undefined);
});

test("letters go on after the end: a nudge at a time, none once it's done, and none unless asked for", () => {
  const notes = (n, ...ids) => ({ ...known("last-letter", ...ids), expeditions: n });
  const world = (...ids) => ({ ...FRESH, letters: true, attested: ids.map((id) => ({ id, number: 1 })) });
  const from = (letter) => letter?.lines?.at(-1);
  assert.equal(letterFor(CONTENT, notes(20), { ...world(), letters: false }, true), null);
  assert.equal(letterFor(CONTENT, notes(2), world(), true), null, "not until it has been quiet for three");
  const heard = (...ids) => new Set(Array.from({ length: 12 }, (_, i) => { const l = letterFor(CONTENT, notes(4 + i * 3, ...ids), world(), true); return from(l) || l; }));
  assert.deepEqual(heard(), new Set(["Fenn", "C. Wray", "Pell"]));
  assert.deepEqual(heard("slip-42", "key-1931"), new Set(["Pell", "key-1931"]));
  const everything = Object.keys(CONTENT.documents);
  const before = everything.filter((id) => id !== "second-letter");
  assert.ok(letterFor(CONTENT, notes(20, ...before), world(), true));
  // Then on to the last part of it, and nothing after that.
  assert.deepEqual(from(letterFor(CONTENT, notes(20, ...before), world(...ROOMS), true)), "C. Wray");
  assert.deepEqual(from(letterFor(CONTENT, notes(20, ...before), { ...world(...ROOMS), yours: "bay" }, true)), "H.L.");
  assert.equal(letterFor(CONTENT, notes(20, ...everything), { ...world(...ROOMS), yours: "bay" }, true), null);
  // Without it, the game's own letters are what they were.
  assert.equal(typeof (letterFor(CONTENT, notes(20, "commission", "surveyors-notes"), world()) ?? ""), "string");
  for (const l of EPILOGUE.letters) assert.ok(l.lines || CONTENT.documents[l.document]);
});

// Each room up there costs an expedition that has what is under it and over it in
// ink at once. A player at this point knows where all of those were.
test("what is over and under any room of it can be had in one expedition", () => {
  const routes = (face, ids) => {
    const truth = face.truth[face.sheet];
    // By rooms that have a plate: the others aren't there to go through yet.
    const plan = layout(face, all(face, Object.keys(truth).filter((id) => face.plates[truth[id].plate].lost)));
    const idOf = (r) => Object.keys(truth).find((k) => String(truth[k].at) === String(r.at));
    const from = new Map([[plan.rooms[0], null]]);
    for (const r of from.keys()) for (const n of r.doors.map((d) => through(plan, d))) if (n && !from.has(n)) from.set(n, r);
    const out = new Set(ids);
    for (const r of plan.rooms) if (ids.includes(idOf(r))) for (let x = r; x && from.get(x) !== undefined; x = from.get(x)) { const k = idOf(x); if (k) out.add(k); }
    return [...out];
  };
  const story = { gifts: ["early-parlour", "early-field", "old-kitchen", "old-library"], solved: ["entry", "rest", "supper", "first"] };
  for (const id of ROOMS) {
    const want = [routes(older, at(older, id)), routes(newer, at(newer, id))];
    let won = 0;
    for (let n = 1; n <= 12; n++) won += build(DEEP, n, { want, help: [[], []] }, story).won;
    assert.ok(won >= 4, `${id}: ${won} of 12`);
  }
});
