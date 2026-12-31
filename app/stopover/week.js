// One flock's five days: where the week has got to, what has been heard, and what each
// thing the player does changes. Pure. A week is what save.js keeps; nothing here
// changes one, it gives back the next. An offer is [thing, how many, size].
import { BIRDS, DAYS, LINES } from "./flock.js";
import { WORDS, plain, react, say } from "./tongue.js";
import { DEEP_ORDER_MAX, ORDER_MAX } from "./save.js";
import { plainDeep, reactDeep } from "./deep.js";

export const TRIES = 2;
export const POINTS = 2; // evenings they can be asked to name something
const ALL = DAYS * BIRDS;
export const asOffer = ([g, n, z, polite = 0, own = 0]) => ({ g, n, z, polite, own });
export const meantBy = (flock, i) => flock.days[Math.floor(i / BIRDS)][i % BIRDS];
export const answerTo = (m, offer) => (offer.length > 3 ? reactDeep : react)(m, asOffer(offer));
// The word a symbol is for, as anybody would guess it.
export const meant = (flock, s) => (flock.habits.on ? plainDeep(flock.wordOf[s], flock.habits) : plain(flock.wordOf[s]));

// Where it has got to: { phase, day, bird }. Days and birds count from 0.
//   morning, bird, evening (four of them), letter, over
export function whereIs(week) {
  const gone = week.birds.length;
  if (gone === ALL) return { phase: week.sealed ? "over" : "letter", day: DAYS - 1, bird: BIRDS - 1 };
  const day = Math.floor(gone / BIRDS);
  if (gone && gone % BIRDS === 0 && week.orders.length < day) return { phase: "evening", day: day - 1, bird: BIRDS - 1 };
  return { phase: week.open ? "bird" : "morning", day, bird: gone % BIRDS };
}

// Whether the bird that is here has finished: pleased, or out of patience.
export function birdNow(flock, week) {
  const m = meantBy(flock, week.birds.length);
  const answers = week.tries.map((o) => answerTo(m, o));
  const pleased = Boolean(answers.at(-1)?.ok);
  return { m, phrase: flock.phrase(m), answers, pleased, over: pleased || answers.length === TRIES };
}

export const openStall = (week) => ({ ...week, open: true });
export const sameOffer = (a, b) => a.join() === b.join();
export function offer(flock, week, what) {
  const { over } = birdNow(flock, week);
  return over || week.tries.some((o) => sameOffer(o, what)) ? week : { ...week, tries: [...week.tries, what] };
}
export function nextBird(flock, week) {
  if (!birdNow(flock, week).over) return week;
  const birds = [...week.birds, week.tries];
  return { ...week, birds, tries: [], open: birds.length % BIRDS > 0 };
}

// ---------- The evening ----------
// A mark needs a symbol before it that hasn't got one.
export function canAdd(flock, week, s) {
  const last = week.order.at(-1);
  return week.order.length < (flock.habits.on ? DEEP_ORDER_MAX : ORDER_MAX) && (!flock.joins(s) || (last !== undefined && !flock.joins(last)));
}
export const addWord = (flock, week, s) => (canAdd(flock, week, s) ? { ...week, order: [...week.order, s] } : week);
// Taking out a symbol takes the mark on it too.
export function dropWord(flock, week, i) {
  const n = !flock.joins(week.order[i]) && flock.joins(week.order[i + 1]) ? 2 : 1;
  return { ...week, order: week.order.filter((_, j) => j < i || j >= i + n) };
}
export const sendOrder = (week, order = week.order) => ({ ...week, orders: [...week.orders, order], order: [] });
// How the flock would say something that's pointed at: a list of symbols, or null if it
// has no way to. A number or a size of 0 is one that doesn't matter.
export function saidFor(flock, [g, n, z, , own = 0]) {
  const m = { g, n, z, not: false, own };
  return flock.habits.on ? flock.phrase(m) : say(m, flock.habits)?.map((w) => flock.symbolOf[w]) ?? null;
}
// Pointing at it, in place of writing an order. It comes as if it had been ordered.
export function point(flock, week, what) {
  const said = week.asked.length < POINTS ? saidFor(flock, what) : null;
  return said ? { ...sendOrder(week, said), asked: [...week.asked, week.orders.length] } : week;
}
// What came of it: nothing said, no sense in it, or what it meant.
export function cameOf(flock, order) {
  if (!order.length) return null;
  return { m: flock.hear(order) ?? null };
}

// ---------- The letter ----------
export const pack = (week, line, what) => ({ ...week, pack: week.pack.map((p, i) => (i === line ? what : p)) });
export const seal = (week) => (week.pack.every(Boolean) ? { ...week, sealed: true } : week);

// ---------- What has been heard ----------
// Every phrase so far, oldest first: { day, phrase } with the `tries` it met, or
// `from` the one that said it, where its line has no answer yet, or
// `order: true` for the player's own (and `asked` if they pointed), or `line` for one from the letter.
export function heardSoFar(flock, week) {
  const { phase, day } = whereIs(week);
  const out = [];
  week.birds.forEach((tries, i) => {
    const m = meantBy(flock, i);
    out.push({ day: Math.floor(i / BIRDS), phrase: flock.phrase(m), m, tries });
    const night = (i + 1) / BIRDS - 1;
    if (Number.isInteger(night) && week.orders[night]?.length) out.push({ day: night, phrase: week.orders[night], order: true, asked: week.asked.includes(night) });
  });
  if (phase === "bird") out.push({ day, phrase: birdNow(flock, week).phrase, m: birdNow(flock, week).m, tries: week.tries, here: true });
  if (phase === "letter" || phase === "over") flock.letter.forEach((m, line) => out.push({ day, phrase: flock.phrase(m), line, from: m }));
  return out;
}
// The symbols in them, in the order they were first heard.
export const symbolsHeard = (flock, week) => [...new Set(heardSoFar(flock, week).filter((e) => !e.order || e.asked).flatMap((e) => e.phrase))];

// Pairs of phrases that are the same but for one symbol, `s`: another in its place, or
// none. Those set side by side say most about it. Only what a bird has answered counts,
// the latest first, and no phrase twice.
export function nearly(entries, s, most = 4) {
  const all = [...new Map(entries.filter((e) => e.tries?.length).map((e) => [e.phrase.join(), e])).values()].reverse();
  const out = [];
  for (const a of all.filter((e) => e.phrase.includes(s))) {
    for (const b of all) {
      const [p, q] = [a.phrase, b.phrase];
      const swapped = p.length === q.length && p.filter((x, i) => x !== q[i]).length === 1 && p.some((x, i) => x === s && q[i] !== s);
      const added = p.length === q.length + 1 && p.some((x, i) => x === s && p.filter((_, j) => j !== i).join() === q.join());
      if ((swapped || added) && out.length < most) out.push([a, b]);
    }
  }
  return out;
}

// ---------- How it went ----------
// What the words only advanced flocks have are called.
export const NAMED = { 18: "polite", 19: "my", 20: "your", 21: "goes with it" };
export const nameOf = (w) => NAMED[w] ?? WORDS[w];
export function isRight(flock, week, s) {
  const { words = [], own = "" } = week.guess[s] ?? {};
  const word = meant(flock, s); // either word for two is "two"
  const typed = own.trim().toLowerCase();
  return words.length ? words.length === 1 && words[0] === word && !typed : typed === nameOf(word);
}
export function scoreOf(flock, week) {
  const pleased = (tries, i) => tries.findIndex((o) => answerTo(meantBy(flock, i), o).ok);
  const at = week.birds.map(pleased);
  const heard = symbolsHeard(flock, week);
  return {
    seed: week.seed,
    letter: flock.letter.slice(0, LINES).filter((m, i) => week.pack[i] && answerTo(m, week.pack[i]).ok).length,
    sold: at.filter((i) => i >= 0).length,
    first: at.filter((i) => i === 0).length,
    words: heard.filter((s) => isRight(flock, week, s)).length,
    heard: heard.length,
  };
}
