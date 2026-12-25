// VI, the Porter's Lodge: small and tidy. One door ahead, one on your right.
import { draw } from "../ui/dom.js";
import { handle, handleSize } from "./key.js";
import { sketch } from "./sketch.js";

export function lodge({ doors, warm, powered, puzzles, spill }) {
  const s = sketch({ w: 4, d: 3.7, h: 3.1, seed: 31 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ boards: 9 })];
  for (const [name, wall, from] of [["door-1", "back", 2.55], ["door-0", "right", 1.15]]) {
    if (spill === name) svg.push(s.spill(wall, from));
    svg.push(draw("g", { "data-part": name }, s.door(wall, from, doors[name])));
  }
  svg.push(draw("g", { "data-part": "radiator" }, s.radiator("left", 0.85, 1.0, warm)));

  // The key board: seven hooks, six keys, each handle cut to a shape.
  const board = draw("g", { "data-part": "keys" }, [s.face(s.pane("back", 0.28, 2.18, 1.42, 2.42, -0.06), "wood", 1), s.lines(s.outline(s.pane("back", 0.36, 2.1, 1.5, 2.34, -0.06)), "fine")]);
  const hung = puzzles.keys.split(" ");
  for (let i = 0; i < 7; i++) {
    const [x, y] = s.P(s.on("back", 0.52 + i * 0.236, 2.22, -0.08));
    board.append(draw("circle", { class: i === 6 ? "pal-s-brass" : "pal-s-knob is-dull", cx: t(x), cy: t(y), r: i === 6 ? 2.6 : 2 }));
    if (i === 6) continue;
    const [wide, high] = handleSize(hung[i]);
    const u = 6;
    board.append(draw("path", { class: "pal-s-line", d: `M${t(x)} ${t(y + 3 + high * u)}V${t(y + 28)}m0 -5h4m-4 5h4` }), draw("path", { class: "pal-s-key", d: handle(hung[i], u), transform: `translate(${t(x - (wide * u) / 2)} ${t(y + 3)})` }));
  }
  svg.push(board);

  // The counter, with one drawer that matters.
  const [z0, z1, top] = [2.35, 3.25, 0.98];
  svg.push(s.box(-1.9, 0.25, 0, top, z0, z1, "wood"));
  const front = (a, b, c, e) => [[a, c, z0], [b, c, z0], [b, e, z0], [a, e, z0]];
  svg.push(s.lines([s.outline(front(-1.8, -0.85, 0.12, 0.6)), s.outline(front(-0.75, 0.15, 0.12, 0.6)), s.outline(front(-0.75, 0.15, 0.68, 0.9))], "fine"));
  // Once the keys hang right, it stands open by a hand's width.
  const out = puzzles.keys === "furnace dynamo refectory laboratory darkroom records" ? 0.3 : 0;
  const drawer = draw("g", { "data-part": "drawer" });
  if (out) drawer.append(
    s.face([[-1.8, 0.92, z0 - out], [-0.85, 0.92, z0 - out], [-0.85, 0.92, z0], [-1.8, 0.92, z0]], "coal"),
    s.face([[-1.7, 0.93, z0 - out + 0.04], [-1.0, 0.93, z0 - out + 0.04], [-1.0, 0.93, z0], [-1.7, 0.93, z0]], "paper", 0, "fine"),
    s.face([[-0.85, 0.66, z0 - out], [-0.85, 0.66, z0], [-0.85, 0.92, z0], [-0.85, 0.92, z0 - out]], "wood-side"),
  );
  drawer.append(s.face(front(-1.8, -0.85, 0.66, 0.92).map(([x, y, z]) => [x, y, z - out]), "wood-top"));
  const [hx, hy] = s.P([-1.32, 0.79, z0 - out]);
  drawer.append(draw("path", { class: "pal-s-brassline", d: `M${t(hx - 8)} ${t(hy - 1)}q8 7 16 0` }));
  svg.push(drawer);

  // On it: the porter's card, a kettle, a cup.
  svg.push(draw("g", { "data-part": "card" }, [s.flat(-0.62, 0.05, z0 + 0.08, z0 + 0.62, top + 0.01, "paper", -0.05), s.writing(-0.55, -0.05, z0 + 0.14, z0 + 0.58, top + 0.012, 4)]));
  const [kx, ky] = s.P([-1.35, top, z0 + 0.45]);
  svg.push(draw("g", {}, [
    draw("path", { class: "pal-s-shade", d: `M${t(kx - 13)} ${t(ky)}q-3 -16 7 -19h12q10 3 7 19z` }),
    draw("path", { class: "pal-s-line", d: `M${t(kx + 13)} ${t(ky - 9)}l9 -7m-22 -3q0 -5 0 -5M${t(kx - 7)} ${t(ky - 19)}q7 -15 14 0` }),
    draw("path", { class: "pal-s-china", d: `M${t(kx + 28)} ${t(ky + 4)}v-8h9v8q-4 2 -9 0zM${t(kx + 37)} ${t(ky - 2)}q4 1 0 4` }),
  ]));

  // A chair, pushed back as if he'd only just got up.
  const c = { x: 0.62, z: 1.35 };
  svg.push(draw("g", {}, [
    s.box(c.x, c.x + 0.05, 0, 1.02, c.z + 0.45, c.z + 0.5), s.box(c.x + 0.45, c.x + 0.5, 0, 1.02, c.z + 0.45, c.z + 0.5),
    s.box(c.x, c.x + 0.5, 0.8, 0.98, c.z + 0.46, c.z + 0.49),
    s.box(c.x, c.x + 0.05, 0, 0.46, c.z, c.z + 0.05), s.box(c.x + 0.45, c.x + 0.5, 0, 0.46, c.z, c.z + 0.05),
    s.box(c.x, c.x + 0.5, 0.44, 0.5, c.z, c.z + 0.5),
  ]));
  svg.push(draw("g", { "data-part": "lamp" }, s.pendant(0, 1.6, 0.45, powered)));
  return svg;
}
