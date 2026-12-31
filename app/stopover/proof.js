// Can an advanced flock be worked out? A pretend player who misses nothing plays its week.
// It knows which of the six things are going on, as the player does, and keeps every
// language that still fits. Unlike the one in fair.js it decides nothing until it has to:
// a language here is only as much of one as has been heard.
import { BIG, COUNTS, GOODS, NOT, ONE, OTHER_TWO, SEEDS, SMALL, SPLITS, WANT, offersOn } from "./tongue.js";
import { DAYS, LINES, makeFlock, rng } from "./flock.js";
import { isUnlike } from "./fair.js";
import { DEEP_FROM, FLIPS, MATCH, MATCH_TOO, MINE, POLITE, YOURS, mixFor, offersDeep, reactDeep } from "./deep.js";

const SHORE_WORD = 30; // and up: the shore's own word for each thing
const TWO = ONE + 1;
const WAYS = COUNTS.flatMap((count) => (count === "kind" ? Object.keys(SPLITS).map((split) => ({ count, split })) : [{ count, split: "" }]));
const ANSWERS = ["ok", "back", "thing", "few", "many", "size", "curt", "grand", "whose"];
const same = (a, b) => ANSWERS.every((k) => Boolean(a[k]) === Boolean(b[k]));
const ALL_LIARS = 7;

export class Thorough {
  constructor(on, joins) {
    this.on = on;
    this.joins = joins;
    this.since = new Map();
    // `a` is the word for each symbol, `side` where each word goes in each dialect, `way`
    // how they count, `ends` the ending of each thing, `built` what two words make, and
    // `liar` who it could be, as bits. `m` is what the last phrase would mean.
    this.fits = [{ a: {}, side: {}, way: null, join: null, ends: {}, built: {}, shore: {}, liar: ALL_LIARS, m: null }];
  }

  hear(phrase, day, { shore = false, who } = {}) {
    for (const s of phrase) if (!this.since.has(s)) this.since.set(s, day);
    const out = new Map();
    for (const fit of this.fits) for (const [lies, liar] of this.trust(fit, who)) this.parse(phrase, { ...fit, liar }, shore, lies, out);
    this.fits = [...out.values()];
  }
  trust(fit, who) {
    if (who === undefined || !this.on.includes("liar")) return [[false, fit.liar]];
    const bit = 1 << who;
    return [...(fit.liar & bit ? [[true, bit]] : []), ...(fit.liar & ~bit ? [[false, fit.liar & ~bit]] : [])];
  }

  // The fit with symbol `s` meaning `w`, or null.
  with(fit, s, w) {
    if (fit.a[s] !== undefined) return fit.a[s] === w ? fit : null;
    const from = w >= SHORE_WORD ? Math.max(1, DEEP_FROM[w - SHORE_WORD]) : DEEP_FROM[w];
    if (from > this.since.get(s) || Object.values(fit.a).includes(w)) return null;
    return { ...fit, a: { ...fit.a, [s]: w } };
  }
  // The fit with a word on one side of the thing, in one dialect.
  sided(fit, key, shore, after) {
    const mine = `${key}${shore ? "'" : ""}`;
    if (fit.side[mine] !== undefined) return fit.side[mine] === after ? fit : null;
    const other = fit.side[`${key}${shore ? "" : "'"}`];
    const next = { ...fit, side: { ...fit.side, [mine]: after } };
    if (!this.on.includes("shore") || other === undefined || other === after) return this.oneFlip(next);
    return FLIPS.includes(key) ? this.oneFlip(next) : null;
  }
  // The shore turns exactly one thing round.
  oneFlip(fit) {
    const [a, b] = FLIPS.map((key) => (fit.side[key] === undefined || fit.side[`${key}'`] === undefined ? null : fit.side[key] !== fit.side[`${key}'`]));
    return a !== null && a === b ? null : fit;
  }

  // Every way to read it, from the outside in.
  parse(phrase, start, shore, lies, out) {
    const mark = phrase.map(this.joins);
    const matching = this.on.includes("match");
    const token = (fit, lo, hi, key, after, words, then) => {
      if (lo >= hi) return;
      const i = after ? hi - 1 : lo;
      const joined = mark[i];
      if (joined && (!after || matching)) return;
      let next = this.sided(fit, key, shore, after);
      if (!next) return;
      if (key === "size" || key === "not") {
        if (joined ? next.join !== null && next.join !== key : next.join === key) return;
        if (joined) next = { ...next, join: key };
        else if (next.a[phrase[i]] === undefined && next.join === null) next = { ...next, [`no${key}`]: true };
        if (joined && next[`no${key}`]) return;
      } else if (joined) return;
      for (const w of words) { const f = this.with(next, phrase[i], w); if (f) then(f, w, after ? lo : lo + 1, after ? hi - 1 : hi); }
    };
    const both = (...args) => { const [fit, lo, hi, key, words, then] = args; token(fit, lo, hi, key, false, words, then); token(fit, lo, hi, key, true, words, then); };

    const polite = (fit, lo, hi) => {
      want(fit, lo, hi, false);
      if (this.on.includes("manners") && !lies) both(fit, lo, hi, "polite", [POLITE], (f, _, l, h) => want(f, l, h, true));
    };
    const want = (fit, lo, hi, p) => both(fit, lo, hi, "want", [WANT], (f, _, l, h) => not(f, l, h, { g: 0, n: 0, z: 0, not: false, own: 0, polite: p, lies }));
    const not = (fit, lo, hi, m) => {
      own(fit, lo, hi, m);
      if (!lies && !m.polite) both(fit, lo, hi, "not", [NOT], (f, _, l, h) => thing(f, l, h, { ...m, not: true }, null));
    };
    const own = (fit, lo, hi, m) => {
      num(fit, lo, hi, m);
      if (this.on.includes("mine") && !lies) both(fit, lo, hi, "own", [MINE, YOURS], (f, w, l, h) => num(f, l, h, { ...m, own: w }));
    };
    const ways = (fit, test) => (fit.way ? [fit] : WAYS.filter((w) => !(this.on.includes("built") && w.count === "twice")).map((way) => ({ ...fit, way }))).filter((f) => test(f.way));
    const num = (fit, lo, hi, m) => {
      size(fit, lo, hi, m, null);
      if (hi - lo < 2) return;
      // One word, whose number under "kind" depends on the thing.
      for (const f of ways(fit, () => true)) {
        const { count } = f.way;
        const words = count === "words" ? [ONE, TWO, ONE + 2, ONE + 3] : count === "twice" ? [ONE, ONE + 2, ONE + 3] : count === "adding" ? [ONE, TWO] : [TWO, TWO + 1, OTHER_TWO, OTHER_TWO + 1];
        both(f, lo, hi, "num", words, (g, w, l, h) => size(g, l, h, { ...m, n: w >= OTHER_TWO ? w - OTHER_TWO + 2 : w - ONE + 1 }, count === "kind" ? w < OTHER_TWO : null));
        if (count !== "adding" || hi - lo < 3) continue;
        for (const after of [false, true]) {
          const [i, j] = after ? [hi - 2, hi - 1] : [lo, lo + 1];
          if (mark[i] || mark[j]) continue;
          const sided = this.sided(f, "num", shore, after);
          const two = sided && this.with(sided, phrase[i], TWO);
          if (two) for (const w of [ONE, TWO]) { const g = this.with(two, phrase[j], w); if (g) size(g, after ? lo : lo + 2, after ? hi - 2 : hi, { ...m, n: w === TWO ? 4 : 3 }, null); }
        }
      }
    };
    const size = (fit, lo, hi, m, inSplit) => {
      thing(fit, lo, hi, m, inSplit);
      if (hi - lo < 2) return;
      if (!matching) both(fit, lo, hi, "size", [BIG, SMALL], (f, w, l, h) => thing(f, l, h, { ...m, z: w }, inSplit));
      // With endings, a size has one too, and it's the thing's.
      else for (const after of [false, true]) {
        const i = after ? hi - 2 : lo;
        if (hi - lo < 4 || mark[i] || !mark[i + 1]) continue;
        const sided = this.sided(fit, "size", shore, after);
        if (sided) for (const w of [BIG, SMALL]) { const f = this.with(sided, phrase[i], w); if (f) thing(f, after ? lo : lo + 2, after ? hi - 2 : hi, { ...m, z: w }, inSplit, phrase[i + 1]); }
      }
    };
    const thing = (fit, lo, hi, m, inSplit, end) => {
      const long = hi - lo;
      const done = (f, g) => {
        if (inSplit !== null && SPLITS[f.way.split].includes(g) !== inSplit) return;
        const meant = { ...m, g };
        const next = { ...f, m: meant };
        out.set(JSON.stringify([next.a, Object.entries(next.side).sort(), next.way, next.join, next.nosize, next.nonot, Object.entries(next.ends).sort(), next.built, Object.entries(next.shore).sort(), next.liar, meant]), next);
      };
      const single = (f, l, h, then) => this.name(f, phrase, mark, l, h, shore, end, matching, then);
      single(fit, lo, hi, done);
      // The thing said twice.
      if (long % 2 === 0 && !m.n && !m.not && phrase.slice(lo, lo + long / 2).join() === phrase.slice(lo + long / 2, hi).join()) {
        m = { ...m, n: 2 };
        for (const f of ways(fit, (w) => w.count === "twice")) single(f, lo, lo + long / 2, done);
      }
    };
    polite(start, 0, phrase.length);
  }

  // The things that some symbols by themselves could be: one word, or two that make one.
  name(fit, phrase, mark, lo, hi, shore, end, matching, then) {
    let f = fit;
    let to = hi;
    if (matching) {
      to = hi - 1;
      if (to <= lo || !mark[to] || (end !== undefined && end !== phrase[to])) return;
      const s = phrase[to];
      // The two endings are alike, so the first to be heard is the first.
      f = f.a[s] !== undefined ? f : this.with(f, s, Object.values(f.a).includes(MATCH) ? MATCH_TOO : MATCH);
      if (!f) return;
    }
    if (mark[lo] || (to - lo > 1 && mark[lo + 1])) return;
    const ended = (g, x) => (!matching ? x : x.ends[g] === undefined ? { ...x, ends: { ...x.ends, [g]: phrase[hi - 1] } } : x.ends[g] === phrase[hi - 1] ? x : null);
    const word = (x, s, use) => {
      for (let g = 0; g < GOODS; g++) {
        if (x.built[g] !== undefined) continue;
        const own = shore ? x.shore[g] : false; // whether the shore has its own word for it
        if (own !== true) { const y = this.with(x, s, g); if (y) use(shore && this.on.includes("shore") && own === undefined ? { ...y, shore: { ...y.shore, [g]: false } } : y, g); }
        if (shore && own !== false && Object.values(x.shore).filter(Boolean).length < (own ? 4 : 3)) { const y = this.with(x, s, SHORE_WORD + g); if (y) use(own ? y : { ...y, shore: { ...y.shore, [g]: true } }, g); }
      }
    };
    if (to - lo === 1) word(f, phrase[lo], (x, g) => { const y = ended(g, x); if (y) then(y, g); });
    if (to - lo === 2 && this.on.includes("built")) {
      word(f, phrase[lo], (x, a) => word(x, phrase[lo + 1], (y, b) => {
        if (a > 3 || b > 3 || a === b) return;
        for (let g = 4; g < GOODS; g++) {
          const is = y.built[g];
          const known = Object.keys(y.a).some((s) => y.a[s] === g || y.a[s] === SHORE_WORD + g);
          if (is ? is !== `${a}${b}` : known || Object.keys(y.built).length > 1 || Object.values(y.built).includes(`${a}${b}`) || Math.min(...phrase.slice(lo, to).map(() => this.day ?? 4)) < 2) continue;
          const z = ended(g, is ? y : { ...y, built: { ...y.built, [g]: `${a}${b}` } });
          if (z) then(z, g);
        }
      }));
    }
  }

  learn(offer, answer) { this.fits = this.fits.filter(({ m }) => same(reactDeep(m, offer), answer)); }
  // What came of an order, which says what the phrase meant.
  shown(m) { this.fits = this.fits.filter((f) => f.m.g === m.g && f.m.not === m.not && (f.m.n || 1) === (m.n || 1) && f.m.z === m.z); }
  // The offer it's likeliest to be pleased with, and any that are as good.
  best(offers, not) {
    const kinds = new Map();
    for (const { m } of this.fits) { const key = `${m.g}.${m.n}.${m.z}.${m.not}.${m.own}.${m.polite}.${m.lies}`; const k = kinds.get(key); if (k) k[1]++; else kinds.set(key, [m, 1]); }
    let top = -1;
    let ties = [];
    for (const o of offers) {
      if (not.includes(o)) continue;
      let score = 0;
      for (const [m, times] of kinds.values()) if (reactDeep(m, o).ok) score += times;
      if (score > top) [top, ties] = [score, [o]]; else if (score === top) ties.push(o);
    }
    return ties;
  }
  unsure(s) { return this.fits.some(({ a }) => a[s] !== this.fits[0].a[s]); }
  certain() { return this.fits.length > 0 && this.fits.every(({ m }) => ["g", "n", "z", "not", "own", "polite", "lies"].every((k) => m[k] === this.fits[0].m[k])); }
}

export function playDeep(flock, luck) {
  const r = rng(luck);
  const { on } = flock.habits;
  const mind = new Thorough(on, flock.joins);
  const times = new Map();
  let sold = 0;
  let widest = 0;
  const pick = (ties) => ties[Math.floor(r() * ties.length)];
  const hear = (m, day) => { mind.day = day; mind.hear(flock.phrase(m), day, { shore: Boolean(m.shore), who: m.who }); widest = Math.max(widest, mind.fits.length); };
  flock.days.forEach((birds, day) => {
    const offers = offersDeep(on, day, offersOn(day));
    for (const m of birds) {
      for (const s of flock.phrase(m)) times.set(s, (times.get(s) ?? 0) + 1);
      hear(m, day);
      const said = [];
      for (let t = 0; t < 2; t++) {
        const o = pick(mind.best(offers, said));
        const answer = reactDeep(m, o);
        said.push(o);
        mind.learn(o, answer);
        if (answer.ok) { sold++; break; }
      }
    }
    if (day === DAYS - 1) return;
    const open = (m) => new Set(flock.phrase(m).filter((s) => mind.unsure(s))).size;
    const honest = birds.filter((m) => !m.lies);
    if (!honest.length) return;
    const ask = honest.reduce((a, b) => (open(b) > open(a) ? b : a));
    if (!open(ask)) return;
    hear({ ...ask, who: undefined }, day);
    mind.shown(ask);
  });
  const words = [...times.keys()].filter((s) => !mind.unsure(s)).length;
  const offers = offersDeep(on, DAYS - 1, offersOn(DAYS - 1));
  let letter = 0;
  let sure = 0;
  for (const m of flock.letter) {
    if (!flock.phrase(m).every((s) => times.has(s))) continue;
    hear(m, DAYS - 1);
    if (reactDeep(m, pick(mind.best(offers, []))).ok) letter++;
    if (mind.certain()) sure++;
  }
  return { sold, words, heard: times.size, rarest: Math.min(...times.values()), letter, sure, widest, left: mind.fits.length };
}

// The number of the next flock to land with these going on, unlike the last one.
export function nextDeep(met, on, random = Math.random) {
  for (;;) {
    const seed = SEEDS * mixFor(on) + Math.floor(random() * SEEDS);
    if ((!met.length || isUnlike(seed, met.at(-1))) && isDeepFair(makeFlock(seed))) return seed;
  }
}

const LUCKS = 4;
export function isDeepFair(flock) {
  for (let luck = 1; luck <= LUCKS; luck++) {
    const { words, heard, rarest, letter, sure } = playDeep(flock, luck);
    if (letter < LINES || sure < LINES || words < heard || rarest < 3) return false;
  }
  return true;
}
