// XXXIII, the Parlour: five armchairs, all turned to you, for the door is behind
// you. There are windows on the left and ahead, and another door on the right.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function parlour(state) {
  const s = sketch({ w: 7, d: 6.6, h: 3.9, seed: 827 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ boards: 14 })];
  svg.push(...s.windows(state, { "window-0": ["left", 3.9, 1.4, 1.1, 3], "window-1": ["back", 0.9, 1.5, 1.1, 3] }), ...s.doors(state, { "door-1": ["right", 1.96] }));

  // A bookcase, and a picture over it.
  svg.push(s.box(0.35, 2.9, 0, 1.5, 6.15, 6.6, "wood"));
  for (let i = 0; i < 17; i++) for (const y of [0.18, 0.84]) svg.push(s.face([[0.45 + i * 0.14, y, 6.14], [0.57 + i * 0.14, y, 6.14], [0.57 + i * 0.14, y + 0.42 + (i % 3) * 0.05, 6.14], [0.45 + i * 0.14, y + 0.42 + (i % 3) * 0.05, 6.14]], i % 4 ? "book" : "book-red", 0, "fine"));
  const at = (a, b, c, e, out = -0.05) => s.pane("back", a, b, c, e, out);
  svg.push(s.part("painting", [
    s.face(at(4.1, 6.1, 1.85, 3.1), "brass", 1), s.fill(at(4.2, 6.0, 1.95, 3.0, -0.06), "sky"), s.fill(at(4.2, 6.0, 1.95, 2.3, -0.065), "grass"),
    s.face(at(4.92, 5.24, 2.2, 2.82, -0.07), "leaf"), s.lines([0, 1, 2, 3, 4].map((i) => s.stroke(s.on("back", 4.45 + i * 0.1 + (i > 2 ? 0.75 : 0), 2.12, -0.07), s.on("back", 4.45 + i * 0.1 + (i > 2 ? 0.75 : 0), 2.3, -0.07)))),
  ]));
  svg.push(s.lamp(0, 3.6, 0.95, true));

  // One armchair, seen from in front.
  const chair = (x, z) => draw("g", {}, [
    s.box(x - 0.42, x + 0.42, 0.1, 1.25, z + 0.5, z + 0.68, "book-red"), s.box(x - 0.42, x + 0.42, 0.1, 0.5, z, z + 0.5, "book-red"),
    s.box(x - 0.55, x - 0.38, 0.1, 0.74, z, z + 0.6, "book-red"), s.box(x + 0.38, x + 0.55, 0.1, 0.74, z, z + 0.6, "book-red"),
    s.lines([s.stroke([x - 0.25, 0.51, z + 0.16], [x + 0.22, 0.51, z + 0.2]), s.stroke([x - 0.2, 0.51, z + 0.32], [x + 0.25, 0.51, z + 0.3])], "fine"),
  ]);
  svg.push(s.part("chairs", chair(0, 4.4), chair(-1.35, 3.9), chair(1.35, 3.9), chair(-2.25, 2.8), chair(2.2, 2.8)));

  // The seal, on its stand, and a low table with the minutes.
  const [px, py] = s.P([-1.75, 0.95, 1.55]);
  svg.push(s.part("seal", [s.box(-2.05, -1.45, 0, 0.92, 1.35, 1.85, "stone"), draw("path", { class: "pal-s-brass pal-s-edge", d: `M${t(px - 13)} ${t(py)}v-7h26v7zm9 -7v-15h8v15m-10 -15a6 6 0 1 1 12 0z` })]));
  svg.push(s.table(-0.65, 0.95, 1.4, 2.3, 0.55), s.part("minutes", [s.flat(-0.25, 0.6, 1.55, 2.15, 0.56, "paper", 0.04), s.writing(-0.18, 0.12, 1.6, 2.1, 0.57, 5), s.writing(0.24, 0.54, 1.6, 2.1, 0.57, 5), s.lines(s.stroke([0.19, 0.57, 1.55], [0.17, 0.57, 2.15]))]));
  return svg;
}
