// The words the puzzle screen puts together. Pure, so they can be tested.
import { HIGH } from "./sound.js";

export const listed = (names) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);
const cap = (s) => s[0].toUpperCase() + s.slice(1);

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
  const { who, asleep, out } = house;
  if (out) return `${who.label}, out for now. Nothing here can wake them.`;
  const left = heard.filter((s) => s.gone === null);
  const what = !heard.length ? "Nothing reaches this window." : !left.length ? "The sounds cancel out, so it’s quiet here." : `${who.many ? "Hear" : "Hears"} ${listed(left.map((s) => soundName(town.bells, s)))}.`;
  return `${who.label}, ${asleep ? "asleep" : "awake"}. ${what}`;
}

// The same with times, for a screen reader.
export function arrivals(town, heard) {
  if (!heard.length) return "No sound gets here.";
  return `${heard.map((s) => `${cap(soundName(town.bells, s))} arrives at ${s.time.toFixed(1)}.`).join(" ")}`;
}

// How the strike went, from sound.js's judge(). `hour` is the last one struck on
// a whole night, or null.
export function result(town, judged, hour = null) {
  const of = (asleep) => town.houses.filter((h, i) => h.asleep === asleep && !judged[i].right).map((h) => h.who.name);
  const woke = of(true);
  const missed = of(false);
  if (!woke.length && !missed.length) return hour ? "Three hours went by, and nobody lost a wink." : "Everyone slept, and everyone awake heard the hour.";
  const said = [woke.length ? `${listed(woke)} woke up.` : "", missed.length ? `${listed(missed)} never heard the hour.` : ""].filter(Boolean);
  return [hour ? `At ${hour}, ${said[0]}` : cap(said[0]), ...said.slice(1).map(cap)].join(" ");
}

// Where a place is, for somebody who can't see the town.
export function where([x, y]) {
  const row = y < 3 ? "top" : y < 6 ? "middle" : "bottom";
  const col = x < 2.4 ? "left" : x < 4.6 ? "centre" : "right";
  return row === "middle" && col === "centre" ? "in the middle" : `${row} ${col}`;
}

// The hints, one at a time: a tower for each bell, then when it rings there. On
// a whole night a time belongs to one `hour`; otherwise that's null.
export function hintsOf(town) {
  const kinds = town.bells.map((b) => (b.voice === HIGH ? "high" : "low"));
  const where1 = (i) => ({ tower: town.answer[i][0], hour: null, label: kinds[i], says: `A ${kinds[i]} bell belongs in the lit tower.` });
  const when = (i, late, hour) => ({
    tower: town.answer[i][0], hour, label: `${kinds[i]} ${halves(late)}`,
    says: `${hour === null ? "The" : `At ${town.hours[hour]}, the`} ${kinds[i]} bell in the lit tower rings ${lateness(late)}.`,
  });
  if (!town.hours) return town.answer.flatMap(([, late], i) => [where1(i), when(i, late, null)]);
  return [...town.answer.map((_, i) => where1(i)), ...town.hours.flatMap((_, h) => town.answer.map(([, late], i) => when(i, late[h], h)))];
}
