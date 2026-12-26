// SPOILERS: this file is about what comes after the end of Quiet Hours, which
// Pocket's owner is playing blind.
//
// Makes, proves and rates the puzzles where the bells stand in for the clock: the
// first thing that anyone awake hears has to come when the clock would have got to
// them, and anyone asleep still has to hear nothing. Nothing here ships but what
// is chosen from it.
import { BARK, CLOCK_REACH, HIGH, TOGETHER, dueAt, judge, mapsOf } from "../../app/quiet/sound.js";
import { LOOSE, ON, barks, beside, brink, farOf, plansOf, seen, settled, shuffled } from "./maker.mjs";

const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// A town from maker.mjs with its clock away: `due` is when it used to get to each
// home, and nothing hears it now.
export const clockless = (t) => {
  const none = (x) => ({ ...x, due: x.cd, cd: x.cd.map(() => Infinity), said: null });
  return { ...none(t), stood: t.stood && none(t.stood), without: Object.fromEntries(Object.entries(t.without ?? {}).map(([k, v]) => [k, none(v)])) };
};

// The first thing somebody hears if sounds within `tol` cancel, or for those with
// `two` the first two within `pair` of each other. Infinity if there's nothing.
export function first(t, bells, p, { h, two }, tol = TOGETHER, pair = tol) {
  const all = [...t.more[h].map((at) => [at, 1])];
  for (let i = 0; i < bells.length; i++) {
    const d = farOf(t, p[2 * i], p[2 * i + 1], h);
    if (d <= bells[i].reach) all.push([d + p[2 * i + 1], bells[i].voice]);
  }
  if (t.dog >= 0 && h !== t.dog && t.pd[h] <= BARK) { const b = barks(t, bells, p); if (b !== null) all.push([b + t.pd[h], -1]); }
  all.sort((a, b) => a[0] - b[0]);
  const hi = all.filter((x) => x[1] === HIGH);
  const lo = all.filter((x) => x[1] !== HIGH);
  const left = [];
  let [i, j] = [0, 0];
  while (i < hi.length && j < lo.length) {
    if (Math.abs(hi[i][0] - lo[j][0]) <= tol) { i++; j++; } else left.push(hi[i][0] < lo[j][0] ? hi[i++] : lo[j++]);
  }
  left.push(...hi.slice(i), ...lo.slice(j));
  left.sort((a, b) => a[0] - b[0]);
  if (!two) return left[0]?.[0] ?? Infinity;
  const k = left.findIndex((x, n) => n && x[0] - left[n - 1][0] <= pair);
  return k < 0 ? Infinity : left[k][0];
}
// The rule itself, the rule with room to spare, and what might look right.
const TOLS = [ON, 0.2, TOGETHER, 0.4, LOOSE];
export const suits = (t, bells, p, x) => (x.asleep ? first(t, bells, p, x) === Infinity : Math.abs(first(t, bells, p, x) - t.due[x.h]) <= TOGETHER);
export const surely = (t, bells, p, x) => TOLS.every((tol) => { const f = first(t, bells, p, x, tol, x.asleep ? tol : ON); return x.asleep ? f === Infinity : Math.abs(f - t.due[x.h]) <= ON; });
export const nearly = (t, bells, p, x) => TOLS.some((tol) => { const f = first(t, bells, p, x, tol, LOOSE); return x.asleep ? f === Infinity : Math.abs(f - t.due[x.h]) <= LOOSE; });
export const spareBell = (t, bells, hs) => bells.some((_, i) => {
  const fewer = bells.filter((__, j) => j !== i);
  return (fewer.length ? plansOf(t.towers.length, fewer) : [[]]).some((q) => hs.every((x) => suits(t, fewer, q, x)));
});

// One puzzle, or { fail }. `awake` and `asleep` are how many to end with, `calm`
// how many of the sleepers have to have something hidden from them, `deaf` how many
// only hear two at once, and `walker` whether somebody awake is out walking.
export function make(r, t, bells, plans, { awake = 4, asleep = 0, calm = 0, deaf = 0, walker = false, dog = null } = {}) {
  const p = plans[Math.floor(r() * plans.length)];
  if (!settled(t, bells, p)) return { fail: "a dog in two minds" };
  if (dog && (barks(t, bells, p) !== null) !== (dog === "bark")) return { fail: "the dog" };
  const ways = { on: [], two: [], walk: [], calm: [], still: [] };
  const many = (h) => bells.filter((b, i) => farOf(t, p[2 * i], p[2 * i + 1], h) <= b.reach).length;
  t.homes.forEach((_, h) => {
    if (h === t.dog || t.due[h] > CLOCK_REACH - 0.4 || brink(t, bells, p, h)) return;
    if (surely(t, bells, p, { h, asleep: false })) {
      if (!t.walks[h]) ways.on.push(h);
      else if (!suits({ ...t, ...t.stood }, bells, p, { h, asleep: false })) ways.walk.push(h);
    }
    if (t.walks[h]) return;
    if (deaf && surely(t, bells, p, { h, two: true, asleep: false })) ways.two.push(h);
    if (surely(t, bells, p, { h, asleep: true })) (many(h) ? ways.calm : ways.still).push(h);
  });
  const hs = [];
  const room = (h) => (t.dog < 0 || apart(t.homes[h], t.homes[t.dog]) >= 1.25) && hs.every((x) => apart(t.homes[h], t.homes[x.h]) >= 1.25);
  const add = (list, n, who) => { for (const h of shuffled(r, list)) { if (n <= 0) return true; if (room(h)) { hs.push({ h, ...who }); n--; } } return n <= 0; };
  if (walker && !add(ways.walk, 1, { asleep: false, walk: true })) return { fail: "no walk" };
  if (!add(ways.two, deaf, { asleep: false, two: true })) return { fail: "no two" };
  const fixed = hs.length;
  if (!add(ways.calm, calm, { asleep: true })) return { fail: "no calm" };
  if (!add(ways.still, asleep - calm, { asleep: true })) return { fail: "no room" };
  const beds = hs.length;
  add(ways.on, awake + 3, { asleep: false });
  if (hs.length < beds + Math.min(2, awake)) return { fail: "nobody on time" };
  const near = beside(p);
  const others = plans.filter((q) => !near(q)).map((q) => hs.reduce((m, x, i) => m | (nearly(t, bells, q, x) ? 1 << i : 0), 0));
  const only = (keep) => others.every((m) => (m & keep) !== keep);
  let keep = (1 << hs.length) - 1;
  if (!only(keep)) return { fail: "several" };
  const up = () => hs.reduce((n, _, i) => n + (i >= beds && keep >> i & 1), 0);
  for (const i of shuffled(r, hs.map((_, j) => j).slice(beds))) if (up() > awake && only(keep & ~(1 << i))) keep &= ~(1 << i);
  if (up() > awake) return { fail: "too many" };
  const kept = hs.filter((_, i) => keep >> i & 1);
  if (spareBell(t, bells, kept)) return { fail: "a bell to spare" };
  if (plans.some((q) => near(q) && q.some((v, i) => v !== p[i]) && kept.every((x) => suits(t, bells, q, x)))) return { fail: "half a tick out" };
  if (hs.some((_, i) => i < fixed && only(keep & ~(1 << i)))) return { fail: "for show" };
  for (const [name, was] of Object.entries(t.without)) {
    const bare = { ...t, ...was };
    if (kept.every((x) => suits(bare, bells, p, x))) return { fail: `${name} for show` };
  }
  return { p, hs: kept };
}

const planOf = (p) => p.flatMap((v, i) => (i % 2 ? [] : [{ tower: v, late: p[i + 1] }]));
export function asStood(town) {
  const maps = mapsOf(town);
  const t = clockless({ ...town, ...seen(town.houses.map((h) => h.place), town.houses.map((h) => h.walk), maps, town.towers.length, town.houses.findIndex((h) => h.dog)) });
  return { ...t, maps, due: town.houses.map((h) => dueAt(maps, h)) };
}
const housesOf = (town) => town.houses.flatMap(({ asleep, two, dog }, h) => (dog ? [] : [{ h, asleep, two }]));
// Every plan that solves it by the app's own judge, every one that nearly might,
// and whether some of the bells would do.
export function proveStand(town) {
  const t = asStood(town);
  const hs = housesOf(town);
  const plans = plansOf(town.towers.length, town.bells);
  const close = plans.filter((p) => hs.every((x) => nearly(t, town.bells, p, x)));
  const right = close.filter((p) => judge(town, t.maps, planOf(p)).every((j) => j.right));
  return { plans: plans.length, close, right, spare: spareBell(t, town.bells, hs), sure: hs.every((x) => surely(t, town.bells, town.answer.flat(), x)) };
}
export function oneWrong(town) {
  const t = asStood(town);
  return plansOf(town.towers.length, town.bells).filter((q) => housesOf(town).filter((x) => !suits(t, town.bells, q, x)).length === 1).length;
}
