// The puzzles of Quiet Hours. Each was found by scripts/quiet/, chosen by hand,
// and has exactly one answer that needs every bell (tests/unit/quiet.test.js).
// Places are in steps, from the top left corner of a town 7 wide and 9 tall.
import { HIGH, LOW } from "./sound.js";
import { PEOPLE } from "./people.js";

// `bells` is a letter for each: L for low, H for high. Three carry less far.
// `answer` is [tower, ticks late] for each bell, in that order. A whole night has
// `hours`, a time for each of them, and a letter an hour for each house: z for
// asleep, a for awake and - for out.
const town = (id, name, bells, rest) => ({
  id, name, ...rest,
  houses: rest.houses.map((h) => ({ ...h, who: PEOPLE[h.who] })),
  bells: [...bells].map((letter) => ({ voice: letter === "H" ? HIGH : LOW, reach: bells.length > 2 ? 4.25 : 4.75 })),
});

export const TOWNS = [
  // High Street: one low bell.
  town("one-window", "One window", "L", {
    walls: [[1.5, 3.5, 0.5, 2]],
    clock: [2.75, 3],
    towers: [[6.25, 8.25]],
    houses: [
      { place: [4.25, 7], asleep: true, who: "bram" },
      { place: [5.25, 1.5], asleep: false, who: "ines" },
    ],
    answer: [[0, 2]],
    tip: "Tap the tower to hang your bell. Then drag it along the strip until the calm, in orange, lies over the bed.",
  }),
  town("other-tower", "The other tower", "L", {
    walls: [[0.5, 3.75, 2, 0.5], [1.75, 2.25, 3, 0.5]],
    clock: [1.5, 5],
    towers: [[5.25, 7.75], [3, 4.75]],
    houses: [
      { place: [3.625, 7.25], asleep: true, who: "twins" },
      { place: [2.75, 1.75], asleep: false, who: "hettie" },
    ],
    answer: [[0, 1.5]],
    tip: "Anyone awake has to hear the hour, so don’t hush them too.",
  }),
  town("two-beds", "Two beds", "L", {
    walls: [[0.75, 1, 0.5, 2.25], [6, 3.25, 0.5, 3]],
    clock: [2.75, 4.75],
    towers: [[2.25, 3], [5.75, 1.25], [4, 0.75]],
    houses: [
      { place: [1.75, 1], asleep: true, who: "lorne" },
      { place: [4.75, 2.25], asleep: true, who: "osk" },
      { place: [6, 8.25], asleep: false, who: "dunnock" },
    ],
    answer: [[2, 1.5]],
    tip: "Tap a house to listen at its window. The strip shows when each sound gets there.",
  }),
  town("past-the-clock", "Past the clock", "L", {
    walls: [[6.25, 1.25, 0.5, 3], [1.75, 4, 0.5, 1.75], [3.25, 0.25, 2, 0.5]],
    clock: [3.75, 1.75],
    towers: [[2.5, 6.5], [0.5, 8.25], [4, 7]],
    houses: [
      { place: [0.5, 5.625], asleep: true, who: "osk" },
      { place: [3.25, 5.75], asleep: true, who: "posy" },
      { place: [1.75, 1], asleep: false, who: "abel" },
      { place: [5, 8], asleep: false, who: "ines" },
    ],
    answer: [[0, 3]],
    tip: "The clock only carries so far. Past that, your bell can bring the hour.",
  }),
  town("round-the-corner", "Round the corner", "L", {
    walls: [[3.75, 6, 0.5, 1.25], [2, 6, 1.75, 0.5], [0, 1.5, 2.5, 0.5], [2, 2, 0.5, 1], [2.25, 4, 2, 0.5]],
    clock: [4.25, 2.5],
    towers: [[1.5, 5.5], [5.75, 4.75], [5.25, 6.75], [2.75, 7]],
    houses: [
      { place: [0.75, 4.25], asleep: true, who: "posy" },
      { place: [3.25, 5.5], asleep: true, who: "teale" },
      { place: [6.25, 6.25], asleep: true, who: "bram" },
      { place: [1.75, 1], asleep: false, who: "ines" },
      { place: [3, 1], asleep: false, who: "abel" },
    ],
    answer: [[3, 0.5]],
    tip: "Sound goes round walls. It just takes a little longer.",
  }),
  town("a-late-bell", "A late bell", "L", {
    walls: [[0.75, 1.25, 0.5, 3.25], [3, 0.75, 2.75, 0.5], [3, 8.25, 3, 0.5]],
    clock: [2, 3],
    towers: [[2.75, 7.75], [1, 6], [3, 4.5], [5.5, 7.75]],
    houses: [
      { place: [3.75, 7.25], asleep: true, who: "teale" },
      { place: [1.25, 7.75], asleep: true, who: "bram" },
      { place: [2.25, 1], asleep: false, who: "hettie" },
      { place: [2.25, 6.5], asleep: false, who: "dunnock" },
    ],
    answer: [[0, 3.5]],
  }),
  town("the-yard", "The yard", "L", {
    walls: [[3.5, 2.25, 3.5, 0.5], [3.5, 2.75, 0.5, 2], [3.5, 5.75, 3.5, 0.5]],
    clock: [1, 5],
    towers: [[2.625, 3.75], [4.5, 1.5], [0.5, 8.5], [2, 8]],
    houses: [
      { place: [1.5, 0.75], asleep: true, who: "bram" },
      { place: [1.625, 2.25], asleep: true, who: "twins" },
      { place: [5.25, 5], asleep: true, who: "lorne" },
      { place: [4, 5.25], asleep: true, who: "osk" },
      { place: [0.5, 2], asleep: false, who: "dunnock" },
      { place: [0.5, 6], asleep: false, who: "abel" },
    ],
    answer: [[0, 1]],
  }),
  town("high-street", "High Street", "L", {
    walls: [[0.25, 1.5, 2.25, 0.5], [5.5, 3, 0.5, 3.25], [4, 3, 1.5, 0.5], [2, 5.75, 2, 0.5]],
    clock: [5, 6],
    towers: [[2.5, 7.75], [3, 4.75], [3.75, 1], [1.25, 4.25], [3, 2.75]],
    houses: [
      { place: [6.5, 0.75], asleep: true, who: "twins" },
      { place: [3.5, 3.75], asleep: true, who: "lorne" },
      { place: [0.5, 6.25], asleep: true, who: "osk" },
      { place: [2.25, 3.5], asleep: false, who: "abel" },
      { place: [6.25, 7], asleep: false, who: "ines" },
      { place: [0.75, 7.5], asleep: false, who: "hettie" },
    ],
    answer: [[1, 1.5]],
  }),
  // Church Row: a second low bell, then a high one.
  town("two-bells", "Two bells", "LL", {
    walls: [[4.25, 5.5, 0.5, 2.5], [2.5, 5.5, 1.75, 0.5]],
    clock: [3.5, 6.5],
    towers: [[4.75, 1], [3, 8.5], [6.25, 5.5]],
    houses: [
      { place: [1.25, 2.125], asleep: true, who: "lorne" },
      { place: [5.25, 4.25], asleep: true, who: "osk" },
      { place: [1.625, 8.5], asleep: true, who: "posy" },
      { place: [2.5, 7], asleep: false, who: "ines" },
    ],
    answer: [[0, 1.5], [1, 1.5]],
    tip: "Orange shows only the bell in your hand. Listen at a window to hear them both.",
  }),
  town("a-bell-each", "A bell each", "LL", {
    walls: [[0.25, 8.5, 2, 0.5], [3, 3.75, 0.5, 3], [0.75, 0.75, 2.5, 0.5]],
    clock: [1.75, 5],
    towers: [[5, 4.75], [0.75, 7.25], [6, 2.75], [5, 6.5]],
    houses: [
      { place: [4.75, 1.25], asleep: true, who: "osk" },
      { place: [2.5, 7], asleep: true, who: "posy" },
      { place: [3.5, 7.75], asleep: true, who: "teale" },
      { place: [4, 2.5], asleep: false, who: "hettie" },
      { place: [4, 3.75], asleep: false, who: "dunnock" },
    ],
    answer: [[1, 0.5], [2, 3]],
  }),
  town("the-far-bed", "The far bed", "LL", {
    walls: [[2, 8.5, 1.75, 0.5], [0.25, 6.75, 3, 0.5], [3.75, 0.5, 3, 0.5], [5.75, 5.25, 0.5, 1.25]],
    clock: [1.25, 5.25],
    towers: [[2.25, 4], [5.25, 7], [3, 1.75], [0.75, 1.5]],
    houses: [
      { place: [6.5, 1.5], asleep: true, who: "posy" },
      { place: [1.75, 2], asleep: true, who: "teale" },
      { place: [5.75, 2.75], asleep: true, who: "bram" },
      { place: [3.75, 6], asleep: true, who: "twins" },
      { place: [5, 5.25], asleep: false, who: "dunnock" },
      { place: [1.5, 8.25], asleep: false, who: "abel" },
    ],
    answer: [[1, 1], [3, 2]],
    tip: "Your own bells can wake people too.",
  }),
  town("the-watch", "The watch", "LL", {
    walls: [[3.75, 0.25, 3, 0.5], [5.25, 5, 0.5, 1.75], [3.75, 6.25, 1.5, 0.5], [2, 0.5, 0.5, 1.75]],
    clock: [3.5, 2],
    towers: [[5.5, 3.25], [4.25, 4.25], [6, 7.25], [2.75, 3.75], [5.25, 1.25]],
    houses: [
      { place: [6.25, 2], asleep: true, who: "teale" },
      { place: [2.75, 6.25], asleep: true, who: "bram" },
      { place: [1.5, 1.75], asleep: false, who: "abel" },
      { place: [6.5, 6.25], asleep: false, who: "ines" },
      { place: [2.5, 8.25], asleep: false, who: "dunnock" },
    ],
    answer: [[2, 1], [4, 1.5]],
  }),
  town("crooked-lane", "Crooked lane", "LL", {
    walls: [[3.5, 6.5, 2.75, 0.5], [1.25, 5.25, 0.5, 3.25], [0.25, 2, 0.5, 1.75], [4.5, 1.25, 0.5, 2.5], [4.25, 5, 2.75, 0.5]],
    clock: [6, 3],
    towers: [[5.75, 1.5], [2.25, 5.5], [2.75, 1.25], [2.25, 7.5], [1.75, 2.75]],
    houses: [
      { place: [5, 0.75], asleep: true, who: "bram" },
      { place: [1.25, 4.25], asleep: true, who: "twins" },
      { place: [2.875, 6.375], asleep: true, who: "lorne" },
      { place: [3, 2.75], asleep: false, who: "ines" },
      { place: [5.5, 7.5], asleep: false, who: "hettie" },
    ],
    answer: [[0, 1.5], [1, 3.5]],
  }),
  town("a-high-bell", "A high bell", "LH", {
    walls: [[1.25, 5.5, 3, 0.5], [2, 8.25, 3, 0.5]],
    clock: [2, 6.75],
    towers: [[4.75, 3], [3.5, 7.25], [1, 0.75]],
    houses: [
      { place: [2.125, 0.875], asleep: true, who: "twins" },
      { place: [4.75, 5.25], asleep: true, who: "lorne" },
      { place: [6.25, 6], asleep: true, who: "osk" },
      { place: [4.75, 1], asleep: false, who: "abel" },
    ],
    answer: [[0, 1], [2, 3]],
    tip: "This bell is high, like the clock, so it can’t hide the clock. See what it can hide.",
  }),
  town("hush-bell", "Hush, bell", "LH", {
    walls: [[3.25, 7.25, 1.75, 0.5], [3, 1.25, 1.25, 0.5], [2.75, 3.5, 0.5, 2]],
    clock: [5.5, 3.75],
    towers: [[2.5, 6.5], [1.75, 4], [4, 6.5], [5.5, 2]],
    houses: [
      { place: [6.25, 8], asleep: true, who: "lorne" },
      { place: [0.75, 7.875], asleep: true, who: "osk" },
      { place: [4, 5], asleep: false, who: "dunnock" },
      { place: [2.25, 5.25], asleep: false, who: "abel" },
    ],
    answer: [[2, 1.5], [1, 1]],
  }),
  town("back-doors", "Back doors", "LH", {
    walls: [[2, 0.5, 0.5, 2.75], [2.5, 2.75, 1.75, 0.5], [3.75, 0.25, 1.5, 0.5], [2, 4.25, 0.5, 1.5]],
    clock: [1.125, 3.75],
    towers: [[5, 8], [4.25, 6.5], [5.25, 2], [5, 3.75]],
    houses: [
      { place: [6.25, 0.75], asleep: true, who: "osk" },
      { place: [4, 2.25], asleep: true, who: "posy" },
      { place: [6.375, 8.375], asleep: true, who: "teale" },
      { place: [3.75, 4], asleep: false, who: "hettie" },
      { place: [3, 8.25], asleep: false, who: "ines" },
    ],
    answer: [[1, 0], [0, 1.5]],
  }),
  town("four-windows", "Four windows", "LH", {
    walls: [[2.75, 6, 3.25, 0.5], [4.25, 2.25, 0.5, 2], [0.75, 5.5, 0.5, 1.75], [3, 7.5, 1.75, 0.5]],
    clock: [2.25, 2.25],
    towers: [[0.75, 4.5], [4.75, 8.5], [5.25, 2.25], [6.25, 5.5], [2.75, 5.25]],
    houses: [
      { place: [6.5, 2.5], asleep: true, who: "posy" },
      { place: [4, 5.375], asleep: true, who: "teale" },
      { place: [5.25, 7], asleep: true, who: "bram" },
      { place: [6.25, 7.75], asleep: true, who: "twins" },
      { place: [0.75, 2.5], asleep: false, who: "ines" },
      { place: [6, 3.75], asleep: false, who: "dunnock" },
    ],
    answer: [[3, 1.5], [1, 2]],
  }),
  town("church-row", "Church Row", "LLH", {
    walls: [[2.75, 1.25, 2.25, 0.5], [1.75, 4.25, 0.5, 2.75], [2.25, 4.25, 1.5, 0.5], [1.5, 2.75, 3, 0.5]],
    clock: [3.25, 7],
    towers: [[6.5, 2], [5.75, 6.5], [1.25, 3.75], [3.25, 2.25], [4.75, 4.25]],
    houses: [
      { place: [0.75, 1.75], asleep: true, who: "teale" },
      { place: [3.625, 3.75], asleep: true, who: "bram" },
      { place: [1, 5.5], asleep: true, who: "twins" },
      { place: [4.5, 7.25], asleep: true, who: "lorne" },
      { place: [4.75, 8.5], asleep: true, who: "osk" },
      { place: [4.5, 0.75], asleep: false, who: "hettie" },
      { place: [1.5, 8.5], asleep: false, who: "dunnock" },
    ],
    answer: [[1, 0], [2, 1.5], [3, 1]],
    tip: "Three bells, and each carries a little less far.",
  }),
  // The bells are hung once, and serve all three hours.
  town("the-first-night", "The whole night", "LL", {
    hours: ["eleven", "one", "three"],
    walls: [[2.25, 3.25, 0.5, 2], [1, 3.25, 1.25, 0.5], [4.25, 3.75, 0.5, 2.5], [3.25, 1.25, 2.75, 0.5]],
    clock: [0.75, 4.25],
    towers: [[4, 8.25], [6, 7.5], [5.25, 0.75], [1.75, 5.75], [1.25, 1]],
    houses: [
      { place: [1.5, 8], night: "z-a", who: "bram" },
      { place: [5.25, 2.25], night: "z-a", who: "posy" },
      { place: [3.75, 2.25], night: "-z-", who: "dunnock" },
      { place: [3.25, 6.75], night: "-z-", who: "teale" },
      { place: [3.75, 4.75], night: "--z", who: "osk" },
      { place: [3, 0.75], night: "aaz", who: "ines" },
    ],
    answer: [[0, [1.5, 2, 0]], [2, [3, 0.5, 2]]],
    tip: "The bells stay where you hang them all night. How late they ring can change with the hour.",
  }),
];

export const CHAPTERS = [
  { id: "high-street", name: "High Street", from: 0, to: 8 },
  { id: "church-row", name: "Church Row", from: 8, to: 19 },
];

// One hour of a town, as a town of its own. Most have just the one.
export const hoursIn = (town) => town.hours?.length ?? 1;
export const atHour = (town, h) => (!town.hours ? town : {
  ...town,
  houses: town.houses.map((house) => ({ ...house, asleep: house.night[h] === "z", out: house.night[h] === "-" })),
  answer: town.answer.map(([tower, late]) => [tower, late[h]]),
});
export const TOWN = Object.fromEntries(TOWNS.map((t) => [t.id, t]));
