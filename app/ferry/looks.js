// The three looks. They share every drawing (art.js) and differ only in looks.css, under
// each one's id. The one in use, like the sound, is for this device alone.
import { LOOK_KEY, SOUND_KEY, choose, chosen } from "./save.js";
import { soundOf } from "./tune.js";

export const LOOKS = [
  { id: "lamp", name: "Lamplight" },
  { id: "paper", name: "Paper" },
  { id: "tile", name: "Blue tiles" },
];
const lookOf = (id) => LOOKS.find((l) => l.id === id) ?? LOOKS[0];

// A phone that can't save keeps them until the app is closed.
const unsaved = {};
const now = (key) => chosen(key) ?? unsaved[key];
const pick = (key, id) => { unsaved[key] = choose(key, id) ? undefined : id; };
export const lookNow = () => lookOf(now(LOOK_KEY)).id;
export const soundNow = () => soundOf(now(SOUND_KEY)).id;
export const wear = (id) => pick(LOOK_KEY, id);
export const tuneTo = (id) => pick(SOUND_KEY, id);
