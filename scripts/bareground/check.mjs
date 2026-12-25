// SPOILERS. Checks Bare Ground on paper: that the first building can be taken
// down by thinking, that each card has one answer, and what the end would need.
//   npm run check:bareground
import { pathToFileURL } from "node:url";
import { CONTENT } from "../../app/palimpsest/content/index.js";
import { standings } from "../palimpsest-checks.mjs";
import { WHERE } from "../palimpsest-clues.mjs";
import { building, solve } from "./lift.mjs";
import { CARDS, JOBS, ROOMS, START, WEATHER } from "./plan.mjs";
import { PLAYERS, chance, choose, fits, harmless, hopeful, play, tries } from "./players.mjs";

export const FIRST = building(CONTENT, START, ROOMS, JOBS);
const with_ = (jobs) => building(CONTENT, START, ROOMS, jobs, FIRST);
const without = (jobs, name) => Object.fromEntries(Object.entries(jobs).filter(([id]) => id !== name));

// The chance of an empty field for somebody who takes any lift that `by` allows.
export function odds(b, by) {
  const memo = new Map([[0, 1]]);
  const go = (mask) => {
    if (!memo.has(mask)) {
      const list = b.lifts(mask).length ? by(b, mask) : [];
      memo.set(mask, list.length ? list.reduce((n, i) => n + go(b.without(mask, i)), 0) / list.length : 0);
    }
    return memo.get(mask);
  };
  return go(b.full);
}

// The least and the most that taking it all down can come to, by some price.
function range(b, price) {
  const memo = new Map([[0, [0, 0]]]);
  const go = (mask) => {
    if (!memo.has(mask)) {
      const all = b.lifts(mask).map((i) => { const [lo, hi] = go(b.without(mask, i)); const p = price(mask, i); return [p + lo, p + hi]; });
      memo.set(mask, [Math.min(Infinity, ...all.map(([lo]) => lo)), Math.max(-Infinity, ...all.map(([, hi]) => hi))]);
    }
    return memo.get(mask);
  };
  return go(b.full);
}
export const byLift = () => range(FIRST, FIRST.price);
// Paying for a doorway once, when it first stands open, and not after every lift.
// A lift takes away the room's own open doorways and leaves its neighbours'.
export const once = () => range(with_({}), (mask, i) => {
  const rest = FIRST.without(mask, i);
  return FIRST.at(rest).open - FIRST.at(mask).open + FIRST.bare(mask, i);
});

function lifting() {
  const out = [];
  const s = solve(FIRST);
  if (!s.orders(FIRST.full)) return ["the building can't be taken down"];
  for (const [name, { needs, say }] of Object.entries(JOBS)) {
    if (!ROOMS[name]) out.push(`there's no ${name}`);
    if (!needs.length || !say) out.push(`${name} has no job, or no words for it`);
    if (solve(with_(without(JOBS, name))).orders(FIRST.full) < 1.25 * s.orders(FIRST.full)) out.push(`${name}'s job hardly matters`);
  }
  if (odds(FIRST, (b, m) => b.lifts(m)) > 0.05) out.push("anybody can do it by lifting whatever they can");
  if (odds(FIRST, harmless) > 0.3) out.push("it's enough not to break what is still needed");
  if (odds(FIRST, hopeful) < 1) out.push("it can't be reasoned out a room at a time");
  if (s.least(FIRST.full) + 6 > WEATHER) out.push("the weather leaves too little to spare");
  return out;
}

for (const card of Object.values(CARDS)) {
  const known = new Map();
  card.left = (set) => { const key = set.map((l) => l.id).join(); if (!known.has(key)) known.set(key, fits(card, set)); return known.get(key); };
}
export const right = (card, n = card.room) => [...choose(card.lines, n)].filter((set) => card.left(set).length === 1);
// The lines that look strongest: each time, the one that rules out most.
const tempting = (card) => { let set = []; while (set.length < card.room) set = card.lines.filter((l) => !set.includes(l)).map((l) => [...set, l]).sort((a, b) => card.left(a).length - card.left(b).length)[0]; return set; };

function cards() {
  const out = [];
  for (const [id, card] of Object.entries(CARDS)) {
    for (const l of card.lines) if (!l.holds(card.answer)) out.push(`${id}: "${l.text}" isn't so`);
    if (right(card, card.room - 1).length) out.push(`${id}: ${card.room - 1} lines are enough`);
    if (right(card).length !== 1) out.push(`${id}: ${right(card).length} choices are right`);
    if (card.left(tempting(card)).length === 1) out.push(`${id}: taking the strongest line each time is enough`);
  }
  return out;
}

// The end, as far as it can be tried now: which papers of the first story would
// have to be left for somebody to place its last rooms? It stops at the second
// arrangement, since one too many is all that the game has to show.
export function doubt(content, { rooms, clues }, limit = 2) {
  const stands = Object.fromEntries(Object.keys(rooms).map((r) => [r, standings(content, content.truth[content.sheet][rooms[r]].plate).filter((room) => clues.every((c) => c.of.join() !== r || c.holds({ [r]: room })))]));
  const order = Object.keys(rooms).sort((a, b) => stands[a].length - stands[b].length);
  let found = 0;
  const place = (all, taken) => {
    const next = order.find((r) => !all[r]);
    if (!next) { found++; return; }
    const ready = clues.filter((c) => c.of.length > 1 && c.of.includes(next) && c.of.every((r) => r === next || all[r]));
    for (const room of stands[next]) {
      if (found >= limit) return;
      if (room.cells.some((c) => taken.includes(String(c)))) continue;
      const now = { ...all, [next]: room };
      if (ready.every((c) => c.holds(now))) place(now, [...taken, ...room.cells.map(String)]);
    }
  };
  place({}, [String(content.start.at)]);
  return found;
}
export function papers() {
  const ids = [...new Set(WHERE.clues.filter((c) => c.source[0] === "document").map((c) => c.source[1]))];
  // What stands in the grass is there whatever anybody leaves.
  const enough = (set) => doubt(CONTENT, { rooms: WHERE.rooms, clues: WHERE.clues.filter((c) => c.source[0] !== "document" || set.includes(c.source[1])) }) === 1;
  const fewest = ids.map((_, n) => n + 1).find((n) => [...choose(ids, n)].some(enough));
  return { ids, fewest, ways: [...choose(ids, fewest)].filter(enough), of: [...choose(ids, fewest)].length };
}

export const faults = { lifting, cards };

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  const out = Object.entries(faults).flatMap(([part, f]) => f().map((line) => `${part}: ${line}`));
  const s = solve(FIRST);
  console.log(`The first building: ${s.orders(FIRST.full)} orders, ${byLift().join(" to ")} doorways, ${WEATHER} allowed.`);
  console.log(`  The best: ${s.best().join(", ")}.`);
  console.log(`  Paying for a doorway once and not after every lift: always ${[...new Set(once())].join(" to ")}.`);
  const share = (n) => `${(n * 100).toFixed(n && n < 0.1 ? 1 : 0)}%`.padStart(5);
  for (const [name, player] of Object.entries(PLAYERS)) {
    const rnd = chance();
    const got = Array.from({ length: 1000 }, () => play(FIRST, player, rnd)).filter((c) => c !== null).sort((a, b) => a - b);
    console.log(`  ${name.padEnd(40)}empties it ${share(got.length / 1000)}, in the weather ${share(got.filter((c) => c <= WEATHER).length / 1000)}${got.length ? `, middle cost ${got[got.length >> 1]}` : ""}`);
  }
  for (const [id, card] of Object.entries(CARDS)) {
    const middle = (shows) => { const rnd = chance(3); return Array.from({ length: 400 }, () => tries(card, rnd, shows)).sort((a, b) => a - b)[200]; };
    console.log(`The card for ${id}: ${card.room} of ${card.lines.length} lines, ${right(card).length} right choice in ${[...choose(card.lines, card.room)].length}: ${right(card).map((set) => set.map((l) => l.id).join(", ")).join(" or ")}.`);
    console.log(`  Tries for somebody who only uses what the game shows after each: ${middle(true)}. For a guesser: ${middle(false)}.`);
  }
  const p = papers();
  console.log(`The end: ${p.fewest} of ${p.ids.length} papers are enough, ${p.ways.length} ways of ${p.of}: ${p.ways.map((w) => w.join(" + ")).join("; ")}.`);
  console.log(out.length ? out.join("\n") : "Nothing wrong.");
  process.exitCode = out.length ? 1 : 0;
}
