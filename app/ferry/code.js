// A night as something to copy or read out, such as "3K7-9XT", or "3K7-9XTB" when it sails
// from one of the landings. Letters and digits
// that look alike aren't used. Every code is 97 more than a multiple of 251, so one wrong
// character, or two next to each other the wrong way round, is always noticed.
import { LAMPS, NIGHTS } from "./save.js";

const LETTERS = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const EACH = 251;
const MORE = 97;
const LONG = 6; // and one more for a landing

export function toCode(seed, from = "home") {
  const lamp = LAMPS.indexOf(from) + 1; // 0 for the home quay
  let n = (lamp * NIGHTS + seed) * EACH + MORE;
  let out = "";
  for (let i = 0; i < LONG + (lamp ? 1 : 0); i++) {
    out = LETTERS[n % 32] + out;
    n = Math.floor(n / 32);
  }
  return `${out.slice(0, 3)}-${out.slice(3)}`;
}

// { from, seed }, or null if the text isn't a code.
export function fromCode(text) {
  const typed = String(text).toUpperCase().replace(/[\s-]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
  if ((typed.length !== LONG && typed.length !== LONG + 1) || [...typed].some((c) => !LETTERS.includes(c))) return null;
  const n = [...typed].reduce((sum, c) => sum * 32 + LETTERS.indexOf(c), 0);
  const all = Math.floor(n / EACH);
  const lamp = Math.floor(all / NIGHTS);
  if (n % EACH !== MORE || (typed.length === LONG ? lamp : lamp < 1 || lamp > LAMPS.length)) return null;
  return { from: lamp ? LAMPS[lamp - 1] : "home", seed: all % NIGHTS };
}

// The night everybody has on a date, from its number of days since 1970.
export function nightOf(day) {
  let h = Math.imul(day ^ 0x5f3759df, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  return ((h ^ (h >>> 13)) >>> 0) % NIGHTS;
}
