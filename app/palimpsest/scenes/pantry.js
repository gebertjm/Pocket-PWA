// XXXVII, the Pantry: stone shelves, hams, and a cold safe at the far end of the
// right-hand wall. The door is behind you, and there is no window.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function pantry(state) {
  const s = sketch({ w: 4.2, d: 6.2, h: 3.5, seed: 116 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ tiles: 7, dado: 0 }), s.bricks("left", 1.5, 5.8, 0.3, 3.0, 24)];

  // Shelves across the end, with jars and loaves.
  for (const y of [0.75, 1.5, 2.25]) {
    svg.push(s.box(-2.0, 0.75, y - 0.1, y, 5.6, 6.2, "stone"));
    for (let i = 0; i < 6; i++) {
      const [x, b] = s.P([-1.75 + i * 0.43, y, 5.75]);
      svg.push((i + y * 4) % 3 < 1 ? draw("path", { class: "pal-s-honey pal-s-edge", d: `M${t(x - 9)} ${t(b)}q-2 -11 9 -11t9 11z` }) : draw("path", { class: "pal-s-china pal-s-edge", d: `M${t(x - 6)} ${t(b)}v-14q0 -3 3 -3h6q3 0 3 3v14z` }));
    }
  }
  // Three hams on a rail.
  const hams = s.part("hams", s.lines(s.stroke([-1.4, 3.05, 3.5], [1.2, 3.05, 3.3]), "bold"));
  [-0.95, -0.25, 0.45].forEach((x, i) => {
    const [cx, cy] = s.P([x, 3.05, 3.5]);
    hams.append(draw("path", { class: "pal-s-copper pal-s-edge", d: `M${t(cx)} ${t(cy)}v10q-5 4 -5 12q-12 14 -7 28q9 12 23 1q6 -16 -5 -29q0 -9 -6 -12` }));
    if (i === 1) hams.append(draw("path", { class: "pal-s-white pal-s-edge", d: `M${t(cx - 14)} ${t(cy + 38)}l27 3l-2 12q-11 9 -23 -2z` }));
  });
  svg.push(hams, s.lamp(-0.1, 2.0, 0.4, true));

  // The safe, in the outside wall: at the far end of it.
  const safe = s.part("safe", [s.face(s.pane("right", 0.5, 2.5, 0.85, 2.35, -0.05), "stone", 2), s.fill(s.pane("right", 0.68, 2.32, 1.0, 2.2, -0.06), "coal")]);
  if (state.puzzles.stow === "stowed") safe.append(s.face(s.pane("right", 0.95, 2.05, 1.02, 1.2, -0.07), "paper"));
  safe.append(s.face([s.on("right", 2.32, 1.0, -0.06), s.on("right", 2.32, 2.2, -0.06), s.on("right", 2.75, 2.2, -0.9), s.on("right", 2.75, 1.0, -0.9)], "iron", 1));
  svg.push(safe);

  // A crock of flour, and the list, by where you came in.
  const [x, y] = s.P([-1.1, 0, 2.2]);
  const k = s.size(2.2);
  svg.push(s.part("crock", [draw("path", { class: "pal-s-china pal-s-edge", d: `M${t(x - k * 0.34)} ${t(y)}q-9 ${t(-k * 0.34)} 0 ${t(-k * 0.68)}h${t(k * 0.68)}q9 ${t(k * 0.34)} 0 ${t(k * 0.68)}q${t(-k * 0.34)} 9 ${t(-k * 0.68)} 0z` }), draw("ellipse", { class: "pal-s-white pal-s-edge", cx: t(x), cy: t(y - k * 0.68), rx: t(k * 0.34), ry: t(k * 0.1) }), draw("path", { class: "pal-s-fine", d: `M${t(x - 6)} ${t(y - k * 0.66)}v-4l6 -4l6 4v4z` })]));
  svg.push(s.part("list", s.notice("left", 1.7, 0.95, 1.35, 2.35, 6)));
  return svg;
}
