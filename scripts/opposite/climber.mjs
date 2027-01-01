// SPOILERS. Somebody who plays whole lives of the climb by the rules, to see that it can be
// done and how long it takes. docs/opposite/spoilers.md says what it's about.
//   node scripts/opposite/climber.mjs [lives]
import { ROOM } from "../../app/opposite/deck.js";
import { CELLS, DOOR, WIDE, belongsIn, callable, call, distances, floorOf, goThrough, goTo, homeOf, offerAt, openWall, pathTo, setLamp, take, unlock, wayOut } from "../../app/opposite/plan.js";
import * as story from "../../app/opposite/story.js";
import { nextMove } from "./bots.mjs";

export const TOP = homeOf("top");
const homes = Array.from({ length: CELLS }, (_, i) => i).filter((cell) => cell >= WIDE && belongsIn(cell) && cell !== TOP);
const rightCells = (day) => Object.entries(day.rooms).filter(([cell, r]) => r.right && Number(cell) !== DOOR).map(([cell]) => Number(cell));

// What it's after today, in order.
export function goalOf(life) {
  const ask = story.ASKS[life.asked];
  if (!ask) return [TOP];
  if (ask.one?.length) return ask.one;
  return homes.filter((cell) => !life.day.rooms[cell]?.right);
}
// Its next move, as nextMove gives it, with `call` for a room that's called to the door first.
// Somebody who `knows` goes by the clocks they've read, and anybody else takes what comes.
export function climb(life, { knows = true } = {}) {
  const { day } = life;
  const goal = goalOf(life);
  const known = (id) => knows && life.clocks.includes(id);
  const likes = (id, cell) => id === "top" || (known(id) && homeOf(id) === cell);
  const move = nextMove(day, goal, { likes }) ?? (goal.length < 9 ? nextMove(day, homes, { likes }) : null);
  if (!move || move.wall) return move;
  const want = belongsIn(beyond(day, move));
  if (known(want) && callable(day, move.cell, move.way, [want]).length && ROOM[want].cost <= day.fuses) return { ...move, call: want };
  return move;
}
const beyond = (day, { cell, way }) => wayOut(day, cell, way).to;
// Which windows it wants lit this evening.
export function lampsFor(life) {
  const ask = story.ASKS[life.asked];
  const right = rightCells(life.day);
  // Any one will do, so the nearest.
  const far = distances(life.day);
  if (ask?.id === "clocks") return right.filter((cell) => far.has(cell)).sort((x, y) => far.get(x) - far.get(y)).slice(0, 1);
  if (ask?.id === "house") return right.length >= story.MANY ? right : [];
  return ask?.one ?? [];
}
export const walk = (day, cell) => { for (const next of pathTo(day, cell) ?? []) { const way = ["L", "R", "U", "D"].find((w) => { const out = wayOut(day, day.at, w); return out?.built && out.to === next; }); if (!goTo(day, way)) return false; } return day.at === cell; };
// Plays a day out and lights what it can. Says whether it got to wind the clock.
export function spend(life, how = {}) {
  const { day } = life;
  const arrive = () => { take(day); story.readClock(life, day.rooms[day.at].id); };
  for (const cell of rightCells(day)) if (distances(day).get(cell) === 0) { walk(day, cell); arrive(); }
  for (let turns = 0; turns < 150; turns++) {
    const move = climb(life, how);
    if (!move || !walk(day, move.cell)) break;
    if (move.wall) { if (!openWall(day, move.way)) break; continue; }
    if (offerAt(day, move.cell, move.way).locked) unlock(day, move.cell, move.way);
    const pick = move.call ? call(day, move.cell, move.way, move.call) : move.pick;
    if (!goThrough(day, move.way, pick)) break;
    arrive();
    if (story.canWind(life)) return true;
  }
  const want = lampsFor(life);
  for (const cell of want) if (day.rooms[cell] && (distances(day).get(cell) ?? 99) <= day.light && walk(day, cell)) setLamp(day, true);
  if (story.ASKS[life.asked]?.id === "house") { const lit = want.filter((c) => day.rooms[c]?.lit); if (lit.length < story.MANY) for (const c of lit) setLamp(day, false, c); }
  return false;
}
// From the morning the climb begins to the end of it.
export function wholeClimb(seed, { knows = true, most = 120, clocks = [], each = () => {} } = {}) {
  const life = story.fresh(seed);
  Object.assign(life, { asked: story.CLIMB, number: 8, nights: 8, things: ["pencil", "servicekey", "dial", "jemmy"], clocks: [...clocks], step: ["photograph"] });
  const at = {};
  while (!life.home && life.number < most) {
    story.morning(life);
    while (life.step.length) story.takeStep(life);
    // Anybody has it by the time it's been asked about and answered.
    const wound = spend(life, { knows: knows || life.things.includes("watch") });
    if (wound) story.wind(life); else story.evening(life);
    at[life.asked] ??= life.number - 8;
    each(life);
  }
  return { life, days: life.number - 8, at, done: Boolean(life.home) };
}
if (process.argv[1]?.endsWith("climber.mjs")) {
  const lives = Number(process.argv[2] ?? 200);
  for (const knows of [true, false]) {
    const all = Array.from({ length: lives }, (_, i) => wholeClimb(i * 7919 + 3, { knows }));
    const mid = (f) => all.map(f).sort((a, b) => a - b)[Math.floor(lives / 2)];
    const days = all.map((r) => r.days).sort((a, b) => a - b);
    console.log(knows ? "knows " : "learns", `done ${all.filter((r) => r.done).length}/${lives}`, `days: middle ${mid((r) => r.days)}, nine in ten ${days[Math.floor(lives * 0.9)]}, worst ${days.at(-1)}`, "answered on day", JSON.stringify(Object.fromEntries([6, 7, 8, 9].map((n) => [n, mid((r) => r.at[n] ?? 999)]))), `rooms home ${mid((r) => Object.keys(r.life.right).length)}`);
  }
  void floorOf;
}
