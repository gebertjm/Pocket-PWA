// X, the Laboratory: a long bench, and no windows. A door ahead on the right,
// and one behind you.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function laboratory(state) {
  const { powered, puzzles, pockets, there } = state;
  const s = sketch({ w: 7, d: 6.6, h: 3.9, seed: 83 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ tiles: 10, dado: 1.3 })];
  svg.push(...s.doors(state, { "door-1": ["back", 4.9, { wide: 1.2 }] }));

  // The blackboard: a square, an arrow, and the same square.
  const board = s.part("board", [s.face(s.pane("back", 1.1, 4.3, 1.45, 3.05, -0.05), "wood", 1), s.fill(s.pane("back", 1.2, 4.2, 1.55, 2.95, -0.06), "slate")]);
  const chalk = (list) => s.lines(list.map(([a, b, c, e]) => s.stroke(s.on("back", a, b, -0.07), s.on("back", c, e, -0.07))), "chalk");
  const square = (x, y) => [[x, y, x + 0.5, y], [x + 0.5, y, x + 0.5, y + 0.5], [x + 0.5, y + 0.5, x, y + 0.5], [x, y + 0.5, x, y]];
  board.append(chalk([...square(1.5, 2.2), ...square(3.2, 2.2), [2.2, 2.45, 2.95, 2.45], [2.95, 2.45, 2.8, 2.55], [2.95, 2.45, 2.8, 2.35], [1.5, 1.85, 2.5, 1.85], [2.62, 1.85, 3.7, 1.85]]));
  board.append(s.hatch(12, (k) => [s.on("back", 3.1 + k * 0.9, 2.1, -0.07), s.on("back", 3.3 + k * 0.7, 2.8, -0.07)], "chalk is-rubbed"));
  svg.push(board);

  // Jars on a shelf along the left wall. The stuff in them doesn't fit them.
  const jars = s.part("jars", s.face([s.on("left", 2.6, 1.75), s.on("left", 6.2, 1.75), s.on("left", 6.2, 1.75, -0.32), s.on("left", 2.6, 1.75, -0.32)], "wood-top", 1));
  [2.85, 3.55, 4.25, 4.95, 5.65].forEach((z, i) => {
    const [x, y] = s.P(s.on("left", z, 1.77, -0.18));
    const k = s.size(z);
    const [w, h] = [k * 0.13, k * 0.42];
    jars.append(
      draw("path", { class: "pal-s-glass", d: `M${t(x - w)} ${t(y)}v${t(-h * 0.8)}q0 ${t(-h * 0.2)} ${t(w * 0.5)} ${t(-h * 0.2)}h${t(w)}q${t(w * 0.5)} 0 ${t(w * 0.5)} ${t(h * 0.2)}v${t(h * 0.8)}z` }),
      draw("path", { class: i % 2 ? "pal-s-wood" : "pal-s-lump", d: [`M${t(x - w * 0.75)} ${t(y - 1)}l${t(w * 0.75)} ${t(-h * 0.6)} ${t(w * 0.75)} ${t(h * 0.6)}z`, `M${t(x - w * 0.8)} ${t(y - 1)}v${t(-h * 0.3)}h${t(w * 0.6)}v${t(-h * 0.25)}h${t(w * 0.4)}v${t(h * 0.25)}h${t(w * 0.6)}v${t(h * 0.3)}z`, `M${t(x - w * 0.7)} ${t(y - 1)}a${t(w * 0.7)} ${t(h * 0.3)} 0 1 1 ${t(w * 1.4)} 0z`][i % 3] }),
      draw("rect", { class: "pal-s-shade", x: t(x - w * 0.7), y: t(y - h - 2.5), width: t(w * 1.4), height: 3.5, rx: 1 }),
    );
  });
  svg.push(jars);
  // Another room's cupboard, come through the wall below the shelf.
  if (there.has("cupboard")) {
    const hole = s.part("cupboard", [s.face(s.pane("left", 4.75, 6.1, 0.98, 1.66, -0.02), "trim", 2), s.fill(s.pane("left", 4.85, 6.0, 1.04, 1.6, -0.03), "coal")]);
    hole.append(s.face([s.on("left", 6.0, 1.04, -0.03), s.on("left", 6.0, 1.6, -0.03), s.on("left", 6.2, 1.6, -0.75), s.on("left", 6.2, 1.04, -0.75)], "leaf"));
    hole.append(s.face(s.pane("left", 5.1, 5.6, 1.08, 1.38, -0.05), "paper", 0, "fine"));
    svg.push(hole);
  }
  svg.push(s.lamp(-0.4, 3.4, 0.8, powered));

  // The enlarger, in the far right corner: a tin lantern on a post, pointed at
  // the wall. Only where there is a plate for it (content/below-scenes.js).
  if (there.has("enlarger")) {
    const [ex, ey] = s.P([2.62, 0.95, 4.2]);
    const k = s.size(4.2);
    const seen = puzzles.enlarge === "seen";
    const post = s.part("enlarger", [s.box(2.2, 3.2, 0, 0.95, 4.0, 4.8, "wood")]);
    if (powered) post.append(s.fill(s.pane("right", 0.55, 1.6, 1.35, 2.5, -0.02), "white"));
    if (powered && seen) post.append(s.lines(s.outline(s.pane("right", 0.7, 1.45, 1.5, 2.35, -0.03)), "fine"), s.fill(s.pane("right", 0.85, 1.05, 1.55, 2.0, -0.03), "coal"), s.fill(s.pane("right", 1.15, 1.32, 1.55, 1.9, -0.03), "coal"));
    post.append(
      draw("path", { class: "pal-s-bold", d: `M${t(ex - k * 0.2)} ${t(ey)}v${t(-k * 1.2)}M${t(ex - k * 0.34)} ${t(ey)}h${t(k * 0.3)}` }),
      draw("path", { class: "pal-s-iron pal-s-edge", d: `M${t(ex - k * 0.2)} ${t(ey - k * 1.02)}v${t(-k * 0.42)}h${t(k * 0.07)}v${t(-k * 0.1)}h${t(k * 0.14)}v${t(k * 0.1)}h${t(k * 0.07)}v${t(k * 0.42)}z` }),
      draw("path", { class: "pal-s-brass pal-s-edge", d: `M${t(ex + k * 0.08)} ${t(ey - k * 1.32)}l${t(k * 0.16)} ${t(k * 0.03)}v${t(k * 0.13)}l${t(-k * 0.16)} ${t(k * 0.03)}z` }),
    );
    svg.push(post);
    svg.push(s.part("steady", s.notice("right", 2.3, 0.95, 1.2, 1.95, 5)));
  }

  // The bench across the room.
  const [z0, z1, top] = [1.6, 2.75, 0.96];
  svg.push(s.box(-2.3, 2.5, 0, top - 0.1, z0 + 0.15, z1, "wood"), s.box(-2.45, 2.65, top - 0.1, top, z0, z1, "stone"));
  const front = (a, b, c, e) => s.outline([[a, c, z0 + 0.15], [b, c, z0 + 0.15], [b, e, z0 + 0.15], [a, e, z0 + 0.15]]);
  svg.push(s.lines([0, 1, 2, 3].flatMap((i) => [front(-2.2 + i * 1.17, -1.13 + i * 1.17, 0.12, 0.52), front(-2.2 + i * 1.17, -1.13 + i * 1.17, 0.58, 0.8)]), "fine"));

  // A drying rack: pegs in two rows, and one plate in black paper.
  const rack = s.part("rack", s.box(0.95, 2.25, top, top + 0.08, 1.95, 2.45, "wood"));
  for (let i = 0; i < 6; i++) {
    const x = 1.05 + i * 0.2;
    if (i === 2 && !pockets.includes("negative")) {
      rack.append(s.face([[x - 0.12, top + 0.09, 2.2], [x + 0.42, top + 0.09, 2.2], [x + 0.42, top + 0.74, 2.24], [x - 0.12, top + 0.74, 2.24]], "coal", 1), s.lines([s.stroke([x - 0.02, top + 0.58, 2.2], [x + 0.2, top + 0.58, 2.2]), s.stroke([x - 0.02, top + 0.5, 2.2], [x + 0.28, top + 0.5, 2.2])], "chalk"));
    }
    rack.append(s.lines([s.stroke([x, top + 0.08, 2.0], [x, top + 0.3, 2.0]), s.stroke([x, top + 0.08, 2.4], [x, top + 0.3, 2.4])]));
  }
  svg.push(rack);

  // The lamp with purple glass, on an arm over the bench.
  const under = puzzles.lamp === "seen";
  const [bx, by] = s.P([-1.75, top, 2.2]);
  const [hx, hy] = s.P([-0.85, top + 0.78, 2.1]);
  const [px, py] = s.P([-0.85, top, 2.1]);
  const bench = s.part("benchlamp");
  if (powered) bench.append(draw("path", { class: "pal-s-violet", d: `M${t(hx - 13)} ${t(hy + 6)}L${t(px - 42)} ${t(py + 5)}q42 13 84 0L${t(hx + 13)} ${t(hy + 6)}z` }));
  if (under) {
    bench.append(s.flat(-1.2, -0.45, 1.85, 2.35, top + 0.01, powered ? "slate" : "paper", 0.02));
    bench.append(s.lines([2.25, 2.17, 1.98].map((z) => s.stroke([-1.05, top + 0.015, z], [-0.65, top + 0.015, z])), powered ? "chalk" : "fine"), s.lines(s.stroke([-1.1, top + 0.015, 2.07], [-0.55, top + 0.015, 2.07]), powered ? "shine" : "bold"));
  }
  bench.append(
    draw("path", { class: "pal-s-shade", d: `M${t(bx - 15)} ${t(by + 3)}q0 -7 15 -7t15 7q-15 6 -30 0z` }),
    draw("path", { class: "pal-s-brassline", d: `M${t(bx)} ${t(by - 3)}L${t(bx - 6)} ${t(by - 44)}L${t(hx)} ${t(hy - 9)}` }),
    draw("circle", { class: "pal-s-knob", cx: t(bx - 6), cy: t(by - 44), r: 3 }),
    draw("path", { class: "pal-s-purple", d: `M${t(hx - 15)} ${t(hy + 6)}q2 -15 15 -16t15 16q-15 5 -30 0z` }),
  );
  svg.push(bench);
  return svg;
}
