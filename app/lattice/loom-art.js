// The Loom drawn as a loom. loom-ui.js builds the map; this file dresses it:
// a floor loom's frame round the whole board (warp beam, lease sticks and
// heddle shafts at the top, the reed, the breast beam with its cloth roll
// and the treadles at the bottom, posts at the sides), warp threads running
// down behind everything, era I as a round hoop loom with its warp spokes,
// and woven cloth, dyed by region, under every node you weave and every
// thread between two of them. Colours come from CSS (`.loom` in styles.css)
// so light and dark both work; nothing here reads or changes the rules.

const SVG = "http://www.w3.org/2000/svg";

// Board space the frame takes beyond the map's own padding, in map units.
export const FRAME = { top: 2.6, bottom: 3.6, side: 1.1 };

const el = (tag, attrs = {}, parent = null) => {
  const node = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (parent) parent.append(node);
  return node;
};

// Wood: a beam lit from above, a post lit from the left, a round boss.
function gradient(defs, id, horizontal, cls) {
  const g = el("linearGradient", { id, x1: "0", y1: "0", x2: horizontal ? "1" : "0", y2: horizontal ? "0" : "1" }, defs);
  for (const [offset, tone] of [["0", "hi"], ["0.45", "mid"], ["1", "lo"]]) el("stop", { offset, class: `${cls} ${cls}--${tone}` }, g);
  return g;
}

// The shared paint: wood, warp, reed teeth, heddles, fringe and yarn on a beam.
export function loomDefs(svg) {
  const defs = el("defs", {}, svg);
  gradient(defs, "lw-wood-beam", false, "lw-stop");
  gradient(defs, "lw-wood-post", true, "lw-stop");
  const boss = el("radialGradient", { id: "lw-wood-boss", cx: "0.4", cy: "0.35", r: "0.7" }, defs);
  for (const [offset, tone] of [["0", "hi"], ["0.6", "mid"], ["1", "lo"]]) el("stop", { offset, class: `lw-stop lw-stop--${tone}` }, boss);
  // Warp: one thread every 14px, with a faint highlight beside it.
  const warp = el("pattern", { id: "lw-warp", width: 14, height: 40, patternUnits: "userSpaceOnUse" }, defs);
  el("rect", { x: 6, y: 0, width: 1.8, height: 40, class: "lw-warp-thread" }, warp);
  el("rect", { x: 7.8, y: 0, width: 0.8, height: 40, class: "lw-warp-shine" }, warp);
  // Yarn wound round the warp beam: tight threads.
  const wound = el("pattern", { id: "lw-wound", width: 5, height: 10, patternUnits: "userSpaceOnUse" }, defs);
  el("rect", { width: 5, height: 10, class: "lw-wound-bg" }, wound);
  el("rect", { x: 1, width: 2.4, height: 10, class: "lw-wound-thread" }, wound);
  // The reed: a comb of fine steel teeth.
  const reed = el("pattern", { id: "lw-reed", width: 7, height: 10, patternUnits: "userSpaceOnUse" }, defs);
  el("rect", { x: 2.5, width: 1.6, height: 10, class: "lw-reed-tooth" }, reed);
  // Heddles: wires with an eye in the middle, one for each warp thread.
  const heddle = el("pattern", { id: "lw-heddle", width: 14, height: 36, patternUnits: "userSpaceOnUse" }, defs);
  el("rect", { x: 6.4, width: 1, height: 36, class: "lw-heddle-wire" }, heddle);
  el("ellipse", { cx: 6.9, cy: 18, rx: 2.4, ry: 4, class: "lw-heddle-eye" }, heddle);
  // Fringe: the loose warp ends below a tapestry panel.
  const fringe = el("pattern", { id: "lw-fringe", width: 9, height: 20, patternUnits: "userSpaceOnUse" }, defs);
  el("path", { d: "M4.5 0 V14 M3 14 l1.5 6 l1.5 -6", class: "lw-fringe-strand" }, fringe);
  return defs;
}

// Woven cloth in one dye (a region or lane key; its colour comes from the
// `lm--<dye>` class): plain weave, the weft over and under the warp.
const woven = new WeakMap();
export function weaveFill(defs, dye) {
  let made = woven.get(defs);
  if (!made) woven.set(defs, (made = new Set()));
  const id = `lw-weave-${dye}`;
  if (!made.has(id)) {
    made.add(id);
    const p = el("pattern", { id, width: 14, height: 12, patternUnits: "userSpaceOnUse", class: `lw-weave lm--${dye}` }, defs);
    el("rect", { width: 14, height: 12, class: "lw-weave-ground" }, p);
    // Weft picks: over one warp end, under the next, offset each row.
    el("rect", { x: 0, y: 0.6, width: 7, height: 4.8, rx: 2.2, class: "lw-weave-weft" }, p);
    el("rect", { x: 7, y: 6.6, width: 7, height: 4.8, rx: 2.2, class: "lw-weave-weft" }, p);
    // Warp ends showing where the weft passes under them.
    el("rect", { x: 8.6, y: 0, width: 3.8, height: 6, rx: 1.6, class: "lw-weave-warp" }, p);
    el("rect", { x: 1.6, y: 6, width: 3.8, height: 6, rx: 1.6, class: "lw-weave-warp" }, p);
  }
  return `url(#${id})`;
}

// A wooden peg (seen end-on).
const peg = (g, x, y, r = 7) => {
  el("circle", { cx: x, cy: y, r, class: "lw-peg" }, g);
  el("circle", { cx: x - r * 0.25, cy: y - r * 0.25, r: r * 0.35, class: "lw-peg-shine" }, g);
};

// The floor loom round the board, drawn behind the map. `bottom` is the
// lowest node of the Weft (px). Until the Pattern opens, the woven cloth
// lies below the map and creeps up toward it as you weave; once it opens,
// `clothTop` is where the Pattern begins, and the Pattern is the cloth: the
// reed sits on its top edge, the fell. Returns the setter: fraction woven.
export function loomFrame(g, { w, h, bottom, clothTop = null }) {
  const post = 36;
  const inner = { x0: post + 10, x1: w - post - 10 };
  const iw = inner.x1 - inner.x0;
  const beamY = 16;
  const beamH = 46;
  const breastH = 42;
  const breastY = h - 158;
  const fellMax = breastY - 18;
  // How far the cloth can creep up while it lies below the map: it stops
  // short of the lowest labels, reed and all.
  const room = Math.max(0, fellMax - bottom - 140);
  // Warp threads from the warp beam down to the cloth.
  const warp = el("rect", { x: inner.x0, y: beamY + beamH / 2, width: iw, height: 0, fill: "url(#lw-warp)", class: "lw-warp" }, g);
  // The cloth already woven, rolling onto the breast beam.
  const cloth = el("rect", { x: inner.x0, width: iw, y: fellMax, height: 0, class: "lw-cloth" }, g);
  const clothTex = el("rect", { x: inner.x0, width: iw, y: fellMax, height: 0, fill: "url(#lw-weave-gatefield)", class: "lw-cloth-tex" }, g);
  const fell = el("rect", { x: inner.x0, width: iw, y: fellMax, height: 3, class: "lw-fell" }, g);
  // The reed in its beater, just above the fell: it follows the cloth.
  const reed = el("g", { class: "lw-beater" }, g);
  el("rect", { x: inner.x0 - 10, y: 0, width: iw + 20, height: 9, rx: 3, fill: "url(#lw-wood-beam)", class: "lw-wood" }, reed);
  el("rect", { x: inner.x0, y: 9, width: iw, height: 24, fill: "url(#lw-reed)", class: "lw-reed" }, reed);
  el("rect", { x: inner.x0 - 10, y: 33, width: iw + 20, height: 11, rx: 3, fill: "url(#lw-wood-beam)", class: "lw-wood" }, reed);

  // Posts, left and right, the full height.
  for (const x of [8, w - 8 - post]) {
    el("rect", { x, y: 6, width: post, height: h - 12, rx: 10, fill: "url(#lw-wood-post)", class: "lw-wood" }, g);
    el("rect", { x: x + 6, y: 14, width: 3, height: h - 28, rx: 1.5, class: "lw-grain" }, g);
    el("rect", { x: x + post - 12, y: 30, width: 2, height: h - 60, rx: 1, class: "lw-grain" }, g);
  }
  // The warp beam: a roller wound with the warp, wooden at each end.
  el("rect", { x: 20, y: beamY, width: w - 40, height: beamH, rx: beamH / 2, fill: "url(#lw-wood-beam)", class: "lw-wood" }, g);
  el("rect", { x: inner.x0 + 8, y: beamY + 5, width: iw - 16, height: beamH - 10, rx: 8, fill: "url(#lw-wound)", class: "lw-wound" }, g);
  el("rect", { x: inner.x0 + 8, y: beamY + 5, width: iw - 16, height: beamH - 10, rx: 8, class: "lw-wound-shade" }, g);
  peg(g, 26, beamY + beamH / 2, 10);
  peg(g, w - 26, beamY + beamH / 2, 10);
  // Lease sticks: the cross that keeps the warp in order.
  for (const y of [beamY + beamH + 34, beamY + beamH + 54]) {
    el("rect", { x: inner.x0 - 6, y, width: iw + 12, height: 8, rx: 4, fill: "url(#lw-wood-beam)", class: "lw-wood lw-stick" }, g);
  }
  // Two heddle shafts, each a pair of bars with the heddles strung between.
  let y = beamY + beamH + 84;
  for (let k = 0; k < 2; k++) {
    el("rect", { x: inner.x0 + 4, y: y + 8, width: iw - 8, height: 36, fill: "url(#lw-heddle)", class: "lw-heddles" }, g);
    for (const yy of [y, y + 44]) el("rect", { x: inner.x0 - 4, y: yy, width: iw + 8, height: 9, rx: 3, fill: "url(#lw-wood-beam)", class: "lw-wood" }, g);
    y += 70;
  }
  // The breast beam with the cloth wound on it, and the treadles below.
  el("rect", { x: 20, y: breastY, width: w - 40, height: breastH, rx: breastH / 2, fill: "url(#lw-wood-beam)", class: "lw-wood" }, g);
  const roll = el("rect", { x: inner.x0 + 6, y: breastY + 6, width: iw - 12, height: breastH - 12, rx: 10, class: "lw-roll" }, g);
  const rollTex = el("rect", { x: inner.x0 + 6, y: breastY + 6, width: iw - 12, height: breastH - 12, rx: 10, fill: "url(#lw-weave-gatefield)", class: "lw-roll-tex" }, g);
  peg(g, 26, breastY + breastH / 2, 10);
  peg(g, w - 26, breastY + breastH / 2, 10);
  const treadles = 6;
  const span = Math.min(iw, 560);
  const tx0 = w / 2 - span / 2;
  el("rect", { x: tx0 - 20, y: h - 40, width: span + 40, height: 12, rx: 6, fill: "url(#lw-wood-beam)", class: "lw-wood" }, g);
  for (let k = 0; k < treadles; k++) {
    const x = tx0 + (span * (k + 0.5)) / treadles - 9;
    el("line", { x1: x + 9, y1: breastY + breastH, x2: x + 9, y2: breastY + breastH + 16, class: "lw-cord" }, g);
    el("rect", { x, y: breastY + breastH + 14, width: 18, height: h - breastY - breastH - 48, rx: 6, fill: "url(#lw-wood-post)", class: "lw-wood lw-treadle" }, g);
    peg(g, x + 9, h - 34, 5);
  }
  return (frac) => {
    const k = Math.max(0, Math.min(1, frac || 0));
    const y0 = clothTop ?? fellMax - (24 + k * room);
    for (const r of [cloth, clothTex]) {
      r.setAttribute("y", y0);
      r.setAttribute("height", Math.max(0, breastY - y0));
    }
    fell.setAttribute("y", y0 - 1.5);
    warp.setAttribute("height", Math.max(0, y0 - beamY - beamH / 2));
    reed.setAttribute("transform", `translate(0 ${y0 - 52})`);
    // The roll on the breast beam thickens as the cloth winds on.
    const thick = 6 + k * 10;
    for (const r of [roll, rollTex]) {
      r.setAttribute("y", breastY + breastH / 2 - thick - 4);
      r.setAttribute("height", 2 * thick + 8);
    }
  };
}

// Era I: a round hoop loom about the Hub. Warp spokes run from the Hub to
// the hoop, which is pegged where each spoke is tied.
export function hoopLoom(back, hub, unit, { radius = 7.25, spokes = 48 } = {}) {
  const r = radius * unit;
  const g = el("g", { class: "lw-hoop" }, back);
  el("circle", { cx: hub.x, cy: hub.y, r, class: "lw-hoop-ground" }, g);
  const sp = el("g", { class: "lw-spokes" }, g);
  for (let k = 0; k < spokes; k++) {
    const a = (k / spokes) * Math.PI * 2;
    el("line", { x1: hub.x + Math.cos(a) * 34, y1: hub.y + Math.sin(a) * 34, x2: hub.x + Math.cos(a) * (r - 8), y2: hub.y + Math.sin(a) * (r - 8) }, sp);
  }
  el("circle", { cx: hub.x, cy: hub.y, r, class: "lw-hoop-rim lw-wood-ring" }, g);
  el("circle", { cx: hub.x, cy: hub.y, r: r - 7, class: "lw-hoop-line" }, g);
  el("circle", { cx: hub.x, cy: hub.y, r: r + 7, class: "lw-hoop-line" }, g);
  const pegs = el("g", { class: "lw-hoop-pegs" }, g);
  for (let k = 0; k < spokes; k += 2) {
    const a = (k / spokes) * Math.PI * 2;
    el("circle", { cx: hub.x + Math.cos(a) * r, cy: hub.y + Math.sin(a) * r, r: 4 }, pegs);
  }
  return g;
}

// A tapestry panel's loose warp ends, hanging below it.
export function fringe(back, { x, y, width }) {
  return el("rect", { x: x + 14, y, width: width - 28, height: 20, fill: "url(#lw-fringe)", class: "lw-fringe" }, back);
}

// The Needle: a needle with its eye, and the tail of yarn it pulls.
export function needleShape(g) {
  const tilt = el("g", { transform: "rotate(-24)" }, g);
  el("path", { d: "M0 -8 C6 -14 12 -2 20 -8 S30 -12 34 -4", class: "needle__yarn" }, tilt);
  el("path", {
    d: "M0 -30 C1.6 -27 2.6 -20 2.5 -6 L0.6 13 L0 15 L-0.6 13 L-2.5 -6 C-2.6 -20 -1.6 -27 0 -30 Z M0 -25.5 C-0.9 -24 -0.9 -20 0 -18.5 C0.9 -20 0.9 -24 0 -25.5 Z",
    class: "needle__core",
    "fill-rule": "evenodd",
  }, tilt);
  el("path", { d: "M0 -22 C-4 -22 -7 -16 -4 -10 C-1 -4 4 -6 0 -8", class: "needle__yarn needle__yarn--loop" }, tilt);
}

// The hoop loom's weft: rings of yarn round the Hub. Each passes over one
// spoke and under the next, and each ring starts on the other foot, as a
// real plain weave does: where it passes under, the spoke is drawn over it.
export function hoopWeft(back, hub, unit, radii, spokes = 48) {
  const g = el("g", { class: "lw-weft" }, back);
  radii.forEach((rr, i) => {
    const r = rr * unit;
    el("circle", { cx: hub.x, cy: hub.y, r, class: "lm-ring" }, g);
    let d = "";
    for (let k = i % 2; k < spokes; k += 2) {
      const a = (k / spokes) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      d += `M${(hub.x + c * (r - 6)).toFixed(1)} ${(hub.y + s * (r - 6)).toFixed(1)}L${(hub.x + c * (r + 6)).toFixed(1)} ${(hub.y + s * (r + 6)).toFixed(1)}`;
    }
    el("path", { d, class: "lw-over" }, g);
  });
  return g;
}
