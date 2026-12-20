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
  // Warp: hand-strung, so the ends are fine and not quite even: four to a
  // tile, each its own weight.
  const warp = el("pattern", { id: "lw-warp", width: 58, height: 170, patternUnits: "userSpaceOnUse" }, defs);
  for (const [x, wd, o] of [[5, 0.9, 1], [19.5, 1.3, 0.8], [33, 0.7, 0.65], [47.5, 1.1, 0.9]]) {
    el("rect", { x, y: 0, width: wd, height: 170, class: "lw-warp-thread", opacity: o }, warp);
  }
  el("rect", { x: 6.2, y: 0, width: 0.6, height: 170, class: "lw-warp-shine" }, warp);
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

// Seeded randomness, so the loom is worn the same way every time.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Knock a piece a little out of true about its centre.
const askew = (node, deg, cx, cy) => node.setAttribute("transform", `rotate(${deg} ${cx} ${cy})`);

// A cord lashed round a joint: a few wraps, a little loose.
function lashing(g, x, y, size = 16) {
  let d = "";
  for (let k = 0; k < 4; k++) d += `M${x - size / 2} ${y - size / 2 + k * 5}l${size} ${size * 0.45}`;
  d += `M${x + size / 2} ${y - size / 2}l${-size} ${size}`;
  el("path", { d, class: "lw-lash" }, g);
}

// A cobweb in a corner: threads from the corner, sagging rings between.
function cobweb(g, x, y, dirX, dirY, r, rand) {
  const spokes = 5;
  const angles = Array.from({ length: spokes }, (_, k) => (k / (spokes - 1)) * (Math.PI / 2) + (rand() - 0.5) * 0.12);
  const at = (a, rr) => ({ x: x + Math.cos(a) * rr * dirX, y: y + Math.sin(a) * rr * dirY });
  let d = "";
  for (const a of angles) {
    const p = at(a, r);
    d += `M${x} ${y}L${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  }
  for (let ring = 1; ring <= 4; ring++) {
    const rr = (r * ring) / 4.4;
    angles.forEach((a, k) => {
      const p = at(a, rr);
      if (!k) d += `M${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      else {
        const m = at((a + angles[k - 1]) / 2, rr * 0.86);
        d += `Q${m.x.toFixed(1)} ${m.y.toFixed(1)} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      }
    });
  }
  el("path", { d, class: "lw-web" }, g);
}

// A broken end: a fine strand hanging from (x, y), curling at the tip.
function looseEnd(g, x, y, len, rand) {
  const sway = (rand() - 0.5) * 18;
  const curl = rand() < 0.5 ? -1 : 1;
  el("path", { d: `M${x} ${y}q${sway} ${len * 0.5} ${sway * 0.4} ${len}q${curl * 7} 6 ${curl * 3} 12`, class: "lw-loose" }, g);
}

// The floor loom round the board, drawn behind the map: old, mended and
// out of true, its warp fine and broken in places. `bottom` is the lowest
// node of the Weft (px). Until the Pattern opens, the woven cloth lies
// below the map and creeps up toward it as you weave; once it opens,
// `clothTop` is where the Pattern begins, and the Pattern is the cloth: the
// reed sits on its top edge, the fell. Returns the setter: fraction woven.
export function loomFrame(g, { w, h, bottom, clothTop = null }) {
  const rand = rng(1871);
  const post = 32;
  const inner = { x0: post + 14, x1: w - post - 14 };
  const iw = inner.x1 - inner.x0;
  const beamY = 18;
  const beamH = 40;
  const breastH = 38;
  const breastY = h - 158;
  const fellMax = breastY - 18;
  const room = Math.max(0, fellMax - bottom - 140);
  // Warp from the warp beam down to the cloth.
  const warp = el("rect", { x: inner.x0, y: beamY + beamH / 2, width: iw, height: 0, fill: "url(#lw-warp)", class: "lw-warp" }, g);
  // A few warp ends gone slack, bowing out of line.
  const slack = el("g", { class: "lw-slack" }, g);
  // The cloth already woven, rolling onto the breast beam.
  const cloth = el("rect", { x: inner.x0, width: iw, y: fellMax, height: 0, class: "lw-cloth" }, g);
  const clothTex = el("rect", { x: inner.x0, width: iw, y: fellMax, height: 0, fill: "url(#lw-weave-gatefield)", class: "lw-cloth-tex" }, g);
  const fell = el("rect", { x: inner.x0, width: iw, y: fellMax, height: 2, class: "lw-fell" }, g);
  // The reed in its beater, just above the fell: it follows the cloth.
  const reed = el("g", { class: "lw-beater" }, g);
  const reedIn = el("g", {}, reed);
  el("rect", { x: inner.x0 - 10, y: 0, width: iw + 20, height: 7, rx: 3, fill: "url(#lw-wood-beam)", class: "lw-wood" }, reedIn);
  el("rect", { x: inner.x0, y: 7, width: iw, height: 22, fill: "url(#lw-reed)", class: "lw-reed" }, reedIn);
  el("rect", { x: inner.x0 - 10, y: 29, width: iw + 20, height: 9, rx: 3, fill: "url(#lw-wood-beam)", class: "lw-wood" }, reedIn);
  askew(reedIn, 0.25, w / 2, 20);

  // Posts, left and right: leaning a touch, cracked and knotted.
  for (const [x, lean] of [[10, 0.22], [w - 10 - post, -0.3]]) {
    const p = el("g", {}, g);
    el("rect", { x, y: 4, width: post, height: h - 8, rx: 6, fill: "url(#lw-wood-post)", class: "lw-wood" }, p);
    el("rect", { x: x + 5, y: 14, width: 2, height: h - 28, rx: 1, class: "lw-grain" }, p);
    el("rect", { x: x + post - 10, y: 40, width: 1.5, height: h - 80, rx: 0.75, class: "lw-grain" }, p);
    // Cracks: jagged splits running with the grain.
    for (let k = 0; k < 4; k++) {
      const y0 = 60 + rand() * (h - 260);
      const cx = x + 8 + rand() * (post - 16);
      let d = `M${cx.toFixed(1)} ${y0.toFixed(1)}`;
      let yy = y0;
      for (let j = 0; j < 6; j++) {
        yy += 14 + rand() * 22;
        d += `L${(cx + (rand() - 0.5) * 5).toFixed(1)} ${yy.toFixed(1)}`;
      }
      el("path", { d, class: "lw-crack" }, p);
    }
    for (let k = 0; k < 3; k++) {
      const ky = 120 + rand() * (h - 300);
      el("ellipse", { cx: x + post / 2 + (rand() - 0.5) * 8, cy: ky, rx: 4 + rand() * 3, ry: 9 + rand() * 6, class: "lw-knot" }, p);
    }
    askew(p, lean, x + post / 2, h / 2);
  }
  // The warp beam: a roller wound with the warp, a little out of level.
  const beam = el("g", {}, g);
  el("rect", { x: 18, y: beamY, width: w - 36, height: beamH, rx: beamH / 2, fill: "url(#lw-wood-beam)", class: "lw-wood" }, beam);
  el("rect", { x: inner.x0 + 8, y: beamY + 5, width: iw - 16, height: beamH - 10, rx: 8, fill: "url(#lw-wound)", class: "lw-wound" }, beam);
  el("rect", { x: inner.x0 + 8, y: beamY + 5, width: iw - 16, height: beamH - 10, rx: 8, class: "lw-wound-shade" }, beam);
  askew(beam, -0.35, w / 2, beamY + beamH / 2);
  peg(g, 26, beamY + beamH / 2, 9);
  peg(g, w - 26, beamY + beamH / 2, 9);
  // Lease sticks: thin, and not quite parallel.
  [[beamY + beamH + 34, 0.5], [beamY + beamH + 54, -0.4]].forEach(([y, deg]) => {
    const stick = el("rect", { x: inner.x0 - 6, y, width: iw + 12, height: 6, rx: 3, fill: "url(#lw-wood-beam)", class: "lw-wood lw-stick" }, g);
    askew(stick, deg, w / 2, y + 3);
  });
  // Two heddle shafts, hung by cords; the second sags at one end.
  let y = beamY + beamH + 80;
  for (let k = 0; k < 2; k++) {
    const shaft = el("g", {}, g);
    el("rect", { x: inner.x0 + 4, y: y + 7, width: iw - 8, height: 36, fill: "url(#lw-heddle)", class: "lw-heddles" }, shaft);
    for (const yy of [y, y + 43]) el("rect", { x: inner.x0 - 4, y: yy, width: iw + 8, height: 7, rx: 3, fill: "url(#lw-wood-beam)", class: "lw-wood" }, shaft);
    askew(shaft, k ? 0.9 : -0.2, k ? inner.x0 : w / 2, y);
    for (const x of [inner.x0 + 30, inner.x1 - 30]) el("line", { x1: x, y1: beamY + beamH, x2: x, y2: y + (k && x > w / 2 ? iw * 0.0157 : 0), class: "lw-cord" }, g);
    y += 70;
  }
  // The breast beam with the cloth wound on it.
  const breast = el("g", {}, g);
  el("rect", { x: 18, y: breastY, width: w - 36, height: breastH, rx: breastH / 2, fill: "url(#lw-wood-beam)", class: "lw-wood" }, breast);
  const roll = el("rect", { x: inner.x0 + 6, y: breastY + 6, width: iw - 12, height: breastH - 12, rx: 10, class: "lw-roll" }, breast);
  const rollTex = el("rect", { x: inner.x0 + 6, y: breastY + 6, width: iw - 12, height: breastH - 12, rx: 10, fill: "url(#lw-weave-gatefield)", class: "lw-roll-tex" }, breast);
  askew(breast, 0.3, w / 2, breastY + breastH / 2);
  peg(g, 26, breastY + breastH / 2, 9);
  peg(g, w - 26, breastY + breastH / 2, 9);
  // Lashed joints where the beams meet the posts.
  for (const yy of [beamY + beamH / 2, breastY + breastH / 2]) {
    lashing(g, 10 + post / 2, yy - 18);
    lashing(g, w - 10 - post / 2, yy - 18);
  }
  // The treadles: one hangs askew on a frayed cord, one has lost its peg.
  const treadles = 6;
  const span = Math.min(iw, 560);
  const tx0 = w / 2 - span / 2;
  el("rect", { x: tx0 - 20, y: h - 40, width: span + 40, height: 10, rx: 5, fill: "url(#lw-wood-beam)", class: "lw-wood" }, g);
  for (let k = 0; k < treadles; k++) {
    const x = tx0 + (span * (k + 0.5)) / treadles - 8;
    const top = breastY + breastH + 14;
    const tr = el("rect", { x, y: top, width: 16, height: h - breastY - breastH - 48, rx: 5, fill: "url(#lw-wood-post)", class: "lw-wood lw-treadle" }, g);
    if (k === 4) {
      askew(tr, 7, x + 8, top);
      el("path", { d: `M${x + 8} ${breastY + breastH}v7m1 3q4 3 -1 6`, class: "lw-cord" }, g);
    } else {
      el("line", { x1: x + 8, y1: breastY + breastH, x2: x + 8, y2: top + 2, class: "lw-cord" }, g);
    }
    if (k !== 1) peg(g, x + 8, h - 35, 4.5);
  }
  // Cobwebs in the corners of the frame.
  cobweb(g, inner.x0 - 14, beamY + beamH, 1, 1, 110, rand);
  cobweb(g, inner.x1 + 14, beamY + beamH, -1, 1, 80, rand);
  cobweb(g, inner.x0 - 14, breastY, 1, -1, 70, rand);
  cobweb(g, inner.x1 + 14, breastY, -1, -1, 120, rand);
  // Broken warp ends hanging from the beam and the heddles.
  const loose = el("g", { class: "lw-loose-ends" }, g);
  for (let k = 0; k < 9; k++) looseEnd(loose, inner.x0 + 20 + rand() * (iw - 40), beamY + beamH + (k % 3) * 70 + 6, 40 + rand() * 70, rand);

  return (frac) => {
    const k = Math.max(0, Math.min(1, frac || 0));
    const y0 = clothTop ?? fellMax - (24 + k * room);
    for (const r of [cloth, clothTex]) {
      r.setAttribute("y", y0);
      r.setAttribute("height", Math.max(0, breastY - y0));
    }
    fell.setAttribute("y", y0 - 1);
    const top = beamY + beamH / 2;
    warp.setAttribute("height", Math.max(0, y0 - top));
    reed.setAttribute("transform", `translate(0 ${y0 - 46})`);
    // The slack ends bow between the beam and the fell.
    if (slack.dataset.fell !== String(Math.round(y0))) {
      slack.dataset.fell = String(Math.round(y0));
      const r2 = rng(77);
      let d = "";
      for (let j = 0; j < 7; j++) {
        const x = inner.x0 + 30 + r2() * (iw - 60);
        d += `M${x.toFixed(1)} ${top}Q${(x + (r2() - 0.5) * 60).toFixed(1)} ${((top + y0) / 2).toFixed(1)} ${x.toFixed(1)} ${y0.toFixed(1)}`;
      }
      slack.replaceChildren(el("path", { d, class: "lw-slack-end" }));
    }
    const thick = 6 + k * 10;
    for (const r of [roll, rollTex]) {
      r.setAttribute("y", breastY + breastH / 2 - thick - 4);
      r.setAttribute("height", 2 * thick + 8);
    }
  };
}

// Era I: a round hoop loom about the Hub. Fine warp spokes run from the Hub
// to the hoop; a few have gone slack and two have broken. The hoop is
// spliced and lashed where it once split.
export function hoopLoom(back, hub, unit, { radius = 7.25, spokes = 48 } = {}) {
  const rand = rng(48);
  const r = radius * unit;
  const g = el("g", { class: "lw-hoop" }, back);
  el("circle", { cx: hub.x, cy: hub.y, r, class: "lw-hoop-ground" }, g);
  let taut = "";
  let loose = "";
  for (let k = 0; k < spokes; k++) {
    const a = (k / spokes) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const x0 = hub.x + c * 34;
    const y0 = hub.y + s * 34;
    const x1 = hub.x + c * (r - 8);
    const y1 = hub.y + s * (r - 8);
    if (k === 11 || k === 30) {
      // Broken: a stub at the hoop, and a curl hanging from the Hub.
      loose += `M${x1.toFixed(1)} ${y1.toFixed(1)}L${(hub.x + c * (r - 60)).toFixed(1)} ${(hub.y + s * (r - 60) + 8).toFixed(1)}`;
      loose += `M${x0.toFixed(1)} ${y0.toFixed(1)}Q${(hub.x + c * 120).toFixed(1)} ${(hub.y + s * 120 + 30).toFixed(1)} ${(hub.x + c * 150).toFixed(1)} ${(hub.y + s * 150 + 60).toFixed(1)}`;
    } else if (rand() < 0.12) {
      const m = (r + 34) / 2;
      loose += `M${x0.toFixed(1)} ${y0.toFixed(1)}Q${(hub.x + c * m + 14).toFixed(1)} ${(hub.y + s * m + 18).toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
    } else taut += `M${x0.toFixed(1)} ${y0.toFixed(1)}L${x1.toFixed(1)} ${y1.toFixed(1)}`;
  }
  el("path", { d: taut, class: "lw-spokes" }, g);
  el("path", { d: loose, class: "lw-spokes lw-spokes--slack" }, g);
  el("circle", { cx: hub.x, cy: hub.y, r, class: "lw-hoop-rim lw-wood-ring" }, g);
  el("circle", { cx: hub.x, cy: hub.y, r: r - 5, class: "lw-hoop-line" }, g);
  el("circle", { cx: hub.x, cy: hub.y, r: r + 5, class: "lw-hoop-line" }, g);
  // The splice: a crack across the rim, lashed over.
  const sa = (200 / 180) * Math.PI;
  const sx = hub.x + Math.cos(sa) * r;
  const sy = hub.y + Math.sin(sa) * r;
  el("path", { d: `M${sx - 4} ${sy - 9}l5 6l-3 4l4 7`, class: "lw-crack" }, g);
  lashing(g, sx + 2, sy - 22, 14);
  lashing(g, sx + 6, sy + 20, 14);
  const pegs = el("g", { class: "lw-hoop-pegs" }, g);
  for (let k = 0; k < spokes; k += 2) {
    if (k === 22) continue; // one lost
    const a = (k / spokes) * Math.PI * 2;
    el("circle", { cx: hub.x + Math.cos(a) * r, cy: hub.y + Math.sin(a) * r, r: 3.5 }, pegs);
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
