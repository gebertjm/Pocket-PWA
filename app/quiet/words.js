// The words the puzzle screen puts together. Pure, so they can be tested.
import { HIGH, TOGETHER, pairIn } from "./sound.js";

export const listed = (names) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);
const cap = (s) => s[0].toUpperCase() + s.slice(1);

export const halves = (n) => `${Math.floor(n) || (n % 1 ? "" : "0")}${n % 1 ? "½" : ""}`;
// `free` is for when there's no clock to be late after.
export const noClock = (town) => Boolean(town.flood || town.stand);
export const lateness = (n, free = false) => (free ? (n === 0 ? "at once" : `${halves(n)} ${n <= 1 ? "tick" : "ticks"} in`) : n === 0 ? "with the clock" : `${halves(n)} ${n <= 1 ? "tick" : "ticks"} late`);

// "low bell", or "second low bell" when there are several with that voice.
const ORDER = ["first", "second", "third", "fourth"];
export function bellName(bells, i) {
  const alike = bells.flatMap((b, j) => (b.voice === bells[i].voice ? [j] : []));
  return `${alike.length > 1 ? `${ORDER[alike.indexOf(i)]} ` : ""}${bells[i].voice === HIGH ? "high" : "low"} bell`;
}
const OTHERS = { second: "the second clock", echo: "the echo", dog: "Button" };
const soundName = (bells, s) => (s.bell === null ? OTHERS[s.by] ?? "the clock" : `the ${bellName(bells, s.bell)}`);
// Several of them. Two low bells that are all there are of them go together.
function named(bells, sounds) {
  const low = sounds.filter((s) => s.bell !== null && bells[s.bell].voice !== HIGH);
  if (low.length !== 2 || bells.filter((b) => b.voice !== HIGH).length !== 2) return listed(sounds.map((s) => soundName(bells, s)));
  return listed([...sounds.filter((s) => !low.includes(s)).map((s) => soundName(bells, s)), "both low bells"]);
}

// The same with the water on its way, `last` being how long the house has.
function beforeWater(town, { who, two, dog, last }, heard) {
  const left = heard.filter((s) => s.gone === null);
  const pair = two && pairIn(heard);
  const first = two ? pair?.[1] : left[0];
  const all = (list) => named(town.bells, list);
  const when = first && (first.time <= last ? "in time" : "but too late");
  const what = !heard.length ? "No bell gets here."
    : !left.length ? "The bells cancel out, and there’s nothing to hear."
      : dog ? `${cap(all([first]))} reaches her, ${when}, and she barks.`
        : pair ? `${who.many ? "Hear" : "Hears"} ${all(pair)} together, ${when}.`
          : two ? `${left.length > 1 ? "The sounds arrive apart" : `${cap(all(left))} arrives alone`}.`
            : `${who.many ? "Hear" : "Hears"} ${all([first])}, ${when}.`;
  return `${who.label}, asleep. ${two ? `${who.two}: it takes two at once. ` : ""}Dry until ${halves(last)}. ${what}`;
}

// Whether somebody got the hour on the hour: "early", "late", or null if it was.
export const offBy = (time, due) => (Math.abs(time - due) <= TOGETHER ? null : time < due ? "early" : "late");
// The same with the clock away, for somebody who should have had the hour at `due`.
function onTheHour(town, { who, two, walk }, heard, due) {
  const left = heard.filter((s) => s.gone === null);
  const pair = two && pairIn(heard);
  const first = two ? pair?.[1] : left[0];
  const wrong = first && offBy(first.time, due);
  const when = !first ? "" : wrong ? `, too ${wrong}` : ", right on the hour";
  const what = !heard.length ? (walk ? "No bell catches up." : "No bell gets here.")
    : !left.length ? "The bells cancel out, and there’s nothing to hear."
      : pair ? `${who.many ? "Hear" : "Hears"} ${named(town.bells, pair)} together${when}.`
        : two ? `${left.length > 1 ? "The sounds arrive apart" : `${cap(named(town.bells, left))} arrives alone`}.`
          : `${who.many ? "Hear" : "Hears"} ${named(town.bells, [first])}${left.length > 1 ? " first" : ""}${when}.`;
  return `${who.label}, awake${walk ? " and walking" : ""}. ${two ? `${who.two}: it takes two at once. ` : ""}${what}`;
}

// What somebody hears at their window, from sound.js's hear(). `due` is when the
// hour used to get to them, if the clock is away.
export function atWindow(town, house, heard, due = null) {
  if (town.flood) return beforeWater(town, house, heard);
  if (town.stand && !house.asleep) return onTheHour(town, house, heard, due);
  const { who, asleep, out, two, walk, dog } = house;
  if (dog) {
    const first = heard.find((s) => s.gone === null);
    return `${who.label}, asleep. ${first ? `${cap(soundName(town.bells, first))} reaches her, and she barks once.` : heard.length ? "The sounds cancel out, so she sleeps on." : "Nothing reaches her."}`;
  }
  if (out) return `${who.label}, out for now. Nothing here can wake them.`;
  const left = heard.filter((s) => s.gone === null);
  const all = (list) => named(town.bells, list);
  const pair = two && pairIn(heard);
  const hears = who.many ? "Hear" : "Hears";
  const what = !heard.length ? (walk ? "No sound catches up." : "Nothing reaches this window.")
    : !left.length ? `The sounds cancel out, so it’s quiet${walk ? "" : " here"}.`
      : pair ? `${hears} ${all(pair)} together.`
        : two ? (left.length > 2 ? `${["Three", "Four", "Five", "Six"][left.length - 3]} sounds arrive, one at a time.` : `${cap(all(left))} ${left.length > 1 ? "arrive apart" : "arrives alone"}.`)
          : `${hears} ${all(left)}.`;
  return `${who.label}, ${walk ? `${asleep ? "walking asleep" : "awake and walking"}` : asleep ? "asleep" : "awake"}. ${two ? `${who.two}: it takes two at once. ` : ""}${what}`;
}

// The same with times, for a screen reader.
export function arrivals(town, heard, due = null) {
  const hour = due === null ? [] : [`The hour is due at ${due.toFixed(1)}.`];
  return [...hour, ...(heard.length ? heard.map((s) => `${cap(soundName(town.bells, s))} arrives at ${s.time.toFixed(1)}.`) : ["No sound gets here."])].join(" ");
}

// Who somebody is and how they are, for a screen reader.
export function whoIs({ who, asleep, out, two, walk, place, last }) {
  const how = out ? "out" : asleep ? "asleep" : "awake";
  const spot = (p) => where(p).replace("in the ", "");
  if (walk && !out) return `${who.label}, ${how}, walking from the ${spot(place)} to the ${spot(walk.at(-1))}`;
  return `${who.label}, ${how}${two && !out ? `, ${who.many ? "hear" : "hears"} only two sounds at once` : ""}, ${where(place)}${last === undefined ? "" : `, dry until ${halves(last)}`}`;
}

// How the strike went, from sound.js's judge(). `hour` is the last one struck on
// a whole night, or null.
export function result(town, judged, hour = null) {
  if (town.flood) {
    const names = (is) => listed(town.houses.filter((_, i) => !judged[i].right && is(judged[i].time)).map((h) => h.who.name));
    const [deaf, slow] = [names((t) => t === null), names((t) => t !== null)];
    if (!deaf && !slow) return town.real ? "Everybody is up, and out of doors." : "That would get everybody up in time.";
    return [town.real ? "Not like that." : "", deaf ? `${cap(deaf)} would sleep through it.` : "", slow ? `The water would get to ${slow} first.` : ""].filter(Boolean).join(" ");
  }
  const of = (asleep) => town.houses.filter((h, i) => h.asleep === asleep && !judged[i].right).map((h) => h.who.name);
  const woke = of(true);
  const missed = of(false);
  if (town.stand) {
    const told = (which) => listed(town.houses.filter((h, i) => !h.asleep && !judged[i].right && (judged[i].time === null ? "missed" : offBy(judged[i].time, judged[i].due)) === which).map((h) => h.who.name));
    const [early, late, never] = ["early", "late", "missed"].map(told);
    if (!woke.length && !missed.length) return town.houses.some((h) => h.asleep && !h.dog) ? "They all had the hour when it was due, and the rest slept." : "They all had the hour when it was due.";
    return [woke.length ? `${listed(woke)} woke up.` : "", early && `The hour came too early for ${early}.`, late && `The hour came too late for ${late}.`, never && `${never} never heard the hour.`].filter(Boolean).map(cap).join(" ");
  }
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
    says: `${hour === null ? "The" : `At ${town.hours[hour]}, the`} ${kinds[i]} bell in the lit tower rings ${lateness(late, noClock(town))}.`,
  });
  if (!town.hours) return town.answer.flatMap(([, late], i) => [where1(i), when(i, late, null)]);
  return [...town.answer.map((_, i) => where1(i)), ...town.hours.flatMap((_, h) => town.answer.map(([, late], i) => when(i, late[h], h)))];
}
