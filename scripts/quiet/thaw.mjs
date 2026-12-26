// SPOILERS: this file is about the last part of Quiet Hours, which Pocket's owner
// is playing blind. Nothing in here belongs in chat, docs, issues or PRs.
//
// Makes, proves and rates the puzzles of the flood: no clock, everybody has to
// hear a bell before the water gets to them, and nobody may be missed because
// two bells hid each other. Nothing here ships but what is chosen from it.
import { BARK, HIGH, TOGETHER, at, dryUntil, judge, mapsOf } from "../../app/quiet/sound.js";
import { LATE, ON, makeTown, plansOf, shuffled } from "./maker.mjs";

const SPARE = 0.25; // ticks: the answer gets to everybody this long before the water
const [TIGHT, WIDE] = [0.25, 0.35]; // what might be taken for together, or not
const EDGE = 0.4; // steps: and by a bell that carries this much farther than it has to

// How long each bell takes to each house, as the proof needs it.
export function drowned(town, homes, dog = -1) {
  const maps = mapsOf(town);
  return {
    homes, dog, many: town.towers.length, maps,
    last: homes.map((p) => dryUntil(maps, p)),
    td: town.towers.map((_, a) => homes.map((p) => at(maps[a + 1], p))),
    pd: homes.map((p) => (dog < 0 ? Infinity : at(maps.dog, p))),
  };
}
const HI = new Float64Array(6);
const LO = new Float64Array(6);
const put = (list, n, v) => { let i = n; while (i && list[i - 1] > v) { list[i] = list[i - 1]; i--; } list[i] = v; };
// When somebody wakes, if sounds within `tol` cancel and those within `pair` are
// two at once. Infinity if they don't.
function wakes(t, bells, p, { h, two }, tol, pair, bark) {
  let [n, m] = [0, 0];
  for (let i = 0; i < bells.length; i++) {
    const d = t.td[p[2 * i]][h];
    if (d > bells[i].reach) continue;
    if (bells[i].voice === HIGH) put(HI, n++, d + p[2 * i + 1]); else put(LO, m++, d + p[2 * i + 1]);
  }
  if (bark !== null && h !== t.dog && t.pd[h] <= BARK) put(LO, m++, bark + t.pd[h]);
  // Whatever doesn't cancel is left, in order.
  let first = Infinity;
  let [high, low] = [-Infinity, -Infinity];
  const left = (time, up) => {
    if (!two) first = Math.min(first, time);
    else if (time - (up ? high : low) <= pair) first = Math.min(first, time);
    if (up) high = time; else low = time;
  };
  let [i, j] = [0, 0];
  while (i < n && j < m) {
    if (Math.abs(HI[i] - LO[j]) <= tol) { i++; j++; } else if (HI[i] < LO[j]) left(HI[i++], true);
    else left(LO[j++], false);
  }
  while (i < n) left(HI[i++], true);
  while (j < m) left(LO[j++], false);
  return first;
}
const barkOf = (t, bells, p, tol) => { if (t.dog < 0) return null; const b = wakes(t, bells, p, { h: t.dog }, tol, 0, null); return b === Infinity ? null : b; };
// The rule itself, with room to spare, and what might look right.
export function served(t, bells, p, x) { return wakes(t, bells, p, x, TOGETHER, TOGETHER, barkOf(t, bells, p, TOGETHER)) <= t.last[x.h]; }
export function surely(t, bells, p, x) {
  const barks = [0.2, TOGETHER, 0.4].map((tol) => barkOf(t, bells, p, tol));
  if (new Set(barks).size > 1) return false;
  if (bells.some((b, i) => Math.abs(t.td[p[2 * i]][x.h] - b.reach) < EDGE)) return false;
  if (x.h !== t.dog && t.dog >= 0 && Math.abs(t.pd[x.h] - BARK) < EDGE) return false;
  return [0.2, TOGETHER, 0.4].every((tol) => wakes(t, bells, p, x, tol, ON, barks[0]) <= t.last[x.h] - SPARE);
}
// The barks are asked for once a plan, so they come in from outside.
const nearlyWith = (t, bells, p, x, barks) => wakes(t, bells, p, x, TIGHT, WIDE, barks[0]) <= t.last[x.h] + 0.1 || wakes(t, bells, p, x, WIDE, WIDE, barks[1]) <= t.last[x.h] + 0.1;
const barksOf = (t, bells, p) => [barkOf(t, bells, p, TIGHT), barkOf(t, bells, p, WIDE)];
export const nearly = (t, bells, p, x) => nearlyWith(t, bells, p, x, barksOf(t, bells, p));
export const beside = (p) => (q) => q.every((v, i) => (i % 2 ? Math.abs(v - p[i]) <= 0.5 : v === p[i]));

// A town that has a river to flood it, and a clock standing near the water.
export function floodTown(r, { towers = 5, walls = 4, dog = false } = {}) {
  for (;;) {
    const made = makeTown(r, { towers, walls, river: true });
    const base = { walls: made.walls, clock: made.clock, towers: made.towers, flood: made.river };
    const pet = dog ? Math.floor(r() * made.homes.length) : -1;
    const town = { ...base, houses: pet < 0 ? [] : [{ dog: true, place: made.homes[pet] }] };
    const t = drowned(town, made.homes, pet);
    if (at(t.maps.flood, base.clock) > 1.5) continue;
    // Somebody with the water at the door from the start couldn't be woken.
    t.fit = made.homes.map((_, h) => h).filter((h) => t.last[h] >= 1);
    if (pet >= 0 && t.last[pet] < 2) continue;
    return { ...town, ...t };
  }
}

// Which homes each plan nearly serves and which it surely does, as bits, for those
// who need one sound and then for those who need two.
const BITS = 31;
function masks(t, bells, plans, twos) {
  const n = t.fit.length * (twos ? 2 : 1);
  const words = Math.ceil(n / BITS);
  const near = new Int32Array(plans.length * words);
  plans.forEach((q, k) => {
    const barks = barksOf(t, bells, q);
    for (let i = 0; i < n; i++) if (nearlyWith(t, bells, q, { h: t.fit[i % t.fit.length], two: i >= t.fit.length }, barks)) near[k * words + ((i / BITS) | 0)] |= 1 << i % BITS;
  });
  return { n, words, near };
}

// Every puzzle to be had in a town, by trying each plan as the answer: `twos` is
// how many need two sounds at once, and `most` how many houses to end with.
export function flood(r, t, bells, plans, { twos = 0, most = 9, least = 6, tries = 6 } = {}) {
  const { n, words, near } = masks(t, bells, plans, twos);
  const who = (i) => ({ h: t.fit[i % t.fit.length], two: i >= t.fit.length });
  const out = [];
  const order = shuffled(r, plans.map((_, k) => k));
  for (const k of order) {
    const p = plans[k];
    // If nothing rang at once, everything could ring sooner and do as well.
    if (Math.min(...p.filter((_, i) => i % 2)) > 0) continue;
    if (t.dog >= 0 && !surely(t, bells, p, { h: t.dog })) continue;
    const besideIt = beside(p);
    const sure = new Int32Array(words);
    const can = [];
    for (let i = 0; i < n; i++) {
      if (!(near[k * words + ((i / BITS) | 0)] >> i % BITS & 1)) continue;
      const x = who(i);
      if (x.h !== t.dog && surely(t, bells, p, x)) { can.push(i); sure[(i / BITS) | 0] |= 1 << i % BITS; }
    }
    if (can.length < 10) continue;
    // With a house at every place it serves, no other plan may do.
    const same = (q) => { for (let w = 0; w < words; w++) if ((near[q * words + w] & sure[w]) !== sure[w]) return false; return true; };
    if (order.some((q) => same(q) && !besideIt(plans[q]))) continue;
    for (let go = 0; go < tries; go++) {
      const m = settle(r, t, bells, plans, p, { can, who, near, words, twos, most, least, go });
      if (!m.fail) { out.push(m); break; }
      if (t.fails) t.fails[m.fail] = (t.fails[m.fail] ?? 0) + 1;
    }
  }
  return out;
}

// Chooses who lives there, for one answer.
function settle(r, t, bells, plans, p, { can, who, near, words, twos, most, least }) {
  const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const hs = t.dog < 0 ? [] : [{ h: t.dog, dog: true }];
  const room = (h) => hs.every((x) => apart(t.homes[h], t.homes[x.h]) >= 1.25);
  const has = (q, i) => near[q * words + ((i / BITS) | 0)] >> i % BITS & 1;
  const besideIt = beside(p);
  let left = plans.flatMap((q, k) => (besideIt(q) ? [] : [k]));
  if (t.dog >= 0) left = left.filter((k) => nearly(t, bells, plans[k], { h: t.dog }));
  const need = (i) => { hs.push({ ...who(i), i }); left = left.filter((k) => has(k, i)); };
  const isTwo = (i) => i >= t.fit.length;
  let deaf = 0;
  while (left.length || deaf < twos) {
    if (hs.length > most) return { fail: "several" };
    const some = left.length > 300 ? shuffled(r, left).slice(0, 300) : left;
    let best = null;
    for (const i of can) {
      if ((isTwo(i) ? deaf >= twos : deaf < twos && !left.length) || !room(who(i).h)) continue;
      const n = some.reduce((m, k) => m + !has(k, i), 0) * (0.7 + 0.3 * r());
      if (n > 0 && (!best || n > best.n)) best = { i, n };
    }
    if (!best) return { fail: left.length ? "several" : "no need for two" };
    need(best.i);
    deaf += isTwo(best.i);
  }
  const fixed = t.dog < 0 ? 0 : 1;
  while (hs.length < least) { const i = shuffled(r, can).find((j) => !isTwo(j) && room(who(j).h)); if (i === undefined) break; need(i); }
  const one = (list) => plans.every((q, k) => besideIt(q) || !list.every((x) => (x.dog ? nearly(t, bells, q, x) : has(k, x.i))));
  let kept = hs;
  for (const x of shuffled(r, hs.slice(fixed))) if (kept.length > least && !x.two && one(kept.filter((y) => y !== x))) kept = kept.filter((y) => y !== x);
  if (kept.length > most) return { fail: "too many" };
  if (kept.some((x) => x.two && one(kept.filter((y) => y !== x)))) return { fail: "for show" };
  if (spareBell(t, bells, kept)) return { fail: "a bell to spare" };
  // Half a tick out may come close. It mustn't work.
  if (plans.some((q) => besideIt(q) && q.some((v, i) => v !== p[i]) && kept.every((x) => served(t, bells, q, x)))) return { fail: "half a tick out" };
  // The dog has to wake somebody, and the water has to matter.
  if (t.dog >= 0 && kept.every((x) => x.dog || served({ ...t, dog: -1 }, bells, p, x))) return { fail: "the dog for show" };
  const dry = { ...t, last: t.last.map(() => Infinity) };
  if (plans.filter((q) => kept.every((x) => served(dry, bells, q, x))).length < 3) return { fail: "the water for show" };
  const silent = 1 - t.fit.filter((h) => served(t, bells, p, { h })).length / t.fit.length;
  return { p, hs: kept, silent };
}
export const spareBell = (t, bells, hs) => bells.some((_, i) => {
  const fewer = bells.filter((__, j) => j !== i);
  return plansOf(t.many, fewer).some((q) => hs.every((x) => served(t, fewer, q, x)));
});
export function rate(t, bells, plans, { p, hs, silent }) {
  const wrong = plans.map((q) => hs.reduce((n, x) => n + !served(t, bells, q, x), 0));
  // Houses lost to bells that hide each other, over the plans with one house wrong.
  const loud = plans.filter((_, i) => wrong[i] === 1);
  const hid = loud.filter((q) => hs.every((x) => wakes(t, bells, q, x, -1, TOGETHER, barkOf(t, bells, q, -1)) <= t.last[x.h])).length;
  return { silent: +silent.toFixed(2), near: loud.length, hid, houses: hs.length, late: p.filter((_, i) => i % 2) };
}

// Every plan that solves a town of the flood, by the app's own judge, every one
// that nearly might, and whether some of the bells would do.
export function proveFlood(town) {
  const dog = town.houses.findIndex((h) => h.dog);
  const t = drowned(town, town.houses.map((h) => h.place), dog);
  const hs = town.houses.map(({ two }, h) => ({ h, two }));
  const plans = plansOf(town.towers.length, town.bells);
  const close = plans.filter((p) => { const barks = barksOf(t, town.bells, p); return hs.every((x) => nearlyWith(t, town.bells, p, x, barks)); });
  const planOf = (p) => town.bells.map((_, i) => ({ tower: p[2 * i], late: p[2 * i + 1] }));
  const right = close.filter((p) => judge(town, t.maps, planOf(p)).every((j) => j.right));
  const answer = town.answer.flat();
  return { plans: plans.length, close, right, spare: spareBell(t, town.bells, hs), sure: hs.every((x) => surely(t, town.bells, answer, x)) };
}

const asDrowned = (town) => ({ t: drowned(town, town.houses.map((h) => h.place), town.houses.findIndex((h) => h.dog)), hs: town.houses.map(({ two }, h) => ({ h, two })) });
export function oneWrong(town) {
  const { t, hs } = asDrowned(town);
  return plansOf(town.towers.length, town.bells).filter((q) => hs.filter((x) => !served(t, town.bells, q, x)).length === 1).length;
}

// How many strikes it takes somebody who only fiddles: one change at a time, kept
// if it's no worse, and never the same plan twice. The middle of nine goes.
export function fiddle(r, town, cap = 3000) {
  const { t, hs } = asDrowned(town);
  const many = town.bells.length;
  const key = (q) => town.bells.map((b, i) => `${b.voice}${q[2 * i]},${q[2 * i + 1]}`).sort().join();
  const fresh = () => shuffled(r, town.towers.map((_, a) => a)).slice(0, many).flatMap((a) => [a, LATE[Math.floor(r() * LATE.length)]]);
  const once = () => {
    const seen = new Set();
    let [p, q, best] = [null, fresh(), Infinity];
    while (seen.size < cap) {
      seen.add(key(q));
      const wrong = hs.filter((x) => !served(t, town.bells, q, x)).length;
      if (!wrong) break;
      if (wrong <= best) [p, best] = [q, wrong];
      const next = [];
      for (let i = 0; i < many; i++) for (let a = 0; a < town.towers.length; a++) for (const late of LATE) {
        if (a !== p[2 * i] && late !== p[2 * i + 1]) continue;
        const c = [...p];
        for (let j = 0; j < many; j++) if (j !== i && c[2 * j] === a) c[2 * j] = c[2 * i];
        [c[2 * i], c[2 * i + 1]] = [a, late];
        if (!seen.has(key(c))) next.push(c);
      }
      if (next.length) q = next[Math.floor(r() * next.length)];
      else { q = fresh(); best = Infinity; if (seen.has(key(q))) break; }
    }
    return seen.size;
  };
  return Array.from({ length: 9 }, once).sort((a, b) => a - b)[4];
}

// How a chosen puzzle is written in app/quiet/towns.js.
export const written = (t, bells, m) => ({
  walls: t.walls, flood: t.flood, clock: t.clock, towers: t.towers, bells,
  houses: m.hs.map((x) => ({ place: t.homes[x.h], asleep: true, ...(x.two && { two: true }), ...(x.dog && { dog: true }) })),
  answer: m.p,
});
