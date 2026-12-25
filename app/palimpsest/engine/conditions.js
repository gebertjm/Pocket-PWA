// What is true of the rooms as they stand: warm, powered, daylit, dark. Always
// worked out, never saved. Pipes and wires go through walls; light goes through
// doors. Worked out in order (light and warmth, then power, then darkness), and
// each step reads only the ones before it, so there is one answer.
import { beside, beyond, through } from "./grid.js";

// From each source to the rooms beside it, and on through those that conduct.
function spread(content, plan, sources) {
  const from = new Map(sources.map((room) => [room, null]));
  for (const room of from.keys()) {
    if (from.get(room) && !content.plates[room.plate].conducts) continue;
    for (const next of beside(plan, room)) if (!from.has(next)) from.set(next, room);
  }
  return from;
}

// Lit by a window of its own, not by light spilling in.
export const daylit = (plan, room) => room.windows.some((w) => !plan.on(beyond(w.at, w.side)));

// `running(plate)` says whether a room that has to be started has been.
export function conditions(content, plan, running = () => true) {
  const emits = (kind) => plan.rooms.filter((r) => content.plates[r.plate].emits === kind);
  // Each is a Map from a room to where it comes from (null: itself).
  const warm = spread(content, plan, emits("warm"));
  // Warm enough to make power, but standing idle.
  const idle = new Set(emits("powered").filter((r) => warm.has(r) && !running(r.plate)));
  const powered = spread(content, plan, emits("powered").filter((r) => warm.has(r) && !idle.has(r)));
  const lit = new Map(plan.rooms.filter((r) => daylit(plan, r)).map((r) => [r, null]));
  for (const room of [...lit.keys()]) for (const door of room.doors) {
    const next = through(plan, door);
    if (next && !lit.has(next)) lit.set(next, room);
  }
  const dark = new Map(plan.rooms.filter((r) => !lit.has(r)).map((r) => [r, null]));
  return { warm, powered, lit, dark, idle };
}

// Whether a room has what it needs. Rooms that need nothing always work.
export function works(content, now, room) {
  const { needs } = content.plates[room.plate];
  return !needs || now[needs].has(room);
}
