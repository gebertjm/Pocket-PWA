// XXIII, the Size Kitchen: a copper on the boil, five jars, and a camp bed. One
// door ahead and one on your right; the window is behind you.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

const JARS = { water: "sky", skins: "book-red", soap: "paper", vinegar: "copper", alum: "china" };

export function size(state) {
  const { there, puzzles } = state;
  const s = sketch({ w: 6.2, d: 4.8, h: 3.6, seed: 163 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ tiles: 10, dado: 0 }), s.bricks("back", 2.4, 6, 0.3, 1.2, 12)];
  svg.push(...s.doors(state, { "door-0": ["back", 0.75], "door-1": ["right", 0.7] }));

  // The shelf of jars, and once they're in order what was behind them.
  svg.push(s.box(-0.4, 2.55, 1.62, 1.7, 4.5, 4.8, "wood"));
  const jars = s.part("jars");
  const order = puzzles.size.split(" ");
  order.forEach((id, i) => {
    const [x, y] = s.P([-0.14 + i * 0.56, 1.7, 4.55]);
    jars.append(draw("path", { class: `pal-s-${JARS[id]} pal-s-edge`, d: `M${t(x - 9)} ${t(y)}v-20q0 -4 4 -5h10q4 1 4 5v20z` }), draw("path", { class: "pal-s-wood pal-s-edge", d: `M${t(x - 5)} ${t(y - 25)}h10v-4h-10z` }), draw("path", { class: "pal-s-paper pal-s-edge", d: `M${t(x - 6)} ${t(y - 15)}h12v8h-12z` }));
  });
  svg.push(jars);
  svg.push(s.part("card", s.notice("back", 5.45, 0.7, 2.1, 3.1, 6)));

  // Two saucers' worth of ink, on a card on the left wall.
  const inks = s.part("inks", s.notice("left", 2.9, 0.95, 1.35, 2.35, 3));
  const [ix, iy] = s.P(s.on("left", 3.2, 1.6, -0.03));
  const [jx, jy] = s.P(s.on("left", 3.58, 1.6, -0.03));
  inks.append(draw("ellipse", { class: "pal-s-coal", cx: t(ix), cy: t(iy), rx: 5, ry: 7 }), draw("ellipse", { class: "pal-s-violet", cx: t(jx), cy: t(jy), rx: 4.5, ry: 6.5 }));
  svg.push(inks);

  // The bed, on the left, facing the pot.
  const bed = s.part("bed", [s.box(-3, -1.75, 0.34, 0.42, 1.95, 3.9, "wood"), s.box(-2.96, -1.8, 0.42, 0.54, 1.98, 3.86, "paper"), s.box(-2.98, -1.76, 0.44, 0.58, 2.7, 3.88, "book"), s.box(-2.82, -1.96, 0.54, 0.7, 2.05, 2.5, "paper")]);
  bed.append(s.lines([s.stroke([-1.8, 0, 2], [-1.95, 0.34, 2.4]), s.stroke([-1.95, 0, 2.4], [-1.8, 0.34, 2])]));
  svg.push(bed);

  // The copper, on its fire.
  const z = 2.2;
  const k = s.size(z);
  const [cx, cy] = s.P([0.35, 0, z]);
  const done = there.has("book");
  const pot = s.part("pot", [
    s.box(-0.5, 1.2, 0, 0.42, z, 3.4, "stone"), s.fill([[0, 0.05, z - 0.01], [0.7, 0.05, z - 0.01], [0.7, 0.34, z - 0.01], [0, 0.34, z - 0.01]], "fire"), s.fill([[0.12, 0.05, z - 0.02], [0.3, 0.28, z - 0.02], [0.42, 0.12, z - 0.02], [0.5, 0.24, z - 0.02], [0.6, 0.05, z - 0.02]], "flame"),
    draw("path", { class: "pal-s-copper", d: `M${t(cx - k * 0.68)} ${t(cy - k * 1.12)}q${t(k * 0.02)} ${t(k * 0.72)} ${t(k * 0.42)} ${t(k * 0.74)}h${t(k * 0.52)}q${t(k * 0.4)} ${t(-k * 0.02)} ${t(k * 0.42)} ${t(-k * 0.74)}z` }),
    draw("ellipse", { class: "pal-s-copper", cx: t(cx), cy: t(cy - k * 1.12), rx: t(k * 0.7), ry: t(k * 0.17) }), draw("ellipse", { class: done ? "pal-s-honey pal-s-edge" : "pal-s-sand", cx: t(cx), cy: t(cy - k * 1.11), rx: t(k * 0.6), ry: t(k * 0.13) }),
  ]);
  if (!done) pot.append(...[[-20, -4, 4], [-4, 2, 5.5], [14, -3, 4.5], [24, 2, 3]].map(([x, y, r]) => draw("circle", { class: "pal-s-china", cx: t(cx + x), cy: t(cy - k * 1.12 + y), r })));
  pot.append(draw("path", { class: "pal-s-faint", d: [-16, 2, 18].map((x) => `M${t(cx + x)} ${t(cy - k * 1.3)}q7 -8 0 -15t0 -15`).join("") }));
  svg.push(pot);

  // The tap, on its bit of pipe, over a pail.
  const [px, py] = s.P([2, 0, 2.3]);
  svg.push(draw("path", { class: "pal-s-bucket", d: `M${t(px - 24)} ${t(py)}l-4 -24h30l-4 24z` }));
  svg.push(s.part("tap", [draw("path", { class: "pal-s-line", "stroke-width": 8, d: `M${t(px + 10)} ${t(py)}v-66h-22v7` }), draw("path", { class: "pal-s-copperline", d: `M${t(px + 10)} ${t(py)}v-66h-22v7` }), draw("path", { class: "pal-s-line", "stroke-width": 3, d: `M${t(px - 1)} ${t(py - 66)}v-9m-7 0h14` })]));
  if (done) { const [bx, by] = s.P([1.02, 0.42, 2.28]); svg.push(s.part("book", [draw("path", { class: "pal-s-book-red pal-s-edge", d: `M${t(bx - 8)} ${t(by - 2)}l3 -34h27l-3 34z` }), draw("path", { class: "pal-s-paper pal-s-edge", d: `M${t(bx - 1)} ${t(by - 26)}h16l-1 9h-16z` })])); }
  svg.push(s.lamp(-0.75, 2.5, 0.6, true));
  return svg;
}
