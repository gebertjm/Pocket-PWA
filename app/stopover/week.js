// One flock's five days: where the week has got to, what has been heard, and what each
// thing the player does changes. Pure. A week is what save.js keeps; nothing here
// changes one, it gives back the next. An offer is [thing, how many, size].
import { BIRDS, DAYS, LINES } from "./flock.js";
import { WORDS, plain, react } from "./tongue.js";
import { ORDER_MAX } from "./save.js";

export const TRIES = 2;
const ALL = DAYS * BIRDS;
export const asOffer = ([g, n, z]) => ({ g, n, z });
export const meantBy = (flock, i) => flock.days[Math.floor(i / BIRDS)][i % BIRDS];
export const answerTo = (m, offer) => react(m, asOffer(offer));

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
  return week.order.length < ORDER_MAX && (!flock.joins(s) || (last !== undefined && !flock.joins(last)));
}
export const addWord = (flock, week, s) => (canAdd(flock, week, s) ? { ...week, order: [...week.order, s] } : week);
// Taking out a symbol takes the mark on it too.
export function dropWord(flock, week, i) {
  const n = !flock.joins(week.order[i]) && flock.joins(week.order[i + 1]) ? 2 : 1;
  return { ...week, order: week.order.filter((_, j) => j < i || j >= i + n) };
}
export const sendOrder = (week, order = week.order) => ({ ...week, orders: [...week.orders, order], order: [] });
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
// `order: true` for the player's own, or `line` for one from the letter.
export function heardSoFar(flock, week) {
  const { phase, day } = whereIs(week);
  const out = [];
  week.birds.forEach((tries, i) => {
    const m = meantBy(flock, i);
    out.push({ day: Math.floor(i / BIRDS), phrase: flock.phrase(m), m, tries });
    const night = (i + 1) / BIRDS - 1;
    if (Number.isInteger(night) && week.orders[night]?.length) out.push({ day: night, phrase: week.orders[night], order: true });
  });
  if (phase === "bird") out.push({ day, phrase: birdNow(flock, week).phrase, m: birdNow(flock, week).m, tries: week.tries, here: true });
  if (phase === "letter" || phase === "over") flock.letter.forEach((m, line) => out.push({ day, phrase: flock.phrase(m), line }));
  return out;
}
// The symbols in them, in the order they were first heard.
export const symbolsHeard = (flock, week) => [...new Set(heardSoFar(flock, week).filter((e) => !e.order).flatMap((e) => e.phrase))];

// ---------- How it went ----------
export function isRight(flock, week, s) {
  const { words = [], own = "" } = week.guess[s] ?? {};
  const word = plain(flock.wordOf[s]); // either word for two is "two"
  const typed = own.trim().toLowerCase();
  return words.length ? words.length === 1 && words[0] === word && !typed : typed === WORDS[word];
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
