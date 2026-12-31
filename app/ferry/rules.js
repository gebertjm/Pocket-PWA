// The rules of Last Ferry (docs/ferry/). No screen, no clock and no chance in here: a
// night is a landing, what the boat is fitted with, a number and the moves made in it, and
// the same four always give the same night.
import { FITTINGS } from "./fittings.js";
import { LANDINGS } from "./landings.js";

export const COLS = 5;
export const SEATS = 15;
export const DROPS = 4; // as many as sink the boat
export const CROSSINGS = 3;
export const CHANCE = [12, 8, 5]; // a wave while you wait: 1 in 12, then 1 in 8, then 1 in 5

// In the order the crowd is dealt from, so this order can't change. `size` is what an
// outline gives away: 0 small, 1 middling, 2 big. The sleeper's weight is even, one in each
// seat, so the boat only leans by whole steps and water only comes in whole drops.
export const KINDS = {
  clerk: { size: 1, weight: 2, fare: 2, many: 5 },
  twin: { size: 0, weight: 1, fare: 1, many: 4 },
  goose: { size: 0, weight: 1, fare: 3, many: 3 },
  fiddler: { size: 1, weight: 2, fare: 0, many: 3 },
  sleeper: { size: 2, weight: 2, fare: 5, many: 2, wide: true },
  smuggler: { size: 1, weight: 2, fare: 6, many: 2 },
  inspector: { size: 1, weight: 2, fare: 2, many: 2 },
  gambler: { size: 1, weight: 2, fare: 0, many: 5 },
  smith: { size: 2, weight: 4, fare: 5, many: 3 },
  goat: { size: 0, weight: 1, fare: 4, many: 5 },
  // Each of these boards at one landing only (landings.js).
  baker: { size: 1, weight: 2, fare: 7, many: 0 },
  pilot: { size: 1, weight: 2, fare: 2, many: 0 },
  hermit: { size: 1, weight: 2, fare: 0, many: 0 },
  reporter: { size: 1, weight: 2, fare: 0, many: 0 },
  child: { size: 0, weight: 1, fare: 5, many: 0 },
  fisher: { size: 1, weight: 2, fare: 2, many: 0 },
  balloonist: { size: 2, weight: -2, fare: 2, many: 0 },
  cat: { size: 0, weight: 1, fare: 4, many: 0 },
  // Each of these boards for one fitting only (fittings.js).
  swimmer: { size: 1, weight: 2, fare: 1, many: 0 },
  snowman: { size: 2, weight: 3, fare: 9, many: 0 },
  duchess: { size: 1, weight: 2, fare: 1, many: 0 },
  poodle: { size: 0, weight: 1, fare: 2, many: 0 },
  elephant: { size: 2, weight: 6, fare: 18, many: 0, wide: true },
  mouse: { size: 0, weight: 0, fare: 3, many: 0 },
  plumber: { size: 1, weight: 2, fare: 3, many: 0 },
  bride: { size: 2, weight: 2, fare: 14, many: 0 },
  judge: { size: 2, weight: 3, fare: 12, many: 0 },
  reveller: { size: 1, weight: 2, fare: 0, many: 0 },
  pirate: { size: 2, weight: 3, fare: 0, many: 0 },
  acrobat: { size: 0, weight: 1, fare: 8, many: 0 },
  granny: { size: 0, weight: 1, fare: 2, many: 0 },
  cook: { size: 2, weight: 3, fare: 0, many: 0 },
  farmer: { size: 2, weight: 3, fare: 0, many: 0 },
  fox: { size: 0, weight: 1, fare: 8, many: 0 },
};
export const STEADY = 2; // how much further a boat can lean with a pilot aboard

export const random = (seed) => {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

// ---------- Seats ----------
// A set of seats is a number with a bit for each. Beside is left, right, in front or behind.
const NEAR = Array.from({ length: SEATS }, (_, s) => (s % COLS ? 1 << (s - 1) : 0) | (s % COLS < COLS - 1 ? 1 << (s + 1) : 0) | (s >= COLS ? 1 << (s - COLS) : 0) | (s < SEATS - COLS ? 1 << (s + COLS) : 0));
const off = (seat) => (seat % COLS) - 2; // from the middle: -2 to 2
export function seatsOf(set) {
  const out = [];
  for (let s = 0; s < SEATS; s++) if (set & (1 << s)) out.push(s);
  return out;
}
export function beside(set) {
  let near = 0;
  for (let s = 0; s < SEATS; s++) if (set & (1 << s)) near |= NEAR[s];
  return near & ~set;
}

// ---------- The boat ----------
// Never changed, only replaced. `who` is everybody aboard, in the order they sat; a lean to
// the left is below 0; `drops` is what let each drop of water in. `from` is the landing it
// sails from and `fit` what it's fitted with, if anything. Seats a boat doesn't have are
// taken from the start.
export const EMPTY = Object.freeze({ taken: 0, who: Object.freeze([]), load: 0, lean: 0, drops: Object.freeze([]), from: "home", fit: "" });
const setOf = (seats = []) => seats.reduce((set, s) => set | (1 << s), 0);
export const gone = (from, fit = "") => setOf(LANDINGS[from].gone) | setOf(FITTINGS[fit]?.gone);
export const cabin = (fit) => setOf(FITTINGS[fit]?.cabin);
export const table = (fit) => setOf(FITTINGS[fit]?.table);
export const pen = (fit) => setOf(FITTINGS[fit]?.pen);
// Everything beside a set of seats on this boat. At a long table everybody is beside everybody.
export const near = (boat, set) => (beside(set) | (set & table(boat.fit) ? table(boat.fit) & ~gone(boat.from, boat.fit) : 0)) & ~set;
export const EARLY = 8; // as many as a judge will share a boat with
export function emptyBoat(from, fit = "") {
  const { pull = 0, leak = 0 } = LANDINGS[from];
  return { ...EMPTY, taken: gone(from, fit), lean: pull, drops: Array(leak).fill("leak"), from, fit };
}
export const aboard = (boat, kind) => boat.who.reduce((set, p) => (p.kind === kind ? set | p.at : set), 0);
// How far it can lean and stay dry.
export const limit = (boat) => 6 + (LANDINGS[boat.from].bears ?? 0) + (FITTINGS[boat.fit]?.bears ?? 0) - Math.floor(Math.max(0, boat.load) / 4) + STEADY * boat.who.filter((p) => p.kind === "pilot").length;
export const isLost = (boat) => boat.drops.length >= DROPS;
export const waveBrings = (boat) => (LANDINGS[boat.from].flat || FITTINGS[boat.fit]?.flat ? 1 : 1 + Math.floor(Math.abs(boat.lean) / 3));
// A wave is 1 in this many, if you wait now: 1 when it's sure to come, and Infinity when it can't.
export function oneIn({ crossing, boat }) {
  const { every, still, wind, often } = LANDINGS[boat.from];
  const waits = boat.who.length; // this one counted
  if (still) return Infinity;
  if (every) return waits % every[crossing] ? Infinity : 1;
  if (wind) return Math.max(2, wind[crossing] - waits);
  return (often ?? CHANCE)[crossing];
}
export const withWave = (boat) => ({ ...boat, drops: [...boat.drops, ...Array(waveBrings(boat)).fill("wave")] });

// What each of them pays, sitting as they are now.
export function pays(boat) {
  const twins = aboard(boat, "twin");
  const inspectors = aboard(boat, "inspector");
  const beside = (at) => near(boat, at);
  const calm = beside(inspectors) | pen(boat.fit);
  const gamblers = boat.who.filter((p) => p.kind === "gambler").length;
  const loud = beside(boat.who.reduce((set, p) => (p.kind === "goose" && !(p.at & calm) ? set | p.at : set), 0));
  const warm = beside(setOf(FITTINGS[boat.fit]?.gone));
  const animals = aboard(boat, "goat") | aboard(boat, "goose");
  const kinds = new Set(boat.who.map((p) => p.kind)).size;
  return boat.who.map(({ kind, at, tilt }, i) => {
    if (at & loud || (at & animals && at & pen(boat.fit))) return 0; // the pen is free
    if (kind === "twin") return beside(at) & twins ? 4 : KINDS.twin.fare;
    if (kind === "fiddler") { const near = beside(at); return boat.who.filter((p) => p.at & near).length; }
    if (kind === "smuggler") return inspectors ? 0 : KINDS.smuggler.fare;
    if (kind === "gambler") return gamblers;
    if (kind === "baker") return Math.max(0, KINDS.baker.fare - (boat.who.length - 1 - i));
    if (kind === "hermit") return 2 * seatsOf(beside(at) & ~boat.taken).length;
    if (kind === "reporter") return kinds;
    if (kind === "child") return Math.abs(off(seatsOf(at)[0])) === 2 ? KINDS.child.fare : 0;
    if (kind === "fisher") return KINDS.fisher.fare + 2 * boat.drops.length;
    if (kind === "swimmer") return at & warm ? 8 : KINDS.swimmer.fare;
    if (kind === "snowman") { const near = beside(at); return at & warm ? 0 : Math.max(0, KINDS.snowman.fare - 2 * boat.who.filter((p) => p.at & near).length); }
    if (kind === "duchess") return at & cabin(boat.fit) ? 10 : KINDS.duchess.fare;
    if (kind === "poodle") return beside(at) & aboard(boat, "duchess") ? 6 : KINDS.poodle.fare;
    if (kind === "elephant") return beside(at) & aboard(boat, "mouse") ? 0 : KINDS.elephant.fare;
    if (kind === "bride") return boat.drops.length ? 0 : KINDS.bride.fare;
    if (kind === "judge") return boat.who.length > EARLY ? 0 : KINDS.judge.fare;
    if (kind === "reveller") return i;
    if (kind === "pirate") return 2 * tilt;
    if (kind === "acrobat") return tilt ? 2 : KINDS.acrobat.fare;
    if (kind === "granny") return at & table(boat.fit) && !(table(boat.fit) & ~boat.taken) ? 12 : KINDS.granny.fare;
    if (kind === "cook") { const by = beside(at); return 2 * new Set(boat.who.filter((p) => p.at & by).map((p) => p.kind)).size; }
    if (kind === "farmer") return 2 * seatsOf(animals).length;
    if (kind === "fox") return animals & ~pen(boat.fit) ? 0 : KINDS.fox.fare;
    return KINDS[kind].fare;
  });
}
export const extra = (boat) => Math.max(0, boat.who.length - 7) * 3; // for a fuller boat
export const pot = (boat) => pays(boat).reduce((sum, x) => sum + x, 0) + extra(boat);

// Where somebody could sit. A cat has only one place in mind: beside as many people as it
// can be, and of those the nearest to the front and then the left.
export function places(boat, kind) {
  if (kind === "cat") {
    const people = boat.taken & ~gone(boat.from, boat.fit);
    const company = (at) => seatsOf(near(boat, at) & people).length;
    const free = places(boat, "clerk");
    return free.length ? [free.reduce((a, b) => (company(b) > company(a) ? b : a))] : [];
  }
  const out = [];
  for (let s = 0; s < SEATS; s++) {
    if (KINDS[kind].wide && s % COLS === COLS - 1) continue;
    const at = (KINDS[kind].wide ? 3 : 1) << s;
    if (!(boat.taken & at)) out.push(at);
  }
  return out;
}

// Somebody sits down. Each step the boat leans past what it can bear lets in a drop. A second
// goat fights the first, unless it's put beside an inspector, or either is in the pen. A plumber pumps a drop out first.
export const pumped = (boat, kind) => (kind === "plumber" && boat.drops.length ? 1 : 0);
// These two pay by how the boat leans once they have sat down, and not by what it does later.
const HEELED = ["pirate", "acrobat"];
export function seat(boat, kind, at) {
  const { weight } = KINDS[kind];
  const seats = seatsOf(at);
  const load = boat.load + weight;
  const lean = boat.lean + (weight * seats.reduce((sum, s) => sum + off(s), 0)) / seats.length;
  const next = { ...boat, taken: boat.taken | at, who: [...boat.who, HEELED.includes(kind) ? { kind, at, tilt: Math.abs(lean) } : { kind, at }], load, lean, drops: pumped(boat, kind) ? boat.drops.slice(0, -1) : boat.drops };
  const dips = Math.max(0, Math.abs(lean) - limit(next));
  const fights = kind === "goat" && aboard(boat, "goat") & ~pen(boat.fit) && !(at & (near(boat, aboard(boat, "inspector")) | pen(boat.fit))) ? 3 : 0;
  if (dips || fights) next.drops = [...next.drops, ...Array(dips).fill("lean"), ...Array(fights).fill("goats")];
  return next;
}
// What let water in between one boat and the same one a move later.
export const letIn = (was, now) => now.drops.slice(was.drops.length - (now.who.length > was.who.length ? pumped(was, now.who.at(-1).kind) : 0));

// ---------- A night, move by move ----------
// Each move is one character, and a night is saved as the string of them.
export const WAIT = ".";
export const CAST = "!";
export const ON = "|"; // to the next crossing, and at the end to how it went
const ONE = "abcdefghijklmno";
const TWO = "ABCDEFGHIJKLMNO"; // by the seat on the left
export const moveTo = (at) => (at & (at - 1) ? TWO : ONE)[31 - Math.clz32(at & -at)];
export const seatIn = (m) => (m.length !== 1 ? 0 : ONE.includes(m) ? 1 << ONE.indexOf(m) : TWO.includes(m) ? 3 << TWO.indexOf(m) : 0);

// `stage` is what comes next: "seat" for whoever is first in the queue, "choose" to wait or
// cast off, "ashore" when a boat has landed or been lost, and "over". `at` counts who has
// left the quay. `landed` is each crossing so far, { how, pay, aboard }, with null for the
// pay of a lost boat. `wave` is what the last wait brought.
export function crowd(from, fit = "") {
  const all = Object.fromEntries(Object.entries(KINDS).map(([kind, { many }]) => [kind, LANDINGS[from].crowd?.[kind] ?? many]));
  if (fit) {
    Object.assign(all, FITTINGS[fit].brings);
    let room = Object.values(FITTINGS[fit].brings).reduce((a, b) => a + b, 0);
    for (const kind of FITTINGS[fit].for) { const go = Math.min(room, all[kind]); all[kind] -= go; room -= go; }
  }
  return Object.fromEntries(Object.entries(all).filter(([, many]) => many));
}
export function night(seed, from = "home", fit = "") {
  const deal = random(seed);
  const queue = Object.entries(crowd(from, fit)).flatMap(([kind, many]) => Array(many).fill(kind));
  for (let i = queue.length - 1; i > 0; i--) {
    const j = Math.floor(deal() * (i + 1));
    [queue[i], queue[j]] = [queue[j], queue[i]];
  }
  const sea = random(seed ^ 0x77777);
  const rolls = Array.from({ length: CROSSINGS }, () => Array.from({ length: SEATS + 1 }, sea));
  return { seed, from, fit, queue, rolls, at: 0, crossing: 0, boat: emptyBoat(from, fit), stage: "seat", wave: 0, landed: [], moves: "" };
}

const land = (g, how) => ({ ...g, stage: "ashore", landed: [...g.landed, { how, pay: isLost(g.boat) ? null : pot(g.boat), aboard: g.boat.who.length }] });

// The night after a move, or null if it can't be made now.
export function move(g, m) {
  const next = { ...g, wave: 0, moves: g.moves + m };
  if (g.stage === "choose" && m === CAST) return land(next, "cast");
  if (g.stage === "choose" && m === WAIT) {
    if (g.rolls[g.crossing][g.boat.who.length] < 1 / oneIn(g)) {
      next.wave = waveBrings(g.boat);
      next.boat = withWave(g.boat);
    }
    if (isLost(next.boat)) return land(next, "wave");
    return places(next.boat, g.queue[g.at]).length ? { ...next, stage: "seat" } : land(next, "no room");
  }
  if (g.stage === "seat" && seatIn(m) && places(g.boat, g.queue[g.at]).includes(seatIn(m))) {
    next.boat = seat(g.boat, g.queue[g.at], seatIn(m));
    next.at = g.at + 1;
    if (isLost(next.boat)) return land(next, next.boat.drops.at(-1));
    return next.at < g.queue.length ? { ...next, stage: "choose" } : land(next, "last");
  }
  if (g.stage === "ashore" && m === ON) return g.landed.length === CROSSINGS || g.at >= g.queue.length ? { ...next, stage: "over" } : { ...next, crossing: g.crossing + 1, boat: emptyBoat(g.from, g.fit), stage: "seat" };
  return null;
}

// As far as the moves make sense.
export function replay(seed, moves, from = "home", fit = "") {
  let g = night(seed, from, fit);
  for (const m of moves) {
    const next = move(g, m);
    if (!next) break;
    g = next;
  }
  return g;
}
export const ashore = (g) => g.landed.reduce((sum, { pay }) => sum + pay, 0);
