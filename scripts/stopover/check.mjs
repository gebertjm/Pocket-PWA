// How fair Stopover's flocks are, over many more than the tests try.
//   npm run check:stopover [-- how many (1000) [starting number]]
// Tells how many are turned away before they land, and how the pretend player with a
// notebook does with the rest, by how a flock counts and whether it joins words.
import { LATE, SEEDS, makeFlock, rng } from "../../app/stopover/flock.js";
import { Notebook, WAYS, isFair, playWeek, waysOf } from "../../app/stopover/fair.js";

const [many = 1000, from = 1] = process.argv.slice(2).map(Number);
const r = rng(from);
const rows = [];
let away = 0;
let slowest = 0;
for (let i = 0; i < many; i++) {
  const flock = makeFlock(LATE + Math.floor(r() * (SEEDS - LATE)));
  const began = performance.now();
  const fair = isFair(flock);
  slowest = Math.max(slowest, performance.now() - began);
  if (!fair) { away++; continue; }
  const weeks = [21, 22, 23, 24, 25, 26].map((luck) => playWeek(flock, Notebook, luck));
  const mean = (k) => weeks.reduce((sum, w) => sum + w[k], 0) / weeks.length;
  rows.push({ ways: waysOf(flock.seed), letter: mean("letter"), sold: mean("sold") });
}
console.log(`${many} flocks, ${away} turned away. The slowest to check took ${slowest.toFixed(0)} ms.`);
for (const way of WAYS) {
  const these = rows.filter((x) => x.ways.includes(way));
  const mean = (k) => (these.reduce((sum, x) => sum + x[k], 0) / these.length).toFixed(1);
  console.log(`${way}: ${these.length} flocks. With a notebook, ${mean("letter")} of 6 lines and ${mean("sold")} of 40 birds. The worst letter was ${Math.min(...these.map((x) => x.letter)).toFixed(1)}.`);
}
