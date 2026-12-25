// I, the Vestibule: always there, always first. You stand with the front door
// behind you.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function vestibule(state) {
  const { warm, powered, there } = state;
  const s = sketch({ w: 4, d: 4, h: 3.4, seed: 11 });
  const svg = [s.shell({ tiles: 8 })];
  svg.push(...s.doors(state, { "door-0": ["back", 1.45], "door-1": ["right", 1.35], "door-2": ["left", 1.55] }));

  // The Institute's name, cut over the door.
  const [nx, ny] = s.P([0, 2.78, 4]);
  const letters = draw("text", { class: "pal-s-carved", x: nx, y: ny, textLength: 148, lengthAdjust: "spacing" });
  letters.textContent = "INSTITUTE FOR MATERIAL MEMORY";

  // Radiator under the brochures, left of the far door.
  if (there.has("radiator")) svg.push(s.part("radiator", s.radiator("back", 0.28, 0.85, warm))); // there was none in 1937
  const rack = s.part("brochure", s.face(s.pane("back", 0.2, 1.12, 1.3, 2.2, -0.08), "wood", 1));
  for (let i = 0; i < 3; i++) for (const y of [1.36, 1.8]) {
    const x = 0.27 + i * 0.28;
    if (i === 2 && y > 1.5) continue;
    rack.append(s.face(s.pane("back", x, x + 0.22, y, y + 0.33, -0.1), "paper", 0, "fine"));
    rack.append(s.lines(s.stroke(s.on("back", x + 0.04, y + 0.25, -0.1), s.on("back", x + 0.18, y + 0.25, -0.1)), "fine"));
  }
  rack.append(s.lines([s.stroke(s.on("back", 0.2, 1.34, -0.12), s.on("back", 1.12, 1.34, -0.12)), s.stroke(s.on("back", 0.2, 1.78, -0.12), s.on("back", 1.12, 1.78, -0.12))]));
  svg.push(rack);

  // Coat hooks right of the far door, and one umbrella nobody came back for.
  const hooks = draw("g", {}, s.face(s.pane("back", 2.95, 3.8, 1.78, 1.9, -0.04), "wood"));
  for (let i = 0; i < 4; i++) { const [x, y] = s.P(s.on("back", 3.05 + i * 0.22, 1.82, -0.1)); hooks.append(draw("path", { class: "pal-s-line", d: `M${x.toFixed(1)} ${y.toFixed(1)}v5q0 3 3 2` })); }
  const [ux, uy] = s.P(s.on("back", 3.49, 1.74, -0.1));
  hooks.append(draw("path", { class: "pal-s-umbrella", d: `M${ux.toFixed(1)} ${(uy + 2).toFixed(1)}q-4 -5 -4 1M${ux.toFixed(1)} ${(uy + 2).toFixed(1)}v8l-4 6 3 30 1 5 1 -5 3 -30 -4 -6` }));
  svg.push(hooks);
  // A coat that wasn't there before.
  if (there.has("coat")) {
    const [cx, cy] = s.P(s.on("back", 3.16, 1.76, -0.12));
    const line = (d, cls) => draw("path", { class: cls, d: `M${cx.toFixed(1)} ${cy.toFixed(1)}${d}` });
    svg.push(s.part("coat", [
      line("q-11 2 -14 9l-3 38q0 3 4 3l1 -26 1 38q13 4 25 0l1 -38 1 26q4 0 4 -3l-3 -38q-4 -7 -14 -9z", "pal-s-umbrella"),
      line("l-4 8 4 6 4 -6zm0 14v46", "pal-s-fine"),
      line("m-14 9q3 -8 13 -9l-2 4q-5 1 -8 6zm28 0q-4 -7 -13 -9l2 4q5 1 8 6z", "pal-s-snow"),
    ]));
  }

  // The compass let into the floor.
  const [ox, oz, r] = [-0.62, 0.95, 0.62];
  const ring = (k, n = 28) => Array.from({ length: n }, (_, i) => [ox + Math.sin((i / n) * 2 * Math.PI) * r * k, 0, oz + Math.cos((i / n) * 2 * Math.PI) * r * k]);
  const star = Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * 2 * Math.PI; const k = i % 2 ? 0.26 : i ? 0.7 : 0.88; return [ox + Math.sin(a) * r * k, 0, oz + Math.cos(a) * r * k]; });
  const compass = s.part("compass", [
    s.fill(ring(1), "stone"), draw("path", { class: "pal-s-line", d: s.area(ring(1)) }), draw("path", { class: "pal-s-fine", d: s.area(ring(0.9)) }),
    s.fill(star, "brass"), draw("path", { class: "pal-s-fine", d: s.area(star) }),
    s.lines([0, 2, 4, 6].map((i) => s.stroke([ox, 0, oz], star[i])), "fine"),
  ]);
  svg.push(compass);

  svg.push(s.lamp(0, 1.5, 0.62, powered), letters);

  // Daylight through the letter flap of the front door, which is behind you.
  if (there.has("flap")) {
    const patch = (k) => [[-0.42 - k, 0.005, 0.06 - k], [0.14 + k, 0.005, 0.06 - k], [0.2 + k, 0.005, 0.24 + k], [-0.36 - k, 0.005, 0.24 + k]];
    svg.push(s.part("flap", [s.fill(patch(0.05), "sky"), s.fill(patch(0), "flame"), s.lines(s.stroke([-0.4, 0.01, 0.2], [0.18, 0.01, 0.2]), "fine")]));
  }

  // Something pushed under the front door, which is behind you.
  if (there.has("form")) {
    const paper = [[-1.5, 0, 0.42], [-0.98, 0, 0.3], [-0.84, 0, 0.78], [-1.36, 0, 0.9]];
    const on = (a, b) => { const mix = (p, q, k) => p.map((v, i) => v + (q[i] - v) * k); return mix(mix(paper[0], paper[1], a), mix(paper[3], paper[2], a), b); };
    svg.push(s.part("form", [s.face(paper, "paper"), s.lines([0.8, 0.6, 0.45, 0.3].map((v, i) => s.stroke(on(0.14, v), on(i ? 0.84 : 0.5, v))), "fine")]));
  }

  // The surveyor's desk: a sloping board with the survey pinned on it.
  const [l, rt, z0, z1, lo, hi] = [0.42, 1.62, 0.35, 0.95, 0.86, 1.3];
  const slope = (k, v) => [l + (rt - l) * k, lo + (hi - lo) * v, z0 + (z1 - z0) * v];
  const quad = (a, b, c, e) => [slope(a, c), slope(b, c), slope(b, e), slope(a, e)];
  const leg = (x, z, top) => s.box(x, x + 0.08, 0, top, z, z + 0.08);
  const desk = draw("g", {}, [
    leg(l + 0.04, z1 - 0.1, hi - 0.1), leg(rt - 0.12, z1 - 0.1, hi - 0.1),
    s.box(l + 0.02, rt - 0.02, 0.3, 0.36, z0 + 0.1, z1 - 0.05),
    leg(l + 0.04, z0, lo), leg(rt - 0.12, z0, lo),
    s.face([[l, lo - 0.16, z0], [rt, lo - 0.16, z0], [rt, lo, z0], [l, lo, z0]], "wood"),
    s.face([[l, lo - 0.16, z0], [l, lo - 0.16, z1], [l, hi, z1], [l, lo, z0]], "wood-side"),
    s.face(quad(-0.03, 1.03, -0.03, 1.04), "wood-top", 2),
  ]);
  svg.push(desk);
  const sheet = [slope(0.3, 0.14), slope(0.95, 0.12), slope(0.95, 0.95), slope(0.55, 0.96), slope(0.5, 0.74), slope(0.42, 0.7), slope(0.36, 0.5), slope(0.29, 0.44)];
  const survey = s.part("survey", [s.face(sheet, "paper", 0)]);
  // The title block, the list of rooms, and one line ruled out.
  survey.append(s.lines([s.outline(quad(0.58, 0.92, 0.18, 0.9)), s.stroke(slope(0.58, 0.72), slope(0.92, 0.72)), s.stroke(slope(0.62, 0.82), slope(0.88, 0.82)),
    ...[0.62, 0.54, 0.46, 0.3, 0.24].map((v) => s.stroke(slope(0.62, v), slope(0.76 + s.wob(0.08), v)))], "fine"));
  survey.append(there.has("coat") ? s.lines(s.stroke(slope(0.62, 0.38), slope(0.8, 0.38)), "fine") : s.lines(s.stroke(slope(0.61, 0.38), slope(0.88, 0.38)), "bold"));
  if (there.has("survey")) svg.push(survey);
  // The letter, on the ledge.
  const letter = quad(-0.01, 0.31, 0.02, 0.52).map(([x, y, z], i) => [x + [0, 0.02, -0.02, -0.05][i], y + 0.015, z]);
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  svg.push(s.part("letter", [
    s.face(letter, "paper"),
    s.lines([0.24, 0.4, 0.52, 0.64, 0.76].map((k, i) => s.stroke(mix(mix(letter[3], letter[0], k), mix(letter[2], letter[1], k), 0.14), mix(mix(letter[3], letter[0], k), mix(letter[2], letter[1], k), i === 4 ? 0.5 : 0.86))), "fine"),
  ]));
  return svg;
}
