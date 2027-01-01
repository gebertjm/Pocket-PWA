// Locksmiths, the rules (docs/locks/). A lock has four or five pins, and parts that join them:
//   ["rod", a, b]     pressing a knocks b down, if it's up
//   ["stop", a, b]    a won't move until b is up
//   ["spring", a]     a drops at the second press after it
//   ["false", a, b]   a only holds if b was up first, which shows when they're all up
// Pins count from 0 here and from 1 on the screen. A try ends at its first slip, which drops every
// pin. app.js loads this with the saves, so it imports nothing.
export const KINDS = ["rod", "stop", "spring", "false"];

// A try so far, a list of pins. `end` is what the last press did, if it ended the try: "stuck",
// "fell" (and which, in `fell`), "shut" when they're all up and one isn't holding, or "open".
// Null when the pins can't be pressed in that way.
export function run(lock, presses) {
  const up = new Set();
  let out = { end: null, fell: [] };
  let loose = false;
  let last = -1;
  for (const p of presses) {
    if (out.end || up.has(p) || !(Number.isInteger(p) && p >= 0 && p < lock.pins)) return null;
    const mine = (kind) => lock.parts.filter((part) => part[0] === kind && part[1] === p);
    if (mine("stop").some(([, , b]) => !up.has(b))) { out = { end: "stuck", fell: [] }; continue; }
    const fell = new Set(mine("rod").filter(([, , b]) => up.has(b)).map(([, , b]) => b));
    for (const [kind, a] of lock.parts) if (kind === "spring" && up.has(a) && a !== last) fell.add(a);
    if (fell.size) { out = { end: "fell", fell: [...fell].sort() }; continue; }
    if (mine("false").some(([, , b]) => !up.has(b))) loose = true;
    up.add(p);
    last = p;
    if (up.size === lock.pins) out = { end: loose ? "shut" : "open", fell: [] };
  }
  return { ...out, up: [...up] };
}

// Every order that opens a lock.
export function keys(lock) {
  const all = [];
  const go = (so) => {
    for (let p = 0; p < lock.pins; p++) {
      if (so.includes(p)) continue;
      const { end } = run(lock, [...so, p]);
      if (end === "open") all.push([...so, p]);
      else if (!end) go([...so, p]);
    }
  };
  go([]);
  return all;
}
// Whether any order does.
export function opens(lock, so = []) {
  for (let p = 0; p < lock.pins; p++) {
    if (so.includes(p)) continue;
    const { end } = run(lock, [...so, p]);
    if (end === "open" || (!end && opens(lock, [...so, p]))) return true;
  }
  return false;
}
export const LEAST = 2; // parts in a lock, or there's nothing to work out

// Tries are kept as the numbers on the pins, such as "341".
export const pinsOf = (text) => [...text].map((c) => Number(c) - 1);
export const textOf = (pins) => pins.map((p) => p + 1).join("");
export const tryOf = (lock, text) => (typeof text === "string" && /^[1-9]{1,9}$/.test(text) ? run(lock, pinsOf(text)) : null);

// ---------- A number for every lock ----------
// Codes and saves hold a lock as one number, so what each means can't change. New kinds of lock
// go after these. Each pair of pins is 1 or more, and 0 is a part left out.
const pairs = (pins) => pins * (pins - 1);
const pairAt = (pins, [a, b]) => 1 + a * (pins - 1) + b - (b > a ? 1 : 0);
const pairOf = (pins, i) => { const a = Math.floor((i - 1) / (pins - 1)); const b = (i - 1) % (pins - 1); return [a, b + (b >= a ? 1 : 0)]; };
const ways = (pins) => (pairs(pins) + 1) ** 3 * (pins + 1);
export const SIZES = [4, 5];
export const LOCKS = SIZES.reduce((all, pins) => all + ways(pins), 0);

export function numberOf({ pins, parts }) {
  const at = (kind) => { const part = parts.find(([k]) => k === kind); return !part ? 0 : kind === "spring" ? part[1] + 1 : pairAt(pins, part.slice(1)); };
  const many = pairs(pins) + 1;
  const first = SIZES.slice(0, SIZES.indexOf(pins)).reduce((all, n) => all + ways(n), 0);
  return first + ((at("rod") * many + at("stop")) * (pins + 1) + at("spring")) * many + at("false");
}

// The lock with a number, or null. It may be one that can't be opened.
export function lockOf(n) {
  if (!Number.isInteger(n) || n < 0 || n >= LOCKS) return null;
  let left = n;
  const pins = SIZES.find((size) => { if (left < ways(size)) return true; left -= ways(size); return false; });
  const many = pairs(pins) + 1;
  const take = (of) => { const digit = left % of; left = Math.floor(left / of); return digit; };
  const [lie, spring, stop, rod] = [take(many), take(pins + 1), take(many), take(many)];
  const two = (kind, i) => (i ? [[kind, ...pairOf(pins, i)]] : []);
  return { pins, parts: [...two("rod", rod), ...two("stop", stop), ...(spring ? [["spring", spring - 1]] : []), ...two("false", lie)] };
}
// Whether a number is a lock that's worth handing to anybody.
const known = new Map();
export function isGood(n) {
  if (!known.has(n)) { const lock = lockOf(n); known.set(n, lock !== null && lock.parts.length >= LEAST && opens(lock)); }
  return known.get(n);
}

// ---------- A go at a lock ----------
// The tries as they'd really have gone, up to the first that couldn't have been made.
export const MOST = 200; // tries at one lock
export function cleanTries(lock, tries) {
  const out = [];
  for (const t of Array.isArray(tries) ? tries.slice(0, MOST) : []) {
    const end = tryOf(lock, t)?.end;
    if (!end) break;
    out.push(t);
    if (end === "open") break;
  }
  return out;
}
export const isOpen = (lock, tries) => tries.length > 0 && tryOf(lock, tries.at(-1)).end === "open";
// Giving up has to cost more than going on.
export const GIVEN_UP = 5;
export const score = ({ tries, gave }) => tries.length + (gave ? GIVEN_UP : 0);
