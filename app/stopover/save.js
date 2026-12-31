// Stopover on this device: the flock on the roof, and how the ones before it went.
// Included in the backup file. app.js loads this with the app; the rest of the game
// waits until it is opened, so nothing here may import it.
export const STOPOVER_KEY = "pocket-stopover-v1";
// Which of the looks in looks.js. For this device alone.
export const LOOK_KEY = "pocket-stopover-look-v1";
// The switch it had before 1.60.0. It's only ever cleared.
const PREVIEW_KEY = "pocket-stopover-preview-v1";

// `week` is the flock on the roof, or null. Everything about the flock comes from
// `seed`, its number. What has happened is:
//   birds   the offers made to each bird that has gone, in order, eight a day
//   tries   the offers made so far to the bird that is here
//   orders  what was ordered each evening, a list of symbols, or [] for nothing
//   open    whether today's stall is open
//   order   the order being written
//   guess   what the player thinks each symbol means: words by number, and their own
//   notes   anything else they wrote
//   rules   how they think the language is put together (rules.js)
//   asked   the evenings, from 0, when they pointed at something instead of writing
//   pack    what is packed for each line of the letter, or null
//   sealed  whether the crate has gone
// An offer is [thing, how many, size], with size 0 before there are any. To an advanced
// flock (deep.js) it goes on: whether it's made politely, and where from.
// `done` is how each flock that has been seen through went, oldest first, the first time
// it was met. `day` is there for one that was the flock of a day.
// `daily` is the flock of a day, { day, week }, or null. It stays until another is met.
// `on` is what the next flock will have, of the six things in deep.js.
const empty = () => ({ week: null, done: [], daily: null, on: [] });
export const ADVANCED = ["manners", "shore", "mine", "liar", "match", "built"];
export const freshWeek = (seed) => ({ seed, birds: [], tries: [], orders: [], open: false, order: [], guess: {}, notes: "", rules: {}, asked: [], pack: [null, null, null, null, null, null], sealed: false });

export const OWN_MAX = 24;
export const NOTES_MAX = 2000;
export const ORDER_MAX = 6;
export const DEEP_ORDER_MAX = 10;
const DEEP = 2 ** 31; // the first of the advanced flocks
const PER_DAY = 8;
const ALL = 40;
const LINES = 6;
const MOST = 2000; // flocks, so a broken file can't fill the storage

const plain = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const whole = (n, from, to) => Number.isInteger(n) && n >= from && n <= to;
const isSeed = (n) => whole(n, 0, DEEP * 2 ** ADVANCED.length - 1);
const isDay = (d) => typeof d === "string" && /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d));
const isSymbol = (n) => whole(n, 0, 23);
const isOffer = (o, deep) => Array.isArray(o) && (deep ? o.length === 5 && whole(o[3], 0, 1) && [0, 19, 20].includes(o[4]) : o.length === 3) && whole(o[0], 0, 7) && whole(o[1], 1, 4) && [0, 13, 14].includes(o[2]);
const isTries = (t, deep) => Array.isArray(t) && t.length <= 2 && t.every((o) => isOffer(o, deep));
const isOrder = (o, deep) => Array.isArray(o) && o.length <= (deep ? DEEP_ORDER_MAX : ORDER_MAX) && o.every((s) => isSymbol(s) && (deep || s < 16));

const RULES = { want: [0, 1], num: [0, 1], size: [0, 1, 2], not: [0, 1, 2], count: ["words", "twice", "adding", "kind", "other"], polite: [0, 1], own: [0, 1], shore: ["want", "num"], liar: [0, 1, 2] };

// Null when it can't be made sense of.
function cleanWeek(raw) {
  if (!plain(raw) || !isSeed(raw.seed)) return null;
  const { birds, tries, orders } = raw;
  const deep = raw.seed >= DEEP;
  if (!Array.isArray(birds) || birds.length > ALL || !birds.every((t) => isTries(t, deep) && t.length)) return null;
  if (!Array.isArray(orders) || !orders.every((o) => isOrder(o, deep))) return null;
  // The evening of each day comes between its last bird and the next day's first.
  const days = Math.floor(birds.length / PER_DAY);
  const evenings = Math.min(4, days);
  if (orders.length !== evenings && !(birds.length % PER_DAY === 0 && days < 5 && orders.length === evenings - 1)) return null;
  const week = freshWeek(raw.seed);
  week.birds = birds.map((t) => t.map((o) => [...o]));
  week.orders = orders.map((o) => [...o]);
  week.tries = isTries(tries, deep) && birds.length < ALL ? tries.map((o) => [...o]) : [];
  week.open = raw.open === true || week.tries.length > 0 || birds.length % PER_DAY > 0;
  if (orders.length < evenings) [week.open, week.tries] = [false, []]; // it's evening
  week.order = isOrder(raw.order, deep) ? [...raw.order] : [];
  for (const [s, g] of Object.entries(plain(raw.guess) ? raw.guess : {})) {
    if (!/^\d{1,2}$/.test(s) || !isSymbol(Number(s)) || (!deep && Number(s) > 15) || !plain(g)) continue;
    const words = (Array.isArray(g.words) ? g.words : []).filter((w, i, all) => whole(w, 0, deep ? 21 : 15) && w !== 16 && w !== 17 && all.indexOf(w) === i);
    const own = typeof g.own === "string" ? g.own.slice(0, OWN_MAX) : "";
    if (words.length || own) week.guess[Number(s)] = { words, own };
  }
  week.notes = typeof raw.notes === "string" ? raw.notes.slice(0, NOTES_MAX) : "";
  for (const [key, all] of Object.entries(RULES)) if (plain(raw.rules) && all.includes(raw.rules[key])) week.rules[key] = raw.rules[key];
  week.asked = (Array.isArray(raw.asked) ? raw.asked : []).filter((n, i, all) => whole(n, 0, orders.length - 1) && all.indexOf(n) === i);
  if (birds.length === ALL && Array.isArray(raw.pack)) week.pack = week.pack.map((_, i) => (isOffer(raw.pack[i], deep) ? [...raw.pack[i]] : null));
  week.sealed = raw.sealed === true && week.pack.every(Boolean);
  return week;
}

const SCORES = { letter: LINES, sold: ALL, first: ALL, words: 24, heard: 24 };
function cleanDone(raw) {
  if (!plain(raw) || !isSeed(raw.seed) || !Object.entries(SCORES).every(([k, most]) => whole(raw[k], 0, most))) return null;
  return { seed: raw.seed, ...Object.fromEntries(Object.keys(SCORES).map((k) => [k, raw[k]])), ...(isDay(raw.day) ? { day: raw.day } : {}) };
}
function cleanDaily(raw) {
  const week = plain(raw) && isDay(raw.day) ? cleanWeek(raw.week) : null;
  return week && { day: raw.day, week };
}

export function sanitizeStopover(raw) {
  const input = plain(raw) ? raw : {};
  return { week: cleanWeek(input.week), done: (Array.isArray(input.done) ? input.done : []).map(cleanDone).filter(Boolean).slice(-MOST), daily: cleanDaily(input.daily), on: ADVANCED.filter((t) => Array.isArray(input.on) && input.on.includes(t)) };
}

export function loadStopover() {
  try {
    return sanitizeStopover(JSON.parse(localStorage.getItem(STOPOVER_KEY)));
  } catch {
    return empty();
  }
}

// False if the browser wouldn't keep it.
export function saveStopover(next) {
  try {
    localStorage.setItem(STOPOVER_KEY, JSON.stringify(sanitizeStopover(next)));
    return true;
  } catch {
    return false;
  }
}

export function clearStopover() {
  try {
    localStorage.removeItem(STOPOVER_KEY);
    localStorage.removeItem(LOOK_KEY);
    localStorage.removeItem(PREVIEW_KEY);
  } catch {
    // Storage may be blocked, and then there is nothing to clear.
  }
}

export function lookId() {
  try {
    return localStorage.getItem(LOOK_KEY);
  } catch {
    return null;
  }
}

export function setLook(id) {
  try {
    localStorage.setItem(LOOK_KEY, id);
  } catch {
    // Storage may be full or blocked. The look lasts until the app is closed.
  }
}
