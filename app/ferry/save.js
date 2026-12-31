// Last Ferry on this device: the night under way, the nights before it and the fares.
// Included in the backup file. app.js loads this with the app; the rest of the game waits
// until it's opened, so nothing here may import it.
export const FERRY_KEY = "pocket-ferry-v1";
// The switch in Settings while the game is a preview. For this device alone.
export const PREVIEW_KEY = "pocket-ferry-preview-v1";
// Which look (looks.js) and which sound (tune.js). For this device alone, too.
export const LOOK_KEY = "pocket-ferry-look-v1";
export const SOUND_KEY = "pocket-ferry-sound-v1";
export const NIGHTS = 4277856; // as many as there are codes for (code.js)

// `night` is the one under way or just finished, { seed, moves, again }, or null. Everything
// about it comes from its number and its moves (rules.js). `again` is whether it had been
// finished before, so the end of it can say that its fares were counted then.
// `daily` is tonight's crossing, the same with its `day`, or null. It stays until another is met.
// `done` is every night with a boat ashore, oldest first: { seed, pays }, with what each
// crossing paid the first time, or null for a lost boat. `day` is there for a nightly one.
// `earned` is every coin ever brought ashore. It's for lighting the estuary.
const empty = () => ({ night: null, daily: null, done: [], earned: 0 });

const MOST = 2000; // nights, so a broken file can't fill the storage
const plain = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const whole = (n, from, to) => Number.isInteger(n) && n >= from && n <= to;
const isSeed = (n) => whole(n, 0, NIGHTS - 1);
const isDay = (d) => typeof d === "string" && /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d));
const sum = (pays) => pays.reduce((a, b) => a + b, 0);

// Null when it can't be made sense of. A move that can't be made is found when it's replayed.
const cleanNight = (raw) => (plain(raw) && isSeed(raw.seed) && typeof raw.moves === "string" && /^[.!|a-oA-N]{0,120}$/.test(raw.moves) ? { seed: raw.seed, moves: raw.moves, again: raw.again === true } : null);
function cleanDaily(raw) {
  const night = plain(raw) && isDay(raw.day) ? cleanNight(raw) : null;
  return night && { day: raw.day, ...night };
}
function cleanDone(raw) {
  if (!plain(raw) || !isSeed(raw.seed) || !Array.isArray(raw.pays) || !whole(raw.pays.length, 1, 3) || !raw.pays.every((p) => p === null || whole(p, 0, 200))) return null;
  return { seed: raw.seed, pays: [...raw.pays], ...(isDay(raw.day) ? { day: raw.day } : {}) };
}

export function sanitizeFerry(raw) {
  const input = plain(raw) ? raw : {};
  const done = (Array.isArray(input.done) ? input.done : []).map(cleanDone).filter((d, i, all) => d && all.findIndex((x) => x?.seed === d.seed) === i).slice(-MOST);
  const least = done.reduce((all, { pays }) => all + sum(pays), 0);
  return { night: cleanNight(input.night), daily: cleanDaily(input.daily), done, earned: Math.max(least, whole(input.earned, 0, 1e9) ? input.earned : 0) };
}

// A boat has landed, or been lost: the first, second or third (0 to 2) of a night. Each
// crossing of a night pays once, however often that night is played.
export function withBoat(save, { seed, crossing, pay, day }) {
  const before = save.done.find((d) => d.seed === seed) ?? { seed, pays: [], ...(day ? { day } : {}) };
  if (before.pays.length !== crossing) return save;
  const now = { ...before, pays: [...before.pays, pay] };
  return { ...save, done: [...save.done.filter((d) => d !== before), now], earned: save.earned + (pay ?? 0) };
}

export function loadFerry() {
  try {
    return sanitizeFerry(JSON.parse(localStorage.getItem(FERRY_KEY)));
  } catch {
    return empty();
  }
}

// False if the browser wouldn't keep it.
export function saveFerry(next) {
  try {
    localStorage.setItem(FERRY_KEY, JSON.stringify(sanitizeFerry(next)));
    return true;
  } catch {
    return false;
  }
}

export function clearFerry() {
  try {
    localStorage.removeItem(FERRY_KEY);
    localStorage.removeItem(PREVIEW_KEY);
    localStorage.removeItem(LOOK_KEY);
    localStorage.removeItem(SOUND_KEY);
  } catch {
    // Storage may be blocked, and then there is nothing to clear.
  }
}

// The look or the sound that was chosen, by its key, or null.
export function chosen(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

// False if the browser wouldn't keep it.
export function choose(key, id) {
  try {
    localStorage.setItem(key, id);
    return true;
  } catch {
    return false;
  }
}

export function previewOn() {
  try {
    return localStorage.getItem(PREVIEW_KEY) === "on";
  } catch {
    return false;
  }
}

export function setPreview(on) {
  try {
    if (on) localStorage.setItem(PREVIEW_KEY, "on");
    else localStorage.removeItem(PREVIEW_KEY);
    return true;
  } catch {
    return false;
  }
}
