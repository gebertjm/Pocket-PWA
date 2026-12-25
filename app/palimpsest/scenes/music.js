// XXVIII, the Music Room: a piano against the far wall, and chairs drawn up to
// it. Both doors are behind you, and there are no windows.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function music() {
  const s = sketch({ w: 6.4, d: 4.8, h: 3.6, seed: 211 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ boards: 14 })];
  // Cloth on the walls, for the sound.
  svg.push(...[0.35, 4.6].map((x) => s.face(s.pane("back", x, x + 1.45, 1.25, 3.2, -0.03), "book-red", 1)), s.lines([0.6, 0.9, 1.2, 1.5, 4.85, 5.15, 5.45, 5.75].map((x) => s.stroke(s.on("back", x, 1.3, -0.04), s.on("back", x, 3.15, -0.04))), "fine"));

  // The piano: an upright, with its lid up.
  const piano = s.part("piano", [s.box(-1.15, 1.15, 0, 1.45, 4.2, 4.8, "wood"), s.box(-1.15, 1.15, 0.72, 0.84, 3.75, 4.25, "wood")]);
  piano.append(s.flat(-1.02, 1.02, 3.78, 4.1, 0.85, "china"));
  let keys = "";
  for (let i = 1; i < 21; i++) keys += s.stroke([-1.02 + i * 0.0971, 0.86, 3.78], [-1.02 + i * 0.0971, 0.86, 4.1]);
  piano.append(s.lines(keys, "fine"));
  for (let i = 0; i < 20; i++) if (![2, 6].includes(i % 7)) piano.append(s.fill([[-0.95 + i * 0.0971, 0.865, 3.9], [-0.9 + i * 0.0971, 0.865, 3.9], [-0.9 + i * 0.0971, 0.865, 4.1], [-0.95 + i * 0.0971, 0.865, 4.1]], "coal"));
  // Worn, all below the middle.
  piano.append(s.fill([[-0.85, 0.87, 3.79], [-0.2, 0.87, 3.79], [-0.2, 0.87, 3.88], [-0.85, 0.87, 3.88]], "worn"), s.lines(s.outline([[-0.85, 1.0, 4.19], [0.85, 1.0, 4.19], [0.85, 1.32, 4.19], [-0.85, 1.32, 4.19]]), "fine"));
  svg.push(piano, s.box(-0.35, 0.35, 0.44, 0.52, 3.2, 3.55), s.box(-0.3, -0.24, 0, 0.44, 3.25, 3.31), s.box(0.24, 0.3, 0, 0.44, 3.25, 3.31));

  // A stand, with paper that is ruled in squares.
  const [mx, my] = s.P([1.85, 0, 3.3]);
  const k = s.size(3.3);
  svg.push(s.part("stand", [draw("path", { class: "pal-s-line", d: `M${t(mx)} ${t(my - k * 1.1)}V${t(my - 8)}l-11 8m11 -8l11 8m-11 -8v9` }), draw("path", { class: "pal-s-paper pal-s-edge", d: `M${t(mx - 21)} ${t(my - k * 1.02)}l3 -32h36l3 32z` }), draw("path", { class: "pal-s-fine", d: `M${t(mx - 19)} ${t(my - k * 1.02 - 11)}h38m-37 -10h36M${t(mx - 7)} ${t(my - k * 1.02)}l1 -32m13 32l-1 -32` })]));
  svg.push(s.lamp(-0.2, 2.6, 0.6, true));

  // Five chairs in a half circle, and the marks of a sixth.
  const chair = (x, z) => draw("g", {}, [s.box(x, x + 0.5, 0.44, 0.52, z, z + 0.46), ...[0.02, 0.42].map((a) => s.box(x + a, x + a + 0.06, 0, 0.44, z, z + 0.06)), s.face([[x + 0.02, 0.52, z], [x + 0.48, 0.52, z], [x + 0.45, 1.05, z - 0.06], [x + 0.05, 1.05, z - 0.06]], "wood")]);
  svg.push(s.part("chairs", [chair(-2.45, 2.7), chair(1.55, 2.1), chair(-1.95, 1.75), chair(-1.0, 1.25), chair(0.75, 1.25)], s.lines([[-0.1, 1.05], [0.36, 1.05], [-0.1, 1.4], [0.36, 1.4]].map(([x, z]) => s.outline([[x, 0.01, z], [x + 0.09, 0.01, z], [x + 0.09, 0.01, z + 0.08], [x, 0.01, z + 0.08]])), "fine")));
  svg.push(s.part("programme", [s.flat(-0.92, -0.58, 1.28, 1.66, 0.54, "paper", 0.03), s.writing(-0.87, -0.63, 1.31, 1.62, 0.55, 4)]));
  return svg;
}
