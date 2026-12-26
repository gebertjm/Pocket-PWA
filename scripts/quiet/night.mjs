// Whole nights for Quiet Hours: the bells are hung once and serve three hours,
// each with its own timing and its own sleepers. Makes them and proves them.
// Nothing here ships, and nothing here prints an answer.
import { CLOCK_REACH, TOGETHER } from "../../app/quiet/sound.js";
import { LATE, LOOSE, ON, heard, quiet, shuffled } from "./maker.mjs";

// Every way to hang the bells, without the timing. Bells alike are listed once.
export function hangings(towers, bells) {
  const out = [];
  const rec = (i, on) => {
    if (i === bells.length) { out.push(on); return; }
    for (let a = 0; a < towers; a++) {
      if (on.includes(a)) continue;
      const j = bells.findLastIndex((b, q) => q < i && b.voice === bells[i].voice);
      if (j >= 0 && on[j] > a) continue;
      rec(i + 1, [...on, a]);
    }
  };
  rec(0, []);
  return out;
}
export const timings = (n) => (n ? timings(n - 1).flatMap((t) => LATE.map((l) => [...t, l])) : [[]]);
export const planOf = (on, late) => on.flatMap((a, i) => [a, late[i]]);

// `hours` is a list for each hour of { h: a home, asleep }, without those who
// are out. For each way to hang the bells, the timings that serve each hour.
export function serve(t, bells, hours, tol = TOGETHER, hangs = hangings(t.towers.length, bells)) {
  const T = timings(bells.length);
  return hangs.map((on) => ({ on, by: hours.map((people) => T.filter((late) => people.every(({ h, asleep }) => (asleep ? quiet(t, bells, planOf(on, late), h, tol) : !quiet(t, bells, planOf(on, late), h, TOGETHER))))) }));
}

// Whether a night has one answer, nothing close to it, and no bell to spare.
export function proveNight(t, bells, hours, { on, late }) {
  const near = (h, l) => l.every((v, i) => Math.abs(v - late[h][i]) <= 0.5);
  const mine = (x) => x.on.join() === on.join();
  const strict = serve(t, bells, hours);
  const loose = serve(t, bells, hours, LOOSE);
  const right = strict.filter((x) => x.by.every((l) => l.length));
  const one = right.length === 1 && mine(right[0]) && right[0].by.every((l, h) => l.length === 1 && l[0].join() === late[h].join());
  const close = loose.filter((x) => x.by.every((l) => l.length) && !(mine(x) && x.by.every((l, h) => l.every((v) => near(h, v)))));
  const spare = bells.some((_, i) => { const fewer = bells.filter((__, j) => j !== i); return serve(t, fewer, hours).some((x) => x.by.every((l) => l.length)); });
  return { one, all: right.length, close: close.length, spare, alone: hours.map((_, h) => strict.filter((x) => x.by[h].length).length) };
}

export function makeNight(r, t, bells, { most = 7 } = {}) {
  const on = shuffled(r, hangings(t.towers.length, bells))[0];
  const late = [0, 1, 2].map(() => bells.map(() => LATE[Math.floor(r() * 8)]));
  if (new Set(late.map(String)).size < 3) return null;
  const edge = (h) => Math.abs(t.cd[h] - CLOCK_REACH) < 0.4 || bells.some((b, i) => Math.abs(t.td[on[i]][h] - b.reach) < 0.4);
  // What each home would be good for, hour by hour: asleep, awake or neither.
  const good = t.homes.map((_, h) => (edge(h) || !heard(t, bells, planOf(on, late[0]), h) ? null : late.map((l) => { const p = planOf(on, l); return quiet(t, bells, p, h, ON) ? "z" : !quiet(t, bells, p, h, LOOSE) ? "a" : "-"; })));
  const both = (g) => g && g.includes("z") && g.includes("a");
  const hs = [];
  const room = (h) => hs.every((x) => (t.homes[h][0] - t.homes[x][0]) ** 2 + (t.homes[h][1] - t.homes[x][1]) ** 2 >= 1.25 ** 2);
  const sleeping = (h) => hs.filter((x) => good[x][h] === "z").length;
  for (const h of [0, 1, 2]) for (const x of shuffled(r, good.flatMap((g, i) => (both(g) && g[h] === "z" ? [i] : [])))) { if (sleeping(h) >= 2) break; if (!hs.includes(x) && room(x)) hs.push(x); }
  if (hs.length > most || [0, 1, 2].some((h) => sleeping(h) < 2)) return null;
  const state = hs.map((x) => [...good[x]]);
  const people = () => [0, 1, 2].map((h) => hs.flatMap((x, i) => (state[i][h] === "-" ? [] : [{ h: x, asleep: state[i][h] === "z" }])));
  const fine = () => { const p = proveNight(t, bells, people(), { on, late }); return p.one && !p.close && !p.spare ? p : null; };
  if (!fine()) return null;
  // Send people out for the hours they aren't needed, but leave each hour two
  // asleep and one awake, and at least two who are on both sides of the job.
  const order = shuffled(r, hs.flatMap((_, i) => [0, 1, 2].map((h) => [i, h])));
  for (const [i, h] of order) {
    if (state[i][h] === "-") continue;
    const was = state[i][h];
    const left = hs.filter((_, j) => j !== i && state[j][h] === was).length;
    if (left < (was === "z" ? 2 : 1)) continue;
    state[i][h] = "-";
    if (state[i].every((s) => s === "-") || state.filter(both).length < 3 || !fine()) state[i][h] = was;
  }
  const p = fine();
  return { on, late, homes: hs.map((x) => t.homes[x]), state, alone: p.alone };
}
