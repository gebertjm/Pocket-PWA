// Puts a backup's copy of the game in place of what is on this device. app.js
// loads it only for that. Everything is read as strictly as a save is.
import { CONTENT } from "./content/index.js";
import { restoreSaves } from "./save.js";

export const restore = (saves) => restoreSaves(CONTENT, saves);
