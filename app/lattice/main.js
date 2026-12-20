// Lattice: level list, the board (SVG), node sheet, undo and results. Loom
// trials and Drifter skirmishes (#/loom/<id>[/<charm>]) play on the same board.
import { LEVELS, CHAPTERS } from "./levels.js";
import { TRIALS, SKIRMISHES } from "./trials.js";
import {
  parseLevel, createState, apply, neighbours, moveBlocker, nodeActions,
  tierCost, STAT_KINDS, foeMight, sealValue, sealNeed, arrival, isEdgeOpen, edgeBetween,
  gearTurn, patrolAt, parFor, CHARMS, thirdStar, charmKey,
} from "./sim.js";
import { loadLattice, recordLatticeWin, isLatticeUnlocked, latticeStars, latticeNext } from "./save.js";
import { CHARM_INFO, DRIFTER_THREAD, WARDEN_SPOOL } from "./loom-map.js";
import {
  recordTrial, trialBlocker, trialStars, ownedCharms, trialTerms, approach, keysEarned,
  recordSkirmish, skirmishBlocker, charmSlots, motifBonus, patternRecords, ordealHp,
} from "./loom.js";
import { LOOM_MAP, loadLoom, saveLoom, loomContext, isLoomOpen } from "./loom-save.js";
import { loadProgress } from "../game/save.js";
import { unlockAudio, play, buzz } from "../game/audio.js";
import { sceneFor, drawScene } from "./scenes.js";
import { yarn } from "./yarn.js";

const SVG = "http://www.w3.org/2000/svg";
// Spacing between eras (along) and between rows (across). On a tall screen
// the board turns so the eras run top to bottom.
const ALONG = 130;
const ACROSS = 104;
const ALONG_TALL = 124;
const ACROSS_TALL = 96;
const PAD = 70;
const TOP = 54; // room for the era banners
const NODE_R = 30;

const $ = (sel) => document.querySelector(sel);
const parsed = new Map(LEVELS.map((l) => [l.id, parseLevel(l)]));
const TRIAL_DEFS = new Map([...TRIALS, ...SKIRMISHES].map((t) => [t.id, t]));
const parsedTrials = new Map([...TRIAL_DEFS].map(([id, t]) => [id, parseLevel(t)]));

const el = {
  root: $("#lattice"),
  stage: $("#lattice-stage"),
  board: $("#lattice-board"),
  name: $("#lattice-name"),
  steps: $("#lattice-steps"),
  stats: $("#lattice-stats"),
  sheet: $("#lattice-sheet"),
  hint: $("#lattice-hint"),
  win: $("#lattice-win"),
  winStars: $("#lattice-win-stars"),
  winList: $("#lattice-win-list"),
  winNext: $("#lattice-next"),
  winLevels: $("#lattice-levels"),
  select: $("#lattice-select"),
  total: $("#lattice-star-total"),
};

// 24-unit icons, drawn centred on each node.
const ICONS = {
  start: "M12 5a7 7 0 1 1 0 14 7 7 0 0 1 0-14zm0 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  atk: "M19.5 2.5H22v2.5L11.4 15.6l1.4 1.4-1.4 1.4-2-2-3.3 3.3a1.5 1.5 0 0 1-2.2-2.2L7.2 14.2l-2-2 1.4-1.4 1.4 1.4z",
  def: "M12 2 20 5v6c0 5.2-3.4 9.4-8 11-4.6-1.6-8-5.8-8-11V5z",
  hp: "M12 21s-8.5-5.3-8.5-11.2A4.7 4.7 0 0 1 12 7a4.7 4.7 0 0 1 8.5 2.8C20.5 15.7 12 21 12 21z",
  cache: "M12 2 20 10 12 22 4 10z",
  foe: "M3 4l4.5 3.5L12 3l4.5 4.5L21 4l-1.8 10.5C17.8 18.4 15 21 12 21s-5.8-2.6-7.2-6.5zm6 8a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm6 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z",
  warden: "M2.5 18.5 4.5 6.5l4.7 5L12 4l2.8 7.5 4.7-5 2 12zM4 20h16v2H4z",
  rest: "M12 2c1.2 4 6.5 6.2 6.5 12A6.5 6.5 0 0 1 5.5 14c0-3 1.7-5 3-6.8.2 2.8 1.2 4 2.4 4.5C10.6 8.5 11 5 12 2z",
  key: "M15 3a6 6 0 1 1-4.7 9.7L4 19v3H1v-3.4l7.4-7.4A6 6 0 0 1 15 3zm1.5 3.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4z",
  lock: "M7 10V7a5 5 0 0 1 10 0v3h2v12H5V10zm2.5 0h5V7a2.5 2.5 0 0 0-5 0z",
  rune: "M12 2 21 7v10l-9 5-9-5V7zm0 5-4 5 4 5 4-5z",
  socket: "M12 2 21 7v10l-9 5-9-5V7zm0 3.2L5.8 8.6v6.8L12 18.8l6.2-3.4V8.6z",
  relic: "M12 2l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17l-6.1 3.4 1.5-6.8L2.2 9l6.9-.7z",
  empty: "M12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6z",
  shard: "M12 2 20 10 12 22 4 10z",
  seal: "M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 4-1.9 4.1-4.4.5 3.3 3-1 4.4L12 15.8l4 2.2-1-4.4 3.3-3-4.4-.5z",
  gear: "M10.3 1.5h3.4l.6 3a8 8 0 0 1 2.2 1.3l2.9-1 1.7 3-2.3 2a8 8 0 0 1 0 2.5l2.3 2-1.7 3-2.9-1a8 8 0 0 1-2.2 1.3l-.6 3h-3.4l-.6-3a8 8 0 0 1-2.2-1.3l-2.9 1-1.7-3 2.3-2a8 8 0 0 1 0-2.5l-2.3-2 1.7-3 2.9 1a8 8 0 0 1 2.2-1.3zM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z",
  charm: "M12 2a5 5 0 0 1 3.6 8.5L21 20h-3.2L12 13.4 6.2 20H3l5.4-9.5A5 5 0 0 1 12 2zm0 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4z",
  patrol: "M12 4C6.5 4 2.6 8.4 1 12c1.6 3.6 5.5 8 11 8s9.4-4.4 11-8c-1.6-3.6-5.5-8-11-8zm0 3.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zm0 2.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4z",
};
const STAT_NAME = { atk: "Might", def: "Guard", hp: "Vigor" };
const RUNE_NAME = { might: "Might rune", guard: "Guard rune", vigor: "Vigor rune", link: "Link rune" };
const KIND_NAME = {
  start: "Start", atk: "Might node", def: "Guard node", hp: "Vigor node", cache: "Shard cache",
  rest: "Spring", key: "Key", lock: "Lock", rune: "Rune", socket: "Socket", relic: "Relic", empty: "Junction",
  seal: "Seal", gear: "Gear",
};
const EDGE_NOTE = {
  one: () => "A current: you can't come back along it.",
  crumble: () => "A crumbling bridge: it falls once you cross it.",
  thorn: (level) => `Thorns: crossing costs ${level.thorns} HP, either way.`,
};
const SIDE_R = NODE_R + 9; // radius of the shield and soft-side arcs

let progress = loadLattice();
let current = null; // { def, level, history, selected, view, nodes: Map }
let tween = null;
let lastSize = ""; // stage size at the last fit
// The space the board has. Measured from the stage, never from the SVG, whose
// own percentage size iOS Safari doesn't resolve against the grid row.
const stageRect = () => el.stage.getBoundingClientRect();
const boardBox = () => {
  const r = stageRect();
  return `${Math.round(r.width)}x${Math.round(r.height)}`;
};
// Give the SVG exactly the stage's size, in pixels.
function sizeBoard() {
  const r = stageRect();
  el.board.style.width = `${Math.round(r.width)}px`;
  el.board.style.height = `${Math.round(r.height)}px`;
}

// ---------- Level list ----------

function starIcons(n, label) {
  const wrap = document.createElement("span");
  wrap.className = "stars";
  wrap.setAttribute("aria-label", label ?? `${n} of 3 stars`);
  for (let i = 0; i < 3; i++) {
    const star = document.createElement("span");
    star.className = i < n ? "star is-on" : "star";
    star.setAttribute("aria-hidden", "true");
    star.textContent = "★";
    wrap.append(star);
  }
  return wrap;
}

function renderSelect() {
  if (!el.select) return;
  el.select.replaceChildren();
  let total = 0;
  let group = null;
  for (const ch of CHAPTERS) {
    if (ch.group && ch.group !== group) {
      group = ch.group;
      const heading = document.createElement("h3");
      heading.className = "stage-group";
      heading.textContent = group;
      el.select.append(heading);
    }
    const card = document.createElement("section");
    card.className = "card world";
    const h = document.createElement("h3");
    h.className = "card__title";
    h.textContent = `Chapter ${ch.id} · ${ch.name}`;
    if (ch.optional) {
      card.classList.add("world--optional");
      const tag = document.createElement("span");
      tag.className = "world__tag";
      tag.textContent = "Optional";
      h.append(" ", tag);
    }
    const grid = document.createElement("div");
    grid.className = "level-grid";
    for (const level of LEVELS.filter((l) => l.id.startsWith(`${ch.id}-`))) {
      const stars = latticeStars(progress, level);
      total += stars;
      const open = isLatticeUnlocked(progress, level.id);
      const item = document.createElement(open ? "a" : "span");
      item.className = open ? "level" : "level is-locked";
      item.dataset.lattice = level.id;
      const num = document.createElement("span");
      num.className = "level__num";
      num.textContent = level.id;
      const name = document.createElement("span");
      name.className = "level__name";
      name.textContent = open ? level.name : "Locked";
      item.append(num, name);
      if (open) {
        item.href = `#/lattice/${level.id}`;
        item.setAttribute("aria-label", `Stage ${level.id}, ${level.name}, ${stars} of 3 stars`);
        item.append(starIcons(stars));
      } else {
        item.setAttribute("aria-label", `Stage ${level.id}, locked`);
      }
      grid.append(item);
    }
    card.append(h);
    if (ch.teaches) {
      const teaches = document.createElement("p");
      teaches.className = "card__text card__text--small world__teaches";
      teaches.textContent = ch.teaches;
      card.append(teaches);
    }
    card.append(grid);
    el.select.append(card);
  }
  if (el.total) el.total.textContent = `${total} / ${LEVELS.length * 3}`;
}

// ---------- Board ----------

const make = (tag, attrs = {}, parent = null) => {
  const node = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (parent) parent.append(node);
  return node;
};
// Board position of era column `c` and row `r`.
function place(c, r) {
  return current.tall
    ? { x: PAD + r * ACROSS_TALL, y: PAD + TOP + c * ALONG_TALL }
    : { x: PAD + c * ALONG, y: PAD + TOP + r * ACROSS };
}
const pos = (n) => place(n.at[0], n.at[1]);

// Lay the board out whichever way shows it larger on this screen.
function pickTall(level) {
  const rect = stageRect();
  if (!rect.width || !rect.height) return false;
  const was = current.tall;
  const fit = (tall) => {
    current.tall = tall;
    const { w, h } = boardSize(level);
    return Math.min(rect.width / w, rect.height / h);
  };
  const tall = fit(true) > fit(false) * 1.05;
  current.tall = was;
  return tall;
}

function boardSize(level) {
  const nodes = Object.values(level.nodes);
  const cols = Math.max(...nodes.map((n) => n.at[0])) + 1;
  const rows = Math.max(...nodes.map((n) => n.at[1])) + 1;
  const far = place(cols - 1, rows - 1);
  return { cols, w: far.x + PAD, h: far.y + PAD };
}

function iconPath(parent, kind, cls = "ln__icon") {
  return make("path", { d: ICONS[kind] || ICONS.empty, class: cls, transform: "translate(-12 -12)", "fill-rule": "evenodd" }, parent);
}

function nodeLabel(level, s, n) {
  if (n.kind === "foe" || n.kind === "warden") return s.marks[n.id] === "down" ? "" : n.name;
  if (STAT_KINDS.includes(n.kind)) {
    const cost = tierCost(s, n);
    const tier = s.marks[n.id] || 0;
    return cost === null ? "Max" : `+${n.gain[tier]} · ${cost}◆`;
  }
  if (n.kind === "cache") return s.marks[n.id] ? "" : `+${n.shards}◆`;
  if (n.kind === "rune") return s.marks[n.id] ? "" : RUNE_NAME[n.rune].replace(" rune", "");
  if (n.kind === "socket") return s.marks[n.id] ? RUNE_NAME[s.marks[n.id]].replace(" rune", "") : "Socket";
  if (n.kind === "key") return s.marks[n.id] ? "" : "Key";
  if (n.kind === "lock") return s.marks[n.id] ? "Open" : "Lock";
  if (n.kind === "rest") return s.marks[n.id] ? "Used" : "Spring";
  if (n.kind === "relic") return s.marks[n.id] ? "" : "Relic";
  if (n.kind === "seal") return `${STAT_NAME[n.stat]} ${sealNeed(s, n)}`;
  if (n.kind === "gear") return "Gear";
  return "";
}

// A gear's open arms after it turns `extra` more notches.
function gearArms(n, s, extra = 0) {
  const len = n.spokes.length;
  const turn = gearTurn(s, n) + extra;
  return (n.arms ?? [0]).map((k) => n.spokes[(k + turn) % len]);
}

// The names of nodes, as a list a person reads: "A, B and C".
function listNames(level, ids) {
  const names = ids.map((id) => nodeTitle(level.nodes[id]).toLowerCase());
  return names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

function buildBoard() {
  const { level } = current;
  const svg = el.board;
  svg.replaceChildren();
  sizeBoard();
  current.tall = pickTall(level);
  const size = boardSize(level);
  current.size = size;
  // The board's scene: its chapter's, or its place on the Loom's.
  el.root.dataset.scene = current.scene;
  drawScene(svg, current.scene, size);
  // Era banners: columns split evenly between the level's eras.
  const eras = level.eras || [];
  const bands = make("g", { class: "lb-bands" }, svg);
  const edge = (c) => (current.tall ? place(c, 0).y : place(c, 0).x);
  const span = current.tall ? size.h : size.w;
  eras.forEach((name, i) => {
    const c0 = Math.round((i * size.cols) / eras.length);
    const c1 = Math.round(((i + 1) * size.cols) / eras.length);
    const a0 = i === 0 ? 0 : edge(c0 - 0.5);
    const a1 = i === eras.length - 1 ? span : edge(c1 - 0.5);
    const cls = `lb-band lb-band--${i % 2}`;
    if (current.tall) {
      make("rect", { x: 0, y: a0, width: size.w, height: a1 - a0, class: cls }, bands);
      const t = make("text", { x: size.w / 2, y: i === 0 ? 34 : a0 + 17, class: "lb-era", "text-anchor": "middle" }, bands);
      t.textContent = name.toUpperCase();
    } else {
      make("rect", { x: a0, y: 0, width: a1 - a0, height: size.h, class: cls }, bands);
      const t = make("text", { x: (a0 + a1) / 2, y: 34, class: "lb-era", "text-anchor": "middle" }, bands);
      t.textContent = name.toUpperCase();
    }
  });
  const edges = make("g", { class: "lb-edges" }, svg);
  current.edgeEls = [];
  for (const [a, b, kind, key] of level.edges) {
    const pa = pos(level.nodes[a]);
    const pb = pos(level.nodes[b]);
    // Yarn: slack until you've walked it, then a taut twisted cord. Paths
    // with marks along them stay taut; planks aren't twisted.
    const cord = yarn(edges, [pa, pb], { cls: `le le--${kind}`, slack: kind !== "thorn" && kind !== "one", twist: kind !== "crumble", seed: a.length + b.length });
    const line = cord.core;
    let arrow = null;
    if (kind === "thorn") {
      // Little barbs across the path.
      const angle = (Math.atan2(pb.y - pa.y, pb.x - pa.x) * 180) / Math.PI;
      const len = Math.hypot(pb.x - pa.x, pb.y - pa.y);
      arrow = make("g", { class: "le-thorns" }, edges);
      const count = Math.max(2, Math.round((len - 2 * NODE_R) / 26));
      for (let k = 1; k <= count; k++) {
        const t = (NODE_R + ((len - 2 * NODE_R) * k) / (count + 1)) / len;
        const x = pa.x + (pb.x - pa.x) * t;
        const y = pa.y + (pb.y - pa.y) * t;
        make("path", { d: "M-5 -9 L0 0 L-5 9", transform: `translate(${x} ${y}) rotate(${angle + (k % 2 ? 0 : 180)})` }, arrow);
      }
    }
    if (kind === "one") {
      // Chevrons along the current, pointing from a to b.
      const angle = (Math.atan2(pb.y - pa.y, pb.x - pa.x) * 180) / Math.PI;
      arrow = make("g", { class: "le-arrow" }, edges);
      for (const t of [0.4, 0.6]) {
        const x = pa.x + (pb.x - pa.x) * t;
        const y = pa.y + (pb.y - pa.y) * t;
        make("path", { d: "M-6 -8 L4 0 L-6 8", transform: `translate(${x} ${y}) rotate(${angle})` }, arrow);
      }
    }
    current.edgeEls.push({ a, b, line, cord, arrow, kind, key, link: false, edge: level.edges[current.edgeEls.length] });
  }
  for (const [a, b] of level.links) {
    const pa = pos(level.nodes[a]);
    const pb = pos(level.nodes[b]);
    const cord = yarn(edges, [pa, pb], { cls: "le le--link", seed: a.length });
    current.edgeEls.push({ a, b, line: cord.core, cord, link: true });
  }
  // Patrol beats: a faint loop under the nodes.
  const beats = make("g", { class: "lb-beats" }, svg);
  for (const p of level.patrols) {
    const pts = p.route.map((id) => pos(level.nodes[id]));
    const d = pts.map((q, i) => `${i ? "L" : "M"}${q.x} ${q.y}`).join(" ") + " Z";
    make("path", { d, class: "lbeat" }, beats);
  }
  const nodesG = make("g", { class: "lb-nodes" }, svg);
  current.nodeEls = new Map();
  for (const n of Object.values(level.nodes)) {
    const p = pos(n);
    const g = make("g", { class: `ln ln--${n.kind}`, transform: `translate(${p.x} ${p.y})`, "data-id": n.id }, nodesG);
    make("circle", { r: NODE_R + 22, class: "ln__hit" }, g);
    make("circle", { r: NODE_R + 7, class: "ln__halo" }, g);
    make("circle", { r: NODE_R, class: "ln__ring" }, g);
    iconPath(g, n.kind === "rune" ? "rune" : n.kind);
    const pips = make("g", { class: "ln__pips" }, g);
    if (STAT_KINDS.includes(n.kind)) {
      n.cost.forEach((_, i) => {
        const angle = (-90 + (i - (n.cost.length - 1) / 2) * 26) * (Math.PI / 180);
        make("circle", { r: 4.5, cx: Math.cos(angle) * (NODE_R + 1), cy: Math.sin(angle) * (NODE_R + 1), class: "ln__pip", "data-tier": i + 1 }, pips);
      });
    }
    if (n.kind === "seal") g.classList.add(`ln--seal-${n.stat}`);
    if (n.sides) {
      // Shields (guard up) and soft sides (guard down), facing that neighbour.
      for (const [x, d] of Object.entries(n.sides)) {
        const q = pos(level.nodes[x]);
        const a = Math.atan2(q.y - p.y, q.x - p.x);
        const w = 0.62;
        const p0 = { x: Math.cos(a - w) * SIDE_R, y: Math.sin(a - w) * SIDE_R };
        const p1 = { x: Math.cos(a + w) * SIDE_R, y: Math.sin(a + w) * SIDE_R };
        make("path", { d: `M${p0.x} ${p0.y} A${SIDE_R} ${SIDE_R} 0 0 1 ${p1.x} ${p1.y}`, class: `ln__side ${d > 0 ? "ln__side--shield" : "ln__side--soft"}` }, g);
        const t = make("text", { x: Math.cos(a) * (SIDE_R + 15), y: Math.sin(a) * (SIDE_R + 15) + 5, class: "ln__sidetext", "text-anchor": "middle" }, g);
        t.textContent = d > 0 ? `+${d}` : `−${-d}`;
      }
    }
    let wax = null;
    if (n.wax) {
      // Waxing foes wear their might now, so you can watch it grow.
      const badge = make("g", { class: "ln__wax", transform: `translate(${NODE_R * 0.78} ${-NODE_R * 0.78})` }, g);
      make("circle", { r: 12 }, badge);
      wax = make("text", { y: 5, "text-anchor": "middle" }, badge);
    }
    const label = make("text", { y: NODE_R + 21, class: "ln__label", "text-anchor": "middle" }, g);
    current.nodeEls.set(n.id, { g, label, wax });
  }
  // Patrols: a token on the node they stand on, and a mark where they go next.
  const patrolsG = make("g", { class: "lb-patrols" }, svg);
  current.patrolEls = level.patrols.map((pt) => {
    const next = make("circle", { r: 9, class: "lpatrol-next" }, patrolsG);
    const g = make("g", { class: "lpatrol" }, patrolsG);
    const body = make("g", { transform: `translate(${-NODE_R * 0.8} ${-NODE_R * 0.8})` }, g);
    make("circle", { r: 15, class: "lpatrol__disc" }, body);
    make("path", { d: ICONS.patrol, class: "lpatrol__icon", transform: "translate(-9 -9) scale(0.75)", "fill-rule": "evenodd" }, body);
    return { p: pt, g, next };
  });
  const seeker = make("g", { class: "seeker" }, svg);
  make("circle", { r: 15, class: "seeker__glow" }, seeker);
  make("circle", { r: 9, class: "seeker__core" }, seeker);
  current.seeker = seeker;
  current.fx = make("g", { class: "lb-fx" }, svg);
  placeSeeker(pos(level.nodes[state().at]));
  fitView();
}

function placeSeeker(p) {
  current.seekerAt = p;
  current.seeker.setAttribute("transform", `translate(${p.x} ${p.y - NODE_R - 4})`);
}

function moveSeekerTo(p) {
  const from = current.seekerAt;
  const t0 = performance.now();
  cancelAnimationFrame(tween);
  const tick = (now) => {
    if (!current) return; // the stage was closed mid-step
    const k = Math.min(1, (now - t0) / 220);
    const e = k * (2 - k);
    placeSeeker({ x: from.x + (p.x - from.x) * e, y: from.y + (p.y - from.y) * e });
    if (k < 1) tween = requestAnimationFrame(tick);
  };
  tween = requestAnimationFrame(tick);
}

function floatText(id, text, cls) {
  const p = pos(current.level.nodes[id]);
  const t = make("text", { x: p.x, y: p.y - NODE_R - 14, class: `lfx ${cls}`, "text-anchor": "middle" }, current.fx);
  t.textContent = text;
  setTimeout(() => t.remove(), 1100);
}

// ---------- View: pan and zoom ----------

function applyView() {
  const v = current.view;
  el.board.setAttribute("viewBox", `${v.x} ${v.y} ${v.w} ${v.h}`);
}

// Show the whole board when it fits at a readable size, else zoom in on you.
function fitView() {
  sizeBoard();
  lastSize = boardBox();
  const rect = stageRect();
  const { w, h } = current.size;
  const aspect = rect.width > 0 && rect.height > 0 ? rect.width / rect.height : w / h;
  const readable = Math.max(PAD * 2 + 4 * ACROSS_TALL, rect.width * 1.45);
  const vw = Math.min(Math.max(w, h * aspect), readable);
  current.view = { x: 0, y: 0, w: vw, h: vw / aspect };
  current.maxW = Math.max(w, h * aspect) * 1.05;
  centreOn(pos(current.level.nodes[state().at]), true);
  frameAround(state().at);
}

function clampView() {
  const v = current.view;
  const { w, h } = current.size;
  v.x = v.w >= w ? (w - v.w) / 2 : Math.max(0, Math.min(w - v.w, v.x));
  v.y = v.h >= h ? (h - v.h) / 2 : Math.max(0, Math.min(h - v.h, v.y));
}

function centreOn(p, force = false) {
  const v = current.view;
  const margin = Math.min(v.w, v.h) * 0.22;
  const inside = p.x > v.x + margin && p.x < v.x + v.w - margin && p.y > v.y + margin && p.y < v.y + v.h - margin;
  if (inside && !force) return;
  v.x = p.x - v.w / 2;
  v.y = p.y - v.h / 2;
  clampView();
  applyView();
}

// Scroll just enough to show where you are and every node next to you.
function frameAround(id) {
  const v = current.view;
  const pts = [id, ...neighbours(current.level, state(), id)].map((n) => pos(current.level.nodes[n]));
  const m = NODE_R + 34;
  const x0 = Math.min(...pts.map((p) => p.x)) - m;
  const x1 = Math.max(...pts.map((p) => p.x)) + m;
  const y0 = Math.min(...pts.map((p) => p.y)) - m;
  const y1 = Math.max(...pts.map((p) => p.y)) + m;
  if (x1 - x0 > v.w || y1 - y0 > v.h) {
    // Zoom out just enough to show every neighbour (long edges), if we can.
    const k = Math.max((x1 - x0) / v.w, (y1 - y0) / v.h);
    if (v.w * k <= current.maxW) {
      const cx = (x0 + x1) / 2;
      const cy = (y0 + y1) / 2;
      v.w *= k;
      v.h *= k;
      v.x = cx - v.w / 2;
      v.y = cy - v.h / 2;
      clampView();
      applyView();
    } else {
      centreOn(pos(current.level.nodes[id]), true);
    }
    return;
  }
  if (x0 < v.x) v.x = x0;
  else if (x1 > v.x + v.w) v.x = x1 - v.w;
  if (y0 < v.y) v.y = y0;
  else if (y1 > v.y + v.h) v.y = y1 - v.h;
  clampView();
  applyView();
}

function zoomAt(factor, cx, cy) {
  const v = current.view;
  const nw = Math.max(ALONG * 2.4, Math.min(current.maxW, v.w / factor));
  const k = nw / v.w;
  const px = v.x + cx * v.w;
  const py = v.y + cy * v.h;
  v.w = nw;
  v.h *= k;
  v.x = px - cx * v.w;
  v.y = py - cy * v.h;
  clampView();
  applyView();
}

const pointers = new Map();
let gesture = null;

function onPointerDown(e) {
  unlockAudio();
  el.board.setPointerCapture?.(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 1) {
    gesture = { kind: "pan", moved: 0, start: { x: e.clientX, y: e.clientY }, target: e.target, view: { ...current.view } };
  } else if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    gesture = { kind: "pinch", dist: Math.hypot(a.x - b.x, a.y - b.y), moved: 99 };
  }
}

function onPointerMove(e) {
  if (!pointers.has(e.pointerId) || !gesture) return;
  const rect = el.board.getBoundingClientRect();
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (gesture.kind === "pan" && pointers.size === 1) {
    const dx = e.clientX - gesture.start.x;
    const dy = e.clientY - gesture.start.y;
    gesture.moved = Math.max(gesture.moved, Math.hypot(dx, dy));
    if (gesture.moved < 8) return;
    const k = current.view.w / rect.width;
    current.view.x = gesture.view.x - dx * k;
    current.view.y = gesture.view.y - dy * k;
    clampView();
    applyView();
  } else if (gesture.kind === "pinch" && pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    const dist = Math.hypot(a.x - b.x, a.y - b.y);
    if (gesture.dist > 0) {
      const cx = ((a.x + b.x) / 2 - rect.left) / rect.width;
      const cy = ((a.y + b.y) / 2 - rect.top) / rect.height;
      zoomAt(dist / gesture.dist, cx, cy);
    }
    gesture.dist = dist;
  }
}

function onPointerUp(e) {
  if (!pointers.has(e.pointerId)) return;
  pointers.delete(e.pointerId);
  if (gesture?.kind === "pan" && gesture.moved < 8 && pointers.size === 0) {
    const hit = gesture.target?.closest?.("[data-id]");
    if (hit) tapNode(hit.dataset.id);
  }
  if (pointers.size === 0) gesture = null;
}

// ---------- Playing ----------

const state = () => current.history[current.history.length - 1];
const settings = () => loadProgress();

function feedback(events) {
  const prefs = settings();
  if (prefs.sound) play(events);
  if (prefs.vibrate) buzz(events);
}

function tapNode(id) {
  const s = state();
  if (s.won) return;
  const near = neighbours(current.level, s, s.at).includes(id);
  // A second tap on a reachable node steps there.
  if (current.selected === id && near && !moveBlocker(current.level, s, id)) {
    act({ type: "move", to: id });
    return;
  }
  current.selected = id;
  render();
}

function act(action) {
  const before = state();
  let after;
  try {
    after = apply(current.level, before, action);
  } catch {
    feedback(["denied"]);
    return;
  }
  current.history.push(after);
  if (action.type === "move") {
    const n = current.level.nodes[action.to];
    moveSeekerTo(pos(n));
    const lost = before.hp - after.hp;
    const gained = after.shards - before.shards;
    if (lost > 0) floatText(n.id, `−${lost}`, "lfx--hurt");
    else if (gained > 0) floatText(n.id, `+${gained}◆`, "lfx--gain");
    if (after.keys > before.keys) floatText(n.id, "+Key", "lfx--gain");
    if (after.relic && !before.relic) floatText(n.id, "Relic!", "lfx--gain");
    for (const pt of current.level.patrols) {
      if (after.marks[pt.id] === "down" && before.marks[pt.id] !== "down") floatText(n.id, `${pt.name} beaten`, "lfx--gain");
    }
    const fell = current.level.edges.some(([, , kind, key]) => kind === "crumble" && after.marks[key] && !before.marks[key]);
    if (fell) {
      floatText(before.at, "The bridge falls", "lfx--hurt");
      feedback(["break"]);
    }
    const fought = n.kind === "foe" || n.kind === "warden" || current.level.patrols.some((pt) => after.marks[pt.id] && !before.marks[pt.id]);
    feedback([fought ? "thud" : after.relic && !before.relic ? "gem" : n.kind === "gear" ? "place" : "land"]);
    current.selected = after.at;
    frameAround(after.at);
  } else {
    const word = { rest: "Rested", place: "Placed", upgrade: "Upgraded", wind: "Second wind", turn: "Turned", flip: "The current turns", wait: "You wait" }[action.type] || "Attuned";
    floatText(before.at, word, "lfx--gain");
    frameAround(after.at);
    feedback([action.type === "rest" || action.type === "wind" ? "pocket" : "place"]);
  }
  render();
  if (after.won) setTimeout(showWin, 650);
}

function undo() {
  if (!current || current.history.length < 2) return;
  current.history.pop();
  el.win.hidden = true;
  current.selected = state().at;
  cancelAnimationFrame(tween);
  placeSeeker(pos(current.level.nodes[state().at]));
  frameAround(state().at);
  render();
}

function restartLevel() {
  if (!current) return;
  current.history = [createState(current.level, current.opts)];
  current.selected = state().at;
  el.win.hidden = true;
  cancelAnimationFrame(tween);
  placeSeeker(pos(current.level.nodes[state().at]));
  centreOn(current.seekerAt, true);
  frameAround(state().at);
  render();
}

function statItem(kind, value, label, extra = "") {
  const li = document.createElement("li");
  li.className = `lstat lstat--${kind}${extra}`;
  li.setAttribute("aria-label", label);
  const svg = make("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" });
  make("path", { d: ICONS[kind], "fill-rule": "evenodd" }, svg);
  const v = document.createElement("span");
  v.textContent = value;
  li.append(svg, v);
  return li;
}

function renderStats(s) {
  const items = [
    statItem("hp", `${s.hp}/${s.maxHp}`, `HP ${s.hp} of ${s.maxHp}`, s.hp * 3 <= s.maxHp ? " is-low" : ""),
    statItem("atk", s.atk, `Might ${s.atk}`),
    statItem("def", s.def, `Guard ${s.def}`),
    statItem("shard", s.shards, `${s.shards} shards`),
  ];
  if (s.keys || Object.values(current.level.nodes).some((n) => n.kind === "key" || n.kind === "lock")) {
    items.push(statItem("key", s.keys, `${s.keys} keys`));
  }
  for (const c of s.charms) {
    const name = CHARM_INFO[c].name;
    const used = s.used[c];
    items.push(statItem("charm", used ? `${name} · used` : name, used ? `Charm: ${name}, used` : `Charm: ${name}`, used ? " is-used" : ""));
  }
  for (const [rune, count] of Object.entries(s.runes)) {
    if (count > 0) items.push(statItem("rune", count > 1 ? `${RUNE_NAME[rune].split(" ")[0]} ×${count}` : RUNE_NAME[rune].split(" ")[0], `${RUNE_NAME[rune]} ×${count}`));
  }
  el.stats.replaceChildren(...items);
}

function nodeTitle(n) {
  if (n.kind === "foe" || n.kind === "warden") return n.name;
  if (n.kind === "rune") return RUNE_NAME[n.rune];
  return KIND_NAME[n.kind];
}

function describe(level, s, n) {
  const mark = s.marks[n.id];
  switch (n.kind) {
    case "start": return "Where you began. Tap a glowing node beside you to look at it.";
    case "atk": case "def": case "hp": {
      const tier = mark || 0;
      const what = STAT_NAME[n.kind];
      const tiers = n.gain.map((g, i) => `+${g} for ${n.cost[i]}◆`).join(", then ");
      return tier ? `Attuned (tier ${tier} of ${n.gain.length}). ${what}: ${tiers}.` : `${what}: ${tiers}.`;
    }
    case "cache": return mark ? "Emptied." : `Holds ${n.shards} shards.`;
    case "foe": case "warden": {
      if (mark === "down") return "Beaten.";
      const stats = `HP ${n.hp} · Might ${foeMight(s, n)} · Guard ${n.def || 0}`;
      const way = n.exit && current.exitTo?.[n.exit] ? ` On the Loom, this way out leads to the ${current.exitTo[n.exit]}.` : "";
      const loot = n.kind === "warden" ? `Beat it to finish.${way}` : n.loot ? `Drops ${n.loot}◆.` : "Drops nothing.";
      const wax = n.wax ? ` Waxing: +1 might every ${n.wax} ${n.wax === 1 ? "step" : "steps"} you take.` : "";
      const sides = Object.entries(n.sides || {}).map(([x, d]) =>
        d > 0
          ? ` Shielded toward the ${nodeTitle(level.nodes[x]).toLowerCase()}: guard +${d} if you strike from there.`
          : ` Soft toward the ${nodeTitle(level.nodes[x]).toLowerCase()}: guard −${-d} if you strike from there.`,
      ).join("");
      return `${stats}. ${loot}${wax}${sides}`;
    }
    case "gear": {
      const now = listNames(level, gearArms(n, s));
      const then = listNames(level, gearArms(n, s, 1));
      return `Turns one notch each time you step onto it; only its bright ${(n.arms ?? [0]).length > 1 ? "arms connect" : "arm connects"}. Now: ${now}. Once you step on: ${then}.`;
    }
    case "rest": return mark ? "Already used." : "Refills your HP, once.";
    case "key": return mark ? "Taken." : "Opens one lock.";
    case "lock": return mark ? "Open." : "Needs a key to enter.";
    case "rune": return mark ? "Taken." : `Carry it to a socket.`;
    case "socket": {
      if (mark) return `Holds a ${RUNE_NAME[mark].toLowerCase()}.`;
      const opens = level.links.some(([sock]) => sock === n.id);
      return opens ? "Holds one rune. A link rune here opens its dashed path." : "Holds one rune.";
    }
    case "relic": return mark ? "Taken." : "Take it for the second star.";
    case "seal": {
      const have = sealValue(s, n);
      const what = n.stat === "hp" ? "max HP" : STAT_NAME[n.stat];
      const need = sealNeed(s, n);
      const signet = need < n.need ? " (the Signet asks less)" : "";
      return have >= need
        ? `Open: needs ${what} ${need}${signet}, and you have ${have}.`
        : `Opens once your ${what} reaches ${need}${signet}. You have ${have}.`;
    }
    default: return "A junction.";
  }
}

function button(text, onClick, { primary = true, disabled = false } = {}) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = primary ? "button" : "button button--ghost";
  b.textContent = text;
  b.disabled = disabled;
  b.addEventListener("click", onClick);
  return b;
}

function renderSheet(s) {
  const { level } = current;
  const id = current.selected ?? s.at;
  const n = level.nodes[id];
  const head = document.createElement("div");
  head.className = "lsheet__head";
  const icon = make("svg", { viewBox: "0 0 24 24", class: `lsheet__icon ln--${n.kind}`, "aria-hidden": "true" });
  make("path", { d: ICONS[n.kind === "rune" ? "rune" : n.kind], "fill-rule": "evenodd" }, icon);
  const title = document.createElement("h3");
  title.className = "lsheet__title";
  title.textContent = id === s.at ? `${nodeTitle(n)} · you are here` : nodeTitle(n);
  head.append(icon, title);
  const text = document.createElement("p");
  text.className = "lsheet__text";
  text.textContent = describe(level, s, n);
  const row = document.createElement("div");
  row.className = "lsheet__actions";
  const parts = [head, text];
  for (const pt of level.patrols) {
    if (s.marks[pt.id] === "down" || s.won) continue;
    const here = patrolAt(pt, s.steps) === id;
    const next = patrolAt(pt, s.steps + 1) === id;
    if (!here && !next) continue;
    const p = document.createElement("p");
    p.className = "lsheet__edge";
    const stats = `HP ${pt.hp} · Might ${foeMight(s, pt)} · Guard ${pt.def || 0}${pt.loot ? ` · drops ${pt.loot}◆` : ""}`;
    p.textContent = here
      ? `${pt.name} (${stats}) stands here; next it walks to the ${nodeTitle(level.nodes[patrolAt(pt, s.steps + 1)]).toLowerCase()}.`
      : `${pt.name} (${stats}) walks here next.`;
    parts.push(p);
  }

  if (s.won) {
    text.textContent = "The Warden is beaten.";
  } else if (id === s.at) {
    for (const a of nodeActions(level, s)) {
      if (a.type === "attune" || a.type === "upgrade") {
        const verb = a.type === "attune" ? "Attune" : "Upgrade";
        row.append(button(`${verb}: +${a.gain} ${STAT_NAME[a.stat]} · ${a.cost}◆`, () => act({ type: a.type }), { disabled: !a.ok }));
      } else if (a.type === "rest") {
        row.append(button(a.ok ? `Rest: +${a.gain} HP` : "Rest (HP is full)", () => act({ type: "rest" }), { disabled: !a.ok }));
      } else if (a.type === "wind") {
        row.append(button(`Second wind: +${a.gain} HP`, () => act({ type: "wind" })));
      } else if (a.type === "turn") {
        row.append(button("Linchpin: turn the gear", () => act({ type: "turn" })));
      } else if (a.type === "unwind") {
        row.append(button("Unwind: turn the gear back", () => act({ type: "unwind" })));
      } else if (a.type === "flip") {
        // A current a>b touching this node: after the turn it flows b to a.
        const [from, to] = a.edge.split(">");
        const away = from === id ? to : from;
        const dir = from === id ? "toward you" : "away from you";
        row.append(button(`Undertow: turn the current to the ${nodeTitle(level.nodes[away]).toLowerCase()} (it flows ${dir})`, () => act({ type: "flip", edge: a.edge })));
      } else if (a.type === "wait") {
        row.append(button("Escapement: wait a step", () => act({ type: "wait" }), { disabled: !a.ok }));
      } else if (a.type === "place") {
        const what = a.rune === "link" ? "opens the dashed path" : `+${a.gain} ${STAT_NAME[a.stat]}`;
        row.append(button(`Place ${RUNE_NAME[a.rune].toLowerCase()}: ${what}`, () => act({ type: "place", rune: a.rune })));
      }
    }
    if (!row.childElementCount && n.kind === "socket" && !s.marks[n.id]) {
      text.textContent += " You carry no rune that fits.";
    }
  } else {
    const near = neighbours(level, s, s.at).includes(id);
    if (!near) {
      const between = level.edges.filter(([a, b]) => (a === id && b === s.at) || (b === id && a === s.at));
      const against = between.some((e) => e[2] === "one" && e[1] === s.at);
      const fallen = between.some((e) => e[2] === "crumble" && !isEdgeOpen(level, s, e));
      const turned = between.some((e) => e[2] === "spoke");
      text.textContent += against
        ? " The current runs the other way: you can't go up it."
        : fallen ? " The bridge between you has fallen."
        : turned ? " The gear's arm doesn't point this way now." : " Not next to you.";
    } else {
      const e = edgeBetween(level, s, s.at, id);
      const note = e && EDGE_NOTE[e[2]];
      const say = (cls, words) => {
        const p = document.createElement("p");
        p.className = cls;
        p.textContent = words;
        parts.push(p);
      };
      if (note) say("lsheet__edge", note(level));
      const why = moveBlocker(level, s, id);
      const a = arrival(level, s, id);
      if (a.fights.length) {
        // Every fight this step brings, in order: a patrol first, then the node.
        let hp = s.hp - a.thorns - a.rowed;
        for (const f of a.fights) {
          const hits = f.rounds === 1 ? "one blow" : `${f.rounds} blows`;
          const who = f.foe.kind === "patrol" ? `${f.foe.name} meets you here. ` : a.fights.length > 1 ? `Then ${f.foe.name}: ` : "";
          const sideNote = f.foe.sides?.[s.at] ? (f.foe.sides[s.at] > 0 ? " (its shield faces you)" : " (you strike its soft side)") : "";
          say(`lsheet__fight${f.survives ? "" : " is-bad"}`, f.survives
            ? `${who}You win in ${hits}${sideNote} and lose ${f.taken} HP (${hp} → ${hp - f.taken}).`
            : `${who}You'd fall: ${hits}${sideNote} costs ${f.taken} HP and you have ${hp}.`);
          hp -= f.taken;
          if (!f.survives) break;
        }
        row.append(button(a.ok ? "Fight" : "Too strong", () => act({ type: "move", to: id }), { disabled: !a.ok }));
      } else if (why === "thorns") {
        row.append(button(`Thorns would cost all your HP`, () => {}, { disabled: true }));
      } else if (why === "row") {
        row.append(button(`Rowing would cost all your HP`, () => {}, { disabled: true }));
      } else if (why === "key") {
        row.append(button("Needs a key", () => {}, { disabled: true }));
      } else if (why === "seal") {
        const what = n.stat === "hp" ? "max HP" : STAT_NAME[n.stat];
        row.append(button(`Sealed: needs ${what} ${sealNeed(s, n)}`, () => {}, { disabled: true }));
      } else {
        const cost = a.thorns + a.rowed;
        const label = n.kind === "lock" && s.marks[id] !== "open" ? (s.keys >= 1 ? "Unlock and go (uses a key)" : "Pick the lock and go (Picklock)")
          : a.rowed ? `Row against the current (−${cost} HP)` : cost ? `Go (−${cost} HP)` : "Go";
        row.append(button(label, () => act({ type: "move", to: id })));
      }
    }
  }
  el.sheet.replaceChildren(...parts, row);
}

function render() {
  const s = state();
  const { level } = current;
  const near = new Set(neighbours(level, s, s.at));
  for (const [id, { g, label, wax }] of current.nodeEls) {
    const n = level.nodes[id];
    const mark = s.marks[id];
    const done =
      mark === "down" || mark === "taken" || mark === "used" || mark === "open" ||
      (n.kind === "socket" && Boolean(mark)) || (STAT_KINDS.includes(n.kind) && mark > 0) ||
      (n.kind === "seal" && sealValue(s, n) >= sealNeed(s, n));
    g.classList.toggle("is-here", id === s.at);
    g.classList.toggle("is-near", near.has(id) && !moveBlocker(level, s, id));
    g.classList.toggle("is-blocked", near.has(id) && Boolean(moveBlocker(level, s, id)));
    g.classList.toggle("is-done", done);
    g.classList.toggle("is-seen", Boolean(s.visited[id]));
    g.classList.toggle("is-selected", id === current.selected && id !== s.at);
    for (const pip of g.querySelectorAll(".ln__pip")) {
      pip.classList.toggle("is-on", Number(pip.dataset.tier) <= (Number(mark) || 0));
    }
    label.textContent = nodeLabel(level, s, n);
    if (wax) wax.textContent = mark === "down" ? "" : String(foeMight(s, n));
  }
  for (const e of current.edgeEls) {
    const gone = e.kind === "crumble" && s.marks[e.key] === "gone";
    const shut = e.kind === "spoke" && !isEdgeOpen(level, s, e.edge);
    const open = (!e.link || s.marks[e.a] === "link") && !gone && !shut;
    e.line.classList.toggle("is-shut", shut);
    if (e.kind === "spoke") {
      // The arm that will swing in when you next step on the gear.
      const g = level.nodes[e.a];
      e.line.classList.toggle("is-next", shut && gearArms(g, s, 1).includes(e.b));
    }
    const forward = e.a === s.at && near.has(e.b);
    const back = e.kind !== "one" && e.b === s.at && near.has(e.a);
    e.line.classList.toggle("is-open", open);
    e.line.classList.toggle("is-gone", gone);
    const walked = open && Boolean(s.visited[e.a] && s.visited[e.b]);
    e.line.classList.toggle("is-lit", walked);
    e.cord.setWoven(walked);
    e.line.classList.toggle("is-near", open && (forward || back));
    e.arrow?.classList.toggle("is-near", forward);
  }
  for (const { p, g, next } of current.patrolEls) {
    const down = s.marks[p.id] === "down";
    const at = pos(level.nodes[patrolAt(p, s.steps)]);
    const to = pos(level.nodes[patrolAt(p, s.steps + 1)]);
    g.style.transform = `translate(${at.x}px, ${at.y}px)`;
    g.classList.toggle("is-down", down);
    next.setAttribute("cx", to.x - NODE_R * 0.8);
    next.setAttribute("cy", to.y - NODE_R * 0.8);
    next.classList.toggle("is-down", down || patrolAt(p, s.steps + 1) === patrolAt(p, s.steps));
  }
  const { approach: way, fray } = current.opts;
  const noPar = level.ordeal || level.skirmish;
  el.steps.textContent = `Steps ${s.steps} · ${noPar ? "no par" : `par ${parFor(level, current.charms, way, fray)}`}${fray ? ` · Fray ${fray}` : ""}`;
  renderStats(s);
  renderSheet(s);
  el.root.querySelector("#lattice-undo").disabled = current.history.length < 2;
}

function showTrialWin() {
  const s = state();
  const { def, level, charms } = current;
  const names = charms.map((c) => CHARM_INFO[c].name).join(" and ");
  const { approach: way, fray } = current.opts;
  const before = loadLoom();
  const lines = [];
  if (level.skirmish) {
    saveLoom(recordSkirmish(LOOM_MAP, before, def.id));
    el.winStars.replaceChildren();
    lines.push([`Beat ${def.name}`, true], [`It drifts no more · +${DRIFTER_THREAD}✦ Thread`, true]);
  } else {
    // An Ordeal has no par: see thirdStar.
    const par = level.ordeal ? null : parFor(level, charms, way, fray);
    const third = thirdStar(level, s);
    const pure = level.ordeal ? third : !charms.length && s.steps <= parFor(level, null, way, fray);
    const opened = s.exit && !before.trials[def.id]?.exits?.[s.exit];
    const after = saveLoom(recordTrial(LOOM_MAP, before, def.id, { relic: s.relic, steps: s.steps, exit: s.exit, par: third, pure }));
    const stars = trialStars(after.trials[def.id]);
    el.winStars.replaceChildren(starIcons(stars, `${stars} of 3 stars for this trial`));
    lines.push([`Beat ${level.nodes[level.exits.find((x) => x.exit === s.exit)?.id ?? level.warden]?.name ?? "the Warden"}`, true]);
    if (s.exit && current.exitTo[s.exit]) {
      lines.push([opened ? `New thread: to the ${current.exitTo[s.exit]}` : `Left toward the ${current.exitTo[s.exit]}`, true]);
    }
    const node = LOOM_MAP.nodes[def.id];
    if (node.seal && !before.trials[def.id]?.done) lines.push([node.era === 3 ? "Earned the region's seal" : node.era === 2 ? "Earned the reach's seal" : "Earned the Warden's seal", true]);
    if (node.era === 3 && node.seal && s.relic && !before.trials[def.id]?.relic) lines.push([`Your Spool holds ${WARDEN_SPOOL} more lengths`, true]);
    const newKeys = keysEarned(LOOM_MAP, after) - keysEarned(LOOM_MAP, before);
    if (newKeys > 0) lines.push([newKeys > 1 ? `Earned ${newKeys} Keys` : "Earned a Key", true]);
    if (node.ordeal && !before.trials[def.id]?.done) lines.push(["The Fray eases by one", true]);
    if (node.heart && !before.trials[def.id]?.done) lines.push(["The whole Pattern lights up, and the Heart is a waystone now", true]);
    lines.push([s.relic ? "Took the relic" : "Relic not taken", s.relic]);
    if (level.ordeal === "count") lines.push([`Won at Fray ${fray}${third ? "" : " (the third star needs Fray 1 or lower)"}`, third]);
    else if (level.ordeal === "cloth") {
      const r = patternRecords(LOOM_MAP, after);
      lines.push([`${r.motifs} of ${r.of} Pattern motifs found${third ? "" : ` (the third star needs all ${r.of})`}`, third]);
    }
    else if (level.ordeal) lines.push([charms.length ? `Won with ${names}` : "Won with no charm", third]);
    else {
      const terms = [charms.length ? `with ${names}` : "", fray ? `at Fray ${fray}` : ""].filter(Boolean).join(", ");
      lines.push([`${s.steps} steps (par ${par}${terms ? ` ${terms}` : ""})`, third]);
    }
  }
  el.winList.replaceChildren(
    ...lines.map(([t, ok]) => {
      const li = document.createElement("li");
      if (ok) li.className = "is-ok";
      li.textContent = t;
      return li;
    }),
  );
  el.winNext.hidden = false;
  el.winNext.textContent = "Back to the Loom";
  el.winNext.dataset.next = "loom";
  el.winLevels.hidden = true;
  el.win.hidden = false;
  feedback(["win"]);
  el.winNext.focus?.({ preventScroll: true });
}

function showWin() {
  if (!current || !state().won) return;
  if (current.trial) {
    showTrialWin();
    return;
  }
  el.winNext.textContent = "Next stage";
  el.winLevels.hidden = false;
  const s = state();
  progress = recordLatticeWin(progress, current.def.id, { relic: s.relic, steps: s.steps });
  // Stars add up across runs: the relic route is never the shortest one.
  const stars = latticeStars(progress, current.def);
  el.winStars.replaceChildren(starIcons(stars, `${stars} of 3 stars for this stage`));
  const lines = [
    ["Beat the Warden", true],
    [s.relic ? "Took the relic" : "Relic not taken", s.relic],
    [`${s.steps} steps (par ${current.def.par})`, s.steps <= current.def.par],
  ];
  el.winList.replaceChildren(
    ...lines.map(([t, ok]) => {
      const li = document.createElement("li");
      if (ok) li.className = "is-ok";
      li.textContent = t;
      return li;
    }),
  );
  const next = latticeNext(current.def.id);
  el.winNext.hidden = !next;
  el.winNext.dataset.next = next || "";
  el.win.hidden = false;
  feedback(["win"]);
  el.winNext.focus?.({ preventScroll: true });
}

function showHint(text) {
  clearTimeout(showHint.timer);
  el.hint.textContent = text || "";
  el.hint.hidden = !text;
  if (text) showHint.timer = setTimeout(() => (el.hint.hidden = true), 7000);
}

// Where each of a trial's exits leads on the Loom, by name.
function exitsOf(id) {
  const to = {};
  for (const t of LOOM_MAP.threads) {
    if (t.kind === "exit" && t.trial === id) to[t.exit] = LOOM_MAP.nodes[t.b].name.toLowerCase();
  }
  return to;
}

// The terms a Loom trial is played on: the approach (from where the Needle
// stands), the Fray, an Ordeal's start HP (8, and 2 more for each root) and,
// in the Weft, the Motifs you've woven.
function trialOpts(def, level, charms) {
  const opts = { charms };
  if (def.skirmish) return opts;
  const st = loadLoom();
  if (LOOM_MAP.nodes[def.id].era >= 2) {
    const bonus = motifBonus(LOOM_MAP, st);
    if (Object.keys(bonus).length) opts.bonus = bonus;
  }
  const terms = trialTerms(LOOM_MAP, st, def.id);
  if (level.approaches) opts.approach = terms.approach ?? Object.keys(level.approaches)[0];
  if (terms.fray) opts.fray = terms.fray;
  if (def.ordeal) opts.hp = ordealHp(LOOM_MAP, st, def);
  if (def.ordeal === "cloth") {
    const r = patternRecords(LOOM_MAP, st);
    opts.whole = r.motifs === r.of;
  }
  return opts;
}

function start(id, charms = []) {
  const trial = parsedTrials.has(id);
  const def = trial ? TRIAL_DEFS.get(id) : LEVELS.find((l) => l.id === id);
  const level = trial ? parsedTrials.get(id) : parsed.get(id);
  const opts = trial ? trialOpts(def, level, charms) : { charms };
  current = { def, level, trial, charms, opts, exitTo: trial ? exitsOf(id) : {}, history: [createState(level, opts)], selected: null, scene: sceneFor(def, trial) };
  current.selected = state().at;
  const names = state().charms.map((c) => CHARM_INFO[c].name).join(" and ");
  el.name.textContent = trial ? `${def.name}${names ? ` · ${names}` : ""}` : `${def.id} ${def.name}`;
  el.win.hidden = true;
  el.root.hidden = false;
  document.body.classList.add("in-game");
  renderStats(state()); // fill the stats row first: the board gets the space left
  buildBoard();
  render();
  const way = opts.approach && level.approaches[opts.approach];
  showHint(way ? `${way.name}: ${way.text}` : def.hint);
}

function stop(list = true) {
  cancelAnimationFrame(tween);
  showHint("");
  current = null;
  el.root.hidden = true;
  el.win.hidden = true;
  if (list) {
    document.body.classList.remove("in-game");
    renderSelect();
  }
}

// Leave a stage for the list it came from: the Loom, or the stage list.
const leave = () => location.replace(current?.trial ? "#/loom" : "#/lattice");

// Whether trial (or skirmish) `id` may be played now with `charms`. A Weft
// trial is entered from where the Needle stands: next to it, or on it.
function trialOpen(id, charms) {
  const progress = loadLattice();
  if (!isLoomOpen(progress)) return false;
  const st = loadLoom();
  if (TRIAL_DEFS.get(id).skirmish) return !charms.length && !skirmishBlocker(LOOM_MAP, st, id);
  if (trialBlocker(LOOM_MAP, st, id, loomContext(progress))) return false;
  const node = LOOM_MAP.nodes[id];
  if (node.era >= 2 && st.at !== id && approach(LOOM_MAP, st, id, { from: [st.at] })?.beats !== 0) return false;
  const owned = ownedCharms(LOOM_MAP, st);
  return charms.length <= charmSlots(LOOM_MAP, st, node.era) && new Set(charms).size === charms.length
    && charms.every((c) => CHARMS.includes(c) && owned.includes(c));
}

function onRoute() {
  // #/loom/<trial>[/<charm>[+<charm>]]
  const t = location.hash.match(/^#\/loom\/(\w+)(?:\/(\w+(?:\+\w+)?))?$/);
  if (t && parsedTrials.has(t[1])) {
    const charms = t[2] ? t[2].split("+") : [];
    if (current?.trial && current.def.id === t[1] && charmKey(current.charms) === charmKey(charms)) return;
    if (!trialOpen(t[1], charms)) {
      location.replace("#/loom");
      return;
    }
    start(t[1], charms);
    return;
  }
  if (location.hash.startsWith("#/loom")) {
    if (current) stop(false);
    return;
  }
  const m = location.hash.match(/^#\/lattice\/([\w-]+)$/);
  if (m && parsed.has(m[1])) {
    if (!isLatticeUnlocked(progress, m[1])) {
      location.replace("#/lattice");
      return;
    }
    if (!current || current.trial || current.def.id !== m[1]) start(m[1]);
    return;
  }
  if (current) stop();
  else renderSelect();
}

// ---------- Wiring ----------

if (el.root) {
  // Claim touches on the board. iOS Safari ignores touch-action on SVG, so
  // without this a drag becomes a page gesture and the pan is cancelled.
  // Taps still work: they are read from pointer events, not clicks.
  const claim = (e) => {
    if (e.cancelable) e.preventDefault();
  };
  el.board.addEventListener("touchstart", claim, { passive: false });
  el.board.addEventListener("touchmove", claim, { passive: false });
  el.board.addEventListener("pointerdown", onPointerDown);
  el.board.addEventListener("pointermove", onPointerMove);
  el.board.addEventListener("pointerup", onPointerUp);
  el.board.addEventListener("pointercancel", (e) => {
    pointers.delete(e.pointerId);
    gesture = null;
  });
  el.board.addEventListener(
    "wheel",
    (e) => {
      if (!current) return;
      e.preventDefault();
      const rect = el.board.getBoundingClientRect();
      zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, (e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height);
    },
    { passive: false },
  );
  el.root.addEventListener("selectstart", (e) => e.preventDefault());
  $("#lattice-back").addEventListener("click", leave);
  $("#lattice-levels").addEventListener("click", () => location.replace("#/lattice"));
  $("#lattice-undo").addEventListener("click", undo);
  $("#lattice-restart").addEventListener("click", restartLevel);
  $("#lattice-replay").addEventListener("click", restartLevel);
  el.winNext.addEventListener("click", () => {
    const next = el.winNext.dataset.next;
    if (next === "loom") location.replace("#/loom");
    else if (next) location.replace(`#/lattice/${next}`);
  });
  window.addEventListener("keydown", (e) => {
    if (!current) return;
    if ((e.ctrlKey || e.metaKey) && e.key === "z") {
      e.preventDefault();
      undo();
    }
  });
  // Refit when the board's space changes (rotation, stats row wrapping, the
  // sheet changing size), but not on resizes that change nothing: iOS fires
  // those, and refitting would undo a pan.
  const refit = () => {
    if (!current || el.root.hidden) return;
    if (boardBox() === lastSize) return;
    sizeBoard();
    const tall = current.tall;
    if (pickTall(current.level) !== tall) buildBoard();
    else fitView();
    render();
  };
  window.addEventListener("resize", refit);
  if (typeof ResizeObserver === "function") new ResizeObserver(refit).observe(el.stage);
  window.addEventListener("hashchange", onRoute);
  window.addEventListener("pocket:progress", () => {
    progress = loadLattice();
    renderSelect();
  });
  onRoute();
}
