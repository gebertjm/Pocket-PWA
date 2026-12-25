// The Apparatus Room: the Instrument Room's pegs and bench, and the Study's desk
// pushed up against it. A door ahead, one on your left, and one behind you.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function apparatus(state) {
  const s = sketch({ w: 4.2, d: 6, h: 3.5, seed: 555 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ boards: 8 })];
  svg.push(...s.doors(state, { "door-1": ["left", 3.6], "door-2": ["back", 1.55] }));

  // Five pegs down the right, nearest last. The first has a loop of string.
  const board = s.part("pegs", s.face(s.pane("right", 1.1, 4.7, 2.05, 2.2, -0.04), "wood", 1));
  const peg = (i) => s.P(s.on("right", 1.4 + i * 0.72, 2.1, -0.1));
  const thing = (i, d, cls = "pal-s-bold") => { const [x, y] = peg(i); board.append(draw("path", { class: cls, d: `M${t(x)} ${t(y)}${d}` })); };
  thing(0, "v6q-4 9 0 12q4 -3 0 -12");
  thing(1, "q-9 14 -3 30q6 8 8 -4q2 -14 -5 -26m1 6q-6 10 -2 20q5 4 5 -6z");
  thing(2, "l-3 8v34h6v-34z", "pal-s-wood pal-s-edge");
  thing(3, "l-3 6v62h6v-62z", "pal-s-paper pal-s-edge");
  thing(4, "l-2 8 -1 26 3 14 3 -14 -1 -26z", "pal-s-brass pal-s-edge");
  { const [x, y] = peg(3); board.append(draw("path", { class: "pal-s-fine", d: Array.from({ length: 6 }, (_, i) => `M${t(x - 3)} ${t(y + 14 + i * 9)}h${i % 2 ? 3 : 5}`).join("") })); }
  board.append(s.fill(s.pane("right", 1.32, 1.42, 1.35, 1.8, -0.03), "white"));
  for (const i of [1, 2, 3, 4]) board.append(s.face(s.pane("right", 1.28 + i * 0.72, 1.6 + i * 0.72, 2.28, 2.42, -0.03), "paper", 0, "fine"));
  svg.push(board);

  // A cupboard, let into the far wall.
  const cupboard = s.part("cupboard", [s.face(s.pane("back", 3.05, 3.95, 1.25, 2.1, -0.02), "wood", 1), s.face(s.pane("back", 3.13, 3.87, 1.32, 2.03, -0.03), "coal")]);
  for (const k of [3.35, 3.62]) { const [x, y] = s.P(s.on("back", k, 1.34, -0.05)); cupboard.append(draw("path", { class: "pal-s-glass", d: `M${t(x - 4)} ${t(y - 15)}h8q0 9 -4 9t-4 -9m4 9v5m-3 1h6` })); }
  svg.push(cupboard, s.lamp(0, 3.3, 0.6, true));

  // The bench and the desk. They aren't the same height.
  svg.push(s.table(-0.75, 1.2, 2.9, 4.1, 0.95));
  const desk = s.part("desk", [s.box(-1.0, 0.95, 0, 0.8, 1.55, 2.8, "wood")]);
  desk.append(s.lines([s.outline([[-0.92, 0.1, 1.54], [-0.4, 0.1, 1.54], [-0.4, 0.68, 1.54], [-0.92, 0.68, 1.54]]), s.outline([[0.35, 0.1, 1.54], [0.87, 0.1, 1.54], [0.87, 0.68, 1.54], [0.35, 0.68, 1.54]])], "fine"));
  desk.append(s.flat(-0.35, 0.2, 1.75, 2.35, 0.81), s.writing(-0.28, 0.12, 1.85, 2.25, 0.82, 3));
  const [rx, ry] = s.P([0.08, 0.82, 1.95]);
  desk.append(draw("ellipse", { class: "pal-s-fine", cx: t(rx), cy: t(ry), rx: 9, ry: 3.4 }));
  svg.push(desk);

  // The theodolite on the bench, under a cloth, and the mirror it looks into.
  const [x, y] = s.P([-0.2, 0.96, 3.3]);
  svg.push(s.part("theodolite", [
    draw("path", { class: "pal-s-white pal-s-edge", d: `M${t(x - 26)} ${t(y)}q4 -34 10 -46q2 -12 16 -12t17 12q8 14 10 46q-13 5 -26 2t-27 -2z` }),
    draw("path", { class: "pal-s-fine", d: `M${t(x - 12)} ${t(y - 40)}q-3 20 -8 36M${t(x + 6)} ${t(y - 46)}q2 26 0 44M${t(x + 15)} ${t(y - 34)}q3 18 7 30` }),
    draw("path", { class: "pal-s-brass pal-s-edge", d: `M${t(x + 14)} ${t(y - 44)}l18 -3v10l-17 1z` }),
    draw("ellipse", { class: "pal-s-glass", cx: t(x + 50), cy: t(y - 38), rx: 6, ry: 13 }), draw("path", { class: "pal-s-bold", d: `M${t(x + 50)} ${t(y - 25)}v24m-8 1h16` }),
  ]));
  return svg;
}
