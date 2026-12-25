// The Landing: the top of the stairs, which come up through the floor on your
// left. A door ahead and one on your right; the window is behind you.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function landing(state) {
  const s = sketch({ w: 4, d: 4, h: 3.4, seed: 1931 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ boards: 8 })];
  svg.push(...s.doors(state, { "door-0": ["right", 1.6], "door-1": ["back", 2.5] }));

  // A saucepan, on a nail.
  const [px, py] = s.P(s.on("back", 1.5, 2.05, -0.05));
  svg.push(s.part("pan", [
    draw("path", { class: "pal-s-bold", d: `M${t(px)} ${t(py)}v18` }),
    draw("circle", { class: "pal-s-copper", cx: t(px), cy: t(py + 32), r: 15 }), draw("circle", { class: "pal-s-fine", cx: t(px), cy: t(py + 32), r: 11 }),
  ]));

  // The well they come up by, and the steps going down it.
  const [x0, x1, z0, z1] = [-1.75, -0.35, 0.9, 3.4];
  const stairs = s.part("stairs", s.face([[x0, 0.01, z0], [x1, 0.01, z0], [x1, 0.01, z1], [x0, 0.01, z1]], "hollow", 2));
  for (let i = 0; i < 6; i++) { const [z, y] = [z0 + 0.25 + i * 0.36, -0.1 - i * 0.2]; stairs.append(s.face([[x0 + 0.08, Math.max(y, -0.5), z], [x1 - 0.08, Math.max(y, -0.5), z], [x1 - 0.08, Math.max(y, -0.5) + 0.12, z + 0.3], [x0 + 0.08, Math.max(y, -0.5) + 0.12, z + 0.3]], "wood", 0, "fine")); }
  // The banister round it.
  let posts = "";
  for (let i = 0; i <= 7; i++) { const z = z0 + (i * (z1 - z0)) / 7; posts += s.stroke([x1, 0, z], [x1, 0.92, z]); }
  for (let i = 1; i < 4; i++) { const x = x0 + (i * (x1 - x0)) / 4; posts += s.stroke([x, 0, z1], [x, 0.92, z1]); }
  stairs.append(s.lines(posts), s.lines([s.stroke([x1, 0.92, z0], [x1, 0.92, z1]), s.stroke([x1, 0.98, z0], [x1, 0.98, z1]), s.stroke([x0, 0.92, z1], [x1, 0.92, z1])], "bold"), s.box(x1 - 0.08, x1 + 0.08, 0, 1.12, z0 - 0.08, z0 + 0.08, "wood"));
  svg.push(stairs);

  // A hand, in the dust.
  const [hx, hz] = [0.55, 1.15];
  const at = (x, z) => { const [a, b] = s.P([hx + x, 0.01, hz + z]); return `${t(a)} ${t(b)}`; };
  const finger = (x, len) => `M${at(x, 0.14)}L${at(x * 1.5, 0.14 + len)}`;
  svg.push(s.part("floor", [
    s.fill([[hx - 0.42, 0.005, hz - 0.3], [hx + 0.42, 0.005, hz - 0.3], [hx + 0.36, 0.005, hz + 0.6], [hx - 0.36, 0.005, hz + 0.6]], "worn"),
    draw("path", { class: "pal-s-hand", "stroke-width": 9, d: `M${at(-0.05, 0)}L${at(0.05, 0.08)}` }),
    draw("path", { class: "pal-s-hand", "stroke-width": 5, d: [finger(-0.1, 0.26), finger(-0.035, 0.34), finger(0.035, 0.33), finger(0.1, 0.25), `M${at(0.08, 0)}L${at(0.24, 0.12)}`].join("") }),
  ]));
  svg.push(s.lamp(0.5, 2.4, 0.6, true));
  return svg;
}
