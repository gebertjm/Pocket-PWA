// SPOILERS for the epilogue, which isn't built yet: see
// docs/palimpsest/spoilers-epilogue.md. The sheet of 1931 as it was, in the shape
// of app/palimpsest/content/deep.js, to be moved there in stage E2.
import { PLATES } from "../../app/palimpsest/content/plates.js";

const SQUARE = [[0, 0], [1, 0], [0, 1], [1, 1]];
const TALL = [[0, 0], [0, 1]];
const WIDE = [[0, 0], [1, 0]];
const LONG = [[0, 0], [0, 1], [0, 2]];

// `from` are the rooms it is caught between, of 1924 and of 1937.
export const MIDDLE_PLATES = {
  vestibule: PLATES.vestibule,
  passage: { ...PLATES.passage, copies: 1 },
  crossing: { ...PLATES.crossing, copies: 2 },
  landing: { name: "Landing", copies: 1, cells: [[0, 0]], doors: [[0, "E"], [0, "N"]], windows: [[0, "S"]], from: ["stair", "kitchen"] },
  cloakroom: { name: "Cloakroom", copies: 1, cells: WIDE, doors: [[0, "W"]], windows: [[0, "S"], [1, "S"]], from: ["clockroom", "waiting"] },
  motor: { name: "Motor House", copies: 1, cells: WIDE, doors: [[0, "W"], [0, "N"], [1, "N"]], windows: [[1, "E"]], from: ["cartshed", "passage"] },
  committee: { name: "Committee Room", short: "Committee", copies: 1, cells: TALL, doors: [[0, "S"], [0, "E"], [1, "N"]], windows: [], from: ["hearth", "boardroom"] },
  reading: { name: "Reading Room", short: "Reading", copies: 1, cells: LONG, doors: [[0, "E"]], windows: [[1, "W"], [2, "W"]], from: ["hearth", "library"] },
  apparatus: { name: "Apparatus Room", short: "Apparatus", copies: 1, cells: TALL, doors: [[0, "S"], [0, "W"], [1, "N"]], windows: [], from: ["instruments", "study"] },
  cold: { name: "Cold Store", copies: 1, cells: TALL, doors: [[0, "S"]], windows: [], from: ["pantry", "passage"] },
  smoking: { name: "Smoking Room", short: "Smoking", copies: 1, cells: SQUARE, doors: [[1, "S"], [1, "E"]], windows: [[0, "W"], [2, "N"]], from: ["parlour", "boardroom"] },
  copying: { name: "Copying Room", short: "Copying", copies: 1, cells: SQUARE, doors: [[0, "S"]], windows: [[2, "N"], [3, "N"], [3, "E"]], from: ["drafting", "tracing"] },
  // Neither is on the key. The first closes by itself.
  space: { name: "A space", copies: 0, lost: true, cells: TALL, doors: [[0, "S"], [1, "N"], [0, "W"], [0, "E"]], windows: [] },
  garden: { name: "Garden", copies: 0, lost: true, cells: [[0, 0]], doors: [], windows: [] },
};

export const MIDDLE_TRUTH = {
  "mid-landing": { plate: "landing", at: [1, 0], turn: 0 },
  "mid-cloakroom": { plate: "cloakroom", at: [3, 0], turn: 0 },
  "mid-crossing": { plate: "crossing", at: [2, 1], turn: 0 },
  "mid-crossing-west": { plate: "crossing", at: [1, 1], turn: 0 },
  "mid-motor": { plate: "motor", at: [3, 1], turn: 0 },
  "mid-reading": { plate: "reading", at: [0, 1], turn: 0 },
  "mid-committee": { plate: "committee", at: [1, 2], turn: 0 },
  "mid-apparatus": { plate: "apparatus", at: [3, 2], turn: 0 },
  "mid-cold": { plate: "cold", at: [4, 2], turn: 0 },
  "mid-smoking": { plate: "smoking", at: [0, 4], turn: 0 },
  "mid-passage": { plate: "passage", at: [2, 4], turn: 2 },
  "mid-copying": { plate: "copying", at: [3, 4], turn: 0 },
  "mid-space": { plate: "space", at: [2, 2], turn: 0 },
  "mid-garden": { plate: "garden", at: [0, 0], turn: 0 },
};

// What the surveyor's plate can be. Each is two squares, and wants daylight.
export const YOURS = {
  ends: { name: "A door at each end", cells: TALL, doors: [[0, "S"], [1, "N"]], windows: [[1, "W"]] },
  corner: { name: "One door, and light on two sides", cells: TALL, doors: [[0, "S"]], windows: [[1, "N"], [1, "E"]] },
  bay: { name: "One door, and a long window seat", cells: TALL, doors: [[0, "E"]], windows: [[0, "W"], [1, "W"]] },
};
