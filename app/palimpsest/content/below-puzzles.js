// SPOILERS: how the third ground's puzzles are solved, as in puzzles.js. The
// two sheets share these, and `room` says on which of them each one is.
import { ITEMS, PEOPLE, PUZZLES } from "./puzzles.js";
import { ANNEXE_ITEMS } from "./annexe-puzzles.js";

// The first ground's puzzles are all still there in 1941. Two of them are
// offered things they never were before.
const also = (puzzle, ...steps) => ({ ...puzzle, steps: [...puzzle.steps, ...steps] });

const HANDS = { sarr: "Dr Sarr's note", ellery: "Dr Ellery's letter", fenn: "Fenn's card", pell: "Miss Pell's card", wray: "Mr Wray's register" };
const ROOMS = { kitchen: "the Old Kitchen", library: "the Library", study: "the Study", boardroom: "the Boardroom", tracing: "the Tracing Room" };

export const BELOW_PUZZLES = {
  ...PUZZLES,
  lamp: also(PUZZLES.lamp, { on: "with plate", say: "Black glass under a violet light. Five pale smudges, and no more than that." }, { on: "with envelope", say: "Good plain gum, and good plain ink. Nothing shines." }),
  develop: also(PUZZLES.develop, { on: "with plate", say: "It has been developed already, and by somebody in a hurry. It wants enlarging." }, { on: "with envelope", say: "Wet it and you'd lose what's written inside." }),
  // Five bells in a row, by the rooms they ring from.
  bells: {
    room: "kitchen",
    scope: "forever",
    uses: ["bells"],
    look: "bells",
    order: { begin: ["study", "library", "music", "waiting", "boardroom"], answer: ["waiting", "music", "study", "boardroom", "library"] },
    names: { waiting: "Waiting Room", music: "Music Room", study: "Study", boardroom: "Board", library: "Library" },
    say: {
      solved: "They ring by themselves, left to right, one after another. Behind the wall a rope begins to run, and the hoist comes up with something in it.",
      after: "Every bell has its own name.",
    },
  },
  // Who has the Trustees' telephone now.
  telephone: {
    room: "telephone",
    scope: "forever",
    uses: ["lines", "post"],
    start: "quiet",
    end: "rung",
    choices: Object.entries(ROOMS).map(([id, name]) => [`ring ${id}`, name[4].toUpperCase() + name.slice(5)]),
    steps: [
      { on: "ring tracing", to: "rung", give: ["call"], say: "You ask for the Tracing Room. The line hums, and climbs." },
      { on: "ring kitchen", say: "You ask for the Old Kitchen. It rings in the next room but one. Somebody lifts it, says “Soup,” and hangs up." },
      { on: "ring library", say: "You ask for the Library. Someone lifts it and says nothing, reproachfully." },
      { on: "ring study", say: "You ask for the Study. It rings and rings. Under the ringing you can hear a glass being put down." },
      { on: "ring boardroom", say: "You ask for the Boardroom. No such line, says the exchange. Not since the summer." },
    ],
  },
  // Whose hand the Trustees write in.
  hands: {
    room: "tracing",
    scope: "forever",
    uses: ["smudge", "tracing"],
    start: "apart",
    end: "matched",
    choices: Object.entries(HANDS).map(([id, text]) => [`hand ${id}`, text]),
    steps: Object.keys(HANDS).flatMap((id) => [
      { on: `hand ${id}`, when: { not: { daylit: "tracing" } }, say: "There's no day behind the glass. You can't see through one sheet, let alone two." },
      id === "wray"
        ? { on: "hand wray", to: "matched", give: ["same-hand"], say: "You slide one under the other, and they stop being two." }
        : { on: `hand ${id}`, say: { sarr: "Upright, and very black. Not a smear anywhere. It isn't this one.", ellery: "Square capitals, each one finished before the next. It isn't this one.", fenn: "Pencil, and pressed hard. It leans the other way. It isn't this one.", pell: "Round, and floury. It leans the other way. It isn't this one." }[id] },
    ]),
  },
  // The only way up: something left in the hollow, for the sheet above.
  leave: {
    room: "study",
    scope: "expedition",
    uses: ["hollow"],
    start: "empty",
    end: "left",
    steps: [{ on: "with plate", to: "left", leave: "plate", say: "You stand the box at the back of the cupboard and shut the door on it. It'll keep. It has four years to." }],
  },
  // A blank sheet on its way up, from further down. This part of its journey is
  // on another ground, which has it from here (content/deep-puzzles.js).
  pass: {
    room: "study",
    ground: "deep",
    scope: "forever",
    uses: ["hollow"],
    start: "empty",
    end: "passed",
    steps: [{ on: "with first", to: "passed", leave: "first", say: "You stand it at the back of the cupboard, behind the sherry. That's as far up as this ground goes. It'll be in the wall of whatever they build over the Study in 1941." }],
  },
  reveal: {
    room: "laboratory",
    scope: "forever",
    uses: ["power", "pipes"],
    start: "blank",
    end: "seen",
    steps: [
      { on: "with first", when: { powered: "laboratory" }, to: "seen", leave: "first", give: ["first-seen"], say: "You unroll it on the bench. The paper goes dark, and a whole house lights up." },
      { on: "with first", say: "A blank sheet under a dead lamp. It wants power." },
    ],
  },
  steam: {
    room: "refectory",
    scope: "forever",
    uses: ["warmth", "pipes"],
    start: "sealed",
    end: "open",
    steps: [
      { on: "with envelope", when: { warm: "refectory" }, to: "open", leave: "envelope", give: ["sarr-letter"], say: "The tray on top of the radiator is just off the boil. You hold the flap over it, and the gum lets go." },
      { on: "with envelope", say: "The radiator is stone cold, and so is the water in the tray. The gum has had four years, and it holds." },
      { on: "with plate", say: "Heat would crack it. You keep it well away." },
      { on: "with survey", say: "It isn't damp." },
      { on: "with negative", say: "Heat would crack it. You keep it well away." },
    ],
  },
  enlarge: {
    room: "laboratory",
    scope: "forever",
    uses: ["power", "steady", "pipes"],
    start: "dark",
    end: "seen",
    steps: [
      { on: "with plate", when: { all: [{ powered: "laboratory" }, { steady: "laboratory" }] }, to: "seen", give: ["photo-supper"], say: "You slide in the plate and turn the lens. Nothing moves but the light. The wall fills up with people." },
      { on: "with plate", when: { powered: "laboratory" }, say: "The wall fills up with people, and they shiver until there are fifty of them. The dynamo is only next door, and the whole bench is humming." },
      { on: "with plate", say: "The lamp is dead. You hold the plate up to your eye: a table, and some pale smudges round it." },
      { on: "with negative", say: "It hasn't been developed. The lamp would fog it." },
      { on: "with survey", say: "It's paper. Nothing would come through." },
      { on: "with envelope", say: "It's paper. Nothing would come through." },
    ],
  },
  // Who the Trustees are. The end of the act.
  supper: {
    room: "vestibule",
    scope: "forever",
    uses: ["trustees", "seating"],
    form: {
      asks: "In the matter of the people who were in the house. Please complete. We take one form from each expedition. The Trustees",
      blanks: [
        { id: "where", label: "They are at supper in the", choices: {
          kitchen: { text: "Old Kitchen", mentions: "Kitchen" }, library: { text: "Library", mentions: "Library" }, music: { text: "Music Room", mentions: "Musical" }, boardroom: { text: "Boardroom", mentions: "Boardroom" }, refectory: { text: "Refectory", mentions: "Refectory" },
        } },
        { id: "place", label: "The place that is empty is laid for", choices: { ...PEOPLE, pell: { text: "Miss Pell", mentions: "Pell" } } },
        { id: "trustees", label: "The Trustees, since 1937, have been", choices: { ...PEOPLE, pell: { text: "Miss Pell", mentions: "Pell" }, five: { text: "the same five", mentions: "all five" } } },
      ],
      answer: ["boardroom", "wray", "wray"],
    },
    give: ["below-reply"],
    say: {
      solved: "You push it under the door. You hear it picked up on the other side, and then somebody sitting down on the step.",
      wrong: "You push it under the door. A slip comes the other way: The Trustees regret that they can't accept this entry.",
      once: "You have sent this expedition's form. There will be another next time.",
      after: "It has been accepted.",
    },
  },
};

export const BELOW_ITEMS = {
  ...ITEMS,
  ...Object.fromEntries(Object.entries(ANNEXE_ITEMS).filter(([, item]) => item.tool)),
  plate: { name: "the box with the plate", room: "kitchen", taken: "You take the box. Something in it is made of glass." },
  // Where these are found is a hollow in a wall, and that can be any room's.
  first: { name: "the blank sheet", room: null, taken: "You take the roll. The edges have gone brown, and there's still nothing on it." },
  envelope: { name: "the sealed envelope", room: null, taken: "You take the envelope. The gum has gone as hard as varnish. A good hot radiator would see to it." },
};
