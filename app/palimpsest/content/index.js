// Everything the engine is given to play with: one object for each piece of
// ground (engine/grounds.js). Papers and tools are the same on all of them; the
// rest is each ground's own.
import { ANNEXE_DOCUMENTS } from "./annexe-documents.js";
import { ANNEXE_ITEMS, ANNEXE_PUZZLES } from "./annexe-puzzles.js";
import { ANNEXE_SCENES } from "./annexe-scenes.js";
import { ANNEXE_DEPARTMENTS, ANNEXE_PLATES } from "./annexe.js";
import { DOCUMENTS } from "./documents.js";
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
  documents: { ...DOCUMENTS, ...ANNEXE_DOCUMENTS },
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

// Shown in this order. The first is where the story starts.
CONTENT.grounds = ANNEXE.grounds = { institute: CONTENT, annexe: ANNEXE };
