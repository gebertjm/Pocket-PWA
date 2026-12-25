// The Smoking Room: armchairs in a row, turned to the sunset on your left. The
// other window is ahead, and there is a door on your right and one behind you.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function smoking(state) {
  const s = sketch({ w: 6.6, d: 6, h: 3.7, seed: 1701 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ boards: 14 })];
  const panes = s.windows(state, { "window-0": ["left", 2.0, 1.7, 0.95, 2.85], "window-1": ["back", 0.8, 1.1, 1.2, 2.7] }, 0);
  svg.push(s.spill("left", 2.0, 1.7, 3), panes[1], ...s.doors(state, { "door-1": ["right", 4.0] }));
  // The sun, half down, in the west window: it's the same whoever looks.
  const [sun, sky, low] = [s.P(s.on("left", 2.85, 1.5, -0.02)), s.pane("left", 2.0, 3.7, 1.5, 2.85, -0.02), s.pane("left", 2.0, 3.7, 0.95, 1.5, -0.02)];
  const window = s.part("window", [panes[0], s.fill(sky, "dusk"), draw("path", { class: "pal-s-flame", d: `M${t(sun[0] - 9)} ${t(sun[1])}a9 15 0 0 1 18 0z` }), s.fill(low, "book"), s.lines([s.outline(s.pane("left", 2.0, 3.7, 0.95, 2.85, -0.03)), s.stroke(s.on("left", 2.85, 0.95, -0.03), s.on("left", 2.85, 2.85, -0.03)), s.stroke(s.on("left", 2.0, 1.9, -0.03), s.on("left", 3.7, 1.9, -0.03))])]);
  svg.push(window);

  // The painting: a door in a field, seven on a rug, and one who has got up.
  const frame = s.pane("back", 3.0, 5.5, 1.35, 2.75, -0.05);
  const inside = s.pane("back", 3.12, 5.38, 1.47, 2.63, -0.06);
  const painting = s.part("painting", [s.face(frame, "brass", 1), s.face(inside, "paper"), s.fill(s.pane("back", 3.12, 5.38, 1.47, 1.98, -0.06), "grass")]);
  painting.append(s.face(s.pane("back", 4.75, 5.05, 1.75, 2.42, -0.07), "leaf"));
  const who = (k, y, tall) => { const [x, py] = s.P(s.on("back", k, y, -0.08)); return draw("path", { class: "pal-s-bold", d: `M${t(x)} ${t(py)}v${-tall}m0 -2.4a1.3 1.3 0 1 0 0.1 0` }); };
  painting.append(...[3.32, 3.5, 3.68, 3.86, 4.04, 4.22, 4.4].map((k, i) => who(k, 1.66 + (i % 2) * 0.09, 5)), who(4.66, 1.76, 10));
  { const [x, y] = s.P(s.on("back", 4.66, 2.0, -0.08)); painting.append(draw("path", { class: "pal-s-fine", d: `M${t(x)} ${t(y)}l7 -1` })); }
  svg.push(painting);

  // Smoke, with nobody under it.
  for (const [i, y] of [2.95, 2.78, 2.6].entries()) { const [x, py] = s.P([-1.2 + i * 0.5, y, 3.6]); svg.push(draw("path", { class: "pal-s-haze", d: `M${t(x - 70)} ${t(py)}q24 -9 48 0t48 0 48 0` })); }
  svg.push(s.lamp(0.7, 3.8, 0.6, true));

  // The chairs from the side, one behind another, and a footstool at the end.
  const row = s.part("chairs");
  const curve = (x, z) => { const [[a, b], [, c]] = [s.P([x, 0.02, z]), s.P([x, 0, z])]; const m = s.size(z); return { a, b: (b + c) / 2, m }; };
  for (let i = 0; i < 7; i++) {
    const { a, b, m } = curve(-2.35 + i * 0.68, 3.0);
    const p = (x, y) => `${t(a + x * m)} ${t(b - y * m)}`;
    row.append(
      draw("path", { class: "pal-s-bold", d: `M${p(0.06, 0.12)}L${p(0.05, 0)}M${p(0.5, 0.12)}L${p(0.54, 0)}` }),
      draw("path", { class: `pal-s-${i % 3 === 1 ? "book" : "book-red"} pal-s-edge`, d: `M${p(0, 0.12)}L${p(0, 0.42)}Q${p(0.02, 0.5)} ${p(0.36, 0.46)}Q${p(0.38, 0.9)} ${p(0.5, 1.06)}Q${p(0.62, 1.12)} ${p(0.62, 0.96)}Q${p(0.56, 0.5)} ${p(0.56, 0.12)}Z` }),
      draw("path", { class: "pal-s-line", d: `M${p(0.02, 0.6)}Q${p(-0.02, 0.7)} ${p(0.1, 0.7)}L${p(0.4, 0.68)}M${p(0.08, 0.14)}L${p(0.08, 0.6)}` }),
    );
  }
  row.append(s.box(2.45, 2.85, 0.05, 0.34, 2.9, 3.2, "wood"));
  svg.push(row);

  // The seal, on a stand, turned over for ash.
  const [x, y] = s.P([0.9, 0.9, 1.5]);
  const [, foot] = s.P([0.9, 0, 1.5]);
  svg.push(s.part("seal", [
    draw("path", { class: "pal-s-bold", d: `M${t(x)} ${t(y)}V${t(foot)}m-14 3l14 -9 14 9` }), draw("ellipse", { class: "pal-s-brass pal-s-edge", cx: t(x), cy: t(y), rx: 24, ry: 8 }), draw("ellipse", { class: "pal-s-fine", cx: t(x), cy: t(y), rx: 18, ry: 5.4 }),
    draw("path", { class: "pal-s-leaf pal-s-edge", d: `M${t(x - 4)} ${t(y - 4)}h8l2 7h-12z` }), draw("path", { class: "pal-s-sand", d: `M${t(x + 1)} ${t(y - 1)}l11 -9 3 2 -11 9z` }),
  ]));
  return svg;
}
