// The words the puzzle screen puts together. Pure, so they can be tested.
import { HIGH } from "./sound.js";

export const listed = (names) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);
const lower = (who) => who.replace(/^The /, "the ");
const sentence = (names) => { const s = listed(names.map(lower)); return s[0].toUpperCase() + s.slice(1); };

export const halves = (n) => `${Math.floor(n) || (n % 1 ? "" : "0")}${n % 1 ? "½" : ""}`;
export const lateness = (n) => (n === 0 ? "with the clock" : `${halves(n)} ${n <= 1 ? "tick" : "ticks"} late`);

// "low bell", or "second low bell" when there are several with that voice.
const ORDER = ["first", "second", "third", "fourth"];
export function bellName(bells, i) {
  const alike = bells.flatMap((b, j) => (b.voice === bells[i].voice ? [j] : []));
  return `${alike.length > 1 ? `${ORDER[alike.indexOf(i)]} ` : ""}${bells[i].voice === HIGH ? "high" : "low"} bell`;
}
const soundName = (bells, s) => (s.bell === null ? "the clock" : `the ${bellName(bells, s.bell)}`);

// What somebody hears at their window, from sound.js's hear().
export function atWindow(town, house, heard) {
  const { who, asleep } = house;
  const left = heard.filter((s) => s.gone === null);
  const what = !heard.length ? "Nothing reaches this window." : !left.length ? "The sounds cancel out, so it’s quiet here." : `${who.endsWith("s") ? "Hear" : "Hears"} ${listed(left.map((s) => soundName(town.bells, s)))}.`;
  return `${who}, ${asleep ? "asleep" : "awake"}. ${what}`;
}

// The same with times, for a screen reader.
export function arrivals(town, heard) {
  if (!heard.length) return "No sound gets here.";
  return `${heard.map((s) => { const n = soundName(town.bells, s); return `${n[0].toUpperCase()}${n.slice(1)} arrives at ${s.time.toFixed(1)}.`; }).join(" ")}`;
}

// How the strike went, from sound.js's judge().
export function result(town, judged) {
  const of = (asleep) => town.houses.filter((h, i) => h.asleep === asleep && !judged[i].right).map((h) => h.who);
  const woke = of(true);
  const missed = of(false);
  if (!woke.length && !missed.length) return "Everyone slept, and everyone awake heard the hour.";
  return [woke.length ? `${sentence(woke)} woke up.` : "", missed.length ? `${sentence(missed)} never heard the hour.` : ""].filter(Boolean).join(" ");
}

// Where a place is, for somebody who can't see the town.
export function where([x, y]) {
  const row = y < 3 ? "top" : y < 6 ? "middle" : "bottom";
  const col = x < 2.4 ? "left" : x < 4.6 ? "centre" : "right";
  return row === "middle" && col === "centre" ? "in the middle" : `${row} ${col}`;
}

// The hints, one at a time: a tower for a bell, then when it rings there.
export function hintsOf(town) {
  return town.answer.flatMap(([tower, late], i) => {
    const kind = town.bells[i].voice === HIGH ? "high" : "low";
    return [
      { tower, label: kind, says: `A ${kind} bell belongs in the lit tower.` },
      { tower, label: `${kind} ${halves(late)}`, says: late ? `The ${kind} bell in the lit tower rings ${lateness(late)}.` : `The ${kind} bell in the lit tower rings with the clock.` },
    ];
  });
}
