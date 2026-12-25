// XV, the Pump Room: a beam engine over an old well. A door ahead, one behind
// you, and a window on your left.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function pump(state) {
  const { wet, puzzles } = state;
  const s = sketch({ w: 4.4, d: 6, h: 3.6, seed: 137 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ tiles: 5, dado: 0 }), s.bricks("back", 0.2, 4.2, 0.3, 3.3, 30), s.bricks("right", 0.4, 5, 0.3, 3.3, 26)];
  svg.push(...s.windows(state, { "window-0": ["left", 1.75, 1.2, 1.15, 2.7] }, 2.2));
  svg.push(...s.doors(state, { "door-1": ["back", 0.75] }));
  svg.push(s.part("card", s.notice("left", 3.75, 1.2, 1.2, 2.5, 6)));

  // The well: a ring of stone, and a grating.
  const [wx, wy] = s.P([-1.1, 0.5, 4.1]);
  const k = s.size(4.1);
  const well = s.part("well", [
    draw("path", { class: "pal-s-stone pal-s-edge", d: `M${t(wx - k * 0.62)} ${t(wy)}v${t(k * 0.48)}q${t(k * 0.62)} ${t(k * 0.3)} ${t(k * 1.24)} 0v${t(-k * 0.48)}z` }),
    draw("ellipse", { class: "pal-s-stone pal-s-edge", cx: t(wx), cy: t(wy), rx: t(k * 0.62), ry: t(k * 0.17) }),
    draw("ellipse", { class: "pal-s-coal pal-s-edge", cx: t(wx), cy: t(wy), rx: t(k * 0.46), ry: t(k * 0.115) }),
  ]);
  for (const x of [-0.3, -0.1, 0.1, 0.3]) well.append(draw("path", { class: "pal-s-pipe", "stroke-width": 1.4, d: `M${t(wx + k * x)} ${t(wy - k * 0.09)}v${t(k * 0.18)}` }));
  svg.push(well);

  // The engine: a column, a beam that rocks on it, and a rod at each end.
  const z = 3.5;
  const tip = wet ? 0.26 : 0;
  const rod = (x, y0, y1) => { const [a, b] = [s.P([x, y0, z]), s.P([x, y1, z])]; return [draw("path", { class: "pal-s-line", "stroke-width": 5, d: `M${t(a[0])} ${t(a[1])}L${t(b[0])} ${t(b[1])}` }), draw("path", { class: "pal-s-pipe", "stroke-width": 3, d: `M${t(a[0])} ${t(a[1])}L${t(b[0])} ${t(b[1])}` })]; };
  const engine = s.part("engine", [s.box(-0.15, 2, 0, 0.3, z, 4.9, "stone"), ...rod(0.12, 0.3, 2.35 - tip), ...rod(1.78, 0.9, 2.35 + tip), s.box(1.5, 2.02, 0.3, 1.15, z + 0.1, 4.2, "iron"), s.box(0.78, 1.12, 0.3, 2.3, z + 0.1, 3.9, "iron")]);
  engine.append(s.face([[-0.05, 2.3 - tip, z], [0.95, 2.22, z], [1.95, 2.3 + tip, z], [1.95, 2.46 + tip, z], [0.95, 2.62, z], [-0.05, 2.46 - tip, z]], "iron", 1));
  const [px, py] = s.P([0.95, 2.4, z]);
  engine.append(draw("circle", { class: "pal-s-brass pal-s-edge", cx: t(px), cy: t(py), r: 5 }));
  if (wet) { const [a, b] = s.P([1.78, 1.2, z]); engine.append(draw("path", { class: "pal-s-faint", d: `M${t(a + 9)} ${t(b)}q5 -5 1 -10t2 -10` })); }
  svg.push(engine);

  // Three wheels on one chain, in a frame of their own. An open one stands with
  // its handle up.
  const f = 1.7;
  const u = s.size(f);
  const board = s.part("wheels", [s.box(-0.62, 1.62, 0, 0.14, f, 2.3, "stone")]);
  const at = [-0.2, 0.5, 1.2].map((x) => s.P([x, 0.82, f]));
  for (const [x] of at) board.append(draw("path", { class: "pal-s-pipe", "stroke-width": 6, d: `M${t(x)} ${t(at[0][1])}V${t(s.P([0, 0.12, f])[1])}` }));
  const r = u * 0.27;
  board.append(draw("path", { class: "pal-s-belt", "stroke-dasharray": "3 2", d: `M${t(at[0][0])} ${t(at[0][1] - r * 0.5)}H${t(at[2][0])}M${t(at[0][0])} ${t(at[0][1] + r * 0.5)}H${t(at[2][0])}` }));
  at.forEach(([x, y], i) => {
    const up = puzzles.pump[i] === "1";
    const spokes = [0, 60, 120].map((a) => { const [c, q] = [Math.cos((a * Math.PI) / 180) * r, Math.sin((a * Math.PI) / 180) * r]; return `M${t(x - c)} ${t(y - q)}L${t(x + c)} ${t(y + q)}`; }).join("");
    board.append(draw("circle", { class: "pal-s-line", "stroke-width": 5, cx: t(x), cy: t(y), r: t(r) }), draw("circle", { class: "pal-s-pipe", "stroke-width": 3, cx: t(x), cy: t(y), r: t(r) }), draw("path", { class: "pal-s-line", "stroke-width": 2, d: spokes }), draw("circle", { class: "pal-s-brass pal-s-edge", cx: t(x), cy: t(y), r: 3.4 }), draw("circle", { class: "pal-s-bucket", cx: t(x), cy: t(y + (up ? -r : r)), r: 4 }));
  });
  svg.push(board);
  svg.push(s.lamp(-0.4, 2.4, 0.5, true));
  return svg;
}
