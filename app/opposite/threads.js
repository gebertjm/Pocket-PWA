// SPOILERS. What takes days to come to anything: something left to grow, an evening out of
// your own past, and the three houses. It's plain data and sums, as plan.js is.
// docs/opposite/spoilers.md says what it's for.
import { DOOR, WIDE, belongsIn, cellAt, mirrored } from "./plan.js";
import { TOWER, isSewn } from "./nights.js";

// How far it's been taken, in a save's `deep`: the pear's on her table, it's a tree, the tin's
// been opened, and all three houses have been seen with the same on.
export const [LEFT, GROWN, OPENED, SEEN] = [1, 2, 3, 4];
export const TIN = cellAt(4, 3); // the window it hangs outside, which no room belongs behind
export const RUN = 3; // evenings, one for each house
export const BARK = 4; // floors of it that can still be read
const PAGES = 2; // how many evenings behind hers is

const sorted = (lit) => [...lit].sort((a, b) => a - b);
export const counting = (lit) => sorted(lit.filter((cell) => cell !== DOOR)); // the front hall's always on
const key = (lit) => counting(lit).join();
const fronts = (lit) => [key(lit), key(mirrored(counting(lit)))]; // either way round
const like = (a, b) => fronts(b).includes(key(a));

// The evenings that had got as far as her by the morning of day `number`, oldest first.
export const album = (log, number) => log.filter((day) => day.number <= number - PAGES);
// Which room you were in when you called it a day.
export const lastIn = (day) => (day.went.length ? day.house[day.went.at(-1)] : "hall") ?? "hall";
// What's said about an evening: how many were lit, where you finished up, and the bottom of it.
const low = (lit) => counting(lit).filter((cell) => cell < BARK * WIDE).join();
const facts = (day) => [counting(day.lit).length, lastIn(day), low(day.lit)];

// The one of them she'd have again. Few enough to be built three days running, with something
// that has to be, and as unlike the others as can be: what's said about it has to be enough.
export function chosen(log, number) {
  const pages = album(log, number);
  const score = (day) => {
    const lit = counting(day.lit);
    const n = lit.length;
    if (n < 3 || n > 7 || isSewn(day.lit)) return -Infinity;
    const build = lit.filter((cell) => !belongsIn(cell)).length;
    const mine = facts(day);
    const others = pages.filter((other) => !like(other.lit, day.lit)).map(facts);
    const same = (...which) => others.filter((v) => which.every((i) => v[i] === mine[i])).length;
    return [3, 8, 7, 1, -12, -30, -50, -70][build] - Math.max(0, n - 5) * 3 - same(0, 1, 2) * 40 - same(0, 2) * 4 - same(1, 2) * 2 - same(0, 1) - (like(day.lit, TOWER) ? 20 : 0);
  };
  const best = pages.reduce((a, day) => (score(day) > (a ? score(a) : -Infinity) ? day : a), null);
  // Nobody can have got this far without one evening with four on.
  return best ? { number: best.number, lit: counting(best.lit), last: lastIn(best), upto: number - PAGES } : { number: 0, lit: [...TOWER], last: "hall", upto: number - PAGES };
}
// What's cut in the bark, as far up as it can still be read, with the front door's own light.
export const inBark = (wish) => sorted([DOOR, ...wish.lit.filter((cell) => cell < BARK * WIDE)]);

// Whether an evening's the one that was wanted.
export const isWished = (wish, lit) => Boolean(wish) && like(lit, wish.lit);
// For how many evenings running it's been on, up to and with day `number`, the same way round.
export function runOf(log, wish, number) {
  let n = 0;
  let way = null;
  for (let at = number; ; at--, n++) {
    const day = log.find((d) => d.number === at);
    if (!day || !isWished(wish, day.lit) || (way !== null && key(day.lit) !== way)) return n;
    way = key(day.lit);
  }
}
// And whether it's another of the ones she's drawn, and not that.
export const isAnother = (log, wish, lit) => Boolean(wish) && counting(lit).length > 2 && !isWished(wish, lit) && album(log, wish.upto + PAGES).some((day) => like(day.lit, lit));
// What her house has on, the evening of day `number`, as it's seen from here.
export function hersOn(log, number) { const day = log.find((d) => d.number === number - PAGES); return day ? sorted(mirrored(day.lit)) : []; }
// The windows of a front that faces this one are counted from its own left, which is the right of
// it from here. Which of them is the one that's seen at `cell`.
export const facing = (cell) => mirrored([cell])[0];
