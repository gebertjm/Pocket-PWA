// A flock's number as something to copy or read out, such as "3K7Q-9XTB". Letters and
// digits that look alike aren't used, and a mistake is nearly always noticed: 9 of its
// 40 bits check the rest.
import { SEEDS } from "./flock.js";

const LETTERS = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const check = (seed) => Math.imul(seed ^ 0x2f1b3c5d, 0x9e3779b1) >>> 23;

export function toCode(seed) {
  let n = seed * 512 + check(seed);
  let out = "";
  for (let i = 0; i < 8; i++) {
    out = LETTERS[n % 32] + out;
    n = Math.floor(n / 32);
  }
  return `${out.slice(0, 4)}-${out.slice(4)}`;
}

// The number, or null if the text isn't a code.
export function fromCode(text) {
  const typed = String(text).toUpperCase().replace(/[\s-]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
  if (typed.length !== 8 || [...typed].some((c) => !LETTERS.includes(c))) return null;
  const n = [...typed].reduce((sum, c) => sum * 32 + LETTERS.indexOf(c), 0);
  const seed = Math.floor(n / 512);
  return seed < SEEDS && check(seed) === n % 512 ? seed : null;
}
