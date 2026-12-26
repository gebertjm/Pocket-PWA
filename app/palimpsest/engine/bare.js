// The rules of Bare Ground: a building that stands is taken down a room at a time,
// and cards are left for whoever comes next (content/bare.js has the buildings and
// the cards). Walking, warmth, power and light are the game's own.
import { conditions } from "./conditions.js";
import { SIDES, beyond, inside, layout, reachable } from "./grid.js";
import { facesOf, groundsOf } from "./grounds.js";
import { holds } from "./rules.js";

// ---------- Taking a building down ----------

// `entries`: { name: { plate, at, turn } }, without the first room, which stays.
// `jobs`: { name: { needs: [condition], when } }, what a room has to have when it
// goes, and anything else that has to be so (engine/rules.js).
// A state is a bit for each room that still stands. `same`: a building of the same
// rooms, whose facts can be used again. `cuts`: doorways that were cut in it.
export function building(content, start, entries, jobs, same = null, cuts = []) {
  const names = Object.keys(entries);
  const full = (1 << names.length) - 1;
  const has = (mask, i) => (mask >> i) & 1;
  const seen = same?.seen || new Map();
  const whole = layout(content, [start, ...Object.values(entries)], cuts);
  const first = reachable(whole);
  const shut = new Set(names.filter((_, i) => !first.has(whole.rooms[i + 1])));

  // Which rooms can be walked to, what is true of each, and how many doorways
  // stand open on nothing.
  function at(mask) {
    if (seen.has(mask)) return seen.get(mask);
    const ids = names.map((_, i) => i).filter((i) => has(mask, i));
    const plan = layout(content, [start, ...ids.map((i) => entries[names[i]])], cuts);
    const now = conditions(content, plan);
    const got = reachable(plan);
    const state = { walk: 0, open: 0, now: {}, bare: {}, facts: { plan: { ...plan, reach: got, now } } };
    plan.rooms.forEach((room, k) => {
      const open = room.doors.filter((d) => !plan.on(beyond(d.at, d.side))).length;
      state.open += open;
      if (!k) return;
      state.bare[ids[k - 1]] = open;
      const bit = 1 << ids[k - 1];
      // A place with no way in when everything stands is stepped into over a wall,
      // from bare ground.
      if (got.has(room) || (shut.has(names[ids[k - 1]]) && room.cells.some((c) => SIDES.some((s) => { const next = beyond(c, s); return inside(content, next) && !plan.on(next); })))) state.walk |= bit;
      for (const [kind, rooms] of Object.entries(now)) if (rooms.has(room)) state.now[kind] = (state.now[kind] || 0) | bit;
    });
    seen.set(mask, state);
    return state;
  }

  const ready = (mask, i, by = jobs) => (by[names[i]]?.needs || []).every((kind) => ((at(mask).now[kind] || 0) >> i) & 1) && holds(at(mask).facts, by[names[i]]?.when);
  // Why a room can't go, or null. Nobody may be left with no way in.
  function why(mask, i, by = jobs) {
    if (!has(mask, i)) return "gone";
    if (!((at(mask).walk >> i) & 1)) return "no way in";
    if (!ready(mask, i, by)) return "job";
    return cutOff(mask, i).length ? "cuts off" : null;
  }
  // The rooms that nobody could get to any more without this one.
  function cutOff(mask, i) {
    const rest = without(mask, i);
    const lost = at(mask).walk & rest & ~at(rest).walk;
    return names.map((_, k) => k).filter((k) => has(lost, k));
  }
  const memo = new Map();
  function lifts(mask, by = jobs) {
    if (by !== jobs) return names.map((_, i) => i).filter((i) => !why(mask, i, by));
    if (!memo.has(mask)) memo.set(mask, names.map((_, i) => i).filter((i) => !why(mask, i)));
    return memo.get(mask);
  }
  const without = (mask, i) => mask & ~(1 << i);
  // What a lift costs: a doorway standing open afterwards is one.
  const price = (mask, i) => at(without(mask, i)).open;
  // How many of a room's own doorways stand open already.
  const bare = (mask, i) => at(mask).bare[i];

  // Whether a room could still go one day, if no other had a job.
  const hopes = new Map();
  function hope(mask, i) {
    const key = mask * 32 + i;
    if (!hopes.has(key)) {
      const only = { [names[i]]: jobs[names[i]] };
      hopes.set(key, !why(mask, i, only) || lifts(mask, only).some((j) => j !== i && hope(without(mask, j), i)));
    }
    return hopes.get(key);
  }
  // The rooms that can't go any more, whatever is lifted next.
  const hopeless = (mask) => names.map((_, i) => i).filter((i) => has(mask, i) && jobs[names[i]] && !hope(mask, i));

  // What is left standing once these rooms have been lifted, in this order, and
  // how many doorways stood open in all. It stops at the first that couldn't go.
  function after(lifted) {
    const out = { mask: full, cost: 0, lifted: [] };
    for (const name of lifted) {
      const i = names.indexOf(name);
      if (i < 0 || why(out.mask, i)) break;
      out.cost += price(out.mask, i);
      out.mask = without(out.mask, i);
      out.lifted.push(name);
    }
    return out;
  }
  return { names, jobs, seen, full, at, ready, why, cutOff, lifts, without, price, bare, hopeless, after };
}

// A building of content/bare.js, with the ground it stands on and its rules. There
// is no tray here, so nothing adds to one.
const fields = new Map();
export function fieldOf(content, house) {
  if (!fields.has(house)) {
    const face = groundsOf(content).flatMap(facesOf).find((f) => f.sheet === house.id && f.truth?.[house.id]);
    const plates = Object.fromEntries(Object.entries(face.plates).map(([id, { moreTray, ...plate }]) => [id, plate]));
    fields.set(house, { ...house, content: { ...face, plates }, start: face.start, rooms: face.truth[house.id], b: building(face, face.start, face.truth[house.id], house.jobs) });
  }
  return fields.get(house);
}

// ---------- Cards ----------
// A card has lines that are all true of an order, and room for some of them. What
// a line says is written as data, and each word below is one kind of thing to say.
// An order is a row, or rooms of a building, or five places round a table: 0 the head,
// 1 and 2 the far pair, 3 and 4 the near pair, each pair left then right.
const ACROSS = [null, 2, 1, 4, 3];
const LEFT = [2, 0, 4, 1, null];
const RIGHT = [1, 3, 0, null, 2];
const at = (order, x) => order.indexOf(x);
const apart = (order, a, b) => Math.abs(at(order, a) - at(order, b));
const SAYS = {
  all: (order, list) => list.every((so) => says(order, so)),
  one: (order, list) => list.filter((so) => says(order, so)).length === 1,
  not: (order, so) => !says(order, so),
  next: (order, [a, b]) => apart(order, a, b) === 1,
  between: (order, [a, b, n]) => apart(order, a, b) === n + 1,
  amid: (order, [a, b, c]) => (at(order, b) - at(order, a)) * (at(order, c) - at(order, a)) < 0,
  before: (order, [a, b]) => at(order, a) < at(order, b),
  end: (order, a) => at(order, a) === 0 || at(order, a) === order.length - 1,
  from: (order, [a, n]) => at(order, a) >= n,
  at: (order, [a, ...places]) => places.includes(at(order, a)),
  west: (order, [a, b, east]) => east[at(order, a)] < east[at(order, b)], // never so of a place that isn't on the plan
  across: (order, [a, b]) => ACROSS[at(order, a)] === at(order, b),
  beside: (order, [a, b]) => LEFT[at(order, a)] === at(order, b) || RIGHT[at(order, a)] === at(order, b),
  faced: (order, a) => ACROSS[at(order, a)] !== null, // by somebody
  handed: (order, a) => RIGHT[at(order, a)] !== null, // somebody at their right hand
};
const says = (order, so) => Object.entries(so).every(([word, about]) => SAYS[word](order, about));
export const cardFrom = (raw) => ({ ...raw, lines: raw.lines.map((l) => ({ ...l, holds: (order) => says(order, l.so) })) });

export function* permutations(list) {
  if (list.length < 2) { yield list; return; }
  for (let i = 0; i < list.length; i++) for (const rest of permutations([...list.slice(0, i), ...list.slice(i + 1)])) yield [list[i], ...rest];
}
// Every order that these lines allow.
export const fits = (card, lines) => [...permutations([...card.answer])].filter((order) => lines.every((l) => l.holds(order)));

export const cardOf = (field, id) => ({ id, ...cardFrom(field.cards[id]), answer: field.content.puzzles[id].order.answer });

// Another way to take the lines chosen: { order, again }, or null if there's none.
// If one that has been `shown` would still do, it's that. Otherwise it's the order
// that agrees with most of the lines, because it says most about which are needed.
// `orders` are those that the lines chosen allow.
export function otherwise(card, chosen, shown = [], orders = fits(card, card.lines.filter((l) => chosen.includes(l.id)))) {
  const all = orders.filter((order) => String(order) !== String(card.answer));
  if (!all.length) return null;
  const was = shown.find((o) => all.some((order) => String(order) === String(o)));
  if (was) return { order: was, again: true };
  const agrees = (order) => card.lines.filter((l) => l.holds(order)).length;
  return { order: all.reduce((a, b) => (agrees(b) > agrees(a) ? b : a)), again: false };
}

// ---------- What is kept ----------
// { v, on, houses: { id: { read, lifted, best, cards: { id: { on, shown, done } } } } }:
// the building in hand; and of each, whether its letter has been read, the rooms
// lifted, in order, and the fewest doorways that it has been taken down with. Of a
// card, the lines on it, the wrong orders shown, and whether it has been left. What
// isn't so any more is dropped.

function cleanCard(card, raw) {
  const on = card.lines.map((l) => l.id).filter((id) => raw?.on?.includes?.(id)).slice(0, card.room);
  const things = String([...card.answer].sort());
  const shown = [...new Map((Array.isArray(raw?.shown) ? raw.shown : []).filter((o) => Array.isArray(o) && String([...o].sort()) === things && String(o) !== String(card.answer)).map((o) => [String(o), o.map(String)])).values()];
  return { on, shown, done: raw?.done === true && !otherwise(card, on) };
}
export function cleanBare(content, raw) {
  const all = content.bare.houses;
  const houses = Object.fromEntries(all.map((house) => {
    const field = fieldOf(content, house);
    const old = raw?.houses?.[house.id];
    const best = Number.isInteger(old?.best) && old.best > 0 && old.best < 1000 ? old.best : null;
    // In 1.49.0 there was one letter for all of it.
    const read = old?.read === true || (house === all[0] && raw?.read === true);
    return [house.id, { read, lifted: field.b.after(Array.isArray(old?.lifted) ? old.lifted : []).lifted, best, cards: Object.fromEntries(Object.keys(field.cards).map((id) => [id, cleanCard(cardOf(field, id), old?.cards?.[id])])) }];
  }));
  return { v: 1, on: openHouses(content, { houses }).find((h) => h.id === raw?.on)?.id ?? all[0].id, houses };
}

// The first building is open, and any other once the one before it has been taken
// down. That lasts, whatever is stood up again.
export const openHouses = (content, { houses }) => content.bare.houses.filter((_, i, all) => !i || houses[all[i - 1].id].best !== null);
// The buildings where there's still a card to write.
export const unwritten = (content, { houses }) => content.bare.houses.filter((h) => Object.values(houses[h.id].cards).some((c) => !c.done));
