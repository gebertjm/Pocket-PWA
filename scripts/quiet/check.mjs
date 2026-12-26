// Proves the puzzles of Quiet Hours and rates them: node scripts/quiet/check.mjs
// It prints how hard each is, and no answers. `prove` is used by the unit test.
import { pathToFileURL } from "node:url";
import { TOWNS, atHour } from "../../app/quiet/towns.js";
import { TOGETHER, at, judge, mapsOf } from "../../app/quiet/sound.js";
import { LOOSE, fiddler, plansOf, quiet, rate, rng } from "./maker.mjs";
import { proveNight } from "./night.mjs";

// A town as the maker sees it, with only its own houses.
export function asMade(town) {
  const maps = mapsOf(town);
  const homes = town.houses.map((h) => h.place);
  return { ...town, homes, maps, cd: homes.map((h) => at(maps[0], h)), td: town.towers.map((_, i) => homes.map((h) => at(maps[i + 1], h))) };
}
const planOf = (p) => p.reduce((plan, v, i) => (i % 2 ? [...plan.slice(0, -1), { tower: p[i - 1], late: v }] : [...plan, null]), []);

// The same for a whole night: one way to hang the bells, and one timing an hour.
// `alone` is how many ways to hang them would serve each hour by itself.
export function proveWhole(town) {
  const t = asMade(town);
  const hours = town.hours.map((_, h) => atHour(town, h).houses.flatMap(({ asleep, out }, i) => (out ? [] : [{ h: i, asleep }])));
  const answer = { on: town.answer.map(([tower]) => tower), late: town.hours.map((_, h) => town.answer.map(([, late]) => late[h])) };
  const judged = town.hours.every((_, h) => { const one = atHour(town, h); return judge(one, t.maps, one.answer.map(([tower, late]) => ({ tower, late }))).every((x) => x.right); });
  return { ...proveNight(t, town.bells, hours, answer), judged };
}

// Every plan that solves it, every one that nearly might, and whether some of
// the bells would do.
export function prove(town) {
  const t = asMade(town);
  const plans = plansOf(town.towers.length, town.bells);
  const all = (bells, p, tol) => town.houses.every((h, i) => (h.asleep ? quiet(t, bells, p, i, tol) : !quiet(t, bells, p, i, TOGETHER)));
  const close = plans.filter((p) => all(town.bells, p, LOOSE));
  // The app's own judge has the last word on those, and on the answer.
  const right = close.filter((p) => judge(town, t.maps, planOf(p)).every((h) => h.right));
  const spare = town.bells.some((_, i) => {
    const fewer = town.bells.filter((__, j) => j !== i);
    return (fewer.length ? plansOf(town.towers.length, fewer) : [[]]).some((p) => all(fewer, p, TOGETHER));
  });
  return { plans: plans.length, right, close, spare };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log("puzzle            plans  one house wrong  strikes by fiddling");
  let bad = 0;
  for (const town of TOWNS) {
    if (town.hours) {
      const { one, all, close, spare, alone, judged } = proveWhole(town);
      const ok = one && !close && !spare && judged;
      if (!ok) bad++;
      console.log(`${town.id.padEnd(17)} a whole night; ways to hang the bells that serve one hour alone: ${alone.join(", ")}; all of them: ${all}${ok ? "" : "   NOT PROVED"}`);
      continue;
    }
    const t = asMade(town);
    const { plans, right, spare } = prove(town);
    const hs = town.houses.map((h, i) => ({ h: i, asleep: h.asleep }));
    const { near } = rate(t, town.bells, plansOf(town.towers.length, town.bells), { p: town.answer.flat(), hs });
    const ok = right.length === 1 && !spare;
    if (!ok) bad++;
    console.log(`${town.id.padEnd(17)} ${String(plans).padStart(5)} ${String(near).padStart(16)} ${String(fiddler(rng(1), t, town.bells, { hs })).padStart(20)}${ok ? "" : "   NOT PROVED"}`);
  }
  if (bad) process.exitCode = 1;
}
