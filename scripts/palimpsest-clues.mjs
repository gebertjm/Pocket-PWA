// SPOILERS. The written clues to puzzles solved by putting things in order, as
// tests on an arrangement, so that scripts/palimpsest-checks.mjs can try every
// arrangement and find that exactly one fits.
import { SIDES, beyond, cellName, opposite, stand } from "../app/palimpsest/engine/grid.js";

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
