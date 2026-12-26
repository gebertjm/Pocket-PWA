// Everything the engine is given to play with: one object for each piece of
// ground (engine/grounds.js). Papers and tools are the same on all of them; the
// rest is each ground's own.
import { facesOf } from "../engine/grounds.js";
import { ANNEXE_DOCUMENTS } from "./annexe-documents.js";
import { ANNEXE_ITEMS, ANNEXE_PUZZLES } from "./annexe-puzzles.js";
import { ANNEXE_SCENES } from "./annexe-scenes.js";
import { ANNEXE_DEPARTMENTS, ANNEXE_PLATES } from "./annexe.js";
import { BARE } from "./bare.js";
import { BELOW_DOCUMENTS } from "./below-documents.js";
import { BELOW_ITEMS, BELOW_PUZZLES } from "./below-puzzles.js";
import { ABOVE_SCENES, BELOW_SCENES, HOLLOW } from "./below-scenes.js";
import { BELOW_DEPARTMENTS, BELOW_PLATES } from "./below.js";
import { DEEP_DOCUMENTS } from "./deep-documents.js";
import { DEEP_ITEMS, DEEP_PUZZLES } from "./deep-puzzles.js";
import { DEEP_HOLLOW, DEEP_SCENES, OVER_SCENES } from "./deep-scenes.js";
import { DEEP_DEPARTMENTS, DEEP_PLATES, OVER_PLATES } from "./deep.js";
import { ALSO, ALSO_OVER, EPILOGUE, EPILOGUE_DOCUMENTS } from "./epilogue.js";
import { FAIR_DOCUMENTS } from "./fair-documents.js";
import { FAIR_ITEMS, FAIR_PUZZLES, signAgain } from "./fair-puzzles.js";
import { FAIR_SCENES, OVER_FAIR_SCENES } from "./fair-scenes.js";
import { FAIR_DEPARTMENTS, FAIR_PLATES, WISHES, YOURS, secondWishes } from "./fair.js";
import { DOCUMENTS } from "./documents.js";
import { MIDDLE_SCENES } from "./middle-scenes.js";
import { MIDDLE_PLATES, MIDDLE_TRUTH } from "./middle.js";
import { DEPARTMENTS, OLDER, PLATES } from "./plates.js";
import { ITEMS, PUZZLES } from "./puzzles.js";
import { SCENES } from "./scenes.js";
import { TRUTH } from "./truth.js";

export const CONTENT = {
  id: "institute",
  name: "The Institute",
  // Goes up when a plate changes in a way that could disturb an expedition.
  version: 1,
  sheet: "1941",
  footprint: { columns: 5, rows: 6 },
  start: { plate: "vestibule", at: [2, 0], turn: 0 },
  stands: "the front door", // between expeditions
  plates: PLATES,
  departments: DEPARTMENTS,
  // What Passages and Crossings carry here.
  carries: ["warm", "powered"],
  older: OLDER,
  scenes: SCENES,
  documents: { ...DOCUMENTS, ...ANNEXE_DOCUMENTS, ...BELOW_DOCUMENTS, ...DEEP_DOCUMENTS, ...FAIR_DOCUMENTS, ...EPILOGUE_DOCUMENTS },
  papers: Object.keys(DOCUMENTS), // the ones found on this ground
  puzzles: PUZZLES,
  items: ITEMS,
  // What "How it works" explains, so no document has to.
  taught: ["warmth", "power", "dark"],
  // What "How it works" says about this ground's rooms.
  how: [
    "Pipes and wires go through walls; light and people go through doors.",
    "The Furnace Room warms the rooms it shares a wall with. The Dynamo Room makes power once it is warm and running. Passages and Crossings carry both on.",
    "Light comes in by a window onto open ground, and spills through a door into the next room, but no further.",
  ],
  // How an expedition stands that was begun before there were puzzles.
  before: { machines: { dynamo: "running" } },
  rules: { coherence: 20, slips: 1, tray: 3, misfit: 1, change: 1, cut: 2, pins: 2, dry: 3, sure: "passage", pockets: 4, two: "rest" },
  truth: TRUTH,
  // What the cabinet says to a number it has no plate for. No slip is spent.
  answers: {
    I: "The Vestibule never leaves the ground.",
    XI: "The slip comes back stamped: Withdrawn, 1940.",
    XII: "The slip comes back blank. Even the number you wrote on it has gone.",
  },
  // What a room gives at every start, once it has been attested.
  gifts: { lodge: { slips: 1 }, refectory: { coherence: 2 } },
  // What still stands in the grass.
  survivals: [
    { id: "chimney", look: "stack", at: [0, 2], name: "a brick chimney", say: "Broad at the foot, for a boiler, and black inside. It has no house to belong to." },
    { id: "drain", look: "drain", at: [4, 5], name: "a stone drain", say: "One slab of stone with a hole cut in it, worn as smooth as soap. Bits of floor tile are still stuck round its edge." },
    { id: "standing-door", at: [2, 4], side: "N", between: "between C5 and C6", name: "the Standing Door", say: "A door in its frame, locked, with nothing on either side. A small enamel plate on its south face numbers the room it belonged to: II." },
  ],
  // The very first expedition is the same for everyone: a tray to start with,
  // the furnace soon after, and the Standing Door within reach.
  first: "3CN7DG",
  // What stands from the start of every expedition once a puzzle is solved.
  stays: { entry: ["twelfth"] },
  // What the game's page says when the story calls for it.
  notices: [
    { when: { solved: "entry" }, say: "The Trustees have accepted your entry. The cabinet is yours for as long as you want it." },
    { when: { all: [{ knows: "struck-line" }, { attested: "twelfth" }] }, say: "Something has been pushed under the door of the Vestibule." },
  ],
  // For a player who asked for letters and is stuck: the first of these they
  // have read and haven't got everything from. `until` is when they have.
  reread: [
    { document: "stoker-card", until: { solved: "dynamo" } },
    { document: "porter-card", until: { solved: "keys" } },
    { document: "meal-list", until: { solved: "seats" } },
    { document: "stores-ledger", until: { knows: "struck-line" } },
    { document: "plate-book", until: { solved: "mount" } },
    { document: "fire-notice", until: { attested: "passage-north" } },
    { document: "ellery-letter", until: { all: [{ attested: "laboratory" }, { attested: "darkroom" }] } },
    { document: "rounds-log", until: { attested: "records" } },
    { document: "office-rules", until: { attested: "twelfth" } },
    { document: "sarr-note", until: { solved: "study" } },
    { document: "register", until: { solved: "entry" } },
    { document: "photo-dated", until: { solved: "entry" } },
  ],
};

// Behind the first: found once the first story is told.
export const ANNEXE = {
  ...CONTENT,
  id: "annexe",
  name: "The Annexe",
  version: 1,
  sheet: "1941-annexe",
  footprint: { columns: 5, rows: 6 },
  start: { plate: "gatehouse", at: [0, 1], turn: 0 },
  stands: "the gate",
  opens: { solved: "entry" },
  after: "institute", // whose papers have been read by then
  plates: ANNEXE_PLATES,
  departments: ANNEXE_DEPARTMENTS,
  carries: ["wet", "aired"],
  scenes: ANNEXE_SCENES,
  papers: Object.keys(ANNEXE_DOCUMENTS),
  puzzles: ANNEXE_PUZZLES,
  items: ANNEXE_ITEMS,
  taught: ["water", "air"],
  how: [
    "Water goes through walls; air, light and people go through doors.",
    "The Pump Room, once it is running, wets the rooms it shares a wall with. The Fan Room sends air to the rooms its doors open on. Passages and Crossings carry both on.",
    "Some rooms need water, or air. Some need to be dry, or still.",
  ],
  before: { machines: {} },
  rules: { ...CONTENT.rules, sure: null },
  answers: {
    XIV: "The Gatehouse never leaves the ground.",
    XXIV: "The slip comes back wet through, and you can't read it.",
  },
  gifts: { rags: { slips: 1 }, infirmary: { coherence: 2 } },
  survivals: [
    { id: "well", look: "ring", at: [0, 3], name: "a stone ring", say: "Knee high, with an iron grating over it. A long way down, water is moving." },
    { id: "cowl", look: "cowl", at: [4, 0], name: "an iron cowl", say: "A bent iron hood on a pipe, as tall as you are. It turns to face you, and there's no wind." },
    { id: "tap", look: "tap", at: [2, 0], name: "a copper tap", say: "On a bit of pipe that sticks up out of the grass. It's dry, and polished with use." },
  ],
  first: "3CN7DG",
  stays: { rest: ["vat"] },
  notices: [
    { when: { solved: "rest" }, say: "The Trustees have accepted your second entry. Both drawers of the cabinet are yours." },
    { when: { all: [{ knows: "lifted-sheet" }, { attested: "vat" }] }, say: "Something has been pushed under the gate of the Annexe." },
    { when: { all: [{ solved: "entry" }, { not: { knows: "annexe-letter" } }] }, say: "The Trustees have accepted your entry. They say there was a second building, behind the first, and that there's a letter for you at its gate." },
  ],
  reread: [
    { document: "pump-log", until: { solved: "pump" } },
    { document: "size-card", until: { solved: "size" } },
    { document: "gate-book", until: { solved: "model" } },
    { document: "listening-card", until: { solved: "cylinder" } },
    { document: "glasshouse-card", until: { solved: "cress" } },
    { document: "blotter", until: { attested: "glasshouse" } },
    { document: "annexe-notice", until: { attested: "passage-annexe" } },
    { document: "annexe-register", until: { attested: "vat" } },
    { document: "fan-card", until: { knows: "lifted-sheet" } },
    { document: "infirmary-book", until: { solved: "rest" } },
    { document: "size-log", until: { solved: "rest" } },
  ],
};

// Under the first: one ground of two sheets, found once the second story is
// told. What the two share comes first, and then what each has of its own. The
// ground itself is the older of them, with `faces` for both.
const both = {
  stands: "the front door",
  papers: Object.keys(BELOW_DOCUMENTS),
  puzzles: BELOW_PUZZLES,
  items: BELOW_ITEMS,
  taught: ["warmth", "power", "dark", "light"],
  how: [
    "This ground is two sheets, 1937 under 1941. Tap the year to turn from one to the other. Each has its own plates, and they share your coherence and slips.",
    "What lasts comes up from 1937: pipes in the ground, and hollows in walls. Nothing ever goes down.",
    "The Passages and Crossings of 1941 carry nothing here. Under those of 1937 there are pipes, joined where two of them share a wall. Rooms of 1941 that stand over one run share warmth and power, however far apart they are.",
    "The Furnace Room warms the rooms it shares a wall with. The Dynamo Room makes power once it is warm, and shakes the rooms it shares a wall with.",
    "What you pick up on a sheet stays on that sheet.",
  ],
  before: { machines: {} },
  rules: { ...CONTENT.rules, coherence: 24, sure: null },
};

const SHEET_1937 = {
  ...CONTENT,
  ...both,
  id: "below",
  name: "1937",
  version: 1,
  sheet: "1937",
  opens: { solved: "rest" },
  after: "annexe",
  plates: BELOW_PLATES,
  departments: BELOW_DEPARTMENTS,
  carries: [],
  // Pipes under its Passages and Crossings, which come up (engine/history.js).
  pipes: true,
  older: null,
  scenes: BELOW_SCENES,
  answers: {
    I: "The Vestibule never leaves the ground.",
    ...Object.fromEntries(["IV", "V", "VI", "VII", "VIII", "IX", "X", "XIII"].map((n) => [n, "The slip comes back stamped: Not yet built."])),
    XII: "The slip comes back with a pencil note: Ask again in four years.",
  },
  gifts: { "old-kitchen": { coherence: 2 }, "old-library": { slips: 1 } },
  survivals: [
    { id: "range", look: "stack", at: [0, 0], name: "a kitchen chimney", say: "Short and square, with soot in it, and a strong smell of gravy." },
    { id: "stopcock", look: "tap", at: [1, 1], name: "a brass stopcock", say: "On a stub of pipe in the grass. It says MAIN, with an arrow to the east." },
  ],
  first: "26UPCQ",
  stays: { supper: ["old-boardroom"] },
  notices: [
    { when: { solved: "supper" }, say: "Your third entry has been accepted, by the only person there is to accept it. There's a light on in the Boardroom." },
    { when: { all: [{ knows: "photo-supper" }, { knows: "minutes" }, { knows: "same-hand" }] }, say: "Something has been pushed under the front door, on the sheet of 1937." },
    { when: { all: [{ solved: "rest" }, { not: { knows: "below-letter" } }] }, say: "The Trustees have got the cabinet open. Behind its first front there's a second, and the ground is two sheets deep. There's a letter for you in the hall of 1937." },
  ],
  reread: [
    { document: "bell-card", until: { solved: "bells" } },
    { document: "sarr-note", until: { any: [{ not: { knows: "below-letter" } }, { attested: "old-study" }] } },
    { document: "main-card", until: { any: [{ solved: "steam" }, { solved: "enlarge" }] } },
    { document: "plate-label", until: { solved: "enlarge" } },
    { document: "main-run", until: { solved: "enlarge" } },
    { document: "enlarger-card", until: { solved: "enlarge" } },
    { document: "study-diary", until: { knows: "minutes" } },
    { document: "tracing-card", until: { solved: "hands" } },
    { document: "post-book", until: { solved: "telephone" } },
    { document: "photo-supper", until: { solved: "supper" } },
  ],
};

// 1941 again, over it. It goes by the first ground's name, because it is the
// same sheet: its ink, its pins and its Trestle are the ones you know.
const { older: _, ...lower } = SHEET_1937;
const SHEET_1941 = {
  ...CONTENT,
  ...both,
  carries: [],
  beneath: lower,
  hollow: HOLLOW,
  scenes: ABOVE_SCENES,
  answers: { ...CONTENT.answers, ...Object.fromEntries(["XXV", "XXVI", "XXVII", "XXVIII", "XXIX", "XXX", "XXXI"].map((n) => [n, "The slip comes back stamped: Pulped."])) },
};

export const BELOW = { ...lower, faces: { 1937: lower, 1941: SHEET_1941 } };

// Under that: 1924 under 1937, in the same way.
const deep = {
  ...both,
  papers: Object.keys(DEEP_DOCUMENTS),
  // One of them is found on another ground, by a puzzle there.
  elsewhere: { "first-seen": "below" },
  puzzles: DEEP_PUZZLES,
  items: DEEP_ITEMS,
  taught: ["hollow"],
  how: [
    "This ground is two sheets, 1924 under 1937. Tap the year to turn from one to the other. Each has its own plates, and they share your coherence and slips.",
    "What lasts comes up from 1924: chimneys, and hollows in walls. Nothing ever goes down.",
    "A chimney goes straight up. While its fire is lit, whatever room of 1937 stands over it is warm, and so are the rooms of 1924 that share a wall with the hearth.",
    "Some rooms need to be cold. Passages and Crossings carry nothing here.",
    "What you pick up on a sheet stays on that sheet.",
  ],
};

const SHEET_1924 = {
  ...CONTENT,
  ...deep,
  id: "deep",
  name: "1924",
  version: 1,
  sheet: "1924",
  opens: { solved: "supper" },
  after: "below",
  plates: DEEP_PLATES,
  departments: DEEP_DEPARTMENTS,
  carries: [],
  scenes: DEEP_SCENES,
  answers: {
    I: "The Vestibule never leaves the ground.",
    ...Object.fromEntries(["IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XXV", "XXVI", "XXVII", "XXVIII", "XXIX", "XXX", "XXXI"].map((n) => [n, "The slip comes back in violet: Not drawn yet."])),
    XLI: "The slip comes back in violet: I don't think there is one. H.L.",
  },
  gifts: { "early-parlour": { coherence: 2 }, "early-field": { slips: 1 } },
  survivals: [
    { id: "pegs", look: "pegs", at: [2, 2], name: "a tent peg", say: "Wooden, and driven in deep, two bays behind the front door. There's a bit of violet string on it." },
  ],
  first: "26UPCQ",
  stays: {},
  notices: [
    { when: { solved: "first" }, say: "Mr Wray has your fourth entry. He has gone to fetch some paper." },
    { when: { all: [{ knows: "field-2" }, { knows: "first-copy" }, { knows: "first-seen" }, { attested: "early-middle" }] }, say: "Something has been pushed under the front door, on the sheet of 1924." },
    { when: { all: [{ solved: "pass" }, { not: { knows: "first-seen" } }] }, say: "There's a roll of paper in a wall of 1941, on the third ground." },
    { when: { all: [{ solved: "supper" }, { not: { knows: "deep-letter" } }] }, say: "Mr Wray has had the back off the cabinet. There's a third front, and an older sheet, and a letter for you in the hall of 1924." },
  ],
  reread: [
    { document: "hearth-card", until: { solved: "fire" } },
    { document: "peg-card", until: { solved: "pegs" } },
    { document: "clock-card", until: { solved: "trunk" } },
    { document: "pantry-list", until: { solved: "stow" } },
    { document: "floor-rules", until: { knows: "first-seen" } },
    { document: "printer-bill", until: { attested: "early-middle" } },
    { document: "hale-learned", until: { solved: "first" } },
  ],
};

const { older: __, ...lowest } = SHEET_1924;
const OVER_1937 = {
  ...lower,
  ...deep,
  pipes: false,
  beneath: lowest,
  plates: OVER_PLATES,
  hollow: DEEP_HOLLOW,
  scenes: OVER_SCENES,
};

// Between the two, once the last sheet is signed: a sheet that has no plates, and
// isn't drafted (engine/middle.js). It is never one of the ground's `faces`.
const SHEET_1931 = {
  ...lowest,
  sheet: "1931",
  opens: { knows: "key-1931" },
  beneath: lowest,
  plates: MIDDLE_PLATES,
  truth: { 1931: MIDDLE_TRUTH },
  scenes: MIDDLE_SCENES,
  puzzles: {},
  gifts: {},
  survivals: [],
};

export const DEEP = { ...lowest, faces: { 1924: lowest, 1937: OVER_1937 }, middle: SHEET_1931 };

// On top of them all: one new sheet. Nothing ever stood on it, so whatever is
// laid there is in ink (engine/ink.js), and there is nothing to find out.
export const FAIR = {
  ...CONTENT,
  id: "fair",
  name: "The new sheet",
  version: 1,
  sheet: "new",
  blank: true,
  opens: { solved: "first" },
  after: "deep",
  plates: FAIR_PLATES,
  departments: FAIR_DEPARTMENTS,
  carries: ["warm"],
  older: null,
  scenes: FAIR_SCENES,
  papers: Object.keys(FAIR_DOCUMENTS),
  puzzles: FAIR_PUZZLES,
  items: FAIR_ITEMS,
  wishes: WISHES,
  taught: [],
  how: [
    "Nothing has ever stood here. Whatever you lay is so, as soon as it's down.",
    "Seven people would each like a room, and a table for all of them. Their list is on the desk in the Vestibule. On the plan, a letter in a room says whose it is: it's filled in once they have what they asked for.",
    "A room can be rubbed out again: tap it on the plan. Its plate comes back to the tray, and you get back what its squares cost, but for ◇1.",
    "It helps to have a house in mind. You can try one out on the Trestle, in the journal, for nothing.",
    "The Furnace Room and the Hearth Hall warm the rooms they share a wall with. Passages and Crossings carry it on.",
    "Light comes in by a window onto open ground, and spills through a door into the next room, but no further.",
  ],
  before: { machines: {} },
  rules: { ...CONTENT.rules, coherence: 34, slips: 3, tray: 4, sure: null, rub: true },
  answers: { I: "The Vestibule never leaves the ground." },
  gifts: {},
  survivals: [],
  first: "3CN7DG",
  stays: {},
  notices: [
    { when: { knows: "last-letter" }, say: "The house is signed for, and everybody is in. You can draw it again whenever you like." },
    { when: { all: [{ solved: "first" }, { not: { knows: "fair-letter" } }] }, say: "Mr Wray has pinned a new sheet to the desk. There's nothing on it at all." },
    { when: { solved: "first" }, say: "Seven people are waiting for a room, and the paper is dry." },
  ],
  reread: [],
};

// Shown in this order. The first is where the story starts.
CONTENT.grounds = ANNEXE.grounds = BELOW.grounds = DEEP.grounds = FAIR.grounds = { institute: CONTENT, annexe: ANNEXE, below: BELOW, deep: DEEP, fair: FAIR };

// What is added after the end (content/epilogue.js), on the sheet it's added to.
CONTENT.epilogue = EPILOGUE;
for (const [id, sheets] of Object.entries(ALSO)) for (const face of facesOf(CONTENT.grounds[id])) if (sheets[face.sheet]) face.also = sheets[face.sheet];

// The first game the other way round, for once it has been finished.
CONTENT.bare = BARE;

// The last ground again, drawn over the house that was signed there first, once the
// player has a plate of their own: one for each way that plate can be inked
// (over() in engine/grounds.js). What lasts comes up from the first house: old
// pipe, and the chimney of its hearth. The first is only ever looked at.
const FIRST_HOUSE = { ...FAIR, sheet: "first", pipes: true, plates: { ...FAIR_PLATES, hearth: { ...FAIR_PLATES.hearth, flue: DEEP_PLATES.hearth.flue } } };
const overFirst = (yours) => {
  const wishes = secondWishes(yours);
  return {
    ...FAIR,
    yours,
    beneath: FIRST_HOUSE,
    plates: { ...FAIR_PLATES, [yours]: { ...FAIR_PLATES[yours], copies: 1 } },
    wishes,
    rules: { ...FAIR.rules, coherence: FAIR.rules.coherence + 2 }, // the same to spare, with two more squares to lay
    puzzles: { ...FAIR_PUZZLES, sign: signAgain(wishes) },
    scenes: OVER_FAIR_SCENES,
    papers: ["last-letter", "second-letter"],
    also: ALSO_OVER,
    how: [
      "This sheet lies over the last one you signed, and that house shows through it. Nothing you do here can change it.",
      "Eight people would each like a room, and a table for all of them. Their list is on the desk in the Vestibule. The surveyor's room has to stand over some of the place where Miss Lorne's was: that's ringed on the plan.",
      "What lasts comes up from the house below. Its hearth has a chimney, which warms whatever stands over it. Its Passages and Crossings left old pipe in the ground: if one room over a run of it is warm, they all are.",
      ...FAIR.how.slice(2),
    ],
  };
};
FAIR.over = Object.fromEntries(Object.keys(YOURS).map((yours) => [yours, overFirst(yours)]));
