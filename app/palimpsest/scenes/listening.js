// XXII, the Listening Room: felt all round, and a machine with a horn. The door
// is behind you.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function listening(state) {
  const { puzzles } = state;
  const s = sketch({ w: 3.6, d: 3.8, h: 3, seed: 179 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ dado: 0 })];
  // Felt, in buttoned squares.
  const quilt = [];
  for (let i = 1; i < 6; i++) quilt.push(s.stroke(s.on("back", i * 0.6, 0), s.on("back", i * 0.6, 3)));
  for (const y of [0.6, 1.2, 1.8, 2.4]) quilt.push(s.stroke(s.on("back", 0, y), s.on("back", 3.6, y)), s.stroke([-1.8, y, 0], [-1.8, y, 3.8]), s.stroke([1.8, y, 0], [1.8, y, 3.8]));
  for (const z of [0.8, 1.4, 2, 2.6, 3.2]) quilt.push(s.stroke([-1.8, 0, z], [-1.8, 3, z]), s.stroke([1.8, 0, z], [1.8, 3, z]));
  svg.push(s.lines(quilt, "faint"), s.fill([[-1.35, 0.01, 0.6], [1.35, 0.01, 0.6], [1.2, 0.01, 3.3], [-1.2, 0.01, 3.3]], "worn"));

  // Cylinders in their tubes, on a shelf.
  const shelf = s.part("shelf", s.box(-1.65, 0.35, 1.85, 1.92, 3.5, 3.8, "wood"));
  for (let i = 0; i < 7; i++) { const [x, y] = s.P([-1.5 + i * 0.27, 1.92, 3.55]); shelf.append(draw("path", { class: `pal-s-${["copper", "book", "book-red"][i % 3]} pal-s-edge`, d: `M${t(x - 5)} ${t(y)}v-20h10v20z` }), draw("ellipse", { class: "pal-s-paper pal-s-edge", cx: t(x), cy: t(y - 20), rx: 5, ry: 2 })); }
  svg.push(shelf);
  svg.push(s.part("card", s.notice("back", 2.55, 0.72, 1.3, 2.25, 6)));

  // The machine: a box, a crank, a drum, and a horn like a lily.
  const [z0, y] = [1.75, 0.8];
  svg.push(s.table(-0.95, 0.75, z0, 2.6, y));
  const [bx, by] = s.P([-0.12, y, z0 + 0.2]);
  const on = puzzles.cylinder === "heard";
  svg.push(s.part("machine", [
    draw("path", { class: "pal-s-shade", d: `M${t(bx - 7)} ${t(by - 48)}q-12 -10 -20 -30q-14 -26 -38 -26q-8 16 -6 31q2 14 9 21q24 -1 47 14z` }),
    draw("ellipse", { class: "pal-s-coal pal-s-edge", cx: t(bx - 63), cy: t(by - 77), rx: 14, ry: 28, transform: `rotate(-14 ${t(bx - 63)} ${t(by - 77)})` }),
    draw("path", { class: "pal-s-wood pal-s-edge", d: `M${t(bx - 36)} ${t(by)}v-29h72v29z` }), draw("path", { class: "pal-s-wood-side pal-s-edge", d: `M${t(bx - 40)} ${t(by + 1)}h80v-6h-80z` }),
    draw("path", { class: on ? "pal-s-copper" : "pal-s-iron pal-s-edge", d: `M${t(bx - 16)} ${t(by - 33)}v-13h${on ? 40 : 34}v13z` }), draw("path", { class: "pal-s-line", "stroke-width": 2.4, d: `M${t(bx - 7)} ${t(by - 48)}l5 12` }),
    draw("path", { class: "pal-s-line", "stroke-width": 2.6, d: `M${t(bx + 36)} ${t(by - 14)}h9v-14h8` }),
  ]));
  const [sx, sy] = s.P([1.02, 0.55, 1.5]);
  svg.push(s.part("stool", [draw("path", { class: "pal-s-line", "stroke-width": 3, d: `M${t(sx - 13)} ${t(sy)}l-6 40M${t(sx + 13)} ${t(sy)}l6 40M${t(sx)} ${t(sy)}v44` }), draw("ellipse", { class: "pal-s-wood pal-s-edge", cx: t(sx), cy: t(sy), rx: 23, ry: 7 }), draw("path", { class: "pal-s-bucket", d: `M${t(sx - 23)} ${t(sy + 34)}h8v9h-10zM${t(sx + 15)} ${t(sy + 34)}h8l2 9h-10zM${t(sx - 4)} ${t(sy + 38)}h8v9h-8z` })]));
  svg.push(s.lamp(0.25, 1.75, 0.4, true));
  return svg;
}
