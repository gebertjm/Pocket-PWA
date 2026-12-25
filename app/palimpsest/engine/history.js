// What an older sheet leaves in a newer one. Influence only goes forward, and
// only what lasts comes through: hollows in walls, pipes in the ground, and
// chimneys.
// This is the one door between two sheets, and nothing goes through it the
// other way: the older sheet's content doesn't know that there is a newer.
//
// Where both sheets are drafted (`content.beneath`), it is what stands on the
// older one now. Where only the newer is, a hollow comes from what is known to
// be true of the older, never from a guess.
import { SIDES, beside, beyond, hasOpening, layout, opposite, stand } from "./grid.js";

const facing = (side, turn) => SIDES[(SIDES.indexOf(side) + turn) % 4];

// Runs of old pipe: each a set of cells. Where a sheet has `pipes`, they are
// under its Passages and Crossings, and two that share a wall are joined.
export function pipesIn(older, sheet) {
  if (!older.pipes) return [];
  const plan = layout(older, sheet);
  const left = new Set(plan.rooms.filter((r) => older.plates[r.plate].conducts));
  const runs = [];
  for (const first of left) {
    const run = new Set([first]);
    for (const room of run) for (const next of beside(plan, room)) if (left.has(next)) run.add(next);
    for (const room of run) left.delete(room);
    runs.push(new Set([...run].flatMap((r) => r.cells.map(String))));
  }
  return runs;
}

// Rooms that stand over the same run of pipe, other than this one.
export const overPipe = (plan, pipes, room) => pipes.filter((run) => room.cells.some((c) => run.has(String(c)))).flatMap((run) => plan.rooms.filter((r) => r !== room && r.cells.some((c) => run.has(String(c)))));

// Chimneys: { id: the plate, at, lit }. One goes straight up from a cell of the
// room with the fire (`flue`), and whatever stands over that cell is warm while
// the fire is lit. `lit(plate)` says whether it is.
export const fluesIn = (older, sheet, lit) => sheet.filter((e) => older.plates[e.plate].flue).map((entry) => stand(older, entry)).flatMap((room) => older.plates[room.plate].flue.map((cell) => ({ id: room.plate, at: room.cells[cell], lit: lit(room.plate) })));
export const overFlue = (flues, room) => flues.find((f) => room.cells.some((c) => String(c) === String(f.at))) || null;

// The sides on which a room has a hollow in its wall. A hollow is as thick as
// the wall it's in, so it opens from either side of it.
export const hollowSides = (hollows, room) => hollows.filter((h) => h.id !== room.plate).flatMap(({ at, side }) => [{ at, side }, { at: beyond(at, side), side: opposite(side) }])
  .filter((w) => room.cells.some((c) => String(c) === String(w.at)) && !room.cells.some((c) => String(c) === String(beyond(w.at, w.side))) && !hasOpening(room.doors, w.at, w.side)).map((w) => w.side);

// The squares a plate's room stands on, on an older sheet.
export const placeIn = (older, sheet, plate) => sheet.filter((e) => e.plate === plate).flatMap((entry) => stand(older, entry).cells);

// Hollows in the walls of what stands on a sheet, as { id: the plate, at, side }.
export const hollowsIn = (older, sheet) => sheet.map((entry) => stand(older, entry)).flatMap((room) => (older.plates[room.plate].hiding || []).map(([cell, side]) => ({ id: room.plate, at: room.cells[cell], side: facing(side, room.turn) })));

// Hiding places left in the ground: { id, at, side }, the wall they are in as
// seen from inside. `solved(id)` says whether a puzzle is.
export function hidingPlaces(content, solved) {
  return Object.entries(content.puzzles).filter(([id, p]) => p.place && solved(id)).flatMap(([id, { place }]) => {
    const { older } = content;
    const { cells, turn } = stand(older, place.answer);
    return older.plates[place.answer.plate].hiding.map(([cell, side]) => ({ id, at: cells[cell], side: facing(side, turn) }));
  });
}

// Whether one of a room's walls has a hiding place in it. The wall is named as
// the plate has it, since that is how its drawing knows it.
export function hides(places, room, cell, side) {
  const faces = facing(side, room.turn);
  return places.some((p) => p.side === faces && String(p.at) === String(room.cells[cell]));
}
