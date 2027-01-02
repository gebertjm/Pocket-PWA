// SPOILERS. What's under the front hall, besides what anybody would go down there for, and the
// three samplers upstairs. Each is made in its room's own measure, as in furniture.js.
import { BOARD } from "./bells.js";
import { FLAME } from "./build.js";
import { PAINT, plateUv, samplerUv } from "./paint.js";
import { BRASS, HIGH, IRON, MAHOGANY, OAK, WOOD, armchair, chair, drawers, folded, frame, legs, rug, tableLamp } from "./pieces.js";

const china = { paint: PAINT.plain, tint: "#f2ece0", gloss: 0.9 };
// Where the board hangs, as the stage has it too: how low, how far apart, and its middle.
const AT = { z: 2.55, low: 0.62, along: 0.25, up: 0.24 };

// On the window wall, to the right of the curtain.
export const sampler = (b, i) => frame(b, [1.64, 1.72, 0], 0.36, 0.48, 0, { paint: PAINT.samplers, edge: { ...WOOD, tint: "#5b3a22", gloss: 0.5 }, uv: samplerUv(i), t: 0.035 });

// The board of bells on the left wall, and the door by the cage. What hangs and swings is the
// stage's (`pieces` in stage.js).
export function bellBoard(b) {
  b.at([-2, 0, AT.z], Math.PI / 2, () => {
    b.look({ ...WOOD, tint: "#5d3f29", gloss: 0.4 }, () => b.box([-0.68, AT.low - 0.06, 0], [0.68, AT.low + 9 * AT.up + 0.06, 0.03]));
    b.look({ ...WOOD, tint: "#6a482c", gloss: 0.5 }, () => { for (const x of [-0.7, 0.66]) b.box([x, AT.low - 0.1, 0], [x + 0.04, AT.low + 9 * AT.up + 0.1, 0.05]); for (const y of [AT.low - 0.1, AT.low + 9 * AT.up + 0.06]) b.box([-0.7, y, 0], [0.7, y + 0.04, 0.05]); });
    for (const { cell, plate, polished } of BOARD) {
      const [x, y] = [((cell % 5) - 2) * AT.along, AT.low + Math.floor(cell / 5) * AT.up];
      b.look({ paint: PAINT.plates, tint: polished ? "#ffffff" : "#bcd0bd", gloss: polished ? 0.8 : 0.2, metal: 1 }, () => b.sheet([x - 0.043, y - 0.035, 0.032], [0.086, 0, 0], [0, 0.086, 0], { uv: plateUv(plate), n: [0, 0, 1] }));
    }
    // Every wire goes up to the top of it and along.
    b.look({ ...BRASS, tint: "#8a6a35", gloss: 0.4 }, () => { for (let i = 0; i < 5; i++) b.rod([(i - 2) * AT.along + 0.06, AT.low, 0.034], [(i - 2) * AT.along + 0.06, HIGH, 0.034], 0.0025, { sides: 4 }); });
  });
  b.at([2, 0, 1.95], -Math.PI / 2, () => {
    b.look({ ...WOOD, tint: "#3c2a1c", gloss: 0.3 }, () => { for (const s of [-1, 1]) b.box([s * 0.48 - 0.05, 0, 0], [s * 0.48 + 0.05, 2.03, 0.07]); b.box([-0.56, 1.96, 0], [0.56, 2.08, 0.08]); });
    b.look({ paint: PAINT.plain, tint: "#4a2b14", gloss: 0, glow: 0.07 }, () => b.box([-0.43, 0, 0], [0.43, 1.96, 0.006], { quiet: true }));
    // A plate with nothing on it.
    b.look({ ...BRASS, gloss: 0.95 }, () => b.box([-0.07, 2.2, 0], [0.07, 2.3, 0.01], { quiet: true }));
  });
}

// The housekeeper's room. It has no window, so there's a dresser where it would be.
export function keeper(b) {
  b.look({ ...WOOD, tint: "#6b5138", gloss: 0.3 }, () => b.box([-1.02, 0, 0.002], [1.02, 2.9, 0.115]));
  b.at([0, 0, 0.09], 0, () => dresserAt(b));
  // The fire, on the right.
  b.at([2, 0, 2.45], -Math.PI / 2, () => {
    b.look({ paint: PAINT.tiles, size: 0.5, tint: "#56705f", gloss: 0.8 }, () => { for (const s of [-1, 1]) b.box([s * 0.44 - 0.14, 0, 0], [s * 0.44 + 0.14, 1.0, 0.1]); b.box([-0.58, 0.82, 0], [0.58, 1.0, 0.1]); });
    b.look({ ...MAHOGANY, tint: "#4d2c1a" }, () => { for (const s of [-1, 1]) b.box([s * 0.64 - 0.07, 0, 0], [s * 0.64 + 0.07, 1.06, 0.14]); b.box([-0.8, 1.06, 0], [0.8, 1.12, 0.24]); });
    b.look({ paint: PAINT.plain, tint: "#120c0a", gloss: 0 }, () => b.box([-0.3, 0, 0], [0.3, 0.82, 0.01], { quiet: true }));
    b.look(IRON, () => { for (let i = 0; i < 7; i++) b.rod([-0.24 + i * 0.08, 0.16, 0.2], [-0.24 + i * 0.08, 0.38, 0.2], 0.01); for (const y of [0.16, 0.38]) b.rod([-0.28, y, 0.2], [0.28, y, 0.2], 0.012); b.box([-0.6, 0, 0.1], [0.6, 0.03, 0.36]); });
    b.look({ paint: PAINT.plain, tint: "#ff8a35", glow: 0.9, gloss: 0 }, () => { for (let i = 0; i < 7; i++) b.ball([-0.2 + i * 0.066, 0.22 + (i % 3) * 0.035, 0.12 + (i % 2) * 0.03], 0.055, { sides: 7, quiet: true }); });
    b.look({ paint: PAINT.stone, tint: "#2a2422", size: 0.3, gloss: 0 }, () => { for (let i = 0; i < 6; i++) b.ball([-0.18 + i * 0.07, 0.29 + (i % 2) * 0.04, 0.15], 0.045, { sides: 6, quiet: true }); });
    b.look(china, () => { for (const x of [-0.62, 0.6]) b.lathe([x, 1.12, 0.12], [[0.04, 0], [0.05, 0.06], [0.03, 0.13], [0.04, 0.16]], { sides: 12, quiet: true }); });
  });
  b.at([0.82, 0, 3.75], -2.5, () => armchair(b, "#6b3f4a"));
  rug(b, 0.1, 2.9, 1.9, 1.3, "#d9c3b0");
  // A round table: a lamp, a book that's open, and three cups.
  b.at([0.1, 0, 2.85], 0.25, () => {
    b.look({ paint: PAINT.cloth, tint: "#ece2cf", size: 0.5, gloss: 0 }, () => b.lathe([0, 0, 0], [[0.56, 0.36], [0.53, 0.5], [0.51, 0.71], [0.5, 0.735], [0, 0.735]], { sides: 30 }));
    legs(b, [-0.24, 0.24], [-0.24, 0.24], 0.7, 0.03, MAHOGANY);
    tableLamp(b, [0.04, 0.735, 0.2], { body: BRASS, shade: "#d6a05a", wide: 0.16, tall: 0.18, glow: 0.42 });
    b.look({ paint: PAINT.cloth, tint: "#29403a", size: 0.2, gloss: 0.3 }, () => b.box([-0.25, 0.737, -0.33], [0.13, 0.757, -0.06]));
    b.look({ paint: PAINT.score, tint: "#f6eeda", gloss: 0 }, () => { for (const s of [0, 1]) b.sheet([-0.24 + s * 0.18, 0.765, -0.07], [0.175, 0, 0], [0, 0, -0.25], { uv: [0, 0, 1, 1], n: [0, 1, 0] }); });
    for (const [x, z, tint] of [[-0.34, 0.1, "#f2ece0"], [0.33, -0.12, "#f2ece0"], [0.3, 0.2, "#f2ece0"]]) b.look({ ...china, tint }, () => { b.lathe([x, 0.737, z], [[0.05, 0], [0.075, 0.012], [0.03, 0.012], [0.03, 0.02], [0.042, 0.075], [0.038, 0.075], [0.03, 0.03]], { sides: 18 }); b.pipe([[x + 0.038, 0.8, z], [x + 0.066, 0.795, z], [x + 0.06, 0.77, z], [x + 0.036, 0.765, z]], 0.005); });
    b.look({ ...china, tint: "#7a4a2c" }, () => { b.lathe([-0.2, 0.737, 0.28], [[0.05, 0], [0.085, 0.04], [0.085, 0.08], [0.045, 0.125], [0.012, 0.13], [0.014, 0.15], [0, 0.155]], { sides: 18 }); b.pipe([[-0.12, 0.79, 0.28], [-0.07, 0.83, 0.28], [-0.055, 0.855, 0.28]], 0.014, { to: 0.008 }); b.pipe([[-0.275, 0.845, 0.28], [-0.33, 0.83, 0.28], [-0.32, 0.77, 0.28], [-0.28, 0.765, 0.28]], 0.008); });
  });
  b.at([-0.52, 0, 2.5], -2.1, () => chair(b, { seat: "#3f4b5f" }));
  // Linen on a chest of drawers at the back, and the calendar over it.
  b.at([0.75, 0, 5], Math.PI, () => { drawers(b, 1.0, 0.86, 0.42, 3, "#6d4527", 2); folded(b, -0.45, 0.4, 0.89, 0.06, 0.36, 0.2, 31); });
  b.at([0.75, 1.72, 4.995], Math.PI, () => { b.look({ paint: PAINT.samplers, tint: "#ffffff", gloss: 0 }, () => b.sheet([-0.15, -0.2, 0.012], [0.3, 0, 0], [0, 0.4, 0], { uv: samplerUv(3), n: [0, 0, 1] })); b.look(IRON, () => b.box([-0.16, 0.19, 0], [0.16, 0.215, 0.02], { quiet: true })); });
  // The way you came in, on the left, and three hooks beside it with one lamp.
  b.at([-2, 0, 1.95], Math.PI / 2, () => {
    b.look({ ...WOOD, tint: "#3c2a1c", gloss: 0.3 }, () => { for (const s of [-1, 1]) b.box([s * 0.48 - 0.05, 0, 0], [s * 0.48 + 0.05, 2.03, 0.05]); b.box([-0.56, 1.96, 0], [0.56, 2.08, 0.06]); });
    b.look({ ...OAK, tint: "#5b4029", gloss: 0.25 }, () => { for (let i = 0; i < 5; i++) b.box([-0.42 + i * 0.168 + 0.003, 0.01, 0], [-0.42 + (i + 1) * 0.168 - 0.003, 1.95, 0.02], { quiet: true }); });
    b.look(IRON, () => { b.box([0.3, 0.98, 0.02], [0.36, 1.1, 0.03], { quiet: true }); b.ball([0.33, 1.04, 0.05], 0.03, { sides: 12, quiet: true }); });
  });
  b.at([-2, 1.55, 3.35], Math.PI / 2, () => {
    b.look({ ...WOOD, tint: "#4f3420", gloss: 0.4 }, () => b.box([-0.5, -0.05, 0], [0.5, 0.05, 0.025]));
    b.look(IRON, () => { for (const x of [-0.34, 0, 0.34]) b.pipe([[x, 0.0, 0.02], [x, 0.0, 0.07], [x, -0.03, 0.095], [x, -0.005, 0.115]], 0.008); });
    // Where the other two have hung, the wall's darker.
    b.look({ paint: PAINT.plain, tint: "#a5834f", gloss: 0 }, () => { for (const x of [0.34, 0]) b.box([x - 0.07, -0.42, 0.0], [x + 0.07, -0.1, 0.002], { quiet: true }); });
  });
}
function dresserAt(b) {
  const dresser = { ...OAK, tint: "#7b5230", gloss: 0.55 };
  b.look(dresser, () => {
    b.box([-0.95, 0.06, 0.03], [0.95, 0.86, 0.46]);
    b.box([-1.0, 0.86, 0.03], [1.0, 0.9, 0.5]);
    for (const x of [-0.95, 0.9]) b.box([x, 0.9, 0.03], [x + 0.05, 2.3, 0.24]);
    for (const y of [1.35, 1.8, 2.25]) b.box([-0.95, y, 0.03], [0.95, y + 0.03, 0.24], { quiet: true });
    b.box([-1.0, 2.3, 0.03], [1.0, 2.38, 0.28]);
    for (let i = 0; i < 3; i++) b.box([-0.9 + i * 0.62, 0.62, 0.46], [-0.34 + i * 0.62, 0.82, 0.475], { quiet: true });
    for (let i = 0; i < 2; i++) b.box([-0.9 + i * 0.93, 0.1, 0.46], [-0.03 + i * 0.93, 0.58, 0.475], { quiet: true });
  });
  b.look(BRASS, () => { for (const x of [-0.62, 0, 0.62]) b.ball([x, 0.72, 0.49], 0.016, { sides: 8, quiet: true }); for (const x of [-0.12, 0.12]) b.ball([x, 0.34, 0.49], 0.016, { sides: 8, quiet: true }); });
  // Blue and white plates, and a row of jugs.
  for (const y of [1.38, 1.83]) for (let i = 0; i < 6; i++) b.at([-0.77 + i * 0.31, y + 0.135, 0.07], 0, () => { b.look({ ...china, tint: "#eef0ee" }, () => round2(b, 0.13, 0.012)); b.look({ ...china, tint: "#3f628c" }, () => hoop(b, 0.105, 0.016)); b.look({ ...china, tint: "#3f628c" }, () => round2(b, 0.04, 0.0155)); });
  for (let i = 0; i < 5; i++) b.look({ ...china, tint: ["#e9dfc6", "#3f628c", "#e9dfc6", "#8a5a3a", "#e9dfc6"][i] }, () => b.lathe([-0.74 + i * 0.37, 0.9, 0.16], [[0.05, 0], [0.065, 0.05], [0.05, 0.11], [0.035, 0.13], [0.045, 0.15 + (i % 2) * 0.03]], { sides: 14, quiet: true }));
}
// A lamp to carry, lit. Its foot is at [x, y, z]. In the hand it's a flame by itself.
export function handLamp(b, [x, y, z] = [0, 0, 0], { metal = false, glow = 0.75 } = {}) {
  b.at([x, y, z], 0, () => {
    b.look({ ...BRASS, tint: "#c8923c" }, () => {
      b.lathe([0, 0, 0], [[0.07, 0], [0.072, 0.03], [0.05, 0.045]], { sides: 18, quiet: true });
      b.lathe([0, 0.2, 0], [[0.05, 0], [0.066, 0.012], [0.03, 0.045], [0.03, 0.06], [0, 0.065]], { sides: 18, quiet: true });
      for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + 0.78; b.rod([Math.cos(a) * 0.058, 0.04, Math.sin(a) * 0.058], [Math.cos(a) * 0.056, 0.205, Math.sin(a) * 0.056], 0.005); }
      b.pipe([[-0.055, 0.22, 0], [-0.06, 0.32, 0], [0, 0.395, 0], [0.06, 0.32, 0], [0.055, 0.22, 0]], 0.005);
    });
    b.look({ paint: PAINT.plain, tint: "#ffd48a", glow, metal, gloss: metal ? 0 : 0.6 }, () => b.lathe([0, 0.045, 0], [[0.045, 0], [0.05, 0.07], [0.043, 0.155]], { sides: 16, quiet: true }));
  });
}
const around = (n) => Array.from({ length: n + 1 }, (_, i) => (i / n) * Math.PI * 2);
// A plate standing up, and a ring on it.
function round2(b, r, z) { b.own += 1; const first = b.corners.length; b.corner([0, 0, z], [0, 0, 1], [0.5, 0.5]); for (const a of around(20)) b.corner([Math.cos(a) * r, Math.sin(a) * r, z + 0.004], [Math.cos(a) * 0.25, Math.sin(a) * 0.25, 0.94], [0.5, 0.5]); for (let i = 1; i <= 20; i++) b.tris.push(first, first + i, first + i + 1); }
function hoop(b, r, z) { b.pipe(around(20).map((a) => [Math.cos(a) * r, Math.sin(a) * r, z + 0.002]), 0.006, { sides: 4 }); }
export const UNDER = { keeper };

// ---------- The nights ----------
const YELLOW = { paint: PAINT.cloth, tint: "#c8942c", size: 0.3, gloss: 0 };
const SKIN = { paint: PAINT.plain, tint: "#c99a78", gloss: 0.15 };
// The lamp as you carry it, hung from your hand at its ring, with your sleeve going off down to
// the right. It's made from the ring down.
export function heldLamp(b) {
  handLamp(b, [0, -0.4, 0], { metal: FLAME, glow: 0.16 });
  b.look(SKIN, () => { b.ball([0.004, 0.012, 0.004], 0.036, { sides: 14, squash: 0.85 }); for (let i = 0; i < 4; i++) b.pipe([[-0.027 + i * 0.018, 0.03, -0.014], [-0.029 + i * 0.018, 0.012, -0.036], [-0.027 + i * 0.018, -0.012, -0.022]], 0.0105, { sides: 8 }); b.pipe([[0.02, 0.0, 0.01], [0.06, -0.02, 0.05]], 0.026, { sides: 10 }); });
  b.look(YELLOW, () => b.pipe([[0.055, -0.016, 0.045], [0.2, -0.1, 0.2], [0.42, -0.34, 0.34]], 0.045, { to: 0.075, sides: 14 }));
  b.look({ ...YELLOW, tint: "#8d6519" }, () => b.pipe([[0.05, -0.014, 0.042], [0.075, -0.026, 0.066]], 0.048, { sides: 14 }));
}
// What's over the ladder room's ladder: shut, and open.
export function lid(b) { b.look({ ...OAK, tint: "#5b4029", gloss: 0.2 }, () => { for (let i = 0; i < 4; i++) b.box([-0.4 + i * 0.2 + 0.004, 0, -0.4], [-0.2 + i * 0.2 - 0.004, 0.006, 0.4], { quiet: true }); }); b.look({ ...OAK, tint: "#493220", gloss: 0.2 }, () => { for (const z of [-0.28, 0.22]) b.box([-0.38, -0.02, z], [0.38, 0, z + 0.08], { quiet: true }); }); }
export function gap(b) {
  b.look({ paint: PAINT.plain, tint: "#16233f", glow: 0.05, metal: FLAME, gloss: 0 }, () => b.box([-0.4, 0, -0.4], [0.4, 0.004, 0.4], { quiet: true }));
  b.look({ paint: PAINT.plain, tint: "#ffffff", glow: 0.5, metal: FLAME, gloss: 0 }, () => { for (let i = 0; i < 17; i++) b.box([((i * 37) % 75) / 100 - 0.37, -0.001, ((i * 53) % 73) / 100 - 0.36], [((i * 37) % 75) / 100 - 0.366, 0, ((i * 53) % 73) / 100 - 0.356], { quiet: true }); });
}
// Three chairs in a row on the roof, facing the lowest z, and what's cut into the lead by them.
export function chairs(b) {
  for (const [i, x] of [-0.72, 0, 0.72].entries()) b.at([x, 0, 0.04 * ((i * 2) % 3)], [0.07, -0.02, -0.09][i], () => {
    const wood = { ...OAK, tint: ["#8a6a48", "#7b5b3c", "#90734f"][i], gloss: 0.15 };
    b.look(wood, () => {
      legs(b, [-0.18, 0.18], [-0.17], 0.45, 0.02, wood);
      for (const s of [-0.18, 0.18]) b.pipe([[s, 0, 0.21], [s, 0.45, 0.18], [s, 0.95, 0.25]], 0.02);
      b.box([-0.21, 0.43, -0.2], [0.21, 0.465, 0.2]);
      for (const y of [0.62, 0.78, 0.92]) b.box([-0.17, y, 0.19 + (y - 0.45) * 0.12], [0.17, y + 0.06, 0.21 + (y - 0.45) * 0.12]);
      for (const y of [0.18, 0.28]) b.rod([-0.18, y, -0.17], [0.18, y, -0.17], 0.011);
    });
  });
}
// The housekeeper in a chair, and her arm with the lamp in it, which turns at the shoulder. She
// faces the lowest z.
const BLACK = { paint: PAINT.cloth, tint: "#2a2630", size: 0.3, gloss: 0 };
export function orme(b) {
  b.at([0, 0, 0], 0, () => {
    b.look({ ...OAK, tint: "#7b5b3c", gloss: 0.15 }, () => { legs(b, [-0.18, 0.18], [-0.17, 0.17], 0.45, 0.02, OAK); b.box([-0.21, 0.43, -0.2], [0.21, 0.465, 0.2]); });
    b.look(BLACK, () => {
      b.pipe([[0, 0.5, 0.06], [0, 0.56, -0.2], [0, 0.42, -0.36], [0, 0.1, -0.4]], 0.17, { to: 0.24, sides: 20 });
      b.lathe([0, 0.45, 0.05], [[0.2, 0], [0.16, 0.2], [0.165, 0.42], [0.15, 0.53], [0.06, 0.6]], { sides: 22 });
      b.pipe([[-0.16, 0.95, 0.05], [-0.23, 0.74, 0.0], [-0.08, 0.62, -0.18]], 0.05, { sides: 12 });
    });
    b.look({ paint: PAINT.cloth, tint: "#efe9dc", size: 0.3, gloss: 0 }, () => { b.pipe([[0, 0.53, -0.02], [0, 0.6, -0.22], [0, 0.44, -0.42], [0, 0.16, -0.47]], 0.12, { to: 0.17, sides: 16 }); b.lathe([0, 1.0, 0.05], [[0.085, 0], [0.09, 0.03], [0.06, 0.05]], { sides: 16 }); });
    b.look({ ...SKIN, tint: "#d3a88a" }, () => { b.ball([0, 1.19, 0.03], 0.098, { sides: 18, squash: 1.18 }); b.ball([0, 1.18, -0.07], 0.016, { sides: 8 }); b.ball([-0.05, 0.62, -0.2], 0.04, { sides: 10 }); });
    b.look({ paint: PAINT.cloth, tint: "#b9b3ad", size: 0.1, gloss: 0.1 }, () => { b.ball([0, 1.23, 0.055], 0.112, { sides: 18 }); b.ball([0, 1.34, 0.08], 0.055, { sides: 14 }); });
  });
}
export function ormeArm(b) {
  b.look(BLACK, () => { b.ball([0, 0, 0], 0.062, { sides: 12 }); b.pipe([[0, 0, 0], [0.05, -0.13, -0.06], [0.06, -0.16, -0.26]], 0.05, { sides: 12 }); });
  b.look({ ...SKIN, tint: "#d3a88a" }, () => b.ball([0.06, -0.16, -0.31], 0.04, { sides: 10 }));
}

// ---------- What grows ----------
const BARE = { paint: PAINT.wood, size: 0.6, tint: "#6a5646", gloss: 0.1 };
// A bare stick in a pot, with a label tied to it.
export function pearPot(b) {
  b.look({ paint: PAINT.stone, tint: "#b0623f", size: 0.4, gloss: 0.15 }, () => b.lathe([0, 0, 0], [[0, 0], [0.062, 0], [0.08, 0.11], [0.09, 0.112], [0.09, 0.14], [0.078, 0.14], [0.074, 0.122], [0, 0.122]], { sides: 20 }));
  b.look({ paint: PAINT.leaves, tint: "#3b2a1e", size: 0.3, gloss: 0 }, () => b.lathe([0, 0.123, 0], [[0.074, 0], [0.03, 0.006], [0, 0.008]], { sides: 14 }));
  b.look(BARE, () => { b.pipe([[0, 0.12, 0], [0.008, 0.3, 0.004], [-0.006, 0.46, 0], [0.004, 0.58, 0.006]], 0.0075, { to: 0.003, sides: 7 }); b.pipe([[0.002, 0.34, 0], [0.05, 0.41, 0.02]], 0.0035, { to: 0.0015, sides: 5 }); b.pipe([[-0.004, 0.42, 0], [-0.045, 0.49, -0.015]], 0.003, { to: 0.0015, sides: 5 }); });
  b.look({ paint: PAINT.leaves, tint: "#8fb25f", size: 0.2, gloss: 0.2 }, () => { b.ball([0.054, 0.415, 0.021], 0.012, { sides: 6, squash: 0.6, quiet: true }); b.ball([0.005, 0.586, 0.006], 0.011, { sides: 6, squash: 0.8, quiet: true }); });
  b.look({ paint: PAINT.plain, tint: "#efe3c4", gloss: 0 }, () => b.box([0.012, 0.21, -0.03], [0.014, 0.265, 0.045], { quiet: true }));
}
// Sixty years on. Its foot's at the origin, and it reaches to the left at the height of the window
// it was hung at: `REACH` is where the end of that branch is.
export const REACH = [-2.75, 13.1, 1.75];
export function pearTree(b) {
  b.style = { ...b.style, fine: 3 };
  const limbs = [];
  b.look({ paint: PAINT.wood, size: 0.9, tint: "#56473b", gloss: 0.1 }, () => {
    b.pipe([[0, -0.1, 0], [0.03, 1.2, 0.02], [-0.06, 3.4, 0], [0.1, 6.4, 0.06], [-0.04, 9.6, 0], [0.06, 12.4, -0.04], [0, 15, 0]], 0.3, { to: 0.05, sides: 11 });
    b.lathe([0, 0, 0], [[0.46, -0.05], [0.36, 0.12], [0.3, 0.5]], { sides: 11 });
    // Limbs that go up more than out, all the way round.
    for (let i = 0; i < 17; i++) {
      const a = i * 2.4;
      const from = 4 + i * 0.58;
      const out = 1.95 * Math.sin(Math.PI * (0.22 + 0.72 * (i / 17))) + 0.2;
      const end = [Math.cos(a) * out, from + 1.7, Math.sin(a) * out * 0.9];
      limbs.push(end);
      b.pipe([[0, from, 0], [Math.cos(a) * out * 0.5, from + 0.7, Math.sin(a) * out * 0.45], end], 0.085 - i * 0.003, { to: 0.02, sides: 6 });
    }
    b.pipe([[0, 11.6, 0], [-0.9, 12.3, 0.5], [-1.9, 12.9, 1.2], REACH], 0.075, { to: 0.016, sides: 7 });
    b.pipe([[-1.9, 12.9, 1.2], [-2.2, 13.5, 1.1]], 0.02, { to: 0.006, sides: 5 });
  });
  const tints = ["#a5ae62", "#b9a95c", "#93a35c"];
  limbs.forEach(([x, y, z], i) => b.look({ paint: PAINT.leaves, size: 1.3, tint: tints[i % 3], gloss: 0.1 }, () => { b.ball([x, y, z], 0.86 + 0.16 * Math.sin(i * 5), { sides: 10, squash: 0.74 }); b.ball([x * 0.5, y + 0.45, z * 0.5], 0.9 + 0.14 * Math.sin(i * 3), { sides: 10, squash: 0.8 }); b.ball([x * 0.72 + Math.sin(i) * 0.4, y - 0.42, z * 0.72 + Math.cos(i * 2) * 0.4], 0.62, { sides: 9, squash: 0.7 }); }));
  b.look({ paint: PAINT.leaves, size: 1.3, tint: tints[0], gloss: 0.1 }, () => { b.ball([0, 15.1, 0], 0.72, { sides: 10, squash: 1.1 }); for (const [x, y, z, r] of [[-1.55, 13.05, 1.0, 0.3], [-2.15, 13.55, 1.05, 0.24], [-2.35, 13.2, 1.5, 0.16]]) b.ball([x, y, z], r, { sides: 8, squash: 0.7 }); });
  // Pears, and two within reach of somebody.
  b.look({ paint: PAINT.plain, tint: "#c9b548", gloss: 0.5 }, () => { for (const [x, y, z] of [...limbs.map(([x, y, z], i) => [x * 1.08 + 0.12 * Math.sin(i), y - 0.72, z * 1.1]), [-2.52, 12.86, 1.62], [-2.2, 12.72, 1.42]]) b.lathe([x, y, z], [[0, 0], [0.048, 0.02], [0.058, 0.06], [0.04, 0.115], [0.018, 0.15], [0, 0.158]], { sides: 9, quiet: true }); });
}
// A tin with a lid and a wire handle, hung by it. The top of the handle's at the origin.
export function tin(b) {
  b.look({ ...IRON, tint: "#6b5a48" }, () => b.pipe([[-0.11, -0.2, 0], [-0.09, -0.06, 0], [0, 0, 0], [0.09, -0.06, 0], [0.11, -0.2, 0]], 0.004, { sides: 5 }));
  b.look({ paint: PAINT.plain, tint: "#8d3a2c", gloss: 0.6 }, () => b.lathe([0, -0.42, 0], [[0, 0], [0.11, 0], [0.115, 0.01], [0.115, 0.2]], { sides: 20 }));
  b.look({ ...BRASS, gloss: 0.7 }, () => b.lathe([0, -0.22, 0], [[0.12, -0.015], [0.12, 0.02], [0.1, 0.028], [0, 0.03]], { sides: 20 }));
}
// Leaves that have blown in under the front door.
export function fallen(b) {
  for (let i = 0; i < 19; i++) {
    const a = i * 2.4;
    const r = 0.2 + 0.055 * i;
    const [x, z] = [Math.cos(a) * r * 1.1, 0.35 + Math.abs(Math.sin(a)) * r * 0.9];
    const [c, s] = [Math.cos(i * 1.7) * 0.045, Math.sin(i * 1.7) * 0.045];
    b.look({ paint: PAINT.plain, tint: ["#b9923f", "#a5ae62", "#9a6b34"][i % 3], gloss: 0.2 }, () => b.sheet([x - c, 0.006 + (i % 3) * 0.004, z - s], [c * 2, 0.006, s * 2], [-s * 0.62, 0.004, c * 0.62], { n: [0, 1, 0] }));
  }
}
// A card that's been left with the breakfast.
export const card = (b) => { b.look({ paint: PAINT.plain, tint: "#f4ead2", gloss: 0.1 }, () => b.box([-0.085, 0, -0.06], [0.085, 0.004, 0.06])); b.look({ paint: PAINT.plain, tint: "#6b5a48", gloss: 0 }, () => { for (const [z, w] of [[-0.03, 0.06], [-0.008, 0.055], [0.014, 0.035]]) b.box([-0.06, 0.004, z], [-0.06 + w * 2, 0.0046, z + 0.006], { quiet: true }); }); };
