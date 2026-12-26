// How sound travels in Quiet Hours, and who hears it. Pure and deterministic:
// no DOM, no clock, no chance. The screen draws from the same maps that decide
// who wakes, so what is seen and what is judged can't disagree.
//
// A town is 7 by 9 steps. Sound covers one step in one tick, spreads in rings
// and bends round walls. Two sounds of opposite voice that arrive together
// cancel. (docs/quiet/README.md says why it is waves and not squares.)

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
export const TOGETHER = 0.3; // ticks apart, at most, for two sounds to cancel

// The ground: 1 where sound can pass, 0 in a wall. A wall is [x, y, w, h].
export function groundOf(walls) {
  const ground = new Uint8Array(W * H).fill(1);
  for (const [x, y, w, h] of walls) {
    for (let b = Math.floor(y * FINE); b < (y + h) * FINE && b < H; b++) {
      for (let a = Math.floor(x * FINE); a < (x + w) * FINE && a < W; a++) ground[b * W + a] = 0;
    }
  }
  return ground;
}

// How long sound takes from one point to every cell (fast marching). Infinity
// inside walls. Only + - * / and sqrt, which every browser rounds the same way.
export function travel(ground, [px, py]) {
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
  // Exact close to the source, so that rings start round.
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const dx = (x + 0.5) / FINE - px;
      const dy = (y + 0.5) / FINE - py;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d >= 0.5 || !ground[y * W + x]) continue;
      exact[y * W + x] = 1;
      push(y * W + x, d);
    }
  }
  const step = 1 / FINE;
  // The slope of the wave along one axis, from whichever side it comes. With two
  // cells behind it the slope is taken over both, which keeps the rings round.
  const slope = (one, two, other, twice) => {
    const [near, far] = one < 0 || (other >= 0 && value(other) < value(one)) ? [other, twice] : [one, two];
    if (value(near) === Infinity) return null;
    if (far >= 0 && done[far] && time[far] <= time[near]) return { from: (4 * time[near] - time[far]) / 3, by: 9 / 4 };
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
      const across = slope(u > 0 ? j - 1 : -1, u > 1 ? j - 2 : -1, u < W - 1 ? j + 1 : -1, u < W - 2 ? j + 2 : -1);
      const down = slope(v > 0 ? j - W : -1, v > 1 ? j - 2 * W : -1, v < H - 1 ? j + W : -1, v < H - 2 ? j + 2 * W : -1);
      const alone = Math.min(...[across, down].filter(Boolean).map(({ from, by }) => from + step / Math.sqrt(by)));
      let next = alone;
      if (across && down) {
        // Both slopes together make one step's worth of time to a step.
        const a = across.by + down.by;
        const b = across.by * across.from + down.by * down.from;
        const c = across.by * across.from * across.from + down.by * down.from * down.from - step * step;
        const under = b * b - a * c;
        const both = under < 0 ? Infinity : (b + Math.sqrt(under)) / a;
        if (both >= Math.max(across.from, down.from)) next = Math.min(alone, both);
      }
      if (next < time[j] - 1e-12) push(j, next);
    }
  }
  return time;
}

export const at = (map, [x, y]) => map[Math.min(H - 1, Math.floor(y * FINE)) * W + Math.min(W - 1, Math.floor(x * FINE))];

// Where sound goes from the clock (maps[0]) and from each tower (maps[1 + i]).
export function mapsOf(town) {
  const ground = groundOf(town.walls);
  return [town.clock, ...town.towers].map((from) => travel(ground, from));
}

// Everything that sounds: the clock first, then each bell that has been hung.
// A plan has one { tower, late } for each bell, with tower null in the hand.
export function soundsOf(town, plan) {
  return [
    { map: 0, bell: null, voice: HIGH, late: 0, reach: CLOCK_REACH },
    ...plan.flatMap(({ tower, late }, i) => (tower === null ? [] : [{ map: tower + 1, bell: i, ...town.bells[i], late }])),
  ];
}

// What reaches one place, in order: { bell, voice, time, faint, gone }. `faint`
// is how much of its reach it has used up, and `gone` the place in the list of
// the sound it cancels with, or null if it is heard.
export function hear(maps, sounds, place) {
  const list = sounds
    .map(({ map, bell, voice, late, reach }) => ({ bell, voice, far: at(maps[map], place), late, reach }))
    .filter(({ far, reach }) => far <= reach)
    .map(({ bell, voice, far, late, reach }) => ({ bell, voice, time: far + late, faint: far / reach, gone: null }))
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

// When a place first hears something, or null if it stays quiet.
export function wakes(maps, sounds, place) {
  const first = hear(maps, sounds, place).find((s) => s.gone === null);
  return first ? first.time : null;
}

// Whether each house has what it needs: quiet if asleep, a sound if awake, and
// anything at all if they're out.
export function judge(town, maps, plan) {
  const sounds = soundsOf(town, plan);
  return town.houses.map(({ place, asleep, out }) => {
    const time = wakes(maps, sounds, place);
    return { time, right: Boolean(out) || (time === null) === asleep };
  });
}
