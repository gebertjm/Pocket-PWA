// Quiet Hours on this device: which puzzles are solved, and how the bells hang
// in the ones that aren't. Included in the backup file. app.js loads this with
// the app; the rest of the game waits until it is opened.
export const QUIET_KEY = "pocket-quiet-v1";
// The Preview switch, for this device alone: it isn't in a backup.
export const PREVIEW_KEY = "pocket-quiet-preview-v1";

// `done` has a solved puzzle's stars: `first` is the second one, for a single
// strike and no hints. `tries` has a puzzle under way: its bells as [tower or
// null, ticks late], and the strikes and hints so far. `listened` lists the
// puzzles where somebody has listened at a window. `last` was opened last.
const empty = () => ({ done: {}, tries: {}, listened: [], last: null });

const ID = /^[a-z][a-z0-9-]{0,31}$/;
const MOST = 500; // puzzles, so a broken file can't fill the storage
const count = (n) => (Number.isInteger(n) && n > 0 ? Math.min(n, 999) : 0);
const entries = (raw) => (raw && typeof raw === "object" && !Array.isArray(raw) ? Object.entries(raw).filter(([id, v]) => ID.test(id) && v && typeof v === "object").slice(0, MOST) : []);
const isBell = (b) => Array.isArray(b) && (b[0] === null || (Number.isInteger(b[0]) && b[0] >= 0 && b[0] < 12)) && typeof b[1] === "number" && b[1] >= 0 && b[1] <= 5 && Number.isInteger(b[1] * 2);

export function sanitizeQuiet(raw) {
  const input = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const out = empty();
  for (const [id, v] of entries(input.done)) out.done[id] = { first: v.first === true };
  for (const [id, v] of entries(input.tries)) {
    if (!Array.isArray(v.bells) || v.bells.length > 6 || !v.bells.every(isBell)) continue;
    out.tries[id] = { bells: v.bells.map(([tower, late]) => [tower, late]), strikes: count(v.strikes), hints: count(v.hints) };
  }
  out.listened = (Array.isArray(input.listened) ? input.listened : []).filter((id, i, all) => typeof id === "string" && ID.test(id) && all.indexOf(id) === i).slice(0, MOST);
  out.last = typeof input.last === "string" && ID.test(input.last) ? input.last : null;
  return out;
}

export function loadQuiet() {
  try {
    return sanitizeQuiet(JSON.parse(localStorage.getItem(QUIET_KEY)));
  } catch {
    return empty();
  }
}

// False if the browser wouldn't keep it.
export function saveQuiet(next) {
  try {
    localStorage.setItem(QUIET_KEY, JSON.stringify(sanitizeQuiet(next)));
    return true;
  } catch {
    return false;
  }
}

export function clearQuiet() {
  try {
    localStorage.removeItem(QUIET_KEY);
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

export function setPreview(on) {
  try {
    if (on) localStorage.setItem(PREVIEW_KEY, "on");
    else localStorage.removeItem(PREVIEW_KEY);
    return true;
  } catch {
    return false;
  }
}

// A solved puzzle. Its try is over, so playing it again starts afresh, and a
// star that was missed can still be earned. A star stays once it is earned.
export function solved(save, id, first) {
  const tries = { ...save.tries };
  delete tries[id];
  return { ...save, tries, done: { ...save.done, [id]: { first: first || save.done[id]?.first === true } } };
}

// The puzzles that can be opened: every solved one, and the next three that
// aren't, so that being stuck on one never stops the game.
export const AHEAD = 3;
export function openIds(save, ids) {
  let ahead = AHEAD;
  return new Set(ids.filter((id) => save.done[id] || ahead-- > 0));
}
