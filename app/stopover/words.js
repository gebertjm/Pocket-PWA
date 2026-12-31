// What Stopover says, in plain words.
import { BIG, GOODS, NOT, ONE, SMALL, WANT, WORDS, plain } from "./tongue.js";
import { MATCH, MATCH_TOO, MINE, POLITE, SHORE, YOURS } from "./deep.js";
import { answerTo, asOffer, nameOf } from "./week.js";

const MANY = ["seeds", "crusts", "berries", "strings", "buttons", "twigs", "caps", "shells"];
export const NUMBERS = ["", "one", "two", "three", "four"];
export const cap = (text) => text[0].toUpperCase() + text.slice(1);

// "three small seeds"
export function thing({ g, n, z }) {
  const many = (n || 1) > 1;
  return `${NUMBERS[n || 1]} ${z ? `${WORDS[z]} ` : ""}${many ? MANY[g] : WORDS[g]}`;
}

// The same with how it's asked for or offered, and from where.
export const wholeThing = (o) => `${thing(o)}${o.own ? `, from ${o.own === MINE ? "their box" : "your shelf"}` : ""}${o.polite ? ", politely" : ""}`;
const faults = (a) => [a.few && "too few", a.many && "too many", a.size && "wrong size", a.curt && "too plain", a.grand && "too polite", a.whose && "from the wrong place"].filter(Boolean);

// What a bird does, and what that says.
export function doing(answer) {
  if (answer.ok) return "It bobs twice and pays.";
  if (answer.back) return "It turns its back. That’s the one thing it didn’t want.";
  if (answer.thing) return "It tilts its head. Wrong thing.";
  if (answer.curt || answer.grand || answer.whose) {
    const does = answer.few ? "holds out a foot" : answer.many ? "nudges some back" : answer.size ? "turns it over and gives it back" : answer.curt ? "ruffles its feathers" : answer.grand ? "looks round to see who you mean" : "looks past you";
    const [first, ...rest] = faults(answer);
    return `It ${does}. ${cap([first, ...rest].join(", "))}.`;
  }
  const size = answer.size ? ", and the wrong size" : "";
  if (answer.few) return `It holds out a foot. Too few${size}.`;
  if (answer.many) return `It nudges some back. Too many${size}.`;
  return "It turns it over and gives it back. Right number, wrong size.";
}
// The same for a list: "Two seeds: too few."
export function inShort(m, offer) {
  const a = answerTo(m, offer);
  const says = a.ok ? "pleased" : a.back ? "the one thing it didn’t want" : a.thing ? "wrong thing" : faults(a).join(", ");
  return `${cap(wholeThing(asOffer(offer)))}: ${says}.`;
}

// What an order brought. `came` is from week.js. "My" and "your" were the player's words
// if they wrote it, and the flock's if they pointed.
export function brought(came, pointed = false) {
  if (!came) return "You didn’t order anything.";
  if (!came.m) return "Nothing came. They couldn’t make sense of it.";
  if (came.m.not) return `One of everything came, except ${MANY[came.m.g]}.`;
  const { own, polite, odd } = came.m;
  const where = !own ? "" : (own === MINE) === !pointed ? ", off your own shelf" : ", out of their own bags";
  return `${cap(thing(came.m))} came${where}.${polite ? " They were pleased to be asked so politely." : ""}${odd ? " They smiled at the way you said it." : ""}`;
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

// And what else there is with an advanced flock, by the day it begins.
export const deepNews = (flock, day) => {
  const { on = [] } = flock.habits;
  const [a, b, c] = flock.regulars?.map((x) => x.name) ?? [];
  return [
    ["match", 0, "Everything has an ending here. You’ll hear them before you know what they’re for."],
    ["shore", 1, "Birds in scarves have come up from the shore. They share most words with the rest but not all, and they put one thing the other way round."],
    ["liar", 1, `From today three regulars come every day: ${a}, ${b} and ${c}. One of them never wants what it asks for, and will take anything else.`],
    ["built", 2, "This flock hasn’t a word for everything. Two of the new things are called by two old words put together."],
    ["manners", 2, "You can make an offer politely now. Some birds speak politely and want it back, and the rest don’t like a fuss."],
    ["mine", 2, "Under the counter is a box of things they left with you last time. You can offer from that or from your shelf, and some birds mind which."],
  ].filter(([t, from]) => on.includes(t) && from === day).map(([, , text]) => text);
};
// What each of those is, for choosing them.
export const EXTRAS = {
  manners: ["Manners", "Some birds speak politely, and expect it back."],
  shore: ["Two dialects", "Birds from the shore have some words and an order of their own."],
  mine: ["Yours and mine", "“My” and “your” change places with whoever is speaking."],
  liar: ["A liar", "Three regulars come every day, and one never means what it says."],
  match: ["Words that match", "Things have endings, and other words take the same one."],
  built: ["Words made of words", "Some things are only called by two others put together."],
};
export const extrasText = (on) => { const all = on.map((t) => EXTRAS[t][0].toLowerCase()); return all.length > 1 ? `${all.slice(0, -1).join(", ")} and ${all.at(-1)}` : all[0]; };
// Who says something, where that matters.
export const speaker = (flock, m) => {
  const name = m.who === undefined ? "" : flock.regulars[m.who].name;
  return m.shore ? (name ? `${name}, from the shore` : "A shore bird") : name;
};

// The words that could have come up by a day, as the notebook offers them.
export const wordsBy = (day, on = []) => [
  ...Array.from({ length: day > 1 ? GOODS : 4 }, (_, g) => g),
  WANT, ONE,
  ...(day > 0 ? [ONE + 1, ONE + 2, ONE + 3] : []),
  ...(day > 2 ? [BIG, SMALL, NOT] : []),
  ...(on.includes("manners") && day > 1 ? [POLITE] : []),
  ...(on.includes("mine") && day > 1 ? [MINE, YOURS] : []),
  ...(on.includes("match") ? [MATCH] : []),
];

// What a word means, as a flock's dictionary puts it.
const KINDS = { food: "food", round: "round things" };
const WHICH = { food: "seeds, crusts and berries", round: "berries, buttons and caps" };
const listed = (all) => (all.length > 1 ? `${all.slice(0, -1).join(", ")} and ${all.at(-1)}` : all[0]);
export function meaningOf(w, { count, split, shore, match }) {
  if (w >= SHORE) return `${WORDS[shore.goods[w - SHORE]]}, to shore birds`;
  if (w === MATCH || w === MATCH_TOO) return `goes with ${listed(MANY.filter((_, g) => match[g] === w))}`;
  if (w >= POLITE) return nameOf(w);
  if (shore?.goods.includes(w)) return `${WORDS[w]}, to the others`;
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
// The advanced ones, each with the rule it's marked by (rules.js), if there is one.
export function deepHabits({ habits: h, regulars }) {
  if (!h.on) return [];
  const all = {
    manners: ["polite", `Polite birds say so ${h.polite ? "last" : "first"}, and want it back.`],
    shore: ["shore", h.shore && `Shore birds put ${h.shore.flip === "want" ? `“want” ${h.want ? "first" : "last"}` : `numbers ${h.num ? "before" : "after"} the thing`}, and have words of their own for ${listed(h.shore.goods.map((g) => MANY[g]))}.`],
    mine: ["own", `“My” and “your” go ${h.own ? "after" : "before"} the thing, and belong to whoever is speaking.`],
    liar: ["liar", `${regulars[h.liar]?.name} never wanted what it asked for.`],
    match: ["", "Everything takes one of two endings, and a size takes the same one. By itself an ending means nothing."],
    built: ["", h.built && `They’ve no word for ${listed(Object.entries(h.built).map(([g, [a, b]]) => `${MANY[g]}, and say “${WORDS[a]} ${WORDS[b]}”`))}.`],
  };
  return h.on.map((t) => ({ trait: t, key: all[t][0], text: all[t][1] }));
}
// The ways of speaking the atlas counts, in the order they turn up in WAYS (fair.js).
export const WAY_NAMES = { words: "A word for each number", twice: "Two is the thing said twice", adding: "Counting by adding", kind: "Numbers that change with the thing", joined: "Marks instead of words" };

// The player's own rules: what each is about, and what it can be.
export const RULE_NAMES = { want: "Where “want” goes", num: "Where numbers go", size: "Where sizes go", not: "Where “not” goes", count: "How they count", polite: "Where the polite word goes", own: "Where “my” and “your” go", shore: "What shore birds turn round", liar: "Who never means it" };
export function ruleText(key, value, flock) {
  if (key === "liar") return flock.regulars[value].name;
  if (key === "shore") return value === "want" ? "Where “want” goes" : "Where numbers go";
  if (key === "count") return value === "other" ? "Some other way" : WAY_NAMES[value];
  if (value === 2) return "A mark on the thing";
  return key === "want" || key === "polite" ? ["First", "Last"][value] : ["Before the thing", "After the thing"][value];
}

export const VERDICTS = ["Not one line was right.", "One line was right.", "Two lines were right.", "Half of it was right.", "Four lines were right.", "All but one was right.", "Every line was right."];
