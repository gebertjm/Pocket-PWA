// A room that nobody copied from anything: a door ahead, one on each side and one
// behind you, no lamp, and a chair.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function space(state) {
  const s = sketch({ w: 4.2, d: 6.2, h: 3.5, seed: 42 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ dado: 0 })];
  svg.push(...s.doors(state, { "door-1": ["back", 1.55], "door-2": ["left", 1.2], "door-3": ["right", 3.9] }));

  // The boards have been drawn round the chair, and then not gone on with.
  const floor = s.part("floor", s.fill([[-1.3, 0.005, 1.1], [1.3, 0.005, 1.1], [1.1, 0.005, 4.2], [-1.1, 0.005, 4.2]], "worn"));
  floor.append(s.lines([-1.1, -0.75, -0.4, -0.05, 0.3, 0.65, 1.0].map((x, i) => s.stroke([x, 0.01, 1.2 + (i % 3) * 0.25], [x * 0.95, 0.01, 4.0 - (i % 2) * 0.5])), "faint"));
  svg.push(floor);

  // Light, from the paper itself.
  const [lx, ly] = s.P([0, 1.0, 2.8]);
  const stops = [0.55, 0.2, 0].map((o, i) => draw("stop", { offset: i / 2, "stop-color": "#ffd870", "stop-opacity": o }));
  svg.push(draw("radialGradient", { id: "pal-paper-glow" }, stops), draw("circle", { fill: "url(#pal-paper-glow)", cx: t(lx), cy: t(ly), r: 150 }));

  // The chair, in one line, by somebody who had never drawn one before.
  const [z0, z1, x0, x1] = [2.35, 3.05, -0.38, 0.38];
  const chair = s.part("chair", [s.box(x0, x0 + 0.08, 0, 0.5, z1 - 0.08, z1, "wood"), s.box(x1 - 0.08, x1, 0, 0.5, z1 - 0.08, z1, "wood"), s.face([[x0, 0.55, z1], [x1, 0.55, z1], [x1 - 0.02, 1.3, z1 + 0.1], [x0 + 0.03, 1.32, z1 + 0.1]], "wood", 3)]);
  chair.append(s.lines([-0.18, 0, 0.18].map((x) => s.stroke([x, 0.6, z1], [x, 1.22, z1 + 0.08])), "fine"), s.box(x0, x1, 0.48, 0.56, z0, z1, "wood"), s.box(x0, x0 + 0.08, 0, 0.48, z0, z0 + 0.08, "wood"), s.box(x1 - 0.08, x1, 0, 0.48, z0, z0 + 0.08, "wood"));
  chair.append(s.flat(-0.2, 0.2, 2.45, 2.85, 0.57, "paper", 0.03), s.writing(-0.15, 0.14, 2.52, 2.8, 0.575, 3));
  svg.push(chair);

  return svg;
}
