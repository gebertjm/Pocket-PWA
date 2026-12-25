// XXXVI, the Instrument Room: a long bench down the right, and five pegs over
// it. Doors ahead and on the left, and one behind you.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function instruments(state) {
  const s = sketch({ w: 4.2, d: 6.2, h: 3.5, seed: 545 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ boards: 8, dado: 0 })];
  svg.push(...s.doors(state, { "door-1": ["left", 1.3], "door-2": ["back", 0.65] }));

  // Five pegs in a rail on the right-hand wall, in the order they hang now.
  const list = (state.puzzles.pegs || "pencil chain level staff pen").split(" ");
  const pegs = s.part("pegs", s.face(s.pane("right", 1.6, 5.5, 2.5, 2.66, -0.04), "wood", 1));
  list.forEach((id, i) => {
    const [x, y] = s.P(s.on("right", 2.0 + i * 0.78, 2.5, -0.08));
    const k = s.size(6.2 - 2.0 - i * 0.78) / 92;
    const d = {
      pencil: `m0 0v14m-2 0h4v22l-2 6l-2 -6z`,
      chain: `m0 0q-9 12 -6 26q6 9 12 0q3 -14 -6 -26m0 4q-5 10 -3 20q3 5 6 0q2 -10 -3 -20`,
      level: `m0 0v8m-10 0h20v9h-20zm6 3h8v3h-8z`,
      staff: `m0 0v5m-3 0h6v44h-6zm0 9h6m-6 9h6m-6 9h6m-6 9h6`,
      pen: `m0 0v10m-2 0h4v18l3 8l-5 10l-5 -10l3 -8z`,
    }[id];
    pegs.append(draw("path", { class: "pal-s-brass pal-s-edge", d: `M0 0${d}`, transform: `translate(${t(x)} ${t(y)}) scale(${k.toFixed(2)})` }));
  });
  svg.push(pegs);
  svg.push(s.part("card", s.notice("back", 2.35, 1.0, 1.6, 2.6, 7)));
  svg.push(s.lamp(-0.2, 3.1, 0.7, true));

  // The bench, and a drawer in it.
  svg.push(s.box(1.15, 2.1, 0, 0.92, 1.0, 5.4, "wood"));
  const open = state.puzzles.pegs === "pencil chain level staff pen";
  const front = (z0, z1, y0, y1, x = 1.14) => [[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]];
  svg.push(s.lines([1.2, 3.4, 4.4].map((z) => s.outline(front(z, z + 0.85, 0.5, 0.8))), "fine"));
  svg.push(s.part("drawer", open ? [s.box(0.72, 1.14, 0.5, 0.8, 2.25, 3.15, "wood"), s.flat(0.78, 1.1, 2.35, 3.05, 0.81), s.writing(0.82, 1.06, 2.4, 3.0, 0.82, 4)] : s.face(front(2.25, 3.15, 0.5, 0.8), "wood-side", 1)));

  // A theodolite, on its three legs.
  const [x, y] = s.P([-1.05, 1.32, 2.4]);
  const foot = (a, z) => s.P([a, 0, z]);
  const legs = [foot(-1.6, 2.1), foot(-0.55, 2.1), foot(-1.05, 2.9)].map((p) => `M${t(x)} ${t(y)}L${t(p[0])} ${t(p[1])}`).join("");
  svg.push(s.part("theodolite", [draw("path", { class: "pal-s-bold", d: legs }), draw("path", { class: "pal-s-brass pal-s-edge", d: `M${t(x - 13)} ${t(y)}h26v-6h-26zm6 -6v-16h14v16zm-12 -26h40v10h-40zm-6 -2h6v14h-6z` }), draw("circle", { class: "pal-s-glass pal-s-edge", cx: t(x), cy: t(y - 13), r: 4 })]));
  return svg;
}
