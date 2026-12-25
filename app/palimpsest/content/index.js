// Everything the engine is given to play with.
import { DOCUMENTS } from "./documents.js";
import { DEPARTMENTS, PLATES } from "./plates.js";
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
  scenes: SCENES,
  documents: DOCUMENTS,
  rules: { coherence: 20, slips: 1, tray: 3, misfit: 1, change: 1, cut: 2, pins: 2, dry: 3, sure: "passage" },
  truth: TRUTH,
  // What a room gives at every start, once it has been attested.
  gifts: { lodge: { slips: 1 }, refectory: { coherence: 2 } },
  // What still stands in the grass.
  survivals: [
    { id: "chimney", at: [0, 2], name: "a brick chimney" },
    { id: "drain", at: [4, 5], name: "a stone drain" },
    { id: "standing-door", at: [2, 4], side: "N", name: "the Standing Door" },
  ],
  // Shown while testing stage 1 only.
  goals: [
    { id: "door", text: "Reach the Standing Door", opens: { at: [2, 4], side: "N" } },
    { id: "lab", text: "Power the Laboratory", works: "laboratory" },
  ],
};
