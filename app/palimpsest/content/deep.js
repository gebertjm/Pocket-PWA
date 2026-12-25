// The plates of 1924, as in plates.js: the older of the fourth ground's two
// sheets. Its newer one has the plates of 1937.
import { BELOW_PLATES } from "./below.js";
import { PLATES } from "./plates.js";

const SQUARE = [[0, 0], [1, 0], [0, 1], [1, 1]];
const TALL = [[0, 0], [0, 1]];
const WIDE = [[0, 0], [1, 0]];

export const DEEP_PLATES = {
  vestibule: PLATES.vestibule,
  passage: { ...PLATES.passage, copies: 3 },
  crossing: { ...PLATES.crossing, copies: 3 },
  // `flue` is the cell its chimney goes up from (engine/history.js).
  hearth: { number: "XXXII", name: "Hearth Hall", short: "Hearth", department: "house", copies: 1, cells: SQUARE, doors: [[1, "S"], [1, "E"], [3, "N"]], windows: [[2, "W"]], emits: "warm", starter: "fire", flue: [0] },
  parlour: { number: "XXXIII", name: "Parlour", department: "house", copies: 1, cells: SQUARE, doors: [[1, "S"], [1, "E"]], windows: [[0, "W"], [2, "N"]], onLay: { coherence: 4 } },
  drafting: { number: "XXXIV", name: "Drawing Floor", department: "survey", copies: 1, cells: SQUARE, doors: [[0, "S"]], windows: [[2, "N"], [3, "N"], [3, "E"]] },
  field: { number: "XXXV", name: "Field Office", department: "survey", copies: 1, cells: WIDE, doors: [[1, "E"], [1, "N"]], windows: [[0, "W"]], onLay: { slips: 1 } },
  instruments: { number: "XXXVI", name: "Instrument Room", short: "Instruments", department: "survey", copies: 1, cells: TALL, doors: [[0, "S"], [0, "W"], [1, "N"]], windows: [] },
  pantry: { number: "XXXVII", name: "Pantry", department: "house", copies: 1, cells: TALL, doors: [[0, "S"]], windows: [], needs: "cold", hiding: [[1, "E"]], onLay: { coherence: 3 } },
  clockroom: { number: "XXXVIII", name: "Clock Room", short: "Clock", department: "survey", copies: 1, cells: [[0, 0]], doors: [[0, "W"]], windows: [[0, "S"]] },
  stair: { number: "XXXIX", name: "Staircase", short: "Stairs", department: "house", copies: 1, cells: [[0, 0]], doors: [[0, "E"]], windows: [[0, "S"]] },
  cartshed: { number: "XL", name: "Cart Shed", department: "survey", copies: 1, cells: WIDE, doors: [[0, "W"], [0, "N"], [1, "N"]], windows: [[1, "E"]] },
  // Neither of these ever had a plate. They can only come back by themselves.
  middle: { number: null, name: "Middle Room", short: "Middle", department: null, copies: 0, lost: true, cells: TALL, doors: [[0, "S"], [1, "N"], [0, "W"], [0, "E"]], windows: [] },
  garden: { number: null, name: "Garden", department: null, copies: 0, lost: true, cells: [[0, 0]], doors: [], windows: [], about: "Four paces square, open to the sky. Lavender, and a wooden label: FOR BALANCE. No door leads out to it." },
};

export const DEEP_DEPARTMENTS = { house: "House", survey: "Survey", circulation: "Circulation" };

// 1937, when it is the newer sheet: the same plates, but that the books in the
// Library have been cold for a long time.
export const OVER_PLATES = { ...BELOW_PLATES, library: { ...BELOW_PLATES.library, needs: "warm" } };
