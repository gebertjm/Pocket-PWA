// The Middle Room: narrow, with a door in every wall. One is ahead, one on each
// side, and one behind you.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function middle(state) {
  const s = sketch({ w: 4.2, d: 6.2, h: 3.5, seed: 189 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ boards: 8, dado: 0 })];
  svg.push(...s.doors(state, { "door-1": ["back", 1.55], "door-2": ["left", 1.2], "door-3": ["right", 3.9] }));

  // Little pictures on a line, from wall to wall.
  const [a, b] = [s.P([-2.1, 2.95, 4.2]), s.P([2.1, 2.95, 4.2])];
  const dip = (k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + 40 * k * (1 - k)];
  const line = s.part("line", draw("path", { class: "pal-s-line", d: `M${t(a[0])} ${t(a[1])}Q${t((a[0] + b[0]) / 2)} ${t((a[1] + b[1]) / 2 + 20)} ${t(b[0])} ${t(b[1])}` }));
  for (let i = 0; i < 8; i++) {
    const [x, y] = dip(0.1 + i * 0.112);
    line.append(draw("path", { class: "pal-s-paper pal-s-edge", d: `M${t(x - 7)} ${t(y)}h14v19h-14z` }), draw("path", { class: "pal-s-purpleline", d: `M${t(x - 4)} ${t(y + 3)}h${i % 2 ? 8 : 5}v7h-${i % 2 ? 8 : 5}zm0 11h8` }));
  }
  svg.push(line);

  // A nail, high on the left, and what might hang there.
  const [nx, ny] = s.P(s.on("left", 3.35, 2.1, -0.05));
  svg.push(s.part("coat", [draw("path", { class: "pal-s-bold", d: `M${t(nx - 2)} ${t(ny)}l7 -3` }), draw("path", { class: "pal-s-faint", d: `M${t(nx)} ${t(ny + 3)}q-9 12 0 24q9 -12 0 -24` })]));
  svg.push(s.lamp(0, 2.9, 0.6, true));

  // A camp bed against the right-hand wall, and a note on it.
  const legs = [3.0, 4.6].map((z) => s.lines([s.stroke([0.95, 0, z], [1.95, 0.42, z]), s.stroke([1.95, 0, z], [0.95, 0.42, z])], "bold"));
  svg.push(s.part("bed", [...legs, s.box(0.9, 2.0, 0.42, 0.56, 2.7, 4.9, "sand"), s.box(1.0, 1.95, 0.56, 0.72, 4.3, 4.85, "white"), s.flat(1.15, 1.65, 3.2, 3.75, 0.57, "paper", 0.04), s.writing(1.22, 1.6, 3.26, 3.7, 0.58, 4)]));

  // A box for a table, a cup, and the steam from it.
  svg.push(s.box(-1.85, -1.1, 0, 0.62, 2.5, 3.1, "wood"));
  const [x, y] = s.P([-1.45, 0.63, 2.7]);
  svg.push(s.part("cup", [draw("path", { class: "pal-s-china pal-s-edge", d: `M${t(x - 9)} ${t(y - 13)}h18l-3 13h-12zm18 3q7 0 5 5t-7 3` }), draw("path", { class: "pal-s-heat", d: `M${t(x - 3)} ${t(y - 17)}q3 -4 0 -8t0 -8M${t(x + 4)} ${t(y - 17)}q3 -4 0 -8t0 -8` })]));
  return svg;
}
