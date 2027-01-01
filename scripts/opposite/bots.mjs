// Plays a great many days by the rules, to see how often a plan works out. This is about the
// drafting alone: what the evenings ask for is in the spoiler file.
//   node scripts/opposite/bots.mjs [days]
import { ROOM } from "../../app/opposite/deck.js";
import { CELLS, WIDE, beside, colOf, cellAt, distances, floorOf, goThrough, goTo, newDay, offerAt, openWall, pathTo, take, unlock, wallsHere, wayOut } from "../../app/opposite/plan.js";

// What a player with a plan would do next: one who goes for the windows in `goal`, and picks
// what keeps the way open. It's { cell, way } to go to, with `wall` if it's to be opened there
// or `pick` for the place on the dial. Null if there's nothing more to do.
// `likes(id, cell)` is for a room it would rather have there than any other.
export function nextMove(day, goal, { skilled = true, roll = Math.random, likes = () => false } = {}) {
  const left = () => goal.filter((cell) => !day.came.includes(cell));
  const gap = (a, b) => { const up = floorOf(b) - floorOf(a); return Math.abs(colOf(a) - colOf(b)) + (up < 0 ? -up * 2.2 : up * 1.3); };
  if (!left().length || day.light < 1) return null;
  {
    const far = distances(day);
    const doors = [];
    for (const [cell, steps] of far) for (const way of ["L", "R", "U"]) {
      const out = wayOut(day, cell, way);
      if (!out || out.built || steps >= day.light) continue;
      const offer = offerAt(day, cell, way);
      if (offer.locked && day.keys < 1) continue;
      doors.push({ cell, way, to: out.to, offer, steps, worth: steps * 0.7 + Math.min(...left().map((g) => gap(out.to, g))) * 1.6 + (offer.locked ? 1.5 : 0) - (steps < 2 && !offer.locked && offer.rooms.some((r) => likes(r.id, out.to) && ROOM[r.id].cost <= day.fuses) ? 8 : 0) });
    }
    if (!doors.length || (skilled && day.walls > 0 && doors.every((d) => Math.min(...left().map((g) => gap(d.to, g))) > 3))) {
      // A wall, where it helps most.
      const walls = [];
      if (day.walls > 0) for (const [cell, steps] of far) for (const way of wallsHere(day, cell)) { const to = beside(cell, way); if (steps < day.light && !day.rooms[to]) walls.push({ cell, way, to, worth: steps * 0.7 + Math.min(...left().map((g) => gap(to, g))) * 1.6 }); }
      if (walls.length) {
        const wall = skilled ? walls.reduce((a, b) => (b.worth < a.worth ? b : a)) : walls[Math.floor(roll() * walls.length)];
        return { cell: wall.cell, way: wall.way, wall: true };
      }
      if (!doors.length) return null;
    }
    const door = skilled ? doors.reduce((a, b) => (b.worth < a.worth ? b : a)) : doors[Math.floor(roll() * doors.length)];
    const can = [0, 1, 2].filter((i) => door.offer.rooms[i] && ROOM[door.offer.rooms[i].id].cost <= day.fuses);
    const value = (i) => {
      const { id, doors: ways } = door.offer.rooms[i];
      const { gives, cost } = ROOM[id];
      let v = (gives.day ?? 0) * 0.25 + (gives.keys ?? 0) * (day.keys < 2 ? 1.6 : 0.5) + (gives.fuses ?? 0) * 0.5 - cost * 0.6 + (likes(id, door.to) ? 20 : 0);
      const rest = left().filter((g) => g !== door.to);
      if (!rest.length) return v;
      const next = rest.reduce((a, b) => (gap(door.to, b) < gap(door.to, a) ? b : a));
      const free = (way) => ways.includes(way) && beside(door.to, way) >= 0 && !day.rooms[beside(door.to, way)];
      const level = floorOf(next) === floorOf(door.to);
      if (floorOf(next) > floorOf(door.to) && free("U")) v += 4;
      if (colOf(next) < colOf(door.to) && free("L")) v += level ? 4 : 2;
      if (colOf(next) > colOf(door.to) && free("R")) v += level ? 4 : 2;
      return v + (free("L") ? 0.6 : 0) + (free("R") ? 0.6 : 0);
    };
    if (!can.length) return null;
    const pick = skilled ? can.reduce((a, b) => (value(b) > value(a) ? b : a)) : can[Math.floor(roll() * can.length)];
    return { cell: door.cell, way: door.way, pick };
  }
}
export function play(goal, { seed = 1, number = 1, extra = {}, day = newDay(seed, number, extra), ...how } = {}) {
  for (let turns = 0; turns < 200; turns++) {
    const move = nextMove(day, goal, how);
    if (!move) break;
    for (const cell of pathTo(day, move.cell)) step(day, cell);
    if (move.wall) { if (!openWall(day, move.way)) break; continue; }
    if (offerAt(day, move.cell, move.way).locked) unlock(day, move.cell, move.way);
    if (!goThrough(day, move.way, move.pick)) break;
    take(day);
  }
  return { done: goal.every((cell) => day.came.includes(cell)), day };
}
function step(day, cell) { const way = ["L", "R", "U", "D"].find((w) => { const out = wayOut(day, day.at, w); return out?.built && out.to === cell; }); goTo(day, way); }

const at = (...list) => list.map(([col, floor]) => cellAt(col, floor));
export const PLANS = {
  "three in a row, 3 up": at([1, 3], [2, 3], [3, 3]),
  "a cross of five, 3 up": at([2, 2], [1, 3], [2, 3], [3, 3], [2, 4]),
  "a V of seven": at([0, 4], [1, 3], [2, 2], [3, 3], [4, 4], [1, 4], [3, 4]),
  "a window seven up": at([3, 7]),
  "the top, in the middle": at([2, 8]),
};
if (process.argv[1]?.endsWith("bots.mjs")) {
  const days = Number(process.argv[2] ?? 600);
  for (const [name, goal] of Object.entries(PLANS)) {
    const line = (o) => { let done = 0, built = 0, spare = 0; for (let i = 1; i <= days; i++) { const r = play(goal, { seed: i, ...o }); done += r.done; built += Object.keys(r.day.rooms).length; if (r.done) spare += r.day.light; } return `${Math.round((100 * done) / days)}% (${(built / days).toFixed(1)} rooms, ${(spare / Math.max(1, done)).toFixed(0)} light left)`; };
    console.log(name.padEnd(24), "planned", line({}), "| two walls", line({ extra: { walls: 2 } }), "| at random", line({ skilled: false }));
  }
  void CELLS; void WIDE;
}
