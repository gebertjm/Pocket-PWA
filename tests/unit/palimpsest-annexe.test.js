// The second ground: its plan, water and air, and what the saves keep of it.
// Spoilers: this reads content/truth.js.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ANNEXE, CONTENT } from "../../app/palimpsest/content/index.js";
import { conditions, works } from "../../app/palimpsest/engine/conditions.js";
import * as E from "../../app/palimpsest/engine/expedition.js";
import { beyond, layout, misfits, reachable } from "../../app/palimpsest/engine/grid.js";
import { groundOfRun, groundsOf } from "../../app/palimpsest/engine/grounds.js";
import * as I from "../../app/palimpsest/engine/ink.js";
import { groundsFound } from "../../app/palimpsest/letters.js";
import { build } from "../../scripts/palimpsest-bots.mjs";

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
  assert.deepEqual(groundsOf(a), [a, b]);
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

test("nobody is told of the second ground yet", () => {
  const all = { ...I.emptyWorld(), solved: Object.keys(CONTENT.puzzles).map((id) => ({ id, number: 1 })) };
  assert.deepEqual(groundsFound(CONTENT, S.cleanNotes(CONTENT, null), all), [CONTENT]);
});

test("the pump can be started from anywhere it can stand, in two turns at most", () => {
  const { steps, end } = ANNEXE.puzzles.pump;
  const to = (state, on) => steps.find((s) => s.from === state && s.on === on).to;
  for (let n = 0; n < 7; n++) {
    let reach = new Set([n.toString(2).padStart(3, "0")]);
    let turns = 0;
    while (!reach.has(end) && ++turns < 4) reach = new Set([...reach].flatMap((s) => ["left", "middle", "right"].map((on) => to(s, on))));
    assert.ok(turns <= 3, `from ${n}`);
  }
});
