// Makes solid things out of a few simple shapes. Every corner carries where it is, which way
// it faces, its paint, how much open space is round it, and how it moves (see shaders.js).
//
//   const b = new Builder();
//   b.look({ paint: PAINT.wood, tint: "#8a5a34", gloss: 0.5 });
//   b.at([1, 0, 2], 0.3, () => b.box([0, 0, 0], [1, 0.8, 0.5]));
import { add, cross, dot, point, sub, times, turn, unit } from "./math.js";

export const STRIDE = 48; // bytes to a corner
export const FIXED = 0;
export const PRISM = 1; // turns with the dial, a third of a turn for each room
export const TRAP = 2; // comes up through the floor, or down from the ceiling
export const CLOTH = 3; // stirs in the air

const hex = (text) => [1, 3, 5].map((i) => parseInt(text.slice(i, i + 2), 16));
export const FLAME = 4; // for `metal`: something that glows whatever else is lit
const PLAIN = { paint: 0, tint: "#ffffff", gloss: 0.1, glow: 0, metal: false, size: 1, fine: 0.6, grain: false };

export class Builder {
  constructor() {
    this.corners = []; // { p, n, uv, tint, paint, gloss, glow, metal, kind, set, axis, delay, pivot, open, own }
    this.tris = [];
    this.solids = []; // boxes that keep the light off, for `shade`
    this.style = { ...PLAIN };
    this.motion = { kind: FIXED, set: 3, axis: 0, delay: 0, pivot: [0, 0, 0], back: 0 };
    this.place = null;
    this.own = 0;
  }

  // ---------- How what follows looks, moves and stands ----------
  look(style, then = null) {
    const before = this.style;
    this.style = { ...(then ? before : PLAIN), ...style };
    if (then) { then(); this.style = before; }
    return this;
  }
  moving(motion, then) {
    const before = this.motion;
    this.motion = { ...before, ...motion };
    then();
    this.motion = before;
  }
  // Everything in `then` is turned by `yaw` and put at `p`, inside whatever it's already in.
  at(p, yaw, then, scale = 1) {
    const before = this.place;
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    const here = {
      p: ([x, y, z]) => [p[0] + (c * x + s * z) * scale, p[1] + y * scale, p[2] + (c * z - s * x) * scale],
      n: ([x, y, z]) => [c * x + s * z, y, c * z - s * x],
    };
    this.place = before ? { p: (v) => before.p(here.p(v)), n: (v) => before.n(here.n(v)) } : here;
    then();
    this.place = before;
  }

  corner(p, n, uv) {
    const { style, motion, place } = this;
    this.corners.push({ p: place ? place.p(p) : p, n: place ? place.n(n) : n, uv, ...style, ...motion, open: 1, own: this.own });
    return this.corners.length - 1;
  }
  solid(lo, hi, round = false) {
    const ps = [];
    for (const x of [lo[0], hi[0]]) for (const y of [lo[1], hi[1]]) for (const z of [lo[2], hi[2]]) ps.push(this.place ? this.place.p([x, y, z]) : [x, y, z]);
    const lows = [0, 1, 2].map((i) => Math.min(...ps.map((p) => p[i])));
    const highs = [0, 1, 2].map((i) => Math.max(...ps.map((p) => p[i])));
    this.solids.push({ lo: lows, hi: highs, own: this.own, set: this.motion.set, round });
  }

  // ---------- Shapes ----------
  // A flat piece with its corner at `o` and sides `u` and `v`. `uv` is [u0, v0, u1, v1] to
  // fit a picture to it; otherwise the paint is laid at its own size.
  sheet(o, u, v, { uv = null, n = null, fine = this.style.fine } = {}) {
    const lu = Math.hypot(...u);
    const lv = Math.hypot(...v);
    const nu = Math.max(1, Math.round(lu / fine));
    const nv = Math.max(1, Math.round(lv / fine));
    const face = n ?? unit(cross(u, v));
    const { size, grain } = this.style;
    const turned = grain && lv > lu; // wood runs the long way
    const first = this.corners.length;
    const [ou, ov] = uv ? [0, 0] : [dot(o, unit(u)) / size, dot(o, unit(v)) / size];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const p = add(o, add(times(u, i / nu), times(v, j / nv)));
      const at = uv ? [uv[0] + (uv[2] - uv[0]) * (i / nu), uv[1] + (uv[3] - uv[1]) * (j / nv)] : [ou + (lu * i) / nu / size, ov + (lv * j) / nv / size];
      this.corner(p, face, turned && !uv ? [at[1], at[0]] : at);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = first + j * (nu + 1) + i;
      this.tris.push(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1);
    }
    return this;
  }
  // `skip` leaves faces out: any of x X y Y z Z, with the capital for the far side.
  box(a, b, { skip = "", uv = null, quiet = false } = {}) {
    this.own += 1;
    const [x0, y0, z0] = a;
    const [x1, y1, z1] = b;
    const [w, h, d] = [x1 - x0, y1 - y0, z1 - z0];
    const on = (face) => !skip.includes(face);
    if (on("z")) this.sheet([x1, y0, z0], [-w, 0, 0], [0, h, 0], { n: [0, 0, -1], uv });
    if (on("Z")) this.sheet([x0, y0, z1], [w, 0, 0], [0, h, 0], { n: [0, 0, 1], uv });
    if (on("x")) this.sheet([x0, y0, z0], [0, 0, d], [0, h, 0], { n: [-1, 0, 0], uv });
    if (on("X")) this.sheet([x1, y0, z1], [0, 0, -d], [0, h, 0], { n: [1, 0, 0], uv });
    if (on("Y")) this.sheet([x0, y1, z1], [w, 0, 0], [0, 0, -d], { n: [0, 1, 0], uv });
    if (on("y")) this.sheet([x0, y0, z0], [w, 0, 0], [0, 0, d], { n: [0, -1, 0], uv });
    if (!quiet) this.solid(a, b);
    return this;
  }
  // Something turned on a lathe: `outline` is [radius, height] from the bottom up.
  lathe([cx, cy, cz], outline, { sides = 20, quiet = false, arc = Math.PI * 2, from = 0 } = {}) {
    this.own += 1;
    const { size } = this.style;
    const most = Math.max(...outline.map(([r]) => r));
    let run = 0;
    for (let k = 0; k + 1 < outline.length; k++) {
      const [r0, h0] = outline[k];
      const [r1, h1] = outline[k + 1];
      const slope = Math.hypot(r1 - r0, h1 - h0) || 1;
      const first = this.corners.length;
      // Each band is faceted top to bottom and smooth round, unless it's told to be round.
      for (const [r, h, along] of [[r0, h0, run], [r1, h1, run + slope]]) {
        for (let i = 0; i <= sides; i++) {
          const a = from + (arc * i) / sides;
          const n = unit([(Math.cos(a) * (h1 - h0)) / slope, (r0 - r1) / slope, (Math.sin(a) * (h1 - h0)) / slope]);
          const smooth = this.style.round ? unit([Math.cos(a) * r, (h - this.style.round) , Math.sin(a) * r]) : n;
          this.corner([cx + Math.cos(a) * r, cy + h, cz + Math.sin(a) * r], smooth, [(i / sides) * Math.max(1, Math.round((most * arc) / size)), along / size]);
        }
      }
      run += slope;
      for (let i = 0; i < sides; i++) this.tris.push(first + i, first + i + 1, first + sides + 2 + i, first + i, first + sides + 2 + i, first + sides + 1 + i);
    }
    const highs = outline.map(([, h]) => h);
    if (!quiet) this.solid([cx - most * 0.8, cy + Math.min(...highs), cz - most * 0.8], [cx + most * 0.8, cy + Math.max(...highs), cz + most * 0.8], true);
    return this;
  }
  ball(c, r, { sides = 18, squash = 1, quiet = false } = {}) {
    const rows = Math.round(sides / 2);
    const outline = Array.from({ length: rows + 1 }, (_, i) => { const a = -Math.PI / 2 + (Math.PI * i) / rows; return [Math.max(0.0001, Math.cos(a) * r), Math.sin(a) * r * squash]; });
    const before = this.style;
    this.style = { ...before, round: 1e-9 };
    this.lathe(c, outline, { sides, quiet });
    this.style = before;
    return this;
  }
  rod(a, b, r, { sides = 8, to = r, quiet = true } = {}) { return this.pipe([a, b], r, { sides, to, quiet }); }
  // A round pipe along some points.
  pipe(points, r, { sides = 8, to = r, quiet = true } = {}) {
    this.own += 1;
    const first = this.corners.length;
    const last = points.length - 1;
    points.forEach((p, k) => {
      const d = unit(sub(points[Math.min(last, k + 1)], points[Math.max(0, k - 1)]));
      const u = unit(cross(Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], d));
      const v = cross(d, u);
      const wide = r + ((to - r) * k) / last;
      for (let i = 0; i <= sides; i++) {
        const a = (i / sides) * Math.PI * 2;
        const n = add(times(u, Math.cos(a)), times(v, Math.sin(a)));
        this.corner(add(p, times(n, wide)), n, [(i / sides) * 0.3, (k * 0.3) / last]);
      }
    });
    for (let k = 0; k < last; k++) for (let i = 0; i < sides; i++) {
      const a = first + k * (sides + 1) + i;
      this.tris.push(a, a + 1, a + sides + 2, a, a + sides + 2, a + sides + 1);
    }
    if (!quiet) this.solid([0, 1, 2].map((i) => Math.min(...points.map((p) => p[i])) - r), [0, 1, 2].map((i) => Math.max(...points.map((p) => p[i])) + r), true);
    return this;
  }
  // A flat outline on the floor plan ([x, z], any way round), stood up between two heights.
  slab(outline, y0, y1, { smooth = false, quiet = false } = {}) {
    this.own += 1;
    const n = outline.length;
    const area = outline.reduce((sum, [x, z], i) => { const [u, w] = outline[(i + 1) % n]; return sum + x * w - u * z; }, 0);
    const ring = area < 0 ? outline : [...outline].reverse();
    const out = (i) => { const [x, z] = ring[i % n]; const [u, w] = ring[(i + 1) % n]; return unit([-(w - z), 0, u - x]); };
    let run = 0;
    for (let i = 0; i < n; i++) {
      const a = ring[i];
      const b = ring[(i + 1) % n];
      const wide = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const face = out(i);
      const na = smooth ? unit(add(face, out(i + n - 1))) : face;
      const nb = smooth ? unit(add(face, out(i + 1))) : face;
      const { size } = this.style;
      const k = [this.corner([a[0], y0, a[1]], na, [run / size, 0]), this.corner([b[0], y0, b[1]], nb, [(run + wide) / size, 0]), this.corner([b[0], y1, b[1]], nb, [(run + wide) / size, (y1 - y0) / size]), this.corner([a[0], y1, a[1]], na, [run / size, (y1 - y0) / size])];
      this.tris.push(k[0], k[1], k[2], k[0], k[2], k[3]);
      run += wide;
    }
    // Ears, cut off one at a time.
    for (const [y, up] of [[y1, 1], [y0, -1]]) {
      const ids = ring.map(([x, z]) => this.corner([x, y, z], [0, up, 0], [x / this.style.size, z / this.style.size]));
      const left = ring.map((_, i) => i);
      const turnAt = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
      let guard = 500;
      while (left.length > 3 && guard--) {
        for (let i = 0; i < left.length; i++) {
          const [a, b, c] = [left[(i + left.length - 1) % left.length], left[i], left[(i + 1) % left.length]];
          if (turnAt(ring[a], ring[b], ring[c]) >= 0) continue;
          if (left.some((k) => k !== a && k !== b && k !== c && turnAt(ring[a], ring[b], ring[k]) <= 0 && turnAt(ring[b], ring[c], ring[k]) <= 0 && turnAt(ring[c], ring[a], ring[k]) <= 0)) continue;
          this.tris.push(ids[a], ids[b], ids[c]);
          left.splice(i, 1);
          break;
        }
      }
      if (left.length === 3) this.tris.push(...left.map((i) => ids[i]));
    }
    if (!quiet) this.solid([Math.min(...ring.map((p) => p[0])), y0, Math.min(...ring.map((p) => p[1]))], [Math.max(...ring.map((p) => p[0])), y1, Math.max(...ring.map((p) => p[1]))], true);
    return this;
  }

  // ---------- How much open space is round each corner ----------
  // Sends a few lines out from each corner and sees how many get away: that's what darkens
  // the places where things meet. `walls` are more boxes, which are in every set.
  shade(walls = [], { reach = 1.1, floor = null } = {}) {
    const all = [...walls.map((w) => ({ set: 3, own: -1, round: false, ...w })), ...this.solids];
    for (const c of this.corners) {
      const near = all.filter((s) => (s.set === 3 || c.set === 3 || s.set === c.set) && !(s.round && s.own === c.own) && [0, 1, 2].every((i) => s.lo[i] - reach < c.p[i] && s.hi[i] + reach > c.p[i]));
      const o = add(c.p, times(c.n, 0.012));
      const u = unit(cross(Math.abs(c.n[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0], c.n));
      const v = cross(c.n, u);
      let shut = 0;
      for (const [a, b, h] of RAYS) {
        const d = [0, 1, 2].map((i) => u[i] * a + v[i] * b + c.n[i] * h);
        let hit = reach;
        for (const s of near) hit = Math.min(hit, enters(o, d, s, hit));
        if (floor !== null && d[1] < 0) hit = Math.min(hit, Math.max(0, (floor - o[1]) / d[1]));
        shut += (1 - hit / reach) ** 1.5;
      }
      c.open = 1 - shut / RAYS.length;
    }
    return this;
  }

  // Another one's shapes, moved over by `by`.
  take(other, by = [0, 0, 0]) {
    const base = this.corners.length;
    for (const c of other.corners) this.corners.push({ ...c, p: add(c.p, by) });
    for (const t of other.tris) this.tris.push(base + t);
    return this;
  }

  // A slat's other two faces are made where they'll be seen, so that they're lit for it.
  // This turns them back to where they wait.
  settle() {
    for (const c of this.corners) {
      if (!c.back) continue;
      const m = turn("xyz"[c.axis], (-c.back * 2 * Math.PI) / 3);
      c.p = add(c.pivot, point(m, sub(c.p, c.pivot)));
      c.n = point(m, c.n);
      c.back = 0;
    }
    return this;
  }

  // ---------- For the card ----------
  pack() {
    const n = this.corners.length;
    const bytes = new ArrayBuffer(n * STRIDE);
    const f = new Float32Array(bytes);
    const i8 = new Int8Array(bytes);
    const u8 = new Uint8Array(bytes);
    const tints = new Map();
    this.corners.forEach((c, i) => {
      const at = i * STRIDE;
      if (!tints.has(c.tint)) tints.set(c.tint, hex(c.tint));
      f.set(c.p, at / 4);
      c.n.forEach((v, k) => { i8[at + 12 + k] = Math.round(v * 127); });
      f.set(c.uv, at / 4 + 4);
      u8.set([...tints.get(c.tint), Math.round(c.open * 255)], at + 24);
      u8.set([c.paint, Math.round(c.gloss * 255), Math.round(c.glow * 255), c.metal === FLAME ? FLAME : c.metal ? 1 : 0], at + 28);
      u8.set([c.kind, c.set, c.axis, Math.round(c.delay * 255)], at + 32);
      f.set(c.pivot, at / 4 + 9);
    });
    return { data: bytes, index: new Uint32Array(this.tris), count: this.tris.length };
  }
}

// Sixteen ways out, more of them straight up than along the surface.
const RAYS = Array.from({ length: 16 }, (_, i) => {
  const r = Math.sqrt((i + 0.5) / 16);
  const a = i * 2.39996;
  return [Math.cos(a) * r, Math.sin(a) * r, Math.sqrt(1 - r * r)];
});

// How far along `d` from `o` a box begins, or `most` if it's missed.
function enters(o, d, { lo, hi }, most) {
  let t0 = 0;
  let t1 = most;
  for (let i = 0; i < 3; i++) {
    if (Math.abs(d[i]) < 1e-7) { if (o[i] < lo[i] || o[i] > hi[i]) return most; continue; }
    const a = (lo[i] - o[i]) / d[i];
    const b = (hi[i] - o[i]) / d[i];
    t0 = Math.max(t0, Math.min(a, b));
    t1 = Math.min(t1, Math.max(a, b));
    if (t0 > t1) return most;
  }
  return t0;
}
