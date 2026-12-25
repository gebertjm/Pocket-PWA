// XII: a study with one tall window, a drawing table under it, and supper going
// cold on a stool. The door is behind you.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function twelfth({ windows, powered, puzzles }) {
  const s = sketch({ w: 6.4, d: 4.8, h: 3.6, seed: 131 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ boards: 15 })];
  svg.push(draw("g", { "data-part": "window-0" }, s.window("back", 1.15, 1.5, 1.15, 3.0, windows["window-0"])));
  // Dusk, from this side: the tripod, a long way off in the snow.
  if (windows["window-0"] === "day") {
    const [x, y] = s.P(s.on("back", 1.42, 1.5));
    svg.push(draw("g", { "data-part": "view" }, [
      draw("rect", { class: "pal-s-hit", fill: "none", x: t(x - 14), y: t(y - 44), width: 74, height: 62 }),
      draw("path", { class: "pal-s-line", d: `M${t(x - 5)} ${t(y + 9)}l5 -14 5 14M${t(x)} ${t(y - 5)}v14M${t(x - 4)} ${t(y - 11)}h8v6h-8z` }),
    ]));
  }

  // Two trays of sand on a shelf: a line drawn in one has come up in both.
  const sand = draw("g", { "data-part": "sand" }, s.face([s.on("back", 3.5, 1.35), s.on("back", 6.1, 1.35), s.on("back", 6.1, 1.35, -0.5), s.on("back", 3.5, 1.35, -0.5)], "wood-top", 1));
  for (const from of [3.62, 4.88]) {
    const at = (a, y, out = -0.45) => s.on("back", from + a, y, out);
    sand.append(
      s.face([at(0, 1.36), at(1.08, 1.36), at(1.08, 1.6), at(0, 1.6)], "wood"),
      s.face([at(0, 1.6), at(1.08, 1.6), at(1.08, 1.6, -0.04), at(0, 1.6, -0.04)], "paper", 0, "fine"),
      s.lines([s.stroke(at(0.28, 1.6, -0.4), at(0.72, 1.6, -0.08))], "bold"),
    );
  }
  svg.push(sand);
  svg.push(draw("g", { "data-part": "lamp" }, s.pendant(0.1, 2.3, 0.7, powered)));

  // Supper, on a stool by the right-hand wall.
  const stool = 0.62;
  svg.push(s.table(1.75, 2.75, 2.7, 3.5, stool));
  const [px, py] = s.P([2.25, stool, 3.1]);
  svg.push(draw("g", { "data-part": "supper" }, [
    s.flat(1.82, 2.68, 2.78, 3.42, stool + 0.02, "leaf"),
    draw("path", { class: "pal-s-shade", d: `M${t(px - 20)} ${t(py)}q0 -22 20 -22t20 22q-20 6 -40 0z` }),
    draw("path", { class: "pal-s-line", d: `M${t(px - 3)} ${t(py - 22)}q3 -7 6 0` }),
    draw("path", { class: "pal-s-faint", d: `M${t(px - 12)} ${t(py - 27)}q4 -4 0 -9m24 8q4 -4 0 -9` }),
  ]));

  // The drawing table, with an old sheet spread over it.
  const top = 0.92;
  svg.push(s.table(-2.45, 1.05, 1.15, 2.85, top));
  const sheet = draw("g", { "data-part": "table" }, s.flat(-1.75, 0.55, 1.25, 2.7, top + 0.01, "paper", 0.03));
  // Its ruling, and where rooms have gone from it: only their creases are left.
  const [x0, x1, z0, z1] = [-1.55, 0.35, 1.38, 2.58];
  const lines = [];
  for (let i = 0; i <= 5; i++) lines.push(s.stroke([x0 + ((x1 - x0) * i) / 5, top + 0.015, z0], [x0 + ((x1 - x0) * i) / 5, top + 0.015, z1]));
  for (let i = 0; i <= 6; i++) lines.push(s.stroke([x0, top + 0.015, z0 + ((z1 - z0) * i) / 6], [x1, top + 0.015, z0 + ((z1 - z0) * i) / 6]));
  sheet.append(s.lines(lines, "faint"));
  if (puzzles.study === "D4 0") {
    const at = (c, r) => [x0 + ((x1 - x0) * c) / 5, top + 0.02, z0 + ((z1 - z0) * r) / 6];
    sheet.append(s.lines(s.outline([at(3, 3), at(4, 3), at(4, 5), at(3, 5)]), "bold"));
  } else sheet.append(s.face([[0.02, top + 0.03, 1.5], [0.42, top + 0.03, 1.55], [0.38, top + 0.03, 2.05], [-0.02, top + 0.03, 2.0]], "paper", 1));
  svg.push(sheet);
  svg.push(draw("g", { "data-part": "note" }, [s.flat(-2.35, -1.9, 1.75, 2.45, top + 0.02, "paper", 0.04), s.writing(-2.28, -1.98, 1.85, 2.4, top + 0.025, 6)]));

  // Violet ink, and a ruling pen left across the bottle.
  const [bx, by] = s.P([0.8, top, 1.6]);
  svg.push(draw("g", { "data-part": "pen" }, [
    draw("path", { class: "pal-s-purple", d: `M${t(bx - 9)} ${t(by)}v-12q0 -4 5 -5v-5h8v5q5 1 5 5v12z` }),
    draw("path", { class: "pal-s-brassline", d: `M${t(bx - 17)} ${t(by - 16)}L${t(bx + 20)} ${t(by - 29)}` }),
  ]));
  return svg;
}
