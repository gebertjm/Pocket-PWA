// Makes and rates puzzles for Quiet Hours. Nothing here ships: the ones that
// are chosen are written into app/quiet/towns.js.
import { CLOCK_REACH, COLS, FINE, H, HIGH, LATEST, LOW, ROWS, TOGETHER, W, along, at, farTo, groundOf, travel } from "../../app/quiet/sound.js";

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

// Somewhere to walk: four to five steps, straight or with one corner.
function walkFrom(r, from, free) {
  const ways = shuffled(r, [[1, 0], [-1, 0], [0, 1], [0, -1], [0.75, 0.75], [-0.75, 0.75], [0.75, -0.75], [-0.75, -0.75]]);
  const go = ([x, y], [dx, dy], n) => [x + dx * n, y + dy * n];
  const clear = (a, b) => { for (let k = 0; k <= 20; k++) if (!free([a[0] + ((b[0] - a[0]) * k) / 20, a[1] + ((b[1] - a[1]) * k) / 20])) return false; return true; };
  for (const one of ways) {
    const n = 2 + quarter(r() * 2.5);
    const mid = go(from, one, n);
    if (!clear(from, mid)) continue;
    if (apart(from, mid) >= 4) return [from, mid];
    for (const two of ways) {
      if (one[0] * two[0] + one[1] * two[1] !== 0) continue;
      const end = go(mid, two, 4.5 - quarter(apart(from, mid)));
      if (clear(mid, end)) return [from, mid, end];
    }
  }
  return null;
}
const offWalk = (walk, p) => Math.min(...Array.from({ length: 41 }, (_, k) => apart(along(walk, k / 4), p)));

// `homes` are the places to live, and then, if asked for, the walks to take:
// `walks` has a walk for each of those, and nothing for the others. `far` is how
// long a bell in tower `a`, ringing `late`, takes to get to home `h`.
export function makeTown(r, { towers = 5, walls: n = 4, snow = 0, walkers = 0 } = {}) {
  for (;;) {
    const W4 = walls(r, n);
    const free = ([x, y], m = 0.45) => W4.every(([a, b, w, h]) => x <= a - m || y <= b - m || x >= a + w + m || y >= b + h + m);
    const spots = [];
    for (let y = 0.75; y <= ROWS - 0.5; y += 0.25) for (let x = 0.5; x <= COLS - 0.5; x += 0.25) if (free([x, y])) spots.push([x, y]);
    // Snow lies in drifts of two or three rounds, away from the clock and towers.
    const drifts = [];
    for (let i = 0; i < snow; i++) {
      const [x, y] = [0.75 + quarter(r() * (COLS - 1.5)), 0.75 + quarter(r() * (ROWS - 1.5))];
      const big = 1 + quarter(r() * 0.5);
      const turn = r() < 0.5;
      drifts.push([x, y, big], [x + (turn ? 0.75 : -0.5), y + (turn ? 0.5 : 0.75), big - 0.25]);
    }
    const dry = (p) => drifts.every(([x, y, q]) => apart(p, [x, y]) > q + 0.3);
    const pts = [];
    for (const p of shuffled(r, spots)) { if (pts.length > towers) break; if (dry(p) && pts.every((q) => apart(p, q) >= 1.5)) pts.push(p); }
    const [clock, ...tw] = pts;
    if (tw.length < towers || apart(clock, [COLS / 2, ROWS / 2]) > 3) continue;
    const homes = spots.filter((p) => pts.every((q) => apart(p, q) >= 1.05));
    const ground = groundOf(W4, drifts);
    const maps = pts.map((p) => travel(ground, p));
    if (homes.length < 50 || spots.some((p) => !(at(maps[0], p) < 99))) continue;
    const walks = [];
    if (walkers) {
      const open = (p) => p[0] >= 0.5 && p[0] <= COLS - 0.5 && p[1] >= 0.75 && p[1] <= ROWS - 0.5 && free(p, 0.3) && pts.every((q) => apart(p, q) >= 0.8);
      const stay = homes.length;
      for (const from of shuffled(r, homes.slice(0, stay))) {
        if (homes.length >= stay + walkers) break;
        const walk = walkFrom(r, from, open);
        if (walk) { walks[homes.length] = walk; homes.push(from); }
      }
      if (homes.length === stay) continue;
    }
    // The same without the snow, to see whether it matters.
    const plain = snow ? pts.map((p) => travel(groundOf(W4), p)) : null;
    // And the same with everybody standing still.
    const stood = walkers ? seen(homes, [], maps, tw.length) : null;
    return { walls: W4, snow: drifts, clock, towers: tw, ...seen(homes, walks, maps, tw.length), plain: plain && seen(homes, walks, plain, tw.length), stood };
  }
}
export function seen(homes, walks, maps, towers) {
  const to = (h) => ({ place: homes[h], walk: walks[h] });
  return {
    homes, walks, maps,
    cd: homes.map((_, h) => farTo(maps[0], 0, to(h))),
    td: Array.from({ length: towers }, (_, a) => homes.map((p, h) => (walks[h] ? NaN : at(maps[a + 1], p)))),
    wd: homes.map((_, h) => (walks[h] ? Array.from({ length: towers }, (__, a) => LATE.map((l) => farTo(maps[a + 1], l, to(h)))) : null)),
  };
}
export const farOf = (t, a, late, h) => (t.wd[h] ? t.wd[h][a][late * 2] : t.td[a][h]);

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

// When each high and each low sound gets to home h, in order.
function arrivals(t, bells, p, h) {
  const hi = [];
  const lo = [];
  if (t.cd[h] <= CLOCK_REACH) hi.push(t.cd[h]);
  for (let i = 0; i < bells.length; i++) {
    const d = farOf(t, p[2 * i], p[2 * i + 1], h);
    if (d <= bells[i].reach) (bells[i].voice > 0 ? hi : lo).push(d + p[2 * i + 1]);
  }
  if (hi.length > 1) hi.sort((a, b) => a - b);
  if (lo.length > 1) lo.sort((a, b) => a - b);
  return [hi, lo];
}
// Quiet at home h if every high sound pairs with a low one within `tol`.
export function quiet(t, bells, p, h, tol = TOGETHER) {
  const [hi, lo] = arrivals(t, bells, p, h);
  if (hi.length !== lo.length) return false;
  for (let i = 0; i < hi.length; i++) if (Math.abs(hi[i] - lo[i]) > tol) return false;
  return true;
}
export const heard = (t, bells, p, h) => (t.cd[h] <= CLOCK_REACH) + bells.reduce((n, b, i) => n + (farOf(t, p[2 * i], p[2 * i + 1], h) <= b.reach), 0);

// The least time between two sounds of one voice, once those within `tol` have
// cancelled. Infinity if there aren't two left.
export function gap(t, bells, p, h, tol = TOGETHER) {
  const [hi, lo] = arrivals(t, bells, p, h);
  for (let i = 0, j = 0; i < hi.length && j < lo.length;) {
    if (Math.abs(hi[i] - lo[j]) <= tol) { hi.splice(i, 1); lo.splice(j, 1); } else if (hi[i] < lo[j]) i++;
    else j++;
  }
  let least = Infinity;
  for (const list of [hi, lo]) for (let i = 1; i < list.length; i++) least = Math.min(least, list[i] - list[i - 1]);
  return least;
}

// Whether a plan suits somebody, `x` being { h, asleep, two }. `suits` is the
// rule itself. `surely` has room to spare, and the answer has to have it for
// everybody. `nearly` is what might look right, and no other plan may have that.
export const suits = (t, bells, p, x) => (x.two ? gap(t, bells, p, x.h) > TOGETHER : quiet(t, bells, p, x.h)) === x.asleep;
export function surely(t, bells, p, x) {
  if (x.two) return [TOGETHER, LOOSE, ON].every((tol) => (x.asleep ? gap(t, bells, p, x.h, tol) > LOOSE : gap(t, bells, p, x.h, tol) <= ON));
  return x.asleep ? quiet(t, bells, p, x.h, ON) : !quiet(t, bells, p, x.h, LOOSE);
}
export function nearly(t, bells, p, x) {
  if (x.two) return x.asleep ? gap(t, bells, p, x.h) > ON : gap(t, bells, p, x.h) <= LOOSE;
  return x.asleep ? quiet(t, bells, p, x.h, LOOSE) : !quiet(t, bells, p, x.h, TOGETHER);
}
// The answer's own neighbours, half a tick out, may come close to it.
export const beside = (p) => (q) => q.every((v, i) => (i % 2 ? Math.abs(v - p[i]) <= 0.5 : v === p[i]));

// One puzzle in this town, or { fail }. `asleep` and `awake` are how many
// ordinary houses to end with, `silent` how many sleepers no sound is meant to
// reach, `deaf` and `heavy` how many are awake or asleep and only hear two at
// once, and `walker` is "a" or "z" for somebody awake or asleep on a walk. With
// `decide`, heavy sleepers have to settle the answer too. They seldom do: what
// they add is a bed that may be left noisy.
export function make(r, t, bells, plans, { asleep = 3, awake = 2, silent = 0, deaf = 0, heavy = 0, walker = null, decide = false, answer = null } = {}) {
  const p = answer ?? plans[Math.floor(r() * plans.length)];
  const edge = (h) => Math.abs(t.cd[h] - CLOCK_REACH) < 0.4 || bells.some((b, i) => Math.abs(farOf(t, p[2 * i], p[2 * i + 1], h) - b.reach) < 0.4);
  const stood = { ...t, ...t.stood };
  const calm = [];
  const still = [];
  const loud = [];
  const double = [];
  const single = [];
  const walks = [];
  t.homes.forEach((_, h) => {
    if (edge(h)) return;
    const n = heard(t, bells, p, h);
    // Somebody on a walk has to be served because they move: the answer would be
    // wrong for them if they stayed where they set off.
    if (t.walks[h]) { const x = { h, asleep: walker === "z" }; if (n && surely(t, bells, p, x) && !suits(stood, bells, p, x)) walks.push(h); return; }
    if (!n) { still.push(h); return; }
    if (quiet(t, bells, p, h, ON)) calm.push([h, n]);
    else if (!quiet(t, bells, p, h, LOOSE)) {
      loud.push(h);
      if (n > 1 && surely(t, bells, p, { h, two: true, asleep: false })) double.push(h);
      if (n > 1 && surely(t, bells, p, { h, two: true, asleep: true })) single.push(h);
    }
  });
  if (calm.length < (asleep ? 2 : 0) || double.length < deaf || single.length < heavy || (walker && !walks.length)) return { fail: "no calm" };
  const hs = [];
  const room = (h) => hs.every((x) => apart(t.homes[h], t.homes[x.h]) >= 1.25 && [[h, x.h], [x.h, h]].every(([a, b]) => !t.walks[a] || offWalk(t.walks[a], t.homes[b]) >= 0.65));
  const add = (list, n, who) => { for (const h of shuffled(r, list)) { if (n <= 0) break; if (room(h)) { hs.push({ h, ...who }); n--; } } };
  if (walker) add(walks, 1, { asleep: walker === "z", walk: true });
  add(double, deaf, { asleep: false, two: true });
  add(single, heavy, { asleep: true, two: true });
  const fixed = hs.length;
  if (fixed < (walker ? 1 : 0) + deaf + heavy) return { fail: "no room" };
  const most = Math.max(...calm.map((x) => x[1]));
  if (asleep) {
    add(calm.filter((x) => x[1] === most).map((x) => x[0]), 2, { asleep: true });
    add(calm.map((x) => x[0]), fixed + Math.max(4, asleep) - hs.length, { asleep: true });
  }
  const reached = hs.length;
  add(still, silent, { asleep: true });
  if (hs.length < reached + silent || reached - fixed < Math.min(2, asleep)) return { fail: "no room" };
  add(loud, 6, { asleep: false });
  if (hs.length > 16) return { fail: "no room" };
  const near = beside(p);
  const others = plans.filter((q) => !near(q)).map((q) => hs.reduce((m, x, i) => m | (nearly(t, bells, q, x) ? 1 << i : 0), 0));
  const only = (keep) => others.every((m) => (m & keep) !== keep);
  let keep = (1 << hs.length) - 1;
  if (!only(keep)) return { fail: "several" };
  const count = (K, a) => hs.reduce((n, x, j) => n + (j >= fixed && K >> j & 1 && x.asleep === a ? 1 : 0), 0);
  // Take houses away while there is still one answer, down to the number asked for.
  for (const i of shuffled(r, hs.map((_, j) => j))) {
    const K = keep & ~(1 << i);
    const a = hs[i].asleep;
    if (i < fixed || count(keep, a) <= (a ? asleep : awake) || (a && i >= reached && silent)) continue;
    if (only(K)) keep = K;
  }
  if (count(keep, true) > asleep || count(keep, false) > awake) return { fail: "too many" };
  const kept = hs.filter((_, i) => keep >> i & 1);
  if (spareBell(t, bells, kept)) return { fail: "a bell to spare" };
  // Half a tick out may come close. It mustn't work: for somebody walking away
  // from a bell, it can.
  if (plans.some((q) => near(q) && q.some((v, i) => v !== p[i]) && kept.every((x) => suits(t, bells, q, x)))) return { fail: "half a tick out" };
  // Everybody else with something new about them is needed for there to be one answer.
  if (hs.some((x, i) => i < fixed && (decide || !(x.two && x.asleep)) && only(keep & ~(1 << i)))) return { fail: "for show" };
  return { p, hs: kept };
}
// Whether some of the bells would do.
export const spareBell = (t, bells, hs) => bells.some((_, i) => {
  const fewer = bells.filter((__, j) => j !== i);
  return (fewer.length ? plansOf(t.towers.length, fewer) : [[]]).some((q) => hs.every((x) => suits(t, fewer, q, x)));
});

// What kind of puzzle it is, to choose by.
export function rate(t, bells, plans, { p, hs }) {
  const sl = hs.filter((x) => x.asleep && !x.two);
  const wrong = plans.map((q) => hs.reduce((n, x) => n + !suits(t, bells, q, x), 0));
  const reached = (x) => t.cd[x.h] <= CLOCK_REACH;
  const straight = (from, h) => apart(from, t.homes[h]);
  const standing = hs.filter((x) => !x.walk);
  const calm = t.homes.filter((_, h) => heard(t, bells, p, h) && quiet(t, bells, p, h)).length / t.homes.length;
  // How much goes wrong for somebody who takes no notice of what is new.
  const flat = t.plain && { ...t, ...t.plain };
  return {
    calm: +calm.toFixed(2), // how much of the town goes quiet
    near: wrong.filter((n) => n === 1).length, // plans with one house wrong
    late: p.filter((_, i) => i % 2),
    bends: +Math.max(...standing.map((x) => Math.max(t.cd[x.h] - straight(t.clock, x.h), ...bells.map((b, i) => { const d = farOf(t, p[2 * i], p[2 * i + 1], x.h); return d <= b.reach ? d - straight(t.towers[p[2 * i]], x.h) : 0; })))).toFixed(2),
    silent: sl.filter((x) => !heard(t, bells, p, x.h)).length, // sleepers nothing reaches
    beyond: hs.filter((x) => !x.asleep && !reached(x)).length, // awake, and only your bell tells them
    own: sl.filter((x) => heard(t, bells, p, x.h) > (reached(x) ? 2 : 0)).length, // your bells hide each other
    wakes: hs.map((x) => (x.two && x.asleep ? +(plans.filter((q) => !suits(t, bells, q, x)).length / plans.length).toFixed(3) : null)).filter((n) => n !== null), // how many plans wake a heavy sleeper
    bite: hs.map((x, i) => (x.two || x.walk ? plans.filter((q) => hs.every((y, j) => suits(t, bells, q, y) === (j !== i))).length : null)).filter((n) => n !== null), // plans that only somebody new spoils
    snow: flat ? hs.filter((x) => !suits(flat, bells, p, x)).length : 0, // wrong if snow were nothing
    stands: hs.filter((x) => x.walk && !suits({ ...t, ...t.stood }, bells, p, x)).length, // wrong if walkers stood still
  };
}

// Somebody who never reasons: changes one thing at a time, and keeps what is no
// worse. How many strikes until it's solved (the middle of `runs`).
export function fiddler(r, t, bells, { hs }, runs = 5, cap = 5000) {
  const T = t.towers.length;
  const once = () => {
    const seen = new Set();
    const wrong = (q) => hs.reduce((n, x) => n + !suits(t, bells, q, x), 0);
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
  walls: t.walls, snow: t.snow, clock: t.clock, towers: t.towers, bells,
  houses: m.hs.map((x) => ({ place: t.homes[x.h], asleep: x.asleep, two: x.two, walk: t.walks[x.h] })),
  answer: m.p,
});
export { FINE, H, W };
