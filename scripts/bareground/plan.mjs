// SPOILERS. Bare Ground on paper: the four buildings' last jobs, and six cards to
// be written for whoever comes next. docs/palimpsest/12-bare-ground.md says what it
// is without giving anything away. The first building and its two cards are in the
// app (content/bare.js), and come from there.
import { BARE } from "../../app/palimpsest/content/bare.js";
import { CONTENT } from "../../app/palimpsest/content/index.js";
import { cardFrom } from "../../app/palimpsest/engine/bare.js";
import { facesOf, groundsOf } from "../../app/palimpsest/engine/grounds.js";

const [FIRST] = BARE.houses;
const faces = groundsOf(CONTENT).flatMap((ground) => facesOf(ground));
const needs = (...kinds) => ({ needs: kinds });
const gone = (plate) => ({ when: { not: { stands: plate } } });
const while_ = (when) => ({ when });

// In the order that they're taken down. A room goes when its last job can be done,
// and `needs` or `when` is what that takes: something that is true of the room, or
// another that has gone or hasn't. A room that isn't here has none. `machine` has to
// be shut down first (machines.mjs), and its room goes with it. `weather`: the
// doorways that may stand open, counted after every lift.
export const BUILDINGS = [
  { ...FIRST, cards: Object.keys(FIRST.cards), machine: { room: FIRST.machine.room, puzzle: FIRST.machine.id } },
  {
    id: "1941-annexe", name: "The Annexe", weather: 42, cards: ["size", "model"], machine: { room: "pump", puzzle: "pump" },
    jobs: {
      loft: { ...needs("aired", "dry"), say: "There's one sheet left on the line. It has to be dry before anybody folds it, and that takes moving air and no water in the wall." },
      vat: { ...needs("dry"), say: "The vat has to go out empty. It fills itself again for as long as there's water behind that wall." },
      glasshouse: { ...needs("wet"), say: "The cress comes up with its roots on, or not at all. Only wet earth lets go of it." },
      "crossing-gate": { ...needs("lit"), say: "Somebody's height is pencilled on this wall, once a year. It has to be copied down, and there's no lamp, so it wants daylight." },
      "crossing-end": { ...needs("dark"), say: "There's a moth on the ceiling. It won't leave until it's dark." },
    },
  },
  {
    id: "1937", name: "The house of 1937", weather: 64, cards: ["bells"], machine: null,
    jobs: {
      "old-telephone": { ...while_({ stands: "tracing" }), say: "There's one more call to make, to the Tracing Room, to say that we're closing. It has to be there to ring." },
      "old-library": { ...while_({ stands: "study" }), say: "The heavy parcel was for the Director all along. It has to be sent on while there's a Study to send it to." },
      "old-music": { ...while_({ beside: ["music", "boardroom"] }), say: "The Board would like the tune once more, through the wall. They have to be there to hear it." },
      "old-kitchen": { ...gone("boardroom"), say: "Five plates have never come back from the Boardroom. Until that has been cleared, there's washing-up." },
      "old-waiting": { ...gone("study"), say: "Somebody's hat has waited here since June to see the Director. It will go when there's no Study to wait for." },
      "old-crossing-west": { ...needs("dark"), say: "There's a crack in this wall that nobody can find by day. In the dark it's a line of light." },
      "old-passage-south": { ...needs("dark"), say: "The arrows on this wall have to be wiped off. They only show in the dark." },
    },
  },
  {
    id: "1924", name: "The house of 1924", weather: 64, cards: ["pegs"], machine: { room: "early-hearth", puzzle: "fire" },
    jobs: {
      "early-field": { ...needs("cold"), say: "The level goes back in its case. It's brass, and while it's warm it won't fit." },
      "early-instruments": { ...needs("dark"), say: "The big lens comes out of its mount in the dark. In daylight it sets fire to things." },
      "early-passage": { ...needs("lit"), say: "There's a notice to come down, and it's held by very small tacks. You'd want to see them." },
      "early-shed": { ...gone("field"), say: "The cart isn't to leave half empty. Everything in the Field Office goes on it first." },
      "early-pantry": { ...gone("hearth"), say: "The ham is for whoever is sitting by the fire. When there's no Hearth Hall, there's nobody to keep it for." },
    },
  },
].map((b) => {
  const face = faces.find((f) => f.sheet === b.id && f.truth?.[b.id]);
  return { ...b, content: face, start: face.start, rooms: face.truth[b.id] };
});

// ---------- Six cards ----------
// Lines that are all true, room for `room` of them, and an order they have to
// leave no doubt about.

const at = (l, x) => l.indexOf(x);
const apart = (l, a, b) => Math.abs(at(l, a) - at(l, b));

const end = (l, x) => at(l, x) === 0 || at(l, x) === l.length - 1;

// The model's places, as the plates and the plan of the Annexe have them: how many
// doors, whether there's a window, and how far west.
const annexe = BUILDINGS[1];
const PLACES = ["gatehouse", "infirmary", "size", "vat"].map((plate) => {
  const entry = [annexe.start, ...Object.values(annexe.rooms)].find((r) => r.plate === plate);
  const { doors, windows } = annexe.content.plates[plate];
  return { doors: doors.length, window: windows.length > 0, west: entry.at[0] };
});
const here = (l, who) => at(l, who) < PLACES.length;
const oneDoor = (l, who) => here(l, who) && PLACES[at(l, who)].doors === 1;
const windowed = (l, who) => here(l, who) && PLACES[at(l, who)].window;

export const CARDS = {
  ...Object.fromEntries(Object.entries(FIRST.cards).map(([id, card]) => [id, cardFrom(card)])),
  // In a row, from the first to the last.
  size: {
    room: 5,
    lines: [
      { id: "before", text: "The skins are in before the soap.", holds: (l) => at(l, "skins") < at(l, "soap") },
      { id: "end", text: "Alum is either the first thing in or the last.", holds: (l) => end(l, "alum") },
      { id: "skins", text: "The skins are neither first nor last.", holds: (l) => !end(l, "skins") },
      { id: "vinegar", text: "The vinegar is neither first nor last.", holds: (l) => !end(l, "vinegar") },
      { id: "sharp", text: "Vinegar and alum go in one straight after the other.", holds: (l) => apart(l, "vinegar", "alum") === 1 },
      { id: "wet", text: "Skins and water go in one straight after the other.", holds: (l) => apart(l, "skins", "water") === 1 },
      { id: "between", text: "The soap goes in somewhere between the water and the alum.", holds: (l) => (at(l, "water") - at(l, "soap")) * (at(l, "alum") - at(l, "soap")) < 0 },
      { id: "water", text: "The water is in before the vinegar.", holds: (l) => at(l, "water") < at(l, "vinegar") },
      { id: "never", text: "Something always goes in between the skins and the vinegar.", holds: (l) => apart(l, "skins", "vinegar") > 1 },
    ],
  },
  // Five places on the model: the Gatehouse, the Infirmary, the Size Kitchen, the
  // Vat Room, and off it altogether.
  model: {
    room: 5,
    lines: [
      { id: "doctors", text: "Just one of the two doctors has a window.", holds: (l) => windowed(l, "sarr") !== windowed(l, "ellery") },
      { id: "nights", text: "The room Dr Ellery is in has only one door.", holds: (l) => oneDoor(l, "ellery") },
      { id: "fenn", text: "Fenn isn't in a room with only one door.", holds: (l) => !oneDoor(l, "fenn") },
      { id: "pell", text: "Miss Pell isn't in a room with only one door.", holds: (l) => !oneDoor(l, "pell") },
      { id: "steam", text: "Miss Pell has a window.", holds: (l) => windowed(l, "pell") },
      { id: "window", text: "Dr Ellery has a window.", holds: (l) => windowed(l, "ellery") },
      { id: "in", text: "Fenn isn't away.", holds: (l) => here(l, "fenn") },
      { id: "both", text: "Fenn and Mr Wray aren't both here.", holds: (l) => !(here(l, "fenn") && here(l, "wray")) },
      { id: "west", text: "Fenn is further west than Miss Pell.", holds: (l) => here(l, "fenn") && here(l, "pell") && PLACES[at(l, "fenn")].west < PLACES[at(l, "pell")].west },
    ],
  },
  bells: {
    room: 5,
    lines: [
      { id: "board", text: "The Board and the Library hang side by side.", holds: (l) => apart(l, "boardroom", "library") === 1 },
      { id: "music", text: "The Music Room hangs next to the Waiting Room.", holds: (l) => apart(l, "music", "waiting") === 1 },
      { id: "rank", text: "The Study hangs somewhere to the right of the Music Room.", holds: (l) => at(l, "music") < at(l, "study") },
      { id: "callers", text: "The Waiting Room hangs at one end.", holds: (l) => end(l, "waiting") },
      { id: "five", text: "The Board doesn't hang at an end.", holds: (l) => !end(l, "boardroom") },
      { id: "study", text: "The Study doesn't hang at an end.", holds: (l) => !end(l, "study") },
      { id: "piano", text: "The Music Room doesn't hang at an end.", holds: (l) => !end(l, "music") },
      { id: "books", text: "The Board hangs somewhere to the left of the Library.", holds: (l) => at(l, "boardroom") < at(l, "library") },
      { id: "noise", text: "The Music Room and the Board don't hang side by side.", holds: (l) => apart(l, "music", "boardroom") > 1 },
    ],
  },
  pegs: {
    room: 5,
    lines: [
      { id: "tangle", text: "The chain and the staff don't hang side by side.", holds: (l) => apart(l, "chain", "staff") > 1 },
      { id: "ink", text: "The pencil and the pen don't hang side by side.", holds: (l) => apart(l, "pencil", "pen") > 1 },
      { id: "first", text: "The pencil is wanted before the chain.", holds: (l) => at(l, "pencil") < at(l, "chain") },
      { id: "far", text: "The chain is wanted before the staff.", holds: (l) => at(l, "chain") < at(l, "staff") },
      { id: "flat", text: "The level is wanted before the pen.", holds: (l) => at(l, "level") < at(l, "pen") },
      { id: "sure", text: "The chain is wanted before the pen.", holds: (l) => at(l, "chain") < at(l, "pen") },
      { id: "two", text: "Two things hang between the pencil and the staff.", holds: (l) => apart(l, "pencil", "staff") === 3 },
      { id: "level", text: "The level doesn't hang at an end.", holds: (l) => !end(l, "level") },
      { id: "chain", text: "The chain doesn't hang at an end.", holds: (l) => !end(l, "chain") },
    ],
  },
};
const PUZZLES = Object.assign({}, ...faces.map((f) => f.puzzles));
for (const [id, card] of Object.entries(CARDS)) card.answer = PUZZLES[id].order.answer;
