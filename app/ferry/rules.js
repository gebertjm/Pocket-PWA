// The rules of Last Ferry (docs/ferry/). No screen, no clock and no chance in here: a
// night is a number and the moves made in it, and the same two always give the same night.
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
};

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
// the left is below 0; `drops` is what let each drop of water in.
export const EMPTY = Object.freeze({ taken: 0, who: Object.freeze([]), load: 0, lean: 0, drops: Object.freeze([]) });
export const aboard = (boat, kind) => boat.who.reduce((set, p) => (p.kind === kind ? set | p.at : set), 0);
export const limit = (boat) => 6 - Math.floor(boat.load / 4); // how far it can lean and stay dry
export const isLost = (boat) => boat.drops.length >= DROPS;
export const waveBrings = (boat) => 1 + Math.floor(Math.abs(boat.lean) / 3);
export const withWave = (boat) => ({ ...boat, drops: [...boat.drops, ...Array(waveBrings(boat)).fill("wave")] });

// What each of them pays, sitting as they are now.
export function pays(boat) {
  const twins = aboard(boat, "twin");
  const inspectors = aboard(boat, "inspector");
  const calm = beside(inspectors);
  const gamblers = boat.who.filter((p) => p.kind === "gambler").length;
  const loud = beside(boat.who.reduce((set, p) => (p.kind === "goose" && !(p.at & calm) ? set | p.at : set), 0));
  return boat.who.map(({ kind, at }) => {
    if (at & loud) return 0;
    if (kind === "twin") return beside(at) & twins ? 4 : KINDS.twin.fare;
    if (kind === "fiddler") { const near = beside(at); return boat.who.filter((p) => p.at & near).length; }
    if (kind === "smuggler") return inspectors ? 0 : KINDS.smuggler.fare;
    if (kind === "gambler") return gamblers;
    return KINDS[kind].fare;
  });
}
export const extra = (boat) => Math.max(0, boat.who.length - 7) * 3; // for a fuller boat
export const pot = (boat) => pays(boat).reduce((sum, x) => sum + x, 0) + extra(boat);

// Where somebody could sit.
export function places(boat, kind) {
  const out = [];
  for (let s = 0; s < SEATS; s++) {
    if (KINDS[kind].wide && s % COLS === COLS - 1) continue;
    const at = (KINDS[kind].wide ? 3 : 1) << s;
    if (!(boat.taken & at)) out.push(at);
  }
  return out;
}

// Somebody sits down. Each step the boat leans past what it can bear lets in a drop. A second
// goat fights the first, unless it's put beside an inspector.
export function seat(boat, kind, at) {
  const { weight } = KINDS[kind];
  const seats = seatsOf(at);
  const load = boat.load + weight;
  const lean = boat.lean + (weight * seats.reduce((sum, s) => sum + off(s), 0)) / seats.length;
  const next = { taken: boat.taken | at, who: [...boat.who, { kind, at }], load, lean, drops: boat.drops };
  const dips = Math.max(0, Math.abs(lean) - limit(next));
  const fights = kind === "goat" && aboard(boat, "goat") && !(at & beside(aboard(boat, "inspector"))) ? 3 : 0;
  if (dips || fights) next.drops = [...boat.drops, ...Array(dips).fill("lean"), ...Array(fights).fill("goats")];
  return next;
}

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
export function night(seed) {
  const deal = random(seed);
  const queue = Object.entries(KINDS).flatMap(([kind, { many }]) => Array(many).fill(kind));
  for (let i = queue.length - 1; i > 0; i--) {
    const j = Math.floor(deal() * (i + 1));
    [queue[i], queue[j]] = [queue[j], queue[i]];
  }
  const sea = random(seed ^ 0x77777);
  const rolls = Array.from({ length: CROSSINGS }, () => Array.from({ length: SEATS + 1 }, sea));
  return { seed, queue, rolls, at: 0, crossing: 0, boat: EMPTY, stage: "seat", wave: 0, landed: [], moves: "" };
}

const land = (g, how) => ({ ...g, stage: "ashore", landed: [...g.landed, { how, pay: isLost(g.boat) ? null : pot(g.boat), aboard: g.boat.who.length }] });

// The night after a move, or null if it can't be made now.
export function move(g, m) {
  const next = { ...g, wave: 0, moves: g.moves + m };
  if (g.stage === "choose" && m === CAST) return land(next, "cast");
  if (g.stage === "choose" && m === WAIT) {
    if (g.rolls[g.crossing][g.boat.who.length] < 1 / CHANCE[g.crossing]) {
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
  if (g.stage === "ashore" && m === ON) return g.landed.length === CROSSINGS || g.at >= g.queue.length ? { ...next, stage: "over" } : { ...next, crossing: g.crossing + 1, boat: EMPTY, stage: "seat" };
  return null;
}

// As far as the moves make sense.
export function replay(seed, moves) {
  let g = night(seed);
  for (const m of moves) {
    const next = move(g, m);
    if (!next) break;
    g = next;
  }
  return g;
}
export const ashore = (g) => g.landed.reduce((sum, { pay }) => sum + pay, 0);
