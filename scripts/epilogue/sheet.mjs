// SPOILERS for the epilogue: see docs/palimpsest/spoilers-epilogue.md. The sheet
// itself is in app/palimpsest/content/middle.js. This is what isn't built yet.
const TALL = [[0, 0], [0, 1]];

// What the surveyor's plate can be. Each is two squares, and wants daylight.
export const YOURS = {
  ends: { name: "A door at each end", cells: TALL, doors: [[0, "S"], [1, "N"]], windows: [[1, "W"]] },
  corner: { name: "One door, and light on two sides", cells: TALL, doors: [[0, "S"]], windows: [[1, "N"], [1, "E"]] },
  bay: { name: "One door, and a long window seat", cells: TALL, doors: [[0, "E"]], windows: [[0, "W"], [1, "W"]] },
};
