// Proves the puzzles of Quiet Hours and rates them: node scripts/quiet/check.mjs
// With --all, the almanac's 366 pages too.
// It prints how hard each is, and no answers. `prove` is used by the unit test.
import { pathToFileURL } from "node:url";
import { LEDGER } from "../../app/quiet/after.js";
import { DATES, pageTown } from "../../app/quiet/almanac.js";
import { TOWNS, atHour } from "../../app/quiet/towns.js";
import { judge, mapsOf } from "../../app/quiet/sound.js";
import { fiddler, nearly, plansOf, rate, rng, seen, spareBell } from "./maker.mjs";
import { proveNight } from "./night.mjs";
import { fiddle, oneWrong, proveFlood } from "./thaw.mjs";
import * as stand from "./stand.mjs";

// A town as the maker sees it, with only its own houses.
export function asMade(town) {
  return { ...town, ...seen(town.houses.map((h) => h.place), town.houses.map((h) => h.walk), mapsOf(town), town.towers.length, town.houses.findIndex((h) => h.dog)) };
}
const housesOf = (town) => town.houses.flatMap(({ asleep, two, walk, dog }, h) => (dog ? [] : [{ h, asleep, two, walk }]));
const planOf = (p) => p.reduce((plan, v, i) => (i % 2 ? [...plan.slice(0, -1), { tower: p[i - 1], late: v }] : [...plan, null]), []);

// The same for a whole night: one way to hang the bells, and one timing an hour.
// `alone` is how many ways to hang them would serve each hour by itself.
export function proveWhole(town) {
  const t = asMade(town);
  const hours = town.hours.map((_, h) => atHour(town, h).houses.flatMap(({ asleep, two, out, dog }, i) => (out || dog ? [] : [{ h: i, asleep, two }])));
  const answer = { on: town.answer.map(([tower]) => tower), late: town.hours.map((_, h) => town.answer.map(([, late]) => late[h])) };
  const judged = town.hours.every((_, h) => { const one = atHour(town, h); return judge(one, t.maps, one.answer.map(([tower, late]) => ({ tower, late }))).every((x) => x.right); });
  return { ...proveNight(t, town.bells, hours, answer), judged };
}

// Every plan that solves it, every one that nearly might, and whether some of
// the bells would do.
export function prove(town) {
  if (town.flood) return proveFlood(town);
  if (town.stand) return stand.proveStand(town);
  const t = asMade(town);
  const plans = plansOf(town.towers.length, town.bells);
  const hs = housesOf(town);
  const close = plans.filter((p) => hs.every((x) => nearly(t, town.bells, p, x)));
  // The app's own judge has the last word on those, and on the answer.
  const right = close.filter((p) => judge(town, t.maps, planOf(p)).every((h) => h.right));
  return { plans: plans.length, right, close, spare: spareBell(t, town.bells, hs) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log("puzzle            plans  one house wrong  strikes by fiddling");
  let bad = 0;
  for (const town of [...TOWNS, ...LEDGER, ...(process.argv.includes("--all") ? DATES.map(pageTown) : [])]) {
    if (town.hours) {
      const { one, all, close, spare, alone, judged } = proveWhole(town);
      const ok = one && !close && !spare && judged;
      if (!ok) bad++;
      console.log(`${town.id.padEnd(17)} a whole night; ways to hang the bells that serve one hour alone: ${alone.join(", ")}; all of them: ${all}${ok ? "" : "   NOT PROVED"}`);
      continue;
    }
    const { plans, right, spare } = prove(town);
    const t = town.stand ? stand.asStood(town) : asMade(town);
    const hs = housesOf(town);
    const near = town.flood ? oneWrong(town) : town.stand ? stand.oneWrong(town) : rate(t, town.bells, plansOf(town.towers.length, town.bells), { p: town.answer.flat(), hs }).near;
    const ok = right.length === 1 && !spare;
    if (!ok) bad++;
    console.log(`${town.id.padEnd(17)} ${String(plans).padStart(5)} ${String(near).padStart(16)} ${String(town.flood ? fiddle(rng(1), town) : fiddler(rng(1), t, town.bells, { hs }, 5, 5000, town.stand ? stand.suits : undefined)).padStart(20)}${ok ? "" : "   NOT PROVED"}`);
  }
  if (bad) process.exitCode = 1;
}
