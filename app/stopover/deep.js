// Advanced flocks: the same week, with any mix of six more things a language can do.
//   manners   some birds speak politely, and want it back
//   shore     birds from the shore have three words and one habit of their own
//   mine      "my" and "your", said from where the speaker stands
//   liar      three regulars come every day, and one never wants what it asks for
//   match     every thing takes one of two endings, and a size takes the same one
//   built     two of the things have no word, only two others put together
// The mix is part of the flock's number: SEEDS times the mix, plus a number like any
// other flock's. As in flock.js, changing anything here changes flocks people have.
import { BIG, FROM, GOODS, MOST, NOT, ONE, OTHER_THREE, OTHER_TWO, SEEDS, SMALL, SPLITS, WANT, WORDS, isJoined, plain, react } from "./tongue.js";
import { DOWN, ENDINGS, JOINED, LINES, SOUNDS, deal, dealKinds, lateKind, one, rng, shuffle, writing } from "./flock.js";

export const TRAITS = ["manners", "shore", "mine", "liar", "match", "built"];
export const MIXES = 2 ** TRAITS.length;
export const DEEP_SEEDS = SEEDS * MIXES;
export const mixOf = (seed) => Math.floor(seed / SEEDS);
export const traitsOf = (seed) => TRAITS.filter((_, i) => (mixOf(seed) >> i) & 1);
export const isDeep = (seed) => seed >= SEEDS;
export const mixFor = (traits) => TRAITS.reduce((n, t, i) => n + (traits.includes(t) ? 2 ** i : 0), 0);

// More words, after the second ones for two and three.
export const POLITE = 18;
export const MINE = 19; // the speaker's
export const YOURS = 20; // and the listener's
export const MATCH = 21; // an ending that says nothing but what it goes with
export const MATCH_TOO = 22;
export const SHORE = 23; // the shore's words for three things, in the order of `shore.goods`
export const MOST_SYMBOLS = 24;
export const DEEP_FROM = [...FROM, 2, 2, 2, 0, 0];
export const FLIPS = ["want", "num"]; // what the shore may put on the other side
export const REGULARS = 3;
const NAMES = ["Pim", "Odo", "Nib", "Fenn", "Tuck", "Bray", "Mott", "Sorrel", "Quill", "Dabb", "Hob", "Lark"];
// Things that can be said with two others, which are always among the first four.
const BUILT = [[4, [3, 0]], [4, [3, 1]], [5, [3, 1]], [5, [1, 3]], [6, [1, 2]], [6, [2, 1]], [7, [0, 1]], [7, [2, 0]]];
const AT_ONCE = 6; // symbols a bird says, not counting marks: what a small phone has room for

export function deepKind(seed) {
  const on = traitsOf(seed);
  const has = (t) => on.includes(t);
  const r = rng((seed % SEEDS) ^ Math.imul(mixOf(seed), 0x9e3779b1));
  const kind = lateKind(r);
  const h = kind.habits;
  // Two marks can't go on one symbol, and "string seed string seed" is too much to say.
  if (has("match")) h.join = "";
  if (has("built") && h.count === "twice") h.count = "words";
  h.on = on;
  if (has("manners")) h.polite = r() < 0.5;
  if (has("mine")) h.own = r() < 0.5;
  if (has("match")) { const some = shuffle([0, 1, 2, 3], r).slice(0, 2); const young = shuffle([4, 5, 6, 7], r).slice(0, 2); h.match = Array.from({ length: GOODS }, (_, g) => (some.includes(g) || young.includes(g) ? MATCH : MATCH_TOO)); }
  if (has("built")) { const [a, wa] = one(BUILT, r); const [b, wb] = one(BUILT.filter(([g, w]) => g !== a && w.join() !== wa.join()), r); h.built = { [a]: wa, [b]: wb }; }
  // Only the first four things are asked for often enough to be heard both ways.
  if (has("shore")) h.shore = { flip: one(FLIPS, r), goods: shuffle([0, 1, 2, 3], r).slice(0, 3) };
  if (has("liar")) h.liar = Math.floor(r() * REGULARS);
  return kind;
}

// What is meant is as in tongue.js, with `polite`, `own` (MINE, YOURS or 0), and `shore`
// for a bird from there. This is it as a list of words, or null.
export function sayDeep(m, h) {
  if (h.count === "kind" && (m.n === 1 || m.n === MOST)) return null;
  const side = (key) => (m.shore && h.shore.flip === key ? !h[key] : h[key]);
  const put = (key, words) => { said = side(key) ? [...said, ...words] : [...words, ...said]; };
  const word = (g) => { const i = m.shore ? h.shore.goods.indexOf(g) : -1; return i < 0 ? g : SHORE + i; };
  const mark = h.match ? [h.match[m.g]] : [];
  const thing = [...(h.built?.[m.g] ?? [m.g]).map(word), ...mark];
  const twice = h.count === "twice" && m.n === 2;
  let said = twice ? [...thing, ...thing] : thing;
  if (m.z) put("size", [m.z, ...mark]);
  if (m.n && !twice) put("num", h.count === "adding" && m.n > 2 ? [ONE + 1, ONE + m.n - 3] : h.count === "kind" && !SPLITS[h.split].includes(m.g) ? [OTHER_TWO + m.n - 2] : [ONE + m.n - 1]);
  if (m.own) put("own", [m.own]);
  if (m.not) put("not", [NOT]);
  put("want", [WANT]);
  if (m.polite) put("polite", [POLITE]);
  return said;
}

// How a bird answers an offer that may also be made politely, and from one place or the
// other: { polite, own }. One that lies wants anything but what it says.
export function reactDeep(m, o) {
  if (m.lies) return { ok: o.g !== m.g, back: o.g === m.g };
  const answer = react(m, o);
  if (m.not || answer.thing) return answer;
  const curt = Boolean(m.polite) && !o.polite;
  const grand = !m.polite && Boolean(o.polite);
  const whose = Boolean(m.own) && o.own !== m.own;
  return { ...answer, ok: answer.ok && !curt && !grand && !whose, curt, grand, whose };
}

// What can be put on the tray, and how.
export function offersDeep(on, day, offers) {
  const manners = on.includes("manners") && day > 1 ? [0, 1] : [0];
  const places = on.includes("mine") && day > 1 ? [YOURS, MINE] : [0];
  return offers.flatMap((o) => manners.flatMap((polite) => places.map((own) => ({ ...o, polite, own }))));
}

// ---------- The week ----------
const isMark = (w, h) => w === MATCH || w === MATCH_TOO || isJoined(w, h);
const lengthOf = (m, h) => sayDeep(m, h).filter((w) => !isMark(w, h)).length;

// Who says what, and how. `k` is how many of a day's birds each thing falls to.
function dress(birds, day, h, regulars, r, k = 4) {
  const has = (t) => h.on.includes(t);
  const out = birds.map((m) => ({ ...m }));
  const plainly = shuffle(out.filter((m) => !m.not), r);
  if (has("liar") && day > 0) plainly.slice(0, REGULARS).forEach((m, i) => { m.who = i; if (i === h.liar) { m.lies = true; m.z = 0; } });
  if (has("shore") && day > 0) {
    for (const m of out) if (m.who !== undefined) m.shore = regulars[m.who].shore;
    const others = shuffle(out.filter((m) => m.who === undefined), r);
    // Those that ask for what the shore has a word for come from there first, though not
    // both of two that ask for the same.
    const first = (m) => h.shore.goods.includes(m.g) && !out.some((x) => x.g === m.g && (x.shore || others.indexOf(x) > others.indexOf(m)));
    const rank = new Map(others.map((m) => [m, first(m)]));
    others.sort((a, b) => rank.get(b) - rank.get(a));
    let left = k - out.filter((m) => m.shore).length;
    for (const m of others) m.shore = left-- > 0;
  }
  const free = () => shuffle(out.filter((m) => !m.not && !m.lies), r).sort((a, b) => lengthOf(a, h) - lengthOf(b, h));
  if (has("mine") && day > 1) free().filter((m) => lengthOf(m, h) < AT_ONCE).slice(0, k).forEach((m, i) => { m.own = i % 2 ? MINE : YOURS; });
  if (has("manners") && day > 1) free().filter((m) => lengthOf(m, h) < AT_ONCE).slice(0, k).forEach((m) => { m.polite = true; });
  return out;
}

function week(h, regulars, r) {
  const [old, young] = [[0, 1, 2, 3], [4, 5, 6, 7]];
  const all = [...old, ...young];
  const some = (list, k) => shuffle(list, r).slice(0, k);
  const late = () => [...young, ...some(young, 2), ...some(old, 2)];
  const kinds = h.count === "kind";
  const sizes = [[BIG, BIG, SMALL, SMALL], [BIG, BIG, SMALL, SMALL, SMALL]];
  const days = [
    deal(r, [...old, ...old], [], [], 0),
    ...(kinds ? [
      dealKinds(r, [...old, ...old], h.split, 1),
      dealKinds(r, late(), h.split, 2),
      dealKinds(r, all, h.split, 1, sizes[0], 2),
      dealKinds(r, all, h.split, 0, sizes[1], 2),
    ] : [
      deal(r, [...old, ...old], [0, 1, 2, 3, 4, 2, 3, 4], [], 0),
      deal(r, late(), [0, 0, 0, 1, 2, 3, 4, 2], [], 0),
      deal(r, all, [0, 0, 1, 2, 3, 4], [...sizes[0], 0, 0], 2),
      deal(r, all, [0, 1, 2, 3, 4, 3], [...sizes[1], 0], 2),
    ]),
  ].map((birds, day) => dress(birds, day, h, regulars, r));
  const numbers = shuffle([1, 2, 3, 4, 2, 0], r);
  const z = shuffle([BIG, SMALL, BIG, SMALL, 0, 0], r);
  const lines = kinds ? dealKinds(r, some(all, LINES), h.split, 1, sizes[0]) : some(all, LINES).map((g, i) => ({ g, n: numbers[i], z: z[i], not: false }));
  return { days, letter: dress(lines, 4, h, regulars, r, 3).map((m) => (m.who === undefined || m.lies || r() < 0.5 ? m : { ...m, who: undefined })) };
}
// Whether every word is heard often enough, and nobody says too much at once.
function isRich({ days, letter }, h, words) {
  const times = new Map();
  for (const m of days.flat()) for (const w of sayDeep(m, h)) times.set(w, (times.get(w) ?? 0) + 1);
  return words.every((w) => times.get(w) >= 3) && [...days.flat(), ...letter].every((m) => lengthOf(m, h) <= AT_ONCE);
}

export function makeDeep(seed) {
  const kind = deepKind(seed);
  const h = kind.habits;
  const has = (t) => h.on.includes(t);
  const r = rng((seed % SEEDS) ^ Math.imul(mixOf(seed), 0x5bd1e995) ^ 0x2545f491);
  const kinds = h.count === "kind";
  const words = [
    ...WORDS.map((_, w) => w).filter((w) => !h.built?.[w] && !(kinds && (w === ONE || w === ONE + 3)) && !(h.count === "twice" && w === ONE + 1)),
    ...(kinds ? [OTHER_TWO, OTHER_THREE] : []), ...(has("manners") ? [POLITE] : []), ...(has("mine") ? [MINE, YOURS] : []),
    ...(has("match") ? [MATCH, MATCH_TOO] : []), ...(has("shore") ? [SHORE, SHORE + 1, SHORE + 2] : []),
  ].filter((w) => !(h.count === "adding" && w === ONE + 2) && !(h.count === "adding" && w === ONE + 3));
  const regulars = shuffle(NAMES, r).slice(0, REGULARS).map((name, i) => ({ name, shore: has("shore") && i === 1, coat: i }));
  const wordOf = shuffle(words, r); // symbol to word
  const symbolOf = [];
  wordOf.forEach((w, s) => { symbolOf[w] = s; });
  let made;
  let tries = 0;
  do made = week(h, regulars, r); while (!isRich(made, h, words) && ++tries < 60);
  const sounds = shuffle(one(SOUNDS, r), r).slice(0, words.length);
  const glyphs = writing(kind.script, r, words.length);
  const drawn = shuffle(JOINED, r);
  const ends = shuffle(ENDINGS, r);
  const under = r() < 0.5;
  for (const w of words.filter((x) => isMark(x, h))) {
    glyphs[symbolOf[w]] = { d: drawn.pop(), dots: [], joins: true, down: under ? DOWN : 0 };
    sounds[symbolOf[w]] = ends.pop();
  }
  const toSymbols = (said) => said && said.map((w) => symbolOf[w]);
  return {
    seed, ...kind, ...made, regulars: has("liar") ? regulars : [], symbolOf, wordOf, sounds, glyphs,
    joins: (s) => Boolean(glyphs[s]?.joins),
    phrase: (m) => toSymbols(sayDeep(m, h)),
    hear: (symbols) => readDeep(symbols.map((s) => wordOf[s]), h),
  };
}

const meanings = [];
for (let g = 0; g < GOODS; g++) {
  meanings.push({ g, n: 0, z: 0, not: true, own: 0, polite: false }, { g, n: 0, z: 0, not: true, own: 0, polite: true });
  for (const z of [0, BIG, SMALL]) for (let n = 0; n <= MOST; n++) for (const own of [0, MINE, YOURS]) for (const polite of [false, true]) meanings.push({ g, n, z, not: false, own, polite });
}
// What a list of words means, in either dialect, or undefined. Wrong endings are
// understood, and noticed: `odd`.
export function readDeep(words, h) {
  const bare = (list) => list.filter((w) => w !== MATCH && w !== MATCH_TOO).join();
  const [whole, heard] = [words.join(), bare(words)];
  let near;
  for (const m of meanings) for (const shore of h.shore ? [false, true] : [false]) {
    if ((m.own && !h.on.includes("mine")) || (m.polite && !h.on.includes("manners"))) continue;
    const said = sayDeep({ ...m, shore }, h);
    if (said?.join() === whole) return m;
    if (said && h.match && bare(said) === heard) near ??= { ...m, odd: true };
  }
  return near;
}
// The word anybody would guess for one of these: the shore's is the same thing.
export const plainDeep = (w, h) => (w >= SHORE ? h.shore.goods[w - SHORE] : w === MATCH_TOO ? MATCH : w >= POLITE ? w : plain(w));
