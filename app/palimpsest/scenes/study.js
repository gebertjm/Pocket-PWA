// XI, the Director's Study: long, with the cupboard in the far part of the wall
// on your left. One door, on your right.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function study(state) {
  const { puzzles } = state;
  const s = sketch({ w: 5, d: 6, h: 3.5, seed: 191 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ boards: 11 })];
  svg.push(...s.doors(state, { "door-0": ["right", 3.6, { wide: 1.15 }] }));

  // Books across the end of the room.
  svg.push(s.face(s.pane("back", 1.0, 4.1, 0.02, 2.75, -0.3), "wood", 1));
  for (let r = 0; r < 5; r++) {
    svg.push(s.fill(s.pane("back", 1.1, 4.0, 0.12 + r * 0.52, 0.56 + r * 0.52, -0.31), "shade"));
    for (let x = 1.12; x < 3.84;) { const w = 0.08 + Math.abs(s.wob(0.07)); const tall = 0.3 + Math.abs(s.wob(0.12)); svg.push(s.face(s.pane("back", x, x + w, 0.12 + r * 0.52, 0.12 + r * 0.52 + tall, -0.32), ["book-red", "wood", "paper", "sand", "iron"][Math.floor(Math.abs(s.wob(5))) % 5], 0, "fine")); x += w + (s.wob() > 0.8 ? 0.16 : 0.008); }
  }

  // The cupboard, open: a decanter, two glasses, and what is behind them.
  const cup = s.part("cupboard", [s.face(s.pane("left", 2.75, 4.6, 0.95, 2.2, -0.02), "trim", 2), s.fill(s.pane("left", 2.87, 4.48, 1.05, 2.1, -0.03), "coal")]);
  if (puzzles.leave === "left") cup.append(s.face(s.pane("left", 3.6, 4.4, 1.06, 1.8, -0.035), "wood", 0, "fine"));
  else cup.append(s.face(s.pane("left", 3.65, 4.35, 1.5, 1.95, -0.035), "paper", 0, "fine"));
  cup.append(s.face(s.pane("left", 4.62, 5.7, 1.0, 2.15, -0.06), "leaf"));
  const [bx, by] = s.P(s.on("left", 3.15, 1.06, -0.1));
  cup.append(draw("path", { class: "pal-s-honey", d: `M${t(bx - 6)} ${t(by)}v-12l4 -6v-7h5v7l4 6v12z` }), draw("path", { class: "pal-s-line", d: `M${t(bx - 6)} ${t(by)}v-12l4 -6v-7h5v7l4 6v12zM${t(bx + 10)} ${t(by + 1)}h6m-3 0v-6m-3 -6h6q0 6 -3 6t-3 -6` }));
  svg.push(cup);

  // An armchair in the far corner.
  svg.push(s.part("chair", [s.box(-2.1, -1.2, 0.1, 0.5, 4.5, 5.4, "book-red"), s.box(-2.1, -1.2, 0.5, 1.2, 5.2, 5.4, "book-red"), s.box(-2.13, -1.95, 0.5, 0.76, 4.5, 5.3, "book-red"), s.box(-1.35, -1.17, 0.5, 0.76, 4.5, 5.3, "book-red")]));
  svg.push(s.lamp(0.1, 3.4, 0.7, true));

  // The desk.
  const [z0, z1, y] = [1.15, 1.95, 0.88];
  svg.push(s.part("desk", [s.table(-0.35, 1.55, z0, z1, y), s.box(1.0, 1.5, 0.3, y - 0.12, z0 + 0.04, z1 - 0.1)]));
  svg.push(s.part("diary", [s.flat(0.0, 0.62, z0 + 0.14, z1 - 0.1, y + 0.02, "paper", 0.05), s.writing(0.09, 0.56, z0 + 0.2, z1 - 0.16, y + 0.03, 6)]));
  const [ix, iy] = s.P([1.12, y, z0 + 0.42]);
  svg.push(draw("path", { class: "pal-s-iron pal-s-edge", d: `M${t(ix - 9)} ${t(iy)}v-9h6v-4h6v4h6v9z` }), draw("path", { class: "pal-s-line", d: `M${t(ix + 2)} ${t(iy - 12)}l13 -26` }));
  return svg;
}
