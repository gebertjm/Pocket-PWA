// The Palimpsest's puzzles: how they run, what they leave behind, and that the
// checks catch content that couldn't be played. Spoilers: solutions below.
import { test } from "node:test";
import assert from "node:assert/strict";
import { CONTENT } from "../../app/palimpsest/content/index.js";
import * as E from "../../app/palimpsest/engine/expedition.js";
import { parseCell } from "../../app/palimpsest/engine/grid.js";
import { beginning, carry, cleanWorld, emptyWorld, gain, solve } from "../../app/palimpsest/engine/ink.js";
import { endOf, isSolved, stateOf } from "../../app/palimpsest/engine/puzzles.js";
import { roomWords } from "../../app/palimpsest/ui/words.js";
import { handle, handleWords } from "../../app/palimpsest/scenes/key.js";
import { answers, check, findLayout, groundFor } from "../../scripts/palimpsest-checks.mjs";
import { goals } from "../../scripts/palimpsest-bots.mjs";
import { CLUES, WHERE } from "../../scripts/palimpsest-clues.mjs";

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
  assert.deepEqual(check(CONTENT, CLUES, WHERE), []);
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
  assert.deepEqual(goals(CONTENT, on).map((g) => g.met), [false, true]);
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

// Six keys in the order of the round, and five cards round the table.
const solveOrder = (id) => {
  const { begin, answer } = CONTENT.puzzles[id].order;
  const now = [...begin];
  return answer.flatMap((want, i) => { const j = now.indexOf(want); if (i === j) return []; [now[i], now[j]] = [now[j], now[i]]; return [`use ${id} swap ${i} ${j}`]; });
};

test("the keys and the cards go in one order, and stay so", () => {
  for (const [id, room, give] of [["keys", "lodge B1 0", []], ["seats", "refectory D2 0", [{ type: "evidence", id: "seating" }]]]) {
    const start = standing(room === "lodge B1 0" ? [room] : ["passage C2 0", room]);
    const { run, grants } = doAllSwaps(start, solveOrder(id));
    assert.equal(isSolved(CONTENT, run, id), true, id);
    assert.deepEqual(grants, [...give, { type: "solve", id }]);
    // Once right, nothing moves them, on this expedition or the next.
    assert.deepEqual(E.outcome(CONTENT, run, E.readAction(`use ${id} swap 0 1`)).run.machines, run.machines);
    const next = standing(room === "lodge B1 0" ? [room] : ["passage C2 0", room], { from: beginning(CONTENT, solve(emptyWorld(), id, 1)) });
    assert.equal(isSolved(CONTENT, next, id), true);
    for (const on of ["swap 0 0", "swap 0 9", "swap", "swap a b"]) assert.ok(E.can(CONTENT, start, { type: "use", puzzle: id, on }), on);
  }
});
function doAllSwaps(run, lines) {
  const grants = [];
  for (const line of lines) { const done = E.outcome(CONTENT, run, E.readAction(line)); run = done.run; grants.push(...done.grants); }
  assert.deepEqual(E.checkRun(CONTENT, JSON.parse(JSON.stringify(run))), run);
  return { run, grants };
}

test("each deduction has one answer, and every clue is in what can be read", () => {
  for (const [id, clues] of Object.entries(CLUES)) assert.deepEqual(answers(CONTENT.puzzles[id], clues, CONTENT).map((a) => a.join(" ")), [endOf(CONTENT.puzzles[id])], id);
  // Each key's handle can be told from the others, by eye and by ear.
  const keys = CONTENT.puzzles.keys.order.answer;
  assert.equal(new Set(keys.map((k) => handle(k, 10))).size, 6);
  assert.equal(new Set(keys.map(handleWords)).size, 6);
});

test("the survey shows its line only under a lamp with power", () => {
  const take = doAll(standing([]), ["take survey"]);
  assert.deepEqual(take.run.pockets, ["survey"]);
  assert.match(E.can(CONTENT, take.run, { type: "take", item: "survey" }), /already/);
  const dead = doAll(standing(LAB), ["take survey", "use lamp with survey"]);
  assert.deepEqual([dead.grants, dead.run.machines], [[], {}]);
  const lit = doAll(standing(LAB), ["take survey", ...switches("field", "main", "lamps"), "use lamp with survey"]);
  assert.deepEqual(lit.grants.at(-1), { type: "evidence", id: "struck-line" });
  assert.deepEqual(lit.run.pockets, ["survey"], "and is kept");
});

test("the glass plate develops only in the dark, and is never spoiled", () => {
  // As in the example expedition's Laboratory, with the Darkroom beyond it.
  const dark = standing(["laboratory C2 0", "darkroom D4 0"]);
  const { grants, run } = doAll(dark, ["take negative", "use develop with negative"]);
  assert.deepEqual(grants, [{ type: "evidence", id: "photo-north" }]);
  assert.deepEqual(run.pockets, ["negative"]);
  // Next to a room with windows: it stays in its sleeve, and can be tried again.
  const light = standing(["laboratory C2 0", "refectory C4 0", "darkroom C6 0"]);
  const again = doAll(light, ["take negative", "use develop with negative", "use develop with negative"]);
  assert.deepEqual([again.grants, again.run.pockets, again.run.machines], [[], ["negative"], {}]);
  assert.match(again.said[1], /spoil/);
});

test("the wrong thing in the wrong place says so, and changes nothing", () => {
  const run = { ...standing(["laboratory C2 0", "darkroom D4 0"]), pockets: ["survey", "negative"] };
  for (const line of ["use lamp with negative", "use develop with survey"]) {
    const done = E.outcome(CONTENT, run, E.readAction(line));
    assert.deepEqual([done.run.machines, done.grants, done.run.pockets], [{}, [], run.pockets]);
    assert.ok(done.say);
  }
  assert.match(E.can(CONTENT, { ...run, pockets: [] }, { type: "use", puzzle: "develop", on: "with negative" }), /don't have/);
});

test("the photograph belongs at one entry, and only once you have it", () => {
  const run = standing(["passage C2 0", "passage C4 2", "crossing B4 0", "records A5 0"]);
  const have = { known: new Set(["photo-north"]) };
  assert.deepEqual(E.outcome(CONTENT, run, E.readAction("use mount entry 19")).grants, [], "not without the photograph");
  const { choices } = CONTENT.puzzles.mount;
  const right = choices.map(([on]) => on).filter((on) => E.outcome(CONTENT, run, { type: "use", puzzle: "mount", on }, have).grants.length);
  assert.deepEqual(right, ["entry 19"]);
  const wrong = E.outcome(CONTENT, run, E.readAction("use mount entry 17"), have);
  assert.deepEqual([wrong.grants, wrong.run.machines], [[], {}]);
  assert.deepEqual(E.outcome(CONTENT, run, E.readAction("use mount entry 19"), have).grants, [{ type: "evidence", id: "photo-dated" }, { type: "solve", id: "mount" }]);
});

test("a tool is found once, works at once, and is kept for good", () => {
  const { run, grants } = doAll(standing(["crossing C2 0"]), ["take chisel"]);
  assert.deepEqual(grants, [{ type: "tool", id: "chisel" }]);
  assert.deepEqual([run.tool, run.tools, run.pockets], ["chisel", ["chisel"], []], "it takes no pocket");
  assert.match(E.can(CONTENT, run, { type: "take", item: "chisel" }), /already/);
  assert.equal(E.so(CONTENT, run, { has: "chisel" }), true);
  const world = grants.reduce((w, g) => gain(w, g.id, 1), emptyWorld());
  assert.deepEqual([world.tools, world.tool], [[{ id: "chisel", number: 1 }], "chisel"]);
  assert.equal(gain(world, "chisel", 2), world);
  // A second one waits for another day; the next expedition takes the one chosen.
  const second = doAll(standing(["drawing D1 0"], { from: beginning(CONTENT, world) }), ["take paperweight"]);
  assert.equal(second.run.tool, "chisel");
  assert.match(second.said[0], /another day/);
  const both = gain(world, "paperweight", 2);
  assert.equal(beginning(CONTENT, carry(CONTENT, both, "paperweight")).tool, "paperweight");
  assert.equal(beginning(CONTENT, carry(CONTENT, both, "chisel")).tool, null);
  assert.equal(carry(CONTENT, world, "paperweight"), world, "not one you haven't found");
  // Damaged: a tool nobody has, or something that is no tool.
  assert.deepEqual(cleanWorld(CONTENT, { tools: [{ id: "survey", number: 1 }, { id: "chisel", number: 1 }], tool: "paperweight" }).tool, null);
  const odd = E.checkRun(CONTENT, { ...run, tools: ["survey", "chisel"], tool: "survey", held: 1 });
  assert.deepEqual([odd.tools, odd.tool, odd.held], [["chisel"], null, null]);
});

test("the chisel cuts twice, for one each", () => {
  const from = beginning(CONTENT, gain(emptyWorld(), "chisel", 1));
  const run = standing(["dynamo C2 0"], { from, tools: ["chisel"], tool: "chisel" });
  const [a] = E.cuttable(CONTENT, run);
  const one = E.apply(CONTENT, run, { type: "cut", ...a });
  assert.equal(one.coherence, 19);
  const two = E.apply(CONTENT, one, { type: "cut", ...E.cuttable(CONTENT, one)[0] });
  assert.equal(two.coherence, 18);
  assert.match(E.canCut(CONTENT, two), /two doorways/);
  assert.equal(E.look(CONTENT, two).rooms.flatMap((r) => r.doors).filter((d) => d.cut).length, 2);
  assert.deepEqual(E.checkRun(CONTENT, JSON.parse(JSON.stringify(two))), two);
  // One cut, as it was saved before 1.35.0.
  const old = E.checkRun(CONTENT, { ...standing(["dynamo C2 0"]), used: { cut: a } });
  assert.deepEqual(old.used.cut, [{ at: a.at, side: a.side }]);
  assert.match(E.canCut(CONTENT, old), /already/);
  assert.deepEqual(E.checkRun(CONTENT, { ...old, used: { cut: null } }).used.cut, []);
});

test("the paperweight holds one plate while the others go back", () => {
  const plain = standing([]);
  assert.match(E.can(CONTENT, plain, { type: "hold", slot: 0 }), /nothing to hold/);
  let run = standing([], { from: beginning(CONTENT, gain(emptyWorld(), "paperweight", 1)), tools: ["paperweight"], tool: "paperweight" });
  const all = (r) => [...r.tray, ...r.cabinet].sort();
  const name = run.tray[0];
  run = E.apply(CONTENT, run, E.readAction("hold 0"));
  assert.equal(E.goesBack(run, 1), 2, "not the one held");
  assert.equal(E.goesBack(run, 0), 1);
  const before = all(run);
  run = E.apply(CONTENT, run, { type: "change" });
  assert.equal(run.tray[run.held], name);
  assert.deepEqual(all(run), before);
  for (let n = 0; n < 4; n++) {
    const o = E.options(CONTENT, run).find((q) => q.slot !== run.held);
    if (!o) break;
    const out = run.tray[E.goesBack(run, o.slot)];
    const kept = run.cabinet.length;
    run = E.apply(CONTENT, run, { type: "lay", slot: o.slot, at: o.at, turn: o.turn });
    assert.equal(run.tray[run.held], name, "still held");
    assert.ok(run.cabinet.includes(out) || kept < 2, "the other one went back");
    assert.deepEqual(E.checkRun(CONTENT, JSON.parse(JSON.stringify(run))), run);
  }
  for (const held of ["length", "0", -1, 9, 0.5]) assert.equal(E.checkRun(CONTENT, { ...run, held }).held, null, `damaged: ${held}`);
  // Letting go, or laying it, frees the weight.
  assert.equal(E.apply(CONTENT, run, { type: "hold", slot: run.held }).held, null);
  const o = E.options(CONTENT, run).find((q) => q.slot === run.held);
  if (o) assert.equal(E.apply(CONTENT, run, { type: "lay", slot: o.slot, at: o.at, turn: o.turn }).held, null);
});

test("the stamp withdraws two plates, and they are back next time", () => {
  assert.match(E.can(CONTENT, standing([]), { type: "withdraw", slot: 0 }), /nothing to stamp/);
  const from = beginning(CONTENT, gain(emptyWorld(), "stamp", 1));
  let run = E.newExpedition(CONTENT, { seed: "K7M2QX", from });
  const everything = (r) => [...r.tray, ...r.cabinet, ...E.withdrawnOf(r)].sort();
  const before = everything(run);
  assert.equal(run.used.withdrawn, undefined, "a save without it is as it was");
  const [a, b, c] = run.tray;
  const [next] = run.cabinet;
  run = E.apply(CONTENT, run, E.readAction(`withdraw 1 ${b}`));
  assert.deepEqual([run.tray, run.coherence, E.withdrawnOf(run)], [[a, c, next], 20, [b]], "the next comes at once, and it costs nothing");
  run = E.apply(CONTENT, run, { type: "withdraw", slot: 0 });
  assert.match(E.can(CONTENT, run, { type: "withdraw", slot: 0 }), /dry/);
  assert.match(E.can(CONTENT, run, { type: "withdraw", slot: 9 }), /dry/);
  // It never comes round again, however many trays go by.
  for (let i = 0; i < 12; i++) run = E.apply(CONTENT, run, { type: "change" });
  assert.deepEqual(everything(run), before);
  assert.deepEqual(E.checkRun(CONTENT, JSON.parse(JSON.stringify(run))), run);
  assert.deepEqual(E.replay(CONTENT, run, run.log), run);
  // A plate that is nowhere, or there twice, is still damage.
  assert.equal(E.checkRun(CONTENT, { ...run, used: { cut: [] } }), null);
  assert.equal(E.checkRun(CONTENT, { ...run, used: { cut: [], withdrawn: ["ballroom", "lodge"] } }), null);
  assert.equal(everything(E.newExpedition(CONTENT, { seed: "K7M2QX", number: 2, from })).length, before.length);
});

test("withdrawing the last plates of the cabinet leaves a shorter tray, and the plate held stays held", () => {
  const from = { tools: ["paperweight", "stamp"], tool: "paperweight", second: "stamp" };
  const start = E.newExpedition(CONTENT, { seed: "K7M2QX", from });
  let run = E.apply(CONTENT, start, { type: "hold", slot: 2 });
  const kept = run.tray[2];
  run = E.apply(CONTENT, run, { type: "withdraw", slot: 0 });
  assert.equal(run.tray[run.held], kept);
  assert.equal(E.apply(CONTENT, run, { type: "withdraw", slot: run.held }).held, null);
  const bare = E.apply(CONTENT, { ...start, cabinet: [] }, { type: "withdraw", slot: 0 });
  assert.equal(bare.tray.length, 2);
});

test("the card index shows what comes next, and is right", () => {
  const plain = E.newExpedition(CONTENT, { seed: "K7M2QX" });
  assert.deepEqual(E.ahead(CONTENT, plain), []);
  const run = E.newExpedition(CONTENT, { seed: "K7M2QX", from: beginning(CONTENT, gain(emptyWorld(), "index", 1)) });
  const next = E.ahead(CONTENT, run);
  assert.equal(next.length, 3);
  assert.deepEqual(E.apply(CONTENT, run, { type: "change" }).tray, next);
});

test("two tools go along once the second story is told, and not before", () => {
  const found = ["chisel", "paperweight", "stamp"].reduce((w, id) => gain(w, id, 1), emptyWorld());
  const one = carry(CONTENT, found, "stamp");
  assert.deepEqual([one.tool, one.second], ["stamp", undefined], "with one hand, it takes the other's place");
  assert.deepEqual(cleanWorld(CONTENT, { ...one, second: "chisel" }), one, "and a save can't say otherwise");
  const told = { ...found, solved: [{ id: "rest", number: 5 }] };
  const two = carry(CONTENT, told, "stamp");
  assert.deepEqual([two.tool, two.second], ["chisel", "stamp"]);
  const third = carry(CONTENT, two, "paperweight");
  assert.deepEqual([third.tool, third.second], ["stamp", "paperweight"], "the one held longest is left");
  const down = carry(CONTENT, third, "stamp");
  assert.deepEqual([down.tool, down.second], ["paperweight", undefined]);
  for (const w of [one, two, third, down]) assert.deepEqual(cleanWorld(CONTENT, JSON.parse(JSON.stringify(w))), w);
  // Both work, on either ground, and the expedition remembers.
  for (const ground of Object.values(CONTENT.grounds)) {
    const run = E.newExpedition(ground, { seed: "K7M2QX", from: beginning(ground, two) });
    assert.deepEqual([E.cutting(ground, run), E.stampsLeft(ground, run)], [{ cost: 1, cuts: 2 }, 2]);
    assert.deepEqual(E.checkRun(ground, JSON.parse(JSON.stringify(run))), run);
  }
});

test("without the paperweight, trays go as they always did", () => {
  let run = standing([]);
  for (let n = 0; n < 6; n++) {
    const [o] = E.options(CONTENT, run);
    const left = run.tray.filter((_, i) => i !== o.slot);
    const next = E.apply(CONTENT, run, { type: "lay", slot: o.slot, at: o.at, turn: o.turn });
    assert.deepEqual(next.tray.slice(0, left.length - 1), left.slice(1));
    assert.equal(next.held, null);
    run = next;
  }
});
