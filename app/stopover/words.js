// What Stopover says, in plain words.
import { BIG, GOODS, NOT, ONE, SMALL, WANT, WORDS, plain } from "./tongue.js";
import { answerTo, asOffer } from "./week.js";

const MANY = ["seeds", "crusts", "berries", "strings", "buttons", "twigs", "caps", "shells"];
export const NUMBERS = ["", "one", "two", "three", "four"];
export const cap = (text) => text[0].toUpperCase() + text.slice(1);

// "three small seeds"
export function thing({ g, n, z }) {
  const many = (n || 1) > 1;
  return `${NUMBERS[n || 1]} ${z ? `${WORDS[z]} ` : ""}${many ? MANY[g] : WORDS[g]}`;
}

// What a bird does, and what that says.
export function doing(answer) {
  if (answer.ok) return "It bobs twice and pays.";
  if (answer.back) return "It turns its back. That’s the one thing it didn’t want.";
  if (answer.thing) return "It tilts its head. Wrong thing.";
  const size = answer.size ? ", and the wrong size" : "";
  if (answer.few) return `It holds out a foot. Too few${size}.`;
  if (answer.many) return `It nudges some back. Too many${size}.`;
  return "It turns it over and gives it back. Right number, wrong size.";
}
// The same for a list: "Two seeds: too few."
export function inShort(m, offer) {
  const a = answerTo(m, offer);
  const says = a.ok ? "pleased" : a.back ? "the one thing it didn’t want" : a.thing ? "wrong thing" : `${[a.few && "too few", a.many && "too many", a.size && "wrong size"].filter(Boolean).join(", ")}`;
  return `${cap(thing(asOffer(offer)))}: ${says}.`;
}

// What an order brought. `came` is from week.js.
export function brought(came) {
  if (!came) return "You didn’t order anything.";
  if (!came.m) return "Nothing came. They couldn’t make sense of it.";
  if (came.m.not) return `One of everything came, except ${MANY[came.m.g]}.`;
  return `${cap(thing(came.m))} came.`;
}

// Each morning's news. The first line is for the first day of any flock.
export const NEWS = [
  "Today every bird wants just one thing: a seed, a crust, a berry or a string.",
  "Today some birds say how many. Nobody wants more than four.",
  "Four more things on the stall today: buttons, twigs, caps and shells.",
  "Everything now comes big or small, and some birds mind which. A few will take anything except one thing.",
  "The last day, and nothing new. They leave tonight, and a letter will come.",
];
export const HOW = [
  "Each bird says what it wants, in its own language. Put something on the tray and watch what it does.",
  "You get two tries with each bird. Then it flies on.",
  "Tap a symbol to write down what you think it means. Nobody will say if you’re right.",
  "Each evening, order one line of stock in their language. What comes is what you said, not what you meant. Twice in their stay you can point at something instead, and hear how they say it.",
  "On the last day a letter comes, and you pack a crate from it.",
];

// The words that could have come up by a day, as the notebook offers them.
export const wordsBy = (day) => [
  ...Array.from({ length: day > 1 ? GOODS : 4 }, (_, g) => g),
  WANT, ONE,
  ...(day > 0 ? [ONE + 1, ONE + 2, ONE + 3] : []),
  ...(day > 2 ? [BIG, SMALL, NOT] : []),
];

// What a word means, as a flock's dictionary puts it.
const KINDS = { food: "food", round: "round things" };
const WHICH = { food: "seeds, crusts and berries", round: "berries, buttons and caps" };
export function meaningOf(w, { count, split }) {
  const word = WORDS[plain(w)];
  if (w !== plain(w)) return `${word}, for anything else`;
  return count === "kind" && w >= ONE && w < WANT ? `${word}, for ${KINDS[split]}` : word;
}

// Their habits, told at the end.
export function habitsOf({ want, num, size, not, count, join = "", split = "" }) {
  const side = (after) => (after ? "after" : "before");
  return [
    `“Want” comes ${want ? "last" : "first"}.`,
    `Numbers go ${side(num)} the thing.`,
    join === "size" ? "“Big” and “small” are marks on the thing, not symbols of their own." : `Sizes go ${side(size)} the thing.`,
    join === "not" ? "“Not” is a mark on the thing, not a symbol of its own." : `“Not” goes ${side(not)} the thing.`,
    { words: "Each number has a word of its own.", twice: "Two is said by naming the thing twice.", adding: "They count by adding. Three is “two one”, and four is “two two”.", kind: `Two and three change with the thing. ${KINDS[split] ? cap(KINDS[split]) : ""} (${WHICH[split]}) have their own, and everything else has others. They never say one or four.` }[count],
  ];
}
// The ways of speaking the atlas counts, in the order they turn up in WAYS (fair.js).
export const WAY_NAMES = { words: "A word for each number", twice: "Two is the thing said twice", adding: "Counting by adding", kind: "Numbers that change with the thing", joined: "Marks instead of words" };

// The player's own rules: what each is about, and what it can be.
export const RULE_NAMES = { want: "Where “want” goes", num: "Where numbers go", size: "Where sizes go", not: "Where “not” goes", count: "How they count" };
export function ruleText(key, value) {
  if (key === "count") return value === "other" ? "Some other way" : WAY_NAMES[value];
  if (value === 2) return "A mark on the thing";
  return key === "want" ? ["First", "Last"][value] : ["Before the thing", "After the thing"][value];
}

export const VERDICTS = ["Not one line was right.", "One line was right.", "Two lines were right.", "Half of it was right.", "Four lines were right.", "All but one was right.", "Every line was right."];
