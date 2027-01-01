// What Locksmiths says. Pins count from 1 here.
import { GIVEN_UP, keys, lockOf, score } from "./rules.js";
import { fairOf } from "./fair.js";

export const NAME = { rod: "Rod", stop: "Stop", spring: "Spring", false: "False catch" };
export const WHAT = {
  rod: "Pressing one pin knocks a certain other pin down, if it’s up.",
  stop: "One pin won’t move until a certain other pin is up.",
  spring: "One pin drops at the second press after it. It looks just like a rod, so it’s only safe in the last two.",
  false: "One pin only holds if a certain other was up first. It shows when they’re all up and the lock stays shut.",
};
export const HOW = [
  "Get every pin up, in one go. Press them in any order you like. A pin that holds stays up.",
  "One slip drops them all, and that was one try. Your tries stay listed, so you can work out what went wrong.",
  "The lid tells you which parts are inside, but not which pins they’re on.",
  "There’s no clock. The fair number is what a careful player averages on that lock.",
];

const COUNTS = ["no", "one", "two", "three", "four", "five", "six"];
export const word = (n) => COUNTS[n] ?? String(n);
export const cap = (s) => s[0].toUpperCase() + s.slice(1);
export const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const tries = (n) => count(n, "try", "tries");
export const some = (n) => `${word(n)} ${n === 1 ? "lock" : "locks"}`;
const and = (texts) => (texts.length < 2 ? texts.join("") : `${texts.slice(0, -1).join(", ")} and ${texts.at(-1)}`);
export const pinText = (pins) => and(pins.map((p) => String(p + 1)));
export const dayText = (day, year = true) => new Date(`${day}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", ...(year ? { year: "numeric" } : {}), timeZone: "UTC" });

// How a try ended, in full and for the list.
export const said = ({ end, fell }, pressed, pins) => ({ stuck: `${pressed + 1} wouldn’t move.`, fell: `${pinText(fell)} fell when you pressed ${pressed + 1}.`, shut: `All ${word(pins)} up, and still shut.`, open: "Open." })[end];
export const short = ({ end, fell }, pressed) => ({ stuck: `${pressed + 1} wouldn’t move`, fell: `${pinText(fell)} fell`, shut: "all up, still shut", open: "open" })[end];
export const after = ({ end, up }) => (end === "shut" ? "One of them isn’t really holding." : up.length > 1 || (up.length && end === "stuck") ? "They all dropped." : "That’s a try gone.");

// What's inside, for whoever may know.
const TOLD = { rod: (a, b) => `${a} knocks ${b} down`, stop: (a, b) => `${a} waits for ${b}`, spring: (a) => `${a} has the spring`, false: (a, b) => `${a} holds only after ${b}` };
export const partText = ([kind, ...at]) => TOLD[kind](...at.map((p) => p + 1));
export const insideText = (lock) => lock.parts.map(partText).join(", ");

export const waysText = (n) => { const many = keys(lockOf(n)).length; return many === 1 ? "Only one order opens it." : `It opens in ${many} different orders.`; };
export const against = (many, n) => { const fair = fairOf(n); return many < fair ? "better than the fair number" : many === fair ? "right on the fair number" : `against a fair number of ${fair}`; };
export const wentText = (play) => (play.gave ? `Given up after ${tries(play.tries.length)}, so it counts as ${score(play)}` : `Open in ${tries(play.tries.length)}`);
export const GAVE = `Giving up counts as ${word(GIVEN_UP)} more tries.`;

// ---------- Messages to send ----------
const PASTE = "Copy this whole message and paste it into Locksmiths, in Pocket.";
export const locksMessage = (codes) => `${cap(some(codes.length))} for you to crack. ${PASTE}\n${codes.join("\n")}`;
export const backMessage = (plays, codes) => `Your ${plays.length === 1 ? "lock" : `${word(plays.length)} locks`}: ${and(plays.map((p) => (p.gave ? `gave up after ${p.tries.length}` : `open in ${p.tries.length}`)))}. ${PASTE} You can watch me do it.\n${codes.join("\n")}`;
export const dayMessage = (play, code) => `Lock of the day, ${dayText(play.day)}: ${play.gave ? `gave up after ${tries(play.tries.length)}` : `open in ${tries(play.tries.length)}`}, fair number ${fairOf(play.n)}. Once you’ve done it too, paste this into Locksmiths to watch me.\n${code}`;
