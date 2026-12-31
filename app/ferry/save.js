// Last Ferry on this device: the night under way, the nights before it and the fares.
// Included in the backup file. app.js loads this with the app; the rest of the game waits
// until it's opened, so nothing here may import it.
export const FERRY_KEY = "pocket-ferry-v1";
// The switch in Settings while the game was a preview, up to 1.64.0. Only cleared now.
const PREVIEW_KEY = "pocket-ferry-preview-v1";
// Which look (looks.js) and which sound (tune.js). For this device alone, too.
export const LOOK_KEY = "pocket-ferry-look-v1";
export const SOUND_KEY = "pocket-ferry-sound-v1";
export const NIGHTS = 4277856; // as many as there are codes for (code.js)

// The lamps, along each shore from the quay to the sea. Lighting one opens its landing
// (landings.js). A code counts them in this order, so it can't change.
export const SHORES = [["mill", "yard", "rock", "light"], ["sands", "eel", "fair", "isle"]];
export const LAMPS = SHORES.flat();
export const PARTS = 5; // of each regular's story (stories.js)
export const price = (lit) => 100 + 50 * lit; // of the next lamp, with this many lit
// What the boat can be fitted with (fittings.js), in the order a code counts them, too.
export const FITS = ["stove", "cabin", "keel", "pump", "clock", "sail", "table", "pen"];
export const fitPrice = (had) => 150 + 50 * had; // of the next one, whichever it is
const upTo = (n, cost) => Array.from({ length: n }, (_, i) => cost(i)).reduce((a, b) => a + b, 0);
const spent = ({ lit, fits }) => upTo(lit.length, price) + upTo(fits.length, fitPrice);
export const purse = (save) => save.earned - spent(save);
// The next dark lamp along each shore, or the next two along the shore that isn't finished.
export function inReach({ lit }) {
  const dark = SHORES.map((shore) => shore.filter((id) => !lit.includes(id)));
  return dark.every((d) => d.length) ? dark.map((d) => d[0]) : dark.flat().slice(0, 2);
}

// `night` is the one under way or just finished, { seed, moves, again }, or null, with the
// landing it sails from as `from` unless that's the home quay, and what the boat is fitted
// with as `fit` if it is. Everything about it comes from
// those (rules.js). `again` is whether it had been
// finished before, so the end of it can say that its fares were counted then.
// `daily` is tonight's crossing, the same with its `day`, or null. It stays until another is met.
// `done` is every night with a boat ashore, oldest first: { seed, pays }, with what each
// crossing paid the first time, or null for a lost boat, and `from` and `fit` as above. `day` is there
// for a nightly one, and `told` is the part of a regular's story that was heard that night.
// `earned` is every coin ever brought ashore. What's left of it after the lamps and the
// fittings is the purse. `fits` is the fittings, in the order they were bought, and `fit` the
// one that's on the boat for the next night, or "".
// `lit` is the lamps, in the order they were lit. `told` counts the parts heard, by landing.
const empty = () => ({ night: null, daily: null, done: [], earned: 0, lit: [], told: {}, fits: [], fit: "" });

const MOST = 2000; // nights, so a broken file can't fill the storage
const plain = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const whole = (n, from, to) => Number.isInteger(n) && n >= from && n <= to;
const isSeed = (n) => whole(n, 0, NIGHTS - 1);
const isLamp = (id) => LAMPS.includes(id);
const isFit = (id) => FITS.includes(id);
// Where a night sails from and what the boat is fitted with, if either is out of the ordinary.
const where = ({ from, fit }) => ({ ...(isLamp(from) ? { from } : {}), ...(isFit(fit) ? { fit } : {}) });
const isDay = (d) => typeof d === "string" && /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d));
const same = (a, b) => a.seed === b.seed && a.from === b.from && a.fit === b.fit;
export const findNight = (save, night) => save.done.find((d) => same(d, { seed: night.seed, ...where(night) }));
const sum = (pays) => pays.reduce((a, b) => a + b, 0);

// Null when it can't be made sense of. A move that can't be made is found when it's replayed.
const cleanNight = (raw) => (plain(raw) && isSeed(raw.seed) && typeof raw.moves === "string" && /^[.!|a-oA-N]{0,120}$/.test(raw.moves) ? { ...where(raw), seed: raw.seed, moves: raw.moves, again: raw.again === true } : null);
function cleanDaily(raw) {
  const night = plain(raw) && isDay(raw.day) ? cleanNight(raw) : null;
  return night && { day: raw.day, seed: night.seed, moves: night.moves, again: night.again }; // always from the home quay, with nothing fitted
}
function cleanDone(raw) {
  if (!plain(raw) || !isSeed(raw.seed) || !Array.isArray(raw.pays) || !whole(raw.pays.length, 1, 3) || !raw.pays.every((p) => p === null || whole(p, 0, 200))) return null;
  return { ...where(raw), seed: raw.seed, pays: [...raw.pays], ...(isDay(raw.day) ? { day: raw.day } : {}), ...(whole(raw.told, 1, PARTS) ? { told: raw.told } : {}) };
}

export function sanitizeFerry(raw) {
  const input = plain(raw) ? raw : {};
  const done = (Array.isArray(input.done) ? input.done : []).map(cleanDone).filter((d, i, all) => d && all.findIndex((x) => x && same(x, d)) === i).slice(-MOST);
  const least = done.reduce((all, { pays }) => all + sum(pays), 0);
  const lit = (Array.isArray(input.lit) ? input.lit : []).filter((id, i, all) => isLamp(id) && all.indexOf(id) === i);
  const fits = (Array.isArray(input.fits) ? input.fits : []).filter((id, i, all) => isFit(id) && all.indexOf(id) === i);
  const told = plain(input.told) ? Object.fromEntries(["home", ...LAMPS].filter((id) => whole(input.told[id], 1, PARTS)).map((id) => [id, input.told[id]])) : {};
  return { night: cleanNight(input.night), daily: cleanDaily(input.daily), done, earned: Math.max(least, spent({ lit, fits }), whole(input.earned, 0, 1e9) ? input.earned : 0), lit, told, fits, fit: fits.includes(input.fit) ? input.fit : "" };
}

// A lamp is lit, if it's in reach and there's enough for it.
export const canLight = (save, id) => inReach(save).includes(id) && purse(save) >= price(save.lit.length);
export const light = (save, id) => (canLight(save, id) ? { ...save, lit: [...save.lit, id] } : save);

// A fitting is bought, and goes straight on the boat.
export const canFit = (save, id) => isFit(id) && !save.fits.includes(id) && purse(save) >= fitPrice(save.fits.length);
export const fitOut = (save, id) => (canFit(save, id) ? { ...save, fits: [...save.fits, id], fit: id } : save);

// A boat has landed, or been lost: the first, second or third (0 to 2) of a night. Each
// crossing of a night pays once, however often that night is played. If the landing's regular
// was brought ashore on it (`regular`), their story moves on by a part.
export function withBoat(save, { from = "home", fit = "", seed, crossing, pay, day, regular = false }) {
  const before = findNight(save, { from, fit, seed }) ?? { ...where({ from, fit }), seed, pays: [], ...(day ? { day } : {}) };
  if (before.pays.length !== crossing) return save;
  const heard = save.told[from] ?? 0;
  const tells = regular && pay !== null && !before.told && heard < PARTS;
  const now = { ...before, pays: [...before.pays, pay], ...(tells ? { told: heard + 1 } : {}) };
  return { ...save, done: [...save.done.filter((d) => d !== before), now], earned: save.earned + (pay ?? 0), told: tells ? { ...save.told, [from]: heard + 1 } : save.told };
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
