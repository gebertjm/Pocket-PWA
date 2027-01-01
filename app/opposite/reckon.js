// The game's small sums, apart from everything that needs a screen.
import { nearTurn } from "./math.js";

export const OPENS = 8; // when the day begins
export const SHUTS = 19.2; // and when the light's gone
export const NIGHT = 20.6;

// What time it is, from how much of the day has gone (0 to 1).
export const hourOf = (clock) => OPENS + (SHUTS - OPENS) * clock;
// As it's written on a screen: 8:05, 12:40, 4:15.
export function clockText(hour) {
  const minutes = Math.round(hour * 60);
  return `${((Math.floor(minutes / 60) + 11) % 12) + 1}:${String(minutes % 60).padStart(2, "0")}`;
}
const NUMBERS = ["twelve", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven"];
const PARTS = { 0: "", 5: "five past", 10: "ten past", 15: "a quarter past", 20: "twenty past", 25: "twenty-five past", 30: "half past", 35: "twenty-five to", 40: "twenty to", 45: "a quarter to", 50: "ten to", 55: "five to" };
// As somebody would say it, to the nearest five minutes.
export function clockWords(hour) {
  const fives = Math.round((hour * 60) / 5) * 5;
  const past = fives % 60;
  const name = NUMBERS[Math.floor(fives / 60 + (past > 30 ? 1 : 0)) % 12];
  return past ? `${PARTS[past]} ${name}` : `${name} o’clock`;
}
// How far ahead a clock is: "2 h 25 min ahead".
export const aheadText = ([hours, minutes]) => (hours || minutes ? `${hours ? `${hours} h` : ""}${hours && minutes ? " " : ""}${minutes ? `${minutes} min` : ""} ahead` : "right");

// What the weather is on a day, from 0 (clear) to 1. About one day in four is grey.
export const cloudOn = (roll) => (roll < 0.24 ? 0.75 + roll : roll < 0.5 ? roll : 0.1);

// Which way round is shorter, from one position of the dial to another: -1, 0 or 1.
export const shortWay = (from, to) => ((to - from + 4) % 3) - 1;
// Where to look at the end, so that the card isn't over the lit windows. You may have got
// there by turning either way, and more than once.
export const aside = (yaw, by) => nearTurn(yaw, Math.PI + by);

// ---------- Walking ----------
// Everywhere that's clear of furniture in any room: along the window, down the left side, and
// in front of the side doors.
const CLEAR = [[[-1.5, 0.75], [1.2, 1.5]], [[-1.5, 0.75], [-1.05, 4.2]], [[0.85, 1.3], [1.45, 2.5]]];
const near = ([x, z], [[x0, z0], [x1, z1]]) => [Math.min(x1, Math.max(x0, x)), Math.min(z1, Math.max(z0, z))];
const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
// The nearest clear place to [x, z].
export const clearOf = (p) => CLEAR.map((box) => near(p, box)).reduce((a, b) => (gap(p, b) < gap(p, a) ? b : a));
// The way from one clear place to another, round the furniture: [[x, z], ...], with the end.
export function wayTo(from, to) {
  const part = ([x, z]) => (z <= 1.55 ? 0 : x < 0 ? 1 : 2);
  const [a, b] = [part(from), part(to)];
  const corner = { 1: [-1.2, 1.3], 2: [1.1, 1.35] };
  const way = [];
  if (a !== b) { if (a) way.push(corner[a]); if (b) way.push(corner[b]); }
  return [...way, to];
}
