// SPOILERS. Checks Bare Ground on paper: that every building can be taken down by
// thinking, that each card has one answer, that the machines can be shut down, that
// the end works for any house, and that there are words for all of it.
//   npm run check:bareground
import { pathToFileURL } from "node:url";
import { BARE } from "../../app/palimpsest/content/bare.js";
import { FAIR } from "../../app/palimpsest/content/index.js";
import { building, fits } from "../../app/palimpsest/engine/bare.js";
import { marksOf, papersOf, survey } from "../../app/palimpsest/engine/bare-end.js";
import { step } from "../../app/palimpsest/engine/puzzles.js";
import { answer, stuckWords } from "../../app/palimpsest/ui/bare-end.js";
import { PLACES, firstHouse } from "../epilogue/check.mjs";
import { solve } from "./lift.mjs";
import { fewest, houses } from "./house.mjs";
import { MACHINES } from "./machines.mjs";
import { farewells } from "./own.mjs";
import { BUILDINGS, CARDS } from "./plan.mjs";
import { PLAYERS, chance, choose, harmless, hopeful, play, tries } from "./players.mjs";

// The four buildings, ready to be taken down.
export const FIELDS = BUILDINGS.map((plan) => ({ ...plan, b: building(plan.content, plan.start, plan.rooms, plan.jobs) }));
export const FIRST = FIELDS[0].b;
const other = ({ content, start, rooms, b }, jobs) => building(content, start, rooms, jobs, b);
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
const anyhow = (b, mask) => b.lifts(mask);

// The least and the most that taking it all down can come to, by some price.
function range(b, price = b.price) {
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
export const byLift = (field = FIELDS[0]) => range(field.b);
// Paying for a doorway once, when it first stands open, and not after every lift.
// A lift takes away the room's own open doorways and leaves its neighbours'.
export const once = () => range(other(FIELDS[0], {}), (mask, i) => {
  const rest = FIRST.without(mask, i);
  return FIRST.at(rest).open - FIRST.at(mask).open + FIRST.bare(mask, i);
});

function lifting() {
  const out = [];
  for (const field of FIELDS) {
    const { id, b, rooms, jobs, weather } = field;
    const s = solve(b);
    const orders = s.orders(b.full);
    if (!orders) { out.push(`${id} can't be taken down`); continue; }
    for (const [name, job] of Object.entries(jobs)) {
      if (!rooms[name]) out.push(`${id}: there's no ${name}`);
      if (!(job.needs?.length || job.when) || !job.say) out.push(`${id}: ${name} has no job, or no words for it`);
      if (solve(other(field, without(jobs, name))).orders(b.full) < 1.25 * orders) out.push(`${id}: ${name}'s job hardly matters`);
    }
    if (odds(b, anyhow) > 0.05) out.push(`${id}: anybody can do it by lifting whatever they can`);
    if (odds(b, harmless) > 0.4) out.push(`${id}: it's enough not to break what is still needed`);
    if (odds(b, hopeful) < 1) out.push(`${id}: it can't be reasoned out a room at a time`);
    if (s.least(b.full) + 3 > weather) out.push(`${id}: the weather leaves too little to spare`);
  }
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

// The shortest way to shut a machine down, and whether it can be from everywhere
// that anybody can get to.
export function shutdown(machine) {
  const moves = [...new Set(machine.steps.map((s) => s.on))];
  const go = (state, on) => step(machine, state, on, () => true);
  const way = (from) => {
    const seen = new Map([[from, []]]);
    for (const [state, path] of seen) for (const on of state === machine.end ? [] : moves) { const { to } = go(state, on); if (!seen.has(to)) seen.set(to, [...path, on]); }
    return seen;
  };
  const all = way(machine.start);
  return { states: all.size, way: all.get(machine.end), stuck: [...all.keys()].filter((s) => !way(s).has(machine.end)), says: moves.every((on) => [...all.keys()].every((s) => s === machine.end || go(s, on).say)) };
}
function machines() {
  const out = [];
  for (const [id, machine] of Object.entries(MACHINES)) {
    const { way, stuck, says } = shutdown(machine);
    if (!way || way.length < 3) out.push(`${id} can't be shut down, or in too few moves`);
    if (stuck.length) out.push(`${id} can't be shut down any more from ${stuck}`);
    if (!says) out.push(`${id} has a move that says nothing`);
    if (!machine.card.length || !machine.say || !machine.does || !machine.leave || !machine.left) out.push(`${id} has no card, or too few words`);
  }
  for (const { id, machine, rooms } of BUILDINGS) if (machine && (!rooms[machine.room] || !MACHINES[machine.puzzle])) out.push(`${id}: there's no ${machine.room} to shut down`);
  return out;
}

// ---------- The end ----------

const enough = (content, sheet) => (set) => survey(content, sheet, set).done;
// How many papers are needed for a house, and how many ways there are.
export const needed = (content, sheet) => fewest(papersOf(content, sheet), enough(content, sheet));
// There's room for one more than that.
export const roomFor = (content, sheet) => needed(content, sheet).room + 1;

export function ending(list) {
  const out = [];
  for (const [name, sheet] of list) {
    const papers = papersOf(FAIR, sheet);
    const least = needed(FAIR, sheet);
    if (!least) { out.push(`${name}: not even all the papers are enough`); continue; }
    if (least.room < 2) out.push(`${name}: one paper is enough`);
    if (least.ways.length > least.of / 10) out.push(`${name}: nearly any papers will do`);
    // What the next surveyor worked out is the only house there can be.
    const set = papers.filter((_, i) => (least.ways[0] >> i) & 1);
    if (houses(FAIR, sheet, set, 2, 20000).length > 1) out.push(`${name}: there's another house that they'd have to rule out`);
    const f = farewells(sheet);
    if (!(f.best() >= 4)) out.push(`${name}: only ${f.best()} can leave with what they asked for`);
  }
  return out;
}
export const firsts = (places = PLACES) => places.map((place) => [place, firstHouse(place)]);

// ---------- Words ----------

function words() {
  const out = [];
  const all = [];
  const text = (x) => (typeof x === "string" ? all.push(x) : Object.values(x || {}).forEach(text));
  text([BARE, answer(FAIR, { papers: 3, spare: null }), answer(FAIR, { papers: 4, spare: "study" }), stuckWords(FAIR, 0, "passage"), stuckWords(FAIR, 3, "study")]);
  // It has to keep quiet about what the first game leaves for people to notice.
  for (const t of all) if (/eighth|\beight\b|1931|\bpencil(led)? note\b|second house/i.test(t)) out.push(`this gives something away: "${t.slice(0, 60)}"`);
  for (const { id, name, rooms, letter, rules, found, hidden, down, cards: list } of BARE.houses.map((h, i) => ({ ...h, rooms: BUILDINGS[i].rooms }))) {
    for (const room of Object.keys(rooms)) if (!found[room]) out.push(`${id}: nothing is said when ${room} goes`);
    for (const room of Object.keys(found)) if (!rooms[room]) out.push(`${id}: there's no ${room} to find anything in`);
    if (!rooms[hidden.room] || !hidden.name || !hidden.lines.length) out.push(`${id}: nothing is hidden in it`);
    if (!name || !letter.title || !letter.lines.length || !rules.length || !down) out.push(`${id} has no beginning, or no end`);
    for (const [card, { name: title, note }] of Object.entries(list)) if (!title || !note) out.push(`${id}: nobody asks for the card for ${card}`);
  }
  for (const w of FAIR.wishes) if (w.id !== "table" && !BARE.own.leave[w.id]?.glad) out.push(`${w.who} says nothing`);
  return out;
}

export const faults = { lifting, cards, machines, ending: () => ending(firsts()), words };

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  const share = (n) => `${(n * 100).toFixed(n && n < 0.1 ? 1 : 0)}%`.padStart(5);
  for (const field of FIELDS) {
    const { b, name, weather, machine } = field;
    const s = solve(b);
    console.log(`${name}: ${s.orders(b.full)} orders, ${byLift(field).join(" to ")} doorways, ${weather} allowed.`);
    console.log(`  The best: ${s.best().join(", ")}.`);
    if (machine) console.log(`  To shut down the ${machine.puzzle}: ${shutdown(MACHINES[machine.puzzle]).way.join(", ")}.`);
    console.log(`  Emptied by lifting anything ${share(odds(b, anyhow))}, by breaking nothing still needed ${share(odds(b, harmless))}, by asking of each room ${share(odds(b, hopeful))}.`);
    for (const [who, player] of Object.entries(PLAYERS)) {
      const rnd = chance();
      const n = /three|five/.test(who) ? 60 : 300;
      const got = Array.from({ length: n }, () => play(b, player, rnd)).filter((c) => c !== null).sort((x, y) => x - y);
      console.log(`    ${who.padEnd(40)}empties it ${share(got.length / n)}, in the weather ${share(got.filter((c) => c <= weather).length / n)}${got.length ? `, middle cost ${got[got.length >> 1]}` : ""}`);
    }
  }
  console.log(`Paying for a doorway once and not after every lift: always ${[...new Set(once())].join(" to ")}.`);
  for (const [id, card] of Object.entries(CARDS)) {
    const middle = (shows) => { const rnd = chance(3); return Array.from({ length: 400 }, () => tries(card, rnd, shows)).sort((a, b) => a - b)[200]; };
    console.log(`The card for ${id}: ${card.room} of ${card.lines.length} lines, ${right(card).length} right choice in ${[...choose(card.lines, card.room)].length}: ${right(card).map((set) => set.map((l) => l.id).join(", ")).join(" or ")}.`);
    console.log(`  Tries for somebody who only uses what the game shows after each: ${middle(true)}. For a guesser: ${middle(false)}.`);
  }
  console.log("The end, for each of the first houses:");
  for (const [place, sheet] of firsts()) {
    const least = needed(FAIR, sheet);
    const f = farewells(sheet);
    console.log(`  ${place}: ${least.room} of ${papersOf(FAIR, sheet).length} papers, ${least.ways.length} ways of ${least.of}; ${marksOf(FAIR, sheet).length} mark; ${f.best()} of 7 can leave glad`);
  }
  const out = Object.entries(faults).flatMap(([part, f]) => f().map((line) => `${part}: ${line}`));
  console.log(out.length ? out.join("\n") : "Nothing wrong.");
  process.exitCode = out.length ? 1 : 0;
}
