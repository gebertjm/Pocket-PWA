// VIII, the Records Room: shelves, two windows, and one door, behind you.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function records({ windows, warm, powered, spill }) {
  const s = sketch({ w: 7, d: 6.6, h: 3.9, seed: 59 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ boards: 16 })];
  if (windows["window-0"] === "day") svg.push(s.spill("back", 0.95, 1.5, 3));
  if (windows["window-1"] === "day") svg.push(s.spill("left", 3.9, 1.5, 3));
  svg.push(draw("g", { "data-part": "window-0" }, s.window("back", 0.95, 1.5, 1.1, 3.1, windows["window-0"])));
  svg.push(draw("g", { "data-part": "window-1" }, s.window("left", 3.9, 1.5, 1.1, 3.1, windows["window-1"])));
  svg.push(draw("g", { "data-part": "radiator" }, s.radiator("back", 1.0, 1.3, warm)));

  // Shelves across the back and down the right, full of box files.
  const tone = ["paper", "wood-top", "leaf", "paper", "book-red", "wood"];
  const shelves = (wall, s0, s1, bays) => {
    const g = draw("g", {}, s.face(s.pane(wall, s0, s1, 0, 3.15, -0.3), "wood", 1));
    const wide = (s1 - s0) / bays;
    for (let b = 0; b < bays; b++) for (let r = 0; r < 5; r++) {
      const [a, y] = [s0 + b * wide + 0.05, 0.12 + r * 0.6];
      g.append(s.fill(s.pane(wall, a, a + wide - 0.1, y, y + 0.5, -0.3), "hollow"));
      let from = a + 0.03;
      let marks = "";
      while (from < a + wide - 0.32) {
        const w = 0.17 + s.wob(0.05);
        const high = 0.4 + s.wob(0.05);
        const kind = tone[Math.abs(Math.round(s.wob(97))) % tone.length];
        if (Math.abs(s.wob(1)) > 0.12) { g.append(s.fill(s.pane(wall, from, from + w, y, y + high, -0.3), kind)); marks += s.outline(s.pane(wall, from, from + w, y, y + high, -0.3)); }
        from += w + 0.015;
      }
      g.append(s.lines(marks, "fine"));
    }
    return g;
  };
  svg.push(draw("g", { "data-part": "shelves" }, shelves("back", 3.1, 6.7, 3)), shelves("right", 0.2, 3.6, 3));

  // A ladder against the back shelves.
  let rungs = "";
  const rail = (x) => s.stroke([x, 0, 4.9], [x + 0.05, 2.9, 5.9]);
  for (let i = 1; i < 8; i++) { const k = i / 8.4; rungs += s.stroke([0.95, 2.9 * k, 4.9 + k], [1.45, 2.9 * k, 4.9 + k]); }
  svg.push(s.lines([rail(0.95), rail(1.45), rungs], "bold"));

  // The reading table: the ledger, the plate book, a pad of slips, a letter.
  // A column each, so that each has room for a fingertip.
  const top = 0.85;
  svg.push(s.table(-1.95, 1.8, 1.3, 2.9, top));
  const book = (x0, x1, z0, z1, cls, rows) => {
    const mid = (x0 + x1) / 2;
    return [s.flat(x0 - 0.05, x1 + 0.05, z0 - 0.04, z1 + 0.04, top + 0.01, cls), s.flat(x0, mid, z0, z1, top + 0.04), s.flat(mid, x1, z0, z1, top + 0.04), s.writing(x0 + 0.07, mid - 0.07, z0 + 0.05, z1 - 0.03, top + 0.042, rows), s.writing(mid + 0.07, x1 - 0.07, z0 + 0.05, z1 - 0.03, top + 0.042, rows)];
  };
  svg.push(draw("g", { "data-part": "platebook" }, book(-0.95, 0.0, 1.55, 2.35, "book", 5)));
  svg.push(draw("g", { "data-part": "ledger" }, book(-1.8, -1.12, 1.5, 2.15, "book-red", 5)));
  svg.push(draw("g", { "data-part": "letter" }, [s.flat(1.05, 1.55, 1.7, 2.4, top + 0.01, "paper", 0.06), s.writing(1.13, 1.5, 1.75, 2.35, top + 0.012, 5)]));
  svg.push(draw("g", { "data-part": "pad" }, [s.box(0.25, 0.72, top, top + 0.07, 1.7, 2.1, "stone"), s.writing(0.31, 0.66, 1.75, 2.05, top + 0.072, 2)]));
  const [lx, ly] = s.P([0.15, top, 2.65]);
  svg.push(draw("path", { class: "pal-s-shade", d: `M${t(lx - 8)} ${t(ly)}h16l-2 -4h-12zM${t(lx - 11)} ${t(ly - 26)}q11 -9 22 0l-3 5h-16z` }), draw("path", { class: "pal-s-line", d: `M${t(lx)} ${t(ly - 4)}v-17` }));
  svg.push(draw("g", { "data-part": "lamp" }, s.pendant(0, 2.4, 0.6, powered)));
  if (spill === "door-0") svg.push(s.fill([[0.6, 0.01, -1.6], [2, 0.01, -1.6], [1.5, 0.01, 0.6], [0.9, 0.01, 0.6]], "flame"));
  return svg;
}
