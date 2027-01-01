// Opposite Number on this device: the life in the house, included in the backup file, and its
// switch in Settings, which is for this device alone. app.js loads this with the app, and
// story.js with it, because that's what knows a save from a broken one.
import { readLife } from "./story.js";

export const OPPOSITE_KEY = "pocket-opposite-v1";
const PREVIEW_KEY = "pocket-opposite-preview-v1";

export function loadOpposite() {
  try {
    return readLife(JSON.parse(localStorage.getItem(OPPOSITE_KEY)));
  } catch {
    return null;
  }
}

// False if the browser wouldn't keep it.
export function saveOpposite(life) {
  try {
    localStorage.setItem(OPPOSITE_KEY, JSON.stringify(life));
    return true;
  } catch {
    return false;
  }
}

export function clearOpposite() {
  try {
    localStorage.removeItem(OPPOSITE_KEY);
    localStorage.removeItem(PREVIEW_KEY);
  } catch {
    // Storage may be blocked, and then there is nothing to clear.
  }
}

export function oppositeOn() {
  try {
    return localStorage.getItem(PREVIEW_KEY) === "on";
  } catch {
    return false;
  }
}

// Says whether it could be kept.
export function setOpposite(on) {
  try {
    if (on) localStorage.setItem(PREVIEW_KEY, "on");
    else localStorage.removeItem(PREVIEW_KEY);
    return true;
  } catch {
    return false;
  }
}
