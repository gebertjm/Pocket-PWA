// XXX, the Boardroom: a long table, laid for six. The door is behind you; there
// are two windows ahead and one on your left, and oak on your right.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function boardroom(state) {
  const { there, puzzles } = state;
  const s = sketch({ w: 7, d: 6.6, h: 3.9, seed: 227 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ boards: 14 })];
  const glass = s.windows(state, { "window-0": ["left", 4.5, 1.4, 1.1, 3.1], "window-1": ["back", 1.05, 1.5, 1.1, 3.1], "window-2": ["back", 4.45, 1.5, 1.1, 3.1] }, 0);
  svg.push(s.part("windows", s.lines([0.92, 4.32].map((x) => s.outline(s.pane("back", x, x + 1.76, 0.86, 3.3, -0.02))), "fine")), ...glass);

  // Five portraits, down the left wall.
  const portrait = (wall, x, y, wide = 0.42) => [s.face(s.pane(wall, x, x + wide, y, y + 0.58, -0.04), "brass", 1), s.fill(s.pane(wall, x + 0.05, x + wide - 0.05, y + 0.06, y + 0.52, -0.05), "shade"), s.fill(s.pane(wall, x + wide * 0.34, x + wide * 0.66, y + 0.3, y + 0.46, -0.055), "sand"), s.fill(s.pane(wall, x + wide * 0.2, x + wide * 0.8, y + 0.06, y + 0.26, -0.055), "coal")];
  svg.push(s.part("portraits", ...[[2.05, 2.3], [2.75, 2.3], [3.45, 2.3], [2.4, 1.45], [3.1, 1.45]].map(([x, y]) => portrait("left", x, y, 0.5))));

  // Oak panelling, and one panel that isn't quite like the others.
  const oak = s.part("panel", s.face(s.pane("right", 0.35, 4.6, 0.2, 2.95, -0.03), "wood-side", 1));
  oak.append(s.lines([0, 1, 2, 3].flatMap((i) => [0.32, 1.65].map((y) => s.outline(s.pane("right", 0.47 + i * 1.03, 1.38 + i * 1.03, y, y + 1.17, -0.04))))));
  if (there.has("panel") && state.hollow) oak.append(s.fill(s.pane("right", 1.5, 2.41, 1.65, 2.82, -0.05), "coal"), s.face([s.on("right", 1.5, 1.65, -0.05), s.on("right", 1.5, 2.82, -0.05), s.on("right", 1.3, 2.82, -0.7), s.on("right", 1.3, 1.65, -0.7)], "wood"), s.face(s.pane("right", 1.68, 2.2, 1.66, 2.0, -0.06), "book-red"));
  svg.push(oak);

  const [z0, z1, y] = [1.75, 4.9, 0.82];
  const chair = (x, z) => draw("g", {}, [s.box(x, x + 0.52, 0.42, 0.5, z, z + 0.46), s.box(x + (x < 0 ? 0 : 0.44), x + (x < 0 ? 0.08 : 0.52), 0.5, 1.12, z, z + 0.46), s.box(x + 0.02, x + 0.08, 0, 0.42, z, z + 0.06), s.box(x + 0.42, x + 0.48, 0, 0.42, z, z + 0.06)]);
  svg.push(...[4.0, 2.9].flatMap((z) => [chair(-2.1, z), chair(1.6, z)]), s.box(-0.3, 0.3, 0.42, 1.2, 5.1, 5.2));
  const table = s.part("table", [s.table(-1.25, 1.25, z0, z1, y), s.fill([[-1.15, y + 0.01, z0 + 0.05], [1.15, y + 0.01, z0 + 0.05], [1.15, y + 0.01, z1 - 0.05], [-1.15, y + 0.01, z1 - 0.05]], "china")]);
  // Six places. In the nearest one the fork is on the right.
  const place = (x, z, dx, dz, used) => {
    const ring = (r, up) => Array.from({ length: 18 }, (_, i) => [x + Math.cos((i / 9) * Math.PI) * r, y + up, z + Math.sin((i / 9) * Math.PI) * r]);
    table.append(s.face(ring(0.23, 0.02), "wall", 0, "fine"));
    if (used) table.append(s.fill(ring(0.15, 0.025), "honey"));
    const off = 0.32;
    table.append(s.lines([s.stroke([x + dx * off - dz * 0.13, y + 0.02, z + dz * off - dx * 0.13], [x + dx * off + dz * 0.13, y + 0.02, z + dz * off + dx * 0.13]), s.stroke([x - dx * off - dz * 0.13, y + 0.02, z - dz * off - dx * 0.13], [x - dx * off + dz * 0.13, y + 0.02, z - dz * off + dx * 0.13])]));
  };
  for (const z of [4.1, 3.0]) { place(-0.82, z, 0, 1, true); place(0.82, z, 0, 1, true); }
  place(0, 4.55, 1, 0, true);
  place(0, 2.12, 1, 0, false);
  const fork = s.P([0.36, y + 0.03, 2.27]);
  table.append(draw("path", { class: "pal-s-line", d: `M${t(fork[0] - 4)} ${t(fork[1] - 5)}v6h8v-6m-4 0v6` }));
  svg.push(table);
  svg.push(s.lamp(0, 3.2, 1.0, true));
  const out = puzzles.supper === "boardroom wray wray" ? 0.35 : 0;
  svg.push(s.box(-0.3 + out, 0.3 + out, 0.42, 0.5, 1.15, 1.6), s.box(-0.28 + out, -0.2 + out, 0, 0.42, 1.17, 1.25), s.box(0.2 + out, 0.28 + out, 0, 0.42, 1.17, 1.25), s.box(-0.3 + out, 0.3 + out, 0.5, 1.0, 1.1, 1.16));

  // A stand with nothing on it.
  const [px, py] = s.P([-2.3, 0.92, 1.7]);
  svg.push(s.part("seal", [s.box(-2.6, -2.0, 0, 0.92, 1.5, 2.0, "stone"), draw("ellipse", { class: "pal-s-fine", cx: t(px), cy: t(py), rx: 14, ry: 4 })]));
  return svg;
}
