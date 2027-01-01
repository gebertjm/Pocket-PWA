// The landing, and the room through its door, which can be any of three. The walls and floor
// of that room are slats with three sides, one for each room, and its furniture comes up
// through the floor.
//
// Metres. The middle of the second room's window is x = 0 and its floor is y = 0. A room is 4
// wide, 3.1 high and 5 deep, with the window in the wall at z = 0.
import { Builder, PRISM, TRAP, CLOTH } from "./build.js";
import { PAINT } from "./paint.js";

export const WIDE = 4;
export const HIGH = 3.1;
export const DEEP = 5;
export const PITCH = 4.3; // from one room to the next
export const MIDS = [-PITCH, 0];
export const PANE = { half: 0.76, low: 0.37, high: 2.69 };
export const DOOR = { near: 1.9, far: 2.85, high: 2.15, x: -2.15 };
const SLAT = 0.25; // how wide a slat is
const LAP = 0.0006; // so that no light gets between two of them
const INSET = (SLAT + 2 * LAP) / (2 * Math.sqrt(3)); // from a slat's face to what it turns on

const WOOD = { paint: PAINT.wood, size: 0.9, grain: true };
const MAHOGANY = { ...WOOD, tint: "#7a3f24", gloss: 0.75 };
const OAK = { ...WOOD, tint: "#a9743f", gloss: 0.45 };
const WALNUT = { ...WOOD, tint: "#6e3420", gloss: 0.95, size: 1.3 };
const EBONY = { paint: PAINT.plain, tint: "#14100f", gloss: 1 };
const WHITE = { paint: PAINT.plain, tint: "#e9e2d3", gloss: 0.25 };
const BRASS = { paint: PAINT.plain, tint: "#d9a441", gloss: 0.86, metal: 1 };
const COPPER = { paint: PAINT.plain, tint: "#d9774a", gloss: 0.9, metal: 1 };
const IRON = { paint: PAINT.plain, tint: "#17191b", gloss: 0.5 };

export const SETS = [
  {
    id: "study", name: "The study",
    floor: { paint: PAINT.parquet, size: 1.3, gloss: 0.85, tint: "#ffffff" },
    wall: [[0, 0.16, { ...MAHOGANY, tint: "#4a2a1a" }], [0.16, 0.92, { ...WOOD, tint: "#6a3b22", gloss: 0.5 }], [0.92, 0.99, { ...MAHOGANY, tint: "#4a2a1a" }], [0.99, HIGH, { paint: PAINT.damask, size: 1, gloss: 0.3, tint: "#e6efe4" }]],
    lamp: { at: [-0.42, 1.3, 3.28], bulb: 0.07, light: [3.6, 2.45, 1.25], side: [0.5, 0.95, 0.42], down: 0.5, up: 0.72 },
  },
  {
    id: "kitchen", name: "The kitchen",
    floor: { paint: PAINT.checker, size: 1.6, gloss: 1, tint: "#ffffff" },
    wall: [[0, 0.14, { ...WHITE, tint: "#3f5a5c" }], [0.14, 1.45, { paint: PAINT.tiles, size: 0.8, gloss: 0.9, tint: "#f7f2e4" }], [1.45, 1.53, { ...WHITE, tint: "#3f5a5c", gloss: 0.5 }], [1.53, HIGH, { paint: PAINT.plain, size: 1.6, gloss: 0.1, tint: "#e3bd72" }]],
    lamp: { at: [0, 2.12, 3.0], bulb: 0.15, light: [3.3, 2.55, 1.6], side: [3.3, 2.55, 1.6], down: -1, up: -1 },
  },
  {
    id: "music", name: "The music room",
    floor: { paint: PAINT.boards, size: 0.8, gloss: 0.9, tint: "#b98a6b" },
    wall: [[0, 0.2, { ...WHITE, tint: "#e4d6c6" }], [0.2, 0.8, { ...WHITE, tint: "#cdb5a8" }], [0.8, 0.87, { ...WHITE, tint: "#e9dccb" }], [0.87, HIGH, { paint: PAINT.flowers, size: 0.95, gloss: 0.25, tint: "#ffffff" }]],
    lamp: { at: [-1.3, 1.66, 4.25], bulb: 0.1, light: [4.2, 2.2, 1.15], side: [2.1, 0.72, 0.5], down: 0.62, up: 0.68 },
  },
];
export const LANDING_LAMP = { at: [-2.85, 1.24, 0.72], bulb: 0.08, light: [3.5, 2.3, 1.15], side: [1.5, 0.85, 0.36], down: 0.6, up: 0.66 };

// ---------- Small pieces ----------
function bands(b, list, each) { for (const [y0, y1, style] of list) b.look(style, () => each(y0, y1)); }
const legs = (b, xs, zs, h, r, style = null) => b.look(style ?? b.style, () => { for (const x of xs) for (const z of zs) b.lathe([x, 0, z], [[r * 0.6, 0], [r, h * 0.12], [r * 0.7, h * 0.3], [r * 1.15, h * 0.72], [r * 1.25, h * 0.8], [r * 1.25, h]], { sides: 8 }); });

// Cloth that hangs in folds from y1 to y0. `free` is how far its foot can stir.
function curtain(b, x0, x1, y0, y1, z, { folds = 7, deep = 0.045, free = 0.05, tied = 0.37 } = {}) {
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
function drapes(b, tint, rail = BRASS) {
  b.look({ paint: PAINT.cloth, tint, gloss: 0, size: 0.6, metal: 2 }, () => {
    curtain(b, -1.28, -0.7, 0.03, 2.86, 0.16);
    curtain(b, 1.28, 0.7, 0.03, 2.86, 0.16);
  });
  b.look(rail, () => { for (const s of [-1, 1]) b.pipe([[s * 1.3, 1.16, 0.1], [s * 1.28, 1.1, 0.215], [s * 1.14, 1.06, 0.23], [s * 1.01, 1.08, 0.215], [s * 0.99, 1.1, 0.1]], 0.013); });
  b.look(rail, () => { b.rod([-1.4, 2.88, 0.16], [1.4, 2.88, 0.16], 0.018); for (const x of [-1.42, 1.42]) b.ball([x, 2.88, 0.16], 0.04, { sides: 10, quiet: true }); });
}
function frame(b, [x, y, z], w, h, face, { paint = PAINT.picture, edge = BRASS, tint = "#ffffff" } = {}) {
  b.at([x, y, z], face, () => {
    const t = 0.06;
    b.look(edge, () => { b.box([-w / 2 - t, -h / 2 - t, 0], [w / 2 + t, -h / 2, 0.05]); b.box([-w / 2 - t, h / 2, 0], [w / 2 + t, h / 2 + t, 0.05]); b.box([-w / 2 - t, -h / 2, 0], [-w / 2, h / 2, 0.05]); b.box([w / 2, -h / 2, 0], [w / 2 + t, h / 2, 0.05]); });
    b.look({ paint, tint, gloss: 0.3 }, () => b.sheet([-w / 2, -h / 2, 0.02], [w, 0, 0], [0, h, 0], { uv: [0, 0, 1, 1] }));
  });
}
// A lamp on something. The shade glows when it's on, and is left out of its own shadow.
function tableLamp(b, [x, y, z], { shade, body, wide = 0.17, tall = 0.2, glow = 0.3 }) {
  b.look(body, () => b.lathe([x, y, z], [[0.085, 0], [0.085, 0.015], [0.03, 0.035], [0.022, 0.07], [0.055, 0.13], [0.06, 0.17], [0.02, 0.23], [0.012, 0.3]], { sides: 14, quiet: true }));
  b.solids.push({ lo: [x - 0.07, y, z - 0.07], hi: [x + 0.07, y + 0.2, z + 0.07], own: b.own, set: b.motion.set, round: true });
  b.look({ paint: PAINT.cloth, size: 0.3, tint: shade, glow, gloss: 0, shade: true }, () => b.lathe([x, y + 0.24, z], [[wide, 0], [wide * 0.62, tall]], { sides: 24, quiet: true }));
}
const rug = (b, x, z, w, d, tint = "#ffffff", yaw = 0) => b.look({ paint: PAINT.rug, tint, gloss: 0, fine: 0.3 }, () => b.at([x, 0.012, z], yaw, () => b.sheet([-w / 2, 0, d / 2], [w, 0, 0], [0, 0, -d], { uv: [0, 0, 1, 1], n: [0, 1, 0] })));
function chair(b, { seat = "#7d2f2a" } = {}) {
  b.look(MAHOGANY, () => {
    legs(b, [-0.19, 0.19], [-0.18], 0.44, 0.022);
    for (const x of [-0.19, 0.19]) b.pipe([[x * 1.05, 0, 0.25], [x, 0.44, 0.19], [x, 0.72, 0.21], [x * 0.96, 0.98, 0.27]], 0.02);
    b.box([-0.22, 0.42, -0.21], [0.22, 0.46, 0.21]);
    b.box([-0.19, 0.88, 0.235], [0.19, 0.99, 0.265]);
    for (const x of [-0.09, 0, 0.09]) b.rod([x, 0.46, 0.19], [x, 0.9, 0.245], 0.01);
  });
  b.look({ paint: PAINT.cloth, tint: seat, size: 0.5, gloss: 0.1 }, () => b.box([-0.2, 0.46, -0.2], [0.2, 0.5, 0.18]));
}

// ---------- The three rooms' furniture ----------
function study(b) {
  drapes(b, "#8c3b2d");
  rug(b, 0.05, 2.75, 2.5, 2.9);
  // Shelves down the right side and either side of the picture.
  const shelves = (x0, x1, deep = 0.34) => {
    const style = { ...MAHOGANY, tint: "#5a2f1b" };
    const high = 2.72;
    b.look(style, () => {
      b.box([x0, 0, 0], [x1, 0.1, deep]);
      b.box([x0 - 0.02, high, 0], [x1 + 0.02, high + 0.11, deep + 0.05]);
      const n = Math.max(1, Math.round((x1 - x0) / 0.95));
      for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; b.box([x - 0.022, 0.1, 0], [x + 0.022, high, deep]); }
      for (let j = 1; j < 8; j++) b.box([x0, 0.1 + j * 0.3275 - 0.014, 0.02], [x1, 0.1 + j * 0.3275 + 0.014, deep - 0.01], { quiet: j % 2 === 0 });
    });
    b.look({ paint: PAINT.books, tint: "#ffffff", gloss: 0.4, fine: 0.35 }, () => b.sheet([x0, 0.1, deep - 0.1], [x1 - x0, 0, 0], [0, 2.62, 0], { uv: [x0 / 1.31 + deep * 7, 0, x1 / 1.31 + deep * 7, 2], n: [0, 0, 1] }));
  };
  b.at([2, 0, 0], -Math.PI / 2, () => shelves(1.35, 4.95));
  b.at([0, 0, 5], Math.PI, () => { shelves(-1.62, -0.72, 0.3); shelves(0.72, 1.98, 0.3); });
  frame(b, [0, 1.85, 4.98], 0.86, 0.86, Math.PI);
  // The desk, with its back to the picture.
  b.at([0.05, 0, 3.35], 0, () => {
    b.look({ ...MAHOGANY, gloss: 0.9 }, () => {
      b.box([-0.82, 0.72, -0.4], [0.82, 0.77, 0.4]);
      for (const x of [-0.78, 0.36]) { b.box([x, 0.04, -0.34], [x + 0.42, 0.72, 0.34]); for (let i = 0; i < 3; i++) b.box([x + 0.02, 0.08 + i * 0.215, -0.355], [x + 0.4, 0.275 + i * 0.215, -0.34], { quiet: true }); }
      b.box([-0.36, 0.3, -0.33], [0.36, 0.72, -0.31]);
    });
    b.look(BRASS, () => { for (const x of [-0.57, 0.57]) for (let i = 0; i < 3; i++) b.ball([x, 0.18 + i * 0.215, -0.365], 0.014, { sides: 8, quiet: true }); });
    b.look({ paint: PAINT.cloth, tint: "#24442f", gloss: 0.25, size: 0.4 }, () => b.box([-0.5, 0.77, -0.28], [0.52, 0.775, 0.3], { quiet: true }));
    b.look({ paint: PAINT.score, tint: "#ffffff", gloss: 0 }, () => { b.at([0.1, 0.779, 0.02], 0.16, () => b.sheet([-0.12, 0, 0.16], [0.24, 0, 0], [0, 0, -0.32], { uv: [0, 0, 1, 1], n: [0, 1, 0] })); });
    b.look({ paint: PAINT.plain, tint: "#8a2e26", gloss: 0.4 }, () => b.at([0.58, 0.77, 0.08], 0.3, () => b.box([-0.1, 0, -0.14], [0.1, 0.045, 0.14])));
    b.look({ paint: PAINT.plain, tint: "#2f4a5c", gloss: 0.4 }, () => b.at([0.57, 0.815, 0.07], 0.05, () => b.box([-0.09, 0, -0.13], [0.09, 0.035, 0.13])));
    tableLamp(b, [-0.47, 0.77, -0.07], { body: BRASS, shade: "#4f9a5c", wide: 0.19, tall: 0.15, glow: 0.42 });
  });
  b.at([0.05, 0, 4.15], 0, () => chair(b, { seat: "#4d2a1c" }));
  // The globe's stand. The globe is a thing of its own, since it turns.
  b.at([-1.28, 0, 3.62], 0, () => {
    b.look(MAHOGANY, () => { b.lathe([0, 0, 0], [[0.05, 0.08], [0.035, 0.3], [0.05, 0.42], [0.02, 0.6]], { sides: 12 }); for (let i = 0; i < 3; i++) { const a = (i * Math.PI * 2) / 3; b.pipe([[0, 0.2, 0], [Math.cos(a) * 0.15, 0.13, Math.sin(a) * 0.15], [Math.cos(a) * 0.24, 0.02, Math.sin(a) * 0.24]], 0.018); } });
    b.look(BRASS, () => b.pipe(Array.from({ length: 17 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 16; return [Math.cos(a) * 0.3, 0.9 + Math.sin(a) * 0.3, 0]; }), 0.011));
  });
}

function kitchen(b) {
  drapes(b, "#e7d9b0", WHITE);
  // The range, under its hood, half way down the right side.
  b.at([2, 0, 3.05], -Math.PI / 2, () => {
    b.look(IRON, () => {
      b.box([-0.62, 0.06, 0], [0.62, 0.9, 0.62]);
      b.box([-0.66, 0.9, 0], [0.66, 0.945, 0.66]);
      for (const x of [-0.34, 0.1]) b.box([x - 0.2, 0.2, 0.62], [x + 0.2, 0.62, 0.645], { quiet: true });
      for (const [x, z] of [[-0.35, 0.34], [0.3, 0.34]]) b.lathe([x, 0.945, z], [[0.16, 0], [0.16, 0.012], [0, 0.012]], { sides: 20, quiet: true });
      b.box([0.4, 0.3, 0.62], [0.56, 0.5, 0.64], { quiet: true });
    });
    b.look({ paint: PAINT.plain, tint: "#ff7a2a", gloss: 0, glow: 0.14, metal: 3 }, () => { for (let i = 0; i < 4; i++) b.box([0.415 + i * 0.035, 0.32, 0.64], [0.435 + i * 0.035, 0.48, 0.643], { quiet: true }); });
    b.look(BRASS, () => { b.rod([-0.6, 0.8, 0.7], [0.6, 0.8, 0.7], 0.016); for (const x of [-0.55, 0.55]) b.rod([x, 0.8, 0.62], [x, 0.8, 0.7], 0.012); for (const x of [-0.34, 0.1]) b.rod([x - 0.1, 0.56, 0.665], [x + 0.1, 0.56, 0.665], 0.01); });
    b.look({ ...WHITE, tint: "#d8cfbb" }, () => {
      b.box([-0.72, 1.86, 0], [0.72, 1.98, 0.62]);
      b.slab([[-0.66, 0], [0.66, 0], [0.66, 0.54], [-0.66, 0.54]], 1.98, 2.1);
      b.box([-0.36, 2.1, 0], [0.36, HIGH, 0.34]);
    });
  });
  // Pans on a rail by the range.
  b.at([1.97, 0, 1.55], -Math.PI / 2, () => {
    b.look(BRASS, () => b.rod([-0.55, 1.95, 0.06], [0.62, 1.95, 0.06], 0.012));
    b.look(COPPER, () => { [[-0.42, 0.15], [-0.08, 0.13], [0.22, 0.11], [0.48, 0.09]].forEach(([x, r]) => { b.at([x, 1.66 - r, 0.07], 0, () => { const n = 22; b.own += 1; const ring = Array.from({ length: n }, (_, i) => [Math.cos((i / n) * Math.PI * 2) * r, Math.sin((i / n) * Math.PI * 2) * r]); const first = b.corners.length; for (const [px, py] of ring) b.corner([px, py, 0.05], [0, 0, 1], [px, py]); for (let i = 1; i < n - 1; i++) b.tris.push(first, first + i, first + i + 1); const side = b.corners.length; for (let i = 0; i <= n; i++) { const [px, py] = ring[i % n]; b.corner([px, py, 0.05], [px / r, py / r, 0], [i / n, 0]); b.corner([px, py, -0.03], [px / r, py / r, 0], [i / n, 0.1]); } for (let i = 0; i < n; i++) b.tris.push(side + i * 2, side + i * 2 + 1, side + i * 2 + 3, side + i * 2, side + i * 2 + 3, side + i * 2 + 2); b.box([-0.012, r, 0], [0.012, r + 0.27, 0.012], { quiet: true }); b.solid([-r * 0.8, -r * 0.8, -0.03], [r * 0.8, r * 0.8, 0.05], true); }); }); });
  });
  // A stone sink by the window.
  b.at([2, 0, 0.85], -Math.PI / 2, () => {
    b.look({ ...WHITE, tint: "#5b7f80", gloss: 0.4 }, () => b.box([-0.5, 0.05, 0], [0.5, 0.66, 0.5]));
    b.look({ paint: PAINT.plain, tint: "#f4efe2", gloss: 1 }, () => { b.box([-0.52, 0.66, 0.5], [0.52, 0.9, 0.56]); b.box([-0.52, 0.66, 0], [0.52, 0.9, 0.06]); b.box([-0.52, 0.66, 0.06], [-0.46, 0.9, 0.5]); b.box([0.46, 0.66, 0.06], [0.52, 0.9, 0.5]); b.box([-0.46, 0.66, 0.06], [0.46, 0.7, 0.5]); });
    b.look(BRASS, () => b.pipe([[0, 1.0, 0.02], [0, 1.16, 0.06], [0, 1.2, 0.16], [0, 1.16, 0.25], [0, 1.1, 0.26]], 0.016));
  });
  // The dresser on the back wall, and its plates.
  b.at([-0.1, 0, 5], Math.PI, () => {
    b.look({ ...WHITE, tint: "#6f9a93", gloss: 0.45 }, () => {
      b.box([-1.05, 0.06, 0], [1.05, 0.88, 0.46]);
      for (const x of [-0.69, 0, 0.69]) { b.box([x - 0.31, 0.12, 0.46], [x + 0.31, 0.62, 0.475], { quiet: true }); b.box([x - 0.31, 0.67, 0.46], [x + 0.31, 0.83, 0.475], { quiet: true }); }
      for (const x of [-1.05, 1.01]) b.box([x, 0.92, 0], [x + 0.04, 2.3, 0.26]);
      for (const y of [1.32, 1.74]) b.box([-1.01, y, 0], [1.01, y + 0.03, 0.24]);
      b.box([-1.1, 2.3, 0], [1.1, 2.4, 0.32]);
      b.box([-1.01, 0.92, 0], [1.01, 2.3, 0.02]);
    });
    b.look({ ...OAK, gloss: 0.6 }, () => b.box([-1.09, 0.88, 0], [1.09, 0.92, 0.5]));
    b.look(BRASS, () => { for (const x of [-0.69, 0, 0.69]) { b.ball([x, 0.75, 0.49], 0.018, { sides: 8, quiet: true }); b.ball([x + 0.24, 0.4, 0.49], 0.016, { sides: 8, quiet: true }); } });
    const plate = (x, y, r, tint) => b.look({ paint: PAINT.plain, tint, gloss: 1 }, () => { const n = 20; for (const [q, z, style] of [[1, 0.09, tint], [0.62, 0.094, "#f6f1e4"]]) { b.look({ paint: PAINT.plain, tint: style, gloss: 1 }, () => { const first = b.corners.length; b.corner([x, y + r, z], [0, 0.12, 0.99], [0, 0]); for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; b.corner([x + Math.cos(a) * r * q, y + r + Math.sin(a) * r * q, z - (0.03 * Math.sin(a)) * q], [Math.cos(a) * 0.15, 0.12 + Math.sin(a) * 0.15, 0.97], [0, 0]); } for (let i = 1; i <= n; i++) b.tris.push(first, first + i, first + i + 1); }); } });
    [-0.8, -0.48, -0.16, 0.16, 0.48, 0.8].forEach((x, i) => { plate(x, 1.77, 0.15, i % 2 ? "#2f5d86" : "#c9d8d6"); });
    [-0.78, -0.42, -0.02, 0.4, 0.78].forEach((x, i) => { if (i % 2) b.look({ paint: PAINT.plain, tint: "#3b6d8f", gloss: 1 }, () => b.lathe([x, 1.35, 0.12], [[0.05, 0], [0.085, 0.07], [0.08, 0.15], [0.05, 0.2], [0.06, 0.24]], { sides: 16 })); else plate(x, 1.35, 0.16, "#b8563c"); });
    b.look({ paint: PAINT.plain, tint: "#e6ddc8", gloss: 1 }, () => { b.lathe([-0.7, 0.92, 0.24], [[0.07, 0], [0.1, 0.06], [0.1, 0.16], [0.06, 0.2], [0.02, 0.23]], { sides: 16 }); for (const x of [0.5, 0.63, 0.76]) b.lathe([x, 0.92, 0.28], [[0.05, 0], [0.05, 0.16], [0.04, 0.18], [0, 0.185]], { sides: 14 }); });
  });
  // The table, under the light.
  b.at([0, 0, 3.0], 0, () => {
    b.look({ ...OAK, tint: "#c08c52", gloss: 0.55 }, () => { b.box([-0.85, 0.72, -0.46], [0.85, 0.77, 0.46]); b.box([-0.76, 0.62, -0.38], [0.76, 0.72, 0.38]); legs(b, [-0.74, 0.74], [-0.36, 0.36], 0.64, 0.035); });
    b.look({ paint: PAINT.plain, tint: "#3b6d8f", gloss: 1 }, () => b.lathe([0.12, 0.77, 0.02], [[0.06, 0], [0.13, 0.035], [0.18, 0.1], [0.17, 0.1], [0.11, 0.045], [0, 0.03]], { sides: 22 }));
    b.look({ paint: PAINT.plain, tint: "#f0c22e", gloss: 0.5 }, () => { for (const [x, y, z] of [[0.07, 0.85, 0], [0.17, 0.85, 0.05], [0.14, 0.86, -0.05], [0.12, 0.92, 0.01]]) b.ball([x, y, z], 0.045, { sides: 10, squash: 0.85, quiet: true }); });
    b.look({ ...WOOD, tint: "#d09a5a", gloss: 0.2 }, () => b.at([-0.42, 0.77, 0.06], 0.4, () => b.box([-0.2, 0, -0.13], [0.2, 0.02, 0.13])));
    b.look({ paint: PAINT.stone, tint: "#c07a34", gloss: 0.1, size: 0.5 }, () => b.at([-0.44, 0.79, 0.06], 0.4, () => b.ball([0, 0.05, 0], 0.12, { sides: 14, squash: 0.6 })));
  });
  b.at([-0.45, 0, 2.3], Math.PI + 0.2, () => chair(b, { seat: "#3f6f72" }));
  b.at([0.5, 0, 3.72], -0.1, () => chair(b, { seat: "#3f6f72" }));
  // The light.
  b.look(BRASS, () => { b.rod([0, 2.3, 3], [0, HIGH, 3], 0.01); b.lathe([0, 2.26, 3], [[0.06, 0], [0.05, 0.05], [0.015, 0.08]], { sides: 32, quiet: true }); });
  b.look({ paint: PAINT.plain, tint: "#ffe9c4", glow: 0.2, gloss: 0.6, shade: true }, () => b.ball([0, 2.12, 3], 0.15, { sides: 22, quiet: true }));
}

function music(b) {
  drapes(b, "#c9826c");
  rug(b, 0.2, 2.9, 2.9, 3.3, "#e9d9e0");
  // The piano: its curved side is toward the back of the room, and its lid is up.
  b.at([0.52, 0, 2.95], 0, () => {
    const body = [[-0.76, -0.72], [0.72, -0.72], [0.74, 0.36], [0.66, 0.66], [0.44, 0.78], [0.2, 0.7], [0.06, 0.5], [-0.12, 0.34], [-0.38, 0.28], [-0.6, 0.2], [-0.74, 0.02]].map(([x, z]) => [x, z]);
    const round = [];
    body.forEach((p, i) => { const q = body[(i + 1) % body.length]; round.push(p); if (i > 1 && i < body.length - 1) round.push([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]); });
    b.look(WALNUT, () => {
      b.slab(round, 0.66, 0.98, { smooth: false });
      for (const [x, z] of [[-0.64, -0.5], [0.6, -0.5], [0.4, 0.5]]) { b.lathe([x, 0, z], [[0.03, 0], [0.045, 0.06], [0.04, 0.3], [0.07, 0.56], [0.07, 0.66]], { sides: 12 }); }
      b.box([-0.05, 0.1, -0.5], [0.05, 0.66, -0.44]);
    });
    b.look({ paint: PAINT.plain, tint: "#b88a3a", gloss: 0.8, metal: 1 }, () => b.slab(round.map(([x, z]) => [x * 0.93, z * 0.93 + 0.01]), 0.981, 0.983, { quiet: true }));
    // The lid, hinged along the straight side.
    b.look(WALNUT, () => {
      const up = 0.78;
      const first = b.corners.length;
      const at = ([x, z], t) => { const r = 0.74 - x; return [0.74 - r * Math.cos(up) + t * Math.sin(up), 0.99 + r * Math.sin(up) + t * Math.cos(up), z]; };
      const n = [Math.sin(up), Math.cos(up), 0];
      for (const [t, s] of [[0, -1], [0.022, 1]]) { b.own += 1; const base = b.corners.length; for (const p of round) b.corner(at(p, t), [n[0] * s, n[1] * s, 0], [p[0], p[1]]); fan(b, round, base); }
      void first;
    });
    b.look({ ...WOOD, tint: "#5a3b26" }, () => b.rod([0.1, 0.98, 0.3], [0.02, 1.52, 0.3], 0.012));
    // Keys, toward the window.
    b.look(WALNUT, () => { b.box([-0.78, 0.66, -0.98], [0.74, 0.74, -0.72]); b.box([-0.78, 0.74, -0.98], [-0.72, 0.9, -0.72]); b.box([0.68, 0.74, -0.98], [0.74, 0.9, -0.72]); });
    b.look({ paint: PAINT.keys, tint: "#ffffff", gloss: 0.8 }, () => b.sheet([-0.72, 0.762, -0.97], [1.4, 0, 0], [0, 0, 0.2], { uv: [0, 0, 1.4, 1], n: [0, 1, 0] }));
    b.look({ paint: PAINT.score, tint: "#ffffff", gloss: 0 }, () => { b.sheet([0.02, 1.0, -0.6], [-0.24, 0, 0], [0, 0.27, 0.1], { uv: [0, 0, 1, 1], n: [0, 0.3, -0.95] }); b.sheet([0.27, 1.0, -0.6], [-0.24, 0, 0], [0, 0.27, 0.1], { uv: [0, 0, 1, 1], n: [0, 0.3, -0.95] }); });
    b.look(WALNUT, () => b.sheet([0.34, 0.985, -0.59], [-0.66, 0, 0], [0, 0.3, 0.11], { n: [0, 0.3, -0.95] }));
  });
  b.at([0.5, 0, 1.55], 0, () => { b.look(WALNUT, () => legs(b, [-0.3, 0.3], [-0.12, 0.12], 0.42, 0.024)); b.look({ paint: PAINT.cloth, tint: "#7a2230", size: 0.4, gloss: 0.15 }, () => b.box([-0.36, 0.42, -0.17], [0.36, 0.5, 0.17])); });
  // The standing lamp, in the corner.
  b.at([-1.3, 0, 4.25], 0, () => {
    b.look(BRASS, () => b.lathe([0, 0, 0], [[0.16, 0], [0.16, 0.02], [0.04, 0.05], [0.016, 0.1], [0.016, 0.8], [0.03, 0.84], [0.016, 0.88], [0.016, 1.55]], { sides: 14 }));
    b.look({ paint: PAINT.cloth, size: 0.3, tint: "#f0a088", glow: 0.34, gloss: 0, shade: true }, () => b.lathe([0, 1.5, 0], [[0.3, 0], [0.27, 0.05], [0.17, 0.3]], { sides: 28, quiet: true }));
    b.look({ paint: PAINT.cloth, size: 0.1, tint: "#c96a58", glow: 0.1, gloss: 0, shade: true }, () => b.lathe([0, 1.44, 0], [[0.3, 0], [0.3, 0.07]], { sides: 28, quiet: true }));
  });
  // The gramophone's table. What turns on it is a thing of its own.
  b.at([1.42, 0, 4.42], -2.5, () => {
    b.look(MAHOGANY, () => { b.lathe([0, 0, 0], [[0.2, 0], [0.2, 0.03], [0.04, 0.07], [0.03, 0.4], [0.06, 0.62], [0.33, 0.68], [0.33, 0.71], [0, 0.71]], { sides: 24 }); b.box([-0.2, 0.71, -0.19], [0.2, 0.88, 0.19]); });
    b.look(BRASS, () => {
      const turnings = Array.from({ length: 12 }, (_, i) => { const t = i / 11; return [-0.16 + 0.05 * Math.sin(t * 3), 0.9 + t * 0.34, 0.14 - 0.1 * t + 0.16 * t * t]; });
      b.pipe(turnings, 0.014, { to: 0.03, sides: 10 });
    });
    b.at([-0.155, 1.2, 0.2], 0, () => b.look({ paint: PAINT.plain, tint: "#d08f3a", gloss: 0.85, metal: 1 }, () => horn(b)));
  });
  // A cello, leaning by the curtain side.
  b.at([-1.55, 0, 2.95], 1.25, () => cello(b));
  // A music stand.
  b.at([-0.72, 0, 3.15], 0.5, () => {
    b.look(IRON, () => { b.rod([0, 0.05, 0], [0, 1.1, 0], 0.011); for (let i = 0; i < 3; i++) { const a = (i * Math.PI * 2) / 3; b.rod([0, 0.24, 0], [Math.cos(a) * 0.24, 0, Math.sin(a) * 0.24], 0.009); } b.sheet([0.24, 1.0, -0.06], [-0.48, 0, 0], [0, 0.32, 0.12], { n: [0, 0.35, -0.94] }); });
    b.look({ paint: PAINT.score, tint: "#ffffff", gloss: 0 }, () => { b.sheet([0.215, 1.03, -0.066], [-0.21, 0, 0], [0, 0.27, 0.1], { uv: [0, 0, 1, 1], n: [0, 0.35, -0.94] }); b.sheet([-0.005, 1.03, -0.066], [-0.21, 0, 0], [0, 0.27, 0.1], { uv: [0, 0, 1, 1], n: [0, 0.35, -0.94] }); });
  });
  frame(b, [0.1, 2.0, 4.98], 1.15, 0.72, Math.PI, { tint: "#ffd9b8" });
}

// A flat fan for an outline that isn't convex: ears cut from it, as in `slab`.
function fan(b, outline, base) {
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
function horn(b) {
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
function cello(b) {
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

// ---------- The landing ----------
function landing(b) {
  drapes(b, "#b9a46a");
  rug(b, 0.15, 2.75, 1.5, 3.3, "#d8dfe4");
  // An armchair in the sun.
  b.at([-1.2, 0, 1.3], 2.35, () => {
    b.look({ paint: PAINT.cloth, tint: "#8a4b2e", size: 0.5, gloss: 0.25 }, () => {
      b.box([-0.36, 0.14, -0.34], [0.36, 0.34, 0.34]);
      b.box([-0.28, 0.34, -0.36], [0.28, 0.46, 0.24]);
      for (const x of [-0.44, 0.3]) { b.box([x, 0.14, -0.34], [x + 0.14, 0.56, 0.36]); b.pipe([[x + 0.07, 0.57, -0.35], [x + 0.07, 0.57, 0.36]], 0.085, { sides: 12 }); }
      b.slab([[-0.4, 0.22], [0.4, 0.22], [0.42, 0.36], [0.3, 0.44], [-0.3, 0.44], [-0.42, 0.36]], 0.14, 0.98);
      b.pipe([[-0.36, 0.98, 0.33], [0.36, 0.98, 0.33]], 0.09, { sides: 12 });
    });
    b.look(MAHOGANY, () => legs(b, [-0.33, 0.33], [-0.28, 0.3], 0.14, 0.03));
  });
  // The lamp and a telephone, on a table between the window and the door.
  b.at([1.45, 0, 0.72], 0, () => {
    b.look({ ...MAHOGANY, gloss: 0.9 }, () => { b.lathe([0, 0, 0], [[0.05, 0.1], [0.035, 0.35], [0.06, 0.6], [0.05, 0.66]], { sides: 14 }); b.lathe([0, 0.66, 0], [[0.36, 0], [0.38, 0.02], [0.36, 0.045], [0, 0.045]], { sides: 30 }); for (let i = 0; i < 3; i++) { const a = (i * Math.PI * 2) / 3 + 0.5; b.pipe([[0, 0.2, 0], [Math.cos(a) * 0.17, 0.12, Math.sin(a) * 0.17], [Math.cos(a) * 0.28, 0.015, Math.sin(a) * 0.28]], 0.02); } });
    tableLamp(b, [0, 0.705, 0], { body: { paint: PAINT.plain, tint: "#2f5b66", gloss: 1 }, shade: "#f3dca6", wide: 0.18, tall: 0.2 });
    b.at([-0.2, 0.705, 0.16], 0.7, () => { b.look(EBONY, () => { b.box([-0.07, 0, -0.06], [0.07, 0.04, 0.07]); b.lathe([0, 0.03, 0], [[0.055, 0], [0.035, 0.07]], { sides: 12 }); b.pipe([[-0.1, 0.12, 0], [-0.06, 0.135, 0], [0.06, 0.135, 0], [0.1, 0.12, 0]], 0.014); for (const x of [-0.1, 0.1]) b.ball([x, 0.11, 0], 0.028, { sides: 10, quiet: true }); }); });
  });
  // Where the current comes in: what you were sent to look at.
  b.at([1.99, 0, 3.55], -Math.PI / 2, () => {
    b.look({ ...WOOD, tint: "#7b5330", gloss: 0.35 }, () => b.box([-0.24, 1.35, 0], [0.24, 2.0, 0.06]));
    b.look(IRON, () => { b.box([-0.18, 1.42, 0.06], [0.18, 1.66, 0.16]); b.rod([0, 2.0, 0.03], [0, HIGH - 0.1, 0.03], 0.016, { quiet: false }); b.rod([0.1, 0.16, 0.03], [0.1, 1.35, 0.03], 0.012); });
    b.look({ paint: PAINT.plain, tint: "#ece4d2", gloss: 0.9 }, () => { for (const x of [-0.14, -0.05, 0.04, 0.13]) b.box([x - 0.03, 1.72, 0.06], [x + 0.03, 1.93, 0.1]); });
    b.look({ ...BRASS }, () => { for (const x of [-0.14, -0.05, 0.04, 0.13]) { b.box([x - 0.02, 1.9, 0.1], [x + 0.02, 1.92, 0.108], { quiet: true }); b.box([x - 0.02, 1.73, 0.1], [x + 0.02, 1.75, 0.108], { quiet: true }); } b.ball([0, 1.54, 0.17], 0.02, { sides: 8, quiet: true }); });
  });
  // The tall clock, without its hands or what swings.
  b.at([-1.98, 0, 3.15], Math.PI / 2, () => {
    b.look({ ...MAHOGANY, tint: "#6a341c" }, () => {
      b.box([-0.27, 0, 0], [0.27, 0.42, 0.28]);
      b.box([-0.2, 0.42, 0.02], [-0.13, 1.6, 0.24]); b.box([0.13, 0.42, 0.02], [0.2, 1.6, 0.24]); b.box([-0.13, 0.42, 0.02], [0.13, 1.6, 0.05]); b.box([-0.13, 1.5, 0.05], [0.13, 1.6, 0.24]); b.box([-0.13, 0.42, 0.05], [0.13, 0.5, 0.24]);
      b.box([-0.26, 1.6, 0], [0.26, 2.16, 0.27]);
      b.box([-0.3, 2.16, 0], [0.3, 2.22, 0.31]);
      b.slab([[-0.26, 0], [0.26, 0], [0.26, 0.26], [-0.26, 0.26]], 2.22, 2.28);
    });
    b.look(BRASS, () => { for (const x of [-0.24, 0, 0.24]) b.lathe([x, x ? 2.22 : 2.28, 0.22], [[0.02, 0], [0.03, 0.04], [0.008, 0.07], [0.014, 0.1], [0, 0.13]], { sides: 10, quiet: true }); });
    b.look({ paint: PAINT.clock, tint: "#ffffff", gloss: 0.5 }, () => b.sheet([-0.2, 1.68, 0.272], [0.4, 0, 0], [0, 0.4, 0], { uv: [0, 0, 1, 1] }));
  });
  // A coat on a stand, a bag of tools, and a coil of cable.
  b.at([-1.5, 0, 4.45], 0.4, () => {
    b.look({ ...WOOD, tint: "#5b3118", gloss: 0.6 }, () => { b.lathe([0, 0, 0], [[0.04, 0.05], [0.024, 0.3], [0.022, 1.7], [0.035, 1.76], [0.01, 1.84]], { sides: 12 }); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; b.pipe([[0, 0.12, 0], [Math.cos(a) * 0.2, 0.05, Math.sin(a) * 0.2], [Math.cos(a) * 0.26, 0.01, Math.sin(a) * 0.26]], 0.015); b.pipe([[0, 1.66, 0], [Math.cos(a) * 0.12, 1.7, Math.sin(a) * 0.12], [Math.cos(a) * 0.15, 1.78, Math.sin(a) * 0.15]], 0.012); } });
    b.look({ paint: PAINT.cloth, tint: "#3d4a5a", size: 0.4, gloss: 0 }, () => b.at([0, 0, -0.14], 0, () => b.lathe([0, 0.66, 0], [[0.2, 0], [0.17, 0.35], [0.15, 0.75], [0.1, 0.98], [0.03, 1.03]], { sides: 14 })));
    b.look({ paint: PAINT.cloth, tint: "#4b4034", size: 0.3, gloss: 0 }, () => b.lathe([0, 1.76, 0.15], [[0.16, 0], [0.15, 0.012], [0.095, 0.02], [0.085, 0.1], [0, 0.11]], { sides: 18, quiet: true }));
  });
  b.at([0.25, 0, 4.2], -0.5, () => {
    b.look({ paint: PAINT.cloth, tint: "#7b4a26", size: 0.3, gloss: 0.45 }, () => b.slab([[-0.26, -0.13], [0.26, -0.13], [0.26, 0.13], [-0.26, 0.13]], 0, 0.24));
    b.look(BRASS, () => b.box([-0.27, 0.235, -0.02], [0.27, 0.262, 0.02]));
    b.look({ paint: PAINT.cloth, tint: "#4d2b15", gloss: 0.4 }, () => b.pipe([[-0.12, 0.25, 0], [-0.09, 0.35, 0], [0.09, 0.35, 0], [0.12, 0.25, 0]], 0.014));
  });
  b.look({ paint: PAINT.plain, tint: "#2a2521", gloss: 0.5 }, () => { for (let k = 0; k < 4; k++) b.pipe(Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * Math.PI * 2; const r = 0.15 + (k % 2) * 0.022; return [0.82 + Math.cos(a) * r, 0.018 + k * 0.024, 4.3 + Math.sin(a) * r]; }), 0.012, { sides: 6 }); });
  frame(b, [-0.1, 1.85, 4.98], 1.1, 0.8, Math.PI, { edge: { ...MAHOGANY } });
  // A radiator under the picture.
  b.look({ ...WHITE, tint: "#d9d0bd", gloss: 0.5 }, () => { for (let i = 0; i < 10; i++) b.pipe([[-0.75 + i * 0.14, 0.1, 4.88], [-0.75 + i * 0.14, 0.72, 4.88]], 0.05, { sides: 8 }); b.solid([-0.82, 0.08, 4.82], [0.6, 0.74, 4.95]); });
}

// ---------- The walls ----------
const LANDING_WALL = [[0, 0.17, { ...WHITE, tint: "#5d3a24", gloss: 0.5 }], [0.17, 0.9, { ...WOOD, tint: "#8a5632", gloss: 0.45 }], [0.9, 0.97, { ...WHITE, tint: "#5d3a24", gloss: 0.5 }], [0.97, HIGH, { paint: PAINT.stripe, size: 1.1, gloss: 0.2, tint: "#a9bdb6" }]];
const CEILING = { paint: PAINT.plain, size: 2.5, tint: "#efe8d8", gloss: 0, fine: 0.35 };
const FINE = 0.34;

function cornice(b, mid) {
  b.look({ ...WHITE, tint: "#f1eadb" }, () => {
    for (const [w, h] of [[0.16, 0.05], [0.1, 0.1], [0.045, 0.16]]) {
      b.box([mid - 2, HIGH - h, 0], [mid + 2, HIGH, w], { quiet: true });
      b.box([mid - 2, HIGH - h, DEEP - w], [mid + 2, HIGH, DEEP], { quiet: true });
      b.box([mid - 2, HIGH - h, 0], [mid - 2 + w, HIGH, DEEP], { quiet: true });
      b.box([mid + 2 - w, HIGH - h, 0], [mid + 2, HIGH, DEEP], { quiet: true });
    }
  });
}
// The wall round a window, in the thickness of the wall, and its sill.
function reveal(b, mid) {
  const { half, low, high } = PANE;
  b.look({ ...WHITE, gloss: 0.4, fine: 0.3 }, () => {
    b.sheet([mid - half, low, 0], [0, 0, -0.48], [0, high - low, 0], { n: [1, 0, 0] });
    b.sheet([mid + half, low, 0], [0, 0, -0.48], [0, high - low, 0], { n: [-1, 0, 0] });
    b.sheet([mid - half, high, 0], [half * 2, 0, 0], [0, 0, -0.48], { n: [0, -1, 0] });
    b.sheet([mid - half, low, 0], [half * 2, 0, 0], [0, 0, -0.48], { n: [0, 1, 0] });
    // The frame on the room's side.
    for (const s of [-1, 1]) b.box([mid + s * (half + 0.06) - 0.06, low - 0.05, 0], [mid + s * (half + 0.06) + 0.06, high + 0.12, 0.035], { quiet: true });
    b.box([mid - half - 0.12, high, 0], [mid + half + 0.12, high + 0.12, 0.035], { quiet: true });
    b.box([mid - half - 0.14, low - 0.05, 0], [mid + half + 0.14, low, 0.1], { quiet: true });
  });
}

// Everything that doesn't change with the dial, and then everything that does.
export function makeRooms() {
  const b = new Builder();
  b.style = { ...b.style, fine: FINE };

  // The landing's own walls, floor and ceiling.
  const [mid] = MIDS;
  const [x0, x1] = [mid - 2, mid + 2];
  b.look({ paint: PAINT.boards, size: 0.85, gloss: 0.6, tint: "#d8b48c", fine: FINE }, () => b.sheet([x0, 0, DEEP], [WIDE, 0, 0], [0, 0, -DEEP], { n: [0, 1, 0] }));
  for (const m of MIDS) {
    b.look(CEILING, () => b.sheet([m - 2, HIGH, 0], [WIDE, 0, 0], [0, 0, DEEP], { n: [0, -1, 0] }));
    cornice(b, m);
    reveal(b, m);
  }
  const { half, low, high } = PANE;
  bands(b, LANDING_WALL, (y0, y1) => {
    b.sheet([x1, y0, DEEP], [-WIDE, 0, 0], [0, y1 - y0, 0], { n: [0, 0, -1], fine: FINE });
    b.sheet([x0, y0, DEEP], [0, 0, -DEEP], [0, y1 - y0, 0], { n: [1, 0, 0], fine: FINE });
    for (const [a, c] of [[0, DOOR.near], [DOOR.far, DEEP]]) b.sheet([x1, y0, a], [0, 0, c - a], [0, y1 - y0, 0], { n: [-1, 0, 0], fine: FINE });
    if (y1 > DOOR.high) b.sheet([x1, DOOR.high, DOOR.near], [0, 0, DOOR.far - DOOR.near], [0, y1 - DOOR.high, 0], { n: [-1, 0, 0], fine: FINE });
    for (const [a, c] of [[x0, mid - half], [mid + half, x1]]) b.sheet([a, y0, 0], [c - a, 0, 0], [0, y1 - y0, 0], { n: [0, 0, 1], fine: FINE });
    for (const [a, c] of [[Math.max(y0, high), y1], [y0, Math.min(y1, low)]]) if (c > a) b.sheet([mid - half, a, 0], [half * 2, 0, 0], [0, c - a, 0], { n: [0, 0, 1], fine: FINE });
  });
  b.at([mid, 0, 0], 0, () => landing(b));

  // The doorway.
  b.look({ ...WHITE, tint: "#e6ddca", gloss: 0.45 }, () => {
    const [n, f, h] = [DOOR.near, DOOR.far, DOOR.high];
    b.sheet([-2.31, 0, n], [0.32, 0, 0], [0, h, 0], { n: [0, 0, 1] });
    b.sheet([-2.31, 0, f], [0.32, 0, 0], [0, h, 0], { n: [0, 0, -1] });
    b.sheet([-2.31, h, n], [0.32, 0, 0], [0, 0, f - n], { n: [0, -1, 0] });
    for (const [a, c] of [[-2.335, -2.3], [-2.0, -1.965]]) { b.box([a, 0, n - 0.13], [c, h + 0.13, n]); b.box([a, 0, f], [c, h + 0.13, f + 0.13]); b.box([a, h, n], [c, h + 0.13, f]); b.box([a - 0.01, h + 0.13, n - 0.16], [c + 0.01, h + 0.18, f + 0.16]); }
  });
  b.look({ ...OAK, tint: "#6d4526" }, () => b.box([-2.31, -0.01, DOOR.near], [-1.99, 0.008, DOOR.far]));
  b.look(WHITE, () => b.sheet([-2, DOOR.high, DOOR.far + 0.15], [0, 0, DOOR.near - DOOR.far - 0.3], [0, HIGH - DOOR.high, 0], { n: [1, 0, 0] }));
  // Beside the door's frame, where it doesn't quite meet the first slat.
  b.look(WHITE, () => { for (const z of [DOOR.near, DOOR.far + 0.15]) b.sheet([-2, 0, z], [0, 0, -0.15], [0, DOOR.high, 0], { n: [1, 0, 0] }); });
  b.look(WHITE, () => { b.sheet([-1, 0, 0.001], [2, 0, 0], [0, low, 0], { n: [0, 0, 1] }); b.sheet([-1, high, 0.001], [2, 0, 0], [0, HIGH - high, 0], { n: [0, 0, 1] }); for (const s of [-1, 1]) b.sheet([s * 0.88 - 0.12, low, 0.001], [0.24, 0, 0], [0, high - low, 0], { n: [0, 0, 1] }); });
  // What's behind the slats, which is only seen while they turn.
  b.look({ paint: PAINT.wood, size: 1, tint: "#3a2c22", gloss: 0, fine: 9 }, () => {
    b.sheet([-2.2, -0.26, 5.3], [4.5, 0, 0], [0, 0, -5.5], { n: [0, 1, 0] });
    b.sheet([2.3, -0.3, 5.26], [-4.6, 0, 0], [0, 3.5, 0], { n: [0, 0, -1] });
    b.sheet([2.26, -0.3, -0.2], [0, 0, 5.5], [0, 3.5, 0], { n: [-1, 0, 0] });
    b.sheet([-2.285, -0.3, 1.8], [0, 0, -2.0], [0, 3.5, 0], { n: [1, 0, 0] });
    b.sheet([-2.285, -0.3, 5.3], [0, 0, -2.35], [0, 3.5, 0], { n: [1, 0, 0] });
    for (const x of [-2.2, 0.9]) b.sheet([x, -0.3, -0.2], [1.3, 0, 0], [0, 3.5, 0], { n: [0, 0, 1] });
  });

  // The slats: a strip at a time, each with a face for every room.
  const slat = (pivot, axis, late, face) => {
    SETS.forEach((set, k) => b.moving({ kind: PRISM, set: k, axis, pivot, delay: late, back: k }, () => face(set)));
  };
  const count = (wide) => Math.round(wide / SLAT);
  for (let i = 0; i < count(WIDE); i++) {
    const x = -2 + i * SLAT;
    slat([x + SLAT / 2, -INSET, 2.5], 2, lateAt([x, 2.5]), ({ floor }) => b.look({ ...floor, fine: FINE }, () => b.sheet([x - LAP, 0, DEEP], [SLAT + 2 * LAP, 0, 0], [0, 0, -DEEP], { n: [0, 1, 0] })));
    slat([x + SLAT / 2, 1.5, DEEP + INSET], 1, lateAt([x, DEEP]), ({ wall }) => bands(b, wall, (y0, y1) => b.sheet([x + SLAT + LAP, y0, DEEP], [-SLAT - 2 * LAP, 0, 0], [0, y1 - y0, 0], { n: [0, 0, -1], fine: FINE })));
    if (x < -0.99 || x >= 0.99) slat([x + SLAT / 2, 1.5, -INSET], 1, lateAt([x, 0]), ({ wall }) => bands(b, wall, (y0, y1) => b.sheet([x - LAP, y0, 0], [SLAT + 2 * LAP, 0, 0], [0, y1 - y0, 0], { n: [0, 0, 1], fine: FINE })));
  }
  for (let i = 0; i < count(DEEP); i++) {
    const z = i * SLAT;
    slat([2 + INSET, 1.5, z + SLAT / 2], 1, lateAt([2, z]), ({ wall }) => bands(b, wall, (y0, y1) => b.sheet([2, y0, z - LAP], [0, 0, SLAT + 2 * LAP], [0, y1 - y0, 0], { n: [-1, 0, 0], fine: FINE })));
    if (z + SLAT <= DOOR.near - 0.14 || z >= DOOR.far + 0.14) slat([-2 - INSET, 1.5, z + SLAT / 2], 1, lateAt([-2, z]), ({ wall }) => bands(b, wall, (y0, y1) => b.sheet([-2, y0, z + SLAT + LAP], [0, 0, -SLAT - 2 * LAP], [0, y1 - y0, 0], { n: [1, 0, 0], fine: FINE })));
  }

  // The furniture, which comes up through the floor one thing at a time.
  [study, kitchen, music].forEach((furnish, k) => {
    const from = b.corners.length;
    b.moving({ kind: TRAP, set: k, pivot: [0, -2.9, 0] }, () => furnish(b));
    // What's nearer the door goes first. Anything that's hung comes from above.
    const parts = new Map();
    for (const c of b.corners.slice(from)) { const at = parts.get(c.own) ?? { lo: 9, x: 0, z: 0, n: 0 }; at.lo = Math.min(at.lo, c.p[1]); at.x += c.p[0]; at.z += c.p[2]; at.n += 1; parts.set(c.own, at); }
    for (const c of b.corners.slice(from)) {
      const at = parts.get(c.own);
      c.delay = lateAt([at.x / at.n, at.z / at.n]);
      if (c.metal === 2 || c.p[1] > 1.45 && at.lo > 1.45) c.pivot = [c.pivot[0], 3.1, HIGH];
    }
  });

  // Walls for the light to be kept off by, whatever the dial says.
  const walls = [];
  const slab = (lo, hi) => walls.push({ lo, hi });
  slab([-7, -0.3, -0.5], [2.4, -0.02, 5.3]);
  slab([-7, HIGH + 0.02, -0.5], [2.4, HIGH + 0.3, 5.3]);
  slab([-7, 0, DEEP + 0.03], [2.4, HIGH, 5.3]);
  slab([-6.6, 0, -0.5], [-6.33, HIGH, 5.3]);
  slab([2.03, 0, -0.5], [2.4, HIGH, 5.3]);
  for (const [a, c] of [[0, DOOR.near], [DOOR.far, DEEP]]) slab([-2.27, 0, a], [-2.03, HIGH, c]);
  slab([-2.27, DOOR.high, DOOR.near], [-2.03, HIGH, DOOR.far]);
  for (const m of MIDS) {
    slab([m - 2.3, 0, -0.5], [m - half - 0.02, HIGH, -0.03]);
    slab([m + half + 0.02, 0, -0.5], [m + 2.3, HIGH, -0.03]);
    slab([m - half, -0.1, -0.5], [m + half, low - 0.02, -0.03]);
    slab([m - half, high + 0.02, -0.5], [m + half, HIGH, -0.03]);
  }
  b.shade(walls);
  b.settle();

  // The same walls as something solid, which only the shadows see.
  const hull = new Builder();
  for (const { lo, hi } of walls) hull.box(lo, hi, { quiet: true });
  return { rooms: split(b), hull: hull.pack() };
}
// How late a place in the second room is to turn, from 0 at the door to 1.
export const lateAt = ([x, z]) => Math.min(1, Math.hypot(x + 2, z - 2.4) / 6.3);
export const DIAL = { y: 0.5, r: 0.17 }; // in the middle of the door, under its glass

// Lampshades are kept apart, so that a lamp doesn't stand in its own shadow.
function split(b) {
  const shades = [];
  const solid = [];
  for (let i = 0; i < b.tris.length; i += 3) (b.corners[b.tris[i]].shade ? shades : solid).push(b.tris[i], b.tris[i + 1], b.tris[i + 2]);
  b.tris = [...solid, ...shades];
  return { ...b.pack(), casts: solid.length };
}

// ---------- Things that move by themselves ----------
// Each is made round its own middle, so that whatever draws it says where it is.
export function makeParts() {
  const parts = {};
  const part = (name, make, glass = null) => {
    const b = new Builder();
    make(b);
    b.shade([], { reach: 0.3 });
    parts[name] = { solid: b.pack() };
    if (glass) { const g = new Builder(); glass(g); parts[name].glass = g.pack(); }
  };
  // Half a window, hinged at x = 0. The other half is the same, the other way round.
  const [w, h] = [PANE.half, PANE.high - PANE.low];
  for (const [name, s] of [["leafA", 1], ["leafB", -1]]) {
    part(name, (b) => b.look({ ...WHITE, tint: "#efe8d9", gloss: 0.4 }, () => {
      const t = 0.045;
      const bar = (a, c, d, e, z = 0.022) => b.box([Math.min(a * s, c * s), d, -z], [Math.max(a * s, c * s), e, z]);
      bar(0, t, 0, h); bar(w - t * 0.7, w, 0, h); bar(0, w, 0, t * 1.5); bar(0, w, h - t, h);
      bar(w / 2 - 0.011, w / 2 + 0.011, 0, h, 0.014);
      for (let i = 1; i < 4; i++) bar(0, w, (h * i) / 4 - 0.012, (h * i) / 4 + 0.012, 0.014);
    }), (g) => g.sheet([0, 0, 0], [w * s, 0, 0], [0, h, 0], { n: [0, 0, 1] }));
  }
  // The door, hinged at z = 0 and as wide as its doorway toward -z. Glass above, panels below.
  const wide = DOOR.far - DOOR.near - 0.01;
  const tall = DOOR.high - 0.012;
  part("door", (b) => {
    b.look({ ...WHITE, tint: "#3d5f5c", gloss: 0.6 }, () => {
      const t = 0.1;
      const bar = (a, c, d, e, x = 0.022) => b.box([-x, d, -c], [x, e, -a]);
      bar(0, t, 0, tall); bar(wide - t, wide, 0, tall); bar(t, wide - t, 0, 0.2); bar(t, wide - t, 0.72, 0.84); bar(t, wide - t, tall - t, tall);
      bar(t, wide - t, 0.2, 0.72, 0.012);
      bar(wide / 2 - 0.011, wide / 2 + 0.011, 0.84, tall - t, 0.014);
      for (let i = 1; i < 3; i++) { const y = 0.84 + ((tall - t - 0.84) * i) / 3; bar(t, wide - t, y - 0.011, y + 0.011, 0.014); }
    });
    b.at([-0.012, DIAL.y, -wide / 2], -Math.PI / 2, () => {
      const r = DIAL.r;
      b.look({ ...MAHOGANY, tint: "#4a2716" }, () => b.box([-r - 0.03, -r - 0.03, 0], [r + 0.03, r + 0.03, 0.012]));
      b.look({ paint: PAINT.dial, tint: "#ffffff", gloss: 0.6, metal: 1 }, () => b.sheet([-r, -r, 0.0135], [r * 2, 0, 0], [0, r * 2, 0], { uv: [0, 0, 1, 1], n: [0, 0, 1] }));
    });
    b.look(BRASS, () => { for (const s of [-1, 1]) { b.at([s * 0.022, 0.98, -wide + 0.055], (s * Math.PI) / 2, () => { b.box([-0.028, -0.1, 0], [0.028, 0.1, 0.006]); b.rod([0, 0.02, 0], [0, 0.02, 0.05], 0.009); b.ball([0, 0.02, 0.062], 0.029, { sides: 14, quiet: true }); }); } });
  }, (g) => g.sheet([0, 0.84, -0.1], [0, 0, -(wide - 0.2)], [0, tall - 0.94, 0], { n: [-1, 0, 0] }));
  // The dial's pointer, on a knob that faces +z.
  part("pointer", (b) => { b.look({ ...EBONY, tint: "#1c1512" }, () => { b.at([0, 0, 0], 0, () => disc(b, 0.05, 0, 0.022)); }); b.look({ ...BRASS }, () => { b.box([-0.009, 0, 0.012], [0.009, 0.1, 0.02]); b.at([0, 0, 0.02], 0, () => disc(b, 0.02, 0, 0.012)); }); });
  const hand = (long, thick) => (b) => b.look({ ...EBONY, gloss: 0.3 }, () => b.box([-thick, -0.02, 0], [thick, long, 0.003]));
  part("hour", hand(0.1, 0.006));
  part("minute", hand(0.15, 0.004));
  part("pendulum", (b) => b.look(BRASS, () => { b.box([-0.004, -0.86, -0.003], [0.004, 0, 0.003]); b.at([0, -0.88, -0.01], 0, () => disc(b, 0.075, 0, 0.02)); }));
  part("globe", (b) => b.look({ paint: PAINT.globe, tint: "#ffffff", gloss: 0.8, size: 0.9 }, () => b.ball([0, 0, 0], 0.27, { sides: 30, quiet: true })));
  part("record", (b) => { b.look({ ...EBONY, gloss: 0.9 }, () => b.lathe([0, 0, 0], [[0.15, 0], [0.15, 0.006], [0.055, 0.006]], { sides: 30, quiet: true })); b.look({ paint: PAINT.dial, tint: "#c0563c", size: 0.12 }, () => b.sheet([-0.04, 0.007, 0.04], [0.08, 0, 0], [0, 0, -0.08], { uv: [0, 0, 1, 1], n: [0, 1, 0] })); });
  part("kettle", (b) => {
    b.look(COPPER, () => { b.lathe([0, 0, 0], [[0.1, 0], [0.13, 0.02], [0.135, 0.07], [0.11, 0.13], [0.06, 0.16], [0.05, 0.165], [0.02, 0.18], [0.02, 0.2], [0, 0.205]], { sides: 22, quiet: true }); b.pipe([[-0.11, 0.06, 0], [-0.17, 0.1, 0], [-0.2, 0.17, 0]], 0.022, { to: 0.013 }); });
    b.look(EBONY, () => b.pipe([[-0.09, 0.13, 0], [-0.07, 0.24, 0], [0.07, 0.24, 0], [0.09, 0.13, 0]], 0.01));
  });
  return parts;
}
// A coin standing up, from z0 to z1.
function disc(b, r, z0, z1) {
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
