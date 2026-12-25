// The fourth ground: the oldest sheet, with 1937 over it, and what comes up
// through both. Spoilers: this reads content/truth.js.
import { test } from "node:test";
import assert from "node:assert/strict";
import { EPILOGUE_DOCUMENTS } from "../../app/palimpsest/content/epilogue.js";
import { BELOW, CONTENT, DEEP } from "../../app/palimpsest/content/index.js";
import { FLUE } from "../../app/palimpsest/engine/conditions.js";
import * as E from "../../app/palimpsest/engine/expedition.js";
import { cellName, layout, misfits, reachable, stand } from "../../app/palimpsest/engine/grid.js";
import { facesOf, facing, groundOfRun } from "../../app/palimpsest/engine/grounds.js";
import { fluesIn, pipesIn } from "../../app/palimpsest/engine/history.js";
import * as I from "../../app/palimpsest/engine/ink.js";
import { endOf, writable } from "../../app/palimpsest/engine/puzzles.js";
import { groundsFound } from "../../app/palimpsest/letters.js";
import { cleanNotes } from "../../app/palimpsest/save.js";
import { partOf } from "../../app/palimpsest/ui/scene.js";
import { layWords, roomWords } from "../../app/palimpsest/ui/words.js";
import { answers, arrangements, check } from "../../scripts/palimpsest-checks.mjs";
import { DEEP_CLUES, DEEP_WHERE } from "../../scripts/palimpsest-clues.mjs";

const [OLDER, NEWER] = facesOf(DEEP);
const DOWN = OLDER.truth[OLDER.sheet];
const UP = NEWER.truth[NEWER.sheet];
const BEFORE = ["dynamo", "entry", "rest", "bells", "telephone", "hands", "supper"];
const real = (face, truth) => Object.values(truth).filter((e) => !face.plates[e.plate].lost);
const fresh = (from = null) => E.newExpedition(DEEP, { seed: "K7M2QX", from });
const standing = (down, up, over = {}) => ({ ...fresh(), sheets: { [OLDER.sheet]: [OLDER.start, ...down], [NEWER.sheet]: [NEWER.start, ...up] }, ...over });
const look = (face, run) => E.look(face, E.onSheet(run, face.sheet));
const named = (plan, plate) => plan.rooms.find((r) => r.plate === plate);
const lit = { machines: { fire: "lit" } };

test("the oldest sheet as it stood fits together, and what had no plate comes back by itself", () => {
  const laid = [OLDER.start, ...real(OLDER, DOWN)];
  const whole = I.restore(OLDER, laid);
  assert.deepEqual(whole.map((e) => e.plate).filter((p) => OLDER.plates[p].lost).sort(), ["garden", "garden", "middle"]);
  const plan = layout(OLDER, whole);
  const cells = plan.rooms.flatMap((r) => r.cells.map(String));
  assert.equal(new Set(cells).size, cells.length);
  assert.deepEqual(plan.rooms.filter((r) => !reachable(plan).has(r)).map((r) => r.plate), ["garden", "garden"], "no door leads out to either");
  // One door was left open on the grass, on purpose.
  const odd = laid.slice(1).flatMap((entry) => misfits(OLDER, layout(OLDER, whole.filter((r) => r !== entry)), stand(OLDER, entry)).map((m) => `${entry.plate} ${cellName(m.at)}${m.side}`));
  assert.deepEqual(odd, ["passage C6N"]);
  // Without one of the rooms beside it, it stays away.
  for (const gone of laid.slice(1)) {
    const some = I.restore(OLDER, laid.filter((e) => e !== gone));
    if (["hearth", "instruments", "crossing"].includes(gone.plate)) assert.ok(!some.some((e) => e.plate === "middle"), gone.plate);
  }
});

test("a chimney warms what stands over it, on any older sheet, and only while the fire is lit", () => {
  const hearth = DOWN["early-hearth"];
  assert.deepEqual(fluesIn(OLDER, [OLDER.start, hearth], () => true).map((f) => [cellName(f.at), f.lit]), [["A3", true]]);
  const over = (run) => { const plan = look(NEWER, run); return plan.now.warm.get(named(plan, "library")); };
  assert.equal(over(standing([hearth], [UP["old-library"]], lit)), FLUE);
  assert.equal(over(standing([hearth], [UP["old-library"]])), undefined, "the fire is out");
  assert.equal(over(standing([], [UP["old-library"]], lit)), undefined, "there is no hearth");
  // Turned, its chimney goes up somewhere else.
  assert.equal(over(standing([{ ...hearth, turn: 2 }], [UP["old-library"]], lit)), undefined);
  // It warms the one room, not the rooms beside it.
  const plan = look(NEWER, standing([hearth], [UP["old-library"], UP["old-crossing-west"], UP["old-kitchen"]], lit));
  assert.deepEqual([...plan.now.warm].filter(([, from]) => from === FLUE).map(([r]) => r.plate), ["library"]);
  // On its own sheet it warms its neighbours, as a furnace does; and the rest are cold.
  const down = look(OLDER, standing([hearth, DOWN["early-field"], DOWN["early-crossing"], DOWN["early-shed"]], [], lit));
  assert.ok(down.now.warm.has(named(down, "hearth")) && down.now.warm.has(named(down, "field")) && !down.now.cold.has(named(down, "field")));
  assert.ok(down.now.cold.has(named(down, "cartshed")));
  // There were no pipes in 1924.
  assert.deepEqual(pipesIn(OLDER, [OLDER.start, ...real(OLDER, DOWN)]), []);
});

test("the plan says what a chimney does, before the lay and after", () => {
  const run = E.onSheet(standing([DOWN["early-hearth"]], [UP["old-crossing-middle"], UP["old-crossing-west"]], { ...lit, coherence: 9 }), NEWER.sheet);
  const ready = { ...run, tray: ["library", "study", "passage"] };
  const at = E.options(NEWER, ready).find((o) => o.plate === "library" && cellName(o.at) === "A2" && o.turn === UP["old-library"].turn);
  assert.match(layWords(NEWER, ready, at, null).notes.join(" "), /chimney/i);
  const after = look(NEWER, standing([DOWN["early-hearth"]], [UP["old-library"]], lit));
  assert.match(roomWords(NEWER, standing([DOWN["early-hearth"]], [UP["old-library"]], lit), named(after, "library")), /chimney/i);
});

test("the fourth ground opens with the third story's end, and not before", () => {
  const world = (...ids) => ({ ...I.emptyWorld(), solved: ids.map((id) => ({ id, number: 1 })) });
  const notes = cleanNotes(CONTENT, null);
  assert.ok(!groundsFound(CONTENT, notes, world("entry", "rest")).includes(DEEP));
  assert.ok(groundsFound(CONTENT, notes, world("entry", "rest", "supper")).includes(DEEP));
});

test("its puzzles, papers and clues hold together, and each has one answer", () => {
  assert.deepEqual(check(DEEP, DEEP_CLUES, DEEP_WHERE), []);
  for (const id of ["pegs", "first"]) assert.deepEqual(answers(DEEP.puzzles[id], DEEP_CLUES[id], DEEP).map((a) => a.join(" ")), [endOf(DEEP.puzzles[id])], id);
  assert.equal(arrangements(OLDER, DEEP_WHERE).length, 1);
  // And the third ground still does, with what this one adds to it.
  assert.ok(BELOW.puzzles.pass.ground === "deep" && DEEP.puzzles.supper.ground === "below");
});

test("the fourth story can be played through from its letter to its end", () => {
  const known = new Set([...CONTENT.papers, ...CONTENT.grounds.annexe.papers, ...BELOW.papers]);
  const attested = new Set();
  let ground = DEEP;
  let run = { ...standing(real(OLDER, DOWN), real(NEWER, UP)), from: fresh({ solved: BEFORE }).from };
  const lasting = () => ({ known, attested });
  const now = (plate, part) => partOf(facing(ground, run), run, part, lasting());
  const read = () => {
    for (let i = 0; i < 2; i++) {
      const face = facing(ground, run);
      for (const { plate } of I.restore(face, E.sheetOf(face, run))) for (const part of Object.values(face.scenes[plate]?.parts || {})) { const p = now(plate, part); if (!p.gone) for (const id of [p.document, p.reads].filter(Boolean)) known.add(id); }
      run = E.turned(run);
    }
  };
  const said = [];
  const act = (line) => { const done = E.outcome(facing(ground, run), run, E.readAction(line), lasting()); ({ run } = done); said.push(done.say); for (const g of done.grants) if (g.type === "evidence") known.add(g.id); return done.say; };
  const no = (line) => E.can(facing(ground, run), run, E.readAction(line));
  const part = (plate, key) => now(plate, facing(ground, run).scenes[plate].parts[key]);
  // The room with no plate, once everything beside it is down.
  run = { ...run, sheets: { ...run.sheets, [OLDER.sheet]: I.restore(OLDER, run.sheets[OLDER.sheet]) } };
  read();
  assert.ok(known.has("deep-letter") && known.has("middle-note") && !known.has("field-2") && !known.has("first-copy"));
  for (const id of I.trueRooms(OLDER, run.sheets[OLDER.sheet]).values()) attested.add(id);
  assert.ok(attested.has("early-middle"));
  assert.equal(part("vestibule", "form").gone, true, "he doesn't ask yet");

  // The pegs.
  const { answer, begin } = DEEP.puzzles.pegs.order;
  const list = [...begin];
  answer.forEach((want, i) => { const k = list.indexOf(want); if (k !== i) { act(`use pegs swap ${i} ${k}`); [list[i], list[k]] = [list[k], list[i]]; } });
  assert.ok(known.has("field-2"));
  // The clock: any other hour stops again.
  act("use clock set six");
  assert.ok(!part("clockroom", "clock").take);
  act("use clock set ten-to-eight");
  assert.equal(part("clockroom", "clock").take, "trunkkey");
  act("take trunkkey");
  act("use trunk with trunkkey");
  assert.ok(known.has("ticket") && !run.pockets.includes("trunkkey"));
  assert.ok(!part("clockroom", "clock").take);
  // The sheet, into the cold, and up.
  act("take first");
  act("use stow with first");
  assert.ok(E.so(OLDER, run, { solved: "stow" }) && !run.pockets.includes("first"), said.at(-1));
  assert.ok(!part("drafting", "sheet").take, "there is one of it");
  act("turn");
  assert.match(act("use pages turn page"), /damp/, "nobody has lit the fire");
  assert.equal(partOf(NEWER, run, NEWER.hollow, lasting()).take, "first");
  act("take first");
  act("use pass with first");
  assert.ok(!run.pockets.includes("first"));
  // The fire, in the order on its card.
  act("turn");
  for (const on of ["paper", "damper", "paper", "sticks", "match"]) act(`use fire ${on}`);
  assert.ok(E.so(OLDER, run, { solved: "fire" }), said.at(-1));
  act("turn");
  act("use pages turn page");
  assert.ok(known.has("first-copy"), said.at(-1));

  // And on the third ground, under the lamp.
  const deep = run;
  const done = [...BEFORE, "steam", "leave", "enlarge", "fire", "pegs", "clock", "trunk", "stow", "pass", "pages"];
  const [low, high] = facesOf(BELOW);
  ground = BELOW;
  const base = E.newExpedition(BELOW, { seed: "K7M2QX", from: { solved: done } });
  run = E.onSheet({ ...base, sheets: { [low.sheet]: [low.start, ...Object.values(low.truth[low.sheet])], [high.sheet]: [high.start, ...real(high, high.truth[high.sheet])] } }, high.sheet);
  assert.equal(partOf(high, run, high.hollow, lasting()).take, "first");
  act("take first");
  assert.equal(part("laboratory", "benchlamp").accepts, "reveal");
  act("use reveal with first");
  assert.ok(known.has("first-seen"), said.at(-1));
  assert.ok(!partOf(high, run, high.hollow, lasting()).take);

  // Now he asks, and each thing he asks can be answered.
  ground = DEEP;
  run = E.onSheet(deep, OLDER.sheet);
  read();
  assert.equal(part("vestibule", "form").gone, false);
  for (const blank of DEEP.puzzles.first.form.blanks) assert.deepEqual(writable(DEEP, blank, known), Object.keys(blank.choices), blank.id);
  assert.equal(no("use first send lorne door passage"), null);
  act("use first send lorne door passage");
  read();
  assert.deepEqual([...known].sort(), Object.keys(CONTENT.documents).filter((id) => !CONTENT.grounds.fair.papers.includes(id) && !EPILOGUE_DOCUMENTS[id]).sort(), "every paper but those on the last sheet has been read");
});

test("nothing carried between the sheets can be lost", () => {
  // Left half way at any point, the sheet is where the next expedition can get
  // it: pockets are emptied, and what was handed on stays handed on.
  const at = (solved, face, plate, key) => {
    const run = E.newExpedition(DEEP, { seed: "K7M2QX", from: { solved } });
    return partOf(face, E.onSheet(run, face.sheet), key ? face.scenes[plate].parts[key] : face.hollow, { known: new Set(), attested: new Set() }).take || null;
  };
  assert.equal(at([], OLDER, "drafting", "sheet"), "first");
  assert.equal(at(["stow"], OLDER, "drafting", "sheet"), null);
  assert.equal(at(["stow"], NEWER), "first");
  assert.equal(at(["stow", "pass"], NEWER), null);
  assert.equal(at(["clock"], OLDER, "clockroom", "clock"), "trunkkey");
  assert.equal(at(["clock", "trunk"], OLDER, "clockroom", "clock"), null);
  const [, high] = facesOf(BELOW);
  const up = (solved) => partOf(high, E.onSheet(E.newExpedition(BELOW, { seed: "K7M2QX", from: { solved } }), high.sheet), high.hollow, { known: new Set(), attested: new Set() }).take || null;
  assert.equal(up(["steam", "pass"]), "first");
  assert.equal(up(["steam", "pass", "reveal"]), null);
  // The third ground's own hollow gives up its envelope first, and then this.
  assert.equal(up(["pass"]), "envelope");
});

test("an expedition there is saved, read back and replayed", () => {
  let run = fresh({ solved: BEFORE });
  for (let i = 0; i < 12; i++) {
    const face = facing(DEEP, run);
    const list = E.options(face, run);
    if (list.length) { const o = list[(i * 5) % list.length]; run = E.apply(face, run, { type: "lay", slot: o.slot, at: o.at, turn: o.turn }); }
    run = E.apply(facing(DEEP, run), run, { type: "turn" });
  }
  assert.ok(run.sheets[OLDER.sheet].length > 1 && run.sheets[NEWER.sheet].length > 2);
  assert.deepEqual(E.checkRun(DEEP, JSON.parse(JSON.stringify(run))), run);
  assert.deepEqual(E.replay(DEEP, run, run.log), run);
  assert.equal(groundOfRun(CONTENT, run), DEEP);
});
