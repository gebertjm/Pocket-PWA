// XXI, the Model Room: the Annexe in card, on a table as big as a room. One
// door on your left and one behind you; windows at the far right corner.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function model(state) {
  const { there, puzzles } = state;
  const s = sketch({ w: 7, d: 6.6, h: 3.9, seed: 173 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ boards: 14 })];
  svg.push(...s.windows(state, { "window-0": ["back", 4.35, 1.6, 1.1, 3.1], "window-1": ["right", 0.75, 1.5, 1.1, 3.1] }, 3));
  svg.push(...s.doors(state, { "door-0": ["left", 3.3, { wide: 1.2 }] }));

  // The other model, under a cloth.
  svg.push(s.table(-2.3, -0.3, 5, 6.1, 0.8));
  svg.push(s.part("house", [s.face([[-2.4, 0.5, 4.95], [-0.2, 0.5, 4.95], [-0.35, 1.45, 5.1], [-0.9, 1.62, 5.2], [-1.6, 1.5, 5.2], [-2.2, 1.3, 5.1]], "paper", 1), s.lines([[-2, 0.55, 1.25], [-1.5, 0.52, 1.45], [-0.95, 0.55, 1.5], [-0.55, 0.52, 1.3]].map(([x, y0, y1]) => s.stroke([x, y0, 4.94], [x + 0.08, y1, 5.05])), "fine")]));

  // The table. Its model is drawn from the south, with the roof off.
  const [z0, z1, y] = [1.3, 4.7, 0.46];
  svg.push(s.table(-1.85, 1.85, z0, z1, y));
  const lit = puzzles.model === "fenn ellery pell sarr wray";
  const body = s.part("model");
  const [cell, deep] = [0.66, 0.53];
  const [x0, zz] = [-1.65, z0 + 0.12];
  body.append(s.face([[x0 - 0.08, y + 0.01, zz - 0.05], [x0 + 5 * cell + 0.08, y + 0.01, zz - 0.05], [x0 + 5 * cell + 0.08, y + 0.01, zz + 6 * deep + 0.03], [x0 - 0.08, y + 0.01, zz + 6 * deep + 0.03]], "grass"));
  // Rooms, furthest first: [column, row, wide, deep].
  const rooms = [[0, 4, 2, 2], [2, 5, 1, 1], [3, 4, 2, 2], [2, 4, 1, 1], [0, 2, 1, 2], [1, 2, 1, 2], [2, 2, 1, 2], [4, 2, 1, 2], [3, 1, 1, 3], [0, 1, 1, 1], [1, 1, 1, 1], [2, 1, 1, 1], [0, 0, 2, 1], [2, 0, 2, 1], [4, 0, 1, 2]];
  const tall = 0.2;
  for (const [c, r, w, d] of rooms.sort((a, b) => b[1] - a[1])) {
    const [a, b, n, f] = [x0 + c * cell, x0 + (c + w) * cell, zz + r * deep, zz + (r + d) * deep];
    const on = lit && c === 1 && r === 2;
    body.append(s.fill([[a, y + 0.02, n], [b, y + 0.02, n], [b, y + 0.02, f], [a, y + 0.02, f]], on ? "flame" : "paper"), s.face([[a, y, f], [b, y, f], [b, y + tall, f], [a, y + tall, f]], "wall-side", 0, "fine"), s.face([[a, y, n], [a, y, f], [a, y + tall, f], [a, y + tall, n]], "wall", 0, "fine"));
  }
  body.append(s.face([[x0, y, zz], [x0 + 5 * cell, y, zz], [x0 + 5 * cell, y + tall * 0.6, zz], [x0, y + tall * 0.6, zz]], "wall", 0, "fine"));
  const pawn = (c, r) => { const [a, b] = s.P([x0 + c * cell, y + 0.03, zz + r * deep]); const k = s.size(zz + r * deep) * 0.1; return draw("path", { class: "pal-s-bucket", d: `M${t(a - k * 0.7)} ${t(b)}l${t(k * 0.4)} ${t(-k * 1.6)}h${t(k * 0.6)}l${t(k * 0.4)} ${t(k * 1.6)}zM${t(a)} ${t(b - k * 1.4)}m${t(-k * 0.5)} ${t(-k * 0.5)}a${t(k * 0.5)} ${t(k * 0.5)} 0 1 0 ${t(k)} 0a${t(k * 0.5)} ${t(k * 0.5)} 0 1 0 ${t(-k)} 0z` }); };
  body.append(pawn(1.5, 2.7), pawn(4.5, 2.7), pawn(0.5, 1.3), pawn(3, 0.35), pawn(-0.05, 0));
  svg.push(body);
  if (there.has("drawer")) svg.push(s.part("drawer", [s.box(-0.5, 0.5, y - 0.36, y - 0.12, z0 - 0.45, z0, "wood"), s.flat(-0.4, 0.4, z0 - 0.4, z0 - 0.04, y - 0.11), s.writing(-0.3, 0.3, z0 - 0.38, z0 - 0.06, y - 0.1, 4)]));

  // A box on a stool.
  if (there.has("cylinder")) {
    svg.push(s.box(2.3, 2.95, 0.6, 0.67, 2.7, 3.2), s.box(2.34, 2.41, 0, 0.6, 2.72, 2.8), s.box(2.84, 2.91, 0, 0.6, 2.72, 2.8));
    svg.push(s.part("cylinder", [s.box(2.4, 2.84, 0.67, 1.12, 2.75, 3.1, "copper"), s.face([[2.46, 0.78, 2.74], [2.78, 0.78, 2.74], [2.78, 0.98, 2.74], [2.46, 0.98, 2.74]], "paper", 0, "fine")]));
  }
  svg.push(s.lamp(0, 3, 0.75, true));
  return svg;
}
