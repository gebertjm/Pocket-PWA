// SPOILERS: where the bell that nobody hung is, what opens after it, and what
// opens once it's all over.
import { REPORTS } from "./story.js";
import { PLACES } from "./tolling.js";
import { openIds } from "./save.js";
import { LEDGER } from "./after.js";
import { CHAPTERS, TOWNS } from "./towns.js";

export const FIND = "the-stray-bell"; // how the save has it, beside the puzzles
const BELL = "lock";
const LAST = CHAPTERS.find((c) => c.id === "the-thaw");
const NEXT = CHAPTERS.find((c) => c.id === "the-square");
export const IDS = TOWNS.map((t) => t.id);
export const THAW = IDS.slice(LAST.from, LAST.to);
export const SQUARE = IDS.slice(NEXT.from, NEXT.to);
export const PAGES = LEDGER.map((t) => t.id);

export const reportsIn = (save) => REPORTS.filter((r) => save.done[r.after]);
export const isFound = (save) => Boolean(save.done[FIND]);
export const isFinding = (save) => !isFound(save) && reportsIn(save).length === REPORTS.length;
export const isOver = (save) => Boolean(save.done[THAW.at(-1)]);

// The parts of town that the map has, and how many puzzles that makes. The count
// doesn't let on that there's more to come.
export const chaptersOf = (save) => CHAPTERS.filter((c) => (c === LAST ? isFound(save) : c === NEXT ? isOver(save) : true));
export const allOf = (save) => (isOver(save) ? IDS : IDS.slice(0, LAST.to));

// The puzzles that can be opened. The last part waits for the bell, its last puzzle
// for the others there, and what comes after for that one.
export function openNow(save) {
  const open = openIds(save, isOver(save) ? IDS : isFound(save) ? IDS.slice(0, LAST.to) : IDS.slice(0, LAST.from));
  if (isOver(save)) for (const id of openIds(save, PAGES)) open.add(id);
  if (!THAW.slice(0, -1).every((id) => save.done[id]) && !isOver(save)) open.delete(THAW.at(-1));
  return open;
}

// Null if the bell is there. If not, the two people it suits the least, and when
// it would have to have rung for each, in ticks after the clock.
export function doubt(id) {
  if (id === BELL) return null;
  const spot = PLACES.find((p) => p.id === id).at;
  const rang = REPORTS.map(({ who, at, late }) => ({ who, at: Math.round((late - Math.hypot(at[0] - spot[0], at[1] - spot[1])) * 2) / 2 })).sort((a, b) => a.at - b.at);
  return [rang[0], rang.at(-1)];
}
