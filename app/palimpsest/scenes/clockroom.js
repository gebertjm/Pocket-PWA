// XXXVIII, the Clock Room: a tall clock, and somewhere to stand and wind it. The
// door is on your left, and the window behind you.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function clockroom(state) {
  const s = sketch({ w: 4, d: 4, h: 3.4, seed: 440 });
  const t = (v) => v.toFixed(1);
  const going = state.puzzles.clock === "going";
  const svg = [s.shell({ boards: 8 })];
  svg.push(...s.doors(state, { "door-0": ["left", 1.45] }));

  // The clock's case, with a glass front for the weights.
  svg.push(s.box(-0.62, 0.62, 0, 0.34, 3.3, 4, "wood"), s.box(-0.46, 0.46, 0.34, 2.1, 3.4, 4, "wood"), s.box(-0.6, 0.6, 2.1, 3.1, 3.3, 4, "wood"));
  svg.push(s.face([[-0.3, 0.5, 3.39], [0.3, 0.5, 3.39], [0.3, 1.95, 3.39], [-0.3, 1.95, 3.39]], "coal", 1));
  const weights = s.part("weights");
  [[-0.17, 1.2], [0, 0.85], [0.17, 1.05]].forEach(([x, y], i) => weights.append(s.lines(s.stroke([x, 1.93, 3.38], [x, y + 0.3, 3.38]), "chalk"), s.face([[x - 0.06, y, 3.38], [x + 0.06, y, 3.38], [x + 0.06, y + 0.3, 3.38], [x - 0.06, y + 0.3, 3.38]], i === 1 ? "sand" : "iron", 0, "fine")));
  svg.push(weights);
  const [cx, cy] = s.P([0, 2.6, 3.29]);
  const r = s.size(3.29) * 0.4;
  const hand = (turns, k, wide) => draw("path", { class: "pal-s-bold", d: `M${t(cx)} ${t(cy)}L${t(cx + Math.sin(turns * 2 * Math.PI) * r * k)} ${t(cy - Math.cos(turns * 2 * Math.PI) * r * k)}`, "stroke-width": wide });
  const clock = s.part("clock", [draw("circle", { class: "pal-s-paper pal-s-edge", cx: t(cx), cy: t(cy), r: t(r) }), draw("path", { class: "pal-s-line", d: Array.from({ length: 12 }, (_, i) => { const a = (i / 6) * Math.PI; return `M${t(cx + Math.sin(a) * r * 0.82)} ${t(cy - Math.cos(a) * r * 0.82)}L${t(cx + Math.sin(a) * r * 0.94)} ${t(cy - Math.cos(a) * r * 0.94)}`; }).join("") })]);
  clock.append(...(going ? [hand((7 + 50 / 60) / 12, 0.5, 3), hand(50 / 60, 0.78, 2)] : [hand(0.49, 0.5, 3), hand(0.51, 0.78, 2)]), draw("circle", { class: "pal-s-brass", cx: t(cx), cy: t(cy), r: 2.6 }));
  if (going && !state.pockets.includes("trunkkey") && state.puzzles.trunk !== "open") clock.append(draw("path", { class: "pal-s-brassline", d: `M${t(cx + r + 3)} ${t(cy - 8)}v5m-3 3a3 3 0 1 0 6 0a3 3 0 1 0 -6 0m3 3v11m0 -4h4m-4 4h4` }));
  svg.push(clock);
  svg.push(s.part("card", s.notice("back", 2.85, 0.8, 1.5, 2.4, 6)), s.lamp(-0.9, 2.0, 0.6, true));
  return svg;
}
