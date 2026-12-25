// XXVI, the Waiting Room: chairs, a clock, and nobody. A door on your left and
// two ahead. The windows are behind you, and seen in the glass of the clock.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function waiting(state) {
  const s = sketch({ w: 6.4, d: 4.6, h: 3.5, seed: 197 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ boards: 12 })];
  svg.push(...s.doors(state, { "door-0": ["left", 2.3], "door-1": ["back", 0.75], "door-2": ["back", 4.6] }));

  // The clock, on the wall between the doors.
  const [cx, cy] = s.P(s.on("back", 3.2, 2.45, -0.1));
  const hand = (a, r) => `M${t(cx)} ${t(cy)}L${t(cx + Math.sin((a * Math.PI) / 180) * r)} ${t(cy - Math.cos((a * Math.PI) / 180) * r)}`;
  svg.push(s.part("clock", [draw("path", { class: "pal-s-wood pal-s-edge", d: `M${t(cx - 22)} ${t(cy - 20)}q22 -14 44 0v44l-10 22h-24l-10 -22z` }), draw("circle", { class: "pal-s-china", cx: t(cx), cy: t(cy), r: 16 }), draw("path", { class: "pal-s-bold", d: hand(235, 9) + hand(300, 13) }), draw("path", { class: "pal-s-line", d: `M${t(cx)} ${t(cy + 22)}v14` }), draw("circle", { class: "pal-s-brass pal-s-edge", cx: t(cx), cy: t(cy + 38), r: 4 })]));

  // Hard chairs along the walls.
  const chair = (x, z, cls = "wood", low = 0) => draw("g", {}, [
    s.box(x, x + 0.5, 0.46 - low, 0.52 - low, z, z + 0.48, cls), ...[[x + 0.02, z + 0.4], [x + 0.42, z + 0.4], [x + 0.02, z], [x + 0.42, z]].map(([a, b]) => s.box(a, a + 0.06, 0, 0.46 - low, b, b + 0.06, cls)),
    s.box(x, x + 0.5, 0.86 - low, 1.12 - low, z + 0.42, z + 0.48, cls), s.lines([0.06, 0.25, 0.44].map((k) => s.stroke([x + k, 0.52 - low, z + 0.45], [x + k, 0.86 - low, z + 0.45]))),
  ]);
  svg.push(s.part("chairs", [chair(-0.95, 4.0), chair(-0.25, 4.0), chair(0.45, 4.0), chair(2.55, 3.1), chair(2.55, 2.2), chair(2.5, 1.3, "wood", 0.14)]));

  // A window's light on the floor, from behind.
  svg.push(s.part("window", [-1.75, 0.5].map((x) => s.face([[x, 0.01, 0.1], [x + 1.15, 0.01, 0.1], [x + 1.4, 0.01, 1.05], [x + 0.25, 0.01, 1.05]], "sky", 0, "fine")), s.lines([-1.75, 0.5].flatMap((x) => [s.stroke([x + 0.57, 0.012, 0.1], [x + 0.82, 0.012, 1.05]), s.stroke([x + 0.12, 0.012, 0.55], [x + 1.27, 0.012, 0.55])]), "fine")));

  // The post book, on a stand by the left-hand door.
  const [z0, y] = [1.35, 0.98];
  svg.push(s.table(-2.55, -1.45, z0, z0 + 0.7, y));
  svg.push(s.part("book", [s.box(-2.42, -1.58, y, y + 0.07, z0 + 0.08, z0 + 0.6, "book-red"), s.flat(-2.38, -2.02, z0 + 0.1, z0 + 0.58, y + 0.08), s.flat(-1.98, -1.62, z0 + 0.1, z0 + 0.58, y + 0.08), s.writing(-2.34, -2.06, z0 + 0.13, z0 + 0.55, y + 0.09, 5), s.writing(-1.94, -1.66, z0 + 0.13, z0 + 0.55, y + 0.09, 6)]));
  svg.push(s.lamp(0.1, 2.4, 0.5, true));
  return svg;
}
