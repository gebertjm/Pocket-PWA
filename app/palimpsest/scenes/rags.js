// XIX, the Rag Room: sacks, and a table to cut them at. Two doors ahead, and a
// window on your left.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function rags(state) {
  const { there, pockets } = state;
  const s = sketch({ w: 6.2, d: 4.8, h: 3.6, seed: 157 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ boards: 13, dado: 0 }), s.bricks("back", 2.2, 3.9, 0.3, 3.3, 14)];
  svg.push(...s.windows(state, { "window-0": ["left", 2.6, 1.4, 1.1, 2.9] }, 2.4));
  svg.push(...s.doors(state, { "door-0": ["back", 0.95], "door-1": ["back", 3.55] }));

  // Sacks, filled and tied, three deep.
  const sack = (x, y, z, w, h, cls = "sand") => {
    const [a, b] = s.P([x, y, z]);
    const k = s.size(z);
    const [p, q] = [w * k, h * k];
    return draw("g", {}, [draw("path", { class: `pal-s-${cls} pal-s-edge`, d: `M${t(a - p / 2)} ${t(b)}q${t(-p * 0.12)} ${t(-q * 0.6)} ${t(p * 0.3)} ${t(-q * 0.86)}l${t(-p * 0.06)} ${t(-q * 0.14)}h${t(p * 0.52)}l${t(-p * 0.06)} ${t(q * 0.14)}q${t(p * 0.42)} ${t(q * 0.26)} ${t(p * 0.3)} ${t(q * 0.86)}z` }), draw("path", { class: "pal-s-fine", d: `M${t(a - p * 0.2)} ${t(b - q * 0.86)}h${t(p * 0.4)}M${t(a - p * 0.14)} ${t(b - q * 0.7)}q${t(-p * 0.1)} ${t(q * 0.3)} 0 ${t(q * 0.5)}M${t(a + p * 0.16)} ${t(b - q * 0.7)}q${t(p * 0.1)} ${t(q * 0.3)} 0 ${t(q * 0.45)}` })]);
  };
  svg.push(s.part("sacks", [sack(2.55, 1.75, 4.2, 0.95, 0.9, "paper"), sack(2.1, 0.88, 3.9, 0.95, 0.95), sack(2.85, 0.9, 3.7, 0.95, 0.95, "wood"), sack(1.85, 0, 3.6, 1, 1), sack(2.7, 0, 3.2, 1.05, 1.05, "paper")]));
  svg.push(sack(-2.55, 0, 3.9, 0.95, 0.95), sack(-1.05, 0, 4.4, 0.9, 0.9, "wood"));

  // The table, with its blade.
  const [z0, z1, y] = [1.35, 2.25, 0.86];
  svg.push(s.table(-1.75, 1.65, z0, z1, y));
  svg.push(s.part("book", [s.box(-1.62, -0.78, y, y + 0.07, z0 + 0.12, z0 + 0.72, "book-red"), s.flat(-1.58, -1.21, z0 + 0.15, z0 + 0.69, y + 0.08), s.flat(-1.19, -0.82, z0 + 0.15, z0 + 0.69, y + 0.08), s.writing(-1.54, -1.24, z0 + 0.19, z0 + 0.65, y + 0.09, 6), s.writing(-1.15, -0.85, z0 + 0.19, z0 + 0.65, y + 0.09, 5)]));
  const [bx, by] = s.P([0.08, y, z0 + 0.4]);
  svg.push(s.part("blade", [draw("path", { class: "pal-s-china", d: `M${t(bx - 5)} ${t(by)}v-50q11 9 12 30v20z` }), draw("path", { class: "pal-s-wood pal-s-edge", d: `M${t(bx - 13)} ${t(by - 5)}h28v8h-28z` })]));
  if (!pockets.includes("stamp")) {
    const [px, py] = s.P([0.62, y, z0 + 0.26]);
    svg.push(s.part("stamp", [draw("path", { class: "pal-s-wood pal-s-edge", d: `M${t(px - 13)} ${t(py)}v-8h26v8zM${t(px - 4)} ${t(py - 8)}q3 -7 -1 -12q0 -7 5 -7t5 7q-4 5 -1 12z` }), draw("path", { class: "pal-s-heat", d: `M${t(px - 12)} ${t(py + 1)}h24` })]));
  }
  if (there.has("seeds")) {
    const [px, py] = s.P([1.2, y, z0 + 0.32]);
    svg.push(s.part("seeds", [draw("path", { class: "pal-s-paper pal-s-edge", d: `M${t(px - 15)} ${t(py)}l2 -35h27l2 35z` }), draw("path", { class: "pal-s-fine", d: `M${t(px - 13)} ${t(py - 28)}h27` }), draw("path", { class: "pal-s-purpleline", d: `M${t(px - 8)} ${t(py - 20)}h16m-13 6h10` }), draw("path", { class: "pal-s-sprout", d: `M${t(px)} ${t(py - 3)}v-6m0 2l4 -3m-4 1l-4 -3` })]));
  }
  svg.push(s.lamp(-0.4, 2.7, 0.6, true));
  return svg;
}
