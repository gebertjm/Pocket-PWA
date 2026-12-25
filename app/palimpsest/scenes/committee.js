// The Committee Room: half of the Hearth Hall, with a wall down where its middle
// was. A door ahead, one on your right, and one behind you.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function committee(state) {
  const s = sketch({ w: 4.2, d: 6.4, h: 3.9, seed: 609 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ boards: 8, dado: 0 })];

  // The new wall on the left is panelled as high as a shoulder, and no higher.
  const panel = s.part("panel", s.face(s.pane("left", 0, 6.4, 0, 1.45, -0.03), "wood", 1));
  for (let i = 0; i < 8; i++) panel.append(s.lines(s.outline(s.pane("left", 0.12 + i * 0.8, 0.76 + i * 0.8, 0.2, 1.3, -0.04)), "fine"));
  panel.append(...[0, 1, 2].map((i) => s.face([[-2.05 + i * 0.12, 0, 6.2 - i * 0.18], [-1.62 + i * 0.12, 0, 6.2 - i * 0.18], [-1.72 + i * 0.12, 2.5 - i * 0.2, 6.35], [-2.12 + i * 0.12, 2.5 - i * 0.2, 6.35]], "wood")));
  svg.push(panel);
  svg.push(...s.doors(state, { "door-1": ["right", 3.7], "door-2": ["back", 1.7] }));

  // What is on this side of the settle.
  const settle = s.part("settle", [s.box(-2.1, -1.0, 0, 0.5, 3.0, 3.55, "wood"), s.box(-2.1, -1.0, 0.5, 1.25, 3.42, 3.55, "wood")]);
  settle.append(s.lines([s.outline([[-1.95, 0.62, 3.41], [-1.56, 0.62, 3.41], [-1.56, 1.14, 3.41], [-1.95, 1.14, 3.41]]), s.outline([[-1.48, 0.62, 3.41], [-1.08, 0.62, 3.41], [-1.08, 1.14, 3.41], [-1.48, 1.14, 3.41]])], "fine"));
  // Plaster, broken where it goes in.
  const [px, py] = s.P([-2.08, 1.3, 3.0]);
  settle.append(draw("path", { class: "pal-s-white pal-s-edge", d: `M${t(px - 6)} ${t(py + 60)}l8 -14 -5 -15 9 -12 -4 -14 7 -9 -13 2z` }));
  svg.push(settle);

  // The push for the bell, by the door on the right.
  const [bx, by] = s.P(s.on("right", 3.15, 1.35, -0.05));
  svg.push(s.part("hatch", [draw("rect", { class: "pal-s-brass pal-s-edge", x: t(bx - 8), y: t(by - 13), width: 16, height: 26, rx: 4 }), draw("circle", { class: "pal-s-paper pal-s-edge", cx: t(bx), cy: t(by), r: 4.5 })]));
  svg.push(s.lamp(0.25, 3.4, 0.9, true));

  // The table, with a card at each place. The eighth place has none.
  const table = s.part("table", s.table(-0.62, 1.12, 0.9, 4.1, 0.86));
  for (let i = 0; i < 4; i++) {
    const z = 1.05 + i * 0.78;
    table.append(s.flat(-0.5, -0.2, z, z + 0.2, 0.87));
    if (i) table.append(s.flat(0.72, 1.02, z, z + 0.2, 0.87));
  }
  svg.push(table);
  return svg;
}
