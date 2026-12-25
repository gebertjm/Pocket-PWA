// What an older sheet leaves in a newer one. Influence only goes forward, and
// only what lasts comes through; so far that is hiding places. They come from
// what is known to be true on the older sheet, never from a guess.
import { SIDES, stand } from "./grid.js";

// Hiding places left in the ground: { id, at, side }, the wall they are in as
// seen from inside. `solved(id)` says whether a puzzle is.
export function hidingPlaces(content, solved) {
  return Object.entries(content.puzzles).filter(([id, p]) => p.place && solved(id)).flatMap(([id, { place }]) => {
    const { older } = content;
    const { cells, turn } = stand(older, place.answer);
    return older.plates[place.answer.plate].hiding.map(([cell, side]) => ({ id, at: cells[cell], side: SIDES[(SIDES.indexOf(side) + turn) % 4] }));
  });
}

// Whether one of a room's walls has a hiding place in it. The wall is named as
// the plate has it, since that is how its drawing knows it.
export function hides(places, room, cell, side) {
  const faces = SIDES[(SIDES.indexOf(side) + room.turn) % 4];
  return places.some((p) => p.side === faces && String(p.at) === String(room.cells[cell]));
}
