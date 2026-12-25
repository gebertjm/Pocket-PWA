// SPOILERS: how the second ground's puzzles are solved, as in puzzles.js.
import { ITEMS, PEOPLE } from "./puzzles.js";

// Three wheels on one chain, as bits: which are open. An end wheel turns itself
// and the middle one; the middle one turns all three.
const TURNS = { left: 0b110, middle: 0b111, right: 0b011 };
const wheels = (n) => n.toString(2).padStart(3, "0");
const open = (bit) => Array.from({ length: 8 }, (_, n) => wheels(n)).filter((s) => s[bit] === "1");

export const ANNEXE_PUZZLES = {
  pump: {
    room: "pump",
    scope: "forever",
    uses: ["chain"],
    start: "101",
    end: "111",
    look: "wheels",
    panel: [{ on: "left", name: "Draw", down: open(0) }, { on: "middle", name: "Prime", down: open(1) }, { on: "right", name: "Main", down: open(2) }],
    steps: Object.entries(TURNS).flatMap(([on, bits]) => [
      { from: "111", on, say: "She's drawing. Best leave her be." },
      ...Array.from({ length: 7 }, (_, n) => ({
        from: wheels(n), on, to: wheels(n ^ bits),
        say: (n ^ bits) === 0b111 ? "The chain goes round, and all three stand open. Under the floor something coughs, catches, and draws." : "The chain goes round. The pump sucks at nothing.",
      })),
    ]),
  },
  // Five jars, in the order they go into the pot.
  size: {
    room: "size",
    scope: "forever",
    uses: ["recipe"],
    look: "jars",
    order: { begin: ["alum", "water", "soap", "skins", "vinegar"], answer: ["water", "skins", "soap", "vinegar", "alum"] },
    names: { water: "Water", skins: "Skins", soap: "Soap", vinegar: "Vinegar", alum: "Alum" },
    give: ["size-log"],
    say: {
      solved: "The pot stops spitting and goes clear. Behind the jars, where nobody would look until they had moved them all, is a book.",
      after: "They stand in the order they go in.",
    },
  },
  // Where everyone was that night: five places on the model, five figures.
  model: {
    room: "model",
    scope: "forever",
    uses: ["whereabouts"],
    look: "figures",
    order: { begin: ["pell", "sarr", "wray", "fenn", "ellery"], answer: ["fenn", "ellery", "pell", "sarr", "wray"] },
    names: { sarr: "Dr Sarr", wray: "Mr Wray", ellery: "Dr Ellery", fenn: "Fenn", pell: "Miss Pell" },
    give: ["surveys"],
    say: {
      solved: "The last one stands without being held. All the small windows go dark but one, and a drawer slides out from under the model.",
      after: "Everyone is where they were.",
    },
  },
  cress: {
    room: "glasshouse",
    scope: "forever",
    uses: ["sowing"],
    start: "bare",
    end: "grown",
    steps: [
      { on: "with seeds", when: { wet: "glasshouse" }, to: "grown", give: ["cress"], say: "You shake out the packet. The seed doesn't scatter; it goes down in lines. By the time you've folded the paper it's green." },
      { on: "with seeds", say: "The earth is dry as flour. You keep the seed in its packet." },
      { on: "with wax", say: "You can't think what would come up." },
      { on: "with mould", say: "You could sieve earth with it. It deserves better." },
      { on: "with sheet", say: "It's wet enough already." },
    ],
  },
  cylinder: {
    room: "listening",
    scope: "forever",
    uses: ["listening"],
    start: "silent",
    end: "heard",
    steps: [
      { on: "with wax", when: { all: [{ still: "listening" }, { dry: "listening" }] }, to: "heard", give: ["cylinder"], say: "You wind the machine, let the needle down, and hold your breath." },
      { on: "with wax", when: { aired: "listening" }, say: "Somewhere a fan is turning. You hear all of the Annexe breathing, and nothing of the cylinder." },
      { on: "with wax", say: "The wax sweats, and the needle slides off. There's water behind the wall." },
      { on: "with seeds", say: "A dry rattle, very loud. You put the packet away." },
      { on: "with mould", say: "It has nothing to say." },
      { on: "with sheet", say: "It drips, very loud. You put it away." },
    ],
  },
  lift: {
    room: "vat",
    scope: "expedition",
    uses: ["water"],
    start: "full",
    end: "lifted",
    steps: [
      { on: "with mould", when: { wet: "vat" }, from: "full", to: "lifted", give: ["sheet"], say: "You dip the mould, level it, and lift. The water runs out through the wires, and what's left on them is a sheet of paper. It needs drying." },
      { on: "with mould", from: "lifted", say: "There's only water in there now." },
      { on: "with mould", say: "The vat has sunk to a cake. It wants fresh water before anything will lift." },
      { on: "with sheet", say: "You've only just got it out." },
      { on: "with seeds", say: "Not in here." },
      { on: "with wax", say: "Wax would never come out again." },
    ],
  },
  hang: {
    room: "loft",
    scope: "expedition",
    uses: ["drying"],
    start: "empty",
    end: "dried",
    steps: [
      { on: "with sheet", when: { all: [{ aired: "loft" }, { dry: "loft" }] }, to: "dried", give: ["lifted-sheet"], say: "You peg it up. It lifts in the moving air, goes stiff, and goes pale." },
      { on: "with sheet", when: { wet: "loft" }, say: "There's damp coming through the wall. It would hang here for a week and rot. You keep it flat." },
      { on: "with sheet", say: "No air is moving. It would never dry. You keep it flat." },
      { on: "with mould", say: "It's dry already." },
      { on: "with seeds", say: "Nothing to peg up." },
      { on: "with wax", say: "You can't peg up a cylinder." },
    ],
  },
  // What took the rest. The end of the act.
  rest: {
    room: "gatehouse",
    scope: "forever",
    uses: ["whereabouts", "inks", "size"],
    form: {
      asks: "In the matter of the plan that was cut from the survey of 1941. Please complete. We take one form from each expedition. The Trustees",
      blanks: [
        { id: "who", label: "It was put in the vat by", choices: { ...PEOPLE, pell: { text: "Miss Pell", mentions: "Pell" } } },
        { id: "why", label: "In order to", choices: {
          line: { text: "take out a line", mentions: "violet" },
          pulp: { text: "make new paper of it", mentions: "Pulped" },
          blood: { text: "wash off some blood", mentions: "blood" },
          hide: { text: "hide what was on it", mentions: "wrapper" },
        } },
        { id: "lacked", label: "It fell apart, because it had never been", choices: {
          sized: { text: "sized", mentions: "sized" },
          dried: { text: "dried", mentions: "three days" },
          copied: { text: "copied", mentions: "to save a sheet" },
          finished: { text: "finished", mentions: "both sides" },
        } },
      ],
      answer: ["sarr", "line", "sized"],
    },
    give: ["annexe-reply"],
    say: {
      solved: "You push it back under the gate. It's a long time before anybody answers, and then they do.",
      wrong: "You push it back under the gate. A slip comes the other way: The Trustees regret that they can't accept this entry.",
      once: "You have sent this expedition's form. There will be another next time.",
      after: "It has been accepted.",
    },
  },
};

export const ANNEXE_ITEMS = {
  seeds: { name: "the packet of seed", room: "rags", taken: "You take the packet. It rustles as if it were impatient." },
  wax: { name: "the wax cylinder", room: "model", taken: "You take the cylinder in its box, and hold it upright without knowing why." },
  mould: { name: "the paper mould", room: "loft", taken: "You take the mould: a frame, and a floor of brass wires." },
  sheet: { name: "the wet sheet", room: "vat", taken: "You take the wet sheet." },
  ...Object.fromEntries(Object.entries(ITEMS).filter(([, item]) => item.tool)),
};
