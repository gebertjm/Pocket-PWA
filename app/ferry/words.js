// What Last Ferry says. Who's who is by the names in rules.js.
import { KINDS } from "./rules.js";

export const cap = (s) => s[0].toUpperCase() + s.slice(1);
export const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const coins = (n) => count(n, "coin");
export const a = (kind) => `${/^[aeiou]/.test(kind) ? "an" : "a"} ${kind}`;

export const WHO = {
  twin: "Pays 1, or 4 beside another twin.",
  goose: "Pays 3. Nobody beside it pays, except another goose.",
  goat: "Pays 4. If another goat is aboard they fight, and 3 drops come in.",
  clerk: "Pays 2, no fuss.",
  fiddler: "Pays 1 for each passenger beside them.",
  smuggler: "Pays 6, or nothing if an inspector is aboard.",
  inspector: "Pays 2. Calms geese beside them, and any goat you seat beside them.",
  gambler: "Pays 1 for every gambler aboard, themselves too.",
  sleeper: "Pays 5, and takes two seats side by side.",
  smith: "Pays 5, and is very heavy.",
};
export const manyOf = (n, kind) => count(n, kind, kind === "goose" ? "geese" : undefined);
export const SIZES = ["small", "middling", "big"];
export const WATERS = ["calm", "choppy", "rough"];
export const LOST_TO = { wave: "a wave", goats: "a goat fight", lean: "the lean" };
export const SEAT_NAMES = ["far left", "left", "middle", "right", "far right"];

export const HOW = [
  "People queue on the quay, and you see only an outline of who’s next. Find each of them a seat.",
  "Then choose: cast off with the fares you have, or wait for one more. Three crossings make a night.",
  "The boat leans towards the heavier side. Lean too far and water comes in. So does a wave, now and then, while you wait.",
  "Four drops of water lose the crossing, and every fare on it.",
];
export const RULES = [
  ["One seat, then one choice.", "After each passenger, cast off and keep the fares, or wait for one more. Three crossings make a night."],
  ["Leaning lets water in.", "Weight counts double in an outside seat and not at all in the middle. A light boat can lean 6. Every 4 of weight aboard takes 1 off that."],
  ["Four drops lose the crossing,", "and every fare on it. Each step past the safe lean is a drop whenever somebody sits. The four boxes under the boat show what let each drop in."],
  ["Waves come when you wait:", "1 in 12 on the first crossing, 1 in 8 on the second, 1 in 5 on the third. A wave brings a drop, and one more for every 3 of lean."],
  ["A fuller boat pays more.", "From the eighth passenger on, each adds 3 coins on top of their fare."],
  ["“Beside” means", "left, right, in front or behind. Nobody is turned away, and nobody changes seat."],
];

// How the boat sits, and how much more it can take.
export const leaning = (lean) => (lean ? `leans ${Math.abs(lean)} ${lean < 0 ? "left" : "right"}` : "level");
export const bears = (most) => (most > 0 ? `safe up to ${most}` : most ? "too heavy" : "must be level");

const CAUSE = { wave: "A wave", goats: "The goats fought", lean: "The boat dipped" };
export const cameIn = (drops) => `${CAUSE[drops.includes("goats") ? "goats" : drops[0]]}: ${count(drops.length, "drop")} in.`;
export const atStake = (left, pot) => `${left === 1 ? "One more loses" : `${left} more lose`} all ${coins(pot)}.`;

// Who's on the quay by size, smallest first, for the list of everybody.
export const EVERYBODY = Object.keys(WHO).sort((x, y) => KINDS[x].size - KINDS[y].size);
