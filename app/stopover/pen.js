// Lines that shake a little, as if drawn by hand: a path is walked along and each point
// is pushed aside. Always the same for the same path, so nothing moves between redraws.

// The points of a path, about `step` apart, as one list for each stroke. It knows M, L,
// H, V, C, Q and z, all from the corner of the drawing.
export function along(d, step = 7) {
  const out = [];
  let [x, y, at, cmd] = [0, 0, 0, ""];
  let line = null;
  const parts = d.match(/[A-Za-z]|-?\d*\.?\d+/g);
  const num = () => Number(parts[at++]);
  const curve = (points) => {
    const way = [[x, y], ...points];
    let long = 0;
    for (let i = 1; i < way.length; i++) long += Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]);
    const n = Math.max(1, Math.round(long / step));
    for (let i = 1; i <= n; i++) {
      let now = way;
      while (now.length > 1) now = now.slice(1).map(([a, b], j) => [now[j][0] + (a - now[j][0]) * (i / n), now[j][1] + (b - now[j][1]) * (i / n)]);
      line.points.push(now[0]);
    }
    [x, y] = points.at(-1);
  };
  while (at < parts.length) {
    if (/[A-Za-z]/.test(parts[at])) cmd = parts[at++];
    if (cmd === "z" || cmd === "Z") { curve([line.points[0]]); line.points.pop(); line.shut = true; }
    else if (cmd === "M") { [x, y] = [num(), num()]; line = { points: [[x, y]], shut: false }; out.push(line); cmd = "L"; }
    else if (cmd === "L") curve([[num(), num()]]);
    else if (cmd === "H") curve([[num(), y]]);
    else if (cmd === "V") curve([[x, num()]]);
    else if (cmd === "Q") curve([[num(), num()], [num(), num()]]);
    else if (cmd === "C") curve([[num(), num()], [num(), num()], [num(), num()]]);
    else throw new Error(`No ${cmd} in ${d}`);
  }
  return out;
}

// Smooth from place to place, between -1 and 1.
const drift = (x, y, k) => (Math.sin(x * 0.071 + y * 0.113 + k * 1.7) + Math.sin(x * 0.193 - y * 0.157 + k * 4.1) * 0.6 + Math.sin(x * 0.037 + y * 0.31 + k * 2.3) * 0.5) / 2.1;
const kept = new Map();
// The path again, up to `by` out of place. Another `k` is another hand.
export function shaky(d, by, k = 0, step = 7) {
  const key = `${by} ${k} ${step} ${d}`;
  if (!kept.has(key)) {
    const f = (n) => n.toFixed(1);
    kept.set(key, along(d, step).map(({ points, shut }) => {
      const to = points.map(([x, y]) => [x + drift(x, y, k) * by, y + drift(y, x, k + 9) * by]);
      const mid = ([a, b], [c, e]) => `${f((a + c) / 2)} ${f((b + e) / 2)}`;
      const at = ([a, b]) => `${f(a)} ${f(b)}`;
      if (shut && to.length > 2) return `M${mid(to.at(-1), to[0])}${to.map((q, i) => `Q${at(q)} ${mid(q, to[(i + 1) % to.length])}`).join("")}z`;
      return `M${at(to[0])}${to.slice(1, -1).map((q, i) => `Q${at(q)} ${mid(q, to[i + 2])}`).join("")}L${at(to.at(-1))}`;
    }).join(""));
  }
  return kept.get(key);
}

// Specks for a sheet of paper 140 across, where the ink didn't take.
export const SPECKS = (() => {
  let s = 7;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: 80 }, () => `<circle cx="${(r() * 140).toFixed(1)}" cy="${(r() * 140).toFixed(1)}" r="${(0.25 + r() * r() * 1.1).toFixed(2)}"/>`).join("");
})();
