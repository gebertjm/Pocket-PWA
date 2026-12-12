// Game progress on this device. Included in the backup file.
import { LEVELS } from "./levels.js";

export const GAME_KEY = "pocket-game-v1";
const IDS = new Set(LEVELS.map((l) => l.id));

export function sanitizeProgress(raw) {
  const input = raw && typeof raw === "object" ? raw : {};
  const levels = {};
  const src = input.levels && typeof input.levels === "object" ? input.levels : {};
  for (const [id, r] of Object.entries(src)) {
    if (!IDS.has(id) || !r || typeof r !== "object" || r.done !== true) continue;
    const best = Number.isInteger(r.best) && r.best >= 0 && r.best < 1000 ? r.best : 999;
    levels[id] = { done: true, gem: r.gem === true, best };
  }
  return {
    levels,
    sound: input.sound !== false,
    vibrate: input.vibrate !== false,
  };
}

export function loadProgress() {
  try {
    return sanitizeProgress(JSON.parse(localStorage.getItem(GAME_KEY)));
  } catch {
    return sanitizeProgress(null);
  }
}

export function saveProgress(progress) {
  const clean = sanitizeProgress(progress);
  try {
    localStorage.setItem(GAME_KEY, JSON.stringify(clean));
  } catch {
    // Storage full or blocked: progress lasts until the page closes.
  }
  return clean;
}

export function clearProgress() {
  try {
    localStorage.removeItem(GAME_KEY);
  } catch {
    // Ignore.
  }
}

export function recordWin(progress, id, { gemTaken, placements }) {
  const prev = progress.levels[id];
  const next = {
    done: true,
    gem: Boolean(prev?.gem || gemTaken),
    best: Math.min(prev?.best ?? 999, placements),
  };
  return saveProgress({ ...progress, levels: { ...progress.levels, [id]: next } });
}

export function isUnlocked(progress, id) {
  const i = LEVELS.findIndex((l) => l.id === id);
  return i === 0 || (i > 0 && Boolean(progress.levels[LEVELS[i - 1].id]?.done));
}

export function starsOf(progress, level) {
  const r = progress.levels[level.id];
  if (!r?.done) return 0;
  return 1 + (r.gem ? 1 : 0) + (r.best <= level.target ? 1 : 0);
}
