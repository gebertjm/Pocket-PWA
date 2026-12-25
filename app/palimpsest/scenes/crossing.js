// III, the Crossing: four doors, one of them behind you, and an enamel number
// on a bracket over each.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function crossing({ doors, powered, pockets, spill }) {
  const s = sketch({ w: 4, d: 4, h: 3.4, seed: 109 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ tiles: 5, dado: 0 })];

  // A doorway bricked up, right of the far door, with a ledge across it.
  const patch = draw("g", { "data-part": "patch" }, s.fill(s.pane("back", 2.98, 3.82, 0.02, 2.15), "brick"));
  const bricks = [s.outline(s.pane("back", 2.98, 3.82, 0.02, 2.15), 3)];
  for (let i = 1; i < 12; i++) bricks.push(s.stroke(s.on("back", 2.98, i * 0.18), s.on("back", 3.82, i * 0.18)));
  for (let i = 0; i < 12; i++) for (const k of i % 2 ? [0.25, 0.75] : [0.5]) bricks.push(s.stroke(s.on("back", 2.98 + k * 0.84, i * 0.18), s.on("back", 2.98 + k * 0.84, Math.min(2.15, (i + 1) * 0.18))));
  patch.append(s.lines(bricks, "fine"), s.box(0.94, 1.86, 1.02, 1.1, 3.78, 4, "stone"));
  if (!pockets.includes("chisel")) {
    const [x, y] = s.P([1.4, 1.1, 3.82]);
    patch.append(draw("path", { class: "pal-s-shade", d: `M${t(x - 20)} ${t(y - 1)}l3 -4h16v4z` }), draw("path", { class: "pal-s-wood pal-s-edge", d: `M${t(x - 1)} ${t(y - 6)}h15q3 3 0 6h-15z` }));
  }
  svg.push(patch);

  const at = { "door-0": ["back", 1.45], "door-1": ["right", 1.35], "door-3": ["left", 1.55] };
  for (const [name, [wall, from]] of Object.entries(at)) {
    if (spill === name) svg.push(s.spill(wall, from));
    svg.push(draw("g", { "data-part": name }, s.door(wall, from, doors[name])));
  }

  // A sign over each door you can see, facing you, with the number of the room
  // beyond. Nothing beyond, nothing on it.
  const signs = draw("g", { "data-part": "signs" });
  for (const [name, x, z, big] of [["door-0", 0, 3.75, 1], ["door-1", 1.62, 2.1, 0], ["door-3", -1.62, 2.1, 0]]) {
    const [px, py] = s.P([x, 2.78, z]);
    const k = 372 / (z + 3.5);
    const [w, h] = [k * 0.27, k * 0.15];
    const label = draw("text", { class: "pal-s-numeral", x: t(px), y: t(py + k * 0.07), "font-size": t(k * 0.2) });
    label.textContent = doors[name].number || "";
    signs.append(
      draw("path", { class: "pal-s-line", d: x ? `M${t(px + Math.sign(x) * w)} ${t(py)}h${t(Math.sign(x) * k * 0.1)}` : `M${t(px)} ${t(py + h)}v${t(k * 0.09)}` }),
      draw("rect", { class: `pal-s-paper pal-s-edge${big ? " pal-s-hit" : ""}`, x: t(px - w), y: t(py - h), width: t(w * 2), height: t(h * 2), rx: 2 }), label,
    );
  }
  svg.push(signs);
  svg.push(draw("g", { "data-part": "lamp" }, s.pendant(-0.75, 1.9, 0.5, powered)));
  return svg;
}
