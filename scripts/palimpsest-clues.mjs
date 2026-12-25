// SPOILERS. The written clues to puzzles solved by putting things in order, as
// tests on an arrangement, so that scripts/palimpsest-checks.mjs can try every
// arrangement and find that exactly one fits.
import { SIDES, beyond, cellName, opposite, stand } from "../app/palimpsest/engine/grid.js";
import { BELOW_PLATES } from "../app/palimpsest/content/below.js";
import { PLATES } from "../app/palimpsest/content/plates.js";

const at = (list, id) => list.indexOf(id);
// Round the table: 0 the head, 1 and 2 the far pair (left, right), 3 and 4 the
// near pair. People on the left face east, so their left hand is to the north.
const ACROSS = { 1: 2, 2: 1, 3: 4, 4: 3 };
const LEFT = { 0: 2, 1: 0, 2: 4, 3: 1, 4: null };

export const CLUES = {
  keys: [
    { text: "Boiler first", holds: (l) => at(l, "furnace") === 0 },
    { text: "The dynamo straight after", holds: (l) => at(l, "dynamo") === at(l, "furnace") + 1 },
    { text: "Records is my last", holds: (l) => at(l, "records") === l.length - 1 },
    { text: "The Darkroom after her Laboratory", holds: (l) => at(l, "darkroom") > at(l, "laboratory") },
    { text: "I eat before I see to either of the Doctor's rooms", holds: (l) => at(l, "refectory") < at(l, "laboratory") && at(l, "refectory") < at(l, "darkroom") },
  ],
  seats: [
    { text: "Dr Sarr at the head", holds: (l) => at(l, "sarr") === 0 },
    { text: "Fenn across from Mr Wray", holds: (l) => ACROSS[at(l, "fenn")] === at(l, "wray") },
    { text: "Nobody at Mr Wray's left hand", holds: (l) => LEFT[at(l, "wray")] === null },
    { text: "Mr Hale never came: his is the napkin still folded", holds: (l) => at(l, "hale") === 2 },
    // By any of the three doors. The clues above have settled it already.
    { text: "Dr Ellery by the door", holds: (l) => [1, 3, 4].includes(at(l, "ellery")) },
  ],
  // Whose room, who struck it out, and the day.
  entry: [
    { text: "Mr Hale: a tray, taken to XII. Mr Hale at his window", holds: ([whose]) => whose === "hale" },
    { text: "The line was drawn in violet ink, issued only to Mr Hale", holds: ([, by]) => by === "hale" },
    { text: "Light on at Mr Hale's on the 1st; no window at ten on the 2nd", holds: ([,, day]) => ["1-march", "2-march"].includes(day) },
    { text: "The survey was lent to him on the 2nd, and he was at his window at ten to six", holds: ([,, day]) => day === "2-march" },
  ],
  // Where the study lay on the older sheet: a room, and the content.
  study: [
    { text: "They built the Laboratory over it", holds: (room, content) => { const over = stand(content, content.truth[content.sheet].laboratory).cells.map(String); return room.cells.every((c) => over.includes(String(c))); } },
    {
      text: "I used to hear Casimir in the passage, through the back of the cupboard",
      holds(room, content) {
        const passages = Object.values(content.truth[content.sheet]).filter((e) => e.plate === "passage").flatMap((e) => stand(content, e).cells.map(String));
        return content.older.plates.study.hiding.every(([cell, side]) => passages.includes(String(beyond(room.cells[cell], SIDES[(SIDES.indexOf(side) + room.turn) % 4]))));
      },
    },
  ],
};

// Where four rooms stood: the clues to the metapuzzle. `of` names the rooms a
// clue is about, `holds` is given them as they'd stand, and `source` says where
// a player learns it. All together leave one arrangement.
const NORTH = 5; // the north row
const front = (room) => room.cells.filter(([, y]) => y === NORTH).map(([x]) => x);
const door = (room, at, side) => room.doors.some((d) => d.side === side && String(d.at) === String(at));
const covers = (room, cell) => room.cells.some((c) => String(c) === String(cell));

export const WHERE = {
  rooms: { passage: "passage-north", laboratory: "laboratory", records: "records", darkroom: "darkroom" },
  clues: [
    { text: "The Darkroom's drain is the one in the grass", source: ["darkroom", "drain"], of: ["darkroom"], holds: ({ darkroom }) => covers(darkroom, [4, 5]) },
    { text: "The Standing Door was a Passage's", source: ["survival", "standing-door"], of: ["passage"], holds: ({ passage }) => door(passage, [2, 4], "N") || door(passage, [2, 5], "S") },
    { text: "From the north passage, leave by the west door", source: ["document", "fire-notice"], of: ["passage"], holds: ({ passage }) => passage.doors.some((d) => d.side === "W") },
    { text: "I step straight from my darkroom into the Laboratory", source: ["document", "ellery-letter"], of: ["darkroom", "laboratory"], holds: ({ darkroom, laboratory }) => darkroom.doors.some((d) => { const c = beyond(d.at, d.side); return door(laboratory, c, opposite(d.side)); }) },
    {
      text: "Ten paces of north front between Records and the Darkroom, five to a bay, and Mr Hale's window there", source: ["document", "rounds-log"], of: ["records", "darkroom", "passage", "laboratory"],
      holds(all) {
        const [r, d] = [front(all.records), front(all.darkroom)];
        if (!r.length || !d.length) return false;
        const [from, to] = Math.max(...r) < Math.min(...d) ? [Math.max(...r), Math.min(...d)] : [Math.max(...d), Math.min(...r)];
        if (to - from !== 3) return false;
        return [from + 1, from + 2].every((x) => !covers(all.passage, [x, NORTH]) && !covers(all.laboratory, [x, NORTH]));
      },
    },
    {
      text: "Mr Hale's room has one door, and it's on the passage: so none of these opens on it", source: ["document", "rounds-log"], of: ["records", "darkroom", "laboratory"],
      holds({ records, darkroom, laboratory }) {
        const [west, east] = [Math.max(...front(records)), Math.min(...front(darkroom))];
        return [records, darkroom, laboratory].every((room) => room.doors.every((d) => { const [x, y] = beyond(d.at, d.side); return !(y === NORTH && x > west && x < east); }));
      },
    },
    { text: "The photograph has a dark window at the west end of the north front", source: ["document", "photo-north"], of: ["records"], holds: ({ records }) => records.windows.some((w) => w.side === "N" && w.at[0] === 0 && w.at[1] === NORTH) },
    {
      text: "No door opens on a wall, or off the edge of the sheet", source: ["document", "office-rules"], of: ["passage", "laboratory", "records", "darkroom"],
      holds: (all) => Object.values(all).every((room) => room.doors.every((d) => {
        const c = beyond(d.at, d.side);
        if (c[0] < 0 || c[1] < 0 || c[0] > 4 || c[1] > NORTH) return false;
        const next = Object.values(all).find((o) => covers(o, c));
        return !next || door(next, c, opposite(d.side));
      })),
    },
  ],
};

// ---------- The second ground ----------

const PLACE = { gate: 0, infirmary: 1, kitchen: 2, vat: 3, away: 4 };

export const ANNEXE_CLUES = {
  size: [
    { text: "Water before anything", holds: (l) => at(l, "water") === 0 },
    { text: "The skins straight in after it", holds: (l) => at(l, "skins") === at(l, "water") + 1 },
    { text: "Alum last", holds: (l) => at(l, "alum") === l.length - 1 },
    { text: "Soap and alum never one after the other", holds: (l) => Math.abs(at(l, "soap") - at(l, "alum")) > 1 },
  ],
  model: [
    { text: "Mr Wray is away until the 4th", holds: (l) => at(l, "wray") === PLACE.away },
    { text: "Fenn keeps the gate till six", holds: (l) => at(l, "fenn") === PLACE.gate },
    { text: "Dr Ellery does the nights in the Infirmary", holds: (l) => at(l, "ellery") === PLACE.infirmary },
    { text: "Miss Pell has a pot on, and sleeps beside it", holds: (l) => at(l, "pell") === PLACE.kitchen },
  ],
  // Who put the plan in the vat, why, and what the paper lacked.
  rest: [
    { text: "The cut hand sent back the broth, for the salt. Dr Sarr takes no salt", holds: ([who]) => who === "sarr" },
    { text: "She had left the tap running: not Mr Wray, who was away, nor Fenn, at the gate", holds: ([who]) => !["wray", "fenn"].includes(who) },
    { text: "Look, it's lifting. Now come and have your supper, Lucan", holds: ([, why]) => why === "line" },
    { text: "The violet is all gone from the sheet, and no other line has run", holds: ([, why]) => why === "line" },
    { text: "A raw sheet goes back to what it was as soon as it's wet; the survey was not sized", holds: ([,, lacked]) => lacked === "sized" },
  ],
};

// Where three rooms stood. The two squares on the blotter are both Crossings,
// and with the three rooms they leave a gap for the one with no plate.
// The blotter took these with the ink wet, so they are the wrong way round:
// west is on its right. scenes/pictures.js draws the same.
const BLOTTED = [["E3", "E4"], ["D5", "D6", "E5", "E6"], ["D2"], ["C3", "C4"], ["C2"]];
const mirrored = (cells) => cells.map((c) => `${"EDCBA"["ABCDE".indexOf(c[0])]}${c.slice(1)}`).sort().join();
const TAKEN = BLOTTED.map(mirrored);
const named = (room) => room.cells.map(cellName).sort().join();

export const ANNEXE_WHERE = {
  rooms: { pump: "pump", glasshouse: "glasshouse", passage: "passage-annexe" },
  clues: [
    { text: "The well is under the pump's north end, and it's in the grass at A4", source: ["survival", "well"], of: ["pump"], holds: ({ pump }) => covers(pump, [0, 3]) && Math.max(...pump.cells.map(([, y]) => y)) === 3 && pump.cells.some(([, y]) => y < 3) },
    { text: "One window in the Pump Room, and the setting sun comes in at it", source: ["document", "pump-log"], of: ["pump"], holds: ({ pump }) => pump.windows.every((w) => w.side === "W") },
    { text: "Glass on the west and on the north", source: ["document", "glasshouse-card"], of: ["glasshouse"], holds: ({ glasshouse }) => glasshouse.windows.every((w) => ["W", "N"].includes(w.side)) },
    { text: "In at the south door, from the pump", source: ["document", "glasshouse-card"], of: ["glasshouse", "pump"], holds: ({ glasshouse, pump }) => glasshouse.doors.some((d) => d.side === "S" && door(pump, beyond(d.at, "S"), "N")) },
    { text: "The passage has doors south, east and north, and none on the west", source: ["document", "annexe-notice"], of: ["passage"], holds: ({ passage }) => ["S", "E", "N"].every((s) => passage.doors.some((d) => d.side === s)) },
    { text: "The blotter, read from the back: every room lies on an outline of its size", source: ["document", "blotter"], of: ["pump", "glasshouse", "passage"], holds: (all) => Object.values(all).every((room) => TAKEN.includes(named(room))) },
  ],
};

// ---------- The third ground ----------

const HERE = ["sarr", "hale", "fenn", "pell", "ellery"];

export const BELOW_CLUES = {
  ...CLUES,
  bells: [
    { text: "The Waiting Room is first on the left", holds: (l) => at(l, "waiting") === 0 },
    { text: "The Library is last on the right", holds: (l) => at(l, "library") === l.length - 1 },
    { text: "The Board and the Library hang side by side", holds: (l) => Math.abs(at(l, "boardroom") - at(l, "library")) === 1 },
    { text: "The Director's is to the right of the Music Room's", holds: (l) => at(l, "study") > at(l, "music") },
  ],
  // Where they are, whose place it is, and who the Trustees have been.
  supper: [
    { text: "Two windows side by side, and another round the corner", holds: ([where]) => { const { windows } = BELOW_PLATES[where] || PLATES[where]; const sides = windows.map(([, s]) => s); return new Set(sides).size === 2 && sides.length === 3; } },
    { text: "The other five are in the photograph", holds: ([, place]) => !HERE.includes(place) },
    { text: "The sixth place is laid for the left hand, and Mr Wray plays with his", holds: ([, place]) => place === "wray" },
    { text: "The five resolved to cease, and the notepaper went to whoever drew the next survey", holds: ([,, who]) => who === "wray" },
    { text: "The Trustees' letter and Mr Wray's register are in one hand", holds: ([,, who]) => who === "wray" },
  ],
};

const meets = (room, side, other) => room.doors.some((d) => d.side === side && door(other, beyond(d.at, side), opposite(side)));
const touches = (a, b) => a.cells.some((c) => SIDES.some((s) => covers(b, beyond(c, s))));
const low = (room) => Math.min(...room.cells.map(([, y]) => y));
const hall = { cells: [[2, 0]], doors: ["N", "E", "W"].map((side) => ({ at: [2, 0], side })) };
const doc = (id) => ["document", id];

// Where all of 1937 stood. The three Crossings and two Passages are told apart
// only by where they lie, so each has a name of its own.
export const BELOW_WHERE = {
  rooms: { west: "old-crossing-west", middle: "old-crossing-middle", east: "old-crossing-east", south: "old-passage-south", north: "old-passage-north", study: "old-study", boardroom: "old-boardroom", music: "old-music", telephone: "old-telephone", library: "old-library", kitchen: "old-kitchen", waiting: "old-waiting", tracing: "old-tracing" },
  clues: [
    { text: "The middle Crossing is what you see from the front door", source: doc("main-run"), of: ["middle"], holds: ({ middle }) => covers(middle, [2, 1]) },
    { text: "Three Crossings in a row (its west)", source: doc("main-run"), of: ["west", "middle"], holds: ({ west, middle }) => covers(west, beyond(middle.at, "W")) },
    { text: "Three Crossings in a row (its east)", source: doc("main-run"), of: ["east", "middle"], holds: ({ east, middle }) => covers(east, beyond(middle.at, "E")) },
    { text: "Two Passages up the east wall, with side doors to the west", source: doc("main-run"), of: ["south"], holds: ({ south }) => south.cells.every(([x]) => x === 4) && south.doors.some((d) => d.side === "W") },
    { text: "And so has the other", source: doc("main-run"), of: ["north"], holds: ({ north }) => north.cells.every(([x]) => x === 4) && north.doors.some((d) => d.side === "W") },
    { text: "The first Passage comes straight after the third Crossing", source: doc("main-run"), of: ["south", "east"], holds: ({ south, east }) => touches(south, east) },
    { text: "The two are end to end", source: doc("main-run"), of: ["south", "north"], holds: ({ south, north }) => low(north) === low(south) + 2 },
    { text: "The Library is hard on the west end of the run", source: doc("main-run"), of: ["library", "west"], holds: ({ library, west }) => touches(library, west) },
    { text: "Three bays along the wall, with one door, at the south", source: doc("main-run"), of: ["library"], holds: ({ library }) => library.cells.every(([x]) => x === 0) && library.doors.every((d) => d.at[1] === low(library)) },
    { text: "The Kitchen's north door is for the crossing", source: doc("bell-card"), of: ["kitchen", "west"], holds: ({ kitchen, west }) => meets(kitchen, "N", west) },
    { text: "And its east door is for the front hall", source: doc("bell-card"), of: ["kitchen"], holds: ({ kitchen }) => meets(kitchen, "E", hall) },
    { text: "Callers come into the Waiting Room by the front hall. Its two other doors are north", source: doc("post-book"), of: ["waiting"], holds: ({ waiting }) => SIDES.some((s) => meets(waiting, s, hall)) && waiting.doors.filter((d) => d.side === "N").length === 2 },
    { text: "The Study's door is on the east passage", source: doc("study-diary"), of: ["study", "north", "south"], holds: ({ study, north, south }) => [north, south].some((p) => SIDES.some((s) => meets(study, s, p))) },
    { text: "The Study's cupboard goes through the wall to the Board", source: doc("study-diary"), of: ["study", "boardroom"], holds: ({ study, boardroom }) => covers(boardroom, beyond(study.cells[1], SIDES[(3 + study.turn) % 4])) },
    { text: "The piano stands against the Director's south wall", source: doc("programme"), of: ["music", "study"], holds: ({ music, study }) => music.cells.some((c) => covers(study, beyond(c, "N"))) },
    { text: "Both of the Music Room's doors are on the south, and come out on a crossing", source: doc("programme"), of: ["music", "west", "middle", "east"], holds: ({ music, ...all }) => music.doors.every((d) => d.side === "S" && [all.west, all.middle, all.east].some((c) => covers(c, beyond(d.at, "S")))) },
    { text: "The only way into the Boardroom is the Telephone Room's north door", source: doc("directory"), of: ["telephone", "boardroom"], holds: ({ telephone, boardroom }) => meets(telephone, "N", boardroom) },
    { text: "Come in to the Telephone Room from the crossing", source: doc("directory"), of: ["telephone", "west", "middle", "east"], holds: ({ telephone, ...all }) => [all.west, all.middle, all.east].some((c) => meets(telephone, "S", c)) },
    { text: "The Tracing Room has light from the west and north", source: doc("tracing-card"), of: ["tracing"], holds: ({ tracing }) => tracing.windows.every((w) => ["W", "N"].includes(w.side)) },
    { text: "And its south door is at the end of the long passage", source: doc("tracing-card"), of: ["tracing", "north"], holds: ({ tracing, north }) => meets(tracing, "S", north) },
  ],
};

// ---------- The fourth ground ----------

export const DEEP_CLUES = {
  ...BELOW_CLUES,
  // Five instruments in the order of their use.
  pegs: [
    { text: "The pencil is first", holds: (l) => at(l, "pencil") === 0 },
    { text: "The staff straight after the level", holds: (l) => at(l, "staff") === at(l, "level") + 1 },
    { text: "The chain and the staff never side by side", holds: (l) => Math.abs(at(l, "chain") - at(l, "staff")) !== 1 },
    { text: "The pen is last", holds: (l) => at(l, "pen") === l.length - 1 },
  ],
  // Who drew it, what there was before, and why somebody is still there.
  first: [
    { text: "The field book is Miss Lorne's: I pencilled a hall, and there it was", holds: ([who]) => who === "lorne" },
    { text: "A field, because of what is standing in it: a front door", holds: ([, before]) => before === "door" },
    { text: "A space with four doors and no name: a passage, I suppose. And in it, on the first sheet: Me, for now", holds: ([,, left]) => left === "passage" },
  ],
};

export const DEEP_WHERE = {
  rooms: { crossing: "early-crossing", passage: "early-passage", stair: "early-stair", clock: "early-clock", field: "early-field", shed: "early-shed", hearth: "early-hearth", instruments: "early-instruments", pantry: "early-pantry", parlour: "early-parlour", drafting: "early-drafting" },
  clues: [
    { text: "South of the Crossing is the Front Door", source: ["crossing", "signs"], of: ["crossing"], holds: ({ crossing }) => meets(crossing, "S", hall) },
    { text: "West of it, the Field Office", source: ["crossing", "signs"], of: ["crossing", "field"], holds: ({ crossing, field }) => meets(crossing, "W", field) },
    { text: "East of it, the Cart Shed", source: ["crossing", "signs"], of: ["crossing", "shed"], holds: ({ crossing, shed }) => meets(crossing, "E", shed) },
    { text: "Stairs on the left of the front door", source: doc("stair-card"), of: ["stair"], holds: ({ stair }) => meets(stair, "E", hall) },
    { text: "The clock on the right", source: doc("stair-card"), of: ["clock"], holds: ({ clock }) => meets(clock, "W", hall) },
    { text: "The Field Office's window is on the west", source: ["field", "about"], of: ["field"], holds: ({ field }) => field.windows.every((w) => w.side === "W") },
    { text: "The hearth's south door is for the Field Office", source: doc("hearth-card"), of: ["hearth", "field"], holds: ({ hearth, field }) => meets(hearth, "S", field) },
    { text: "Its north door is for the Parlour", source: doc("hearth-card"), of: ["hearth", "parlour"], holds: ({ hearth, parlour }) => meets(hearth, "N", parlour) },
    { text: "Its window is on the west", source: doc("hearth-card"), of: ["hearth"], holds: ({ hearth }) => hearth.windows.every((w) => w.side === "W") },
    { text: "The Parlour looks west and north", source: doc("founders"), of: ["parlour"], holds: ({ parlour }) => parlour.windows.map((w) => w.side).sort().join() === "N,W" },
    { text: "The passage has a door on the west for the Parlour", source: ["passage", "notice"], of: ["passage", "parlour"], holds: ({ passage, parlour }) => meets(passage, "W", parlour) },
    { text: "The one at its north end opens on the grass", source: ["passage", "notice"], of: ["passage"], holds: ({ passage }) => passage.doors.some((d) => d.side === "N" && d.at[1] === NORTH) },
    { text: "The shed is entered at the west end, and has two doors on the north", source: ["cartshed", "board"], of: ["shed"], holds: ({ shed }) => shed.doors.filter((d) => d.side === "N").length === 2 && shed.doors.some((d) => d.side === "W") },
    { text: "The first is for the instruments", source: ["cartshed", "board"], of: ["shed", "instruments"], holds: ({ shed, instruments }) => shed.doors.some((d) => d.side === "N" && String(d.at) === String(shed.cells[0]) && door(instruments, beyond(d.at, "N"), "S")) },
    { text: "The second is for the pantry", source: ["cartshed", "board"], of: ["shed", "pantry"], holds: ({ shed, pantry }) => shed.doors.some((d) => d.side === "N" && String(d.at) === String(shed.cells[1]) && door(pantry, beyond(d.at, "N"), "S")) },
    { text: "The instruments' north door is for the Drawing Floor", source: doc("peg-card"), of: ["instruments", "drafting"], holds: ({ instruments, drafting }) => meets(instruments, "N", drafting) },
    { text: "And their west door is for her", source: doc("peg-card"), of: ["instruments"], holds: ({ instruments }) => instruments.doors.some((d) => d.side === "W") },
    { text: "The Drawing Floor's windows are on the north and the east", source: ["drafting", "windows"], of: ["drafting"], holds: ({ drafting }) => [...new Set(drafting.windows.map((w) => w.side))].sort().join() === "E,N" },
  ],
};

// On the new sheet nothing is to be found out. This is one of the many ways that
// everybody can have what they ask for, for the coherence there is.
export const FAIR_WHERE = {
  plan: [
    { plate: "vestibule", at: [2, 0], turn: 0 },
    { plate: "boardroom", at: [0, 2], turn: 3 },
    { plate: "darkroom", at: [3, 0], turn: 1 },
    { plate: "lodge", at: [1, 0], turn: 0 },
    { plate: "furnace", at: [0, 1], turn: 1 },
    { plate: "crossing", at: [0, 0], turn: 0 },
    { plate: "middle", at: [2, 1], turn: 2 },
    { plate: "kitchen", at: [2, 3], turn: 1 },
    { plate: "twelfth", at: [3, 1], turn: 1 },
    { plate: "drawing", at: [3, 3], turn: 0 },
    { plate: "passage", at: [4, 4], turn: 2 },
    { plate: "study", at: [3, 4], turn: 0 },
  ],
};
