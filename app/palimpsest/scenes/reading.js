// The Reading Room: the other half of the Hearth Hall and a bit more, three
// squares long. Shelves ahead, the windows and the old chimney on your left, and
// the door near you on your right.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function reading(state) {
  const s = sketch({ w: 4.2, d: 8, h: 3.7, seed: 273 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ boards: 8, dado: 0 })];
  svg.push(...s.windows(state, { "window-0": ["left", 3.95, 1.0, 1.2, 2.9], "window-1": ["left", 6.2, 1.2, 1.2, 2.9] }), ...s.doors(state, { "door-0": ["right", 5.4] }));

  // Shelves on the far wall and down the right, and all but nothing on them.
  const [y0, rows] = [0.2, 6];
  const bay = (wall, a, b, n) => {
    const out = [s.face(s.pane(wall, a, b, 0, 3.25, -0.06), "wood", 1)];
    for (let i = 0; i < rows; i++) for (let k = 0; k < n; k++) { const w = (b - a) / n; out.push(s.face(s.pane(wall, a + k * w + 0.05, a + (k + 1) * w - 0.05, y0 + i * 0.5, y0 + 0.42 + i * 0.5, -0.07), "wood-side", 0, "fine")); }
    return out;
  };
  const shelves = s.part("shelves", bay("back", 0.25, 3.95, 3));
  svg.push(...bay("right", 0.5, 4.7, 4));
  for (const [a, w, h, cls] of [[1.62, 0.13, 0.36, "book-red"], [1.77, 0.11, 0.33, "book"], [2.05, 0.15, 0.38, "white"]]) shelves.append(s.face(s.pane("back", a, a + w, 1.72, 1.72 + h, -0.12), cls));
  svg.push(shelves);

  // The chimney breast, and new bricks where the fire was.
  const [x, z0, z1] = [-1.62, 1.5, 3.5];
  svg.push(s.face([[x, 0, z0], [x, 0, z1], [x, 3.7, z1], [x, 3.7, z0]], "stone", 2));
  const at = (y, z) => [x + 0.02, y, z];
  const [a, b, top] = [z0 + 0.35, z1 - 0.35, 1.75];
  const hearth = s.part("hearth", s.fill([at(0, a), at(0, b), at(top, b), at(top, a)], "brick"));
  let bricks = s.outline([at(0, a), at(0, b), at(top, b), at(top, a)], 2);
  for (let i = 1; i < 10; i++) bricks += s.stroke(at(i * 0.175, a), at(i * 0.175, b));
  for (let i = 0; i < 10; i++) for (const k of i % 2 ? [0.2, 0.6] : [0.4, 0.8]) bricks += s.stroke(at(i * 0.175, a + (b - a) * k), at((i + 1) * 0.175, a + (b - a) * k));
  hearth.append(s.lines(bricks, "fine"), s.box(-1.75, -1.42, 1.86, 2.0, z0 - 0.1, z1 + 0.1, "wood"));
  if (state.warm) for (const z of [2.1, 2.5, 2.9]) { const [hx, hy] = s.P([x + 0.1, 1.5, z]); hearth.append(draw("path", { class: "pal-s-heat", d: `M${t(hx)} ${t(hy)}q3 -4 0 -8t0 -8` })); }
  svg.push(hearth);

  // The ladder, on its rail.
  const rung = (k) => [[0.92 + k * 0.25, 0.1 + k * 3, 6.7 + k * 1.0], [1.52 + k * 0.25, 0.1 + k * 3, 6.7 + k * 1.0]];
  svg.push(s.part("ladder", [s.lines([s.stroke(rung(0)[0], rung(1)[0]), s.stroke(rung(0)[1], rung(1)[1])], "bold"), s.lines([0.12, 0.26, 0.4, 0.54, 0.68, 0.82].map((k) => s.stroke(...rung(k))))]));
  svg.push(s.lamp(0.3, 4.6, 0.7, true));

  // An armchair, turned to the window.
  svg.push(s.part("chair", [s.box(0.35, 1.45, 0.1, 0.55, 2.3, 3.2, "book"), s.box(0.35, 1.45, 0.55, 1.4, 3.0, 3.25, "book"), s.box(0.22, 0.42, 0.1, 0.8, 2.25, 3.2, "book"), s.box(1.38, 1.58, 0.1, 0.8, 2.25, 3.2, "book"), s.writing(0.24, 0.4, 2.35, 2.9, 0.81, 2)]));
  return svg;
}
