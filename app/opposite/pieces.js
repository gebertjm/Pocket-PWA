// What rooms are furnished with: the materials, and the smaller pieces that more than one of
// them has. Metres, and y = 0 is the floor.
import { PAINT } from "./paint.js";
import { TRAP, CLOTH } from "./build.js";

export const HIGH = 3.1;
export const WOOD = { paint: PAINT.wood, size: 0.9, grain: true };
export const MAHOGANY = { ...WOOD, tint: "#7a3f24", gloss: 0.75 };
export const OAK = { ...WOOD, tint: "#a9743f", gloss: 0.45 };
export const WALNUT = { ...WOOD, tint: "#6e3420", gloss: 0.95, size: 1.3 };
export const EBONY = { paint: PAINT.plain, tint: "#14100f", gloss: 1 };
export const WHITE = { paint: PAINT.plain, tint: "#e9e2d3", gloss: 0.25 };
export const BRASS = { paint: PAINT.plain, tint: "#d9a441", gloss: 0.86, metal: 1 };
export const COPPER = { paint: PAINT.plain, tint: "#d9774a", gloss: 0.9, metal: 1 };
export const IRON = { paint: PAINT.plain, tint: "#17191b", gloss: 0.5 };

// ---------- Small pieces ----------
export function bands(b, list, each) { for (const [y0, y1, style] of list) b.look(style, () => each(y0, y1)); }
export const legs = (b, xs, zs, h, r, style = null) => b.look(style ?? b.style, () => { for (const x of xs) for (const z of zs) b.lathe([x, 0, z], [[r * 0.6, 0], [r, h * 0.12], [r * 0.7, h * 0.3], [r * 1.15, h * 0.72], [r * 1.25, h * 0.8], [r * 1.25, h]], { sides: 8 }); });

// Cloth that hangs in folds from y1 to y0. `free` is how far its foot can stir.
export function curtain(b, x0, x1, y0, y1, z, { folds = 7, deep = 0.045, free = 0.05, tied = 0.37 } = {}) {
  b.own += 1;
  const nu = folds * 6;
  const nv = 20;
  const first = b.corners.length;
  const base = b.motion;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const t = j / nv;
    // Caught by its tie, and falling free above it and below.
    const wide = t > tied ? 0.45 + 0.55 * ((t - tied) / (1 - tied)) ** 0.8 : 0.45 + 0.17 * Math.sin(((tied - t) / tied) * 1.5);
    const u = i / nu;
    const x = x0 + (x1 - x0) * u * wide;
    const a = u * folds * Math.PI * 2;
    const slope = (Math.cos(a) * deep * folds * Math.PI * 2) / Math.abs(x1 - x0);
    b.motion = { ...base, kind: base.kind === TRAP ? TRAP : CLOTH, pivot: [free * (1 - t) ** 1.3, base.pivot[1], base.pivot[2]] };
    const size = Math.hypot(1, slope);
    b.corner([x, y0 + (y1 - y0) * t, z + Math.sin(a) * deep], [-slope / size, 0, 1 / size], [x * 2, t * 4]);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = first + j * (nu + 1) + i; b.tris.push(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1); }
  b.motion = base;
}
// Both curtains, drawn back, and their rail.
export function drapes(b, tint, rail = BRASS) {
  b.look({ paint: PAINT.cloth, tint, gloss: 0, size: 0.6, metal: 2 }, () => {
    curtain(b, -1.28, -0.7, 0.03, 2.86, 0.16);
    curtain(b, 1.28, 0.7, 0.03, 2.86, 0.16);
  });
  b.look(rail, () => { for (const s of [-1, 1]) b.pipe([[s * 1.3, 1.16, 0.1], [s * 1.28, 1.1, 0.215], [s * 1.14, 1.06, 0.23], [s * 1.01, 1.08, 0.215], [s * 0.99, 1.1, 0.1]], 0.013); });
  b.look(rail, () => { b.rod([-1.4, 2.88, 0.16], [1.4, 2.88, 0.16], 0.018); for (const x of [-1.42, 1.42]) b.ball([x, 2.88, 0.16], 0.04, { sides: 10, quiet: true }); });
}
export function frame(b, [x, y, z], w, h, face, { paint = PAINT.picture, edge = BRASS, tint = "#ffffff" } = {}) {
  b.at([x, y, z], face, () => {
    const t = 0.06;
    b.look(edge, () => { b.box([-w / 2 - t, -h / 2 - t, 0], [w / 2 + t, -h / 2, 0.05]); b.box([-w / 2 - t, h / 2, 0], [w / 2 + t, h / 2 + t, 0.05]); b.box([-w / 2 - t, -h / 2, 0], [-w / 2, h / 2, 0.05]); b.box([w / 2, -h / 2, 0], [w / 2 + t, h / 2, 0.05]); });
    b.look({ paint, tint, gloss: 0.3 }, () => b.sheet([-w / 2, -h / 2, 0.02], [w, 0, 0], [0, h, 0], { uv: [0, 0, 1, 1] }));
  });
}
// A lamp on something. The shade glows when it's on, and is left out of its own shadow.
export function tableLamp(b, [x, y, z], { shade, body, wide = 0.17, tall = 0.2, glow = 0.3 }) {
  b.look(body, () => b.lathe([x, y, z], [[0.085, 0], [0.085, 0.015], [0.03, 0.035], [0.022, 0.07], [0.055, 0.13], [0.06, 0.17], [0.02, 0.23], [0.012, 0.3]], { sides: 14, quiet: true }));
  b.solids.push({ lo: [x - 0.07, y, z - 0.07], hi: [x + 0.07, y + 0.2, z + 0.07], own: b.own, set: b.motion.set, round: true });
  b.look({ paint: PAINT.cloth, size: 0.3, tint: shade, glow, gloss: 0, shade: true }, () => b.lathe([x, y + 0.24, z], [[wide, 0], [wide * 0.62, tall]], { sides: 24, quiet: true }));
}
export const rug = (b, x, z, w, d, tint = "#ffffff", yaw = 0) => b.look({ paint: PAINT.rug, tint, gloss: 0, fine: 0.3 }, () => b.at([x, 0.012, z], yaw, () => b.sheet([-w / 2, 0, d / 2], [w, 0, 0], [0, 0, -d], { uv: [0, 0, 1, 1], n: [0, 1, 0] })));
export function chair(b, { seat = "#7d2f2a" } = {}) {
  b.look(MAHOGANY, () => {
    legs(b, [-0.19, 0.19], [-0.18], 0.44, 0.022);
    for (const x of [-0.19, 0.19]) b.pipe([[x * 1.05, 0, 0.25], [x, 0.44, 0.19], [x, 0.72, 0.21], [x * 0.96, 0.98, 0.27]], 0.02);
    b.box([-0.22, 0.42, -0.21], [0.22, 0.46, 0.21]);
    b.box([-0.19, 0.88, 0.235], [0.19, 0.99, 0.265]);
    for (const x of [-0.09, 0, 0.09]) b.rod([x, 0.46, 0.19], [x, 0.9, 0.245], 0.01);
  });
  b.look({ paint: PAINT.cloth, tint: seat, size: 0.5, gloss: 0.1 }, () => b.box([-0.2, 0.46, -0.2], [0.2, 0.5, 0.18]));
}

// A flat fan for an outline that isn't convex: ears cut from it, as in `slab`.
export function fan(b, outline, base) {
  const left = outline.map((_, i) => i);
  const side = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const sign = Math.sign(outline.reduce((sum, [x, z], i) => { const [u, w] = outline[(i + 1) % outline.length]; return sum + x * w - u * z; }, 0));
  let guard = 400;
  while (left.length > 3 && guard--) {
    for (let i = 0; i < left.length; i++) {
      const [a, c, d] = [left[(i + left.length - 1) % left.length], left[i], left[(i + 1) % left.length]];
      if (side(outline[a], outline[c], outline[d]) * sign <= 0) continue;
      if (left.some((k) => k !== a && k !== c && k !== d && side(outline[a], outline[c], outline[k]) * sign >= 0 && side(outline[c], outline[d], outline[k]) * sign >= 0 && side(outline[d], outline[a], outline[k]) * sign >= 0)) continue;
      b.tris.push(base + a, base + c, base + d);
      left.splice(i, 1);
      break;
    }
  }
  if (left.length === 3) b.tris.push(...left.map((i) => base + i));
}
// Opens toward +z and a little up.
export function horn(b) {
  b.own += 1;
  const sides = 24;
  const rings = 9;
  const first = b.corners.length;
  for (let j = 0; j <= rings; j++) {
    const t = j / rings;
    const r = 0.025 + 0.045 * t + 0.17 * t ** 3.2;
    const slope = 0.045 + 0.55 * t ** 2.2;
    for (let i = 0; i <= sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const flute = 1 + 0.05 * Math.cos(a * 8) * t * t;
      const [x, y] = [Math.cos(a) * r * flute, Math.sin(a) * r * flute];
      b.corner([x, y + t * 0.16 + 0.02, t * 0.34], [Math.cos(a) * 0.9, Math.sin(a) * 0.9, -slope], [i / sides, t]);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < sides; i++) { const a = first + j * (sides + 1) + i; b.tris.push(a, a + 1, a + sides + 2, a, a + sides + 2, a + sides + 1); }
}
export function cello(b) {
  const outline = [];
  const half = [[0, 0.02], [0.13, 0.03], [0.2, 0.1], [0.215, 0.2], [0.17, 0.3], [0.125, 0.37], [0.135, 0.45], [0.165, 0.54], [0.155, 0.64], [0.1, 0.71], [0, 0.73]];
  for (const [x, y] of half) outline.push([x, y]);
  for (const [x, y] of half.slice(1, -1).reverse()) outline.push([-x, y]);
  // Leans back on its stand.
  const lean = ([x, y, z]) => [x, 0.14 + y * 0.985 - z * 0.17, z * 0.985 + y * 0.17];
  b.look({ ...WOOD, tint: "#a34d1f", gloss: 0.95 }, () => {
    for (const [z, s] of [[-0.06, -1], [0.06, 1]]) { b.own += 1; const base = b.corners.length; for (const p of outline) b.corner(lean([p[0], p[1], z]), [0, -0.17 * s, s], [p[0] * 1.2, p[1] * 1.2]); fan(b, outline, base); }
    const base = b.corners.length;
    const n = outline.length;
    outline.forEach(([x, y], i) => { const [u, w] = outline[(i + 1) % n]; const [q, r] = outline[(i + n - 1) % n]; const d = Math.hypot(w - r, u - q) || 1; const nn = [(w - r) / d, -(u - q) / d, 0]; b.corner(lean([x, y, -0.06]), nn, [i / n, 0]); b.corner(lean([x, y, 0.06]), nn, [i / n, 0.1]); });
    for (let i = 0; i < n; i++) { const a = base + i * 2; const c = base + ((i + 1) % n) * 2; b.tris.push(a, a + 1, c + 1, a, c + 1, c); }
    b.solid([-0.18, 0.15, -0.08], [0.18, 0.85, 0.18], true);
  });
  b.look(EBONY, () => { b.pipe([[0, 0.42, -0.1], [0, 1.25, -0.085]].map(lean), 0.02, { to: 0.014 }); b.pipe([[0, 0.02, -0.02], [0, -0.12, -0.03]].map(lean), 0.005); b.rod(lean([-0.045, 0.3, -0.085]), lean([0.045, 0.3, -0.085]), 0.01); b.rod(lean([-0.05, 1.16, -0.07]), lean([0.05, 1.16, -0.07]), 0.007); b.rod(lean([-0.05, 1.21, -0.07]), lean([0.05, 1.21, -0.07]), 0.007); });
  b.look({ ...WOOD, tint: "#7d3616", gloss: 0.9 }, () => b.ball(lean([0, 1.3, -0.08]), 0.03, { sides: 10, quiet: true }));
  b.look({ paint: PAINT.plain, tint: "#e9e0c8", gloss: 0.7 }, () => { for (const x of [-0.012, -0.004, 0.004, 0.012]) b.rod(lean([x, 0.12, -0.075]), lean([x * 0.7, 1.2, -0.105]), 0.0014, { sides: 4 }); });
}

// A coin standing up, from z0 to z1.
export function disc(b, r, z0, z1) {
  const n = 24;
  b.own += 1;
  const first = b.corners.length;
  b.corner([0, 0, z1], [0, 0, 1], [0.5, 0.5]);
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; b.corner([Math.cos(a) * r, Math.sin(a) * r, z1], [Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0.96], [0.5 + Math.cos(a) / 2, 0.5 + Math.sin(a) / 2]); }
  for (let i = 1; i <= n; i++) b.tris.push(first, first + i, first + i + 1);
  const side = b.corners.length;
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; const d = [Math.cos(a), Math.sin(a)]; b.corner([d[0] * r, d[1] * r, z0], [d[0], d[1], 0], [i / n, 0]); b.corner([d[0] * r, d[1] * r, z1], [d[0], d[1], 0], [i / n, 0.1]); }
  for (let i = 0; i < n; i++) b.tris.push(side + i * 2, side + i * 2 + 1, side + i * 2 + 3, side + i * 2, side + i * 2 + 3, side + i * 2 + 2);
}
