// XL, the Cart Shed: cobbles, a cart, and big doors at the right-hand end with a
// window in them. A door on your left, and two ahead.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function cartshed(state) {
  const s = sketch({ w: 6.4, d: 4.8, h: 3.6, seed: 714 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ dado: 0 })];
  // Cobbles.
  let stones = "";
  for (let i = 0; i < 90; i++) { const [x, y] = s.P([-3.1 + ((i * 53) % 62) / 10, 0, 0.3 + ((i * 37) % 44) / 10]); const k = s.size(0.3 + ((i * 37) % 44) / 10) * 0.07; stones += `M${t(x - k)} ${t(y)}q${t(k)} ${t(-k * 0.8)} ${t(2 * k)} 0`; }
  svg.push(draw("path", { class: "pal-s-faint", d: stones }));
  // The big doors.
  svg.push(s.face(s.pane("right", 0.25, 3.6, 0, 3.15, -0.03), "leaf", 2), s.lines([0.8, 1.35, 1.9, 2.45, 3.0].map((z) => s.stroke(s.on("right", z, 0.02, -0.04), s.on("right", z, 3.1, -0.04))), "fine"));
  svg.push(...s.windows(state, { "window-0": ["right", 1.2, 1.3, 1.5, 2.6] }), ...s.doors(state, { "door-0": ["left", 2.2], "door-1": ["back", 0.95], "door-2": ["back", 4.35] }));
  svg.push(s.part("board", s.notice("back", 2.35, 1.6, 1.7, 2.75, 5)));

  // A harness on a hook.
  const [hx, hy] = s.P(s.on("left", 4.1, 2.45, -0.06));
  svg.push(s.part("harness", draw("path", { class: "pal-s-belt", d: `M${t(hx)} ${t(hy)}q-12 26 -2 46q12 6 12 -12q0 -22 -10 -34m2 8q9 14 5 40` })));
  svg.push(s.lamp(0, 3.4, 0.6, true));

  // The cart: a bed on two wheels, with its shafts on the floor to the left.
  svg.push(s.lines([[1.5, 1.6], [2.4, 2.5]].flatMap(([z, z2]) => [s.stroke([-0.9, 0.72, z], [-2.6, 0.05, z]), s.stroke([-0.9, 0.78, z2], [-2.6, 0.1, z2])]), "bold"));
  svg.push(s.box(-0.95, 1.7, 0.62, 0.8, 1.45, 2.6, "wood"), s.box(-0.95, 1.7, 0.8, 1.05, 2.52, 2.6, "wood"));
  const open = state.puzzles.trunk === "open";
  const trunk = s.part("trunk", s.box(-0.3, 1.1, 0.8, 1.32, 1.75, 2.4, "book-red"));
  if (open) trunk.append(s.face([[-0.3, 1.32, 2.4], [1.1, 1.32, 2.4], [1.1, 1.85, 2.55], [-0.3, 1.85, 2.55]], "book-red-side", 1), s.flat(-0.05, 0.4, 1.85, 2.2, 1.34));
  else trunk.append(s.lines([0, 0.75].map((x) => s.stroke([x, 0.8, 1.74], [x, 1.32, 1.74]) + s.stroke([x, 1.32, 1.74], [x, 1.32, 2.4])), "bold"), s.face([[0.22, 0.92, 1.73], [0.58, 0.92, 1.73], [0.58, 1.16, 1.73], [0.22, 1.16, 1.73]], "paper", 0, "fine"));
  svg.push(trunk);
  const [wx, wy] = s.P([0.4, 0.55, 1.4]);
  const r = s.size(1.4) * 0.55;
  svg.push(s.part("wheel", [draw("circle", { class: "pal-s-hollow", cx: t(wx), cy: t(wy), r: t(r) }), draw("circle", { class: "pal-s-bold", cx: t(wx), cy: t(wy), r: t(r) }), draw("circle", { class: "pal-s-line", cx: t(wx), cy: t(wy), r: t(r * 0.86) }), draw("path", { class: "pal-s-line", d: Array.from({ length: 10 }, (_, i) => `M${t(wx)} ${t(wy)}L${t(wx + Math.cos((i / 5) * Math.PI) * r * 0.86)} ${t(wy + Math.sin((i / 5) * Math.PI) * r * 0.86)}`).join("") }), draw("circle", { class: "pal-s-wood pal-s-edge", cx: t(wx), cy: t(wy), r: 7 })]));
  return svg;
}
