// The town's sound, drawn on a canvas. It reads the same maps that sound.js
// judges by. Nothing here decides anything. How it looks comes from looks.js:
// `paint` fills a whole picture from the heights, or `lines` has the colours of
// engraved lines. (Asking a look for one pixel at a time halved the frame rate.)
import { FINE, H, TOGETHER, W } from "./sound.js";

const UP = 4; // pixels to a cell of the map
const PW = W * UP;
const PH = H * UP;
export const WIDTH = 0.55; // of one stroke, in ticks

// One stroke: a crest for a high voice, the same shape upside down for a low one.
export const stroke = (x) => { const q = (x / WIDTH) ** 2; return (1 - q) * Math.exp(-q / 2); };
const FAR = WIDTH * 4;
const TABLE = Float32Array.from({ length: 513 }, (_, i) => stroke(((i - 256) / 256) * FAR));
const strokeAt = (x) => { const k = ((x / FAR) * 256 + 256) | 0; return k < 0 || k > 512 ? 0 : TABLE[k]; };

// A map made smooth enough to draw, `up` times finer. Under walls it borrows
// from beside them.
function smooth(time, up) {
  const f = Float64Array.from(time);
  for (let k = 0; k < FINE; k++) {
    const g = Float64Array.from(f);
    for (let i = 0; i < f.length; i++) {
      if (f[i] !== Infinity) continue;
      let sum = 0;
      let n = 0;
      const x = i % W;
      for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < f.length && f[j] < 99) { sum += f[j]; n++; }
      if (n) g[i] = sum / n;
    }
    f.set(g);
  }
  if (up === 1) return Float32Array.from(f);
  const out = new Float32Array(PW * PH);
  for (let y = 0; y < PH; y++) {
    const v = Math.min(H - 1.001, Math.max(0, (y + 0.5) / UP - 0.5));
    const b = v | 0;
    const q = v - b;
    for (let x = 0; x < PW; x++) {
      const u = Math.min(W - 1.001, Math.max(0, (x + 0.5) / UP - 0.5));
      const a = u | 0;
      const p = u - a;
      const i = b * W + a;
      out[y * PW + x] = (f[i] * (1 - p) + f[i + 1] * p) * (1 - q) + (f[i + W] * (1 - p) + f[i + W + 1] * p) * q;
    }
  }
  return out;
}

const all = (maps, up) => Object.fromEntries(Object.entries(maps).map(([name, m]) => [name, smooth(m, up)]));

// How strongly the rings of what can't be moved are drawn while planning.
const STROKES = { clock: 0.24, second: 0.24, echo: 0.13 };

// While planning: a faint ring for each tick of the clock and of the bell in the
// hand, and the calm between that bell and the sounds it can hide. With `twos`,
// also the swell: where it rings together with another of its own voice.
// `hand` is its entry in `sounds`, or undefined. With the clock away, `ghost` is
// the stroke that would have come: the calm is then where the bell comes in on it,
// and `hush` where it hides another bell.
function planner(maps, sounds, hand, twos, ghost) {
  const clocks = [...(ghost ? [ghost] : []), ...sounds].filter((s) => STROKES[s.by]);
  const mine = hand && maps[hand.map];
  const foes = hand ? sounds.filter((s) => s.voice !== hand.voice) : [];
  const friends = hand && twos ? sounds.filter((s) => s !== hand && s.voice === hand.voice) : [];
  // Where the bell in the hand arrives together with any of these, 0 to 1.
  const meets = (others, i) => {
    if (!mine || mine[i] >= hand.reach) return 0;
    let most = 0;
    for (const s of others) {
      const e = maps[s.map][i];
      if (e < s.reach) most = Math.max(most, Math.min(1, (TOGETHER - Math.abs(mine[i] + hand.late - e - s.late)) * 14 + 0.5));
    }
    return most;
  };
  const ring = (d) => { const f = Math.abs(d - Math.round(d)); return f < 0.09 && d > 0.4 ? 1 - f / 0.09 : 0; };
  return {
    height: (i) => clocks.reduce((sum, s) => (maps[s.map][i] < s.reach ? sum + STROKES[s.by] * ring(maps[s.map][i]) : sum), 0) + (mine && mine[i] < hand.reach ? 0.36 * hand.voice * ring(mine[i]) : 0),
    calm: (i) => meets(ghost ? [ghost] : foes, i),
    hush: (i) => (ghost && foes.length ? meets(foes, i) : 0),
    hides: Boolean(ghost && foes.length),
    swell: (i) => (friends.length ? meets(friends, i) : 0),
  };
}

// The height of the water everywhere, `t` ticks after the clock strikes.
function rise(height, maps, sounds, t) {
  height.fill(0);
  for (const { map, late, reach, voice } of sounds) {
    const m = maps[map];
    for (let i = 0; i < height.length; i++) {
      const d = m[i];
      const x = t - late - d;
      if (x > FAR || x < -FAR || d >= reach) continue;
      height[i] += voice * strokeAt(x) * (d > reach - 0.35 ? (reach - d) / 0.35 : 1);
    }
  }
}
const remember = (loudest, height) => { for (let i = 0; i < height.length; i++) { const h = Math.abs(height[i]); if (h > loudest[i]) loudest[i] = h; } };

// A whole strike at once, for after(), with nothing drawn on the way.
function hurry(loudest, height, maps, sounds, end) {
  loudest.fill(0);
  for (let t = 0; t < end; t += 0.2) { rise(height, maps, sounds, t); remember(loudest, height); }
}

// Water with a colour for every pixel.
function painted(canvas, paint) {
  canvas.width = PW;
  canvas.height = PH;
  const ctx = canvas.getContext("2d");
  const image = ctx.createImageData(PW, PH);
  const px = new Uint32Array(image.data.buffer);
  const height = new Float32Array(PW * PH);
  const loudest = new Float32Array(PW * PH);
  const calm = new Float32Array(PW * PH);
  const striped = new Float32Array(PW * PH);
  let maps = [];
  let twos = false;
  const put = () => ctx.putImageData(image, 0, 0);
  return {
    load(raw) { maps = all(raw, UP); },
    light(town) { twos = town.houses.some((h) => h.two); paint.light?.(town, PW, PH); },
    plan(sounds, hand, ghost) {
      const p = planner(maps, sounds, hand, twos, ghost);
      for (let i = 0; i < px.length; i++) { height[i] = p.height(i); calm[i] = p.calm(i); }
      paint.plan(px, height, calm);
      // The swell is striped, so that it isn't told from the calm by colour alone.
      if (twos) {
        for (let i = 0; i < px.length; i++) striped[i] = p.swell(i) * (((i % PW) + ((i / PW) | 0)) % 9 < 5 ? 1 : 0.25);
        paint.swell(px, striped);
      }
      // So is the hush, across the other way.
      if (p.hides) {
        for (let i = 0; i < px.length; i++) striped[i] = p.hush(i) * (((i / PW) | 0) % 8 < 4 ? 1 : 0.2);
        paint.hush(px, striped);
      }
      put();
    },
    begin() { loudest.fill(0); },
    hurry(sounds, end) { hurry(loudest, height, maps, sounds, end); },
    frame(sounds, t) {
      rise(height, maps, sounds, t);
      remember(loudest, height);
      paint.frame(px, height, PW);
      put();
    },
    // Afterwards: pale wherever anything was heard, dark where it stayed quiet.
    after() {
      for (let i = 0; i < px.length; i++) if (loudest[i] > 1) loudest[i] = 1;
      paint.after(px, loudest);
      put();
    },
  };
}

// The same as engraved lines across the town, that the sound lifts.
function engraved(canvas, { ground, ink, dim, calm: hot, swell: gold, hush: blue }) {
  const K = 10; // canvas pixels to a cell
  canvas.width = W * K;
  canvas.height = H * K;
  const ctx = canvas.getContext("2d");
  ctx.lineJoin = "bevel";
  const height = new Float32Array(W * H);
  const loudest = new Float32Array(W * H);
  let maps = [];
  let twos = false;
  // One line for each row of cells. `which` says what part of it to draw.
  const lines = (lift, style, width, which = null) => {
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    for (let y = 0; y < H; y++) {
      let down = false;
      ctx.beginPath();
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        if (which && !which(i)) { down = false; continue; }
        const v = (y + 0.5) * K - lift(i);
        if (!down) ctx.moveTo(x ? x * K : 0, v);
        down = true;
        ctx.lineTo((x + 0.5) * K, v);
        if (x === W - 1 || (which && !which(i + 1))) ctx.lineTo((x + 1) * K, v);
      }
      ctx.stroke();
    }
  };
  const clear = () => { ctx.fillStyle = ground; ctx.fillRect(0, 0, canvas.width, canvas.height); };
  return {
    load(raw) { maps = all(raw, 1); },
    light(town) { twos = town.houses.some((h) => h.two); },
    plan(sounds, hand, ghost) {
      const p = planner(maps, sounds, hand, twos, ghost);
      // A cell is an eighth of a step, so the rings are drawn wider than on water.
      const wide = (d, reach) => (d < reach && d > 0.4 ? Math.max(0, 1 - Math.abs(d - Math.round(d)) / 0.16) : 0);
      const mine = hand && maps[hand.map];
      const lift = (i) => [...(ghost ? [ghost] : []), ...sounds].reduce((sum, s) => (STROKES[s.by] ? sum + 21 * STROKES[s.by] * wide(maps[s.map][i], s.reach) : sum), 0) + (mine ? 7 * hand.voice * wide(mine[i], hand.reach) : 0);
      const calm = Uint8Array.from({ length: W * H }, (_, i) => (p.calm(i) > 0.5 ? 1 : 0));
      clear();
      lines(lift, dim, 1.6, (i) => !calm[i]);
      lines(() => 0, hot, 6, (i) => calm[i] === 1);
      if (twos) lines((i) => (i % 2 ? 3 : -3), gold, 3.4, (i) => p.swell(i) > 0.5);
      if (p.hides) lines(() => 0, blue, 6, (i) => p.hush(i) > 0.5 && (i % W) % 4 < 2);
    },
    begin() { loudest.fill(0); },
    hurry(sounds, end) { hurry(loudest, height, maps, sounds, end); },
    frame(sounds, t) {
      rise(height, maps, sounds, t);
      remember(loudest, height);
      clear();
      lines((i) => height[i] * 15, ink, 2.2);
    },
    after() {
      clear();
      lines(() => 0, dim, 1.2, (i) => loudest[i] <= 0.35);
      lines((i) => (i % 2 ? 2.5 : -2.5), ink, 2.4, (i) => loudest[i] > 0.35);
    },
  };
}

// The flood, on a canvas of its own over the sound: `at(t)` draws how far it has
// come, and at(null) takes it away. `rows` is for the engraved look, in lines.
export function makeFlood(canvas, map, { tint, foam, rows = false }) {
  canvas.width = PW;
  canvas.height = PH;
  const ctx = canvas.getContext("2d");
  const image = ctx.createImageData(PW, PH);
  const px = new Uint32Array(image.data.buffer);
  const when = smooth(map, UP);
  // From nothing through the foam at its edge to the water, a hundredth of a tick each.
  const mixed = (a, b, t) => { const [r, g, bl, al] = a.map((v, k) => v + (b[k] - v) * t); return ((al << 24) | (bl << 16) | (g << 8) | r) >>> 0; };
  const ramp = Uint32Array.from({ length: 50 }, (_, n) => (n < 15 ? mixed([...foam.slice(0, 3), 0], foam, n / 15) : n < 30 ? mixed(foam, foam, 0) : mixed(foam, rows ? [...foam.slice(0, 3), 0] : tint, (n - 30) / 20)));
  const body = mixed(tint, tint, 0);
  return {
    canvas,
    at(t) {
      if (t === null) { ctx.clearRect(0, 0, PW, PH); return; }
      for (let i = 0; i < px.length; i++) {
        const deep = t - when[i];
        px[i] = deep < 0 || when[i] === 0 ? 0 : deep < 0.5 ? ramp[(deep * 100) | 0] : rows && ((i / PW) | 0) % 7 > 1 ? 0 : body;
      }
      ctx.putImageData(image, 0, 0);
    },
  };
}

export const makeWater = (canvas, { paint, lines }) => (lines ? engraved(canvas, lines) : painted(canvas, paint));
