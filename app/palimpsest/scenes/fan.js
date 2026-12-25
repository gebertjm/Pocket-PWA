// XVI, the Fan Room: the far wall is a fan. Both doors are on your left.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function fan(state) {
  const s = sketch({ w: 4.2, d: 5, h: 3.6, seed: 139 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ boards: 7, dado: 0 }), s.bricks("right", 0.3, 4.4, 0.3, 3.3, 26), s.bricks("left", 2, 3.2, 0.3, 3.3, 10)];
  svg.push(...s.doors(state, { "door-1": ["left", 3.5], "door-0": ["left", 0.95] }));

  // Eight blades in an iron ring, a little blurred.
  const [cx, cy] = s.P([0, 1.85, 4.9]);
  const k = s.size(4.9);
  const R = k * 1.42;
  const at = (a, r) => `${t(cx + Math.cos(a) * r)} ${t(cy + Math.sin(a) * r)}`;
  const blades = Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * 2 * Math.PI + 0.2; return `M${at(a, R * 0.16)}L${at(a - 0.05, R * 0.9)}A${t(R * 0.9)} ${t(R * 0.9)} 0 0 1 ${at(a + 0.46, R * 0.9)}L${at(a + 0.3, R * 0.16)}Z`; }).join("");
  const blur = [0.5, 0.66, 0.8].map((r, i) => [0.4, 2.4, 4.6].map((a) => `M${at(a + i, R * r)}A${t(R * r)} ${t(R * r)} 0 0 1 ${at(a + i + 0.9, R * r)}`).join("")).join("");
  svg.push(s.part("fan", [
    draw("circle", { class: "pal-s-shade", cx: t(cx), cy: t(cy), r: t(R * 1.1) }), draw("circle", { class: "pal-s-coal pal-s-edge", cx: t(cx), cy: t(cy), r: t(R) }),
    draw("path", { class: "pal-s-iron pal-s-edge", d: blades }), draw("path", { class: "pal-s-chalk is-rubbed", d: blur }),
    draw("circle", { class: "pal-s-brass pal-s-edge", cx: t(cx), cy: t(cy), r: t(R * 0.17) }),
    ...Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 2 * Math.PI; return draw("circle", { class: "pal-s-line", cx: t(cx + Math.cos(a) * R * 1.05), cy: t(cy + Math.sin(a) * R * 1.05), r: 1 }); }),
  ]));

  // The duct, up through the roof.
  const duct = s.part("cowl", [s.box(1.05, 1.85, 2.5, 3.6, 3, 3.8, "iron")]);
  duct.append(s.lines([2.75, 3, 3.25].map((y) => s.stroke([1.05, y, 3], [1.85, y, 3])), "fine"));
  svg.push(duct);

  // The card, turning on its string.
  const [sx, sy] = s.P([1.35, 2.5, 2.98]);
  const [, by] = s.P([1.35, 1.75, 2.98]);
  svg.push(s.part("card", [draw("path", { class: "pal-s-line", d: `M${t(sx)} ${t(sy)}q-5 ${t((by - sy) / 2)} -2 ${t(by - sy)}` }), draw("path", { class: "pal-s-paper pal-s-edge", d: `M${t(sx - 20)} ${t(by + 1)}l34 -3 3 40 -34 3z` }), draw("path", { class: "pal-s-fine", d: [9, 16, 23, 30].map((y) => `M${t(sx - 14)} ${t(by + y)}l24 -2`).join("") })]));

  // An oil can, on a crate.
  svg.push(s.box(0.85, 1.6, 0, 0.55, 1.5, 2.1, "wood"));
  const [ox, oy] = s.P([1.22, 0.55, 1.7]);
  svg.push(s.part("oil", [draw("path", { class: "pal-s-shade", d: `M${t(ox - 14)} ${t(oy)}l3 -20h22l3 20zM${t(ox - 3)} ${t(oy - 20)}l-9 -21 3 -1 12 22z` }), draw("path", { class: "pal-s-line", "stroke-width": 2.4, d: `M${t(ox + 12)} ${t(oy - 17)}q12 3 2 13` })]));

  // What the air is doing.
  const drift = (y, x0, x1, z) => { const [a, b] = [s.P([x0, y, z]), s.P([x1, y, z - 1.2])]; return `M${t(a[0])} ${t(a[1])}q${t((b[0] - a[0]) / 4)} -9 ${t((b[0] - a[0]) / 2)} 0T${t(b[0])} ${t(b[1])}`; };
  svg.push(s.lines([drift(2.3, -0.5, -1.7, 3.4), drift(1.5, -0.4, -1.5, 3), drift(0.8, 0.1, -1.1, 3)], "faint"));
  svg.push(s.lamp(-0.55, 2.4, 0.45, true));
  return svg;
}
