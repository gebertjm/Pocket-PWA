// SPOILERS. Staying up after evening: which rooms there are in the dark, who else is about in
// them, and when. It's plain data and sums, as plan.js is. docs/opposite/spoilers.md says what
// it's for.
import { DOOR, WIDE, beside, cellAt, colOf, floorOf, homeOf, mirrored, wayOut } from "./plan.js";

// The seven rooms she looks in at, in her order, and how long she stops in each. She goes a
// room at a time, as you do, along first and then up or down.
export const CALLS = Object.freeze(["larder", "stairs", "sewing", "linen", "darkroom", "lookout", "boxroom"]);
export const PAUSE = 2;
const along = (from, to) => { const way = []; let cell = from; while (colOf(cell) !== colOf(to)) way.push(cell += Math.sign(colOf(to) - colOf(cell))); while (floorOf(cell) !== floorOf(to)) way.push(cell += WIDE * Math.sign(floorOf(to) - floorOf(cell))); return way; };
const TRIP = [DOOR, ...Array(PAUSE).fill(DOOR)]; // where she is at each move of the night
export const DUE = Object.freeze(CALLS.map((id) => { TRIP.push(...along(TRIP.at(-1), homeOf(id))); const due = TRIP.length - 1; for (let i = 0; i < PAUSE; i++) TRIP.push(homeOf(id)); return due; })); // when she gets to each
Object.freeze(TRIP);
export const LONG = 54; // moves in a night, before it starts to get light
// Where she is, or -1 once she's finished.
export const whereabouts = (beat) => TRIP[beat] ?? -1;
export const hers = (night) => (night.out ? -1 : whereabouts(night.beat)); // and on one particular night
// The evening's over at nine, and every move takes ten minutes.
export const hourAt = (beat) => 21 + beat / 6;

// The windows that are to be lit if there's to be company on the roof: what's in the painting
// that hangs in some of the rooms.
export const TOWER = Object.freeze([cellAt(2, 1), cellAt(1, 3), cellAt(0, 5), cellAt(4, 8)]);
// And what the three pieces of needlework make, one over the other, as a front with its lamps lit.
const SEWN = [".###.", "#...#", "#####", "#...#", "#.#.#", "#.#.#", "#...#", "#####", ".###."].flatMap((row, i) => [...row].flatMap((v, col) => (v === "#" ? [cellAt(col, 8 - i)] : []))).sort((a, b) => a - b).join();
export const isSewn = (lit) => [...lit].sort((a, b) => a - b).join() === SEWN;
// Whether they were, in the house you're in, and nothing else but the front hall.
export const sitsOut = (night) => { const lit = litBy(night).filter((cell) => cell !== DOOR).join(); return [TOWER, mirrored(TOWER)].some((want) => want.join() === lit); };
// Whether she's out there. She is once her round's done, and `out` is a night when she doesn't
// go round at all: you know where to find her, and she knows that you do.
export const onRoof = (night) => (night.out || finished(night)) && sitsOut(night);
export const litBy = (night) => Object.keys(night.rooms).map(Number).filter((cell) => night.rooms[cell].lit).sort((a, b) => a - b);
export const HATCH = homeOf("ladder"); // and where the way up to it is

// What's there at night is the house as it stood the day before. `rooms` is that, or nothing if
// it wasn't kept, and then it's what's there every day. `made` is the rooms that have been
// walked through on other nights: they're left made up, wherever yesterday put nothing else.
export function newNight(rooms, right = {}, made = {}) {
  const own = Object.keys(rooms ?? {}).length ? rooms : Object.fromEntries(Object.entries(right).map(([id, doors]) => [homeOf(id), { id, doors, lit: false, right: true }]));
  const house = Object.fromEntries(Object.entries(own).map(([cell, { id, doors, lit, right: home }]) => [cell, { id, doors, lit: Boolean(lit), right: Boolean(home) }]));
  house[DOOR] ??= { id: "hall", doors: "LRU", lit: true, right: true };
  for (const [cell, { id, doors }] of Object.entries(made)) {
    if (!house[cell]) house[cell] = { id, doors, lit: false, right: false };
    else if (house[cell].id === id) house[cell].doors = both(house[cell].doors, doors);
  }
  return { at: DOOR, beat: 0, down: false, out: false, kept: [], went: [], rooms: house };
}
const both = (a, b) => [..."LRU"].filter((way) => a.includes(way) || b.includes(way)).join("");
// What there is to leave made up after a night, on top of what there was.
export const madeUp = (night, made = {}) => ({ ...made, ...Object.fromEntries(night.went.filter((cell) => cell !== DOOR && night.rooms[cell]).map((cell) => [cell, { id: night.rooms[cell].id, doors: night.rooms[cell].doors }])) });
// Whether a room's only there because it was walked through on another night.
export const madeHere = (life, cell) => { const r = life.night.rooms[cell]; return Boolean(r) && !r.right && Number(cell) !== DOOR && life.left?.[cell]?.id !== r.id; };
// How a night with her in it went, for her to say so in the morning: null if it wasn't one, or
// how far you got, or the first of the seven you weren't in.
export function howFar(kept) {
  if (!kept.length) return null;
  const missed = CALLS.findIndex((id, i) => !kept.includes(i));
  return missed < 0 ? { all: true } : missed > kept.at(-1) ? { to: CALLS[kept.at(-1)] } : { missed: CALLS[missed] };
}
// Only where there's a room is there a way, in the dark.
export const waysBy = (night, cell = night.at) => ["L", "R", "U", "D"].map((way) => wayOut(night, cell, way)).filter((out) => out?.built);
// How many moves it is to everywhere that can be got to, and the way to one of them.
export function movesTo(night, from = night.at) {
  const far = new Map([[from, 0]]);
  const by = new Map();
  for (const cell of far.keys()) for (const { to } of waysBy(night, cell)) if (!far.has(to)) { far.set(to, far.get(cell) + 1); by.set(to, cell); }
  return { far, way: (goal) => { if (!far.has(goal)) return null; const path = []; for (let cell = goal; cell !== from; cell = by.get(cell)) path.unshift(cell); return path; } };
}

// One move of the night: into the room at `to`, or standing still. Says what came of it, or
// null if there's no way there.
//   rang    which of the seven she's just come into, or -1
//   company whether you were in it
//   late    which of the seven you've come into just after her, or -1
//   near    which side of you she's on, when it's the next room, or "here" as she goes by
//   all     that was the last of the seven, and you'd been in every one
export function move(night, to = night.at) {
  const still = to === night.at;
  if (!still && (night.down || !waysBy(night).some((out) => out.to === to))) return null;
  return pass(night, to);
}
// Down to the cellar from the front hall, and back. It takes as long as any other room.
export function downstairs(night, down = true) { if (night.at !== DOOR || night.down === down) return null; night.down = down; return pass(night, night.at); }
function pass(night, to) {
  night.at = to;
  if (!night.went.includes(to)) night.went.push(to);
  night.beat += 1;
  const { beat } = night;
  const i = night.out ? -1 : DUE.indexOf(beat);
  const room = night.down ? null : night.rooms[to];
  const in2 = (k) => Boolean(room?.right && room.id === CALLS[k]);
  const company = i >= 0 && in2(i);
  if (company) night.kept.push(i);
  const last = night.out ? -1 : DUE.findLastIndex((due) => due < beat);
  const late = i < 0 && last >= 0 && in2(last) && !night.kept.includes(last) && beat - DUE[last] <= PAUSE + 1 ? last : -1;
  const her = hers(night);
  const near = night.down || her < 0 || company || late >= 0 ? "" : her === to ? "here" : ["L", "R", "U", "D"].find((way) => beside(to, way) === her) ?? "";
  return { rang: i, company, late, near, all: company && night.kept.length === CALLS.length, over: beat >= LONG };
}

// Whose bell's still swinging, or "".
export const swinging = (night) => (night.out ? "" : CALLS[DUE.findIndex((due) => night.beat >= due && night.beat <= due + PAUSE)] ?? "");
export const finished = (night) => night.out || night.beat >= DUE.at(-1); // nothing more will ring

// Whether somebody could look in at all seven with her, in this house, in one night: each has to
// be got to by the time she gets there, from the one before.
export function canKeep(night) {
  return CALLS.every((id, i) => { const from = i ? homeOf(CALLS[i - 1]) : DOOR; const far = movesTo(night, from).far.get(homeOf(id)); return night.rooms[homeOf(id)]?.right && far !== undefined && far <= DUE[i] - (i ? DUE[i - 1] : 0); });
}
