// XIII, the Darkroom: a sink, three trays, and one door, behind you.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function darkroom({ powered, puzzles }) {
  const s = sketch({ w: 3.2, d: 3, h: 3, seed: 97 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ tiles: 6, dado: 1.5 })];

  // Bottles on a shelf, square and corked.
  svg.push(draw("g", {}, s.face(s.pane("back", 0.12, 1.62, 1.7, 1.77, -0.25), "wood", 1)));
  const bottles = draw("g", { "data-part": "bottles" });
  for (let i = 0; i < 3; i++) {
    const a = 0.25 + i * 0.44;
    bottles.append(s.face(s.pane("back", a, a + 0.32, 1.77, 2.19, -0.2), ["book", "book-red", "wood"][i]), s.face(s.pane("back", a + 0.1, a + 0.22, 2.19, 2.3, -0.2), "paper"), s.face(s.pane("back", a + 0.04, a + 0.28, 1.86, 2.04, -0.21), "paper", 0, "fine"));
    bottles.append(s.lines([s.stroke(s.on("back", a + 0.08, 1.98, -0.22), s.on("back", a + 0.24, 1.98, -0.22)), s.stroke(s.on("back", a + 0.08, 1.92, -0.22), s.on("back", a + 0.2, 1.92, -0.22))], "fine"));
  }
  svg.push(bottles);

  // The clock: ten to six, in paint that glows.
  const [cx, cy] = s.P(s.on("back", 2.55, 2.1, -0.05));
  const hand = (turns, r) => `M${t(cx)} ${t(cy)}L${t(cx + Math.sin(turns * 2 * Math.PI) * r)} ${t(cy - Math.cos(turns * 2 * Math.PI) * r)}`;
  svg.push(draw("g", { "data-part": "clock" }, [
    draw("circle", { class: "pal-s-shade", cx: t(cx), cy: t(cy), r: 20 }), draw("circle", { class: "pal-s-coal", cx: t(cx), cy: t(cy), r: 16.5 }),
    draw("path", { class: "pal-s-paint", d: Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 2 * Math.PI; return `M${t(cx + Math.sin(a) * 13)} ${t(cy - Math.cos(a) * 13)}L${t(cx + Math.sin(a) * 15)} ${t(cy - Math.cos(a) * 15)}`; }).join("") }),
    draw("path", { class: "pal-s-paint is-hand", d: hand((5 + 50 / 60) / 12, 8) + hand(50 / 60, 12.5) }),
  ]));

  // The sink along the back, and the trays in it.
  const [z0, z1, top] = [1.75, 2.85, 0.92];
  svg.push(s.box(-1.5, 1.5, 0.5, top, z0, z1, "stone"));
  for (const x of [-1.35, 1.2]) svg.push(s.box(x, x + 0.15, 0, 0.5, z0 + 0.1, z0 + 0.25, "wood"));
  const trays = draw("g", { "data-part": "trays" });
  const wet = puzzles.develop === "printed";
  for (let i = 0; i < 3; i++) {
    const [a, b] = [-1.32 + i * 0.92, -0.52 + i * 0.92];
    trays.append(s.flat(a, b, z0 + 0.14, z0 + 0.86, top + 0.05, "tray"), s.flat(a + 0.07, b - 0.07, z0 + 0.21, z0 + 0.79, top + 0.03, wet ? "liquid" : "hollow"));
  }
  svg.push(trays);

  // A line across the room, with pegs, and what hangs on it.
  const [l, r] = [s.P([-1.6, 2.62, 1.5]), s.P([1.6, 2.62, 1.5])];
  const line = draw("g", { "data-part": "line" }, draw("path", { class: "pal-s-line", d: `M${t(l[0])} ${t(l[1])}Q200 ${t(l[1] + 14)} ${t(r[0])} ${t(r[1])}` }));
  for (const k of [0.2, 0.31, 0.62, 0.74]) { const x = l[0] + (r[0] - l[0]) * k; const y = l[1] + 28 * k * (1 - k); line.append(draw("rect", { class: "pal-s-wood pal-s-edge", x: t(x - 1.8), y: t(y - 4), width: 3.6, height: 10 })); }
  if (wet) {
    const [x, y] = [l[0] + (r[0] - l[0]) * 0.255, l[1] + 5];
    line.append(draw("path", { class: "pal-s-china", d: `M${t(x - 22)} ${t(y)}h44l-1 32h-42z` }), draw("path", { class: "pal-s-coal", d: `M${t(x - 18)} ${t(y + 4)}h36l-.8 23h-34.4z` }), draw("path", { class: "pal-s-flame", d: `M${t(x - 4)} ${t(y + 11)}h5v8h-5z` }));
  }
  svg.push(line);

  // The drain: one old slab among the tiles.
  const slab = [[-0.4, 0, 0.45], [0.45, 0, 0.42], [0.48, 0, 1.2], [-0.42, 0, 1.22]];
  const [dx, dy] = s.P([0.03, 0, 0.8]);
  svg.push(draw("g", { "data-part": "drain" }, [s.face(slab, "stone", 0, "bold"), draw("ellipse", { class: "pal-s-coal pal-s-edge", cx: t(dx), cy: t(dy), rx: 11, ry: 5 }), draw("ellipse", { class: "pal-s-faint", cx: t(dx), cy: t(dy), rx: 18, ry: 8.5 })]));

  // The safelight: red glass on a flex.
  const [lx, ly] = s.P([-0.05, 2.36, 1.1]);
  const [tx, ty] = s.P([-0.05, 3, 1.1]);
  const lamp = draw("g", { "data-part": "lamp" });
  if (powered) lamp.append(draw("circle", { class: "pal-s-safe", cx: t(lx), cy: t(ly + 8), r: 90 }), draw("circle", { class: "pal-s-safe", cx: t(lx), cy: t(ly + 8), r: 48 }));
  lamp.append(draw("path", { class: "pal-s-line", d: `M${t(tx)} ${t(ty)}L${t(lx)} ${t(ly - 8)}` }), draw("path", { class: "pal-s-shade", d: `M${t(lx - 9)} ${t(ly)}q0 -9 9 -9t9 9z` }), draw("path", { class: `pal-s-ruby pal-s-hit${powered ? " is-on" : ""}`, d: `M${t(lx - 9)} ${t(ly)}h18v9q0 8 -9 8t-9 -8z` }));
  svg.push(lamp);
  return svg;
}
