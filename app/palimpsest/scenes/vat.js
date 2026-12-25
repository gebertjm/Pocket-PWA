// XXIV, the Vat Room. It has no plate. The door is behind you.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function vat(state) {
  const { wet, puzzles } = state;
  const s = sketch({ w: 4.2, d: 5.6, h: 3.2, seed: 181 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ tiles: 5, dado: 0 }), s.bricks("back", 0.2, 4, 0.3, 3, 34), s.bricks("left", 1.6, 5.2, 0.3, 2.9, 22), s.bricks("right", 0.4, 3.6, 0.3, 2.9, 20)];
  // The tap, on the back wall, with one drop on it.
  const [tx, ty] = s.P(s.on("back", 2.1, 1.75, -0.1));
  svg.push(draw("path", { class: "pal-s-line", "stroke-width": 7, d: `M${t(tx)} ${t(ty - 38)}v32h12v7` }), draw("path", { class: "pal-s-copperline", d: `M${t(tx)} ${t(ty - 38)}v32h12v7` }), draw("path", { class: "pal-s-line", "stroke-width": 2.6, d: `M${t(tx - 6)} ${t(ty - 14)}h-6m0 -5v10` }));
  if (wet) svg.push(draw("path", { class: "pal-s-glass", d: `M${t(tx + 12)} ${t(ty + 6)}q4 6 0 8q-4 -2 0 -8z` }));

  // The vat: stone, as long as a person, and what is in it.
  const [x0, x1, z0, z1, top] = [-1.45, 1.45, 2.3, 4.7, 0.86];
  const lifted = puzzles.lift === "lifted";
  const inner = [[x0 + 0.2, top - 0.04, z0 + 0.2], [x1 - 0.2, top - 0.04, z0 + 0.2], [x1 - 0.2, top - 0.04, z1 - 0.2], [x0 + 0.2, top - 0.04, z1 - 0.2]];
  const body = s.part("vat", [s.box(x0, x1, 0, top, z0, z1, "stone"), s.face(inner, wet ? "liquid" : "sand")]);
  if (!lifted) {
    body.append(s.fill([[x0 + 0.2, top - 0.03, z0 + 0.2], [x0 + 0.62, top - 0.03, z0 + 0.2], [x0 + 0.5, top - 0.03, 3.5], [x0 + 0.66, top - 0.03, z1 - 0.2], [x0 + 0.2, top - 0.03, z1 - 0.2]], "violet"));
    const wisps = [[-0.5, 2.9], [0.4, 3.1], [-0.2, 3.6], [0.7, 3.8], [0, 4.2], [0.9, 2.8]].map(([x, z]) => { const [a, b] = s.P([x, top - 0.03, z]); return wet ? `M${t(a - 13)} ${t(b)}q6 -4 12 0t13 -1` : `M${t(a - 12)} ${t(b)}l9 2 5 -4 9 3`; }).join("");
    body.append(draw("path", { class: "pal-s-chalk", d: wisps }));
  }
  svg.push(body);

  // On the near rim: her spectacles, and the knife.
  const [gx, gy] = s.P([-0.85, top, z0 + 0.1]);
  svg.push(s.part("glasses", [draw("circle", { class: "pal-s-glass", cx: t(gx - 9), cy: t(gy - 5), r: 7 }), draw("circle", { class: "pal-s-glass", cx: t(gx + 9), cy: t(gy - 5), r: 7 }), draw("path", { class: "pal-s-line", d: `M${t(gx - 2)} ${t(gy - 6)}q2 -3 4 0M${t(gx + 16)} ${t(gy - 6)}l7 4h-32` }), draw("ellipse", { class: "pal-s-safe", cx: t(gx + 10), cy: t(gy - 4), rx: 3, ry: 4 }), draw("ellipse", { class: "pal-s-safe", cx: t(gx + 10), cy: t(gy - 4), rx: 2, ry: 3 })]));
  const [kx, ky] = s.P([0.1, top, z0 + 0.1]);
  svg.push(s.part("knife", [draw("path", { class: "pal-s-wood pal-s-edge", d: `M${t(kx - 26)} ${t(ky - 5)}h30v6h-30z` }), draw("path", { class: "pal-s-china", d: `M${t(kx + 4)} ${t(ky - 5)}h15l8 5 -23 1z` })]));

  // The wrapper, on the floor, and a plate under a cloth on a stool.
  svg.push(s.part("wrapper", [s.flat(-1.45, -0.42, 0.95, 1.6, 0.01, "wood", 0.12), s.lines([s.stroke([-0.95, 0.02, 0.96], [-0.92, 0.02, 1.6]), s.stroke([-1.38, 0.02, 1.27], [-0.4, 0.02, 1.27])], "fine"), draw("path", { class: "pal-s-heat", d: (() => { const [a, b] = s.P([-1.2, 0.02, 1.42]); const [c, d] = s.P([-1.2, 0.02, 1.12]); return `M${t(a)} ${t(b)}h22M${t(c)} ${t(d)}h24`; })() })]));
  svg.push(s.box(0.92, 1.58, 0.36, 0.42, 1.3, 1.85), s.box(0.96, 1.03, 0, 0.36, 1.32, 1.4), s.box(1.47, 1.54, 0, 0.36, 1.32, 1.4));
  const [px, py] = s.P([1.25, 0.42, 1.52]);
  svg.push(s.part("supper", [draw("ellipse", { class: "pal-s-china", cx: t(px), cy: t(py), rx: 25, ry: 7 }), draw("path", { class: "pal-s-china", d: `M${t(px - 20)} ${t(py)}q-1 -20 20 -21t20 21q-10 5 -20 0t-20 0z` }), draw("path", { class: "pal-s-fine", d: `M${t(px - 9)} ${t(py - 17)}q-4 8 -4 16M${t(px + 7)} ${t(py - 18)}q5 8 4 17` }), draw("path", { class: "pal-s-faint", d: `M${t(px - 3)} ${t(py - 26)}q5 -5 0 -10t0 -9` })]));
  svg.push(s.lamp(-0.7, 2.2, 0.4, true));
  return svg;
}
