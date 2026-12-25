// The plates of the last ground, as in plates.js: one new sheet, where nothing
// ever stood. They come from all the sheets before it, with a plate at last for
// the two rooms that never had one, and WISHES says what everybody would like.
import { BELOW_PLATES } from "./below.js";
import { DEEP_PLATES } from "./deep.js";
import { PLATES } from "./plates.js";

// Nothing is given for laying one here, since it can be rubbed out again.
const from = (plate, more) => ({ ...plate, copies: 1, needs: undefined, onLay: undefined, ...more });
const { vestibule, passage, crossing, furnace, lodge, drawing, darkroom, twelfth } = PLATES;
const { study, kitchen, boardroom, music } = BELOW_PLATES;
const { hearth, parlour, field, middle } = DEEP_PLATES;

// SPOILERS. What the surveyor's own plate can be, once they have one: two squares,
// and three ways to have daylight (see `over` in index.js). No other sheet has it.
const mine = (shape, doors, windows) => ({ number: "XLII", name: "Your Room", short: "Yours", bare: true, department: "survey", copies: 0, cells: [[0, 0], [0, 1]], doors, windows, drawn: "yours", shape });
export const YOURS = {
  ends: mine("A door at each end, and a window at the side", [[0, "S"], [1, "N"]], [[1, "W"]]),
  corner: mine("One door, and light on two sides", [[0, "S"]], [[1, "N"], [1, "E"]]),
  bay: mine("One door, and a long window seat", [[0, "E"]], [[0, "W"], [1, "W"]]),
};

export const FAIR_PLATES = {
  vestibule,
  passage: { ...passage, copies: 4 },
  crossing: { ...crossing, copies: 4 },
  furnace: from(furnace),
  // Lit already, and its chimney has no sheet above it to warm.
  hearth: from(hearth, { starter: undefined, flue: undefined }),
  lodge: from(lodge),
  kitchen: from(kitchen, { name: "Kitchen", short: undefined }),
  study: from(study, { hiding: undefined }),
  boardroom: from(boardroom),
  parlour: from(parlour),
  music: from(music),
  drawing: from(drawing, { department: "survey" }),
  field: from(field),
  darkroom: from(darkroom, { department: "survey" }),
  twelfth: from(twelfth, { name: "Mr Hale's Room", short: "Hale", department: "survey", lost: undefined }),
  middle: from(middle, { number: "XLI", name: "Miss Lorne's Room", short: "Lorne", bare: true, department: "survey", lost: undefined }),
  ...YOURS,
};

export const FAIR_DEPARTMENTS = { house: "House", survey: "Survey", works: "Works", circulation: "Circulation" };

const standing = (wish) => ({ ...wish, when: { all: [{ reachable: wish.plate }, wish.when] } });
// Everybody's room, what they'd like it to be, and a table for all of them.
export const WISHES = [
  { id: "lorne", plate: "middle", mark: "L", who: "Miss Lorne", say: "a room in the middle of things, with another behind each of its four doors", when: { open: "middle" } },
  { id: "sarr", plate: "study", mark: "S", who: "Dr Sarr", say: "the Study, sharing a wall with a Passage, to hear who's about", when: { beside: ["study", "passage"] } },
  { id: "hale", plate: "twelfth", mark: "H", who: "Mr Hale", say: "his own room, and daylight at the window", when: { daylit: "twelfth" } },
  { id: "ellery", plate: "darkroom", mark: "E", who: "Dr Ellery", say: "the Darkroom, and dark", when: { dark: "darkroom" } },
  { id: "fenn", plate: "lodge", mark: "F", who: "Fenn", say: "the Lodge, and warm for once", when: { warm: "lodge" } },
  { id: "pell", plate: "kitchen", mark: "P", who: "Miss Pell", say: "the Kitchen, sharing a wall with the Boardroom, so that the soup gets there hot", when: { beside: ["kitchen", "boardroom"] } },
  { id: "wray", plate: "drawing", mark: "W", who: "Mr Wray", say: "the Drawing Office, and daylight to work by", when: { daylit: "drawing" } },
  { id: "table", plate: "boardroom", mark: "7", who: "All seven", say: "the Boardroom, which has the only table that's big enough", when: {} },
].map(standing);
// The list as it is for the second house.
export const secondWishes = (yours) => [
  ...WISHES.slice(0, -1),
  standing({ id: "you", plate: yours, mark: "Y", mine: true, who: "The surveyor", say: "a room with daylight, over the place where Miss Lorne's was", when: { all: [{ daylit: yours }, { over: [yours, "middle"] }] } }),
  { ...WISHES.at(-1), mark: "8", who: "All eight" },
];
