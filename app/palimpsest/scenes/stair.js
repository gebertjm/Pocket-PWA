// XXXIX, the Staircase: thirteen treads, and then the ceiling. The door is on
// your right, and the window behind you.
import { sketch } from "./sketch.js";

export function stair(state) {
  const s = sketch({ w: 4, d: 4, h: 3.4, seed: 597 });
  const svg = [s.shell({ boards: 8 })];
  svg.push(...s.doors(state, { "door-0": ["right", 1.7] }));

  // Up and away from you, to nothing.
  const [x0, x1, n] = [-1.7, 0.35, 13];
  const tread = (i) => [1.0 + (i * 3.0) / n, (i * 3.4) / n];
  const stairs = s.part("stairs");
  for (let i = n - 1; i >= 0; i--) {
    const [z, y] = tread(i);
    stairs.append(s.box(x0, x1, 0, y + 3.4 / n, z, Math.min(4, z + 0.25), "wood"));
  }
  const flat = s.lines(Array.from({ length: n }, (_, i) => { const [z, y] = tread(i); return s.stroke([x0 + 0.45, y + 0.02, z - 0.005], [x0 + 0.45, y + 3.4 / n, z - 0.005]) + s.stroke([x1 - 0.45, y + 0.02, z - 0.005], [x1 - 0.45, y + 3.4 / n, z - 0.005]); }), "faint");
  stairs.append(flat);
  svg.push(stairs);

  // The banister, on the open side.
  const rail = s.part("banister");
  let posts = "";
  for (let i = 0; i < n - 3; i++) { const [z, y] = tread(i); posts += s.stroke([x1, y + 0.26, z + 0.1], [x1, y + 1.1, z + 0.1]); }
  const [a, b] = [tread(0), tread(n - 3)];
  rail.append(s.lines(posts), s.lines([s.stroke([x1, 1.12, a[0]], [x1, b[1] + 0.95, b[0]]), s.stroke([x1, 1.18, a[0]], [x1, b[1] + 1.01, b[0]])], "bold"), s.box(x1 - 0.09, x1 + 0.09, 0, 1.3, 0.85, 1.03, "wood"));
  svg.push(rail);
  svg.push(s.part("notice", s.notice("back", 2.65, 1.0, 1.35, 2.4, 6)), s.lamp(1.15, 2.2, 0.6, true));
  return svg;
}
