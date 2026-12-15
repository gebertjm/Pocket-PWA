// Lattice progress on this device. Included in the backup file.
import { LEVELS } from "./levels.js";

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

export function isLatticeUnlocked(progress, id) {
  const i = LEVELS.findIndex((l) => l.id === id);
  return i === 0 || (i > 0 && Boolean(progress.levels[LEVELS[i - 1].id]?.done));
}

export function latticeStars(progress, level) {
  const r = progress.levels[level.id];
  if (!r?.done) return 0;
  return 1 + (r.relic ? 1 : 0) + (r.best <= level.par ? 1 : 0);
}
