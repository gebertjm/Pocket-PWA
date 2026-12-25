// SPOILERS. Bare Ground on paper: the first building's last jobs, and two cards
// to be written for whoever comes next. docs/palimpsest/12-bare-ground.md says
// what it is without giving anything away.
import { CONTENT } from "../../app/palimpsest/content/index.js";

// What stands at the start: the plan of 1941, all of it so.
export const ROOMS = CONTENT.truth["1941"];
export const START = CONTENT.start;

// A room goes when its last job can be done, and `needs` is what that takes.
// A room that isn't here has none.
export const JOBS = {
  laboratory: { needs: ["powered"], say: "The purple lamp has to be run until it's cool in the hand. It wants current to do it." },
  records: { needs: ["powered"], say: "Somebody has to look along every shelf, to the back, with the lamp on." },
  twelfth: { needs: ["warm"], say: "The violet has to be poured back in its bottle. It won't pour cold." },
  refectory: { needs: ["cold"], say: "The tureen goes out by its handles, and not while it's hot." },
  furnace: { needs: ["steady"], say: "The fire has to be carried out on a shovel. It won't stay on one while the floor shakes." },
  lodge: { needs: ["steady"], say: "The keys come down one at a time, once they've stopped swinging." },
};

// Doorways that may stand open to the weather, counted after every lift.
export const WEATHER = 54;

// ---------- Two cards ----------
// Lines that are all true, room for `room` of them, and an order they have to
// leave no doubt about.

const at = (l, x) => l.indexOf(x);
const apart = (l, a, b) => Math.abs(at(l, a) - at(l, b));

// Round the table, as in scripts/palimpsest-clues.mjs: 0 the head, 1 and 2 the
// far pair, 3 and 4 the near pair, each pair left then right.
const ACROSS = { 0: null, 1: 2, 2: 1, 3: 4, 4: 3 };
const LEFT = { 0: 2, 1: 0, 2: 4, 3: 1, 4: null };
const RIGHT = { 0: 1, 1: 3, 2: 0, 3: null, 4: 2 };
const next = (l, a, b) => LEFT[at(l, a)] === at(l, b) || RIGHT[at(l, a)] === at(l, b);

export const CARDS = {
  keys: {
    room: 5,
    lines: [
      { id: "pair", text: "The furnace and the dynamo, one straight after the other. I shan't say which.", holds: (l) => apart(l, "furnace", "dynamo") === 1 },
      { id: "fed", text: "I've had my supper by the time I see the Laboratory.", holds: (l) => at(l, "refectory") < at(l, "laboratory") },
      { id: "never", text: "Records and the Laboratory, never one after the other.", holds: (l) => apart(l, "records", "laboratory") > 1 },
      { id: "end", text: "The furnace is at one end of it.", holds: (l) => [0, 5].includes(at(l, "furnace")) },
      { id: "late", text: "The Laboratory is in the second half.", holds: (l) => at(l, "laboratory") >= 3 },
      { id: "supper", text: "Nothing comes between supper and the dynamo.", holds: (l) => apart(l, "refectory", "dynamo") === 1 },
      { id: "three", text: "Three others come between the furnace and the Darkroom.", holds: (l) => apart(l, "furnace", "darkroom") === 4 },
      { id: "two", text: "Two others come between the furnace and the Laboratory.", holds: (l) => apart(l, "furnace", "laboratory") === 3 },
      { id: "before", text: "I do the Darkroom before I do Records.", holds: (l) => at(l, "darkroom") < at(l, "records") },
    ],
  },
  seats: {
    room: 5,
    lines: [
      { id: "doctors", text: "The two doctors don't sit across from each other.", holds: (l) => ACROSS[at(l, "sarr")] !== at(l, "ellery") },
      { id: "bread", text: "Fenn and Mr Hale can't reach each other's bread, beside them or across.", holds: (l) => !next(l, "fenn", "hale") && ACROSS[at(l, "fenn")] !== at(l, "hale") },
      { id: "beside", text: "The two doctors are side by side.", holds: (l) => next(l, "sarr", "ellery") },
      { id: "foot", text: "Mr Wray sits at the end furthest from the head.", holds: (l) => at(l, "wray") >= 3 },
      { id: "salt", text: "Mr Wray can pass the salt to Mr Hale, who is next to him.", holds: (l) => next(l, "wray", "hale") },
      { id: "hale", text: "There's somebody across from Mr Hale.", holds: (l) => ACROSS[at(l, "hale")] !== null },
      { id: "near", text: "Mr Hale doesn't sit at the end furthest from the head.", holds: (l) => at(l, "hale") < 3 },
      { id: "right", text: "Mr Wray has somebody at his right hand.", holds: (l) => RIGHT[at(l, "wray")] !== null },
      { id: "ellery", text: "There's somebody across from Dr Ellery.", holds: (l) => ACROSS[at(l, "ellery")] !== null },
    ],
  },
};
for (const [id, card] of Object.entries(CARDS)) card.answer = CONTENT.puzzles[id].order.answer;
