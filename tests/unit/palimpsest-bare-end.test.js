// The end of Bare Ground: the player's own house taken down, and which of its papers
// are enough. Any house that can be signed has to do. Spoilers.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { CONTENT, FAIR } from "../../app/palimpsest/content/index.js";
import { cleanBare, fieldOf } from "../../app/palimpsest/engine/bare.js";
import { beginOwn, cleanAll, endOpen, fewest, gladOf, marksOf, ownField, papersOf, placesOf, survey } from "../../app/palimpsest/engine/bare-end.js";
import { inside, layout, stand, through } from "../../app/palimpsest/engine/grid.js";
import * as S from "../../app/palimpsest/save.js";
import { answer, endWords, stuckWords } from "../../app/palimpsest/ui/bare-end.js";
import { standing } from "../../app/palimpsest/ui/bare.js";
import { leftWords } from "../../app/palimpsest/ui/words.js";
import { firsts, right } from "../../scripts/bareground/check.mjs";
import { solve } from "../../scripts/bareground/lift.mjs";
import { CARDS } from "../../scripts/bareground/plan.mjs";

const store = new Map();
globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
beforeEach(() => store.clear());

const SHEETS = firsts().map(([, sheet]) => sheet);
const [SHEET] = SHEETS;
const least = (sheet, papers = papersOf(FAIR, sheet)) => { const steps = fewest(papers.length, (mask) => survey(FAIR, sheet, papers.filter((_, i) => (mask >> i) & 1)).done); let s = steps.next(); while (!s.done) s = steps.next(); return s.value; };
// Everything down, and every card written.
const ALL = { houses: Object.fromEntries(CONTENT.bare.houses.map((h) => { const { b } = fieldOf(CONTENT, h); return [h.id, { read: true, lifted: solve(b).best(), best: h.weather, cards: Object.fromEntries(Object.keys(h.cards).map((id) => [id, { on: right(CARDS[id])[0].map((l) => l.id), shown: [], done: true }])) }]; })) };
const without = (change) => { const all = structuredClone(ALL); change(all.houses); return cleanBare(CONTENT, all); };
const anyOrder = ({ b }, pick = (list) => list[0]) => { const out = []; for (let mask = b.full; mask; ) { const i = pick(b.lifts(mask).map((k) => b.names[k])); out.push(i); mask = b.without(mask, b.names.indexOf(i)); } return out; };

test("it opens once every building is down and every card is written, and not before", () => {
  assert.equal(endOpen(CONTENT, cleanBare(CONTENT, ALL)), true);
  assert.equal(endOpen(CONTENT, cleanBare(CONTENT, null)), false);
  assert.equal(endOpen(CONTENT, without((h) => { h[CONTENT.bare.houses.at(-1).id].best = null; })), false);
  for (const { id, cards } of CONTENT.bare.houses) for (const card of Object.keys(cards)) assert.equal(endOpen(CONTENT, without((h) => { h[id].cards[card].done = false; })), false, card);
  // A building stood up again is still one that has been down.
  assert.equal(endOpen(CONTENT, without((h) => { for (const one of Object.values(h)) one.lifted = []; })), true);
});

test("its record comes back as it was, and a house that couldn't have been signed is dropped", () => {
  const field = ownField(CONTENT, { sheet: SHEET, cut: [] });
  const lifted = anyOrder(field);
  const own = { ...beginOwn({ sheet: SHEET, cut: [] }), read: true, lifted, out: true, papers: field.b.names.slice(0, 3), won: { papers: 4, spare: "study", glad: 5 } };
  const record = cleanAll(CONTENT, { ...ALL, on: "own", own });
  assert.deepEqual([record.on, record.own], ["own", own]);
  S.saveBare(record);
  assert.deepEqual(S.loadBare(CONTENT), record);
  assert.equal(S.restoreSaves(CONTENT, { run: null, notes: {}, world: {}, bare: record }), true);
  assert.deepEqual(S.loadBare(CONTENT), record);
  // One from before the end is as it was.
  assert.deepEqual(cleanAll(CONTENT, ALL), cleanBare(CONTENT, ALL));
  const clean = (change) => cleanAll(CONTENT, { ...ALL, on: "own", own: { ...own, ...change } });
  // They can't be at the papers before it's down, and what isn't there can't be left.
  assert.deepEqual([clean({ lifted: lifted.slice(0, 4) }).own.out, clean({ lifted: ["nowhere", ...lifted] }).own.lifted], [false, []]);
  assert.deepEqual(clean({ papers: ["nowhere", field.b.names[2], field.b.names[0]] }).own.papers, [field.b.names[0], field.b.names[2]]);
  assert.deepEqual([clean({ papers: 4 }).own.papers, clean({ won: { papers: "x" } }).own.won, clean({ won: { papers: 4, spare: "nowhere", glad: 5 } }).own.won.spare], [[], null, null]);
  for (const sheet of [null, "x", [], SHEET.slice(0, 1), SHEET.filter((r) => r.plate !== "kitchen"), [...SHEET, SHEET[1]]]) {
    const dropped = clean({ sheet });
    assert.deepEqual([dropped.own, dropped.on], [undefined, CONTENT.bare.houses[0].id]);
  }
  assert.equal(cleanAll(CONTENT, { on: "own", own }).own, undefined, "only once it has opened");
});

test("another copy is of the house given, and keeps how the last one ended", () => {
  const won = { papers: 4, spare: null, glad: 6 };
  assert.deepEqual(beginOwn({ number: 12, sheet: SHEETS[1], cut: [], ink: [] }, { sheet: SHEET, read: true, lifted: ["study"], out: true, papers: ["study"], won }), { sheet: SHEETS[1], cut: [], read: true, lifted: [], out: false, papers: [], won });
});

test("each of the seven leaves glad if they still have what they asked for, and Miss Lorne if she's the last", () => {
  for (const sheet of SHEETS) {
    const field = ownField(CONTENT, { sheet, cut: [] });
    assert.equal(new Set(field.b.names).size, sheet.length - 1);
    const last = anyOrder(field, (list) => list.find((n) => n !== "middle") || "middle");
    const first = anyOrder(field, (list) => (list.includes("middle") ? "middle" : list[0]));
    // Hale and Wray asked for daylight, and always have it.
    for (const order of [first, last]) { const glad = gladOf(field, order); assert.ok(glad.includes("hale") && glad.includes("wray")); assert.equal(new Set(glad).size, glad.length); }
    const others = field.content.wishes.map((w) => w.plate).filter((p) => p !== "middle");
    const alone = (order) => others.every((p) => order.indexOf(p) < order.indexOf("middle"));
    for (const order of [first, last]) assert.equal(gladOf(field, order).includes("lorne"), alone(order));
    assert.deepEqual(gladOf(field, []), []);
  }
  // Nothing here gives another plate, so no room is marked as if it might.
  assert.ok(Object.values(ownField(CONTENT, { sheet: SHEET, cut: [] }).content.plates).every((p) => !p.moreTray));
});

test("a doorway that was cut can be walked through, and no paper mentions it", () => {
  // Somewhere that a door of one room meets another's wall.
  const plan = layout(FAIR, SHEET);
  const [door] = plan.rooms.flatMap((r) => r.doors).filter((d) => { const next = { N: [0, 1], E: [1, 0], S: [0, -1], W: [-1, 0] }[d.side]; const at = [d.at[0] + next[0], d.at[1] + next[1]]; return inside(FAIR, at) && plan.on(at) && !through(plan, d); });
  const step = { N: [0, 1, "S"], E: [1, 0, "W"], S: [0, -1, "N"], W: [-1, 0, "E"] }[door.side];
  const cut = [{ at: [door.at[0] + step[0], door.at[1] + step[1]], side: step[2] }];
  const field = ownField(CONTENT, { sheet: SHEET, cut });
  assert.ok(through(field.b.at(field.b.full).facts.plan, door));
  assert.deepEqual(standing(field, field.b.full).used.cut, cut);
  assert.deepEqual(papersOf(field.content, SHEET), papersOf(FAIR, SHEET));
  assert.ok(papersOf(FAIR, SHEET).some((p) => p.doors.some((d) => d.wall)));
  const { own } = cleanAll(CONTENT, { ...ALL, on: "own", own: beginOwn({ sheet: SHEET, cut }) });
  assert.deepEqual(own.cut, cut);
  assert.equal(field.b.after(anyOrder(field)).mask, 0);
});

test("any house will do: all the papers are enough, and what is put down is so", () => {
  let seed = 7;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const any = (list) => list[Math.floor(rnd() * list.length)];
  let marked = 0;
  for (let n = 0; n < 60; n++) {
    // One of the houses, with whatever else will go in it.
    const sheet = [...SHEETS[n % SHEETS.length]];
    for (let tries = 0; tries < 60; tries++) {
      const plate = any(Object.keys(FAIR.plates).filter((k) => FAIR.plates[k].copies > sheet.filter((r) => r.plate === k).length));
      const entry = { plate, at: [Math.floor(rnd() * 5), Math.floor(rnd() * 6)], turn: Math.floor(rnd() * 4) };
      const plan = layout(FAIR, sheet);
      if (stand(FAIR, entry).cells.every((c) => inside(FAIR, c) && !plan.on(c))) sheet.push(entry);
    }
    const papers = papersOf(FAIR, sheet);
    if (marksOf(FAIR, sheet).some((m) => !FAIR.plates[m.plate].emits)) marked++;
    assert.equal(survey(FAIR, sheet, papers).done, true);
    const { room, enough } = least(sheet, papers);
    assert.ok(room >= 1 && room < papers.length, `${room} of ${papers.length}`);
    assert.equal(enough((1 << papers.length) - 1), true);
    const truth = new Set(placesOf(FAIR, sheet).map((r) => `${r.plate}:${r.mask}`));
    for (let k = 0; k < 4; k++) {
      const { placed, done, stuck } = survey(FAIR, sheet, papers.filter(() => rnd() < 0.3));
      for (const r of placed) assert.ok(truth.has(`${r.plate}:${r.mask}`));
      assert.deepEqual([placed.length === papers.length, stuck.length === 0], [done, done]);
    }
  }
  assert.ok(marked > 3, `${marked} with an outline`);
});

test("two rooms of a kind that say the same are as good as each other, and what nobody could tell is shown in the grass", () => {
  const says = (sheet) => papersOf(FAIR, sheet).filter((p) => p.plate === "crossing").map((p) => p.doors.map((d) => d.side + d.to + d.wall).join());
  // Each alone on the grass: no paper could say where.
  const apart = [FAIR.start, { plate: "crossing", at: [0, 3], turn: 0 }, { plate: "crossing", at: [4, 4], turn: 0 }];
  assert.equal(new Set(says(apart)).size, 1);
  assert.equal(marksOf(FAIR, apart).length, 2);
  assert.equal(survey(FAIR, apart, []).done, true);
});

test("it says how far they got, who left glad, and what they'd have done without", () => {
  assert.equal(stuckWords(FAIR, 0, "study"), "They walk up and down with a ball of string, and put it back in their pocket. They can't tell where the Director's Study was.");
  assert.equal(stuckWords(FAIR, 1, "passage"), "They have pegged out one room with string. Then they stop. They can't tell where one of the Passages was.");
  assert.match(answer(FAIR, { papers: 5, spare: "crossing" }).lines.join(" "), /I found five papers.* without the one from a Crossing, but/);
  assert.match(answer(FAIR, { papers: 4, spare: null }).lines.join(" "), /one fewer, whichever one, and it can't be done/);
  assert.deepEqual([leftWords(0), leftWords(1), leftWords(7)], ["None of them left with what they had asked for.", "One of them left with what they had asked for.", "All seven left with what they had asked for."]);
  const { b } = ownField(CONTENT, { sheet: SHEET, cut: [] });
  assert.equal(endWords({ lifted: [], won: null }, { b }), "");
  assert.equal(endWords({ lifted: b.names.slice(1), won: null }, { b }), "One room still standing.");
  assert.equal(endWords({ lifted: [], won: { papers: 4, spare: null, glad: 6 } }, { b }), "They found every room with four papers, and couldn't have with one fewer. Six of them left with what they had asked for.");
});
