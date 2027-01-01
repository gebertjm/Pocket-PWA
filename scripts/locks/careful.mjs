// A pretend careful player, whose average on a lock is its fair number (app/locks/fair.js). They
// know which parts are inside, as the lid says. They think of one lock that would explain all
// they've seen so far, and try an order that would open that one. The rules are written again
// here, for speed and as a check on app/locks/rules.js.
import { KINDS } from "../../app/locks/rules.js";

export const rng = (seed) => { let s = seed | 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const STUCK = 1 << 10;
export const OPEN = 1 << 11;
export const SHUT = 1 << 12;

// A lock as sets of bits: for each pin what it knocks, what it waits for and what it holds after.
export function bits({ pins, parts }) {
  const lock = { pins, parts, all: (1 << pins) - 1, rod: new Uint8Array(pins), stop: new Uint8Array(pins), lie: new Uint8Array(pins), spring: 0 };
  for (const [kind, a, b] of parts) if (kind === "spring") lock.spring |= 1 << a; else lock[kind === "false" ? "lie" : kind][a] |= 1 << b;
  return lock;
}
// 0 when the pin goes up and the try goes on, or how it ended. For a fall, the pins that fell.
export function press(lock, up, last, loose, p) {
  if (lock.stop[p] & ~up) return STUCK;
  const fell = (lock.rod[p] & up) | (last < 0 ? 0 : up & ~(1 << last) & lock.spring);
  if (fell) return fell;
  if ((up | (1 << p)) !== lock.all) return 0;
  return loose || lock.lie[p] & ~up ? SHUT : OPEN;
}
export function opens(lock) {
  const out = [];
  const go = (so, up, last) => {
    for (let p = 0; p < lock.pins; p++) {
      if (up & (1 << p) || lock.lie[p] & ~up) continue;
      const end = press(lock, up, last, false, p);
      if (end === OPEN) out.push([...so, p]);
      else if (!end) go([...so, p], up | (1 << p), p);
    }
  };
  go([], 0, -1);
  return out;
}

// Every lock that the lid could be telling of: this many pins and these kinds of part, that opens.
const known = new Map();
export function couldBe(pins, kinds) {
  const key = `${pins} ${kinds}`;
  if (!known.has(key)) {
    let all = [[]];
    const to = Array.from({ length: pins }, (_, p) => p);
    for (const kind of KINDS.filter((k) => kinds.includes(k))) {
      const each = kind === "spring" ? to.map((a) => [kind, a]) : to.flatMap((a) => to.filter((b) => b !== a).map((b) => [kind, a, b]));
      all = all.flatMap((parts) => each.map((part) => [...parts, part]));
    }
    known.set(key, all.map((parts) => bits({ pins, parts })).filter((lock) => opens(lock).length));
  }
  return known.get(key);
}

// One go at a lock: how many tries it took.
export function crack(plain, r) {
  const lock = bits(plain);
  let left = couldBe(plain.pins, plain.parts.map(([kind]) => kind));
  for (let tries = 1; tries < 60; tries++) {
    const think = opens(left[Math.floor(r() * left.length)]);
    const plan = think[Math.floor(r() * think.length)];
    let [up, last, loose] = [0, -1, false];
    for (const p of plan) {
      const end = press(lock, up, last, loose, p);
      const before = plan.slice(0, plan.indexOf(p));
      left = left.filter((other) => press(other, up, last, before.some((q, i) => other.lie[q] & ~before.slice(0, i).reduce((s, x) => s | (1 << x), 0)), p) === end);
      if (end === OPEN) return tries;
      if (end) break;
      if (lock.lie[p] & ~up) loose = true;
      up |= 1 << p;
      last = p;
    }
  }
  throw new Error("still shut after 60 tries");
}
