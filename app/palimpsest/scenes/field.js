// XXXV, the Field Office: a trestle and a stool, and half of it still a tent. A
// window on the left, a door ahead on the right and another on your right.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function field(state) {
  const s = sketch({ w: 6.4, d: 4.8, h: 3.6, seed: 945 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ boards: 9, dado: 0 })];
  svg.push(...s.windows(state, { "window-0": ["left", 2.2, 1.4, 1.1, 2.7] }), ...s.doors(state, { "door-0": ["right", 1.8], "door-1": ["back", 4.45] }));

  // Canvas still hangs from the ceiling at the far end.
  svg.push(s.face([[-3.2, 3.6, 4.75], [0.6, 3.6, 4.75], [0.1, 2.75, 4.7], [-3.2, 2.35, 4.7]], "sand", 1), s.lines([-2.4, -1.5, -0.6].map((x) => s.stroke([x, 3.55, 4.72], [x - 0.12, 2.55, 4.69])), "fine"));
  svg.push(s.part("canvas", [s.box(-2.9, -0.9, 0, 0.5, 4.0, 4.55, "sand"), s.lines([-2.5, -1.9, -1.3].map((x) => s.stroke([x, 0, 3.99], [x, 0.5, 3.99]))), s.face([[-2.3, 0.14, 3.98], [-1.5, 0.14, 3.98], [-1.5, 0.36, 3.98], [-2.3, 0.36, 3.98]], "paper", 0, "fine")]));
  // Boots by the door.
  const [bx, by] = s.P([2.42, 0, 4.3]);
  svg.push(s.part("boots", [0, 17].map((d) => draw("path", { class: "pal-s-coal pal-s-edge", d: `M${t(bx + d)} ${t(by)}v-26h9v17q8 1 8 9z` }))));
  svg.push(s.lamp(0.2, 2.7, 0.7, true));

  // The trestle: a board on two frames.
  const [x0, x1, z0, z1, y] = [-1.75, 1.15, 1.35, 2.35, 0.86];
  const frame = (x) => s.lines([s.stroke([x, y, z0 + 0.2], [x - 0.2, 0, z0 + 0.1]), s.stroke([x, y, z0 + 0.2], [x + 0.2, 0, z0 + 0.1]), s.stroke([x - 0.12, 0.34, z0 + 0.14], [x + 0.12, 0.34, z0 + 0.14])], "bold");
  svg.push(frame(x0 + 0.4), frame(x1 - 0.4), s.box(x0, x1, y - 0.07, y, z0, z1, "wood"));
  svg.push(s.part("book", [s.flat(-1.5, -0.3, 1.5, 2.15, y + 0.01, "paper", 0.05), s.writing(-1.4, -1.0, 1.56, 2.08, y + 0.02, 6), s.writing(-0.81, -0.4, 1.56, 2.08, y + 0.02, 6), s.lines(s.stroke([-0.89, y + 0.02, 1.5], [-0.91, y + 0.02, 2.15]))]));
  svg.push(s.part("slips", [s.box(0.55, 1.05, y, y + 0.1, 1.55, 2.0, "paper"), s.writing(0.63, 0.95, 1.62, 1.92, y + 0.11, 3)]));
  svg.push(s.box(1.6, 2.1, 0.42, 0.5, 1.6, 2.05), s.box(1.64, 1.7, 0, 0.42, 1.62, 1.68), s.box(2.0, 2.06, 0, 0.42, 1.62, 1.68));
  return svg;
}
