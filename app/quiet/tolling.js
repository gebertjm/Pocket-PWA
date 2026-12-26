// The map of Tolling: 9 steps wide and 7 tall. The river comes in at the top
// right and leaves at the bottom. Pure data; hub.js draws it.
export const ACROSS = 9;
export const DOWN = 7;
export const RIVER = [[7.3, -0.3], [7.1, 0.9], [6.7, 2], [6.2, 3], [6.5, 4.1], [6.1, 5.2], [5.3, 6.1], [4.9, 7.3]];

// The parts of town, one a chapter. `at` is its middle, and `roofs` its houses.
export const PARTS = [
  { id: "high-street", name: "High Street", at: [1.35, 3.1], roofs: [[0.45, 2.8], [0.9, 2.75], [1.35, 2.7], [1.8, 2.65], [2.2, 2.6], [0.6, 3.55], [1.05, 3.5], [1.55, 3.45], [2.05, 3.4]] },
  { id: "church-row", name: "Church Row", at: [3.75, 1.6], roofs: [[2.85, 1.35], [3.3, 1.2], [3.75, 1.1], [4.2, 1.05], [4.65, 1.1], [3.05, 2.05], [3.5, 2], [4, 1.95], [4.5, 2]] },
  { id: "the-lanes", name: "The Lanes", at: [2.15, 5], roofs: [[1.3, 4.65], [1.75, 4.5], [2.2, 4.7], [2.65, 4.5], [1.5, 5.4], [2, 5.5], [2.45, 5.35], [2.95, 5.3]] },
  { id: "midwinter", name: "The Market", at: [4.35, 3.45], roofs: [[3.6, 3.1], [4.05, 2.95], [4.55, 2.95], [5, 3.1], [3.7, 3.9], [4.2, 4], [5.1, 3.9]] },
  { id: "the-waterside", name: "The Waterside", at: [4.75, 5.35], roofs: [[4, 5.2], [4.45, 5.05], [4.95, 5], [5.4, 4.9], [4.3, 5.8], [4.8, 5.75]] },
  { id: "the-far-bank", name: "The Far Bank", at: [7.5, 4.35], roofs: [[7.05, 3.95], [7.45, 3.85], [7.9, 3.95], [7.1, 4.75], [7.55, 4.85], [7.95, 4.75]] },
];

// The last part, which the map only has once it's found. In its place, near enough.
export const LATER = { id: "the-thaw", name: "The Thaw", at: [7.9, 1.2], roofs: [[7.5, 0.95], [8.25, 1.45], [7.65, 1.5]] };
// And what the map has once that's over: where the clock stands. It's drawn over
// the kiln, which nobody has to find by then.
export const AFTER = { id: "the-square", name: "The Square", at: [1.4, 1.4], roofs: [[1.05, 1.15], [1.8, 1.13], [1.1, 1.7], [1.75, 1.65]] };
// Whose windows light up again as each of its puzzles is solved.
export const LIGHTS = { "no-clock": ["the-far-bank"], "sound-asleep": ["high-street"], "put-it-elsewhere": ["the-lanes"], "a-good-dog": ["the-waterside"], "the-thaw": ["church-row", "midwinter"] };

// Places outside the streets, where nobody sleeps.
export const PLACES = [
  { id: "kiln", name: "Kiln", at: [1, 0.9] },
  { id: "mill", name: "Mill", at: [6.05, 0.6] },
  { id: "lock", name: "Lock", at: [7.75, 1.2] },
  { id: "quarry", name: "Quarry", at: [8.45, 2.6] },
  { id: "chapel", name: "Old chapel", at: [0.6, 6.25] },
  { id: "boathouse", name: "Boathouse", at: [3.7, 6.5] },
  { id: "signal-box", name: "Signal box", at: [7.6, 6.2] },
];
