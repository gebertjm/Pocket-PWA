// Draws the inside of a room as an architect's sketch, in one-point
// perspective. A scene gives sizes in metres and says what stands where; this
// works out the lines, so doors and furniture always agree with each other.
//
// Room coordinates: x to the right (0 in the middle), y up, z away from you.
import { draw } from "../ui/dom.js";

export const WIDE = 400;
export const HIGH = 440;
const EYE = [0, 1.8, -3.5];
const F = 372;
const [CX, CY] = [200, 212];

// Lamp and sun light, fading out.
const stops = (list) => list.map((o, i) => draw("stop", { offset: i / (list.length - 1), "stop-color": "#ffd870", "stop-opacity": o }));

export function sketch({ w = 4, d = 4, h = 3.4, seed = 1 }) {
  // The hand's small wobble, the same every time.
  let n = seed * 7919;
  const wob = (k = 1) => { n = (n * 16807) % 2147483647; return ((n % 1000) / 500 - 1) * k; };

  const P = ([x, y, z]) => { const s = F / Math.max(0.4, z - EYE[2]); return [CX + (x - EYE[0]) * s, CY - (y - EYE[1]) * s]; };
  const t = (v) => Math.round(v * 10) / 10;
  const pt = (p) => `${t(p[0])} ${t(p[1])}`;

  // One pencil stroke. `over` lets it run past its ends, as a drafter's does.
  function stroke(a, b, over = 0) {
    const [p, q] = [P(a), P(b)];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const [ux, uy] = [(q[0] - p[0]) / len, (q[1] - p[1]) / len];
    const from = [p[0] - ux * over, p[1] - uy * over];
    const to = [q[0] + ux * over, q[1] + uy * over];
    const bow = wob(Math.min(1.1, len / 90));
    return `M${pt(from)}Q${pt([(p[0] + q[0]) / 2 - uy * bow, (p[1] + q[1]) / 2 + ux * bow])} ${pt(to)}`;
  }

  const area = (points) => `M${points.map((p) => pt(P(p))).join("L")}Z`;
  const outline = (points, over = 0) => points.map((p, i) => stroke(p, points[(i + 1) % points.length], over)).join("");

  const api = {
    w, d, h, P, stroke, area, outline, wob,
    fill: (points, cls) => draw("path", { class: `pal-s-${cls}`, d: area(points) }),
    lines: (d_, cls = "line") => draw("path", { class: `pal-s-${cls}`, d: Array.isArray(d_) ? d_.join("") : d_ }),
    // A filled shape with a drawn edge.
    face: (points, cls, over = 0, line = "line") => draw("g", {}, [api.fill(points, cls), api.lines(outline(points, over), line)]),

    // A point on a wall, seen from inside: `s` along it from the left, `y` up,
    // `out` through it. The back wall is "N" of the drawing, not of the plan.
    on(wall, s, y, out = 0) {
      if (wall === "back") return [s - w / 2, y, d + out];
      if (wall === "left") return [-w / 2 - out, y, s];
      return [w / 2 + out, y, d - s];
    },
    pane: (wall, s0, s1, y0, y1, out = 0) => [api.on(wall, s0, y0, out), api.on(wall, s1, y0, out), api.on(wall, s1, y1, out), api.on(wall, s0, y1, out)],

    // Strokes across a wall or floor for shade: `at(k)` gives each stroke's
    // two ends for k from 0 to 1.
    hatch(count, at, cls = "hatch") {
      let out = "";
      for (let i = 0; i < count; i++) {
        const [a, b] = at((i + 0.5 + wob(0.25)) / count);
        const mix = (k) => a.map((v, j) => v + (b[j] - v) * k);
        out += stroke(mix(Math.max(0, wob(0.09))), mix(1 - Math.abs(wob(0.16))));
      }
      return api.lines(out, cls);
    },

    box(x0, x1, y0, y1, z0, z1, cls = "wood") {
      const top = [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]];
      const front = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]];
      const parts = [];
      if (x0 > 0) parts.push(api.face([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], `${cls}-side`));
      if (x1 < 0) parts.push(api.face([[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], `${cls}-side`));
      if (y1 < EYE[1]) parts.push(api.face(top, `${cls}-top`));
      parts.push(api.face(front, cls));
      return draw("g", {}, parts);
    },
  };

  // The empty room: walls, floor, ceiling, and the lines where they meet.
  api.shell = ({ tiles = 0, boards = 0, dado = 1.05 } = {}) => {
    const near = -1.6;
    const [l, r] = [-w / 2, w / 2];
    const g = draw("g", {}, [
      // In a low room on a tall phone, there is more to see nearer than `near`.
      draw("rect", { class: "pal-s-ceiling", x: -CX * 2, y: -CY * 3, width: CX * 6, height: CY * 4 }),
      draw("rect", { class: "pal-s-floor", x: -CX * 2, y: CY * 1.5, width: CX * 6, height: CY * 4 }),
      api.fill([[l, h, near], [r, h, near], [r, h, d], [l, h, d]], "ceiling"),
      api.fill([[l, 0, near], [r, 0, near], [r, 0, d], [l, 0, d]], "floor"),
      api.fill([[l, 0, near], [l, 0, d], [l, h, d], [l, h, near]], "wall-side"),
      api.fill([[r, 0, near], [r, 0, d], [r, h, d], [r, h, near]], "wall-side"),
      api.fill([[l, 0, d], [r, 0, d], [r, h, d], [l, h, d]], "wall"),
    ]);
    if (tiles) {
      const u = w / tiles;
      let dark = "";
      for (let i = 0; i < tiles; i++) for (let j = -3; j * u < d; j++) {
        if ((i + j) % 2 === 0) continue;
        const [x, z] = [l + i * u, j * u];
        dark += area([[x, 0, z], [x + u, 0, z], [x + u, 0, Math.min(d, z + u)], [x, 0, Math.min(d, z + u)]]);
      }
      g.append(draw("path", { class: "pal-s-tile", d: dark }));
      let joints = "";
      for (let i = 1; i < tiles; i++) joints += stroke([l + i * u, 0, near], [l + i * u, 0, d]);
      for (let j = -2; j * u < d; j++) joints += stroke([l, 0, j * u], [r, 0, j * u]);
      g.append(api.lines(joints, "faint"));
    }
    if (boards) {
      let joints = "";
      for (let i = 1; i < boards; i++) joints += stroke([l + (i * w) / boards, 0, near], [l + (i * w) / boards, 0, d]);
      g.append(api.lines(joints, "faint"));
    }
    // Shade: the side walls towards the back, and the ceiling's far edge.
    g.append(
      api.hatch(34, (k) => [[l, 0.1, d - k * 2.6], [l, h * (1 - k * 0.5), d - k * 2.6]]),
      api.hatch(24, (k) => [[r, 0.1, d - k * 1.8], [r, h * (1 - k * 0.7), d - k * 1.8]]),
      api.hatch(30, (k) => [[l + k * w, h, d], [l + k * w, h, d - 1.3 + k * 0.7]]),
    );
    const edge = [
      stroke([l, 0, d], [r, 0, d], 7), stroke([l, h, d], [r, h, d], 9), stroke([l, 0, d], [l, h, d], 8), stroke([r, 0, d], [r, h, d], 8),
      stroke([l, 0, near], [l, 0, d], 4), stroke([r, 0, near], [r, 0, d], 4), stroke([l, h, near], [l, h, d], 4), stroke([r, h, near], [r, h, d], 4),
    ];
    g.append(api.lines(edge, "bold"));
    // Skirting, cornice and dado rail.
    const rail = (y) => stroke([l, y, near], [l, y, d]) + stroke([l, y, d], [r, y, d]) + stroke([r, y, d], [r, y, near]);
    g.append(api.lines([rail(0.16), rail(h - 0.14), rail(h - 0.24), dado ? rail(dado) + rail(dado + 0.07) : ""], "fine"));
    if (dado) {
      let panels = "";
      const pan = (wall, a, b) => { panels += outline(api.pane(wall, a, b, 0.28, dado - 0.12)); };
      for (let i = 0; i < 4; i++) pan("back", (i * w) / 4 + 0.12, ((i + 1) * w) / 4 - 0.12);
      for (let i = 0; i < 3; i++) { pan("left", d - (i + 1) * 1.1 + 0.1, d - i * 1.1 - 0.1); pan("right", i * 1.1 + 0.1, (i + 1) * 1.1 - 0.1); }
      g.append(api.lines(panels, "faint"));
    }
    return g;
  };

  // A door in a wall, from `s` for `wide`. `state` says what is behind it:
  //   { kind: "shut" }                   nothing stands there
  //   { kind: "wall" }                   another room's wall
  //   { kind: "room", light }            open, onto a room that is
  //                                      "warm", "lit", "powered" or "dark"
  api.door = (wall, s, state, { wide = 1.1, tall = 2.25 } = {}) => {
    const [a, b] = [s, s + wide];
    const pane = (i, y1 = tall - i, out = 0) => api.pane(wall, a + i, b - i, 0, y1, out);
    const g = draw("g", { class: "pal-s-door" });
    const trim = api.face(pane(-0.13, tall + 0.13), "trim", 2);
    trim.classList.add("pal-s-hit"); // the part to tap (ui/scene.js)
    g.append(trim);
    if (state.kind === "shut") {
      g.append(api.face(pane(0), "leaf"));
      let panels = "";
      const mid = (a + b) / 2;
      for (const [p, q] of [[a + 0.12, mid - 0.06], [mid + 0.06, b - 0.12]]) for (const [y0, y1] of [[0.18, 0.95], [1.15, tall - 0.14]]) panels += outline(api.pane(wall, p, q, y0, y1));
      g.append(api.lines(panels, "fine"));
      const [kx, ky] = P(api.on(wall, b - 0.09, 1.05));
      g.append(draw("circle", { class: "pal-s-knob", cx: t(kx), cy: t(ky), r: 2.4 }));
      return g;
    }
    if (state.kind === "wall") {
      g.append(api.fill(pane(0), "brick"));
      let courses = "";
      const rows = 13;
      for (let i = 1; i < rows; i++) courses += stroke(api.on(wall, a, (tall * i) / rows), api.on(wall, b, (tall * i) / rows));
      for (let i = 0; i < rows; i++) for (let k = i % 2 ? 0.2 : 0.4; k < 1; k += 0.4) courses += stroke(api.on(wall, a + wide * k, (tall * i) / rows), api.on(wall, a + wide * k, (tall * (i + 1)) / rows));
      g.append(api.lines(courses, "fine"), api.lines(outline(pane(0))));
      return g;
    }
    // Open: the thickness of the wall, the next room's floor and far wall, and
    // the door itself, swung away.
    const deep = wall === "back" ? 2.2 : 1.3;
    const id = `pal-door-${wall}-${Math.round(s * 10)}`;
    const beyond = draw("g", { "clip-path": `url(#${id})` }, [
      api.fill(pane(0), `beyond is-${state.light}`),
      api.fill([api.on(wall, a - 2, 0), api.on(wall, b + 2, 0), api.on(wall, b + 2, 0, deep), api.on(wall, a - 2, 0, deep)], `beyond-floor is-${state.light}`),
      api.lines([stroke(api.on(wall, a - 2, 0, deep), api.on(wall, b + 2, 0, deep)), stroke(api.on(wall, a - 2, 1.05, deep), api.on(wall, b + 2, 1.05, deep))], "fine"),
    ]);
    if (state.light === "dark") beyond.append(api.hatch(16, (k) => [api.on(wall, a + k * wide, 0.05, 0.3), api.on(wall, a + k * wide, tall, 0.3)]));
    const jamb = 0.2;
    beyond.append(api.face([api.on(wall, a, 0), api.on(wall, a, 0, jamb), api.on(wall, a, tall, jamb), api.on(wall, a, tall)], "trim"));
    beyond.append(api.face([api.on(wall, b, 0), api.on(wall, b, 0, jamb), api.on(wall, b, tall, jamb), api.on(wall, b, tall)], "trim"));
    const swing = (y, k = 1) => (wall === "back" ? api.on(wall, a + 0.05 + 0.3 * k, y, jamb + 0.85 * k) : api.on(wall, wall === "left" ? a + 0.05 + 0.3 * k : b - 0.05 - 0.3 * k, y, jamb + 0.8 * k));
    beyond.append(api.face([swing(0, 0), swing(0), swing(tall - 0.05), swing(tall - 0.05, 0)], "leaf"));
    g.append(draw("clipPath", { id }, draw("path", { d: area(pane(0)) })), beyond, api.lines(outline(pane(0))));
    return g;
  };

  // Light from a door or a window, lying across the floor.
  api.spill = (wall, s, wide = 1.1, into = wall === "back" ? 2.6 : 2.1) => {
    const id = `pal-spill-${wall}-${Math.round(s * 10)}`;
    const [from, to] = [P(api.on(wall, s + wide / 2, 0)), P(api.on(wall, s + wide / 2, 0, -into))];
    const fade = draw("linearGradient", { id, gradientUnits: "userSpaceOnUse", x1: t(from[0]), y1: t(from[1]), x2: t(to[0]), y2: t(to[1]) }, stops([0.75, 0.4, 0]));
    const patch = draw("path", { fill: `url(#${id})`, d: area([api.on(wall, s, 0.01), api.on(wall, s + wide, 0.01), api.on(wall, s + wide + 0.6, 0.01, -into), api.on(wall, s - 0.4, 0.01, -into)]) });
    return draw("g", {}, [fade, patch]);
  };

  // Bricks here and there, as a drafter hints at them.
  api.bricks = (wall, s0, s1, y0, y1, count = 26) => {
    let out = "";
    for (let i = 0; i < count; i++) {
      const s = s0 + (0.5 + wob(0.5)) * (s1 - s0 - 0.36);
      const y = y0 + Math.round((0.5 + wob(0.5)) * ((y1 - y0) / 0.14)) * 0.14;
      out += outline(api.pane(wall, s, s + 0.34, y, y + 0.13));
    }
    return api.lines(out, "faint");
  };

  // A window: "day" looks out on open ground, "wall" on another room's bricks.
  api.window = (wall, s, wide, y0, y1, state) => {
    const at = (a, b, c, e) => api.pane(wall, s + wide * a, s + wide * b, y0 + (y1 - y0) * c, y0 + (y1 - y0) * e);
    const g = draw("g", {});
    const trim = api.face(api.pane(wall, s - 0.12, s + wide + 0.12, y0 - 0.14, y1 + 0.12), "trim", 2);
    trim.classList.add("pal-s-hit");
    g.append(trim, api.fill(at(0, 1, 0, 1), state === "day" ? "sky" : "brick"));
    if (state === "day") g.append(api.fill(at(0, 1, 0, 0.2), "grass"), api.lines(stroke(api.on(wall, s, y0 + (y1 - y0) * 0.2), api.on(wall, s + wide, y0 + (y1 - y0) * 0.2)), "fine"));
    else {
      let courses = "";
      for (let i = 1; i < 9; i++) courses += stroke(api.on(wall, s, y0 + ((y1 - y0) * i) / 9), api.on(wall, s + wide, y0 + ((y1 - y0) * i) / 9));
      for (let i = 0; i < 9; i++) for (let k = i % 2 ? 0.17 : 0.33; k < 1; k += 0.33) courses += stroke(api.on(wall, s + wide * k, y0 + ((y1 - y0) * i) / 9), api.on(wall, s + wide * k, y0 + ((y1 - y0) * (i + 1)) / 9));
      g.append(api.lines(courses, "fine"));
    }
    const mid = (k) => stroke(api.on(wall, s + wide * k, y0), api.on(wall, s + wide * k, y1));
    g.append(api.lines([outline(at(0, 1, 0, 1)), mid(1 / 3), mid(2 / 3), stroke(api.on(wall, s, y0 + (y1 - y0) * 0.62), api.on(wall, s + wide, y0 + (y1 - y0) * 0.62))]));
    return g;
  };

  // A table: four legs and a top.
  api.table = (x0, x1, z0, z1, y, cls = "wood") => draw("g", {}, [
    ...[[x0 + 0.05, z1 - 0.15], [x1 - 0.15, z1 - 0.15], [x0 + 0.05, z0 + 0.05], [x1 - 0.15, z0 + 0.05]].map(([x, z]) => api.box(x, x + 0.1, 0, y - 0.1, z, z + 0.1, cls)),
    api.box(x0, x1, y - 0.12, y, z0, z1, cls),
  ]);

  // Something flat lying at a height: corners x0..x1, z0..z1, a little askew.
  api.flat = (x0, x1, z0, z1, y, cls = "paper", skew = 0) => api.face([[x0 + skew, y, z0], [x1 + skew, y, z0], [x1, y, z1], [x0, y, z1]], cls, 0, "fine");

  // Lines of writing on something flat.
  api.writing = (x0, x1, z0, z1, y, rows) => api.lines(Array.from({ length: rows }, (_, i) => { const z = z1 - ((i + 0.7) * (z1 - z0)) / rows; return stroke([x0, y, z], [x0 + (x1 - x0) * (0.75 + wob(0.2)), y, z]); }), "fine");

  // A sheet pinned to a wall, with writing.
  api.notice = (wall, s, wide, y0, y1, rows = 5) => draw("g", {}, [
    api.face(api.pane(wall, s, s + wide, y0, y1, -0.02), "paper"),
    api.lines(Array.from({ length: rows }, (_, i) => { const y = y1 - ((i + 0.8) * (y1 - y0)) / (rows + 0.6); return stroke(api.on(wall, s + wide * 0.14, y, -0.02), api.on(wall, s + wide * (0.72 + wob(0.14)), y, -0.02)); }), "fine"),
  ]);

  // Things every room may have.
  api.radiator = (wall, s, wide, warm) => {
    const g = draw("g", {});
    const fins = Math.round(wide / 0.13);
    for (let i = 0; i < fins; i++) g.append(api.face(api.pane(wall, s + (i * wide) / fins, s + ((i + 0.8) * wide) / fins, 0.14, 0.8, -0.14), warm ? "iron-warm" : "iron", 0, "fine"));
    g.append(api.lines([stroke(api.on(wall, s - 0.1, 0.24, -0.14), api.on(wall, s, 0.24, -0.14)), stroke(api.on(wall, s - 0.1, 0.24, -0.14), api.on(wall, s - 0.1, 0, -0.14))]));
    if (warm) {
      let rise = "";
      for (let i = 0; i < 4; i++) { const [x, y] = P(api.on(wall, s + ((i + 0.5) * wide) / 4, 0.9, -0.14)); rise += `M${pt([x, y])}q3 -4 0 -8t0 -8`; }
      g.append(api.lines(rise, "heat"));
    }
    return g;
  };

  api.pendant = (x, z, drop, on) => {
    const [cx, cy] = P([x, h - drop, z]);
    const [tx, ty] = P([x, h, z]);
    const r = (F / (z - EYE[2])) * 0.24;
    const g = draw("g", {});
    if (on) g.append(draw("radialGradient", { id: "pal-glow" }, stops([0.7, 0.24, 0])), draw("circle", { fill: "url(#pal-glow)", cx: t(cx), cy: t(cy + r * 0.3), r: t(r * 8) }));
    g.append(
      draw("path", { class: "pal-s-line", d: `M${pt([tx, ty])}L${pt([cx, cy - r * 0.7])}M${pt([tx - 6, ty])}h12l-3 4h-6z` }),
      draw("ellipse", { class: on ? "pal-s-bulb is-on" : "pal-s-bulb", cx: t(cx), cy: t(cy + r * 0.25), rx: t(r * 0.42), ry: t(r * 0.5) }),
      draw("path", { class: "pal-s-shade pal-s-hit", d: `M${pt([cx - r, cy + r * 0.25])}Q${pt([cx - r * 0.8, cy - r * 0.6])} ${pt([cx - r * 0.2, cy - r * 0.7])}h${t(r * 0.4)}Q${pt([cx + r * 0.8, cy - r * 0.6])} ${pt([cx + r, cy + r * 0.25])}Q${pt([cx, cy + r * 0.5])} ${pt([cx - r, cy + r * 0.25])}Z` }),
    );
    return g;
  };

  // ---------- What a room's drawing is made of ----------

  // A thing that can be touched, by its name in content/scenes.js.
  api.part = (key, ...drawn) => draw("g", { "data-part": key }, drawn.flat());

  // How big a metre is at a distance, for things drawn flat on the page.
  api.size = (z) => F / (z - EYE[2]);

  // The doors in sight: { "door-1": [wall, from, size] }, furthest first. Light
  // from the next room falls in front of the door it comes through. A room is
  // always drawn looking north, so a door to the south is behind you.
  api.doors = ({ doors, spill }, at) => Object.entries(at).flatMap(([name, [wall, from, size]]) => [
    ...(spill === name ? [api.spill(wall, from)] : []), api.part(name, api.door(wall, from, doors[name], size)),
  ]);

  // The windows: { "window-0": [wall, from, wide, bottom, top] }. Daylight comes
  // first and reaches `into` metres, so it lies under whatever is drawn later.
  api.windows = ({ windows }, at, into = 3) => [
    ...Object.entries(at).filter(([name]) => into && windows[name] === "day").map(([, [wall, from, wide]]) => api.spill(wall, from, wide, into)),
    ...Object.entries(at).map(([name, [wall, from, wide, bottom, top]]) => api.part(name, api.window(wall, from, wide, bottom, top, windows[name]))),
  ];

  api.lamp = (x, z, drop, on) => api.part("lamp", api.pendant(x, z, drop, on));
  return api;
}
