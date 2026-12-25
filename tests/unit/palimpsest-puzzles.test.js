// The Palimpsest's puzzles: how they run, what they leave behind, and that the
// checks catch content that couldn't be played. Spoilers: solutions below.
import { test } from "node:test";
import assert from "node:assert/strict";
import { CONTENT } from "../../app/palimpsest/content/index.js";
import * as E from "../../app/palimpsest/engine/expedition.js";
import { parseCell } from "../../app/palimpsest/engine/grid.js";
import { beginning, emptyWorld, solve } from "../../app/palimpsest/engine/ink.js";
import { isSolved, stateOf } from "../../app/palimpsest/engine/puzzles.js";
import { roomWords } from "../../app/palimpsest/ui/words.js";
import { check, findLayout, groundFor } from "../../scripts/palimpsest-checks.mjs";
import { CLUES } from "../../scripts/palimpsest-clues.mjs";

// An expedition with these rooms standing: "furnace B1 0".
function standing(rooms, over = {}, content = CONTENT) {
  const run = E.newExpedition(content, { seed: "K7M2QX", from: over.from });
  const left = [...run.tray, ...run.cabinet];
  const sheet = [...E.sheetOf(content, run), ...rooms.map((r) => { const [plate, at, turn] = r.split(" "); left.splice(left.indexOf(plate), 1); return { plate, at: parseCell(at), turn: Number(turn) }; })];
  return { ...run, sheets: { [content.sheet]: sheet }, tray: left.slice(0, 3), cabinet: left.slice(3), ...over, from: run.from };
}
// Plays "use …" and "take …" lines, and gathers what was said and granted.
function doAll(run, lines, content = CONTENT, lasting) {
  const said = [];
  const grants = [];
  for (const line of lines) {
    const action = E.readAction(line);
    const was = JSON.stringify(run);
    const done = E.outcome(content, run, action, lasting);
    assert.equal(JSON.stringify(run), was, "the old run isn't changed");
    run = done.run;
    said.push(done.say);
    grants.push(...done.grants);
    assert.ok(done.say, line);
    assert.deepEqual(E.checkRun(content, JSON.parse(JSON.stringify(run))), run, `${line} reads back the same`);
  }
  return { run, said, grants };
}
const powered = (run, plate) => { const { rooms, now } = E.look(CONTENT, run); return now.powered.has(rooms.find((r) => r.plate === plate)); };
const switches = (...on) => on.map((s) => `use dynamo ${s}`);
const WARM = ["furnace B1 0", "dynamo C2 0"];
// As in docs/palimpsest/4-example-expedition.md.
const LAB = ["furnace B1 0", "crossing C2 0", "passage C3 0", "laboratory D3 1", "dynamo D2 3"];

test("the content is sound: everything can be found, solved, taught and built", () => {
  assert.deepEqual(check(CONTENT, CLUES), []);
});

test("the dynamo starts one way only, and then for good", () => {
  const run = standing(LAB);
  assert.equal(powered(run, "laboratory"), false, "warm isn't enough");
  assert.match(roomWords(CONTENT, run, E.look(CONTENT, run).rooms[5]), /nobody has started it/);
  const all = ["field", "main", "lamps"];
  const orders = all.flatMap((a) => all.filter((b) => b !== a).map((b) => [a, b, all.find((c) => c !== a && c !== b)]));
  assert.deepEqual(orders.filter((o) => isSolved(CONTENT, doAll(run, switches(...o)).run, "dynamo")), [["field", "main", "lamps"]]);
  const { run: on, grants } = doAll(run, switches("field", "main", "lamps"));
  assert.deepEqual(grants, [{ type: "solve", id: "dynamo" }]);
  assert.equal(powered(on, "laboratory"), true);
  assert.deepEqual(E.goals(CONTENT, on).map((g) => g.met), [false, true]);
  // Nothing undoes it, and doing it again grants nothing.
  const again = doAll(on, switches("main", "field", "lamps"));
  assert.deepEqual([again.run.machines, again.grants], [on.machines, []]);
  // From the next expedition on it needs only warmth.
  const from = beginning(CONTENT, solve(emptyWorld(), "dynamo", 1));
  assert.equal(powered(standing([...WARM, "laboratory D2 0"], { from }), "laboratory"), true);
  assert.equal(powered(standing(["dynamo C2 0", "laboratory D2 0"], { from }), "laboratory"), false, "cold");
  assert.match(doAll(standing(["dynamo C2 0"], { from }), switches("main")).said[0], /heat/);
});

test("a wrong switch, or a cold machine, costs nothing but the start over", () => {
  const cold = doAll(standing(["dynamo C2 0"]), switches("field", "main", "lamps"));
  assert.equal(stateOf(CONTENT, cold.run, "dynamo"), "idle");
  const wrong = doAll(standing(WARM), switches("field", "lamps"));
  assert.equal(stateOf(CONTENT, wrong.run, "dynamo"), "idle");
  assert.equal(wrong.run.coherence, 20);
  assert.equal(isSolved(CONTENT, doAll(wrong.run, switches("field", "main", "main", "main", "lamps")).run, "dynamo"), true, "a switch can be opened again");
});

test("only what is within reach can be used, and only what is there", () => {
  const far = standing(["furnace A3 0", "dynamo B3 0"]);
  assert.match(E.can(CONTENT, far, { type: "use", puzzle: "dynamo", on: "field" }), /reach/);
  const run = standing(WARM);
  for (const [puzzle, on] of [["dynamo", "dance"], ["dynamo", undefined], ["toString", "field"], [undefined, "field"], ["dynamo", "with survey"]]) assert.ok(E.can(CONTENT, run, { type: "use", puzzle, on }), `${puzzle} ${on}`);
  assert.ok(E.can(CONTENT, run, { type: "take", item: "piano" }));
  assert.throws(() => E.apply(CONTENT, run, { type: "use", puzzle: "dynamo", on: "dance" }));
});

test("an expedition begun before there were puzzles keeps the power it had", () => {
  const { machines, pockets, ...old } = standing([...WARM, "laboratory D2 0"]);
  const run = E.checkRun(CONTENT, old);
  assert.equal(powered(run, "laboratory"), true);
  assert.deepEqual(run.pockets, []);
  // Damaged machines and pockets are dropped, and the rest is kept.
  const odd = E.checkRun(CONTENT, { ...old, machines: { dynamo: "ablaze", nonsense: "x" }, pockets: ["piano", 7] });
  assert.deepEqual([odd.machines, odd.pockets], [{}, []]);
});

// A puzzle made only of data, with an item, a document and a place to use it.
const made = (change = () => {}) => {
  const c = structuredClone(CONTENT);
  c.documents.riddle = { title: "A riddle", kind: "Card", lines: ["Warm the glass."], teaches: ["glass"] };
  c.documents.answer = { title: "An answer", kind: "Card", lines: ["Well done."] };
  c.items.glass = { name: "a glass", room: "vestibule", taken: "You take it." };
  c.puzzles.stove = {
    room: "furnace", scope: "forever", uses: ["glass"], start: "empty", end: "done",
    steps: [{ from: "empty", on: "with glass", when: { warm: "vestibule" }, to: "done", give: ["answer"], say: "It clears." }, { on: "with glass", say: "Nothing." }],
  };
  c.scenes.vestibule.parts.glass = { name: "A glass", say: "Clouded.", take: "glass" };
  c.scenes.vestibule.parts.riddle = { name: "A riddle", document: "riddle" };
  c.scenes.furnace.parts.stove = { name: "A stove", say: "Hot.", accepts: "stove" };
  change(c);
  return c;
};

test("a new puzzle needs only content", () => {
  const c = made();
  assert.deepEqual(check(c, CLUES), []);
  const { grants, run } = doAll(standing(["furnace B1 0"], {}, c), ["take glass", "use stove with glass"], c);
  assert.deepEqual(grants, [{ type: "evidence", id: "answer" }, { type: "solve", id: "stove" }]);
  assert.deepEqual(run.pockets, ["glass"], "using a thing doesn't use it up");
});

test("the checks catch content that can't be played", () => {
  const wrong = (change, words) => { const out = check(made(change), CLUES); assert.ok(out.some((w) => words.test(w)), `${words}: ${JSON.stringify(out)}`); };
  wrong((c) => { delete c.scenes.vestibule.parts.riddle.document; c.scenes.vestibule.parts.riddle.cases = [{ when: { solved: "stove" }, document: "riddle" }]; }, /stove: "glass" is only taught after it/);
  wrong((c) => { delete c.documents.riddle.teaches; }, /stove: nothing teaches "glass"/);
  wrong((c) => { delete c.scenes.vestibule.parts.glass.take; }, /glass: this item can't be picked up/);
  wrong((c) => { c.puzzles.stove.steps[0].from = "lit"; }, /stove: it can't be solved/);
  wrong((c) => { delete c.scenes.furnace.parts.stove.accepts; }, /stove: nothing in any room leads to it/);
  wrong((c) => { c.puzzles.stove.steps[0].when = { all: [{ dark: "refectory" }, { daylit: "refectory" }] }; }, /stove: the rooms it needs can't stand together/);
  wrong((c) => { c.puzzles.stove.steps[0].when = { damp: "vestibule" }; }, /no condition is called "damp"/);
  wrong((c) => { c.puzzles.stove.steps[0].give = ["prize"]; }, /gives "prize"/);
  wrong((c) => { c.scenes.furnace.parts.stove.document = "novel"; }, /there is no "novel" in documents/);
  wrong((c) => { c.puzzles.row = { room: "lodge", scope: "forever", order: { begin: ["a", "b", "c"], answer: ["c", "b", "a"] }, say: { solved: "Yes.", after: "Done." } }; c.scenes.lodge.parts.keys.board = "row"; }, /row: no clues/);
  // Two puzzles that wait for each other.
  wrong((c) => {
    c.puzzles.stove.steps[0].when = { solved: "other" };
    c.puzzles.other = { room: "lodge", scope: "forever", start: "a", end: "b", steps: [{ on: "pull", when: { solved: "stove" }, to: "b", say: "It gives." }] };
    c.scenes.lodge.parts.keys.board = "other";
  }, /These wait for each other: .*→/);
  // Clues that fit two arrangements.
  const two = made((c) => { c.puzzles.row = { room: "lodge", scope: "forever", order: { begin: ["a", "b", "c"], answer: ["c", "b", "a"] }, say: { solved: "Yes.", after: "Done." } }; c.scenes.lodge.parts.keys.board = "row"; });
  assert.match(check(two, { ...CLUES, row: [{ text: "c first", holds: (l) => l[0] === "c" }] }).join(), /row: 2 arrangements/);
});

test("what a puzzle asks of the ground includes what its earlier steps rule out", () => {
  assert.deepEqual(groundFor(CONTENT, "dynamo").all[0], { reachable: "dynamo" });
  assert.ok(E.sheetOf(CONTENT, findLayout(CONTENT, "dynamo")).some((r) => r.plate === "furnace"));
});
