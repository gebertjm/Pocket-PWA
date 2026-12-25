// XX, the Drying Loft: three bays, hung with line. Two doors on your left, near
// and far, and one on your right.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function loft(state) {
  const { aired, there, puzzles } = state;
  const s = sketch({ w: 4.2, d: 8, h: 3.7, seed: 167 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ boards: 8, dado: 0 })];
  svg.push(...s.doors(state, { "door-2": ["left", 5.9], "door-0": ["left", 1.0], "door-1": ["right", 5.9] }));
  // Louvres at the far end, and rafters.
  svg.push(s.face(s.pane("back", 1.2, 3, 0.9, 2.5), "trim", 1), s.lines([1.1, 1.3, 1.5, 1.7, 1.9, 2.1, 2.3].map((y) => s.stroke(s.on("back", 1.2, y), s.on("back", 3, y))), "fine"));
  svg.push(s.lines([1.5, 3, 4.5, 6].map((z) => s.stroke([-2.1, 3.62, z], [2.1, 3.62, z])), "bold"));

  // The lines, furthest first. In moving air the pegs lean.
  const lean = aired ? 4 : 0;
  const line = (z, y, pegs) => {
    const [a, b] = [s.P([-2.05, y, z]), s.P([2.05, y, z])];
    const k = s.size(z);
    const at = (p) => [a[0] + (b[0] - a[0]) * p, a[1] + k * 0.5 * p * (1 - p)];
    return { at, k, node: draw("g", {}, [draw("path", { class: "pal-s-line", d: `M${t(a[0])} ${t(a[1])}Q${t((a[0] + b[0]) / 2)} ${t(a[1] + k * 0.25)} ${t(b[0])} ${t(b[1])}` }), ...pegs.map((p) => { const [x, py] = at(p); return draw("path", { class: "pal-s-line", "stroke-width": 2.4, d: `M${t(x)} ${t(py - 3)}l${t(lean * 0.6)} ${t(k * 0.16)}` }); })]) };
  };
  const sheet = (l, p, wide, tall, cls = "paper") => { const [x, y] = l.at(p); const [w, h] = [wide * l.k, tall * l.k]; return draw("path", { class: `pal-s-${cls} pal-s-edge`, d: `M${t(x - w / 2)} ${t(y)}h${t(w)}q${t(lean * 0.4)} ${t(h / 2)} ${t(lean * 1.6)} ${t(h)}h${t(-w)}q${t(-lean)} ${t(-h / 2)} ${t(-lean * 1.6)} ${t(-h)}z` }); };
  const [far, mid] = [line(6.4, 2.75, [0.2, 0.34, 0.6, 0.8]), line(4.6, 2.9, [0.15, 0.3, 0.48, 0.66, 0.84])];
  svg.push(s.part("lines", [far.node, mid.node]));
  const near = line(2.9, 2.62, [0.16, 0.42, 0.6, 0.86]);
  svg.push(near.node);
  const blot = sheet(near, 0.29, 1, 1.1);
  const [bx, by] = near.at(0.29);
  svg.push(s.part("blotter", [blot, draw("path", { class: "pal-s-faint", d: `M${t(bx - 18)} ${t(by + 14)}h14v26h-14zM${t(bx - 2)} ${t(by + 14)}h22v14h-22zM${t(bx + 4)} ${t(by + 34)}h12v18h-12z` }), draw("circle", { class: "pal-s-fine", cx: t(bx + 10), cy: t(by + 40), r: 3 })]));
  const [hx, hy] = near.at(0.73);
  const done = puzzles.hang === "dried";
  svg.push(s.part("hook", done ? [sheet(near, 0.73, 0.95, 1.2, "tray"), draw("path", { class: "pal-s-faint", d: `M${t(hx - 15)} ${t(hy + 16)}h26v30h-26zM${t(hx - 2)} ${t(hy + 16)}v30M${t(hx - 15)} ${t(hy + 32)}h26` })] : [draw("path", { class: "pal-s-hollow", d: `M${t(hx - 27)} ${t(hy + 2)}h54v2h-54z` }), draw("path", { class: "pal-s-faint", "stroke-dasharray": "3 3", d: `M${t(hx - 27)} ${t(hy + 3)}v44h54v-44` })]));

  // The mould, against a trestle.
  if (there.has("mould")) {
    const m = [[-0.1, 0.02, 1.75], [1.05, 0.02, 1.75], [1.05, 0.78, 2.15], [-0.1, 0.78, 2.15]];
    const inner = [[0, 0.1, 1.79], [0.95, 0.1, 1.79], [0.95, 0.7, 2.11], [0, 0.7, 2.11]];
    const wires = Array.from({ length: 14 }, (_, i) => s.stroke([0.06 + i * 0.065, 0.1, 1.79], [0.06 + i * 0.065, 0.7, 2.11]));
    svg.push(s.part("mould", [s.face(m, "wood", 1), s.fill(inner, "sand"), s.lines([s.outline(inner), ...wires], "fine")]));
  }
  svg.push(s.lamp(-0.1, 3.6, 0.35, true));
  return svg;
}
