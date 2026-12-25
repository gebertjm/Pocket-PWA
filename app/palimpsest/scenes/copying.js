// The Copying Room: the Drafting Hall's windows, and a single table where all the
// others were. Two windows ahead and one on your right. The door is behind you.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function copying(state) {
  const s = sketch({ w: 6.8, d: 6, h: 3.9, seed: 1111 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ boards: 14, dado: 0 })];
  svg.push(s.part("windows", s.windows(state, { "window-0": ["back", 0.7, 2.3, 1.05, 3.2], "window-1": ["back", 3.8, 2.3, 1.05, 3.2], "window-2": ["right", 1.6, 1.9, 1.05, 3.2] })));

  // Chalk from wall to wall: the ground plan of somewhere, and a clean patch.
  const on = (x, z) => [x, 0.012, z];
  const floor = s.part("floor", s.fill([on(-2.9, 0.7), on(2.9, 0.7), on(2.9, 5.6), on(-2.9, 5.6)], "worn"));
  floor.append(s.lines([
    s.outline([on(-2.9, 0.7), on(2.9, 0.7), on(2.9, 5.6), on(-2.9, 5.6)]), s.stroke(on(-1.0, 0.7), on(-1.0, 5.6)), s.stroke(on(1.0, 0.7), on(1.0, 5.6)), s.stroke(on(-2.9, 2.4), on(2.9, 2.4)), s.stroke(on(-2.9, 4.1), on(2.9, 4.1)),
  ], "bold"), s.fill([on(-1.45, 1.75), on(1.35, 1.75), on(1.35, 3.6), on(-1.45, 3.6)], "floor"));
  svg.push(floor, s.lamp(0, 3.4, 0.5, true));

  // The table, and two sheets on it, one over the other. The lines show through.
  const table = s.part("table", [s.table(-1.15, 1.05, 2.0, 3.35, 0.95), s.flat(-0.95, 0.9, 2.1, 3.2, 0.96, "tile", 0.06), s.flat(-0.85, 0.8, 2.15, 3.15, 0.97)]);
  const p = (x, z) => [x, 0.98, z];
  table.append(s.lines([s.outline([p(-0.65, 2.3), p(0.6, 2.3), p(0.6, 3.0), p(-0.65, 3.0)]), s.stroke(p(-0.2, 2.3), p(-0.2, 3.0)), s.stroke(p(0.2, 2.3), p(0.2, 2.65)), s.stroke(p(-0.65, 2.65), p(0.6, 2.65))]));
  const [hx, hy] = s.P(p(0.35, 2.5));
  table.append(draw("path", { class: "pal-s-line", d: `M${t(hx - 8)} ${t(hy)}q5 -6 10 -1t9 -3` }), draw("ellipse", { class: "pal-s-fine", cx: t(hx + 2), cy: t(hy - 1), rx: 14, ry: 5 }));
  const [ix, iy] = s.P([0.93, 0.96, 2.3]);
  table.append(draw("path", { class: "pal-s-coal pal-s-edge", d: `M${t(ix - 7)} ${t(iy)}v-10h4v-4h6v4h4v10z` }), draw("path", { class: "pal-s-bold", d: `M${t(ix)} ${t(iy - 13)}l9 -20` }));
  svg.push(table);

  // A basket, and nine sheets screwed up in it and round it.
  const [bx, by] = s.P([-2.05, 0, 1.75]);
  const ball = (x, y) => draw("path", { class: "pal-s-paper pal-s-edge", d: `M${t(x - 7)} ${t(y)}l3 -7 7 -1 5 5 -2 7 -8 1zm3 -5l4 5 5 -4` });
  svg.push(s.part("basket", [
    ...[[-10, -50], [2, -54], [12, -49], [-3, -46], [8, -44]].map(([x, y]) => ball(bx + x, by + y)),
    draw("path", { class: "pal-s-wood pal-s-edge", d: `M${t(bx - 24)} ${t(by - 44)}l6 44h36l6 -44z` }), draw("path", { class: "pal-s-fine", d: [-12, 0, 12].map((x) => `M${t(bx + x * 1.4)} ${t(by - 44)}L${t(bx + x)} ${t(by)}`).join("") + [12, 24, 36].map((y) => `M${t(bx - 18 - y / 7)} ${t(by - y)}h${t(36 + (2 * y) / 7)}`).join("") }),
    ...[[34, -4], [48, 4], [-32, 3], [26, 9]].map(([x, y]) => ball(bx + x, by + y)),
  ]));
  return svg;
}
