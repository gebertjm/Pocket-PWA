// The front of the house, the square it stands on and the houses round it. The house across
// the square is this one again, turned to face it.
//
// The fronts are five windows wide and nine floors high. A window's number counts along a
// floor and then up, from the one at the lowest x on the ground.
import { Builder } from "./build.js";
import { PAINT } from "./paint.js";
import { FLOOR, PANE, PITCH } from "./shell.js";

export { FLOOR };
export const ACROSS = 72; // metres between the two fronts
export const COLS = 5;
export const ROWS = 9;
export const UP = 3; // floors below the one that's at y = 0
export const GROUND = -UP * FLOOR - 0.6;
export const POSTS = [[-6.4, -7.5], [6.4, -7.5], [-8, -36], [8, -36], [-6.4, -64.5], [6.4, -64.5]];
const POST = 4.7;
export const LIGHTS = POSTS.map(([x, z]) => [x, GROUND + POST - 0.25, z]);
// Where the middle of a window's floor is.
export const placeOf = (cell) => [((((cell % COLS) + COLS) % COLS) - 2) * PITCH, (Math.floor(cell / COLS) - UP) * FLOOR, 0];
const SIDE = (COLS * PITCH) / 2;
const EDGE = SIDE + 0.55;
const FACE = -0.5; // the plane of the front
const TOP = (ROWS - UP) * FLOOR;
const WALK = 7.4; // half the paved part of the square

const STONE = { paint: PAINT.stone, size: 1.6, tint: "#e3d8c2", gloss: 0.15 };
const BRICK = { paint: PAINT.brick, size: 1.05, tint: "#dcc3b6", gloss: 0.1 };
const SLATE = { paint: PAINT.slate, size: 1.7, tint: "#ffffff", gloss: 0.5 };
const IRON = { paint: PAINT.plain, tint: "#1d2023", gloss: 0.4 };
const SASH = { paint: PAINT.plain, tint: "#e6dfd0", gloss: 0.3 };

// A piece of wall facing out, from (x0, y0) to (x1, y1).
const facing = (b, x0, y0, x1, y1, z = FACE) => b.sheet([x1, y0, z], [x0 - x1, 0, 0], [0, y1 - y0, 0], { n: [0, 0, -1] });

// The frame of a window that nobody can open, and the thickness of the wall round it.
function sashes(b, door = false) {
  const { half, low, high } = PANE;
  const lo = door ? 2 : low;
  b.look(SASH, () => {
    for (const s of [-1, 1]) b.sheet([s * half, lo, FACE], [0, 0, 0.4], [0, high - lo, 0], { n: [-s, 0, 0] });
    b.sheet([-half, high, FACE], [half * 2, 0, 0], [0, 0, 0.4], { n: [0, -1, 0] });
    b.sheet([-half, lo, FACE], [half * 2, 0, 0], [0, 0, 0.4], { n: [0, 1, 0] });
    const bar = (x0, y0, x1, y1) => facing(b, x0, y0, x1, y1, -0.14);
    bar(-half, lo, -half + 0.05, high);
    bar(half - 0.05, lo, half, high);
    bar(-half, lo, half, lo + 0.07);
    bar(-half, high - 0.05, half, high);
    bar(-0.035, lo, 0.035, high);
    if (door) return;
    for (const x of [-half / 2, half / 2]) bar(x - 0.011, lo, x + 0.011, high);
    for (let i = 1; i < 4; i++) { const y = lo + ((high - lo) * i) / 4; bar(-half, y - 0.012, half, y + 0.012); }
  });
}

// One window's worth of front. `floor` decides how grand it is.
function bay(floor, middle) {
  const b = new Builder();
  b.style = { ...b.style, fine: 0.7 };
  const { half, low, high } = PANE;
  const [x0, x1, y1] = [-PITCH / 2, PITCH / 2, FLOOR];
  const attic = floor === ROWS - 1;
  const wall = floor === 0 ? { ...STONE, tint: "#d3c6ad" } : attic ? SLATE : BRICK;
  const door = floor === 0 && middle;
  b.look(wall, () => {
    facing(b, x0, 0, -half, y1);
    facing(b, half, 0, x1, y1);
    facing(b, -half, high, half, y1);
    if (!door) facing(b, -half, 0, half, low);
  });
  if (floor === 0) b.look({ paint: PAINT.plain, tint: "#4c4438" }, () => { for (let i = 1; i < 7; i++) for (const [a, c] of [[x0, -half - 0.24], [half + 0.24, x1]]) facing(b, a, i * 0.5 - 0.02, c, i * 0.5 + 0.02, FACE - 0.004); });
  // The stone round it.
  b.look({ ...STONE, tint: attic ? "#d8cdb8" : "#e9dfca" }, () => {
    const w = attic ? 0.3 : 0.22;
    const out = attic ? 0.42 : 0.09;
    const foot = door ? -0.6 : low;
    for (const s of [-1, 1]) b.box([s < 0 ? -half - w : half, foot, FACE - out], [s < 0 ? -half : half + w, high, FACE]);
    b.box([-half - w, high, FACE - out], [half + w, high + 0.26, FACE]);
    if (!door) b.box([-half - w - 0.08, low - 0.14, FACE - out - 0.12], [half + w + 0.08, low, FACE]);
    if (!attic && floor) b.slab([[-0.1, FACE - 0.16], [0.1, FACE - 0.16], [0.1, FACE], [-0.1, FACE]], high - 0.02, high + 0.3, { quiet: true });
    if (floor === 1 || floor === 2) b.box([-half - 0.34, high + 0.3, FACE - 0.3], [half + 0.34, high + 0.42, FACE]);
    if (attic) {
      // A dormer's gable. The middle one is the biggest, and has something on top.
      const up = middle ? 1.15 : 0.62;
      const wide = half + w + (middle ? 0.24 : 0.1);
      for (const [dz, s, grow] of [[FACE - out - 0.1, -1, 0], [FACE, 1, 0]]) { const k = [[wide + grow, high + 0.26], [-wide - grow, high + 0.26], [0, high + 0.26 + up]].map(([x, y]) => b.corner([x, y, dz], [0, 0, s], [x / 1.6, y / 1.6])); b.tris.push(...k); }
      for (const s of [-1, 1]) { const long = Math.hypot(wide, up); b.sheet([s * wide, high + 0.26, FACE - out - 0.16], [-s * wide, up, 0], [0, 0, out + 1.2], { n: [(s * up) / long, wide / long, 0] }); }
      if (middle) { b.ball([0, high + 0.72, FACE - out - 0.12], 0.2, { sides: 14, squash: 1 }); b.lathe([0, high + 0.26 + up, FACE - 0.3], [[0.1, 0], [0.05, 0.14], [0.14, 0.3], [0.05, 0.46], [0.015, 0.9]], { sides: 12 }); }
    }
    if (floor && !attic) { b.box([x0, -0.3, FACE - 0.1], [x1, -0.12, FACE], { skip: "xX" }); }
  });
  if (!attic && (floor === 2 || floor === UP || floor === 6) && !door) {
    b.look(IRON, () => {
      const [a, z] = [half + 0.26, FACE - 0.34];
      b.box([-a, low + 0.62, z - 0.02], [a, low + 0.66, z + 0.02], { quiet: true });
      b.box([-a, low + 0.02, z - 0.015], [a, low + 0.05, z + 0.015], { quiet: true });
      for (const x of [-a, a]) b.box([x - 0.015, low + 0.62, z], [x + 0.015, low + 0.66, FACE], { quiet: true });
      for (let i = 0; i <= 16; i++) { const x = -a + (i * 2 * a) / 16; b.box([x - 0.009, low + 0.02, z - 0.009], [x + 0.009, low + 0.62, z + 0.009], { skip: "yY", quiet: true }); }
      for (let i = 0; i < 5; i++) b.ball([-a + ((i + 0.5) * 2 * a) / 5, low + 0.36, z], 0.045, { sides: 8, quiet: true });
    });
  }
  if (door) {
    b.look({ paint: PAINT.wood, size: 0.9, tint: "#3c5a56", gloss: 0.7, grain: true }, () => { facing(b, -half, -0.6, half, 1.9, -0.22); });
    b.look({ paint: PAINT.wood, size: 0.9, tint: "#2c4441", gloss: 0.7 }, () => { for (const x of [-0.37, 0.37]) for (const [a, c] of [[-0.4, 0.35], [0.55, 1.7]]) facing(b, x - 0.25, a, x + 0.25, c, -0.226); });
    b.look({ paint: PAINT.plain, tint: "#d9a441", gloss: 0.8, metal: 3, glow: 0.06 }, () => { b.ball([0.08, 0.5, -0.27], 0.05, { sides: 10, quiet: true }); b.box([-0.12, 1.0, -0.24], [0.12, 1.06, -0.226], { quiet: true }); });
    b.look(SASH, () => facing(b, -half, 1.9, half, 2.0, -0.2));
    b.look(STONE, () => {
      for (let i = 0; i < 3; i++) b.box([-1.5 - i * 0.18, -0.6, FACE - 0.45 - i * 0.34], [1.5 + i * 0.18, -0.2 - i * 0.2 - 0.001, FACE]);
      for (const s of [-1, 1]) b.lathe([s * 1.15, -0.2, FACE - 0.34], [[0.17, 0], [0.17, 0.12], [0.13, 0.16], [0.115, 2.7], [0.17, 2.78], [0.17, 2.88]], { sides: 16 });
      b.box([-1.5, 2.68, FACE - 0.62], [1.5, 2.98, FACE]);
      b.box([-1.6, 2.98, FACE - 0.72], [1.6, 3.08, FACE]);
    });
  }
  return b.shade([{ lo: [x0 - 1, -1, -0.1], hi: [x1 + 1, FLOOR + 1, 0] }], { reach: 0.28 });
}

export function makeFront() {
  const b = new Builder();
  const glass = new Builder();
  const frames = new Builder();
  const made = new Map();
  const { half, low, high } = PANE;
  for (let id = 0; id < ROWS * COLS; id++) {
    const j = Math.floor(id / COLS);
    const middle = id % COLS === 2;
    const key = `${j}${middle}`;
    if (!made.has(key)) made.set(key, bay(j, middle));
    const at = placeOf(id);
    b.take(made.get(key), at);
    const own = new Builder();
    own.style.fine = 0.7;
    sashes(own, j === 0 && middle);
    frames.take(own, at);
    const lo = j === 0 && middle ? 2 : low;
    const mid = 1.53;
    glass.look({ paint: id, fine: 9 }, () => glass.sheet([at[0] + half, at[1] + lo, -0.12], [-half * 2, 0, 0], [0, high - lo, 0], { uv: [half, lo - mid, -half, high - mid], n: [0, 0, -1] }));
  }
  const rest = new Builder();
  rest.style = { ...rest.style, fine: 2.5 };
  // The edges, the sides and the back.
  rest.look(BRICK, () => {
    for (const s of [-1, 1]) {
      facing(rest, Math.min(s * SIDE, s * EDGE), GROUND, Math.max(s * SIDE, s * EDGE), TOP - FLOOR);
      rest.sheet([s * EDGE, GROUND, FACE], [0, 0, 11], [0, TOP - FLOOR - GROUND, 0], { n: [s, 0, 0] });
    }
    facing(rest, -EDGE, GROUND, EDGE, -UP * FLOOR);
  });
  rest.look({ ...STONE, fine: 1 }, () => {
    for (const s of [-1, 1]) for (let y = GROUND, k = 0; y < TOP - FLOOR - 0.3; y += 0.42, k++) { const w = k % 2 ? 0.34 : 0.56; rest.box([s < 0 ? -EDGE - 0.05 : EDGE - w, y + 0.015, FACE - 0.06], [s < 0 ? -EDGE + w : EDGE + 0.05, y + 0.405, FACE + 0.5], { skip: "Z", quiet: true }); }
    // The cornice, its brackets, and the edge of the roof.
    const y = TOP - FLOOR;
    rest.box([-EDGE - 0.15, y - 0.5, FACE - 0.16], [EDGE + 0.15, y - 0.28, FACE + 1]);
    rest.box([-EDGE - 0.5, y - 0.1, FACE - 0.62], [EDGE + 0.5, y + 0.08, FACE + 1]);
    rest.box([-EDGE - 0.38, y - 0.2, FACE - 0.48], [EDGE + 0.38, y - 0.1, FACE + 1]);
    for (let x = -EDGE + 0.1; x <= EDGE; x += 0.64) rest.box([x - 0.1, y - 0.42, FACE - 0.44], [x + 0.1, y - 0.2, FACE], { quiet: true });
  });
  rest.look(SLATE, () => {
    const y = TOP - FLOOR;
    for (const s of [-1, 1]) { facing(rest, Math.min(s * SIDE, s * EDGE), y, Math.max(s * SIDE, s * EDGE), TOP); rest.sheet([s * EDGE, y, FACE], [0, 0, 11], [0, FLOOR, 0], { n: [s, 0, 0] }); }
    // It slopes back above the last windows.
    const [back, up] = [2.6, 1.9];
    rest.sheet([EDGE, TOP, FACE], [-EDGE * 2, 0, 0], [0, up, back], { n: [0, 0.8, -0.6] });
    rest.sheet([EDGE, TOP + up, FACE + back], [-EDGE * 2, 0, 0], [0, 0, 6], { n: [0, 1, 0] });
  });
  rest.look({ ...STONE }, () => { rest.box([-EDGE - 0.1, TOP - 0.08, FACE - 0.1], [EDGE + 0.1, TOP + 0.08, FACE + 0.3]); });
  for (const x of [-EDGE + 1.1, EDGE - 1.1]) {
    rest.look({ ...BRICK, fine: 1 }, () => rest.box([x - 0.95, TOP - 1, FACE + 1.6], [x + 0.95, TOP + 3.6, FACE + 2.8]));
    rest.look(STONE, () => rest.box([x - 1.08, TOP + 3.6, FACE + 1.5], [x + 1.08, TOP + 3.82, FACE + 2.9]));
    rest.look({ paint: PAINT.plain, tint: "#a5583a" }, () => { for (const dx of [-0.66, -0.22, 0.22, 0.66]) rest.lathe([x + dx, TOP + 3.82, FACE + 2.2], [[0.17, 0], [0.13, 0.1], [0.12, 0.62], [0.15, 0.66], [0.1, 0.68]], { sides: 10, quiet: true }); });
  }
  // Railings along the pavement.
  rest.look(IRON, () => {
    for (const s of [-1, 1]) {
      const [a, c] = s < 0 ? [-EDGE, -2.3] : [2.3, EDGE];
      const z = FACE - 1.9;
      rest.box([a, GROUND + 1.02, z - 0.025], [c, GROUND + 1.07, z + 0.025], { quiet: true });
      rest.box([a, GROUND + 0.12, z - 0.02], [c, GROUND + 0.16, z + 0.02], { quiet: true });
      for (let x = a; x <= c; x += 0.17) rest.box([x - 0.013, GROUND, z - 0.013], [x + 0.013, GROUND + 1.2, z + 0.013], { skip: "yY", quiet: true });
      const end = s < 0 ? c : a;
      rest.box([end - 0.05, GROUND, z - 0.05], [end + 0.05, GROUND + 1.35, z + 0.05], { quiet: true });
      for (let i = 0; i < 6; i++) rest.box([end - 0.02, GROUND + 1.02, z + (i * 1.9) / 6], [end + 0.02, GROUND + 1.07, z + ((i + 1) * 1.9) / 6], { quiet: true });
      for (let i = 1; i < 10; i++) rest.box([end - 0.012, GROUND, z + i * 0.19], [end + 0.012, GROUND + 1.03, z + i * 0.19 + 0.024], { skip: "yY", quiet: true });
    }
  });
  rest.shade([], { reach: 1.2 });
  b.take(rest);
  // The windows' frames come last, one cell's after another, so that the ones with somebody
  // behind them can be left out.
  const from = b.tris.length;
  const starts = [];
  let owner = -1;
  for (let i = 0; i < frames.tris.length; i++) { const { p } = frames.corners[frames.tris[i]]; const cell = Math.round(p[0] / PITCH + 2) + COLS * Math.floor(p[1] / FLOOR + UP + 0.01); if (cell !== owner) { owner = cell; starts[cell] = from + i; } }
  b.take(frames);
  const sashesOf = starts.map((at, i) => [at, (starts[i + 1] ?? from + frames.tris.length) - at]);
  return { front: b.pack(), walls: from, sashesOf, glass: glass.pack() };
}

export function makeTown() {
  const b = new Builder();
  b.style = { ...b.style, fine: 6 };
  const g = GROUND;
  const floor = new Builder(); // on its own, since what's wet shines
  floor.style = { ...floor.style, fine: 6 };
  const ground = (x0, z0, x1, z1, y = g) => floor.sheet([x0, y, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], { n: [0, 1, 0] });
  // Pavement and road before each front, and a paved square with grass at its sides.
  const kerb = 4.6;
  const road = 12.5;
  for (const [a, c] of [[0, -1], [-ACROSS, 1]]) {
    const z = (d) => a + c * d;
    floor.look({ paint: PAINT.stone, size: 2.2, tint: "#9c958a", gloss: 0.6 }, () => ground(-70, Math.min(z(0), z(kerb)), 70, Math.max(z(0), z(kerb)), g + 0.1));
    floor.look({ paint: PAINT.setts, size: 2.4, tint: "#a9a5a0", gloss: 1, fine: 9 }, () => ground(-70, Math.min(z(kerb), z(road)), 70, Math.max(z(kerb), z(road))));
    b.look({ ...STONE }, () => { b.sheet([-70, g, z(kerb)], [140, 0, 0], [0, 0.1, 0], { n: [0, 0, c] }); });
  }
  floor.look({ paint: PAINT.setts, size: 1.9, tint: "#a19a92", gloss: 0.9 }, () => ground(-WALK, -ACROSS + road, WALK, -road, g + 0.02));
  for (const s of [-1, 1]) floor.look({ paint: PAINT.leaves, size: 2.6, tint: "#a9b58e", gloss: 0 }, () => ground(s < 0 ? -56 : WALK, -ACROSS + road, s < 0 ? -WALK : 56, -road, g + 0.06));
  // Hedges, railings and trees, with the middle left clear.
  b.look({ paint: PAINT.leaves, size: 1.5, tint: "#8fa07c", gloss: 0.2, fine: 1 }, () => {
    for (const s of [-1, 1]) {
      for (const z of [-road - 0.9, -ACROSS + road + 0.1]) b.box([s < 0 ? -55 : WALK + 0.5, g, z], [s < 0 ? -WALK - 0.5 : 55, g + 1.1, z + 0.8]);
      for (const [z0, z1] of [[-33.4, -14], [-58, -38.6]]) b.box([s < 0 ? -WALK - 1.1 : WALK + 0.3, g, z0], [s < 0 ? -WALK - 0.3 : WALK + 1.1, g + 0.8, z1]);
    }
  });
  const tree = (x, z, size, seed) => {
    b.look({ paint: PAINT.wood, size: 1, tint: "#5a4636" }, () => { b.pipe([[x, g, z], [x + 0.1, g + 1.6 * size, z], [x - 0.1, g + 3.2 * size, z + 0.1]], 0.2 * size, { to: 0.11 * size, sides: 9 }); for (let i = 0; i < 4; i++) { const a = i * 1.7 + seed; b.pipe([[x, g + 2.1 * size, z], [x + Math.cos(a) * 1.3 * size, g + 3.6 * size, z + Math.sin(a) * 1.3 * size]], 0.09 * size, { to: 0.04, sides: 6 }); } });
    b.look({ paint: PAINT.leaves, size: 1.5, tint: seed % 2 ? "#c2a86a" : "#9fae78", gloss: 0.1 }, () => {
      for (let i = 0; i < 9; i++) { const a = i * 2.4 + seed; const r = i ? 1.35 * size * Math.sqrt(i / 9) : 0; b.ball([x + Math.cos(a) * r, g + (4.4 + Math.sin(i * 3.1 + seed) * 0.75) * size, z + Math.sin(a) * r], (1.05 + 0.25 * Math.sin(i * 5 + seed)) * size, { sides: 12, squash: 0.8 }); }
    });
  };
  for (const [x, z, size, seed] of [[10.2, -18, 1.15, 1], [10.6, -27.5, 1.3, 2], [18, -23, 1.35, 4], [27, -20, 1.3, 8], [26, -31, 1.25, 3]]) {
    for (const s of [-1, 1]) for (const k of [0, 1]) tree(s * x, k ? -ACROSS - z : z, size * (1 + 0.07 * s * (k ? -1 : 1)), seed + k * 3 + (s > 0 ? 1 : 0));
  }
  // Lamp posts.
  for (const [x, z] of POSTS) {
    b.look(IRON, () => { b.lathe([x, g, z], [[0.19, 0], [0.19, 0.2], [0.11, 0.3], [0.09, 0.9], [0.055, 1.0], [0.045, POST - 0.62], [0.09, POST - 0.56], [0.05, POST - 0.5], [0.13, POST - 0.46]], { sides: 12 }); b.rod([x - 0.34, g + POST - 0.95, z], [x + 0.34, g + POST - 0.95, z], 0.02); b.lathe([x, g + POST, z], [[0.24, 0], [0.16, 0.12], [0.05, 0.2], [0.03, 0.32]], { sides: 6 }); });
    b.look({ paint: PAINT.plain, tint: "#ffe6b0", glow: 1, gloss: 0.6, metal: 3 }, () => b.lathe([x, g + POST, z], [[0.13, -0.46], [0.22, 0]], { sides: 6, quiet: true }));
  }
  // Houses on either side, and down the two ends.
  const hue = ["#f2e2cf", "#e2c8b0", "#d9d2c6", "#e9d3b9", "#cfc2b2", "#e6cdbd"];
  const terrace = (x0, x1, z0, z1, high, tint, faces) => {
    b.look({ paint: PAINT.street, size: 11.2, tint, gloss: 0.3, fine: 9 }, () => b.box([x0, g, z0], [x1, g + high, z1], { skip: "yY" }));
    b.look({ ...STONE, tint: "#cfc3ae", fine: 9 }, () => b.box([x0 - 0.1, g + high, z0 - 0.3], [x1 + 0.1, g + high + 0.35, z1 + 0.3]));
    b.look({ ...SLATE, size: 2.6, fine: 9 }, () => {
      const y = g + high + 0.35;
      if (faces === "z") { const m = (z0 + z1) / 2; for (const [z, s] of [[z0, -1], [z1, 1]]) b.sheet([x0, y, z], [x1 - x0, 0, 0], [0, 2.6, m - z], { n: [0, 0.8, 0.6 * s] }); } else { const m = (x0 + x1) / 2; for (const [x, s] of [[x0, -1], [x1, 1]]) b.sheet([x, y, z0], [0, 0, z1 - z0], [m - x, 2.6, 0], { n: [0.6 * s, 0.8, 0] }); }
    });
    b.look({ ...BRICK, size: 2, fine: 9 }, () => { const [cx, cz] = faces === "z" ? [x1 - 0.7, (z0 + z1) / 2] : [(x0 + x1) / 2, z1 - 0.7]; b.box([cx - 0.6, g + high + 1, cz - 0.9], [cx + 0.6, g + high + 4.4, cz + 0.9]); });
  };
  for (const [near, far] of [[0, 10], [-ACROSS - 10, -ACROSS]]) for (const s of [-1, 1]) {
    let x = EDGE + 1.1;
    for (let i = 0; i < 5; i++) { const w = 7.6 + ((i * 37) % 5) * 0.5; const high = 15.2 + ((i * 53 + (s > 0 ? 2 : 0)) % 7) * 0.55; terrace(Math.min(s * x, s * (x + w)), Math.max(s * x, s * (x + w)), near, far, high, hue[(i * 2 + (s > 0 ? 1 : 0)) % 6], "z"); x += w; }
  }
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const z = -8 - i * 9.6; terrace(s < 0 ? -66 : 56, s < 0 ? -56 : 66, z - 9.4, z, 14 + ((i * 31) % 5) * 0.8, hue[(i + 3) % 6], "x"); }
  // The town beyond: towers and a dome, far enough off to be one colour.
  b.look({ paint: PAINT.plain, tint: "#8a8794", fine: 30 }, () => {
    for (const far of [-1, 1]) {
      const z = far < 0 ? -ACROSS - 95 : 95;
      [[-60, 27, 9], [-38, 24, 13], [-21, 33, 5], [24, 29, 11], [41, 23, 14], [66, 31, 7]].forEach(([x, high, w]) => b.box([x - w / 2, g, z - 5], [x + w / 2, g + high, z + 5], { skip: "y" }));
      b.lathe([-21, g + 33, z], [[3, 0], [2.4, 2], [0.1, 13]], { sides: 8 });
      b.lathe([26, g + 29, z], [[4.6, 0], [4.6, 2.4], [4.3, 4.4], [3, 6.6], [1, 7.9], [0.5, 8], [0.4, 10.5]], { sides: 18 });
      b.lathe([66, g + 31, z], [[2.6, 0], [0.1, 9]], { sides: 4 });
    }
  });
  b.shade([], { reach: 2.4, floor: g });
  floor.solids = b.solids;
  floor.shade([], { reach: 2.4 });
  return { town: b.pack(), ground: floor.pack() };
}
