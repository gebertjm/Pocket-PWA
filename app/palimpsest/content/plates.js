// The Institute's plates as drawn: north up, cells from the south-west corner,
// doors and windows as [cell, side]. Adding a room means adding a plate here.
const SQUARE = [[0, 0], [1, 0], [0, 1], [1, 1]];
const TALL = [[0, 0], [0, 1]];

export const PLATES = {
  vestibule: { number: "I", name: "Vestibule", department: null, copies: 0, cells: [[0, 0]], doors: [[0, "N"], [0, "E"], [0, "W"]], windows: [] },
  passage: { number: "II", name: "Passage", department: "circulation", copies: 4, cells: TALL, doors: [[0, "S"], [1, "N"], [1, "E"]], windows: [], conducts: true },
  crossing: { number: "III", name: "Crossing", department: "circulation", copies: 3, cells: [[0, 0]], doors: [[0, "N"], [0, "E"], [0, "S"], [0, "W"]], windows: [], conducts: true },
  furnace: { number: "IV", name: "Furnace Room", short: "Furnace", department: "works", copies: 1, cells: TALL, doors: [[0, "E"], [1, "E"]], windows: [], emits: "warm" },
  dynamo: { number: "V", name: "Dynamo Room", short: "Dynamo", department: "works", copies: 1, cells: TALL, doors: [[0, "S"], [1, "N"], [1, "W"]], windows: [], needs: "warm", emits: "powered", starter: "dynamo" },
  lodge: { number: "VI", name: "Porter's Lodge", short: "Lodge", department: "house", copies: 1, cells: [[0, 0]], doors: [[0, "E"], [0, "N"]], windows: [], onLay: { slips: 1 } },
  refectory: { number: "VII", name: "Refectory", department: "house", copies: 1, cells: SQUARE, doors: [[2, "W"], [2, "N"], [1, "S"]], windows: [[1, "E"], [3, "E"]], onLay: { coherence: 5 } },
  records: { number: "VIII", name: "Records Room", short: "Records", department: "archive", copies: 1, cells: SQUARE, doors: [[1, "S"]], windows: [[2, "N"], [2, "W"]], onLay: { slips: 1 } },
  drawing: { number: "IX", name: "Drawing Office", department: "archive", copies: 1, cells: [[0, 0], [1, 0]], doors: [[0, "W"], [1, "N"]], windows: [[0, "S"], [1, "S"]], moreTray: 1 },
  laboratory: { number: "X", name: "Laboratory", department: "research", copies: 1, cells: SQUARE, doors: [[0, "S"], [3, "N"]], windows: [], needs: "powered" },
  darkroom: { number: "XIII", name: "Darkroom", department: "research", copies: 1, cells: [[0, 0]], doors: [[0, "S"]], windows: [], needs: "dark" },
};

export const DEPARTMENTS = {
  works: "Works",
  house: "House",
  research: "Research",
  archive: "Archive",
  circulation: "Circulation",
};
