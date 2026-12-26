// SPOILERS. How different players get on with Bare Ground's rules: from one who
// doesn't look to one who sees some lifts ahead.
import { otherwise } from "../../app/palimpsest/engine/bare.js";

export function chance(seed = 7) {
  let s = seed;
  return () => (s = (s * 48271) % 2147483647) / 2147483647;
}
const pick = (list, rnd) => list[Math.floor(rnd() * list.length)];

// The habit of not breaking what a standing room still needs and has.
export function harmless(b, mask) {
  const all = b.lifts(mask);
  const ok = all.filter((i) => {
    const rest = b.without(mask, i);
    return b.names.every((_, j) => j === i || !((mask >> j) & 1) || !b.ready(mask, j) || b.ready(rest, j));
  });
  return ok.length ? ok : all;
}
// Asking of each room by itself: could this one still go, one day? Every other
// room's job is left out of it, which is as much as anybody can hold in mind.
export function hopeful(b, mask) {
  const all = b.lifts(mask);
  const ok = all.filter((i) => !b.hopeless(b.without(mask, i)).length);
  return ok.length ? ok : all;
}
const cheapest = (b, mask, list) => { const least = Math.min(...list.map((i) => b.price(mask, i))); return list.filter((i) => b.price(mask, i) === least); };

// The least that `deep` more lifts could cost; a dead end is as bad as can be.
function ahead(b, mask, deep) {
  if (!mask || !deep) return 0;
  return Math.min(1000, ...b.lifts(mask).map((i) => b.price(mask, i) + ahead(b, b.without(mask, i), deep - 1)));
}
const planner = (deep, from = (b, mask) => b.lifts(mask)) => (b, mask, rnd) => {
  const cost = from(b, mask).map((i) => [i, b.price(mask, i) + ahead(b, b.without(mask, i), deep - 1)]);
  const least = Math.min(...cost.map(([, c]) => c));
  return pick(cost.filter(([, c]) => c === least).map(([i]) => i), rnd);
};

export const PLAYERS = {
  "Lifts anything it can": (b, mask, rnd) => pick(b.lifts(mask), rnd),
  "Always the cheapest lift": (b, mask, rnd) => pick(cheapest(b, mask, b.lifts(mask)), rnd),
  "Breaks nothing still needed": (b, mask, rnd) => pick(harmless(b, mask), rnd),
  "The same, and the cheapest": (b, mask, rnd) => pick(cheapest(b, mask, harmless(b, mask)), rnd),
  "Looks five lifts ahead": planner(5),
  "Asks of each room: could it still go?": (b, mask, rnd) => pick(hopeful(b, mask), rnd),
  "The same, and the cheapest lift": (b, mask, rnd) => pick(cheapest(b, mask, hopeful(b, mask)), rnd),
  "The same, and looks three ahead": planner(3, hopeful),
};

// What it cost, or null for a dead end.
export function play(b, player, rnd) {
  let [mask, cost] = [b.full, 0];
  while (mask) {
    if (!b.lifts(mask).length) return null;
    const i = player(b, mask, rnd);
    cost += b.price(mask, i);
    mask = b.without(mask, i);
  }
  return cost;
}

// ---------- The cards ----------

export function* choose(list, n, from = 0) {
  if (!n) { yield []; return; }
  for (let i = from; i <= list.length - n; i++) for (const rest of choose(list, n - 1, i + 1)) yield [list[i], ...rest];
}
// Tries until the card is right. After each, the game shows another order that the
// lines allow, and leaves it on the table: this player chooses any lines that rule
// out everything shown so far.
export function tries(card, rnd, shows = true) {
  const sets = [...choose(card.lines, card.room)];
  const shown = [];
  for (let n = 1; ; n++) {
    const set = pick(shows ? sets.filter((s) => shown.every((l) => s.some((x) => !x.holds(l)))) : sets, rnd);
    const wrong = otherwise(card, [], shown, card.left(set));
    if (!wrong) return n;
    if (!wrong.again) shown.push(wrong.order);
  }
}
