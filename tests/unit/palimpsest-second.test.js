// The end of the epilogue: the plate that is chosen, the second house over the
// first, what is kept in it, and the last thing of all. Spoilers.
import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { ALSO_OVER, EPILOGUE, THINGS } from "../../app/palimpsest/content/epilogue.js";
import { CONTENT, DEEP, FAIR } from "../../app/palimpsest/content/index.js";
import * as E from "../../app/palimpsest/engine/expedition.js";
import { cellName } from "../../app/palimpsest/engine/grid.js";
import { facesOf, groundOfRun, over } from "../../app/palimpsest/engine/grounds.js";
import * as I from "../../app/palimpsest/engine/ink.js";
import { factsOf, letterFor, noticeOf } from "../../app/palimpsest/letters.js";
import * as S from "../../app/palimpsest/save.js";
import { alsoOf, partOf } from "../../app/palimpsest/ui/scene.js";
import { overWords, roomWords } from "../../app/palimpsest/ui/words.js";
import { PLACES, firstHouse, parseHouse } from "../../scripts/epilogue/check.mjs";
import { FIRSTS, HOUSES } from "../../scripts/epilogue/houses.mjs";
import { check, layAll } from "../../scripts/palimpsest-checks.mjs";

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
beforeEach(() => store.clear());

const KINDS = Object.keys(FAIR.over);
const KEY = S.WORLD_KEY;
const copy = (x) => JSON.parse(JSON.stringify(x));
// What main.js gives the rules, from what is saved.
const lasting = () => ({ ...factsOf(S.loadNotes(CONTENT), S.loadWorld(CONTENT)), attested: new Set(), inked: new Set(), after: true });
// Does something in a room, keeps what comes of it, and saves and loads the run.
function act(content, run, action) {
  const done = E.outcome(content, run, action, lasting());
  assert.ok(S.keepGrants(content, done.grants, run.number));
  S.saveRun(done.run);
  const back = S.loadRun(CONTENT).run;
  assert.deepEqual(back, done.run, "an expedition is read back as it was");
  return { ...done, run: back };
}
// A house laid with every plate to hand, and then a tray of the usual size.
function build(content, sheet, number, under) {
  const run = layAll(content, sheet, { under });
  const all = [...run.tray, ...run.cabinet];
  return { ...run, number, tray: all.slice(0, content.rules.tray), cabinet: all.slice(content.rules.tray) };
}
const sign = { type: "use", puzzle: "sign", on: "sign" };
const at = (content, run, plate, key) => partOf(content, run, content.scenes[plate].parts[key], lasting());

test("the whole of it can be played to the end, whatever the first house was and whichever plate was chosen", () => {
  let played = 0;
  for (const place of PLACES) for (const kind of KINDS) {
    store.clear();
    // The first house, signed by the game's own rules.
    const first = act(FAIR, build(FAIR, parseHouse(FIRSTS[place]), 11), sign);
    const { signed } = S.loadWorld(CONTENT);
    assert.deepEqual([signed.number, signed.sheet], [11, first.run.sheets.new]);
    // A plate, chosen. The ground is drawn over that house from then on.
    assert.ok(S.saveWorld({ ...S.loadWorld(CONTENT), yours: kind }));
    const world = S.loadWorld(CONTENT);
    const ground = over(FAIR, world.yours);
    assert.equal(ground, FAIR.over[kind]);
    const fresh = E.newExpedition(ground, { seed: "K7M2QX", number: 12, from: I.beginning(ground, world), under: world.signed.sheet });
    assert.equal(groundOfRun(CONTENT, fresh), ground);
    assert.ok([...fresh.tray, ...fresh.cabinet].includes(kind));
    assert.deepEqual(E.placeOf(ground, fresh, "middle").map(cellName).sort().join("-"), place);
    // The second house, laid and signed.
    const house = build(ground, parseHouse(HOUSES[kind][place]), 12, world.signed.sheet);
    const second = act(ground, house, sign);
    assert.deepEqual(second.grants.map((g) => g.type), ["evidence", "sign"], `${kind}, ${place}`);
    const after = S.loadWorld(CONTENT);
    assert.deepEqual(after.signed, signed, "the first house is as it was");
    assert.deepEqual([after.over.number, after.over.sheet], [12, second.run.sheets.new]);
    assert.equal(at(ground, second.run, "vestibule", "letter").document, "second-letter");
    // Nothing says so, but there's one thing more.
    assert.equal(at(ground, second.run, "vestibule", "flap").gone, true);
    const line = alsoOf(ground, second.run, "middle", "line", lasting());
    assert.equal(line.take, "pencil");
    const taken = act(ground, second.run, { type: "take", item: line.take });
    assert.equal(alsoOf(ground, taken.run, "middle", "line", lasting()), null);
    const flap = at(ground, taken.run, "vestibule", "flap");
    assert.ok(!flap.gone && flap.accepts === "post");
    const [older] = facesOf(DEEP);
    const field = () => alsoOf(older, E.newExpedition(DEEP, { seed: "K7M2QX", from: I.beginning(DEEP, S.loadWorld(CONTENT)) }), "field", "book", lasting());
    assert.equal(field(), null);
    const posted = act(ground, taken.run, { type: "use", puzzle: "post", on: "with pencil" });
    assert.ok(S.loadWorld(CONTENT).solved.some((s) => s.id === "post"));
    assert.ok(!posted.run.pockets.includes("pencil") && at(ground, posted.run, "vestibule", "flap").gone);
    assert.equal(alsoOf(ground, posted.run, "middle", "line", lasting()), null, "it's gone for good");
    assert.equal(field().reads, "field-1-later");
    played++;
  }
  assert.equal(played, 51);
});

// Any first house will do, as long as it could be signed.
test("each first house in the test is one that pleases all seven, with that room where it says", () => {
  assert.deepEqual(Object.keys(FIRSTS), PLACES);
  for (const place of PLACES) assert.ok(Array.isArray(firstHouse(place)), `${place}: ${firstHouse(place)}`);
});

test("the content of the second house is as sound as the rest", () => {
  for (const kind of KINDS) assert.deepEqual(check(FAIR.over[kind], {}, { plan: parseHouse(HOUSES[kind]["C3-C4"]), under: firstHouse("C3-C4") }), [], kind);
  // The ground that it's drawn on hasn't changed, and has no such plate in play.
  assert.equal(FAIR.wishes.length, 8);
  for (const kind of KINDS) assert.deepEqual([FAIR.plates[kind].copies, ...KINDS.map((k) => FAIR.over[kind].plates[k].copies)], [0, ...KINDS.map((k) => Number(k === kind))]);
  assert.ok(![...E.newExpedition(FAIR, { seed: "K7M2QX" }).cabinet].some((p) => KINDS.includes(p)));
  // Its things to add to are all there, with words of their own.
  for (const [plate, parts] of Object.entries(ALSO_OVER)) for (const key of Object.keys(parts)) assert.ok(FAIR.over.bay.scenes[plate].parts[key], `${plate}, ${key}`);
});

test("what lasts comes up from the first house: its pipe, and a chimney once its hearth is there", () => {
  const ground = FAIR.over.ends;
  const started = (place) => E.newExpedition(ground, { seed: "K7M2QX", under: firstHouse(place) });
  let chimneys = 0;
  for (const place of PLACES) {
    const run = started(place);
    const first = firstHouse(place);
    const cells = first.filter((e) => ["passage", "crossing"].includes(e.plate)).reduce((n, e) => n + FAIR.plates[e.plate].cells.length, 0);
    assert.equal(E.pipesOf(ground, run).reduce((n, p) => n + p.size, 0), cells, place);
    chimneys += E.fluesOf(ground.beneath, run).length;
  }
  assert.equal(chimneys, PLACES.filter((p) => firstHouse(p).some((e) => e.plate === "hearth")).length);
  assert.ok(chimneys > 0);
  // A room over it is warm with nothing else to warm it.
  const place = PLACES.find((p) => firstHouse(p).some((e) => e.plate === "hearth"));
  const [{ at: flue }] = E.fluesOf(ground.beneath, started(place));
  const run = { ...started(place), tray: ["study"], cabinet: [] };
  const on = (sheet) => ({ ...run, sheets: { ...run.sheets, new: sheet } });
  const spot = { plate: "darkroom", at: flue, turn: 0 };
  assert.ok(E.so(ground, on([ground.start, spot]), { warm: "darkroom" }));
  assert.ok(!E.so(ground, on([ground.start, { ...spot, at: [flue[0], (flue[1] + 3) % 6] }]), { warm: "darkroom" }));
});

test("the list and the plan's words say where the room has to be, and whether it is", () => {
  const ground = FAIR.over.corner;
  const under = firstHouse("C3-C4");
  const run = E.newExpedition(ground, { seed: "K7M2QX", under });
  assert.equal(overWords(ground, run), "Miss Lorne's was at C3–C4.");
  const wish = ground.wishes.find((w) => w.id === "you");
  const met = build(ground, parseHouse(HOUSES.corner["C3-C4"]), 3, under);
  const room = (r) => E.look(ground, r).rooms.find((x) => x.plate === "corner");
  assert.ok(E.so(ground, met, wish.when));
  assert.match(roomWords(ground, met, room(met)), /It's over where Miss Lorne's was/);
  const off = { ...run, sheets: { ...run.sheets, new: [ground.start, { plate: "corner", at: [0, 0], turn: 0 }] } };
  assert.ok(!E.so(ground, off, { over: ["corner", "middle"] }));
  assert.match(roomWords(ground, off, room(off)), /Miss Lorne's was at C3–C4/);
  // On the first house's ground there's nothing beneath to be over.
  assert.ok(!E.so(FAIR, E.newExpedition(FAIR, { seed: "K7M2QX" }), { over: ["middle", "middle"] }));
});

test("the bed knows when the room is where it should be, and a thing is there only if it was put there", () => {
  const ground = FAIR.over.corner;
  const met = build(ground, parseHouse(HOUSES.corner["C3-C4"]), 3, firstHouse("C3-C4"));
  assert.match(at(ground, met, "corner", "bed").say, /humming/);
  assert.doesNotMatch(at(ground, { ...met, sheets: { ...met.sheets, new: [ground.start, { plate: "corner", at: [0, 0], turn: 0 }] } }, "corner", "bed").say, /humming/);
  for (const id of Object.keys(THINGS)) assert.equal(at(ground, met, "corner", id).gone, true, id);
  assert.ok(S.saveWorld({ ...S.loadWorld(CONTENT), things: ["cress", "key"] }));
  assert.deepEqual(Object.keys(THINGS).filter((id) => !at(ground, met, "corner", id).gone), ["key", "cress"]);
  // Each comes of a puzzle that's in the game.
  const puzzles = new Set(Object.values(CONTENT.grounds).flatMap((g) => facesOf(g).flatMap((f) => Object.keys(f.puzzles))));
  for (const { when } of Object.values(THINGS)) assert.ok(puzzles.has(when.solved), when.solved);
});

test("a saved world keeps the second house and what was chosen, and drops what can't be", () => {
  const [signed, second] = [firstHouse("C3-C4"), build(FAIR.over.bay, parseHouse(HOUSES.bay["C3-C4"]), 9, firstHouse("C3-C4")).sheets.new];
  const good = { ...I.emptyWorld(), signed: { number: 8, sheet: signed, cut: [] }, over: { number: 9, sheet: second, cut: [] }, yours: "bay", things: ["cress", "key"] };
  const load = (raw) => { store.set(KEY, JSON.stringify(raw)); return S.loadWorld(CONTENT); };
  const { signed: a, over: b, yours, things } = load(good);
  assert.deepEqual({ signed: a, over: b, yours, things }, { signed: good.signed, over: good.over, yours: "bay", things: ["cress", "key"] });
  for (const bad of ["attic", "__proto__", "toString", 4, null, {}]) assert.equal(load({ ...good, yours: bad }).yours, undefined, String(bad));
  assert.deepEqual(load({ ...good, things: ["cress", "cress", "sword", 4, "toString", ...Object.keys(THINGS)] }).things, ["cress", ...Object.keys(THINGS).filter((t) => t !== "cress")].slice(0, EPILOGUE.most));
  for (const bad of ["cress", {}, 3, []]) assert.equal(load({ ...good, things: bad }).things, undefined);
  for (const bad of [{ number: 9 }, "x", { sheet: [{ plate: "attic", at: [0, 0], turn: 0 }] }]) { const w = load({ ...good, over: bad }); assert.deepEqual([w.over, w.signed], [undefined, good.signed]); }
  // From before there was any of it, nothing is added.
  const { over: _, yours: __, things: ___, ...old } = good;
  assert.deepEqual(Object.keys(load(old)).filter((k) => ["over", "yours", "things"].includes(k)), []);
});

test("an expedition over a house keeps that house with it, and can be replayed", () => {
  const ground = FAIR.over.ends;
  const under = firstHouse("B3-B4");
  let run = E.newExpedition(ground, { seed: "K7M2QX", number: 4, under });
  for (let k = 0; k < 4; k++) { const o = E.options(ground, run)[k]; run = E.apply(ground, run, { type: "lay", slot: o.slot, at: o.at, turn: o.turn }); }
  assert.deepEqual(E.replay(ground, run, run.log), run);
  const load = (raw) => { store.set(S.RUN_KEY, JSON.stringify(raw)); return S.loadRun(CONTENT); };
  assert.deepEqual(load(run).run, run);
  // Another plate chosen since, or the switch turned off, changes nothing here.
  assert.equal(groundOfRun(CONTENT, run), ground);
  // Without the house beneath, it can't go on. Its plan is kept.
  for (const first of [undefined, null, "x", [], [{ plate: "attic", at: [0, 0], turn: 0 }]]) {
    store.clear();
    const { run: none, closed } = load({ ...copy(run), sheets: { ...run.sheets, first } });
    assert.deepEqual([none, closed], [null, 4], JSON.stringify(first));
    assert.deepEqual(S.loadNotes(CONTENT).plans.at(-1).sheet, run.sheets.new);
  }
  // A plate nobody has is as if there were none; its room can't stand there then.
  store.clear();
  assert.equal(load({ ...copy(run), yours: "attic" }).run, null);
  // The first house can be drawn again, as before, by putting the plate back.
  assert.equal(over(FAIR, undefined), FAIR);
  assert.equal(E.newExpedition(FAIR, { seed: "K7M2QX", under }).sheets.first, undefined);
});

test("the game's page says where things are, and has nothing to say about the last of it", () => {
  const notes = (...ids) => ({ ...S.cleanNotes(CONTENT, null), expeditions: 30, found: ids.map((id) => ({ id, number: 1 })) });
  const world = (more = {}) => ({ ...I.cleanWorld(CONTENT, null), letters: true, ...more });
  const all = Object.keys(CONTENT.documents);
  assert.match(noticeOf(CONTENT, notes("last-letter"), world(), true), /^The house is signed for/);
  assert.match(noticeOf(CONTENT, notes("last-letter"), world({ yours: "bay" }), true), /XLII is in the cabinet/);
  assert.match(noticeOf(CONTENT, notes("last-letter"), world({ yours: "bay" })), /^The house is signed for/, "without the switch");
  assert.match(noticeOf(CONTENT, notes(...all), world({ yours: "bay" }), true), /^Both houses/);
  // Not a letter, a notice or a word on the list about what is left.
  assert.equal(letterFor(CONTENT, notes(...all.filter((id) => !["pencil-label", "field-1-later"].includes(id))), world({ yours: "bay" }), true), null);
  const told = JSON.stringify([EPILOGUE.letters, EPILOGUE.notices, FAIR.over.bay.how, FAIR.over.bay.notices]);
  assert.doesNotMatch(told, /letter flap|give it back|the step/i);
});
