// XXVII, the Library: three bays of shelves. One door, near you on the right,
// and two windows on your left.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function library(state) {
  const s = sketch({ w: 4.4, d: 8, h: 3.8, seed: 199 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ boards: 9, dado: 0 })];
  svg.push(...s.windows(state, { "window-1": ["left", 6.0, 1.2, 1.1, 3.0], "window-0": ["left", 3.3, 1.2, 1.1, 3.0] }, 2));
  svg.push(...s.doors(state, { "door-0": ["right", 5.75, { wide: 1.2 }] }));

  // Shelves down the right wall and across the end.
  const shelves = s.part("shelves");
  const books = (wall, a, b, out) => {
    shelves.append(s.face(s.pane(wall, a, b, 0.02, 3.0, out), "wood", 1));
    for (let r = 0; r < 6; r++) {
      const y = 0.1 + r * 0.48;
      shelves.append(s.fill(s.pane(wall, a + 0.07, b - 0.07, y, y + 0.41, out - 0.01), "shade"));
      for (let x = a + 0.09; x < b - 0.2;) { const w = 0.09 + Math.abs(s.wob(0.1)); shelves.append(s.face(s.pane(wall, x, Math.min(b - 0.08, x + w), y, y + 0.27 + Math.abs(s.wob(0.11)), out - 0.02), ["book-red", "wood", "paper", "sand", "iron"][Math.floor(Math.abs(s.wob(5))) % 5], 0, "fine")); x += w + (s.wob() > 0.85 ? 0.2 : 0.01); }
    }
  };
  books("back", 0.5, 3.9, -0.3);
  books("right", 0.4, 5.3, -0.3);
  svg.push(shelves);

  // The ladder, on its rail.
  const [a, b] = [(y) => [1.55 - y * 0.12, y, 4.7], (y) => [1.55 - y * 0.12, y, 5.25]];
  const foot = (p) => [p[0] - 0.55 + p[1] * 0.32, p[1], p[2]];
  svg.push(s.part("ladder", [s.lines([s.stroke(foot(a(0)), foot(a(3))), s.stroke(foot(b(0)), foot(b(3)))], "bold"), s.lines([0.3, 0.65, 1.0, 1.35, 1.7, 2.05, 2.4, 2.75].map((y) => s.stroke(foot(a(y)), foot(b(y)))))]));
  svg.push(s.part("sign", [s.face(s.pane("back", 1.6, 2.8, 3.1, 3.42, -0.32), "paper", 1), s.lines([s.stroke(s.on("back", 1.72, 3.28, -0.33), s.on("back", 2.68, 3.28, -0.33)), s.stroke(s.on("back", 2.05, 3.17, -0.33), s.on("back", 2.35, 3.17, -0.33))], "bold")]));
  svg.push(s.lamp(-0.3, 4.4, 0.55, true));

  // A reading table, and the builder's book open on it.
  const [z0, z1, y] = [1.35, 2.3, 0.86];
  svg.push(s.table(-1.45, 0.75, z0, z1, y));
  svg.push(s.part("builder", [s.box(-0.95, 0.15, y, y + 0.08, z0 + 0.14, z0 + 0.78, "book-red"), s.flat(-0.9, -0.42, z0 + 0.17, z0 + 0.75, y + 0.09), s.flat(-0.38, 0.1, z0 + 0.17, z0 + 0.75, y + 0.09), s.writing(-0.84, -0.48, z0 + 0.22, z0 + 0.7, y + 0.1, 6), s.lines(s.outline([[-0.3, y + 0.1, z0 + 0.28], [0.02, y + 0.1, z0 + 0.28], [0.02, y + 0.1, z0 + 0.62], [-0.3, y + 0.1, z0 + 0.62]]), "fine")]));
  const [gx, gy] = s.P([0.45, y, z0 + 0.4]);
  svg.push(draw("path", { class: "pal-s-line", d: `M${t(gx - 12)} ${t(gy)}a5 4 0 1 0 10 0a5 4 0 1 0 -10 0m10 0h4m0 0a5 4 0 1 0 10 0a5 4 0 1 0 -10 0` }));
  return svg;
}
