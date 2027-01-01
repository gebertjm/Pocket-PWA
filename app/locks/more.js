// Locks that nobody built: the six to learn on, the lock of the day, and as many more as anybody
// likes. They're numbers (rules.js), so that reading this file gives nothing away.
import { KINDS, LOCKS, SIZES, isGood, lockOf, run } from "./rules.js";
import { fairOf } from "./fair.js";

export const LEARN = [2860, 10088, 2007, 58312, 41630, 30762];
// The part each of the first three is there to show.
export const SHOWS = ["rod", "spring", "false"];

// Not opened by going along the pins, either way: nobody should get in without trying.
function gives(lock) {
  const along = Array.from({ length: lock.pins }, (_, p) => p);
  return [along, [...along].reverse()].some((so) => { for (let i = 1; i <= lock.pins; i++) { const { end } = run(lock, so.slice(0, i)); if (end) return end === "open"; } return false; });
}
// A lock with one of each part. `r` gives numbers from 0 to 1.
export function makeLock(pins, r = Math.random, not = () => false) {
  for (;;) {
    const n = Math.floor(r() * LOCKS);
    const lock = lockOf(n);
    if (lock.pins === pins && lock.parts.length === KINDS.length && isGood(n) && fairOf(n) > 2 && !gives(lock) && !not(n)) return n;
  }
}

// The lock everybody has on a date, from its number of days since 1970.
export function dayLock(day) {
  let s = Math.imul(day ^ 0x1f83d9ab, 0x9e3779b1);
  return makeLock(SIZES.at(-1), () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; });
}
