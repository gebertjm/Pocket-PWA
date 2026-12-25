// The last ground: one new sheet, what everybody asks for, and the end.
// Spoilers.
import { test } from "node:test";
import assert from "node:assert/strict";
import { CONTENT, FAIR } from "../../app/palimpsest/content/index.js";
import * as E from "../../app/palimpsest/engine/expedition.js";
import { cellName } from "../../app/palimpsest/engine/grid.js";
import { groundOfRun } from "../../app/palimpsest/engine/grounds.js";
import * as I from "../../app/palimpsest/engine/ink.js";
import { groundsFound } from "../../app/palimpsest/letters.js";
import { partOf } from "../../app/palimpsest/ui/scene.js";
import { layWords, roomWords } from "../../app/palimpsest/ui/words.js";
import { design, follow, met, settle } from "../../scripts/palimpsest-bots-fair.mjs";
import { check, layAll } from "../../scripts/palimpsest-checks.mjs";
import { FAIR_WHERE } from "../../scripts/palimpsest-clues.mjs";

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) };
const S = await import("../../app/palimpsest/save.js");

const fresh = (from = null, seed = "K7M2QX") => E.newExpedition(FAIR, { seed, from });
const act = (run, line) => E.outcome(FAIR, run, E.readAction(line), { known: new Set(), attested: new Set() });
// The example in scripts/palimpsest-clues.mjs, with a tray of the usual size.
const house = () => { const run = layAll(FAIR, FAIR_WHERE.plan); const all = [...run.tray, ...run.cabinet]; return { ...run, tray: all.slice(0, 4), cabinet: all.slice(4) }; };

test("the last sheet opens with the fourth story's end, and has nothing to find out", () => {
  const world = (...ids) => ({ ...I.emptyWorld(), solved: ids.map((id) => ({ id, number: 1 })) });
  const notes = S.cleanNotes(CONTENT, null);
  assert.ok(!groundsFound(CONTENT, notes, world("entry", "rest", "supper")).includes(FAIR));
  assert.deepEqual(groundsFound(CONTENT, notes, world("entry", "rest", "supper", "first")).map((g) => g.id), Object.keys(CONTENT.grounds));
  assert.deepEqual(check(FAIR, {}, FAIR_WHERE), []);
  assert.deepEqual([FAIR.truth.new, FAIR.survivals, FAIR.stays], [{}, [], {}]);
});

test("whatever is laid there is true, and none of it is taken for a room that stood", () => {
  const run = house();
  assert.equal(I.trueRooms(FAIR, run.sheets.new).size, run.sheets.new.length - 1);
  const world = I.emptyWorld();
  assert.equal(I.attest(FAIR, world, run.sheets.new, 3), world);
  store.clear();
  S.keepInk(FAIR, run);
  assert.deepEqual(S.loadWorld(CONTENT).attested, []);
  // Everywhere else a sheet has only what it had.
  assert.equal(I.trueRooms(CONTENT, [CONTENT.start, { plate: "furnace", at: [0, 4], turn: 0 }]).size, 0);
});

test("a room can be rubbed out, for what it cost but one", () => {
  let run = fresh();
  const [o] = E.options(FAIR, run);
  const tray = run.tray;
  run = E.apply(FAIR, run, { type: "lay", slot: o.slot, at: o.at, turn: o.turn });
  assert.equal(E.can(FAIR, run, { type: "rub", at: FAIR.start.at }), "The Vestibule never leaves the ground.");
  assert.equal(E.can(FAIR, run, { type: "rub", at: [0, 5] }), "There is nothing there.");
  const cells = FAIR.plates[o.plate].cells.length;
  const after = E.apply(FAIR, run, { type: "rub", at: o.at });
  assert.equal(after.coherence, run.coherence + cells - 1);
  assert.deepEqual(after.sheets.new, [FAIR.start]);
  assert.equal(after.tray.at(-1), o.plate);
  assert.equal(after.log.at(-1), `rub ${cellName(o.at)}`);
  assert.deepEqual([...after.tray, ...after.cabinet].sort(), [...tray, ...fresh().cabinet].sort(), "no plate is lost or made");
  // Saved, read back and replayed.
  assert.deepEqual(E.checkRun(FAIR, JSON.parse(JSON.stringify(after))), after);
  assert.deepEqual(E.replay(FAIR, after, after.log), after);
  assert.equal(groundOfRun(CONTENT, after), FAIR);
  // Nowhere else.
  const first = E.newExpedition(CONTENT, { seed: "K7M2QX" });
  assert.match(E.can(CONTENT, first, { type: "rub", at: [2, 1] }), /ink/);
  // It takes cuts in that room's walls with it.
  const wall = E.apply(FAIR, run, { type: "lay", ...(({ slot, at, turn }) => ({ slot, at, turn }))(E.options(FAIR, run)[0]) });
  for (const room of E.look(FAIR, wall).rooms.slice(1)) for (const side of ["N", "E", "S", "W"]) {
    const cut = { type: "cut", at: room.cells[0], side };
    if (E.can(FAIR, wall, cut)) continue;
    const done = E.apply(FAIR, E.apply(FAIR, wall, cut), { type: "rub", at: room.at });
    assert.ok(done.used.cut.every((c) => !room.cells.some((x) => String(x) === String(c.at))));
    assert.deepEqual(E.checkRun(FAIR, JSON.parse(JSON.stringify(done))), done);
  }
});

test("the last sheet is never a dead end", () => {
  // Every plate can come back, so with a room down there is always a move; and
  // with none down there is always one to lay.
  const poor = { ...house(), coherence: 0, slips: 0 };
  assert.equal(E.finished(FAIR, poor), false);
  let run = poor;
  for (const room of E.sheetOf(FAIR, poor).slice(1)) run = E.apply(FAIR, run, { type: "rub", at: room.at });
  assert.deepEqual(run.sheets.new, [FAIR.start]);
  assert.ok(E.options(FAIR, run).length > 0 && E.finished(FAIR, run) === false);
  assert.ok(run.coherence > 0 && run.coherence < FAIR.rules.coherence);
  assert.deepEqual(E.checkRun(FAIR, JSON.parse(JSON.stringify(run))), run, "a tray that full can be saved");
});

test("each thing that is asked for is seen, on the plan and in words", () => {
  const run = house();
  assert.deepEqual(met(FAIR, run).map((w) => w.id), FAIR.wishes.map((w) => w.id));
  for (const wish of FAIR.wishes) {
    const room = E.look(FAIR, run).rooms.find((r) => r.plate === wish.plate);
    assert.match(roomWords(FAIR, run, room), new RegExp(`${wish.who} asked for .*And so it is`), wish.id);
    const without = E.apply(FAIR, run, { type: "rub", at: room.at });
    assert.ok(!E.so(FAIR, without, wish.when), wish.id);
    // Put back where it was, the lay says that it pleases somebody.
    const slot = without.tray.indexOf(wish.plate);
    const way = E.options(FAIR, { ...without, coherence: 20 }).find((o) => o.slot === slot && String(o.at) === String(room.at) && o.turn === room.turn);
    if (way) assert.match(layWords(FAIR, without, way, null).notes.join(" "), new RegExp(`${wish.who} would have what they asked for`), wish.id);
  }
  // Not for want of the plate alone: each asks for something about where it is.
  const alone = (plate) => E.options(FAIR, { ...fresh(), tray: [plate], cabinet: [] }).map((o) => E.apply(FAIR, { ...fresh(), tray: [plate], cabinet: [] }, { type: "lay", slot: 0, at: o.at, turn: o.turn }));
  for (const [id, plate] of [["lorne", "middle"], ["sarr", "study"], ["fenn", "lodge"], ["pell", "kitchen"]]) assert.ok(alone(plate).every((r) => !E.so(FAIR, r, FAIR.wishes.find((w) => w.id === id).when)), id);
});

test("signing keeps the sheet for good, and can be done again", () => {
  const short = E.apply(FAIR, house(), { type: "rub", at: [3, 4] });
  const refused = act(short, "use sign sign");
  assert.match(refused.say, /nowhere to stand/);
  assert.deepEqual(refused.grants, []);
  const done = act(house(), "use sign sign");
  assert.deepEqual(done.grants.map((g) => g.type).sort(), ["evidence", "sign"]);
  store.clear();
  S.saveWorld({ ...I.emptyWorld(), solved: [{ id: "first", number: 3 }] });
  assert.ok(S.keepGrants(FAIR, done.grants, 14));
  const world = S.loadWorld(CONTENT);
  assert.deepEqual([world.signed.number, world.signed.sheet, world.signed.cut], [14, house().sheets.new, []]);
  assert.ok(S.loadNotes(CONTENT).found.some((f) => f.id === "last-letter"));
  // What is in the rooms knows it.
  const part = (key) => partOf(FAIR, done.run, FAIR.scenes.vestibule.parts[key], { known: new Set(), attested: new Set() });
  assert.deepEqual([part("letter").document, part("survey").choose, part("coat").gone], ["last-letter", null, false]);
  // A later house takes its place, and the rest of the world is as it was.
  const other = [FAIR.start, ...house().sheets.new.slice(1, 5)];
  S.keepGrants(FAIR, [{ type: "sign", plan: { sheet: other, cut: [] } }], 15);
  assert.deepEqual(S.loadWorld(CONTENT), { ...world, signed: { number: 15, sheet: other, cut: [] } });
  // An expedition's end leaves it alone, and so does a restored backup.
  const saved = S.loadWorld(CONTENT);
  S.restoreSaves(CONTENT, { run: null, notes: null, world: JSON.parse(JSON.stringify(saved)) });
  assert.deepEqual(S.loadWorld(CONTENT), saved);
  // One that makes no sense is dropped, and nothing else with it.
  for (const signed of [5, {}, { number: 1, sheet: "no" }, { number: 1, sheet: [FAIR.start, { plate: "kettle", at: [1, 1], turn: 0 }], cut: [] }]) {
    S.restoreSaves(CONTENT, { run: null, notes: null, world: { ...saved, signed } });
    const { signed: _, ...rest } = saved;
    const back = S.loadWorld(CONTENT);
    assert.deepEqual({ ...back, signed: undefined }, { ...rest, signed: undefined }, JSON.stringify(signed));
    assert.ok(!back.signed || back.signed.sheet.every((r) => FAIR.plates[r.plate]), JSON.stringify(signed));
  }
});

// A quick version of npm run balance:palimpsest (docs/palimpsest/BALANCE.md).
test("an affordable house in mind can nearly always be finished, and there are many of them", () => {
  const plans = Array.from({ length: 40 }, (_, i) => design(FAIR, i + 1)).filter(Boolean);
  assert.ok(plans.length >= 2, `${plans.length} designs`);
  const shapes = new Set(plans.map((p) => p.map((r) => `${r.plate}${r.at}`).sort().join()));
  assert.equal(shapes.size, plans.length);
  const tries = plans.flatMap((plan) => Array.from({ length: 8 }, (_, n) => follow(FAIR, plan, n + 1)));
  assert.ok(tries.filter((t) => t.won).length / tries.length > 0.9, `${tries.filter((t) => t.won).length} of ${tries.length}`);
  // Without one, most of the list can still be had.
  const some = Array.from({ length: 6 }, (_, i) => settle(FAIR, i + 1).met.length);
  assert.ok(some.reduce((a, b) => a + b, 0) / some.length >= 4, some.join());
});
