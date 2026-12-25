// The Trestle: a blank footprint in the journal where the player pencils
// outlines of rooms. Pure functions over { rooms, under }. Nothing here checks
// an outline against anything: it may lie over another, and no rule applies.
import { inside, signature, stand } from "./engine/grid.js";
import { tagOf } from "./engine/grounds.js";

export const OUTLINES_KEPT = 15;

// Each ground has a sheet of its own. The first is `trestle` in the notes; the
// others are in `trestles`, by name.
export const trestleOf = (notes, content) => { const { ground } = tagOf(content); return ground ? notes.trestles?.[ground] || emptyTrestle() : notes.trestle; };
export const withTrestle = (notes, content, trestle) => { const { ground } = tagOf(content); return ground ? { ...notes, trestles: { ...notes.trestles, [ground]: trestle } } : { ...notes, trestle }; };

export const emptyTrestle = () => ({ rooms: [], under: false });

// On the footprint, and clear of `taken`, where a sheet has ground that is settled.
const whole = (content, o) => stand(content, o).cells.every((c) => inside(content, c) && !content.taken?.has(String(c)));
const swap = (trestle, i, o) => ({ ...trestle, rooms: trestle.rooms.map((r, k) => (k === i ? o : r)) });

// Every way to stand a plate, turned so, on the footprint.
function spots(content, plate, turn) {
  const out = [];
  for (let y = content.footprint.rows - 1; y >= 0; y--) for (let x = 0; x < content.footprint.columns; x++) if (whole(content, { plate, at: [x, y], turn })) out.push({ plate, at: [x, y], turn });
  return out;
}

// A new outline goes on the first clear ground, or over something if there is
// none. The same trestle if it's full.
export function pencil(content, trestle, plate) {
  if (trestle.rooms.length >= OUTLINES_KEPT) return trestle;
  const taken = new Set([content.start, ...trestle.rooms].flatMap((o) => stand(content, o).cells.map(String)));
  const all = spots(content, plate, 0);
  const free = all.find((o) => stand(content, o).cells.every((c) => !taken.has(String(c))));
  return free || all[0] ? { ...trestle, rooms: [...trestle.rooms, free || all[0]] } : trestle;
}

// Moves an outline so that its south-west corner is on a cell; if it would
// hang over the edge, to the nearest place that covers the cell.
export function move(content, trestle, i, cell) {
  const { plate, turn } = trestle.rooms[i];
  const far = (o) => Math.abs(o.at[0] - cell[0]) + Math.abs(o.at[1] - cell[1]);
  const all = spots(content, plate, turn).filter((o) => stand(content, o).cells.some((c) => String(c) === String(cell)));
  return all.length ? swap(trestle, i, all.sort((a, b) => far(a) - far(b))[0]) : trestle;
}

// The next way round that looks different, nudged in from the edge.
export function turn(content, trestle, i) {
  const now = trestle.rooms[i];
  const { columns, rows } = content.footprint;
  for (let k = 1; k < 4; k++) {
    const o = { ...now, turn: (now.turn + k) % 4 };
    if (signature(stand(content, o)) === signature(stand(content, now))) continue;
    const { cells } = stand(content, o);
    const over = (axis, size) => Math.max(0, Math.max(...cells.map((c) => c[axis])) - (size - 1));
    const next = { ...o, at: [o.at[0] - over(0, columns), o.at[1] - over(1, rows)] };
    if (whole(content, next)) return swap(trestle, i, next);
    // Something is in the way: the nearest place there is, if there is one.
    const far = ({ at }) => Math.abs(at[0] - next.at[0]) + Math.abs(at[1] - next.at[1]);
    const [near] = spots(content, now.plate, o.turn).sort((a, b) => far(a) - far(b));
    if (near) return swap(trestle, i, near);
  }
  return trestle;
}

export const rubOut = (trestle, i) => ({ ...trestle, rooms: trestle.rooms.filter((_, k) => k !== i) });

// Loading keeps what is good and drops the rest.
export function cleanTrestle(content, raw) {
  const rooms = (Array.isArray(raw?.rooms) ? raw.rooms : []).filter((o) => typeof o?.plate === "string" && Object.hasOwn(content.plates, o.plate) && Array.isArray(o.at) && o.at.length === 2 && o.at.every(Number.isInteger) && [0, 1, 2, 3].includes(o.turn) && whole(content, o))
    .slice(0, OUTLINES_KEPT).map(({ plate, at, turn: t }) => ({ plate, at: [...at], turn: t }));
  return { rooms, under: raw?.under === true };
}
