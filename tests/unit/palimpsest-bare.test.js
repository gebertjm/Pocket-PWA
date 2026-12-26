// Bare Ground as it is in the game: the rules its screen plays by, and its record.
// Whether it's any good is for scripts/bareground, and the tests of that. Spoilers.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { CONTENT } from "../../app/palimpsest/content/index.js";
import { cardOf, cleanBare, fieldOf, fits, otherwise } from "../../app/palimpsest/engine/bare.js";
import { step } from "../../app/palimpsest/engine/puzzles.js";
import * as S from "../../app/palimpsest/save.js";
import { shutdown } from "../../scripts/bareground/check.mjs";
import { solve } from "../../scripts/bareground/lift.mjs";

const store = new Map();
globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
beforeEach(() => store.clear());

const HOUSE = CONTENT.bare.houses[0];
const field = fieldOf(CONTENT, HOUSE);
const { b } = field;
const BEST = solve(b).best();
const CARDS = Object.keys(HOUSE.cards).map((id) => cardOf(field, id));
const combos = (list, n) => (n ? list.flatMap((x, i) => combos(list.slice(i + 1), n - 1).map((rest) => [x, ...rest])) : [[]]);
const right = (card) => combos(card.lines, card.room).find((set) => fits(card, set).length === 1).map((l) => l.id);

test("everything has its words, and nothing has words that isn't there", () => {
  assert.deepEqual(Object.keys(HOUSE.found).sort(), [...b.names].sort());
  for (const name of [...Object.keys(HOUSE.jobs), HOUSE.machine.room, HOUSE.hidden.room]) assert.ok(b.names.includes(name), name);
  for (const card of CARDS) for (const line of card.lines) assert.ok(line.holds(card.answer), `${card.id}: ${line.id} isn't true`);
  assert.ok(!/epilogue|annexe|1931/i.test(JSON.stringify(CONTENT.bare)));
});

test("the lifts are played over again as they were made, and stop at one that couldn't be", () => {
  assert.deepEqual(b.after([]), { mask: b.full, cost: 0, lifted: [] });
  const down = b.after(BEST);
  assert.deepEqual([down.mask, down.lifted], [0, BEST]);
  assert.equal(down.cost, solve(b).least(b.full));
  assert.ok(down.cost <= HOUSE.weather);
  // One twice, one that isn't there, and one that can't go yet.
  for (const wrong of [BEST[0], "nowhere", BEST.at(-1)]) assert.deepEqual(b.after([...BEST.slice(0, 2), wrong, ...BEST.slice(2)]).lifted, BEST.slice(0, 2));
});

test("the rooms that can't go any more are named when there are some, and only then", () => {
  assert.deepEqual(b.hopeless(b.full), []);
  let mask = b.full;
  for (const name of BEST) { mask = b.without(mask, b.names.indexOf(name)); assert.deepEqual(b.hopeless(mask), [], name); }
  // The machine goes before what it was needed for.
  const early = b.after([...BEST.slice(0, 2), HOUSE.machine.room]);
  assert.equal(early.lifted.length, 3);
  const lost = b.hopeless(early.mask);
  assert.ok(lost.length);
  for (const i of lost) assert.ok(b.jobs[b.names[i]], "a room with no job can always go");
  assert.equal(solve(b).orders(early.mask), 0);
});

test("a room that holds others up says which", () => {
  for (const i of b.names.keys()) {
    const cut = b.cutOff(b.full, i);
    assert.equal(b.why(b.full, i) === "cuts off", cut.length > 0 && b.ready(b.full, i) && ((b.at(b.full).walk >> i) & 1) === 1);
    assert.ok(!cut.includes(i));
  }
});

test("the machine can be shut down, and says something at every touch", () => {
  const { machine } = HOUSE;
  const states = new Set([machine.start]);
  for (const from of states) for (const { on } of machine.panel) { const { to, say } = step(machine, from, on, () => true); assert.ok(say); if (to !== machine.end) states.add(to); }
  const { way, stuck, says } = shutdown(machine);
  assert.deepEqual([way.length > 1, stuck, says], [true, [], true]);
});

for (const card of CARDS) {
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

test("its record comes back as it was, and what isn't so is dropped", () => {
  const fresh = S.loadBare(CONTENT);
  assert.deepEqual(fresh, { v: 1, read: false, houses: { [HOUSE.id]: { lifted: [], best: null, cards: Object.fromEntries(CARDS.map((c) => [c.id, { on: [], shown: [], done: false }])) } } });
  const [one, two] = CARDS;
  const { order } = otherwise(two, [two.lines[0].id]);
  const played = { v: 1, read: true, houses: { [HOUSE.id]: { lifted: BEST.slice(0, 5), best: 61, cards: { [one.id]: { on: right(one), shown: [], done: true }, [two.id]: { on: [two.lines[0].id], shown: [order], done: false } } } } };
  assert.equal(S.saveBare(played), true);
  assert.deepEqual(S.loadBare(CONTENT), played);
  assert.ok(store.get(S.BARE_KEY).length < 2500);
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
  const some = { ...S.loadBare(CONTENT), read: true };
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
