// XVII, the Glasshouse: glass on the left and ahead, and three long beds. One
// door is on your right, the other behind you.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function glasshouse(state) {
  const { wet, puzzles } = state;
  const s = sketch({ w: 7, d: 6.6, h: 3.9, seed: 149 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ tiles: 9, dado: 0 })];
  svg.push(...s.windows(state, { "window-2": ["back", 0.35, 2.75, 0.75, 3.3], "window-3": ["back", 3.85, 2.75, 0.75, 3.3], "window-1": ["left", 4.35, 1.8, 0.75, 3.3], "window-0": ["left", 2.1, 1.8, 0.75, 3.3] }, 2.6));
  svg.push(...s.doors(state, { "door-1": ["right", 2.9, { wide: 1.2 }] }));

  // The vine, up the corner and along under the roof.
  const [vx, vy] = s.P([-3.25, 0, 6.3]);
  const up = (dx, y) => [vx + dx, s.P([0, y, 6.3])[1]];
  const path = [[2, 0.8], [-2, 1.7], [4, 2.6], [1, 3.3]].map(([dx, y]) => up(dx, y));
  const run = [[26, 3.5], [54, 3.42], [80, 3.52], [102, 3.4]].map(([dx, y]) => up(dx, y));
  const vine = s.part("vine", draw("path", { class: "pal-s-line", "stroke-width": 2.6, d: `M${t(vx)} ${t(vy)}${[...path, ...run].map(([x, y]) => `L${t(x)} ${t(y)}`).join("")}` }));
  for (const [i, [x, y]] of [...path, ...run].entries()) vine.append(draw("path", { class: wet ? "pal-s-grass pal-s-edge" : "pal-s-line", d: wet ? `M${t(x)} ${t(y)}q${i % 2 ? 11 : -11} -9 ${i % 2 ? 15 : -15} 3q${i % 2 ? -8 : 8} 7 ${i % 2 ? -15 : 15} -3z` : `M${t(x)} ${t(y)}q${i % 2 ? 6 : -6} 3 ${i % 2 ? 5 : -5} 9` }));
  svg.push(vine);

  // Two beds along the sides, and the one in front of you.
  const bed = (x0, x1, z0, z1) => draw("g", {}, [s.box(x0, x1, 0, 0.55, z0, z1, "wood"), s.fill([[x0 + 0.1, 0.56, z0 + 0.1], [x1 - 0.1, 0.56, z0 + 0.1], [x1 - 0.1, 0.56, z1 - 0.1], [x0 + 0.1, 0.56, z1 - 0.1]], wet ? "coal" : "sand")]);
  const sprig = (x, z, tall) => { const [a, b] = s.P([x, 0.56, z]); const k = s.size(z) * tall; return draw("path", { class: "pal-s-line", d: `M${t(a)} ${t(b)}v${t(-k)}m0 ${t(k * 0.5)}l${t(k * 0.4)} ${t(-k * 0.4)}m${t(-k * 0.4)} ${t(k * 0.2)}l${t(-k * 0.4)} ${t(-k * 0.4)}` }); };
  svg.push(bed(-2.9, -1.5, 3.4, 5.9), bed(1.2, 2.6, 4.2, 5.9));
  for (const [x, z] of [[-2.5, 5.3], [-2, 5], [-2.4, 4.4], [-1.9, 4], [1.6, 5.4], [2.1, 5.2], [1.7, 4.8]]) svg.push(sprig(x, z, wet ? 0.42 : 0.22));
  const [zn, zf] = [1.5, 3];
  const plot = s.part("bed", bed(-1.15, 1.15, zn, zf));
  if (puzzles.cress === "grown") {
    // Lines of cress that are lines of writing.
    let words = "";
    for (let i = 0; i < 4; i++) { const z = zf - 0.32 - i * 0.29; for (let x = -0.9; x < 0.88 - (i === 3 ? 0.7 : 0); x += 0.16) { if ((Math.round(x * 100) + i * 3) % 7 === 0) continue; const [a, b] = s.P([x, 0.57, z]); words += `M${t(a)} ${t(b)}l2 -7m1 6l3 -6m0 7l1 -5`; } }
    plot.append(draw("path", { class: "pal-s-sprout", d: words }));
  } else plot.append(s.lines([0.3, 0.6, 0.9, 1.2].map((k) => s.stroke([-1, 0.57, zn + k], [1, 0.57, zn + k])), "faint"));
  svg.push(plot);

  const [cx, cy] = s.P([1.75, 0.56, 4.35]);
  svg.push(s.part("card", [draw("path", { class: "pal-s-line", "stroke-width": 2, d: `M${t(cx)} ${t(cy)}v-46` }), draw("path", { class: "pal-s-paper pal-s-edge", d: `M${t(cx - 14)} ${t(cy - 62)}h28v26h-28z` }), draw("path", { class: "pal-s-fine", d: `M${t(cx - 9)} ${t(cy - 55)}h18m-18 6h16m-16 6h11` })]));
  const [wx, wy] = s.P([1.62, 0, 1.75]);
  svg.push(s.part("can", [draw("path", { class: "pal-s-shade", d: `M${t(wx - 14)} ${t(wy)}v-26h27v26zM${t(wx + 13)} ${t(wy - 8)}l17 -20 4 3 -21 25z` }), draw("path", { class: "pal-s-line", "stroke-width": 2.4, d: `M${t(wx - 9)} ${t(wy - 26)}q9 -15 19 0` }), draw("path", { class: "pal-s-paper pal-s-edge", d: `M${t(wx - 9)} ${t(wy - 19)}h14v9h-14z` })]));
  svg.push(s.lamp(0, 3.4, 0.7, true));
  return svg;
}
