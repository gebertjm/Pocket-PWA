// What can be said in Stopover, how a flock's habits put it into words, and how a
// bird answers an offer. Pure: nothing here knows about the page.

export const WORDS = ["seed", "crust", "berry", "string", "button", "twig", "cap", "shell", "one", "two", "three", "four", "want", "big", "small", "not"];
export const GOODS = 8; // the first eight are things
export const ONE = 8;
export const WANT = 12;
export const BIG = 13;
export const SMALL = 14;
export const NOT = 15;
export const SEEDS = 2 ** 31; // flocks there can be, before the advanced ones
export const MOST = 4; // nobody wants more of anything
// Where numbers change with the thing, these are the second words for two and three.
export const OTHER_TWO = 16;
export const OTHER_THREE = 17;
// A word as anybody would guess it: both words for two are "two".
export const plain = (w) => (w > NOT ? w - 7 : w);

// The first day each word can be heard. Every day but the last brings an idea.
export const FROM = [0, 0, 0, 0, 2, 2, 2, 2, 1, 1, 1, 1, 0, 3, 3, 3, 1, 1];

// A flock's habits. `want`, `num`, `size` and `not` are true when that word comes
// after the thing. `count` is how numbers are said:
//   "words"   each has a word of its own
//   "twice"   two is the thing said twice
//   "adding"  three is "two one", and four "two two"
//   "kind"    two and three each have one word for the things in `split` and another
//             for the rest, and nobody says one or four
// `join` is "size" or "not" where that is a mark on the thing instead of a symbol of its
// own. It comes straight after the thing, so `size` or `not` is true too.
export const COUNTS = ["words", "twice", "adding", "kind"];
export const SPLITS = { food: [0, 1, 2], round: [2, 4, 6] };
export const isJoined = (w, { join }) => (join === "size" ? w === BIG || w === SMALL : join === "not" && w === NOT);

// What is meant is { g, n, z, not }: a thing, how many, and which size, with n and z
// 0 where they aren't said. This is it as a list of words, or null if there are none
// for it.
export function say(m, habits) {
  const twice = habits.count === "twice" && m.n === 2;
  const kind = habits.count === "kind";
  if (kind && (m.n === 1 || m.n === MOST)) return null;
  let said = twice ? [m.g, m.g] : [m.g];
  if (m.z) said = habits.size ? [...said, m.z] : [m.z, ...said];
  if (m.n && !twice) {
    const num = habits.count === "adding" && m.n > 2 ? [ONE + 1, ONE + m.n - 3] : kind && !SPLITS[habits.split].includes(m.g) ? [OTHER_TWO + m.n - 2] : [ONE + m.n - 1];
    said = habits.num ? [...said, ...num] : [...num, ...said];
  }
  if (m.not) said = habits.not ? [...said, NOT] : [NOT, ...said];
  return habits.want ? [...said, WANT] : [WANT, ...said];
}

export const MEANINGS = [];
for (let g = 0; g < GOODS; g++) {
  for (const z of [0, BIG, SMALL]) for (let n = 0; n <= MOST; n++) MEANINGS.push({ g, n, z, not: false });
  MEANINGS.push({ g, n: 0, z: 0, not: true });
}

// What a list of words means, or undefined when it doesn't mean anything.
export const read = (words, habits) => MEANINGS.find((m) => say(m, habits)?.join() === words.join());

// How a bird that means m answers an offer { g, n, z }.
export function react(m, o) {
  if (m.not) return { ok: o.g !== m.g, back: o.g === m.g };
  if (o.g !== m.g) return { ok: false, thing: true };
  const n = m.n || 1;
  const few = o.n < n;
  const many = o.n > n;
  const size = Boolean(m.z) && o.z !== m.z;
  return { ok: !few && !many && !size, few, many, size };
}

// What can be put on the tray on a day: things alone, then how many, then a size.
export function offersOn(day) {
  const out = [];
  for (let g = 0; g < GOODS; g++) {
    if (FROM[g] > day) continue;
    for (let n = 1; n <= (day ? MOST : 1); n++) for (const z of day > 2 ? [BIG, SMALL] : [0]) out.push({ g, n, z });
  }
  return out;
}
