// The third ground: two sheets, one under the other, and what comes up from the
// older. Spoilers: this reads content/truth.js.
import { test } from "node:test";
import assert from "node:assert/strict";
import { EPILOGUE_DOCUMENTS } from "../../app/palimpsest/content/epilogue.js";
import { BELOW, CONTENT } from "../../app/palimpsest/content/index.js";
import { conditions, works } from "../../app/palimpsest/engine/conditions.js";
import * as E from "../../app/palimpsest/engine/expedition.js";
import { cellName, layout, misfits, reachable, stand } from "../../app/palimpsest/engine/grid.js";
import { facesOf, facing, groundOfRun } from "../../app/palimpsest/engine/grounds.js";
import { hollowSides, hollowsIn, pipesIn } from "../../app/palimpsest/engine/history.js";
import * as I from "../../app/palimpsest/engine/ink.js";
import { endOf, writable } from "../../app/palimpsest/engine/puzzles.js";
import { groundsFound } from "../../app/palimpsest/letters.js";
import { partOf } from "../../app/palimpsest/ui/scene.js";
import { roomWords } from "../../app/palimpsest/ui/words.js";
import { build, carried, playMany, ready } from "../../scripts/palimpsest-bots-two.mjs";
import { answers, arrangements, check } from "../../scripts/palimpsest-checks.mjs";
import { BELOW_CLUES, BELOW_WHERE } from "../../scripts/palimpsest-clues.mjs";

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) };
const S = await import("../../app/palimpsest/save.js");

const [OLDER, NEWER] = facesOf(BELOW);
const DOWN = OLDER.truth[OLDER.sheet];
const UP = NEWER.truth[NEWER.sheet];
const fresh = (from = null, seed = "K7M2QX") => E.newExpedition(BELOW, { seed, from });
// An expedition with these rooms on its two sheets, whatever the cabinet had.
const standing = (down, up, over = {}) => ({ ...fresh(), sheets: { [OLDER.sheet]: [OLDER.start, ...down], [NEWER.sheet]: [NEWER.start, ...up] }, machines: { dynamo: "running" }, ...over });
const up = (run) => E.look(NEWER, E.onSheet(run, NEWER.sheet));
const down = (run) => E.look(OLDER, E.onSheet(run, OLDER.sheet));
const named = (plan, plate) => plan.rooms.find((r) => r.plate === plate);
const everything = (over) => standing(Object.values(DOWN), Object.entries(UP).filter(([, e]) => !NEWER.plates[e.plate].lost).map(([, e]) => e), over);
// Some of a run lays, of either sheet, without choosing them well.
function wander(n, steps = 14) {
  let run = fresh(null, `${"23456789AB"[n % 10]}K7M2Q`);
  for (let i = 0; i < steps; i++) {
    const face = facing(BELOW, run);
    const list = E.options(face, run);
    if (list.length) { const o = list[(i * 7 + n * 3) % list.length]; run = E.apply(face, run, { type: "lay", slot: o.slot, at: o.at, turn: o.turn }); }
    run = E.apply(facing(BELOW, run), run, { type: "turn" });
  }
  return run;
}

test("the older sheet as it stood fits together, and every room is reached", () => {
  const rooms = [OLDER.start, ...Object.values(DOWN)];
  const plan = layout(OLDER, rooms);
  const cells = plan.rooms.flatMap((r) => r.cells.map(String));
  assert.equal(new Set(cells).size, cells.length);
  assert.equal(reachable(plan).size, plan.rooms.length);
  for (const entry of rooms) assert.deepEqual(misfits(OLDER, layout(OLDER, rooms.filter((r) => r !== entry)), stand(OLDER, entry)), [], entry.plate);
});

test("nothing done above changes anything below", () => {
  for (let n = 0; n < 12; n++) {
    const run = wander(n);
    const bare = { ...run, sheets: { ...run.sheets, [NEWER.sheet]: [NEWER.start] } };
    const seen = (r) => { const p = down(r); return JSON.stringify([p.rooms.map((q) => q.plate + q.at), p.doorways, ...Object.entries(p.now).map(([k, v]) => [k, [...v.keys()].map((q) => q.plate + q.at)])]); };
    assert.equal(seen(run), seen(bare), run.seed);
    const under = (r) => E.options(OLDER, E.onSheet(r, OLDER.sheet)).map((o) => [o.slot, o.at, o.turn, o.cost]);
    assert.deepEqual(under(run), under(bare), run.seed);
  }
  // Nor can it: the older sheet's content has no way to the newer.
  assert.equal(OLDER.beneath, undefined);
  assert.equal(NEWER.beneath, OLDER);
  assert.ok(!JSON.stringify(OLDER.scenes).includes('"hides"'));
  // A laid room above leaves the hand below as it was, and shares its costs.
  const run = E.onSheet(fresh(), NEWER.sheet);
  const o = E.options(NEWER, run)[0];
  const after = E.apply(NEWER, run, { type: "lay", slot: o.slot, at: o.at, turn: o.turn });
  assert.deepEqual(after.other, run.other);
  assert.equal(E.turned(after).coherence, after.coherence);
});

test("old pipes join the rooms that stand over one run, and only those", () => {
  const runs = pipesIn(OLDER, [OLDER.start, ...Object.values(DOWN)]);
  assert.deepEqual(runs.map((r) => [...r].map((c) => cellName(c.split(",").map(Number))).sort().join()), ["B2,C2,D2,E2,E3,E4,E5"]);
  // Two Crossings that don't touch are two runs.
  assert.equal(pipesIn(OLDER, [OLDER.start, { plate: "crossing", at: [1, 1], turn: 0 }, { plate: "crossing", at: [3, 1], turn: 0 }]).length, 2);
  const works_ = (run) => { const p = up(run); const lab = named(p, "laboratory"); return [p.now.powered.has(lab), p.now.steady.has(lab)]; };
  const above = ["passage-south", "furnace", "dynamo", "refectory", "laboratory"].map((id) => UP[id]);
  const pipes = ["old-crossing-west", "old-crossing-middle", "old-crossing-east", "old-passage-south", "old-passage-north"].map((id) => DOWN[id]);
  assert.deepEqual(works_(standing(pipes, above)), [true, true]);
  // Any one of them gone, and nothing comes through.
  // (But the west one: a Passage takes the dynamo's power through the wall, and
  // stands over the next. How a room came by it makes no difference to a pipe.)
  assert.deepEqual(works_(standing(pipes.slice(1), above)), [true, true]);
  assert.deepEqual(works_(standing(pipes.slice(1), above.filter((e) => e !== UP["passage-south"]))), [false, true]);
  for (const gone of pipes.slice(1)) assert.deepEqual(works_(standing(pipes.filter((p) => p !== gone), above)), [false, true], cellName(gone.at));
  // The Passages of the newer sheet carry nothing, there.
  const run = standing([], above);
  assert.ok(!up(run).now.powered.has(named(up(run), "passage")) || misfits(NEWER, up(run), named(up(run), "passage")));
  assert.deepEqual(NEWER.carries, []);
  // And the first ground still does as it did.
  const old = layout(CONTENT, [CONTENT.start, ...Object.values(CONTENT.truth[CONTENT.sheet])]);
  assert.ok(conditions(CONTENT, old).powered.has(named(old, "laboratory")));
});

test("a running dynamo shakes the rooms it shares a wall with, and no others", () => {
  const p = up(standing([], [UP.furnace, UP.dynamo, UP.lodge, UP["passage-south"], UP.refectory]));
  const shaken = [...p.now.shaken.keys()].map((r) => r.plate).sort();
  assert.deepEqual(shaken, ["dynamo", "furnace", "lodge", "passage"]);
  const still = up(standing([], [UP.furnace, UP.dynamo, UP.lodge], { machines: {} }));
  assert.equal(still.now.shaken.size, 0);
});

test("a hollow opens from either side of its wall, wherever the room it belonged to stands", () => {
  const places = (entry) => hollowsIn(OLDER, [OLDER.start, entry]);
  const [hollow] = places(DOWN["old-study"]);
  assert.equal(`${cellName(hollow.at)}${hollow.side}`, "D5W");
  const lab = stand(NEWER, UP.laboratory);
  assert.deepEqual(hollowSides([hollow], lab), ["W"]);
  assert.deepEqual(hollowSides([hollow], stand(NEWER, { plate: "crossing", at: [2, 4], turn: 0 })), []); // it has a door there
  assert.deepEqual(hollowSides([hollow], stand(OLDER, DOWN["old-boardroom"])), ["E"]);
  assert.deepEqual(hollowSides([hollow], stand(OLDER, DOWN["old-study"])), [], "not from the cupboard's own room: that has the cupboard");
  assert.deepEqual(hollowSides([hollow], stand(NEWER, UP.lodge)), []);
  // Turned, it goes with the room.
  for (let turn = 0; turn < 4; turn++) {
    const [h] = places({ plate: "study", at: [1, 2], turn });
    const room = stand(OLDER, { plate: "study", at: [1, 2], turn });
    assert.ok(room.cells.some((c) => String(c) === String(h.at)) && !room.doors.some((d) => d.side === h.side && String(d.at) === String(h.at)));
  }
});

test("the sheets have a tray, a cabinet and pockets each, and turning costs nothing", () => {
  const run = fresh();
  assert.equal(run.on, OLDER.sheet);
  const there = E.apply(OLDER, run, { type: "turn" });
  assert.equal(there.on, NEWER.sheet);
  assert.deepEqual([there.coherence, there.slips, there.sheets], [run.coherence, run.slips, run.sheets]);
  assert.deepEqual({ ...E.apply(NEWER, there, { type: "turn" }), log: [] }, run);
  assert.ok(run.tray.concat(run.cabinet).every((id) => OLDER.plates[id]) && there.tray.concat(there.cabinet).every((id) => NEWER.plates[id]));
  assert.equal(E.can(CONTENT, E.newExpedition(CONTENT, { seed: "K7M2QX" }), { type: "turn" }), "There is only the one sheet.");
  // It isn't over while either sheet has a move.
  const spent = { ...run, coherence: 0, slips: 0 };
  assert.ok(E.finished(BELOW, spent));
  assert.ok(!E.finished(BELOW, run));
  const one = everything({ coherence: 3, slips: 0, on: NEWER.sheet, tray: [], cabinet: [], other: { ...run.other, on: OLDER.sheet, tray: ["crossing"], cabinet: [] } });
  assert.equal(E.finished(BELOW, { ...one, sheets: { ...one.sheets, [OLDER.sheet]: [OLDER.start] } }), false);
});

test("an expedition on two sheets is saved, read back and replayed", () => {
  for (let n = 0; n < 10; n++) {
    const run = wander(n);
    assert.ok(run.sheets[OLDER.sheet].length > 1 && run.sheets[NEWER.sheet].length > 1);
    assert.deepEqual(E.checkRun(BELOW, JSON.parse(JSON.stringify(run))), run);
    assert.deepEqual(E.replay(BELOW, run, run.log), run);
    assert.equal(groundOfRun(CONTENT, run), BELOW);
    store.clear();
    S.saveRun(run, true, 1);
    const back = S.loadRun(CONTENT);
    assert.deepEqual([back.run, back.open], [run, true]);
    // The same plan either way up, with both sheets in it.
    const plan = S.planOf(BELOW, run);
    assert.deepEqual(S.planOf(BELOW, E.turned(run)), plan);
    assert.deepEqual([plan.ground, plan.sheet, plan.over.sheet], ["below", run.sheets[OLDER.sheet], run.sheets[NEWER.sheet]]);
    assert.deepEqual(S.cleanNotes(CONTENT, { plans: [plan] }).plans, [plan]);
  }
  const run = wander(3);
  for (const broken of [{ on: "1950" }, { on: run.other.on }, { other: null }, { other: { ...run.other, tray: ["kettle"] } }, { other: { ...run.other, cabinet: [] } }, { sheets: { [run.on]: run.sheets[run.on] } }]) assert.equal(E.checkRun(BELOW, { ...run, ...broken }), null, JSON.stringify(broken).slice(0, 60));
  // One that can't go on closes, and its plan is kept with what could be drawn.
  store.clear();
  S.saveRun({ ...run, other: { ...run.other, cabinet: [] } });
  assert.equal(S.loadRun(CONTENT).closed, run.number);
  assert.deepEqual(S.loadNotes(CONTENT).plans.map((p) => [p.ground, p.over.sheet.length]), [["below", run.sheets[NEWER.sheet].length]]);
});

test("what is known of either sheet lasts, and the newer shares its ink with the first ground", () => {
  store.clear();
  const run = standing([DOWN["old-kitchen"]], [UP.lodge], { number: 4 });
  assert.ok(S.keepInk(BELOW, run));
  assert.deepEqual(S.loadWorld(CONTENT).attested.map((a) => a.id).sort(), ["lodge", "old-kitchen"]);
  const world = { ...I.emptyWorld(), attested: ["old-kitchen", "old-study", "lodge", "furnace"].map((id) => ({ id, number: 1 })), pins: ["old-study", "furnace"], solved: ["entry", "rest"].map((id) => ({ id, number: 1 })) };
  const from = I.beginning(BELOW, world);
  const next = fresh(from);
  assert.deepEqual(next.sheets[OLDER.sheet].map((r) => r.plate), ["vestibule", "study"]);
  assert.deepEqual(next.sheets[NEWER.sheet].map((r) => r.plate), ["vestibule", "furnace", "twelfth"]);
  assert.equal(next.coherence, BELOW.rules.coherence + 2, "the Old Kitchen's gift");
  assert.equal(next.slips, BELOW.rules.slips + 1, "the Lodge's");
  assert.deepEqual(E.checkRun(BELOW, JSON.parse(JSON.stringify(next))), next);
});

test("the third ground opens with the second story's end, and not before", () => {
  const world = (...ids) => ({ ...I.emptyWorld(), solved: ids.map((id) => ({ id, number: 1 })) });
  const notes = S.cleanNotes(CONTENT, null);
  assert.ok(!groundsFound(CONTENT, notes, world("entry")).includes(BELOW));
  assert.ok(groundsFound(CONTENT, notes, world("entry", "rest")).includes(BELOW));
});

test("its puzzles, papers and clues hold together, and each has one answer", () => {
  assert.deepEqual(check(BELOW, BELOW_CLUES, BELOW_WHERE), []);
  for (const id of ["bells", "supper"]) assert.deepEqual(answers(BELOW.puzzles[id], BELOW_CLUES[id], BELOW).map((a) => a.join(" ")), [endOf(BELOW.puzzles[id])], id);
  // The clue to each bell and to each place is needed, or says the same as another.
  assert.ok(arrangements(BELOW, { ...BELOW_WHERE, clues: BELOW_WHERE.clues.filter((c) => !c.text.startsWith("The only way into")) }).length > 1);
});

test("the check sees what is wrong with a ground of two sheets", () => {
  // The same content with a puzzle changed, on both sheets.
  const changed = (id, change) => {
    const puzzles = { ...BELOW.puzzles, [id]: change(BELOW.puzzles[id]) };
    const older = { ...OLDER, puzzles };
    return { ...BELOW, puzzles, faces: { [OLDER.sheet]: older, [NEWER.sheet]: { ...NEWER, puzzles, beneath: older } } };
  };
  const wrong = (content) => check(content, BELOW_CLUES).join("\n");
  assert.match(wrong(changed("steam", (p) => ({ ...p, steps: p.steps.map((s) => (s.when ? { ...s, when: { wet: "refectory" } } : s)) }))), /steam: the rooms it needs can't stand together/);
  assert.match(wrong(changed("telephone", (p) => ({ ...p, steps: p.steps.map(({ give, ...s }) => s) }))), /call: this document can't be found/);
  assert.match(wrong(changed("hands", (p) => ({ ...p, room: "attic" }))), /there is no "attic" in plates/);
});

// One long expedition, with everything standing as it did: the check above
// shows that no single puzzle needs more than there is.
test("the third story can be played through from its letter to its end", () => {
  const before = { solved: ["dynamo", "keys", "seats", "lamp", "study", "develop", "mount", "entry", "rest"] };
  const known = new Set([...CONTENT.papers, ...CONTENT.grounds.annexe.papers]);
  let run = { ...everything(), from: { ...fresh(before).from } };
  const now = (plate, part) => partOf(facing(BELOW, run), run, part, { known, attested: new Set() });
  const read = () => {
    for (let i = 0; i < 2; i++) {
      const face = facing(BELOW, run);
      for (const { plate } of E.sheetOf(face, run)) for (const part of Object.values(face.scenes[plate]?.parts || {})) { const p = now(plate, part); if (!p.gone) for (const id of [p.document, p.reads].filter(Boolean)) known.add(id); }
      run = E.turned(run);
    }
  };
  const say = [];
  const act = (line) => { const done = E.outcome(facing(BELOW, run), run, E.readAction(line), { known }); ({ run } = done); say.push(done.say); for (const g of done.grants) if (g.type === "evidence") known.add(g.id); };
  const part = (plate, key) => now(plate, facing(BELOW, run).scenes[plate].parts[key]);
  read();
  assert.ok(known.has("below-letter") && known.has("minutes") && !known.has("plate-label") && !known.has("call"));
  assert.equal(part("vestibule", "form").gone, true);
  // The bells, and what comes up in the hoist.
  assert.ok(!part("kitchen", "hoist").take);
  const { answer, begin } = BELOW.puzzles.bells.order;
  const list = [...begin];
  answer.forEach((want, i) => { const k = list.indexOf(want); if (k !== i) { act(`use bells swap ${i} ${k}`); [list[i], list[k]] = [list[k], list[i]]; } });
  assert.equal(part("kitchen", "hoist").take, "plate");
  act("take plate");
  assert.ok(!part("kitchen", "hoist").take, "there is one of it");
  for (const line of ["use telephone ring study", "use telephone ring tracing", "use hands hand fenn", "use hands hand wray"]) act(line);
  // It doesn't go up by itself.
  act("turn");
  assert.ok(!run.pockets.includes("plate"));
  assert.match(E.can(NEWER, run, { type: "use", puzzle: "enlarge", on: "with plate" }), /don't have/);
  const hollow = () => partOf(NEWER, run, NEWER.hollow, { known, attested: new Set() });
  assert.equal(hollow().take, "envelope");
  act("take envelope");
  assert.ok(!hollow().take);
  act("turn");
  act("use leave with plate");
  assert.ok(!run.pockets.includes("plate"));
  act("turn");
  assert.equal(hollow().take, "plate");
  act("take plate");
  act("use enlarge with plate");
  act("use steam with envelope");
  assert.ok(!run.pockets.includes("envelope"), say.join("\n"));
  for (const id of ["photo-supper", "sarr-letter", "call", "same-hand"]) assert.ok(known.has(id), `${id}\n${say.join("\n")}`);
  act("turn");
  read();
  assert.equal(part("vestibule", "form").gone, false);
  for (const blank of BELOW.puzzles.supper.form.blanks) assert.deepEqual(writable(BELOW, blank, known), Object.keys(blank.choices), `${blank.id}: everything can be written by now`);
  act(`use supper send ${BELOW.puzzles.supper.form.answer.join(" ")}`);
  read();
  const later = new Set([...CONTENT.grounds.deep.papers, ...CONTENT.grounds.fair.papers]);
  assert.deepEqual([...known].sort(), Object.keys(CONTENT.documents).filter((id) => !later.has(id) && !EPILOGUE_DOCUMENTS[id]).sort(), "every paper on every ground so far has been read");
  // Afterwards the room they are in stands at every start.
  const next = fresh({ solved: [...before.solved, "supper"] });
  assert.deepEqual(next.sheets[OLDER.sheet].map((r) => r.plate), ["vestibule", "boardroom"]);
  assert.deepEqual(E.checkRun(BELOW, JSON.parse(JSON.stringify(next))), next);
  // Pinned as well, it stands once.
  const both = fresh({ solved: [...before.solved, "supper"], pins: ["old-boardroom"], attested: ["old-boardroom"] });
  assert.deepEqual(both.sheets[OLDER.sheet].map((r) => r.plate), ["vestibule", "boardroom"]);
  assert.ok(!both.tray.concat(both.cabinet).includes("boardroom"));
});

test("a dynamo next door is too much for the enlarger", () => {
  // The Laboratory against the Dynamo Room: powered, and shaken.
  const beside = standing([], [UP.furnace, UP.dynamo, { plate: "laboratory", at: [2, 1], turn: 0 }], { pockets: ["plate"], on: NEWER.sheet, other: { ...fresh() , on: OLDER.sheet } });
  const { now } = E.look(NEWER, beside);
  const lab = named(E.look(NEWER, beside), "laboratory");
  assert.ok(now.powered.has(lab) && !now.steady.has(lab) && works(NEWER, now, lab));
  assert.ok(!E.so(NEWER, beside, { steady: "laboratory" }) && E.so(NEWER, beside, { powered: "laboratory" }));
  assert.match(roomWords(NEWER, beside, lab).join?.(" ") ?? JSON.stringify(roomWords(NEWER, beside, lab)), /shak/i);
});

// A quick version of npm run balance:palimpsest (docs/palimpsest/BALANCE.md).
test("two sheets are needed, and knowing them pays", () => {
  const from = { gifts: ["lodge", "refectory"], solved: ["entry", "rest", "dynamo", "bells"] };
  const some = playMany(BELOW, 24, { from });
  assert.ok(some.won > 0.1 && some.won < 0.75, `guessing ${some.won}`);
  assert.equal(some.needed, 1, "never without what is underneath");
  const rate = (goal, start) => Array.from({ length: 40 }, (_, i) => build(BELOW, i + 1, goal, start)).filter((r) => r.won && (goal === "ready" ? ready : carried)(BELOW, r.run)).length / 40;
  assert.ok(rate("ready", from) >= 0.8);
  assert.ok(rate("carried", { ...from, pins: ["old-study", "old-passage-north"] }) >= 0.75, "the longest errand can be done with two rooms pinned");
});
