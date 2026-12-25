// The Palimpsest's saves: nothing lost, damaged data handled, a size limit.
import { readFileSync } from "node:fs";
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { CONTENT } from "../../app/palimpsest/content/index.js";
import * as E from "../../app/palimpsest/engine/expedition.js";
import * as J from "../../app/palimpsest/journal.js";
import * as S from "../../app/palimpsest/save.js";

const store = new Map();
let full = false;
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => { if (full) throw new Error("full"); store.set(k, String(v)); },
  removeItem: (k) => store.delete(k),
};
beforeEach(() => { store.clear(); full = false; });

// An expedition with some rooms down.
function played(number = 1) {
  let run = E.newExpedition(CONTENT, { seed: "K7M2QX", number });
  for (let i = 0; i < 5; i++) { const o = E.options(CONTENT, run)[0]; run = E.apply(CONTENT, run, { type: "lay", slot: o.slot, at: o.at, turn: o.turn }); }
  return run;
}
const put = (run) => store.set(S.RUN_KEY, JSON.stringify({ ...run, open: true }));

test("a run comes back exactly, with whether it was on screen", () => {
  const run = played();
  assert.equal(S.saveRun(run), true);
  assert.deepEqual(S.loadRun(CONTENT), { run, open: true, inside: null, closed: 0 });
  S.saveRun(run, false);
  assert.equal(S.loadRun(CONTENT).open, false);
});

test("with nothing saved, or rubbish, there is no run and no error", () => {
  assert.deepEqual(S.loadRun(CONTENT), { run: null, open: false, inside: null, closed: 0 });
  for (const bad of ["{", "null", "[]", "7", '"x"', "{}", '{"v":1}', '{"v":1,"seed":"K7M2QX","sheets":null}']) {
    store.set(S.RUN_KEY, bad);
    assert.equal(S.loadRun(CONTENT).run, null, bad);
  }
});

test("a run that can't be played is closed, its plan kept and other plans untouched", () => {
  S.saveNotes(S.record(S.loadNotes(CONTENT), S.planOf(CONTENT, played(1))));
  const damage = {
    "a plate lost": (r) => ({ ...r, cabinet: r.cabinet.slice(1) }),
    "an unknown plate": (r) => ({ ...r, tray: ["ballroom", ...r.tray.slice(1)] }),
    "coherence that isn't a number": (r) => ({ ...r, coherence: "lots" }),
    "another version": (r) => ({ ...r, v: 99 }),
  };
  let number = 2;
  for (const [what, harm] of Object.entries(damage)) {
    put(harm(played(number)));
    assert.deepEqual(S.loadRun(CONTENT), { run: null, open: false, inside: null, closed: number }, what);
    assert.equal(S.loadNotes(CONTENT).plans.length, number, what);
    assert.equal(store.has(S.RUN_KEY), false);
    number++;
  }
  // Rooms that overlap can't even be drawn.
  const run = played(9);
  put({ ...run, sheets: { 1941: [...E.sheetOf(CONTENT, run), E.sheetOf(CONTENT, run)[1]] } });
  assert.equal(S.loadRun(CONTENT).closed, 0);
  assert.equal(S.loadNotes(CONTENT).plans.length, 5);
});

test("a run from older content is brought up to date if every room still fits", () => {
  const run = played();
  put({ ...run, content: 0 });
  assert.deepEqual(S.loadRun(CONTENT).run, run);
});

test("the room you were in comes back, if it is a room you can be in", () => {
  const run = played();
  S.saveRun(run, true, 0);
  assert.equal(S.loadRun(CONTENT).inside, 0);
  for (const bad of [99, -1, "0x", {}, null, 1.5]) {
    S.saveRun(run, true, bad);
    assert.equal(S.loadRun(CONTENT).inside, null, String(bad));
  }
  assert.equal(S.loadRun(CONTENT).run.inside, undefined, "it isn't part of the expedition");
});

test("documents found are kept once, and unknown ones dropped", () => {
  let notes = S.loadNotes(CONTENT);
  notes = S.find(S.find(notes, "commission", 1), "commission", 2);
  assert.deepEqual(notes.found, [{ id: "commission", number: 1 }]);
  S.saveNotes({ ...notes, found: [...notes.found, { id: "nonsense", number: 1 }, null, { id: "brochure", number: "x" }, { id: "constructor" }] });
  assert.deepEqual(S.loadNotes(CONTENT).found, [{ id: "commission", number: 1 }, { id: "brochure", number: 0 }]);
  // Leaving keeps them.
  S.endRun(CONTENT, played(2));
  assert.equal(S.loadNotes(CONTENT).found.length, 2);
  // Notes from 1.28.0 have none.
  store.set(S.NOTES_KEY, JSON.stringify({ v: 1, expeditions: 1, plans: [S.planOf(CONTENT, played(1))] }));
  assert.deepEqual(S.loadNotes(CONTENT).found, []);
  assert.equal(S.loadNotes(CONTENT).plans.length, 1);
});

test("ink outlasts the expedition, and closing the app at a bad moment changes nothing", () => {
  const start = E.newExpedition(CONTENT, { seed: "K7M2QX" });
  const truth = CONTENT.truth[CONTENT.sheet].lodge;
  const run = { ...start, sheets: { [CONTENT.sheet]: [...start.sheets[CONTENT.sheet], truth] }, ...(() => { const left = [...start.tray, ...start.cabinet]; left.splice(left.indexOf("lodge"), 1); return { tray: left.slice(0, 3), cabinet: left.slice(3) }; })() };
  assert.equal(S.keepInk(CONTENT, run), true);
  S.keepInk(CONTENT, run);
  assert.deepEqual(S.loadWorld(CONTENT).attested, [{ id: "lodge", number: 1 }]);
  S.saveRun(run);
  assert.deepEqual(S.endRun(CONTENT, S.loadRun(CONTENT).run).plan.ink, [1]);
  assert.deepEqual(S.loadNotes(CONTENT).plans[0].ink, [1]);
  assert.deepEqual([S.loadWorld(CONTENT).attested.length, S.loadWorld(CONTENT).dry], [1, 0]);
  // Ended, but closed before the run was cleared: the dry spell counts it once.
  store.clear();
  const dry = E.newExpedition(CONTENT, { seed: "K7M2QX" });
  for (let i = 0; i < 2; i++) { S.saveRun(dry); S.endRun(CONTENT, S.loadRun(CONTENT).run); }
  assert.equal(S.loadWorld(CONTENT).dry, 1);
});

test("leaving writes the plan before it clears the run, and twice is once", () => {
  const run = played(3);
  S.saveRun(run);
  S.endRun(CONTENT, run);
  // As if the app had closed between the two writes.
  S.saveRun(run);
  S.endRun(CONTENT, S.loadRun(CONTENT).run);
  const notes = S.loadNotes(CONTENT);
  assert.equal(notes.plans.length, 1);
  assert.equal(notes.expeditions, 3);
  assert.deepEqual(notes.plans[0].sheet, E.sheetOf(CONTENT, run));
  assert.equal(S.loadRun(CONTENT).run, null);
});

test("when storage is full it says so, and the expedition isn't thrown away", () => {
  const run = played();
  S.saveRun(run);
  full = true;
  assert.equal(S.saveRun(run), false);
  assert.equal(S.endRun(CONTENT, run).kept, false);
  full = false;
  assert.deepEqual(S.loadRun(CONTENT).run, run);
});

test("damaged notes keep whatever is good", () => {
  const good = S.planOf(CONTENT, played(4));
  store.set(S.NOTES_KEY, JSON.stringify({ plans: [good, null, { number: 5 }, { ...good, number: -2 }, { ...good, number: 6, met: ["lab", "x"], cut: { at: [1, "b"], side: "N" } }], expeditions: "many" }));
  const notes = S.loadNotes(CONTENT);
  assert.deepEqual(notes.plans.map((p) => p.number), [4, 6]);
  assert.ok(!("met" in notes.plans[1]), "kept by plans before 1.38.0, and no longer shown");
  assert.deepEqual(notes.plans[1].cut, []);
  // Before 1.35.0 a plan had one cut or none.
  assert.deepEqual(S.cleanNotes(CONTENT, { plans: [{ ...good, cut: { at: [2, 1], side: "N" } }, { ...good, number: 7, cut: null }] }).plans.map((p) => p.cut), [[{ at: [2, 1], side: "N" }], []]);
  assert.equal(notes.expeditions, 6);
});

test("the saves stay small, however long you play", () => {
  let notes = S.loadNotes(CONTENT);
  for (let n = 1; n <= 200; n++) notes = S.record(notes, S.planOf(CONTENT, played(n)));
  assert.equal(notes.plans.length, S.PLANS_KEPT);
  assert.equal(notes.plans.at(-1).number, 200);
  S.saveNotes(notes);
  S.saveRun(played(201));
  const size = () => [...store.values()].reduce((n, v) => n + v.length, 0);
  assert.ok(size() < 60_000, `${size()} characters`);
  // A journal with nothing left to fill. The whole game's budget is 300 KB.
  notes = Object.keys(CONTENT.documents).reduce((n, id) => S.find(n, id, 1), notes);
  for (let i = 0; i < J.NOTES_KEPT; i++) { const made = J.addNote(notes, "doc:survey-1941", 199); notes = J.editNote(made.notes, made.key, { text: "a word ".repeat(200) }); }
  for (let i = 1; i <= J.LINKS_KEPT; i++) notes = J.nameLink(J.addLink(notes, "doc:commission", `note:${i}`), "doc:commission", `note:${i}`, "x".repeat(99));
  assert.equal(notes.links.length, J.LINKS_KEPT);
  S.saveNotes(notes);
  assert.ok(size() < 300_000, `${size()} characters`);
  assert.deepEqual(S.loadNotes(CONTENT), notes);
});

test("a plan with a note or a link on it outlasts the others", () => {
  let notes = S.record(S.record(S.loadNotes(CONTENT), S.planOf(CONTENT, played(1))), S.planOf(CONTENT, played(2)));
  notes = J.addNote(notes, "plan:1", 2).notes;
  for (let n = 3; n <= 60; n++) notes = S.record(notes, S.planOf(CONTENT, played(n)));
  assert.equal(notes.plans.length, S.PLANS_KEPT);
  assert.deepEqual(notes.plans.slice(0, 2).map((p) => p.number), [1, 22]);
  assert.equal(notes.plans.at(-1).number, 60);
});

test("a journal saved by 1.30.0 opens, and damage to it costs only what is damaged", () => {
  store.set(S.NOTES_KEY, JSON.stringify({ v: 1, expeditions: 1, plans: [], found: [{ id: "commission", number: 1 }] }));
  assert.deepEqual([S.loadNotes(CONTENT).notes, S.loadNotes(CONTENT).links], [[], []]);
  const found = [{ id: "commission", number: 1 }, { id: "brochure", number: 1 }];
  store.set(S.NOTES_KEY, JSON.stringify({ found, notes: [
    { id: 1, text: "good", about: "doc:brochure", question: true, number: 2 }, { id: 1, text: "same id" }, { id: 2, text: 5 }, null,
    { id: 3, text: "x".repeat(5000), about: "doc:nonsense", question: "yes", number: -1 }, { id: 4, text: "", about: "note:4" },
  ], links: [{ a: "note:1", b: "doc:commission", name: "why" }, { a: "doc:commission", b: "note:1" }, { a: "note:9", b: "note:1" }, { a: "note:1", b: "note:1" }, null, { a: "note:3", b: "note:1", name: {} }] }));
  const n = S.loadNotes(CONTENT);
  assert.deepEqual(n.notes, [{ id: 1, text: "good", about: "doc:brochure", question: true, number: 2 }, { id: 3, text: "x".repeat(J.NOTE_LONG), about: null, question: false, number: 0 }, { id: 4, text: "", about: null, question: false, number: 0 }]);
  assert.deepEqual(n.links, [{ a: "note:1", b: "doc:commission", name: "why" }, { a: "note:3", b: "note:1", name: "" }]);
});

test("reset clears every key the game uses", () => {
  S.saveRun(played());
  S.saveNotes(S.loadNotes(CONTENT));
  S.saveWorld(S.loadWorld(CONTENT));
  S.clearPalimpsest();
  assert.equal(store.size, 0);
  for (const key of [S.RUN_KEY, S.NOTES_KEY, S.WORLD_KEY]) assert.ok(key.startsWith("pocket-palimpsest-"), "app.js clears by this prefix");
});

test("the Trestle is kept with the notes, and notes from before it have an empty one", () => {
  const rooms = [{ plate: "records", at: [0, 4], turn: 3 }];
  S.saveNotes({ ...S.loadNotes(CONTENT), trestle: { rooms, under: true } });
  assert.deepEqual(S.loadNotes(CONTENT).trestle, { rooms, under: true });
  store.set(S.NOTES_KEY, JSON.stringify({ v: 1, expeditions: 2, plans: [], found: [], notes: [], links: [] }));
  assert.deepEqual(S.loadNotes(CONTENT).trestle, { rooms: [], under: false });
});

test("a backup replaces everything, or nothing if there is no room", () => {
  const run = played(3);
  const notes = { expeditions: 2, found: [{ id: "commission", number: 1 }] };
  const world = { solved: [{ id: "dynamo", number: 2 }] };
  S.saveRun(played(9));
  S.saveNotes({ expeditions: 8, plans: [], found: [], notes: [], links: [] });
  const before = new Map(store);
  // The last write is the one that fails, and what was here comes back.
  const set = localStorage.setItem;
  let left = 2;
  localStorage.setItem = (k, v) => { if (left-- === 0) throw new Error("full"); set(k, v); };
  assert.equal(S.restoreSaves(CONTENT, { run, notes, world }), false);
  localStorage.setItem = set;
  assert.deepEqual([...store].map(([k, v]) => [k, JSON.parse(v)]).sort(), [...before].map(([k, v]) => [k, JSON.parse(v)]).sort());
  assert.equal(S.restoreSaves(CONTENT, { run, notes, world }), true);
  assert.deepEqual(S.loadRun(CONTENT).run, run);
  assert.equal(S.loadRun(CONTENT).open, false);
  assert.deepEqual([S.loadNotes(CONTENT).expeditions, S.loadNotes(CONTENT).found, S.loadWorld(CONTENT).solved], [2, notes.found, world.solved]);
  assert.equal(S.restoreSaves(CONTENT, { run: null, notes, world }), true);
  assert.equal(S.loadRun(CONTENT).run, null);
});

test("the saves of 1.38.0, the last release in Preview, read exactly as they were", () => {
  const old = JSON.parse(readFileSync(new URL("./fixtures/palimpsest-1.38.0.json", import.meta.url), "utf8"));
  store.set(S.RUN_KEY, JSON.stringify(old.run));
  store.set(S.NOTES_KEY, JSON.stringify(old.notes));
  store.set(S.WORLD_KEY, JSON.stringify(old.world));
  const { open, inside, ...run } = old.run;
  assert.deepEqual(S.loadRun(CONTENT), { run, open, inside, closed: 0 });
  assert.deepEqual(S.loadNotes(CONTENT), old.notes);
  assert.deepEqual(S.loadWorld(CONTENT), old.world);
});
