// XXV, the Old Kitchen: a range, a table, and five bells in a row. A door ahead
// on the right, and one on your right. The windows are behind you.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function kitchen(state) {
  const { puzzles, pockets } = state;
  const s = sketch({ w: 6.4, d: 4.8, h: 3.6, seed: 193 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ tiles: 10, dado: 0 }), s.bricks("back", 0.2, 3.9, 0.2, 2.3, 26)];
  svg.push(...s.doors(state, { "door-0": ["back", 4.55], "door-1": ["right", 1.7] }));

  // The bells, on springs along a board.
  const bells = s.part("bells", s.face(s.pane("back", 0.35, 4.0, 2.62, 2.8, -0.04), "wood", 1));
  for (let i = 0; i < 5; i++) {
    const [x, y] = s.P(s.on("back", 0.7 + i * 0.74, 2.62, -0.08));
    bells.append(draw("path", { class: "pal-s-line", d: `M${t(x)} ${t(y - 4)}q9 -9 9 0t-6 5` }), draw("path", { class: "pal-s-brass pal-s-edge", d: `M${t(x - 7)} ${t(y + 15)}q3 -3 3 -8q0 -6 6 -6t6 6q0 5 3 8z` }), s.face(s.pane("back", 0.48 + i * 0.74, 0.94 + i * 0.74, 2.84, 2.98, -0.04), "paper", 0, "fine"));
  }
  svg.push(bells);

  // The range, in its chimney breast.
  svg.push(s.box(-3.1, -0.75, 0, 2.2, 4.0, 4.8, "stone"), s.box(-2.8, -1.05, 0, 1.02, 3.75, 4.3, "iron"));
  const [fx, fy] = s.P([-1.9, 0.42, 3.74]);
  svg.push(s.fill([[-2.3, 0.2, 3.74], [-1.5, 0.2, 3.74], [-1.5, 0.62, 3.74], [-2.3, 0.62, 3.74]], "coal"), draw("path", { class: "pal-s-flame", d: `M${t(fx - 14)} ${t(fy + 9)}q0 -12 6 -15q1 6 4 7q-1 -12 5 -16q1 9 5 12q2 -3 2 -6q6 7 5 18z` }));
  const [px, py] = s.P([-1.75, 1.03, 3.9]);
  svg.push(s.part("pot", [draw("path", { class: "pal-s-copper pal-s-edge", d: `M${t(px - 17)} ${t(py)}v-21h34v21q-17 5 -34 0zM${t(px - 19)} ${t(py - 23)}q19 -8 38 0z` }), draw("path", { class: "pal-s-heat", d: `M${t(px - 9)} ${t(py - 30)}q4 -4 0 -9t0 -9M${t(px + 8)} ${t(py - 30)}q4 -4 0 -9t0 -9` })]));

  svg.push(s.part("card", s.notice("back", 3.3, 0.8, 1.5, 2.36, 6)));

  // The hoist: a hatch in the left wall, with a rope in it.
  const hoist = s.part("hoist", [s.face(s.pane("left", 1.35, 2.75, 0.95, 2.1, -0.02), "trim", 2), s.fill(s.pane("left", 1.47, 2.63, 1.05, 2.0, -0.03), "coal"), s.lines([1.75, 2.35].map((z) => s.stroke(s.on("left", z, 1.05, -0.035), s.on("left", z, 2.0, -0.035))), "chalk")]);
  if (puzzles.bells === "waiting music study boardroom library") {
    hoist.append(s.face(s.pane("left", 1.5, 2.6, 1.05, 1.12, -0.04), "wood"));
    if (!pockets.includes("plate") && puzzles.leave !== "left" && puzzles.enlarge !== "seen") hoist.append(s.face(s.pane("left", 1.7, 2.4, 1.12, 1.62, -0.04), "paper"));
    hoist.append(s.face(s.pane("left", 2.06, 2.42, 1.2, 1.4, -0.05), "sand", 0, "fine"));
  }
  svg.push(hoist);

  // The table, floury.
  const [z0, z1, y] = [1.2, 2.3, 0.86];
  const top = s.part("table", [s.table(-1.5, 1.75, z0, z1, y), s.fill([[-0.9, y + 0.01, z0 + 0.2], [0.5, y + 0.01, z0 + 0.16], [0.7, y + 0.01, z1 - 0.2], [-0.6, y + 0.01, z1 - 0.14]], "china")]);
  const [hx, hy] = s.P([-0.1, y + 0.02, z0 + 0.5]);
  top.append(draw("path", { class: "pal-s-fine", d: `M${t(hx - 7)} ${t(hy + 5)}q-3 -7 0 -8l-3 -9m6 8l0 -12m5 12l3 -11m1 13l6 -7m-6 9q0 6 -4 7z` }));
  svg.push(top);
  svg.push(s.lamp(0.3, 2.5, 0.55, true));
  return svg;
}
