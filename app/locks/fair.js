// The fair number of a lock: how many tries a careful player takes on average. It was worked out
// beforehand by a pretend one (scripts/locks/careful.mjs), who may be more patient than people are.
import { lockOf, numberOf } from "./rules.js";
import { FAIRS } from "./fairs.js";

const ORDERS = {};
function orders(pins) {
  return (ORDERS[pins] ??= Array.from({ length: pins }).reduce((all) => all.flatMap((so) => Array.from({ length: pins }, (_, p) => p).filter((p) => !so.includes(p)).map((p) => [...so, p])), [[]]));
}
// The least number of any lock that is this one with its pins in another order.
export function shapeOf(n) {
  const { pins, parts } = lockOf(n);
  return Math.min(...orders(pins).map((to) => numberOf({ pins, parts: parts.map(([kind, ...at]) => [kind, ...at.map((p) => to[p])]) })));
}
const FAIR = new Map(Object.entries(FAIRS).flatMap(([fair, list]) => list.split(" ").map((n) => [parseInt(n, 36), Number(fair)])));
const known = new Map();
// Undefined for a lock that can't be opened.
export function fairOf(n) {
  if (!known.has(n)) known.set(n, FAIR.get(shapeOf(n)));
  return known.get(n);
}
