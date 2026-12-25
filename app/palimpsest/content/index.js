// Everything the engine is given to play with.
import { DOCUMENTS } from "./documents.js";
import { DEPARTMENTS, OLDER, PLATES } from "./plates.js";
import { ITEMS, PUZZLES } from "./puzzles.js";
import { SCENES } from "./scenes.js";
import { TRUTH } from "./truth.js";

export const CONTENT = {
  // Goes up when a plate changes in a way that could disturb an expedition.
  version: 1,
  sheet: "1941",
  footprint: { columns: 5, rows: 6 },
  start: { plate: "vestibule", at: [2, 0], turn: 0 },
  plates: PLATES,
  departments: DEPARTMENTS,
  older: OLDER,
  scenes: SCENES,
  documents: DOCUMENTS,
  puzzles: PUZZLES,
  items: ITEMS,
  // What "How it works" explains, so no document has to.
  taught: ["warmth", "power", "dark"],
  // How an expedition stands that was begun before there were puzzles.
  before: { machines: { dynamo: "running" } },
  rules: { coherence: 20, slips: 1, tray: 3, misfit: 1, change: 1, cut: 2, pins: 2, dry: 3, sure: "passage", pockets: 4 },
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
    { id: "chimney", at: [0, 2], name: "a brick chimney", say: "Broad at the foot, for a boiler, and black inside. It has no house to belong to." },
    { id: "drain", at: [4, 5], name: "a stone drain", say: "One slab of stone with a hole cut in it, worn as smooth as soap. Bits of floor tile are still stuck round its edge." },
    { id: "standing-door", at: [2, 4], side: "N", between: "between C5 and C6", name: "the Standing Door", say: "A door in its frame, locked, with nothing on either side. A small enamel plate on its south face numbers the room it belonged to: II." },
  ],
  // Shown while testing stage 1 only.
  goals: [
    { id: "door", text: "Reach the Standing Door", opens: { at: [2, 4], side: "N" } },
    { id: "lab", text: "Power the Laboratory", works: "laboratory" },
  ],
};
