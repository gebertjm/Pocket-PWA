// A flock, made from a number: its habits, its writing, what its forty birds ask for
// and the letter at the end. The same number always gives the same flock, so only the
// number is saved. Changing anything here changes flocks people are in the middle of,
// or have in their atlas: a unit test holds a few of them to what they are.
//
// There are two kinds of number. The flocks of 1.58.0 are below LATE, and never join
// words or change their numbers with the thing. Later ones are from LATE up. From SEEDS
// up are the advanced ones, which are made in deep.js.
import { deepKind, makeDeep } from "./deep.js"; // which uses what's here, but only once it's called
import { BIG, COUNTS, NOT, ONE, OTHER_THREE, OTHER_TWO, SEEDS, SMALL, SPLITS, WORDS, isJoined, read, say } from "./tongue.js";

export const DAYS = 5;
export const BIRDS = 8; // a day
export const LINES = 6; // in the letter
export const PAINTS = 6; // colour schemes, in stopover.css
export const SHAPES = 4; // kinds of bird, in shapes.js
export const LATE = 2 ** 30;
export { SEEDS };

export const rng = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const shuffle = (list, r) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// ---------- Writing ----------
// Three ways to write, and a symbol is a few marks from one of them: claw scratches,
// curls, or pecks along a line. `want` is how many lines and dots most have.
const MARKS = [
  { lines: ["M6 4V20", "M12 4V20", "M18 4V20", "M5 4L19 20", "M19 4L5 20", "M4 5H20", "M4 19H20", "M4 7L12 18L20 7", "M4 17L12 6L20 17"], dots: [[4, 12], [20, 12], [12, 3], [12, 21]], want: [2, 1] },
  { lines: ["M5 12A7 7 0 0 1 19 12", "M5 12A7 7 0 0 0 19 12", "M12 5A7 7 0 0 0 12 19", "M12 5A7 7 0 0 1 12 19", "M12 3V21", "M3 21Q7.5 15 12 21T21 21", "M5 3H19", "M3 12H21", "M5 3V12A7 7 0 0 0 19 12"], dots: [[12, 12], [4, 4], [20, 4], [20, 20]], want: [2, 1] },
  { lines: ["M4 21H20", "M4 4V20", "M20 4V20", "M4 20L20 4", "M4 3H20", "M12 3V21"], dots: [[7, 7], [12, 7], [17, 7], [7, 12], [17, 12], [7, 17], [12, 17], [17, 17]], want: [1, 3] },
];
export const SCRIPTS = MARKS.length;

const choose = (list, k) => (k === 0 ? [[]] : list.flatMap((x, i) => choose(list.slice(i + 1), k - 1).map((rest) => [x, ...rest])));
// Nothing but uprights, or nothing but level lines, looks like a number.
const tally = (lines) => lines.every((d) => /^M[\d.]+ [\d.]+V/.test(d)) || lines.every((d) => /^M[\d.]+ [\d.]+H/.test(d));

// Every symbol a style can make, as lists of marks: lines by number, dots from 100.
const DOT = 100;
const POOLS = MARKS.map(({ lines, dots, want: [l, d] }, style) => {
  const mixes = style === 2 ? [[l, d], [l, d - 1], [l + 1, d - 1], [l + 1, 0]] : [[l, d], [l, 0], [l - 1, d], [l + 1, 0]];
  const all = [];
  for (const [a, b] of mixes) {
    for (const some of choose(lines.map((_, i) => i), a)) {
      if (!b && tally(some.map((i) => lines[i]))) continue;
      for (const few of choose(dots.map((_, i) => DOT + i), b)) all.push([...some, ...few]);
    }
  }
  return all;
});
const linesOf = (symbol) => symbol.filter((x) => x < DOT);
const apart = (a, b) => a.filter((x) => !b.includes(x)).length + b.filter((x) => !a.includes(x)).length - (linesOf(a).join() === linesOf(b).join() ? 1.5 : 0);

// Sixteen symbols, as far apart as they can be had.
export function writing(style, r, many = WORDS.length) {
  const { lines, dots } = MARKS[style];
  const pool = shuffle(POOLS[style], r);
  const out = [];
  for (let need = 4; out.length < many; need -= 0.5) {
    for (const c of pool) if (out.length < many && out.every((o) => apart(o, c) >= need)) out.push(c);
  }
  return out.map((c) => ({ d: linesOf(c).map((x) => lines[x]).join(""), dots: c.filter((x) => x >= DOT).map((x) => dots[x - DOT]) }));
}

// Marks that go on another symbol, in the space over it (from -9 to -2) or, moved down,
// under it: a ring, two rings, a zigzag, a cross and a lid. No way of writing has a
// stroke like them, and the two a flock has are never alike.
export const JOINED = ["M9.2 -5.5a2.8 2.8 0 1 1 5.6 0a2.8 2.8 0 1 1 -5.6 0", "M5.2 -5.5a2.6 2.6 0 1 1 5.2 0a2.6 2.6 0 1 1 -5.2 0M13.6 -5.5a2.6 2.6 0 1 1 5.2 0a2.6 2.6 0 1 1 -5.2 0", "M4 -3L8 -8L12 -3L16 -8L20 -3", "M9 -8.5L15 -2.5M15 -8.5L9 -2.5", "M5 -2.5V-7.5H19V-2.5"];
export const ENDINGS = ["ka", "ti", "no", "mu", "esh", "ek", "un", "ri"];
export const DOWN = 35;

// What each symbol sounds like. A flock keeps to one row.
export const SOUNDS = [
  "mir kel olo ime bas tovi ren sul dak piro nem yala fen garu het wiso lorn abi tek sima ulo ruv dela nok",
  "chak twee prit koo zip whit krr tsee pok jeer wick skree tuk peep chur hoo tirra pli kwek siu yip trr wheo dit",
  "zum ondo ilka vosh tamp erul gwin sef urra lomi dresh ayo kipp quen bexa oom thane iru morv ellu zeb hask onni jarl",
  "saa wen ohi muu tali eno fiu roa keh lau nio vai sey puo hali awe tui moa ile heo rua oti fae neh",
].map((row) => row.split(" "));

const FIRST = ["Ash", "Reed", "Salt", "Frost", "Copper", "Marsh", "Thistle", "Slate", "Amber", "Fen", "Harbour", "Willow", "Cinder", "Bramble", "Loam", "Tide"];
const LAST = ["wings", "tails", "backs", "throats"];
export const one = (list, r) => list[Math.floor(r() * list.length)];

// What can be told of a flock without making it, to choose one unlike the last.
export function kindOf(seed) {
  if (seed >= SEEDS) return deepKind(seed);
  const r = rng(seed);
  if (seed >= LATE) return lateKind(r);
  const habits = { want: r() < 0.5, num: r() < 0.5, size: r() < 0.5, not: r() < 0.5, count: one(COUNTS.slice(0, 3), r) };
  return look(habits, r);
}
function look(habits, r) {
  return { habits, script: Math.floor(r() * SCRIPTS), paint: Math.floor(r() * PAINTS), shape: Math.floor(r() * SHAPES), name: `${one(FIRST, r)}${one(LAST, r)}` };
}

export function lateKind(r) {
  const join = one(["", "", "size", "size", "not"], r);
  const [want, num, size, not] = [0, 0, 0, 0].map(() => r() < 0.5);
  const count = one(COUNTS, r);
  const split = one(Object.keys(SPLITS), r);
  return look({ want, num, size: size || join === "size", not: not || join === "not", count, join, split: count === "kind" ? split : "" }, r);
}

// ---------- The week ----------
// A day's eight birds: a thing each, with the numbers, sizes and refusals dealt out.
export function deal(r, goods, numbers, sizes, refusals) {
  const things = shuffle(goods, r);
  const n = shuffle(numbers, r);
  const z = shuffle(sizes, r);
  return shuffle(things.map((g, i) => (i < refusals ? { g, n: 0, z: 0, not: true } : { g, n: n[i - refusals] ?? 0, z: z[i - refusals] ?? 0, not: false })), r);
}

// The same where numbers change with the thing: each kind of thing is given twos and
// threes in turn, so that all four words come up. `blanks` of the commoner kind go
// without a number.
export function dealKinds(r, goods, split, blanks, sizes = [], refusals = 0) {
  const things = shuffle(goods, r);
  const said = things.slice(refusals);
  const z = shuffle([...sizes, ...Array(said.length - sizes.length).fill(0)], r);
  const kinds = [said.filter((g) => SPLITS[split].includes(g)), said.filter((g) => !SPLITS[split].includes(g))];
  const big = kinds[0].length > kinds[1].length ? 0 : 1;
  const birds = kinds.flatMap((kind, i) => {
    const from = r() < 0.5 ? 2 : 3;
    return kind.map((g, k) => ({ g, n: i === big && k < blanks ? 0 : k % 2 ? 5 - from : from, not: false }));
  });
  return shuffle([...things.slice(0, refusals).map((g) => ({ g, n: 0, z: 0, not: true })), ...birds.map((m, i) => ({ g: m.g, n: m.n, z: z[i], not: false }))], r);
}

export function makeFlock(seed) {
  if (seed >= SEEDS) return makeDeep(seed);
  const kind = kindOf(seed);
  const r = rng(seed ^ 0x5bd1e995);
  const old = [0, 1, 2, 3];
  const young = [4, 5, 6, 7];
  const all = [...old, ...young];
  const some = (list, k) => shuffle(list, r).slice(0, k);
  const kinds = kind.habits.count === "kind";
  const symbolOf = shuffle(WORDS.map((_, i) => i), r); // word to symbol
  // No words for one and four leaves two symbols for the other two and three.
  if (kinds) [symbolOf[OTHER_TWO], symbolOf[OTHER_THREE]] = [symbolOf[ONE], symbolOf[ONE + 3]];
  const wordOf = [];
  symbolOf.forEach((s, w) => { wordOf[s] = w; });
  const days = kinds ? [
    deal(r, [...old, ...old], [], [], 0),
    dealKinds(r, [...old, ...old], kind.habits.split, 1),
    dealKinds(r, [...young, ...some(young, 2), ...some(old, 2)], kind.habits.split, 2),
    dealKinds(r, all, kind.habits.split, 1, [BIG, BIG, SMALL, SMALL], 2),
    dealKinds(r, all, kind.habits.split, 0, [BIG, BIG, SMALL, SMALL, SMALL], 2),
  ] : [
    deal(r, [...old, ...old], [], [], 0),
    deal(r, [...old, ...old], [0, 1, 2, 3, 4, 2, 3, 4], [], 0),
    deal(r, [...young, ...some(young, 2), ...some(old, 2)], [0, 0, 0, 1, 2, 3, 4, 2], [], 0),
    deal(r, all, [0, 0, 1, 2, 3, 4], [BIG, BIG, SMALL, SMALL, 0, 0], 2),
    deal(r, all, [0, 1, 2, 3, 4, 3], [BIG, BIG, SMALL, SMALL, SMALL, 0], 2),
  ];
  const numbers = shuffle([1, 2, 3, 4, 2, 0], r);
  const sizes = shuffle([BIG, SMALL, BIG, SMALL, 0, 0], r);
  const letter = kinds ? dealKinds(r, some(all, LINES), kind.habits.split, 1, [BIG, BIG, SMALL, SMALL]) : some(all, LINES).map((g, i) => ({ g, n: numbers[i], z: sizes[i], not: false }));
  const sounds = shuffle(one(SOUNDS, r), r).slice(0, WORDS.length);
  const glyphs = writing(kind.script, r);
  if (kind.habits.join) {
    const drawn = shuffle(JOINED, r);
    const ends = shuffle(ENDINGS, r);
    const under = r() < 0.5;
    for (const w of [BIG, SMALL, NOT].filter((x) => isJoined(x, kind.habits))) {
      const s = symbolOf[w];
      glyphs[s] = { d: drawn.pop(), dots: [], joins: true, down: under ? DOWN : 0 };
      sounds[s] = ends.pop();
    }
  }
  return {
    seed, ...kind, days, letter, symbolOf, wordOf, sounds, glyphs,
    // Whether a symbol is a mark that goes on the one before it.
    joins: (s) => Boolean(glyphs[s]?.joins),
    // What is meant, as this flock says it: a list of symbols.
    phrase: (m) => say(m, kind.habits).map((w) => symbolOf[w]),
    // What a list of symbols means to this flock, or undefined.
    hear: (symbols) => read(symbols.map((s) => wordOf[s]), kind.habits),
  };
}
