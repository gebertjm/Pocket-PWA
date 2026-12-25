// What is true of the rooms as they stand: warm, cold, powered, daylit, dark,
// wet, aired. Always worked out, never saved. Pipes and wires go through walls;
// light and air go through doors. Worked out in order (light and warmth, then
// power, then darkness), and each step reads only the ones before it, so there
// is one answer.
import { beside, beyond, through } from "./grid.js";
import { overFlue, overPipe } from "./history.js";

// From each source to the rooms next to it, and on through those that conduct.
// Next to it means sharing a wall, or (for air) a pair of doors that meet.
const byDoors = (plan, room) => room.doors.map((door) => through(plan, door)).filter(Boolean);
// `carries`: whether Passages and Crossings carry it on here. Old pipes always
// do (engine/history.js): if one room over a run of them has it, all do, however
// that one came by it.
function spread(content, plan, sources, { near = beside, carries = true, pipes = [] } = {}) {
  const from = new Map(sources.map((room) => [room, null]));
  for (const room of from.keys()) {
    const on = !from.get(room) || (carries && content.plates[room.plate].conducts);
    for (const next of [...(on ? near(plan, room) : []), ...overPipe(plan, pipes, room)]) if (!from.has(next)) from.set(next, room);
  }
  return from;
}

// Lit by a window of its own, not by light spilling in.
export const daylit = (plan, room) => room.windows.some((w) => !plan.on(beyond(w.at, w.side)));

// Where warmth comes from when it's from an older sheet's chimney.
export const FLUE = { plate: null };

// `running(plate)` says whether a room that has to be started has been.
export function conditions(content, plan, running = () => true, pipes = [], flues = []) {
  const emits = (kind) => plan.rooms.filter((r) => content.plates[r.plate].emits === kind);
  // Each is a Map from a room to where it comes from (null: itself).
  const joins = (kind) => ({ carries: content.carries.includes(kind), pipes });
  const warm = spread(content, plan, emits("warm").filter((r) => running(r.plate)), joins("warm"));
  for (const room of plan.rooms) if (!warm.has(room) && overFlue(flues, room)?.lit) warm.set(room, FLUE);
  // Warm enough to make power, but standing idle.
  const idle = new Set(emits("powered").filter((r) => warm.has(r) && !running(r.plate)));
  const powered = spread(content, plan, emits("powered").filter((r) => warm.has(r) && !idle.has(r)), joins("powered"));
  const lit = new Map(plan.rooms.filter((r) => daylit(plan, r)).map((r) => [r, null]));
  for (const room of [...lit.keys()]) for (const door of room.doors) {
    const next = through(plan, door);
    if (next && !lit.has(next)) lit.set(next, room);
  }
  for (const kind of ["warm", "wet", "aired"]) for (const r of emits(kind)) if (!running(r.plate)) idle.add(r);
  const wet = spread(content, plan, emits("wet").filter((r) => !idle.has(r)), joins("wet"));
  const aired = spread(content, plan, emits("aired").filter((r) => !idle.has(r)), { near: byDoors, carries: content.carries.includes("aired") });
  const without = (has) => new Map(plan.rooms.filter((r) => !has.has(r)).map((r) => [r, null]));
  // A dynamo that is running shakes the walls it shares.
  const shaken = new Map(emits("powered").filter((r) => powered.has(r)).flatMap((r) => [[r, null], ...[...beside(plan, r)].map((o) => [o, r])]));
  return { warm, cold: without(warm), powered, lit, dark: without(lit), idle, wet, aired, dry: without(wet), still: without(aired), shaken, steady: without(shaken) };
}

// What a plate needs, as a list: nothing, one condition or several.
export const needsOf = (plate) => [].concat(plate.needs || []);

// Whether a room has what it needs. Rooms that need nothing always work.
export const works = (content, now, room) => needsOf(content.plates[room.plate]).every((kind) => now[kind].has(room));
