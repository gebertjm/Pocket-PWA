// SPOILERS. Everything there is to read in the epilogue. What is built is in
// app/palimpsest/content/epilogue.js, and this works out where each of it hangs;
// the rest, for stage E3, is written here. `at` says where: the ground, the
// plate, and which of its things leads to it. All of it appears only once the
// last sheet has been signed, and nothing is taken away for it: what a thing
// says now, it goes on saying first.
import { ALSO, EPILOGUE, EPILOGUE_DOCUMENTS } from "../../app/palimpsest/content/epilogue.js";
import { MIDDLE_SCENES } from "../../app/palimpsest/content/middle-scenes.js";

const added = Object.entries(ALSO).flatMap(([ground, sheets]) => Object.entries(sheets).flatMap(([sheet, plates]) => Object.entries(plates).flatMap(([plate, parts]) => Object.entries(parts).map(([part, also]) => ({ at: { ground, sheet, plate, part }, ...also })))));
const above = Object.entries(MIDDLE_SCENES).flatMap(([plate, scene]) => Object.entries(scene.parts).filter(([, p]) => p.document).map(([part, p]) => ({ at: { ground: "middle", plate, part }, reads: p.document })));
const slips = Object.entries(EPILOGUE.slips).map(([slip, id]) => ({ at: { slip }, reads: id }));
const placeOf = (id) => [...slips, ...added, ...above].find((a) => a.reads === id)?.at;

export const PAPERS = {
  // 1 to 3. Notice, work out, reach.
  ...Object.fromEntries(Object.entries(EPILOGUE_DOCUMENTS).map(([id, paper]) => [id, { ...paper, at: placeOf(id) }])),
  // 4. Make.
  "second-letter": {
    title: "Another letter from everybody", kind: "Letter, in eight hands", at: { ground: "fair", plate: "vestibule", part: "letter" },
    lines: [
      "To the Surveyor, and from.",
      "We did count. We counted seven, twice, and signed for it. Miss Lorne says that it's always the one with the pencil, and that she ought to have noticed, of all people.",
      "Mr Wray has moved the chair in. He says that he remembers it now. Miss Pell says that it was always eight, and look at the list.",
      "It's drawn on top of the last one, so nothing has been lost. You can hear the old house under it if you put your ear to the floor. It's having its tea.",
      "The eighth hand is yours. You don't remember writing it, but it's right.",
      "Lorne, Wray, Sarr, Hale, Ellery, Fenn, Pell, and",
    ],
  },
  "pencil-label": {
    title: "A label on a pencil", kind: "Luggage label, in violet", at: { ground: "fair", plate: "middle", part: "line" },
    lines: [
      "Found on the step, 14 April 1924. Not mine.",
      "I've always meant to give it back. I drew the hall with it.",
      "If it's yours, or if you know the way it came, please return it.",
      "H.L.",
    ],
  },
  // 5. Wonder.
  "field-1-later": {
    title: "The field book, the same evening", kind: "Page, stuck to the one before", at: { ground: "deep", plate: "field", part: "book" },
    lines: [
      "14 April, later. Something has come through the letter flap, and landed on the step.",
      "I went round to see who was there. There isn't anybody. There isn't a there.",
      "It's a pencil. It's warm, and somebody has sharpened it with a knife, left-handed.",
      "Well. It would be rude not to try it.",
    ],
  },
};

// What things say from then on, after what they say now.
const SIGN = { hook: ["lodge", "keys"], place: ["boardroom", "table"], minutes: ["parlour", "minutes"], hats: ["hearth", "hat"], tread: ["stair", "stairs"], hollow: ["kitchen", "table"], notice: ["passage", "buckets"] };
export const SIGNS = Object.fromEntries(Object.entries(SIGN).map(([id, [plate, part]]) => [id, added.find((a) => a.at.plate === plate && a.at.part === part)]));

// For a player who has asked for letters. None says a word about the last layer.
export const HELP = EPILOGUE.letters.filter((l) => l.lines);
