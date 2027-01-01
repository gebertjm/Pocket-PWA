// The rules of a day in the house, with nothing in them about how it looks. A day is plain
// data that can be saved at any moment, and everything that happens is worked out from it.
//
// The front is 5 windows wide and 9 floors high. A cell counts along a floor from the left as
// you stand inside looking out of the back of it (the lowest x), and then up.
import { ROOM, ROOMS } from "./deck.js";

export const WIDE = 5;
export const TALL = 9;
export const CELLS = WIDE * TALL;
export const DOOR = 2; // the front hall, in the middle of the ground floor
export const LIGHT = 24; // rooms' worth of daylight in a day
export const START = { keys: 1, fuses: 2 };
// How likely a door is to be locked, by the floor it leads to.
const LOCKS = [0, 0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7];
export const WENT = 300; // the most rooms a day's record has
const DRAWN = 0.22; // how often a door has the room that belongs behind it, during the climb

export const colOf = (cell) => cell % WIDE;
export const floorOf = (cell) => Math.floor(cell / WIDE);
export const cellAt = (col, floor) => floor * WIDE + col;
// SPOILERS. Where a room belongs, and which room belongs in a cell, if there is one.
export const homeOf = (id) => { const { clock: [hours, minutes] } = ROOM[id]; return hours ? cellAt(hours - 1, minutes / 5) : DOOR; };
const HOMES = new Map(ROOMS.map(({ id }) => [homeOf(id), id]));
export const belongsIn = (cell) => HOMES.get(cell) ?? "";
const STEP = { L: -1, R: 1, U: WIDE, D: -WIDE };
const BACK = { L: "R", R: "L", U: "D", D: "U" };
export const back = (way) => BACK[way];
// The cell that way, or -1 where the house ends.
export function beside(cell, way) {
  if ((way === "L" && colOf(cell) === 0) || (way === "R" && colOf(cell) === WIDE - 1)) return -1;
  const to = cell + STEP[way];
  return to < 0 || to >= CELLS ? -1 : to;
}

// The same numbers for the same names, whatever order they're asked for in.
export function dice(...names) {
  let h = 2166136261;
  for (const c of names.join("/")) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// `extra` is what you've earned for good: { fuses, keys, light, walls, redraws, calls,
// unlocked: a floor, top: whether the way to the top is open }. With `right` it's a day of the
// climb: { room: its doors } for those that are where they belong, which are there from the
// start, and more may join them. `clock` is how much of the day has gone, from 0 to 1. It only
// ever goes forward: when you gain some daylight, what's left of the day goes more slowly.
export function newDay(seed, number, extra = {}) {
  const day = {
    seed, number, at: DOOR, light: LIGHT + (extra.light ?? 0), keys: START.keys + (extra.keys ?? 0), fuses: START.fuses + (extra.fuses ?? 0),
    walls: extra.walls ?? 1, redraws: extra.redraws ?? 0, calls: extra.calls ?? 0, unlocked: extra.unlocked ?? 1, climb: Boolean(extra.right), top: Boolean(extra.top), clock: 0, carry: "",
    rooms: { [DOOR]: { id: "hall", doors: "LRU", lit: true, took: true, right: Boolean(extra.right) } }, offers: {}, came: [DOOR],
    // Everywhere you go, in order, for the record (story.js); what's been rung (bells.js); and
    // whether there's a plate on the hall floor.
    went: [DOOR], rung: 0, swung: [], plate: Boolean(extra.plate),
  };
  for (const [id, doors] of Object.entries(extra.right ?? {})) day.rooms[homeOf(id)] = { id, doors, lit: false, took: false, right: true };
  return day;
}

// ---------- Ways about ----------
// Whether there's a way from a room, on its side of things.
const opens = (room, way) => Boolean(room) && room.doors.includes(way);
// What's that way from `cell`: null for a wall, or { to, way, built }. Along a floor both
// rooms need a door there. The back stairs go down wherever the room under them goes up.
export function wayOut(day, cell, way) {
  const to = beside(cell, way);
  const here = day.rooms[cell];
  if (to < 0 || !here) return null;
  const there = day.rooms[to];
  if (way === "D") return opens(there, "U") ? { to, way, built: true } : null;
  if (!opens(here, way)) return null;
  if (!there) return { to, way, built: false };
  return way === "U" || opens(there, BACK[way]) ? { to, way, built: true } : null;
}
export const waysOut = (day, cell = day.at) => ["L", "R", "U", "D"].map((way) => wayOut(day, cell, way)).filter(Boolean);

// How much daylight it takes to get to everything that's built, going by its doors. A room
// that's where it belongs is one you know your way through, and it takes none. `steps` is how
// many rooms it is, for saying how far.
const cost = (day, cell) => (day.rooms[cell].right ? 0 : 1);
function reach(day, from) {
  const far = new Map([[from, { light: 0, steps: 0, by: -1 }]]);
  const next = [from];
  while (next.length) {
    next.sort((a, b) => far.get(a).light - far.get(b).light || far.get(a).steps - far.get(b).steps);
    const cell = next.shift();
    const here = far.get(cell);
    for (const { to, built } of waysOut(day, cell)) {
      if (!built) continue;
      const light = here.light + cost(day, to);
      const old = far.get(to);
      if (old && (old.light < light || (old.light === light && old.steps <= here.steps + 1))) continue;
      far.set(to, { light, steps: here.steps + 1, by: cell });
      if (!next.includes(to)) next.push(to);
    }
  }
  return far;
}
export const distances = (day, from = day.at) => new Map([...reach(day, from)].map(([cell, { light }]) => [cell, light]));
export const stepsTo = (day, goal, from = day.at) => reach(day, from).get(goal)?.steps ?? null;
export function pathTo(day, goal, from = day.at) {
  const far = reach(day, from);
  if (!far.has(goal)) return null;
  const path = [];
  for (let cell = goal; cell !== from; cell = far.get(cell).by) path.unshift(cell);
  return path;
}

// ---------- What a door brings ----------
const turned = (doors) => doors.replace(/[LR]/g, (c) => BACK[c]);
const tidy = (doors) => [..."LRU"].filter((c) => doors.includes(c)).join("");
// The ways round that a room could stand, if you come into it by `way`.
export function fits(id, way) {
  const { doors } = ROOM[id];
  const ways = [...new Set([tidy(doors), tidy(turned(doors))])];
  // From below, any way round will do. Along a floor, it has to have a door to come in by; a
  // room with no doors of its own has just that one.
  if (way === "U") return ways;
  const into = BACK[way];
  const ok = ways.filter((d) => d.includes(into));
  return ok.length ? ok : [tidy(doors + into)];
}
// What's left to be had on a floor.
function pile(day, floor) {
  const used = {};
  for (const { id } of Object.values(day.rooms)) used[id] = (used[id] ?? 0) + 1;
  return ROOMS.filter(({ late, floors: [low, high] }) => (day.climb || !late) && floor >= low && floor <= high).flatMap(({ id, many }) => Array(Math.max(0, many - (used[id] ?? 0))).fill(id));
}
const TOP = homeOf("top");
// The ways round a room could stand behind a door, and one of them for certain.
const standsIn = (id, way, roll) => { const ways = fits(id, way); return { id, doors: ways[Math.floor(roll() * ways.length)] }; };
// Puts a room among three, where it does least harm: never in place of the only free one.
function slip(rooms, room, at) {
  const free = rooms.filter((r) => ROOM[r.id].cost === 0);
  const i = ROOM[room.id].cost > 0 && free.length === 1 && free[0] === rooms[at] ? (at + 1) % 3 : at;
  rooms[i] = room;
  return i;
}
// The three rooms at a door that hasn't been through yet, and whether it's locked. They're
// settled the first time anybody looks, and then they stay. The first costs nothing, so that
// there's always something to be had.
export function offerAt(day, cell, way) {
  const to = beside(cell, way);
  const key = `${cell}${way}`;
  const held = day.offers[key];
  if (held) {
    // One that's been used up by another door since is swapped for one that hasn't.
    const left = pile(day, floorOf(to));
    held.rooms.forEach((r, i) => {
      if (r.id === "corridor" || r.id === "top" || left.includes(r.id)) return;
      const roll = dice(day.seed, day.number, key, i, day.came.length);
      const pool = left.filter((id) => !held.rooms.some((h) => h.id === id) && (ROOM[r.id].cost > 0 || ROOM[id].cost === 0));
      const id = pool[Math.floor(roll() * pool.length)] ?? "corridor";
      held.rooms[i] = { id, doors: fits(id, way)[0] };
    });
    return held;
  }
  const roll = dice(day.seed, day.number, key);
  const locked = floorOf(to) > day.unlocked && roll() < LOCKS[floorOf(to)] && !(day.top && to === TOP);
  const cards = pile(day, floorOf(to));
  const rooms = [];
  for (let tries = 0; rooms.length < 3 && tries < 200; tries++) {
    const pool = rooms.length ? cards : cards.filter((id) => ROOM[id].cost === 0);
    const from = pool.length ? pool : ["corridor"];
    const id = from[Math.floor(roll() * from.length)];
    if (rooms.some((r) => r.id === id)) continue;
    rooms.push(standsIn(id, way, roll));
  }
  // Which place on the dial has the free one is anybody's guess.
  const turn = Math.floor(roll() * 3);
  const set = rooms.map((_, i) => rooms[(i + turn) % 3]);
  // During the climb, what belongs there is often one of them, and the top's always is.
  const home = belongsIn(to);
  if (day.climb && !set.some((r) => r.id === home) && (home === "top" ? day.top : cards.includes(home) && roll() < DRAWN)) slip(set, standsIn(home, way, roll), turn);
  day.offers[key] = { to, locked, rooms: set };
  return day.offers[key];
}
// Another three for a door, if there's a way to ask for them. None of them is one it had.
export function redraw(day, cell, way) {
  const had = offerAt(day, cell, way);
  if (day.redraws < 1 || had.locked) return null;
  day.redraws -= 1;
  const roll = dice(day.seed, day.number, `${cell}${way}`, "again", day.redraws);
  const old = had.rooms.map((r) => r.id);
  const cards = pile(day, floorOf(had.to)).filter((id) => !old.includes(id));
  const rooms = [];
  for (let tries = 0; rooms.length < 3 && tries < 300; tries++) {
    const pool = rooms.length ? cards : cards.filter((id) => ROOM[id].cost === 0);
    const id = pool[Math.floor(roll() * pool.length)] ?? "corridor";
    if (rooms.some((r) => r.id === id)) continue;
    rooms.push(standsIn(id, way, roll));
  }
  // The top's never sent away.
  if (old.includes("top")) slip(rooms, standsIn("top", way, roll), 0);
  had.rooms = rooms;
  return had;
}
// Which rooms could be called to a door, out of `known`, and calling one: says where on the
// dial it is.
export const callable = (day, cell, way, known) => { const { to, rooms, locked } = offerAt(day, cell, way); const left = pile(day, floorOf(to)); return locked || day.calls < 1 ? [] : known.filter((id) => left.includes(id) && !rooms.some((r) => r.id === id)); };
export function call(day, cell, way, id, at = 0) {
  if (!callable(day, cell, way, [id]).length) return null;
  const { rooms } = offerAt(day, cell, way);
  day.calls -= 1;
  const where = rooms[at].id === "top" ? (at + 1) % 3 : at;
  return slip(rooms, standsIn(id, way, dice(day.seed, day.number, `${cell}${way}`, "call")), where);
}

// ---------- What you can do ----------
// Each of these changes the day and says what came of it, or returns null if it can't be done.
export function unlock(day, cell, way) {
  const offer = offerAt(day, cell, way);
  if (!offer.locked || day.keys < 1) return null;
  day.keys -= 1;
  offer.locked = false;
  return offer;
}
function arrive(day, cell) {
  const much = cost(day, cell);
  day.at = cell;
  day.clock += (much * (1 - day.clock)) / Math.max(1, day.light);
  day.light = Math.max(0, day.light - much);
  if (!day.came.includes(cell)) day.came.push(cell);
  if (day.went.length < WENT) day.went.push(cell);
}
// Goes through a door to a room that's already there.
export function goTo(day, way) {
  const out = wayOut(day, day.at, way);
  if (!out?.built || day.light < cost(day, out.to)) return null;
  arrive(day, out.to);
  return { cell: out.to };
}
// Goes through a door to the room the dial's at, which stays for the rest of the day.
export function goThrough(day, way, pick) {
  const out = wayOut(day, day.at, way);
  if (!out || out.built || day.light < 1) return null;
  const offer = offerAt(day, day.at, way);
  const room = offer.rooms[pick];
  if (!room || offer.locked || ROOM[room.id].cost > day.fuses) return null;
  // It may have been used up since, by another door.
  if (!pile(day, floorOf(out.to)).includes(room.id) && !["corridor", "top"].includes(room.id)) return null;
  day.fuses -= ROOM[room.id].cost;
  const made = { id: room.id, doors: room.doors, lit: false, took: false, right: false };
  day.rooms[out.to] = made;
  arrive(day, out.to);
  // In the climb, one that's come to where it belongs is there for good, with a door each way.
  if (day.climb && homeOf(room.id) === out.to) { made.right = true; made.doors = tidy(`LR${made.doors}`); }
  return { cell: out.to, id: room.id, right: made.right };
}
// Takes what's in the room, the first time.
export function take(day) {
  const room = day.rooms[day.at];
  if (room.took) return null;
  room.took = true;
  const { gives } = ROOM[room.id];
  day.light += gives.day ?? 0;
  day.keys += gives.keys ?? 0;
  day.fuses += gives.fuses ?? 0;
  return Object.keys(gives).length ? gives : null;
}
// A wall you can open, so that a dead end isn't the end of the day.
export function wallsHere(day, cell = day.at) {
  const here = day.rooms[cell];
  return ["L", "R", "U"].filter((way) => {
    const to = beside(cell, way);
    return to >= 0 && !wayOut(day, cell, way) && (!here.doors.includes(way) || Boolean(day.rooms[to]));
  });
}
export function openWall(day, way) {
  if (day.walls < 1 || !wallsHere(day).includes(way)) return null;
  const here = day.rooms[day.at];
  const there = day.rooms[beside(day.at, way)];
  day.walls -= 1;
  here.doors = tidy(here.doors + way);
  if (there && way !== "U") there.doors = tidy(there.doors + BACK[way]);
  return { way };
}
// How far down the dumb waiter goes from a room: the floor of the last room under it, one
// over the other, that it stops at. -1 is the cellar, and null is no dumb waiter at all.
export function shaftFrom(day, cell = day.at) {
  const stops = (c) => Boolean(day.rooms[c]) && ROOM[day.rooms[c].id].well;
  if (!stops(cell)) return null;
  let c = cell;
  while (floorOf(c) > 0 && stops(c - WIDE)) c -= WIDE;
  return floorOf(c) === 0 ? -1 : floorOf(c);
}
export function setLamp(day, on, cell = day.at) { day.rooms[cell].lit = on; }

// ---------- Evening ----------
export const litWindows = (day) => Object.entries(day.rooms).filter(([, r]) => r.lit).map(([cell]) => Number(cell)).sort((a, b) => a - b);
export const mirrored = (cells) => cells.map((cell) => cellAt(WIDE - 1 - colOf(cell), floorOf(cell))).sort((a, b) => a - b);
// Whether every door there is leads nowhere new, or can't be paid for.
export function stuck(day) {
  if (day.light < 1) return true;
  if (day.walls > 0) return false;
  for (const [cell, far] of distances(day)) {
    if (far >= day.light) continue;
    for (const way of ["L", "R", "U"]) {
      const out = wayOut(day, cell, way);
      if (!out || out.built) continue;
      const offer = offerAt(day, cell, way);
      if (!offer.locked || day.keys > 0) return false;
    }
  }
  return true;
}
