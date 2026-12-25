// XXXII, the Hearth Hall: a fireplace you could stand up in, on the left, as its
// chimney is in the south-west corner. A window beyond it, a door ahead on the
// right and one on your right; the last is behind you.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function hearth(state) {
  const burning = !state.puzzles.fire || state.puzzles.fire === "lit";
  const s = sketch({ w: 7, d: 6.6, h: 3.9, seed: 608 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ boards: 14, dado: 0 })];
  svg.push(...s.windows(state, { "window-0": ["left", 5.2, 1.1, 1.2, 3] }), ...s.doors(state, { "door-1": ["right", 1.96], "door-2": ["back", 4.7] }));

  // The chimney breast, up to the ceiling, and the hearth in it.
  const [x, z0, z1] = [-2.35, 2.0, 4.7];
  svg.push(s.face([[x, 0, z0], [x, 0, z1], [x, 3.9, z1], [x, 3.9, z0]], "stone", 2), s.face([[-3.5, 0, z0], [x, 0, z0], [x, 3.9, z0], [-3.5, 3.9, z0]], "stone-side", 2));
  let blocks = "";
  for (let i = 0; i < 9; i++) for (let k = i % 2 ? 0.3 : 0.62; k < 2.7; k += 0.64) if (i > 5 || k < 0.4 || k > 2.3) blocks += s.stroke([x, i * 0.42, z0 + k], [x, (i + 1) * 0.42, z0 + k]);
  for (let i = 6; i < 9; i++) blocks += s.stroke([x, i * 0.42, z0], [x, i * 0.42, z1]);
  svg.push(s.lines(blocks, "faint"));
  const mouth = (y0, y1, a, b, out = 0.01) => [[x + out, y0, z0 + a], [x + out, y0, z0 + b], [x + out, y1, z0 + b], [x + out, y1, z0 + a]];
  const grate = s.part("grate", [s.face(mouth(0, 2.1, 0.42, 2.28), "coal", 1), s.fill(mouth(0.02, 2.0, 0.55, 2.15), burning ? "fire" : "shade")]);
  for (let i = 0; i < 6; i++) grate.append(s.face(mouth(0.12, 0.5, 0.7 + i * 0.24, 0.76 + i * 0.24, 0.2), "iron", 0, "fine"));
  const [fx, fy] = s.P([x + 0.12, 0.4, z0 + 1.35]);
  if (burning) for (const [dx, k] of [[-13, 0.9], [0, 1.5], [12, 1.1]]) grate.append(draw("path", { class: "pal-s-flame", d: `M${t(fx + dx - 9 * k)} ${t(fy)}q0 ${t(-14 * k)} ${t(6 * k)} ${t(-18 * k)}q1 ${t(7 * k)} ${t(4 * k)} ${t(8 * k)}q-1 ${t(-13 * k)} ${t(4 * k)} ${t(-18 * k)}q0 ${t(16 * k)} ${t(5 * k)} ${t(28 * k)}z` }));
  // The damper, on its chain.
  const [cx, cy] = s.P([x + 0.05, 2.05, z0 + 0.62]);
  grate.append(draw("path", { class: "pal-s-line", d: `M${t(cx)} ${t(cy)}v46m-4 0h8l-2 8h-4z` }));
  svg.push(grate, s.box(-2.45, -2.05, 2.28, 2.42, z0 - 0.1, z1 + 0.1, "wood"));
  svg.push(s.part("card", s.face([[-2.1, 2.44, 3.0], [-2.1, 2.44, 3.7], [-2.2, 2.98, 3.7], [-2.2, 2.98, 3.0]], "paper", 0, "fine")));

  // A straw hat, on a nail between the doors.
  const [hx, hy] = s.P(s.on("back", 3.35, 2.15, -0.06));
  svg.push(s.part("hat", [draw("ellipse", { class: "pal-s-honey pal-s-edge", cx: t(hx), cy: t(hy), rx: 21, ry: 14 }), draw("ellipse", { class: "pal-s-fine", cx: t(hx), cy: t(hy - 1), rx: 11, ry: 8 }), draw("path", { class: "pal-s-line", d: `M${t(hx - 11)} ${t(hy + 2)}q11 7 22 0m-5 -9l8 -8` })]));
  svg.push(s.lamp(0.6, 3.4, 0.9, true));

  // The settle, its back to you.
  const settle = s.part("settle", [s.box(-0.75, 2.45, 0, 0.5, 1.75, 2.3, "wood"), s.box(-0.75, 2.45, 0, 1.16, 1.65, 1.75, "wood")]);
  settle.append(s.lines([0, 1, 2, 3, 4].flatMap((i) => [s.outline([[-0.65 + i * 0.61, 0.2, 1.64], [-0.13 + i * 0.61, 0.2, 1.64], [-0.13 + i * 0.61, 1.04, 1.64], [-0.65 + i * 0.61, 1.04, 1.64]]), s.stroke([-0.5 + i * 0.61, 0.82, 1.64], [-0.28 + i * 0.61, 0.9, 1.64])]), "fine"));
  svg.push(settle);
  return svg;
}
