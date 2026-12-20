// The Loom screen (#/loom): the map as an SVG you can pan and zoom, the
// Needle, a sheet for the node you tap, and the entry card on the Lattice
// page. The rules live in loom.js; this file only draws them and calls them.
//
// Era II, the Weft, adds Beats to walking, so the sheet previews each route
// (its Beats and the Fray you'd arrive at) and the map lights the path. Snags
// are never crossed unless you pick the button that pays for them.
//
// Era III, the Pattern, is dark: only nodes within sight show. You move by
// the step pad (one thread at a time) or by tapping a seen node; the view
// follows the Needle, and the map button zooms out to all you've seen. Your
// line is drawn from its Anchor to you, and laid lines Anchor to Anchor.
// Treadle sets each have a colour and a dash; a thread that changed out of
// sight is drawn faded, as you last saw it. The pad shows a float by where
// it takes you.
//
// The Pattern has two layers, the Face and the Reverse, at the same map
// positions. One is shown at a time (the Needle's, or the one the layer
// button picks), with the other faint beneath it so stitches line up; a
// stitch is crossed with the Up or Down button under the pad. Hidden trials
// look like passages until you stand next to one, and the Moth shows only
// while it is in view.
import { CHAPTERS } from "./levels.js";
import { TRIALS, SKIRMISHES } from "./trials.js";
import { parseLevel, parFor, CHARMS } from "./sim.js";
import { loadLattice } from "./save.js";
import {
  LANES, REACHES, CHARM_INFO, ROOT_INFO, DOCTRINES, DOCTRINE_CHANGE, TIDE, CACHE_THREAD, VAULT_THREAD,
  DRIFTER_THREAD, STAIR_BEATS, MOTIFS, FRAY_HOLDS, BEACON_SIGHT, WARDEN_SPOOL, SPRING_DRAW, SPRING_DRAW_STEP,
} from "./loom-map.js";
import {
  isWoven, ownedCharms, ownedRoots, seals, thread, threadEarned, nodeCost, trialStars,
  tideOut, tideIn, shuttleArms, threadOpen, canCross, walkable, onFrontier, weaveBlocker, weave,
  trialBlocker, missingChapters, walk, holdBlocker, holdCost, hold, waystones, travel, recall,
  fray, frayRisesIn, keys, untie, untieBlocker, knotsAt, chooseDoctrine, doctrineBlocker, doctrineCost,
  drifterAt, drifterActive, skirmishBlocker, approach, walkRoute, goToTrial, gateWoven, pairKey, FRAY_MAX,
  charmSlots, motifNodes, motifsWoven, motifBonus, snagToll, crossingsLeft, mendCost, mend, mendBlocker,
  inPattern, patternOpen, isSeen, seenSet, spoolLength, lineLength, isAnchor, laidAt, reelBlocker, reelIn,
  tieBlocker, tieOff, cutLaid, stepBlocker, step, recallBlocker, approachFrom,
  raisedSet, believedOpen, isStale, isHeld, hook, hookBlocker, exitsOf, exitTo, passedOn, perks,
  revealed, inView, heartSeals, heartDone, patternRecords, ordealHp,
  crossingBlocker, beginCrossing, abandonCrossing, crossingNow, draw, drawBlocker, drawCost,
} from "./loom.js";
import { LOOM_MAP as L, loadLoom, saveLoom, loomContext, isLoomOpen, LOOM_OPENS_AFTER } from "./loom-save.js";
import { loadProgress } from "../game/save.js";
import { unlockAudio, play, buzz } from "../game/audio.js";
import { yarn } from "./yarn.js";
import { FRAME, loomDefs, weaveFill, loomFrame, hoopLoom, hoopWeft, fringe, needleShape } from "./loom-art.js";

const SVG = "http://www.w3.org/2000/svg";
const UNIT = 84; // pixels per map unit
const R = { hub: 30, trial: 27, gate: 30, pattern: 30, passage: 13, anchor: 22 };
const NODE_R = 21;
const radius = (n) => R[n.kind] ?? NODE_R;
// Zoomed out past this many map units across, region names show.
const FAR = 11;

const $ = (sel) => document.querySelector(sel);
const el = {
  root: $("#loom"),
  stage: $("#loom-stage"),
  board: $("#loom-board"),
  sub: $("#loom-sub"),
  stats: $("#loom-stats"),
  sheet: $("#loom-sheet"),
  hint: $("#loom-hint"),
  entry: $("#loom-entry"),
};

const TRIAL_DEFS = new Map(TRIALS.map((t) => [t.id, t]));
const TRIAL_LEVELS = new Map(TRIALS.map((t) => [t.id, parseLevel(t)]));
const SKIRMISH_DEFS = new Map(SKIRMISHES.map((t) => [t.id, t]));
const LANE = Object.fromEntries(LANES.map((l) => [l.key, l]));
const REACH = Object.fromEntries(REACHES.map((r) => [r.key, r]));
const CHAPTER_NAME = Object.fromEntries(CHAPTERS.map((c) => [c.id, c.name]));
const REGION_NAME = {
  gatefield: "Gatefield", ramparts: "The Ramparts", shoals: "The Shoals", foundry: "The Foundry", tangle: "The Tangle",
  hollow: "The Hollow", ring: "The ring road", threshold: "The Threshold", selvage: "The Selvage",
  heddles: "The Heddles", floats: "The Floats", underweave: "The Underweave", knotwork: "The Knotwork",
  heart: "The Heart",
};
// The ring road runs down both sides of the map, so it gets no panel; nor
// does the Pattern, whose shape is hidden in the dark.
const PATTERN_REGIONS = new Set(Object.values(L.nodes).filter((n) => n.era === 3).map((n) => n.region));
const PANELS = Object.keys(REGION_NAME).filter((k) => k !== "ring" && !PATTERN_REGIONS.has(k));
const REGION_SUB = { hollow: "The Long Count" };
const ERA_ONE_TRIALS = TRIALS.filter((t) => L.nodes[t.id].era === 1);
const WEFT_TRIAL_IDS = TRIALS.filter((t) => L.nodes[t.id].era === 2).map((t) => t.id);
const PATTERN_IDS = Object.values(L.nodes).filter((n) => n.era === 3).map((n) => n.id);

const ICONS = {
  hub: "M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12zm0 3a3 3 0 1 1 0 6 3 3 0 0 1 0-6z",
  trial: "M5 3h14v2h-2v5.5a5 5 0 0 1-3.5 4.8V19H17v2H7v-2h3.5v-3.7A5 5 0 0 1 7 10.5V5H5z",
  warden: "M2.5 18.5 4.5 6.5l4.7 5L12 4l2.8 7.5 4.7-5 2 12zM4 20h16v2H4z",
  ordeal: "M6 2h12v2h-1v3a5 5 0 0 1-3 4.6v.8A5 5 0 0 1 17 17v3h1v2H6v-2h1v-3a5 5 0 0 1 3-4.6v-.8A5 5 0 0 1 7 7V4H6zm3 2v3a3 3 0 0 0 6 0V4zm0 16h6v-3a3 3 0 0 0-6 0z",
  lore: "M4 3h7a3 3 0 0 1 1 .2A3 3 0 0 1 13 3h7v16h-7a1 1 0 0 0-1 1 1 1 0 0 0-1-1H4zm2 2v12h5V6a1 1 0 0 0-1-1zm12 0h-4a1 1 0 0 0-1 1v11h5z",
  cache: "M12 2 20 10 12 22 4 10z",
  vault: "M3 9a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v11H3zm2 3v6h14v-6h-6v2h-2v-2z",
  charm: "M12 2a5 5 0 0 1 3.6 8.5L21 20h-3.2L12 13.4 6.2 20H3l5.4-9.5A5 5 0 0 1 12 2zm0 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4z",
  root: "M11 2h2v7.2l3.6-3.6 1.4 1.4L13 12v2.6l4.3-2.5 1 1.7L13 16.9V22h-2v-5.1l-5.3-3.1 1-1.7 4.3 2.5V12L6 7l1.4-1.4L11 9.2z",
  waystone: "M9 2h6l2 18h3v2H4v-2h3zm1.8 2-1.6 16h5.6l-1.6-16z",
  shuttle: "M10.3 1.5h3.4l.6 3a8 8 0 0 1 2.2 1.3l2.9-1 1.7 3-2.3 2a8 8 0 0 1 0 2.5l2.3 2-1.7 3-2.9-1a8 8 0 0 1-2.2 1.3l-.6 3h-3.4l-.6-3a8 8 0 0 1-2.2-1.3l-2.9 1-1.7-3 2.3-2a8 8 0 0 1 0-2.5l-2.3-2 1.7-3 2.9 1a8 8 0 0 1 2.2-1.3zM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z",
  gate: "M4 22V10a8 8 0 0 1 16 0v12h-3V10a5 5 0 0 0-10 0v12z",
  spring: "M12 2c3.5 5 6.5 8.6 6.5 12.4A6.5 6.5 0 0 1 5.5 14.4C5.5 10.6 8.5 7 12 2zm-3 12a3 3 0 0 0 3 3v-2a1 1 0 0 1-1-1z",
  doctrine: "M6 3h11a3 3 0 0 1 3 3v13a2 2 0 0 1-2 2H7a3 3 0 0 1-3-3V5a2 2 0 0 1 2-2zm1 2v13a1 1 0 0 0 1 1h10V6a1 1 0 0 0-1-1zm2 3h6v2H9zm0 4h6v2H9z",
  thread: "M4 18c4-10 12-2 16-12l1.8.8C17.5 18 9.6 9.6 5.8 18.8z",
  seal: "M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 4-1.9 4.1-4.4.5 3.3 3-1 4.4L12 15.8l4 2.2-1-4.4 3.3-3-4.4-.5z",
  beat: "M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm-1 4v7l5.5 3.3 1-1.7-4.5-2.7V6z",
  star: "M12 2l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17l-6.1 3.4 1.5-6.8L2.2 9l6.9-.7z",
  key: "M14.5 3a6.5 6.5 0 1 1-5.6 9.8L3 18.7V21h3v-2h2v-2h2l1.4-1.4A6.5 6.5 0 0 1 14.5 3zm2 3a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6z",
  fray: "M12 2c1 3.5 5.5 5.5 5.5 11a5.5 5.5 0 0 1-11 0c0-2.6 1.4-4.4 2.6-5.8.2 2 1.1 3.3 2.4 3.8C11 8 11 5 12 2zm0 12.5c-1.2 1-1.8 2-1.8 3a1.8 1.8 0 0 0 3.6 0c0-1-.6-2-1.8-3z",
  pattern: "M12 1.5 22.5 12 12 22.5 1.5 12zm0 4L5.5 12l6.5 6.5 6.5-6.5zm0 3.5 3 3-3 3-3-3z",
  passage: "M12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10z",
  anchor: "M12 2a3 3 0 0 1 1 5.8V10h4v2h-4v7.9a7 7 0 0 0 5.9-5.9H17l3-4 3 4h-2.1A9 9 0 0 1 3.1 14H1l3-4 3 4H5.1a7 7 0 0 0 5.9 5.9V12H7v-2h4V7.8A3 3 0 0 1 12 2zm0 2a1 1 0 1 0 0 2 1 1 0 0 0 0-2z",
  catch: "M14 2h2v12a6 6 0 0 1-12 0v-3l4 3H6a4 4 0 0 0 8 0z",
  beacon: "M9 2h6l1 3H8zM7 6h10l-2 9H9zm2 10h6v2H9zm-1 3h8v3H8z",
  spool: "M5 3h14v3h-2v12h2v3H5v-3h2V6H5zm4 3v12h6V6zm1 2h4v2h-4zm0 4h4v2h-4z",
  treadle: "M3 16h18v3H3zm2-4h4v3H5zm5-6h4v9h-4zm5 3h4v6h-4z",
  eddy: "M12 4a8 8 0 0 1 8 8h-2a6 6 0 1 0-6 6v2a8 8 0 0 1 0-16zm0 4a4 4 0 0 1 4 4h-2a2 2 0 1 0-2 2v2a4 4 0 0 1 0-8z",
  stitch: "M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM8.5 7 12 10.5 15.5 7 17 8.5 13.5 12 17 15.5 15.5 17 12 13.5 8.5 17 7 15.5 10.5 12 7 8.5z",
  drifter: "M12 3a7 7 0 0 1 7 7v10l-2.3-1.7L14.3 20 12 18.3 9.7 20l-2.4-1.7L5 20V10a7 7 0 0 1 7-7zm-2.5 6a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm5 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z",
};
const KIND_NAME = {
  hub: "The Hub", lore: "Lore stone", cache: "Cache", charm: "Charm", root: "Root",
  waystone: "Waystone", shuttle: "Shuttle", gate: "Gate", trial: "Trial", spring: "Spring",
  doctrine: "Doctrine", vault: "Vault", pattern: "Gate", passage: "Passage", anchor: "Anchor", catch: "Catch",
  beacon: "Beacon", treadle: "Treadle", eddy: "Eddy", stitch: "Stitch",
};
// The Pattern's two layers, and the words for going through a stitch.
const LAYER_NAME = { face: "the Face", reverse: "the Reverse" };
const layerOf = (id) => L.nodes[id]?.layer ?? "face";
const THROUGH = { face: "Up", reverse: "Down" }; // to the layer named
// Whether node `id` is a hidden trial you haven't found: it shows as a passage.
const veiled = (id) => L.nodes[id].kind === "trial" && !revealed(L, st, id);
// Treadle sets: how each is told apart without colour.
const SET_LOOK = { 1: "solid", 2: "dashed", 3: "dotted" };
const setWords = (set) => `set ${set} (${SET_LOOK[set] ?? "marked"})`;

let st = null; // the Loom state while the screen is open
let ui = null; // { view, size, nodeEls, threadEls, drifterEls, needle, selected }
let lastSize = "";
let pickedCharms = []; // the charms to bring, kept while you move around

const make = (tag, attrs = {}, parent = null) => {
  const node = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (parent) parent.append(node);
  return node;
};
const ctx = () => loomContext(loadLattice());
const pos = (n) => ({ x: (n.at[0] - ui.size.x0) * UNIT, y: (n.at[1] - ui.size.y0) * UNIT });
const nodeName = (n) =>
  n.kind === "charm" ? CHARM_INFO[n.charm].name
  : n.kind === "root" ? ROOT_INFO[n.root].name
  : n.name;
const iconOf = (n) => (n.kind === "trial" && n.ordeal ? "ordeal" : n.kind === "trial" && n.seal ? "warden" : n.kind);
const chapterList = (ids) => ids.map((c) => `chapter ${c} · ${CHAPTER_NAME[c]}`).join(" and ");
const beatsWord = (n) => (n === 1 ? "1 Beat" : `${n} Beats`);
const drifterById = (id) => L.drifters.find((d) => d.id === id);
const PATTERN_GATE = Object.values(L.nodes).find((n) => n.kind === "pattern")?.id;
// Whether the Needle is in the Pattern, or on its Gate: the step pad and the
// follow view are for there.
const deepNow = () => inPattern(L, st.at) || st.at === PATTERN_GATE;

function feedback(events) {
  const prefs = loadProgress();
  if (prefs.sound) play(events);
  if (prefs.vibrate) buzz(events);
}

// ---------- Entry card on the Lattice page ----------

function renderEntry() {
  if (!el.entry) return;
  const progress = loadLattice();
  const open = isLoomOpen(progress);
  const card = document.createElement("section");
  card.className = "card loom-entry";
  const h = document.createElement("h3");
  h.className = "card__title";
  h.textContent = "The Loom";
  const p = document.createElement("p");
  p.className = "card__text";
  card.append(h, p);
  if (open) {
    const s = loadLoom();
    const done = (list) => list.filter((t) => s.trials[t.id]?.done).length;
    const weft = gateWoven(L, s)
      ? ` The Weft: trials ${done(TRIALS.filter((t) => L.nodes[t.id].era === 2))} / ${WEFT_TRIAL_IDS.length} · reach seals ${seals(L, s, 2).length} / ${REACHES.length}.`
      : "";
    const deep = patternOpen(L, s) ? ` The Pattern: ${PATTERN_IDS.filter((id) => isWoven(L, s, id)).length} woven.` : "";
    p.textContent = `Weave a path out from the hub. Trials open new threads, charms and roots last, and every Beat turns the tides and shuttles. Trials ${done(ERA_ONE_TRIALS)} / ${ERA_ONE_TRIALS.length} · seals ${seals(L, s).length} / ${LANES.length}.${weft}${deep}`;
    const a = document.createElement("a");
    a.className = "button";
    a.href = "#/loom";
    a.id = "loom-open";
    a.textContent = done(TRIALS) || Object.keys(s.woven).length ? "Return to the Loom" : "Open the Loom";
    card.append(a);
  } else {
    p.textContent = `A map of trials, charms and lasting upgrades, woven out from a hub. Win chapter ${LOOM_OPENS_AFTER} · ${CHAPTER_NAME[LOOM_OPENS_AFTER]} to open it.`;
    card.classList.add("is-locked");
  }
  el.entry.replaceChildren(card);
}

// ---------- Board ----------

// The Pattern is left off the board until its Gate is woven.
function boardSize() {
  const shown = Object.values(L.nodes).filter((n) => n.era !== 3 || patternOpen(L, st));
  const xs = shown.map((n) => n.at[0]);
  const ys = shown.map((n) => n.at[1]);
  const pad = 1.4;
  // The loom's frame goes round the map: beam and heddles above, the cloth
  // and breast beam below, posts at the sides.
  const x0 = Math.min(...xs) - pad - FRAME.side;
  const y0 = Math.min(...ys) - pad - 0.6 - FRAME.top; // room for region names
  return { x0, y0, w: (Math.max(...xs) + pad + FRAME.side - x0) * UNIT, h: (Math.max(...ys) + pad + FRAME.bottom - y0) * UNIT };
}

function sizeBoard() {
  const r = el.stage.getBoundingClientRect();
  el.board.style.width = `${Math.round(r.width)}px`;
  el.board.style.height = `${Math.round(r.height)}px`;
  return r;
}

function buildBoard() {
  const svg = el.board;
  svg.replaceChildren();
  ui.size = boardSize();
  const hub = pos(L.nodes.hub);
  const defs = loomDefs(svg);
  ui.defs = defs;
  weaveFill(defs, "gatefield");
  const back = make("g", { class: "lm-back" }, svg);
  ui.back = back;
  // The floor loom round it all. Its cloth lies below the Weft until the
  // Pattern opens; then the Pattern is the cloth.
  const deepOpen = patternOpen(L, st);
  const weftNodes = Object.values(L.nodes).filter((n) => n.era !== 3);
  const patternTop = deepOpen ? Math.min(...PATTERN_IDS.map((id) => L.nodes[id].at[1])) : null;
  ui.frameSet = loomFrame(make("g", { class: "lw-frame" }, back), {
    w: ui.size.w,
    h: ui.size.h,
    bottom: Math.max(...weftNodes.map((n) => pos(n).y)),
    clothTop: deepOpen ? (patternTop - 0.8 - ui.size.y0) * UNIT : null,
  });
  // Era I is a round hoop loom: warp spokes from the Hub out to a pegged
  // hoop, and the faint rings are its weft, passing over and under.
  hoopLoom(back, hub, UNIT);
  hoopWeft(back, hub, UNIT, [2, 3.6, 4.75, 6.9]);
  for (const l of LANES) {
    const a = (l.angle * Math.PI) / 180;
    // Each lane's name sits beside its Warden, clear of the Warden stair.
    const side = Math.cos(a) < 0 ? -1 : 1;
    const x = hub.x + Math.cos(a) * 6.9 * UNIT + side * 0.55 * UNIT;
    const y = hub.y + Math.sin(a) * 6.9 * UNIT + 5;
    const anchor = side < 0 ? "end" : "start";
    const t = make("text", { x, y, class: `lm-lane lm-lane--${l.key}`, "text-anchor": anchor }, back);
    t.textContent = l.name.toUpperCase();
  }
  // The Weft's regions: a panel behind each, and its name (big when zoomed out).
  for (const key of PANELS) {
    const name = REGION_NAME[key];
    const mine = Object.values(L.nodes).filter((n) => n.region === key).map(pos);
    if (!mine.length) continue;
    const pad = 0.75 * UNIT;
    const x = Math.min(...mine.map((p) => p.x)) - pad;
    const y = Math.min(...mine.map((p) => p.y)) - pad;
    const w = Math.max(...mine.map((p) => p.x)) + pad - x;
    const h = Math.max(...mine.map((p) => p.y)) + pad - y;
    // A tapestry hung for each reach: woven in its dye, fringed below.
    make("rect", { x, y, width: w, height: h, rx: 0.5 * UNIT, fill: weaveFill(defs, key), class: `lm-panel lm-panel--${key}` }, back);
    fringe(back, { x, y: y + h - 2, width: w });
    const label = make("text", { x: x + w / 2, y: y - 14, class: `lm-region lm-region--${key}`, "text-anchor": "middle" }, back);
    label.textContent = name.toUpperCase();
    const teach = REACH[key]?.teaches ?? REGION_SUB[key];
    if (teach) {
      const sub = make("text", { x: x + w / 2, y: y + h + 36, class: `lm-region-sub lm-region--${key}`, "text-anchor": "middle" }, back);
      sub.textContent = teach;
    }
  }
  // Each layer of the Pattern in its own group, threads under nodes; the
  // rest of the Loom goes with the Face. showLayer() puts the shown layer on
  // top and fades the other.
  ui.layers = {};
  for (const layer of ["reverse", "face"]) {
    const g = make("g", { class: `lm-layer lm-layer--${layer}` }, svg);
    ui.layers[layer] = { g, cloth: make("g", { class: "lw-cloths" }, g), threads: make("g", { class: "lm-threads" }, g), nodes: make("g", { class: "lm-nodes" }, g) };
  }
  // Woven cloth, dyed by region, under each node you weave and each thread
  // between two woven nodes: together they make one fabric. The Pattern is
  // drawn on the loom's cloth already, so its nodes need none (and the
  // hundreds of patterned shapes would slow panning on a phone).
  const dyeOf = (n) => n.lane ?? n.region ?? (n.kind === "trial" ? "cross" : "gatefield");
  ui.threadEls = L.threads.map((t) => {
    const pa = pos(L.nodes[t.a]);
    const pb = pos(L.nodes[t.b]);
    const deep = L.nodes[t.a].era === 3 || L.nodes[t.b].era === 3;
    // A stitch joins two nodes at one spot: it has no line to draw.
    const layer = t.kind === "stitch" ? "face" : layerOf(t.a);
    const threadsG = ui.layers[layer].threads;
    const on = deep ? ` on-${layer}` : "";
    const pts = t.kind === "float" ? [pa, ...t.beads.map((b) => pos({ at: b })), pb] : [pa, pb];
    // Yarn: a slack filament until woven, then a taut twisted cord dyed
    // by where it runs. Kinds whose dashes carry meaning aren't twisted,
    // and those with marks along them stay taut so the marks sit on them.
    const dashed = ["stair", "snag", "frayed"].includes(t.kind) || t.set === 2 || t.set === 3;
    const yarnEl = yarn(threadsG, pts, {
      cls: `lt lt--${t.kind}${t.weft || t.kind === "float" ? " lt--weft" : ""}${t.set ? ` lt--set${t.set}` : ""} lm--${dyeOf(L.nodes[t.a])}${on}`,
      extra: on,
      slack: ["plain", "exit", "spoke", "set"].includes(t.kind),
      twist: t.kind !== "stitch" && !dashed,
      seed: t.pair.length,
      attrs: { "data-pair": t.pair },
    });
    const line = yarnEl.core;
    const cloth = t.kind === "stitch" || deep ? null
      : make("path", {
        d: pts.map((q, i) => `${i ? "L" : "M"}${q.x} ${q.y}`).join(""),
        stroke: weaveFill(defs, dyeOf(L.nodes[t.a])),
        class: "lw-band",
      }, ui.layers[layer].cloth);
    let arrow = null;
    let knot = null;
    let mark = null;
    const mid = { x: (pa.x + pb.x) / 2, y: (pa.y + pb.y) / 2 };
    const angle = (Math.atan2(pb.y - pa.y, pb.x - pa.x) * 180) / Math.PI;
    if (t.kind === "float") {
      // The beads it carries you past: you can't stop on them.
      mark = make("g", { class: `lt-beads${on}` }, threadsG);
      for (const b of t.beads) {
        const q = pos({ at: b });
        make("circle", { cx: q.x, cy: q.y, r: 6 }, mark);
      }
    }
    if (t.kind === "tide" || t.flow) {
      arrow = make("g", { class: `lt-arrow${on}` }, threadsG);
      for (const k of [0.42, 0.58]) {
        const x = pa.x + (pb.x - pa.x) * k;
        const y = pa.y + (pb.y - pa.y) * k;
        make("path", { d: "M-5 -7 L4 0 L-5 7", transform: `translate(${x} ${y}) rotate(${angle})` }, arrow);
      }
    }
    if (t.kind === "knot") {
      // A Heart Knot takes a Warden's seal, not a Key: it wears the seal's colour.
      knot = make("g", { class: `lt-knot${t.heart ? " lt-knot--heart" : ""}${on}`, transform: `translate(${(pa.x + pb.x) / 2} ${(pa.y + pb.y) / 2})` }, threadsG);
      make("circle", { r: 13 }, knot);
      make("path", { d: "M-6 -6 L6 6 M-6 6 L6 -6" }, knot);
    }
    if (t.kind === "stair") {
      const label = make("text", { x: (pa.x + pb.x) / 2, y: (pa.y + pb.y) / 2 - 10, class: "lt-stair-label", "text-anchor": "middle", transform: `rotate(${angle > 90 || angle < -90 ? angle + 180 : angle} ${(pa.x + pb.x) / 2} ${(pa.y + pb.y) / 2})` }, threadsG);
      label.textContent = `Warden stair · ${STAIR_BEATS} Beats`;
    }
    if (t.kind === "snag") {
      // A hook: crossing it costs Thread, not Beats.
      mark = make("g", { class: `lt-snag${on}`, transform: `translate(${mid.x} ${mid.y})` }, threadsG);
      make("circle", { r: 13 }, mark);
      make("path", { d: "M-2 -7 V3 a3.5 3.5 0 0 0 7 0 M-2 -7 h4" }, mark);
    }
    if (t.kind === "frayed") {
      // One pip for each crossing it still holds.
      mark = make("g", { class: `lt-frayed${on}`, transform: `translate(${mid.x} ${mid.y}) rotate(${angle})` }, threadsG);
      make("rect", { x: -8 - 7 * FRAY_HOLDS, y: -9, width: 16 + 14 * (FRAY_HOLDS - 1), height: 18, rx: 9 }, mark);
      for (let k = 0; k < FRAY_HOLDS; k++) make("circle", { cx: -7 * (FRAY_HOLDS - 1) + 14 * k, cy: 0, r: 4.5, class: "lt-pip" }, mark);
    }
    return { t, line, arrow, knot, mark, deep, cloth, yarn: yarnEl };
  });
  // Your line (Anchor to Needle) and the laid lines (Anchor to Anchor), over
  // the shown layer's threads and under its nodes (showLayer moves them).
  ui.linesG = make("g", { class: "lm-lines" });
  ui.laidG = make("g", { class: "lm-laid" }, ui.linesG);
  ui.lineEl = make("polyline", { class: "lm-line", points: "" }, ui.linesG);
  ui.nodeEls = new Map();
  for (const n of Object.values(L.nodes)) {
    const p = pos(n);
    const r = radius(n);
    const lane = n.lane ?? n.region ?? (n.kind === "trial" ? "cross" : "none");
    const on = n.era === 3 ? ` on-${layerOf(n.id)}` : "";
    const nodesG = ui.layers[layerOf(n.id)].nodes;
    const g = make("g", { class: `lm lm--${n.kind} lm--${lane}${n.ordeal ? " lm--ordeal" : ""}${on}`, transform: `translate(${p.x} ${p.y})`, "data-id": n.id }, nodesG);
    const cloth = n.era === 3 ? null : make("circle", { cx: p.x, cy: p.y, r: r + 14, fill: weaveFill(defs, dyeOf(n)), class: "lw-patch" }, ui.layers[layerOf(n.id)].cloth);
    make("circle", { r: r + 18, class: "lm__hit" }, g);
    make("circle", { r: r + 6, class: "lm__halo" }, g);
    if (n.kind === "trial") {
      // A trial is a little frame loom: two beams, a frame and its warp.
      // An Ordeal's frame is gilded twice over.
      if (n.ordeal) make("rect", { x: -r - 8, y: -r - 8, width: 2 * r + 16, height: 2 * r + 16, rx: 9, class: "lm__gild" }, g);
      make("rect", { x: -r, y: -r, width: 2 * r, height: 2 * r, rx: 6, class: "lm__ring" }, g);
      const warp = make("g", { class: "lm__warp" }, g);
      for (let k = 1; k < 6; k++) make("line", { x1: -r + (2 * r * k) / 6, y1: -r + 4, x2: -r + (2 * r * k) / 6, y2: r - 4 }, warp);
      for (const y of [-r - 2, r - 5]) make("rect", { x: -r - 6, y, width: 2 * r + 12, height: 7, rx: 3.5, fill: "url(#lw-wood-beam)", class: "lm__beam" }, g);
    } else {
      if (n.kind === "hub") make("circle", { r: r + 9, fill: "url(#lw-wood-boss)", class: "lm__boss" }, g);
      make("circle", { r, class: "lm__ring" }, g);
    }
    // A hidden trial wears a passage's look until you find it.
    if (n.hidden) make("circle", { r: R.passage, class: "lm__veil" }, g);
    make("path", { d: ICONS[iconOf(n)], class: "lm__icon", transform: `translate(${-r * 0.5} ${-r * 0.5}) scale(${r / 24})`, "fill-rule": "evenodd" }, g);
    if (n.motif) make("path", { d: "M0 -6 6 0 0 6 -6 0z", class: "lm__motif", transform: `translate(${r * 0.78} ${-r * 0.78})` }, g);
    const label = make("text", { y: r + 17, class: "lm__label", "text-anchor": "middle" }, g);
    const sub = make("text", { y: r + 33, class: "lm__sub", "text-anchor": "middle" }, g);
    ui.nodeEls.set(n.id, { g, label, sub, deep: n.era === 3, cloth });
  }
  // Drifters: a token on the node it stands on, and a ring on its next step.
  const driftG = make("g", { class: "lm-drifters" }, svg);
  ui.drifterEls = L.drifters.map((d) => {
    const on = L.nodes[d.route[0]].era === 3 ? ` on-${layerOf(d.route[0])}` : "";
    const next = make("circle", { r: NODE_R + 9, class: `drifter-next${on}` }, driftG);
    const g = make("g", { class: `drifter${on}`, "data-drifter": d.id }, driftG);
    make("circle", { r: 26, class: "drifter__hit" }, g);
    make("circle", { r: 14, class: "drifter__body" }, g);
    make("path", { d: ICONS.drifter, class: "drifter__icon", transform: "translate(-9 -9) scale(0.75)", "fill-rule": "evenodd" }, g);
    const label = make("text", { y: -20, class: "drifter__label", "text-anchor": "middle" }, g);
    label.textContent = d.name;
    return { d, g, next };
  });
  const needle = make("g", { class: "needle" }, svg);
  make("circle", { cy: -6, r: 16, class: "needle__glow" }, needle);
  needleShape(needle);
  ui.needle = needle;
  ui.fx = make("g", { class: "lb-fx" }, svg);
  placeNeedle(st.at);
  showLayer(layerOf(st.at));
  fitView();
}

// Show one layer of the Pattern, the other faint beneath it.
function showLayer(layer) {
  ui.layer = layer;
  const { g, nodes } = ui.layers[layer];
  const faint = ui.layers[layer === "face" ? "reverse" : "face"].g;
  el.board.insertBefore(faint, ui.back.nextSibling);
  el.board.insertBefore(g, faint.nextSibling);
  g.insertBefore(ui.linesG, nodes);
  el.board.classList.toggle("is-reverse", layer === "reverse");
  const b = $("#loom-layer");
  const other = layer === "face" ? "reverse" : "face";
  b.setAttribute("aria-pressed", String(layer === "reverse"));
  b.setAttribute("aria-label", `Show ${LAYER_NAME[other]}`);
  b.title = `Showing ${LAYER_NAME[layer]}`;
}

// Whether the layer button shows: in the Pattern, once you've seen the Reverse.
const layersFound = () => deepNow() && (layerOf(st.at) === "reverse" || [...seenSet(L, st)].some((id) => layerOf(id) === "reverse"));

function placeNeedle(id) {
  const n = L.nodes[id];
  const p = pos(n);
  ui.needle.setAttribute("transform", `translate(${p.x} ${p.y - radius(n) - 12})`);
}

function floatText(id, text, cls = "lfx--gain") {
  const n = L.nodes[id];
  const p = pos(n);
  const t = make("text", { x: p.x, y: p.y - radius(n) - 22, class: `lfx ${cls}`, "text-anchor": "middle" }, ui.fx);
  t.textContent = text;
  setTimeout(() => t.remove(), 1100);
}

// ---------- View: pan and zoom ----------

function applyView() {
  const v = ui.view;
  el.board.setAttribute("viewBox", `${v.x} ${v.y} ${v.w} ${v.h}`);
  el.board.classList.toggle("is-far", v.w > FAR * UNIT);
}

function clampView() {
  const v = ui.view;
  const { w, h } = ui.size;
  v.x = v.w >= w ? (w - v.w) / 2 : Math.max(0, Math.min(w - v.w, v.x));
  v.y = v.h >= h ? (h - v.h) / 2 : Math.max(0, Math.min(h - v.h, v.y));
}

// Start zoomed in on the Needle at a readable size; pinch out to see it all.
function fitView() {
  const rect = sizeBoard();
  lastSize = `${Math.round(rect.width)}x${Math.round(rect.height)}`;
  const aspect = rect.width > 0 && rect.height > 0 ? rect.width / rect.height : 1;
  const { w, h } = ui.size;
  ui.maxW = Math.max(w, h * aspect) * 1.05;
  const vw = Math.min(ui.maxW, Math.max(6.5 * UNIT, rect.width * 1.3));
  ui.view = { x: 0, y: 0, w: vw, h: vw / aspect };
  centreOn(st.at);
}

// The map button: zoom out to all of the map (in the Pattern, all you've
// seen of it), or back to following the Needle.
function showMap(on) {
  ui.mapped = on;
  $("#loom-map").setAttribute("aria-pressed", String(on));
  if (!on) {
    fitView();
    return;
  }
  const ids = deepNow() ? [PATTERN_GATE, ...seenSet(L, st)] : Object.keys(L.nodes).filter((id) => L.nodes[id].era !== 3);
  const ps = ids.map((id) => pos(L.nodes[id]));
  const pad = 1.1 * UNIT;
  const x0 = Math.min(...ps.map((q) => q.x)) - pad;
  const x1 = Math.max(...ps.map((q) => q.x)) + pad;
  const y0 = Math.min(...ps.map((q) => q.y)) - pad;
  const y1 = Math.max(...ps.map((q) => q.y)) + pad;
  const rect = sizeBoard();
  const aspect = rect.width > 0 && rect.height > 0 ? rect.width / rect.height : 1;
  let w = Math.max(x1 - x0, (y1 - y0) * aspect, 6.5 * UNIT);
  w = Math.min(w, ui.maxW);
  const h = w / aspect;
  ui.view = { x: (x0 + x1) / 2 - w / 2, y: (y0 + y1) / 2 - h / 2, w, h };
  clampView();
  applyView();
}

// After a move: the view follows the Needle in the Pattern (and its layer).
function follow() {
  if (layerOf(st.at) !== ui.layer) showLayer(layerOf(st.at));
  if (ui.mapped) showMap(true);
  else if (deepNow()) centreOn(st.at);
}

function centreOn(id) {
  const p = pos(L.nodes[id]);
  ui.view.x = p.x - ui.view.w / 2;
  ui.view.y = p.y - ui.view.h / 2;
  clampView();
  applyView();
}

function zoomAt(factor, cx, cy) {
  const v = ui.view;
  const nw = Math.max(3.5 * UNIT, Math.min(ui.maxW, v.w / factor));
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
  if (!ui) return;
  unlockAudio();
  el.board.setPointerCapture?.(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 1) {
    gesture = { kind: "pan", moved: 0, start: { x: e.clientX, y: e.clientY }, target: e.target, view: { ...ui.view } };
  } else if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    gesture = { kind: "pinch", dist: Math.hypot(a.x - b.x, a.y - b.y), moved: 99 };
  }
}

function onPointerMove(e) {
  if (!ui || !pointers.has(e.pointerId) || !gesture) return;
  const rect = el.board.getBoundingClientRect();
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (gesture.kind === "pan" && pointers.size === 1) {
    const dx = e.clientX - gesture.start.x;
    const dy = e.clientY - gesture.start.y;
    gesture.moved = Math.max(gesture.moved, Math.hypot(dx, dy));
    if (gesture.moved < 8) return;
    const k = ui.view.w / rect.width;
    ui.view.x = gesture.view.x - dx * k;
    ui.view.y = gesture.view.y - dy * k;
    clampView();
    applyView();
  } else if (gesture.kind === "pinch" && pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    const dist = Math.hypot(a.x - b.x, a.y - b.y);
    if (gesture.dist > 0) {
      zoomAt(dist / gesture.dist, ((a.x + b.x) / 2 - rect.left) / rect.width, ((a.y + b.y) / 2 - rect.top) / rect.height);
    }
    gesture.dist = dist;
  }
}

function onPointerUp(e) {
  if (!pointers.has(e.pointerId)) return;
  pointers.delete(e.pointerId);
  if (gesture?.kind === "pan" && gesture.moved < 8 && pointers.size === 0) {
    const drifter = gesture.target?.closest?.("[data-drifter]");
    const hit = gesture.target?.closest?.("[data-id]");
    if (drifter) select(`drifter:${drifter.dataset.drifter}`);
    else if (hit) select(hit.dataset.id);
  }
  if (pointers.size === 0) gesture = null;
}

// ---------- Acting ----------

function commit(next, { moved = null, text = null } = {}) {
  showHint("");
  const wasCut = (st.line?.length || 0) > 1 && !st.cut && next.cut;
  const raised = treadleText(st, next);
  // A route planned on a map that was out of date stops short.
  const wrong = next.wrong;
  const run = st.run;
  const bestBefore = st.crossBest?.beats ?? Infinity;
  st = saveLoom(next);
  if (wrong) text = "Stopped";
  else if (raised) text = raised;
  if (moved) {
    placeNeedle(st.at);
    if (text) floatText(st.at, text);
    follow();
  }
  ui.selected = st.at;
  render();
  if (wasCut) showHint("The Unpicker cut your line: it no longer runs back to an Anchor. Reach an Anchor to start a new one.");
  if (run && !st.run && L.nodes[st.at].region === "heart") {
    const beats = st.beat - run.start;
    const best = bestBefore < Infinity && beats < bestBefore ? " A new best." : "";
    showHint(`The Crossing is done: ${beatsWord(beats)}${parWords({ beats, par: run.par })}.${best} Your map and laid lines are back.`);
  } else if (run && !st.run && !deepNow()) {
    showHint("You left the Pattern, so the Crossing is given up. Your map and laid lines are back.");
  }
  if (wrong) showHint(wrongWords(wrong));
  else if (raised && !ui.treadleTold) {
    ui.treadleTold = true;
    showHint(perks(L, st).heddles
      ? "A treadle raises its set of threads and lowers the others. Your map shows every change."
      : "A treadle raises its set of threads and lowers the others. Threads that changed out of sight stay on your map as you last saw them, faded, until you see them again.");
  }
}

// "Set 2 raised" when a move worked a treadle, or null.
function treadleText(before, after) {
  for (const [region, set] of Object.entries(after.treadles || {})) {
    if (raisedSet(L, before, region) !== set) return `Set ${set} raised`;
  }
  return null;
}

function wrongWords(pair) {
  const [a, b] = pair.split("-").map((id) => L.nodes[id]);
  const far = a.id === st.at ? b : a;
  return `Your map was out of date: the thread to ${nodeName(far)} has closed since you last saw it (a treadle lowered it). You stopped here.`;
}

function doWeave(id, snags = false) {
  const n = L.nodes[id];
  let next;
  try {
    next = weave(L, st, id, ctx(), { snags });
  } catch {
    feedback(["denied"]);
    return;
  }
  if (next.wrong) {
    commit(next, { moved: true });
    feedback(["denied"]);
    return;
  }
  const gain = n.kind === "cache" || n.kind === "vault" ? `+${threadEarned(L, next, ctx()) - threadEarned(L, st, ctx())}✦` : "Woven";
  const firstGate = n.kind === "gate" && !next.doctrine;
  feedback([n.kind === "cache" || n.kind === "vault" ? "gem" : "place"]);
  if (n.kind === "pattern") {
    // The Pattern joins the board.
    st = saveLoom(next);
    ui.selected = st.at;
    buildBoard();
    render();
  } else commit(next, { moved: true, text: gain });
  if (firstGate) showHint("The Weft lies beyond. Choose a Doctrine: a rule for the whole of era II.");
  wovenHint(n);
}

// A word on what weaving a new kind of node did.
function wovenHint(n) {
  if (n.kind === "pattern") showHint(`Past the Gate the Pattern is dark. Step with the pad below; your line pays out from the last Anchor, and your Spool holds ${spoolLength(L, st)} lengths.`);
  if (n.kind === "beacon") showHint(`The Beacon is lit: you see ${BEACON_SIGHT} threads round it, for good.`);
  if (n.kind === "stitch" && layerOf(n.id) === "reverse" && !ui.stitchTold) {
    ui.stitchTold = true;
    showHint("You're on the Reverse, the cloth's underside: it has its own walls. The layer button switches the view; Up on the pad takes you back through.");
  }
  if (n.kind === "stitch" && n.region === "heart") {
    const r = patternRecords(L, st);
    showHint(`The Heart: ${beatsWord(r.crossing ?? st.deep)} in the Pattern since the Gate. The Whole Cloth is in the middle of the spiral; each turn of it comes at the Ordeal from another side.`);
  }
  if (n.kind === "anchor" && Object.values(L.nodes).filter((x) => x.kind === "anchor" && isWoven(L, st, x.id)).length <= 2) {
    showHint("An Anchor: your line starts again from here. Tie off on an Anchor to lay a line back to the last one.");
  }
}

// One step along a thread from where you stand (the step pad).
function doStep(to) {
  const n = L.nodes[to];
  const was = isWoven(L, st, to);
  const earned = threadEarned(L, st, ctx());
  let next;
  try {
    next = step(L, st, to, ctx());
  } catch {
    feedback(["denied"]);
    return;
  }
  const gain = threadEarned(L, next, ctx()) - earned;
  commit(next, { moved: true, text: gain > 0 ? `+${gain}✦` : null });
  feedback([gain > 0 ? "gem" : was ? "land" : "place"]);
  if (!was) wovenHint(n);
}

function doReel() {
  commit(reelIn(L, st), { moved: true, text: "Reeled in" });
  feedback(["land"]);
}

function doTie() {
  commit(tieOff(L, st), { moved: true, text: "Tied off" });
  feedback(["gem"]);
}

function doCutLaid(pair) {
  commit(cutLaid(L, st, pair), { moved: true, text: "Cut" });
  feedback(["place"]);
}

function doWalk(id, snags = false) {
  const before = st.spent;
  const next = walk(L, st, id, ctx(), { snags });
  commit(next, { moved: true, text: next.spent > before ? `−${next.spent - before}✦` : null });
  feedback([next.wrong ? "denied" : "land"]);
}

// Work a treadle from the node next to it (the Heddle-hook).
function doHook(id) {
  commit(hook(L, st, id), { moved: true });
  feedback(["place"]);
}

// Mend the frayed thread between `a` and `b` (you stand at one end).
function doMend(a, b) {
  const keep = ui.selected;
  commit(mend(L, st, a, b, ctx()), { moved: true, text: "Mended" });
  ui.selected = keep;
  render();
  feedback(["place"]);
}

function doDraw(id) {
  const keep = ui.selected;
  commit(draw(L, st, id, ctx()), { moved: true, text: "The Fray eases" });
  ui.selected = keep;
  render();
  feedback(["place"]);
}

function doHold() {
  commit(hold(L, st, ctx()), { moved: true, text: "A Beat passes" });
  feedback(["place"]);
}

function doTravel(id) {
  commit(travel(L, st, id), { moved: true });
  centreOn(id);
  feedback(["land"]);
}

function doRecall() {
  if (!ui || st.at === "hub" || recallBlocker(L, st)) return;
  commit(recall(st), { moved: true });
  centreOn("hub");
  feedback(["land"]);
}

// Untie the Knot between `a` and `b`: walk to its woven end, then spend a Key.
function doUntie(a, b) {
  let next = st;
  const end = [a, b].find((x) => x === st.at) ?? [a, b].find((x) => isWoven(L, st, x) && walkRoute(L, st, x));
  if (!end) return;
  if (end !== st.at) next = walk(L, next, end);
  next = untie(L, next, a, b);
  const keep = ui.selected;
  commit(next, { moved: true, text: "Untied" });
  ui.selected = keep;
  render();
  feedback(["place"]);
}

function doDoctrine(key) {
  const keep = ui.selected;
  commit(chooseDoctrine(L, st, key, ctx()), { moved: true, text: DOCTRINES[key].name });
  ui.selected = keep;
  render();
  feedback(["gem"]);
}

// The charms picked for trial node `n`: owned ones, no more than its slots.
function charmsFor(n) {
  const owned = ownedCharms(L, st);
  return CHARMS.filter((ch) => pickedCharms.includes(ch) && owned.includes(ch)).slice(0, charmSlots(L, st, n.era));
}

// Walk to the side the trial is entered from (paying the Beats, and the
// Snags if you chose them), then play.
function enterTrial(id, way = null, snags = false) {
  const charms = charmsFor(L.nodes[id]);
  const next = goToTrial(L, st, id, way, { snags });
  if (next.wrong) {
    commit(next, { moved: true });
    feedback(["denied"]);
    return;
  }
  st = saveLoom(next);
  location.replace(`#/loom/${id}${charms.length ? `/${charms.join("+")}` : ""}`);
}

function select(id) {
  ui.selected = id;
  render();
}

// ---------- Routes ----------

// The nodes the Needle would pass to reach `id` (to stand on it, weave it or
// enter it), with the Beats and the Fray on arrival. Null if there's no way.
// `snags`: a route that may cross Snags (its `toll` is the Thread they cost).
function routeTo(id, way = null, snags = false) {
  if (!id || id.startsWith("drifter:") || (id === st.at && !way)) return null;
  const n = L.nodes[id];
  if (isWoven(L, st, id) && n.kind !== "trial") {
    const r = walkRoute(L, st, id, { snags });
    return r && { path: [st.at, ...r.path], beats: r.beats, toll: r.toll };
  }
  const from = way ? n.approaches?.[way] ?? null : null;
  const r = approach(L, st, id, { from, snags });
  if (!r) return null;
  // Weaving takes one more Beat; a trial takes its Beat when you win it.
  return { path: [st.at, ...r.path, id], beats: r.beats + (n.kind === "trial" ? 0 : 1), from: r.from, toll: r.toll };
}

// The way by a Snag, when it beats the free way (or there is no free way).
function snagRoute(id, way = null) {
  if (!gateWoven(L, st)) return null;
  const paid = routeTo(id, way, true);
  if (!paid || !paid.toll) return null;
  const free = routeTo(id, way);
  return !free || paid.beats < free.beats ? paid : null;
}
const snagWords = (r) => `by the Snag · ${r.toll}✦ · ${beatsWord(r.beats)}`;

function routeWords(route) {
  if (!route || !gateWoven(L, st)) return "";
  const arrive = fray(L, st, st.beat + route.beats);
  return `${beatsWord(route.beats)} · Fray ${arrive} on arrival`;
}

// ---------- Sheet ----------

function button(text, onClick, { primary = true, disabled = false } = {}) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = primary ? "button" : "button button--ghost";
  b.textContent = text;
  b.disabled = disabled;
  b.addEventListener("click", onClick);
  return b;
}

function para(text, cls = "lsheet__text") {
  const p = document.createElement("p");
  p.className = cls;
  p.textContent = text;
  return p;
}

function describe(n) {
  switch (n.kind) {
    case "hub": return "Where every thread begins. Recall brings you back here from anywhere, free.";
    case "lore": return isWoven(L, st, n.id) ? n.text : n.era >= 2 ? "A story stone." : "A story stone, and the way into this lane's heart.";
    case "cache": return `Free to weave, and worth ${CACHE_THREAD + (n.era >= 2 && st.doctrine === "thrifty" ? 1 : 0)}✦ Thread.`;
    case "vault": return `Free to weave, and worth ${VAULT_THREAD + (st.doctrine === "thrifty" ? 1 : 0)}✦ Thread. Vaults sit behind Knots or Wardens.`;
    case "charm": {
      const info = CHARM_INFO[n.charm];
      const two = gateWoven(L, st) ? (charmSlots(L, st, 2) > 1 ? " (two into a Weft trial)" : " (one in the Weft too, with the Thrifty Hand)") : "";
      return `${info.text} Bring one charm into a trial${two}; trials have a lower par for some charms.`;
    }
    case "root": return `${ROOT_INFO[n.root].text} Lasts for good.`;
    case "waystone": {
      const hc = holdCost(L, st);
      return `Hold here to let a Beat pass (${hc ? `${hc}✦` : "free"}). Travel between woven waystones, free.`;
    }
    case "shuttle": {
      const now = shuttleArms(L, st, n.id).map((x) => nodeName(L.nodes[x])).join(" and ");
      const then = shuttleArms(L, st, n.id, 1).map((x) => nodeName(L.nodes[x])).join(" and ");
      return `Turns one notch every Beat; only its arms connect. Now: ${now}. Next Beat: ${then}.`;
    }
    case "spring":
      if (st.drawn?.[n.id]) return "A Spring, woven and drawn on again: it lowers the Fray by 2, for good.";
      if (isWoven(L, st, n.id)) return "A Spring, woven: it lowers the Fray by 1. Stand on it to draw on it again, for Thread, and lower the Fray by 1 more.";
      return "Weaving a Spring lowers the Fray by 1, for good. The earlier, the more trials it eases. Once woven, you can draw on it again for Thread.";
    case "pattern": {
      const have = seals(L, st, 2).length;
      if (!isWoven(L, st, n.id)) return `The way to era III, the Pattern. It needs ${n.seals} reach seals; you have ${have}.`;
      if (st.run) return "The Gate of the Pattern, where the Crossing began. Leaving the Pattern this way gives it up.";
      return "The Gate of the Pattern, and its first Anchor. Past it the map is dark, there is no Recall, and Beats there count half toward the Fray. Hold here, change your Doctrine (the Searching Hand opens here), or travel to any waystone.";
    }
    case "passage": return "A passage. Stepping onto it weaves it, free. Each step from an Anchor pays out a length of your line.";
    case "stitch": {
      const other = layerOf(n.id) === "face" ? "reverse" : "face";
      const sight = perks(L, st).underweave ? " With the Underweave motif you see on through it." : " You see only the stitch's other end through it.";
      return `A stitch through the cloth. Step ${THROUGH[other].toLowerCase()} to ${LAYER_NAME[other]} for no Beat (a length of line, like any step).${sight}`;
    }
    case "anchor": return "An Anchor. Your line starts again from here. Tie off on an Anchor to lay a line back to the one your line came from: a laid line runs Anchor to Anchor in 1 Beat.";
    case "catch": return "A Catch: a stop partway along a float. A float carries you past its beads in one step.";
    case "treadle": {
      const now = raisedSet(L, st, n.region);
      const hookable = perks(L, st).hook ? " With the Heddle-hook you can work it from a node next to it." : "";
      return `A treadle. Stepping onto it raises ${setWords(n.treadle)} in the ${REGION_NAME[n.region].replace("The ", "")} and lowers the others. ${now === n.treadle ? "Its set is raised now." : `Now ${setWords(now)} is raised.`} A laid line holds open the threads it runs along, whatever the treadles say.${hookable}`;
    }
    case "eddy":
      return perks(L, st).grip
        ? "An eddy: still water partway along a float. With Grip you can stop here, or ride on past it."
        : "An eddy: still water partway along a float. Without the Grip root the float carries you straight past it.";
    case "beacon":
      return isWoven(L, st, n.id)
        ? `A Beacon, lit: you see ${BEACON_SIGHT} threads round it.`
        : `A Beacon. Weave it to light the map ${BEACON_SIGHT} threads round it, for good.`;
    case "doctrine": {
      const now = st.doctrine ? `Your Doctrine: ${DOCTRINES[st.doctrine].name}.` : "You have no Doctrine yet.";
      return `${now} Stand here to change it, for ${DOCTRINE_CHANGE}✦.`;
    }
    case "gate": {
      const have = seals(L, st).length;
      if (!isWoven(L, st, n.id)) return `The way to era II, the Weft. Needs ${n.seals} Warden seals; you have ${have}.`;
      return `The Gate of the Weft is open. In the Weft each step takes a Beat, and every ${frayEveryWords()} Beats raise the Fray: Weft wardens get stronger.`;
    }
    default: return "";
  }
}
const frayEveryWords = () => (st.doctrine === "patient" ? 14 : 10);

// Why a node can't be woven, in words.
const WEAVE_WHY = {
  far: "Weave a node next to it first.",
  seals: "Needs more Warden seals.",
  closed: "No open thread reaches it right now. A tide or shuttle turns with each Beat: hold at a waystone, or weave elsewhere first.",
  thread: "Not enough Thread. Win trial stars, weave caches, or earn stars in the tutorial stages (12 stars give 1✦).",
  drifter: "A Drifter is in the way, and you can't walk round it from here. Hold at a waystone to let it pass, or fight it.",
  knot: "Tied shut by a Knot. Untie it with a Key.",
  spool: "Your line won't reach: it can't pay out more than your Spool holds from the last Anchor. Reel in, or find an Anchor nearer.",
  grip: "A float carries you past an eddy: only the Grip root lets you stop here.",
};
// Behind Heart Knots only, a Key won't do.
const weaveWhy = (why, id) => why === "knot" && knotsAt(L, st, id).every((t) => t.heart)
  ? "Tied shut by a Heart Knot. Untie it with a Warden's seal."
  : WEAVE_WHY[why];

// A node's Motif: which reach, how many of its four are woven, the bonus.
function motifLine(n) {
  if (!n.motif) return null;
  const ids = motifNodes(L, n.motif);
  const have = ids.filter((id) => isWoven(L, st, id)).length;
  const m = MOTIFS[n.motif];
  const done = motifsWoven(L, st).includes(n.motif);
  return para(`${m.name}: ${have} / ${ids.length} woven. ${done ? "Complete: " : "Weave all four: "}${m.text}`, "lsheet__edge");
}

// The Snags and frayed threads at `id`: what a Snag costs, how long each
// frayed thread holds, and a Mend button where you stand.
function threadNotes(id, parts, row) {
  for (const t of L.at[id]) {
    if (t.kind === "snag") {
      const toll = snagToll(L, st);
      const other = t.a === id ? t.b : t.a;
      parts.push(para(`A Snag to ${nodeName(L.nodes[other])}: crossing it takes no Beat, but costs ${toll ? `${toll}✦` : "nothing (Tinker)"}. Routes only cross it when you choose.`, "lsheet__edge"));
    }
    if (t.kind !== "frayed") continue;
    const other = t.a === id ? t.b : t.a;
    const left = crossingsLeft(st, t);
    const words = left ? `holds for ${left} more crossing${left === 1 ? "" : "s"}` : "has snapped";
    parts.push(para(`The thread to ${nodeName(L.nodes[other])} is frayed: it ${words}.`, "lsheet__edge"));
    if (id !== st.at || !st.worn?.[t.pair]) continue;
    const why = mendBlocker(L, st, t.a, t.b, ctx());
    const cost = mendCost(L, st);
    row.append(button(`Mend the thread to ${nodeName(L.nodes[other])} · ${cost ? `${cost}✦` : "free"}`, () => doMend(t.a, t.b), { disabled: Boolean(why), primary: !left }));
  }
}

// Buttons to untie the Knots that shut `id` off: a Key each, or for a
// Heart Knot, a Pattern Warden's seal.
function knotButtons(id, parts, row) {
  const tied = knotsAt(L, st, id);
  if (!tied.length) return;
  const have = keys(L, st);
  const sealsLeft = heartSeals(L, st);
  for (const t of tied) {
    const other = t.a === id ? t.b : t.a;
    const reach = other === st.at || walkRoute(L, st, other);
    const pay = t.heart ? sealsLeft : have;
    const why = pay < 1 ? "none" : !reach ? "far" : null;
    const label = why === "none"
      ? t.heart ? "Untie · no Warden's seal to spend" : "Untie · no Key yet"
      : `Untie from ${nodeName(L.nodes[other])} · ${t.heart ? "a Warden's seal" : "1 Key"}`;
    row.append(button(label, () => doUntie(t.a, t.b), { disabled: Boolean(why), primary: !why }));
  }
  if (tied.some((t) => t.heart)) {
    parts.push(para(`A Heart Knot answers only to a Warden's seal: each Pattern Warden you beat unties one. Seals to spend: ${sealsLeft}.`, "lsheet__edge"));
  }
  if (tied.some((t) => !t.heart)) {
    parts.push(para(`Keys: ${have}. Each Warden's first relic, each Ordeal of the Weft and the Locksmith root give one.`, "lsheet__edge"));
  }
}

function doctrineButtons(row, parts, cost) {
  for (const [key, d] of Object.entries(DOCTRINES)) {
    // The Searching Hand opens with the Gate of the Pattern.
    if (st.doctrine === key || (d.pattern && !patternOpen(L, st))) continue;
    const why = doctrineBlocker(L, st, key, ctx());
    row.append(button(`${d.name}${cost ? ` · ${cost}✦` : ""}`, () => doDoctrine(key), { disabled: Boolean(why), primary: !st.doctrine }));
    parts.push(para(`${d.name}: ${d.gain} ${d.cost}`, "lsheet__edge"));
  }
  if (cost) parts.push(para("A new Doctrine counts from now: the Beats you've already spent keep the Fray they earned.", "lsheet__edge"));
}

// Drawing on the Spring you stand on: a button and what it does.
function springHere(id, row, notes) {
  const why = drawBlocker(L, st, id, ctx());
  if (why === "drawn" || why === "crossing") return;
  const cost = drawCost(L, st);
  row.append(button(`Draw on the Spring · ${cost}✦`, () => doDraw(id), { disabled: Boolean(why), primary: false }));
  const half = ownedRoots(L, st).has("mender") ? " (half that with the Mender)" : "";
  notes.push(para(`Drawing on it lowers the Fray by 1 more, for good, and takes no Beat. Each Spring once; the first costs ${SPRING_DRAW}✦ and each after it ${SPRING_DRAW_STEP}✦ more${half}.`, "lsheet__edge"));
}

function parsAt(def, level, way, f, picked = []) {
  if (def.ordeal) return null;
  const plain = parFor(level, null, way, f);
  const words = [`par ${plain}`];
  for (const ch of ownedCharms(L, st)) {
    const p = parFor(level, ch, way, f);
    if (p < plain) words.push(`${CHARM_INFO[ch].name} ${p}`);
  }
  if (picked.length > 1) {
    const p = parFor(level, picked, way, f);
    if (picked.every((ch) => p < parFor(level, ch, way, f))) words.push(`both picked ${p}`);
  }
  return words.join(", ");
}

function trialSheet(n, parts, row, after, c) {
  const def = TRIAL_DEFS.get(n.id);
  const level = TRIAL_LEVELS.get(n.id);
  const rec = st.trials[n.id];
  const weft = n.era >= 2;
  const lane = n.lane ? LANE[n.lane] : null;
  const where = weft
    ? `${REGION_NAME[n.region]} · ${n.ordeal ? "Ordeal" : n.seal ? "Warden trial" : "trial"}`
    : lane ? `${lane.name} · ${n.seal ? "Warden trial" : "trial"}` : `Crossroads of ${LANE[n.exits[0]].name} and ${LANE[n.exits[1]].name}`;
  const best = rec?.best < 9999 ? ` · best ${rec.best}` : "";
  const stars = rec?.done ? ` · ${"★".repeat(trialStars(rec))}${"☆".repeat(3 - trialStars(rec))}${best}` : "";
  if (!weft) {
    const pars = Object.entries(def.pars || {}).map(([ch, p]) => `${CHARM_INFO[ch].name} ${p}`);
    parts.push(para(`Par ${def.par}${pars.length ? ` (${pars.join(", ")})` : ""}${stars}`, "lsheet__fight"));
  } else if (n.ordeal) {
    const hp = ordealHp(L, st, def) + (motifBonus(L, st).hp || 0);
    const r = patternRecords(L, st);
    const count = n.ordeal === "count" ? ` · third star at Fray 1 or lower (now ${fray(L, st)})`
      : n.ordeal === "cloth" ? ` · third star with all ${r.of} Pattern motifs found (now ${r.motifs})` : "";
    parts.push(para(`Ordeal · no par · you'd start with ${hp} HP${count}${stars}`, "lsheet__fight"));
  } else {
    const route = routeTo(n.id);
    const f = route ? fray(L, st, st.beat + route.beats) : fray(L, st);
    const ways = level.approaches ? "" : ` · ${parsAt(def, level, null, f, charmsFor(n))}`;
    parts.push(para(`Fray ${f}${f ? `: wardens +${f} might` : ""}${ways}${stars}`, "lsheet__fight"));
  }
  after.push(para(`${where}. ${def.hint}`));
  // The ways out, and where each leads.
  const outs = L.threads.filter((t) => t.kind === "exit" && t.trial === n.id);
  if (outs.length) {
    const words = outs.map((t) => {
      const w = level.exits.find((x) => x.exit === t.exit);
      const taken = rec?.exits?.[t.exit] ? " ✓" : "";
      return `${level.nodes[w.id].name} → ${nodeName(L.nodes[t.b]).toLowerCase()}${taken}`;
    });
    after.push(para(`Ways out: ${words.join("; ")}.`, "lsheet__edge"));
  } else if (n.seal) {
    // "the Heddles seal", not "the The Heddles seal".
    const whose = weft ? `${REGION_NAME[n.seal].replace(/^The /, "")} seal` : `${LANE[n.seal].name} seal`;
    const key = n.era === 3 ? ` Its first relic gives a Key and ${WARDEN_SPOOL} more lengths on your Spool.` : weft ? " Its first relic gives a Key." : "";
    after.push(para(`Beat it for the ${whose}.${key}${rec?.done ? " ✓" : ""}`, "lsheet__edge"));
  }
  if (n.ordeal && !n.heart) after.push(para("Clearing an Ordeal gives a Key and lowers the Fray by 1.", "lsheet__edge"));
  if (n.heart) {
    after.push(para(rec?.done
      ? "The era is won: the whole Pattern is lit, and the Heart is a waystone to the Gate of the Pattern."
      : "Clearing it ends the era: the whole Pattern lights up, and the Heart becomes a waystone to the Gate of the Pattern.", "lsheet__edge"));
    const words = recordWords();
    if (words) after.push(para(words, "lsheet__edge"));
  }
  if (n.charm) {
    const eases = n.eases ? `, and lowers the Fray by ${n.eases}` : "";
    after.push(para(`Clearing it gives the ${CHARM_INFO[n.charm].name} charm (${CHARM_INFO[n.charm].text.replace(/\.$/, "").toLowerCase()})${eases}.${rec?.done ? " ✓" : ""}`, "lsheet__edge"));
  }
  if (weft) threadNotes(n.id, after, row);
  const why = trialBlocker(L, st, n.id, c);
  if (why === "crossing") {
    parts.push(para("Trials wait while you're on the Crossing. A cleared one you can walk through.", "lsheet__edge"));
    return;
  }
  if (why === "chapters") {
    row.append(button(`Win ${chapterList(missingChapters(L, n.id, c))} first`, () => {}, { disabled: true }));
    return;
  }
  if (why === "far") {
    const stair = L.threads.find((t) => t.kind === "stair" && t.b === n.id);
    if (stair) parts.push(para(`A Warden stair climbs here from ${nodeName(L.nodes[stair.a])}. It opens once you hold that seal and the Gate of the Weft is woven.`, "lsheet__edge"));
    row.append(button("Weave a path to it first", () => {}, { disabled: true }));
    return;
  }
  if (why === "knot" || why === "closed" || why === "drifter" || why === "spool") {
    parts.push(para(weaveWhy(why, n.id), "lsheet__edge"));
    if (why === "knot") knotButtons(n.id, parts, row);
    else row.append(button(why === "drifter" ? "A Drifter is in the way" : why === "spool" ? "Your line won't reach" : "No open thread now", () => {}, { disabled: true }));
    return;
  }
  // Pick the charms to bring: one slot in era I, two in the Weft (one with
  // the Thrifty Hand). With one slot the chips are radios; with two, each
  // toggles, and a third pick replaces the first.
  const owned = ownedCharms(L, st);
  if (owned.length) {
    const slots = charmSlots(L, st, n.era);
    const picked = charmsFor(n);
    const chips = document.createElement("div");
    chips.className = "loom-charms";
    chips.setAttribute("role", slots > 1 ? "group" : "radiogroup");
    chips.setAttribute("aria-label", slots > 1 ? `Charms to bring, up to ${slots}` : "Charm to bring");
    for (const ch of [null, ...CHARMS.filter((x) => owned.includes(x))]) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "chip";
      b.setAttribute("role", slots > 1 && ch ? "checkbox" : "radio");
      b.setAttribute("aria-checked", String(ch ? picked.includes(ch) : picked.length === 0));
      const p = !weft && ch && def.pars?.[ch] ? ` · par ${def.pars[ch]}` : "";
      b.textContent = ch ? `${CHARM_INFO[ch].name}${p}` : "No charm";
      b.dataset.charm = ch ?? "";
      b.addEventListener("click", () => {
        if (!ch) pickedCharms = [];
        else if (slots < 2) pickedCharms = [ch];
        else if (picked.includes(ch)) pickedCharms = picked.filter((x) => x !== ch);
        else pickedCharms = [...picked, ch].slice(-slots);
        render();
      });
      chips.append(b);
    }
    parts.push(chips);
    if (weft && slots > 1) parts.push(para("Bring up to two charms. Some pairs have a lower par of their own.", "lsheet__edge"));
  }
  const verb = rec?.done ? "Play again" : "Enter trial";
  if (weft && level.approaches) {
    // One button per approach: each walks round to its side first.
    const ways = [];
    for (const [key, a] of Object.entries(level.approaches)) {
      const route = routeTo(n.id, key);
      const blocked = trialBlocker(L, st, n.id, c, key);
      const f = route ? fray(L, st, st.beat + route.beats) : fray(L, st);
      const cost = route && route.beats ? ` · ${beatsWord(route.beats)}` : "";
      row.append(button(`${verb}: ${a.name.toLowerCase()}${cost}`, () => enterTrial(n.id, key), { disabled: Boolean(blocked) }));
      const sideWhy = blocked === "knot" ? " (behind a Knot)" : blocked === "closed" ? " (no way round to it now)" : blocked === "drifter" ? " (a Drifter is in the way)" : blocked === "spool" ? " (your line won't reach)" : "";
      // An Ordeal has no par: only the way in.
      const pars = parsAt(def, level, key, f, charmsFor(n));
      ways.push(para(`${a.name}: ${a.text}${pars === null ? "" : ` At Fray ${f}: ${pars}.`}${sideWhy}`, "lsheet__edge"));
      const paid = snagRoute(n.id, key);
      if (paid) row.append(button(`${verb}: ${a.name.toLowerCase()} ${snagWords(paid)}`, () => enterTrial(n.id, key, true), { primary: false, disabled: Boolean(trialBlocker(L, st, n.id, c, key, { snags: true })) }));
    }
    after.unshift(...ways);
    return;
  }
  const route = routeTo(n.id);
  const cost = weft && route && route.beats ? ` · ${beatsWord(route.beats)}` : "";
  const paid = snagRoute(n.id);
  // Only a Snag reaches it: the free button would have nowhere to walk.
  const snagOnly = paid && !route && st.at !== n.id;
  if (!snagOnly) row.append(button(`${verb}${cost}`, () => enterTrial(n.id)));
  if (paid) row.append(button(`${verb} ${snagWords(paid)}`, () => enterTrial(n.id, null, true), { primary: snagOnly, disabled: Boolean(trialBlocker(L, st, n.id, c, null, { snags: true })) }));
  if (weft && route && route.beats) parts.push(para(`Walk there: ${routeWords(route)}.`, "lsheet__edge"));
}

function drifterSheet(d, parts, row) {
  const now = drifterAt(d, st.beat);
  const next = drifterAt(d, st.beat + 1);
  const def = SKIRMISH_DEFS.get(d.id);
  if (!drifterActive(st, d)) {
    parts.push(para(`${d.name} is gone for good.`));
    return;
  }
  parts.push(para(`A Drifter walks its loop one node a Beat: ${d.route.map((x) => nodeName(L.nodes[x])).join(" → ")}. You can't enter the node it stands on (${nodeName(L.nodes[now])}) or its next step (${nodeName(L.nodes[next])}).`));
  parts.push(para(`${def.hint} Beat it in a skirmish (no par) and it's gone, for ${DRIFTER_THREAD}✦.`, "lsheet__edge"));
  const why = skirmishBlocker(L, st, d.id);
  row.append(button(why ? "Stand next to it to fight" : `Fight ${d.name}`, () => location.replace(`#/loom/${d.id}`), { disabled: Boolean(why) }));
}

function renderSheet() {
  const c = ctx();
  const id = ui.selected ?? st.at;
  if (id.startsWith("drifter:")) {
    const d = drifterById(id.slice(8));
    const head = document.createElement("div");
    head.className = "lsheet__head";
    const icon = make("svg", { viewBox: "0 0 24 24", class: "lsheet__icon lsheet__icon--drifter", "aria-hidden": "true" });
    make("path", { d: ICONS.drifter, "fill-rule": "evenodd" }, icon);
    const title = document.createElement("h3");
    title.className = "lsheet__title";
    title.textContent = `Drifter · ${d.name}`;
    head.append(icon, title);
    const parts = [head];
    const row = document.createElement("div");
    row.className = "lsheet__actions";
    drifterSheet(d, parts, row);
    el.sheet.replaceChildren(parts[0], row, ...parts.slice(1));
    return;
  }
  const n = L.nodes[id];
  const woven = isWoven(L, st, id);
  const head = document.createElement("div");
  head.className = "lsheet__head";
  const icon = make("svg", { viewBox: "0 0 24 24", class: `lsheet__icon lm--${n.lane ?? n.region ?? "none"}`, "aria-hidden": "true" });
  if (veiled(id)) {
    make("path", { d: ICONS.passage, "fill-rule": "evenodd" }, icon);
    const title = document.createElement("h3");
    title.className = "lsheet__title";
    title.textContent = `Passage · ${REGION_NAME[n.region].replace(/^The /, "")}`;
    head.append(icon, title);
    el.sheet.replaceChildren(head, para("Something is there, in the dark. Stand next to it to see what."));
    return;
  }
  make("path", { d: ICONS[iconOf(n)], "fill-rule": "evenodd" }, icon);
  const title = document.createElement("h3");
  title.className = "lsheet__title";
  const named = nodeName(n).toLowerCase().includes(KIND_NAME[n.kind].toLowerCase());
  const what = named || ["trial", "hub", "gate"].includes(n.kind) ? nodeName(n) : `${KIND_NAME[n.kind]} · ${nodeName(n)}`;
  title.textContent = id === st.at ? `${what} · you are here` : what;
  head.append(icon, title);
  const parts = [head];
  const after = [];
  const row = document.createElement("div");
  row.className = "lsheet__actions";

  if (n.kind === "trial") {
    trialSheet(n, parts, row, after, c);
    // A cleared trial is woven: you can walk back onto it without playing.
    if (woven && id !== st.at) walkButtons(id, n, parts, row, c, false);
    if (id === st.at && deepNow()) patternHere(parts, row, after, c);
    // The Heart, once won, is a waystone.
    if (n.heart && woven && id === st.at) travelButtons(id, row);
  } else {
    // Standing in the Pattern, the step pad comes first and the words after.
    const words = id === st.at && woven && deepNow() ? after : parts;
    words.push(para(describe(n)));
    const motif = motifLine(n);
    if (motif) words.push(motif);
    if (n.era >= 2) threadNotes(id, after, row);
    if (!woven) {
      const why = weaveBlocker(L, st, id, c);
      const cost = nodeCost(L, st, n);
      const paid = snagRoute(id);
      const paidWhy = paid && weaveBlocker(L, st, id, c, { snags: true });
      if (why && WEAVE_WHY[why] && !(paid && !paidWhy)) parts.push(para(weaveWhy(why, id), "lsheet__edge"));
      if (why === "knot" && !paid) knotButtons(id, parts, row);
      else {
        const route = routeTo(id);
        const beats = n.era >= 2 && route ? ` · ${beatsWord(route.beats)}` : "";
        if (route || !paid) row.append(button(`${cost ? `Weave · ${cost}✦` : "Weave · free"}${beats}`, () => doWeave(id), { disabled: Boolean(why) }));
        if (paid) row.append(button(`Weave ${snagWords(paid)}${cost ? ` + ${cost}✦` : ""}`, () => doWeave(id, true), { disabled: Boolean(paidWhy), primary: !route }));
        if (!why && route && gateWoven(L, st) && (n.era >= 2 || route.beats > 1)) parts.push(para(`Route: ${routeWords(route)}.`, "lsheet__edge"));
      }
    } else if (id === st.at) {
      if (n.kind === "gate" && !st.doctrine) {
        parts.push(para("Choose a Doctrine: a rule for the rest of the Loom. The first is free; changing it later costs Thread at the Doctrine node or the Gate of the Pattern.", "lsheet__edge"));
        doctrineButtons(row, parts, 0);
      }
      if (n.kind === "doctrine" && st.doctrine) doctrineButtons(row, parts, doctrineCost(st));
      if (n.kind === "pattern") {
        // The step pad stays at the top: the Doctrines' words go below.
        if (!crossingBlocker(L, st)) {
          row.append(button("Begin the Crossing", doBeginCrossing));
          after.push(para("The Crossing: walk from here to the Heart again, with the map dark and no laid lines, against the fewest Beats it can be done in from here and now.", "lsheet__edge"));
        }
        if (!st.run) doctrineButtons(row, after, doctrineCost(st));
        const words = recordWords();
        if (words) after.push(para(words, "lsheet__edge"));
      }
      if (st.run && (deepNow() || n.kind === "pattern")) crossingHere(row, after);
      if (n.kind === "spring") springHere(id, row, after);
      const hb = holdBlocker(L, st, c);
      if (deepNow()) patternHere(parts, row, after, c);
      else if (hb !== "place") {
        const hc = holdCost(L, st);
        row.append(button(`Hold · let a Beat pass${hc ? ` (${hc}✦)` : ""}`, doHold, { disabled: Boolean(hb), primary: false }));
      }
      if (n.kind === "waystone" || n.kind === "pattern") travelButtons(id, row);
    } else if (walkButtons(id, n, parts, row, c, true)) {
      if (n.kind === "gate" && !st.doctrine) parts.push(para("Walk here to choose a Doctrine.", "lsheet__edge"));
    } else {
      parts.push(para("No open thread from where you stand. Tides, shuttles and Drifters move with each Beat, and Recall takes you to the hub.", "lsheet__edge"));
    }
  }
  el.sheet.replaceChildren(...parts, row, ...after);
}

// Travel from waystone `id` to each other one (the Heart, once won, by name).
function travelButtons(id, row) {
  if (st.run) return;
  for (const w of waystones(L, st)) {
    if (w === id) continue;
    const name = L.nodes[w].heart ? "the Heart" : nodeName(L.nodes[w]).replace(" waystone", "");
    row.append(button(`Travel to ${name}`, () => doTravel(w), { primary: false }));
  }
}

// The era's records, once there are any: the first crossing from the Gate
// to the Heart, nodes seen when The Whole Cloth was won, and motifs found.
function recordWords() {
  const r = patternRecords(L, st);
  if (r.crossing === null) return "";
  const seen = r.seen === null ? "" : ` · ${r.seen} of ${r.nodes} nodes seen when you won it`;
  const best = st.crossBest ? ` · best Crossing ${beatsWord(st.crossBest.beats)}${parWords(st.crossBest)}` : "";
  return `Era records: first crossing to the Heart in ${beatsWord(r.crossing)} in the Pattern${seen} · ${r.motifs} of ${r.of} motifs found${best}.`;
}
// " (par 34)" or " (par 34, matched)".
const parWords = (r) => (r.par === null || r.par === undefined ? "" : ` (par ${r.par}${r.beats <= r.par ? ", matched" : ""})`);

// On the Crossing: how it's going, and a way to give it up.
function crossingHere(row, after) {
  const now = crossingNow(st);
  after.unshift(para(`On the Crossing: ${beatsWord(now.beats)} so far${now.par === null ? "" : `, par ${now.par}`}. Reach the Heart to finish; giving up brings your map and laid lines back.`, "lsheet__edge"));
  row.append(button("Give up the Crossing", doAbandonCrossing, { primary: false }));
}

function doBeginCrossing() {
  commit(beginCrossing(L, st), { moved: true, text: "The Crossing" });
  feedback(["place"]);
  const par = st.run.par;
  showHint(`The Crossing: the map is dark again and your laid lines are put by until you reach the Heart.${par === null ? "" : ` Par: ${beatsWord(par)}, the fewest it can be done in from here and now.`}`);
}

function doAbandonCrossing() {
  commit(abandonCrossing(L, st), { moved: true, text: "Given up" });
  feedback(["place"]);
}

// The step pad: a button for each seen neighbour, set out by compass, and
// Wait in the middle. A step weaves a node not yet woven; a trial opens its
// sheet.
const PAD_ARROWS = ["↖", "↑", "↗", "←", "", "→", "↙", "↓", "↘"];
// Pad cells for screen angles E, SE, S, SW, W, NW, N, NE.
const PAD_CELLS = [5, 8, 7, 6, 3, 0, 1, 2];
const PAD_DIR = ["north-west", "north", "north-east", "west", "", "east", "south-west", "south", "south-east"];
const STEP_WHY = {
  closed: "closed now", drifter: "Drifter", spool: "line won't reach", thread: "Thread", seals: "seals", knot: "Knot", snag: "Snag",
  grip: "needs Grip",
};

function stepPad(c) {
  const pad = document.createElement("div");
  pad.className = "lpad";
  pad.setAttribute("role", "group");
  pad.setAttribute("aria-label", "Step pad");
  const here = pos(L.nodes[st.at]);
  const cells = new Array(9).fill(null);
  for (const { to, t } of padMoves()) {
    if (!isSeen(L, st, to) || L.nodes[to].kind === "hub" || t.kind === "stitch") continue;
    // A float points the way it leaves: to its first bead.
    const bead = t.kind === "float" && t.beads.length ? (t.a === st.at ? t.beads[0] : t.beads.at(-1)) : null;
    const q = bead ? pos({ at: bead }) : pos(L.nodes[t.a === st.at ? t.b : t.a]);
    const k = Math.round(Math.atan2(q.y - here.y, q.x - here.x) / (Math.PI / 4));
    for (const d of [0, 1, -1, 2, -2, 3, -3, 4]) {
      const cell = PAD_CELLS[(((k + d) % 8) + 8) % 8];
      if (!cells[cell]) {
        cells[cell] = to;
        break;
      }
    }
  }
  // A row with nothing in it (north or south) is left out.
  const empty = (r) => r !== 1 && !cells[r * 3] && !cells[r * 3 + 1] && !cells[r * 3 + 2];
  cells.forEach((to, i) => {
    if (empty(Math.floor(i / 3))) return;
    if (i === 4) {
      const hb = holdBlocker(L, st, c);
      const b = button("Wait", doHold, { primary: false, disabled: Boolean(hb) });
      b.classList.add("lpad__wait");
      b.setAttribute("aria-label", "Wait a Beat");
      pad.append(b);
      return;
    }
    if (!to) {
      pad.append(document.createElement("span"));
      return;
    }
    const n = L.nodes[to];
    const woven = isWoven(L, st, to);
    const why = stepBlocker(L, st, to, c);
    const name = n.kind === "trial" || n.kind === "root" || n.kind === "pattern" || !KIND_NAME[n.kind] ? nodeName(n) : KIND_NAME[n.kind];
    const cost = woven ? 0 : nodeCost(L, st, n);
    const move = exitTo(L, st, st.at, to);
    const ride = move?.t.kind === "float" ? `float · ${perks(L, st).floats ? "free" : "1 Beat"}` : "";
    const press = n.kind === "treadle" && raisedSet(L, st, n.region) !== n.treadle ? `raises set ${n.treadle}` : "";
    const b = button("", () => (why === "trial" ? select(to) : doStep(to)), { primary: !why && !woven, disabled: Boolean(why) && why !== "trial" });
    b.classList.add("lpad__step");
    b.dataset.step = to;
    const arrow = document.createElement("span");
    arrow.className = "lpad__arrow";
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = PAD_ARROWS[i];
    const label = document.createElement("span");
    label.className = "lpad__name";
    label.textContent = name;
    const note = document.createElement("span");
    note.className = "lpad__note";
    note.textContent = why && why !== "trial" ? STEP_WHY[why] ?? ""
      : !woven && n.kind !== "trial" ? (cost ? `new · ${cost}✦` : "new")
      : press || ride;
    b.append(arrow, label, note);
    b.setAttribute("aria-label", `${PAD_DIR[i]}: ${name}${note.textContent ? `, ${note.textContent}` : ""}`);
    pad.append(b);
  });
  // A stitch: through to the other layer, under the pad.
  for (const t of L.at[st.at]) {
    if (t.kind !== "stitch") continue;
    const to = t.a === st.at ? t.b : t.a;
    const layer = layerOf(to);
    const why = stepBlocker(L, st, to, c);
    const words = `${THROUGH[layer]}, stitch to ${LAYER_NAME[layer]}`;
    const note = why ? STEP_WHY[why] ?? "" : isWoven(L, st, to) ? "no Beat" : "new · no Beat";
    const b = button(`${words} · ${note}`, () => doStep(to), { primary: !why && !isWoven(L, st, to), disabled: Boolean(why) });
    b.classList.add("lpad__through");
    b.dataset.step = to;
    pad.append(b);
  }
  return pad;
}

// The moves the pad shows from where you stand: one per way out. Along a
// float with Grip, the nearest stop (riding on further is a button in the
// sheet); an eddy you can't stop at is shown, closed.
function padMoves() {
  const out = [];
  const firsts = new Set();
  for (const e of exitsOf(L, st, st.at)) {
    if (e.t.kind === "float") {
      if (firsts.has(e.t.pair)) continue;
      const first = exitsOf(L, st, st.at).filter((x) => x.t === e.t).sort((a, b) => a.threads.length - b.threads.length)[0];
      firsts.add(e.t.pair);
      out.push(first);
    } else out.push(e);
  }
  for (const t of L.at[st.at]) {
    const to = t.a === st.at ? t.b : t.a;
    if (t.kind !== "float" && L.nodes[to].kind === "eddy" && !out.some((e) => e.to === to)) out.push({ to, t, threads: [t] });
  }
  return out;
}

// Floats you can ride on past the nearest stop (with Grip): { to, via }.
function rideOns() {
  const nearest = new Set(padMoves().map((e) => e.to));
  return exitsOf(L, st, st.at).filter((e) => e.t.kind === "float" && !nearest.has(e.to) && isSeen(L, st, e.to));
}

// Standing in the Pattern: the step pad, your line, and what you can do
// with it here.
function patternHere(parts, row, after, c) {
  parts.push(stepPad(c));
  const notes = [];
  const len = lineLength(st);
  const cap = spoolLength(L, st);
  const start = st.line?.[0];
  if (st.cut) notes.push(para(`Your line is cut: it runs ${len} back but reaches no Anchor. Reach an Anchor to start a new one.`, "lsheet__edge"));
  else if (len) notes.push(para(`Your line: ${len} of ${cap} lengths out from ${nodeName(L.nodes[start])}.`, "lsheet__edge"));
  else if (isAnchor(L.nodes[st.at])) notes.push(para(`You stand on an Anchor: a new line starts here. Your Spool holds ${cap} lengths.`, "lsheet__edge"));
  if (!reelBlocker(L, st)) row.append(button(`Reel in to ${nodeName(L.nodes[start])} · no Beats`, doReel, { primary: false }));
  if (!tieBlocker(L, st)) row.append(button(`Tie off · lay a line to ${nodeName(L.nodes[start])}`, doTie));
  for (const w of laidAt(L, st, st.at)) {
    const other = nodeName(L.nodes[w.to]);
    row.append(button(`Run the laid line to ${other} · 1 Beat`, () => doWalk(w.to), { primary: false, disabled: !walkable(L, st).has(w.to) }));
    row.append(button(`Cut the laid line to ${other}`, () => doCutLaid(w.pair), { primary: false }));
  }
  for (const e of rideOns()) {
    const why = stepBlocker(L, st, e.to, c);
    const name = nodeName(L.nodes[e.to]);
    row.append(button(`Ride on to ${name} · ${perks(L, st).floats ? "free" : "1 Beat"}`, () => doStep(e.to), { primary: false, disabled: Boolean(why) }));
  }
  // The Heddle-hook: work a treadle next to you.
  for (const t of L.at[st.at]) {
    const to = t.a === st.at ? t.b : t.a;
    if (L.nodes[to].kind !== "treadle" || !perks(L, st).hook || !isWoven(L, st, to)) continue;
    const why = hookBlocker(L, st, to);
    if (why === "raised") continue;
    row.append(button(`Work ${nodeName(L.nodes[to])} from here · 1 Beat`, () => doHook(to), { primary: false, disabled: Boolean(why) }));
  }
  const region = L.nodes[st.at].region;
  if (L.sets[region]) {
    const stale = Object.keys(st.memo || {}).length;
    notes.push(para(`${REGION_NAME[region]}: ${setWords(raisedSet(L, st, region))} is raised.${stale ? ` ${stale === 1 ? "One thread" : `${stale} threads`} may have changed since you saw ${stale === 1 ? "it" : "them"} (faded on the map).` : ""}`, "lsheet__edge"));
  }
  if (recallBlocker(L, st)) notes.push(para("There's no Recall in the Pattern: walk back to its Gate, reel in, or run a laid line.", "lsheet__edge"));
  after.unshift(...notes);
}

// "Walk here" (and "Walk by the Snag" where that's quicker) to woven node
// `id`. False if there's no way there now.
function walkButtons(id, n, parts, row, c, primary) {
  const free = walkable(L, st).has(id);
  const paid = snagRoute(id);
  if (!free && !paid) return false;
  const r = free ? walkRoute(L, st, id) : null;
  const route = r && { path: [st.at, ...r.path], beats: r.beats };
  const beats = route && route.beats ? ` · ${beatsWord(route.beats)}` : "";
  if (route) row.append(button(`Walk here${beats}`, () => doWalk(id), { primary }));
  if (paid) row.append(button(`Walk ${snagWords(paid)}`, () => doWalk(id, true), { primary: primary && !route, disabled: paid.toll > thread(L, st, c) }));
  if (route && route.beats) parts.push(para(`Route: ${routeWords(route)}.`, "lsheet__edge"));
  return true;
}

// ---------- Render ----------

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

function render() {
  const c = ctx();
  const paths = walkable(L, st);
  const out = tideOut(st.beat);
  const f = fray(L, st);
  const route = routeTo(ui.selected);
  const seen = seenSet(L, st);
  const dark = (id) => L.nodes[id].era === 3 && !seen.has(id);
  const onRoute = new Set();
  if (route) {
    for (let i = 1; i < route.path.length; i++) {
      const e = exitTo(L, st, route.path[i - 1], route.path[i]);
      for (const t of e ? e.threads : [{ pair: pairKey(route.path[i - 1], route.path[i]) }]) onRoute.add(t.pair);
    }
  }
  let wovenCount = 0;
  for (const [id, { g, label, sub, cloth }] of ui.nodeEls) {
    const n = L.nodes[id];
    const woven = isWoven(L, st, id);
    if (woven) wovenCount++;
    g.classList.toggle("is-dark", dark(id));
    cloth?.classList.toggle("is-on", woven);
    const front = !woven && onFrontier(L, st, id);
    const veil = Boolean(n.hidden) && veiled(id);
    g.classList.toggle("is-veiled", veil);
    const ready = veil ? false : n.kind === "trial" ? !trialBlocker(L, st, id, c) && !woven : front && !weaveBlocker(L, st, id, c);
    g.classList.toggle("is-woven", woven);
    g.classList.toggle("is-front", front);
    g.classList.toggle("is-ready", ready);
    g.classList.toggle("is-here", id === st.at);
    g.classList.toggle("is-walk", woven && id !== st.at && paths.has(id));
    g.classList.toggle("is-selected", id === ui.selected && id !== st.at);
    label.textContent = n.kind === "passage" || veil ? ""
      : n.kind in KIND_NAME && !["trial", "hub", "gate", "charm", "root", "pattern"].includes(n.kind) ? KIND_NAME[n.kind].replace(" stone", "") : nodeName(n);
    if (veil) sub.textContent = "";
    else if (n.kind === "trial") {
      const s = trialStars(st.trials[id]);
      sub.textContent = st.trials[id]?.done ? "★".repeat(s) + "☆".repeat(3 - s) : n.era === 2 && f && !n.ordeal ? `+${f} might` : "";
    } else {
      sub.textContent = n.kind === "pattern" ? "era III" : !woven && front && n.kind !== "passage" ? (nodeCost(L, st, n) ? `${nodeCost(L, st, n)}✦` : "free") : "";
    }
  }
  const motifs = new Set(motifsWoven(L, st));
  for (const [id, { g }] of ui.nodeEls) if (L.nodes[id].motif) g.classList.toggle("is-motif", motifs.has(L.nodes[id].motif));
  // The cloth on the loom grows with all you've woven.
  ui.frameSet(wovenCount / (patternOpen(L, st) ? ui.nodeEls.size : ui.nodeEls.size - PATTERN_IDS.length));
  for (const { t, line, arrow, knot, mark, deep, cloth, yarn: cord } of ui.threadEls) {
    const hidden = deep && (dark(t.a) || dark(t.b));
    for (const x of [line, arrow, knot, mark]) x?.classList.toggle("is-dark", hidden);
    // A treadle set's thread shows as your map has it: faded where it may
    // have changed since you saw it.
    const open = t.kind === "set" ? believedOpen(L, st, t) : threadOpen(L, st, t);
    if (t.kind === "set") {
      line.classList.toggle("is-stale", isStale(st, t));
      line.classList.toggle("is-held", isHeld(st, t));
    }
    const lit = open && isWoven(L, st, t.a) && isWoven(L, st, t.b);
    line.classList.toggle("is-open", open);
    line.classList.toggle("is-lit", lit);
    cloth?.classList.toggle("is-on", lit);
    cord.setWoven(lit && !hidden);
    line.classList.toggle("is-next", t.kind === "spoke" && !open && threadOpen(L, st, t, 1));
    const usable = open && (canCross(L, st, t, t.a) || canCross(L, st, t, t.b));
    line.classList.toggle("is-near", usable && (t.a === st.at || t.b === st.at));
    line.classList.toggle("is-route", onRoute.has(t.pair));
    if (arrow) arrow.classList.toggle("is-in", !out);
    if (knot) knot.classList.toggle("is-untied", open);
    if (t.kind === "frayed") {
      const left = crossingsLeft(st, t);
      line.classList.toggle("is-snapped", !left);
      mark.querySelectorAll(".lt-pip").forEach((pip, k) => pip.classList.toggle("is-spent", k >= left));
    }
  }
  // A hidden Drifter (the Moth) shows only while it is in view.
  const view = L.drifters.some((d) => d.hidden) && deepNow() ? inView(L, st) : new Set();
  for (const { d, g, next } of ui.drifterEls) {
    const active = drifterActive(st, d) && gateWoven(L, st);
    g.classList.toggle("is-gone", !active);
    next.classList.toggle("is-gone", !active);
    const at = L.nodes[drifterAt(d, st.beat)];
    const to = L.nodes[drifterAt(d, st.beat + 1)];
    g.classList.toggle("is-dark", dark(at.id) || (Boolean(d.hidden) && !view.has(at.id)));
    next.classList.toggle("is-dark", dark(to.id) || (Boolean(d.hidden) && !view.has(at.id)));
    const p = pos(at);
    const q = pos(to);
    g.setAttribute("transform", `translate(${p.x + radius(at) * 0.9} ${p.y - radius(at) * 0.9})`);
    next.setAttribute("cx", q.x);
    next.setAttribute("cy", q.y);
    g.classList.toggle("is-near", active && !skirmishBlocker(L, st, d.id));
    g.classList.toggle("is-selected", ui.selected === `drifter:${d.id}`);
  }
  // Your line, and the laid lines.
  const pts = (ids) => ids.map((x) => pos(L.nodes[x])).map((q) => `${q.x},${q.y}`).join(" ");
  ui.lineEl.setAttribute("points", (st.line?.length || 0) > 1 ? pts(st.line) : "");
  ui.lineEl.classList.toggle("is-cut", Boolean(st.cut));
  ui.laidG.replaceChildren(...Object.values(st.laid || {}).map((path) => make("polyline", { points: pts(path), class: "lm-laid__line" })));
  const sealsHave = seals(L, st).length;
  const charms = ownedCharms(L, st);
  const roots = [...ownedRoots(L, st)];
  const stars = TRIALS.reduce((sum, t) => sum + trialStars(st.trials[t.id]), 0);
  const weft = gateWoven(L, st);
  const tide = `tide ${out ? "out" : "in"}, turns in ${tideIn(st.beat)}`;
  const rises = frayRisesIn(L, st);
  // The Fray's level is on its chip; the sub line says when it next rises.
  const deepHere = deepNow();
  const run = crossingNow(st);
  el.sub.textContent = run
    ? `Crossing · ${beatsWord(run.beats)}${run.par === null ? "" : ` · par ${run.par}`} · tide ${out ? "out" : "in"}`
    : deepHere
    ? `Beat ${st.beat} · tide ${out ? "out" : "in"} · ${seen.size} seen · ${rises ? `Fray rises in ${rises}` : f >= FRAY_MAX ? "Fray at most" : "Fray held"}`
    : weft
    ? `Beat ${st.beat} · tide turns in ${tideIn(st.beat)} · ${rises ? `Fray rises in ${rises}` : f >= FRAY_MAX ? "Fray at most" : "Fray held"}`
    : `Beat ${st.beat} · ${tide}`;
  const items = [statItem("thread", `${thread(L, st, c)}✦`, `${thread(L, st, c)} Thread to spend, of ${threadEarned(L, st, c)} earned`)];
  // In a region with treadles, its raised set takes the Key chip's place.
  const region = L.nodes[st.at].region;
  const set = deepHere && L.sets[region] ? raisedSet(L, st, region) : null;
  if (weft) {
    items.push(
      statItem("fray", `${f}`, `Fray ${f} of ${FRAY_MAX}${rises ? `, rises in ${rises} Beats` : ""}`, f >= 3 ? " is-low" : ""),
      set
        ? statItem("treadle", `${set}`, `Treadle ${setWords(set)} raised in ${REGION_NAME[region]}`, ` lstat--set${set}`)
        : statItem("key", `${keys(L, st)}`, `${keys(L, st)} Keys`),
    );
  }
  // In the Weft the seal chip counts the reaches' seals (era I's are done
  // by then), and the stars chip gives way to the Fray and Keys.
  const reach = seals(L, st, 2).length;
  // In the Pattern the Spool chip takes the seal chip's place.
  const cap = spoolLength(L, st);
  const len = lineLength(st);
  items.push(
    deepHere
      ? statItem("spool", `${len}/${cap}`, `Line: ${len} of ${cap} lengths paid out${st.cut ? ", cut" : ""}`, len >= cap ? " is-low" : "")
      : weft
      ? statItem("seal", `${reach}/${REACHES.length}`, `${reach} of ${REACHES.length} reach seals, and ${sealsHave} of ${LANES.length} Warden seals`)
      : statItem("seal", `${sealsHave}/${LANES.length}`, `${sealsHave} of ${LANES.length} Warden seals`),
  );
  if (!weft) items.push(statItem("star", `${stars}`, `${stars} of ${TRIALS.length * 3} trial stars`));
  items.push(
    statItem("charm", `${charms.length}`, charms.length ? `Charms: ${charms.map((ch) => CHARM_INFO[ch].name).join(", ")}` : "No charms yet"),
    statItem("root", `${roots.length}`, roots.length ? `Roots: ${roots.map((r) => ROOT_INFO[r].name).join(", ")}` : "No roots yet"),
  );
  el.stats.replaceChildren(...items);
  el.stats.classList.toggle("is-weft", weft);
  el.root.classList.toggle("is-deep", deepHere);
  $("#loom-recall").disabled = st.at === "hub" || Boolean(recallBlocker(L, st));
  $("#loom-layer").hidden = !layersFound();
  renderSheet();
}

function showHint(text) {
  clearTimeout(showHint.timer);
  el.hint.textContent = text || "";
  el.hint.hidden = !text;
  if (text) showHint.timer = setTimeout(() => (el.hint.hidden = true), 8000);
}

// ---------- Open and close ----------

function open() {
  st = loadLoom();
  ui = { selected: st.at, mapped: false };
  $("#loom-map").setAttribute("aria-pressed", "false");
  el.root.hidden = false;
  document.body.classList.add("in-game");
  buildBoard();
  render();
  if (st.beat === 0) {
    showHint(`Tap a glowing node, then Weave. Weaving, trials and holding each take a Beat; the tide turns every ${TIDE}.`);
  } else if (gateWoven(L, st) && !st.doctrine) {
    showHint("The Gate of the Weft is open. Stand on it to choose a Doctrine.");
  }
}

function close() {
  showHint("");
  el.root.hidden = true;
  ui = null;
  st = null;
}

function onRoute() {
  const hash = location.hash;
  if (hash === "#/loom") {
    if (!isLoomOpen(loadLattice())) {
      location.replace("#/lattice");
      return;
    }
    open();
    return;
  }
  const wasOpen = !el.root.hidden;
  if (wasOpen) close();
  if (hash.startsWith("#/loom/")) return; // a trial: the board takes over
  if (wasOpen) document.body.classList.remove("in-game");
  renderEntry();
}

if (el.root) {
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
      if (!ui) return;
      e.preventDefault();
      const rect = el.board.getBoundingClientRect();
      zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, (e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height);
    },
    { passive: false },
  );
  el.root.addEventListener("selectstart", (e) => e.preventDefault());
  $("#loom-back").addEventListener("click", () => location.replace("#/lattice"));
  $("#loom-recall").addEventListener("click", doRecall);
  $("#loom-map").addEventListener("click", () => ui && showMap(!ui.mapped));
  $("#loom-layer").addEventListener("click", () => {
    if (!ui) return;
    showLayer(ui.layer === "face" ? "reverse" : "face");
    if (ui.mapped) showMap(true);
  });
  const refit = () => {
    if (!ui || el.root.hidden) return;
    const r = el.stage.getBoundingClientRect();
    if (`${Math.round(r.width)}x${Math.round(r.height)}` === lastSize) return;
    fitView();
    if (ui.mapped) showMap(true);
  };
  window.addEventListener("resize", refit);
  if (typeof ResizeObserver === "function") new ResizeObserver(refit).observe(el.stage);
  window.addEventListener("hashchange", onRoute);
  window.addEventListener("pocket:progress", () => {
    if (ui) open();
    renderEntry();
  });
  onRoute();
}
