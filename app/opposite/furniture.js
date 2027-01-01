// The furniture, a room at a time. Each goes in a room 4 wide, 3.1 high and 5 deep, with the
// middle of its window at x = 0, z = 0. Any room may be given a door in either side wall, at z
// from 1.9 to 2.85, or in the back one, at x from -1.85 to -0.9, so those stay clear, and so
// does the way between them: along the window, and down the left side.
import { PAINT } from "./paint.js";
import { BRASS, COPPER, EBONY, HIGH, IRON, MAHOGANY, OAK, WALNUT, WHITE, WOOD, cello, chair, disc, drapes, fan, frame, horn, legs, rug, tableLamp } from "./pieces.js";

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
  b.at([2, 0, 0], -Math.PI / 2, () => { shelves(0.35, 1.72); shelves(3.05, 4.95); });
  b.at([0, 0, 5], Math.PI, () => { shelves(-1.64, -0.72, 0.3); });
  frame(b, [0.05, 1.85, 4.98], 0.86, 0.86, Math.PI);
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
  b.at([1.32, 0, 3.55], 0, () => {
    b.look(MAHOGANY, () => { b.lathe([0, 0, 0], [[0.05, 0.08], [0.035, 0.3], [0.05, 0.42], [0.02, 0.6]], { sides: 12 }); for (let i = 0; i < 3; i++) { const a = (i * Math.PI * 2) / 3; b.pipe([[0, 0.2, 0], [Math.cos(a) * 0.15, 0.13, Math.sin(a) * 0.15], [Math.cos(a) * 0.24, 0.02, Math.sin(a) * 0.24]], 0.018); } });
    b.look(BRASS, () => b.pipe(Array.from({ length: 17 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 16; return [Math.cos(a) * 0.3, 0.9 + Math.sin(a) * 0.3, 0]; }), 0.011));
  });
}

function kitchen(b) {
  hatch(b);
  drapes(b, "#e7d9b0", WHITE);
  // The range, under its hood, half way down the right side.
  b.at([2, 0, 3.78], -Math.PI / 2, () => {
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
  b.at([1.97, 0, 0.85], -Math.PI / 2, () => {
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
  b.at([0.38, 0, 5], Math.PI, () => {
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
  b.at([-0.45, 0, 4.5], 0, () => {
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
  b.at([1.62, 0, 0.55], -2.4, () => cello(b));
  // A music stand.
  b.at([-0.72, 0, 3.15], 0.5, () => {
    b.look(IRON, () => { b.rod([0, 0.05, 0], [0, 1.1, 0], 0.011); for (let i = 0; i < 3; i++) { const a = (i * Math.PI * 2) / 3; b.rod([0, 0.24, 0], [Math.cos(a) * 0.24, 0, Math.sin(a) * 0.24], 0.009); } b.sheet([0.24, 1.0, -0.06], [-0.48, 0, 0], [0, 0.32, 0.12], { n: [0, 0.35, -0.94] }); });
    b.look({ paint: PAINT.score, tint: "#ffffff", gloss: 0 }, () => { b.sheet([0.215, 1.03, -0.066], [-0.21, 0, 0], [0, 0.27, 0.1], { uv: [0, 0, 1, 1], n: [0, 0.35, -0.94] }); b.sheet([-0.005, 1.03, -0.066], [-0.21, 0, 0], [0, 0.27, 0.1], { uv: [0, 0, 1, 1], n: [0, 0.35, -0.94] }); });
  });
  frame(b, [0.5, 2.0, 4.98], 1.15, 0.72, Math.PI, { tint: "#ffd9b8" });
}

// ---------- The landing ----------
function landing(b) {
  hatch(b);
  drapes(b, "#b9a46a");
  rug(b, 0.15, 2.75, 1.5, 3.3, "#d8dfe4");
  // An armchair, with a lamp by it.
  b.at([0.62, 0, 3.3], 0.35, () => armchair(b));
    b.at([-0.28, 0, 4.1], 0, () => {
    b.look({ ...MAHOGANY, gloss: 0.9 }, () => { b.lathe([0, 0, 0], [[0.05, 0.1], [0.035, 0.35], [0.06, 0.6], [0.05, 0.66]], { sides: 14 }); b.lathe([0, 0.66, 0], [[0.36, 0], [0.38, 0.02], [0.36, 0.045], [0, 0.045]], { sides: 30 }); for (let i = 0; i < 3; i++) { const a = (i * Math.PI * 2) / 3 + 0.5; b.pipe([[0, 0.2, 0], [Math.cos(a) * 0.17, 0.12, Math.sin(a) * 0.17], [Math.cos(a) * 0.28, 0.015, Math.sin(a) * 0.28]], 0.02); } });
    tableLamp(b, [0, 0.705, 0], { body: { paint: PAINT.plain, tint: "#2f5b66", gloss: 1 }, shade: "#f3dca6", wide: 0.18, tall: 0.2 });
  });
  // The tall clock, without its hands or what swings.
  b.at([-1.98, 0, 3.5], Math.PI / 2, () => {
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
  frame(b, [0.55, 1.85, 4.98], 1.1, 0.8, Math.PI, { edge: { ...MAHOGANY } });
  // A radiator under the picture.
  b.look({ ...WHITE, tint: "#d9d0bd", gloss: 0.5 }, () => { for (let i = 0; i < 10; i++) b.pipe([[0.45 + i * 0.14, 0.1, 4.88], [0.45 + i * 0.14, 0.72, 4.88]], 0.05, { sides: 8 }); b.solid([0.38, 0.08, 4.82], [1.8, 0.74, 4.95]); });
}

// ---------- Pieces that more than one room has ----------
function armchair(b, tint = "#8a4b2e") {
    b.look({ paint: PAINT.cloth, tint, size: 0.5, gloss: 0.25 }, () => {
      b.box([-0.36, 0.14, -0.34], [0.36, 0.34, 0.34]);
      b.box([-0.28, 0.34, -0.36], [0.28, 0.46, 0.24]);
      for (const x of [-0.44, 0.3]) { b.box([x, 0.14, -0.34], [x + 0.14, 0.56, 0.36]); b.pipe([[x + 0.07, 0.57, -0.35], [x + 0.07, 0.57, 0.36]], 0.085, { sides: 12 }); }
      b.slab([[-0.4, 0.22], [0.4, 0.22], [0.42, 0.36], [0.3, 0.44], [-0.3, 0.44], [-0.42, 0.36]], 0.14, 0.98);
      b.pipe([[-0.36, 0.98, 0.33], [0.36, 0.98, 0.33]], 0.09, { sides: 12 });
    });
    b.look(MAHOGANY, () => legs(b, [-0.33, 0.33], [-0.28, 0.3], 0.14, 0.03));
  }
function telephone(b) { b.at([0, 0, 0], 0.7, () => { b.look(EBONY, () => { b.box([-0.07, 0, -0.06], [0.07, 0.04, 0.07]); b.lathe([0, 0.03, 0], [[0.055, 0], [0.035, 0.07]], { sides: 12 }); b.pipe([[-0.1, 0.12, 0], [-0.06, 0.135, 0], [0.06, 0.135, 0], [0.1, 0.12, 0]], 0.014); for (const x of [-0.1, 0.1]) b.ball([x, 0.11, 0], 0.028, { sides: 10, quiet: true }); }); b.look(BRASS, () => b.at([0, 0.02, -0.062], Math.PI, () => disc(b, 0.03, 0, 0.004))); }); }
// On the wall at `at`, facing `yaw`. Its hands are drawn by the stage.
export function wallClock(b, at, yaw, r) {
  b.at(at, yaw, () => {
    b.look({ ...MAHOGANY, tint: "#4a2716" }, () => b.at([0, 0, 0], 0, () => disc(b, r * 1.16, 0, 0.035)));
    b.look({ paint: PAINT.clock, tint: "#ffffff", gloss: 0.5 }, () => b.at([0, 0, 0], 0, () => disc(b, r, 0.03, 0.037)));
  });
}
// A light on a rod from the ceiling. `bowl` is a shade that throws it down.
function pendant(b, [x, y, z], { r = 0.15, tint = "#ffe9c4", glow = 0.2, bowl = null, rod = BRASS } = {}) {
  b.look({ ...rod, shade: true }, () => { b.rod([x, y + r * 0.9, z], [x, HIGH, z], 0.01); b.lathe([x, y + r * 0.9, z], [[0.06, 0], [0.05, 0.05], [0.015, 0.08]], { sides: 24, quiet: true }); b.lathe([x, HIGH - 0.03, z], [[0.07, 0], [0.07, 0.03]], { sides: 16, quiet: true }); });
  if (bowl) b.look({ paint: PAINT.plain, tint: bowl, gloss: 0.7, shade: true }, () => b.lathe([x, y - 0.02, z], [[0.24, 0], [0.2, 0.07], [0.09, 0.15], [0.03, 0.17]], { sides: 26, quiet: true }));
  b.look({ paint: PAINT.plain, tint, glow, gloss: 0.6, shade: true }, () => b.ball([x, y, z], bowl ? 0.055 : r, { sides: bowl ? 12 : 22, quiet: true }));
}
// The dumb waiter: a hatch in the left wall, with its rope.
function hatch(b) {
  b.at([-2, 0, 0.62], Math.PI / 2, () => {
    b.look({ ...WHITE, tint: "#b9a98c", gloss: 0.4 }, () => { for (const s of [-1, 1]) b.box([s * 0.3 - 0.04, 0.72, 0], [s * 0.3 + 0.04, 1.72, 0.05]); b.box([-0.36, 1.66, 0], [0.36, 1.76, 0.06]); b.box([-0.38, 0.68, 0], [0.38, 0.74, 0.12]); });
    b.look({ ...OAK, tint: "#7d5836" }, () => { b.box([-0.26, 1.2, 0], [0.26, 1.66, 0.025]); });
    b.look({ paint: PAINT.plain, tint: "#0d0b0a", gloss: 0 }, () => b.box([-0.26, 0.74, 0], [0.26, 1.2, 0.006], { quiet: true }));
    b.look({ paint: PAINT.cloth, tint: "#c9b48a", size: 0.1, gloss: 0 }, () => { for (const x of [-0.05, 0.05]) b.rod([x, 0.74, 0.012], [x, 1.2, 0.012], 0.007); });
    b.look(BRASS, () => { b.box([-0.07, 1.25, 0.025], [0.07, 1.275, 0.045], { quiet: true }); b.ball([0.3, 1.0, 0.055], 0.018, { sides: 8, quiet: true }); });
  });
}
function crate(b, w, h, d, tint = "#b08552") {
  b.look({ ...WOOD, tint, gloss: 0.1, size: 0.7 }, () => b.box([-w / 2, 0, -d / 2], [w / 2, h, d / 2]));
  b.look({ ...WOOD, tint: "#8a6238", gloss: 0.1 }, () => { for (const s of [-1, 1]) for (const y of [0, h - 0.06]) b.box([-w / 2 - 0.008, y, s * (d / 2) - 0.012], [w / 2 + 0.008, y + 0.06, s * (d / 2) + 0.012], { quiet: true }); for (const x of [-w / 2, w / 2 - 0.05]) for (const s of [-1, 1]) b.box([x, 0.06, s * (d / 2) - 0.01], [x + 0.05, h - 0.06, s * (d / 2) + 0.01], { quiet: true }); });
}
function trunk(b, w, h, d, tint) {
  b.look({ paint: PAINT.cloth, size: 0.4, tint, gloss: 0.35 }, () => b.box([-w / 2, 0, -d / 2], [w / 2, h, d / 2]));
  b.look(BRASS, () => { for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) b.box([x - 0.012, 0, z - 0.012], [x + 0.012, h + 0.004, z + 0.012], { quiet: true }); for (const x of [-w * 0.25, w * 0.25]) b.box([x - 0.03, h * 0.6, -d / 2 - 0.008], [x + 0.03, h * 0.76, -d / 2], { quiet: true }); });
  b.look({ paint: PAINT.cloth, size: 0.2, tint: "#4a2c18", gloss: 0.3 }, () => { b.box([-w / 2 - 0.004, h * 0.68, -d / 2 - 0.004], [w / 2 + 0.004, h * 0.72, d / 2 + 0.004], { quiet: true }); });
}
// Shelves against a wall, from x0 to x1, with `each` putting something on every one.
function rack(b, x0, x1, { deep = 0.34, high = 2.2, rows = 5, style = { ...OAK, tint: "#8d673f" }, each = () => {} } = {}) {
  b.look(style, () => {
    for (const x of [x0, x1 - 0.03]) b.box([x, 0, 0], [x + 0.03, high, deep]);
    for (let j = 0; j <= rows; j++) { const y = 0.08 + (j * (high - 0.11)) / rows; b.box([x0, y, 0.01], [x1, y + 0.025, deep], { quiet: j % 2 === 1 }); }
    b.box([x0, 0.08, 0], [x1, high, 0.01], { quiet: true });
  });
  for (let j = 0; j < rows; j++) each(0.105 + (j * (high - 0.11)) / rows, (high - 0.11) / rows - 0.03, j);
}
const few = (seed) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
function jars(b, x0, x1, y, z, tall, seed) {
  const roll = few(seed);
  for (let x = x0 + 0.06; x < x1 - 0.04;) { const r = 0.035 + roll() * 0.03; const h = tall * (0.45 + roll() * 0.4); b.look({ paint: PAINT.plain, tint: ["#b8863b", "#7d9aa0", "#a5472f", "#d9ccb0", "#5d7247", "#39424a"][Math.floor(roll() * 6)], gloss: 0.9 }, () => b.lathe([x + r, y, z], [[r, 0], [r, h * 0.78], [r * 0.7, h * 0.86], [r * 0.75, h], [0, h]], { sides: 10, quiet: true })); x += r * 2 + 0.012 + roll() * 0.03; }
  b.solid([x0, y, z - 0.05], [x1, y + tall * 0.6, z + 0.05]);
}
function folded(b, x0, x1, y, z0, z1, tall, seed) {
  const roll = few(seed);
  for (let x = x0 + 0.04; x < x1 - 0.2; x += 0.36) { const h = tall * (0.5 + roll() * 0.42); b.look({ paint: PAINT.linen, size: 0.32, tint: ["#f3ecdc", "#e2d6c0", "#cfdadd", "#efdcd2"][Math.floor(roll() * 4)], gloss: 0 }, () => b.box([x, y, z0], [x + 0.31, y + h, z1])); }
}
function pot(b, [x, y, z], r, tint = "#b5623c") { b.look({ paint: PAINT.stone, tint, size: 0.5, gloss: 0.15 }, () => b.lathe([x, y, z], [[r * 0.66, 0], [r * 0.95, r * 1.5], [r * 1.08, r * 1.5], [r * 1.08, r * 1.8], [r * 0.9, r * 1.8], [r * 0.86, r * 1.6], [0, r * 1.6]], { sides: 18 })); }
// Long leaves that arch out from a middle.
function palm(b, [x, y, z], long, n, tint, seed = 1) {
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
function sideTable(b, r = 0.24, h = 0.62) { b.look({ ...MAHOGANY, gloss: 0.9 }, () => { b.lathe([0, 0, 0], [[0.17, 0], [0.17, 0.02], [0.03, 0.06], [0.025, h * 0.6], [0.04, h - 0.03]], { sides: 14 }); b.lathe([0, h - 0.03, 0], [[r, 0], [r, 0.03], [0, 0.03]], { sides: 24 }); }); }
function drawers(b, w, h, d, rows, tint = "#7a4a28", cols = 1) {
  b.look({ ...WOOD, tint, gloss: 0.6 }, () => { b.box([-w / 2, 0.06, 0], [w / 2, h, d]); b.box([-w / 2 - 0.02, h, 0], [w / 2 + 0.02, h + 0.03, d + 0.02]); for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const [cw, rh] = [w / cols, (h - 0.1) / rows]; b.box([-w / 2 + i * cw + 0.02, 0.09 + j * rh, d], [-w / 2 + (i + 1) * cw - 0.02, 0.07 + (j + 1) * rh, d + 0.014], { quiet: true }); } });
  b.look(BRASS, () => { for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const [cw, rh] = [w / cols, (h - 0.1) / rows]; b.ball([-w / 2 + (i + 0.5) * cw, 0.08 + (j + 0.5) * rh, d + 0.026], 0.014, { sides: 8, quiet: true }); } });
}
const sheetOver = (b, lo, hi, tint = "#e8e1d2") => b.look({ paint: PAINT.cloth, tint, size: 0.7, gloss: 0 }, () => b.slab([[lo[0], lo[2]], [hi[0], lo[2] + 0.06], [hi[0] - 0.05, hi[2]], [lo[0] + 0.06, hi[2] - 0.04]], 0, hi[1]));

// ---------- The rest of the rooms ----------
function hall(b) {
  drapes(b, "#5d2f2a");
  // The front door, from the inside, under its own window.
  b.look({ ...WOOD, tint: "#35534f", gloss: 0.7 }, () => { b.box([-0.9, 0, 0.005], [0.9, 1.98, 0.11]); for (const x of [-0.4, 0.4]) for (const [y0, y1] of [[0.16, 0.86], [1.0, 1.82]]) b.box([x - 0.28, y0, 0.11], [x + 0.28, y1, 0.122], { quiet: true }); });
  b.look(BRASS, () => { b.box([-0.14, 0.93, 0.12], [0.14, 0.99, 0.128], { quiet: true }); b.ball([0.66, 0.96, 0.15], 0.032, { sides: 12, quiet: true }); for (const y of [0.3, 1.6]) b.box([-0.86, y, 0.11], [-0.8, y + 0.16, 0.126], { quiet: true }); });
  b.look({ paint: PAINT.cloth, tint: "#6b5236", size: 0.3, gloss: 0 }, () => b.sheet([-0.55, 0.014, 0.95], [1.1, 0, 0], [0, 0, -0.62], { n: [0, 1, 0] }));
  rug(b, 0.25, 2.9, 1.7, 2.7, "#dcc9b8");
  // The telephone, on its table by the door.
  b.at([1.6, 0, 0.55], 0, () => { sideTable(b, 0.28, 0.74); b.at([0, 0.74, 0], -0.9, () => telephone(b)); });
  // The service door, which is low and plain, by the coats.
  b.at([2, 0, 3.55], -Math.PI / 2, () => {
    b.look({ ...WOOD, tint: "#4a3020", gloss: 0.35 }, () => { b.box([-0.36, 0, 0], [0.36, 1.72, 0.03]); for (const s of [-1, 1]) b.box([s * 0.4 - 0.05, 0, 0], [s * 0.4 + 0.05, 1.78, 0.045]); b.box([-0.45, 1.72, 0], [0.45, 1.82, 0.05]); for (const y of [0.3, 0.9, 1.45]) b.box([-0.34, y, 0.03], [0.34, y + 0.09, 0.042], { quiet: true }); });
    b.look(BRASS, () => { b.at([-0.28, 0.98, 0.03], 0, () => { disc(b, 0.028, 0, 0.01); b.ball([0, 0, 0.035], 0.024, { sides: 10, quiet: true }); }); b.box([-0.295, 0.86, 0.03], [-0.265, 0.91, 0.036], { quiet: true }); });
  });
  // Where the current comes in.
  b.at([0.5, 0, 4.99], Math.PI, () => {
    b.look({ ...WOOD, tint: "#7b5330", gloss: 0.35 }, () => b.box([-0.42, 1.2, 0], [0.42, 2.1, 0.06]));
    b.look(IRON, () => { b.box([-0.34, 1.28, 0.06], [0.0, 1.56, 0.18]); b.rod([0, 2.1, 0.03], [0, HIGH - 0.1, 0.03], 0.018, { quiet: false }); b.rod([0.2, 0.16, 0.03], [0.2, 1.2, 0.03], 0.012); b.lathe([0.2, 1.42, 0.06], [[0.1, 0], [0.1, 0.01]], { sides: 4, quiet: true }); });
    b.look({ paint: PAINT.plain, tint: "#ece4d2", gloss: 0.9 }, () => { for (let i = 0; i < 6; i++) b.box([-0.35 + i * 0.12, 1.72, 0.06], [-0.27 + i * 0.12, 1.98, 0.1]); });
    b.look(BRASS, () => { for (let i = 0; i < 6; i++) for (const y of [1.74, 1.94]) b.box([-0.335 + i * 0.12, y, 0.1], [-0.285 + i * 0.12, y + 0.02, 0.108], { quiet: true }); });
    b.look({ paint: PAINT.dial, tint: "#ffffff", gloss: 0.6 }, () => b.sheet([0.1, 1.3, 0.075], [0.24, 0, 0], [0, 0.24, 0], { uv: [0, 0, 1, 1], n: [0, 0, 1] }));
  });
  // A coat on a stand, a bag of tools, and a coil of cable.
  b.at([1.6, 0, 4.55], -0.6, () => {
    b.look({ ...WOOD, tint: "#5b3118", gloss: 0.6 }, () => { b.lathe([0, 0, 0], [[0.04, 0.05], [0.024, 0.3], [0.022, 1.7], [0.035, 1.76], [0.01, 1.84]], { sides: 12 }); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; b.pipe([[0, 0.12, 0], [Math.cos(a) * 0.2, 0.05, Math.sin(a) * 0.2], [Math.cos(a) * 0.26, 0.01, Math.sin(a) * 0.26]], 0.015); b.pipe([[0, 1.66, 0], [Math.cos(a) * 0.12, 1.7, Math.sin(a) * 0.12], [Math.cos(a) * 0.15, 1.78, Math.sin(a) * 0.15]], 0.012); } });
    b.look({ paint: PAINT.cloth, tint: "#3d4a5a", size: 0.4, gloss: 0 }, () => b.at([0, 0, -0.14], 0, () => b.lathe([0, 0.66, 0], [[0.2, 0], [0.17, 0.35], [0.15, 0.75], [0.1, 0.98], [0.03, 1.03]], { sides: 14 })));
    b.look({ paint: PAINT.cloth, tint: "#4b4034", size: 0.3, gloss: 0 }, () => b.lathe([0, 1.76, 0.15], [[0.16, 0], [0.15, 0.012], [0.095, 0.02], [0.085, 0.1], [0, 0.11]], { sides: 18, quiet: true }));
  });
  b.at([0.62, 0, 4.3], -0.5, () => {
    b.look({ paint: PAINT.cloth, tint: "#7b4a26", size: 0.3, gloss: 0.45 }, () => b.slab([[-0.26, -0.13], [0.26, -0.13], [0.26, 0.13], [-0.26, 0.13]], 0, 0.24));
    b.look(BRASS, () => b.box([-0.27, 0.235, -0.02], [0.27, 0.262, 0.02]));
    b.look({ paint: PAINT.cloth, tint: "#4d2b15", gloss: 0.4 }, () => b.pipe([[-0.12, 0.25, 0], [-0.09, 0.35, 0], [0.09, 0.35, 0], [0.12, 0.25, 0]], 0.014));
  });
  b.look({ paint: PAINT.plain, tint: "#2a2521", gloss: 0.5 }, () => { for (let k = 0; k < 4; k++) b.pipe(Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * Math.PI * 2; const r = 0.15 + (k % 2) * 0.022; return [1.1 + Math.cos(a) * r, 0.018 + k * 0.024, 3.5 + Math.sin(a) * r]; }), 0.012, { sides: 6 }); });
  pendant(b, [0.2, 2.35, 2.6], { r: 0.17, tint: "#ffdfae" });
}

function corridor(b) {
  drapes(b, "#8f8a5c");
  rug(b, 0, 2.38, 3.5, 1.15, "#c8d2c4");
  b.at([0.35, 0, 5], Math.PI, () => {
    b.look({ ...MAHOGANY, gloss: 0.9 }, () => { b.box([-0.62, 0.78, 0.02], [0.62, 0.83, 0.38]); b.at([0, 0, 0.2], 0, () => legs(b, [-0.55, 0.55], [-0.12, 0.12], 0.78, 0.024)); b.box([-0.58, 0.68, 0.05], [0.58, 0.78, 0.35]); });
    b.look({ paint: PAINT.plain, tint: "#33566b", gloss: 1 }, () => b.lathe([0.02, 0.83, 0.2], [[0.05, 0], [0.1, 0.09], [0.09, 0.2], [0.04, 0.27], [0.055, 0.31]], { sides: 18 }));
    palm(b, [0.02, 1.12, 0.2], 0.36, 8, "#8fa074", 3);
  });
  frame(b, [0.35, 1.95, 4.98], 0.9, 0.6, Math.PI, { paint: PAINT.picture, tint: "#dfe6ef" });
  // Coats and umbrellas, and a long bench.
  b.at([2, 0, 3.95], -Math.PI / 2, () => {
    b.look({ ...OAK, tint: "#6b452a" }, () => { b.box([-0.7, 0.42, 0.02], [0.7, 0.47, 0.4]); for (const x of [-0.64, 0.58]) b.box([x, 0, 0.05], [x + 0.06, 0.42, 0.37]); b.box([-0.7, 1.62, 0], [0.7, 1.74, 0.03]); });
    b.look(BRASS, () => { for (let i = 0; i < 5; i++) b.pipe([[-0.56 + i * 0.28, 1.68, 0.03], [-0.56 + i * 0.28, 1.66, 0.09], [-0.56 + i * 0.28, 1.72, 0.11]], 0.008); });
    b.look({ paint: PAINT.cloth, tint: "#4f5b3f", size: 0.4, gloss: 0 }, () => b.lathe([-0.28, 0.72, 0.1], [[0.13, 0], [0.11, 0.5], [0.06, 0.88], [0.02, 0.94]], { sides: 12 }));
  });
  b.at([-0.42, 1.62, 5], Math.PI, () => { b.look({ ...BRASS, shade: true }, () => { b.box([-0.04, -0.12, 0], [0.04, 0.1, 0.015], { quiet: true }); b.pipe([[0, 0, 0.01], [0, -0.03, 0.1], [0, 0.02, 0.14]], 0.01); }); b.look({ paint: PAINT.cloth, size: 0.2, tint: "#f4dca8", glow: 0.34, gloss: 0, shade: true }, () => b.lathe([0, 0.03, 0.14], [[0.11, 0], [0.07, 0.16]], { sides: 20, quiet: true })); });
}

function stairs(b) {
  drapes(b, "#7a3a34");
  rug(b, 0.35, 2.3, 2.2, 1.9, "#e0d4c6");
  // Up along the back wall, from the right, and through the ceiling.
  const n = 15;
  const [x0, x1, z0] = [1.9, -0.62, 4.02];
  const go = (x1 - x0) / n;
  const rise = HIGH / n;
  b.look({ ...WOOD, tint: "#7c4c2c", gloss: 0.6 }, () => { for (let i = 0; i < n; i++) { const x = x0 + i * go; b.box([x + go, Math.max(0, (i - 1) * rise), z0], [x, (i + 1) * rise, 4.99], { quiet: i % 3 > 0 }); b.box([x + go, (i + 1) * rise - 0.03, z0 - 0.03], [x + 0.025, (i + 1) * rise, 4.99], { quiet: true }); } });
  b.look({ paint: PAINT.rug, tint: "#c98f80", gloss: 0, fine: 0.4 }, () => { for (let i = 0; i < n; i++) { const x = x0 + i * go; b.sheet([x + go, (i + 1) * rise + 0.004, 4.8], [-go, 0, 0], [0, 0, -0.56], { uv: [0.3, 0.3, 0.45, 0.7], n: [0, 1, 0] }); } });
  b.look({ ...WHITE, tint: "#ece5d5", gloss: 0.4 }, () => { for (let i = 0; i < n - 3; i++) b.rod([x0 + (i + 0.5) * go, (i + 1) * rise, z0 + 0.03], [x0 + (i + 0.5) * go, (i + 1) * rise + 0.82, z0 + 0.03], 0.014); });
  b.look({ ...MAHOGANY, gloss: 0.95 }, () => { b.pipe([[x0 - 0.02, rise + 0.9, z0 + 0.03], [x0 + (n - 4) * go, (n - 3) * rise + 0.9, z0 + 0.03]], 0.035, { sides: 10 }); b.lathe([x0 + 0.02, 0, z0 - 0.02], [[0.07, 0], [0.07, 0.2], [0.045, 0.26], [0.045, 1.0], [0.07, 1.06], [0.05, 1.14], [0, 1.19]], { sides: 14 }); });
  // A fern under the turn.
  b.look(BRASS, () => b.lathe([-0.3, 0, 3.72], [[0.15, 0], [0.19, 0.24], [0.2, 0.26]], { sides: 18 }));
  palm(b, [-0.3, 0.24, 3.72], 0.62, 12, "#8ea877", 5);
  pendant(b, [0.25, 2.4, 2.5], { r: 0.16, tint: "#ffe2b6" });
}

function backstairs(b) {
  drapes(b, "#8a8f8e", IRON);
  const [cx, cz] = [0.62, 3.45];
  b.look(IRON, () => {
    b.lathe([cx, 0, cz], [[0.055, 0], [0.055, HIGH]], { sides: 12 });
    const n = 14;
    for (let i = 0; i < n; i++) {
      const a = 2.3 + i * 0.5;
      const y = 0.2 + i * 0.212;
      const at = (r, d) => [cx + Math.cos(a + d) * r, cz + Math.sin(a + d) * r];
      b.slab([at(0.05, 0), at(0.86, -0.24), at(0.88, 0), at(0.86, 0.24)], y - 0.025, y, { quiet: i % 2 === 1 });
      if (y < 2.3) b.rod([...[at(0.84, 0)].map(([x, z]) => [x, y, z])[0]], [at(0.84, 0)[0], y + 0.85, at(0.84, 0)[1]], 0.009);
    }
    const rail = Array.from({ length: 40 }, (_, k) => { const i = (k / 39) * 10; const a = 2.3 + i * 0.5; return [cx + Math.cos(a) * 0.84, 1.06 + i * 0.212, cz + Math.sin(a) * 0.84]; });
    b.pipe(rail, 0.018);
  });
  hatch(b);
  b.look({ paint: PAINT.plain, tint: "#8d9a93", gloss: 0.5 }, () => { b.rod([1.9, 0, 4.9], [1.9, HIGH, 4.9], 0.05, { sides: 10, quiet: false }); b.rod([1.76, 0, 4.92], [1.76, HIGH, 4.92], 0.03, { sides: 8 }); });
  b.at([-0.4, 0, 4.75], 0.2, () => { b.look({ paint: PAINT.plain, tint: "#a9b0b0", gloss: 0.7, metal: 1 }, () => b.lathe([0, 0, 0], [[0.12, 0], [0.16, 0.28], [0.17, 0.28]], { sides: 18 })); b.look({ ...OAK }, () => b.rod([0.1, 0.05, 0.05], [0.28, 1.35, 0.16], 0.013)); });
  pendant(b, [-0.35, 2.3, 2.1], { bowl: "#31504c", rod: IRON, tint: "#fff0cf", glow: 0.5 });
}

function ladder(b) {
  drapes(b, "#a09a86", IRON);
  const lean = (t, x) => [x, t * HIGH, 3.3 + t * 0.7];
  b.look({ ...OAK, tint: "#a87d4b" }, () => { for (const x of [0.2, 0.68]) b.pipe([lean(0, x), lean(1, x)], 0.03, { sides: 6, quiet: false }); for (let i = 1; i < 11; i++) b.rod(lean(i / 11, 0.2), lean(i / 11, 0.68), 0.017); });
  b.look({ ...WOOD, tint: "#6a4b30" }, () => { b.box([-0.05, HIGH - 0.03, 3.5], [0.95, HIGH - 0.005, 4.5]); });
  b.look({ paint: PAINT.plain, tint: "#060505", gloss: 0 }, () => b.box([0.05, HIGH - 0.034, 3.6], [0.85, HIGH - 0.028, 4.4], { quiet: true }));
  // The tank, and its pipes.
  b.at([1.55, 0, 4.4], 0, () => { b.look({ paint: PAINT.plain, tint: "#77807f", gloss: 0.5, metal: 1 }, () => { b.lathe([0, 0.55, 0], [[0.4, 0], [0.4, 1.3], [0.34, 1.42], [0, 1.45]], { sides: 26 }); for (const y of [0.75, 1.2, 1.65]) b.lathe([0, y, 0], [[0.41, 0], [0.42, 0.02], [0.41, 0.04]], { sides: 26, quiet: true }); }); b.look(IRON, () => { legs(b, [-0.26, 0.26], [-0.26, 0.26], 0.55, 0.03); }); b.look(COPPER, () => { b.pipe([[-0.2, 0.6, -0.3], [-0.2, 0.3, -0.34], [-1.2, 0.3, -0.1], [-1.2, 0.1, 0.45]], 0.022); b.pipe([[0, 2.0, 0], [0, HIGH, 0]], 0.022); }); });
  hatch(b);
  b.at([1.5, 0, 0.55], 0.3, () => crate(b, 0.5, 0.42, 0.4));
  b.at([1.48, 0.42, 0.56], -0.2, () => crate(b, 0.36, 0.28, 0.3, "#9a7a50"));
  pendant(b, [-0.3, 2.35, 2.5], { bowl: "#5b3c2c", rod: IRON, tint: "#fff0cf", glow: 0.5 });
}

function linen(b) {
  drapes(b, "#d8ccb4", WHITE);
  const pale = { ...WHITE, tint: "#dcd3bd", gloss: 0.4 };
  b.at([0.62, 0, 5], Math.PI, () => rack(b, -1.34, 1.34, { deep: 0.46, high: 2.5, rows: 6, style: pale, each: (y, h, j) => { folded(b, -1.3, 0, y, 0.04, 0.42, h, j + 3); folded(b, 0.06, 1.3, y, 0.04, 0.42, h, j + 31); } }));
  b.at([2, 0, 3.78], -Math.PI / 2, () => rack(b, -0.66, 0.66, { deep: 0.44, high: 2.5, rows: 6, style: pale, each: (y, h, j) => folded(b, -0.62, 0.62, y, 0.04, 0.4, h, j + 57) }));
  // A table to fold them on.
  b.at([0.2, 0, 2.9], 0, () => { b.look({ ...OAK, tint: "#c39a66" }, () => { b.box([-0.7, 0.78, -0.35], [0.7, 0.82, 0.35]); legs(b, [-0.62, 0.62], [-0.27, 0.27], 0.78, 0.028); b.box([-0.64, 0.24, -0.29], [0.64, 0.27, 0.29]); }); folded(b, -0.62, 0.1, 0.82, -0.2, 0.2, 0.3, 9); folded(b, -0.5, 0.6, 0.27, -0.2, 0.2, 0.34, 19); b.look(IRON, () => b.at([0.42, 0.82, 0], 0.4, () => { b.slab([[-0.06, -0.11], [0.06, -0.11], [0.05, 0.06], [0, 0.13], [-0.05, 0.06]], 0, 0.05); b.pipe([[0, 0.05, -0.07], [0, 0.12, -0.05], [0, 0.12, 0.05], [0, 0.05, 0.07]], 0.01); })); });
  pendant(b, [0.1, 2.3, 2.3], { r: 0.14 });
}

function bedroom(b) {
  drapes(b, "#a86f7c");
  rug(b, 0.15, 2.5, 2.3, 1.9, "#e6d6dc");
  b.at([0.5, 0, 3.95], 0, () => {
    b.look(BRASS, () => { for (const [z, h] of [[0.98, 1.3], [-0.98, 0.9]]) { for (const x of [-0.7, 0.7]) { b.rod([x, 0, z], [x, h, z], 0.022, { quiet: false }); b.ball([x, h + 0.03, z], 0.04, { sides: 12, quiet: true }); } b.rod([-0.7, h - 0.08, z], [0.7, h - 0.08, z], 0.016); b.rod([-0.7, 0.42, z], [0.7, 0.42, z], 0.016); for (let i = 1; i < 7; i++) b.rod([-0.7 + i * 0.2, 0.42, z], [-0.7 + i * 0.2, h - 0.08, z], 0.009); } });
    b.look({ paint: PAINT.cloth, tint: "#f0e9db", size: 0.6, gloss: 0 }, () => { b.box([-0.68, 0.34, -0.94], [0.68, 0.56, 0.94]); for (const x of [-0.34, 0.34]) b.at([x, 0.6, 0.7], 0.05 * Math.sign(x), () => b.ball([0, 0, 0], 0.3, { sides: 14, squash: 0.33 })); });
    b.look({ paint: PAINT.sprigs, tint: "#f0d8d8", size: 0.6, gloss: 0 }, () => { b.slab([[-0.74, -0.99], [0.74, -0.99], [0.74, 0.42], [-0.74, 0.42]], 0.3, 0.61); });
    b.look({ paint: PAINT.cloth, tint: "#9c5563", size: 0.5, gloss: 0 }, () => b.slab([[-0.75, -1.0], [0.75, -1.0], [0.75, -0.45], [-0.75, -0.45]], 0.28, 0.635));
  });
  b.at([-0.52, 0, 4.66], 0, () => { b.at([0, 0, 0.1], 0, () => { b.look({ ...MAHOGANY }, () => { b.box([-0.2, 0.5, -0.2], [0.2, 0.62, 0.2]); legs(b, [-0.16, 0.16], [-0.16, 0.16], 0.5, 0.02); }); }); tableLamp(b, [0, 0.62, 0.1], { body: { paint: PAINT.plain, tint: "#d9c4b0", gloss: 1 }, shade: "#f2c6b4", wide: 0.15, tall: 0.17, glow: 0.34 }); });
  b.at([2, 0, 3.72], -Math.PI / 2, () => { b.look({ ...MAHOGANY, tint: "#693a22", gloss: 0.85 }, () => { b.box([-0.52, 0.06, 0], [0.52, 2.1, 0.5]); b.box([-0.57, 2.1, 0], [0.57, 2.2, 0.55]); for (const s of [-1, 1]) b.box([s < 0 ? -0.5 : 0.01, 0.14, 0.5], [s < 0 ? -0.01 : 0.5, 2.02, 0.518], { quiet: true }); }); b.look(BRASS, () => { for (const x of [-0.06, 0.06]) b.ball([x, 1.1, 0.535], 0.018, { sides: 8, quiet: true }); }); });
  b.at([1.55, 0, 0.55], -0.5, () => { b.look({ ...MAHOGANY }, () => { legs(b, [-0.2, 0.2], [-0.18, 0.18], 0.42, 0.02); b.box([-0.24, 0.42, -0.22], [0.24, 0.47, 0.22]); }); b.look({ paint: PAINT.cloth, tint: "#c98f8f", size: 0.4, gloss: 0 }, () => b.box([-0.22, 0.47, -0.2], [0.22, 0.53, 0.2])); });
  frame(b, [0.5, 2.05, 4.98], 0.72, 0.5, Math.PI, { tint: "#ffe9e4", edge: { ...WHITE, tint: "#efe3d6" } });
}

function store(b) {
  drapes(b, "#8b7a58", IRON);
  const plain = { ...WOOD, tint: "#9c7a4e", gloss: 0.1 };
  b.at([0.62, 0, 5], Math.PI, () => rack(b, -1.36, 1.36, { high: 2.4, rows: 5, style: plain, each: (y, h, j) => { jars(b, -1.3, -0.1, y, 0.14, h, j * 7 + 11); if (j % 2) b.at([0.66, y, 0.17], 0, () => crate(b, 0.9, h * 0.72, 0.24, "#a8875a")); else jars(b, 0.1, 1.3, y, 0.16, h, j * 5 + 3); } }));
  b.at([1.55, 0, 3.9], 0.15, () => { crate(b, 0.62, 0.52, 0.5); b.at([0.03, 0.52, 0], 0.2, () => crate(b, 0.48, 0.4, 0.42, "#9f7b4c")); });
  b.at([0.45, 0, 3.2], 0.35, () => { crate(b, 0.7, 0.45, 0.5, "#a47e4c"); b.at([0, 0.45, 0], -0.3, () => b.look({ paint: PAINT.cloth, tint: "#b9a27a", size: 0.4, gloss: 0 }, () => b.ball([0, 0.13, 0], 0.22, { sides: 14, squash: 0.65 }))); });
  b.at([1.5, 0, 0.55], 0, () => { b.look({ ...OAK, tint: "#87603a" }, () => b.lathe([0, 0, 0], [[0.22, 0], [0.28, 0.2], [0.29, 0.36], [0.28, 0.52], [0.22, 0.72], [0.2, 0.7], [0, 0.69]], { sides: 20 })); b.look(IRON, () => { for (const [y, r] of [[0.1, 0.262], [0.36, 0.298], [0.6, 0.262]]) b.lathe([0, y, 0], [[r, 0], [r, 0.04]], { sides: 20, quiet: true }); }); });
  for (const [x, z, s] of [[-0.25, 3.7, 1], [-0.42, 3.38, 0.8]]) b.look({ paint: PAINT.cloth, tint: "#c6b088", size: 0.35, gloss: 0 }, () => b.lathe([x, 0, z], [[0.2 * s, 0], [0.24 * s, 0.16 * s], [0.2 * s, 0.4 * s], [0.07 * s, 0.5 * s], [0.12 * s, 0.6 * s]], { sides: 14 }));
  // A key on a nail.
  b.at([2, 1.45, 3.35], -Math.PI / 2, () => key(b, 0.15));
  hatch(b);
  pendant(b, [0.1, 2.3, 2.35], { bowl: "#3c3a36", rod: IRON, tint: "#fff0cf", glow: 0.5 });
}
// A key hanging from y = 0, `long` metres of it.
function key(b, long, tint = null) {
  b.look(tint ? { paint: PAINT.plain, tint, gloss: 0.7, metal: 1 } : BRASS, () => {
    const r = long * 0.2;
    b.pipe(Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return [Math.sin(a) * r, -r + Math.cos(a) * r, 0.02]; }), long * 0.045, { sides: 4 });
    b.rod([0, -2 * r, 0.02], [0, -long, 0.02], long * 0.045, { sides: 4 });
    for (const t of [0.8, 0.94]) b.box([0, -long * t - long * 0.035, 0.015], [long * 0.2, -long * t + long * 0.035, 0.025], { quiet: true });
  });
}

function bathroom(b) {
  drapes(b, "#cfdedd", WHITE);
  b.at([0.42, 0, 3.3], 0.12, () => {
    const oval = (r, s) => Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * Math.PI * 2; return [Math.cos(a) * r * s, Math.sin(a) * r * 0.5 * s]; });
    b.look({ paint: PAINT.plain, tint: "#f6f3ea", gloss: 1 }, () => {
      b.own += 1;
      const rings = [[0.62, 0.13], [0.78, 0.22], [0.86, 0.42], [0.9, 0.62], [0.95, 0.64], [0.95, 0.66], [0.84, 0.65], [0.78, 0.42], [0.66, 0.3], [0.1, 0.27]];
      const n = 28;
      const first = b.corners.length;
      rings.forEach(([s, y], k) => { const [q, h] = rings[Math.min(k + 1, rings.length - 1)]; const [u, w] = rings[Math.max(0, k - 1)]; const [dr, dy] = [(q - u) * 0.8, h - w]; const len = Math.hypot(dr, dy) || 1; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; const [cx, cz] = oval(0.88, s)[i % n]; b.corner([cx, y, cz], [(Math.cos(a) * dy) / len, -dr / len, (Math.sin(a) * dy) / len], [i / n, k * 0.1]); } });
      for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < n; i++) { const q = first + k * (n + 1) + i; b.tris.push(q, q + 1, q + n + 2, q, q + n + 2, q + n + 1); }
      b.solid([-0.72, 0.14, -0.34], [0.72, 0.62, 0.34], true);
    });
    b.look(BRASS, () => { for (const x of [-0.45, 0.45]) for (const z of [-0.2, 0.2]) b.lathe([x, 0, z], [[0.035, 0], [0.045, 0.04], [0.02, 0.1], [0.05, 0.17]], { sides: 8 }); b.pipe([[0.74, 0.1, 0], [0.92, 0.1, 0], [0.92, 0.8, 0], [0.84, 0.86, 0], [0.74, 0.82, 0]], 0.016); for (const z of [-0.07, 0.07]) b.pipe([[0.92, 0.72, 0], [0.92, 0.74, z], [0.92, 0.78, z * 1.5]], 0.012); });
    b.look({ paint: PAINT.plain, tint: "#a9c6c9", gloss: 1 }, () => b.slab(oval(0.84, 0.85), 0.5, 0.505, { quiet: true }));
  });
  b.at([2, 0, 0.85], -Math.PI / 2, () => {
    b.look({ paint: PAINT.plain, tint: "#f4f0e6", gloss: 1 }, () => { b.lathe([0, 0, 0.26], [[0.12, 0], [0.07, 0.1], [0.07, 0.6], [0.2, 0.74]], { sides: 18 }); b.box([-0.32, 0.74, 0.02], [0.32, 0.84, 0.5]); b.box([-0.32, 0.84, 0], [0.32, 0.95, 0.04]); });
    b.look(BRASS, () => { for (const x of [-0.12, 0.12]) b.pipe([[x, 0.84, 0.08], [x, 0.92, 0.09], [x, 0.92, 0.17]], 0.013); });
    b.look({ paint: PAINT.plain, tint: "#c9d3d6", gloss: 1, metal: 1 }, () => b.sheet([-0.24, 1.15, 0.02], [0.48, 0, 0], [0, 0.66, 0], { n: [0, 0, 1] }));
    b.look({ ...WHITE, tint: "#e8e0cf" }, () => { b.box([-0.3, 1.1, 0], [0.3, 1.15, 0.05]); b.box([-0.3, 1.81, 0], [0.3, 1.87, 0.05]); for (const x of [-0.3, 0.24]) b.box([x, 1.15, 0], [x + 0.06, 1.81, 0.05]); });
  });
  b.at([0.9, 0, 5], Math.PI, () => { b.look(BRASS, () => { b.rod([-0.5, 1.2, 0.08], [0.5, 1.2, 0.08], 0.012); for (const x of [-0.5, 0.5]) b.rod([x, 1.2, 0], [x, 1.2, 0.08], 0.01); }); b.look({ paint: PAINT.cloth, tint: "#9fc2c0", size: 0.3, gloss: 0 }, () => { b.box([-0.36, 0.6, 0.06], [-0.02, 1.21, 0.1]); }); b.look({ paint: PAINT.cloth, tint: "#f1ead9", size: 0.3, gloss: 0 }, () => b.box([0.06, 0.72, 0.06], [0.38, 1.21, 0.1])); });
  b.at([1.62, 0, 4.3], 0.3, () => { b.look({ ...OAK, tint: "#b98d57" }, () => { b.lathe([0, 0.42, 0], [[0.19, 0], [0.19, 0.03], [0, 0.03]], { sides: 18 }); for (let i = 0; i < 3; i++) { const a = i * 2.1; b.rod([Math.cos(a) * 0.1, 0.42, Math.sin(a) * 0.1], [Math.cos(a) * 0.19, 0, Math.sin(a) * 0.19], 0.016); } }); b.look({ paint: PAINT.plain, tint: "#d98f9a", gloss: 0.5 }, () => b.box([-0.05, 0.45, -0.035], [0.05, 0.48, 0.035], { quiet: true })); });
  hatch(b);
  pendant(b, [0.1, 2.35, 2.3], { r: 0.15, tint: "#fff0d2" });
}

function laundry(b) {
  drapes(b, "#c2cdc6", WHITE);
  // Sheets on lines across the room.
  const cloth = (x0, x1, top, low, z, tint) => b.look({ paint: PAINT.cloth, tint, gloss: 0, size: 0.7, metal: 2 }, () => hung(b, x0, x1, top, low, z));
  b.look({ paint: PAINT.cloth, tint: "#d8cba8", size: 0.1 }, () => { for (const z of [2.85, 3.5]) b.rod([-0.82, 2.36, z], [1.98, 2.36, z], 0.006); });
  cloth(-0.6, 0.55, 2.35, 1.02, 2.85, "#f3eddf");
  cloth(0.7, 1.25, 2.35, 1.3, 2.85, "#cfdde2");
  cloth(-0.25, 0.9, 2.35, 0.95, 3.5, "#efe2d8");
  // The copper, and a mangle.
  b.at([1.5, 0, 4.4], 0, () => { b.look({ paint: PAINT.brick, tint: "#d9b8a4", size: 0.8, gloss: 0.1 }, () => b.box([-0.46, 0, -0.42], [0.46, 0.72, 0.56])); b.look(COPPER, () => b.lathe([0, 0.72, 0.05], [[0.36, 0], [0.38, 0.05], [0.33, 0.06], [0.3, -0.02]], { sides: 26, quiet: true })); b.look({ ...OAK }, () => b.at([0.02, 0.78, 0.05], 0, () => disc2(b, 0.34))); });
  b.at([0.2, 0, 4.5], 0, () => { b.look({ paint: PAINT.plain, tint: "#2f5750", gloss: 0.6 }, () => { for (const x of [-0.38, 0.34]) { b.box([x, 0, -0.2], [x + 0.04, 1.15, 0.2]); } b.box([-0.38, 0.08, -0.03], [0.38, 0.14, 0.03]); b.lathe([0, 1.1, 0], [[0.03, 0], [0.03, 0.12]], { sides: 8, quiet: true }); b.box([-0.38, 1.1, -0.03], [0.38, 1.15, 0.03]); }); b.look({ ...WOOD, tint: "#d5ab72" }, () => { for (const y of [0.78, 0.95]) b.pipe([[-0.34, y, 0], [0.34, y, 0]], 0.08, { sides: 14, quiet: false }); }); b.look(IRON, () => b.at([0.42, 0.86, 0], Math.PI / 2, () => { b.pipe(Array.from({ length: 21 }, (_, i) => { const a = (i / 20) * Math.PI * 2; return [Math.cos(a) * 0.26, Math.sin(a) * 0.26, 0]; }), 0.014); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 4; b.rod([Math.cos(a) * 0.26, Math.sin(a) * 0.26, 0], [-Math.cos(a) * 0.26, -Math.sin(a) * 0.26, 0], 0.01); } })); });
  b.at([1.5, 0, 0.6], 0.2, () => basket(b));
  b.at([-0.35, 0, 2.35], -0.3, () => basket(b, 0.8));
  hatch(b);
  pendant(b, [0.1, 2.5, 2.2], { bowl: "#46625c", rod: IRON, tint: "#fff0cf", glow: 0.5 });
}
const disc2 = (b, r) => b.lathe([0, 0, 0], [[r, 0], [r, 0.03], [0, 0.03]], { sides: 22 });
function basket(b, s = 1) { b.look({ paint: PAINT.linen, tint: "#b98e55", size: 0.16, gloss: 0.1 }, () => b.lathe([0, 0, 0], [[0.2 * s, 0], [0.28 * s, 0.3 * s], [0.3 * s, 0.3 * s], [0.25 * s, 0.24 * s]], { sides: 18 })); b.look({ paint: PAINT.cloth, tint: "#efe7d8", size: 0.3, gloss: 0 }, () => { for (let i = 0; i < 4; i++) b.ball([Math.cos(i * 1.7) * 0.11 * s, 0.27 * s, Math.sin(i * 1.7) * 0.11 * s], 0.13 * s, { sides: 10, squash: 0.6, quiet: true }); }); }
// A sheet over a line, hanging a little unevenly.
function hung(b, x0, x1, top, low, z) {
  b.own += 1;
  const [nu, nv] = [26, 10];
  const first = b.corners.length;
  const base = b.motion;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const [u, t] = [i / nu, j / nv];
    const wave = Math.sin(u * 13 + x0) * 0.035 * t + Math.sin(u * 29) * 0.01 * t;
    const slope = (Math.cos(u * 13 + x0) * 13 * 0.035 * t) / (x1 - x0);
    b.motion = { ...base, pivot: [0.07 * t * t, base.pivot[1], base.pivot[2]] };
    const size = Math.hypot(1, slope);
    b.corner([x0 + (x1 - x0) * u, top + (low - top) * t - Math.sin(u * Math.PI) * 0.03 * (1 - t), z + wave], [-slope / size, 0, 1 / size], [u * 1.6, t * 1.9]);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = first + j * (nu + 1) + i; b.tris.push(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1); }
  b.motion = base;
}

function dining(b) {
  drapes(b, "#5f6b3c");
  rug(b, 0.3, 3.0, 2.4, 3.2, "#d2d8bf");
  b.at([0.3, 0, 3.05], 0, () => {
    b.look({ ...MAHOGANY, gloss: 1, size: 1.3 }, () => { b.box([-0.52, 0.72, -1.05], [0.52, 0.77, 1.05]); b.at([0, 0, 0], 0, () => legs(b, [-0.43, 0.43], [-0.9, 0.9], 0.72, 0.04)); b.box([-0.46, 0.64, -0.98], [0.46, 0.72, 0.98]); });
    b.look({ paint: PAINT.cloth, tint: "#efe8d8", size: 0.6, gloss: 0 }, () => b.sheet([-0.2, 0.773, 1.0], [0.4, 0, 0], [0, 0, -2.0], { n: [0, 1, 0] }));
    for (const s of [-1, 1]) for (const z of [-0.62, 0, 0.62]) {
      b.look({ paint: PAINT.plain, tint: "#f4f0e4", gloss: 1 }, () => b.lathe([s * 0.33, 0.772, z], [[0.07, 0], [0.13, 0.014], [0.13, 0.018], [0, 0.008]], { sides: 20, quiet: true }));
      b.look({ paint: PAINT.plain, tint: "#3e5f83", gloss: 1 }, () => b.lathe([s * 0.33, 0.785, z], [[0.118, 0.004], [0.126, 0.006]], { sides: 20, quiet: true }));
      b.look({ paint: PAINT.plain, tint: "#d9dfe2", gloss: 0.9, metal: 1 }, () => { for (const d of [-0.17, 0.17]) b.box([s * 0.33 - 0.07, 0.774, z + d - 0.008], [s * 0.33 + 0.07, 0.78, z + d + 0.008], { quiet: true }); });
      b.at([s * 0.78, 0, z], s > 0 ? Math.PI / 2 : -Math.PI / 2, () => chair(b, { seat: "#5b6a3a" }));
    }
    b.look(BRASS, () => { for (const z of [-0.34, 0.34]) { b.lathe([0, 0.775, z], [[0.06, 0], [0.05, 0.015], [0.014, 0.04], [0.014, 0.22], [0.03, 0.24]], { sides: 12 }); } });
    b.look({ paint: PAINT.plain, tint: "#f3ead4", gloss: 0.3 }, () => { for (const z of [-0.34, 0.34]) b.rod([0, 1.01, z], [0, 1.19, z], 0.012); });
    b.look({ paint: PAINT.plain, tint: "#9db8a0", gloss: 1 }, () => b.lathe([0, 0.775, 0], [[0.07, 0], [0.16, 0.05], [0.2, 0.11], [0.19, 0.11], [0.12, 0.05], [0, 0.03]], { sides: 22 }));
    b.look({ paint: PAINT.plain, tint: "#b5342c", gloss: 0.7 }, () => { for (let i = 0; i < 5; i++) b.ball([Math.cos(i * 1.26) * 0.08, 0.88, Math.sin(i * 1.26) * 0.08], 0.048, { sides: 10, quiet: true }); });
  });
  b.at([0.75, 0, 5], Math.PI, () => { drawers(b, 1.5, 0.86, 0.44, 2, "#62351f", 3); b.look({ paint: PAINT.plain, tint: "#dfe5e6", gloss: 0.95, metal: 1 }, () => { b.lathe([0, 0.89, 0.22], [[0.22, 0], [0.2, 0.03], [0.17, 0.12], [0.05, 0.2], [0.02, 0.22], [0.02, 0.25], [0, 0.26]], { sides: 24 }); }); b.look({ paint: PAINT.plain, tint: "#6d1f26", gloss: 1 }, () => b.lathe([-0.5, 0.89, 0.2], [[0.07, 0], [0.09, 0.08], [0.03, 0.18], [0.03, 0.27], [0.04, 0.28]], { sides: 16 })); });
  frame(b, [0.75, 2.05, 4.98], 1.2, 0.7, Math.PI, { tint: "#ffe3c0" });
  // A light with five arms.
  b.look({ ...BRASS, shade: true }, () => { b.rod([0.3, 2.3, 3.05], [0.3, HIGH, 3.05], 0.012); b.lathe([0.3, 2.06, 3.05], [[0, 0], [0.05, 0.05], [0.03, 0.14], [0.06, 0.2], [0.02, 0.26]], { sides: 14, quiet: true }); for (let i = 0; i < 5; i++) { const a = i * 1.2566; b.pipe([[0.3, 2.16, 3.05], [0.3 + Math.cos(a) * 0.16, 2.06, 3.05 + Math.sin(a) * 0.16], [0.3 + Math.cos(a) * 0.3, 2.14, 3.05 + Math.sin(a) * 0.3]], 0.01); } });
  b.look({ paint: PAINT.cloth, size: 0.1, tint: "#ffe2ae", glow: 0.34, gloss: 0, shade: true }, () => { for (let i = 0; i < 5; i++) { const a = i * 1.2566; b.lathe([0.3 + Math.cos(a) * 0.3, 2.16, 3.05 + Math.sin(a) * 0.3], [[0.055, 0], [0.035, 0.09]], { sides: 12, quiet: true }); } });
}

function gallery(b) {
  drapes(b, "#3d2c3a");
  const gilt = { ...BRASS, tint: "#c9923c" };
  const hang = (x, y, w, h, q, wall) => { const uv = [[0, 0], [0.5, 0], [0, 0.5], [0.5, 0.5]][q]; const put = () => b.at([x, y, 0.02], 0, () => { const t = 0.05; b.look(gilt, () => { b.box([-w / 2 - t, -h / 2 - t, 0], [w / 2 + t, -h / 2, 0.05]); b.box([-w / 2 - t, h / 2, 0], [w / 2 + t, h / 2 + t, 0.05]); for (const s of [-1, 1]) b.box([s < 0 ? -w / 2 - t : w / 2, -h / 2, 0], [s < 0 ? -w / 2 : w / 2 + t, h / 2, 0.05]); }); b.look({ paint: PAINT.portraits, tint: "#ffffff", gloss: 0.35 }, () => b.sheet([-w / 2, -h / 2, 0.02], [w, 0, 0], [0, h, 0], { uv: [uv[0] + 0.02, uv[1] + 0.02, uv[0] + 0.48, uv[1] + 0.48], n: [0, 0, 1] })); }); if (wall === "back") b.at([0, 0, 5], Math.PI, put); else b.at([2, 0, 0], -Math.PI / 2, put); };
  hang(-1.42, 1.9, 0.6, 0.72, 0, "back"); hang(-0.5, 1.85, 0.86, 1.05, 1, "back"); hang(0.42, 1.95, 0.5, 0.6, 2, "back"); hang(0.42, 1.18, 0.4, 0.4, 3, "back"); hang(-1.42, 1.12, 0.5, 0.42, 3, "back");
  hang(3.55, 1.95, 0.62, 0.8, 2, "right"); hang(4.42, 1.7, 0.66, 0.66, 0, "right"); hang(1.05, 1.8, 0.66, 0.84, 3, "right");
  b.at([0.3, 0, 3.0], 0, () => { b.look({ ...MAHOGANY }, () => legs(b, [-0.55, 0.55], [-0.2, 0.2], 0.4, 0.026)); b.look({ paint: PAINT.cloth, tint: "#6d2630", size: 0.4, gloss: 0.15 }, () => b.box([-0.64, 0.4, -0.27], [0.64, 0.52, 0.27])); });
  b.at([1.5, 0, 0.55], 0, () => { b.look({ ...WHITE, tint: "#e5dccb", gloss: 0.5 }, () => { b.box([-0.19, 0, -0.19], [0.19, 0.95, 0.19]); b.box([-0.22, 0.95, -0.22], [0.22, 1.0, 0.22]); b.box([-0.22, 0, -0.22], [0.22, 0.08, 0.22]); }); b.look({ paint: PAINT.stone, tint: "#f4efe4", size: 0.7, gloss: 0.5 }, () => { b.lathe([0, 1.0, 0], [[0.1, 0], [0.07, 0.05], [0.16, 0.18], [0.13, 0.27], [0.055, 0.32], [0.055, 0.38]], { sides: 18 }); b.ball([0, 1.49, 0], 0.11, { sides: 16, squash: 1.25 }); b.ball([0, 1.48, 0.105], 0.022, { sides: 8, quiet: true }); }); });
  pendant(b, [0.2, 2.4, 2.9], { r: 0.17, tint: "#ffe8c6" });
}

function plants(b) {
  drapes(b, "#7d9a72", IRON);
  const g1 = "#8fbf74";
  pot(b, [0.9, 0, 4.25], 0.28); palm(b, [0.9, 0.46, 4.25], 1.25, 16, g1, 1);
  pot(b, [1.65, 0, 3.5], 0.2, "#a9552f"); palm(b, [1.65, 0.32, 3.5], 0.7, 12, "#a7c27a", 2);
  pot(b, [0.0, 0, 4.55], 0.22, "#c07a50"); palm(b, [0.0, 0.36, 4.55], 0.85, 13, "#76a869", 3);
  pot(b, [1.55, 0, 0.5], 0.22, "#8d8f86"); palm(b, [1.55, 0.36, 0.5], 0.62, 12, "#9ab66f", 4);
  pot(b, [1.72, 0, 4.65], 0.24, "#b5623c"); palm(b, [1.72, 0.4, 4.65], 1.1, 12, "#83b06e", 6);
  b.look(IRON, () => { for (const [x, z, y] of [[-0.5, 1.3, 2.28], [1.35, 1.45, 2.34], [0.45, 4.0, 2.4]]) { for (const [dx, dz] of [[0.14, 0], [-0.07, 0.12], [-0.07, -0.12]]) b.rod([x + dx, y, z + dz], [x, HIGH, z], 0.004); b.lathe([x, y - 0.13, z], [[0.05, 0], [0.13, 0.05], [0.16, 0.14]], { sides: 14, quiet: true }); } });
  for (const [x, z, y, k] of [[-0.5, 1.3, 2.28, 7], [1.35, 1.45, 2.34, 8], [0.45, 4.0, 2.4, 9]]) palm(b, [x, y, z], 0.42, 14, "#8cae68", k);
  // A table and a chair, for anybody who wants to sit in it.
  b.at([0.15, 0, 2.95], 0, () => { b.look({ paint: PAINT.plain, tint: "#e6ead9", gloss: 0.5 }, () => { b.lathe([0, 0, 0], [[0.16, 0], [0.03, 0.06], [0.025, 0.6], [0.06, 0.68]], { sides: 12 }); b.lathe([0, 0.68, 0], [[0.36, 0], [0.37, 0.015], [0.36, 0.03], [0, 0.03]], { sides: 26 }); }); tableLamp(b, [0.06, 0.71, 0.06], { body: { paint: PAINT.plain, tint: "#4c7a5c", gloss: 1 }, shade: "#f6e8b8", wide: 0.14, tall: 0.15, glow: 0.36 }); b.look({ paint: PAINT.plain, tint: "#c46a3a", gloss: 0.8 }, () => b.lathe([-0.17, 0.71, -0.1], [[0.06, 0], [0.04, 0.02], [0.05, 0.09], [0.045, 0.09]], { sides: 14, quiet: true })); });
  b.at([-0.5, 0, 3.2], -1.0, () => { b.look({ paint: PAINT.plain, tint: "#e6ead9", gloss: 0.5 }, () => { for (const x of [-0.18, 0.18]) for (const z of [-0.16, 0.16]) b.rod([x, 0, z], [x * 0.95, 0.44, z * 0.95], 0.013); b.lathe([0, 0.44, 0], [[0.22, 0], [0.22, 0.02], [0, 0.02]], { sides: 18 }); b.pipe([[-0.19, 0.46, 0.16], [-0.17, 0.85, 0.24], [0, 0.97, 0.26], [0.17, 0.85, 0.24], [0.19, 0.46, 0.16]], 0.014); for (const x of [-0.08, 0, 0.08]) b.rod([x, 0.46, 0.19], [x, 0.94, 0.255], 0.009); }); });
  b.at([-0.75, 0, 2.1], 0.4, () => b.look({ paint: PAINT.plain, tint: "#9fb0ad", gloss: 0.7, metal: 1 }, () => { b.lathe([0, 0, 0], [[0.11, 0], [0.12, 0.02], [0.11, 0.22], [0.06, 0.26]], { sides: 18 }); b.pipe([[0.1, 0.06, 0], [0.24, 0.2, 0], [0.32, 0.3, 0]], 0.02, { to: 0.012 }); b.pipe([[-0.1, 0.06, 0], [-0.2, 0.14, 0], [-0.17, 0.26, 0], [-0.05, 0.27, 0]], 0.01); }));
}

function keyroom(b) {
  drapes(b, "#4a5a52");
  const roll = few(41);
  const board = (x0, x1, rows) => { b.look({ ...WOOD, tint: "#5b3a24", gloss: 0.5 }, () => { b.box([x0 - 0.05, 0.95, 0], [x1 + 0.05, 2.55, 0.03]); b.box([x0 - 0.09, 2.55, 0], [x1 + 0.09, 2.63, 0.07]); b.box([x0 - 0.09, 0.9, 0], [x1 + 0.09, 0.95, 0.07]); }); for (let j = 0; j < rows; j++) for (let x = x0 + 0.06; x < x1; x += 0.145) { const y = 2.46 - j * (1.45 / rows); b.look(BRASS, () => b.rod([x, y, 0.03], [x, y + 0.008, 0.06], 0.005, { sides: 5 })); if (roll() < 0.8) b.at([x, y, 0.03], 0, () => key(b, 0.1 + roll() * 0.08, ["#d9a441", "#9aa1a3", "#c77b45", "#7d7461"][Math.floor(roll() * 4)])); } };
  b.at([0.66, 0, 5], Math.PI, () => board(-1.22, 1.3, 7));
  b.at([2, 0, 3.98], -Math.PI / 2, () => board(-0.7, 0.7, 7));
  b.at([0.3, 0, 3.55], 0, () => { b.look({ ...OAK, tint: "#7c5230", gloss: 0.7 }, () => { b.box([-0.95, 0, -0.26], [0.95, 0.92, 0.26]); b.box([-1.0, 0.92, -0.32], [1.0, 0.97, 0.32]); for (const x of [-0.48, 0, 0.48]) b.box([x - 0.2, 0.14, -0.276], [x + 0.2, 0.8, -0.26], { quiet: true }); }); b.look(BRASS, () => { b.lathe([0.55, 0.97, -0.05], [[0.07, 0], [0.06, 0.03], [0.012, 0.06], [0.014, 0.08]], { sides: 18 }); }); b.look({ paint: PAINT.score, tint: "#efe6cf", gloss: 0 }, () => { b.at([0, 0.972, 0], 0.1, () => b.sheet([-0.2, 0, 0.14], [0.4, 0, 0], [0, 0, -0.28], { uv: [0, 0, 1, 1], n: [0, 1, 0] })); }); tableLamp(b, [-0.62, 0.97, 0], { body: BRASS, shade: "#3f7f6a", wide: 0.17, tall: 0.14, glow: 0.42 }); });
  b.at([1.55, 0, 0.55], 0, () => { b.look(IRON, () => { b.box([-0.3, 0.04, -0.28], [0.3, 0.84, 0.28]); b.box([-0.26, 0.1, 0.28], [0.26, 0.78, 0.3], { quiet: true }); }); b.look(BRASS, () => { b.at([0.02, 0.46, 0.3], 0, () => disc(b, 0.07, 0, 0.03)); b.box([-0.18, 0.4, 0.3], [-0.14, 0.52, 0.34], { quiet: true }); }); });
}

function nursery(b) {
  drapes(b, "#e3b36a", WHITE);
  rug(b, 0.15, 2.7, 2.0, 2.0, "#e2e6cf");
  // A house just like this one, on a low table.
  b.at([0.75, 0, 4.55], Math.PI, () => {
    b.look({ ...WHITE, tint: "#cdd9d2" }, () => { b.box([-0.62, 0.36, -0.28], [0.62, 0.41, 0.3]); legs(b, [-0.54, 0.54], [-0.2, 0.22], 0.36, 0.026); });
    b.look({ paint: PAINT.brick, tint: "#e7c2b2", size: 0.5, gloss: 0.1 }, () => b.box([-0.3, 0.41, -0.2], [0.3, 1.5, 0.1]));
    b.look({ paint: PAINT.slate, tint: "#ffffff", size: 0.5, gloss: 0.3 }, () => b.box([-0.33, 1.5, -0.22], [0.33, 1.64, 0.12]));
    for (let j = 0; j < 9; j++) for (let i = 0; i < 5; i++) b.look({ paint: PAINT.plain, tint: j === 0 && i === 2 ? "#35534f" : "#2a2c36", gloss: 1 }, () => b.box([-0.245 + i * 0.105, 0.44 + j * 0.13, 0.1], [-0.185 + i * 0.105, 0.52 + j * 0.13, 0.104], { quiet: true }));
  });
  // The rocking horse.
  b.at([0.05, 0, 3.0], -0.7, () => {
    b.look({ paint: PAINT.plain, tint: "#e9e1cf", gloss: 0.6 }, () => { b.ball([0, 0.56, 0], 0.17, { sides: 16, squash: 0.85 }); b.pipe([[-0.26, 0.55, 0], [0.26, 0.55, 0]], 0.15, { sides: 14, quiet: false }); b.pipe([[0.24, 0.58, 0], [0.38, 0.82, 0]], 0.1, { to: 0.075, sides: 12 }); b.pipe([[0.34, 0.86, 0], [0.52, 0.78, 0]], 0.075, { to: 0.05, sides: 12 }); for (const [x, dx] of [[-0.22, -0.16], [0.22, 0.14]]) for (const z of [-0.1, 0.1]) b.pipe([[x, 0.5, z], [x + dx, 0.1, z * 1.3]], 0.04, { to: 0.025 }); });
    b.look({ paint: PAINT.cloth, tint: "#4b2f22", size: 0.2, gloss: 0 }, () => { b.pipe([[0.2, 0.72, 0], [0.3, 0.9, 0], [0.38, 0.96, 0]], 0.04); b.pipe([[-0.4, 0.58, 0], [-0.5, 0.48, 0], [-0.5, 0.3, 0]], 0.04, { to: 0.015 }); });
    b.look({ paint: PAINT.plain, tint: "#a33a32", gloss: 0.6 }, () => { for (const z of [-0.14, 0.14]) b.pipe(Array.from({ length: 9 }, (_, i) => { const t = (i - 4) / 4; return [t * 0.62, 0.05 + t * t * 0.14, z]; }), 0.024); b.slab([[-0.14, -0.14], [0.12, -0.14], [0.12, 0.14], [-0.14, 0.14]], 0.69, 0.735); });
  });
  // A small bed, and blocks.
  b.at([1.6, 0, 3.75], 0, () => { b.look({ ...WHITE, tint: "#dfe3d6" }, () => { b.box([-0.36, 0.1, -0.66], [0.36, 0.3, 0.66]); for (const z of [-0.68, 0.64]) b.box([-0.38, 0, z], [0.38, z > 0 ? 0.86 : 0.58, z + 0.04]); }); b.look({ paint: PAINT.stars, tint: "#f6e6c8", size: 0.5, gloss: 0 }, () => b.slab([[-0.37, -0.63], [0.37, -0.63], [0.37, 0.25], [-0.37, 0.25]], 0.28, 0.46)); b.look({ paint: PAINT.cloth, tint: "#f5f0e4", size: 0.4, gloss: 0 }, () => b.ball([0, 0.4, 0.43], 0.24, { sides: 12, squash: 0.35 })); });
  for (const [x, y, z, tint, a] of [[-0.55, 0, 2.3, "#c2503e", 0.3], [-0.38, 0, 2.42, "#3f7c8f", 0.9], [-0.47, 0.11, 2.36, "#d9a13c", 0.5], [1.5, 0, 0.7, "#6d9457", 0.2]]) b.look({ paint: PAINT.plain, tint, gloss: 0.5 }, () => b.at([x, y, z], a, () => b.box([-0.055, 0, -0.055], [0.055, 0.11, 0.055])));
  frame(b, [-0.35, 1.5, 4.98], 0.34, 0.3, Math.PI, { paint: PAINT.portraits, tint: "#fff6da", edge: { ...WHITE, tint: "#c98a5a" } });
  pendant(b, [0.15, 2.35, 2.6], { r: 0.17, tint: "#ffe9b4" });
}

function workshop(b) {
  drapes(b, "#6b6552", IRON);
  const bench = (x0, x1, deep) => b.look({ ...OAK, tint: "#a77d4c", gloss: 0.2 }, () => { b.box([x0, 0.82, 0.02], [x1, 0.9, deep]); for (const x of [x0 + 0.06, x1 - 0.14]) for (const z of [0.08, deep - 0.14]) b.box([x, 0, z], [x + 0.08, 0.82, z + 0.08]); b.box([x0 + 0.06, 0.2, 0.08], [x1 - 0.06, 0.24, deep - 0.08]); });
  b.at([0.6, 0, 5], Math.PI, () => {
    bench(-1.36, 1.3, 0.62);
    b.look({ ...WOOD, tint: "#8f6f49", gloss: 0.1 }, () => b.box([-1.3, 1.15, 0], [1.25, 2.25, 0.02]));
    b.look(IRON, () => { [[-1.1, 0.34], [-0.92, 0.28], [-0.74, 0.22], [0.1, 0.3], [0.3, 0.26]].forEach(([x, h]) => { b.rod([x, 2.1, 0.04], [x, 2.1 - h, 0.04], 0.012); b.box([x - 0.05, 2.04, 0.025], [x + 0.05, 2.1, 0.055], { quiet: true }); }); b.pipe(Array.from({ length: 19 }, (_, i) => { const a = (i / 18) * Math.PI * 1.9; return [-0.3 + Math.cos(a) * 0.16, 1.85 + Math.sin(a) * 0.16, 0.05]; }), 0.016); });
    b.look({ ...WOOD, tint: "#b0743c" }, () => { [[-1.1, 0.34], [-0.92, 0.28], [-0.74, 0.22]].forEach(([x, h]) => b.rod([x, 2.1 - h, 0.04], [x, 1.95 - h, 0.04], 0.018)); });
    b.look({ paint: PAINT.plan, tint: "#ffffff", gloss: 0 }, () => b.sheet([0.5, 1.26, 0.03], [0.66, 0, 0], [0, 0.86, 0], { uv: [0, 0, 1, 1], n: [0, 0, 1] }));
    // A vice, a soldering iron on its stand, and coils of wire.
    b.look({ paint: PAINT.plain, tint: "#3f5668", gloss: 0.5 }, () => { b.box([-1.18, 0.9, 0.3], [-0.98, 1.04, 0.5]); b.box([-1.2, 1.0, 0.44], [-0.96, 1.1, 0.5]); });
    b.look(COPPER, () => { for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) b.pipe(Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return [-0.5 + k * 0.28 + Math.cos(a) * 0.09, 0.915 + j * 0.018, 0.34 + Math.sin(a) * 0.09]; }), 0.01, { sides: 5 }); });
    b.at([0.95, 0.9, 0.3], 0, () => drawers(b, 0.5, 0.26, 0.2, 2, "#5f6c60", 3));
  });
  // Something heavy, with two terminals, on the floor.
  b.at([1.55, 0, 3.55], -0.2, () => { b.look({ ...WOOD, tint: "#6e4a2c", gloss: 0.3 }, () => b.box([-0.3, 0, -0.22], [0.3, 0.36, 0.22])); b.look({ paint: PAINT.plain, tint: "#9fc0b8", gloss: 1 }, () => { for (const x of [-0.15, 0.15]) b.box([x - 0.12, 0.3, -0.17], [x + 0.12, 0.56, 0.17]); }); b.look(BRASS, () => { for (const x of [-0.15, 0.15]) b.lathe([x, 0.56, 0], [[0.03, 0], [0.03, 0.05], [0.015, 0.07], [0, 0.09]], { sides: 10 }); }); b.look({ paint: PAINT.cloth, tint: "#4b3524" }, () => { for (const s of [-1, 1]) b.pipe([[s * 0.3, 0.2, -0.08], [s * 0.36, 0.26, 0], [s * 0.3, 0.2, 0.08]], 0.014); }); });
  b.at([0.2, 0, 3.5], 0, () => b.look({ ...OAK, tint: "#8c6238" }, () => { b.lathe([0, 0.56, 0], [[0.17, 0], [0.18, 0.02], [0.17, 0.05], [0, 0.05]], { sides: 18 }); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.4; b.rod([Math.cos(a) * 0.09, 0.56, Math.sin(a) * 0.09], [Math.cos(a) * 0.19, 0, Math.sin(a) * 0.19], 0.016); } }));
  b.at([1.5, 0, 0.6], 0.3, () => crate(b, 0.5, 0.4, 0.42));
  pendant(b, [0.4, 2.05, 3.7], { bowl: "#2d4f47", rod: IRON, tint: "#fff0cf", glow: 0.5 });
}

function boxroom(b) {
  drapes(b, "#77685a", IRON);
  b.at([0.85, 0, 4.45], 0.06, () => { trunk(b, 1.0, 0.52, 0.56, "#3d5560"); b.at([0.04, 0.52, 0], -0.1, () => trunk(b, 0.78, 0.3, 0.46, "#7a4a2c")); b.at([-0.02, 0.82, 0.02], 0.15, () => trunk(b, 0.56, 0.2, 0.36, "#6a3038")); });
  // The one with initials, by itself.
  b.at([0.25, 0, 3.15], -0.25, () => { trunk(b, 0.92, 0.5, 0.52, "#2f4a3c"); b.look({ paint: PAINT.plain, tint: "#e6d9b4", gloss: 0.2 }, () => { b.pipe([[-0.09, 0.3, -0.264], [-0.05, 0.18, -0.264], [-0.01, 0.3, -0.264]], 0.008, { sides: 5 }); }); });
  sheetOver(b, [1.25, 0, 3.1], [1.9, 1.15, 3.75]);
  sheetOver(b, [-0.5, 0, 4.3], [0.15, 1.5, 4.9], "#ddd5c4");
  b.at([1.9, 0, 4.1], -Math.PI / 2 + 0.05, () => { b.look({ ...BRASS, tint: "#a97d35" }, () => { b.box([-0.3, 0, 0], [0.3, 0.06, 0.05]); b.box([-0.3, 1.5, 0], [0.3, 1.58, 0.05]); for (const x of [-0.34, 0.28]) b.box([x, 0, 0], [x + 0.06, 1.58, 0.05]); }); b.look({ paint: PAINT.plain, tint: "#a9b4b6", gloss: 0.9, metal: 1 }, () => b.sheet([-0.28, 0.06, 0.03], [0.56, 0, 0], [0, 1.44, 0], { n: [0, 0, 1] })); });
  b.at([1.5, 0, 0.6], 0.5, () => { trunk(b, 0.6, 0.22, 0.4, "#8a6a3c"); b.at([0, 0.22, 0], 0.4, () => trunk(b, 0.5, 0.2, 0.34, "#4a3b56")); });
  b.at([-0.62, 0, 2.5], 0.2, () => b.look({ paint: PAINT.cloth, tint: "#c9a35f", size: 0.3, gloss: 0.2 }, () => { b.lathe([0, 0, 0], [[0.17, 0], [0.18, 0.2], [0.18, 0.21], [0, 0.22]], { sides: 20 }); }));
  hatch(b);
  pendant(b, [0.1, 2.35, 2.3], { bowl: "#4b3a2d", rod: IRON, tint: "#fff0cf", glow: 0.5 });
}

function library(b) {
  drapes(b, "#4d5b3a");
  rug(b, 0.15, 2.8, 2.2, 2.4, "#d9cfae");
  const shelves = (x0, x1, deep = 0.34) => {
    const style = { ...OAK, tint: "#6b4526", gloss: 0.6 };
    b.look(style, () => { b.box([x0, 0, 0], [x1, 0.1, deep]); b.box([x0 - 0.02, 2.72, 0], [x1 + 0.02, 2.84, deep + 0.05]); const n = Math.max(1, Math.round((x1 - x0) / 0.8)); for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; b.box([x - 0.022, 0.1, 0], [x + 0.022, 2.72, deep]); } for (let j = 1; j < 8; j++) b.box([x0, 0.1 + j * 0.3275 - 0.014, 0.02], [x1, 0.1 + j * 0.3275 + 0.014, deep - 0.01], { quiet: j % 2 === 0 }); });
    b.look({ paint: PAINT.books, tint: "#f0e6d0", gloss: 0.4, fine: 0.35 }, () => b.sheet([x0, 0.1, deep - 0.1], [x1 - x0, 0, 0], [0, 2.62, 0], { uv: [x0 / 1.31 + deep * 3, 0, x1 / 1.31 + deep * 3, 2], n: [0, 0, 1] }));
  };
  b.at([0, 0, 5], Math.PI, () => shelves(-1.64, 0.72, 0.36));
  b.at([2, 0, 0], -Math.PI / 2, () => { shelves(0.35, 1.72); shelves(3.05, 4.62); });
  const up = (t, x) => [x, t * 2.66, 4.05 + t * 0.52];
  b.look({ ...WOOD, tint: "#a46a34", gloss: 0.7 }, () => { for (const x of [0.62, 1.02]) b.pipe([up(0, x), up(1, x)], 0.022, { sides: 6, quiet: false }); for (let i = 1; i < 9; i++) b.rod(up(i / 9, 0.62), up(i / 9, 1.02), 0.014); });
  b.look(BRASS, () => b.rod([-0.72, 2.6, 4.57], [1.64, 2.6, 4.57], 0.014));
  b.at([0.1, 0, 2.95], 0.2, () => { b.look({ ...OAK, tint: "#7a4f2c", gloss: 0.8 }, () => { b.box([-0.62, 0.72, -0.36], [0.62, 0.76, 0.36]); legs(b, [-0.52, 0.52], [-0.28, 0.28], 0.72, 0.034); }); tableLamp(b, [0.3, 0.76, 0.08], { body: BRASS, shade: "#4f9a5c", wide: 0.18, tall: 0.14, glow: 0.42 }); b.look({ paint: PAINT.score, tint: "#f6eeda", gloss: 0 }, () => { for (const s of [-1, 1]) b.sheet([-0.18 + (s < 0 ? -0.16 : 0), 0.785 + (s < 0 ? 0 : 0.0), 0.12], [0.16, 0, 0], [0, 0, -0.24], { uv: [0, 0, 1, 1], n: [0, 1, 0] }); }); b.look({ paint: PAINT.cloth, tint: "#5a2a26", size: 0.2, gloss: 0.3 }, () => b.box([-0.35, 0.76, -0.13], [0.0, 0.78, 0.13])); });
  b.at([0.0, 0, 3.72], 0.1, () => chair(b, { seat: "#3f5b34" }));
}

// Under the front hall. Its window was bricked up, and the boards are still there.
function cellar(b) {
  b.look({ paint: PAINT.brick, tint: "#8f7f72", size: 1, gloss: 0 }, () => b.box([-0.95, 0.2, 0.002], [0.95, 2.85, 0.02]));
  b.look({ ...WOOD, tint: "#7a5f43", gloss: 0.1 }, () => { for (const y of [0.5, 1.05, 1.6, 2.15]) b.at([0, y, 0.02], 0, () => b.box([-1.0, 0, 0], [1.0, 0.2, 0.03])); });
  // The fuse board, on the back wall.
  b.at([0.55, 0, 4.99], Math.PI, () => {
    b.look({ ...WOOD, tint: "#4f3420", gloss: 0.5 }, () => b.box([-0.95, 0.85, 0], [0.95, 2.25, 0.07]));
    b.look({ paint: PAINT.stone, tint: "#3d4245", size: 0.9, gloss: 0.5 }, () => b.box([-0.88, 0.92, 0.07], [0.88, 2.18, 0.09]));
    b.look({ paint: PAINT.plain, tint: "#ece4d2", gloss: 0.9 }, () => { for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) b.box([-0.78 + i * 0.15, 1.02 + j * 0.27, 0.09], [-0.68 + i * 0.15, 1.2 + j * 0.27, 0.13]); });
    b.look(BRASS, () => { for (let j = 0; j < 3; j++) b.rod([-0.84, 0.98 + j * 0.27, 0.1], [0.3, 0.98 + j * 0.27, 0.1], 0.01); b.pipe([[0.62, 1.0, 0.1], [0.62, 1.0, 0.24], [0.62, 1.34, 0.3]], 0.018); });
    b.look({ paint: PAINT.plain, tint: "#8a2e26", gloss: 0.7 }, () => b.ball([0.62, 1.38, 0.3], 0.045, { sides: 12 }));
    b.look({ paint: PAINT.dial, tint: "#ffffff", gloss: 0.6 }, () => { for (const x of [0.42, 0.72]) b.sheet([x - 0.13, 1.72, 0.1], [0.26, 0, 0], [0, 0.26, 0], { uv: [0, 0, 1, 1], n: [0, 0, 1] }); });
    b.look(IRON, () => { for (let i = 0; i < 5; i++) b.rod([-0.7 + i * 0.24, 2.25, 0.04], [-0.7 + i * 0.24, HIGH, 0.04], 0.016, { quiet: false }); });
  });
  // A cage that's locked, and what's on its shelf.
  b.at([2, 0, 3.95], -Math.PI / 2, () => {
    b.look(IRON, () => { for (let i = 0; i <= 12; i++) b.rod([-0.7 + i * 0.1167, 0, 0.62], [-0.7 + i * 0.1167, 2.2, 0.62], 0.011); for (let i = 1; i < 5; i++) for (const x of [-0.7, 0.7]) b.rod([x, 0, i * 0.13], [x, 2.2, i * 0.13], 0.011); for (const y of [0.05, 1.1, 2.2]) { b.rod([-0.7, y, 0.62], [0.7, y, 0.62], 0.016); for (const x of [-0.7, 0.7]) b.rod([x, y, 0], [x, y, 0.62], 0.016); } });
    b.look(BRASS, () => { b.box([-0.05, 1.0, 0.63], [0.05, 1.12, 0.67], { quiet: true }); });
    b.look({ ...WOOD, tint: "#6b5138" }, () => b.box([-0.66, 0.9, 0.04], [0.66, 0.94, 0.56]));
    b.at([0.1, 0.94, 0.3], 0.2, () => crate(b, 0.5, 0.3, 0.34, "#8f7350"));
  });
  // Where the dumb waiter comes down, its floor wider than any of the hatches.
  b.at([-2, 0, 0.82], Math.PI / 2, () => {
    b.look({ ...WHITE, tint: "#9d8f74", gloss: 0.3 }, () => { for (const s of [-1, 1]) b.box([s * 0.52 - 0.05, 0, 0], [s * 0.52 + 0.05, 1.7, 0.07]); b.box([-0.57, 1.64, 0], [0.57, 1.78, 0.08]); });
    b.look({ paint: PAINT.plain, tint: "#0d0b0a", gloss: 0 }, () => b.box([-0.47, 0.12, 0], [0.47, 1.64, 0.008], { quiet: true }));
    b.look({ ...OAK, tint: "#6f5234" }, () => b.box([-0.5, 0, 0], [0.5, 0.12, 0.5]));
    b.look({ paint: PAINT.cloth, tint: "#c9b48a", size: 0.1, gloss: 0 }, () => { for (const x of [-0.3, 0.3]) b.rod([x, 0.12, 0.02], [x, 1.64, 0.02], 0.009); });
  });
  b.at([0.2, 0, 2.9], 0.3, () => { b.look({ ...OAK, tint: "#7f5f3d" }, () => { b.box([-0.5, 0.7, -0.3], [0.5, 0.74, 0.3]); legs(b, [-0.43, 0.43], [-0.23, 0.23], 0.7, 0.03); }); b.look({ paint: PAINT.score, tint: "#e9dcbb", gloss: 0 }, () => b.at([-0.1, 0.742, 0], 0.3, () => b.sheet([-0.1, 0, 0.14], [0.2, 0, 0], [0, 0, -0.28], { uv: [0, 0, 1, 1], n: [0, 1, 0] }))); });
  b.at([1.5, 0, 0.6], 0.2, () => crate(b, 0.5, 0.45, 0.42, "#8d7048"));
  pendant(b, [0.3, 2.3, 2.9], { bowl: "#3a3d39", rod: IRON, tint: "#fff0cf", glow: 0.5 });
}

// Each room's furniture, by its name in deck.js, and the cellar's.
export const FURNISH = { hall, corridor, stairs, backstairs, landing, ladder, linen, bedroom, kitchen, store, bathroom, laundry, music, study, dining, gallery, plants, keys: keyroom, nursery, workshop, boxroom, library, cellar };
