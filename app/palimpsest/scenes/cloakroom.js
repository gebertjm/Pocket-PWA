// The Cloakroom: pegs along the far wall, and what is left of the clock in the
// corner. The door is on your left, and both windows are behind you.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function cloakroom(state) {
  const s = sketch({ w: 6.4, d: 4.4, h: 3.5, seed: 838 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ boards: 14 })];
  svg.push(...s.doors(state, { "door-0": ["left", 2.1] }));

  // A rail along the wall, and the coats: `long` in metres, `cls` their cloth.
  svg.push(s.face(s.pane("back", 1.0, 5.0, 2.05, 2.22, -0.04), "wood", 2));
  const hook = (k) => s.P(s.on("back", k, 2.08, -0.1));
  const coat = (k, cls, long, wide = 15) => { const [x, y] = hook(k); const h = s.size(4.4) * long; return [draw("path", { class: `${cls} pal-s-edge`, d: `M${t(x)} ${t(y)}q${-wide * 0.8} 2 ${-wide} 10l-2 ${t(h)}h${2 * wide + 4}l-2 ${t(-h)}q${-wide * 0.2} -8 ${-wide} -10z` }), draw("path", { class: "pal-s-fine", d: `M${t(x)} ${t(y + 6)}v${t(h)}m-5 ${t(-h)}l5 8 5 -8` })]; };
  const coats = s.part("coats");
  [[1.3, "pal-s-book", 0.95], [1.85, "pal-s-sand", 0.8], [2.4, "pal-s-iron", 1.0], [2.9, "pal-s-book-red", 0.75], [3.4, "pal-s-sand", 0.9], [3.95, "pal-s-iron", 0.95, 21], [3.98, "pal-s-book", 0.7, 16], [4.5, "pal-s-wood", 0.85]].forEach((c) => coats.append(...coat(...c)));
  for (const k of [1.3, 1.85, 2.4, 2.9, 3.4, 3.95, 4.5]) { const [x, y] = hook(k); coats.append(draw("path", { class: "pal-s-paper pal-s-edge", d: `M${t(x + 3)} ${t(y + 14)}h8v11h-8z` })); }
  svg.push(coats);
  // The eighth has a hanger, and the clock's case is beside it.
  const [hx, hy] = s.P(s.on("back", 5.35, 2.08, -0.1));
  svg.push(s.part("peg", [s.face(s.pane("back", 5.1, 5.6, 2.05, 2.22, -0.04), "wood"), draw("path", { class: "pal-s-bold", d: `M${t(hx)} ${t(hy)}q5 6 0 10l-17 10h34l-17 -10` })]));

  const [x0, x1] = [2.2, 3.05];
  const clock = s.part("clock", [s.box(x0 - 0.06, x1 + 0.06, 0, 0.3, 2.35, 2.95, "wood"), s.box(x0, x1, 0.3, 2.35, 2.4, 2.9, "wood"), s.box(x0 - 0.08, x1 + 0.08, 2.35, 2.95, 2.35, 2.95, "wood")]);
  clock.append(s.face([[x0 + 0.1, 0.4, 2.39], [x1 - 0.1, 0.4, 2.39], [x1 - 0.1, 2.25, 2.39], [x0 + 0.1, 2.25, 2.39]], "coal", 1), s.lines(s.stroke([x0 + 0.1, 2.12, 2.38], [x1 - 0.1, 2.12, 2.38]), "brassline"));
  const [cx, cy] = s.P([(x0 + x1) / 2, 2.65, 2.34]);
  clock.append(draw("circle", { class: "pal-s-paper pal-s-edge", cx: t(cx), cy: t(cy), r: 15 }), draw("path", { class: "pal-s-line", d: `M${t(cx)} ${t(cy)}l-9 -5M${t(cx)} ${t(cy)}l-10 4` }));
  for (const k of [0.25, 0.43, 0.61]) { const [ux, uy] = s.P([x0 + k, 2.1, 2.38]); clock.append(draw("path", { class: "pal-s-umbrella", d: `M${t(ux)} ${t(uy)}l-5 12 4 50 1 9 1 -9 4 -50z` })); }
  svg.push(clock);
  svg.push(s.lamp(0, 2.6, 0.6, true));

  // Chairs in a row, with a sheet over them.
  const cover = [[-2.6, 0.12, 1.5], [-0.1, 0.12, 1.5], [-0.12, 0.62, 1.55], [-0.2, 1.08, 1.95], [-0.95, 0.98, 1.98], [-1.35, 1.1, 1.95], [-1.95, 0.97, 1.98], [-2.45, 1.09, 1.95], [-2.55, 0.62, 1.55]];
  svg.push(s.part("chairs", [...[-2.4, -1.65, -1.0, -0.3].map((x) => s.box(x, x + 0.08, 0, 0.3, 1.52, 1.6)), s.face(cover, "white", 2), s.lines([[-1.9, 0.6], [-1.2, 0.66], [-0.6, 0.6]].map(([x, y]) => s.stroke([x, 0.14, 1.49], [x + 0.06, y, 1.52])), "fine"), s.lines(s.stroke([-2.5, 0.62, 1.54], [-0.15, 0.62, 1.54]), "fine")]));
  return svg;
}
