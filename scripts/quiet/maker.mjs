// Makes and rates puzzles for Quiet Hours. Nothing here ships: the ones that
// are chosen are written into app/quiet/towns.js.
import { CLOCK_REACH, COLS, FINE, H, HIGH, LATEST, LOW, ROWS, TOGETHER, W, at, groundOf, travel } from "../../app/quiet/sound.js";

export const LATE = Array.from({ length: LATEST * 2 + 1 }, (_, i) => i / 2);
export const LOOSE = 0.5; // what might look quiet: no other plan may come this close
export const ON = 0.12; // how near the middle of the calm a sleeper's bed is

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffled(r, list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const quarter = (v) => Math.round(v * 4) / 4;
const apart = (a, b) => Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2);
export const bellsOf = (kind) => [...kind].map((c) => ({ voice: c === "H" ? HIGH : LOW, reach: kind.length > 2 ? 4.25 : 4.75 }));

// Walls on a quarter-step grid: straight ones and corners, with streets between.
function walls(r, n) {
  const out = [];
  const near = ([x, y, w, h], [a, b, c, d], gap) => x < a + c + gap && a < x + w + gap && y < b + d + gap && b < y + h + gap;
  for (let i = 0; i < 300 && out.length < n; i++) {
    const long = 1.25 + quarter(r() * 2);
    const [w, h] = r() < 0.5 ? [long, 0.5] : [0.5, long];
    const wall = [quarter(r() * (COLS - w)), quarter(r() * (ROWS - h)), w, h];
    if (out.some((o) => near(wall, o, 0.95))) continue;
    out.push(wall);
    if (r() > 0.45 || out.length >= n) continue;
    // A wing from one end, which makes a corner.
    const arm = 1 + quarter(r() * 1);
    const wing = w > h
      ? [r() < 0.5 ? wall[0] : wall[0] + w - 0.5, r() < 0.5 ? wall[1] - arm : wall[1] + 0.5, 0.5, arm]
      : [r() < 0.5 ? wall[0] - arm : wall[0] + 0.5, r() < 0.5 ? wall[1] : wall[1] + h - 0.5, arm, 0.5];
    if (wing[0] < 0 || wing[1] < 0 || wing[0] + wing[2] > COLS || wing[1] + wing[3] > ROWS) continue;
    if (out.slice(0, -1).some((o) => near(wing, o, 0.95))) continue;
    out.push(wing);
  }
  return out;
}

export function makeTown(r, { towers = 5, walls: n = 4 } = {}) {
  for (;;) {
    const W4 = walls(r, n);
    const free = ([x, y]) => W4.every(([a, b, w, h]) => x <= a - 0.45 || y <= b - 0.45 || x >= a + w + 0.45 || y >= b + h + 0.45);
    const spots = [];
    for (let y = 0.75; y <= ROWS - 0.5; y += 0.25) for (let x = 0.5; x <= COLS - 0.5; x += 0.25) if (free([x, y])) spots.push([x, y]);
    const pts = [];
    for (const p of shuffled(r, spots)) { if (pts.length > towers) break; if (pts.every((q) => apart(p, q) >= 1.5)) pts.push(p); }
    const [clock, ...tw] = pts;
    if (tw.length < towers || apart(clock, [COLS / 2, ROWS / 2]) > 3) continue;
    const homes = spots.filter((p) => pts.every((q) => apart(p, q) >= 1.05));
    const ground = groundOf(W4);
    const maps = pts.map((p) => travel(ground, p));
    if (homes.length < 50 || spots.some((p) => !(at(maps[0], p) < 99))) continue;
    return { walls: W4, clock, towers: tw, homes, maps, cd: homes.map((h) => at(maps[0], h)), td: tw.map((_, i) => homes.map((h) => at(maps[i + 1], h))) };
  }
}

// Every way to hang and time the bells. Bells of one voice are alike, so of two
// plans that only swap them, one is listed.
export function plansOf(towers, bells) {
  const out = [];
  const rec = (i, used, p) => {
    if (i === bells.length) { out.push(p); return; }
    for (let a = 0; a < towers; a++) {
      if (used & (1 << a)) continue;
      const j = bells.findLastIndex((b, q) => q < i && b.voice === bells[i].voice);
      if (j >= 0 && p[2 * j] > a) continue;
      for (const l of LATE) rec(i + 1, used | (1 << a), [...p, a, l]);
    }
  };
  rec(0, 0, []);
  return out;
}

// Quiet at home h if every high sound pairs with a low one within `tol`.
export function quiet(t, bells, p, h, tol = TOGETHER) {
  const hi = [];
  const lo = [];
  if (t.cd[h] <= CLOCK_REACH) hi.push(t.cd[h]);
  for (let i = 0; i < bells.length; i++) {
    const d = t.td[p[2 * i]][h];
    if (d <= bells[i].reach) (bells[i].voice > 0 ? hi : lo).push(d + p[2 * i + 1]);
  }
  if (hi.length !== lo.length) return false;
  if (hi.length > 1) { hi.sort((a, b) => a - b); lo.sort((a, b) => a - b); }
  for (let i = 0; i < hi.length; i++) if (Math.abs(hi[i] - lo[i]) > tol) return false;
  return true;
}
export const heard = (t, bells, p, h) => (t.cd[h] <= CLOCK_REACH) + bells.reduce((n, b, i) => n + (t.td[p[2 * i]][h] <= b.reach), 0);

// One puzzle in this town, or { fail }. `asleep` and `awake` are how many
// houses to end with, `silent` how many sleepers no sound is meant to reach.
export function make(r, t, bells, plans, { asleep = 3, awake = 2, silent = 0, answer = null } = {}) {
  const p = answer ?? plans[Math.floor(r() * plans.length)];
  const edge = (h) => Math.abs(t.cd[h] - CLOCK_REACH) < 0.4 || bells.some((b, i) => Math.abs(t.td[p[2 * i]][h] - b.reach) < 0.4);
  const calm = [];
  const still = [];
  const loud = [];
  t.homes.forEach((_, h) => {
    if (edge(h)) return;
    const n = heard(t, bells, p, h);
    if (!n) still.push(h);
    else if (quiet(t, bells, p, h, ON)) calm.push([h, n]);
    else if (!quiet(t, bells, p, h, LOOSE)) loud.push(h);
  });
  if (calm.length < 2) return { fail: "no calm" };
  const hs = [];
  const room = (h) => hs.every((x) => apart(t.homes[h], t.homes[x.h]) >= 1.25);
  const add = (list, n, sleeps) => { for (const h of shuffled(r, list)) { if (n <= 0) break; if (room(h)) { hs.push({ h, asleep: sleeps }); n--; } } };
  const most = Math.max(...calm.map((x) => x[1]));
  add(calm.filter((x) => x[1] === most).map((x) => x[0]), 2, true);
  add(calm.map((x) => x[0]), 5 - hs.length, true);
  const heardAsleep = hs.length;
  add(still, silent, true);
  if (hs.length < heardAsleep + silent || heardAsleep < Math.min(2, asleep)) return { fail: "no room" };
  add(loud, 6, false);
  if (hs.length > 14) return { fail: "no room" };
  const masks = plans.map((q) => hs.reduce((m, x, i) => m | ((x.asleep ? quiet(t, bells, q, x.h, LOOSE) : !quiet(t, bells, q, x.h, TOGETHER)) ? 1 << i : 0), 0));
  const same = (q) => q.every((v, i) => (i % 2 ? Math.abs(v - p[i]) <= 0.5 : v === p[i]));
  const others = masks.filter((_, k) => !same(plans[k]));
  const only = (keep) => others.every((m) => (m & keep) !== keep);
  let keep = (1 << hs.length) - 1;
  if (!only(keep)) return { fail: "several" };
  const count = (K, a) => hs.reduce((n, x, j) => n + (K >> j & 1 && x.asleep === a ? 1 : 0), 0);
  // Take houses away while there is still one answer, down to the number asked for.
  for (const i of shuffled(r, hs.map((_, j) => j))) {
    const K = keep & ~(1 << i);
    const a = hs[i].asleep;
    if (count(keep, a) <= (a ? asleep : awake) || (a && i >= heardAsleep && silent)) continue;
    if (only(K)) keep = K;
  }
  if (count(keep, true) > asleep || count(keep, false) > awake) return { fail: "too many" };
  const kept = hs.filter((_, i) => keep >> i & 1);
  for (let i = 0; i < bells.length; i++) {
    const fewer = bells.filter((_, j) => j !== i);
    const rest = fewer.length ? plansOf(t.towers.length, fewer) : [[]];
    if (rest.some((q) => kept.every((x) => quiet(t, fewer, q, x.h) === x.asleep))) return { fail: "a bell to spare" };
  }
  return { p, hs: kept };
}

// What kind of puzzle it is, to choose by.
export function rate(t, bells, plans, { p, hs }) {
  const sl = hs.filter((x) => x.asleep);
  const wrong = plans.map((q) => hs.reduce((n, x) => n + (quiet(t, bells, q, x.h) !== x.asleep), 0));
  const reached = (x) => t.cd[x.h] <= CLOCK_REACH;
  const straight = (from, h) => apart(from, t.homes[h]);
  const calm = t.homes.filter((_, h) => heard(t, bells, p, h) && quiet(t, bells, p, h)).length / t.homes.length;
  return {
    calm: +calm.toFixed(2), // how much of the town goes quiet
    near: wrong.filter((n) => n === 1).length, // plans with one house wrong
    late: p.filter((_, i) => i % 2),
    bends: +Math.max(...hs.map((x) => Math.max(t.cd[x.h] - straight(t.clock, x.h), ...bells.map((b, i) => (t.td[p[2 * i]][x.h] <= b.reach ? t.td[p[2 * i]][x.h] - straight(t.towers[p[2 * i]], x.h) : 0))))).toFixed(2),
    silent: sl.filter((x) => !heard(t, bells, p, x.h)).length, // sleepers nothing reaches
    beyond: hs.filter((x) => !x.asleep && !reached(x)).length, // awake, and only your bell tells them
    own: sl.filter((x) => heard(t, bells, p, x.h) > (reached(x) ? 2 : 0)).length, // your bells hide each other
    choices: sl.filter(reached).map((x) => t.towers.filter((_, a) => t.td[a][x.h] <= bells[0].reach && LATE.some((l) => Math.abs(t.td[a][x.h] + l - t.cd[x.h]) <= TOGETHER)).length),
  };
}

// Somebody who never reasons: changes one thing at a time, and keeps what is no
// worse. How many strikes until it's solved (the middle of `runs`).
export function fiddler(r, t, bells, { hs }, runs = 5, cap = 5000) {
  const T = t.towers.length;
  const once = () => {
    const seen = new Set();
    const wrong = (q) => hs.reduce((n, x) => n + (quiet(t, bells, q, x.h) !== x.asleep), 0);
    const fresh = () => shuffled(r, t.towers.map((_, i) => i)).slice(0, bells.length).flatMap((a) => [a, LATE[Math.floor(r() * LATE.length)]]);
    let p = fresh();
    let q = p;
    let best = 99;
    for (;;) {
      seen.add(q.join());
      const v = wrong(q);
      if (!v || seen.size >= cap) return seen.size;
      if (v <= best) { p = q; best = v; }
      const next = [];
      for (let i = 0; i < bells.length; i++) for (let a = 0; a < T; a++) for (const l of LATE) {
        if (a !== p[2 * i] && l !== p[2 * i + 1]) continue;
        const c = [...p];
        const j = bells.findIndex((_, b) => b !== i && c[2 * b] === a);
        if (j >= 0) c[2 * j] = c[2 * i];
        c[2 * i] = a;
        c[2 * i + 1] = l;
        if (!seen.has(c.join())) next.push(c);
      }
      if (next.length) q = next[Math.floor(r() * next.length)];
      else { let g = 0; do q = fresh(); while (seen.has(q.join()) && g++ < 200); best = 99; }
    }
  };
  return Array.from({ length: runs }, once).sort((a, b) => a - b)[runs >> 1];
}

// How a chosen puzzle is written in app/quiet/towns.js.
export const written = (t, bells, m) => ({
  walls: t.walls, clock: t.clock, towers: t.towers, bells,
  houses: m.hs.map((x) => ({ place: t.homes[x.h], asleep: x.asleep })),
  answer: m.p,
});
export { FINE, H, W };
