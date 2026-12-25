// SPOILERS. Everything there is to read in the epilogue. The words are in
// app/palimpsest/content/epilogue.js; this works out where each of them hangs.
// `at` says where: the ground, the plate, and which of its things leads to it. All
// of it appears only once the last sheet has been signed, and nothing is taken
// away for it: what a thing says now, it goes on saying first.
import { ALSO, EPILOGUE, EPILOGUE_DOCUMENTS } from "../../app/palimpsest/content/epilogue.js";
import { MIDDLE_SCENES } from "../../app/palimpsest/content/middle-scenes.js";

const added = Object.entries(ALSO).flatMap(([ground, sheets]) => Object.entries(sheets).flatMap(([sheet, plates]) => Object.entries(plates).flatMap(([plate, parts]) => Object.entries(parts).map(([part, also]) => ({ at: { ground, sheet, plate, part }, ...also })))));
const above = Object.entries(MIDDLE_SCENES).flatMap(([plate, scene]) => Object.entries(scene.parts).filter(([, p]) => p.document).map(([part, p]) => ({ at: { ground: "middle", plate, part }, reads: p.document })));
const slips = Object.entries(EPILOGUE.slips).map(([slip, id]) => ({ at: { slip }, reads: id }));
const placeOf = (id) => [...slips, ...added, ...above].find((a) => a.reads === id)?.at;

const second = { at: { ground: "fair", plate: "vestibule", part: "letter" } }; // given when the second house is signed
export const PAPERS = Object.fromEntries(Object.entries(EPILOGUE_DOCUMENTS).map(([id, paper]) => [id, { ...paper, at: placeOf(id) || (id === "second-letter" ? second.at : undefined) }]));

// What things say from then on, after what they say now.
const SIGN = { hook: ["lodge", "keys"], place: ["boardroom", "table"], minutes: ["parlour", "minutes"], hats: ["hearth", "hat"], tread: ["stair", "stairs"], hollow: ["kitchen", "table"], notice: ["passage", "buckets"] };
export const SIGNS = Object.fromEntries(Object.entries(SIGN).map(([id, [plate, part]]) => [id, added.find((a) => a.at.plate === plate && a.at.part === part)]));

// For a player who has asked for letters. None says a word about the last layer.
export const HELP = EPILOGUE.letters.filter((l) => l.lines);
