// A lock, or how somebody got on with one, as something to paste into a message:
//   3K7-9XT          a lock
//   3K7-9XT-4F2-Q    that lock again, and then every press of every try at it
// Every code is 97 more than a multiple of 251, so one wrong character, or two the wrong way
// round, is always noticed. So are tries that the lock wouldn't have gone along with.
import { MOST, cleanTries, isGood, isOpen, lockOf, textOf } from "./rules.js";

const LETTERS = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"; // none that look alike
const EACH = 251n;
const MORE = 97n;
const LONG = 6;
// Six letters have room for this many locks. They're spread over all of it, so that two locks
// that are nearly the same don't have codes that are nearly the same.
const ROOM = 4277856;
const SPREAD = 2654435;
const BACK = (() => { let [a, b, x, y] = [SPREAD, ROOM, 1, 0]; while (b) { const q = Math.floor(a / b); [a, b, x, y] = [b, a - q * b, y, x - q * y]; } return ((x % ROOM) + ROOM) % ROOM; })();
const times = (a, b) => Number((BigInt(a) * BigInt(b)) % BigInt(ROOM));

function letters(n, long = 1) {
  let out = "";
  for (let v = n * EACH + MORE; v > 0n || out.length < long; v /= 32n) out = LETTERS[Number(v % 32n)] + out;
  return out;
}
function numberIn(text) {
  const v = [...text].reduce((sum, c) => sum * 32n + BigInt(LETTERS.indexOf(c)), 0n);
  return v >= MORE && v % EACH === MORE ? v / EACH : null;
}
const inThrees = (text) => text.match(/.{1,3}/g).join("-");

// ---------- Locks ----------
const plainLock = (n) => letters(BigInt(times(n, SPREAD)), LONG);
export const toCode = (n) => inThrees(plainLock(n));
function lockIn(text) {
  const spread = numberIn(text);
  if (spread === null || spread >= BigInt(ROOM)) return null;
  const n = times(Number(spread), BACK);
  return isGood(n) ? n : null;
}

// ---------- Tries ----------
// Each way a try can go has a number from 1, shorter ones first, so nothing marks where they end.
const ORDERS = {};
function orders(pins) {
  return (ORDERS[pins] ??= (() => {
    const all = [];
    let now = [[]];
    for (let long = 1; long <= pins; long++) {
      now = now.flatMap((so) => Array.from({ length: pins }, (_, p) => p).filter((p) => !so.includes(p)).map((p) => [...so, p]));
      all.push(...now.map(textOf));
    }
    return all;
  })());
}
export function toReply(n, tries) {
  const all = orders(lockOf(n).pins);
  const many = BigInt(all.length + 1);
  const sum = tries.reduceRight((so, t) => so * many + BigInt(all.indexOf(t) + 1), 0n);
  return inThrees(plainLock(n) + letters(sum));
}
function replyIn(text) {
  const n = lockIn(text.slice(0, LONG));
  const sum = n === null ? null : numberIn(text.slice(LONG));
  if (sum === null) return null;
  const lock = lockOf(n);
  const all = orders(lock.pins);
  const many = BigInt(all.length + 1);
  const tries = [];
  for (let left = sum; left > 0n && tries.length <= MOST; left /= many) tries.push(all[Number(left % many) - 1]);
  const real = cleanTries(lock, tries);
  if (!tries.length || real.length !== tries.length || toReply(n, tries).replace(/-/g, "") !== text) return null;
  return { n, tries, gave: !isOpen(lock, tries) };
}

// Everything in a message: { locks: [number], replies: [{ n, tries, gave }], broken }, where
// `broken` is how many things looked like a code and weren't one.
export function read(message) {
  const text = String(message).slice(0, 20000).toUpperCase().replace(/[\u2010-\u2015\u2212]/g, "-");
  const plain = (s) => s.replace(/[\s-]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
  const found = text.split(/[^0-9A-Z-]+/).map((s) => s.replace(/^-+|-+$/g, "")).filter((s) => /^[0-9A-Z]{3}(-[0-9A-Z]{3})+(-[0-9A-Z]{1,2})?$/.test(s)).map(plain);
  // Or the whole of it is one code, typed in with spaces or with nothing between its threes.
  if (!found.length && /^\s*[0-9A-Z]{3}([\s-]?[0-9A-Z]{3})+([\s-]?[0-9A-Z]{1,2})?\s*$/.test(text)) found.push(plain(text));
  const out = { locks: [], replies: [], broken: 0 };
  for (const code of new Set(found)) {
    const ok = [...code].every((c) => LETTERS.includes(c));
    const lock = ok && code.length === LONG ? lockIn(code) : null;
    const reply = ok && code.length > LONG ? replyIn(code) : null;
    if (lock !== null) out.locks.push(lock);
    else if (reply) out.replies.push(reply);
    else out.broken++;
  }
  return out;
}
