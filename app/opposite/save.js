// Opposite Number keeps nothing yet but its switch in Settings, which is for this device
// alone and isn't in a backup.
const KEY = "pocket-opposite-preview-v1";

export function oppositeOn() {
  try {
    return localStorage.getItem(KEY) === "on";
  } catch {
    return false;
  }
}

// Says whether it could be kept.
export function setOpposite(on) {
  try {
    if (on) localStorage.setItem(KEY, "on");
    else localStorage.removeItem(KEY);
    return true;
  } catch {
    return false;
  }
}

export const clearOpposite = () => setOpposite(false);
