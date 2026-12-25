// Conditions written as data, for puzzles and for things in rooms:
//   { all: [{ warm: "dynamo" }, { solved: "keys" }] }
// Each word below is one kind of condition. `facts` is what is so just now:
//   plan        the layout, with `reach` and `now` (warm, powered, lit, dark…)
//   pockets     things picked up on this expedition
//   solved(id)  whether a puzzle is solved
//   known       documents ever read
//   attested    true rooms ever laid
//   inked       true rooms standing now, on any sheet of the expedition
//   hiding      hiding places an older sheet has left (engine/history.js)
//   hollow(r)   whether a room has a hollow in one of its walls
//   place(p)    the squares a plate's room has on the sheet beneath
//   kept        what the player has chosen to keep (keptOf, engine/ink.js)
import { daylit } from "./conditions.js";
import { beside, through } from "./grid.js";
import { hides } from "./history.js";

const some = (facts, plate, test = () => true) => facts.plan.rooms.some((r) => r.plate === plate && test(r));

export const WORDS = {
  all: (facts, list) => list.every((when) => holds(facts, when)),
  any: (facts, list) => list.some((when) => holds(facts, when)),
  not: (facts, when) => !holds(facts, when),
  stands: (facts, plate) => some(facts, plate),
  reachable: (facts, plate) => some(facts, plate, (r) => facts.plan.reach.has(r)),
  warm: (facts, plate) => some(facts, plate, (r) => facts.plan.now.warm.has(r)),
  cold: (facts, plate) => some(facts, plate, (r) => facts.plan.now.cold.has(r)),
  powered: (facts, plate) => some(facts, plate, (r) => facts.plan.now.powered.has(r)),
  dark: (facts, plate) => some(facts, plate, (r) => facts.plan.now.dark.has(r)),
  wet: (facts, plate) => some(facts, plate, (r) => facts.plan.now.wet.has(r)),
  dry: (facts, plate) => some(facts, plate, (r) => facts.plan.now.dry.has(r)),
  aired: (facts, plate) => some(facts, plate, (r) => facts.plan.now.aired.has(r)),
  steady: (facts, plate) => some(facts, plate, (r) => facts.plan.now.steady.has(r)),
  still: (facts, plate) => some(facts, plate, (r) => facts.plan.now.still.has(r)),
  daylit: (facts, plate) => some(facts, plate, (r) => daylit(facts.plan, r)),
  beside: (facts, [a, b]) => some(facts, a, (r) => [...beside(facts.plan, r)].some((o) => o.plate === b)),
  throughDoor: (facts, [a, b]) => some(facts, a, (r) => r.doors.some((d) => through(facts.plan, d)?.plate === b)),
  open: (facts, plate) => some(facts, plate, (r) => r.doors.every((d) => through(facts.plan, d))),
  hides: (facts, [plate, cell, side]) => some(facts, plate, (r) => hides(facts.hiding, r, cell, side)),
  hollow: (facts, plate) => some(facts, plate, (r) => facts.hollow(r)),
  over: (facts, [a, b]) => { const under = facts.place(b).map(String); return some(facts, a, (r) => r.cells.some((c) => under.includes(String(c)))); },
  has: (facts, item) => facts.pockets.includes(item),
  kept: (facts, id) => facts.kept.has(id),
  knows: (facts, doc) => facts.known.has(doc),
  attested: (facts, id) => facts.attested.has(id),
  ink: (facts, id) => facts.inked.has(id),
  solved: (facts, puzzle) => facts.solved(puzzle),
};

// Nothing asked for always holds. Several words in one object all have to.
export function holds(facts, when) {
  return Object.entries(when || {}).every(([word, about]) => {
    if (!Object.hasOwn(WORDS, word)) throw new Error(`No condition is called "${word}".`);
    return WORDS[word](facts, about);
  });
}
