// The plates of 1937, as in plates.js: the older of the third ground's two
// sheets. Its newer one has the plates of 1941.
import { OLDER, PLATES } from "./plates.js";

const SQUARE = [[0, 0], [1, 0], [0, 1], [1, 1]];
const WIDE = [[0, 0], [1, 0]];

export const BELOW_PLATES = {
  vestibule: PLATES.vestibule,
  // There are pipes in the ground under these, and pipes last (engine/history.js).
  passage: { ...PLATES.passage, copies: 4 },
  crossing: { ...PLATES.crossing, copies: 4 },
  study: { ...OLDER.plates.study, department: "house", copies: 1 },
  kitchen: { number: "XXV", name: "Old Kitchen", short: "Kitchen", department: "house", copies: 1, cells: WIDE, doors: [[1, "N"], [1, "E"]], windows: [[0, "S"], [1, "S"]], onLay: { coherence: 3 } },
  waiting: { number: "XXVI", name: "Waiting Room", short: "Waiting", department: "house", copies: 1, cells: WIDE, doors: [[0, "W"], [0, "N"], [1, "N"]], windows: [[0, "S"], [1, "S"]] },
  library: { number: "XXVII", name: "Library", department: "paper", copies: 1, cells: [[0, 0], [0, 1], [0, 2]], doors: [[0, "E"]], windows: [[1, "W"], [2, "W"]], onLay: { slips: 1 } },
  music: { number: "XXVIII", name: "Music Room", short: "Music", department: "house", copies: 1, cells: WIDE, doors: [[0, "S"], [1, "S"]], windows: [] },
  telephone: { number: "XXIX", name: "Telephone Room", short: "Telephone", department: "house", copies: 1, cells: [[0, 0]], doors: [[0, "S"], [0, "N"]], windows: [] },
  boardroom: { number: "XXX", name: "Boardroom", department: "house", copies: 1, cells: SQUARE, doors: [[0, "S"]], windows: [[2, "W"], [2, "N"], [3, "N"]], onLay: { coherence: 4 } },
  tracing: { number: "XXXI", name: "Tracing Room", short: "Tracing", department: "paper", copies: 1, cells: WIDE, doors: [[1, "S"]], windows: [[0, "W"], [0, "N"], [1, "N"]] },
};

export const BELOW_DEPARTMENTS = { house: "House", paper: "Paper", circulation: "Circulation" };
