// The Loom screen (#/loom): the era I map as an SVG you can pan and zoom, the
// Needle, a sheet for the node you tap, and the entry card on the Lattice
// page. The rules live in loom.js; this file only draws them and calls them.
import { CHAPTERS } from "./levels.js";
import { TRIALS } from "./trials.js";
import { parseLevel, CHARMS } from "./sim.js";
import { loadLattice } from "./save.js";
import { LANES, CHARM_INFO, ROOT_INFO, TIDE, CACHE_THREAD } from "./loom-map.js";
import {
  isWoven, ownedCharms, ownedRoots, seals, thread, threadEarned, nodeCost, trialStars,
  tideOut, tideIn, shuttleArms, threadOpen, canCross, walkable, onFrontier, weaveBlocker, weave,
  trialBlocker, missingChapters, walk, holdBlocker, holdCost, hold, waystones, travel, recall,
} from "./loom.js";
import { LOOM_MAP as L, loadLoom, saveLoom, loomContext, isLoomOpen, LOOM_OPENS_AFTER } from "./loom-save.js";
import { loadProgress } from "../game/save.js";
import { unlockAudio, play, buzz } from "../game/audio.js";

const SVG = "http://www.w3.org/2000/svg";
const UNIT = 84; // pixels per map unit
const R = { hub: 30, trial: 27, gate: 30 };
const NODE_R = 21;
const radius = (n) => R[n.kind] ?? NODE_R;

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
const LANE = Object.fromEntries(LANES.map((l) => [l.key, l]));
const CHAPTER_NAME = Object.fromEntries(CHAPTERS.map((c) => [c.id, c.name]));

const ICONS = {
  hub: "M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12zm0 3a3 3 0 1 1 0 6 3 3 0 0 1 0-6z",
  trial: "M5 3h14v2h-2v5.5a5 5 0 0 1-3.5 4.8V19H17v2H7v-2h3.5v-3.7A5 5 0 0 1 7 10.5V5H5z",
  warden: "M2.5 18.5 4.5 6.5l4.7 5L12 4l2.8 7.5 4.7-5 2 12zM4 20h16v2H4z",
  lore: "M4 3h7a3 3 0 0 1 1 .2A3 3 0 0 1 13 3h7v16h-7a1 1 0 0 0-1 1 1 1 0 0 0-1-1H4zm2 2v12h5V6a1 1 0 0 0-1-1zm12 0h-4a1 1 0 0 0-1 1v11h5z",
  cache: "M12 2 20 10 12 22 4 10z",
  charm: "M12 2a5 5 0 0 1 3.6 8.5L21 20h-3.2L12 13.4 6.2 20H3l5.4-9.5A5 5 0 0 1 12 2zm0 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4z",
  root: "M11 2h2v7.2l3.6-3.6 1.4 1.4L13 12v2.6l4.3-2.5 1 1.7L13 16.9V22h-2v-5.1l-5.3-3.1 1-1.7 4.3 2.5V12L6 7l1.4-1.4L11 9.2z",
  waystone: "M9 2h6l2 18h3v2H4v-2h3zm1.8 2-1.6 16h5.6l-1.6-16z",
  shuttle: "M10.3 1.5h3.4l.6 3a8 8 0 0 1 2.2 1.3l2.9-1 1.7 3-2.3 2a8 8 0 0 1 0 2.5l2.3 2-1.7 3-2.9-1a8 8 0 0 1-2.2 1.3l-.6 3h-3.4l-.6-3a8 8 0 0 1-2.2-1.3l-2.9 1-1.7-3 2.3-2a8 8 0 0 1 0-2.5l-2.3-2 1.7-3 2.9 1a8 8 0 0 1 2.2-1.3zM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z",
  gate: "M4 22V10a8 8 0 0 1 16 0v12h-3V10a5 5 0 0 0-10 0v12z",
  thread: "M4 18c4-10 12-2 16-12l1.8.8C17.5 18 9.6 9.6 5.8 18.8z",
  seal: "M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 4-1.9 4.1-4.4.5 3.3 3-1 4.4L12 15.8l4 2.2-1-4.4 3.3-3-4.4-.5z",
  beat: "M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm-1 4v7l5.5 3.3 1-1.7-4.5-2.7V6z",
  star: "M12 2l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17l-6.1 3.4 1.5-6.8L2.2 9l6.9-.7z",
};
const KIND_NAME = {
  hub: "The Hub", lore: "Lore stone", cache: "Cache", charm: "Charm", root: "Root",
  waystone: "Waystone", shuttle: "Shuttle", gate: "Gate", trial: "Trial",
};

let st = null; // the Loom state while the screen is open
let ui = null; // { view, size, nodeEls, threadEls, needle, selected, charm }
let lastSize = "";
let pickedCharm = null; // the charm to bring, kept while you move around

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
const chapterList = (ids) => ids.map((c) => `chapter ${c} · ${CHAPTER_NAME[c]}`).join(" and ");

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
    const done = TRIALS.filter((t) => s.trials[t.id]?.done).length;
    p.textContent = `Weave a path out from the hub. Trials open new threads, charms and roots last, and every Beat turns the tides and shuttles. Trials ${done} / ${TRIALS.length} · seals ${seals(L, s).length} / ${LANES.length}.`;
    const a = document.createElement("a");
    a.className = "button";
    a.href = "#/loom";
    a.id = "loom-open";
    a.textContent = done || Object.keys(s.woven).length ? "Return to the Loom" : "Open the Loom";
    card.append(a);
  } else {
    p.textContent = `A map of trials, charms and lasting upgrades, woven out from a hub. Win chapter ${LOOM_OPENS_AFTER} · ${CHAPTER_NAME[LOOM_OPENS_AFTER]} to open it.`;
    card.classList.add("is-locked");
  }
  el.entry.replaceChildren(card);
}

// ---------- Board ----------

function boardSize() {
  const xs = Object.values(L.nodes).map((n) => n.at[0]);
  const ys = Object.values(L.nodes).map((n) => n.at[1]);
  const pad = 1.4;
  const x0 = Math.min(...xs) - pad;
  const y0 = Math.min(...ys) - pad;
  return { x0, y0, w: (Math.max(...xs) + pad - x0) * UNIT, h: (Math.max(...ys) + pad - y0) * UNIT };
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
  // Faint rings, and each lane's name out past its Warden.
  const back = make("g", { class: "lm-back" }, svg);
  for (const r of [2, 3.6, 4.75, 6.9]) make("circle", { cx: hub.x, cy: hub.y, r: r * UNIT, class: "lm-ring" }, back);
  for (const l of LANES) {
    const a = (l.angle * Math.PI) / 180;
    const t = make("text", { x: hub.x + Math.cos(a) * 8.1 * UNIT, y: hub.y + Math.sin(a) * 8.1 * UNIT + 5, class: `lm-lane lm-lane--${l.key}`, "text-anchor": "middle" }, back);
    t.textContent = l.name.toUpperCase();
  }
  const threadsG = make("g", { class: "lm-threads" }, svg);
  ui.threadEls = L.threads.map((t) => {
    const pa = pos(L.nodes[t.a]);
    const pb = pos(L.nodes[t.b]);
    const line = make("line", { x1: pa.x, y1: pa.y, x2: pb.x, y2: pb.y, class: `lt lt--${t.kind}` }, threadsG);
    let arrow = null;
    if (t.kind === "tide") {
      const angle = (Math.atan2(pb.y - pa.y, pb.x - pa.x) * 180) / Math.PI;
      arrow = make("g", { class: "lt-arrow" }, threadsG);
      for (const k of [0.42, 0.58]) {
        const x = pa.x + (pb.x - pa.x) * k;
        const y = pa.y + (pb.y - pa.y) * k;
        make("path", { d: "M-5 -7 L4 0 L-5 7", transform: `translate(${x} ${y}) rotate(${angle})` }, arrow);
      }
    }
    return { t, line, arrow };
  });
  const nodesG = make("g", { class: "lm-nodes" }, svg);
  ui.nodeEls = new Map();
  for (const n of Object.values(L.nodes)) {
    const p = pos(n);
    const r = radius(n);
    const lane = n.lane ?? (n.kind === "trial" ? "cross" : "none");
    const g = make("g", { class: `lm lm--${n.kind} lm--${lane}`, transform: `translate(${p.x} ${p.y})`, "data-id": n.id }, nodesG);
    make("circle", { r: r + 18, class: "lm__hit" }, g);
    make("circle", { r: r + 6, class: "lm__halo" }, g);
    make("circle", { r, class: "lm__ring" }, g);
    const icon = n.kind === "trial" && n.seal ? "warden" : n.kind;
    make("path", { d: ICONS[icon], class: "lm__icon", transform: `translate(${-r * 0.5} ${-r * 0.5}) scale(${r / 24})`, "fill-rule": "evenodd" }, g);
    const label = make("text", { y: r + 17, class: "lm__label", "text-anchor": "middle" }, g);
    const sub = make("text", { y: r + 33, class: "lm__sub", "text-anchor": "middle" }, g);
    ui.nodeEls.set(n.id, { g, label, sub });
  }
  const needle = make("g", { class: "needle" }, svg);
  make("circle", { r: 13, class: "needle__glow" }, needle);
  make("path", { d: "M0 -12 L5 4 L0 1 L-5 4 Z", class: "needle__core" }, needle);
  ui.needle = needle;
  ui.fx = make("g", { class: "lb-fx" }, svg);
  placeNeedle(st.at);
  fitView();
}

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
    const hit = gesture.target?.closest?.("[data-id]");
    if (hit) select(hit.dataset.id);
  }
  if (pointers.size === 0) gesture = null;
}

// ---------- Acting ----------

function commit(next, { moved = null, text = null } = {}) {
  st = saveLoom(next);
  if (moved) {
    placeNeedle(st.at);
    if (text) floatText(st.at, text);
  }
  ui.selected = st.at;
  render();
}

function doWeave(id) {
  const n = L.nodes[id];
  let next;
  try {
    next = weave(L, st, id, ctx());
  } catch {
    feedback(["denied"]);
    return;
  }
  const gain = n.kind === "cache" ? `+${CACHE_THREAD}✦` : "Woven";
  feedback([n.kind === "cache" ? "gem" : "place"]);
  commit(next, { moved: true, text: gain });
}

function doWalk(id) {
  commit(walk(L, st, id), { moved: true });
  feedback(["land"]);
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
  if (!ui || st.at === "hub") return;
  commit(recall(st), { moved: true });
  centreOn("hub");
  feedback(["land"]);
}

function enterTrial(id) {
  const charm = pickedCharm && ownedCharms(L, st).includes(pickedCharm) ? pickedCharm : null;
  location.replace(`#/loom/${id}${charm ? `/${charm}` : ""}`);
}

function select(id) {
  ui.selected = id;
  render();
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
    case "lore": return isWoven(L, st, n.id) ? n.text : "A story stone, and the way into this lane's heart.";
    case "cache": return `Free to weave, and worth ${CACHE_THREAD}✦ Thread.`;
    case "charm": {
      const info = CHARM_INFO[n.charm];
      return `${info.text} Bring one charm into a trial; trials have a lower par for some charms.`;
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
    case "gate": {
      const have = seals(L, st).length;
      return isWoven(L, st, n.id)
        ? "The Gate of the Weft is open. Era II lies beyond, in a later update."
        : `The way to era II. Needs ${n.seals} Warden seals; you have ${have}.`;
    }
    default: return "";
  }
}

// Why a node can't be woven, in words.
const WEAVE_WHY = {
  far: "Weave a node next to it first.",
  seals: "Needs more Warden seals.",
  closed: "No open thread reaches it right now. A tide or shuttle turns with each Beat: hold at a waystone, or weave elsewhere first.",
  thread: "Not enough Thread. Win trial stars, weave caches, or earn stars in the tutorial stages (12 stars give 1✦).",
};

function trialSheet(n, parts, row, after, c) {
  const def = TRIAL_DEFS.get(n.id);
  const level = TRIAL_LEVELS.get(n.id);
  const rec = st.trials[n.id];
  const lane = n.lane ? LANE[n.lane] : null;
  const where = lane ? `${lane.name} · ${n.seal ? "Warden trial" : "trial"}` : `Crossroads of ${LANE[n.exits[0]].name} and ${LANE[n.exits[1]].name}`;
  const pars = Object.entries(def.pars || {}).map(([ch, p]) => `${CHARM_INFO[ch].name} ${p}`);
  const best = rec?.best < 9999 ? ` · best ${rec.best}` : "";
  const stars = rec?.done ? ` · ${"★".repeat(trialStars(rec))}${"☆".repeat(3 - trialStars(rec))}${best}` : "";
  parts.push(para(`Par ${def.par}${pars.length ? ` (${pars.join(", ")})` : ""}${stars}`, "lsheet__fight"));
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
    after.push(para(`Beat it for the ${LANE[n.seal].name} seal.${rec?.done ? " ✓" : ""}`, "lsheet__edge"));
  }
  const why = trialBlocker(L, st, n.id, c);
  if (why === "chapters") {
    row.append(button(`Win ${chapterList(missingChapters(L, n.id, c))} first`, () => {}, { disabled: true }));
    return;
  }
  if (why === "far") {
    row.append(button("Weave a path to it first", () => {}, { disabled: true }));
    return;
  }
  if (why === "closed") {
    parts.push(para(WEAVE_WHY.closed, "lsheet__edge"));
    row.append(button("No open thread now", () => {}, { disabled: true }));
    return;
  }
  // Pick a charm to bring (one slot in era I).
  const owned = ownedCharms(L, st);
  if (owned.length) {
    const chips = document.createElement("div");
    chips.className = "loom-charms";
    chips.setAttribute("role", "radiogroup");
    chips.setAttribute("aria-label", "Charm to bring");
    for (const ch of [null, ...CHARMS.filter((x) => owned.includes(x))]) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "chip";
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", String(pickedCharm === ch));
      const p = ch && def.pars?.[ch] ? ` · par ${def.pars[ch]}` : "";
      b.textContent = ch ? `${CHARM_INFO[ch].name}${p}` : "No charm";
      b.dataset.charm = ch ?? "";
      b.addEventListener("click", () => {
        pickedCharm = ch;
        render();
      });
      chips.append(b);
    }
    parts.push(chips);
  }
  row.append(button(rec?.done ? "Play again" : "Enter trial", () => enterTrial(n.id)));
}

function renderSheet() {
  const c = ctx();
  const id = ui.selected ?? st.at;
  const n = L.nodes[id];
  const woven = isWoven(L, st, id);
  const head = document.createElement("div");
  head.className = "lsheet__head";
  const icon = make("svg", { viewBox: "0 0 24 24", class: `lsheet__icon lm--${n.lane ?? "none"}`, "aria-hidden": "true" });
  make("path", { d: ICONS[n.kind === "trial" && n.seal ? "warden" : n.kind], "fill-rule": "evenodd" }, icon);
  const title = document.createElement("h3");
  title.className = "lsheet__title";
  const what = n.kind === "trial" || n.kind === "hub" || n.kind === "gate" ? nodeName(n) : `${KIND_NAME[n.kind]} · ${nodeName(n)}`;
  title.textContent = id === st.at ? `${what} · you are here` : what;
  head.append(icon, title);
  const parts = [head];
  const after = [];
  const row = document.createElement("div");
  row.className = "lsheet__actions";

  if (n.kind === "trial") {
    trialSheet(n, parts, row, after, c);
  } else {
    parts.push(para(describe(n)));
    if (!woven) {
      const why = weaveBlocker(L, st, id, c);
      const cost = nodeCost(L, st, n);
      if (why && WEAVE_WHY[why]) parts.push(para(WEAVE_WHY[why], "lsheet__edge"));
      row.append(button(cost ? `Weave · ${cost}✦` : "Weave · free", () => doWeave(id), { disabled: Boolean(why) }));
    } else if (id === st.at) {
      const hb = holdBlocker(L, st, c);
      if (hb !== "place") {
        const hc = holdCost(L, st);
        row.append(button(`Hold · let a Beat pass${hc ? ` (${hc}✦)` : ""}`, doHold, { disabled: Boolean(hb), primary: false }));
      }
      if (n.kind === "waystone") {
        for (const w of waystones(L, st)) {
          if (w !== id) row.append(button(`Travel to ${nodeName(L.nodes[w]).replace(" waystone", "")}`, () => doTravel(w), { primary: false }));
        }
      }
    } else if (walkable(L, st).has(id)) {
      row.append(button("Walk here", () => doWalk(id)));
    } else {
      parts.push(para("No open thread from where you stand. Tides and shuttles turn with each Beat, and Recall takes you to the hub.", "lsheet__edge"));
    }
  }
  el.sheet.replaceChildren(...parts, row, ...after);
}

// ---------- Render ----------

function statItem(kind, value, label) {
  const li = document.createElement("li");
  li.className = `lstat lstat--${kind}`;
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
  for (const [id, { g, label, sub }] of ui.nodeEls) {
    const n = L.nodes[id];
    const woven = isWoven(L, st, id);
    const front = !woven && onFrontier(L, st, id);
    const ready = n.kind === "trial" ? !trialBlocker(L, st, id, c) && !woven : front && !weaveBlocker(L, st, id, c);
    g.classList.toggle("is-woven", woven);
    g.classList.toggle("is-front", front);
    g.classList.toggle("is-ready", ready);
    g.classList.toggle("is-here", id === st.at);
    g.classList.toggle("is-walk", woven && id !== st.at && paths.has(id));
    g.classList.toggle("is-selected", id === ui.selected && id !== st.at);
    label.textContent = n.kind in KIND_NAME && !["trial", "hub", "gate", "charm", "root"].includes(n.kind) ? KIND_NAME[n.kind].replace(" stone", "") : nodeName(n);
    if (n.kind === "trial") {
      const s = trialStars(st.trials[id]);
      sub.textContent = st.trials[id]?.done ? "★".repeat(s) + "☆".repeat(3 - s) : "";
    } else {
      sub.textContent = !woven && front ? (nodeCost(L, st, n) ? `${nodeCost(L, st, n)}✦` : "free") : "";
    }
  }
  for (const { t, line, arrow } of ui.threadEls) {
    const open = threadOpen(L, st, t);
    const lit = open && isWoven(L, st, t.a) && isWoven(L, st, t.b);
    line.classList.toggle("is-open", open);
    line.classList.toggle("is-lit", lit);
    line.classList.toggle("is-next", t.kind === "spoke" && !open && threadOpen(L, st, t, 1));
    const usable = open && (canCross(L, st, t, t.a) || canCross(L, st, t, t.b));
    line.classList.toggle("is-near", usable && (t.a === st.at || t.b === st.at));
    if (arrow) arrow.classList.toggle("is-in", !out);
  }
  const sealsHave = seals(L, st).length;
  const charms = ownedCharms(L, st);
  const roots = [...ownedRoots(L, st)];
  const stars = TRIALS.reduce((sum, t) => sum + trialStars(st.trials[t.id]), 0);
  el.sub.textContent = `Beat ${st.beat} · tide ${out ? "out" : "in"}, turns in ${tideIn(st.beat)}`;
  el.stats.replaceChildren(
    statItem("thread", `${thread(L, st, c)}✦`, `${thread(L, st, c)} Thread to spend, of ${threadEarned(L, st, c)} earned`),
    statItem("seal", `${sealsHave}/${LANES.length}`, `${sealsHave} of ${LANES.length} Warden seals`),
    statItem("star", `${stars}/${TRIALS.length * 3}`, `${stars} of ${TRIALS.length * 3} trial stars`),
    statItem("charm", `${charms.length}`, charms.length ? `Charms: ${charms.map((ch) => CHARM_INFO[ch].name).join(", ")}` : "No charms yet"),
    statItem("root", `${roots.length}`, roots.length ? `Roots: ${roots.map((r) => ROOT_INFO[r].name).join(", ")}` : "No roots yet"),
  );
  $("#loom-recall").disabled = st.at === "hub";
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
  ui = { selected: st.at };
  el.root.hidden = false;
  document.body.classList.add("in-game");
  buildBoard();
  render();
  if (st.beat === 0) {
    showHint(`Tap a glowing node, then Weave. Weaving, trials and holding each take a Beat; the tide turns every ${TIDE}.`);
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
  const refit = () => {
    if (!ui || el.root.hidden) return;
    const r = el.stage.getBoundingClientRect();
    if (`${Math.round(r.width)}x${Math.round(r.height)}` === lastSize) return;
    fitView();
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
