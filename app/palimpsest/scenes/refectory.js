// VII, the Refectory: a long table laid for five. A door ahead, one on your
// left and one behind you; tall windows on the right.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function refectory({ doors, windows, warm, powered, spill }) {
  const s = sketch({ w: 7, d: 7, h: 3.9, seed: 47 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ boards: 16 })];
  // Daylight first, so that it lies under the furniture.
  const panes = [["window-1", 1.0], ["window-0", 3.35]];
  for (const [name, from] of panes) if (windows[name] === "day") svg.push(s.spill("right", from, 1.5, 3.2));
  for (const [name, from] of panes) svg.push(draw("g", { "data-part": name }, s.window("right", from, 1.5, 1.05, 3.1, windows[name])));
  for (const [name, wall, from] of [["door-1", "back", 1.0], ["door-0", "left", 4.5]]) {
    if (spill === name) svg.push(s.spill(wall, from));
    svg.push(draw("g", { "data-part": name }, s.door(wall, from, doors[name], { wide: 1.2 })));
  }

  // The hatch to the kitchen, shut, and the list beside it.
  svg.push(draw("g", {}, [s.face(s.pane("back", 4.1, 6.3, 1.15, 2.3, -0.04), "trim", 2), s.face(s.pane("back", 4.22, 6.18, 1.25, 2.2, -0.03), "leaf"), s.lines([1, 2, 3, 4, 5].map((i) => s.stroke(s.on("back", 4.22, 1.25 + i * 0.16, -0.03), s.on("back", 6.18, 1.25 + i * 0.16, -0.03))), "fine")]));
  svg.push(draw("g", { "data-part": "list" }, s.notice("back", 2.8, 0.85, 1.2, 2.35, 7)));
  svg.push(draw("g", { "data-part": "radiator" }, s.radiator("back", 4.4, 1.5, warm)));

  const chair = (x, z, faces) => draw("g", {}, [
    s.box(x, x + 0.44, 0.42, 0.48, z, z + 0.44), s.box(x, x + 0.05, 0, 0.42, z, z + 0.05), s.box(x + 0.39, x + 0.44, 0, 0.42, z, z + 0.05),
    faces === "end" ? s.box(x, x + 0.44, 0.48, 1.05, z + 0.4, z + 0.44) : s.face([[faces > 0 ? x : x + 0.44, 0.48, z], [faces > 0 ? x : x + 0.44, 0.48, z + 0.44], [faces > 0 ? x : x + 0.44, 1.08, z + 0.44], [faces > 0 ? x : x + 0.44, 1.08, z]], "wood"),
  ]);
  const top = 0.8;
  svg.push(chair(-0.22, 4.95, "end"), chair(-1.75, 3.75, 1), chair(1.3, 3.75, -1), chair(-1.75, 2.35, 1), chair(1.3, 2.35, -1));
  svg.push(s.table(-1.15, 1.15, 1.7, 4.9, top));

  // Five places. One napkin has never been unfolded.
  const places = draw("g", { "data-part": "places" });
  const dish = (x, z) => { const [cx, cy] = s.P([x, top, z]); const k = 372 / (z + 3.5); return [draw("ellipse", { class: "pal-s-china", cx: t(cx), cy: t(cy), rx: t(k * 0.2), ry: t(k * 0.075) }), draw("ellipse", { class: "pal-s-china", cx: t(cx), cy: t(cy), rx: t(k * 0.13), ry: t(k * 0.045) })]; };
  for (const [x, z, folded] of [[0, 4.6], [-0.8, 3.9], [0.8, 3.9, true], [-0.8, 2.5], [0.8, 2.5]]) {
    places.append(...dish(x, z));
    const inward = x ? -Math.sign(x) * 0.36 : 0;
    const [nx, ny] = s.P([x + (folded ? 0 : (Math.sign(x) || 1) * 0.02), top, z]);
    const k = 372 / (z + 3.5);
    places.append(folded
      ? draw("path", { class: "pal-s-china", d: `M${t(nx - k * 0.1)} ${t(ny)}l${t(k * 0.1)} ${t(-k * 0.26)} ${t(k * 0.1)} ${t(k * 0.26)}zM${t(nx)} ${t(ny - k * 0.26)}v${t(k * 0.26)}` })
      : draw("path", { class: "pal-s-china", d: `M${t(nx - k * 0.1)} ${t(ny + k * 0.02)}q${t(k * 0.04)} ${t(-k * 0.09)} ${t(k * 0.1)} ${t(-k * 0.04)}t${t(k * 0.1)} ${t(k * 0.03)}q${t(-k * 0.08)} ${t(k * 0.06)} ${t(-k * 0.2)} ${t(k * 0.01)}z` }));
    // The card, stood up like a tent.
    const [cx, cy] = s.P([x + inward, top, z + (x ? 0 : -0.35)]);
    places.append(draw("path", { class: "pal-s-china", d: `M${t(cx - k * 0.12)} ${t(cy)}l${t(k * 0.02)} ${t(-k * 0.12)}h${t(k * 0.2)}l${t(k * 0.02)} ${t(k * 0.12)}z` }));
  }
  svg.push(places);
  const [px, py] = s.P([0, top, 3.2]);
  svg.push(draw("g", { "data-part": "tureen" }, [
    draw("path", { class: "pal-s-shade", d: `M${t(px - 15)} ${t(py - 9)}q1 13 9 13h12q8 0 9 -13z` }),
    draw("path", { class: "pal-s-shade", d: `M${t(px - 16)} ${t(py - 9)}q3 -9 16 -9t16 9z` }),
    draw("path", { class: "pal-s-line", d: `M${t(px - 2)} ${t(py - 18)}q2 -5 4 0M${t(px - 15)} ${t(py - 6)}q-6 0 -4 5M${t(px + 15)} ${t(py - 6)}q6 0 4 5` }),
    draw("path", { class: "pal-s-faint", d: `M${t(px - 5)} ${t(py - 25)}q4 -4 0 -9m9 8q4 -4 0 -9` }),
  ]));
  svg.push(draw("g", { "data-part": "lamp" }, s.pendant(0, 2.9, 0.8, powered)));
  return svg;
}
