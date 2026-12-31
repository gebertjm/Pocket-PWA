// A night as something to copy or read out, such as "3K7-9XT", "3K7-9XTB" when it sails
// from one of the landings, or "3K7-9XTB4" with something fitted to the boat. Letters and
// digits that look alike aren't used. Every code is 97 more than a multiple of 251, so one wrong
// character, or two next to each other the wrong way round, is always noticed.
import { FITS, LAMPS, NIGHTS } from "./save.js";

const LETTERS = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const EACH = 251;
const MORE = 97;
const LONG = 6; // one more for a landing, and two with a fitting
const QUAYS = LAMPS.length + 1;
const longer = (kind) => (kind >= QUAYS ? 2 : kind ? 1 : 0);

export function toCode(seed, from = "home", fit = "") {
  // 0 for the home quay, then each landing, and then all of those again for each fitting.
  const kind = (FITS.indexOf(fit) + 1) * QUAYS + LAMPS.indexOf(from) + 1;
  let n = (kind * NIGHTS + seed) * EACH + MORE;
  let out = "";
  for (let i = 0; i < LONG + longer(kind); i++) {
    out = LETTERS[n % 32] + out;
    n = Math.floor(n / 32);
  }
  return `${out.slice(0, 3)}-${out.slice(3)}`;
}

// { from, fit, seed }, or null if the text isn't a code.
export function fromCode(text) {
  const typed = String(text).toUpperCase().replace(/[\s-]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
  if (typed.length < LONG || typed.length > LONG + 2 || [...typed].some((c) => !LETTERS.includes(c))) return null;
  const n = [...typed].reduce((sum, c) => sum * 32 + LETTERS.indexOf(c), 0);
  const all = Math.floor(n / EACH);
  const kind = Math.floor(all / NIGHTS);
  const fitting = Math.floor(kind / QUAYS);
  if (n % EACH !== MORE || typed.length !== LONG + longer(kind) || fitting > FITS.length) return null;
  return { from: LAMPS[(kind % QUAYS) - 1] ?? "home", fit: FITS[fitting - 1] ?? "", seed: all % NIGHTS };
}

// The night everybody has on a date, from its number of days since 1970.
export function nightOf(day) {
  let h = Math.imul(day ^ 0x5f3759df, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  return ((h ^ (h >>> 13)) >>> 0) % NIGHTS;
}
