// The player's own rules for a flock's language: where each word goes and how it counts.
// Like their guesses, nobody says if they're right until the crate is sealed. Pure.
import { COUNTS, say } from "./tongue.js";
import { nameOf } from "./week.js";

// Each rule, the first day it can be told, and what it can be: 0 before the thing (or
// first), 1 after it (or last), 2 a mark on it.
export const RULES = [["want", 0], ["num", 1], ["size", 3], ["not", 3], ["count", 1]];
// And for each thing an advanced flock may have.
const MORE = { manners: ["polite", 2], shore: ["shore", 1], mine: ["own", 2], liar: ["liar", 1] };
export const rulesOf = (flock) => [...RULES, ...(flock.habits.on ?? []).map((t) => MORE[t]).filter(Boolean)];

// What can be chosen for a rule. Ways of speaking the player hasn't met aren't named:
// "other" stands for them. `ways` are those met before this flock.
export function choicesFor(key, { ways, marked }) {
  if (key === "count") return ["words", ...COUNTS.filter((c) => c !== "words" && ways.includes(c)), "other"];
  if (key === "shore") return ["want", "num"];
  if (key === "liar") return [0, 1, 2];
  return [0, 1, ...((key === "size" || key === "not") && (marked || ways.includes("joined")) ? [2] : [])];
}
// Whether a rule is right. "Other" is, when the real one couldn't be chosen.
export const truthOf = (key, habits) => (key === "count" ? habits.count : key === "shore" ? habits.shore.flip : key === "liar" ? habits.liar : (key === "size" || key === "not") && habits.join === key ? 2 : Number(habits[key]));
export function isRule(key, value, flock, ways) {
  const truth = truthOf(key, flock.habits);
  return value === truth || (value === "other" && !choicesFor("count", { ways }).includes(truth));
}

// What the rules make of a meaning: its words in order, each with the symbol the player
// has for it, or null. Null altogether while a rule it needs hasn't been written down.
export function line(rules, guess, m) {
  const needs = ["want", ...(m.n ? ["num", "count"] : []), ...(m.z ? ["size"] : [])];
  if (needs.some((key) => rules[key] === undefined)) return null;
  const count = rules.count === "twice" || rules.count === "adding" ? rules.count : "words";
  const habits = { want: rules.want === 1, num: rules.num === 1, size: rules.size > 0, not: rules.not > 0, count, join: rules.size === 2 ? "size" : "" };
  const meant = (w) => Object.keys(guess).filter((s) => guess[s].words.length === 1 ? guess[s].words[0] === w && !guess[s].own.trim() : !guess[s].words.length && guess[s].own.trim().toLowerCase() === nameOf(w));
  return say(m, habits).map((w) => { const all = meant(w); return { w, s: all.length === 1 ? Number(all[0]) : null }; });
}
