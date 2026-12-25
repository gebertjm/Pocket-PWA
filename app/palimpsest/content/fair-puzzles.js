// The last ground has one thing to do, and it isn't a secret: see WISHES in
// fair.js.
import { DEEP_ITEMS } from "./deep-puzzles.js";
import { WISHES } from "./fair.js";

export const FAIR_PUZZLES = {
  sign: {
    room: "vestibule",
    scope: "expedition",
    // Its sheet is kept for good (save.js), and that is the end.
    signs: true,
    start: "violet",
    end: "signed",
    choices: [["sign", "Sign it"]],
    steps: [
      { on: "sign", when: { all: WISHES.map((w) => w.when) }, to: "signed", give: ["last-letter"], say: "You go over your name in black. All through the house, one after another, doors open." },
      { on: "sign", say: "You pick up the black pen, and put it down again. There's still somebody with nowhere to stand." },
    ],
  },
};

export const FAIR_ITEMS = Object.fromEntries(Object.entries(DEEP_ITEMS).filter(([, item]) => item.tool));
