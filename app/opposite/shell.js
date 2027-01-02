// What every room is made of besides its furniture: walls that turn, a window, and doors.
//
// Each room is made by itself, in its own measure. The middle of its window is x = 0 and its
// floor is y = 0. It's 4 wide, 3.1 high and 5 deep, and the window is in the wall at z = 0.
// Any of three walls may have a door: L at x = -2, R at x = 2 and B, the back, at z = 5. So
// each wall is made both ways, and whichever is wanted is drawn (`parts` in makeRoom).
import { Builder, FLAME, PRISM, TRAP } from "./build.js";
import { PAINT, plateUv } from "./paint.js";
import { BRASS, EBONY, COPPER, IRON, MAHOGANY, OAK, WHITE, accumulator, bands, disc, greenTrunk, wallClock } from "./pieces.js";
import { FURNISH } from "./furniture.js";
import { SETS } from "./sets.js";
import { chairs, card, fallen, gap, handLamp, heldLamp, lid, orme, ormeArm, pearPot, pearTree, tin } from "./under.js";
import { PLATE } from "./bells.js";

export const WIDE = 4;
export const HIGH = 3.1;
export const DEEP = 5;
export const PITCH = 4.3; // from one room to the next
export const FLOOR = 3.5; // and from one floor to the next
export const PANE = { half: 0.76, low: 0.37, high: 2.69 };
export const DOOR = { half: 0.475, high: 2.15 };
export const DIAL = { y: 0.5, r: 0.17 }; // in the middle of a door, under its glass
// Where each door is, and how it's turned. A door is made to be looked at from -x.
export const WAYS = { L: { at: [-2.15, 2.375], yaw: Math.PI }, R: { at: [2.15, 2.375], yaw: 0 }, B: { at: [-1.375, 5.15], yaw: -Math.PI / 2 } };
const SLAT = 0.25; // how wide a slat is
const LAP = 0.0006; // so that no light gets between two of them
const INSET = (SLAT + 2 * LAP) / (2 * Math.sqrt(3)); // from a slat's face to what it turns on
const FINE = 0.34;
const OVER = DOOR.high + 0.12;
export const PULL = [-1.625, 1.33, 0]; // the middle of a bell-pull, by the window

// How late a place in a room is to turn, from 0 at the door you're looking through to 1.
export const lateAt = ([x, z], [dx, dz] = [-2, 2.4]) => Math.min(1, Math.hypot(x - dx, z - dz) / 6.3);

// The box a room is in, as solid things that keep the light off. `gap` names the walls whose
// doorways are open.
function boxes() {
  const { half, low, high } = PANE;
  const all = { base: [], fillL: [], fillR: [], fillB: [] };
  const put = (lo, hi, into = "base") => all[into].push({ lo, hi });
  put([-2.3, -0.3, -0.5], [2.3, -0.02, 5.3]);
  put([-2.3, HIGH + 0.02, -0.5], [2.3, HIGH + 0.3, 5.3]);
  const [n, f] = [WAYS.R.at[1] - DOOR.half, WAYS.R.at[1] + DOOR.half];
  for (const [s, name] of [[-1, "fillL"], [1, "fillR"]]) {
    const [a, c] = [Math.min(s * 2.03, s * 2.27), Math.max(s * 2.03, s * 2.27)];
    put([a, 0, 0], [c, HIGH, n]);
    put([a, 0, f], [c, HIGH, DEEP]);
    put([a, DOOR.high, n], [c, HIGH, f]);
    put([a, 0, n], [c, DOOR.high, f], name);
  }
  const [b0, b1] = [WAYS.B.at[0] - DOOR.half, WAYS.B.at[0] + DOOR.half];
  put([-2.3, 0, DEEP + 0.03], [b0, HIGH, 5.27]);
  put([b1, 0, DEEP + 0.03], [2.3, HIGH, 5.27]);
  put([b0, DOOR.high, DEEP + 0.03], [b1, HIGH, 5.27]);
  put([b0, 0, DEEP + 0.03], [b1, DOOR.high, 5.27], "fillB");
  put([-2.3, 0, -0.5], [-half - 0.02, HIGH, -0.03]);
  put([half + 0.02, 0, -0.5], [2.3, HIGH, -0.03]);
  put([-half, -0.1, -0.5], [half, low - 0.02, -0.03]);
  put([-half, high + 0.02, -0.5], [half, HIGH, -0.03]);
  return all;
}

// Packs up what's in `b` with its triangles in order of `group`, and says where each begins.
function sorted(b, group, order) {
  const lists = Object.fromEntries(order.map((name) => [name, []]));
  for (let i = 0; i < b.tris.length; i += 3) lists[group(b.corners[b.tris[i]], i)].push(b.tris[i], b.tris[i + 1], b.tris[i + 2]);
  const parts = {};
  let from = 0;
  for (const name of order) { parts[name] = [from, lists[name].length]; from += lists[name].length; }
  b.tris = order.flatMap((name) => lists[name]);
  return { ...b.pack(), parts };
}
export const PARTS = ["base", "fillL", "fillR", "fillB", "overL", "overR", "overB", "shades"];

export function makeRoom(id) {
  const set = SETS[id];
  const b = new Builder();
  b.style = { ...b.style, fine: FINE };
  let part = "base";
  const into = (name, act) => { const from = b.corners.length; part = name; act(); for (const c of b.corners.slice(from)) c.part = part; part = "base"; };
  const slat = (pivot, axis, face) => b.moving({ kind: PRISM, axis, pivot }, face);
  const above = set.wall.filter(([, y1]) => y1 > OVER).map(([y0, y1, style]) => [Math.max(y0, OVER), y1, style]);
  // One strip of wall, whole or only over a door. `sheet` lays a piece of it between two heights.
  const strip = (name, pivot, sheet) => {
    const put = (list) => slat(pivot, 1, () => bands(b, list, sheet));
    if (!name) { into("base", () => put(set.wall)); return; }
    into(`fill${name}`, () => put(set.wall));
    into(`over${name}`, () => put(above));
  };
  const near = (v, at) => Math.abs(v + SLAT / 2 - at) < 0.62;
  for (let i = 0; i < WIDE / SLAT; i++) {
    const x = -2 + i * SLAT;
    into("base", () => slat([x + SLAT / 2, -INSET, 2.5], 2, () => b.look({ ...set.floor, fine: FINE }, () => b.sheet([x - LAP, 0, DEEP], [SLAT + 2 * LAP, 0, 0], [0, 0, -DEEP], { n: [0, 1, 0] }))));
    strip(near(x, WAYS.B.at[0]) ? "B" : "", [x + SLAT / 2, 1.5, DEEP + INSET], (y0, y1) => b.sheet([x + SLAT + LAP, y0, DEEP], [-SLAT - 2 * LAP, 0, 0], [0, y1 - y0, 0], { n: [0, 0, -1], fine: FINE }));
    if (x < -0.99 || x >= 0.99) strip("", [x + SLAT / 2, 1.5, -INSET], (y0, y1) => b.sheet([x - LAP, y0, 0], [SLAT + 2 * LAP, 0, 0], [0, y1 - y0, 0], { n: [0, 0, 1], fine: FINE }));
  }
  // The plate of its bell-pull is on one of the slats, and turns with it.
  if (!set.dark) into("base", () => slat([PULL[0], 1.5, -INSET], 1, () => b.at(PULL, 0, () => {
    b.look({ ...BRASS, gloss: 0.6 }, () => b.box([-0.072, -0.15, 0], [0.072, 0.15, 0.007], { quiet: true }));
    b.look({ paint: PAINT.plates, tint: "#ffffff", gloss: 0.7, metal: 1 }, () => b.sheet([-0.066, 0.008, 0.0085], [0.132, 0, 0], [0, 0.132, 0], { uv: plateUv(PLATE[id]), n: [0, 0, 1] }));
    b.look(EBONY, () => b.at([0, -0.07, 0.007], 0, () => disc(b, 0.03, 0, 0.012)));
    b.look(BRASS, () => { for (const y of [-0.135, 0.145]) for (const x of [-0.055, 0.055]) b.ball([x, y - 0.005, 0.008], 0.005, { sides: 6, quiet: true }); });
  })));
  for (let i = 0; i < DEEP / SLAT; i++) {
    const z = i * SLAT;
    const door = near(z, WAYS.R.at[1]);
    strip(door ? "R" : "", [2 + INSET, 1.5, z + SLAT / 2], (y0, y1) => b.sheet([2, y0, z - LAP], [0, 0, SLAT + 2 * LAP], [0, y1 - y0, 0], { n: [-1, 0, 0], fine: FINE }));
    strip(door ? "L" : "", [-2 - INSET, 1.5, z + SLAT / 2], (y0, y1) => b.sheet([-2, y0, z + SLAT + LAP], [0, 0, -SLAT - 2 * LAP], [0, y1 - y0, 0], { n: [1, 0, 0], fine: FINE }));
  }

  // The furniture comes up through the floor one thing at a time, and what's hung comes down.
  into("base", () => b.moving({ kind: TRAP, pivot: [0, -2.9, 0] }, () => { FURNISH[id](b); for (const clock of [set.clock, set.also]) if (clock && !clock.tall) wallClock(b, clock.at, clock.yaw, clock.r); }));
  const things = new Map();
  const loose = b.corners.filter((c) => c.kind === TRAP);
  for (const c of loose) { const at = things.get(c.own) ?? { lo: 9, x: 0, z: 0, n: 0 }; at.lo = Math.min(at.lo, c.p[1]); at.x += c.p[0]; at.z += c.p[2]; at.n += 1; things.set(c.own, at); }
  for (const c of loose) if (c.metal === 2 || (c.p[1] > 1.45 && things.get(c.own).lo > 1.45)) c.pivot = [c.pivot[0], 3.1, HIGH];

  b.shade(Object.values(boxes()).flat());
  // Where the middle of each thing is, for the shader to work out its turn from.
  const byte = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
  for (const c of loose) { const at = things.get(c.own); c.set = byte(at.x / at.n / 4 + 0.5); c.axis = byte(at.z / at.n / 5); }
  return sorted(b, (c) => (c.shade ? "shades" : c.part), PARTS);
}

// ---------- What all of them share ----------
const CEILING = { paint: PAINT.plain, size: 2.5, tint: "#efe8d8", gloss: 0, fine: 0.35 };

// The ceiling, its cornice, and the wall round the window in the thickness of the wall.
export function makeShell() {
  const b = new Builder();
  b.style = { ...b.style, fine: FINE };
  const { half, low, high } = PANE;
  b.look(CEILING, () => b.sheet([-2, HIGH, 0], [WIDE, 0, 0], [0, 0, DEEP], { n: [0, -1, 0] }));
  b.look({ ...WHITE, tint: "#f1eadb" }, () => {
    for (const [w, h] of [[0.16, 0.05], [0.1, 0.1], [0.045, 0.16]]) {
      b.box([-2, HIGH - h, 0], [2, HIGH, w], { quiet: true });
      b.box([-2, HIGH - h, DEEP - w], [2, HIGH, DEEP], { quiet: true });
      b.box([-2, HIGH - h, 0], [-2 + w, HIGH, DEEP], { quiet: true });
      b.box([2 - w, HIGH - h, 0], [2, HIGH, DEEP], { quiet: true });
    }
  });
  b.look({ ...WHITE, gloss: 0.4, fine: 0.3 }, () => {
    b.sheet([-half, low, 0], [0, 0, -0.48], [0, high - low, 0], { n: [1, 0, 0] });
    b.sheet([half, low, 0], [0, 0, -0.48], [0, high - low, 0], { n: [-1, 0, 0] });
    b.sheet([-half, high, 0], [half * 2, 0, 0], [0, 0, -0.48], { n: [0, -1, 0] });
    b.sheet([-half, low, 0], [half * 2, 0, 0], [0, 0, -0.48], { n: [0, 1, 0] });
    for (const s of [-1, 1]) b.box([s * (half + 0.06) - 0.06, low - 0.05, 0], [s * (half + 0.06) + 0.06, high + 0.12, 0.035], { quiet: true });
    b.box([-half - 0.12, high, 0], [half + 0.12, high + 0.12, 0.035], { quiet: true });
    b.box([-half - 0.14, low - 0.05, 0], [half + 0.14, low, 0.1], { quiet: true });
  });
  b.look(WHITE, () => { b.sheet([-1, 0, 0.001], [2, 0, 0], [0, low, 0], { n: [0, 0, 1] }); b.sheet([-1, high, 0.001], [2, 0, 0], [0, HIGH - high, 0], { n: [0, 0, 1] }); for (const s of [-1, 1]) b.sheet([s * 0.88 - 0.12, low, 0.001], [0.24, 0, 0], [0, high - low, 0], { n: [0, 0, 1] }); });
  b.shade(Object.values(boxes()).flat());
  return b.pack();
}

// What's behind the slats, which is only seen while they turn. One of its walls is left open,
// for the door you're looking through.
export function makeBehind() {
  const b = new Builder();
  const mark = (name, act) => { const from = b.corners.length; act(); for (const c of b.corners.slice(from)) c.part = name; };
  const [n, f] = [WAYS.R.at[1] - 0.62, WAYS.R.at[1] + 0.62];
  const [b0, b1] = [WAYS.B.at[0] - 0.62, WAYS.B.at[0] + 0.62];
  b.look({ paint: PAINT.wood, size: 1, tint: "#3a2c22", gloss: 0, fine: 9 }, () => {
    mark("base", () => {
      b.sheet([-2.28, -0.26, 5.27], [4.56, 0, 0], [0, 0, -5.4], { n: [0, 1, 0] });
      for (const x of [-2.28, 0.9]) b.sheet([x, -0.3, -0.13], [1.38, 0, 0], [0, 3.5, 0], { n: [0, 0, 1] });
      for (const s of [-1, 1]) for (const [a, c] of [[-0.2, n], [f, 5.3]]) b.sheet([s * 2.285, -0.3, a], [0, 0, c - a], [0, 3.5, 0], { n: [-s, 0, 0] });
      for (const [a, c] of [[-2.3, b0], [b1, 2.3]]) b.sheet([a, -0.3, 5.28], [c - a, 0, 0], [0, 3.5, 0], { n: [0, 0, -1] });
    });
    for (const [s, name] of [[-1, "L"], [1, "R"]]) {
      mark(`fill${name}`, () => b.sheet([s * 2.285, -0.3, n], [0, 0, f - n], [0, 3.5, 0], { n: [-s, 0, 0] }));
      mark(`over${name}`, () => b.sheet([s * 2.285, OVER, n], [0, 0, f - n], [0, 1, 0], { n: [-s, 0, 0] }));
    }
    mark("fillB", () => b.sheet([b0, -0.3, 5.28], [b1 - b0, 0, 0], [0, 3.5, 0], { n: [0, 0, -1] }));
    mark("overB", () => b.sheet([b0, OVER, 5.28], [b1 - b0, 0, 0], [0, 1, 0], { n: [0, 0, -1] }));
  });
  return sorted(b, (c) => c.part, PARTS);
}
// The walls as something solid, which only the shadows see.
export function makeHull() {
  const b = new Builder();
  for (const [name, list] of Object.entries(boxes())) { const from = b.corners.length; for (const { lo, hi } of list) b.box(lo, hi, { quiet: true }); for (const c of b.corners.slice(from)) c.part = name; }
  return sorted(b, (c) => c.part, PARTS);
}
// The top of the back stairs: a dark little place with a door in it, outside a room's back wall.
export function makeStairhead() {
  const b = new Builder();
  b.style = { ...b.style, fine: FINE };
  const [x0, x1, z0, z1] = [-2.45, -0.3, 5.3, 7.9];
  const low = { paint: PAINT.wood, size: 0.9, grain: true, tint: "#5a3a26", gloss: 0.3 };
  const wall = [[0, 1.05, low], [1.05, 1.12, { ...WHITE, tint: "#3f2a1c" }], [1.12, HIGH, { paint: PAINT.stripe, size: 1.1, gloss: 0.1, tint: "#a79a86" }]];
  b.look({ paint: PAINT.boards, size: 0.85, tint: "#8a6a4c", gloss: 0.3 }, () => b.sheet([x0, 0, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], { n: [0, 1, 0] }));
  b.look({ ...CEILING, tint: "#b9ad98" }, () => b.sheet([x0, HIGH, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], { n: [0, -1, 0] }));
  const [b0, b1] = [WAYS.B.at[0] - 0.6, WAYS.B.at[0] + 0.6];
  bands(b, wall, (y0, y1) => {
    b.sheet([x0, y0, z1], [0, 0, z0 - z1], [0, y1 - y0, 0], { n: [1, 0, 0] });
    b.sheet([x1, y0, z0], [0, 0, z1 - z0], [0, y1 - y0, 0], { n: [-1, 0, 0] });
    b.sheet([x1, y0, z1], [x0 - x1, 0, 0], [0, y1 - y0, 0], { n: [0, 0, -1] });
    for (const [a, c] of [[x0, b0], [b1, x1]]) b.sheet([a, y0, z0], [c - a, 0, 0], [0, y1 - y0, 0], { n: [0, 0, 1] });
    if (y1 > OVER) b.sheet([b0, Math.max(y0, OVER), z0], [b1 - b0, 0, 0], [0, y1 - Math.max(y0, OVER), 0], { n: [0, 0, 1] });
  });
  b.look({ ...MAHOGANY, gloss: 0.9 }, () => b.pipe([[x1 - 0.1, 0.95, z0 + 0.1], [x1 - 0.1, 0.95, z1]], 0.03, { sides: 10 }));
  b.look(BRASS, () => { for (const z of [z0 + 0.4, z1 - 0.5]) b.rod([x1, 0.9, z], [x1 - 0.1, 0.93, z], 0.01); });
  b.shade([{ lo: [x0 - 0.2, -0.2, z0], hi: [x1 + 0.2, 0, z1] }, { lo: [x0 - 0.2, 0, z0], hi: [x0 - 0.01, HIGH, z1] }, { lo: [x1 + 0.01, 0, z0], hi: [x1 + 0.2, HIGH, z1] }]);
  return b.pack();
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
  // A doorway, in the thickness of a wall, with its frame on both sides.
  const [n, f, top] = [-DOOR.half, DOOR.half, DOOR.high];
  part("doorway", (b) => {
    b.look({ ...WHITE, tint: "#e6ddca", gloss: 0.45 }, () => {
      b.sheet([-0.16, 0, n], [0.32, 0, 0], [0, top, 0], { n: [0, 0, 1] });
      b.sheet([-0.16, 0, f], [0.32, 0, 0], [0, top, 0], { n: [0, 0, -1] });
      b.sheet([-0.16, top, n], [0.32, 0, 0], [0, 0, f - n], { n: [0, -1, 0] });
      for (const [a, c] of [[-0.185, -0.15], [0.15, 0.185]]) { b.box([a, 0, n - 0.13], [c, top + 0.13, n]); b.box([a, 0, f], [c, top + 0.13, f + 0.13]); b.box([a, top, n], [c, top + 0.13, f]); b.box([a - 0.01, top + 0.13, n - 0.16], [c + 0.01, top + 0.18, f + 0.16]); }
    });
    b.look({ ...OAK, tint: "#6d4526" }, () => b.box([-0.16, -0.01, n], [0.16, 0.008, f]));
    // Beside the frame, where it doesn't quite meet the first slat.
    b.look(WHITE, () => { for (const s of [-1, 1]) for (const z of [n, f + 0.15]) b.sheet([s * 0.15, 0, z], [0, 0, -0.15], [0, OVER, 0], { n: [s, 0, 0] }); });
  });
  // The door, hinged at z = 0 and as wide as its doorway toward -z. Glass above, panels below.
  const wide = DOOR.half * 2 - 0.01;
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
    b.look(BRASS, () => { for (const s of [-1, 1]) { b.at([s * 0.022, 0.98, -wide + 0.055], (s * Math.PI) / 2, () => { b.box([-0.028, -0.1, 0], [0.028, 0.1, 0.006]); b.rod([0, 0.02, 0], [0, 0.02, 0.05], 0.009); b.ball([0, 0.02, 0.062], 0.029, { sides: 14, quiet: true }); }); } });
  }, (g) => g.sheet([0, 0.84, -0.1], [0, 0, -(wide - 0.2)], [0, tall - 0.94, 0], { n: [-1, 0, 0] }));
  // The blind on a door that you're not at, hung from y = 0 and a metre long.
  part("blind", (b) => b.look({ paint: PAINT.cloth, tint: "#c9b690", size: 0.5, gloss: 0 }, () => { b.sheet([-0.006, -1, wide / 2 - 0.09], [0, 0, 0.18 - wide], [0, 1, 0], { n: [-1, 0, 0] }); b.sheet([0.006, -1, 0.09 - wide / 2], [0, 0, wide - 0.18], [0, 1, 0], { n: [1, 0, 0] }); }));
  // The dial, which faces +z, and its pointer on a knob.
  part("dial", (b) => {
    const r = DIAL.r;
    b.look({ ...MAHOGANY, tint: "#4a2716" }, () => b.box([-r - 0.03, -r - 0.03, 0], [r + 0.03, r + 0.03, 0.012]));
    b.look({ paint: PAINT.dial, tint: "#ffffff", gloss: 0.6, metal: 1 }, () => b.sheet([-r, -r, 0.0135], [r * 2, 0, 0], [0, r * 2, 0], { uv: [0, 0, 1, 1], n: [0, 0, 1] }));
    });
  part("pointer", (b) => { b.look({ ...EBONY, tint: "#1c1512" }, () => { b.at([0, 0, 0], 0, () => disc(b, 0.05, 0, 0.022)); }); b.look({ ...BRASS }, () => { b.box([-0.009, 0, 0.012], [0.009, 0.1, 0.02]); b.at([0, 0, 0.02], 0, () => disc(b, 0.02, 0, 0.012)); }); });
  const hand = (long, thick) => (b) => b.look({ ...EBONY, gloss: 0.3 }, () => b.box([-thick, -0.02, 0], [thick, long, 0.003]));
  part("hour", hand(0.1, 0.006));
  part("minute", hand(0.15, 0.004));
  part("pendulum", (b) => b.look(BRASS, () => { b.box([-0.004, -0.86, -0.003], [0.004, 0, 0.003]); b.at([0, -0.88, -0.01], 0, () => disc(b, 0.075, 0, 0.02)); }));
  // For the clock room: a toothed wheel a metre across, and a weight with its piece of chain.
  part("wheel", (b) => b.look({ ...BRASS, tint: "#c79443" }, () => {
    const at = (r, a) => [Math.cos(a) * r, Math.sin(a) * r, 0];
    b.pipe(Array.from({ length: 33 }, (_, i) => at(0.43, (i / 32) * Math.PI * 2)), 0.035, { sides: 6 });
    for (let i = 0; i < 5; i++) b.rod(at(0, 0), at(0.43, (i / 5) * Math.PI * 2), 0.022);
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; b.pipe([at(0.44, a), at(0.5, a)], 0.03, { to: 0.02, sides: 5 }); }
    disc(b, 0.09, -0.03, 0.05);
  }));
  part("weight", (b) => { b.look({ ...BRASS, tint: "#b58538" }, () => b.lathe([0, 0, 0], [[0, 0], [0.07, 0.01], [0.075, 0.04], [0.075, 0.34], [0.06, 0.37], [0.015, 0.4], [0.012, 0.44]], { sides: 20 })); b.look(IRON, () => b.rod([0, 0.44, 0], [0, 0.9, 0], 0.007)); });
  // For the cellar: a lever for the side of the board, and a switch with its handle.
  part("lever", (b) => { b.look({ ...BRASS }, () => { b.rod([0, 0, 0], [0, 0.34, 0], 0.014); b.rod([-0.05, 0, 0], [0.05, 0, 0], 0.03); b.ball([0, 0.37, 0], 0.045, { sides: 14, squash: 1.2 }); }); });
  part("switch", (b) => {
    b.look({ paint: PAINT.plain, tint: "#a3281f", gloss: 0.7 }, () => { b.box([-0.15, 0, -0.06], [0.15, 0.4, 0.06]); });
    b.look(IRON, () => { b.box([-0.17, 0.0, -0.07], [0.17, 0.03, 0.07]); b.rod([-0.075, 0.2, 0.07], [0.075, 0.2, 0.07], 0.03); for (const x of [-0.1, 0.1]) b.pipe([[x, 0, 0], [x * 1.3, -0.2, 0.05], [x * 1.7, -0.34, 0]], 0.016); });
    b.look({ paint: PAINT.paper, tint: "#e6d3a8", size: 0.3, gloss: 0 }, () => { b.box([0.05, 0.28, 0.061], [0.13, 0.37, 0.064]); b.box([-0.13, 0.27, 0.061], [-0.05, 0.36, 0.064]); });
  });
  part("handle", (b) => { b.look(IRON, () => { for (const x of [-0.055, 0.055]) b.rod([x, 0, 0], [x, 0.17, 0.02], 0.012); }); b.look({ paint: PAINT.plain, tint: "#1d1a1a", gloss: 0.6 }, () => b.rod([-0.085, 0.175, 0.02], [0.085, 0.175, 0.02], 0.021)); });
  // The handle of a bell-pull, which turns about its own end.
  part("crank", (b) => { b.look(BRASS, () => { b.at([0, 0, 0], 0, () => disc(b, 0.019, 0, 0.02)); b.pipe([[0, 0, 0.012], [0.05, 0.004, 0.02], [0.088, 0, 0.022]], 0.0075, { to: 0.006 }); }); b.look({ paint: PAINT.plain, tint: "#f2ead8", gloss: 0.9 }, () => b.ball([0.1, 0, 0.023], 0.0165, { sides: 12 })); });
  // A bell on its spring, and one that's gone green. They hang from y = 0 and face +z.
  for (const [name, style] of [["bell", { ...BRASS, tint: "#e6b04a", gloss: 1 }], ["oldbell", { paint: PAINT.stone, size: 0.3, tint: "#6d8a74", gloss: 0.15 }]]) {
    part(name, (b) => {
      b.look(IRON, () => b.pipe([[0, 0.0, 0.005], [0, 0.03, 0.02], [0, 0.036, 0.04], [0, 0.022, 0.055], [0, 0.0, 0.056]], 0.0045, { sides: 6 }));
      b.look(style, () => b.lathe([0, -0.07, 0.056], [[0.04, 0], [0.036, 0.012], [0.026, 0.03], [0.022, 0.05], [0.014, 0.064], [0, 0.07]], { sides: 18 }));
      b.look(IRON, () => b.ball([0, -0.072, 0.056], 0.01, { sides: 8 }));
    });
  }
  // A plank door, hinged at x = 0 and as wide as its doorway, toward +x. It faces +z.
  part("plank", (b) => {
    b.look({ ...OAK, tint: "#5b4029", gloss: 0.25 }, () => { for (let i = 0; i < 5; i++) b.box([i * 0.168 + 0.003, 0.01, -0.02], [(i + 1) * 0.168 - 0.003, 1.93, 0.02]); });
    b.look({ ...OAK, tint: "#4a3321", gloss: 0.2 }, () => { for (const y of [0.25, 1.5]) b.box([0.02, y, 0.02], [0.82, y + 0.13, 0.04]); });
    b.look(IRON, () => { for (const y of [0.29, 1.54]) { b.box([0, y, 0.04], [0.5, y + 0.045, 0.047], { quiet: true }); b.ball([0.5, y + 0.022, 0.044], 0.028, { sides: 8, quiet: true }); } });
  });
  // SPOILERS. For the nights.
  part("hooked", (b) => handLamp(b));
  for (const [name, make] of Object.entries({ held: heldLamp, lid, gap, chairs, orme, ormearm: ormeArm, pear: pearPot, peartree: pearTree, tin, fallen, card })) part(name, make);
  part("ormelamp", (b) => handLamp(b, [0, 0, 0], { metal: FLAME, glow: 0.5 }));
  // A covered plate, for the floor.
  part("covered", (b) => {
    b.look({ paint: PAINT.plain, tint: "#f4efe2", gloss: 0.9 }, () => b.lathe([0, 0, 0], [[0.09, 0], [0.15, 0.015], [0.155, 0.02], [0.1, 0.012]], { sides: 26 }));
    b.look({ paint: PAINT.plain, tint: "#cfd3d4", gloss: 0.95, metal: 1 }, () => { b.lathe([0, 0.015, 0], [[0.12, 0], [0.118, 0.03], [0.09, 0.075], [0.045, 0.1], [0, 0.106]], { sides: 26 }); b.ball([0, 0.128, 0], 0.014, { sides: 10 }); });
    b.look({ paint: PAINT.cloth, tint: "#f0ece0", size: 0.3, gloss: 0 }, () => b.at([0.2, 0.004, 0.02], 0.2, () => b.box([-0.03, 0, -0.1], [0.03, 0.006, 0.1])));
  });
  // And one that's been eaten off, with its cover beside it.
  part("eaten", (b) => {
    b.look({ paint: PAINT.plain, tint: "#f4efe2", gloss: 0.9 }, () => b.lathe([0, 0, 0], [[0.09, 0], [0.15, 0.015], [0.155, 0.02], [0.1, 0.012], [0, 0.012]], { sides: 26 }));
    b.look({ paint: PAINT.plain, tint: "#c98a3c", gloss: 0.2 }, () => { for (let i = 0; i < 7; i++) b.ball([0.07 * Math.sin(i * 2.4) * (0.4 + i / 10), 0.014, 0.07 * Math.cos(i * 2.4) * (0.4 + i / 10)], 0.005, { sides: 6 }); });
    b.look({ paint: PAINT.plain, tint: "#cfd3d4", gloss: 0.95, metal: 1 }, () => { b.at([-0.3, 0, 0.04], 0, () => { b.lathe([0, 0, 0], [[0.12, 0], [0.118, 0.03], [0.09, 0.075], [0.045, 0.1], [0, 0.106]], { sides: 26 }); b.ball([0, 0.113, 0], 0.014, { sides: 10 }); }); b.box([0.03, 0.02, -0.11], [0.042, 0.024, 0.07]); });
    b.look({ paint: PAINT.cloth, tint: "#f0ece0", size: 0.3, gloss: 0 }, () => b.at([0.2, 0.004, 0.02], 0.5, () => b.box([-0.05, 0, -0.06], [0.04, 0.02, 0.07])));
  });
  // What can be carried off.
  part("accumulator", accumulator);
  part("trunk", greenTrunk);
  // Pencil, a few short lines of it, too small to read from across the room, in four shapes.
  for (const [k, rows] of [[9, 10, 8, 5], [6, 9, 10, 9], [10, 7, 4], [8, 10, 9, 10, 3]].entries()) part(`scrawl${k}`, (b) => {
    b.look({ paint: PAINT.plain, tint: "#24211f", gloss: 0 }, () => {
      for (let row = 0; row < rows.length; row++) for (let i = 0, x = -0.045; i < rows[row]; i++) {
        const tall = [0.007, 0.011, 0.006, 0.013][(i * 7 + row * 5 + k) % 4];
        if ((i * 5 + row + k) % 4) b.at([x, 0.03 - row * 0.02, 0], 0, () => { b.box([0, 0, 0], [0.0022, tall, 0.0012], { quiet: true }); b.box([0, 0, 0], [0.0085, 0.0022, 0.0012], { quiet: true }); });
        x += 0.0095;
      }
    });
  });
  // SPOILERS. Somebody at a window, seen from outside with the light behind them, and the arm
  // they have up, which turns at the shoulder.
  const navy = { paint: PAINT.cloth, tint: "#26364c", size: 0.3, gloss: 0 };
  part("somebody", (b) => {
    b.look(navy, () => { b.lathe([0, -0.2, 0], [[0.18, 0], [0.18, 0.7], [0.14, 1.02], [0.165, 1.3], [0.175, 1.46], [0.13, 1.56], [0.05, 1.62]], { sides: 20 }); for (const x of [-0.15, 0.15]) b.ball([x, 1.3, 0], 0.075, { sides: 14 }); b.pipe([[-0.16, 1.31, 0], [-0.225, 1.04, 0.02], [-0.2, 0.78, -0.04]], 0.052, { sides: 12 }); });
    b.look({ paint: PAINT.plain, tint: "#c99a78", gloss: 0.2 }, () => { b.rod([0, 1.36, 0], [0, 1.46, 0], 0.045); b.ball([0, 1.56, 0], 0.1, { sides: 16, squash: 1.2 }); b.ball([-0.2, 0.75, -0.045], 0.042, { sides: 8 }); });
    b.look({ paint: PAINT.cloth, tint: "#2a1a12", size: 0.1, gloss: 0.2 }, () => { b.ball([0, 1.605, 0.018], 0.113, { sides: 16, squash: 1.02 }); b.ball([0.02, 1.7, 0.07], 0.06, { sides: 12 }); });
  });
  part("arm", (b) => {
    b.look(navy, () => { b.ball([0, 0, 0], 0.07, { sides: 12 }); b.pipe([[-0.03, -0.02, 0], [0.06, 0.07, 0], [0.115, 0.17, 0], [0.12, 0.36, -0.02]], 0.052, { sides: 12 }); });
    b.look({ paint: PAINT.plain, tint: "#c99a78", gloss: 0.2 }, () => { b.ball([0.12, 0.4, -0.02], 0.045, { sides: 10, squash: 1.1 }); for (const a of [-0.35, -0.12, 0.12, 0.35]) b.rod([0.12 + a * 0.06, 0.42, -0.02], [0.12 + a * 0.13, 0.5, -0.02], 0.011); });
  });
  // And at the very end, somebody standing in the square. They face the lowest z.
  const coat = { paint: PAINT.cloth, tint: "#74292f", size: 0.35, gloss: 0 };
  const skin = { paint: PAINT.plain, tint: "#c99a78", gloss: 0.15 };
  part("older", (b) => {
    b.look(coat, () => {
      b.lathe([0, 0.3, 0], [[0.245, 0], [0.235, 0.05], [0.185, 0.45], [0.16, 0.66], [0.175, 0.88], [0.18, 1.0], [0.14, 1.09], [0.07, 1.14]], { sides: 26 });
      for (const x of [-0.15, 0.15]) b.ball([x, 1.3, 0], 0.078, { sides: 14 });
      b.pipe([[0.165, 1.31, 0], [0.225, 1.06, 0.01], [0.215, 0.84, -0.06]], 0.055, { sides: 12 });
      for (const y of [0.78, 0.96, 1.14]) b.ball([0.02, y, -0.178], 0.016, { sides: 8 });
    });
    b.look({ ...coat, tint: "#551c22" }, () => { b.box([-0.012, 0.32, -0.245], [0.0, 1.2, -0.16], { quiet: true }); });
    b.look({ paint: PAINT.cloth, tint: "#d9b04a", size: 0.2, gloss: 0 }, () => { b.lathe([0, 1.37, 0], [[0.1, 0], [0.108, 0.035], [0.1, 0.075], [0.06, 0.085]], { sides: 20 }); b.box([-0.085, 1.12, -0.196], [-0.02, 1.4, -0.165]); });
    b.look({ paint: PAINT.cloth, tint: "#2b2f3a", size: 0.3, gloss: 0 }, () => { for (const x of [-0.07, 0.07]) b.rod([x, 0.06, 0], [x, 0.34, 0], 0.045); });
    b.look({ paint: PAINT.plain, tint: "#2a1a12", gloss: 0.6 }, () => { for (const x of [-0.07, 0.07]) { b.ball([x, 0.045, -0.05], 0.06, { sides: 12, squash: 0.7 }); b.ball([x, 0.045, 0.02], 0.055, { sides: 12, squash: 0.75 }); } });
    b.look(skin, () => { b.rod([0, 1.4, 0], [0, 1.5, 0], 0.045); b.ball([0, 1.575, 0], 0.098, { sides: 20, squash: 1.2 }); b.ball([0, 1.565, -0.1], 0.016, { sides: 8, squash: 1.2 }); b.ball([0.212, 0.8, -0.068], 0.044, { sides: 10 }); for (const x of [-0.097, 0.097]) b.ball([x, 1.57, 0.005], 0.022, { sides: 8 }); });
    b.look({ paint: PAINT.plain, tint: "#1d1a1a", gloss: 0.7 }, () => { for (const x of [-0.035, 0.035]) b.ball([x, 1.59, -0.089], 0.0095, { sides: 8 }); });
    b.look({ paint: PAINT.plain, tint: "#8f4a3f", gloss: 0.1 }, () => b.pipe([[-0.03, 1.527, -0.087], [0, 1.519, -0.093], [0.03, 1.527, -0.087]], 0.0055, { sides: 6 }));
    b.look({ paint: PAINT.cloth, tint: "#eeebe6", size: 0.1, gloss: 0.1 }, () => { b.ball([0, 1.618, 0.024], 0.114, { sides: 20, squash: 1.02 }); b.ball([0, 1.712, 0.075], 0.058, { sides: 14 }); for (const x of [-0.036, 0.036]) b.pipe([[x - 0.016, 1.614, -0.09], [x + 0.016, 1.615, -0.09]], 0.004, { sides: 6 }); });
    // A paper bag.
    b.look({ paint: PAINT.paper, tint: "#c8a878", size: 0.4, gloss: 0 }, () => b.at([0.215, 0.56, -0.07], 0.3, () => { b.box([-0.08, 0, -0.045], [0.08, 0.2, 0.045]); b.box([-0.075, 0.2, -0.012], [0.075, 0.235, 0.012]); }));
  });
  part("olderarm", (b) => {
    b.look(coat, () => { b.ball([0, 0, 0], 0.072, { sides: 12 }); b.pipe([[-0.03, -0.02, 0], [0.06, 0.07, 0], [0.115, 0.17, 0], [0.12, 0.34, -0.02]], 0.055, { sides: 12 }); });
    b.look(skin, () => { b.ball([0.12, 0.395, -0.02], 0.045, { sides: 10, squash: 1.1 }); for (const a of [-0.35, -0.12, 0.12, 0.35]) b.rod([0.12 + a * 0.06, 0.42, -0.02], [0.12 + a * 0.13, 0.495, -0.02], 0.011); });
  });
  part("globe", (b) => b.look({ paint: PAINT.globe, tint: "#ffffff", gloss: 0.8, size: 0.9 }, () => b.ball([0, 0, 0], 0.27, { sides: 30, quiet: true })));
  part("record", (b) => { b.look({ ...EBONY, gloss: 0.9 }, () => b.lathe([0, 0, 0], [[0.15, 0], [0.15, 0.006], [0.055, 0.006]], { sides: 30, quiet: true })); b.look({ paint: PAINT.dial, tint: "#c0563c", size: 0.12 }, () => b.sheet([-0.04, 0.007, 0.04], [0.08, 0, 0], [0, 0, -0.08], { uv: [0, 0, 1, 1], n: [0, 1, 0] })); });
  part("kettle", (b) => {
    b.look(COPPER, () => { b.lathe([0, 0, 0], [[0.1, 0], [0.13, 0.02], [0.135, 0.07], [0.11, 0.13], [0.06, 0.16], [0.05, 0.165], [0.02, 0.18], [0.02, 0.2], [0, 0.205]], { sides: 22, quiet: true }); b.pipe([[-0.11, 0.06, 0], [-0.17, 0.1, 0], [-0.2, 0.17, 0]], 0.022, { to: 0.013 }); });
    b.look(EBONY, () => b.pipe([[-0.09, 0.13, 0], [-0.07, 0.24, 0], [0.07, 0.24, 0], [0.09, 0.13, 0]], 0.01));
  });
  return parts;
}
