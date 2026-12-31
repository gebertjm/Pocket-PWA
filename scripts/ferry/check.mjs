// How Last Ferry's nights go, over many more than the tests try.
//   npm run check:ferry [-- how many (2000) [starting number]]
// Tells what each pretend skipper brings ashore and how often they lose a boat, and how much
// water comes in and from what.
import { CROSSINGS, ON, ashore, move, night } from "../../app/ferry/rules.js";
import { sail } from "../../app/ferry/skippers.js";
import { NIGHTS } from "../../app/ferry/save.js";

const [many = 2000, from = 1] = process.argv.slice(2).map(Number);
const share = (n, of) => `${((100 * n) / of).toFixed(1)}%`;
for (const [who, name] of [["odds", "The old hand"], ["habit", "Force of habit"]]) {
  const drops = { wave: 0, lean: 0, goats: 0 };
  const nights = [];
  let [lost, aboard, took] = [0, 0, 0];
  for (let i = 0; i < many; i++) {
    const seed = (from + i * 2137) % NIGHTS;
    const began = performance.now();
    const g = sail(seed, who);
    took += performance.now() - began;
    nights.push(ashore(g));
    for (const boat of g.landed) { lost += boat.pay === null; aboard += boat.aboard; }
    let h = night(seed);
    for (const m of g.moves) { const next = move(h, m); if (m !== ON) for (const why of next.boat.drops.slice(h.boat.drops.length)) drops[why]++; h = next; }
  }
  nights.sort((a, b) => a - b);
  console.log(`${name}: ${(nights.reduce((a, b) => a + b) / many).toFixed(1)} coins a night (half between ${nights[many >> 2]} and ${nights[(3 * many) >> 2]}, at most ${nights.at(-1)}), ${share(lost, many * CROSSINGS)} of boats lost, ${(aboard / many).toFixed(1)} passengers, ${(took / many).toFixed(1)} ms.`);
  console.log(`  Drops a night: ${Object.entries(drops).map(([why, n]) => `${(n / many).toFixed(1)} from ${why === "wave" ? "waves" : why}`).join(", ")}.`);
}
