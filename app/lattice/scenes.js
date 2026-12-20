// Scenes: each Lattice board gets art of its own behind it. A stage wears
// its chapter's scene (dawn sky, keyholes, currents, planks, stone, moons,
// gears, cobbles, heraldry, thorns; Masterworks are gilded), a Loom trial
// its lane's or reach's, and each Ordeal a scene of its own. The art is
// drawn into the board's SVG behind everything; its colours come from CSS
// (`.lattice[data-scene]` in styles.css) so light and dark both work. Node
// colours never change: they carry meaning.

import { LOOM_MAP } from "./loom-save.js";

const SVG = "http://www.w3.org/2000/svg";

const el = (tag, attrs = {}, parent = null) => {
  const node = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (parent) parent.append(node);
  return node;
};

// Stage chapters, in order (Masterworks chapters are gilded).
const CHAPTER_SCENES = [null, "dawn", "keys", "gilt", "currents", "bridges", "seals", "waxing", "gilt", "gears", "patrols", "flanks", "thorns", "gilt"];
const LANE_SCENES = { tides: "currents", clockwork: "gears", wilds: "thorns", bulwark: "seals" };
const REGION_SCENES = { gatefield: "gilt", ramparts: "seals", shoals: "currents", foundry: "forge", tangle: "thorns", hollow: "dusk", ring: "compass" };
const ORDEAL_SCENES = { roots: "loom", count: "clock", cloth: "tapestry" };

export const SCENES = ["dawn", "keys", "gilt", "currents", "bridges", "seals", "waxing", "gears", "patrols", "flanks", "thorns", "compass", "forge", "dusk", "cloth", "reverse", "loom", "clock", "tapestry"];

// Which scene a board wears: a stage by its chapter, a trial or skirmish by
// where it sits on the Loom.
export function sceneFor(def, trial) {
  if (!trial) return CHAPTER_SCENES[Number(String(def.id).split("-")[0])] ?? "dawn";
  const drifter = def.skirmish ? LOOM_MAP.drifters.find((d) => d.id === def.id) : null;
  const n = LOOM_MAP.nodes[drifter ? drifter.route[0] : def.id];
  if (!n) return "compass";
  if (n.ordeal && ORDEAL_SCENES[n.ordeal]) return ORDEAL_SCENES[n.ordeal];
  if (n.era === 3) return n.layer === "reverse" ? "reverse" : "cloth";
  return LANE_SCENES[n.lane] ?? REGION_SCENES[n.region] ?? "compass";
}

// ---------- Tiles ----------

const tile = (defs, id, w, h) => el("pattern", { id, width: w, height: h, patternUnits: "userSpaceOnUse" }, defs);

const TILES = {
  keys(p) {
    el("path", { d: "M30 22 a6 6 0 1 1 0.01 0 M27.5 27 h5 l2 11 h-9z", class: "ls-line" }, p);
    el("path", { d: "M4 52 c6 -8 12 8 18 0 M38 52 c6 -8 12 8 18 0", class: "ls-line2" }, p);
    return [60, 60];
  },
  gilt(p) {
    el("path", { d: "M20 4 L36 20 L20 36 L4 20Z", class: "ls-line2" }, p);
    el("circle", { cx: 20, cy: 20, r: 2.2, class: "ls-blot2" }, p);
    return [40, 40];
  },
  currents(p) {
    el("path", { d: "M0 14 Q20 2 40 14 T80 14", class: "ls-line" }, p);
    return [80, 28];
  },
  bridges(p) {
    el("rect", { x: 1, y: 3, width: 116, height: 30, rx: 4, class: "ls-blot" }, p);
    for (const x of [8, 110]) for (const y of [11, 25]) el("circle", { cx: x, cy: y, r: 2, class: "ls-blot2" }, p);
    el("path", { d: "M16 12 h40 M64 22 h36", class: "ls-line2" }, p);
    return [120, 36];
  },
  seals(p) {
    el("rect", { x: 1, y: 1, width: 62, height: 14, rx: 2, class: "ls-line" }, p);
    el("rect", { x: -31, y: 17, width: 62, height: 14, rx: 2, class: "ls-line" }, p);
    el("rect", { x: 33, y: 17, width: 62, height: 14, rx: 2, class: "ls-line" }, p);
    return [64, 32];
  },
  stars(p) {
    for (const [x, y, r] of [[12, 18, 1.6], [58, 9, 1], [80, 52, 1.8], [33, 70, 1.1], [70, 84, 0.9], [8, 60, 0.8], [46, 40, 1.3]]) el("circle", { cx: x, cy: y, r, class: "ls-blot2" }, p);
    return [90, 90];
  },
  gears(p) {
    el("path", { d: "M0 0.5 H48 M0.5 0 V48", class: "ls-line2" }, p);
    el("path", { d: "M0 24.5 H48 M24.5 0 V48", class: "ls-line2 ls-faint" }, p);
    return [48, 48];
  },
  patrols(p) {
    for (const [x, y, w, h] of [[2, 2, 18, 15], [22, 3, 19, 14], [-9, 21, 19, 16], [12, 21, 20, 16], [34, 21, 19, 16]]) el("rect", { x, y, width: w, height: h, rx: 6, class: "ls-line" }, p);
    return [44, 40];
  },
  flanks(p) {
    el("path", { d: "M-10 70 L70 -10 M-40 70 L40 -10 M20 70 L100 -10", class: "ls-band" }, p);
    return [60, 60];
  },
  thorns(p) {
    el("path", { d: "M0 30 C25 10 25 50 50 30 S75 10 100 30", class: "ls-line" }, p);
    el("path", { d: "M20 22 l-5 -7 M38 38 l4 7 M70 22 l-5 -7 M88 38 l4 7", class: "ls-line" }, p);
    el("path", { d: "M50 30 c4 -10 14 -10 16 -6 c-4 6 -12 8 -16 6z", class: "ls-blot2" }, p);
    return [100, 60];
  },
  forge(p) {
    el("rect", { x: 1, y: 1, width: 58, height: 58, rx: 3, class: "ls-line" }, p);
    for (const [x, y] of [[7, 7], [53, 7], [7, 53], [53, 53]]) el("circle", { cx: x, cy: y, r: 2.4, class: "ls-blot2" }, p);
    return [60, 60];
  },
  weave(p) {
    el("rect", { width: 14, height: 12, class: "ls-ground" }, p);
    el("rect", { x: 0, y: 0.6, width: 7, height: 4.8, rx: 2.2, class: "ls-blot" }, p);
    el("rect", { x: 7, y: 6.6, width: 7, height: 4.8, rx: 2.2, class: "ls-blot" }, p);
    el("rect", { x: 8.6, y: 0, width: 3.8, height: 6, rx: 1.6, class: "ls-blot2" }, p);
    el("rect", { x: 1.6, y: 6, width: 3.8, height: 6, rx: 1.6, class: "ls-blot2" }, p);
    return [14, 12];
  },
  // The back of the cloth: floats running long, ends knotted off.
  reverse(p) {
    el("rect", { width: 56, height: 36, class: "ls-ground" }, p);
    el("path", { d: "M2 6 H40 M18 18 H54 M-6 30 H22 M30 30 H58", class: "ls-float" }, p);
    el("circle", { cx: 40, cy: 6, r: 2.6, class: "ls-blot2" }, p);
    el("circle", { cx: 18, cy: 18, r: 2.6, class: "ls-blot2" }, p);
    el("path", { d: "M8 12 V24 M46 22 V34", class: "ls-line2" }, p);
    return [56, 36];
  },
  warp(p) {
    el("rect", { x: 6, width: 1.8, height: 40, class: "ls-blot" }, p);
    return [14, 40];
  },
};

// Each scene's tile (if any) and its big motif.
const SCENE_TILE = { keys: "keys", gilt: "gilt", currents: "currents", bridges: "bridges", seals: "seals", waxing: "stars", gears: "gears", patrols: "patrols", flanks: "flanks", thorns: "thorns", forge: "forge", dusk: "stars", cloth: "weave", reverse: "reverse", loom: "warp", clock: "stars", tapestry: "weave" };

// ---------- Motifs ----------

// Scenes under an open sky: a gradient behind the tile and motif.
const SKY = new Set(["dawn", "waxing", "dusk", "clock"]);

const sky = (defs, g, w, h) => {
  const grad = el("linearGradient", { id: "ls-sky", x1: "0", y1: "0", x2: "0", y2: "1" }, defs);
  el("stop", { offset: "0", class: "ls-stop-a" }, grad);
  el("stop", { offset: "1", class: "ls-stop-b" }, grad);
  el("rect", { x: -3000, y: -400, width: w + 6000, height: h + 800, fill: "url(#ls-sky)", class: "ls-sky" }, g);
};

// A gilded frame round the board, with a boss at each corner.
const gildFrame = (g, w, h, pad = 18) => {
  el("rect", { x: pad, y: pad, width: w - 2 * pad, height: h - 2 * pad, rx: 14, class: "ls-gold ls-gold--thick" }, g);
  el("rect", { x: pad + 10, y: pad + 10, width: w - 2 * pad - 20, height: h - 2 * pad - 20, rx: 8, class: "ls-gold" }, g);
  for (const [x, y] of [[pad, pad], [w - pad, pad], [pad, h - pad], [w - pad, h - pad]]) {
    el("circle", { cx: x, cy: y, r: 11, class: "ls-gold-boss" }, g);
    el("path", { d: `M${x - 22} ${y} Q${x} ${y - 14} ${x + 22} ${y} Q${x} ${y + 14} ${x - 22} ${y}`, class: "ls-gold" }, g);
  }
};

const gearPath = (cx, cy, r, teeth) => {
  let d = "";
  for (let k = 0; k < teeth * 2; k++) {
    const a0 = (k / (teeth * 2)) * Math.PI * 2;
    const a1 = ((k + 1) / (teeth * 2)) * Math.PI * 2;
    const rr = k % 2 ? r : r * 1.14;
    d += `${k ? "L" : "M"}${(cx + Math.cos(a0) * rr).toFixed(1)} ${(cy + Math.sin(a0) * rr).toFixed(1)}L${(cx + Math.cos(a1) * rr).toFixed(1)} ${(cy + Math.sin(a1) * rr).toFixed(1)}`;
  }
  return `${d}Z M${cx + r * 0.3} ${cy} a${r * 0.3} ${r * 0.3} 0 1 0 0.01 0`;
};

const crescent = (cx, cy, r) => `M${cx} ${cy - r} A${r} ${r} 0 1 1 ${cx} ${cy + r} A${r * 0.62} ${r} 0 1 0 ${cx} ${cy - r}Z`;

const MOTIFS = {
  dawn(defs, g, w, h) {
    const sx = w * 0.82;
    const sy = -6;
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2;
      el("line", { x1: sx + Math.cos(a) * 92, y1: sy + Math.sin(a) * 92, x2: sx + Math.cos(a) * 140, y2: sy + Math.sin(a) * 140, class: "ls-line2 ls-ray" }, g);
    }
    el("circle", { cx: sx, cy: sy, r: 78, class: "ls-blot2" }, g);
    el("path", { d: `M-3000 ${h + 400} V${h - 40} C${w * 0.2} ${h - 120} ${w * 0.45} ${h - 10} ${w * 0.7} ${h - 70} S${w + 200} ${h - 40} ${w + 3000} ${h - 60} V${h + 400}Z`, class: "ls-blot ls-hill" }, g);
  },
  keys(defs, g, w, h) {
    const cx = w / 2;
    const cy = h / 2;
    const r = Math.min(w, h) * 0.22;
    el("circle", { cx, cy: cy - r * 0.3, r: r * 0.5, class: "ls-line ls-big" }, g);
    el("path", { d: `M${cx - r * 0.22} ${cy - r * 0.1} L${cx - r * 0.42} ${cy + r * 0.9} H${cx + r * 0.42} L${cx + r * 0.22} ${cy - r * 0.1}`, class: "ls-line ls-big" }, g);
  },
  gilt(defs, g, w, h) {
    gildFrame(g, w, h);
  },
  currents(defs, g, w, h) {
    for (const [y, k] of [[h - 18, 1], [h + 10, 0.8], [8, 0.7]]) {
      let d = `M-3000 ${y}`;
      for (let x = -400; x < w + 400; x += 160) d += ` Q${x + 40} ${y - 26 * k} ${x + 80} ${y} T${x + 160} ${y}`;
      el("path", { d, class: "ls-line2 ls-wave" }, g);
    }
  },
  bridges(defs, g, w, h) {
    for (const y of [14, h - 14]) el("path", { d: `M-40 ${y} Q${w / 4} ${y + 22} ${w / 2} ${y} T${w + 40} ${y}`, class: "ls-rope" }, g);
  },
  seals(defs, g, w, h) {
    const cx = w - 56;
    const cy = h - 56;
    el("circle", { cx, cy, r: 46, class: "ls-blot2 ls-seal" }, g);
    el("path", { d: `M${cx} ${cy - 22} l6 16 h17 l-14 10 l5 17 l-14 -10 l-14 10 l5 -17 l-14 -10 h17z`, class: "ls-blot ls-seal" }, g);
  },
  waxing(defs, g, w, h) {
    // The moon through its phases, across the top.
    const r = 22;
    [0.15, 0.38, 0.62, 0.85].forEach((f, k) => {
      const cx = w * f;
      el("circle", { cx, cy: 2, r, class: "ls-line2" }, g);
      if (k === 3) el("circle", { cx, cy: 2, r, class: "ls-blot2" }, g);
      else el("path", { d: crescent(cx, 2, r * (0.55 + k * 0.15)), class: "ls-blot2" }, g);
    });
  },
  gears(defs, g, w, h) {
    el("path", { d: gearPath(w - 40, h - 30, 110, 14), class: "ls-line ls-big" }, g);
    el("path", { d: gearPath(w - 210, h + 40, 64, 10), class: "ls-line ls-big" }, g);
    el("path", { d: gearPath(20, 10, 80, 12), class: "ls-line ls-big" }, g);
  },
  patrols(defs, g, w, h) {
    // Lantern glow at the corners of the watch.
    for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h]]) el("circle", { cx: x, cy: y, r: 90, class: "ls-glow" }, g);
  },
  flanks(defs, g, w, h) {
    for (const [x, flip] of [[-8, 1], [w + 8, -1]]) {
      const y = h / 2;
      const s = 46 * flip;
      el("path", { d: `M${x} ${y - 56} h${s} v40 c0 30 ${-s * 0.5} 46 ${-s} 58 c${-s * 0.5} -12 ${-s} -28 ${-s} -58 v-40z`, class: "ls-blot2 ls-shield" }, g);
    }
  },
  thorns(defs, g, w, h) {
    for (const y of [6, h - 6]) {
      let d = `M-3000 ${y}`;
      for (let x = -300; x < w + 300; x += 120) d += ` C${x + 30} ${y - 22} ${x + 60} ${y + 22} ${x + 120} ${y}`;
      el("path", { d, class: "ls-vine" }, g);
    }
  },
  compass(defs, g, w, h) {
    const cx = w / 2;
    const cy = h / 2;
    const r = Math.min(w, h) * 0.42;
    el("circle", { cx, cy, r, class: "ls-line ls-big" }, g);
    el("circle", { cx, cy, r: r * 0.9, class: "ls-line2" }, g);
    let d = "";
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 - Math.PI / 2;
      const len = k % 2 ? r * 0.55 : r * 0.95;
      const b = a + Math.PI / 2;
      d += `M${cx + Math.cos(a) * len} ${cy + Math.sin(a) * len} L${cx + Math.cos(b) * r * 0.08} ${cy + Math.sin(b) * r * 0.08} L${cx - Math.cos(b) * r * 0.08} ${cy - Math.sin(b) * r * 0.08}Z`;
    }
    el("path", { d, class: "ls-blot ls-rose" }, g);
  },
  forge(defs, g, w, h) {
    for (const [x, y, r] of [[0.1, 0.95, 4], [0.22, 0.88, 2.5], [0.4, 0.97, 3], [0.62, 0.9, 2], [0.78, 0.96, 4], [0.9, 0.86, 2.6], [0.52, 0.83, 1.8]]) el("circle", { cx: w * x, cy: h * y, r, class: "ls-ember" }, g);
    el("rect", { x: -3000, y: h - 10, width: w + 6000, height: 600, class: "ls-glow-floor" }, g);
  },
  dusk(defs, g, w, h) {
    el("path", { d: crescent(w * 0.86, 30, 30), class: "ls-blot2" }, g);
  },
  cloth(defs, g, w, h) {
    el("rect", { x: 0, y: 0, width: w, height: h, rx: 10, class: "ls-line2 ls-selvage" }, g);
  },
  reverse() {},
  loom(defs, g, w, h) {
    // A frame loom: beams top and bottom, the warp between, gilded edge.
    for (const y of [-6, h - 18]) el("rect", { x: -20, y, width: w + 40, height: 24, rx: 12, class: "ls-beam" }, g);
    gildFrame(g, w, h, 30);
  },
  clock(defs, g, w, h) {
    const cx = w / 2;
    const cy = h / 2;
    const r = Math.min(w, h) * 0.46;
    el("circle", { cx, cy, r, class: "ls-line ls-big" }, g);
    let d = "";
    for (let k = 0; k < 60; k++) {
      const a = (k / 60) * Math.PI * 2;
      const r0 = k % 5 ? r * 0.94 : r * 0.86;
      d += `M${cx + Math.cos(a) * r0} ${cy + Math.sin(a) * r0} L${cx + Math.cos(a) * r} ${cy + Math.sin(a) * r}`;
    }
    el("path", { d, class: "ls-line ls-ticks" }, g);
    el("path", { d: `M${cx} ${cy} L${cx + r * 0.5} ${cy - r * 0.3} M${cx} ${cy} L${cx - r * 0.1} ${cy - r * 0.78}`, class: "ls-line ls-hands" }, g);
  },
  tapestry(defs, g, w, h) {
    el("rect", { x: 8, y: 8, width: w - 16, height: h - 16, rx: 12, class: "ls-border" }, g);
    gildFrame(g, w, h, 22);
  },
};

// Draw a scene behind the board: its tile over the whole view, then its
// motif. Returns the scene's group (the board's first child).
export function drawScene(svg, scene, { w, h }) {
  const g = el("g", { class: "ls-scene", "aria-hidden": "true" });
  svg.prepend(g);
  const defs = el("defs", {}, g);
  if (SKY.has(scene)) sky(defs, g, w, h);
  const name = SCENE_TILE[scene];
  if (name) {
    const p = tile(defs, `ls-tile-${name}`, 1, 1);
    const [tw, th] = TILES[name](p);
    p.setAttribute("width", tw);
    p.setAttribute("height", th);
    el("rect", { x: -3000, y: -3000, width: w + 6000, height: h + 6000, fill: `url(#ls-tile-${name})`, class: "ls-tile" }, g);
  }
  const motif = el("g", { class: "ls-motif" }, g);
  MOTIFS[scene]?.(defs, motif, w, h);
  return g;
}
