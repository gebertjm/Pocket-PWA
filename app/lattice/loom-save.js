// The Loom's progress on this device. Included in the backup file (version 4
// and later). What it holds is checked against the map on every load, so a
// hand-edited or older save can't put the Needle somewhere impossible.
import { LEVELS, CHAPTERS } from "./levels.js";
import { latticeStars } from "./save.js";
import { LOOM } from "./loom-map.js";
import { parseLoom, sanitizeLoom, createLoom } from "./loom.js";

export const LOOM_KEY = "pocket-loom-v1";
export const LOOM_MAP = parseLoom(LOOM);
// The Loom opens once this tutorial chapter is won.
export const LOOM_OPENS_AFTER = 7;

export const cleanLoom = (raw) => sanitizeLoom(LOOM_MAP, raw);

export function loadLoom() {
  try {
    return cleanLoom(JSON.parse(localStorage.getItem(LOOM_KEY)));
  } catch {
    return createLoom();
  }
}

export function saveLoom(st) {
  const clean = cleanLoom(st);
  try {
    localStorage.setItem(LOOM_KEY, JSON.stringify(clean));
  } catch {
    // Storage full or blocked: progress lasts until the page closes.
  }
  return clean;
}

export function clearLoom() {
  try {
    localStorage.removeItem(LOOM_KEY);
  } catch {
    // Nothing to clear.
  }
}

// What the Loom needs to know about the tutorial stages: which chapters are
// won (every stage in them done) and how many stars they hold.
export function loomContext(progress) {
  const chapters = new Set();
  for (const ch of CHAPTERS) {
    const stages = LEVELS.filter((l) => l.id.startsWith(`${ch.id}-`));
    if (stages.length && stages.every((l) => progress.levels[l.id]?.done)) chapters.add(ch.id);
  }
  const tutorialStars = LEVELS.reduce((sum, l) => sum + latticeStars(progress, l), 0);
  return { chapters, tutorialStars };
}

export const isLoomOpen = (progress) => loomContext(progress).chapters.has(LOOM_OPENS_AFTER);
