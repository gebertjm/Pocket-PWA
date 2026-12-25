// The second ground's plates, as in plates.js. Its cabinet has Passages and
// Crossings of its own.
import { PLATES } from "./plates.js";

const SQUARE = [[0, 0], [1, 0], [0, 1], [1, 1]];
const TALL = [[0, 0], [0, 1]];
const WIDE = [[0, 0], [1, 0]];

export const ANNEXE_PLATES = {
  gatehouse: { number: "XIV", name: "Gatehouse", short: "Gate", department: null, copies: 0, cells: [[0, 0]], doors: [[0, "N"], [0, "E"], [0, "S"]], windows: [] },
  passage: { ...PLATES.passage, copies: 4 },
  crossing: { ...PLATES.crossing, copies: 4 },
  pump: { number: "XV", name: "Pump Room", short: "Pump", department: "works", copies: 1, cells: TALL, doors: [[0, "S"], [1, "N"]], windows: [[0, "W"]], emits: "wet", starter: "pump" },
  fan: { number: "XVI", name: "Fan Room", short: "Fan", department: "works", copies: 1, cells: TALL, doors: [[0, "W"], [1, "W"]], windows: [], emits: "aired" },
  glasshouse: { number: "XVII", name: "Glasshouse", department: "research", copies: 1, cells: SQUARE, doors: [[0, "S"], [1, "E"]], windows: [[0, "W"], [2, "W"], [2, "N"], [3, "N"]], needs: "wet" },
  infirmary: { number: "XVIII", name: "Infirmary", department: "house", copies: 1, cells: TALL, doors: [[1, "N"]], windows: [[0, "E"], [1, "E"]], onLay: { coherence: 4 } },
  rags: { number: "XIX", name: "Rag Room", short: "Rags", department: "paper", copies: 1, cells: WIDE, doors: [[0, "N"], [1, "N"]], windows: [[0, "W"]], onLay: { slips: 1 } },
  loft: { number: "XX", name: "Drying Loft", short: "Loft", department: "paper", copies: 1, cells: [[0, 0], [0, 1], [0, 2]], doors: [[0, "W"], [0, "E"], [2, "W"]], windows: [], needs: ["aired", "dry"] },
  model: { number: "XXI", name: "Model Room", short: "Model", department: "research", copies: 1, cells: SQUARE, doors: [[0, "W"], [1, "S"]], windows: [[3, "N"], [3, "E"]] },
  listening: { number: "XXII", name: "Listening Room", short: "Listening", department: "research", copies: 1, cells: [[0, 0]], doors: [[0, "S"]], windows: [], needs: ["still", "dry"] },
  size: { number: "XXIII", name: "Size Kitchen", short: "Size", department: "paper", copies: 1, cells: WIDE, doors: [[0, "N"], [1, "E"]], windows: [[1, "S"]] },
  // No plate of this is left. It can only come back by itself.
  vat: { number: "XXIV", name: "Vat Room", short: "Vat", department: null, copies: 0, lost: true, cells: TALL, doors: [[0, "S"]], windows: [], needs: "wet" },
};

export const ANNEXE_DEPARTMENTS = { works: "Works", paper: "Paper", research: "Research", house: "House", circulation: "Circulation" };
