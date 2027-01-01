// Locksmiths on this device: every lock that's been tried, the bench, the shelf and the swaps.
// Included in the backup file. app.js loads this with the app, and rules.js with it, because
// nothing in a save is believed until the lock has gone through it again. The rest of the game
// waits until it's opened.
import { LOCKS, cleanTries, isGood, isOpen, lockOf, pinsOf, run } from "./rules.js";

export const LOCKS_KEY = "pocket-locks-v1";
const PREVIEW_KEY = "pocket-locks-preview-v1"; // the switch in Settings, for this device alone

// `plays` is every lock that has been tried, oldest first, each once: { n, as, tries, now, gave }.
// `n` is the lock (rules.js). `as` is where it came from: "learn" one of the first six, "day"
// the lock of a `day`, "more" a made-up one, or "post" somebody else's. `tries` are as
// they're written, such as "341", `now` is the one under way, and `gave` is whether they gave up.
// `bench` is the lock being built, as a number, whether or not it could ever be opened.
// `shelf` is locks that were built here and opened by whoever built them, oldest first: { n, way }.
// `swaps` is locks sent and received, oldest first: { id, day, mine, theirs, back }. `mine` and
// `theirs` are up to three locks each, and `back` has how each of mine went, { tries, gave }, or null.
export const EMPTY_BENCH = 10985; // five pins and no parts
const empty = () => ({ plays: [], bench: EMPTY_BENCH, shelf: [], swaps: [] });
export const SWAP = 3; // locks each way, at most
const MOST = { plays: 1500, shelf: 200, swaps: 200 }; // so a broken file can't fill the storage
const AS = ["learn", "day", "more", "post"];

const plain = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const list = (v) => (Array.isArray(v) ? v : []);
const isDay = (d) => typeof d === "string" && /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d));
const once = (items, key) => { const seen = new Set(); return items.filter((item) => item && !seen.has(key(item)) && seen.add(key(item))); };

function cleanPlay(raw) {
  if (!plain(raw) || !isGood(raw.n) || !AS.includes(raw.as) || (raw.as === "day" && !isDay(raw.day))) return null;
  const lock = lockOf(raw.n);
  const tries = cleanTries(lock, raw.tries);
  const open = isOpen(lock, tries);
  const gave = raw.gave === true && !open && tries.length > 0;
  const now = typeof raw.now === "string" && /^[1-9]{0,9}$/.test(raw.now) && !open && !gave ? raw.now : "";
  const half = run(lock, pinsOf(now));
  return { n: raw.n, as: raw.as, ...(raw.as === "day" ? { day: raw.day } : {}), tries, now: half && !half.end ? now : "", gave };
}
function cleanKept(raw) {
  if (!plain(raw) || !isGood(raw.n)) return null;
  const lock = lockOf(raw.n);
  return isOpen(lock, cleanTries(lock, [raw.way])) ? { n: raw.n, way: raw.way } : null;
}
function cleanBack(n, raw) {
  const tries = plain(raw) ? cleanTries(lockOf(n), raw.tries) : [];
  return tries.length ? { tries, gave: !isOpen(lockOf(n), tries) } : null;
}
function cleanSwap(raw) {
  if (!plain(raw) || !Number.isInteger(raw.id) || raw.id < 1 || raw.id > 1e9 || !isDay(raw.day)) return null;
  const locks = (v) => once(list(v).filter(isGood).map((n) => ({ n })), ({ n }) => n).map(({ n }) => n).slice(0, SWAP);
  const mine = locks(raw.mine);
  const theirs = locks(raw.theirs).filter((n) => !mine.includes(n));
  if (!mine.length && !theirs.length) return null;
  return { id: raw.id, day: raw.day, mine, theirs, back: mine.map((n) => cleanBack(n, list(raw.back)[list(raw.mine).indexOf(n)])) };
}

export function sanitizeLocks(raw) {
  const input = plain(raw) ? raw : {};
  return {
    plays: once(list(input.plays).slice(-MOST.plays).map(cleanPlay), ({ n }) => n),
    bench: Number.isInteger(input.bench) && input.bench >= 0 && input.bench < LOCKS ? input.bench : EMPTY_BENCH,
    shelf: once(list(input.shelf).slice(-MOST.shelf).map(cleanKept), ({ n }) => n),
    swaps: once(list(input.swaps).slice(-MOST.swaps).map(cleanSwap), ({ id }) => id),
  };
}

export const playOf = (save, n) => save.plays.find((p) => p.n === n);
export const isDone = (play) => Boolean(play) && (play.gave || isOpen(lockOf(play.n), play.tries));

// The save with this go in it. A lock that has been tried before keeps the go it had.
export const begin = (save, n, as, day) => (playOf(save, n) ? save : { ...save, plays: [...save.plays, { n, as, ...(day ? { day } : {}), tries: [], now: "", gave: false }] });
export const withPlay = (save, play) => ({ ...save, plays: save.plays.map((p) => (p.n === play.n ? play : p)) });
export const withSwap = (save, swap) => ({ ...save, swaps: save.swaps.some((s) => s.id === swap.id) ? save.swaps.map((s) => (s.id === swap.id ? swap : s)) : [...save.swaps, swap] });
export const nextId = (save) => Math.max(0, ...save.swaps.map(({ id }) => id)) + 1;

export function loadLocks() {
  try {
    return sanitizeLocks(JSON.parse(localStorage.getItem(LOCKS_KEY)));
  } catch {
    return empty();
  }
}

// False if the browser wouldn't keep it.
export function saveLocks(next) {
  try {
    localStorage.setItem(LOCKS_KEY, JSON.stringify(sanitizeLocks(next)));
    return true;
  } catch {
    return false;
  }
}

export function clearLocks() {
  try {
    localStorage.removeItem(LOCKS_KEY);
    localStorage.removeItem(PREVIEW_KEY);
  } catch {
    // Storage may be blocked, and then there is nothing to clear.
  }
}

export function previewOn() {
  try {
    return localStorage.getItem(PREVIEW_KEY) === "on";
  } catch {
    return false;
  }
}

// False if the browser wouldn't keep it.
export function setPreview(on) {
  try {
    if (on) localStorage.setItem(PREVIEW_KEY, "on");
    else localStorage.removeItem(PREVIEW_KEY);
    return true;
  } catch {
    return false;
  }
}
