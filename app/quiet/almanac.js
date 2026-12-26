// The almanac: a puzzle for every date of the year, from the years before the
// story. Made by scripts/quiet/almanac.mjs, which says how a page is written, and
// proved like the rest. pages.js has the pages themselves.
import { PAGES } from "./pages.js";
import { PEOPLE } from "./people.js";
import { town } from "./towns.js";

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const LETTERS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
// One letter for everybody, in the order of people.js.
export const NAMES = Object.fromEntries(Object.keys(PEOPLE).map((id, i) => [LETTERS[10 + i], id]));

// The dates, as in "d-0229", and where each comes in the year.
export const DATES = DAYS.flatMap((n, m) => Array.from({ length: n }, (_, d) => `d-${String(m + 1).padStart(2, "0")}${String(d + 1).padStart(2, "0")}`));
export const pageOf = (day) => `d-${day.slice(5, 7)}${day.slice(8, 10)}`; // of a day such as "2026-12-31"
export const dateOf = (id) => ({ day: Number(id.slice(4)), month: MONTHS[Number(id.slice(2, 4)) - 1] });

// Each number is a letter: quarters of a step, from half a step outside the town.
const num = (c) => (LETTERS.indexOf(c) - 2) / 4;
const pairs = (s, n = 2) => Array.from({ length: s.length / n }, (_, i) => [...s.slice(i * n, i * n + n)].map(num));
// A page is made of parts with a dot between: the bells, the clock and the towers,
// the walls, the people, the answer, and whatever else the town has.
export function read(id, page) {
  const [bells, places, walls, people, answer, ...more] = page.split(".");
  const [clock, ...towers] = pairs(places);
  const sizes = (list) => list.map(([x, y, w, h]) => [x, y, w + 0.5, h + 0.5]);
  const night = answer.length > bells.length * 2;
  const rest = {
    walls: sizes(pairs(walls, 4)), clock, towers,
    houses: people.split(",").map((p) => {
      const how = p.slice(3, night ? 6 : 4);
      const walk = pairs(p.slice(night ? 6 : 4));
      return { place: pairs(p.slice(0, 2))[0], who: NAMES[p[2]], ...(night ? { night: how } : { asleep: how === "z" }), ...(walk.length && { walk }) };
    }),
    answer: [...bells].map((_, i) => { const [tower, ...late] = [...answer.slice((i * answer.length) / bells.length, ((i + 1) * answer.length) / bells.length)].map((c) => LETTERS.indexOf(c)); return [tower, night ? late.map((n) => n / 2) : late[0] / 2]; }),
  };
  if (night) rest.hours = ["eleven", "one", "three"];
  for (const extra of more) {
    const s = extra.slice(1);
    if (extra[0] === "s") rest.snow = pairs(s, 3).map(([x, y, r]) => [x, y, r + 0.5]);
    if (extra[0] === "r") rest.river = { through: pairs(s.slice(0, 8)), wide: num(s[8]) + 0.5 };
    if (extra[0] === "2") [rest.second] = pairs(s);
    if (extra[0] === "c") [rest.cliff] = sizes(pairs(s, 4));
  }
  const { day, month } = dateOf(id);
  return town(id, `${day} ${month}`, bells, rest);
}
const made = new Map();
export function pageTown(id) {
  const i = DATES.indexOf(id);
  if (i < 0) return null;
  if (!made.has(id)) made.set(id, read(id, PAGES[i]));
  return made.get(id);
}
