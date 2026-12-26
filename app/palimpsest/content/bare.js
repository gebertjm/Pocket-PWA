// SPOILERS. Bare Ground: the first game the other way round (engine/bare.js has its
// rules). It keeps a record of its own, and never mentions the epilogue. The first
// building is here, with what all of them have in common, and content/bare-rest.js has
// the other three.
import { OWN } from "./bare-end.js";
import { REST } from "./bare-rest.js";

const needs = (...kinds) => ({ needs: kinds });
const FLASH = "A blue flash, and all three switches slam shut again. The needle swings back to where it was.";

// `jobs`: a room goes when its last job can be done, and `needs` or `when` is what
// that takes: something that is true of the room, or something else
// (engine/rules.js). A room that isn't there has none. `machine` has to be shut down
// first, and its room goes with it. `weather`: the doorways that may stand open,
// counted after every lift. `letter` is read on the way in, `found` is said as each
// room goes, and `hidden` is a paper that couldn't be got at while its room stood.
// `rules` go under "How it works", after those of the ground it stands on, unless
// they're `alone`.
const INSTITUTE = {
  id: "1941", name: "The house of 1941", short: "1941", weather: 54,
  rules: ["While it runs, the Dynamo Room shakes the rooms it shares a wall with."],
  letter: {
    title: "A letter from Mr Wray",
    lines: [
      "To the Surveyor.",
      "The old houses are still down there. Nobody lives in them now, and nobody has turned anything off.",
      "The last time one was taken down, it went in the water with the pot on and the beds made, and you know what came of that. I should like these to be done properly: a room at a time, and everything seen to. Then Miss Pell can have them for the sack.",
      "You'll know your way about. You put them up.",
      "One thing more. What you find out stays found out, but only for you. Somebody will come after us, and they'll have it all to do again. So would you leave word as you go? Not everything. Enough.",
      "C. Wray",
    ],
  },
  jobs: {
    laboratory: { ...needs("powered"), say: "The purple lamp has to be run until it's cool in the hand. It wants current to do it." },
    records: { ...needs("powered"), say: "Somebody has to look along every shelf, to the back, with the lamp on." },
    twelfth: { ...needs("warm"), say: "The violet has to be poured back in its bottle. It won't pour cold." },
    refectory: { ...needs("cold"), say: "The tureen goes out by its handles, and not while it's hot." },
    furnace: { ...needs("steady"), say: "The fire has to be carried out on a shovel. It won't stay on one while the floor shakes." },
    lodge: { ...needs("steady"), say: "The keys come down one at a time, once they've stopped swinging." },
  },
  // It was started field, main, lamps. Going straight back the way it came doesn't
  // do: with the lamps off it runs away, and the main can't be opened on that.
  machine: {
    id: "dynamo", room: "dynamo", name: "The dynamo", say: "The dynamo has to be shut down before the room can go.",
    does: "Shut it down", leave: "Leave it running", left: "You close it all up again, and leave it running.",
    card: [
      "To whoever has the shovel, going the other way.",
      "Lamps first. You'll have to do the rest by feel.",
      "Never open the main with the needle in the red. She'll shut the lot in your face.",
      "It's the field that keeps her up.",
    ],
    start: "running", end: "stopped",
    panel: [
      { on: "main", name: "Main", down: ["running", "racing", "sinking"] },
      { on: "lamps", name: "Lamps", down: ["running"] },
      { on: "field", name: "Field", down: ["running", "racing"] },
    ],
    dial: { name: "Volts", red: 0.9, at: { running: 0.82, racing: 1, sinking: 0.3, stopped: 0 } },
    steps: [
      { from: "running", on: "lamps", to: "racing", say: "Every lamp in the house goes out. The casing begins to whine, and the needle climbs into the red." },
      { from: "running", on: "main", say: FLASH },
      { from: "running", on: "field", say: FLASH },
      { from: "racing", on: "main", to: "running", say: FLASH },
      { from: "racing", on: "lamps", to: "running", say: "You close it again. The lamps come up, and the whine drops to a hum." },
      { from: "racing", on: "field", to: "sinking", say: "The whine runs down the scale like somebody going downstairs. The needle comes out of the red, and keeps coming." },
      { from: "sinking", on: "field", to: "racing", say: "You close it again, and off she goes." },
      { from: "sinking", on: "lamps", to: "running", say: FLASH },
      { from: "sinking", on: "main", to: "stopped", say: "A heavy clunk, and that's all. The flywheel goes round a few more times for the look of it. You had stopped hearing it days ago, and now you hear that it isn't there." },
    ],
  },
  found: {
    "passage-south": "The skirting goes last. That's where all the pencils went.",
    "passage-north": "Without its walls, it's a draught.",
    crossing: "Four doors, folded one on another like a hand of cards.",
    furnace: "The grass is warm. A cat you had never met gets up and leaves.",
    dynamo: "Four bolt holes, a good way apart. It was always trying to walk.",
    lodge: "Under the counter is every umbrella that anybody ever asked for.",
    refectory: "The table was too big for the door. It must have been here first.",
    records: "The shelves go, and for a moment the boxes stay where they were.",
    drawing: "One board comes up more easily than the others. There's a page under it.",
    laboratory: "It smells of violets, and then of rain.",
    twelfth: "The bed was never slept in. The chair by the window was.",
    darkroom: "You had forgotten what colour the walls were. So had they.",
    yard: "The coal cart rolls a yard by itself, and stops. It has waited years to do that.",
  },
  hidden: {
    room: "drawing", name: "A page that was left out",
    lines: [
      "Rules of the drawing office.",
      "7. If you don't know what to leave out, leave it in.",
      "That has been struck through.",
      "7. Leave out whatever they can work out for themselves. They'll like you better for it, and they'll remember it longer.",
      "That has been struck through as well, more slowly, and beside it there's a note: Too long. They'll see it for themselves. C.W.",
    ],
  },
  down: "The field is as you first saw it, but there's nothing left in it to trip over.",
  // Nine lines that are all true of an order in the first game, and room for some.
  // `so` is what each says, in the engine's own words for it (engine/bare.js).
  cards: {
    keys: {
      name: "The round", room: 5, look: "row",
      note: "Somebody will have the round after me. They've six hooks and six keys, and I'm not one for writing. Five lines, and no more. T.F.",
      lines: [
        { id: "pair", text: "The furnace and the dynamo, one straight after the other. I shan't say which.", so: { next: ["furnace", "dynamo"] } },
        { id: "fed", text: "I've had my supper by the time I see the Laboratory.", so: { before: ["refectory", "laboratory"] } },
        { id: "never", text: "Records and the Laboratory, never one after the other.", so: { not: { next: ["records", "laboratory"] } } },
        { id: "end", text: "The furnace is at one end of it.", so: { end: "furnace" } },
        { id: "late", text: "The Laboratory is in the second half.", so: { from: ["laboratory", 3] } },
        { id: "supper", text: "Nothing comes between supper and the dynamo.", so: { next: ["refectory", "dynamo"] } },
        { id: "three", text: "Three others come between the furnace and the Darkroom.", so: { between: ["furnace", "darkroom", 3] } },
        { id: "two", text: "Two others come between the furnace and the Laboratory.", so: { between: ["furnace", "laboratory", 2] } },
        { id: "before", text: "I do the Darkroom before I do Records.", so: { before: ["darkroom", "records"] } },
      ],
    },
    seats: {
      name: "The table", room: 5, look: "table",
      note: "I should like the table laid as it was. I won't have it said that I told them where to sit. Five remarks will do. O.S.",
      lines: [
        { id: "doctors", text: "The two doctors don't sit across from each other.", so: { not: { across: ["sarr", "ellery"] } } },
        { id: "bread", text: "Fenn and Mr Hale can't reach each other's bread, beside them or across.", so: { all: [{ not: { beside: ["fenn", "hale"] } }, { not: { across: ["fenn", "hale"] } }] } },
        { id: "beside", text: "The two doctors are side by side.", so: { beside: ["sarr", "ellery"] } },
        { id: "foot", text: "Mr Wray sits at the end furthest from the head.", so: { from: ["wray", 3] } },
        { id: "salt", text: "Mr Wray can pass the salt to Mr Hale, who is next to him.", so: { beside: ["wray", "hale"] } },
        { id: "hale", text: "There's somebody across from Mr Hale.", so: { faced: "hale" } },
        { id: "near", text: "Mr Hale doesn't sit at the end furthest from the head.", so: { not: { from: ["hale", 3] } } },
        { id: "right", text: "Mr Wray has somebody at his right hand.", so: { handed: "wray" } },
        { id: "ellery", text: "There's somebody across from Dr Ellery.", so: { faced: "ellery" } },
      ],
    },
  },
};

export const BARE = {
  name: "Bare Ground",
  // Offered as another way to play, and not as what happened next.
  about: "The same house, the other way round. It's all standing, and you take it down, a room at a time, and leave word for whoever comes next. Nothing that you've done is changed by it.",
  // Each is said by itself at first, one after each of the first lifts, and all of
  // them are under "How it works".
  how: [
    "Everything stands. Tap a room to lift it. You have to be able to walk to it, and afterwards you still have to be able to walk to all the rest.",
    "Some rooms have one last thing to be done in them. They have a ring on the plan, which fills in while it can be done.",
    "You can put rooms back, the last one first, as often as you like. Nothing here is hidden, and nothing gets lost.",
    "Every doorway that opens on nothing lets the weather in. It's counted after each lift. It never stops you: it's for those who'd like to do it well.",
    "There are cards to leave as well. On a card every line is true, and there's only room for some. Leave the ones that nobody could take two ways.",
  ],
  card: {
    right: "There's only one way to take that.",
    wrong: "Somebody could take that another way. They've left you theirs, to look at.",
    again: "Somebody could still take that this way, which you've seen before.",
    full: "There's no more room on the card.",
  },
  // Once its cards are written: one, or two.
  end: ["The card is under a stone by the front door, where somebody will see it.", "Both cards are under a stone by the front door, where somebody will see them."],
  // Once all of them are down: what is still to be done, and what comes of it.
  last: { words: "Once every card is written, there's one more after this.", open: "All four are down, and every card is written. There's one more to take down, and it's yours." },
  houses: [INSTITUTE, ...REST],
  own: OWN,
};
