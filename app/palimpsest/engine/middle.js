// A sheet that isn't drafted: the one between the two of a ground, its `middle`.
// It has no plates. The player pencils its rooms in, for nothing, and when an
// expedition ends each that is where it was stands in ink there from then on, if
// what was under it and over it is in ink on leaving. Nothing says what was wrong
// with the others.
//
// It only ever looks at the two sheets: nothing here changes either of them. The
// world (ink.js) keeps all of it. `pencil` has the outlines, as entries of a
// sheet, and the rooms in ink are among those attested.
import { layout, stand } from "./grid.js";
import { facesOf, groundsOf } from "./grounds.js";
import { attest, restore, trueRooms } from "./ink.js";

export const middleOf = (content) => groundsOf(content).find((g) => g.middle)?.middle || null;
const truth = (content) => Object.entries(content.truth[content.sheet]);
const lost = (content, entry) => content.plates[entry.plate].lost === true;

// That sheet as it stands: its first room, those in ink, and what those close in.
export function standing(middle, world) {
  const has = new Set(world.attested.map((a) => a.id));
  return restore(middle, [middle.start, ...truth(middle).filter(([id, entry]) => has.has(id) && !lost(middle, entry)).map(([, entry]) => entry)]);
}

// An expedition as its rooms see it. There's nothing there to lay or to carry.
export const upThere = (middle, run, world) => ({ ...run, on: middle.sheet, sheets: { ...run.sheets, [middle.sheet]: standing(middle, world) }, tray: [], cabinet: [], held: null, used: { cut: [] }, other: undefined });

// Every true room standing on an expedition, on any of its sheets.
export const inkIn = (content, run) => new Set(facesOf(content).flatMap((face) => [...trueRooms(face, run.sheets[face.sheet]).values()]).filter(Boolean));

// What there is to pencil with: the rooms as bare outlines, since a door is more
// than anybody has said, and `taken`, the ground that is in ink already.
const shapes = new WeakMap();
export function outlines(middle, world) {
  if (!shapes.has(middle)) shapes.set(middle, Object.fromEntries(Object.entries(middle.plates).filter(([, p]) => !p.lost).map(([id, p]) => [id, { ...p, doors: [], windows: [] }])));
  return { ...middle, plates: shapes.get(middle), taken: new Set(standing(middle, world).flatMap((entry) => stand(middle, entry).cells.map(String))) };
}

// How many of each room are still to be pencilled in.
export function left(middle, world) {
  const used = [...standing(middle, world), ...(world.pencil || [])];
  return Object.fromEntries(Object.entries(middle.plates).filter(([, p]) => p.copies).map(([id, p]) => [id, p.copies - used.filter((e) => e.plate === id).length]));
}

const cellsOf = (content, entry) => stand(content, entry).cells.map(String).sort().join(" ");
// The rooms that stood on some squares of a sheet. What was only garden doesn't
// count, and neither does its first room, which is always there.
const stoodOn = (content, cells) => { const { rooms } = layout(content, truth(content).map(([, e]) => e)); return truth(content).filter(([, e], i) => !lost(content, e) && rooms[i].cells.some((c) => cells.includes(String(c)))).map(([id]) => id); };

// The pencilled rooms that are right as an expedition stands, as a map from each
// outline to the true room it is.
export function right(content, run, world) {
  const { middle } = content;
  const ink = inkIn(content, run);
  const out = new Map();
  const seen = new Set(world.attested.map((a) => a.id));
  for (const outline of world.pencil || []) {
    const cells = cellsOf(middle, outline);
    const hit = truth(middle).find(([id, entry]) => entry.plate === outline.plate && !seen.has(id) && cellsOf(middle, entry) === cells);
    if (!hit || !facesOf(content).flatMap((face) => stoodOn(face, cells.split(" "))).every((id) => ink.has(id))) continue;
    seen.add(hit[0]);
    out.set(outline, hit[0]);
  }
  return out;
}

// The world once an expedition has ended: what was right is in ink, and the rest
// is still in pencil. The same world if nothing was.
export function settle(content, run, world) {
  const hits = right(content, run, world);
  if (!hits.size) return world;
  const { pencil, ...rest } = world;
  const more = { ...rest, attested: [...world.attested, ...[...hits.values()].map((id) => ({ id, number: run.number }))] };
  const still = pencil.filter((o) => !hits.has(o));
  return { ...attest(content.middle, more, standing(content.middle, more), run.number), ...(still.length ? { pencil: still } : {}) };
}
