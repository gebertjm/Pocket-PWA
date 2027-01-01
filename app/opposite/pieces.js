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
export function frame(b, [x, y, z], w, h, face, { paint = PAINT.picture, edge = BRASS, tint = "#ffffff", uv = [0, 0, 1, 1], t = 0.06 } = {}) {
  b.at([x, y, z], face, () => {
    b.look(edge, () => { b.box([-w / 2 - t, -h / 2 - t, 0], [w / 2 + t, -h / 2, 0.05]); b.box([-w / 2 - t, h / 2, 0], [w / 2 + t, h / 2 + t, 0.05]); b.box([-w / 2 - t, -h / 2, 0], [-w / 2, h / 2, 0.05]); b.box([w / 2, -h / 2, 0], [w / 2 + t, h / 2, 0.05]); });
    b.look({ paint, tint, gloss: 0.3 }, () => b.sheet([-w / 2, -h / 2, 0.02], [w, 0, 0], [0, h, 0], { uv }));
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

// ---------- Pieces that more than one room has ----------
export function armchair(b, tint = "#8a4b2e") {
    b.look({ paint: PAINT.cloth, tint, size: 0.5, gloss: 0.25 }, () => {
      b.box([-0.36, 0.14, -0.34], [0.36, 0.34, 0.34]);
      b.box([-0.28, 0.34, -0.36], [0.28, 0.46, 0.24]);
      for (const x of [-0.44, 0.3]) { b.box([x, 0.14, -0.34], [x + 0.14, 0.56, 0.36]); b.pipe([[x + 0.07, 0.57, -0.35], [x + 0.07, 0.57, 0.36]], 0.085, { sides: 12 }); }
      b.slab([[-0.4, 0.22], [0.4, 0.22], [0.42, 0.36], [0.3, 0.44], [-0.3, 0.44], [-0.42, 0.36]], 0.14, 0.98);
      b.pipe([[-0.36, 0.98, 0.33], [0.36, 0.98, 0.33]], 0.09, { sides: 12 });
    });
    b.look(MAHOGANY, () => legs(b, [-0.33, 0.33], [-0.28, 0.3], 0.14, 0.03));
  }
export function telephone(b) { b.at([0, 0, 0], 0.7, () => { b.look(EBONY, () => { b.box([-0.07, 0, -0.06], [0.07, 0.04, 0.07]); b.lathe([0, 0.03, 0], [[0.055, 0], [0.035, 0.07]], { sides: 12 }); b.pipe([[-0.1, 0.12, 0], [-0.06, 0.135, 0], [0.06, 0.135, 0], [0.1, 0.12, 0]], 0.014); for (const x of [-0.1, 0.1]) b.ball([x, 0.11, 0], 0.028, { sides: 10, quiet: true }); }); b.look(BRASS, () => b.at([0, 0.02, -0.062], Math.PI, () => disc(b, 0.03, 0, 0.004))); }); }
// On the wall at `at`, facing `yaw`. Its hands are drawn by the stage.
export function wallClock(b, at, yaw, r) {
  b.at(at, yaw, () => {
    b.look({ ...MAHOGANY, tint: "#4a2716" }, () => b.at([0, 0, 0], 0, () => disc(b, r * 1.16, 0, 0.035)));
    b.look({ paint: PAINT.clock, tint: "#ffffff", gloss: 0.5 }, () => b.at([0, 0, 0], 0, () => disc(b, r, 0.03, 0.037)));
  });
}
// A light on a rod from the ceiling. `bowl` is a shade that throws it down.
export function pendant(b, [x, y, z], { r = 0.15, tint = "#ffe9c4", glow = 0.2, bowl = null, rod = BRASS } = {}) {
  b.look({ ...rod, shade: true }, () => { b.rod([x, y + r * 0.9, z], [x, HIGH, z], 0.01); b.lathe([x, y + r * 0.9, z], [[0.06, 0], [0.05, 0.05], [0.015, 0.08]], { sides: 24, quiet: true }); b.lathe([x, HIGH - 0.03, z], [[0.07, 0], [0.07, 0.03]], { sides: 16, quiet: true }); });
  if (bowl) b.look({ paint: PAINT.plain, tint: bowl, gloss: 0.7, shade: true }, () => b.lathe([x, y - 0.02, z], [[0.24, 0], [0.2, 0.07], [0.09, 0.15], [0.03, 0.17]], { sides: 26, quiet: true }));
  b.look({ paint: PAINT.plain, tint, glow, gloss: 0.6, shade: true }, () => b.ball([x, y, z], bowl ? 0.055 : r, { sides: bowl ? 12 : 22, quiet: true }));
}
// The dumb waiter: a hatch in the left wall, with its rope.
export function hatch(b) {
  b.at([-2, 0, 0.62], Math.PI / 2, () => {
    b.look({ ...WHITE, tint: "#b9a98c", gloss: 0.4 }, () => { for (const s of [-1, 1]) b.box([s * 0.3 - 0.04, 0.72, 0], [s * 0.3 + 0.04, 1.72, 0.05]); b.box([-0.36, 1.66, 0], [0.36, 1.76, 0.06]); b.box([-0.38, 0.68, 0], [0.38, 0.74, 0.12]); });
    b.look({ ...OAK, tint: "#7d5836" }, () => { b.box([-0.26, 1.2, 0], [0.26, 1.66, 0.025]); });
    b.look({ paint: PAINT.plain, tint: "#0d0b0a", gloss: 0 }, () => b.box([-0.26, 0.74, 0], [0.26, 1.2, 0.006], { quiet: true }));
    b.look({ paint: PAINT.cloth, tint: "#c9b48a", size: 0.1, gloss: 0 }, () => { for (const x of [-0.05, 0.05]) b.rod([x, 0.74, 0.012], [x, 1.2, 0.012], 0.007); });
    b.look(BRASS, () => { b.box([-0.07, 1.25, 0.025], [0.07, 1.275, 0.045], { quiet: true }); b.ball([0.3, 1.0, 0.055], 0.018, { sides: 8, quiet: true }); });
  });
}
export function crate(b, w, h, d, tint = "#b08552") {
  b.look({ ...WOOD, tint, gloss: 0.1, size: 0.7 }, () => b.box([-w / 2, 0, -d / 2], [w / 2, h, d / 2]));
  b.look({ ...WOOD, tint: "#8a6238", gloss: 0.1 }, () => { for (const s of [-1, 1]) for (const y of [0, h - 0.06]) b.box([-w / 2 - 0.008, y, s * (d / 2) - 0.012], [w / 2 + 0.008, y + 0.06, s * (d / 2) + 0.012], { quiet: true }); for (const x of [-w / 2, w / 2 - 0.05]) for (const s of [-1, 1]) b.box([x, 0.06, s * (d / 2) - 0.01], [x + 0.05, h - 0.06, s * (d / 2) + 0.01], { quiet: true }); });
}
export function trunk(b, w, h, d, tint) {
  b.look({ paint: PAINT.cloth, size: 0.4, tint, gloss: 0.35 }, () => b.box([-w / 2, 0, -d / 2], [w / 2, h, d / 2]));
  b.look(BRASS, () => { for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) b.box([x - 0.012, 0, z - 0.012], [x + 0.012, h + 0.004, z + 0.012], { quiet: true }); for (const x of [-w * 0.25, w * 0.25]) b.box([x - 0.03, h * 0.6, -d / 2 - 0.008], [x + 0.03, h * 0.76, -d / 2], { quiet: true }); });
  b.look({ paint: PAINT.cloth, size: 0.2, tint: "#4a2c18", gloss: 0.3 }, () => { b.box([-w / 2 - 0.004, h * 0.68, -d / 2 - 0.004], [w / 2 + 0.004, h * 0.72, d / 2 + 0.004], { quiet: true }); });
}
// The two heavy things that can be carried off. Something with two terminals, and a trunk with
// an initial. Where each stands is in stage.js.
export function accumulator(b) { b.look({ ...WOOD, tint: "#6e4a2c", gloss: 0.3 }, () => b.box([-0.3, 0, -0.22], [0.3, 0.36, 0.22])); b.look({ paint: PAINT.plain, tint: "#9fc0b8", gloss: 1 }, () => { for (const x of [-0.15, 0.15]) b.box([x - 0.12, 0.3, -0.17], [x + 0.12, 0.56, 0.17]); }); b.look(BRASS, () => { for (const x of [-0.15, 0.15]) b.lathe([x, 0.56, 0], [[0.03, 0], [0.03, 0.05], [0.015, 0.07], [0, 0.09]], { sides: 10 }); }); b.look({ paint: PAINT.cloth, tint: "#4b3524" }, () => { for (const s of [-1, 1]) b.pipe([[s * 0.3, 0.2, -0.08], [s * 0.36, 0.26, 0], [s * 0.3, 0.2, 0.08]], 0.014); }); }
export function greenTrunk(b) { trunk(b, 0.92, 0.5, 0.52, "#2f4a3c"); b.look({ paint: PAINT.plain, tint: "#e6d9b4", gloss: 0.2 }, () => { b.pipe([[-0.09, 0.3, -0.264], [-0.05, 0.18, -0.264], [-0.01, 0.3, -0.264]], 0.008, { sides: 5 }); }); }
// Shelves against a wall, from x0 to x1, with `each` putting something on every one.
export function rack(b, x0, x1, { deep = 0.34, high = 2.2, rows = 5, style = { ...OAK, tint: "#8d673f" }, each = () => {} } = {}) {
  b.look(style, () => {
    for (const x of [x0, x1 - 0.03]) b.box([x, 0, 0], [x + 0.03, high, deep]);
    for (let j = 0; j <= rows; j++) { const y = 0.08 + (j * (high - 0.11)) / rows; b.box([x0, y, 0.01], [x1, y + 0.025, deep], { quiet: j % 2 === 1 }); }
    b.box([x0, 0.08, 0], [x1, high, 0.01], { quiet: true });
  });
  for (let j = 0; j < rows; j++) each(0.105 + (j * (high - 0.11)) / rows, (high - 0.11) / rows - 0.03, j);
}
export const few = (seed) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
export function jars(b, x0, x1, y, z, tall, seed) {
  const roll = few(seed);
  for (let x = x0 + 0.06; x < x1 - 0.04;) { const r = 0.035 + roll() * 0.03; const h = tall * (0.45 + roll() * 0.4); b.look({ paint: PAINT.plain, tint: ["#b8863b", "#7d9aa0", "#a5472f", "#d9ccb0", "#5d7247", "#39424a"][Math.floor(roll() * 6)], gloss: 0.9 }, () => b.lathe([x + r, y, z], [[r, 0], [r, h * 0.78], [r * 0.7, h * 0.86], [r * 0.75, h], [0, h]], { sides: 10, quiet: true })); x += r * 2 + 0.012 + roll() * 0.03; }
  b.solid([x0, y, z - 0.05], [x1, y + tall * 0.6, z + 0.05]);
}
export function folded(b, x0, x1, y, z0, z1, tall, seed) {
  const roll = few(seed);
  for (let x = x0 + 0.04; x < x1 - 0.2; x += 0.36) { const h = tall * (0.5 + roll() * 0.42); b.look({ paint: PAINT.linen, size: 0.32, tint: ["#f3ecdc", "#e2d6c0", "#cfdadd", "#efdcd2"][Math.floor(roll() * 4)], gloss: 0 }, () => b.box([x, y, z0], [x + 0.31, y + h, z1])); }
}
export function pot(b, [x, y, z], r, tint = "#b5623c") { b.look({ paint: PAINT.stone, tint, size: 0.5, gloss: 0.15 }, () => b.lathe([x, y, z], [[r * 0.66, 0], [r * 0.95, r * 1.5], [r * 1.08, r * 1.5], [r * 1.08, r * 1.8], [r * 0.9, r * 1.8], [r * 0.86, r * 1.6], [0, r * 1.6]], { sides: 18 })); }
// Long leaves that arch out from a middle.
export function palm(b, [x, y, z], long, n, tint, seed = 1) {
  const roll = few(seed * 77 + 5);
  b.look({ paint: PAINT.leaves, size: 0.6, tint, gloss: 0.35 }, () => {
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + roll() * 0.4;
      const reach = long * (0.7 + roll() * 0.4);
      const lift = 0.55 + roll() * 0.6;
      const [dx, dz] = [Math.cos(a), Math.sin(a)];
      b.own += 1;
      const first = b.corners.length;
      const cuts = 6;
      for (let k = 0; k <= cuts; k++) { const t = k / cuts; const w = reach * 0.1 * Math.sin(Math.PI * Math.min(1, t * 0.94 + 0.06)); const out = reach * t; const up = reach * (lift * t * 1.5 - 1.25 * lift * t * t); for (const s of [-1, 1]) b.corner([x + dx * out - dz * w * s, y + up, z + dz * out + dx * w * s], [-dx * 0.3, 0.92, -dz * 0.3], [s * 0.1 + i * 0.13, t * 0.9]); }
      for (let k = 0; k < cuts; k++) { const q = first + k * 2; b.tris.push(q, q + 1, q + 3, q, q + 3, q + 2); }
    }
  });
  b.solid([x - long * 0.3, y + long * 0.1, z - long * 0.3], [x + long * 0.3, y + long * 0.45, z + long * 0.3], true);
}
export function sideTable(b, r = 0.24, h = 0.62) { b.look({ ...MAHOGANY, gloss: 0.9 }, () => { b.lathe([0, 0, 0], [[0.17, 0], [0.17, 0.02], [0.03, 0.06], [0.025, h * 0.6], [0.04, h - 0.03]], { sides: 14 }); b.lathe([0, h - 0.03, 0], [[r, 0], [r, 0.03], [0, 0.03]], { sides: 24 }); }); }
export function drawers(b, w, h, d, rows, tint = "#7a4a28", cols = 1) {
  b.look({ ...WOOD, tint, gloss: 0.6 }, () => { b.box([-w / 2, 0.06, 0], [w / 2, h, d]); b.box([-w / 2 - 0.02, h, 0], [w / 2 + 0.02, h + 0.03, d + 0.02]); for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const [cw, rh] = [w / cols, (h - 0.1) / rows]; b.box([-w / 2 + i * cw + 0.02, 0.09 + j * rh, d], [-w / 2 + (i + 1) * cw - 0.02, 0.07 + (j + 1) * rh, d + 0.014], { quiet: true }); } });
  b.look(BRASS, () => { for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const [cw, rh] = [w / cols, (h - 0.1) / rows]; b.ball([-w / 2 + (i + 0.5) * cw, 0.08 + (j + 0.5) * rh, d + 0.026], 0.014, { sides: 8, quiet: true }); } });
}
export const sheetOver = (b, lo, hi, tint = "#e8e1d2") => b.look({ paint: PAINT.cloth, tint, size: 0.7, gloss: 0 }, () => b.slab([[lo[0], lo[2]], [hi[0], lo[2] + 0.06], [hi[0] - 0.05, hi[2]], [lo[0] + 0.06, hi[2] - 0.04]], 0, hi[1]));
export function key(b, long, tint = null) {
  b.look(tint ? { paint: PAINT.plain, tint, gloss: 0.7, metal: 1 } : BRASS, () => {
    const r = long * 0.2;
    b.pipe(Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return [Math.sin(a) * r, -r + Math.cos(a) * r, 0.02]; }), long * 0.045, { sides: 4 });
    b.rod([0, -2 * r, 0.02], [0, -long, 0.02], long * 0.045, { sides: 4 });
    for (const t of [0.8, 0.94]) b.box([0, -long * t - long * 0.035, 0.015], [long * 0.2, -long * t + long * 0.035, 0.025], { quiet: true });
  });
}
export function basket(b, s = 1) { b.look({ paint: PAINT.linen, tint: "#b98e55", size: 0.16, gloss: 0.1 }, () => b.lathe([0, 0, 0], [[0.2 * s, 0], [0.28 * s, 0.3 * s], [0.3 * s, 0.3 * s], [0.25 * s, 0.24 * s]], { sides: 18 })); b.look({ paint: PAINT.cloth, tint: "#efe7d8", size: 0.3, gloss: 0 }, () => { for (let i = 0; i < 4; i++) b.ball([Math.cos(i * 1.7) * 0.11 * s, 0.27 * s, Math.sin(i * 1.7) * 0.11 * s], 0.13 * s, { sides: 10, squash: 0.6, quiet: true }); }); }
