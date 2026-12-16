// Lattice progress on this device. Included in the backup file.
import { LEVELS, CHAPTERS } from "./levels.js";

export const LATTICE_KEY = "pocket-lattice-v1";
const IDS = new Set(LEVELS.map((l) => l.id));

// { levels: { id: { done, relic, best } } }, where best is the fewest steps.
export function sanitizeLattice(raw) {
  const input = raw && typeof raw === "object" ? raw : {};
  const src = input.levels && typeof input.levels === "object" ? input.levels : {};
  const levels = {};
  for (const [id, r] of Object.entries(src)) {
    if (!IDS.has(id) || !r || typeof r !== "object" || r.done !== true) continue;
    const best = Number.isInteger(r.best) && r.best >= 0 && r.best < 10000 ? r.best : 9999;
    levels[id] = { done: true, relic: r.relic === true, best };
  }
  return { levels };
}

export function loadLattice() {
  try {
    return sanitizeLattice(JSON.parse(localStorage.getItem(LATTICE_KEY)));
  } catch {
    return sanitizeLattice(null);
  }
}

export function saveLattice(progress) {
  const clean = sanitizeLattice(progress);
  try {
    localStorage.setItem(LATTICE_KEY, JSON.stringify(clean));
  } catch {
    // Storage full or blocked: progress lasts until the page closes.
  }
  return clean;
}

export function clearLattice() {
  try {
    localStorage.removeItem(LATTICE_KEY);
  } catch {
    // Nothing to clear.
  }
}

// Keep the best of each: a run can add the relic or beat the step count.
export function recordLatticeWin(progress, id, { relic, steps }) {
  const old = progress.levels[id];
  const next = {
    done: true,
    relic: Boolean(old?.relic || relic),
    best: Math.min(old?.best ?? 9999, steps),
  };
  return saveLattice({ ...progress, levels: { ...progress.levels, [id]: next } });
}

// Optional chapters are side paths. A stage opens once the stage before it
// on its path is won: within a chapter that is the one before it; at the start
// of a chapter it is the last stage of the nearest earlier chapter that isn't
// optional. So the chapter after an optional one opens alongside it.
const OPTIONAL = new Set(CHAPTERS.filter((c) => c.optional).map((c) => String(c.id)));
const chapterOf = (id) => id.split("-")[0];

export function latticePrereq(id) {
  const i = LEVELS.findIndex((l) => l.id === id);
  if (i <= 0) return null;
  const ch = chapterOf(id);
  for (let j = i - 1; j >= 0; j--) {
    const c = chapterOf(LEVELS[j].id);
    if (c === ch || !OPTIONAL.has(c)) return LEVELS[j].id;
  }
  return null;
}

export function isLatticeUnlocked(progress, id) {
  const i = LEVELS.findIndex((l) => l.id === id);
  if (i < 0) return false;
  const before = latticePrereq(id);
  return before === null || Boolean(progress.levels[before]?.done);
}

// Where "Next stage" goes after a win: along the main path, so an optional
// chapter is skipped unless you are already in it (its last stage leads back
// to the main path).
export function latticeNext(id) {
  const i = LEVELS.findIndex((l) => l.id === id);
  if (i < 0) return null;
  const after = LEVELS.slice(i + 1);
  const main = after.find((l) => latticePrereq(l.id) === id && !OPTIONAL.has(chapterOf(l.id)));
  return (main || after.find((l) => latticePrereq(l.id) === id) || after.find((l) => !OPTIONAL.has(chapterOf(l.id))) || null)?.id ?? null;
}

export function latticeStars(progress, level) {
  const r = progress.levels[level.id];
  if (!r?.done) return 0;
  return 1 + (r.relic ? 1 : 0) + (r.best <= level.par ? 1 : 0);
}
