// XXXIV, the Drawing Floor: bare boards, chalked over, and daylight from two
// windows ahead and one on the right. The door is behind you.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function drafting(state) {
  const { pockets, puzzles } = state;
  const s = sketch({ w: 7, d: 6.6, h: 3.9, seed: 370 });
  const svg = [s.shell({ boards: 10, dado: 0 })];
  const glass = s.windows(state, { "window-0": ["back", 0.95, 1.7, 1.0, 3.2], "window-1": ["back", 4.35, 1.7, 1.0, 3.2], "window-2": ["right", 0.5, 1.5, 1.0, 3.2] }, 2.4);
  svg.push(s.part("windows", s.lines([0.75, 4.15].map((x) => s.outline(s.pane("back", x, x + 2.1, 0.78, 3.42, -0.02))), "fine")), ...glass);

  // Chalk: the house, drawn over and over.
  const on = (x0, x1, z0, z1) => s.outline([[x0, 0.01, z0], [x1, 0.01, z0], [x1, 0.01, z1], [x0, 0.01, z1]]);
  svg.push(s.lines([on(-3.1, -1.9, 4.4, 5.9), on(-1.9, -0.7, 4.4, 5.2), on(-0.7, 0.5, 4.4, 5.9), on(0.5, 2.9, 4.5, 5.3), on(1.5, 2.9, 5.3, 6.1), on(-3.1, -2.1, 2.9, 4.0), on(-3.3, -2.3, 2.7, 3.8), s.stroke([-3.2, 0.01, 4.2], [3.1, 0.01, 4.25])], "chalk"));
  const rules = s.part("rules", s.fill([[1.15, 0.01, 2.1], [2.75, 0.01, 2.1], [2.75, 0.01, 3.6], [1.15, 0.01, 3.6]], "shade"));
  let words = "";
  for (let i = 0; i < 6; i++) words += s.stroke([1.3, 0.02, 3.42 - i * 0.22], [2.0 + ((i * 37) % 10) / 16, 0.02, 3.42 - i * 0.22]);
  rules.append(s.lines([words, s.stroke([1.3, 0.02, 2.2], [2.5, 0.02, 2.2])], "chalk"));
  svg.push(rules, s.lamp(0, 3.2, 0.9, true));

  // The sheet, or the paler square that it leaves.
  const gone = pockets.includes("first") || puzzles.stow === "stowed";
  const [x0, x1, z0, z1] = [-1.75, 0.85, 1.35, 3.1];
  const pins = [[x0 + 0.06, z0 + 0.06], [x1 - 0.06, z0 + 0.06], [x1 - 0.06, z1 - 0.06], [x0 + 0.06, z1 - 0.06]].map(([x, z]) => { const [cx, cy] = s.P([x, 0.03, z]); return draw("circle", { class: "pal-s-brass pal-s-edge", cx: cx.toFixed(1), cy: cy.toFixed(1), r: 3 }); });
  svg.push(s.part("sheet", [gone ? s.fill([[x0, 0.01, z0], [x1, 0.01, z0], [x1, 0.01, z1], [x0, 0.01, z1]], "shade") : s.flat(x0, x1, z0, z1, 0.02), ...pins]));

  // A pair of steps, to see it from above.
  const steps = s.part("stool");
  for (let i = 2; i >= 0; i--) steps.append(s.box(-3.0, -2.2, 0, 0.35 * (i + 1), 1.5 + i * 0.3, 1.82 + i * 0.3, "wood"));
  svg.push(steps);
  return svg;
}
