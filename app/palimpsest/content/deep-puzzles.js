// SPOILERS: how the fourth ground's puzzles are solved, as in puzzles.js. The
// two sheets share these.
import { ANNEXE_ITEMS } from "./annexe-puzzles.js";
import { BELOW_PUZZLES } from "./below-puzzles.js";
import { POST } from "./epilogue.js";
import { ITEMS, PEOPLE } from "./puzzles.js";

const HOURS = { noon: "Noon", "ten-to-six": "Ten to six", six: "Six o'clock", "ten-to-eight": "Ten to eight", "ten-to-eleven": "Ten to eleven" };
const { bells, telephone, hands, supper, pass } = BELOW_PUZZLES;

export const DEEP_PUZZLES = {
  // Solved by now, all four, and still in their rooms.
  bells, telephone, hands,
  supper: { ...supper, ground: "below" },
  post: { ...POST, ground: "fair" },
  fire: {
    room: "hearth",
    scope: "forever",
    uses: ["laying"],
    start: "cold",
    end: "lit",
    choices: [["damper", "Pull the damper"], ["sticks", "Put in sticks"], ["paper", "Put in paper"], ["match", "Strike a match"]],
    steps: [
      { from: "cold", on: "damper", to: "open", say: "Something shifts, up in the dark, and a little soot comes down. You can feel it draw." },
      { on: "damper", to: "cold", say: "It shuts, and brings down what you had put there. You clear out the grate." },
      { from: "cold", on: "paper", say: "The damper is shut. You'd only smoke the house." },
      { from: "cold", on: "sticks", say: "The damper is shut. You'd only smoke the house." },
      { from: "open", on: "paper", to: "paper", say: "You crumple it, loosely, and put it in the grate." },
      { from: "paper", on: "sticks", to: "laid", say: "You stand them round it like a tent." },
      { from: "laid", on: "match", to: "lit", say: "One match. It goes up as if it had been waiting, and somewhere overhead the bricks begin to tick with the heat." },
      { from: "paper", on: "match", to: "open", say: "It flares, and it's gone. There's nothing to go on with." },
      { on: "match", say: "There's nothing in the grate that would take." },
      { on: "sticks", say: "You put them in, and they lie there like sticks. You take them out again." },
      { on: "paper", say: "There's enough in there." },
    ],
  },
  // Five things on five pegs, in the order of their use.
  pegs: {
    room: "instruments",
    scope: "forever",
    uses: ["pegs"],
    look: "pegs",
    order: { begin: ["chain", "pen", "staff", "pencil", "level"], answer: ["pencil", "chain", "level", "staff", "pen"] },
    names: { pencil: "Pencil", chain: "Chain", level: "Level", staff: "Staff", pen: "Pen" },
    give: ["field-2"],
    say: {
      solved: "The pegs sink a little under them, all five, and in the bench below a drawer comes open.",
      after: "Everything is in the order of its use.",
    },
  },
  clock: {
    room: "clockroom",
    scope: "forever",
    uses: ["hour"],
    start: "stopped",
    end: "going",
    choices: Object.entries(HOURS).map(([id, text]) => [`set ${id}`, text]),
    steps: Object.keys(HOURS).map((id) => (id === "ten-to-eight"
      ? { on: "set ten-to-eight", to: "going", say: "It takes a breath and goes. In the room under your feet, or over your head, another clock is keeping time with it. The face has swung open by an inch." }
      : { on: `set ${id}`, say: "It ticks four times, thinks better of it, and stops." })),
  },
  trunk: {
    room: "cartshed",
    scope: "forever",
    uses: ["hour"],
    start: "locked",
    end: "open",
    steps: [
      { on: "with trunkkey", to: "open", leave: "trunkkey", give: ["ticket"], say: "It turns as if it had been oiled this morning." },
      { on: "with first", say: "It won't open for paper." },
    ],
  },
  // A blank sheet on its way up: from the oldest wall to the next…
  stow: {
    room: "pantry",
    scope: "forever",
    uses: ["safe"],
    start: "empty",
    end: "stowed",
    steps: [
      { on: "with first", when: { cold: "pantry" }, to: "stowed", leave: "first", say: "You roll the sheet and slide it into the safe. The cold closes round it. It'll keep." },
      { on: "with first", say: "The safe is sweating. There's a fire on the other side of the wall, and paper wouldn't last a week in there. You keep hold of it." },
      { on: "with trunkkey", say: "It's a safe for meat. It hasn't got a lock." },
    ],
  },
  // …and from there to the one above that.
  pass,
  pages: {
    room: "library",
    scope: "forever",
    uses: ["chimney"],
    start: "stuck",
    end: "loose",
    choices: [["turn page", "Turn the page"]],
    steps: [
      { on: "turn page", when: { warm: "library" }, to: "loose", give: ["first-copy"], say: "There's a chimney in the wall behind it, ticking with heat. The pages have dried as crisp as toast, and they turn." },
      { on: "turn page", say: "Cold and damp have made one page of them all. If you pulled, you'd have a handful of pulp. It wants drying out." },
    ],
  },
  // Who began it. The end of the act.
  first: {
    room: "vestibule",
    scope: "forever",
    uses: ["began", "left-off", "redrawn"],
    form: {
      asks: "In the matter of the house, and how it began. I have only the old forms. Please complete. One from each expedition. C. Wray",
      blanks: [
        { id: "who", label: "The house was first drawn by", choices: { ...PEOPLE, pell: { text: "Miss Pell", mentions: "Pell" }, lorne: { text: "Miss Lorne", mentions: "Lorne" }, five: { text: "the five Trustees", mentions: "all five" } } },
        { id: "before", label: "Until it was drawn, there was only", choices: {
          house: { text: "an older house", mentions: "house" }, door: { text: "a front door", mentions: "front door" }, clock: { text: "a clock", mentions: "clock" }, chimney: { text: "a chimney", mentions: "chimney" },
        } },
        { id: "left", label: "That person is still down there because", choices: {
          struck: { text: "a line was struck out", mentions: "struck out" }, wet: { text: "the paper was never sized", mentions: "Not sized" }, passage: { text: "a room was taken for a passage", mentions: "A passage" }, train: { text: "a train was missed", mentions: "return half" },
        } },
      ],
      answer: ["lorne", "door", "passage"],
    },
    give: ["deep-reply"],
    say: {
      solved: "You push it under the door. He must have been sitting right behind it. You can hear him read it twice.",
      wrong: "You push it under the door. It comes back with a pencilled note: I don't think that can be right, can it? C.W.",
      once: "You have sent this expedition's form. There will be another next time.",
      after: "It has been accepted.",
    },
  },
};

export const DEEP_ITEMS = {
  ...Object.fromEntries(Object.entries({ ...ITEMS, ...ANNEXE_ITEMS }).filter(([, item]) => item.tool)),
  first: { name: "the blank sheet", room: "drafting", taken: "You take out the pins and roll it up. It's heavy, for a sheet with nothing on it." },
  trunkkey: { name: "the small key", room: "clockroom", taken: "You take the key off its hook. It's warm, like something that has been in a pocket." },
};
