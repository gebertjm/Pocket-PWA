// The surveyor's own room, in the three ways its plate can be inked. Two squares
// long: a bed down one side, and places for what the player has chosen to keep.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

const t = (v) => v.toFixed(1);

// `m` is the side the bed is on: 1 for the right, -1 for the left. `seat`: whether
// a window seat runs down the other, instead of a table standing there.
function room(state, m, openings, seat = false) {
  const { there } = state;
  const s = sketch({ w: 4.2, d: 6.2, h: 3.5, seed: 427 + m });
  const svg = [s.shell({ boards: 9 }), ...openings(s)];
  const box = (a, b, ...rest) => s.box(Math.min(a * m, b * m), Math.max(a * m, b * m), ...rest);
  const at = (x, y, z) => s.P([x * m, y, z]);
  const keep = (key, make) => { if (there.has(key)) svg.push(s.part(key, make())); };
  const wall = m > 0 ? (z0, z1, y0, y1, out) => s.pane("right", s.d - z1, s.d - z0, y0, y1, out) : (z0, z1, y0, y1, out) => s.pane("left", z0, z1, y0, y1, out);

  // On the walls: a clock, a key on its hook, and a photograph.
  keep("clock", () => {
    const [x, y] = at(-1.35, 2.25, 6.1);
    return [draw("path", { class: "pal-s-wood pal-s-edge", d: `M${t(x - 12)} ${t(y - 13)}h24v34l-12 8 -12 -8z` }), draw("circle", { class: "pal-s-china pal-s-edge", cx: t(x), cy: t(y), r: 9 }), draw("path", { class: "pal-s-line", d: `M${t(x)} ${t(y - 6)}V${t(y)}l4 3M${t(x)} ${t(y + 12)}v8` }), draw("circle", { class: "pal-s-brass", cx: t(x), cy: t(y + 21), r: 2.6 })];
  });
  keep("key", () => {
    const [x, y] = at(1.2, 1.95, 6.15);
    return [draw("path", { class: "pal-s-bold", d: `M${t(x - 4)} ${t(y - 4)}q4 5 8 0` }), draw("path", { class: "pal-s-brassline", d: `M${t(x)} ${t(y)}a4 4 0 1 1 -.1 0M${t(x)} ${t(y + 8)}v13m0 -2h5m-5 -4h4` })];
  });
  keep("twenty", () => {
    const inner = wall(3.95, 5.05, 1.68, 2.32, -0.05);
    const [a, b] = [wall(4.05, 4.95, 1.86, 1.94, -0.06), wall(4.05, 4.95, 1.94, 2.12, -0.06)];
    return [s.face(wall(3.85, 5.15, 1.58, 2.42, -0.04), "wood", 1), s.fill(inner, "slate"), s.fill(a, "white"), ...[0.08, 0.27, 0.46, 0.65, 0.84].map((k) => { const p = b[0].map((v, i) => v + (b[1][i] - v) * k); const [x, y] = s.P([p[0], 2.02, p[2]]); return draw("circle", { class: "pal-s-white", cx: t(x), cy: t(y), r: 2.3 }); })];
  });

  // In the far corner, a machine with a horn.
  keep("wax", () => {
    const [x, y] = at(-1.62, 0.78, 5.1);
    return [box(-1.95, -1.3, 0, 0.5, 4.9, 5.5, "wood"), box(-1.85, -1.4, 0.5, 0.7, 5.0, 5.4, "iron"), draw("path", { class: "pal-s-copper", d: `M${t(x)} ${t(y)}q${4 * m} -12 ${12 * m} -20l${12 * m} 10q${-12 * m} 3 ${-24 * m} 10z` }), draw("ellipse", { class: "pal-s-copper", cx: t(x + 18 * m), cy: t(y - 15), rx: 6.5, ry: 9, transform: `rotate(${-50 * m} ${t(x + 18 * m)} ${t(y - 15)})` })];
  });

  // The bed.
  const bed = s.part("bed", [box(0.92, 2.05, 0.12, 0.42, 3.2, 5.7, "wood"), box(0.92, 2.05, 0, 0.95, 5.7, 5.8, "wood"), box(0.96, 2.03, 0.42, 0.6, 3.25, 5.65, "white"), box(1.12, 1.9, 0.6, 0.76, 5.05, 5.55, "white")]);
  const quilt = (a, b, z0, z1) => [[a * m, 0.61, z0], [b * m, 0.61, z0], [b * m, 0.61, z1], [a * m, 0.61, z1]];
  for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) if ((i + k) % 2) bed.append(s.fill(quilt(0.98 + k * 0.35, 1.33 + k * 0.35, 3.27 + i * 0.4, 3.67 + i * 0.4), i % 3 ? "violet" : "sky"));
  bed.append(s.lines(s.outline(quilt(0.98, 2.02, 3.27, 4.87)), "fine"));
  svg.push(bed);

  // A chair in one line, and what may be on it.
  const [x0, x1, z0, z1] = [-0.85, -0.17, 2.1, 2.7];
  const chair = s.part("chair", [box(x0, x0 + 0.07, 0, 0.5, z1 - 0.07, z1), box(x1 - 0.07, x1, 0, 0.5, z1 - 0.07, z1), s.face([[x0 * m, 0.55, z1], [x1 * m, 0.55, z1], [(x1 - 0.02) * m, 1.28, z1 + 0.1], [(x0 + 0.03) * m, 1.3, z1 + 0.1]], "wood", 3)]);
  chair.append(s.lines([-0.68, -0.51, -0.34].map((x) => s.stroke([x * m, 0.6, z1], [x * m, 1.2, z1 + 0.08])), "fine"), box(x0, x1, 0.48, 0.56, z0, z1), box(x0, x0 + 0.07, 0, 0.48, z0, z0 + 0.07), box(x1 - 0.07, x1, 0, 0.48, z0, z0 + 0.07));
  svg.push(chair);
  keep("seat", () => { const [x, y] = at(-0.51, 0.57, 2.3); return [draw("path", { class: "pal-s-paper pal-s-edge", d: `M${t(x - 10)} ${t(y)}l2 -13h17l1 13z` }), draw("path", { class: "pal-s-fine", d: `M${t(x - 5)} ${t(y - 8)}h9m-10 4h10` })]; });

  // Somewhere to put a cup down.
  const top = seat ? 0.52 : 0.74;
  if (seat) svg.push(box(-2.1, -1.5, 0, 0.42, 0.9, 4.6, "wood"), box(-2.1, -1.48, 0.42, top, 0.9, 4.6, "book-red"));
  else svg.push(s.table(Math.min(-1.95 * m, -0.95 * m), Math.max(-1.95 * m, -0.95 * m), 1.0, 1.9, top));
  const [cup, pot] = seat ? [[-1.78, 1.4], [-1.78, 3.4]] : [[-1.72, 1.25], [-1.2, 1.6]];
  keep("cress", () => {
    const [x, y] = at(pot[0], top, pot[1]);
    const blades = Array.from({ length: 9 }, (_, i) => `M${t(x - 10 + i * 2.5)} ${t(y - 13)}q${i % 2 ? 2 : -2} -5 ${i % 2 ? 1 : -1} ${-9 - (i % 3) * 2}`).join("");
    return [draw("path", { class: "pal-s-sprout", d: blades }), draw("path", { class: "pal-s-copper", d: `M${t(x - 13)} ${t(y - 14)}h26l-4 15h-18z` })];
  });
  keep("broth", () => {
    const [x, y] = at(cup[0], top, cup[1]);
    return [draw("path", { class: "pal-s-china pal-s-edge", d: `M${t(x - 12)} ${t(y - 16)}h24l-4 17h-16zm24 3q8 0 6 6t-9 3` }), draw("path", { class: "pal-s-heat", d: `M${t(x - 4)} ${t(y - 21)}q3 -4 0 -8t0 -8M${t(x + 5)} ${t(y - 21)}q3 -4 0 -8t0 -8` })];
  });

  // A house of card, on a stool.
  keep("model", () => {
    const [x, y] = at(0.45, 0.5, 2.95);
    return [box(0.19, 0.71, 0.42, 0.5, 2.7, 3.2, "wood"), box(0.21, 0.27, 0, 0.42, 2.72, 2.78, "wood"), box(0.63, 0.69, 0, 0.42, 2.72, 2.78, "wood"), draw("path", { class: "pal-s-white pal-s-edge", d: `M${t(x - 14)} ${t(y)}v-17l14 -10 14 10v17z` }), draw("path", { class: "pal-s-fine", d: `M${t(x - 17)} ${t(y - 15)}l17 -12 17 12M${t(x - 9)} ${t(y - 14)}h5v5h-5zM${t(x - 3)} ${t(y)}v-8h6v8` }), draw("path", { class: "pal-s-flame pal-s-edge", d: `M${t(x + 4)} ${t(y - 14)}h5v5h-5z` })];
  });

  // The box it all comes out of.
  svg.push(s.part("box", [box(0.75, 1.42, 0, 0.36, 0.8, 1.3, "sand"), s.face([[0.75 * m, 0.36, 1.3], [1.42 * m, 0.36, 1.3], [1.44 * m, 0.62, 1.47], [0.73 * m, 0.62, 1.47]], "sand-side")]));
  svg.push(s.lamp(0, 2.7, 0.6, true));
  return svg;
}

export const ends = (state) => room(state, 1, (s) => [...s.windows(state, { "window-0": ["left", 3.75, 1.35, 1.25, 2.7] }), ...s.doors(state, { "door-1": ["back", 1.55] })]);
export const corner = (state) => room(state, -1, (s) => s.windows(state, { "window-0": ["back", 1.3, 1.6, 1.25, 2.7], "window-1": ["right", 1.1, 1.35, 1.25, 2.7] }));
export const bay = (state) => room(state, 1, (s) => [...s.windows(state, { "window-0": ["left", 1.05, 1.45, 1.05, 2.7], "window-1": ["left", 3.6, 1.7, 1.05, 2.7] }), ...s.doors(state, { "door-0": ["right", 3.9] })], true);
