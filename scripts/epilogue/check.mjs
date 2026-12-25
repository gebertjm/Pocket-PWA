// SPOILERS. Checks the epilogue: that it can be worked out, and finished.
//   node scripts/epilogue/check.mjs
import { pathToFileURL } from "node:url";
import { ANNEXE, BELOW, CONTENT, DEEP, FAIR } from "../../app/palimpsest/content/index.js";
import { look, sheetOf, so } from "../../app/palimpsest/engine/expedition.js";
import { cellName, inside, parseCell, through } from "../../app/palimpsest/engine/grid.js";
import { facesOf } from "../../app/palimpsest/engine/grounds.js";
import { layAll, standings } from "../palimpsest-checks.mjs";
import { CLUES } from "./clues.mjs";
import { FIRSTS, HOUSES } from "./houses.mjs";
import { HELP, PAPERS, SIGNS } from "./papers.mjs";
import { MIDDLE, PLANS, TRUE_ROOMS, arrangements, copied, reason } from "./search.mjs";

const GROUNDS = { institute: CONTENT, annexe: ANNEXE, below: BELOW, deep: DEEP, fair: FAIR };
const MIDDLE_PLATES = MIDDLE.plates;
const released = Object.assign({}, ...Object.values(GROUNDS).map((g) => g.documents));
const wordsOf = ([kind, id]) => ({ paper: () => PAPERS[id]?.lines.join("\n"), sign: () => SIGNS[id]?.say, document: () => released[id]?.lines.join("\n") })[kind]();
const sorted = (rooms) => JSON.stringify(Object.entries(rooms).sort(([a], [b]) => (a < b ? -1 : 1)));

// The sheet itself: it fills the ground, breaks neither rule, and you can walk it.
function sheet() {
  const out = copied();
  const { rooms, on } = PLANS.middle;
  if (rooms.reduce((n, r) => n + r.cells.length, 0) !== MIDDLE.footprint.columns * MIDDLE.footprint.rows) out.push("the rooms don't fill the ground");
  const got = new Set([0]);
  const way = (r) => r.doors.map((d) => through(PLANS.middle, d)).filter(Boolean);
  for (const i of got) for (const o of way(rooms[i])) got.add(rooms.indexOf(o));
  for (const [i, r] of rooms.entries()) if (!got.has(i) && r.plate !== "garden") out.push(`you can't walk to ${r.plate}`);
  if (!on([2, 2])) out.push("there's no space in the middle");
  return out;
}

// Every paper and sign is somewhere that exists, and every clue is in the words.
function words() {
  const out = [];
  for (const [id, { at }] of [...Object.entries(PAPERS), ...Object.entries(SIGNS)]) {
    if (at?.slip || at?.ground === "middle") continue;
    if (!at || !facesOf(GROUNDS[at.ground]).concat(GROUNDS[at.ground]).some((face) => (!at.sheet || face.sheet === at.sheet) && face.scenes?.[at.plate]?.parts[at.part])) out.push(`${id}: there's no ${at?.part} in ${at?.plate} on ${at?.ground}`);
  }
  for (const { text, from } of CLUES) {
    for (const [kind, id, quote] of from) if (!wordsOf([kind, id])?.includes(quote)) out.push(`"${text}": ${id} doesn't say "${quote}"`);
    if (new Set(from.map(([, id]) => id)).size < 2) out.push(`"${text}" can only be learnt in one place`);
  }
  const NUMBER = { One: 1, Two: 2, Three: 3, Four: 4 };
  for (const [id, plate] of Object.entries(MIDDLE_PLATES).filter(([id, p]) => p.copies && id !== "vestibule")) {
    const line = PAPERS["key-1931"].lines.find((l) => l.includes(plate.name));
    if (NUMBER[line?.split(/[ ,]/)[0]] !== plate.cells.length) out.push(`the key is wrong about ${id}`);
  }
  return out;
}

// One sheet fits the clues, it's the true one, and no clue could be spared.
function answer() {
  const out = [];
  const fit = arrangements(CLUES);
  if (fit.length !== 1 || sorted(fit[0]) !== sorted(TRUE_ROOMS)) out.push(`${fit.length} arrangements fit the clues`);
  for (const c of CLUES) if (arrangements(CLUES.filter((o) => o !== c), 2).length < 2) out.push(`"${c.text}" isn't needed`);
  if (arrangements(CLUES.filter((c) => !c.rule), 1000).length < 1000) out.push("the two rules hardly matter");
  if (!reason(CLUES).done) out.push("it can't be reasoned out one step ahead");
  return out;
}

// Where the first house can have Miss Lorne's room: with a room, or the hall,
// behind each of its four doors.
export const PLACES = [...new Set(standings(FAIR, "middle")
  .filter((room) => !room.cells.some((c) => String(c) === "2,0"))
  .filter((room) => room.doors.every((d) => { const [x, y] = d.at; return inside(FAIR, { N: [x, y + 1], S: [x, y - 1], E: [x + 1, y], W: [x - 1, y] }[d.side]); }))
  .map((room) => room.cells.map(cellName).sort().join("-")))].sort();

export const parseHouse = (text) => [FAIR.start, ...text.split(", ").map((t) => { const [plate, spot] = t.split(" "); const [at, turn] = spot.split("/"); return { plate, at: parseCell(at), turn: Number(turn) }; })];
const wanting = (content, run) => content.wishes.filter((w) => !so(content, run, w.when)).map((w) => w.id);

// The first house with Miss Lorne's room in a place, signed: its sheet.
export function firstHouse(place) {
  const run = layAll(FAIR, parseHouse(FIRSTS[place]));
  if (!run) return "it can't be laid";
  const not = wanting(FAIR, run);
  if (not.length) return `not for ${not.join(", ")}`;
  if (look(FAIR, run).rooms.find((r) => r.plate === "middle").cells.map(cellName).sort().join("-") !== place) return "her room isn't there";
  return sheetOf(FAIR, run);
}

// Whether a house pleases everybody, laid a room at a time by the game's rules
// over the first house for a place: what it costs, or what is wrong.
export function pleases(kind, place, text) {
  const content = FAIR.over[kind];
  const under = firstHouse(place);
  if (typeof under === "string") return `the first house: ${under}`;
  const run = layAll(content, parseHouse(text), { under });
  if (!run) return "it can't be laid";
  const not = wanting(content, run);
  return not.length ? `not for ${not.join(", ")}` : content.rules.coherence - run.coherence;
}
const houses = () => Object.keys(FAIR.over).flatMap((kind) => PLACES.flatMap((place) => { const is = HOUSES[kind]?.[place] ? pleases(kind, place, HOUSES[kind][place]) : "no house is known"; return typeof is === "number" ? [] : [`${kind}, ${place}: ${is}`]; }));

export const faults = { sheet, words, answer, houses };

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const [name, look_] of Object.entries(faults)) { const wrong = look_(); console.log(wrong.length ? wrong.map((w) => `✗ ${name}: ${w}`).join("\n") : `✓ ${name}`); if (wrong.length) process.exitCode = 1; }
  console.log("\nArrangements left without one of the clues:");
  for (const c of CLUES) console.log(`  ${String(arrangements(CLUES.filter((o) => o !== c)).length).padStart(4)}  ${c.text}`);
  console.log(`  ${String(arrangements(CLUES.filter((c) => !c.rule)).length).padStart(4)}  without either rule`);
  console.log(`\nBy reasoning: ${reason(CLUES).steps.join("; ")}.`);
  for (const [kind, all] of Object.entries(HOUSES)) { const costs = Object.entries(all).map(([p, t]) => pleases(kind, p, t)); console.log(`${kind}: ${costs.length} houses, ◇${Math.min(...costs)} to ◇${Math.max(...costs)} of ${FAIR.over[kind].rules.coherence}`); }
  console.log(`${Object.keys(PAPERS).length} papers, ${Object.keys(SIGNS).length} signs, ${HELP.length} letters.`);
}
