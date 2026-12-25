// The second ground: its plan, water and air, and what the saves keep of it.
// Spoilers: this reads content/truth.js.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ANNEXE, CONTENT } from "../../app/palimpsest/content/index.js";
import { conditions, works } from "../../app/palimpsest/engine/conditions.js";
import * as E from "../../app/palimpsest/engine/expedition.js";
import { beyond, cellName, layout, misfits, reachable } from "../../app/palimpsest/engine/grid.js";
import { groundOfRun, groundsOf } from "../../app/palimpsest/engine/grounds.js";
import * as I from "../../app/palimpsest/engine/ink.js";
import { endOf, writable } from "../../app/palimpsest/engine/puzzles.js";
import { groundsFound, noticeOf } from "../../app/palimpsest/letters.js";
import { partOf } from "../../app/palimpsest/ui/scene.js";
import { build } from "../../scripts/palimpsest-bots.mjs";
import { answers, arrangements, check } from "../../scripts/palimpsest-checks.mjs";
import { ANNEXE_CLUES, ANNEXE_WHERE } from "../../scripts/palimpsest-clues.mjs";

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) };
const S = await import("../../app/palimpsest/save.js");
const T = await import("../../app/palimpsest/trestle.js");

const TRUTH = ANNEXE.truth[ANNEXE.sheet];
const running = (plate) => plate !== "nothing";
const plan = (...ids) => layout(ANNEXE, [ANNEXE.start, ...ids.map((id) => TRUTH[id])]);
const kinds = (ids, run = running) => { const p = plan(...ids); return { p, now: conditions(ANNEXE, p, run), of: (plate) => p.rooms.find((r) => r.plate === plate) }; };
const fresh = (over = {}) => ({ ...E.newExpedition(ANNEXE, { seed: "K7M2QX" }), ...over });

test("the second ground is full: no overlap, no misfit, every room reached and working", () => {
  const { p, now } = kinds(Object.keys(TRUTH));
  const cells = p.rooms.flatMap((r) => r.cells.map(String));
  assert.equal(new Set(cells).size, 30);
  assert.equal(cells.length, 30);
  assert.equal(reachable(p).size, p.rooms.length);
  p.rooms.forEach((room, i) => {
    assert.deepEqual(misfits(ANNEXE, layout(ANNEXE, p.rooms.filter((_, k) => k !== i)), room), [], room.plate);
    assert.ok(works(ANNEXE, now, room), room.plate);
    for (const w of room.windows) assert.equal(p.on(beyond(w.at, w.side)), null, `${room.plate}: its window sees out`);
  });
});

test("grounds share nothing by name but Passages, Crossings and papers", () => {
  const [a, b] = [CONTENT, ANNEXE];
  const both = (x, y) => Object.keys(x).filter((k) => Object.hasOwn(y, k));
  assert.deepEqual(both(a.plates, b.plates), ["passage", "crossing"]);
  assert.deepEqual(both(a.truth[a.sheet], b.truth[b.sheet]), []);
  assert.deepEqual(both(a.puzzles, b.puzzles), []);
  assert.notEqual(a.sheet, b.sheet);
  // By name: the whole of one would take a lot of printing.
  assert.deepEqual(groundsOf(a).map((g) => g.id), ["institute", "annexe", "below", "deep", "fair"]);
  assert.equal(new Set([...Object.values(a.plates), ...Object.values(b.plates)].map((p) => p.number)).size, 24);
});

test("water goes through walls, and only once the pump runs", () => {
  const ids = ["crossing-gate", "pump", "glasshouse"];
  const on = kinds(ids);
  assert.ok(on.now.wet.has(on.of("glasshouse")) && works(ANNEXE, on.now, on.of("glasshouse")));
  assert.equal(on.now.wet.get(on.of("glasshouse")), on.of("pump"));
  const off = kinds(ids, () => false);
  assert.equal(off.now.wet.size, 0);
  assert.ok(off.now.idle.has(off.of("pump")));
  assert.ok(!works(ANNEXE, off.now, off.of("glasshouse")));
});

test("air goes by doors that meet, not through walls", () => {
  // The Fan Room shares a wall with the Infirmary, and a door with the Loft.
  const { now, of } = kinds(["crossing-gate", "crossing-middle", "size", "fan", "loft", "infirmary"]);
  assert.ok(now.aired.has(of("loft")));
  assert.ok(now.still.has(of("infirmary")));
  assert.ok(works(ANNEXE, now, of("loft")), "aired and dry");
  // A room that is given water as well is no good for drying.
  const wet = { ...now, dry: new Map([...now.dry].filter(([r]) => r !== of("loft"))) };
  assert.ok(!works(ANNEXE, wet, of("loft")));
});

test("the lost room comes back when it's closed in, and not before", () => {
  const round = ["pump", "glasshouse", "passage-annexe", "crossing-gate"];
  const sheet = (ids) => [ANNEXE.start, ...ids.map((id) => TRUTH[id])];
  assert.equal(I.restore(ANNEXE, sheet(round)).at(-1).plate, "vat");
  for (const id of round) assert.equal(I.restore(ANNEXE, sheet(round.filter((o) => o !== id))).length, 4, id);
});

test("someone who knows how it stood can bring the lost room back in one go", () => {
  const want = ["crossing-gate", "crossing-middle", "passage-annexe", "pump", "glasshouse"]; // the way there too
  const runs = Array.from({ length: 40 }, (_, i) => build(ANNEXE, i + 1, want));
  const won = runs.filter((r) => r.won);
  assert.ok(won.length >= 20, `${won.length} of 40`);
  for (const { run } of won) assert.ok(E.sheetOf(ANNEXE, run).some((r) => r.plate === "vat"));
});

test("an expedition there replays from its seed, and is read back whole", () => {
  let run = fresh();
  for (let i = 0; i < 5; i++) {
    const [o] = E.options(ANNEXE, run).sort((a, b) => a.cost - b.cost || b.doors.length - a.doors.length);
    run = E.apply(ANNEXE, run, { type: "lay", slot: o.slot, at: o.at, turn: o.turn });
  }
  assert.deepEqual(E.replay(ANNEXE, run, run.log), run);
  const kept = JSON.parse(JSON.stringify(run));
  assert.equal(groundOfRun(CONTENT, kept), ANNEXE);
  assert.deepEqual(E.checkRun(ANNEXE, kept), kept);
  assert.equal(E.checkRun(CONTENT, kept), null);
  assert.equal(groundOfRun(CONTENT, null), CONTENT);
  store.clear();
  S.saveRun(run);
  assert.deepEqual(S.loadRun(CONTENT).run, run);
  const { plan: done } = S.endRun(ANNEXE, run);
  assert.equal(done.ground, "annexe");
  assert.equal(S.loadRun(CONTENT).run, null);
  assert.deepEqual(S.loadNotes(CONTENT).plans, [done]);
});

test("a run there that can't go on keeps its plan, on its own ground", () => {
  store.clear();
  S.saveRun({ ...fresh({ number: 4 }), tray: ["nonsense"] });
  assert.deepEqual([S.loadRun(CONTENT).run, S.loadNotes(CONTENT).plans[0]?.ground], [null, "annexe"]);
});

test("pins are counted on each ground, and only this ground's stand", () => {
  const ids = ["furnace", "crossing", "pump", "fan", "size"];
  let world = { ...I.emptyWorld(), attested: ids.map((id) => ({ id, number: 1 })) };
  for (const id of ids) world = I.togglePin(id in TRUTH ? ANNEXE : CONTENT, world, id);
  assert.deepEqual(world.pins, ["furnace", "crossing", "pump", "fan"], "two on each");
  assert.deepEqual(I.cleanWorld(CONTENT, JSON.parse(JSON.stringify(world))), world);
  assert.deepEqual(I.beginning(ANNEXE, world).pins, ["pump", "fan"]);
  assert.deepEqual(I.beginning(CONTENT, world).pins, ["furnace", "crossing"]);
  assert.equal(E.newExpedition(ANNEXE, { seed: "K7M2QX", from: I.beginning(ANNEXE, world) }).sheets[ANNEXE.sheet].length, 3);
  assert.equal(I.lastingSheet(CONTENT, world).length, 3);
});

test("saves from before there was a second ground are read as they were", () => {
  const notes = { v: 1, expeditions: 3, plans: [{ number: 3, seed: "K7M2QX", sheet: [CONTENT.start, CONTENT.truth[1941].furnace], cut: [], coherence: 2, ink: [1] }], found: [], trestle: { rooms: [{ plate: "lodge", at: [0, 0], turn: 0 }], under: true }, notes: [], links: [] };
  assert.deepEqual(S.cleanNotes(CONTENT, notes), notes, "nothing added, nothing lost");
  const world = { ...I.emptyWorld(), attested: [{ id: "furnace", number: 2 }], pins: ["furnace"] };
  assert.deepEqual(I.cleanWorld(CONTENT, world), world);
});

test("a room with the same doors either way round is priced as it's laid, not as it could be", () => {
  // The Pump Room's window is on the west one way and on the east the other.
  // Against the Gatehouse's side of the ground, one of them looks into a wall.
  let seen = 0;
  for (let i = 1; i <= 60; i++) {
    let run = fresh({ seed: `K7M2Q${"23456789ABCDEFGH"[i % 16]}`, number: i });
    for (let step = 0; step < 8; step++) {
      const all = E.options(ANNEXE, run);
      if (!all.length) break;
      for (const o of all) {
        const action = { type: "lay", slot: o.slot, at: o.at, turn: o.turn };
        for (const coherence of [o.cost, o.cost - 1]) {
          const no = E.canLay(ANNEXE, { ...run, coherence }, action);
          assert.equal(!no, coherence >= o.cost, `${o.plate} turned ${o.turn}, cost ${o.cost}, with ${coherence}: ${no}`);
          seen++;
        }
      }
      const o = all[(i * 7 + step * 3) % all.length];
      run = E.apply(ANNEXE, run, { type: "lay", slot: o.slot, at: o.at, turn: o.turn });
    }
  }
  assert.ok(seen > 1000);
});

test("a part of a ground is still known for the ground it is", () => {
  // The journal is given only this much of each.
  const part = ({ id, name, after, plates, start, footprint, survivals }) => ({ id, name, after, plates, start, footprint, survivals });
  const blank = S.cleanNotes(CONTENT, null);
  const notes = T.withTrestle(blank, part(ANNEXE), T.pencil(part(ANNEXE), T.trestleOf(blank, part(ANNEXE)), "pump"));
  assert.deepEqual([notes.trestle.rooms.length, notes.trestles?.annexe.rooms.length], [0, 1]);
  assert.equal(T.trestleOf(T.withTrestle(notes, part(CONTENT), T.emptyTrestle()), ANNEXE).rooms.length, 1);
});

test("each ground has a Trestle of its own, and it lasts", () => {
  const blank = S.cleanNotes(CONTENT, null);
  const pencilled = T.pencil(ANNEXE, T.trestleOf(blank, ANNEXE), "pump");
  const notes = T.withTrestle(blank, ANNEXE, pencilled);
  assert.equal(T.trestleOf(notes, CONTENT).rooms.length, 0);
  assert.deepEqual(T.trestleOf(S.cleanNotes(CONTENT, JSON.parse(JSON.stringify(notes))), ANNEXE), pencilled);
});

test("which ground to set out on is kept, and the first needs no name", () => {
  const world = I.chooseGround(I.emptyWorld(), ANNEXE);
  assert.equal(world.ground, "annexe");
  assert.equal(I.cleanWorld(CONTENT, world).ground, "annexe");
  assert.deepEqual(I.chooseGround(world, CONTENT), I.emptyWorld());
  assert.deepEqual(I.cleanWorld(CONTENT, { ...I.emptyWorld(), ground: "moon" }), I.emptyWorld());
});

test("the second ground is found once the first story is told, and not before", () => {
  const world = (...ids) => ({ ...I.emptyWorld(), solved: ids.map((id) => ({ id, number: 1 })) });
  const notes = S.cleanNotes(CONTENT, null);
  const told = Object.keys(CONTENT.puzzles).filter((id) => id !== "entry");
  assert.deepEqual(groundsFound(CONTENT, notes, world(...told)), [CONTENT]);
  assert.deepEqual(groundsFound(CONTENT, notes, world("entry")), [CONTENT, ANNEXE]);
  // The game's page says so until the letter there has been read, then nothing.
  const heard = { ...notes, found: [{ id: "annexe-letter", number: 9 }] };
  assert.match(noticeOf(CONTENT, notes, world("entry")), /second building/);
  assert.doesNotMatch(noticeOf(CONTENT, heard, world("entry")), /second building/);
  const near = { ...world("entry"), attested: [{ id: "vat", number: 9 }] };
  assert.match(noticeOf(CONTENT, { ...heard, found: [...heard.found, { id: "lifted-sheet", number: 9 }] }, near), /under the gate/);
  // The third ground's letter comes first, once there is one.
  const third = { ...heard, found: [...heard.found, { id: "below-letter", number: 9 }] };
  assert.match(noticeOf(CONTENT, third, world("entry", "rest")), /second entry/);
  assert.match(noticeOf(CONTENT, heard, world("entry", "rest")), /two sheets deep/);
});

test("its puzzles, papers and clues hold together, and each has one answer", () => {
  assert.deepEqual(check(ANNEXE, ANNEXE_CLUES, ANNEXE_WHERE), []);
  for (const [id, clues] of Object.entries(ANNEXE_CLUES)) assert.deepEqual(answers(ANNEXE.puzzles[id], clues, ANNEXE).map((a) => a.join(" ")), [endOf(ANNEXE.puzzles[id])], id);
});

test("the blotter read as it lies puts no room where it stood", () => {
  // The stains, read without turning them round, against the true places.
  const naive = arrangements(ANNEXE, { rooms: { glasshouse: "glasshouse" }, clues: [{ of: ["glasshouse"], holds: ({ glasshouse }) => glasshouse.cells.map(cellName).sort().join() === "D5,D6,E5,E6" }] });
  assert.ok(naive.length && naive.every((all) => I.trueRooms(ANNEXE, [ANNEXE.start, { plate: "glasshouse", at: all.glasshouse.at, turn: all.glasshouse.turn }]).size === 0));
});

// One long expedition, with coherence to spare: findLayout() in the check above
// shows that no single puzzle needs more than there is.
test("the second story can be played through from its letter to its end", () => {
  const rich = { ...ANNEXE, rules: { ...ANNEXE.rules, coherence: 60 } };
  const every = Object.keys(TRUTH).filter((id) => id !== "vat");
  let run = null;
  for (let i = 1; !run && i < 400; i++) { const b = build(rich, i, every); if (b.won) ({ run } = b); }
  assert.ok(run, "the whole Annexe can stand");
  const known = new Set(CONTENT.papers);
  const attested = () => new Set(I.trueRooms(rich, E.sheetOf(rich, run)).values());
  const now = (plate, key) => partOf(rich, run, rich.scenes[plate].parts[key], { known, attested: attested() });
  const read = () => { for (const { plate } of E.sheetOf(rich, run)) for (const key of Object.keys(rich.scenes[plate].parts)) { const part = now(plate, key); if (!part.gone && part.document) known.add(part.document); } };
  const act = (line) => { const { grants, run: next } = E.outcome(rich, run, E.readAction(line), { known, attested: attested() }); run = next; for (const g of grants) if (g.type === "evidence") known.add(g.id); };
  const sort = (id) => { const { answer, begin } = rich.puzzles[id].order; const list = [...begin]; answer.forEach((want, i) => { const k = list.indexOf(want); if (k !== i) { act(`use ${id} swap ${i} ${k}`); [list[i], list[k]] = [list[k], list[i]]; } }); };
  read();
  assert.ok(!known.has("size-log") && !known.has("surveys"));
  assert.equal(now("gatehouse", "form").gone, true);
  for (const item of ["seeds", "wax", "mould"]) act(`take ${item}`);
  // Dry earth, and a cake in the vat, until the pump runs.
  act("use cress with seeds");
  act("use lift with mould");
  assert.ok(!known.has("cress") && !run.pockets.includes("sheet"));
  for (const on of ["left", "middle", "right"]) act(`use pump ${on}`);
  for (const line of ["use cress with seeds", "use cylinder with wax", "use lift with mould", "use hang with sheet"]) act(line);
  for (const id of ["cress", "cylinder", "lifted-sheet"]) assert.ok(known.has(id), id);
  sort("size");
  sort("model");
  read();
  assert.equal(now("gatehouse", "form").gone, false);
  for (const blank of rich.puzzles.rest.form.blanks) assert.deepEqual(writable(rich, blank, known), Object.keys(blank.choices), `${blank.id}: everything can be written by now`);
  act("use rest send sarr line sized");
  read();
  assert.deepEqual(E.replay(rich, run, run.log), run);
  // Afterwards the lost room stands at every start, and what's worked out stays so.
  run = E.newExpedition(ANNEXE, { seed: "K7M2QX", number: 2, from: { solved: ["rest", "pump"] } });
  assert.deepEqual(E.sheetOf(ANNEXE, run).map((r) => r.plate), ["gatehouse", "vat"]);
  assert.deepEqual(E.checkRun(ANNEXE, JSON.parse(JSON.stringify(run))), run);
  read();
  assert.deepEqual([...known].sort(), [...CONTENT.papers, ...ANNEXE.papers].sort(), "every paper on both grounds has been read");
});

test("the pump can be started from anywhere it can stand, in three turns at most", () => {
  const { steps, end } = ANNEXE.puzzles.pump;
  const to = (state, on) => steps.find((s) => s.from === state && s.on === on).to;
  for (let n = 0; n < 7; n++) {
    let reach = new Set([n.toString(2).padStart(3, "0")]);
    let turns = 0;
    while (!reach.has(end) && ++turns < 4) reach = new Set([...reach].flatMap((s) => ["left", "middle", "right"].map((on) => to(s, on))));
    assert.ok(turns <= 3, `from ${n}`);
  }
});
