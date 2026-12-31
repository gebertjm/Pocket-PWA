// How Last Ferry's nights go, over many more than the tests try.
//   npm run check:ferry [-- how many (2000) [starting number [landing, or "all" of them [fitting]]]]
// Tells what each pretend skipper brings ashore and how often they lose a boat, and how much
// water comes in and from what. With "all" there's a line for each landing instead.
import { CROSSINGS, ON, ashore, letIn, move, night } from "../../app/ferry/rules.js";
import { sail } from "../../app/ferry/skippers.js";
import { FITS, LAMPS, NIGHTS } from "../../app/ferry/save.js";

const [many = 2000, first = 1] = process.argv.slice(2, 4).map(Number);
const [where = "home", fit = ""] = process.argv.slice(4);
if (!["home", "all", ...LAMPS].includes(where) || !["", ...FITS].includes(fit)) throw new Error(`Landings: home, ${LAMPS.join(", ")}. Fittings: ${FITS.join(", ")}.`);
const share = (n, of) => `${((100 * n) / of).toFixed(1)}%`;
const SKIPPERS = [["odds", "The old hand"], ["habit", "Force of habit"]];
function run(who, from) {
  const drops = { wave: 0, lean: 0, goats: 0 };
  let pumped = 0;
  const nights = [];
  let [lost, aboard, took] = [0, 0, 0];
  for (let i = 0; i < many; i++) {
    const seed = (first + i * 2137) % NIGHTS;
    const began = performance.now();
    const g = sail(seed, who, from, fit);
    took += performance.now() - began;
    nights.push(ashore(g));
    for (const boat of g.landed) { lost += boat.pay === null; aboard += boat.aboard; }
    let h = night(seed, from, fit);
    for (const m of g.moves) { const next = move(h, m); if (m !== ON) { const more = letIn(h.boat, next.boat); for (const why of more) drops[why]++; pumped += h.boat.drops.length + more.length - next.boat.drops.length; } h = next; }
  }
  nights.sort((a, b) => a - b);
  return { nights, average: (nights.reduce((a, b) => a + b) / many).toFixed(1), lost: share(lost, many * CROSSINGS), aboard: (aboard / many).toFixed(1), drops, pumped, took: (took / many).toFixed(1) };
}
if (where === "all") {
  for (const from of ["home", ...LAMPS]) console.log(`${from.padEnd(6)} ${SKIPPERS.map(([who, name]) => { const r = run(who, from); return `${name}: ${r.average} coins, ${r.lost} lost, ${r.aboard} aboard`; }).join(".  ")}.`);
} else {
  for (const [who, name] of SKIPPERS) {
    const { nights, average, lost, aboard, drops, pumped, took } = run(who, where);
    console.log(`${name}: ${average} coins a night (half between ${nights[many >> 2]} and ${nights[(3 * many) >> 2]}, at most ${nights.at(-1)}), ${lost} of boats lost, ${aboard} passengers, ${took} ms.`);
    console.log(`  Drops a night: ${Object.entries(drops).map(([why, n]) => `${(n / many).toFixed(1)} from ${why === "wave" ? "waves" : why}`).join(", ")}${pumped ? `, and ${(pumped / many).toFixed(1)} pumped out` : ""}.`);
  }
}
