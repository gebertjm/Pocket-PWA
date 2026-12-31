// Is a flock fair? Two pretend players find out before it lands. One misses nothing:
// it keeps every language that still fits what it has seen. The other works like a
// person with a notebook, crossing off what each symbol can't be. Neither is told
// anything the player isn't.
import { COUNTS, FROM, GOODS, MEANINGS, NOT, ONE, SPLITS, WANT, WORDS, isJoined, offersOn, react, say } from "./tongue.js";
import { DAYS, LATE, LINES, SEEDS, kindOf, makeFlock, rng } from "./flock.js";

const TWO = ONE + 1;
const THREE = ONE + 2;

// Every set of habits a flock can have.
export const HABITS = [];
for (const join of ["", "size", "not"]) {
  for (const count of COUNTS) {
    for (const split of count === "kind" ? Object.keys(SPLITS) : [""]) {
      for (let b = 0; b < 16; b++) {
        const habits = { want: Boolean(b & 1), num: Boolean(b & 2), size: Boolean(b & 4), not: Boolean(b & 8), count, join, split };
        if ((join === "size" && !habits.size) || (join === "not" && !habits.not)) continue;
        HABITS.push(habits);
      }
    }
  }
}
// What can be said in each, by how many symbols it takes: the words, which of them are
// marks on another, and what is meant.
const SAID = HABITS.map((habits) => {
  const by = [];
  for (const m of MEANINGS) {
    const words = say(m, habits);
    if (words) (by[words.length] ??= []).push([words, words.map((w) => isJoined(w, habits)), m]);
  }
  return by;
});
const same = (a, b) => ["ok", "back", "thing", "few", "many", "size"].every((k) => Boolean(a[k]) === Boolean(b[k]));

// Each `fit` is one language that still fits: its habits (`h`), the words known in it
// (`a`, symbol to word) and what the last phrase would mean (`m`).
export class Careful {
  constructor(joins) {
    this.joins = joins;
    this.fits = HABITS.map((_, h) => ({ h, a: [] }));
    this.since = new Map(); // the day each symbol was first heard
  }

  hear(phrase, day) {
    for (const s of phrase) if (!this.since.has(s)) this.since.set(s, day);
    const out = [];
    for (const fit of this.fits) {
      for (const [words, marks, m] of SAID[fit.h][phrase.length] ?? []) {
        let a = fit.a;
        let fine = phrase.every((s, i) => this.joins(s) === marks[i]);
        for (let i = 0; i < phrase.length && fine; i++) {
          const known = a[phrase[i]];
          if (known !== undefined) fine = known === words[i];
          else if (FROM[words[i]] > this.since.get(phrase[i]) || a.includes(words[i])) fine = false;
          else {
            if (a === fit.a) a = a.slice();
            a[phrase[i]] = words[i];
          }
        }
        if (fine) out.push({ h: fit.h, a, m });
      }
    }
    this.fits = out;
  }

  learn(phrase, offer, answer) { this.fits = this.fits.filter(({ m }) => same(react(m, offer), answer)); }
  shown(phrase, m) { this.fits = this.fits.filter((f) => f.m.g === m.g && f.m.not === m.not && (f.m.n || 1) === (m.n || 1) && f.m.z === m.z); }
  score(phrase, offer) { return this.fits.reduce((n, { m }) => n + (react(m, offer).ok ? 1 : 0), 0); }
  unsure(s) { return this.fits.some(({ a }) => a[s] !== this.fits[0].a[s]); }
  certain() { return this.fits.length > 0 && this.fits.every(({ m }) => m === this.fits[0].m); }
}

// What each symbol could still be, one symbol at a time. It takes every symbol to mean
// something else until that can't be right. Then it sees that there may be two words
// for a number, and goes back over everything it wrote down.
export class Notebook {
  constructor(joins) {
    this.joins = joins;
    this.log = [];
    this.pairs = false;
    this.clear();
  }

  clear() {
    this.could = new Map();
    this.refused = new Set();
    this.wrong = false;
  }

  note(what, ...args) {
    this.log.push([what, args]);
    this[what](...args);
    if (!this.wrong || this.pairs) return;
    this.pairs = true;
    this.clear();
    for (const [then, those] of this.log) this[then](...those);
  }

  hear(phrase, day) { this.note("heard", phrase, day); }
  learn(phrase, offer, answer) { this.note("learnt", phrase, offer, answer); }
  shown(phrase, m) { this.note("got", phrase, m); }

  heard(phrase, day) {
    for (const s of phrase) if (!this.could.has(s)) this.could.set(s, new Set(WORDS.map((_, w) => w).filter((w) => FROM[w] <= day && (!this.joins(s) || (w >= GOODS && w !== WANT)))));
    this.refused = new Set();
    // Anybody would notice a symbol said twice: it's a thing, or they count by adding.
    for (const s of phrase) if (phrase.indexOf(s) !== phrase.lastIndexOf(s)) this.keep(s, (w) => w < GOODS || w === TWO);
    this.tidy();
    for (const s of phrase) if (phrase.indexOf(s) !== phrase.lastIndexOf(s) && [...this.could.get(s)].every((w) => w < GOODS)) this.noTwo();
  }

  // Two is said by saying the thing twice, so nothing else means two.
  noTwo() {
    for (const s of this.could.keys()) if (this.unsure(s)) this.keep(s, (w) => w !== TWO);
    this.tidy();
  }

  // A word that is known isn't any other symbol.
  tidy() {
    for (let again = true; again;) {
      again = false;
      for (const [s, words] of this.could) {
        if (words.size > 1) continue;
        const [w] = words;
        // There may be two words for a number, and there are never three.
        if (this.pairs && (w === TWO || w === THREE) && [...this.could.values()].filter((x) => x.size === 1 && x.has(w)).length < 2) continue;
        for (const [t, others] of this.could) if (t !== s && others.size > 1 && others.delete(w)) again = true;
      }
    }
  }

  keep(s, test) {
    const left = [...this.could.get(s)].filter(test);
    if (left.length) this.could.set(s, new Set(left));
    else this.wrong = true;
  }

  got(phrase, m) {
    const n = m.n || 1;
    // Three may be "two one", but only where there's room for both.
    const numbers = [ONE + n - 1, ...(n > 2 && phrase.length > 3 ? [TWO, ONE + n - 3] : [])];
    const maybeNot = !m.not && phrase.some((s) => this.could.get(s).has(NOT));
    for (const s of phrase) this.keep(s, (w) => w === WANT || w === m.g || (m.not ? w === NOT : numbers.includes(w) || w === m.z || (maybeNot && (w === NOT || w < GOODS))));
    this.tidy();
    // Read it back: if every symbol is known and they don't add up to that, something's wrong.
    if (!maybeNot && !m.not && !phrase.some((s) => this.unsure(s)) && (this.count(phrase) || 1) !== n) this.wrong = true;
  }

  learnt(phrase, offer, answer) {
    if (answer.ok) return this.got(phrase, offer);
    if (answer.back) return this.got(phrase, { g: offer.g, not: true });
    if (answer.thing) {
      this.refused.add(offer.g);
      const things = phrase.filter((s) => [...this.could.get(s)].some((w) => w < GOODS));
      if (things.length === 1) this.keep(things[0], (w) => w !== offer.g);
    } else for (const s of phrase) this.keep(s, (w) => w >= GOODS || w === offer.g);
    return this.tidy();
  }

  score(phrase, offer) {
    const like = (w) => phrase.reduce((sum, s) => sum + (this.could.get(s).has(w) ? 1 / this.could.get(s).size : 0), 0);
    const known = phrase.filter((s) => !this.unsure(s)).map((s) => [...this.could.get(s)][0]);
    const thing = known.includes(NOT) ? -like(offer.g) : this.refused.has(offer.g) ? -9 : like(offer.g);
    const said = this.count(phrase);
    return thing * 100 + (said ? (said === offer.n ? 20 : 0) : like(ONE + offer.n - 1) * 10) + (offer.n === 1 ? 0.5 : 0) + like(offer.z) * 10;
  }

  unsure(s) { return this.could.get(s).size > 1; }

  // How many the symbols it knows come to, or 0 if none of them is a number.
  count(phrase) {
    const known = phrase.filter((s) => !this.unsure(s)).map((s) => [...this.could.get(s)][0]);
    return known.filter((w) => w < GOODS).length === 2 ? 2 : known.filter((w) => w >= ONE && w < WANT).reduce((sum, w) => sum + w - ONE + 1, 0);
  }
}

// One player's whole week. `luck` settles ties, as a person's hunches would. Each
// evening it orders whichever of the day's phrases it understands least.
export function playWeek(flock, Player, luck) {
  const r = rng(luck);
  const mind = new Player(flock.joins);
  const times = new Map();
  let sold = 0;
  const best = (offers, phrase, not = []) => {
    const scores = offers.map((o) => (not.includes(o) ? -Infinity : mind.score(phrase, o)));
    const top = Math.max(...scores);
    const ties = offers.filter((_, i) => scores[i] === top);
    return ties[Math.floor(r() * ties.length)];
  };
  flock.days.forEach((birds, day) => {
    const offers = offersOn(day);
    for (const m of birds) {
      const phrase = flock.phrase(m);
      for (const s of phrase) times.set(s, (times.get(s) ?? 0) + 1);
      mind.hear(phrase, day);
      const said = [];
      for (let t = 0; t < 2; t++) {
        const offer = best(offers, phrase, said);
        const answer = react(m, offer);
        said.push(offer);
        mind.learn(phrase, offer, answer);
        if (answer.ok) { sold++; break; }
      }
    }
    if (day === DAYS - 1) return;
    const open = (m) => new Set(flock.phrase(m).filter((s) => mind.unsure(s))).size;
    const ask = birds.reduce((a, b) => (open(b) > open(a) ? b : a));
    if (!open(ask)) return;
    mind.hear(flock.phrase(ask), day);
    mind.shown(flock.phrase(ask), ask);
  });
  const words = [...times.keys()].filter((s) => !mind.unsure(s)).length;
  const offers = offersOn(DAYS - 1);
  let letter = 0;
  let sure = 0;
  for (const m of flock.letter) {
    const phrase = flock.phrase(m);
    if (!phrase.every((s) => times.has(s))) continue; // a word nobody has said
    mind.hear(phrase, DAYS - 1);
    if (react(m, best(offers, phrase)).ok) letter++;
    if (mind.certain?.()) sure++;
  }
  return { sold, words, heard: times.size, rarest: Math.min(...times.values()), letter, sure };
}

// A careful player can work out every word and every line of the letter, however its
// luck falls, and somebody with a notebook gets most of the letter.
const CAREFUL = 12;
const NOTEBOOK = 6;
export function isFair(flock) {
  for (let luck = 1; luck <= CAREFUL; luck++) {
    const { words, heard, rarest, letter, sure } = playWeek(flock, Careful, luck);
    if (letter < LINES || sure < LINES || words < heard || rarest < 3) return false;
  }
  let read = 0;
  for (let luck = 1; luck <= NOTEBOOK; luck++) read += playWeek(flock, Notebook, luck).letter;
  return read / NOTEBOOK >= LINES - 1;
}

// Unlike the last one: it counts another way, writes another way and looks different,
// and at least one of its words goes in another place.
const ORDER = ["want", "num", "size", "not"];
export function isUnlike(seed, last) {
  const now = kindOf(seed);
  const was = kindOf(last);
  return now.habits.count !== was.habits.count && now.script !== was.script && now.paint !== was.paint && now.shape !== was.shape && ORDER.some((k) => now.habits[k] !== was.habits[k]);
}

// The habits worth noticing in a flock: how it counts, and whether it joins words.
export const WAYS = [...COUNTS, "joined"];
export const waysOf = (seed) => { const { count, join } = kindOf(seed).habits; return join ? [count, "joined"] : [count]; };
const PLAIN = 2; // flocks before any that join words or change their numbers

// The number of the next flock to land, given those met so far, the latest last. The
// first has a word for each number, the plainest way to count. After that each brings a
// way that hasn't been met, for as long as there are any.
export function nextFlock(met, random = Math.random) {
  const known = new Set(met.flatMap(waysOf));
  const more = WAYS.some((way) => !known.has(way));
  for (;;) {
    const seed = LATE + Math.floor(random() * (SEEDS - LATE));
    const ways = waysOf(seed);
    if (!met.length && ways.join() !== "words") continue;
    if (met.length && !isUnlike(seed, met.at(-1))) continue;
    if (met.length < PLAIN ? ways.includes("kind") || ways.includes("joined") : more && ways.every((way) => known.has(way))) continue;
    if (isFair(makeFlock(seed))) return seed;
  }
}

// The flock everybody has on a day, given as a number of days. It counts, writes and
// looks unlike the day before's.
export function dailyFlock(day) {
  const r = rng(Math.imul(day, 0x9e3779b1));
  const paint = ((day % 5) + Math.floor(day / 5)) % 6;
  for (;;) {
    const seed = LATE + Math.floor(r() * (SEEDS - LATE));
    const kind = kindOf(seed);
    if (kind.habits.count === COUNTS[day % COUNTS.length] && kind.script === day % 3 && kind.paint === paint && isFair(makeFlock(seed))) return seed;
  }
}
