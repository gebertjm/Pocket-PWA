// SPOILERS. What the evenings ask for, what comes of answering, and everything that's kept
// from one day to the next. It's all plain data and sums, with no screen in it, so that it can
// be tested. docs/opposite/spoilers.md says what it means.
import { ROOM, ROOMS } from "./deck.js";
import { CALLS, LONG, howFar, isSewn, madeUp, newNight, sitsOut } from "./nights.js";
import { GROWN, LEFT, OPENED, RUN, SEEN, TIN, chosen, hersOn, isAnother, isWished, runOf } from "./threads.js";
import { CELLS, DOOR, TALL, WENT, cellAt, colOf, dice, floorOf, homeOf, litWindows, mirrored, newDay, shaftFrom } from "./plan.js";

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
const HOUSE = mirrored([DOOR, ...["workshop", "kitchen", "stairs", "bedroom", "bathroom", "study", "gallery", "plants"].map(homeOf)]);
export const MANY = 7; // rooms at home, for the last of them
const TOP = homeOf("top");
export const YEARS = 31;
export const HALF = (CELLS - 1) / 2;
export const OFF = 3; // life.home once it's been turned off, and after that it's MET
export const MET = 4;
const column = (lit) => lit.length > 1 && lit.every((cell, i) => colOf(cell) === colOf(lit[0]) && floorOf(cell) === floorOf(lit[0]) + i);

// Whether everything that's lit is a room in the place it belongs.
const atHome = (lit, day) => lit.every((cell) => day.rooms[cell].right);

// Each is what's shown, whether an evening's lights (less the front hall's) answer it, and one
// way of answering that the tests and the bots can build, if it's the same every time. The
// first five are the way in, the climb begins after them, and the last three come after the top.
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
  // After the top of the house. What's shown for these is your own last evening, and `was` is
  // what that had lit.
  { id: "both", answers: (lit, day, was) => lit.length >= 3 && either(lit, was) },
  { id: "between", answers: (lit, day, was) => [was, mirrored(was)].some((w) => lit.length === HALF && w.length === HALF && !lit.some((cell) => w.includes(cell))) },
  { id: "wait", answers: (lit) => lit.length + 1 === YEARS },
];
export const CLIMB = 5; // how many are answered before rooms can come home
export const TOPMOST = 9; // how many before there's a way to the top
export const LAST = ASKS.length;
// What's being asked, if anything is. Nothing more is until you've been to the top.
export const asking = (life) => (life.asked < TOPMOST || life.home ? ASKS[life.asked] : undefined);
// What the other house shows once there's nothing left to ask, and once you've been up there.
export function showing(life) {
  if (!life.home) return ASKS[life.asked]?.shows ?? [DOOR, TOP];
  if (life.home < OFF || (life.home > OFF && life.deep === OPENED && isWished(life.wish, life.last?.lit ?? []))) return mirrored(life.last?.lit ?? [TOP]);
  if (life.home === OFF) return [];
  const roll = dice(life.seed, life.number, "ordinary");
  return Array.from({ length: CELLS }, (_, cell) => cell).filter(() => roll() < 0.35);
}

// ---------- A life in the house ----------
const VERSION = 1;
export const fresh = (seed) => ({ v: VERSION, seed, number: 0, time: "before", day: null, asked: 0, misses: 0, step: [], ring: "", things: [], papers: [], marks: [], clocks: [], last: null, photo: [], shown: [], sent: [], nights: 0, backwards: false, right: {}, spied: [], looked: 0, home: 0, thrown: [], plates: [], under: 0, log: [], left: null, made: {}, card: null, deep: 0, wish: null, picked: 0, night: null, late: 0, calls: [] });
const has = (life, thing) => life.things.includes(thing);
const gain = (list, item) => { if (item && !list.includes(item)) list.push(item); };

// What's been earned for good, as plan.js wants it.
export const extras = (life) => ({ walls: has(life, "jemmy") ? 2 : 1, redraws: has(life, "dial") ? 1 : 0, fuses: has(life, "board") ? 1 : 0, unlocked: has(life, "passkey") ? TALL : has(life, "board") ? 2 : 1, calls: has(life, "lodestone") ? 1 : 0, top: has(life, "roofkey"), plate: life.under > 1, right: life.asked >= CLIMB ? life.right : null });

const GIFTS = ["pencil", "servicekey", "dial", "jemmy", "photograph", "lodestone", "watch", "cagekey", "roofkey", "lever", "meter", "envelope"]; // for each thing asked, in order
const SLIPS = { count: "slip-count", clocks: "slip-clocks", hands: "slip-hands", house: "slip-house", both: "slip-both", between: "slip-between", wait: "slip-wait" }; // and what comes with a question, the first time it's asked
// Begins the next day. What came of last night is on the step, and the telephone may ring.
export function morning(life) {
  // The house as it was left, which is what's walked in on the night after this one.
  life.left = life.day && life.number ? standing(life.day.rooms) : null;
  // And what came of last night, if you were up: the rooms you were in, and who was in them.
  const { night } = life;
  life.made = night ? madeUp(night, life.made) : life.made;
  const far = night && howFar(night.kept);
  const word = heard(life);
  if (life.deep === LEFT) { life.deep = GROWN; life.wish = chosen(life.log, life.number + 1); }
  life.card = word ? { word } : life.under && isSewn(life.last?.lit ?? []) ? { lamp: true } : far && (far.all || life.late < 2) ? far : null;
  life.night = null;
  life.number += 1;
  life.time = "day";
  if (life.under === 2) life.under = 3; // she's written it down
  life.day = newDay(life.seed, life.number, extras(life));
  const kept = leftOn(life);
  if (kept) asItWas(life.day, life.left);
  // Somebody who'd come to the end of what there was before the climb was built hasn't had its
  // first question.
  const slip = SLIPS[asking(life)?.id];
  if (life.asked >= CLIMB && life.asked < TOPMOST && slip && ![...life.papers, ...life.step].includes(slip)) { life.step.push(slip); gain(life.shown, ASKS[life.asked].id); }
  // The same call over and over tells nobody anything, so it's twice as long each time.
  const stuck = life.misses >= 3 && asking(life)?.id;
  life.ring = life.home === 1 ? "home" : life.number === 2 && life.asked === 0 ? "first" : stuck && !kept && (Number.isInteger(Math.log2(life.misses / 3)) || !life.papers.includes(`phone-${stuck}`)) ? stuck : "";
  return life.day;
}
const standing = (rooms) => Object.fromEntries(Object.entries(rooms).map(([cell, { id, doors, lit, right }]) => [cell, { id, doors, lit, right: Boolean(right) }]));
// Between the evenings that have to be the same, the house is left as it was, lamps and all.
export const leftOn = (life) => { const run = life.deep === OPENED && life.left ? runOf(life.log, life.wish, life.number - 1) : 0; return run > 0 && run < RUN; };
function asItWas(day, left) {
  for (const [cell, { id, doors, lit }] of Object.entries(left)) {
    const here = day.rooms[cell];
    if (here) Object.assign(here, { lit, doors: [..."LRU"].filter((way) => here.doors.includes(way) || doors.includes(way)).join("") });
    else day.rooms[cell] = { id, doors, lit, took: true, right: false };
  }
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

// A record of every day, which nothing shows or mentions. It's kept from the first one, so that
// what comes later can ask about it: what was lit, when the evening came, which rooms there
// were, and everywhere you went, in order.
export const LOGGED = 200; // days
function remember(life, lit = litWindows(life.day)) {
  const { number, clock, went, rooms } = life.day;
  const house = Object.entries(rooms).filter(([cell, r]) => !r.right || went.includes(Number(cell))).map(([cell, r]) => [cell, r.id]);
  life.log = [...life.log.filter((d) => d.number !== number), { number, clock: Math.round(clock * 1000) / 1000, lit: [...lit], went: [...went], house: Object.fromEntries(house) }].slice(-LOGGED);
}

// The lights that count: every one but the front hall's, which is always on.
export const counted = (day) => litWindows(day).filter((cell) => cell !== DOOR);
// Evening. Says what the other house showed, and whether what you lit answered it.
export function evening(life) {
  const lit = counted(life.day);
  const ask = asking(life);
  const was = (life.last?.lit ?? []).filter((cell) => cell !== DOOR);
  const answered = Boolean(life.nights && ask?.answers(lit, life.day, was));
  // The first evening can't be an answer: nothing's been asked yet.
  life.nights += 1;
  life.time = "night";
  const before = life.nights > 1 ? showing(life) : [];
  // What's come home today is there from now on, with whatever doors it has by now.
  keepRight(life);
  remember(life);
  if (answered) {
    life.backwards = lit.length > 1 && Boolean(ask.one) && ask.id !== "count" && !same(lit, ask.one) && same(lit, mirrored(ask.one));
    life.step.push(GIFTS[life.asked]);
    if (GIFTS[life.asked] === "photograph") life.photo = litWindows(life.day);
    life.asked += 1;
    life.misses = 0;
  } else if (life.nights > 1 && ask) life.misses += 1;
  // After the top, what's over there is what was here the evening before.
  const shows = showing(life);
  life.last = { lit: litWindows(life.day), shown: [...shows], answered };
  const key = asking(life)?.id ?? "after";
  if (SLIPS[key] && !life.shown.includes(key)) life.step.push(SLIPS[key]);
  gain(life.shown, key);
  // And how many evenings running it's been the one that was asked for.
  const run = life.deep >= OPENED ? runOf(life.log, life.wish, life.number) : 0;
  const third = life.deep === OPENED && run >= RUN;
  if (third) life.deep = SEEN;
  return { run, third, answered, before, shows, lit: life.last.lit, over: !asking(life) && answered };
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
export const canWind = (life) => !life.home && life.asked >= TOPMOST && life.day?.rooms[life.day.at].id === "top";
export function wind(life) {
  if (!canWind(life)) return null;
  const lit = litWindows(life.day);
  life.day.rooms[life.day.at].lit = true;
  keepRight(life);
  remember(life);
  life.home = 1;
  life.nights += 1;
  life.time = "night";
  life.last = { lit: [TOP], shown: [TOP], answered: true };
  return { lit };
}

// ---------- After the top ----------
// Every room that's home but the front hall, as the lever in the cellar sees them. It lights
// them all, or puts them all out if they're all lit.
export function pullLever(life) {
  const all = Object.values(life.day.rooms).filter((r) => r.right && r.id !== "hall");
  const lit = all.some((r) => !r.lit);
  for (const r of all) r.lit = lit;
  return all.length ? lit : null;
}
// Ringing out, which can be done once.
export const canRing = (life) => life.asked > TOPMOST && life.home < OFF && !life.ring && !life.papers.includes("phone-out");
export function ringOut(life) { if (!canRing(life)) return false; gain(life.papers, "phone-out"); return true; }
// The switch in the cage. It has two ends, a day apart, so it goes when it's thrown at the time
// of day it was thrown yesterday. Says "stiff" before its time, "goes" when it can be turned
// off, "once" if there was nothing yesterday to meet, and "missed" if that was at another time.
const DAYTIME = 11.2; // hours in a day's light
const NEAR = 1 / 3 / DAYTIME;
export function throwSwitch(life) {
  if (life.asked < LAST || life.home >= OFF) return { came: "stiff" };
  const { number, clock } = life.day;
  const before = life.thrown.filter((t) => t.number === number - 1);
  const came = before.some((t) => Math.abs(t.clock - clock) <= NEAR) ? "goes" : before.length ? "missed" : "once";
  life.thrown = [...life.thrown.filter((t) => t.number >= number - 1 && !(t.number === number && t.clock === clock)), { number, clock }].slice(-20);
  return { came, then: before.at(-1)?.clock ?? null };
}
// Turning it off. What's left is the morning after, and it's kept before any of it's shown.
export function turnOff(life) {
  if (life.asked < LAST || !life.home || life.home >= OFF) return false;
  for (const r of Object.values(life.day.rooms)) r.lit = false;
  keepRight(life);
  remember(life);
  life.home = OFF;
  life.nights += 1;
  life.time = "night";
  life.last = { lit: [], shown: [], answered: true };
  return true;
}
export function meet(life) { if (life.home !== OFF) return false; life.home = MET; gain(life.papers, "opened"); return true; }
// Whether the whole house is as it was built.
export const allRight = (life) => Object.keys(life.right).length === ROOMS.length - 1;
export const complete = (day) => comeHome(day) === ROOMS.length - 1;

// ---------- In the rooms ----------
// What looking at a clock tells you: how far ahead it is. It's kept once you've a pencil.
export function readClock(life, id) { if (has(life, "pencil")) gain(life.clocks, id); return ROOM[id]?.clock ?? null; }
// The pencil marks that can be seen on a room's door frame, and from which evening on.
const MARKS = { study: 1, kitchen: 1, landing: 1, nursery: 2, workshop: 2, library: 2, music: 3, gallery: 3, laundry: 3, plants: 4, dining: 4, boxroom: 1, sewing: 5, billiard: 5, larder: 5, switch: 6, darkroom: 6, school: 6, lookout: 6, spare: 7, top: 9 };
const LATER = { study: 10, kitchen: 9, nursery: 10, library: 10, dining: 11, spare: 11, gallery: 11, lookout: 9, school: 10, plants: 12, laundry: 9, top: 11, sewing: 12 }; // and a second one in some, after the top
const DARK = ["stairs", "bathroom", "ladder"]; // and in three more, once you've been lent a lamp
export function markIn(life, id) {
  if (id === "plants" && unhurried(life) && !life.deep && !life.marks.includes("plants-pear")) return "plants-pear";
  const again = `${id}-2`;
  if (life.late && DARK.includes(id) && !life.marks.includes(`${id}-late`)) return `${id}-late`;
  if (life.home && life.home < OFF && LATER[id] && life.asked >= LATER[id] && !life.marks.includes(again)) return again;
  return MARKS[id] && life.asked >= MARKS[id] && !life.marks.includes(id) ? id : "";
}
export const scrawledIn = (life, id) => Boolean((MARKS[id] && life.asked >= MARKS[id]) || (life.late && DARK.includes(id)) || (id === "plants" && unhurried(life) && !life.deep)); // whether there's any, read or not
export function readMark(life, id) { gain(life.marks, id); return id; }

// Breakfast, which somebody leaves on the hall floor once you've been under it.
export const BREAKFAST = 4;
export function eat(life) { const { day } = life; if (!day.plate || day.at !== DOOR) return 0; day.plate = false; day.light += BREAKFAST; return BREAKFAST; }

// ---------- Nights ----------
// SPOILERS. The lamp that's still on its hook can be had once its owner's said so in her book,
// and with it there's a night after every evening but one. `late` is how far that's been
// taken: 1 you've the lamp, 2 the hatch is off its bolt, 3 you've been up there, 4 and so has
// somebody else.
export const canBorrow = (life) => life.under > 2 && !has(life, "lamp");
export function borrowLamp(life) { if (!canBorrow(life)) return false; gain(life.things, "lamp"); life.late = Math.max(life.late, 1); return true; }
export const canStayUp = (life) => has(life, "lamp") && life.time === "night" && life.home !== OFF && Boolean(life.day);
export function stayUp(life) { if (!canStayUp(life)) return null; life.time = "late"; life.night = newNight(life.left, life.right, life.made); life.night.out = life.late > 1 && sitsOut(life.night); return life.night; }
// What's made out of the one who goes round is kept, once there's a pencil to keep it with:
// which of the seven bells, and then, from 7 on, which of their windows.
export function noteCall(life, i) { if (i >= 0 && has(life, "pencil") && !life.calls.includes(i)) life.calls = [...life.calls, i].sort((a, b) => a - b); }
export function drawBolt(life) { if (life.late > 1) return false; life.late = 2; return true; }
// Up on the roof. Says whether there's company, and what there is to read.
export function goUp(life, company) {
  const first = life.late < (company ? 4 : 3);
  life.late = Math.max(life.late, company ? 4 : 3);
  gain(life.papers, company ? "roof-letter" : "roof");
  if (company) gain(life.things, "passkey");
  return first;
}

// Heavy things, and the dumb waiter.
const HEAVY = { workshop: "accumulator", boxroom: "trunk", plants: "pear" };
export const shifted = (life, id) => Boolean(HEAVY[id]) && (life.sent.includes(HEAVY[id]) || life.day?.carry === HEAVY[id] || (id === "plants" && life.deep > 0)); // it isn't where it was
export const heavyIn = (life) => { const { day } = life; const item = HEAVY[day.rooms[day.at].id]; return item && !day.carry && !shifted(life, day.rooms[day.at].id) && (item !== "pear" || unhurried(life)) ? item : ""; };
export function lift(life) { const item = heavyIn(life); if (item) life.day.carry = item; return item; }
export function putDown(life) { const item = life.day.carry; life.day.carry = ""; return item; }
// Sends down what you're carrying. Says how far it went: -1 is all the way.
export function send(life) {
  const far = shaftFrom(life.day);
  if (far === null || !life.day.carry || life.day.carry === "pear") return null;
  if (far === -1) {
    const item = life.day.carry;
    life.day.carry = "";
    gain(life.sent, item);
    if (item === "accumulator") gain(life.things, "board");
  }
  return far;
}
// ---------- The long threads ----------
// SPOILERS. `deep` is how far they've been taken, and threads.js says to what. They're there
// for somebody who's been met on the roof, once there's an evening of yours over there to see.
export const unhurried = (life) => life.late > 3 && life.home > 0 && life.home !== OFF;
export function leavePear(life) { if (life.day?.carry !== "pear" || life.deep) return false; life.day.carry = ""; life.deep = LEFT; return true; }
export function openTin(life) { if (life.deep !== GROWN || life.day.at !== TIN) return false; life.deep = OPENED; gain(life.papers, "tin"); return true; }
// The evening just gone, as far as the long threads go: how many running it's been on, and
// what the third house had that evening, once it's been seen.
export const running = (life) => (life.deep >= OPENED && life.log.length ? runOf(life.log, life.wish, life.log.at(-1).number) : 0);
export const furthest = (life) => (life.deep === SEEN && life.home !== OFF && life.log.length ? hersOn(life.log, life.log.at(-1).number) : null);
const PEAR = 2; // rooms of light
export const canPick = (life) => life.deep >= OPENED && life.day.at === TIN && life.picked !== life.number;
export function pick(life) { if (!canPick(life)) return 0; life.picked = life.number; life.day.light += PEAR; return PEAR; }
// What she has to say in the morning about the evening before, if anything.
function heard(life) {
  if (life.deep < OPENED || !life.last) return "";
  if (life.deep === SEEN) return life.papers.includes("all-three") ? "" : "three";
  const run = runOf(life.log, life.wish, life.number);
  if (run) return run === 1 ? "first" : "again";
  if (runOf(life.log, life.wish, life.number - 1)) return "off";
  return isAnother(life.log, life.wish, life.last.lit) ? "other" : "";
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
  return { seed: whole(raw.seed, 0, 2 ** 32, 1), number: whole(raw.number, 1, 1e6, 1), at: raw.at, light: whole(raw.light, 0, 99, 0), keys: whole(raw.keys, 0, 99, 0), fuses: whole(raw.fuses, 0, 99, 0), walls: whole(raw.walls, 0, 9, 0), redraws: whole(raw.redraws, 0, 9, 0), calls: whole(raw.calls, 0, 9, 0), unlocked: whole(raw.unlocked, 0, TALL, 1), climb: raw.climb === true, top: raw.top === true, clock, carry: Object.values(HEAVY).includes(raw.carry) ? raw.carry : "", rooms, offers, came: list(raw.came, cellOk), went: trail(raw.went, [raw.at]), rung: whole(raw.rung, 0, 9, 0), swung: list(raw.swung).filter((id) => ROOM[id]), plate: raw.plate === true };
}
// The rooms of a house that's only walked about in, or null.
function readRooms(raw) {
  if (!raw || typeof raw !== "object") return null;
  const rooms = {};
  for (const [cell, r] of Object.entries(raw)) { if (!cellOk(Number(cell)) || !ROOM[r?.id] || typeof r.doors !== "string") return null; rooms[cell] = { id: r.id, doors: tidied(r.doors), lit: r.lit === true, right: r.right === true }; }
  return rooms[DOOR] ? rooms : null;
}
function readNight(raw) {
  const rooms = readRooms(raw?.rooms);
  if (!rooms || !cellOk(raw.at) || !rooms[raw.at]) return null;
  return { at: raw.at, beat: whole(raw.beat, 0, LONG, 0), down: raw.down === true && raw.at === DOOR, out: raw.out === true, kept: (Array.isArray(raw.kept) ? raw.kept : []).filter((i) => Number.isInteger(i) && i >= 0 && i < CALLS.length), went: list(raw.went, cellOk).filter((cell) => rooms[cell]), rooms };
}
function readWish(raw) {
  const lit = list(raw?.lit, cellOk).filter((cell) => cell !== DOOR);
  return lit.length ? { number: whole(raw.number, 0, 1e6, 0), lit, last: ROOM[raw.last] ? raw.last : "hall", upto: whole(raw.upto, -2, 1e6, 0) } : null;
}
// Cells in order, which may well come round again.
const trail = (v, other = []) => (Array.isArray(v) ? v.filter(cellOk).slice(0, WENT) : other);
// The record, less any of it that can't be read.
function readLog(raw) {
  const days = (Array.isArray(raw) ? raw : []).filter((d) => d && typeof d === "object" && Number.isInteger(d.number) && d.number > 0);
  return days.slice(-LOGGED).map((d) => ({ number: d.number, clock: Number.isFinite(d.clock) ? Math.min(1, Math.max(0, d.clock)) : 0, lit: list(d.lit, cellOk), went: trail(d.went), house: Object.fromEntries(Object.entries(d.house && typeof d.house === "object" ? d.house : {}).filter(([cell, id]) => cellOk(Number(cell)) && ROOM[id])) }));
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
  life.home = whole(raw.home, 0, MET, 0);
  life.thrown = (Array.isArray(raw.thrown) ? raw.thrown : []).filter((t) => t && Number.isInteger(t.number) && Number.isFinite(t.clock)).map(({ number, clock }) => ({ number, clock })).slice(-20);
  life.clocks = life.clocks.filter((id) => ROOM[id]);
  life.plates = list(raw.plates).filter((id) => ROOM[id]);
  life.under = whole(raw.under, 0, 3, 0);
  life.log = readLog(raw.log);
  life.late = whole(raw.late, 0, 4, 0);
  life.calls = (Array.isArray(raw.calls) ? [...new Set(raw.calls)] : []).filter((i) => Number.isInteger(i) && i >= 0 && i < CALLS.length * 2).sort((a, b) => a - b);
  life.left = readRooms(raw.left);
  for (const [cell, r] of Object.entries(raw.made && typeof raw.made === "object" ? raw.made : {})) if (cellOk(Number(cell)) && ROOM[r?.id] && typeof r.doors === "string") life.made[cell] = { id: r.id, doors: tidied(r.doors) };
  life.deep = whole(raw.deep, 0, SEEN, 0);
  life.wish = readWish(raw.wish);
  if (life.deep >= GROWN && !life.wish) life.wish = chosen(life.log, life.number);
  life.picked = whole(raw.picked, 0, 1e6, 0);
  life.card = ["first", "again", "off", "other", "three"].includes(raw.card?.word) ? { word: raw.card.word } : raw.card?.lamp === true ? { lamp: true } : raw.card?.all === true ? { all: true } : CALLS.includes(raw.card?.to) ? { to: raw.card.to } : CALLS.includes(raw.card?.missed) ? { missed: raw.card.missed } : null;
  life.ring = typeof raw.ring === "string" ? raw.ring : "";
  life.backwards = raw.backwards === true;
  life.last = raw.last && typeof raw.last === "object" ? { lit: list(raw.last.lit, cellOk), shown: list(raw.last.shown, cellOk), answered: raw.last.answered === true } : null;
  life.day = readDay(raw.day);
  life.night = raw.time === "late" ? readNight(raw.night) : null;
  // A night that can't be read is an evening that hasn't been gone on with.
  const time = raw.time === "late" && !life.night ? "night" : raw.time;
  life.time = ["day", "night", "late"].includes(time) && life.day ? time : "before";
  // A day that can't be read is a night's sleep lost, and nothing else.
  return life;
}
