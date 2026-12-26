// SPOILERS: this file gives away the long mystery of Quiet Hours. Pocket's owner
// is playing it blind, so nothing in here belongs in chat, docs, issues or PRs.
//
// All five reports are of one bell on one night, in ticks after the clock's
// stroke. On the map sound goes straight, a step a tick. Nobody knows when the
// bell itself rang, so one report says nothing, and each one after it cuts the
// places down. The witnesses come one a whole night, chapters 2 to 6.
import { PLACES } from "../../app/quiet/tolling.js";

export const BELL = "lock";
export const RANG = 2.4; // ticks after the stroke
export const WITNESSES = [
  { chapter: "church-row", who: "ines", at: [2.85, 1.35] },
  { chapter: "the-lanes", who: "hettie", at: [1.3, 4.65] },
  { chapter: "midwinter", who: "wick", at: [5, 3.1] },
  { chapter: "the-waterside", who: "tam", at: [4.95, 5] },
  { chapter: "the-far-bank", who: "quill", at: [7.9, 3.95] },
];
const far = (a, b) => Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2);
const bell = PLACES.find((p) => p.id === BELL).at;
export const heardAt = (at) => Math.round((RANG + far(at, bell)) * 2) / 2;

// Whether a bell at `spot` could have been heard when each of them says.
export function fits(spot, witnesses) {
  const rang = witnesses.map(({ at }) => heardAt(at) - far(at, spot));
  return Math.max(...rang) - Math.min(...rang) <= 0.5;
}
export const placesLeft = (n, witnesses = WITNESSES) => PLACES.filter((p) => fits(p.at, witnesses.slice(0, n))).map((p) => p.id);
