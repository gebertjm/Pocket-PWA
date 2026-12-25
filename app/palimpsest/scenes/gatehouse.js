// XIV, the Gatehouse: a counter, and an iron gate on your left. Doors ahead, on
// your right and behind you.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function gatehouse(state) {
  const { there, puzzles } = state;
  const s = sketch({ w: 4.2, d: 4, h: 3.3, seed: 131 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ tiles: 6, dado: 0 }), s.bricks("back", 0.2, 4, 0.3, 3, 26), s.bricks("right", 1.9, 3.8, 0.3, 3, 14)];
  svg.push(...s.doors(state, { "door-0": ["back", 0.55], "door-1": ["right", 0.35] }));

  // The gate, and what little there is outside.
  const [g0, g1, foot, top] = [1.35, 3.15, 0.14, 2.45];
  const gate = s.part("gate", [s.face(s.pane("left", g0 - 0.14, g1 + 0.14, 0, top + 0.16), "stone", 2), s.fill(s.pane("left", g0, g1, 0, top), "sky"), s.fill(s.pane("left", g0, g1, 0, 0.9), "grass")]);
  const bars = [];
  for (let i = 0; i <= 7; i++) bars.push(s.stroke(s.on("left", g0 + ((g1 - g0) * i) / 7, foot), s.on("left", g0 + ((g1 - g0) * i) / 7, top)));
  for (const y of [foot, 1.1, 1.22, top - 0.1]) bars.push(s.stroke(s.on("left", g0, y), s.on("left", g1, y)));
  gate.append(s.lines(bars, "bold"), s.face(s.pane("left", 2.1, 2.42, 1, 1.34), "iron"));
  svg.push(gate);

  svg.push(s.part("register", s.notice("back", 2.45, 1.15, 1.35, 2.5, 9)));

  // The counter, with a lamp's worth of things on it.
  const [z0, z1, y] = [1.35, 2.15, 0.92];
  svg.push(s.box(-0.72, 1.62, 0, y - 0.08, z0 + 0.06, z1, "wood"), s.box(-0.8, 1.7, y - 0.08, y, z0, z1, "wood"));
  svg.push(s.part("letter", [s.flat(-0.68, -0.16, z0 + 0.14, z0 + 0.62, y + 0.01, "paper", 0.05), s.writing(-0.58, -0.24, z0 + 0.2, z0 + 0.58, y + 0.02, 5)]));
  svg.push(s.part("book", [s.box(0.06, 0.86, y, y + 0.07, z0 + 0.12, z0 + 0.68, "book-red"), s.flat(0.1, 0.45, z0 + 0.15, z0 + 0.65, y + 0.08), s.flat(0.47, 0.82, z0 + 0.15, z0 + 0.65, y + 0.08), s.writing(0.14, 0.42, z0 + 0.18, z0 + 0.62, y + 0.09, 6), s.writing(0.51, 0.79, z0 + 0.18, z0 + 0.62, y + 0.09, 4)]));
  const [kx, ky] = s.P([1.36, y, z0 + 0.3]);
  svg.push(s.part("kettle", [
    draw("path", { class: "pal-s-line", "stroke-width": 2.4, d: `M${t(kx - 10)} ${t(ky - 24)}q10 -17 20 0` }),
    draw("path", { class: "pal-s-shade", d: `M${t(kx - 15)} ${t(ky)}q-4 -25 15 -27q19 2 15 27zM${t(kx - 15)} ${t(ky - 12)}l-11 -10 -3 3 12 14z` }),
    draw("circle", { class: "pal-s-knob", cx: t(kx), cy: t(ky - 28), r: 2.4 }),
    draw("path", { class: "pal-s-faint", d: `M${t(kx - 29)} ${t(ky - 24)}q-5 -6 0 -11t0 -11` }),
  ]));

  // Boots, and by the end a second pair.
  const shoe = (x, z, k, cls) => { const [a, b] = s.P([x, 0, z]); const u = s.size(z) * k; return draw("path", { class: `${cls} pal-s-edge`, d: `M${t(a - u * 0.1)} ${t(b)}v${t(-u * 0.24)}h${t(u * 0.12)}v${t(u * 0.13)}q${t(u * 0.2)} ${t(u * 0.01)} ${t(u * 0.2)} ${t(u * 0.11)}z` }); };
  svg.push(s.part("shoes", [shoe(-1.5, 1.02, 1.25, "pal-s-coal"), shoe(-1.32, 0.86, 1.25, "pal-s-coal"), ...(puzzles.rest === "sarr line sized" ? [shoe(-1.02, 0.8, 0.9, "pal-s-copper"), shoe(-0.88, 0.7, 0.9, "pal-s-copper")] : [])]));
  if (there.has("form")) svg.push(s.part("form", [s.flat(-1.75, -1.05, 1.75, 2.35, 0.01, "paper", 0.1), s.writing(-1.62, -1.15, 1.82, 2.3, 0.02, 5)]));
  svg.push(s.lamp(0.5, 1.9, 0.5, true));
  return svg;
}
