// XVIII, the Infirmary: two beds on the left and two windows on the right. The
// door is ahead.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function infirmary(state) {
  const { pockets } = state;
  const s = sketch({ w: 4.4, d: 6.2, h: 3.5, seed: 151 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ boards: 9, dado: 1.3 })];
  svg.push(...s.windows(state, { "window-1": ["right", 0.75, 1.3, 1.15, 2.8], "window-0": ["right", 3.2, 1.3, 1.15, 2.8] }, 2.4));
  svg.push(...s.doors(state, { "door-0": ["back", 1.75] }));

  // The cabinet, on the back wall.
  const cabinet = s.part("cabinet", [s.face(s.pane("back", 3.15, 4.15, 0.9, 2.45, -0.2), "wood", 1), s.fill(s.pane("back", 3.25, 4.05, 1, 2.35, -0.21), "glass")]);
  for (const y of [1.42, 1.86]) cabinet.append(s.lines(s.stroke(s.on("back", 3.25, y, -0.22), s.on("back", 4.05, y, -0.22))));
  for (const [x, y, cls] of [[3.34, 1.42, "book-red"], [3.6, 1.42, "paper"], [3.82, 1.42, "book"], [3.4, 1.86, "paper"], [3.72, 1.86, "wood"], [3.42, 1, "book"], [3.78, 1, "book-red"]]) cabinet.append(s.face(s.pane("back", x, x + 0.16, y, y + 0.26, -0.22), cls, 0, "fine"));
  svg.push(cabinet);

  // Iron beds, heads to the wall.
  const bed = (z, sat) => {
    const g = draw("g", {}, [s.box(-2.1, -0.55, 0.42, 0.62, z, z + 0.95, "paper"), s.box(-1.6, -0.52, 0.5, 0.66, z - 0.02, z + 0.97, "wood"), s.box(-2.05, -1.72, 0.62, 0.76, z + 0.12, z + 0.82, "paper")]);
    const post = (x, zz, y) => s.stroke([x, 0, zz], [x, y, zz]);
    g.append(s.lines([post(-0.52, z, 0.95), post(-0.52, z + 0.95, 0.95), s.stroke([-0.52, 0.95, z], [-0.52, 0.95, z + 0.95]), post(-2.1, z, 1.25), s.stroke([-2.1, 1.25, z], [-2.1, 1.25, z + 0.95]), ...[0.25, 0.5, 0.72].map((k) => s.stroke([-0.52, 0.5, z + k], [-0.52, 0.95, z + k]))], "bold"));
    if (sat) { const [x, y] = s.P([-1.02, 0.67, z + 0.45]); g.append(draw("ellipse", { class: "pal-s-hollow", cx: t(x), cy: t(y), rx: 17, ry: 6 })); }
    return g;
  };
  svg.push(s.part("beds", [bed(4.1), bed(2.15, true)]));

  // A small table in front, with the book and the broth.
  const y = 0.82;
  svg.push(s.table(-0.1, 1.7, 1.3, 2, y));
  svg.push(s.part("book", [s.box(-0.02, 0.72, y, y + 0.06, 1.38, 1.9, "book"), s.flat(0.02, 0.34, 1.41, 1.87, y + 0.07), s.flat(0.36, 0.68, 1.41, 1.87, y + 0.07), s.writing(0.06, 0.32, 1.44, 1.84, y + 0.08, 6), s.writing(0.4, 0.65, 1.44, 1.84, y + 0.08, 3)]));
  const [bx, by] = s.P([1.25, y, 1.62]);
  svg.push(s.part("broth", [
    draw("ellipse", { class: "pal-s-china", cx: t(bx), cy: t(by), rx: 23, ry: 6.5 }), draw("path", { class: "pal-s-china", d: `M${t(bx - 17)} ${t(by - 13)}q2 14 12 14h10q10 0 12 -14z` }), draw("ellipse", { class: "pal-s-sand", cx: t(bx), cy: t(by - 13), rx: 17, ry: 4.6 }),
    draw("path", { class: "pal-s-line", "stroke-width": 2, d: `M${t(bx + 8)} ${t(by - 14)}l17 -13` }),
  ]));
  // On the floor by the near bed, a drawer of cards.
  if (!pockets.includes("index")) svg.push(s.part("index", [s.box(-1.05, -0.62, 0, 0.24, 1.15, 1.95, "wood"), ...[1.25, 1.42, 1.59, 1.76].map((z) => s.face([[-1.01, 0.2, z], [-0.66, 0.2, z], [-0.66, 0.36, z + 0.04], [-1.01, 0.36, z + 0.04]], "paper", 0, "fine")).reverse()]));
  svg.push(s.lamp(0.2, 2.9, 0.5, true));
  return svg;
}
