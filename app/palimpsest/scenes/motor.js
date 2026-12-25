// The Motor House: the Cart Shed's cobbles and big doors, and the cart with an
// engine in it. A door on your left, and two ahead.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function motor(state) {
  const s = sketch({ w: 6.4, d: 4.8, h: 3.6, seed: 716 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ dado: 0 })];
  let stones = "";
  for (let i = 0; i < 90; i++) { const [x, z] = [-3.1 + ((i * 53) % 62) / 10, 0.3 + ((i * 37) % 44) / 10]; const [px, py] = s.P([x, 0, z]); const k = s.size(z) * 0.07; stones += `M${t(px - k)} ${t(py)}q${t(k)} ${t(-k * 0.8)} ${t(2 * k)} 0`; }
  svg.push(draw("path", { class: "pal-s-faint", d: stones }));
  // The big doors, standing open on the drive.
  svg.push(s.face(s.pane("right", 0.25, 3.6, 0, 3.15, -0.03), "leaf", 2), s.lines([0.8, 1.35, 1.9, 2.45, 3.0].map((z) => s.stroke(s.on("right", z, 0.02, -0.04), s.on("right", z, 3.1, -0.04))), "fine"));
  svg.push(...s.windows(state, { "window-0": ["right", 1.2, 1.3, 1.5, 2.6] }), ...s.doors(state, { "door-0": ["left", 2.2], "door-1": ["back", 0.95], "door-2": ["back", 4.35] }));
  svg.push(s.part("board", s.notice("back", 2.35, 1.6, 1.7, 2.75, 5)));

  const [hx, hy] = s.P(s.on("left", 4.1, 2.45, -0.06));
  svg.push(s.part("harness", draw("path", { class: "pal-s-belt", d: `M${t(hx)} ${t(hy)}q-12 26 -2 46q12 6 12 -12q0 -22 -10 -34m2 8q9 14 5 40` })));
  svg.push(s.lamp(0, 3.4, 0.6, true));

  // The car: the bed of the cart, with a seat, a bonnet and a wheel to steer by.
  const wheel = (x, z, r = 0.42) => { const [cx, cy] = s.P([x, r, z]); const R = s.size(z) * r; return [draw("circle", { class: "pal-s-coal", cx: t(cx), cy: t(cy), r: t(R) }), draw("circle", { class: "pal-s-sand", cx: t(cx), cy: t(cy), r: t(R * 0.72) }), draw("path", { class: "pal-s-line", d: Array.from({ length: 8 }, (_, i) => `M${t(cx)} ${t(cy)}L${t(cx + Math.cos((i / 4) * Math.PI) * R * 0.72)} ${t(cy + Math.sin((i / 4) * Math.PI) * R * 0.72)}`).join("") }), draw("circle", { class: "pal-s-brass", cx: t(cx), cy: t(cy), r: t(R * 0.16) })]; };
  const car = s.part("car", [s.box(-1.7, 1.75, 0.55, 0.78, 1.7, 2.8, "wood"), s.box(0.35, 1.5, 0.78, 1.12, 1.8, 2.7, "book-red"), s.box(0.95, 1.5, 1.12, 1.75, 1.8, 2.7, "book-red"), s.box(-1.65, -0.55, 0.78, 1.42, 1.85, 2.65, "iron")]);
  car.append(s.lines([0, 1, 2, 3].map((i) => s.stroke([-1.5 + i * 0.27, 0.92, 1.84], [-1.5 + i * 0.27, 1.3, 1.84])), "bold"));
  const [ax, ay] = s.P([-0.05, 1.55, 2.1]);
  car.append(s.lines(s.stroke([-0.45, 1.1, 2.1], [-0.05, 1.55, 2.1]), "bold"), draw("ellipse", { class: "pal-s-bold", cx: t(ax), cy: t(ay), rx: 6, ry: 17, transform: `rotate(28 ${t(ax)} ${t(ay)})` }));
  // A lamp on each side, and the end of a shaft that was sawn off.
  const [lx, ly] = s.P([-1.75, 1.18, 1.8]);
  car.append(draw("circle", { class: "pal-s-brass pal-s-edge", cx: t(lx), cy: t(ly), r: 11 }), draw("circle", { class: "pal-s-paper", cx: t(lx - 1), cy: t(ly), r: 7 }), s.box(-1.98, -1.7, 0.6, 0.72, 1.95, 2.05, "wood"), ...wheel(-1.05, 1.62), ...wheel(1.1, 1.62));
  svg.push(car);
  // A spare, against the wall on the left.
  svg.push(s.part("wheel", wheel(-2.75, 1.5, 0.4)));
  return svg;
}
