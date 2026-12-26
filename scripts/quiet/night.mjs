// Whole nights for Quiet Hours: the bells are hung once and serve three hours,
// each with its own timing and its own sleepers. Makes them and proves them.
// Nothing here ships, and nothing here prints an answer.
import { along } from "../../app/quiet/sound.js";
import { LATE, barks, brink, heard, nearly, settled, shuffled, suits, surely } from "./maker.mjs";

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

// `hours` is a list for each hour of { h: a home, asleep, two }, without those who
// are out. For each way to hang the bells, the timings that serve each hour.
export function serve(t, bells, hours, how = suits, hangs = hangings(t.towers.length, bells)) {
  const T = timings(bells.length);
  return hangs.map((on) => ({ on, by: hours.map((people) => T.filter((late) => { const p = planOf(on, late); return people.every((x) => how(t, bells, p, x)); })) }));
}

// Whether a night has one answer, nothing close to it, and no bell to spare.
export function proveNight(t, bells, hours, { on, late }) {
  const near = (h, l) => l.every((v, i) => Math.abs(v - late[h][i]) <= 0.5);
  const mine = (x) => x.on.join() === on.join();
  const strict = serve(t, bells, hours);
  const loose = serve(t, bells, hours, nearly);
  const right = strict.filter((x) => x.by.every((l) => l.length));
  const one = right.length === 1 && mine(right[0]) && right[0].by.every((l, h) => l.length === 1 && l[0].join() === late[h].join());
  const close = loose.filter((x) => x.by.every((l) => l.length) && !(mine(x) && x.by.every((l, h) => l.every((v) => near(h, v)))));
  const spare = bells.some((_, i) => { const fewer = bells.filter((__, j) => j !== i); return serve(t, fewer, hours).some((x) => x.by.every((l) => l.length)); });
  return { one, all: right.length, close: close.length, spare, alone: hours.map((_, h) => strict.filter((x) => x.by[h].length).length) };
}

// `some` says who is about: { deaf, heavy } for how many only hear two at once,
// awake or asleep, and { walker } for somebody on a walk.
export function makeNight(r, t, bells, { most = 7, deaf = 0, heavy = 0, walker = false } = {}) {
  const on = shuffled(r, hangings(t.towers.length, bells))[0];
  const late = [0, 1, 2].map(() => bells.map(() => LATE[Math.floor(r() * 8)]));
  if (new Set(late.map(String)).size < 3) return null;
  const ps = late.map((l) => planOf(on, l));
  if (!ps.every((p) => settled(t, bells, p)) || (t.dog >= 0 && ps.every((p) => barks(t, bells, p) === null))) return null;
  const edge = (h) => h === t.dog || ps.some((p) => brink(t, bells, p, h) || !heard(t, bells, p, h));
  // What each home would be good for, hour by hour: asleep, awake or neither.
  const rows = (two) => t.homes.map((_, h) => (edge(h) ? null : ps.map((p) => (surely(t, bells, p, { h, two, asleep: true }) ? "z" : surely(t, bells, p, { h, two, asleep: false }) ? "a" : "-"))));
  const good = rows(false);
  const pairs = deaf || heavy ? rows(true) : [];
  const both = (g) => g && g.includes("z") && g.includes("a");
  const hs = [];
  const apart = (a, b) => Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2);
  const room = (h) => (t.dog < 0 || apart(t.homes[h], t.homes[t.dog]) >= 1.25) && hs.every((x) => apart(t.homes[h], t.homes[x.h]) >= 1.25 && [[h, x.h], [x.h, h]].every(([a, b]) => !t.walks[a] || Array.from({ length: 41 }, (_, k) => apart(along(t.walks[a], k / 4), t.homes[b])).every((d) => d >= 0.65)));
  const some = (list, n, who) => { for (const h of shuffled(r, list)) { if (!n) return true; if (room(h)) { hs.push({ h, ...who }); n--; } } return !n; };
  const those = (rowsOf, fine) => rowsOf.flatMap((g, h) => (g && fine(g, h) ? [h] : []));
  if (walker && !some(those(good, (g, h) => t.walks[h] && both(g)), 1, { walk: true })) return null;
  if (!some(those(pairs, (g, h) => !t.walks[h] && g.includes("a")), deaf, { two: true, only: "a" })) return null;
  if (!some(those(pairs, (g, h) => !t.walks[h] && g.filter((x) => x === "z").length > 1 && good[h].filter((x) => x === "a").length > 1), heavy, { two: true, only: "z" })) return null;
  const fixed = hs.length;
  const plain = (x) => !x.two && !x.walk;
  const sleeping = (h) => hs.filter((x) => plain(x) && good[x.h][h] === "z").length;
  for (const h of [0, 1, 2]) for (const x of shuffled(r, those(good, (g, i) => !t.walks[i] && both(g) && g[h] === "z"))) { if (sleeping(h) >= 2) break; if (room(x)) hs.push({ h: x }); }
  if (hs.length > most || [0, 1, 2].some((h) => sleeping(h) < 2)) return null;
  const state = hs.map((x) => (x.two ? pairs[x.h].map((s) => (s === x.only ? s : "-")) : [...good[x.h]]));
  const people = () => [0, 1, 2].map((h) => hs.flatMap((x, i) => (state[i][h] === "-" ? [] : [{ h: x.h, two: x.two, asleep: state[i][h] === "z" }])));
  const fine = () => { const p = proveNight(t, bells, people(), { on, late }); return p.one && !p.close && !p.spare ? p : null; };
  if (!fine()) return null;
  // Send people out for the hours they aren't needed, but leave each hour two
  // asleep and one awake, and at least three who are on both sides of the job.
  // Those with something new about them stay for one hour or more.
  const order = shuffled(r, hs.flatMap((_, i) => [0, 1, 2].map((h) => [i, h])));
  const enough = Math.min(3, state.filter(both).length);
  for (const [i, h] of order) {
    if (state[i][h] === "-") continue;
    const was = state[i][h];
    const left = hs.filter((_, j) => j !== i && state[j][h] === was).length;
    if (left < (was === "z" ? 2 : 1)) continue;
    state[i][h] = "-";
    if (state[i].every((s) => s === "-") || state.filter(both).length < enough || !fine()) state[i][h] = was;
  }
  const p = fine();
  // Nobody new is there for show, but for heavy sleepers, who seldom settle
  // anything: without the others there'd be more than one answer.
  const without = (i) => { const was = state[i]; state[i] = ["-", "-", "-"]; const ok = fine(); state[i] = was; return ok; };
  if (hs.some((x, i) => i < fixed && x.only !== "z" && without(i))) return null;
  // The same goes for what is new about the town.
  for (const was of Object.values(t.without)) if (people().every((list, h) => list.every((x) => suits({ ...t, ...was }, bells, ps[h], x)))) return null;
  return { on, late, hs, homes: hs.map((x) => t.homes[x.h]), walks: hs.map((x) => t.walks[x.h]), state, alone: p.alone };
}
