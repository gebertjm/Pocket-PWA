// A flock's number as something to copy or read out, such as "3K7Q-9XTB". Letters and
// digits that look alike aren't used, and a mistake is nearly always noticed: 9 of its
// 40 bits check the rest. An advanced flock's number is longer, and so is its code: 10.
import { SEEDS } from "./tongue.js";
import { DEEP_SEEDS, isDeep, mixOf } from "./deep.js";

const LETTERS = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const check = (seed) => Math.imul((seed % SEEDS) ^ 0x2f1b3c5d ^ Math.imul(mixOf(seed), 0x5851f42d), 0x9e3779b1) >>> 23;

export function toCode(seed) {
  let n = seed * 512 + check(seed);
  let out = "";
  const long = isDeep(seed) ? 10 : 8;
  for (let i = 0; i < long; i++) {
    out = LETTERS[n % 32] + out;
    n = Math.floor(n / 32);
  }
  return `${out.slice(0, long / 2)}-${out.slice(long / 2)}`;
}

// The number, or null if the text isn't a code.
export function fromCode(text) {
  const typed = String(text).toUpperCase().replace(/[\s-]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
  if ((typed.length !== 8 && typed.length !== 10) || [...typed].some((c) => !LETTERS.includes(c))) return null;
  const n = [...typed].reduce((sum, c) => sum * 32 + LETTERS.indexOf(c), 0);
  const seed = Math.floor(n / 512);
  const known = typed.length === 8 ? seed < SEEDS : isDeep(seed) && seed < DEEP_SEEDS;
  return known && check(seed) === n % 512 ? seed : null;
}
