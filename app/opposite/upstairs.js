// The furniture of the rooms that come with the climb. See furniture.js for how a room's laid
// out and what has to stay clear.
import { PAINT } from "./paint.js";
import { BRASS, COPPER, EBONY, HIGH, IRON, MAHOGANY, OAK, WHITE, WOOD, chair, crate, disc, drapes, drawers, folded, frame, hatch, jars, legs, pendant, rack, rug, sideTable, tableLamp, trunk } from "./pieces.js";
import { sampler } from "./under.js";

const plain = (tint, gloss = 0.5) => ({ paint: PAINT.plain, tint, gloss });
const cloth = (tint, size = 0.5) => ({ paint: PAINT.cloth, tint, size, gloss: 0 });
// A ring of points, for hoops and wheels that stand facing +z.
const ring = (r, z = 0, n = 24, [x, y] = [0, 0]) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI * 2; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; });

function larder(b) {
  hatch(b);
  drapes(b, "#c9cdb8", WHITE);
  const pale = { ...WHITE, tint: "#cfc7b0", gloss: 0.35 };
  // A marble slab along the back, and shelves over it.
  b.at([0.62, 0, 5], Math.PI, () => {
    b.look(pale, () => { for (const x of [-1.3, -0.45, 0.4, 1.25]) b.box([x, 0, 0.04], [x + 0.06, 0.84, 0.5]); b.box([-1.3, 0.34, 0.04], [1.31, 0.37, 0.5]); });
    b.look({ paint: PAINT.stone, tint: "#f4f2ec", size: 1.4, gloss: 0.95 }, () => b.box([-1.34, 0.84, 0], [1.34, 0.9, 0.56]));
    b.look(pale, () => { for (const y of [1.42, 1.86, 2.3]) { b.box([-1.3, y, 0], [1.3, y + 0.03, 0.3]); for (const x of [-1.15, 0, 1.12]) b.box([x, y - 0.14, 0.01], [x + 0.03, y, 0.22], { quiet: true }); } });
    jars(b, -1.26, 0.1, 1.45, 0.16, 0.3, 11); jars(b, -1.26, 1.26, 1.89, 0.16, 0.34, 12); jars(b, 0.2, 1.26, 2.33, 0.16, 0.3, 13);
    // Cheese under its cloth, a loaf, eggs in a bowl, a pie.
    b.look({ paint: PAINT.stone, tint: "#e8c063", size: 0.5, gloss: 0.2 }, () => { b.lathe([-0.75, 0.92, 0.28], [[0.17, 0], [0.18, 0.05], [0.17, 0.1], [0, 0.1]], { sides: 22, arc: 5.3, from: 1.9 }); b.at([-0.52, 0.92, 0.4], 0.5, () => b.slab([[0, 0], [0.16, 0.04], [0.15, -0.05]], 0, 0.1)); });
    b.look({ ...OAK, tint: "#8d673f" }, () => b.box([-1.0, 0.9, 0.06], [-0.34, 0.92, 0.5]));
    b.look({ paint: PAINT.stone, tint: "#b8732f", size: 0.4, gloss: 0.15 }, () => { b.at([-0.15, 0.96, 0.27], 0.3, () => { b.ball([-0.08, 0, 0], 0.1, { sides: 14, squash: 0.75 }); b.ball([0.08, 0, 0], 0.1, { sides: 14, squash: 0.75 }); }); b.lathe([0.95, 0.91, 0.28], [[0.12, 0], [0.16, 0.05], [0.15, 0.07], [0, 0.09]], { sides: 20 }); });
    b.look(plain("#3b6d8f", 1), () => b.lathe([0.42, 0.9, 0.27], [[0.06, 0], [0.13, 0.04], [0.16, 0.1], [0.15, 0.1], [0, 0.04]], { sides: 20 }));
    b.look(plain("#ead6bb", 0.4), () => { for (const [x, z] of [[0.37, 0.25], [0.46, 0.23], [0.43, 0.32], [0.5, 0.3]]) b.ball([x, 0.99, z], 0.035, { sides: 10, squash: 1.2, quiet: true }); });
    b.look(cloth("#cbb98f", 0.25), () => { for (const [x, r] of [[-1.05, 0.2], [0.05, 0.19], [0.8, 0.17]]) b.lathe([x, 0.37, 0.27], [[r, 0], [r * 1.06, r], [r * 0.9, r * 1.7], [r * 0.35, r * 1.95], [r * 0.5, r * 2.2]], { sides: 16 }); });
  });
  b.at([2, 0, 3.72], -Math.PI / 2, () => rack(b, -0.6, 0.6, { deep: 0.36, high: 2.3, rows: 5, style: pale, each: (y, h, j) => jars(b, -0.56, 0.56, y, 0.18, h, j + 71) }));
  // What hangs from the beam.
  b.look(IRON, () => { b.rod([-0.5, 2.66, 2.7], [1.3, 2.66, 2.7], 0.014); for (const x of [-0.45, 1.25]) b.rod([x, 2.66, 2.7], [x, HIGH, 2.7], 0.008); for (const x of [-0.25, 0.9, 1.15]) b.rod([x, 2.5, 2.7], [x, 2.66, 2.7], 0.006); });
  b.look({ paint: PAINT.stone, tint: "#a9684a", size: 0.6, gloss: 0.3 }, () => { b.lathe([-0.25, 2.02, 2.7], [[0.01, 0], [0.07, 0.02], [0.115, 0.07], [0.14, 0.14], [0.148, 0.21], [0.135, 0.28], [0.1, 0.35], [0.06, 0.41], [0.035, 0.46], [0.028, 0.52]], { sides: 22 }); });
  b.look(plain("#d9c48c", 0.5), () => { for (const [x, k] of [[0.9, 0], [1.15, 1]]) for (let i = 0; i < 9; i++) b.ball([x + Math.cos(i * 2.2 + k) * 0.05, 2.46 - i * 0.055, 2.7 + Math.sin(i * 2.2 + k) * 0.05], 0.042, { sides: 9, quiet: true }); });
  b.at([0.1, 0, 2.5], 0.12, () => crate(b, 0.62, 0.36, 0.42));
  b.look(plain("#a8432f", 0.7), () => { for (let i = 0; i < 9; i++) b.ball([-0.1 + (i % 4) * 0.13, 0.39, 2.4 + Math.floor(i / 4) * 0.12], 0.06, { sides: 10, quiet: true }); });
  b.at([1.5, 0, 0.6], 0.3, () => b.look({ ...WOOD, tint: "#8a5f38" }, () => b.lathe([0, 0, 0], [[0.2, 0], [0.25, 0.2], [0.25, 0.36], [0.2, 0.56], [0.17, 0.56], [0, 0.52]], { sides: 18 })));
  pendant(b, [0.1, 2.35, 3.55], { bowl: "#e9e4d4", tint: "#fff0cf", glow: 0.5 });
}

function sewing(b) {
  sampler(b, 1);
  drapes(b, "#b06a6f");
  rug(b, 0.15, 2.8, 1.9, 2.1, "#e9dccf");
  // The machine, on its table over an iron treadle.
  b.at([0.25, 0, 3.0], 0.12, () => {
    b.look({ ...OAK, tint: "#9a6638", gloss: 0.75 }, () => { b.box([-0.58, 0.72, -0.26], [0.58, 0.76, 0.26]); for (const s of [-1, 1]) b.box([s * 0.47 - 0.1, 0.56, -0.24], [s * 0.47 + 0.1, 0.72, 0.24]); });
    b.look(IRON, () => {
      for (const s of [-1, 1]) { b.pipe([[s * 0.5, 0, -0.22], [s * 0.42, 0.3, -0.05], [s * 0.5, 0.56, -0.2]], 0.014); b.pipe([[s * 0.5, 0, 0.22], [s * 0.42, 0.3, 0.05], [s * 0.5, 0.56, 0.2]], 0.014); b.rod([s * 0.5, 0.02, -0.22], [s * 0.5, 0.02, 0.22], 0.014); }
      b.rod([-0.45, 0.28, 0], [0.45, 0.28, 0], 0.012);
      b.box([-0.2, 0.1, -0.15], [0.16, 0.125, 0.15]);
      b.at([0.34, 0.36, 0], Math.PI / 2, () => { b.pipe(ring(0.16), 0.013, { sides: 6 }); for (let i = 0; i < 6; i++) b.rod([0, 0, 0], [Math.cos(i * 1.047) * 0.16, Math.sin(i * 1.047) * 0.16, 0], 0.005); });
    });
    b.look({ ...EBONY, gloss: 0.9 }, () => { b.box([-0.22, 0.76, -0.09], [0.24, 0.79, 0.09]); b.pipe([[0.19, 0.79, 0], [0.19, 1.0, 0], [0.13, 1.06, 0], [-0.14, 1.06, 0], [-0.17, 1.0, 0]], 0.045, { sides: 12 }); b.rod([-0.17, 0.82, 0], [-0.17, 1.0, 0], 0.022); });
    b.look(BRASS, () => { b.at([0.27, 1.0, 0], Math.PI / 2, () => disc(b, 0.075, -0.012, 0.012)); b.at([0, 1.06, -0.047], Math.PI, () => disc(b, 0.022, 0, 0.004)); b.rod([-0.17, 0.79, 0], [-0.17, 0.83, 0], 0.004); });
    b.look(cloth("#4f7f86", 0.35), () => { b.slab([[-0.5, -0.2], [0.1, -0.22], [0.08, 0.2], [-0.52, 0.17]], 0.792, 0.8, { quiet: true }); b.at([-0.56, 0.5, 0.0], 0, () => b.slab([[-0.02, -0.17], [0.03, -0.19], [0.03, 0.16], [-0.02, 0.15]], 0, 0.3)); });
    b.look(plain("#c2503e"), () => b.lathe([0.12, 1.1, 0], [[0.024, 0], [0.016, 0.01], [0.016, 0.045], [0.024, 0.055]], { sides: 10, quiet: true }));
  });
  b.at([0.2, 0, 3.72], 0.1, () => chair(b, { seat: "#b06a6f" }));
  // Somebody's frock on a stand.
  b.at([1.5, 0, 3.45], -0.5, () => {
    b.look(MAHOGANY, () => { b.lathe([0, 0, 0], [[0.05, 0.06], [0.025, 0.3], [0.025, 0.8]], { sides: 10 }); for (let i = 0; i < 3; i++) { const a = i * 2.094; b.pipe([[0, 0.2, 0], [Math.cos(a) * 0.16, 0.12, Math.sin(a) * 0.16], [Math.cos(a) * 0.24, 0.015, Math.sin(a) * 0.24]], 0.016); } b.ball([0, 1.56, 0], 0.035, { sides: 10, quiet: true }); });
    b.look(cloth("#d8c8a8", 0.4), () => b.lathe([0, 1.0, 0], [[0.13, 0], [0.12, 0.08], [0.17, 0.26], [0.15, 0.4], [0.06, 0.46], [0.05, 0.53], [0, 0.54]], { sides: 20 }));
    b.look({ paint: PAINT.sprigs, tint: "#9fc2c0", size: 0.5, gloss: 0 }, () => b.lathe([0, 0.34, 0], [[0.38, 0], [0.33, 0.16], [0.2, 0.52], [0.135, 0.7], [0.14, 0.74]], { sides: 26 }));
  });
  // Cloth by the bolt.
  b.at([0.62, 0, 5], Math.PI, () => {
    rack(b, -1.34, 0.9, { deep: 0.42, high: 1.72, rows: 4, each: (y, h, j) => { const hue = ["#a8433c", "#3f6f72", "#d9b25f", "#7b5d86", "#e3d3bd", "#55713f", "#c98a5a", "#2f4a63"]; for (let i = 0; i < 9; i++) b.look({ ...cloth(hue[(i * 3 + j * 5) % 8], 0.3) }, () => b.at([-1.18 + i * 0.235, y + 0.09, 0.02], 0, () => { b.rod([0, 0, 0], [0, 0, 0.38], 0.075, { quiet: false }); disc(b, 0.075, 0.375, 0.381); if ((i + j) % 3) { b.rod([0.1, 0.125, 0], [0.1, 0.125, 0.37], 0.06); b.at([0.1, 0.125, 0], 0, () => disc(b, 0.06, 0.365, 0.371)); } })); } });
  });
  b.at([1.62, 0, 4.55], -0.4, () => { sideTable(b, 0.24, 0.7); b.at([0, 0.7, 0], 0, () => tableLamp(b, [0, 0, 0], { body: plain("#a8433c", 1), shade: "#f3d2b0", wide: 0.17, tall: 0.18, glow: 0.34 })); });
  b.at([1.55, 0, 0.55], 0.2, () => { drawers(b, 0.72, 0.8, 0.36, 4, "#84532e"); folded(b, -0.34, 0.1, 0.83, 0.03, 0.3, 0.2, 5); });
  frame(b, [0.9, 2.2, 4.98], 0.8, 0.55, Math.PI, { tint: "#f6e3da" });
}

function billiard(b) {
  drapes(b, "#3e5a43");
  // The table, with its pockets.
  b.at([0.12, 0, 3.05], 0, () => {
    const [w, l] = [0.62, 1.12];
    b.look({ ...MAHOGANY, tint: "#5f2f1b", gloss: 0.85 }, () => {
      for (const s of [-1, 1]) { b.box([s * w - 0.07, 0.7, -l - 0.07], [s * w + 0.07, 0.84, l + 0.07]); b.box([-w, 0.7, s * l - 0.07], [w, 0.84, s * l + 0.07]); }
      b.box([-w + 0.05, 0.6, -l + 0.05], [w - 0.05, 0.76, l - 0.05]);
      for (const x of [-0.5, 0.5]) for (const z of [-0.98, 0, 0.98]) b.lathe([x, 0, z], [[0.05, 0], [0.065, 0.05], [0.05, 0.12], [0.085, 0.4], [0.06, 0.5], [0.08, 0.62]], { sides: 12 });
    });
    b.look({ ...cloth("#2f7a4c", 0.5) }, () => { b.box([-w + 0.05, 0.76, -l + 0.05], [w - 0.05, 0.78, l - 0.05]); for (const s of [-1, 1]) { b.box([s * (w - 0.065) - 0.03, 0.78, -l + 0.12], [s * (w - 0.065) + 0.03, 0.825, l - 0.12]); b.box([-w + 0.12, 0.78, s * (l - 0.065) - 0.03], [w - 0.12, 0.825, s * (l - 0.065) + 0.03]); } });
    b.look(EBONY, () => { for (const x of [-w, w]) for (const z of [-l, 0, l]) b.at([x * (z ? 0.96 : 1), 0.843, z * 0.96], 0, () => b.lathe([0, 0, 0], [[0.062, 0], [0, 0.001]], { sides: 18, quiet: true })); });
    b.look(BRASS, () => { for (const x of [-w, w]) for (const z of [-l, 0, l]) b.pipe(Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return [x * (z ? 0.96 : 1) + Math.cos(a) * 0.066, 0.845, z * 0.96 + Math.sin(a) * 0.066]; }), 0.007, { sides: 5 }); });
    for (const [x, z, tint] of [[-0.18, -0.35, "#f3ecd8"], [0.14, 0.1, "#b3261e"], [0.05, 0.42, "#d9a72e"], [-0.24, 0.62, "#b3261e"], [0.3, 0.72, "#2e5ea8"], [-0.02, 0.8, "#b3261e"]]) b.look(plain(tint, 1), () => b.ball([x, 0.807, z], 0.027, { sides: 12, quiet: true }));
    b.look({ ...WOOD, tint: "#c99a5c", gloss: 0.7 }, () => b.pipe([[0.34, 0.86, -1.1], [-0.1, 0.83, 0.1]], 0.014, { to: 0.006 }));
  });
  // Cues on the wall, and the score.
  b.at([2, 0, 3.72], -Math.PI / 2, () => {
    b.look(MAHOGANY, () => { b.box([-0.5, 0.3, 0], [0.5, 0.38, 0.12]); b.box([-0.5, 1.5, 0], [0.5, 1.58, 0.07]); });
    for (let i = 0; i < 6; i++) { b.look({ ...WOOD, tint: i % 2 ? "#c99a5c" : "#a86d3a", gloss: 0.7 }, () => b.pipe([[-0.4 + i * 0.16, 0.38, 0.07], [-0.4 + i * 0.16, 1.72, 0.06]], 0.016, { to: 0.007 })); b.look(EBONY, () => b.rod([-0.4 + i * 0.16, 0.38, 0.07], [-0.4 + i * 0.16, 0.62, 0.069], 0.0175)); }
  });
  b.at([0.62, 1.45, 4.98], Math.PI, () => {
    b.look({ ...MAHOGANY, tint: "#54301c" }, () => b.box([-0.62, 0, 0], [0.62, 0.5, 0.05]));
    b.look(plain("#efe4c8", 0.3), () => { for (const y of [0.1, 0.3]) b.box([-0.54, y, 0.05], [0.54, y + 0.09, 0.056], { quiet: true }); });
    b.look(BRASS, () => { for (const [x, y] of [[-0.2, 0.145], [0.31, 0.345]]) b.box([x, y - 0.06, 0.056], [x + 0.025, y + 0.06, 0.07], { quiet: true }); b.rod([-0.56, 0.24, 0.06], [0.56, 0.24, 0.06], 0.006); });
  });
  b.at([0.75, 0, 4.72], Math.PI, () => { b.look({ ...MAHOGANY }, () => { legs(b, [-0.7, 0.7], [-0.12, 0.14], 0.42, 0.024); b.box([-0.78, 0.38, -0.18], [0.78, 0.43, 0.2]); }); b.look({ ...cloth("#6a2d2a", 0.4), gloss: 0.3 }, () => b.box([-0.76, 0.43, -0.16], [0.76, 0.5, 0.18])); });
  // A long light, low over the cloth.
  b.look({ ...BRASS, shade: true }, () => { for (const z of [2.55, 3.55]) b.rod([0.12, 1.98, z], [0.12, HIGH, z], 0.009); b.rod([0.12, 2.0, 2.35], [0.12, 2.0, 3.75], 0.014); });
  for (const z of [2.55, 3.05, 3.55]) { b.look({ ...plain("#1f5138", 0.7), shade: true }, () => b.lathe([0.12, 1.82, z], [[0.2, 0], [0.17, 0.06], [0.07, 0.14], [0.03, 0.17]], { sides: 24, quiet: true })); b.look({ ...plain("#fff0cf"), glow: 0.5, shade: true }, () => b.ball([0.12, 1.845, z], 0.045, { sides: 10, quiet: true })); }
  b.at([1.6, 0, 0.55], -0.6, () => chair(b, { seat: "#6a2d2a" }));
}

// A telephone exchange, for a house with one telephone.
function switchroom(b) {
  drapes(b, "#4f6572", IRON);
  const cabinet = (w) => {
    b.look({ ...OAK, tint: "#7b4c2a", gloss: 0.7 }, () => {
      b.box([-w, 0, 0], [w, 0.72, 0.42]);
      b.box([-w, 0.72, 0], [w, 0.77, 0.66]);
      for (const s of [-1, 1]) b.box([s * w - 0.03, 0.77, 0], [s * w + 0.03, 2.05, 0.34]);
      b.box([-w - 0.05, 2.05, 0], [w + 0.05, 2.14, 0.38]);
      b.box([-w, 0.77, 0], [w, 2.05, 0.2]);
      b.box([-w + 0.04, 0.1, 0.42], [w - 0.04, 0.62, 0.435], { quiet: true });
    });
    b.look({ ...EBONY, tint: "#1b1a19", gloss: 0.6 }, () => b.box([-w + 0.05, 0.98, 0.2], [w - 0.05, 1.98, 0.215], { quiet: true }));
  };
  b.at([0.5, 0, 5], Math.PI, () => {
    cabinet(1.02);
    b.look(BRASS, () => { for (let j = 0; j < 9; j++) for (let i = 0; i < 20; i++) b.at([-0.9 + i * 0.0947, 1.05 + j * 0.1, 0.215], 0, () => disc(b, 0.014, 0, 0.006)); });
    b.look({ ...plain("#ffcf7a"), glow: 0.9 }, () => b.ball([0.235, 1.9, 0.222], 0.016, { sides: 8, quiet: true }));
    b.look(plain("#7d5b33", 0.9), () => { for (let i = 0; i < 20; i++) if (i !== 12) b.ball([-0.9 + i * 0.0947, 1.9, 0.22], 0.011, { sides: 7, quiet: true }); });
    // Cords, plugged in here and there, and the rest standing in their shelf.
    const cord = (x0, x1, y1, tint) => { b.look(cloth(tint, 0.1), () => b.pipe([[x0, 0.78, 0.5], [x0, 0.9, 0.5], [(x0 + x1) / 2, Math.min(0.98, y1 - 0.12), 0.42], [x1, y1 - 0.02, 0.3], [x1, y1, 0.24]], 0.009, { sides: 6 })); b.look(BRASS, () => b.rod([x1, y1, 0.215], [x1, y1, 0.27], 0.012)); };
    cord(-0.7, -0.33, 1.45, "#a8433c"); cord(-0.45, -0.806, 1.65, "#3f6f72"); cord(0.1, 0.52, 1.35, "#a8433c"); cord(0.5, 0.05, 1.55, "#3f6f72"); cord(0.72, 0.805, 1.75, "#c9a04a");
    for (let i = 0; i < 9; i++) { b.look(cloth(i % 2 ? "#a8433c" : "#3f6f72", 0.1), () => b.rod([-0.85 + i * 0.21, 0.77, 0.58], [-0.85 + i * 0.21, 0.8, 0.58], 0.012)); b.look(BRASS, () => b.rod([-0.85 + i * 0.21, 0.8, 0.58], [-0.85 + i * 0.21, 0.87, 0.58], 0.009)); }
    // A headset.
    b.look(EBONY, () => { b.pipe(Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * Math.PI; return [0.28 + Math.cos(a) * 0.1, 0.8 + Math.sin(a) * 0.03, 0.42 + Math.sin(a) * 0.12]; }), 0.008); for (const x of [0.18, 0.38]) b.lathe([x, 0.775, 0.42], [[0.04, 0], [0.04, 0.03], [0, 0.035]], { sides: 12 }); });
  });
  b.at([0.3, 0, 3.72], 0.25, () => { b.look(IRON, () => { b.lathe([0, 0, 0], [[0.03, 0.08], [0.025, 0.56]], { sides: 10 }); for (let i = 0; i < 4; i++) b.rod([0, 0.12, 0], [Math.cos(i * 1.571) * 0.24, 0.015, Math.sin(i * 1.571) * 0.24], 0.016); b.pipe([[0, 0.5, 0.14], [0, 0.72, 0.22], [0, 0.95, 0.2]], 0.014); }); b.look({ ...cloth("#6b3a2a", 0.4), gloss: 0.3 }, () => { b.lathe([0, 0.56, 0], [[0.19, 0], [0.21, 0.04], [0.18, 0.08], [0, 0.085]], { sides: 22 }); b.at([0, 0.86, 0.2], 0, () => b.box([-0.16, 0, -0.02], [0.16, 0.2, 0.025])); }); });
  // Relays by the hundred, behind glass.
  b.at([2, 0, 3.78], -Math.PI / 2, () => {
    b.look({ ...WHITE, tint: "#5f7178", gloss: 0.5 }, () => { b.box([-0.62, 0, 0], [0.62, 0.3, 0.34]); for (const x of [-0.62, -0.02, 0.58]) b.box([x, 0.3, 0], [x + 0.04, 2.2, 0.34]); b.box([-0.66, 2.2, 0], [0.66, 2.3, 0.38]); b.box([-0.6, 0.3, 0], [0.6, 2.2, 0.02], { quiet: true }); });
    b.look(COPPER, () => { for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const x = -0.51 + i * 0.133 + (i > 3 ? 0.05 : 0); b.rod([x, 0.45 + j * 0.22, 0.04], [x, 0.45 + j * 0.22, 0.2], 0.034); } });
    b.look(plain("#e9dfc8", 0.6), () => { for (let j = 0; j < 8; j++) for (const x of [-0.58, 0.02]) b.box([x, 0.53 + j * 0.22, 0.02], [x + 0.56, 0.545 + j * 0.22, 0.24], { quiet: true }); });
  });
  b.at([1.55, 0, 0.55], 0.1, () => { drawers(b, 0.7, 0.9, 0.4, 5, "#68727a", 2); b.look(cloth("#33405a", 0.3), () => { b.at([0.1, 0.93, 0.18], 0.2, () => { b.box([-0.14, 0, -0.1], [0.14, 0.05, 0.1]); }); }); });
  pendant(b, [0.1, 2.3, 3.0], { bowl: "#3c4f58", rod: IRON, tint: "#fff0cf", glow: 0.5 });
}

function darkroom(b) {
  drapes(b, "#1c1a1e", IRON);
  const bench = { ...OAK, tint: "#5b4633", gloss: 0.35 };
  b.at([0.62, 0, 5], Math.PI, () => {
    b.look(bench, () => { b.box([-1.34, 0.84, 0], [1.34, 0.9, 0.62]); for (const x of [-1.3, -0.1, 1.24]) for (const z of [0.06, 0.52]) b.box([x, 0, z], [x + 0.06, 0.84, z + 0.06]); b.box([-1.28, 0.3, 0.06], [1.28, 0.33, 0.56]); });
    // Three trays, and what's in the middle one.
    for (const [x, tint] of [[-0.72, "#d8d4c8"], [-0.1, "#b9473a"], [0.52, "#e9e5da"]]) {
      b.look(plain(tint, 0.9), () => { b.box([x - 0.26, 0.9, 0.12], [x + 0.26, 0.91, 0.54]); for (const s of [-1, 1]) { b.box([x + s * 0.26 - 0.01, 0.9, 0.12], [x + s * 0.26 + 0.01, 0.97, 0.54]); b.box([x - 0.26, 0.9, 0.33 + s * 0.21 - 0.01], [x + 0.26, 0.97, 0.33 + s * 0.21 + 0.01]); } });
      b.look({ ...plain("#2a2322", 1) }, () => b.sheet([x - 0.25, 0.945, 0.53], [0.5, 0, 0], [0, 0, -0.4], { n: [0, 1, 0] }));
    }
    b.look({ paint: PAINT.street, tint: "#e6ded0", gloss: 0.9 }, () => b.at([-0.1, 0.949, 0.33], 0.2, () => b.sheet([-0.14, 0, 0.1], [0.28, 0, 0], [0, 0, -0.2], { uv: [0.1, 0.1, 0.6, 0.5], n: [0, 1, 0] })));
    // Bottles.
    for (let i = 0; i < 8; i++) b.look(plain(["#5a3518", "#7a4a20", "#2f4a3a"][i % 3], 1), () => b.lathe([-1.18 + i * 0.16, 0.33, 0.24 + (i % 2) * 0.1], [[0.055, 0], [0.055, 0.2], [0.02, 0.26], [0.022, 0.32]], { sides: 12 }));
    b.look(bench, () => b.box([-1.3, 1.62, 0], [1.3, 1.65, 0.24]));
    for (let i = 0; i < 9; i++) b.look(plain(["#5a3518", "#3a3f45", "#8a6a38"][(i * 2) % 3], 1), () => b.lathe([-1.15 + i * 0.2, 1.65, 0.12], [[0.05, 0], [0.05, 0.16 + (i % 3) * 0.03], [0.018, 0.22 + (i % 3) * 0.03], [0.02, 0.27 + (i % 3) * 0.03]], { sides: 10, quiet: true }));
  });
  // The enlarger.
  b.at([1.62, 0, 3.55], -Math.PI / 2, () => {
    b.look(bench, () => { b.box([-0.4, 0.8, -0.28], [0.4, 0.85, 0.34]); legs(b, [-0.33, 0.33], [-0.2, 0.26], 0.8, 0.03); });
    b.look(IRON, () => { b.rod([0, 0.85, -0.2], [0, 1.75, -0.2], 0.02, { quiet: false }); b.rod([0, 1.5, -0.2], [0, 1.5, 0.05], 0.018); b.lathe([0, 1.3, 0.05], [[0.04, 0], [0.05, 0.08], [0.11, 0.18], [0.11, 0.38], [0.07, 0.46], [0.03, 0.5]], { sides: 18 }); });
    b.look(plain("#f4f0e4", 0.3), () => b.box([-0.18, 0.85, -0.08], [0.18, 0.856, 0.2], { quiet: true }));
  });
  // Prints on a line to dry.
  b.look(cloth("#b9ab92", 0.1), () => b.pipe([[-0.85, 2.16, 2.35], [0.2, 2.08, 3.0], [1.9, 2.14, 3.5]], 0.005, { sides: 5 }));
  [[-0.5, 2.1, 2.56], [-0.13, 2.07, 2.79], [0.28, 2.05, 3.02], [0.72, 2.06, 3.15], [1.16, 2.08, 3.28]].forEach(([x, y, z], i) => b.at([x, y, z], Math.PI - 0.35 + (i - 2) * 0.05, () => { b.look({ ...WOOD, tint: "#c79a62" }, () => b.box([-0.01, -0.03, -0.008], [0.01, 0.03, 0.008], { quiet: true })); b.look({ paint: [PAINT.picture, PAINT.portraits, PAINT.street][i % 3], tint: "#cfcac0", gloss: 0.6 }, () => { b.box([-0.13, -0.38, -0.002], [0.13, -0.02, 0], { quiet: true }); b.sheet([-0.12, -0.37, 0.003], [0.24, 0, 0], [0, 0.34, 0], { uv: i % 3 === 1 ? [0, 0.5, 0.5, 1] : [0.1, 0.1, 0.7, 0.9] }); }); }));
  b.at([0.1, 0, 2.55], 0.5, () => b.look({ ...OAK, tint: "#6e4f33" }, () => { b.lathe([0, 0.56, 0], [[0.17, 0], [0.18, 0.02], [0.17, 0.05], [0, 0.05]], { sides: 18 }); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.4; b.rod([Math.cos(a) * 0.09, 0.56, Math.sin(a) * 0.09], [Math.cos(a) * 0.19, 0, Math.sin(a) * 0.19], 0.016); } }));
  b.at([1.5, 0, 0.6], 0.2, () => crate(b, 0.5, 0.4, 0.4, "#6f5a42"));
  // The red light.
  b.look({ ...IRON, shade: true }, () => { b.rod([0.15, 2.3, 4.2], [0.15, HIGH, 4.2], 0.01); b.lathe([0.15, 2.3, 4.2], [[0.12, 0], [0.06, 0.06]], { sides: 20, quiet: true }); });
  b.look({ ...plain("#ff3a1e", 0.7), glow: 0.42, shade: true }, () => b.ball([0.15, 2.22, 4.2], 0.1, { sides: 18, quiet: true }));
}

function spare(b) {
  drapes(b, "#8fa08a", WHITE);
  rug(b, -0.05, 2.5, 1.5, 1.5, "#d6dfd0");
  // An iron bed, slept in and made again, with a bag on it.
  b.at([0.62, 0, 3.95], 0, () => {
    b.look({ ...WHITE, tint: "#ece6d8", gloss: 0.6 }, () => { for (const [z, h] of [[0.96, 1.12], [-0.96, 0.78]]) { b.pipe([[-0.46, 0, z], [-0.46, h - 0.1, z], [-0.36, h, z], [0.36, h, z], [0.46, h - 0.1, z], [0.46, 0, z]], 0.02); b.rod([-0.46, 0.4, z], [0.46, 0.4, z], 0.014); for (let i = 1; i < 5; i++) b.rod([-0.46 + i * 0.184, 0.4, z], [-0.46 + i * 0.184, h, z], 0.009); } });
    b.look(cloth("#f0e9db", 0.6), () => { b.box([-0.45, 0.32, -0.92], [0.45, 0.5, 0.92]); b.ball([0, 0.55, 0.68], 0.28, { sides: 14, squash: 0.34 }); });
    b.look(cloth("#7f9a86", 0.5), () => b.slab([[-0.5, -0.94], [0.5, -0.94], [0.51, 0.36], [-0.5, 0.4]], 0.28, 0.545));
    b.look({ paint: PAINT.stripe, tint: "#e9dcc4", size: 0.5, gloss: 0 }, () => b.slab([[-0.51, -0.96], [0.51, -0.96], [0.51, -0.5], [-0.51, -0.5]], 0.26, 0.565));
    b.at([-0.08, 0.55, -0.22], 0.35, () => {
      b.look({ ...cloth("#a58a58", 0.25), gloss: 0.1 }, () => { b.slab([[-0.24, -0.12], [0.24, -0.12], [0.26, 0], [0.24, 0.12], [-0.24, 0.12], [-0.26, 0]], 0, 0.24); });
      b.look({ ...cloth("#5b3a20", 0.2), gloss: 0.4 }, () => { for (const x of [-0.13, 0.13]) b.box([x - 0.015, 0, -0.126], [x + 0.015, 0.246, 0.126], { quiet: true }); b.pipe([[-0.13, 0.24, -0.05], [-0.08, 0.36, -0.05], [0.08, 0.36, -0.05], [0.13, 0.24, -0.05]], 0.01); });
    });
    b.look({ paint: PAINT.score, tint: "#f7f0de", gloss: 0 }, () => b.at([0.26, 0.555, -0.34], -0.4, () => b.sheet([-0.08, 0, 0.11], [0.16, 0, 0], [0, 0, -0.22], { uv: [0, 0, 1, 0.4], n: [0, 1, 0] })));
  });
  b.at([-0.3, 0, 4.7], 0, () => { b.look({ ...OAK, tint: "#a9743f" }, () => { b.box([-0.2, 0.54, -0.18], [0.2, 0.58, 0.18]); legs(b, [-0.16, 0.16], [-0.14, 0.14], 0.54, 0.02); }); tableLamp(b, [0, 0.58, 0.02], { body: BRASS, shade: "#c9d79a", wide: 0.15, tall: 0.17, glow: 0.2 }); });
  // A washstand, and her boots under it.
  b.at([2, 0, 3.5], -Math.PI / 2, () => {
    b.look({ ...WHITE, tint: "#dfd8c6", gloss: 0.5 }, () => { legs(b, [-0.36, 0.36], [0.08, 0.38], 0.74, 0.024); b.box([-0.42, 0.7, 0.02], [0.42, 0.76, 0.44]); b.box([-0.42, 0.76, 0.02], [0.42, 0.98, 0.04]); });
    b.look(plain("#f4f0e6", 1), () => { b.lathe([-0.08, 0.76, 0.24], [[0.07, 0], [0.14, 0.05], [0.18, 0.12], [0.17, 0.12], [0.1, 0.04], [0, 0.03]], { sides: 22 }); b.lathe([0.28, 0.76, 0.22], [[0.06, 0], [0.085, 0.08], [0.06, 0.18], [0.065, 0.24]], { sides: 16 }); });
    b.look(plain("#3b6d8f", 1), () => b.pipe(ring(0.172, 0, 20).map(([x, y]) => [x - 0.08, 0.882, y + 0.24]), 0.004, { sides: 5 }));
    b.look(plain("#3a2618", 0.4), () => { for (const x of [-0.12, 0.06]) { b.box([x - 0.05, 0, 0.12], [x + 0.05, 0.07, 0.38]); b.lathe([x, 0.05, 0.17], [[0.055, 0], [0.05, 0.2]], { sides: 10 }); } });
    b.look({ paint: PAINT.plain, tint: "#a9b4b6", gloss: 0.95, metal: 1 }, () => b.sheet([-0.22, 1.3, 0.03], [0.44, 0, 0], [0, 0.56, 0], { n: [0, 0, 1] }));
    b.look({ ...OAK, tint: "#a9743f" }, () => { for (const s of [-1, 1]) { b.box([s * 0.24 - 0.02, 1.26, 0], [s * 0.24 + 0.02, 1.9, 0.04]); b.box([-0.24, 1.58 + s * 0.3 - 0.02, 0], [0.24, 1.58 + s * 0.3 + 0.02, 0.04]); } });
  });
  // A jacket on a hook.
  b.at([1.3, 0, 4.98], Math.PI, () => { b.look(BRASS, () => b.pipe([[0, 1.72, 0], [0, 1.7, 0.07], [0, 1.76, 0.09]], 0.008)); b.look({ ...cloth("#2f4662", 0.3) }, () => { b.slab([[-0.2, 0.02], [0.2, 0.02], [0.17, 0.12], [-0.17, 0.12]], 1.02, 1.6); for (const s of [-1, 1]) b.pipe([[s * 0.17, 1.58, 0.07], [s * 0.25, 1.3, 0.08], [s * 0.24, 1.08, 0.08]], 0.055); b.slab([[-0.12, 0.03], [0.12, 0.03], [0.08, 0.11], [-0.08, 0.11]], 1.58, 1.7); }); b.look(BRASS, () => b.at([0.09, 1.42, 0.12], 0, () => disc(b, 0.02, 0, 0.005))); });
  b.at([1.55, 0, 0.55], -0.5, () => chair(b, { seat: "#8fa08a" }));
}

function school(b) {
  sampler(b, 2);
  drapes(b, "#b98a46", WHITE);
  // The board.
  b.at([0.58, 0, 4.98], Math.PI, () => {
    b.look({ ...OAK, tint: "#8d5f36", gloss: 0.5 }, () => { b.box([-1.22, 0.92, 0], [1.22, 1.0, 0.1]); b.box([-1.22, 2.1, 0], [1.22, 2.17, 0.05]); for (const s of [-1, 1]) b.box([s * 1.19 - 0.03, 1.0, 0], [s * 1.19 + 0.03, 2.1, 0.05]); });
    b.look({ paint: PAINT.chalk, tint: "#ffffff", gloss: 0.1 }, () => b.sheet([-1.16, 1.0, 0.03], [2.32, 0, 0], [0, 1.1, 0], { uv: [0, 0, 1, 1], n: [0, 0, 1] }));
    b.look(plain("#f6f2e6", 0), () => { for (const [x, a] of [[-0.6, 0.2], [-0.48, -0.1], [0.3, 0.05]]) b.at([x, 1.006, 0.07], a, () => b.rod([-0.03, 0, 0], [0.03, 0, 0], 0.006)); });
    b.look(cloth("#6d5d4c", 0.1), () => b.box([0.55, 1.0, 0.04], [0.72, 1.04, 0.09]));
  });
  // Desks in two rows, each with its bench.
  const desk = (x, z) => b.at([x, 0, z], 0, () => {
    b.look(IRON, () => { for (const s of [-1, 1]) { b.pipe([[s * 0.28, 0, -0.34], [s * 0.28, 0.06, 0], [s * 0.28, 0, 0.2]], 0.012); b.rod([s * 0.28, 0.05, 0], [s * 0.28, 0.66, 0.08], 0.014); b.rod([s * 0.28, 0.03, -0.3], [s * 0.28, 0.38, -0.34], 0.014); } });
    b.look({ ...OAK, tint: "#a56f3c", gloss: 0.55 }, () => { b.slab([[-0.32, -0.16], [0.32, -0.16], [0.32, 0.22], [-0.32, 0.22]], 0.64, 0.69); b.box([-0.32, 0.5, -0.1], [0.32, 0.64, 0.2]); b.box([-0.32, 0.38, -0.46], [0.32, 0.41, -0.22]); });
    b.look(plain("#f2ede0", 1), () => b.lathe([0.24, 0.69, 0.17], [[0.022, 0], [0.022, 0.008], [0.012, 0.008]], { sides: 12, quiet: true }));
  });
  desk(-0.42, 2.5); desk(0.5, 2.5); desk(-0.42, 3.55); desk(0.5, 3.55);
  b.look({ paint: PAINT.score, tint: "#f7f0de", gloss: 0 }, () => b.at([0.46, 0.692, 2.52], 0.15, () => b.sheet([-0.09, 0, 0.12], [0.18, 0, 0], [0, 0, -0.24], { uv: [0, 0, 1, 0.5], n: [0, 1, 0] })));
  b.look(plain("#a8432f", 0.8), () => b.ball([-0.3, 0.73, 3.6], 0.045, { sides: 12 }));
  // An abacus as high as a child, on the right.
  b.at([1.78, 0, 3.6], -Math.PI / 2, () => {
    b.look({ ...OAK, tint: "#8d5f36" }, () => { for (const s of [-1, 1]) { b.box([s * 0.42 - 0.025, 0, -0.025], [s * 0.42 + 0.025, 1.3, 0.025]); b.box([s * 0.42 - 0.03, 0, -0.16], [s * 0.42 + 0.03, 0.05, 0.16]); } b.box([-0.44, 1.28, -0.03], [0.44, 1.33, 0.03]); });
    b.look(IRON, () => { for (let j = 0; j < 7; j++) b.rod([-0.42, 0.5 + j * 0.11, 0], [0.42, 0.5 + j * 0.11, 0], 0.005); });
    for (let j = 0; j < 7; j++) for (let i = 0; i < 8; i++) b.look(plain(["#b3402f", "#d9a72e", "#3f7c8f", "#5f8a4c", "#b3402f", "#d9a72e", "#3f7c8f"][j], 0.7), () => b.ball([-0.36 + i * 0.07 + (i > (j * 3) % 7 ? 0.22 : 0), 0.5 + j * 0.11, 0], 0.034, { sides: 9, quiet: true }));
  });
  frame(b, [1.97, 2.05, 3.62], 0.9, 0.66, -Math.PI / 2, { paint: PAINT.globe, edge: { ...OAK, tint: "#8d5f36" }, tint: "#f6ecd2" });
  b.at([1.55, 0, 0.58], 0.2, () => { sideTable(b, 0.25, 0.72); b.look({ paint: PAINT.globe, tint: "#ffffff", size: 0.5, gloss: 0.7 }, () => b.ball([0, 0.95, 0], 0.15, { sides: 20 })); b.look(BRASS, () => b.lathe([0, 0.72, 0], [[0.09, 0], [0.03, 0.03], [0.015, 0.09]], { sides: 12 })); });
  pendant(b, [0.15, 2.42, 3.0], { r: 0.16 });
}

function lookout(b) {
  drapes(b, "#33415e");
  rug(b, 0.2, 2.9, 2.2, 2.2, "#aeb6cf");
  // The telescope, on three legs, aimed out of the window.
  b.at([0.3, 0, 2.55], 0, () => {
    b.look({ ...MAHOGANY, gloss: 0.8 }, () => { for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.52; b.pipe([[Math.cos(a) * 0.04, 1.14, Math.sin(a) * 0.04], [Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42]], 0.026, { to: 0.018 }); } });
    b.look(BRASS, () => {
      b.lathe([0, 1.1, 0], [[0.07, 0], [0.07, 0.05], [0.03, 0.09], [0.03, 0.18]], { sides: 18 });
      b.pipe([[0, 1.27, 0.6], [0, 1.33, 0.2], [0, 1.38, -0.12]], 0.05, { to: 0.055, sides: 18, quiet: false });
      b.pipe([[0, 1.38, -0.12], [0, 1.47, -0.72]], 0.07, { to: 0.075, sides: 20 });
      b.pipe([[0, 1.258, 0.68], [0, 1.27, 0.6]], 0.03, { sides: 14 });
      b.pipe([[0.085, 1.45, 0.05], [0.085, 1.49, -0.24]], 0.014, { sides: 10 });
      b.pipe([[0, 1.465, -0.69], [0, 1.475, -0.75]], 0.085, { sides: 22 });
    });
    b.look(EBONY, () => b.pipe([[0, 1.25, 0.73], [0, 1.258, 0.68]], 0.036, { sides: 14 }));
  });
  // Charts on a table, and more on the wall.
  b.at([0.62, 0, 4.5], Math.PI, () => {
    b.look({ ...OAK, tint: "#7a4f2c", gloss: 0.7 }, () => { b.box([-0.85, 0.74, -0.34], [0.85, 0.78, 0.36]); legs(b, [-0.75, 0.75], [-0.26, 0.28], 0.74, 0.034); });
    b.look({ paint: PAINT.stars, tint: "#8fa4d8", size: 0.6, gloss: 0 }, () => b.at([-0.2, 0.782, 0.02], 0.08, () => b.sheet([-0.42, 0, 0.28], [0.84, 0, 0], [0, 0, -0.56], { n: [0, 1, 0] })));
    b.look(BRASS, () => { b.at([-0.3, 0.786, 0.05], 0, () => { b.rod([0, 0, 0], [0.13, 0.004, 0.1], 0.006); b.rod([0, 0, 0], [0.16, 0.004, -0.03], 0.006); b.ball([0, 0.008, 0], 0.013, { sides: 8, quiet: true }); }); });
    b.look(cloth("#f2ead6", 0.2), () => { for (const [x, z, a] of [[0.42, 0.2, 0.3], [0.48, 0.1, 0.1], [0.45, 0.16, 0.2]]) b.at([x, 0.81, z], a, () => b.rod([-0.24, 0, 0], [0.24, 0, 0], 0.026)); });
    tableLamp(b, [0.62, 0.78, -0.14], { body: BRASS, shade: "#5f78b8", wide: 0.16, tall: 0.16, glow: 0.4 });
  });
  b.at([2, 0, 3.72], -Math.PI / 2, () => {
    rack(b, -0.58, 0.58, { deep: 0.3, high: 1.5, rows: 4, style: { ...MAHOGANY, tint: "#5f321d" }, each: (y, h, j) => { b.look({ paint: PAINT.books, tint: "#dfe3f0", gloss: 0.4 }, () => b.sheet([-0.54, y, 0.2], [1.08, 0, 0], [0, h, 0], { uv: [j * 0.3, 0, j * 0.3 + 0.9, 0.25], n: [0, 0, 1] })); } });
    // The sun and what goes round it.
    b.at([0, 1.5, 0.15], 0, () => { b.look(BRASS, () => { b.lathe([0, 0, 0], [[0.12, 0], [0.12, 0.02], [0.02, 0.05], [0.014, 0.3]], { sides: 16 }); b.ball([0, 0.34, 0], 0.06, { sides: 16, quiet: true }); for (const r of [0.16, 0.25, 0.34]) b.pipe(ring(r, 0, 26).map(([x, y]) => [x, 0.34 + y * 0.12, y * 0.4]), 0.004, { sides: 5 }); }); for (const [x, y, z, r, tint] of [[0.16, 0.34, 0, 0.022, "#b9a48a"], [-0.2, 0.31, -0.06, 0.03, "#4f86a8"], [0.1, 0.38, 0.13, 0.026, "#b3502f"]]) b.look(plain(tint, 0.8), () => b.ball([x, y, z], r, { sides: 10, quiet: true })); });
  });
  frame(b, [0.55, 2.06, 4.98], 1.2, 0.62, Math.PI, { paint: PAINT.plan, edge: BRASS, tint: "#dfe6f2" });
  b.at([1.55, 0, 0.55], -0.4, () => trunk(b, 0.62, 0.34, 0.4, "#33415e"));
}

// The top of the house: one clock, with two faces.
function top(b) {
  drapes(b, "#6e2c33");
  rug(b, 0.1, 2.6, 2.0, 1.6, "#e0c9c0");
  const dark = { ...MAHOGANY, tint: "#4f2414", gloss: 0.9 };
  b.at([0.6, 0, 5], Math.PI, () => {
    // From here +x is toward the door, and the room's in front at +z.
    b.look(dark, () => {
      b.box([-1.32, 0, 0], [1.32, 0.16, 0.62]);
      b.box([-1.26, 0.16, 0], [1.26, 0.74, 0.56]);
      for (const x of [-1.26, -0.04, 1.18]) b.box([x, 0.74, 0.02], [x + 0.08, 2.72, 0.5]);
      b.box([-1.26, 0.74, 0], [1.26, 2.72, 0.05]);
      b.box([-1.26, 1.52, 0.02], [1.26, 1.6, 0.5]);
      b.box([-1.34, 2.72, 0], [1.34, 2.84, 0.6]);
      b.slab([[-1.1, 0], [1.1, 0], [1.1, 0.5], [-1.1, 0.5]], 2.84, 2.92);
      for (const x of [-0.62, 0.62]) { for (const s of [-1, 1]) b.box([x + s * 0.28 - 0.26, 0.24, 0.56], [x + s * 0.28 + 0.26, 0.66, 0.575], { quiet: true }); }
    });
    b.look(BRASS, () => {
      for (const x of [-1.22, 0, 1.22]) b.lathe([x, 2.92, 0.4], [[0.05, 0], [0.07, 0.05], [0.02, 0.1], [0.05, 0.14], [0, 0.2]], { sides: 12, quiet: true });
      for (const x of [-0.62, 0.62]) { b.pipe(ring(0.47, 0.515, 36, [x, 2.14]), 0.022, { sides: 8 }); b.box([x - 0.07, 1.64, 0.5], [x + 0.07, 1.7, 0.52], { quiet: true }); }
      // The wheel that the chain goes over, and where the handle fits.
      b.at([0, 1.44, 0.3], 0, () => disc(b, 0.05, 0, 0.05));
      b.at([0, 0.98, 0.5], 0, () => { disc(b, 0.07, 0, 0.03); b.pipe([[0, 0, 0.02], [0, 0, 0.1], [0.16, 0.05, 0.11]], 0.013); });
    });
    b.look({ ...WOOD, tint: "#7d3616", gloss: 0.9 }, () => b.at([0.16, 1.03, 0.6], 0, () => b.rod([0, 0, 0], [0, 0, 0.11], 0.022, { quiet: false })));
    // Two small windows, with a number in each.
    b.look(plain("#f4ead2", 0.4), () => { for (const x of [-0.62, 0.62]) b.box([x - 0.055, 1.65, 0.52], [x + 0.055, 1.69, 0.523], { quiet: true }); });
    b.look({ ...EBONY }, () => { for (const [x, n] of [[-0.62, 1], [0.62, 2]]) for (let i = 0; i < n; i++) b.box([x - 0.004 + (i - (n - 1) / 2) * 0.018, 1.655, 0.523], [x + 0.004 + (i - (n - 1) / 2) * 0.018, 1.685, 0.525], { quiet: true }); });
  });
  // A bell, hung from the roof, and its rope.
  b.at([1.35, 0, 3.35], 0, () => { b.look({ ...WOOD, tint: "#5b3a24" }, () => b.box([-0.5, 2.96, -0.07], [0.5, 3.1, 0.07])); b.look({ ...BRASS, tint: "#b98a45" }, () => b.lathe([0, 2.44, 0], [[0.24, 0], [0.19, 0.06], [0.14, 0.22], [0.12, 0.36], [0.05, 0.43], [0.02, 0.52]], { sides: 26 })); b.look(IRON, () => b.ball([0, 2.42, 0], 0.04, { sides: 10, quiet: true })); b.look(cloth("#c9b48a", 0.1), () => b.rod([0.3, 1.2, 0], [0.3, 2.96, 0], 0.011)); });
  // Somewhere to wait.
  b.at([1.5, 0, 3.55], -0.9, () => chair(b, { seat: "#6e2c33" }));
  b.at([0.12, 0, 2.5], 0.2, () => { sideTable(b, 0.28, 0.7); tableLamp(b, [0, 0.7, 0], { body: BRASS, shade: "#f0c98a", wide: 0.18, tall: 0.18, glow: 0.36 }); });
  b.at([1.55, 0, 0.56], -0.5, () => crate(b, 0.5, 0.34, 0.4, "#7d5f42"));
}

export const UPSTAIRS = { larder, sewing, billiard, switch: switchroom, darkroom, spare, school, lookout, top };
