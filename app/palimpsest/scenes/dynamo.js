// V, the Dynamo Room: a machine, and the board that wakes it. A door ahead, one
// on your left and one behind you.
import { draw } from "../ui/dom.js";
import { sketch } from "./sketch.js";

export function dynamo({ doors, warm, powered, puzzles, spill }) {
  const s = sketch({ w: 4.8, d: 5.6, h: 3.6, seed: 71 });
  const t = (v) => v.toFixed(1);
  const svg = [s.shell({ tiles: 6, dado: 0 }), s.bricks("left", 0.6, 3.4, 0.3, 3.1, 16), s.bricks("right", 0.4, 4.6, 0.3, 3.2, 26), s.bricks("back", 1.6, 4.7, 0.2, 1, 9)];
  for (const [name, wall, from] of [["door-1", "back", 0.32], ["door-2", "left", 3.75]]) {
    if (spill === name) svg.push(s.spill(wall, from));
    svg.push(draw("g", { "data-part": name }, s.door(wall, from, doors[name])));
  }

  // The switchboard: slate, three knife switches, and a dial over them.
  const state = puzzles.dynamo;
  const down = { main: ["main", "running"], lamps: ["running"], field: ["field", "main", "running"] };
  const board = draw("g", { "data-part": "board" }, [s.face(s.pane("back", 2.28, 4.5, 1.62, 3.08, -0.08), "coal", 1), s.lines(s.outline(s.pane("back", 2.36, 4.42, 1.69, 3.01, -0.08)), "fine")]);
  ["main", "lamps", "field"].forEach((name, i) => {
    const [x, y] = s.P(s.on("back", 2.78 + i * 0.61, 1.87, -0.1));
    const shut = warm && down[name].includes(state);
    board.append(
      draw("rect", { class: "pal-s-paper", x: t(x - 8), y: t(y - 22), width: 16, height: 27, rx: 1.5 }),
      draw("path", { class: "pal-s-brassline", d: `M${t(x)} ${t(y)}${shut ? "v-17" : "l9 -13"}` }),
      draw("circle", { class: "pal-s-knob", cx: t(shut ? x : x + 9), cy: t(y - (shut ? 18 : 14)), r: 2.6 }),
      draw("circle", { class: "pal-s-knob is-dull", cx: t(x), cy: t(y), r: 1.6 }),
    );
  });
  const [gx, gy] = s.P(s.on("back", 3.39, 2.74, -0.1));
  const lean = powered ? 6 : warm && state !== "idle" ? 1 : -7;
  board.append(draw("circle", { class: "pal-s-china", cx: t(gx), cy: t(gy), r: 9.5 }), draw("path", { class: "pal-s-heat", d: `M${t(gx)} ${t(gy + 4)}L${t(gx + lean)} ${t(gy - 5)}` }));
  svg.push(board);

  // Gloves on a nail.
  const [nx, ny] = s.P(s.on("back", 1.88, 2.1, -0.05));
  svg.push(draw("g", { "data-part": "gloves" }, [
    draw("circle", { class: "pal-s-knob is-dull", cx: t(nx), cy: t(ny), r: 1.5 }),
    ...[-4, 4].map((dx, i) => draw("path", { class: i ? "pal-s-shade" : "pal-s-lump", d: `M${t(nx)} ${t(ny)}l${dx - 3} 6v13l-1 5 1 6 6 1 2 -7 2 -3 -2 -2 -1 -13z` })),
  ]));

  // The steam pipe: in from the right, down, and into the machine.
  const pipe = (points) => { const d = points.map((p, i) => `${i ? "L" : "M"}${s.P(p).map(t).join(" ")}`).join(""); return [draw("path", { class: "pal-s-line", "stroke-width": 11, d }), draw("path", { class: "pal-s-pipe", "stroke-width": 8.4, d })]; };
  const pipework = draw("g", { "data-part": "pipe" }, pipe([[2.4, 2.75, 3], [2.06, 2.75, 3], [2.06, 0.7, 3], [1.5, 0.7, 3]]));
  const [vx, vy] = s.P([2.06, 1.65, 3]);
  pipework.append(draw("circle", { class: "pal-s-heat", cx: t(vx), cy: t(vy), r: 9 }), draw("path", { class: "pal-s-heat", d: `M${t(vx - 9)} ${t(vy)}h18M${t(vx)} ${t(vy - 9)}v18` }));
  if (warm) for (const dy of [-34, 22]) pipework.append(draw("path", { class: "pal-s-faint", d: `M${t(vx + 9)} ${t(vy + dy)}q5 -5 1 -10t2 -10` }));
  svg.push(pipework);

  // The dynamo, face on: a flywheel, a belt, and the coils round the armature.
  const z = 2.4;
  const k = 372 / (z + 3.5);
  const ring = (x, y, r, cls) => { const [cx, cy] = s.P([x, y, z]); return draw("circle", { class: cls, cx: t(cx), cy: t(cy), r: t(r * k) }); };
  const machine = draw("g", { "data-part": "dynamo" });
  const [wx, wy] = s.P([-1.0, 0.98, z]);
  const [ax, ay] = s.P([0.72, 1.02, z]);
  machine.append(s.box(-1.75, 1.7, 0, 0.36, z, 4.1, "stone"));
  machine.append(ring(-1.0, 0.98, 0.72, "pal-s-lump"), ring(-1.0, 0.98, 0.6, "pal-s-shade"));
  if (powered) {
    // Too fast to see its spokes.
    for (const r of [0.5, 0.38, 0.26]) machine.append(draw("path", { class: "pal-s-fine", d: [20, 140, 260].map((a) => { const p = (b) => `${t(wx + Math.cos((b * Math.PI) / 180) * r * k)} ${t(wy + Math.sin((b * Math.PI) / 180) * r * k)}`; return `M${p(a + r * 90)}A${t(r * k)} ${t(r * k)} 0 0 1 ${p(a + 80 + r * 90)}`; }).join("") }));
  } else {
    machine.append(draw("path", { class: "pal-s-bold", d: [0, 60, 120].map((a) => { const [c, q] = [Math.cos((a * Math.PI) / 180) * 0.6 * k, Math.sin((a * Math.PI) / 180) * 0.6 * k]; return `M${t(wx - c)} ${t(wy - q)}L${t(wx + c)} ${t(wy + q)}`; }).join("") }));
  }
  machine.append(ring(-1.0, 0.98, 0.12, "pal-s-brass"));
  machine.append(s.box(0.05, 1.42, 0.36, 1.72, z, 4, "iron"));
  // The coils: four, wound with copper.
  machine.append(ring(0.72, 1.02, 0.6, "pal-s-coal pal-s-edge"));
  for (const a of [45, 135, 225, 315]) {
    const [cx, cy] = [ax + Math.cos((a * Math.PI) / 180) * 0.41 * k, ay + Math.sin((a * Math.PI) / 180) * 0.41 * k];
    const coil = draw("g", { transform: `translate(${t(cx)} ${t(cy)}) rotate(${a})` }, [draw("rect", { class: "pal-s-copper", x: -8, y: -9.5, width: 16, height: 19, rx: 2 }), draw("path", { class: "pal-s-fine", d: "M-5 -9.5v19M-2 -9.5v19M1 -9.5v19M4 -9.5v19" })]);
    machine.append(coil);
  }
  machine.append(ring(0.72, 1.02, 0.23, "pal-s-shade"), ring(0.72, 1.02, 0.1, "pal-s-brass"));
  if (powered) machine.append(draw("path", { class: "pal-s-spark", d: `M${t(ax - 17)} ${t(ay)}l-4 -3 2 5 -4 0M${t(ax + 17)} ${t(ay)}l4 3 -2 -5 4 0` }));
  // The belt runs behind the housing.
  machine.insertBefore(draw("path", { class: "pal-s-belt", d: `M${t(wx)} ${t(wy - 0.72 * k)}L${t(ax)} ${t(ay - 0.34 * k)}M${t(wx)} ${t(wy + 0.72 * k)}L${t(ax)} ${t(ay + 0.34 * k)}` }), machine.children[3]);
  svg.push(machine);

  svg.push(draw("g", { "data-part": "plate" }, [s.face([[-0.35, 0.08, z], [0.4, 0.08, z], [0.4, 0.29, z], [-0.35, 0.29, z]], "brass"), s.lines([s.stroke([-0.26, 0.21, z - 0.01], [0.3, 0.21, z - 0.01]), s.stroke([-0.26, 0.14, z - 0.01], [0.12, 0.14, z - 0.01])], "fine")]));
  svg.push(draw("g", { "data-part": "lamp" }, s.pendant(0.3, 1.7, 0.55, powered)));
  return svg;
}
