// The town's sound, drawn as ripples on a canvas. It reads the same maps that
// sound.js judges by. Nothing here decides anything.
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

const mix = (a, b, t) => a + (b - a) * t;
const LOW = [12, 40, 48];
const MID = [44, 95, 102];
const TOP = [232, 240, 222];
const HAND = [255, 157, 122];
const RAMP = Uint32Array.from({ length: 1025 }, (_, i) => {
  const v = (i - 512) / 512;
  const to = v < 0 ? LOW : TOP;
  const [r, g, b] = MID.map((c, k) => mix(c, to[k], Math.abs(v)));
  return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
});
const ink = (v) => RAMP[Math.max(0, Math.min(1024, (v * 512 + 512) | 0))];

// The map made smooth enough to draw. Under walls it borrows from beside them.
function smooth(time) {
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

export function makeWater(canvas) {
  canvas.width = PW;
  canvas.height = PH;
  const ctx = canvas.getContext("2d");
  const image = ctx.createImageData(PW, PH);
  const px = new Uint32Array(image.data.buffer);
  const height = new Float32Array(PW * PH);
  const loudest = new Float32Array(PW * PH);
  let maps = [];
  const put = () => ctx.putImageData(image, 0, 0);

  return {
    load(raw) { maps = raw.map(smooth); },

    // While planning: still water, a faint ring for each tick of the clock and of
    // the bell in the hand, and in orange the calm between that bell and the
    // sounds it can hide. `hand` is its entry in `sounds`, or undefined.
    plan(sounds, hand) {
      const clock = maps[0];
      const mine = hand && maps[hand.map];
      const foes = hand ? sounds.filter((s) => s.voice !== hand.voice) : [];
      for (let i = 0; i < px.length; i++) {
        let v = 0;
        const c = clock[i];
        if (c < sounds[0].reach) {
          const f = Math.abs(c - Math.round(c));
          if (f < 0.09 && c > 0.4) v += 0.24 * (1 - f / 0.09);
        }
        let calm = 0;
        if (mine && mine[i] < hand.reach) {
          const d = mine[i];
          const f = Math.abs(d - Math.round(d));
          if (f < 0.09 && d > 0.4) v += 0.36 * hand.voice * (1 - f / 0.09);
          for (const s of foes) {
            const e = maps[s.map][i];
            if (e < s.reach) calm = Math.max(calm, Math.min(1, (TOGETHER - Math.abs(d + hand.late - e - s.late)) * 14 + 0.5));
          }
        }
        let o = ink(v);
        if (calm > 0) {
          const t = calm * 0.78;
          o = ((255 << 24) | (mix((o >> 16) & 255, HAND[2], t) << 16) | (mix((o >> 8) & 255, HAND[1], t) << 8) | mix(o & 255, HAND[0], t)) >>> 0;
        }
        px[i] = o;
      }
      put();
    },

    begin() { loudest.fill(0); },

    // The water `t` ticks after the clock strikes.
    frame(sounds, t) {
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
      for (let y = 0; y < PH; y++) {
        for (let x = 0; x < PW; x++) {
          const i = y * PW + x;
          const h = height[i];
          if (Math.abs(h) > loudest[i]) loudest[i] = Math.abs(h);
          // Lit from the top left, as if it were water.
          const slope = x > 1 && y > 1 && x < PW - 2 && y < PH - 2 ? height[i - 2 - 2 * PW] - height[i + 2 + 2 * PW] : 0;
          px[i] = ink(h * 0.5 - slope * 0.55);
        }
      }
      put();
    },

    // Afterwards: pale wherever anything was heard, dark where it stayed quiet.
    after() {
      for (let i = 0; i < px.length; i++) px[i] = ink(-0.62 + Math.min(1, loudest[i]) * 0.95);
      put();
    },
  };
}
