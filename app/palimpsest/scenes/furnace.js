// IV, the Furnace Room: long, brick and hot. Both doors are on your right.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function furnace({ doors, powered, spill }) {
  const s = sketch({ w: 4.2, d: 6.2, h: 3.5, seed: 23 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ tiles: 6, dado: 0 }), s.bricks("back", 0, 4.2, 0.3, 3.1, 34), s.bricks("left", 1.6, 6, 0.3, 3.1, 34), s.bricks("right", 0.2, 4, 0.3, 3.1, 18)];
  for (const [name, from] of [["door-1", 1.0], ["door-0", 3.9]]) {
    if (spill === name) svg.push(s.spill("right", from));
    svg.push(draw("g", { "data-part": name }, s.door("right", from, doors[name])));
  }

  // The flue goes up the back wall. Its stones are bigger than the bricks.
  const flue = draw("g", { "data-part": "flue" }, s.box(-1.15, -0.05, 1.9, 3.5, 5.6, 6.2, "stone"));
  let stones = "";
  for (let i = 0; i < 6; i++) {
    const y = 2 + i * 0.26;
    stones += s.stroke([-1.15, y, 5.6], [-0.05, y, 5.6]) + s.stroke([-0.8 + (i % 2) * 0.35, y, 5.6], [-0.8 + (i % 2) * 0.35, y + 0.26, 5.6]);
  }
  flue.append(s.lines(stones));
  svg.push(flue);

  // Pipes, away through the walls.
  const pipe = (points) => { const d = points.map((p, i) => `${i ? "L" : "M"}${s.P(p).map(t).join(" ")}`).join(""); return [draw("path", { class: "pal-s-line", "stroke-width": 8, d }), draw("path", { class: "pal-s-pipe", "stroke-width": 5.4, d })]; };
  svg.push(...pipe([[-1.5, 2, 5], [-1.5, 2.7, 5], [-2.1, 2.7, 5]]), ...pipe([[0.55, 2, 5], [0.55, 2.85, 5], [2.1, 2.85, 5]]));

  // The furnace itself, with its door open.
  const f = 3.9;
  const furnaceBody = draw("g", { "data-part": "furnace" }, [s.box(-1.85, 0.95, 0, 0.22, f, 5.6, "stone"), s.box(-1.7, 0.8, 0.22, 2.05, f, 5.6, "iron")]);
  furnaceBody.append(s.lines([s.stroke([-1.7, 1.55, f], [0.8, 1.55, f]), s.stroke([-1.7, 0.42, f], [0.8, 0.42, f])], "fine"));
  for (let i = 0; i < 9; i++) for (const y of [1.63, 0.34]) { const [x, yy] = s.P([-1.55 + i * 0.275, y, f]); furnaceBody.append(draw("circle", { class: "pal-s-line", cx: t(x), cy: t(yy), r: 1 })); }
  const mouth = [[-0.95, 0.55, f], [0.05, 0.55, f], [0.05, 1.1, f], [-0.12, 1.36, f], [-0.45, 1.44, f], [-0.78, 1.36, f], [-0.95, 1.1, f]];
  furnaceBody.append(s.face(mouth, "fire"));
  const flame = (x, top, k) => [[x - k, 0.56, f], [x - k * 0.7, 0.8, f], [x - k * 0.2, 0.9, f], [x, top, f], [x + k * 0.5, 0.86, f], [x + k, 0.56, f]];
  furnaceBody.append(s.fill(flame(-0.62, 1.12, 0.22), "flame"), s.fill(flame(-0.3, 1.28, 0.24), "flame"));
  furnaceBody.append(s.face([[0.05, 0.55, f], [0.5, 0.55, f - 0.5], [0.5, 1.4, f - 0.5], [0.05, 1.4, f]], "iron-warm"));
  const [gx, gy] = s.P([-1.3, 1.8, f]);
  furnaceBody.append(draw("circle", { class: "pal-s-china", cx: t(gx), cy: t(gy), r: 7 }), draw("path", { class: "pal-s-heat", d: `M${t(gx)} ${t(gy)}l3.6 -3.4` }));
  svg.push(furnaceBody);
  // Firelight.
  const [mx, my] = s.P([-0.45, 0.9, f]);
  svg.push(
    draw("radialGradient", { id: "pal-fire" }, [[0, 0.5], [0.45, 0.2], [1, 0]].map(([offset, o]) => draw("stop", { offset, "stop-color": "#f58a45", "stop-opacity": o }))),
    draw("ellipse", { fill: "url(#pal-fire)", cx: t(mx), cy: t(my + 24), rx: 170, ry: 120 }),
  );

  // Coal, and a shovel stood in it.
  const lump = (x, y, z, r) => { const [cx, cy] = s.P([x, y + r * 0.6, z]); const k = (372 / (z + 3.5)) * r; return draw("path", { class: "pal-s-lump", d: `M${t(cx - k)} ${t(cy + k * 0.5)}l${t(k * 0.3)} ${t(-k * 1.1)} ${t(k * 0.8)} ${t(-k * 0.3)} ${t(k * 0.8)} ${t(k * 0.7)} ${t(-k * 0.2)} ${t(k * 0.9)} ${t(-k)} ${t(k * 0.3)}z` }); };
  const coal = draw("g", { "data-part": "coal" }, [s.fill([[-2.1, 0, 3.1], [-2.1, 0.5, 2.7], [-1.9, 0.66, 2.4], [-1.6, 0.62, 2.2], [-1.25, 0.4, 2.05], [-0.95, 0.16, 1.95], [-0.8, 0, 1.8], [-1.2, 0, 1.45], [-2.1, 0, 1.4]], "coal")]);
  coal.append(...[[-1.95, 0.42, 2.5, 0.16], [-1.62, 0.45, 2.3, 0.17], [-1.28, 0.24, 2.1, 0.15], [-1.88, 0.2, 2, 0.19], [-1.5, 0.14, 1.85, 0.18], [-1.08, 0.04, 1.75, 0.13], [-1.75, 0.02, 1.55, 0.15], [-1.32, 0, 1.55, 0.12]].map((l) => lump(...l)));
  const [ax, ay] = s.P([-1.32, 0.35, 2]);
  const [bx, by] = s.P([-1.02, 1.55, 2.2]);
  coal.append(draw("path", { class: "pal-s-line", "stroke-width": 5, d: `M${t(ax)} ${t(ay)}L${t(bx)} ${t(by)}` }), draw("path", { class: "pal-s-shaft", d: `M${t(ax)} ${t(ay)}L${t(bx)} ${t(by)}` }), draw("path", { class: "pal-s-line", "stroke-width": 2.6, d: `M${t(bx - 6)} ${t(by - 1)}l12 3` }));
  svg.push(coal);

  svg.push(draw("g", { "data-part": "card" }, s.notice("back", 3.25, 0.62, 1.25, 2.1, 6)));
  svg.push(draw("g", { "data-part": "lamp" }, s.pendant(0.9, 2.4, 0.5, powered)));
  return svg;
}
