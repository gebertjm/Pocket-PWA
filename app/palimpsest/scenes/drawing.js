// IX, the Drawing Office: a long table under the windows' light. The windows
// are behind you; a door ahead on the right, and one on your left.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function drawing({ doors, powered, pockets, spill }) {
  const s = sketch({ w: 6.6, d: 4.6, h: 3.5, seed: 113 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ boards: 14 })];
  for (const [name, wall, from] of [["door-1", "back", 4.75], ["door-0", "left", 2.75]]) {
    if (spill === name) svg.push(s.spill(wall, from));
    svg.push(draw("g", { "data-part": name }, s.door(wall, from, doors[name])));
  }

  svg.push(draw("g", { "data-part": "rules" }, s.notice("back", 1.0, 0.85, 1.35, 2.45, 6)));

  // The plan chest: shallow drawers, in two columns, and one gap.
  const front = (a, b, c, e, z) => [[a, c, z], [b, c, z], [b, e, z], [a, e, z]];
  const chest = draw("g", { "data-part": "chest" }, s.box(-0.95, 1.15, 0, 1.36, 3.7, 4.6, "wood"));
  for (let i = 0; i < 14; i++) {
    const [x, y] = [-0.88 + (i % 2) * 1.01, 1.13 - Math.floor(i / 2) * 0.18];
    if (i === 13) continue;
    chest.append(s.lines(s.outline(front(x, x + 0.95, y, y + 0.15, 3.7)), "fine"));
    const [hx, hy] = s.P([x + 0.47, y + 0.075, 3.7]);
    chest.append(draw("circle", { class: "pal-s-knob", cx: t(hx), cy: t(hy), r: 1.6 }));
  }
  svg.push(chest);
  // Rolled drawings on top of it.
  for (const [x, z] of [[-0.6, 3.95], [-0.45, 4.2]]) svg.push(s.box(x, x + 1.25, 1.36, 1.47, z, z + 0.12, "paper"));
  svg.push(draw("g", { "data-part": "lamp" }, s.pendant(0.2, 2.2, 0.62, powered)));

  // The table: wide, with a sheet on it that has nothing drawn on it yet.
  const top = 0.94;
  svg.push(s.table(-2.35, 2.35, 1.0, 2.6, top));
  const lie = (x0, x1, z0, z1, cls, skew = 0, up = 0.01) => s.flat(x0, x1, z0, z1, top + up, cls, skew);
  svg.push(lie(-0.95, 1.05, 1.15, 2.45, "paper", 0.03));
  svg.push(draw("g", { "data-part": "square" }, [s.face([[-0.35, top + 0.02, 1.35], [0.7, top + 0.02, 1.45], [0.62, top + 0.02, 2.25]], "wood-top"), s.face([[0.16, top + 0.03, 1.56], [0.55, top + 0.03, 1.6], [0.52, top + 0.03, 1.9]], "paper", 0, "fine")]));

  // The register, open.
  const register = draw("g", { "data-part": "register" }, [s.box(-2.1, -1.08, top, top + 0.06, 1.3, 2.2, "book-red"), s.flat(-2.05, -1.6, 1.33, 2.17, top + 0.09, "paper"), s.flat(-1.58, -1.13, 1.33, 2.17, top + 0.09, "paper"), s.writing(-2.0, -1.65, 1.4, 2.1, top + 0.095, 6), s.writing(-1.53, -1.18, 1.4, 2.1, top + 0.095, 5)]);
  svg.push(register);

  // Tracing linen, and a brass house holding it down.
  svg.push(lie(1.3, 2.15, 1.3, 2.3, "paper", 0.04), lie(1.34, 2.19, 1.34, 2.34, "paper", 0.02, 0.03));
  if (!pockets.includes("paperweight")) {
    const [x, y] = s.P([1.74, top + 0.04, 1.75]);
    svg.push(draw("g", { "data-part": "paperweight" }, [
      draw("path", { class: "pal-s-brass pal-s-edge", d: `M${t(x - 14)} ${t(y)}v-15l14 -11 14 11v15z` }),
      draw("path", { class: "pal-s-line", d: `M${t(x - 17)} ${t(y - 13)}l17 -13.5 17 13.5M${t(x - 4)} ${t(y)}v-9h8v9` }),
    ]));
  }
  return svg;
}
