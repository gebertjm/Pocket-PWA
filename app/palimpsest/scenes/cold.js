// The Cold Store: no window, and no door but the one behind you. The far wall has
// been painted to look like a corridor.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function cold(state) {
  const s = sketch({ w: 4.2, d: 5.6, h: 3.3, seed: 32 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ tiles: 7, dado: 0 })];

  // A corridor in one-point perspective, painted flat, frame and all.
  const [a, b, y1] = [1.2, 3.0, 2.35];
  const at = (k, y) => s.on("back", k, y, -0.03);
  const inner = [[1.86, 0.62], [2.34, 0.62], [2.34, 1.6], [1.86, 1.6]].map(([k, y]) => at(k, y));
  const outer = [at(a, 0.05), at(b, 0.05), at(b, y1), at(a, y1)];
  const wall = s.part("wall", [s.face(outer, "sand", 2), s.fill([outer[0], outer[1], inner[1], inner[0]], "tile"), s.fill([outer[3], outer[2], inner[2], inner[3]], "paper"), s.face(inner, "paper")]);
  wall.append(s.lines(outer.map((p, i) => s.stroke(p, inner[i]))), s.face([at(1.98, 0.62), at(2.22, 0.62), at(2.22, 1.3), at(1.98, 1.3)], "leaf"));
  const [kx, ky] = s.P(at(2.18, 0.94));
  wall.append(draw("circle", { class: "pal-s-knob", cx: t(kx), cy: t(ky), r: 1.6 }));
  svg.push(wall);

  // Hooks on a rail down the right, and the ham that is left.
  svg.push(s.lines(s.stroke(s.on("right", 1.0, 2.75, -0.35), s.on("right", 4.2, 2.75, -0.35)), "bold"));
  const hams = s.part("hams");
  for (const [i, k] of [1.4, 2.35, 3.3].entries()) {
    const [x, y] = s.P(s.on("right", k, 2.75, -0.35));
    hams.append(draw("path", { class: "pal-s-bold", d: `M${t(x)} ${t(y)}v14q0 7 -5 5` }));
    if (i === 1) hams.append(draw("path", { class: "pal-s-book-red pal-s-edge", d: `M${t(x - 3)} ${t(y + 18)}q8 6 13 24q6 26 -8 34q-19 3 -21 -20q0 -24 10 -38z` }), draw("path", { class: "pal-s-paper pal-s-edge", d: `M${t(x + 10)} ${t(y + 42)}q6 24 -8 32q-6 -16 8 -32z` }));
  }
  svg.push(hams);

  // Ice, in blocks, up the left.
  const ice = [];
  for (let row = 0; row < 3; row++) for (let i = 0; i < 3; i++) if (row + i < 5) ice.push(s.box(-2.05, -1.15 - row * 0.08, row * 0.62, row * 0.62 + 0.6, 4.6 - i * 0.72, 5.25 - i * 0.72, "ice"));
  svg.push(...ice, s.lamp(0.1, 3.2, 0.5, true));

  // The old safe, with its wire door, and what is frozen behind it.
  const [x0, x1] = [-1.5, -0.55];
  const safe = s.part("safe", [s.box(x0, x1, 0.12, 1.45, 1.75, 2.5, "wood"), s.face([[x0 + 0.09, 0.22, 1.74], [x1 - 0.09, 0.22, 1.74], [x1 - 0.09, 1.35, 1.74], [x0 + 0.09, 1.35, 1.74]], "ice", 1)]);
  const [dx, dy] = s.P([(x0 + x1) / 2, 0.82, 1.73]);
  safe.append(draw("path", { class: "pal-s-sprout", d: `M${t(dx)} ${t(dy + 4)}q3 12 0 24` }), ...[0, 60, 120, 180, 240, 300].map((r) => draw("ellipse", { class: "pal-s-white pal-s-edge", cx: t(dx), cy: t(dy - 5), rx: 2.6, ry: 5, transform: `rotate(${r} ${t(dx)} ${t(dy)})` })), draw("circle", { class: "pal-s-flame pal-s-edge", cx: t(dx), cy: t(dy), r: 3 }));
  let wire = "";
  for (let i = 1; i < 7; i++) wire += s.stroke([x0 + 0.09 + i * 0.11, 0.22, 1.72], [x0 + 0.09 + i * 0.11, 1.35, 1.72]);
  for (let i = 1; i < 9; i++) wire += s.stroke([x0 + 0.09, 0.22 + i * 0.125, 1.72], [x1 - 0.09, 0.22 + i * 0.125, 1.72]);
  safe.append(s.lines(wire, "faint"));
  svg.push(safe);

  // The crock, and the house in the flour.
  const [cx, cy] = s.P([1.0, 0, 1.9]);
  svg.push(s.part("crock", [
    draw("path", { class: "pal-s-china pal-s-edge", d: `M${t(cx - 30)} ${t(cy - 46)}q-6 26 6 46h48q12 -20 6 -46z` }), draw("ellipse", { class: "pal-s-white pal-s-edge", cx: t(cx), cy: t(cy - 46), rx: 30, ry: 9 }),
    draw("path", { class: "pal-s-paper pal-s-edge", d: `M${t(cx - 9)} ${t(cy - 46)}v-22l9 -8 9 8v22z` }), draw("path", { class: "pal-s-fine", d: `M${t(cx - 9)} ${t(cy - 57)}h18m-14 -7h3v4h-3zm7 0h3v4h-3zm-7 11h3v7h-3zm7 0h3v4h-3z` }),
  ]));
  return svg;
}
