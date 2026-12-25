// II, the Passage: long and narrow. A door at the far end, one near it on your
// right, and one behind you.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function passage({ doors, powered, spill }) {
  const s = sketch({ w: 2.9, d: 7.4, h: 3.3, seed: 103 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ boards: 7, dado: 1.2 })];
  // The floor, worn hollow down the middle.
  const worn = draw("g", { "data-part": "floor" }, s.fill([[-0.5, 0.005, 0.2], [0.45, 0.005, 0.2], [0.34, 0.005, 6.6], [-0.36, 0.005, 6.6]], "worn"));
  worn.append(s.lines([-0.42, -0.2, 0.08, 0.33].map((x) => s.stroke([x, 0.01, 0.4], [x * 0.75, 0.01, 6.2])), "faint"));
  svg.push(worn);
  for (const [name, wall, from] of [["door-1", "back", 0.9], ["door-2", "right", 2.1]]) {
    if (spill === name) svg.push(s.spill(wall, from));
    svg.push(draw("g", { "data-part": name }, s.door(wall, from, doors[name])));
  }

  // The notice, in a frame on the left.
  svg.push(draw("g", { "data-part": "notice" }, [s.face(s.pane("left", 2.0, 3.0, 1.38, 2.36, -0.03), "wood", 1), s.notice("left", 2.08, 0.84, 1.45, 2.29, 6)]));

  // Three buckets along the wall under it.
  const buckets = draw("g", { "data-part": "buckets" });
  for (const z of [3.5, 2.75, 2]) {
    const [x, y] = s.P([-1.18, 0.34, z]);
    const k = 372 / (z + 3.5);
    const [w, h] = [k * 0.16, k * 0.32];
    buckets.append(
      draw("path", { class: "pal-s-line", d: `M${t(x - w)} ${t(y)}Q${t(x)} ${t(y - h * 0.9)} ${t(x + w)} ${t(y)}` }),
      draw("path", { class: "pal-s-bucket", d: `M${t(x - w)} ${t(y)}h${t(w * 2)}l${t(-w * 0.35)} ${t(h)}h${t(-w * 1.3)}z` }),
      draw("ellipse", { class: "pal-s-sand", cx: t(x), cy: t(y), rx: t(w), ry: t(w * 0.24) }),
    );
  }
  svg.push(buckets);
  svg.push(draw("g", { "data-part": "lamp" }, s.pendant(0, 2.7, 0.55, powered)));
  return svg;
}
