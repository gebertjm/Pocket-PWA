// SPOILERS. What the evenings ask for, what comes of answering, and everything that's kept
// from one day to the next. It's all plain data and sums, with no screen in it, so that it can
// be tested. docs/opposite/spoilers.md says what it means.
import { ROOM, ROOMS } from "./deck.js";
import { CELLS, DOOR, TALL, cellAt, colOf, dice, floorOf, homeOf, litWindows, mirrored, newDay, shaftFrom } from "./plan.js";

// ---------- Pictures ----------
// The top floor first, as it's seen from the square. # is lit.
const drawn = (...rows) => { const cells = []; rows.forEach((row, i) => [...row].forEach((c, col) => { if (c === "#") cells.push(cellAt(col, rows.length - 1 - i)); })); return cells.sort((a, b) => a - b); };
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
const either = (lit, want) => same(lit, want) || same(lit, mirrored(want));
const ROW = drawn(".....", ".....", ".....", ".....", ".....", ".###.", ".....", ".....", ".....");
const CROSS = drawn(".....", ".....", ".....", ".....", "..#..", ".###.", "..#..", ".....", ".....");
const COUNT = drawn(".....", ".....", ".#.#.", ".#.#.", ".###.", "...#.", "...#.", ".....", "..#..");
const ARROW = drawn(".....", ".....", "..#..", ".#.#.", "..#..", "..#..", "..#..", ".....", "..#..");
const FLAT = drawn(".....", ".....", ".....", ".#.#.", ".....", ".....", ".###.", ".....", "..#..");
const SMILE = drawn(".....", ".....", ".....", ".#.#.", ".....", "#...#", ".###.", ".....", ".....");
const SMILES = [SMILE, drawn(".....", ".....", ".....", ".#.#.", ".....", ".#.#.", "..#..", ".....", "....."), drawn(".....", ".....", ".....", ".#.#.", ".....", ".#.#.", ".###.", ".....", "....."), drawn(".....", ".....", ".....", ".#.#.", "#...#", ".###.", ".....", ".....", "....."), drawn(".....", ".....", ".....", ".#.#.", "#...#", "#...#", ".###.", ".....", ".....")];
export const POINTED = cellAt(2, 7);
const HANDS = drawn(".....", ".....", ".###.", "#.#.#", "#.###", "#...#", ".###.", ".....", "..#..");
export const LIVES = homeOf("library"); // where a clock that's 3 h 25 ahead belongs
const HOUSE = [DOOR, ...["workshop", "kitchen", "stairs", "bedroom", "bathroom", "study", "gallery", "plants"].map(homeOf)].sort((a, b) => a - b);
export const MANY = 7; // rooms at home, for the last of them
const TOP = homeOf("top");
const column = (lit) => lit.length > 1 && lit.every((cell, i) => colOf(cell) === colOf(lit[0]) && floorOf(cell) === floorOf(lit[0]) + i);

// Whether everything that's lit is a room in the place it belongs.
const atHome = (lit, day) => lit.every((cell) => day.rooms[cell].right);

// Each is what's shown, whether an evening's lights (less the front hall's) answer it, and one
// way of answering that the tests and the bots can build, if it's the same every time. The
// first five are the way in, and the climb begins after them.
export const ASKS = [
  { id: "row", shows: ROW, answers: (lit) => either(lit, ROW), one: ROW },
  { id: "cross", shows: CROSS, answers: (lit) => either(lit, CROSS), one: CROSS },
  { id: "count", shows: COUNT, answers: (lit) => lit.length === 1 || (lit.length >= 3 && column(lit)), one: [cellAt(1, 0)] },
  { id: "arrow", shows: ARROW, answers: (lit) => same(lit, [POINTED]), one: [POINTED] },
  { id: "face", shows: FLAT, answers: (lit) => SMILES.some((want) => same(lit, want)), one: SMILES[1] },
  { id: "clocks", shows: [...SMILE, DOOR].sort((a, b) => a - b), answers: (lit, day) => lit.length === 1 && atHome(lit, day) },
  { id: "hands", shows: HANDS, answers: (lit) => same(lit, [LIVES]), one: [LIVES] },
  { id: "dark", shows: [], answers: (lit) => !lit.length, one: [] },
  { id: "house", shows: HOUSE, answers: (lit, day) => lit.length >= MANY && atHome(lit, day) },
];
export const CLIMB = 5; // how many are answered before rooms can come home
export const LAST = ASKS.length;
// What the other house shows once there's nothing left to ask, and once you've been up there.
export const showing = (life) => ASKS[life.asked]?.shows ?? (life.home ? [TOP] : [DOOR, TOP]);

// ---------- A life in the house ----------
const VERSION = 1;
export const fresh = (seed) => ({ v: VERSION, seed, number: 0, time: "before", day: null, asked: 0, misses: 0, step: [], ring: "", things: [], papers: [], marks: [], clocks: [], last: null, photo: [], shown: [], sent: [], nights: 0, backwards: false, right: {}, spied: [], looked: 0, home: 0 });
const has = (life, thing) => life.things.includes(thing);
const gain = (list, item) => { if (item && !list.includes(item)) list.push(item); };

// What's been earned for good, as plan.js wants it.
export const extras = (life) => ({ walls: has(life, "jemmy") ? 2 : 1, redraws: has(life, "dial") ? 1 : 0, fuses: has(life, "board") ? 1 : 0, unlocked: has(life, "board") ? 2 : 1, calls: has(life, "lodestone") ? 1 : 0, top: has(life, "roofkey"), right: life.asked >= CLIMB ? life.right : null });

const GIFTS = ["pencil", "servicekey", "dial", "jemmy", "photograph", "lodestone", "watch", "cagekey", "roofkey"]; // for each thing asked, in order
const SLIPS = { count: "slip-count", clocks: "slip-clocks", hands: "slip-hands", house: "slip-house" }; // and what comes with a question, the first time it's asked
// Begins the next day. What came of last night is on the step, and the telephone may ring.
export function morning(life) {
  life.number += 1;
  life.time = "day";
  life.day = newDay(life.seed, life.number, extras(life));
  // Somebody who'd come to the end of what there was before the climb was built hasn't had its
  // first question.
  const slip = SLIPS[ASKS[life.asked]?.id];
  if (life.asked >= CLIMB && slip && ![...life.papers, ...life.step].includes(slip)) { life.step.push(slip); gain(life.shown, ASKS[life.asked].id); }
  life.ring = life.home === 1 ? "home" : life.number === 2 && life.asked === 0 ? "first" : life.misses >= 3 && life.asked < LAST ? ASKS[life.asked].id : "";
  return life.day;
}
// Takes in what's on the step. Says what it was.
export function takeStep(life) {
  const item = life.step.shift();
  if (!item) return null;
  if (GIFTS.includes(item)) gain(life.things, item);
  gain(life.papers, item === "pencil" && life.backwards ? "pencil-back" : item);
  // A wall more or another three are for today as well.
  if (life.day) { const now = extras(life); if (item === "jemmy") life.day.walls += now.walls - 1; if (item === "dial") life.day.redraws += now.redraws; if (item === "lodestone") life.day.calls += now.calls; if (item === "roofkey") life.day.top = true; }
  return item;
}
export function answerPhone(life) {
  const said = life.ring;
  life.ring = "";
  if (said) gain(life.papers, `phone-${said}`);
  if (said === "home") life.home = 2;
  return said;
}

// The lights that count: every one but the front hall's, which is always on.
export const counted = (day) => litWindows(day).filter((cell) => cell !== DOOR);
// Evening. Says what the other house showed, and whether what you lit answered it.
export function evening(life) {
  const lit = counted(life.day);
  const ask = ASKS[life.asked];
  const answered = Boolean(life.nights && ask?.answers(lit, life.day));
  // The first evening can't be an answer: nothing's been asked yet.
  life.nights += 1;
  life.time = "night";
  const before = life.nights > 1 ? showing(life) : [];
  // What's come home today is there from now on, with whatever doors it has by now.
  keepRight(life);
  if (answered) {
    life.backwards = lit.length > 1 && Boolean(ask.one) && ask.id !== "count" && !same(lit, ask.one) && same(lit, mirrored(ask.one));
    life.step.push(GIFTS[life.asked]);
    if (GIFTS[life.asked] === "photograph") life.photo = litWindows(life.day);
    life.asked += 1;
    life.misses = 0;
  } else if (life.nights > 1 && life.asked < LAST) life.misses += 1;
  life.last = { lit: litWindows(life.day), shown: [...showing(life)], answered };
  const key = ASKS[life.asked]?.id ?? "after";
  if (SLIPS[key] && !life.shown.includes(key)) life.step.push(SLIPS[key]);
  gain(life.shown, key);
  return { answered, before, shows: showing(life), lit: life.last.lit, over: life.asked >= LAST && answered };
}
function keepRight(life) { for (const { id, doors, right } of Object.values(life.day.rooms)) if (right && id !== "hall") life.right[id] = doors; }

// ---------- The climb ----------
// How many rooms are where they belong today, less the front hall.
export const comeHome = (day) => Object.values(day.rooms).filter((r) => r.right && r.id !== "hall").length;
// Where each room belongs that you've reason to know of, as { cell: id }: the ones whose clocks
// you've read, with the watch, and the ones you've seen through the telescope.
export function knownHomes(life) {
  const ids = [...(has(life, "watch") ? life.clocks : []), ...life.spied];
  return Object.fromEntries(ids.filter((id) => id !== "hall" && !Object.values(life.day.rooms).some((r) => r.id === id && r.right)).map((id) => [homeOf(id), id]));
}
// The telescope: one room a day, in its place in the other house. Null once there are no more.
export function lookAcross(life) {
  if (life.looked !== life.number) {
    const left = ROOMS.map(({ id }) => id).filter((id) => !["hall", "top"].includes(id) && !life.right[id] && !Object.values(life.day.rooms).some((r) => r.id === id && r.right) && !life.spied.includes(id));
    if (!left.length) return null;
    life.spied.push(left[Math.floor(dice(life.seed, life.number, "across")() * left.length)]);
    life.looked = life.number;
  }
  const id = life.spied.at(-1);
  return { id, cell: homeOf(id) };
}
// What there is to read in some of the rooms.
const FINDS = { school: "blackboard", spare: "bag", switch: "line", darkroom: "print" };
export function findIn(life, id) { if (FINDS[id]) gain(life.papers, FINDS[id]); return FINDS[id] ?? ""; }
// The cage in the cellar. True once there's a key to it.
export function openCage(life) { if (!has(life, "cagekey")) return false; gain(life.papers, "crate"); return true; }
// Winding the clock at the top, which is the first ending. It brings the evening by itself.
export const canWind = (life) => !life.home && life.asked >= LAST && life.day?.rooms[life.day.at].id === "top";
export function wind(life) {
  if (!canWind(life)) return null;
  const lit = litWindows(life.day);
  life.day.rooms[life.day.at].lit = true;
  keepRight(life);
  life.home = 1;
  life.nights += 1;
  life.time = "night";
  life.last = { lit: [TOP], shown: [TOP], answered: true };
  return { lit };
}

// ---------- In the rooms ----------
// What looking at a clock tells you: how far ahead it is. It's kept once you've a pencil.
export function readClock(life, id) { if (has(life, "pencil")) gain(life.clocks, id); return ROOM[id]?.clock ?? null; }
// The pencil marks that can be seen on a room's door frame, and from which evening on.
const MARKS = { study: 1, kitchen: 1, landing: 1, nursery: 2, workshop: 2, library: 2, music: 3, gallery: 3, laundry: 3, plants: 4, dining: 4, boxroom: 1, sewing: 5, billiard: 5, larder: 5, switch: 6, darkroom: 6, school: 6, lookout: 6, spare: 7, top: 9 };
export const markIn = (life, id) => (MARKS[id] && life.asked >= MARKS[id] && !life.marks.includes(id) ? id : "");
export function readMark(life, id) { gain(life.marks, id); return id; }

// Heavy things, and the dumb waiter.
const HEAVY = { workshop: "accumulator", boxroom: "trunk" };
export const heavyIn = (life) => { const { day } = life; const item = HEAVY[day.rooms[day.at].id]; return item && !day.carry && !life.sent.includes(item) ? item : ""; };
export function lift(life) { const item = heavyIn(life); if (item) life.day.carry = item; return item; }
export function putDown(life) { const item = life.day.carry; life.day.carry = ""; return item; }
// Sends down what you're carrying. Says how far it went: -1 is all the way.
export function send(life) {
  const far = shaftFrom(life.day);
  if (far === null || !life.day.carry) return null;
  if (far === -1) {
    const item = life.day.carry;
    life.day.carry = "";
    gain(life.sent, item);
    if (item === "accumulator") gain(life.things, "board");
  }
  return far;
}
export const inCellar = (life) => life.sent;
export function openTrunk(life) { if (!life.sent.includes("trunk")) return false; gain(life.papers, "trunk"); return true; }

// ---------- Kept ----------
const list = (v, ok = (x) => typeof x === "string") => (Array.isArray(v) ? [...new Set(v.filter(ok))].slice(0, 99) : []);
const whole = (v, lo, hi, other) => (Number.isInteger(v) && v >= lo && v <= hi ? v : other);
const cellOk = (v) => Number.isInteger(v) && v >= 0 && v < CELLS;
const tidied = (doors) => [..."LRU"].filter((c) => doors.includes(c)).join("");
function readDay(raw) {
  if (!raw || typeof raw !== "object" || !raw.rooms || typeof raw.rooms !== "object") return null;
  const rooms = {};
  for (const [cell, r] of Object.entries(raw.rooms)) { if (!cellOk(Number(cell)) || !ROOM[r?.id] || typeof r.doors !== "string") return null; rooms[cell] = { id: r.id, doors: tidied(r.doors), lit: r.lit === true, took: r.took === true, right: r.right === true }; }
  if (!rooms[DOOR] || !rooms[raw.at]) return null;
  const offers = {};
  for (const [key, o] of Object.entries(raw.offers ?? {})) { if (/^\d+[LRU]$/.test(key) && cellOk(o?.to) && Array.isArray(o.rooms) && o.rooms.length === 3 && o.rooms.every((r) => ROOM[r?.id] && typeof r.doors === "string")) offers[key] = { to: o.to, locked: o.locked === true, rooms: o.rooms.map(({ id, doors }) => ({ id, doors })) }; }
  const clock = Number.isFinite(raw.clock) ? Math.min(1, Math.max(0, raw.clock)) : 0;
  return { seed: whole(raw.seed, 0, 2 ** 32, 1), number: whole(raw.number, 1, 1e6, 1), at: raw.at, light: whole(raw.light, 0, 99, 0), keys: whole(raw.keys, 0, 99, 0), fuses: whole(raw.fuses, 0, 99, 0), walls: whole(raw.walls, 0, 9, 0), redraws: whole(raw.redraws, 0, 9, 0), calls: whole(raw.calls, 0, 9, 0), unlocked: whole(raw.unlocked, 0, TALL, 1), climb: raw.climb === true, top: raw.top === true, clock, carry: Object.values(HEAVY).includes(raw.carry) ? raw.carry : "", rooms, offers, came: list(raw.came, cellOk) };
}
// A life from whatever was kept, or null if it can't be made sense of.
export function readLife(raw) {
  if (!raw || typeof raw !== "object" || raw.v !== VERSION || !Number.isInteger(raw.seed)) return null;
  const life = fresh(raw.seed);
  life.number = whole(raw.number, 0, 1e6, 0);
  life.asked = whole(raw.asked, 0, LAST, 0);
  life.misses = whole(raw.misses, 0, 1e6, 0);
  life.nights = whole(raw.nights, 0, 1e6, 0);
  for (const key of ["step", "things", "papers", "marks", "clocks", "shown", "sent"]) life[key] = list(raw[key]);
  life.step = life.step.filter((v) => [...GIFTS, ...Object.values(SLIPS)].includes(v));
  life.photo = list(raw.photo, cellOk);
  for (const [id, doors] of Object.entries(raw.right && typeof raw.right === "object" ? raw.right : {})) if (ROOM[id] && id !== "hall" && typeof doors === "string") life.right[id] = tidied(doors);
  life.spied = list(raw.spied).filter((id) => ROOM[id]);
  life.looked = life.spied.length ? whole(raw.looked, 0, 1e6, 0) : 0;
  life.home = whole(raw.home, 0, 2, 0);
  life.clocks = life.clocks.filter((id) => ROOM[id]);
  life.ring = typeof raw.ring === "string" ? raw.ring : "";
  life.backwards = raw.backwards === true;
  life.last = raw.last && typeof raw.last === "object" ? { lit: list(raw.last.lit, cellOk), shown: list(raw.last.shown, cellOk), answered: raw.last.answered === true } : null;
  life.day = readDay(raw.day);
  life.time = ["day", "night"].includes(raw.time) && life.day ? raw.time : "before";
  // A day that can't be read is a night's sleep lost, and nothing else.
  return life;
}
