// XXIX, the Telephone Room: hardly a room. A door ahead, and one behind you.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function telephone(state) {
  const s = sketch({ w: 3.4, d: 3.6, h: 3.3, seed: 223 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ boards: 7 })];
  svg.push(...s.doors(state, { "door-1": ["back", 1.85] }));

  // The telephone, on the wall: two bells, a mouth and an ear.
  const set = s.part("telephone", [s.face(s.pane("back", 0.35, 1.15, 1.2, 2.45, -0.12), "wood", 1), s.face(s.pane("back", 0.42, 1.08, 1.28, 1.42, -0.2), "wood-top")]);
  const [x, y] = s.P(s.on("back", 0.75, 1.95, -0.14));
  set.append(
    draw("circle", { class: "pal-s-brass pal-s-edge", cx: t(x - 10), cy: t(y - 15), r: 8 }), draw("circle", { class: "pal-s-brass pal-s-edge", cx: t(x + 10), cy: t(y - 15), r: 8 }), draw("path", { class: "pal-s-line", d: `M${t(x)} ${t(y - 24)}v14` }),
    draw("path", { class: "pal-s-iron pal-s-edge", d: `M${t(x - 4)} ${t(y + 4)}h8l5 13h-18z` }), draw("ellipse", { class: "pal-s-coal", cx: t(x), cy: t(y + 17), rx: 9, ry: 3.4 }),
    draw("path", { class: "pal-s-line", d: `M${t(x - 20)} ${t(y - 2)}h-9M${t(x + 20)} ${t(y + 4)}h9v10h5` }),
    draw("path", { class: "pal-s-iron pal-s-edge", d: `M${t(x - 32)} ${t(y - 5)}h8l3 22h-14z` }), draw("path", { class: "pal-s-line", d: `M${t(x - 28)} ${t(y - 5)}q-12 40 8 42t18 -8` }),
  );
  svg.push(set);
  svg.push(s.part("directory", s.notice("left", 1.55, 0.95, 1.3, 2.35, 6)));
  svg.push(s.lamp(0.25, 1.9, 0.5, true));

  // A shelf for the pad, and a stool that is too low.
  svg.push(s.box(0.75, 1.68, 0.92, 1.0, 1.5, 2.2, "wood"), s.box(1.55, 1.62, 0, 0.92, 1.56, 1.62), s.box(0.82, 0.89, 0, 0.92, 1.56, 1.62));
  const square = (k) => s.outline([[1.02 + k, 1.02, 1.62 + k], [1.36 - k, 1.02, 1.62 + k], [1.36 - k, 1.02, 2.02 - k], [1.02 + k, 1.02, 2.02 - k]]);
  svg.push(s.part("pad", [s.flat(0.94, 1.44, 1.56, 2.08, 1.01), s.lines([square(0), square(0.05), square(0.1), square(0.145)], "fine")]));
  svg.push(s.part("stool", [s.box(-0.95, -0.45, 0.34, 0.42, 1.55, 1.98), ...[[-0.93, 1.9], [-0.53, 1.9], [-0.93, 1.57], [-0.53, 1.57]].map(([a, z]) => s.box(a, a + 0.06, 0, 0.34, z, z + 0.06))]));
  return svg;
}
