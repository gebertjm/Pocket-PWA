// How fair Stopover's flocks are, over many more than the tests try.
//   npm run check:stopover [-- how many (1000) [starting number]]
//   npm run check:stopover -- advanced [how many (300) [starting number]]
// Tells how many are turned away before they land, and how the pretend player with a
// notebook does with the rest, by how a flock counts and whether it joins words.
import { LATE, SEEDS, makeFlock, rng } from "../../app/stopover/flock.js";
import { MIXES, TRAITS, traitsOf } from "../../app/stopover/deep.js";
import { isDeepFair, playDeep } from "../../app/stopover/proof.js";
import { Notebook, WAYS, isFair, playWeek, waysOf } from "../../app/stopover/fair.js";

const advanced = process.argv[2] === "advanced";
const [many = advanced ? 300 : 1000, from = 1] = process.argv.slice(advanced ? 3 : 2).map(Number);
const r = rng(from);
if (advanced) {
  // The mixes take turns, so each has as many.
  const times = [];
  const seen = TRAITS.map((name) => ({ name, all: 0, sold: 0 }));
  let away = 0;
  for (let i = 0; i < many; i++) {
    const flock = makeFlock(SEEDS * (1 + (i % (MIXES - 1))) + Math.floor(r() * SEEDS));
    const began = performance.now();
    const fair = isDeepFair(flock);
    times.push(performance.now() - began);
    if (!fair) { away++; continue; }
    const { sold } = playDeep(flock, 21);
    for (const s of seen) if (traitsOf(flock.seed).includes(s.name)) { s.all++; s.sold += sold; }
  }
  times.sort((a, b) => a - b);
  console.log(`${many} advanced flocks, ${away} turned away. Checking one took ${times[many >> 1].toFixed(0)} ms as a rule and ${times.at(-1).toFixed(0)} at most.`);
  for (const { name, all, sold } of seen) console.log(`${name}: ${all} flocks. The one that misses nothing pleased ${(sold / all).toFixed(1)} of 40 birds.`);
  process.exit();
}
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
