// SPOILERS: where the bell that nobody hung is, and what opens after it.
import { REPORTS } from "./story.js";
import { PLACES } from "./tolling.js";
import { openIds } from "./save.js";
import { CHAPTERS, TOWNS } from "./towns.js";

export const FIND = "the-stray-bell"; // how the save has it, beside the puzzles
const BELL = "lock";
const LAST = CHAPTERS.at(-1);
export const IDS = TOWNS.map((t) => t.id);
export const THAW = IDS.slice(LAST.from, LAST.to);

export const reportsIn = (save) => REPORTS.filter((r) => save.done[r.after]);
export const isFound = (save) => Boolean(save.done[FIND]);
export const isFinding = (save) => !isFound(save) && reportsIn(save).length === REPORTS.length;
export const isOver = (save) => Boolean(save.done[IDS.at(-1)]);

// The puzzles that can be opened. The last part waits for the bell, and its last
// puzzle for the others there.
export function openNow(save) {
  const open = openIds(save, isFound(save) ? IDS : IDS.slice(0, LAST.from));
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
