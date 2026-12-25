// XXXI, the Tracing Room: a sloping table with glass in it, and windows on two
// sides. The door is behind you.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function tracing(state) {
  const { puzzles } = state;
  const day = Object.values(state.windows).includes("day");
  const s = sketch({ w: 6.4, d: 4.6, h: 3.6, seed: 229 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ boards: 13 })];
  svg.push(...s.windows(state, { "window-0": ["left", 2.3, 1.4, 1.1, 3.0], "window-1": ["back", 0.8, 1.6, 1.1, 3.0], "window-2": ["back", 4.0, 1.6, 1.1, 3.0] }, 2.6));
  svg.push(s.lamp(1.2, 2.9, 0.5, true));

  // The letter tray, on a cabinet between the windows.
  svg.push(s.box(-0.6, 0.6, 0, 1.5, 4.0, 4.6));
  svg.push(s.part("tray", [s.box(-0.45, 0.45, 1.5, 1.62, 4.05, 4.5, "wood"), ...[0, 1, 2, 3, 4].map((i) => s.flat(-0.38 + s.wob(0.03), 0.36 + s.wob(0.03), 4.08, 4.46, 1.64 + i * 0.035, "paper", s.wob(0.03))), s.face([[-0.24, 1.515, 4.04], [0.24, 1.515, 4.04], [0.24, 1.595, 4.04], [-0.24, 1.595, 4.04]], "brass", 0, "fine")]));

  // The table: legs, and a top that slopes away from you.
  const [l, r, z0, z1, lo, hi] = [-1.75, 1.15, 1.35, 2.75, 0.84, 1.42];
  const at = (k, v) => [l + (r - l) * k, lo + (hi - lo) * v, z0 + (z1 - z0) * v];
  const quad = (a, b, c, e) => [at(a, c), at(b, c), at(b, e), at(a, e)];
  svg.push(s.box(l + 0.05, l + 0.15, 0, hi - 0.1, z1 - 0.2, z1 - 0.1), s.box(r - 0.15, r - 0.05, 0, hi - 0.1, z1 - 0.2, z1 - 0.1), s.box(l + 0.05, l + 0.15, 0, lo, z0, z0 + 0.1), s.box(r - 0.15, r - 0.05, 0, lo, z0, z0 + 0.1), s.face(quad(0, 1, 0, 1), "wood-top", 2), s.face([[l, lo - 0.12, z0], [r, lo - 0.12, z0], [r, lo, z0], [l, lo, z0]], "wood"));
  const pane = s.part("glass", [s.face(quad(0.22, 0.92, 0.12, 0.9), day ? "white" : "slate", 1)]);
  const sheet = (a, b, c, e, cls = "paper") => pane.append(s.face(quad(a, b, c, e), cls, 0, "fine"), s.lines([0.78, 0.64, 0.5, 0.36, 0.22].map((k) => s.stroke(at(a + 0.04, c + (e - c) * k), at(b - 0.04 - Math.abs(s.wob(0.05)), c + (e - c) * k))), "fine"));
  if (puzzles.hands === "matched") { sheet(0.36, 0.68, 0.2, 0.8); sheet(0.4, 0.72, 0.24, 0.84); } else sheet(0.28, 0.54, 0.22, 0.8);
  svg.push(pane);
  svg.push(s.part("card", [s.face(quad(0.03, 0.18, 0.4, 0.86), "paper"), s.lines([0.78, 0.68, 0.58, 0.48].map((v) => s.stroke(at(0.05, v), at(0.155, v))), "fine")]));

  // One chair, with a cushion.
  svg.push(s.part("chair", [s.box(1.55, 2.15, 0.46, 0.54, 1.7, 2.2), s.box(1.58, 2.12, 0.54, 0.62, 1.72, 2.16, "book-red"), s.box(1.55, 2.15, 0.54, 1.2, 2.16, 2.22), ...[[1.57, 2.1], [2.07, 2.1], [1.57, 1.72], [2.07, 1.72]].map(([x, z]) => s.box(x, x + 0.06, 0, 0.46, z, z + 0.06))]));
  const [px, py] = s.P([-2.4, 0, 1.9]);
  svg.push(draw("path", { class: "pal-s-iron pal-s-edge", d: `M${t(px - 15)} ${t(py - 34)}h30l-4 34h-22z` }), draw("path", { class: "pal-s-paper pal-s-edge", d: `M${t(px - 10)} ${t(py - 34)}l-3 -24 8 -2 3 26zM${t(px + 2)} ${t(py - 34)}l5 -30 7 2 -4 28z` }));
  return svg;
}
