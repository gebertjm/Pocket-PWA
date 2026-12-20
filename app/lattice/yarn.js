// Threads drawn as yarn, for the Loom's map and the Lattice boards. A thread
// not yet woven is a fine filament that sags between its ends; once woven
// it is pulled taut into a heavy two-ply cord, twisted, with a shadow under
// it. One element (the core) carries the state classes the CSS and tests
// read; its shadow and plies show only while it's woven (`setWoven`).

const SVG = "http://www.w3.org/2000/svg";

const el = (tag, attrs, parent) => {
  const node = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  parent?.append(node);
  return node;
};

const f = (n) => Math.round(n * 10) / 10;
const line = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${f(p.x)} ${f(p.y)}`).join("");

// A slack thread between two points: it bows downward, more the longer and
// the more level it is (a near-vertical one bows a little to the side).
export function slackPath(a, b, seed = 0) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const level = Math.abs(dx) / len;
  const sag = Math.min(16, len * 0.065) * (0.3 + 0.7 * level);
  // The normal that points down (or, for a vertical thread, to one side).
  let nx = -dy / len;
  let ny = dx / len;
  if (ny < 0 || (Math.abs(ny) < 0.05 && seed % 2)) {
    nx = -nx;
    ny = -ny;
  }
  const cx = (a.x + b.x) / 2 + nx * sag * 2;
  const cy = (a.y + b.y) / 2 + ny * sag * 2;
  return `M${f(a.x)} ${f(a.y)}Q${f(cx)} ${f(cy)} ${f(b.x)} ${f(b.y)}`;
}

// The twist of a two-ply cord along a polyline: two strands winding round
// its middle, half a turn apart.
export function plyPaths(pts, { amp = 2.6, wave = 11 } = {}) {
  const strands = ["", ""];
  pts.slice(1).forEach((b, i) => {
    const a = pts[i];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const steps = Math.max(2, Math.round(len / (wave / 2)));
    const step = len / steps;
    strands.forEach((_, s) => {
      let d = i === 0 ? `M${f(a.x)} ${f(a.y)}` : `L${f(a.x)} ${f(a.y)}`;
      for (let k = 0; k < steps; k++) {
        // Each half-wave is one curve, bulging to alternate sides.
        const side = (k + s) % 2 ? -1 : 1;
        const t0 = k * step;
        const t1 = (k + 1) * step;
        const mid = (t0 + t1) / 2;
        const qx = a.x + ux * mid - uy * amp * 2 * side;
        const qy = a.y + uy * mid + ux * amp * 2 * side;
        d += `Q${f(qx)} ${f(qy)} ${f(a.x + ux * t1)} ${f(a.y + uy * t1)}`;
      }
      strands[s] += d;
    });
  });
  return strands;
}

// Draw a yarn thread through `pts` into `parent`. `cls` goes on the core
// (with the kind's own classes); `extra` on its shadow and plies too (for
// layer fading). `slack` lets it sag while unwoven (two points only);
// `twist` draws the plies (off for dashed kinds, whose dashes carry meaning).
export function yarn(parent, pts, { cls, extra = "", slack = true, twist = true, seed = 0, attrs = {} }) {
  const taut = line(pts);
  const loose = slack && pts.length === 2 ? slackPath(pts[0], pts[1], seed) : taut;
  const shadow = el("path", { d: taut, class: `yarn-shadow${extra}` }, parent);
  const core = el("path", { d: loose, class: cls, ...attrs }, parent);
  let plies = null;
  if (twist) {
    plies = el("g", { class: `yarn-plies${extra}` }, parent);
    const [hi, lo] = plyPaths(pts);
    el("path", { d: lo, class: "yarn-ply yarn-ply--lo" }, plies);
    el("path", { d: hi, class: "yarn-ply yarn-ply--hi" }, plies);
  }
  let woven = null;
  const length = pts.slice(1).reduce((sum, b, i) => sum + Math.hypot(b.x - pts[i].x, b.y - pts[i].y), 0);
  return {
    core,
    setWoven(on) {
      if (on === woven) return;
      // Woven just now (not on first drawing): the cord runs along the
      // thread from end to end (CSS, unless motion is reduced).
      const weaving = on && woven === false && twist;
      woven = on;
      core.setAttribute("d", on ? taut : loose);
      shadow.classList.toggle("is-on", on);
      plies?.classList.toggle("is-on", on);
      if (weaving) {
        core.style.setProperty("--yarn-len", `${Math.ceil(length)}`);
        for (const x of [core, shadow, plies]) {
          x.classList.remove("is-weaving");
          x.getBBox(); // restart the animation
          x.classList.add("is-weaving");
          x.addEventListener("animationend", () => x.classList.remove("is-weaving"), { once: true });
        }
      }
    },
  };
}
