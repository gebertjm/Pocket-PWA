// The four looks. Each draws the same things from the same shapes (shapes.js), and its
// colours are in looks.css under its id. The one in use is for this device alone, and
// never changes a puzzle.
import { flat } from "./flat.js";
import { light } from "./light.js";
import { print } from "./print.js";
import { wash } from "./wash.js";
import { lookId, setLook } from "./save.js";

export const LOOKS = [
  { id: "light", name: "Painted light", art: light },
  { id: "print", name: "Poster print", art: print },
  { id: "wash", name: "Field notebook", art: wash },
  { id: "flat", name: "Flat colour", art: flat },
];
const lookOf = (id) => LOOKS.find((l) => l.id === id) ?? LOOKS[0];

// The one in use. `wear` changes it, or reads it again from what was saved.
export let look = LOOKS[0];
export function wear(id = null) {
  if (id) setLook(id);
  look = lookOf(id ?? lookId());
}
