// How sound travels in Quiet Hours, and who hears it. Pure and deterministic:
// no DOM, no clock, no chance. The screen draws from the same maps that decide
// who wakes, so what is seen and what is judged can't disagree.
//
// A town is 7 by 9 steps. Sound covers one step in one tick, spreads in rings
// and bends round walls. Snow takes twice as long, and a frozen river half. Two
// sounds of opposite voice that arrive together cancel, and two of the same voice
// count as two at once.
// In a flood there is no clock, only bells, and everybody has to hear something
// before the water gets to them. While the bells stand in for the clock there is
// none either, and whoever is up has to be told the hour when it would have come.
// (docs/quiet/README.md says why it is waves and not squares.)

export const COLS = 7;
export const ROWS = 9;
export const FINE = 8; // cells of the map to a step
export const W = COLS * FINE;
export const H = ROWS * FINE;

export const HIGH = 1;
export const LOW = -1;
export const CLOCK_REACH = 6; // steps
export const LATEST = 5; // ticks after the clock
export const HALF = 0.5; // a bell is timed in half ticks
export const TOGETHER = 0.3; // ticks apart, at most, for two sounds to be at once
export const SNOW = 2; // ticks to a step of snow
export const ICE = 0.5; // ticks to a step of the frozen river
export const STRIDE = 0.5; // steps a tick, for somebody walking
export const BEHIND = 1; // ticks after the clock that a second one strikes
export const BARK = 3.5; // steps
export const FLOOD = 2; // ticks the water takes to cover a step

// The middle of a river, as short straight pieces: a curve through each of its
// points. `wide` is how far it is across. The screen draws the same pieces.
export function bed({ through }) {
  const out = [through[0]];
  for (let i = 1; i < through.length; i++) {
    const [a, b, c, d] = [through[i - 2] ?? through[i - 1], through[i - 1], through[i], through[i + 1] ?? through[i]];
    for (let k = 1; k <= 8; k++) {
      const t = k / 8;
      out.push([0, 1].map((n) => b[n] + 0.5 * t * (c[n] - a[n] + t * (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n] + t * (3 * b[n] - a[n] - 3 * c[n] + d[n])))));
    }
  }
  return out;
}
// How far a place is from the middle of a river, squared.
export function fromBed(pieces, [x, y]) {
  let least = Infinity;
  for (let i = 1; i < pieces.length; i++) {
    const [[a, b], [c, d]] = [pieces[i - 1], pieces[i]];
    const long = (c - a) * (c - a) + (d - b) * (d - b);
    const t = Math.min(1, Math.max(0, ((x - a) * (c - a) + (y - b) * (d - b)) / long));
    const [u, v] = [a + t * (c - a) - x, b + t * (d - b) - y];
    least = Math.min(least, u * u + v * v);
  }
  return least;
}

// The ground: the ticks sound takes to cross a step of it, and 0 in a wall. A
// wall is [x, y, w, h], snow is [x, y, r], a round drift, and a river is
// { through, wide }.
export function groundOf(walls, snow = [], river = null) {
  const ground = new Float32Array(W * H).fill(1);
  const each = (fn) => { for (let i = 0; i < ground.length; i++) fn(i, ((i % W) + 0.5) / FINE, (Math.floor(i / W) + 0.5) / FINE); };
  for (const [x, y, r] of snow) each((i, u, v) => { if ((u - x) * (u - x) + (v - y) * (v - y) < r * r) ground[i] = SNOW; });
  if (river) {
    const pieces = bed(river);
    const half = (river.wide * river.wide) / 4;
    each((i, u, v) => { if (fromBed(pieces, [u, v]) < half) ground[i] = ICE; });
  }
  for (const [x, y, w, h] of walls) {
    for (let b = Math.floor(y * FINE); b < (y + h) * FINE && b < H; b++) {
      for (let a = Math.floor(x * FINE); a < (x + w) * FINE && a < W; a++) ground[b * W + a] = 0;
    }
  }
  return ground;
}

// How long sound takes from one point to every cell (fast marching). Infinity
// inside walls. Only + - * / and sqrt, which every browser rounds the same way.
// Or, in place of a point, from a list of cells that it leaves at different times:
// [cell, ticks].
export function travel(ground, from) {
  const time = new Float64Array(W * H).fill(Infinity);
  const done = new Uint8Array(W * H);
  const exact = new Uint8Array(W * H);
  const heap = [];
  const push = (i, t) => {
    time[i] = t;
    heap.push([t, i]);
    let c = heap.length - 1;
    while (c) {
      const p = (c - 1) >> 1;
      if (heap[p][0] <= heap[c][0]) break;
      [heap[p], heap[c]] = [heap[c], heap[p]];
      c = p;
    }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      for (let c = 0; ;) {
        let k = 2 * c + 1;
        if (k >= heap.length) break;
        if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0]) k++;
        if (heap[c][0] <= heap[k][0]) break;
        [heap[c], heap[k]] = [heap[k], heap[c]];
        c = k;
      }
    }
    return top;
  };
  if (Array.isArray(from[0])) for (const [i, t] of from) { exact[i] = 1; push(i, t); }
  else {
    // Exact close to the source, so that rings start round, as far as the ground is
    // the same as under it.
    const [px, py] = from;
    const under = ground[Math.min(H - 1, Math.floor(py * FINE)) * W + Math.min(W - 1, Math.floor(px * FINE))];
    for (let i = 0; i < W * H; i++) {
      const dx = ((i % W) + 0.5) / FINE - px;
      const dy = (Math.floor(i / W) + 0.5) / FINE - py;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d >= 0.5 || !ground[i] || ground[i] !== under) continue;
      exact[i] = 1;
      push(i, d * under);
    }
  }
  // The slope of the wave along one axis, from whichever side it comes. With two
  // cells of the same ground behind it the slope is taken over both, which keeps
  // the rings round.
  const slope = (one, two, other, twice) => {
    const [near, far] = one < 0 || (other >= 0 && value(other) < value(one)) ? [other, twice] : [one, two];
    if (value(near) === Infinity) return null;
    if (far >= 0 && done[far] && ground[far] === ground[near] && time[far] <= time[near]) return { from: (4 * time[near] - time[far]) / 3, by: 9 / 4 };
    return { from: time[near], by: 1 };
  };
  const value = (j) => (j >= 0 && done[j] ? time[j] : Infinity);
  while (heap.length) {
    const [t, i] = pop();
    if (done[i] || t > time[i]) continue;
    done[i] = 1;
    const x = i % W;
    for (const j of [x < W - 1 ? i + 1 : -1, x ? i - 1 : -1, i + W, i - W]) {
      if (j < 0 || j >= W * H || done[j] || exact[j] || !ground[j]) continue;
      const u = j % W;
      const v = (j - u) / W;
      const step = ground[j] / FINE;
      const across = slope(u > 0 ? j - 1 : -1, u > 1 ? j - 2 : -1, u < W - 1 ? j + 1 : -1, u < W - 2 ? j + 2 : -1);
      const down = slope(v > 0 ? j - W : -1, v > 1 ? j - 2 * W : -1, v < H - 1 ? j + W : -1, v < H - 2 ? j + 2 * W : -1);
      const alone = Math.min(...[across, down].filter(Boolean).map(({ from, by }) => from + step / Math.sqrt(by)));
      let next = alone;
      if (across && down) {
        // Both slopes together make one step's worth of time to a step.
        const a = across.by + down.by;
        const b = across.by * across.from + down.by * down.from;
        const c = across.by * across.from * across.from + down.by * down.from * down.from - step * step;
        const root = b * b - a * c;
        const both = root < 0 ? Infinity : (b + Math.sqrt(root)) / a;
        if (both >= Math.max(across.from, down.from)) next = Math.min(alone, both);
      }
      if (next < time[j] - 1e-12) push(j, next);
    }
  }
  return time;
}

export const at = (map, [x, y]) => map[Math.min(H - 1, Math.floor(y * FINE)) * W + Math.min(W - 1, Math.floor(x * FINE))];

// The rock face [x, y, w, h] sends the clock back. Its echo leaves each bit of the
// face when the stroke gets there, so its times run on from the clock's.
function echoOf(ground, clock, [x, y, w, h]) {
  const by = [];
  for (let i = 0; i < W * H; i++) {
    const [u, v] = [((i % W) + 0.5) / FINE, (Math.floor(i / W) + 0.5) / FINE];
    if (ground[i] && u > x - 1 / FINE && u < x + w + 1 / FINE && v > y - 1 / FINE && v < y + h + 1 / FINE) by.push([i, clock[i]]);
  }
  return travel(ground, by);
}

// When the water gets to each place, out of the river and round the walls.
function floodOf(ground, river) {
  const pieces = bed(river);
  const half = (river.wide * river.wide) / 4;
  const wet = [];
  for (let i = 0; i < W * H; i++) if (ground[i] && fromBed(pieces, [((i % W) + 0.5) / FINE, (Math.floor(i / W) + 0.5) / FINE]) < half) wet.push([i, 0]);
  return travel(ground, wet).map((t) => t * FLOOD);
}
// The last half tick at which a place is still dry.
export const dryUntil = (maps, place) => Math.floor(at(maps.flood, place) * 2) / 2;

const dogOf = (town) => town.houses?.find((h) => h.dog);
// Where sound goes from the clock (maps[0]) and from each tower (maps[1 + i]), and
// then, where there are such things, from a second clock, the echo and the dog, and
// where the water does.
export function mapsOf(town) {
  const ground = groundOf(town.cliff ? [...town.walls, town.cliff] : town.walls, town.snow, town.river);
  const maps = [town.clock, ...town.towers].map((from) => travel(ground, from));
  if (town.second) maps.second = travel(ground, town.second);
  if (town.cliff) maps.echo = echoOf(ground, maps[0], town.cliff);
  const dog = dogOf(town);
  if (dog) maps.dog = travel(ground, dog.place);
  if (town.flood) maps.flood = floodOf(ground, town.flood);
  return maps;
}

// Everything that sounds: the clock first, then what comes of it, then each bell
// that has been hung, and last the dog. `by` says what it is if it isn't a bell,
// and `starts` when it's first heard anywhere, if that isn't `late`. A plan has one
// { tower, late } for each bell, with tower null in the hand.
export function soundsOf(town, plan, maps) {
  const sounds = town.flood || town.stand ? [] : [{ map: 0, bell: null, by: "clock", voice: HIGH, late: 0, reach: CLOCK_REACH }];
  if (town.second) sounds.push({ map: "second", bell: null, by: "second", voice: HIGH, late: BEHIND, reach: CLOCK_REACH });
  if (town.cliff) sounds.push({ map: "echo", bell: null, by: "echo", voice: HIGH, late: 0, reach: CLOCK_REACH, starts: maps.echo.reduce((a, b) => Math.min(a, b)) });
  plan.forEach(({ tower, late }, i) => { if (tower !== null) sounds.push({ map: tower + 1, bell: i, ...town.bells[i], late }); });
  // The dog barks once, in a low voice, at the first sound to reach her.
  const dog = dogOf(town);
  const woken = dog && !dog.out ? wakes(maps, sounds, dog) : null;
  if (woken !== null) sounds.push({ map: "dog", bell: null, by: "dog", voice: LOW, late: woken, reach: BARK });
  return sounds;
}
export const startOf = (s) => s.starts ?? s.late;

// Where somebody on a walk is, `t` ticks after the clock strikes. They set off
// with the clock, and stand still at the end. A walk is a list of places.
export function along(walk, t) {
  let left = Math.max(0, t) * STRIDE;
  for (let i = 1; i < walk.length; i++) {
    const [a, b] = [walk[i - 1], walk[i]];
    const long = Math.sqrt((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2);
    if (left < long) return [a[0] + ((b[0] - a[0]) * left) / long, a[1] + ((b[1] - a[1]) * left) / long];
    left -= long;
  }
  return walk.at(-1);
}

// How long a sound that starts at `late` takes to get to somebody: to where they
// live, or to wherever it catches up with them on their walk.
export function farTo(map, late, { place, walk }) {
  if (!walk) return at(map, place);
  for (let k = 0; k <= 20 * CLOCK_REACH; k++) if (at(map, along(walk, late + k / 20)) <= k / 20) return k / 20;
  return Infinity;
}

// What reaches somebody, in order: { bell, by, voice, time, faint, gone }. `faint`
// is how much of its reach it has used up, and `gone` the place in the list of
// the sound it cancels with, or null if it is left. The dog doesn't hear herself.
export function hear(maps, sounds, house) {
  const list = sounds
    .filter(({ by }) => !house.dog || by !== "dog")
    .map((s) => ({ ...s, far: farTo(maps[s.map], s.late, house) }))
    .filter(({ far, reach }) => far <= reach)
    .map(({ bell, by, voice, far, late, reach }) => ({ bell, by, voice, time: far + late, faint: far / reach, gone: null }))
    .sort((a, b) => a.time - b.time || b.voice - a.voice);
  const of = (voice) => list.flatMap((s, i) => (s.voice === voice ? [i] : []));
  const high = of(HIGH);
  const low = of(LOW);
  for (let i = 0, j = 0; i < high.length && j < low.length;) {
    const a = list[high[i]];
    const b = list[low[j]];
    if (Math.abs(a.time - b.time) <= TOGETHER) { a.gone = low[j++]; b.gone = high[i++]; }
    else if (a.time < b.time) i++;
    else j++;
  }
  return list;
}

// The first two sounds left in such a list that arrive at once, or null. They are
// of one voice, or they would have cancelled.
export function pairIn(list) {
  const left = list.filter((s) => s.gone === null);
  const i = left.findIndex((s, k) => k && s.time - left[k - 1].time <= TOGETHER);
  return i < 0 ? null : [left[i - 1], left[i]];
}

// When somebody first hears something, or null if they don't. Those with `two`
// only hear two sounds at once.
export function wakes(maps, sounds, house) {
  const list = hear(maps, sounds, house);
  const first = house.two ? pairIn(list)?.[1] : list.find((s) => s.gone === null);
  return first ? first.time : null;
}

// When the clock would have got to somebody, if the bells are standing in for it.
export const dueAt = (maps, house) => farTo(maps[0], 0, house);

// Whether each house has what it needs: nothing heard if asleep, something if
// awake, and anything at all if they're out. The dog may do as she likes. In a
// flood everybody has to hear something, and the dog too, by `last`. With no clock,
// the first thing that anyone awake hears has to come when it's `due`.
export function judge(town, maps, plan) {
  const sounds = soundsOf(town, plan, maps);
  return town.houses.map((house) => {
    const time = wakes(maps, sounds, house);
    if (town.flood) { const last = dryUntil(maps, house.place); return { time, last, right: time !== null && time <= last }; }
    if (town.stand && !house.asleep && !house.out) { const due = dueAt(maps, house); return { time, due, right: time !== null && Math.abs(time - due) <= TOGETHER }; }
    return { time, right: Boolean(house.out || house.dog) || (time === null) === house.asleep };
  });
}
