// SPOILERS: how each puzzle is solved. engine/puzzles.js says how they run,
// and engine/rules.js which conditions there are.
//   room     where it is
//   panel    for steps: the switches of its board, each down in some states
//   place    for one plate on an older sheet: where it goes, and where it could
//   form     for blanks to fill in: what could go in each, and what should
//   look     for order: how its board is drawn (ui/board.js)
//   choices  actions offered in the room, as [action, words]
//   dial     a needle, from 0 to 1 by state, that moves only when `when` holds
//   uses     what the player has to have learned; a document `teaches` it
// Nothing here can be used up or spoiled: a wrong move only goes back a step.
// Everywhere a plate two cells long can lie, whichever way it's turned.
const SPOTS = [0, 1, 2, 3].flatMap((turn) => Array.from({ length: turn % 2 ? 24 : 25 }, (_, i) => { const w = turn % 2 ? 4 : 5; return `${"ABCDE"[i % w]}${Math.floor(i / w) + 1} ${turn}`; }));

// People and days, each offered once something read mentions it.
export const PEOPLE = {
  sarr: { text: "Dr Sarr", mentions: "Sarr" },
  wray: { text: "Mr Wray", mentions: "Wray" },
  ellery: { text: "Dr Ellery", mentions: "Ellery" },
  fenn: { text: "Fenn", mentions: "Fenn" },
  hale: { text: "Mr Hale", mentions: "Hale" },
};
const DAYS = Object.fromEntries(["26 February", "28 February", "1 March", "2 March"].map((day) => [day.replace(" ", "-").toLowerCase(), { text: `${day} 1941`, mentions: day }]));

export const PUZZLES = {
  dynamo: {
    room: "dynamo",
    scope: "forever",
    uses: ["warmth", "switches"],
    start: "idle",
    end: "running",
    panel: [
      { on: "main", name: "Main", down: ["main", "running"] },
      { on: "lamps", name: "Lamps", down: ["running"] },
      { on: "field", name: "Field", down: ["field", "main", "running"] },
    ],
    dial: { name: "Volts", when: { warm: "dynamo" }, at: { idle: 0, field: 0.45, main: 0.7, running: 0.82 } },
    steps: ["field", "main", "lamps"].flatMap((on) => [
      { from: "running", on, when: { warm: "dynamo" }, say: "It's running. Best leave it be." },
      { from: "running", on, say: "The switches are set. All it wants now is heat." },
      { on, when: { not: { warm: "dynamo" } }, to: "idle", say: "The switch closes on nothing, and drops open again. The needle doesn't stir." },
      ...{
        field: [{ from: "idle", on, to: "field", say: "The needle climbs and steadies. Something inside the casing starts to hum." }, { from: "field", on, to: "idle", say: "You open it again, and the needle sinks." }],
        main: [{ from: "field", on, to: "main", say: "A heavy clunk. The flywheel takes the strain, slows, and picks up again." }, { from: "main", on, to: "field", say: "You open it again. The flywheel runs light." }],
        lamps: [{ from: "main", on, to: "running", say: "Overhead the lamp comes up, orange and then white. The switches stay where you put them." }],
      }[on],
      { on, to: "idle", say: "A blue flash, and all three switches spring open. The needle falls to nothing." },
    ]),
  },
  // Six keys on seven hooks, in the order of the porter's round. Each handle
  // is the outline of its room, notched where the doors are.
  keys: {
    room: "lodge",
    scope: "forever",
    uses: ["round"],
    look: "keys",
    order: {
      begin: ["records", "laboratory", "dynamo", "refectory", "furnace", "darkroom"],
      answer: ["furnace", "dynamo", "refectory", "laboratory", "darkroom", "records"],
    },
    say: {
      solved: "The last key settles, and something lets go inside the counter. A drawer slides open by an inch.",
      after: "They hang as Fenn liked them.",
    },
  },
  // Five cards round the supper table: the head, then the far pair, left and
  // right, then the near pair.
  seats: {
    room: "refectory",
    scope: "forever",
    uses: ["seating"],
    look: "seats",
    order: {
      begin: ["wray", "hale", "sarr", "ellery", "fenn"],
      answer: ["sarr", "ellery", "hale", "fenn", "wray"],
    },
    names: { sarr: "Dr Sarr", wray: "Mr Wray", ellery: "Dr Ellery", fenn: "Fenn", hale: "Mr Hale" },
    give: ["seating"],
    say: {
      solved: "Nobody moves, and yet the table looks sat at. Ink comes up on the backs of the cards, as if it had been waiting.",
      after: "Everyone is where they belong.",
    },
  },
  lamp: {
    room: "laboratory",
    scope: "expedition",
    uses: ["power"],
    start: "bare",
    end: "seen",
    steps: [
      { on: "with survey", when: { powered: "laboratory" }, to: "seen", give: ["struck-line"], say: "The paper goes dark, and one line on it shines." },
      { on: "with survey", say: "Paper under a dead lamp. You see no more than you did before." },
      { on: "with negative", when: { powered: "laboratory" }, say: "You hold the sleeve under the light. It's good black paper, and the glass inside stays safe. Nothing shines." },
      { on: "with negative", say: "The lamp is dead, and the glass is still in its sleeve." },
    ],
  },
  // Four entries in the plate book, and a photograph to set beside one.
  mount: {
    room: "records",
    scope: "forever",
    uses: ["photograph"],
    start: "loose",
    end: "mounted",
    choices: [["entry 16", "16"], ["entry 17", "17"], ["entry 18", "18"], ["entry 19", "19"]],
    steps: [
      { on: "entry 19", when: { knows: "photo-north" }, to: "mounted", give: ["photo-dated"], say: "It agrees in everything. As you hold it to the page, ink comes up on the back." },
      { on: "entry 16", say: "You hold the photograph to the entry. They don't agree." },
      { on: "entry 17", say: "You hold the photograph to the entry. They don't agree." },
      { on: "entry 18", say: "You hold the photograph to the entry. They don't agree." },
    ],
  },
  // One plate of an older sheet, to lay where it stood.
  study: {
    room: "twelfth",
    scope: "forever",
    uses: ["cupboard"],
    place: { answer: { plate: "study", at: [3, 3], turn: 0 }, spots: SPOTS },
    say: {
      solved: "You press it flat, and the lines go over to ink. Behind the south wall, a latch clicks.",
      wrong: "You lay it down. The lines stay pencil.",
      after: "It lies where it lay.",
    },
  },
  // The struck line of the survey. The end of the story.
  entry: {
    room: "vestibule",
    scope: "forever",
    uses: ["violet", "light", "loan"],
    form: {
      asks: "The survey of 1941 has a line that we can't read. Please complete it. We take one form from each expedition. The Trustees",
      blanks: [
        { id: "whose", label: "The room was that of", choices: PEOPLE },
        { id: "by", label: "The line was struck out by", choices: PEOPLE },
        { id: "day", label: "On the day of", choices: DAYS },
      ],
      answer: ["hale", "hale", "2-march"],
    },
    give: ["reply"],
    say: {
      solved: "You push it back under the door. Nothing comes for a long time. Then a letter does.",
      wrong: "You push it back under the door. A slip comes the other way: The Trustees regret that they can't accept this entry.",
      once: "You have sent this expedition's form. There will be another next time.",
      after: "It has been accepted.",
    },
  },
  develop: {
    room: "darkroom",
    scope: "expedition",
    uses: ["dark"],
    start: "clean",
    end: "printed",
    steps: [
      { on: "with negative", when: { dark: "darkroom" }, to: "printed", give: ["photo-north"], say: "Developer, stop, fixer. You count under your breath, and a building comes up through the paper." },
      { on: "with negative", say: "There's light round the door. It would spoil the plate, so you leave it in its sleeve." },
      { on: "with survey", say: "You'd only get a wet survey. You keep it out of the trays." },
    ],
  },
};

// Things that can be picked up, and carried until the expedition ends.
// `room` is where they are; `taken` is said as you pick them up.
export const ITEMS = {
  survey: { name: "the survey", room: "vestibule", taken: "You take out the pins, and roll up what is left of the survey." },
  negative: { name: "the glass plate", room: "laboratory", taken: "You take the plate in its sleeve. It's heavier than it looks." },
  // Tools are found once and kept for good; one goes with
  // you at a time, and later two.
  paperweight: { name: "the paperweight", room: "drawing", tool: { hold: true }, about: "holds one plate in the tray while others go back", taken: "You take the paperweight. It can hold one plate in the tray for you." },
  chisel: { name: "the chisel", room: "crossing", tool: { cut: 1, cuts: 2 }, about: "cuts a doorway for ◇1, twice", taken: "You take the chisel. Doorways will come easier now." },
  stamp: { name: "the stamp", room: "rags", tool: { withdraw: 2 }, about: "withdraws a plate for the whole expedition, twice", taken: "You take the stamp. It says WITHDRAWN. A plate you stamp won't come up again until the next expedition." },
  index: { name: "the card index", room: "infirmary", tool: { ahead: 3 }, about: "shows the next three plates in the cabinet", taken: "You take the card index. The cards put themselves in order as you carry it: the order the plates will come in." },
};
