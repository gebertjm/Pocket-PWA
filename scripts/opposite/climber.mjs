// SPOILERS. Somebody who plays whole lives of the climb by the rules, to see that it can be
// done and how long it takes. docs/opposite/spoilers.md says what it's about.
//   node scripts/opposite/climber.mjs [lives]
import { ROOM } from "../../app/opposite/deck.js";
import { CELLS, DOOR, WIDE, belongsIn, beside, callable, call, distances, floorOf, goThrough, goTo, homeOf, offerAt, openWall, pathTo, setLamp, take, unlock, wallsHere, wayOut } from "../../app/opposite/plan.js";
import * as story from "../../app/opposite/story.js";
import { ROUND, goUnder, pull } from "../../app/opposite/bells.js";
import { CALLS, DUE, HATCH, LONG, TOWER, canKeep, move, movesTo, newNight, onRoof, sitsOut } from "../../app/opposite/nights.js";
import { GROWN, OPENED, SEEN, TIN, isWished } from "../../app/opposite/threads.js";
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
// ---------- After the top ----------
const ALL = Array.from({ length: CELLS }, (_, i) => i).filter((cell) => cell !== DOOR);
// The first `n` of some rooms, with the ones that aren't home before the others, or after them.
const first = (day, cells, n, after = false) => { const home = cells.filter((cell) => day.rooms[cell].right); const not = cells.filter((cell) => !day.rooms[cell].right); return (after ? [...home, ...not] : [...not, ...home]).slice(0, n); };
// What it wants lit tonight, out of what's standing, and what it's still to build.
function planFor(life) {
  const { day } = life;
  const built = ALL.filter((cell) => day.rooms[cell]);
  const was = (life.last?.lit ?? []).filter((cell) => cell !== DOOR);
  const ask = story.asking(life)?.id;
  // Everything that isn't built and isn't far off, for as long as what's wanted can't be got to.
  const near2 = (light) => { const far = distances(day); return light.length && light.every((cell) => far.has(cell)) ? [] : ALL.filter((cell) => !day.rooms[cell] && cell < 3 * WIDE); };
  const lever = life.things.includes("lever");
  if (ask === "both") {
    const light = was.length >= 3 && was.every((cell) => day.rooms[cell]) ? was : rightCells(day).filter((cell) => distances(day).has(cell)).slice(0, 3);
    return { build: light.length < 3 ? near2([]) : near2(light), light };
  }
  if (ask === "between") {
    // The rooms that aren't home won't be here tomorrow, so they're lit on the first evening,
    // and the second one's are the rest.
    const rest = ALL.filter((cell) => !was.includes(cell));
    const far = distances(day);
    // Tonight's the second of them if it can be, and if not it's the first of another two.
    if (was.length === story.HALF) {
      const unbuilt = rest.filter((cell) => !day.rooms[cell]);
      // The lever sees to a room that's home and can't be got to, if what it's to leave out can.
      const ready = !unbuilt.length && rest.every((cell) => far.has(cell) || (day.rooms[cell].right && lever)) && (rest.every((cell) => far.has(cell)) || was.every((cell) => !day.rooms[cell]?.right || far.has(cell)));
      return { build: ready ? [] : unbuilt.length ? unbuilt : ALL.filter((cell) => !day.rooms[cell]), light: ready ? rest : first(day, built, story.HALF) };
    }
    return { build: ALL.filter((cell) => !day.rooms[cell]), light: first(day, built, story.HALF) };
  }
  if (ask === "wait") {
    const near = first(day, built.filter((cell) => distances(day).has(cell) || (lever && day.rooms[cell].right)).reverse(), story.YEARS - 1, true);
    return { build: near.length < story.YEARS - 1 ? ALL.filter((cell) => !day.rooms[cell]) : [], light: near };
  }
  return { build: [], light: [] };
}
// A day after the top, with the lamp seen to in every room that won't be come back to.
export function laterDay(life) {
  const { day } = life;
  const arrive = () => { take(day); story.readClock(life, day.rooms[day.at].id); };
  const tend = () => { for (const cell of rightCells(day)) if (!day.rooms[cell].took && distances(day).get(cell) === 0) { walk(day, cell); arrive(); } };
  tend();
  for (let turns = 0; turns < 150; turns++) {
    const { build } = planFor(life);
    if (!build.length) break;
    const likes = (id, cell) => homeOf(id) === cell;
    const move = nextMove(day, build, { likes });
    if (!move || !walk(day, move.cell)) break;
    if (move.wall) { if (!openWall(day, move.way)) break; continue; }
    if (offerAt(day, move.cell, move.way).locked) unlock(day, move.cell, move.way);
    const want = belongsIn(beyond(day, move));
    const pick = want && callable(day, move.cell, move.way, life.clocks.includes(want) ? [want] : []).length && ROOM[want].cost <= day.fuses ? call(day, move.cell, move.way, want) : move.pick;
    if (!goThrough(day, move.way, pick)) break;
    arrive();
    if (!day.rooms[day.at].right && day.rooms[day.at]) setLamp(day, true);
    tend();
  }
  const { light } = planFor(life);
  const shut = (cell) => !distances(day).has(cell);
  if (life.things.includes("lever") && light.some((cell) => shut(cell) && !day.rooms[cell].lit)) story.pullLever(life);
  // Out with what isn't wanted and on with what is, as far as the daylight goes.
  const wrong = () => ALL.filter((cell) => day.rooms[cell] && day.rooms[cell].lit !== light.includes(cell) && (distances(day).get(cell) ?? 99) <= day.light);
  for (let next = wrong(); next.length; next = wrong()) { const far = distances(day); next.sort((a, b) => far.get(a) - far.get(b)); walk(day, next[0]); setLamp(day, light.includes(next[0])); }
}
// From the morning after the first ending to the last one.
export function toTheEnd(life, { most = 120, each = () => {} } = {}) {
  const from = life.number;
  const at = {};
  while (life.home < story.MET && life.number - from < most) {
    story.morning(life);
    if (life.ring) story.answerPhone(life);
    while (life.step.length) story.takeStep(life);
    if (life.asked >= story.LAST) { if (story.throwSwitch(life).came === "goes") { story.turnOff(life); each(life); story.meet(life); each(life); break; } } else laterDay(life);
    story.evening(life);
    at[life.asked] ??= life.number - from;
    each(life);
  }
  return { life, days: life.number - from, at, done: life.home === story.MET };
}
// ---------- The bells ----------
const STOPS = ROUND.map(homeOf);
// What the house still wants before somebody can go round all nine in order: doors a room
// hasn't got, as [cell, way], and rooms that aren't there, as { cell: the doors it needs }. It
// goes by the cheapest way between each and the next, counting what it'd take to make one.
function roundNeeds(day) {
  const doors = new Map();
  const build = new Map();
  const ask = (cell, way) => { const r = day.rooms[cell]; if (!r) build.set(cell, (build.get(cell) ?? "") + way); else if (!r.doors.includes(way)) doors.set(`${cell}${way}`, [cell, way]); };
  const hop = (a, b, way) => { if (way === "U") ask(a, "U"); else if (way === "D") ask(b, "U"); else { ask(a, way); ask(b, way === "L" ? "R" : "L"); } };
  const price = (a, b, way) => {
    const lacks = (cell, w) => { const r = day.rooms[cell]; return r ? (r.doors.includes(w) ? 0 : 5) : w === "U" ? 1 : 0.2; };
    const r = day.rooms[b];
    return (r ? (r.right ? 0.01 : 1) : 2.5) + (way === "U" ? lacks(a, "U") : way === "D" ? lacks(b, "U") : lacks(a, way) + lacks(b, way === "L" ? "R" : "L"));
  };
  for (const [i, from] of STOPS.entries()) {
    const to = STOPS[i + 1] ?? DOOR;
    const far = new Map([[from, [0, -1, ""]]]);
    const open = new Set([from]);
    while (open.size) {
      const cell = [...open].reduce((a, b) => (far.get(b)[0] < far.get(a)[0] ? b : a));
      open.delete(cell);
      if (cell === to) break;
      for (const way of ["L", "R", "U", "D"]) { const next = beside(cell, way); if (next < 0) continue; const sum = far.get(cell)[0] + price(cell, next, way); if (sum < (far.get(next)?.[0] ?? 1e9)) { far.set(next, [sum, cell, way]); open.add(next); } }
    }
    for (let cell = to; cell !== from;) { const [, was, way] = far.get(cell); hop(was, cell, way); cell = was; }
  }
  return { doors: [...doors.values()], build };
}
const tripOf = (day) => STOPS.reduce((sum, from, i) => sum + (distances(day, from).get(STOPS[i + 1] ?? DOOR) ?? Infinity), distances(day).get(DOOR) ?? Infinity);
// Rings them all if it can today, and otherwise leaves the house readier for it. Says whether
// the door's open. With `rings` it stops after so many.
export function roundDay(life, { rings = STOPS.length } = {}) {
  const { day } = life;
  story.eat(life);
  const arrive = () => { take(day); story.readClock(life, day.rooms[day.at].id); };
  const tend = () => { for (const cell of rightCells(day)) if (!day.rooms[cell].took && distances(day).get(cell) === 0) { walk(day, cell); arrive(); } };
  tend();
  const tried = new Set();
  for (let turns = 0; turns < 80; turns++) {
    if (tripOf(day) <= day.light && STOPS.every((cell) => day.rooms[cell]?.right)) break;
    const far = distances(day);
    const near = (cell) => (far.get(cell) ?? 99) < day.light;
    const { doors, build } = roundNeeds(day);
    for (const cell of STOPS) if (!day.rooms[cell]) build.set(cell, build.get(cell) ?? "");
    const wall = day.walls > 0 && doors.find(([cell, way]) => near(cell) && day.rooms[cell].right && wallsHere(day, cell).includes(way));
    if (wall) { walk(day, wall[0]); openWall(day, wall[1]); continue; }
    const ways = [...far.keys()].filter(near).flatMap((cell) => ["L", "R", "U"].map((way) => [cell, way, wayOut(day, cell, way)])).filter(([cell, way, out]) => out && !out.built && !tried.has(`${cell}${way}`) && (!offerAt(day, cell, way).locked || day.keys > 0));
    const wanted = ways.filter(([, , out]) => build.has(out.to)).sort((a, b) => far.get(a[0]) - far.get(b[0]))[0];
    // With no way to any of it, whatever's nearest to what's wanted.
    const gap = (cell) => Math.min(...[...build.keys()].map((to) => Math.abs((to % WIDE) - (cell % WIDE)) + Math.abs(floorOf(to) - floorOf(cell))));
    const next = wanted ?? (build.size ? ways.sort((a, b) => gap(a[2].to) - gap(b[2].to))[0] : null);
    if (!next) break;
    const [cell, way, out] = next;
    walk(day, cell);
    if (offerAt(day, cell, way).locked) unlock(day, cell, way);
    const home = belongsIn(out.to);
    const called = home && ROOM[home].cost <= day.fuses && callable(day, cell, way, life.clocks.includes(home) ? [home] : []).length ? call(day, cell, way, home) : null;
    const { rooms } = offerAt(day, cell, way);
    const needs = build.get(out.to) ?? "";
    const worth = ({ id, doors: has }) => (id === home ? 50 : 0) + [...needs].filter((w) => has.includes(w) || beside(out.to, w) === cell).length * 5 + has.length - ROOM[id].cost;
    const can = [0, 1, 2].filter((i) => ROOM[rooms[i].id].cost <= day.fuses);
    const pick = called ?? can.reduce((a, b) => (worth(rooms[b]) > worth(rooms[a]) ? b : a));
    if (!goThrough(day, way, pick)) { tried.add(`${cell}${way}`); continue; }
    arrive();
    tend();
  }
  if (tripOf(day) > day.light) return false;
  walk(day, DOOR);
  for (const cell of STOPS.slice(0, rings)) { if (!walk(day, cell)) return false; if (pull(life).opened) { walk(day, DOOR); return goUnder(life); } }
  return false;
}
// However many days that takes, from any morning on.
export function toTheBells(life, { most = 120, each = () => {} } = {}) {
  const from = life.number;
  while (life.under < 2 && life.number - from < most) {
    story.morning(life);
    if (life.ring) story.answerPhone(life);
    while (life.step.length) story.takeStep(life);
    roundDay(life);
    each(life);
    story.evening(life);
  }
  return { life, days: life.number - from, done: life.under === 2 };
}
// ---------- The nights ----------
// What a house still wants before all seven could be kept in it, as roundNeeds has it. Each has
// so many moves to be got to in, so a long way round won't do.
const LEGS = CALLS.map((id, i) => [i ? homeOf(CALLS[i - 1]) : DOOR, homeOf(id), DUE[i] - (i ? DUE[i - 1] : 0)]);
function nightNeeds(day, legs = LEGS) {
  const doors = new Map();
  const build = new Map();
  const lacks = (cell, w) => { const r = day.rooms[cell]; return r ? (r.doors.includes(w) ? 0 : r.right ? 4 : 7) : w === "U" ? 1 : 0.2; };
  const there = (cell) => { const r = day.rooms[cell]; return r ? 0.01 : belongsIn(cell) ? 2 : 2.5; };
  const ask = (cell, way) => { const r = day.rooms[cell]; if (!r) build.set(cell, (build.get(cell) ?? "") + way); else if (!r.doors.includes(way)) doors.set(`${cell}${way}`, [cell, way]); };
  for (const [from, to, most] of legs) {
    // The cheapest way to everywhere in each number of moves.
    let now = new Map([[from, { sum: 0, was: null }]]);
    let best = null;
    for (let n = 1; n <= most; n++) {
      const next = new Map();
      for (const [cell, step] of now) for (const way of ["L", "R", "U", "D"]) {
        const on = beside(cell, way);
        if (on < 0) continue;
        const sum = step.sum + there(on) + (way === "U" ? lacks(cell, "U") : way === "D" ? lacks(on, "U") : lacks(cell, way) + lacks(on, way === "L" ? "R" : "L"));
        if (sum < (next.get(on)?.sum ?? 1e9)) next.set(on, { sum, was: step, cell, way });
      }
      now = next;
      if (now.has(to) && now.get(to).sum < (best?.[1].sum ?? 1e9)) best = [to, now.get(to)];
    }
    for (let [cell, step] = best; step.was; cell = step.cell, step = step.was) { if (step.way === "U") ask(step.cell, "U"); else if (step.way === "D") ask(cell, "U"); else { ask(step.cell, step.way); ask(cell, step.way === "L" ? "R" : "L"); } }
  }
  for (const [, to] of legs) if (!day.rooms[to]) build.set(to, build.get(to) ?? "");
  return { doors: [...doors.values()], build };
}
// Spends a day on tomorrow night. Says whether it'll do.
export const layOut = (life) => buildFor(life, LEGS, () => canKeep(newNight(life.day.rooms, life.right, life.made)));
function buildFor(life, legs, done) {
  const { day } = life;
  story.eat(life);
  const arrive = () => { take(day); story.readClock(life, day.rooms[day.at].id); };
  const tend = () => { for (const cell of rightCells(day)) if (!day.rooms[cell].took && distances(day).get(cell) === 0) { walk(day, cell); arrive(); } };
  tend();
  const tried = new Set();
  for (let turns = 0; turns < 90 && !done(); turns++) {
    const far = distances(day);
    const near = (cell) => (far.get(cell) ?? 99) < day.light;
    const { doors, build } = nightNeeds(day, legs);
    const wall = day.walls > 0 && doors.filter(([cell, way]) => near(cell) && wallsHere(day, cell).includes(way)).sort((a, b) => Number(day.rooms[b[0]].right) - Number(day.rooms[a[0]].right))[0];
    if (wall) { walk(day, wall[0]); openWall(day, wall[1]); continue; }
    const ways = [...far.keys()].filter(near).flatMap((cell) => ["L", "R", "U"].map((way) => [cell, way, wayOut(day, cell, way)])).filter(([cell, way, out]) => out && !out.built && !tried.has(`${cell}${way}`) && (!offerAt(day, cell, way).locked || day.keys > 0));
    const wanted = ways.filter(([, , out]) => build.has(out.to)).sort((a, b) => far.get(a[0]) - far.get(b[0]))[0];
    const gap = (cell) => Math.min(...[...build.keys()].map((to) => Math.abs((to % WIDE) - (cell % WIDE)) + Math.abs(floorOf(to) - floorOf(cell))));
    const next = wanted ?? (build.size ? ways.sort((a, b) => gap(a[2].to) - gap(b[2].to))[0] : null);
    if (!next) break;
    const [cell, way, out] = next;
    walk(day, cell);
    if (offerAt(day, cell, way).locked) unlock(day, cell, way);
    const home = belongsIn(out.to);
    const called = home && ROOM[home].cost <= day.fuses && callable(day, cell, way, life.clocks.includes(home) ? [home] : []).length ? call(day, cell, way, home) : null;
    const { rooms } = offerAt(day, cell, way);
    const needs = build.get(out.to) ?? "";
    const worth = ({ id, doors: has }) => (id === home ? 50 : 0) + [...needs].filter((w) => has.includes(w) || beside(out.to, w) === cell).length * 5 + has.length - ROOM[id].cost;
    const can = [0, 1, 2].filter((i) => ROOM[rooms[i].id].cost <= day.fuses);
    const pick = called ?? can.reduce((a, b) => (worth(rooms[b]) > worth(rooms[a]) ? b : a));
    if (!goThrough(day, way, pick)) { tried.add(`${cell}${way}`); continue; }
    arrive();
    tend();
  }
  return done();
}
// Goes round all seven on a night that's begun. Says whether that's the bolt.
export function keepRound(life) {
  const { night } = life;
  for (const [i, id] of CALLS.entries()) {
    while (night.at !== homeOf(id) || night.beat < DUE[i]) {
      const came = move(night, movesTo(night).way(homeOf(id))?.[0] ?? night.at);
      if (!came || came.over || (night.beat >= DUE[i] && !came.company)) return false;
      if (came.company) { story.noteCall(life, came.rang); if (came.all) return story.drawBolt(life) || life.late > 1; }
    }
  }
  return false;
}
// To the ladder room and out. Says whether anybody was there, or null if there's no getting to it.
export function upAtNight(life) {
  const { night } = life;
  for (const to of movesTo(night).way(HATCH) ?? [null]) if (to === null || !move(night, to) || night.beat >= LONG) return null;
  if (life.late < 2 || !night.rooms[HATCH].right) return null;
  story.goUp(life, onRoof(night));
  return onRoof(night);
}
// Has those windows lit this evening and nothing else, if it can, and a way up to the ladder
// room. Says whether it has.
export function paint(life, want = TOWER) {
  const { day } = life;
  const legs = [...want.filter((cell) => cell !== HATCH).map((cell) => [DOOR, cell, 14]), [DOOR, HATCH, 20]];
  buildFor(life, legs, () => { const far = distances(day); return legs.every(([, cell]) => far.has(cell)); });
  const wrong = () => ALL.filter((cell) => day.rooms[cell] && day.rooms[cell].lit !== want.includes(cell) && (distances(day).get(cell) ?? 99) <= day.light);
  for (let next = wrong(); next.length; next = wrong()) { const far = distances(day); next.sort((a, b) => far.get(a) - far.get(b)); walk(day, next[0]); setLamp(day, want.includes(next[0])); }
  return sitsOut(newNight(day.rooms)) && movesTo(newNight(day.rooms), DOOR).far.has(HATCH) && Boolean(day.rooms[HATCH].right);
}
// However many days all of that takes, from any morning after the lamp can be had.
export function toTheRoof(life, { most = 160, each = () => {} } = {}) {
  const from = life.number;
  const at = {};
  while (life.late < 4 && life.number - from < most) {
    story.morning(life);
    if (life.ring) story.answerPhone(life);
    while (life.step.length) story.takeStep(life);
    story.borrowLamp(life);
    if (life.late < 2) layOut(life); else paint(life);
    story.evening(life);
    if (story.stayUp(life)) { if (life.late < 2) keepRound(life); else if (sitsOut(life.night) || life.late < 3) upAtNight(life); }
    at[life.late] ??= life.number - from;
    each(life);
  }
  return { life, days: life.number - from, at, done: life.late === 4 };
}
// ---------- The long threads ----------
// Has exactly those windows lit, besides the hall's, if it can. Says whether it did.
export function lightUp(life, want) {
  const { day } = life;
  const legs = want.map((cell) => [DOOR, cell, 16]);
  buildFor(life, legs, () => { const far = distances(day); return want.every((cell) => far.has(cell)); });
  const wrong = () => ALL.filter((cell) => cell !== DOOR && day.rooms[cell] && day.rooms[cell].lit !== want.includes(cell) && distances(day).has(cell));
  for (let next = wrong(); next.length; next = wrong()) { walk(day, next[0]); setLamp(day, want.includes(next[0])); }
  return isWished({ lit: want }, [DOOR, ...want.filter((cell) => day.rooms[cell]?.lit)]);
}
// Builds a way to a place and goes there, if it can.
export function buildAt(life, cell = TIN) { const there = () => distances(life.day).has(cell); return buildFor(life, [[DOOR, cell, 20]], there) && walk(life.day, cell) !== false; }
// Takes them as far as `until`, a day at a time, from any morning after she's been met.
export function toTheThird(life, { until = SEEN, most = 80, each = () => {} } = {}) {
  const from = life.number;
  const at = {};
  while (life.deep < until && life.number - from < most) {
    story.morning(life);
    if (life.ring) story.answerPhone(life);
    while (life.step.length) story.takeStep(life);
    const { day } = life;
    if (!life.deep) {
      const pot = () => Object.keys(day.rooms).find((cell) => day.rooms[cell].id === "plants" && distances(day).has(Number(cell)));
      buildFor(life, [[DOOR, homeOf("plants"), 20]], () => pot() !== undefined);
      if (pot() !== undefined && walk(day, Number(pot())) !== false && story.lift(life) === "pear") { walk(day, DOOR); if (life.things.includes("servicekey")) story.leavePear(life); }
    } else if (life.deep === GROWN) {
      if (buildAt(life, TIN)) story.openTin(life);
    } else if (life.deep === OPENED) lightUp(life, life.wish.lit);
    story.evening(life);
    at[life.deep] ??= life.number - from;
    each(life);
  }
  return { life, days: life.number - from, at, done: life.deep >= until };
}
if (process.argv[1]?.endsWith("climber.mjs")) {
  const lives = Number(process.argv[2] ?? 200);
  for (const knows of [true, false]) {
    const all = Array.from({ length: lives }, (_, i) => wholeClimb(i * 7919 + 3, { knows }));
    const mid = (f) => all.map(f).sort((a, b) => a - b)[Math.floor(lives / 2)];
    const days = all.map((r) => r.days).sort((a, b) => a - b);
    console.log(knows ? "knows " : "learns", `done ${all.filter((r) => r.done).length}/${lives}`, `days: middle ${mid((r) => r.days)}, nine in ten ${days[Math.floor(lives * 0.9)]}, worst ${days.at(-1)}`, "answered on day", JSON.stringify(Object.fromEntries([6, 7, 8, 9].map((n) => [n, mid((r) => r.at[n] ?? 999)]))), `rooms home ${mid((r) => Object.keys(r.life.right).length)}`);
  }
  const all = Array.from({ length: lives }, (_, i) => toTheEnd(wholeClimb(i * 7919 + 3).life));
  const days = all.map((r) => r.days).sort((a, b) => a - b);
  console.log("beyond", `done ${all.filter((r) => r.done).length}/${lives}`, `days: middle ${days[Math.floor(lives / 2)]}, nine in ten ${days[Math.floor(lives * 0.9)]}, worst ${days.at(-1)}`, "answered on day", JSON.stringify(Object.fromEntries([10, 11, 12].map((n) => [n, all.map((r) => r.at[n] ?? 999).sort((a, b) => a - b)[Math.floor(lives / 2)]]))), `rooms home ${all.map((r) => Object.keys(r.life.right).length).sort((a, b) => a - b)[Math.floor(lives / 2)]}`);
  void floorOf;
}
