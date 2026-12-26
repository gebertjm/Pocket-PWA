// Bare Ground as it is in the game: the rules its screen plays by, and its record.
// Whether it's any good is for scripts/bareground, and the tests of that. Spoilers.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { CONTENT } from "../../app/palimpsest/content/index.js";
import { cardOf, cleanBare, fieldOf, fits, openHouses, otherwise, unwritten } from "../../app/palimpsest/engine/bare.js";
import { look } from "../../app/palimpsest/engine/expedition.js";
import { step } from "../../app/palimpsest/engine/puzzles.js";
import * as S from "../../app/palimpsest/save.js";
import { standing } from "../../app/palimpsest/ui/bare.js";
import { needWord } from "../../app/palimpsest/ui/words.js";
import { shutdown } from "../../scripts/bareground/check.mjs";
import { solve } from "../../scripts/bareground/lift.mjs";

const store = new Map();
globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
beforeEach(() => store.clear());

const HOUSES = CONTENT.bare.houses.map((house) => { const field = fieldOf(CONTENT, house); return { house, field, b: field.b, best: solve(field.b).best(), cards: Object.keys(house.cards).map((id) => cardOf(field, id)) }; });
const [{ house: HOUSE, best: BEST, cards: CARDS }] = HOUSES;
const combos = (list, n) => (n ? list.flatMap((x, i) => combos(list.slice(i + 1), n - 1).map((rest) => [x, ...rest])) : [[]]);
const right = (card) => combos(card.lines, card.room).find((set) => fits(card, set).length === 1).map((l) => l.id);
const NONE = { read: false, lifted: [], best: null };
const blank = (cards) => Object.fromEntries(cards.map((c) => [c.id, { on: [], shown: [], done: false }]));

for (const { house, field, b, best, cards } of HOUSES) {
  test(`${house.id}: everything has its words, and nothing has words that isn't there`, () => {
    assert.deepEqual(Object.keys(house.found).sort(), [...b.names].sort());
    for (const name of [...Object.keys(house.jobs), ...(house.machine ? [house.machine.room] : []), house.hidden.room]) assert.ok(b.names.includes(name), name);
    for (const card of cards) for (const line of card.lines) assert.ok(line.holds(card.answer), `${card.id}: ${line.id} isn't true`);
    assert.ok(!/epilogue|eighth|1931/i.test(JSON.stringify(house)));
  });

  test(`${house.id}: the lifts are played over again as they were made, and stop at one that couldn't be`, () => {
    assert.deepEqual(b.after([]), { mask: b.full, cost: 0, lifted: [] });
    const down = b.after(best);
    assert.deepEqual([down.mask, down.lifted], [0, best]);
    assert.equal(down.cost, solve(b).least(b.full));
    assert.ok(down.cost <= house.weather);
    // One twice, one that isn't there, and one that can't go yet.
    for (const wrong of [best[0], "nowhere", b.names.find((_, i) => b.why(b.after(best.slice(0, 2)).mask, i))]) assert.deepEqual(b.after([...best.slice(0, 2), wrong, ...best.slice(2)]).lifted, best.slice(0, 2));
  });

  test(`${house.id}: what is said of a last job agrees with whether it can be done`, () => {
    let seen = 0;
    for (let n = 0; n < best.length; n++) {
      const { mask } = b.after(best.slice(0, n));
      const run = standing(field, mask);
      const plan = look(field.content, run);
      const names = b.names.filter((_, i) => (mask >> i) & 1);
      for (const [name, job] of Object.entries(house.jobs)) for (const kind of names.includes(name) ? job.needs || [] : []) {
        const words = needWord(field.content, plan, plan.now, plan.rooms[1 + names.indexOf(name)], kind);
        assert.equal(/^No |^Not |^(Cold|Dark)\. It needs| shakes it\.$/.test(words), !((b.at(mask).now[kind] >> b.names.indexOf(name)) & 1), `${name}: ${words}`);
        seen++;
      }
    }
    assert.ok(seen > 5);
  });

  test(`${house.id}: the rooms that can't go any more are named when there are some, and only then`, () => {
    assert.deepEqual(b.hopeless(b.full), []);
    let mask = b.full;
    for (const name of best) { mask = b.without(mask, b.names.indexOf(name)); assert.deepEqual(b.hopeless(mask), [], name); }
    // The first lift that spoils it, wherever it is.
    const { orders } = solve(b);
    const bad = best.map((_, n) => b.after(best.slice(0, n)).mask).flatMap((m) => b.lifts(m).map((i) => b.without(m, i))).filter((m) => m && !orders(m));
    assert.ok(bad.length);
    for (const m of bad) { const lost = b.hopeless(m); assert.ok(lost.length); for (const i of lost) assert.ok(b.jobs[b.names[i]], "a room with no job can always go"); }
  });

  test(`${house.id}: a room that holds others up says which`, () => {
    for (const i of b.names.keys()) {
      const cut = b.cutOff(b.full, i);
      assert.equal(b.why(b.full, i) === "cuts off", cut.length > 0 && b.ready(b.full, i) && ((b.at(b.full).walk >> i) & 1) === 1);
      assert.ok(!cut.includes(i));
    }
  });

  if (house.machine) test(`${house.id}: the machine can be shut down, and says something at every touch`, () => {
    const { machine } = house;
    const states = new Set([machine.start]);
    for (const from of states) for (const on of machine.choices?.map(([key]) => key) || machine.panel.map((p) => p.on)) { const { to, say } = step(machine, from, on, () => true); assert.ok(say); if (to !== machine.end) states.add(to); }
    const { way, stuck, says } = shutdown(machine);
    assert.deepEqual([way.length > 1, stuck, says], [true, [], true]);
  });
}

for (const card of HOUSES.flatMap((h) => h.cards)) {
  test(`${card.id}: a wrong card is shown another way to take it, which keeps every line on it`, () => {
    const [first] = card.lines;
    const { order, again } = otherwise(card, [first.id]);
    assert.equal(again, false);
    assert.ok(first.holds(order));
    assert.notDeepEqual(order, card.answer);
    // The same one, for as long as it would do.
    assert.deepEqual(otherwise(card, [first.id], [order]), { order, again: true });
    const breaks = card.lines.find((l) => !l.holds(order));
    const next = otherwise(card, [first.id, breaks.id], [order]);
    assert.ok(!next.again && String(next.order) !== String(order));
    assert.equal(otherwise(card, right(card)), null);
  });
}

test("a card about rooms says of them what the plates and the plan do", () => {
  const { field, house } = HOUSES[1];
  const { places, lines } = house.cards.model;
  const rooms = places.map((plate) => [field.start, ...Object.values(field.rooms)].find((r) => r.plate === plate));
  const which = (test) => places.flatMap((plate, i) => (test(field.content.plates[plate]) ? [i] : []));
  const said = JSON.stringify(lines);
  const at = (id) => lines.find((l) => l.id === id).so;
  assert.deepEqual(at("nights").at.slice(1), which((p) => p.doors.length === 1));
  assert.deepEqual(at("window").at.slice(1), which((p) => p.windows.length));
  assert.deepEqual(at("west").west[2], rooms.map((r) => r.at[0]));
  // The other lines about doors and windows are about the same rooms.
  assert.deepEqual([...new Set([...said.matchAll(/"at":\["\w+",([\d,]+)\]/g)].map((m) => m[1]))].sort(), ["1,2", "1,3", "4"]);
});

test("a building opens once the one before it is down, and stays open", () => {
  const all = (best) => ({ houses: Object.fromEntries(HOUSES.map(({ house }, i) => [house.id, { best: best[i] ?? null }])) });
  const ids = (record) => cleanBare(CONTENT, record);
  const open = (best) => openHouses(CONTENT, ids(all(best))).map((h) => h.id);
  const names = HOUSES.map(({ house }) => house.id);
  assert.deepEqual(open([]), names.slice(0, 1));
  assert.deepEqual(open([60]), names.slice(0, 2));
  assert.deepEqual(open([60, 60, 80]), names);
  // The one in hand is kept if it's open. If it isn't, it's the first.
  assert.equal(ids({ ...all([60]), on: names[1] }).on, names[1]);
  assert.equal(ids({ ...all([]), on: names[1] }).on, names[0]);
  assert.deepEqual(unwritten(CONTENT, ids({})).map((h) => h.id), names);
  const cards = Object.fromEntries(CARDS.map((c) => [c.id, { on: right(c), shown: [], done: true }]));
  assert.deepEqual(unwritten(CONTENT, ids({ houses: { [names[0]]: { cards } } })).map((h) => h.id), names.slice(1));
});

test("its record comes back as it was, and what isn't so is dropped", () => {
  const fresh = S.loadBare(CONTENT);
  assert.deepEqual(fresh, { v: 1, on: HOUSE.id, houses: Object.fromEntries(HOUSES.map(({ house, cards }) => [house.id, { ...NONE, cards: blank(cards) }])) });
  const [one, two] = CARDS;
  const { order } = otherwise(two, [two.lines[0].id]);
  const played = { ...fresh, houses: { ...fresh.houses, [HOUSE.id]: { read: true, lifted: BEST.slice(0, 5), best: 61, cards: { [one.id]: { on: right(one), shown: [], done: true }, [two.id]: { on: [two.lines[0].id], shown: [order], done: false } } } } };
  assert.equal(S.saveBare(played), true);
  assert.deepEqual(S.loadBare(CONTENT), played);
  assert.ok(store.get(S.BARE_KEY).length < 3000);
  // As it was in 1.49.0, with one building and one letter.
  assert.deepEqual(cleanBare(CONTENT, { v: 1, read: true, houses: { [HOUSE.id]: { ...played.houses[HOUSE.id], read: undefined } } }), played);
  const bad = structuredClone(played);
  const house = bad.houses[HOUSE.id];
  house.lifted.splice(2, 0, "nowhere");
  house.best = -4;
  house.cards[one.id].on.pop(); // so it isn't the right card, and hasn't been left
  house.cards[two.id] = { on: ["nothing", ...two.lines.map((l) => l.id)], shown: [order, order, two.answer, ["x"], 7], done: "yes" };
  const clean = cleanBare(CONTENT, { ...bad, extra: 1 });
  assert.deepEqual(clean.houses[HOUSE.id].lifted, BEST.slice(0, 2));
  assert.equal(clean.houses[HOUSE.id].best, null);
  assert.equal(clean.houses[HOUSE.id].cards[one.id].done, false);
  assert.equal(clean.houses[HOUSE.id].cards[two.id].on.length, two.room);
  assert.deepEqual([clean.houses[HOUSE.id].cards[two.id].shown, clean.houses[HOUSE.id].cards[two.id].done, clean.extra], [[order], false, undefined]);
  for (const junk of [null, 7, "x", [], { houses: 3 }, { houses: { [HOUSE.id]: { lifted: 4, cards: [] } } }]) assert.deepEqual(cleanBare(CONTENT, junk), fresh);
});

test("a backup brings it back, one from before it leaves it alone, and one with none of it clears it", () => {
  const some = cleanBare(CONTENT, { read: true });
  const rest = { run: null, notes: { expeditions: 2 }, world: {} };
  assert.equal(S.restoreSaves(CONTENT, { ...rest, bare: some }), true);
  assert.deepEqual(S.loadBare(CONTENT), some);
  assert.equal(S.restoreSaves(CONTENT, rest), true);
  assert.deepEqual(S.loadBare(CONTENT), some);
  assert.equal(S.restoreSaves(CONTENT, { ...rest, bare: null }), true);
  assert.equal(store.has(S.BARE_KEY), false);
  S.saveBare(some);
  S.clearPalimpsest();
  assert.equal(store.size, 0);
});

test("it's off until it's turned on, and the switch that the first Preview left does nothing", () => {
  assert.equal(S.previewOn(), false);
  store.set("pocket-palimpsest-preview-v1", "on");
  assert.equal(S.previewOn(), false);
  store.set(S.PREVIEW_KEY, "on");
  assert.equal(S.previewOn(), true);
  assert.ok(S.PREVIEW_KEY.startsWith("pocket-palimpsest-") && S.BARE_KEY.startsWith("pocket-palimpsest-"), "app.js clears by this prefix");
});
