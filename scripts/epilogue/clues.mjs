// SPOILERS. What a player can learn about the sheet of 1931, as tests on where
// its rooms could stand. `from` has the words it's learnt from, twice over: they
// must be there to read, in papers.mjs or in the released game.
const HALL = [[2, 0]];
const next = (a, b, dx, dy) => a.some(([x, y]) => b.some(([u, v]) => u === x + dx && v === y + dy));
const beside = (a, b) => [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([dx, dy]) => next(a, b, dx, dy));
const covers = (cells, x, y) => cells.some(([u, v]) => u === x && v === y);
const EVERY = ["crossing", "crossing-west", "landing", "passage", "cloakroom", "motor", "committee", "apparatus", "cold", "reading", "smoking", "copying"];

export const CLUES = [
  { text: "What is on the sheets before and after was on this one", rule: "both", from: [["paper", "how-i-copy", "was on the one between"], ["paper", "pencil-note", "never put a thing back once he has moved it"]] },
  { text: "Nothing was on it that is on neither", rule: "neither", from: [["paper", "how-i-copy", "nothing on the one between that isn't on one of its neighbours"], ["paper", "pencil-note", "never put a thing back once he has moved it"]] },
  { text: "The stair comes up on the left of the hall", of: ["landing"], holds: ({ landing }) => next(HALL, landing, -1, 0), from: [["paper", "minutes-1931", "on the left of the front hall"], ["sign", "hollow", "by the wall of the front hall"]] },
  { text: "The Cloakroom is next to the hall", of: ["cloakroom"], holds: ({ cloakroom }) => beside(HALL, cloakroom), from: [["paper", "coat-ticket", "By the front hall"], ["paper", "drivers-card", "next to the front hall"]] },
  // Whichever square of the Pantry you think the safe is in.
  { text: "The Cold Store is round the Pantry's safe", of: ["cold"], holds: ({ cold }) => covers(cold, 4, 2) || covers(cold, 4, 3), from: [["paper", "bill-1931", "Built the Cold Store round it"], ["paper", "drivers-card", "They keep it in the old safe"]] },
  { text: "The Motor House is on the east wall", of: ["motor"], holds: ({ motor }) => motor.some(([x]) => x === 4), from: [["paper", "bill-1931", "big doors in the east wall"], ["paper", "drivers-card", "straight through the east wall"]] },
  { text: "The Smoking Room is on the west wall", of: ["smoking"], holds: ({ smoking }) => smoking.some(([x]) => x === 0), from: [["paper", "minutes-1931", "we smoke on the west"], ["paper", "smoking-rules", "the west window"]] },
  { text: "The Passage runs up to the north wall", of: ["passage"], holds: ({ passage: [[x, y], [u, v]] }) => x === u && Math.max(y, v) === 5, from: [["paper", "bill-1931", "running up to the north wall"], ["sign", "notice", "runs straight to the north wall"]] },
  { text: "The two Crossings are side by side", of: ["crossing", "crossing-west"], holds: (r) => next(r.crossing, r["crossing-west"], -1, 0), from: [["paper", "minutes-1931", "two Crossings, side by side"], ["paper", "drivers-card", "two Crossings, side by side"]] },
  { text: "The Committee Room shares a wall with the west one", of: ["committee", "crossing-west"], holds: (r) => beside(r.committee, r["crossing-west"]), from: [["paper", "minutes-1931", "a wall in common with the west one"], ["paper", "drivers-card", "through the wall from the west one"]] },
  { text: "Straight behind the east one there's no room", of: EVERY, holds: (r) => { const [x, y] = r.crossing[0]; return y < 5 && !Object.values(r).some((cells) => covers(cells, x, y + 1)); }, from: [["paper", "bill-1931", "straight behind the Crossing on the east"], ["paper", "pencil-note", "quiet behind the east Crossing"]] },
];
