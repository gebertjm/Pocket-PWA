// Fold: the screen. The home view (#/fold) shows the run and the Journal;
// the board (#/fold/play) is where the network is built, previewed and run.
import {
  BEATS, PORTS, RES, RES_IDS, KINDS, BUILDABLE, SITE, EVENTS, TUTORIAL, START, UPGRADES, UPGRADE_IDS, TOPOLOGY,
  WONDERS, WONDER_IDS, BURST, NEST_CLEAR, MOMENT_MAX,
} from "./content.js";
import {
  newRun, turnDef, siteInfo, inventionOf, recipeOf, nodeName, portsUsed, slotsUsed, outsOf,
  buildCheck, build, installCheck, install, demolish, linkCheck, addLink, removeLink, reverseCheck, reverseLink,
  setFilter, sendFirst, execute, goalCounts, runTurn, foldPlan, fold, recipeText, goalText, INSTALL_COST,
  runLength, expand, overtime, overtimeCheck, overtimeCost, move, moveCheck, MOVE_COST, expandCheck, expandCost, upgradeCheck, upgradeLink, unlockTurn, NEIGHBOURS,
  isUnlocked, shieldedGoals, goalsMet, keptSoFar, setWait, renameInvention, cleanName, NAME_MAX, supplyOf, deepen, deepenCheck, deepenCost, DEEPEN_MAX, study, studyCheck, studyCost,
  budgeted, changesLeft, stallPay, bookProgress, bookOpen, maxStability, linkEditWhy, demolishCheck,
  resInPlay, pressureOf, pressureAfter, boardOf, boardSites, isNight, wearOf, wearLimit, wears, isSeized, worth,
  deckOf, foggy, isSeen, seenSites, miteWalks, chimes, rewinds, rewindCheck, rewind,
} from "./sim.js";
import { loadFold, saveFold, recordDiscovery, renameDiscovery, inventionKey, addRecord, dailyStreak, wondersFound, STYLES, STYLE_LOCKED, recordJob } from "./save.js";
import { JOB, ACTS, jobPlan, starsOf, movementStart, masterStar, masterworkOpen, storyDone, lookOf, progressOf, LEDGER, pagesFound } from "./campaign.js";
import { mountCampaign, campaignSummary, STARS_MAX, ledgerList } from "./campaign-ui.js";
import { generateRun, seedCode, parseSeed, SEED_LIMIT, dailySeed, dailyPlan, grandPart, KEEP_REWARD as KEEP_PAY } from "./gen.js";
import { GUIDE, EXAMPLES, SHAPES, runExample, runShape } from "./guide.js";
import { cue, wake, beatCues, changeCues, turnCues, setSoundSet, ambient } from "./sound.js";
import { mountWorks, heavyEase } from "./machine.js";
import { say, LOOKS, LOOK_IDS } from "./words.js";
import { ROUTES, ROUTE, whereOnRoute, routeSummary, routesAt, stepText } from "./coach.js";

const SVG = "http://www.w3.org/2000/svg";
const U = 96; // board units to pixels
const PAD_X = 60;
const PAD_Y = 46;
const ROW = 0.82; // rows sit closer than columns
const R = 26; // node radius
const STEP_MS = 620; // one beat of animation

const $ = (sel) => document.querySelector(sel);
const el = {
  root: $("#fold"),
  board: $("#fold-board"),
  stage: $("#fold-stage"),
  style: $("#fold-style"),
  name: $("#fold-name"),
  sub: $("#fold-sub"),
  undo: $("#fold-undo"),
  stats: $("#fold-stats"),
  beats: $("#fold-beats"),
  hint: $("#fold-hint"),
  sheet: $("#fold-sheet"),
  coach: $("#fold-coach"),
  result: $("#fold-result"),
  resultTitle: $("#fold-result-title"),
  resultList: $("#fold-result-list"),
  resultNext: $("#fold-result-next"),
  resultHome: $("#fold-result-home"),
  runCard: $("#fold-run-card"),
  journal: $("#fold-journal"),
  history: $("#fold-history"),
  guide: $("#fold-guide"),
  guideBody: $("#fold-guide-body"),
  guideToc: $("#fold-guide-toc"),
  guideCard: $("#fold-guide-card"),
  home: $('[data-view="fold"]'),
  look: $("#fold-look"),
  campaign: $("#fold-campaign"),
  campaignBody: $("#fold-campaign-body"),
  campaignCard: $("#fold-campaign-card"),
  scene: $("#fold-scene"),
  resultMore: $("#fold-result-more"),
};

const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

let data = loadFold();
let st = null; // the run on the board
// Which slot the board plays (1.20.0): "run", the roguelite's run, or
// "campaign", the job under way. Each is saved in its own place.
let slot = "run";
let campaign = null; // the campaign screen (campaign-ui.js), once mounted
let pagesNew = []; // Ledger pages the job just finished found (1.26.0)
const inCampaign = () => slot === "campaign";
let history = []; // undo, within a turn
let trace = null; // the preview: execute(st)
let ui = fresh();
let anim = 0;

function fresh() {
  return { sel: null, mode: null, foldSites: [], beat: BEATS, playing: false, deck: 0 };
}
// The beats this turn runs: three, or four when it chimes (1.24.0).
const lastBeat = () => trace?.beats ?? BEATS;

// ---------- Springworks (1.19.0) ----------
// The board's style: the clockwork (default) or Plain. Springworks adds the
// machine behind the board (machine.js), its own drawing of parts, sources
// and terminals, clockwork sounds, and weight to every move.
const springworks = () => data.style !== "plain";
let works = null; // the machine, while Springworks is on
let swNotch = new Map(); // site → how many times it has worked, up to the beat shown
const swPrev = new Map(); // last angle drawn of each cog and needle, to swing from
const moving = () => springworks() && !reduceMotion.matches;

// The Regulator (1.25.0) is Springworks with its own colours and the
// Heartspring behind the board, once the story is told.
const regulator = () => data.style === "regulator" && storyDone(progressOf(data.campaign));

function applyStyle() {
  const on = springworks();
  const root = document.documentElement.dataset;
  root.foldStyle = on ? "springworks" : "plain";
  root.foldRegulator = regulator() ? "on" : "off";
  // The board's looks, from the Curios earned (1.25.0).
  const look = lookOf(data.campaign?.look, progressOf(data.campaign));
  root.foldJewels = look.jewels;
  root.foldPlate = look.plate;
  root.foldLamp = look.lamp;
  setSoundSet(on ? "springworks" : "plain");
  if (on && !works && el.stage) {
    works = mountWorks(el.stage, {
      reduceMotion,
      onEvents: (events, mode) => {
        for (const e of events) {
          if (e === "ratchet") cue(["ratchet"]);
          else if (mode === "idle" && !el.root.hidden && document.visibilityState === "visible") ambient(e);
        }
      },
    });
    if (st && !el.root.hidden) works.start();
  } else if (!on && works) {
    works.destroy();
    works = null;
  }
}

function renderStyle() {
  if (!el.style) return;
  const open = storyDone(progressOf(data.campaign));
  const shown = (data.style === "regulator" && !open) ? "springworks" : data.style || "springworks";
  el.style.replaceChildren(...Object.entries(STYLES).filter(([id]) => open || !STYLE_LOCKED[id]).map(([id, name]) => html("button", {
    type: "button", class: `button${shown === id ? "" : " button--ghost"} fold-look__opt`, "aria-pressed": String(shown === id), text: name,
    onclick: () => {
      data = saveFold({ ...loadFold(), style: id });
      applyStyle();
      renderStyle();
    },
  })));
}

// A swing from the last angle drawn to this one, with weight: it overshoots
// and settles. `key` names what swings (a cog, a needle).
function swing(node, key, angle, { ms = 560 } = {}) {
  const prev = swPrev.get(key);
  swPrev.set(key, angle);
  if (prev === undefined || prev === angle || !moving()) return;
  const over = angle + (angle - prev) * 0.14;
  node.animate([
    { transform: `rotate(${prev}deg)` },
    { transform: `rotate(${over}deg)`, offset: 0.62 },
    { transform: `rotate(${angle - (angle - prev) * 0.04}deg)`, offset: 0.84 },
    { transform: `rotate(${angle}deg)` },
  ], { duration: ms, easing: "cubic-bezier(.3,.1,.3,1)" });
}

// A cog's teeth around a part: n teeth between radii r0 and r1.
function cogPath(n, r0, r1) {
  let d = "";
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const w = Math.PI / n;
    const p = (r, t) => `${(r * Math.cos(t)).toFixed(2)} ${(r * Math.sin(t)).toFixed(2)}`;
    d += `${i ? "L" : "M"}${p(r0, a - w * 0.62)}L${p(r1, a - w * 0.34)}L${p(r1, a + w * 0.34)}L${p(r0, a + w * 0.62)}`;
  }
  return `${d}Z`;
}
const COG = cogPath(14, R + 1, R + 7);
const RATCHET = (() => {
  let d = "";
  const n = 28;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const b = ((i + 0.8) / n) * Math.PI * 2;
    const p = (r, t) => `${(r * Math.cos(t)).toFixed(2)} ${(r * Math.sin(t)).toFixed(2)}`;
    d += `${i ? "L" : "M"}${p(R + 1, a)}L${p(R + 6, a)}L${p(R + 1, b)}`;
  }
  return `${d}Z`;
})();
// A mainspring: an Archimedean spiral of `turns` coils.
function springPath(turns, r0, r1) {
  const pts = [];
  const n = Math.max(2, Math.round(turns * 28));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const a = t * turns * Math.PI * 2;
    const r = r0 + (r1 - r0) * t;
    pts.push(`${i ? "L" : "M"}${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join("");
}

// ---------- Helpers ----------

function make(tag, attrs = {}, parent) {
  const node = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) node.setAttribute(k, v);
  if (parent) parent.append(node);
  return node;
}

function html(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") node.className = v;
    else if (k === "text") node.textContent = v;
    else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else if (v === true) node.setAttribute(k, "");
    else if (v !== false && v !== undefined && v !== null) node.setAttribute(k, v);
  }
  for (const c of [].concat(children)) if (c) node.append(c);
  return node;
}

// `coach` marks a button the tutorial coach can point at (1.27.0).
const button = (label, onclick, { primary = false, disabled = false, title, cls = "", coach } = {}) =>
  html("button", { type: "button", class: `button${primary ? "" : " button--ghost"} ${cls}`.trim(), text: label, onclick, disabled, title, "data-coach": coach });

// The board's size in pixels: four by four, or Lantern Row's five wide
// (1.22.0). Odd rows sit half a column right.
function boardBox(run) {
  const { cols, rows } = boardOf(run);
  return { w: PAD_X * 2 + (cols - 0.5) * U, h: PAD_Y * 2 + (rows - 1) * ROW * U + 8 };
}

const px = (site) => ({ x: PAD_X + SITE[site].x * U, y: PAD_Y + (SITE[site].y / 0.9) * ROW * U });

// Resource glyphs: shape as well as colour, so they read without colour.
function glyph(res, size, parent, attrs = {}) {
  const s = size;
  const cls = `fg fg--${res} ${attrs.class || ""}`.trim();
  const a = { ...attrs, class: cls };
  if (res === "charge") return make("path", { ...a, d: `M0 ${-s}L${s * 0.92} ${s * 0.62}H${-s * 0.92}Z` }, parent);
  if (res === "matter") return make("rect", { ...a, x: -s * 0.8, y: -s * 0.8, width: s * 1.6, height: s * 1.6, rx: s * 0.2 }, parent);
  if (res === "cell") return make("circle", { ...a, r: s * 0.9 }, parent);
  // Steam (1.21.0): a puff, three rounds of vapour. Alloy: a cast ingot.
  if (res === "steam") {
    const r = s * 0.46;
    return make("path", { ...a, d: `M${-s * 0.5} ${s * 0.45}a${r} ${r} 0 1 1 ${s * 0.1} ${-s * 0.9}a${r * 1.15} ${r * 1.15} 0 0 1 ${s * 0.85} ${-s * 0.1}a${r} ${r} 0 1 1 ${s * 0.15} ${s * 1}Z` }, parent);
  }
  // Oil (1.22.0): a drop.
  if (res === "oil") return make("path", { ...a, d: `M0 ${-s * 1.1}C${s * 0.5} ${-s * 0.35} ${s * 0.95} ${s * 0.05} ${s * 0.95} ${s * 0.45}A${s * 0.95} ${s * 0.95} 0 0 1 ${-s * 0.95} ${s * 0.45}C${-s * 0.95} ${s * 0.05} ${-s * 0.5} ${-s * 0.35} 0 ${-s * 1.1}Z` }, parent);
  if (res === "alloy") return make("path", { ...a, d: `M${-s * 0.62} ${-s * 0.55}H${s * 0.62}L${s * 1.05} ${s * 0.6}H${-s * 1.05}Z` }, parent);
  // A Moment (1.24.0): an hourglass.
  if (res === "moment") return make("path", { ...a, d: `M${-s * 0.75} ${-s}H${s * 0.75}L${s * 0.12} 0L${s * 0.75} ${s}H${-s * 0.75}L${-s * 0.12} 0Z` }, parent);
  if (res === "core") {
    const o = s * 1.05;
    const i = s * 0.42;
    return make("path", { ...a, "fill-rule": "evenodd", d: `M0 ${-o}L${o} 0L0 ${o}L${-o} 0ZM0 ${-i}L${i} 0L0 ${i}L${-i} 0Z` }, parent);
  }
  return make("path", { ...a, d: `M0 ${-s * 1.1}L${s * 0.32} ${-s * 0.32}L${s * 1.1} 0L${s * 0.32} ${s * 0.32}L0 ${s * 1.1}L${-s * 0.32} ${s * 0.32}L${-s * 1.1} 0L${-s * 0.32} ${-s * 0.32}Z` }, parent);
}

// Small marks drawn inside each kind of part.
const MARKS = {
  binder: "M-3 -7a7 7 0 1 0 0 14M3 -7a7 7 0 1 1 0 14",
  tuner: "M-10 0q2.5 -8 5 0t5 0t5 0t5 0",
  splitter: "M0 -9V0M0 0L-7 8M0 0L7 8",
  relay: "M-4 -6L3 0L-4 6",
  reservoir: "M-8 -7V6H8V-7M-8 1H8",
  synchronizer: "M-10 -7L-3 0L-10 7M10 -7L3 0L10 7M0 -9V9",
  catalyst: "M0 -9V9M-8 -4.5L8 4.5M-8 4.5L8 -4.5",
  press: "M-9 -8H9M0 -8V1M-6 1H6M-9 8H9",
  lens: "M0 -10Q9 0 0 10Q-9 0 0 -10ZM-11 0H-6M6 0H11",
  lantern: "M-5 -10H5M0 -10V-7M-6 -7H6L4 7H-4ZM-6 10H6M0 -3V3",
  sentry: "M-11 0Q0 -10 11 0Q0 10 -11 0ZM0 -3.5A3.5 3.5 0 1 1 0 3.5A3.5 3.5 0 1 1 0 -3.5Z",
  // The Belltower (1.24.0): an Echo's ripples, one ring passing, one heard back.
  echo: "M-9 -8A11 11 0 0 1 -9 8M-4 -5A6.5 6.5 0 0 1 -4 5M4 -5A6.5 6.5 0 0 0 4 5M9 -8A11 11 0 0 0 9 8",
};

// The Undercroft (1.23.0): a wisp over a site still in the fog; a Mite;
// a Nest; a Shaft's stair.
const FOG_WISP = "M-14 -3Q-7 -9 0 -3T14 -3M-10 5Q-3 -1 4 5T16 5";
const MITE = "M0 -5A3.5 5 0 1 1 0 5A3.5 5 0 1 1 0 -5ZM-3 -2L-8 -5M-3 1L-8 1M-3 4L-8 7M3 -2L8 -5M3 1L8 1M3 4L8 7M-1.5 -5L-3 -9M1.5 -5L3 -9";
const NEST = "M-9 3Q0 11 9 3M-7 -1Q0 6 7 -1M-4 -5Q0 0 4 -5";
const STAIR = "M-9 9H-4V4H1V-1H6V-6H10";

// A Fine token (1.22.0): a small four-point glint beside it.
const GLINT = "M0 -4.5L1.1 -1.1L4.5 0L1.1 1.1L0 4.5L-1.1 1.1L-4.5 0L-1.1 -1.1Z";
function token(t, size, parent, attrs = {}) {
  if (!t.fine) return glyph(t.res, size, parent, attrs);
  const g = make("g", { class: "fb-fine", transform: attrs.transform }, parent);
  glyph(t.res, size, g, { ...attrs, transform: undefined, class: `${attrs.class || ""} is-fine` });
  make("path", { class: "fb-glint", d: GLINT, transform: `translate(${size + 1} ${-size - 1})` }, g);
  return g;
}

function hexPath(r) {
  const p = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    p.push(`${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}`);
  }
  return `M${p.join("L")}Z`;
}

function showHint(text) {
  clearTimeout(showHint.timer);
  el.hint.textContent = text || "";
  el.hint.hidden = !text;
  if (text) showHint.timer = setTimeout(() => (el.hint.hidden = true), 4200);
}

// ---------- State changes ----------

function persist() {
  data = inCampaign() ? saveFold({ ...data, campaign: { ...data.campaign, run: st } }) : saveFold({ ...data, run: st });
}

// `sound` names the cue for a change that isn't a part or link (Expand,
// Overtime, a fold); otherwise it's worked out from what changed.
function commit(next, { keepSel = false, sound = null } = {}) {
  const before = st;
  const beforeTopo = trace?.topo;
  history.push(st);
  st = next;
  if (!keepSel) ui.sel = null;
  persist();
  refresh();
  const cues = changeCues(before, st, beforeTopo, trace.topo);
  if (sound) cues[0] = sound;
  cue(cues);
}

function tryDo(fn) {
  try {
    return fn();
  } catch (error) {
    cue(["denied"]);
    showHint(error.message);
    return null;
  }
}

function refresh() {
  trace = execute(st);
  if (!ui.playing) ui.beat = lastBeat();
  render();
}

// ---------- Rendering ----------

function render() {
  if (!st) return;
  const turn = turnDef(st);
  el.name.textContent = turn.name;
  el.sub.textContent = st.phase === "play" ? `${runLabel(st)} · turn ${st.turn} of ${runLength(st)}` : st.phase === "won" ? (inCampaign() ? "Job done" : "Run complete") : inCampaign() ? "The job failed" : "Network failed";
  el.undo.disabled = !history.length || ui.playing;
  el.root.classList.toggle("is-night", isNight(st));
  el.root.classList.toggle("is-foggy", foggy(st));
  renderDecks();
  renderStats();
  renderBoard();
  renderBeats();
  renderSheet();
  renderCoach();
}

// The Undercroft (1.23.0): a job on two decks shows one at a time; these
// buttons switch between them.
function renderDecks() {
  if (!st.plan.decks) ui.deck = 0;
  el.root.classList.toggle("is-lower", ui.deck === 1);
}

// The switch itself sits in the stats row, which wraps on a small phone.
function deckSwitch() {
  if (!st.plan.decks) return null;
  return html("li", { class: "fold__decks", id: "fold-decks", role: "group", "aria-label": "Deck shown" }, ["Upper", "Lower"].map((name, deck) => html("button", {
    type: "button", class: "fold__deck", "data-deck": deck, text: name, "aria-label": `${name} deck`, "aria-pressed": String(ui.deck === deck),
  })));
}

function showDeck(deck) {
  if (ui.deck === deck) return;
  ui.deck = deck;
  if (ui.sel?.site && deckOf(ui.sel.site) !== deck && ui.mode !== "link" && ui.mode !== "move") ui.sel = null;
  if (ui.sel?.link !== undefined) ui.sel = null;
  render();
}

function renderStats() {
  const stat = (label, value, cls, unit = "") => html("li", { class: `lstat fstat ${cls}`, "aria-label": `${label}: ${value}` }, [
    html("strong", { "aria-hidden": "true", text: value }),
    unit ? html("span", { class: "fstat__label", "aria-hidden": "true", text: unit }) : null,
  ]);
  // A Restoration counts its changes for the whole job, not one a turn.
  const left = changesLeft(st);
  const change = budgeted(st)
    ? stat("Changes left in this job", `${left}`, left > 0 ? "fstat--ready fstat--budget" : "fstat--used fstat--budget", left === 1 ? "change left" : "changes left")
    : stat(st.overtime ? "This turn's second change (Overtime)" : "This turn's change", st.acted ? "made" : "ready", st.acted ? "fstat--used" : "fstat--ready", st.overtime ? "overtime" : "change");
  // An Order Book: how full it is, with this turn's preview.
  const books = (st.plan.books || []).map((b) => {
    const p = bookProgress(st, trace).find((x) => x.book.id === b.id);
    const done = (st.books?.[b.id] || 0) >= b.n;
    return stat(`Order book, ${b.name}: ${p.now} of ${b.n} ${PLURAL[b.res]} by the end of turn ${b.until}`, `${p.now}/${b.n}`, `fstat--book${done ? " is-full" : st.turn > b.until ? " is-shut" : ""}`, `book · t${b.until}`);
  });
  const most = maxStability(st);
  el.stats.replaceChildren(
    stat("Insight", `◆ ${st.insight}`, "fstat--insight", "insight"),
    stat("Stability", `${"♥".repeat(st.stability)}${"♡".repeat(Math.max(0, most - st.stability))}`, "fstat--stability"),
    stat("Parts", `${slotsUsed(st)}/${st.slots}`, "fstat--parts", "parts"),
    change,
    ...books,
    // The Belltower (1.24.0): Moments kept in the Chronometer, to Rewind with.
    ...[
      rewinds(st) ? stat(`Moments in the Chronometer: ${st.moments || 0} of ${MOMENT_MAX}`, `⧗ ${st.moments || 0}`, `fstat--moments${st.moments ? " is-ready" : ""}`, st.moments === 1 ? "moment" : "moments") : null,
      deckSwitch(),
    ].filter(Boolean),
  );
}

function frameAt(beat) {
  return trace.frames[Math.max(0, Math.min(lastBeat(), beat))];
}

function renderBoard({ moving = null } = {}) {
  const svg = el.board;
  const { w, h } = boardBox(st);
  svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  works?.viewBox(`0 0 ${w} ${h}`);
  svg.replaceChildren();
  const frame = moving ? frameAt(moving.beat - 1) : frameAt(ui.beat);
  // Springworks: how far each part's cog has turned (two teeth a work).
  swNotch = new Map();
  const upTo = moving ? moving.beat - 1 : ui.beat;
  for (const o of trace.ops) if (o.beat <= upTo) swNotch.set(o.site, (swNotch.get(o.site) || 0) + 1);
  const movingIds = new Set(moving ? frameAt(moving.beat).moves.map((m) => m.id) : []);
  const workedAt = new Set(ui.beat > 0 && !moving ? trace.ops.filter((o) => o.beat === ui.beat).map((o) => o.site) : []);

  // Parts next to a Catalyst that holds a Signal work twice a beat.
  const boosted = new Set(frame.primed.flatMap((s) => NEIGHBOURS[s]));

  make("rect", { class: "fb-bg", x: 0, y: 0, width: w, height: h }, svg);
  const gLinks = make("g", { class: "fb-links" }, svg);
  const gNodes = make("g", { class: "fb-nodes" }, svg);
  const gTokens = make("g", { class: "fb-tokens" }, svg);

  // Links.
  const chewed = new Set(trace.chewed || []);
  drawLinks(gLinks, st, {
    sel: ui.sel?.link,
    show: (l) => deckOf(l.from) === ui.deck,
    chewed: (i) => chewed.has(i),
    // A Capacitive link shows, at the start, what it kept from last turn
    // (to cross first), and at the end what it will keep for next turn.
    kept: (key) => (moving ? [] : ui.beat === 0 ? st.charged?.[key] : ui.beat === lastBeat() ? trace.charged[key] : null) || [],
    topo: trace.topo,
    blocked: (l) => weatherBlocks(st, l),
    // The chains that run this beat, while tokens cross.
    running: new Set(moving ? frameAt(moving.beat).moves.map((m) => m.link) : []),
  });
  const wx = weatherSites(st);

  // Sites, fixtures and parts: those of the deck shown.
  const seen = foggy(st) ? seenSites(st) : null;
  for (const site of boardSites(st).filter((x) => deckOf(x.id) === ui.deck)) {
    const { x, y } = px(site.id);
    const info = siteInfo(st, site.id);
    const selected = ui.sel?.site === site.id;
    const foldIndex = ui.foldSites.indexOf(site.id);
    const linkFrom = (ui.mode === "link" || ui.mode === "move") && ui.sel?.site === site.id;
    const cls = ["fb-site"];
    if (selected) cls.push("is-selected");
    if (foldIndex >= 0) cls.push("is-folding");
    if (linkFrom) cls.push("is-linking");
    if (ui.mode === "move" && !moveCheck(st, ui.sel.site, site.id)) cls.push("is-target");
    if (workedAt.has(site.id)) cls.push("is-working");
    const g = make("g", { class: cls.join(" "), "data-site": site.id, transform: `translate(${x} ${y})` }, gNodes);
    make("circle", { class: "fb-site__hit", r: 40 }, g);
    if (seen && !seen.has(site.id)) {
      // In the fog (1.23.0): nothing shows, a fixture hidden there included.
      g.classList.add("is-fog");
      make("circle", { class: "fb-fog", r: R + 6 }, g);
      make("path", { class: "fb-fog__wisp", d: FOG_WISP }, g);
      continue;
    }
    if (info.feature) drawFeature(g, info.feature, info.live, frame);
    else if (info.node) drawPart(g, info.node, frame, boosted, st, trace.topo);
    else {
      g.classList.add("is-empty");
      make("circle", { class: "fb-site__dot", r: 7 }, g);
      make("circle", { class: "fb-site__ring", r: R - 6 }, g);
    }
    if (foldIndex >= 0) {
      const b = make("g", { class: "fb-badge", transform: `translate(${R - 2} ${-R + 2})` }, g);
      make("circle", { r: 10 }, b);
      make("text", { y: 4 }, b).textContent = foldIndex + 1;
    }
    weatherMark(g, site.id, wx);
    // Tokens held here at this beat.
    const held = (frame.hold[site.id] || []).filter((t) => !movingIds.has(t.id));
    held.slice(0, 6).forEach((t, k) => {
      const n = Math.min(held.length, 6);
      const tx = (k - (n - 1) / 2) * 13;
      token(t, 5, g, { class: `fb-token${t.ready ? " is-ready" : ""}`, transform: `translate(${tx} ${R + 12})` });
    });
    if (held.length > 6) make("text", { class: "fb-more", x: 46, y: R + 16 }, g).textContent = `+${held.length - 6}`;
    // Tokens lost here this beat: a Synchronizer's leftovers, or what a Catalyst can't take.
    const lost = moving ? [] : frame.lost.filter((d) => d.site === site.id);
    lost.slice(0, 3).forEach((d, k) => {
      const lg = make("g", { class: "fb-lost", transform: `translate(${-R - 8} ${-R + 6 + k * 13})` }, g);
      glyph(d.res, 4.5, lg);
      make("path", { class: "fb-lost__x", d: "M-5 -5L5 5M5 -5L-5 5" }, lg);
    });
  }

  drawMites(svg, st);

  if (moving) {
    moving.tokens = frameAt(moving.beat).moves.filter((m) => deckOf(m.from) === ui.deck).map((m) => {
      const node = token(m, 6, gTokens, { class: "fb-token is-moving" });
      return { node, a: px(m.from), b: px(m.to) };
    });
  }
}

// The links of a network, drawn into `parent`: each with its arrow, its
// upgrade's look, its filter and, where a part has several links out, its
// place in the order they're sent down.
function drawLinks(parent, run, { sel = null, kept = () => [], topo = null, blocked = () => false, running = new Set(), show = () => true, chewed = () => false } = {}) {
  const sw = springworks();
  const gLinks = parent;
  // Links inside a Circuit or a Triad show it, under the link itself.
  const inCircuit = (l) => topo?.circuits.some((c) => c.includes(l.from) && c.includes(l.to));
  const inTriad = (l) => topo?.triads.some((t) => t.includes(l.from) && t.includes(l.to));
  const outCount = {};
  run.links.forEach((l) => (outCount[l.from] = (outCount[l.from] || 0) + 1));
  const outRank = {};
  run.links.forEach((l, i) => {
    if (!show(l)) return;
    const a = px(l.from);
    const b = px(l.to);
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const ux = (b.x - a.x) / len;
    const uy = (b.y - a.y) / len;
    const sx = a.x + ux * (R + 3);
    const sy = a.y + uy * (R + 3);
    const ex = b.x - ux * (R + 5);
    const ey = b.y - uy * (R + 5);
    const isSel = sel === i;
    const g = make("g", { class: `fb-link${isSel ? " is-selected" : ""}${l.up ? ` is-${l.up}` : ""}${blocked(l) ? " is-blocked" : ""}${running.has(i) ? " is-running" : ""}${l.riveted ? " is-riveted" : ""}${chewed(i) ? " is-chewed" : ""}`, "data-link": i }, gLinks);
    make("line", { class: "fb-link__hit", x1: sx, y1: sy, x2: ex, y2: ey }, g);
    // Springworks: a machined groove the chain runs in.
    if (sw) make("line", { class: "fsw-groove", x1: sx, y1: sy, x2: ex, y2: ey }, g);
    if (inCircuit(l)) {
      g.classList.add("is-circuit");
      make("line", { class: "fb-link__shape fb-link__shape--circuit", x1: sx, y1: sy, x2: ex, y2: ey }, g);
    }
    if (inTriad(l)) {
      g.classList.add("is-triad");
      make("line", { class: "fb-link__shape fb-link__shape--triad", x1: sx, y1: sy, x2: ex, y2: ey }, g);
    }
    if (l.up === "insulated") make("line", { class: "fb-link__sheath", x1: sx, y1: sy, x2: ex, y2: ey }, g);
    if (l.up === "reinforced") {
      // Two strands side by side: it carries two a beat.
      for (const side of [-1, 1]) {
        const ox = -uy * 2.6 * side;
        const oy = ux * 2.6 * side;
        make("line", { class: "fb-link__line fb-link__line--strand", x1: sx + ox, y1: sy + oy, x2: ex + ox, y2: ey + oy }, g);
      }
    } else make("line", { class: "fb-link__line", x1: sx, y1: sy, x2: ex, y2: ey }, g);
    // Chevron at the middle, pointing the way tokens go (both ways on a Two-way link).
    const mx = (sx + ex) / 2;
    const my = (sy + ey) / 2;
    const ang = (Math.atan2(uy, ux) * 180) / Math.PI;
    if (l.up === "twoway") {
      make("path", { class: "fb-link__arrow", d: "M-1 -6L9 0L-1 6", transform: `translate(${mx} ${my}) rotate(${ang})` }, g);
      make("path", { class: "fb-link__arrow", d: "M-1 -6L9 0L-1 6", transform: `translate(${mx} ${my}) rotate(${ang + 180})` }, g);
    } else make("path", { class: "fb-link__arrow", d: "M-6 -6L4 0L-6 6", transform: `translate(${mx} ${my}) rotate(${ang})` }, g);
    if (l.up === "instant" || l.up === "capacitive") {
      const bx = sx + (ex - sx) * 0.64;
      const by = sy + (ey - sy) * 0.64;
      const bg = make("g", { class: "fb-link__badge", transform: `translate(${bx} ${by})` }, g);
      make("circle", { class: "fb-link__badge-bg", r: 9 }, bg);
      if (l.up === "instant") make("path", { class: "fb-link__bolt", d: "M1.5 -6L-3.5 1H0.5L-1.5 6L3.5 -1H-0.5Z" }, bg);
      else {
        make("path", { class: "fb-link__plates", d: "M-2.5 -5V5M2.5 -5V5" }, bg);
        const held = kept(`${l.from}>${l.to}`);
        held.forEach((res, k) => glyph(res, 4, bg, { class: "fb-token is-ready", transform: `translate(${-uy * 15 + ux * (k - (held.length - 1) / 2) * 10} ${ux * 15 + uy * (k - (held.length - 1) / 2) * 10})` }));
      }
    }
    if (l.filter) {
      const at = l.up === "instant" || l.up === "capacitive" ? 0.84 : 0.72;
      const fx = sx + (ex - sx) * at;
      const fy = sy + (ey - sy) * at;
      const fg = make("g", { class: "fb-link__filter", transform: `translate(${fx} ${fy})` }, g);
      make("circle", { class: "fb-link__filter-bg", r: 9 }, fg);
      glyph(l.filter, 5, fg);
    }
    if (l.wait) {
      // A link that waits: the beat it starts, by its far end.
      const at = 0.5;
      const wg = make("g", { class: "fb-link__wait", transform: `translate(${sx + (ex - sx) * at} ${sy + (ey - sy) * at})` }, g);
      make("rect", { x: -14, y: -10, width: 28, height: 20, rx: 6 }, wg);
      make("text", { y: 4.5 }, wg).textContent = `b${l.wait}`;
    }
    if (l.riveted) {
      // Riveted (1.20.0): a plate at each end, with its rivet.
      for (const at of [0.14, 0.86]) make("circle", { class: "fb-link__rivet", cx: sx + (ex - sx) * at, cy: sy + (ey - sy) * at, r: 3.4 }, g);
    }
    if (chewed(i)) {
      // Chewed by a Mite this turn (1.23.0): it carries nothing.
      const cg = make("g", { class: "fb-link__chew", transform: `translate(${mx} ${my})` }, g);
      make("circle", { r: 9 }, cg);
      make("path", { d: "M-4 -4L4 4M4 -4L-4 4" }, cg);
      make("title", {}, cg).textContent = "Chewed by a Mite: it carries nothing this turn.";
    }
    if (outCount[l.from] > 1) {
      outRank[l.from] = (outRank[l.from] || 0) + 1;
      const ox = sx + (ex - sx) * 0.2;
      const oy = sy + (ey - sy) * 0.2;
      const og = make("g", { class: "fb-link__order", transform: `translate(${ox} ${oy})` }, g);
      make("circle", { r: 8 }, og);
      make("text", { y: 4 }, og).textContent = outRank[l.from];
    }
  });
}

// A Boiler's Pressure (1.21.0): a column of pips at its left, filling
// upward to the burst at six; red as it nears it, and grey on a cold turn.
function boilerGauge(g, f) {
  const p = pressureOf(st, f.id);
  const cold = st.cold?.[f.id] === st.turn;
  const after = pressureAfter(st, f, trace.left?.[f.id] || 0);
  g.classList.add("is-boiler");
  if (cold) g.classList.add("is-cold");
  const gauge = make("g", { class: `fb-press${p >= BURST - 2 ? " is-hot" : ""}`, transform: `translate(${-R - 12} 0)` }, g);
  make("title", {}, gauge).textContent = cold ? `${f.name}: cold this turn` : `${f.name}: Pressure ${p} of ${BURST}; after this turn, ${Math.min(after, BURST)}${after >= BURST ? ", and it bursts" : ""}`;
  const h = BURST * 7;
  make("rect", { class: "fb-press__case", x: -5, y: -h / 2 - 3, width: 10, height: h + 6, rx: 5 }, gauge);
  for (let k = 0; k < BURST; k++) {
    const on = k < p;
    const coming = !on && k < after;
    make("rect", { class: `fb-press__pip${on ? " is-on" : ""}${coming ? " is-coming" : ""}${k === BURST - 1 ? " is-burst" : ""}`, x: -3, y: h / 2 - (k + 1) * 7 + 1, width: 6, height: 5, rx: 1.5 }, gauge);
  }
  if (cold) make("text", { class: "fb-press__cold", y: h / 2 + 14 }, gauge).textContent = "cold";
}

function drawFeature(g, f, live, frame) {
  g.classList.add(`is-${f.kind}`);
  if (!live) g.classList.add("is-coming");
  if (f.kind === "shaft") return drawShaft(g, f, live);
  const sw = springworks();
  if (f.kind === "source" && sw) {
    // A mainspring barrel: a ratchet that clicks round as it lets go, and
    // the spring inside, wound one coil for each it gives this turn.
    const ang = live ? -ui.beat * (360 / 28) * 3 : 0;
    const ratchet = make("path", { class: "fsw-ratchet", d: RATCHET, transform: `rotate(${ang})` }, g);
    swing(ratchet, `barrel:${f.id}`, ang, { ms: 380 });
    make("circle", { class: "fb-source__ring", r: R + 4 }, g);
    make("circle", { class: "fb-source", r: R - 2 }, g);
    const coils = Math.max(1, Math.min(7, live ? supplyOf(st, f) : 1));
    make("path", { class: "fsw-spring", d: springPath(coils, 5, R - 5), transform: `rotate(${ang * 0.6})` }, g);
    glyph(f.res, 8, g);
  } else if (f.kind === "source") {
    make("circle", { class: "fb-source__ring", r: R + 4 }, g);
    make("circle", { class: "fb-source", r: R - 2 }, g);
    glyph(f.res, 9, g);
  } else if (sw) {
    // A gauge: a dial with a mark for each delivery asked, and a needle
    // that swings, weighted, to what has arrived.
    const want = wantAt(f.id);
    const got = frame.got.filter((d) => d.at === f.id).reduce((n, d) => n + worth(d), 0);
    const marks = want || 4;
    const frac = Math.min(1.06, got / marks);
    make("rect", { class: "fb-terminal fsw-case", x: -R, y: -R, width: R * 2, height: R * 2, rx: 9 }, g);
    make("circle", { class: "fsw-dial", r: R - 4 }, g);
    for (let k = 0; k <= marks; k++) {
      const a = ((-130 + (260 * k) / marks) * Math.PI) / 180;
      const r0 = R - 8;
      const r1 = R - (k === marks ? 3 : 5);
      make("line", { class: `fsw-tick${k === marks && want ? " is-goal" : ""}`, x1: r0 * Math.sin(a), y1: -r0 * Math.cos(a), x2: r1 * Math.sin(a), y2: -r1 * Math.cos(a) }, g);
    }
    f.accepts.forEach((r, i) => glyph(r, 5.5, g, { transform: `translate(${(i - (f.accepts.length - 1) / 2) * 12} 11)` }));
    const ang = live ? -130 + 260 * frac : -130;
    const needle = make("path", { class: "fsw-needle", d: "M-1.6 3L0 -19L1.6 3Z", transform: `rotate(${ang})` }, g);
    make("circle", { class: "fsw-pivot", r: 2.6 }, g);
    swing(needle, `needle:${f.id}`, ang, { ms: 820 });
  } else {
    make("rect", { class: "fb-terminal", x: -R, y: -R, width: R * 2, height: R * 2, rx: 7 }, g);
    f.accepts.forEach((r, i) => glyph(r, 8, g, { transform: `translate(${(i - (f.accepts.length - 1) / 2) * 18} 0)` }));
  }
  if (f.boiler && live) boilerGauge(g, f);
  if (f.night || f.day) skyMark(g, f, live);
  const label = make("text", { class: "fb-label", y: -R - 9 }, g);
  if (!live) label.textContent = `${f.name} · turn ${f.from}`;
  else if (f.kind === "source") label.textContent = `${f.name} ×${supplyOf(st, f)}${st.deep?.[f.id] ? ` ${"↑".repeat(st.deep[f.id])}` : ""}`;
  else {
    const want = wantAt(f.id);
    const got = frame.got.filter((d) => d.at === f.id).reduce((n, d) => n + worth(d), 0);
    label.textContent = want ? `${f.name} ${got}/${want}` : f.name;
    if (want && got >= want) g.classList.add("is-served");
    // A Market Stall (1.20.0): what it has paid so far this turn.
    if (f.stall && live) {
      g.classList.add("is-stall");
      const pay = frame.got.filter((d) => d.at === f.id).sort((a, b) => a.beat - b.beat || a.id - b.id).reduce((n, d, k) => n + (f.stall[k] || 0) * worth(d), 0);
      const tag = make("g", { class: "fb-stall", transform: `translate(${R - 2} ${R - 2})` }, g);
      make("rect", { x: -15, y: -10, width: 30, height: 20, rx: 10 }, tag);
      make("text", { y: 4.5 }, tag).textContent = `◆${pay}`;
    }
    // A Rhythm goal: a pip for each beat, lit where one is wanted.
    const beat = turnDef(st).goals.find((goal) => goal.at === f.id && goal.rhythm);
    if (beat && live) {
      const pips = make("g", { class: "fb-rhythm", transform: `translate(0 ${R + 11})` }, g);
      beat.rhythm.forEach((n, b) => {
        const arrived = frame.got.filter((d) => d.at === f.id && d.res === beat.res && d.beat === b + 1).length;
        const shown = ui.beat >= b + 1 || frame.beat >= b + 1;
        make("circle", { class: `fb-rhythm__pip${n ? " is-want" : ""}${shown && arrived === n ? " is-ok" : shown ? " is-off" : ""}`, cx: (b - 1) * 13, r: 4.5 }, pips);
      });
    }
    // Redundant: drawn once the turn's deliveries prove it.
    if (ui.beat === lastBeat() && trace.topo.redundant.includes(f.id)) {
      shieldMark(g);
    }
  }
  if (f.nest && live) nestMark(g, f);
  // A Chronometer (1.24.0): the Moments it holds, to Rewind with.
  if (f.chrono && live) {
    g.classList.add("is-chrono");
    const b = make("g", { class: "fb-chrono", transform: `translate(${R - 2} ${R - 2})` }, g);
    make("rect", { x: -15, y: -10, width: 30, height: 20, rx: 10 }, b);
    make("text", { y: 4.5 }, b).textContent = `⧗${st.moments || 0}`;
  }
}

// A Shaft (1.23.0): a stair, drawn at both its ends, with the way things
// go down it: in at its mouth, out at its foot a beat later.
function drawShaft(g, f, live) {
  const here = Number(g.dataset.site === f.site ? 0 : 1);
  const down = deckOf(f.to) > deckOf(f.site);
  g.classList.add(here ? "is-shaft-foot" : "is-shaft-mouth");
  make("rect", { class: "fb-shaft", x: -R + 2, y: -R + 2, width: (R - 2) * 2, height: (R - 2) * 2, rx: 4 }, g);
  make("path", { class: "fb-shaft__stair", d: STAIR, transform: down ? "" : "scale(-1 1)" }, g);
  const arrow = down ? "↓" : "↑";
  const label = make("text", { class: "fb-label", y: -R - 9 }, g);
  label.textContent = live ? `${f.name} ${here ? `out ${arrow}` : `in ${arrow}`}` : `${f.name} · turn ${f.from}`;
}

// A Nest (1.23.0): Mites come out of it; Oil clears it.
function nestMark(g, f) {
  const n = st.nests?.[f.id] || 0;
  const cleared = n >= NEST_CLEAR;
  g.classList.add("is-nest");
  if (cleared) g.classList.add("is-cleared");
  const b = make("g", { class: "fb-nest", transform: `translate(${-R + 1} ${R - 1})` }, g);
  make("circle", { r: 10 }, b);
  make("path", { d: NEST, transform: "scale(0.8)" }, b);
  make("title", {}, b).textContent = cleared ? `${f.name}: cleared` : `${f.name}: Oil ${n} of ${NEST_CLEAR} to clear it`;
  const label = g.querySelector(".fb-label");
  if (label) label.textContent += cleared ? " · cleared" : ` · oil ${n}/${NEST_CLEAR}`;
}

// Mites (1.23.0): this turn's walks, bold, each with its Mite where it
// stops; next turn's, faint, as they'd go with the Sentries as they stand.
function drawMites(svg, run) {
  const g = make("g", { class: "fb-mites" }, svg);
  const next = run.turn < runLength(run) ? miteWalks(run, run.turn + 1) : [];
  for (const [when, walks] of [["next", next], ["now", trace.mites || []]]) {
    for (const w of walks) {
      if (deckOf(w[0]) !== ui.deck) continue;
      const pts = w.map((x) => px(x));
      const wg = make("g", { class: `fb-mite fb-mite--${when}` }, g);
      if (pts.length > 1) make("polyline", { class: "fb-mite__walk", points: pts.map((p) => `${p.x},${p.y}`).join(" ") }, wg);
      const end = pts[pts.length - 1];
      const prev = pts[pts.length - 2] || { x: end.x, y: end.y + 1 };
      const ang = (Math.atan2(end.y - prev.y, end.x - prev.x) * 180) / Math.PI + 90;
      const bug = make("g", { class: "fb-mite__bug", transform: `translate(${end.x + 16} ${end.y - 16}) rotate(${ang})` }, wg);
      make("path", { d: MITE }, bug);
      make("title", {}, wg).textContent = when === "now" ? "A Mite walks here this turn: a link it crosses carries nothing." : "Next turn, a Mite walks here.";
    }
  }
}

// Lantern Row (1.22.0): a Lamp's moon, a Skylight's sun. A Lamp is shut
// by day, a Skylight dark at night.
const MOON = "M3 -7A7 7 0 1 0 3 7A5.4 5.4 0 1 1 3 -7Z";
const SUN = "M0 -3.6A3.6 3.6 0 1 1 0 3.6A3.6 3.6 0 1 1 0 -3.6ZM0 -9V-6M0 6V9M-9 0H-6M6 0H9M-6.4 -6.4L-4.3 -4.3M4.3 4.3L6.4 6.4M-6.4 6.4L-4.3 4.3M4.3 -4.3L6.4 -6.4";
function skyMark(g, f, live) {
  const night = isNight(st);
  const off = live && (f.night ? !night : night);
  g.classList.add(f.night ? "is-lamp" : "is-skylight");
  if (off) g.classList.add("is-off");
  const b = make("g", { class: `fb-sky fb-sky--${f.night ? "lamp" : "skylight"}`, transform: `translate(${-R + 1} ${R - 1})` }, g);
  make("circle", { r: 10 }, b);
  make("path", { d: f.night ? MOON : SUN }, b);
  make("title", {}, b).textContent = f.night
    ? `A Lamp: it takes only at night.${off ? " Shut now: what's sent waits." : ""}`
    : `A Skylight: it gives only by day.${off ? " Dark tonight." : ""}`;
}

// How many a terminal is asked for this turn: a Rhythm goal asks for each
// beat's count.
const wantAt = (id) => turnDef(st).goals.filter((goal) => goal.at === id).reduce((n, goal) => n + (goal.rhythm ? goal.rhythm.reduce((a, b) => a + b, 0) : goal.n), 0);

// ---------- Weather: Faults and Storms ----------

// Where this turn's and next turn's Fault or Storm land.
function weatherSites(run) {
  const at = (t) => {
    const e = run.turn <= runLength(run) && t <= runLength(run) ? turnDef(run, t).event : null;
    if (e?.kind === "fault") return { kind: "fault", site: e.site };
    if (e?.kind === "storm") return { kind: "storm", site: run.plan.features.find((f) => f.id === e.at)?.site };
    return null;
  };
  return { now: at(run.turn), next: run.turn < runLength(run) ? at(run.turn + 1) : null };
}

// A link this turn's weather stops: one touching the Fault, or a
// Storm's fixture unless it is Insulated.
function weatherBlocks(run, l) {
  const { now } = weatherSites(run);
  if (!now?.site) return false;
  if (now.kind === "fault") return l.from === now.site || l.to === now.site;
  return (l.from === now.site || l.to === now.site) && l.up !== "insulated";
}

const CRACK = "M-6 -10L1 -3L-3 1L5 10";
const CLOUD = "M-7 3H6A4 4 0 0 0 5 -5A6 6 0 0 0 -6 -3A3 3 0 0 0 -7 3Z";
function weatherMark(g, site, wx) {
  for (const [when, w] of [["now", wx.now], ["next", wx.next]]) {
    if (!w || w.site !== site) continue;
    g.classList.add(`is-${w.kind}${when === "next" ? "-next" : ""}`);
    const b = make("g", { class: `fb-weather fb-weather--${w.kind} fb-weather--${when}`, transform: `translate(${-R + 3} ${-R + 3})` }, g);
    make("circle", { r: 12 }, b);
    make("path", { d: w.kind === "fault" ? CRACK : CLOUD, transform: w.kind === "fault" ? "scale(0.8)" : "scale(1.1)" }, b);
    if (when === "now") break;
  }
}

// Small marks on a part for the shapes it belongs to: ↻ a Circuit, △ a
// Triad; and a starred ring while it is a Nexus.
const SHAPE_MARKS = { circuit: "↻", triad: "△", bridge: "⇋" };
function shapeMarks(g, site, topo) {
  const marks = [];
  if (topo?.circuits.some((c) => c.includes(site))) marks.push("circuit");
  if (topo?.triads.some((t) => t.includes(site))) marks.push("triad");
  if (topo?.bridges?.includes(site)) marks.push("bridge");
  marks.forEach((m, i) => {
    g.classList.add(`in-${m}`);
    const b = make("g", { class: `fb-shape fb-shape--${m}`, transform: `translate(${-R + 1 + i * 17} ${R - 1})` }, g);
    make("circle", { r: 8 }, b);
    make("text", { y: 4 }, b).textContent = SHAPE_MARKS[m];
  });
}

function shieldMark(g) {
  g.classList.add("is-redundant");
  const b = make("g", { class: "fb-shield", transform: `translate(${R - 2} ${R - 2})` }, g);
  make("path", { d: "M0 -9L7 -6V0C7 5 4 8 0 9C-4 8 -7 5 -7 0V-6Z" }, b);
}

function drawPart(g, node, frame, boosted, run = st, topo = null) {
  const site = g.dataset.site;
  g.classList.add("is-part", `is-${node.kind}`);
  if (springworks() && node.kind !== "relay" && node.kind !== "reservoir") {
    // A cog round the part: it turns two teeth each time the part works,
    // neighbours the other way, as if meshed.
    const dir = Number(site.slice(1)) % 2 ? 1 : -1;
    const live = run === st;
    const ang = live ? (swNotch.get(site) || 0) * (720 / 14) * dir : 0;
    const cog = make("path", { class: `fsw-cog${node.kind === "fold" ? " is-fold" : ""}`, d: COG, transform: `rotate(${ang})` }, g);
    if (live) swing(cog, `cog:${site}:${node.uid}`, ang);
  }
  if (boosted.has(site)) g.classList.add("is-boosted");
  if (frame.nexus?.includes(site)) {
    g.classList.add("is-nexus");
    make("circle", { class: "fb-nexus", r: R + 8 }, g);
  }
  if (node.kind === "catalyst" && frame.primed.includes(site)) {
    g.classList.add("is-primed");
    make("circle", { class: "fb-halo", r: R + 7 }, g);
  }
  if (node.kind === "fold") {
    make("path", { class: "fb-part fb-part--fold", d: hexPath(R + 3) }, g);
    make("path", { class: "fb-fold__inner", d: hexPath(R - 7) }, g);
    const inv = inventionOf(run, node.inv);
    const out = inv ? RES_IDS.filter((r) => inv.out[r]) : [];
    out.forEach((r, i) => glyph(r, 6, g, { transform: `translate(${(i - (out.length - 1) / 2) * 14} 0)` }));
    make("text", { class: "fb-label fb-label--part", y: -R - 9 }, g).textContent = inv?.name || "Invention";
    if (inv?.wonders?.length) {
      // A Wonder: its mark, top left.
      g.classList.add("is-wonder");
      const b = make("g", { class: "fb-wonder", transform: `translate(${-R + 2} ${-R + 4})` }, g);
      make("circle", { r: 9 }, b);
      make("text", { y: 4.5 }, b).textContent = WONDERS[inv.wonders[0]].mark;
    }
    shapeMarks(g, site, topo);
    wearGauge(g, node, run);
    return;
  }
  if (node.kind === "relay") {
    make("circle", { class: "fb-part fb-part--relay", r: 14 }, g);
  } else if (node.kind === "reservoir") {
    make("rect", { class: "fb-part", x: -R + 2, y: -R + 2, width: (R - 2) * 2, height: (R - 2) * 2, rx: 12 }, g);
    const kept = run.held[site]?.length || 0;
    if (kept) make("text", { class: "fb-kept", y: -R - 9 }, g).textContent = `kept ${kept}`;
  } else {
    make("circle", { class: "fb-part", r: R }, g);
  }
  make("path", { class: "fb-mark", d: MARKS[node.kind] }, g);
  // An Echo (1.24.0): what it remembers from last turn, to send again this
  // turn, a copy for each beat it heard something.
  if (node.kind === "echo") {
    const copies = (run.echo?.[node.uid] || []).filter(Boolean);
    if (copies.length) {
      g.classList.add("is-echoing");
      const b = make("g", { class: "fb-echo", transform: `translate(${R - 4} ${-R + 4})` }, g);
      make("circle", { r: 9 }, b);
      make("text", { y: 4 }, b).textContent = `↺${copies.length}`;
    }
  }
  if (node.riveted) {
    // Riveted (1.20.0): four rivets over the part.
    g.classList.add("is-riveted");
    const at = node.kind === "relay" ? 10 : R - 6;
    for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) make("circle", { class: "fb-rivet", cx: x * at * 0.72, cy: y * at * 0.72, r: 2.8 }, g);
  }
  shapeMarks(g, site, topo);
  wearGauge(g, node, run);
}

// Wear (1.22.0): a row of notches over the part, one for each work it has
// done since it was last oiled. Full, it seizes.
function wearGauge(g, node, run) {
  if (!run.plan.wear || !wears(node)) return;
  const w = Math.min(wearOf(run, node), wearLimit(node));
  const max = wearLimit(node);
  const seized = isSeized(run, node);
  if (seized) g.classList.add("is-seized");
  const b = make("g", { class: `fb-wear${seized ? " is-seized" : w >= max - 2 ? " is-near" : ""}`, transform: `translate(0 ${-R - 4})` }, g);
  const width = 34;
  make("rect", { class: "fb-wear__bg", x: -width / 2, y: -2.5, width, height: 5, rx: 2.5 }, b);
  if (w) make("rect", { class: "fb-wear__fill", x: -width / 2, y: -2.5, width: (width * w) / max, height: 5, rx: 2.5 }, b);
  make("title", {}, b).textContent = seized ? "Seized: it does nothing until Oil reaches it." : `Wear ${w} of ${max}`;
  if (seized) make("path", { class: "fb-seized", d: "M-9 -9L9 9M9 -9L-9 9" }, g);
}

function renderBeats() {
  // A chiming turn (1.24.0) has a fourth beat, marked with its bell.
  const labels = ["Start", ...Array.from({ length: lastBeat() }, (_, k) => String(k + 1))];
  const buttons = labels.map((label, beat) =>
    html("button", {
      type: "button", class: `fold__beat${beat > BEATS ? " is-chime" : ""}`, text: label, "aria-label": beat ? `Beat ${beat}${beat > BEATS ? ", the chime" : ""}` : "Start",
      "aria-pressed": String(ui.beat === beat && !ui.playing), disabled: ui.playing, onclick: () => { ui.beat = beat; render(); },
    }));
  const play = html("button", {
    type: "button", class: "fold__beat fold__play", "aria-label": "Play the preview", disabled: ui.playing,
    onclick: () => playPreview(),
  }, [html("span", { "aria-hidden": "true", text: "▶" })]);
  // "Run turn", shortened to "Run" on the narrowest phones (1.22.0).
  const run = html("button", {
    type: "button", class: "button fold__run", "aria-label": "Run turn", disabled: ui.playing || st.phase !== "play", onclick: runTheTurn, "data-coach": "run",
  }, [html("span", { text: "Run" }), html("span", { class: "fold__run-more", text: " turn" })]);
  el.beats.classList.toggle("has-chime", lastBeat() > BEATS);
  el.beats.replaceChildren(html("div", { class: "fold__scrub" }, [...buttons, play]), run);
}

// ---------- Animation ----------


function playPreview(done) {
  cancelAnimationFrame(anim);
  ui.playing = true;
  let beat = 1;
  const step = () => {
    if (beat > lastBeat()) {
      ui.playing = false;
      ui.beat = lastBeat();
      render();
      if (done) done();
      return;
    }
    if (reduceMotion.matches) {
      ui.beat = beat;
      render();
      cue(beatCues(trace, beat));
      beat++;
      anim = setTimeout(step, 450);
      return;
    }
    const moving = { beat };
    ui.beat = beat - 1;
    render();
    renderBoard({ moving });
    const t0 = performance.now();
    const heavy = springworks();
    const tick = (now) => {
      const t = Math.min(1, (now - t0) / STEP_MS);
      // Springworks: a token is pulled off slowly, runs, and lands with a
      // little overshoot, like something with mass on a chain.
      const e = heavy ? heavyEase(t) : t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
      for (const k of moving.tokens) {
        k.node.setAttribute("transform", `translate(${k.a.x + (k.b.x - k.a.x) * e} ${k.a.y + (k.b.y - k.a.y) * e})`);
      }
      if (t < 1) anim = requestAnimationFrame(tick);
      else {
        ui.beat = beat;
        render();
        cue(beatCues(trace, beat));
        works?.beat(trace.delivered.some((d) => d.beat === beat) ? 2 : 1);
        beat++;
        anim = setTimeout(step, 260);
      }
    };
    anim = requestAnimationFrame(tick);
  };
  render();
  step();
}

// ---------- The sheet ----------

function sheetHead(title, { close = true, sub } = {}) {
  const head = html("div", { class: "lsheet__head" }, [html("h3", { class: "lsheet__title", text: title })]);
  if (sub) head.append(html("span", { class: "fsheet__sub", text: sub }));
  if (close) {
    head.append(html("button", {
      type: "button", class: "fsheet__close", "aria-label": "Close", text: "✕", "data-coach": "close",
      onclick: () => { ui.sel = null; ui.mode = null; ui.foldSites = []; render(); },
    }));
  }
  return head;
}

const text = (t, cls = "lsheet__text") => html("p", { class: cls, text: t });
const actions = (...buttons) => html("div", { class: "lsheet__actions" }, buttons.filter(Boolean));

function renderSheet() {
  let parts;
  if (st.phase !== "play") parts = sheetOver();
  else if (ui.mode === "ways") parts = sheetWays();
  else if (ui.mode === "fold") parts = sheetFold();
  else if (ui.mode === "link") parts = sheetLinking();
  else if (ui.mode === "move") parts = sheetMoving();
  else if (ui.mode === "rename" && ui.sel?.site) parts = sheetRename(ui.sel.site);
  else if (ui.sel?.link !== undefined && st.links[ui.sel.link]) parts = sheetLink(ui.sel.link);
  else if (ui.sel?.site) parts = sheetSite(ui.sel.site);
  else parts = sheetTurn();
  el.sheet.replaceChildren(...parts);
}

const cap = (t) => t[0].toUpperCase() + t.slice(1);
const runLabel = (run) => (run.plan.kind === "campaign" ? `${JOB[run.plan.job].name}${run.plan.masterwork ? " · Masterwork" : ""}` : run.plan.kind === "tutorial" ? "Tutorial" : run.plan.daily ? `Daily ${dayLabel(run.plan.daily)}` : `Run ${seedCode(run.plan.seed)}`);

// The phone's own calendar day, as "YYYY-MM-DD": the daily run follows the
// local date, so it changes at the player's midnight.
function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dayLabel = (day) => `${Number(day.slice(8))} ${MONTHS[Number(day.slice(5, 7)) - 1]}`;
const PLURAL = { charge: "Charge", matter: "Matter", cell: "Cells", signal: "Signals", core: "Cores", steam: "Steam", alloy: "Alloy", oil: "Oil" };

function goalList() {
  if (!turnDef(st).goals.length) return text("Nothing is asked this turn: a turn to build.", "lsheet__fight");
  const counts = goalCounts(st, trace);
  const met = goalsMet(st, trace);
  const shield = shieldedGoals(st, trace);
  return html("ul", { class: "fgoals" }, turnDef(st).goals.map((g, i) => {
    const ok = met[i];
    // A kept-up goal that has already slipped can't be met this run.
    const broken = g.keep && keptSoFar(st, g) < g.keep.k - 1;
    const tag = shield[i] ? "shielded" : g.must ? "must" : g.keep && g.keep.k < g.keep.of ? `keep ${g.keep.k}/${g.keep.of}` : `+◆${g.reward}`;
    return html("li", { class: `fgoal${ok ? " is-ok" : ""}${shield[i] ? " is-shielded" : ""}` }, [
      html("span", { class: "fgoal__mark", "aria-hidden": "true", text: ok ? "✓" : "○" }),
      html("span", { class: "fgoal__text", text: cap(goalText(st, g)) }),
      html("span", { class: `fgoal__tag${g.must && !shield[i] ? " is-must" : ""}${g.keep ? " is-keep" : ""}`, text: broken ? "slipped" : tag, title: shield[i] ? "Redundant: missing it costs no Stability." : g.keep ? `Met ${g.keep.of} turns running, it pays ◆${KEEP_PAY} on the last.${broken ? " It slipped on an earlier turn." : ""}` : undefined }),
      g.rhythm ? rhythmCount(g) : html("span", { class: "fgoal__count", text: `${Math.min(counts[i], g.n)}/${g.n}` }),
    ]);
  }));
}

// A Rhythm goal's count (1.20.0): what arrived in each beat, against what's
// wanted, as "0·1·1".
function rhythmCount(g) {
  const got = g.rhythm.map((_, b) => trace.delivered.filter((d) => d.at === g.at && d.res === g.res && d.beat === b + 1).length);
  return html("span", { class: "fgoal__count fgoal__rhythm", "aria-label": `Arriving on beats 1, 2 and 3: ${got.join(", ")}; wanted ${g.rhythm.join(", ")}` }, got.map((n, b) => html("span", { class: n === g.rhythm[b] ? "is-ok" : "is-off", text: String(n) })));
}

// The campaign's own lines on the turn sheet (1.20.0): an Order Book, the
// Market Stalls, and a Restoration's changes.
function campaignNotes() {
  if (!inCampaign()) return [];
  const out = [];
  for (const p of bookProgress(st, trace)) {
    const b = p.book;
    const have = st.books?.[b.id] || 0;
    const words = have >= b.n
      ? `Order book, ${b.name}: filled (${b.n} ${PLURAL[b.res]}).`
      : st.turn > b.until
        ? `Order book, ${b.name}: it closed with ${have} of ${b.n}.`
        : `Order book, ${b.name}: ${b.n} ${PLURAL[b.res]} by the end of turn ${b.until}, at any terminal that takes them (${have} so far${p.add ? `, ${p.add} more this turn` : ""}). Filled, it pays ◆${b.reward}${b.must ? "; missed, it costs a point of Stability" : ""}.`;
    out.push(text(words, `lsheet__text fsheet__book${have >= b.n ? " is-full" : ""}`));
  }
  const stalls = st.plan.features.filter((f) => f.stall);
  if (stalls.length) {
    const pays = stallPay(st, trace);
    const sold = Object.values(pays).reduce((n, x) => n + x.pay, 0);
    out.push(text(`Market Stalls pay ${stalls[0].stall.map((x) => `◆${x}`).join(", ")} for the first they take each turn, then nothing. This turn they'd pay ◆${sold}${sold ? ` (${stalls.filter((f) => pays[f.id].pay).map((f) => `${f.name} ◆${pays[f.id].pay}`).join(", ")})` : ""}.`, "lsheet__text fsheet__stall"));
  }
  // The Belltower (1.24.0): the chime, and the Rewind.
  if (chimes(st)) out.push(text("Chime: four beats this turn, not three.", "lsheet__text fsheet__chime"));
  if (rewinds(st)) out.push(rewindOffer());
  if (budgeted(st)) out.push(text(`A Restoration: ${changesLeft(st)} of ${st.plan.budget} changes left for the whole job. Every edit counts, a link or a filter as much as a part; there's no change a turn and no Overtime. Riveted parts and links can't be moved or rewired.`, "lsheet__text fsheet__budget"));
  return out;
}

// Rewind (1.24.0): a Moment the Chronometer holds buys the last turn back,
// to the start of it, to play again.
function rewindOffer() {
  const why = rewindCheck(st);
  const n = st.moments || 0;
  return html("div", { class: "fsheet__rewind" }, [
    text(`Moments: ${n} of ${MOMENT_MAX}. A Moment delivered to the Chronometer is kept; one spent takes you back to the start of the turn before, to play it again. Only one turn back, once.`, "lsheet__text"),
    actions(button("Rewind a turn ⧗1", doRewind, { disabled: Boolean(why), title: why || "Back to the start of the last turn, for one Moment.", cls: "fsheet__rewindbtn" })),
  ]);
}

function doRewind() {
  tryDo(() => {
    const next = rewind(st);
    st = next;
    history = [];
    ui.sel = null;
    ui.mode = null;
    persist();
    refresh();
    cue(["rewind"]);
    showHint(`Rewound to the start of turn ${st.turn}. ${st.moments || 0} Moment${st.moments === 1 ? "" : "s"} left.`);
  });
}

// The forecast: the next turn in full, and the one after only in outline.
function forecast() {
  const L = runLength(st);
  if (st.turn >= L) return [text("This is the last turn.", "lsheet__text fsheet__forecast")];
  const arrivals = (t) => st.plan.features.filter((f) => f.from === t)
    .map((f) => `the ${f.name} (${f.kind === "source" ? `gives ${RES[f.res].name}` : f.kind === "shaft" ? "a Shaft" : `takes ${PLURAL[f.accepts[0]]}`}${f.hidden && !isSeen(st, f.site) ? ", somewhere in the fog" : ""})`);
  const event = (t) => {
    const e = turnDef(st, t).event;
    if (!e) return "";
    const f = st.plan.features.find((x) => x.id === e.at);
    return ` ${EVENTS[e.kind].name}: ${EVENTS[e.kind].text(f?.name, e.res)}`;
  };
  const line = (t, full) => {
    const turn = turnDef(st, t);
    const come = arrivals(t);
    const goals = turn.goals.map((g) => goalText(st, g)).join("; ");
    const part = grandPart(st.plan, t);
    const label = turn.grand ? `the Grand Work${part.of > 1 ? ` (part ${part.k} of ${part.of})` : ""}, ${turn.name}` : turn.name;
    const mites = miteWalks(st, t).length;
    return `${full ? "Next" : "Then"}: ${label}${turn.night ? ", a night" : ""}${turn.chime ? ", and the bells chime (four beats)" : ""}.${turn.lift ? " The fog lifts." : ""}${come.length ? ` Arriving: ${come.join(" and ")}.` : ""}${event(t)}${mites ? ` ${mites === 1 ? "A Mite comes" : `${mites} Mites come`} (their walks are drawn faintly).` : ""}${full && goals ? ` ${cap(goals)}.` : ""}`;
  };
  const out = [text(line(st.turn + 1, true), "lsheet__text fsheet__forecast")];
  if (st.turn + 2 <= L) out.push(text(line(st.turn + 2, false), "lsheet__text fsheet__forecast"));
  return out;
}

function sheetTurn() {
  const turn = turnDef(st);
  const canFold = st.lastRun && !st.acted && Object.keys(st.nodes).length >= 2;
  const why = expandCheck(st);
  const grow = !st.acted && st.insight >= 3 && !st.plan.noExpand ? button(`Expand ◆${expandCost(st)}`, () => tryDo(() => {
    commit(expand(st), { sound: "upgrade" });
    showHint(`Room for ${st.slots} parts.`);
  }), { disabled: Boolean(why), title: why || "Room for one more processing part." }) : null;
  const ev = turn.event ? html("span", { class: `fevent fevent--${turn.event.kind}`, text: EVENTS[turn.event.kind].name })
    : turn.night ? html("span", { class: "fevent fevent--night", text: "Night" }) : null;
  const part = grandPart(st.plan, st.turn);
  const head = sheetHead(turn.grand ? `Grand Work${part.of > 1 ? ` ${part.k}/${part.of}` : ""}: ${turn.name}` : turn.name, { close: false, sub: `Turn ${st.turn}/${runLength(st)}` });
  if (ev) head.insertBefore(ev, head.children[1]);
  const topic = turn.guide && GUIDE.find((g) => g.id === turn.guide);
  // A shape that unlocks this turn is explained here, with the guide a tap away.
  const fresh = Object.keys(TOPOLOGY).filter((key) => st.plan.unlocks?.[key] === st.turn);
  const shapes = GUIDE.find((g) => g.id === "shapes");
  return [
    head,
    text(turn.text),
    overtimeOffer(),
    topic ? actions(button(`Guide: ${topic.title}`, () => openGuide(topic.id), { cls: "button--chip fsheet__guide" })) : null,
    ...fresh.map((key) => text(`${TOPOLOGY[key].name}: ${TOPOLOGY[key].text}`, "lsheet__text fsheet__shape")),
    fresh.length ? actions(button(`Guide: ${shapes.title}`, () => openGuide("shapes"), { cls: "button--chip fsheet__guide" })) : null,
    shapeSummary(),
    ...campaignNotes(),
    goalList(),
    canFold || grow ? actions(canFold ? button("Fold…", () => { ui.mode = "fold"; ui.foldSites = []; ui.sel = null; render(); }, { coach: "fold" }) : null, grow) : null,
    ...forecast(),
    studyOffer(),
  ].filter(Boolean);
}

// Study ahead: what arrives later in this run, now, for ◆2 a turn early.
const unlockName = (key) => KINDS[key]?.name || UPGRADES[key]?.name || TOPOLOGY[key]?.name || key;
function studyOffer() {
  const ahead = Object.keys(st.plan.unlocks || {}).filter((key) => !isUnlocked(st, key))
    .sort((a, b) => unlockTurn(st, a) - unlockTurn(st, b) || a.localeCompare(b)).slice(0, 3);
  if (!ahead.length || st.phase !== "play") return null;
  return html("div", { class: "fsheet__study" }, [
    text("Study ahead: have something now that this run brings later. It isn't your change.", "lsheet__text fsheet__studynote"),
    actions(...ahead.map((key) => {
      const why = studyCheck(st, key);
      return button(`${unlockName(key)} ◆${studyCost(st, key)}`, () => tryDo(() => {
        commit(study(st, key), { keepSel: true, sound: "upgrade" });
        showHint(`${unlockName(key)}: here now, ${unlockTurn(st, key) - st.turn} turns early.`);
      }), { disabled: Boolean(why), title: why || `Comes on turn ${unlockTurn(st, key)}.`, cls: "button--chip" });
    })),
  ]);
}

// The shapes the previewed network has this turn, in one line.
function shapeSummary() {
  const t = trace.topo;
  const bits = [];
  const n = (count, one, many) => (count === 1 ? one : `${count} ${many}`);
  if (t.triads.length) bits.push(n(t.triads.length, "a Triad", "Triads"));
  if (t.circuits.length) bits.push(n(t.circuits.length, "a Circuit", "Circuits"));
  if (t.nexus.length) bits.push(n(t.nexus.length, "a Nexus", "Nexuses"));
  for (const id of t.redundant) bits.push(`the ${st.plan.features.find((f) => f.id === id).name} Redundant`);
  return bits.length ? text(`Shapes in the preview: ${andList(bits)}.`, "lsheet__text fsheet__shapes") : null;
}

function changeNote() {
  if (budgeted(st)) return changesLeft(st) > 0 ? `${changesLeft(st)} change${changesLeft(st) > 1 ? "s" : ""} left in this job: a part, a link, a filter or a wait each spend one.` : "No changes left in this job.";
  if (st.acted && st.overtime) return `You've made this turn's two changes. Relays and links are still free, and moving a part costs ◆${MOVE_COST}.`;
  if (st.acted) return `You've made this turn's change. Relays and links are still free, moving a part costs ◆${MOVE_COST}, and Overtime buys one more change for ◆${overtimeCost(st)}.`;
  if (st.overtime) return "Overtime: one more change this turn.";
  return "One change a turn: a part, a fold, an invention installed, or Expand.";
}

// Once the change is made, Insight buys one more, once a turn.
function overtimeOffer() {
  if (!st.acted || st.overtime) return null;
  const why = overtimeCheck(st);
  const cost = overtimeCost(st);
  return actions(html("span", { class: "fsheet__note", text: "Change made." }), button(`Overtime ◆${cost}`, () => tryDo(() => {
    commit(overtime(st), { keepSel: true, sound: "upgrade" });
    showHint(`Overtime: one more change this turn. The next costs ◆${overtimeCost(st)}.`);
  }), { disabled: Boolean(why), title: why || "One more change this turn. It costs more each time in a run.", cls: "fsheet__overtime" }));
}

// Deepen a source: one more every turn for the rest of the run, as the
// turn's change, dearer each time.
function deepenOffer(f) {
  if ((st.deep?.[f.id] || 0) >= DEEPEN_MAX) return text(`As deep as it goes: ${DEEPEN_MAX} more every turn.`, "lsheet__text fsheet__forecast");
  const why = deepenCheck(st, f.id);
  return actions(button(`Deepen ◆${deepenCost(st)}`, () => tryDo(() => {
    commit(deepen(st, f.id), { keepSel: true, sound: "upgrade" });
    showHint(`Deepened: the ${f.name} gives one more every turn. The next Deepen costs ◆${deepenCost(st)}.`);
  }), { disabled: Boolean(why), title: why || "One more every turn for the rest of the run. It is your change, and costs more each time." }));
}

// A new part or link upgrade is hidden if this run never offers it, and
// greyed (its button says when it comes) until it does.
const offered = (key) => unlockTurn(st, key) !== null;

// What this turn's (or next turn's) weather means for a site.
function weatherText(site) {
  const { now, next } = weatherSites(st);
  if (now?.site === site) {
    return text(now.kind === "fault"
      ? "Fault: this site fails this turn. A part here does nothing, and its links carry nothing. Move it (◆1) or go round."
      : "Storm: this turn only Insulated links to or from it carry anything.", "lsheet__fight fsheet__weather");
  }
  if (next?.site === site) {
    return text(next.kind === "fault"
      ? "Next turn a Fault strikes this site: whatever stands here will do nothing."
      : "Next turn a Storm comes: only Insulated links to or from it will carry anything.", "lsheet__text fsheet__forecast");
  }
  return null;
}

function sheetSite(site) {
  if (!isSeen(st, site)) {
    return [
      sheetHead("In the fog"),
      text("Nothing can be built here, or linked to it, until it's found. Build or link next to it to find it, or light it with a Lantern: what's found stays found."),
    ];
  }
  const info = siteInfo(st, site);
  const base = sheetSiteBase(site, info);
  const note = weatherText(site) || miteText(site);
  if (note) base.splice(1, 0, note);
  return base;
}

// Whether this turn's Mites, or next turn's, walk through a site.
function miteText(site) {
  const now = (trace.mites || []).some((w) => w.includes(site));
  const next = st.turn < runLength(st) && miteWalks(st, st.turn + 1).some((w) => w.includes(site));
  if (!now && !next) return null;
  const wear = st.plan.wear ? " Parts here wear faster as it passes." : "";
  return text(now ? `A Mite walks through here this turn: a link it crosses carries nothing, unless it's Insulated.${wear}` : "Next turn, a Mite walks through here.", "lsheet__fight fsheet__mite");
}

function sheetSiteBase(site, info) {
  if (info.feature) return sheetFeature(site, info.feature, info.live);
  if (info.node) return sheetPart(site, info.node);
  const builds = BUILDABLE.filter((kind) => !KINDS[kind].unlock || offered(kind)).map((kind) => {
    const k = KINDS[kind];
    const why = buildCheck(st, site, kind);
    return button(`${k.name}${k.cost ? ` ◆${k.cost}` : ""}`, () => tryDo(() => {
      commit(build(st, site, kind), { keepSel: true });
      showHint(`${k.name}: ${k.text}`);
    }), { disabled: Boolean(why), title: why || k.text, coach: `build:${kind}` });
  });
  const installs = st.inventions.map((inv) => {
    const why = installCheck(st, site, inv.id);
    return button(`${inv.name} ◆${INSTALL_COST}`, () => tryDo(() => commit(install(st, site, inv.id), { keepSel: true })),
      { disabled: Boolean(why), title: why || recipeText(inv), cls: "button--invention", coach: `install:${inv.id}` });
  });
  return [
    sheetHead("Empty site"),
    text(changeNote()),
    actions(...builds),
    installs.length ? text("Install an invention:") : null,
    installs.length ? actions(...installs) : null,
    overtimeOffer(),
  ].filter(Boolean);
}

function heldText(site) {
  const held = frameAt(ui.beat).hold[site] || [];
  if (!held.length) return null;
  const count = {};
  held.forEach((t) => (count[t.res] = (count[t.res] || 0) + 1));
  const list = RES_IDS.filter((r) => count[r]).map((r) => `${count[r]} ${count[r] > 1 ? PLURAL[r] : RES[r].name}`).join(", ");
  return text(`${ui.beat === 0 ? "At the start" : `After beat ${ui.beat}`} it holds ${list}.`, "lsheet__fight");
}

function linkButtons(site) {
  const list = [];
  st.links.forEach((l, i) => {
    if (l.from !== site && l.to !== site) return;
    const other = l.from === site ? l.to : l.from;
    const name = placeName(other);
    const label = l.from === site ? `→ ${name}` : `← ${name}`;
    list.push(button(`${label}${l.filter ? ` (${RES[l.filter].name})` : ""}`, () => { ui.sel = { link: i }; render(); }, { cls: "button--chip", coach: `link:${l.from}>${l.to}` }));
  });
  return list.length ? actions(...list) : null;
}

function placeName(site, run = st) {
  const i = siteInfo(run, site);
  return i.feature ? i.feature.name : i.node ? nodeName(run, i.node) : "site";
}

function linkFromButton(site) {
  return button("Link from here", () => { ui.mode = "link"; ui.sel = { site }; render(); showHint("Tap where the link should go."); },
    { disabled: portsUsed(st, site) >= PORTS, title: portsUsed(st, site) >= PORTS ? `Each part has ${PORTS} ports.` : undefined, coach: "linkfrom" });
}

function sheetFeature(site, f, live) {
  if (!live) return [sheetHead(f.name), text(`Arrives on turn ${f.from}.`)];
  if (f.kind === "shaft") {
    const foot = site === f.to;
    const other = foot ? f.site : f.to;
    const where = deckOf(other) ? "lower deck" : "upper deck";
    return [
      sheetHead(f.name, { sub: "Shaft" }),
      text(foot
        ? `The Shaft's foot: what goes in at its mouth on the ${where} comes out here a beat later, ready to send on. Link from here.`
        : `The Shaft's mouth: what's sent here goes down to its foot on the ${where}, and is ready to send on there a beat later. Steam is lost on the way.`),
      heldText(site),
      linkButtons(site),
      actions(foot ? linkFromButton(site) : null, button(`Show the ${where}`, () => showDeck(deckOf(other)), { cls: "button--chip" })),
    ].filter(Boolean);
  }
  if (f.boiler) {
    const p = pressureOf(st, f.id);
    const left = trace.left?.[f.id] || 0;
    const after = pressureAfter(st, f, left);
    const cold = st.cold?.[f.id] === st.turn;
    return [
      sheetHead(f.name, { sub: "Boiler" }),
      text(cold
        ? "Cold this turn, after its burst: no Steam until next turn."
        : `Gives Steam: ${supplyOf(st, f)} this turn, one down each link a beat, its links in turn. Steam won't wait: what a part can't use in the beat it arrives is lost, and so is Steam through a Relay or kept anywhere.`),
      text(`Pressure ${p} of ${BURST}. Steam still in the Boiler at the end of the turn adds one each; a turn it ends empty lets one off. At ${BURST} it bursts: −1 Stability, Pressure back to nothing, and it's cold next turn.`),
      cold ? null : text(left > 0
        ? `As it stands, ${left} Steam stays in it this turn: Pressure ${Math.min(after, BURST)}${after >= BURST ? ", and it bursts" : ""}. Link it to more, or send it somewhere to be lost.`
        : `As it stands, it empties this turn: Pressure ${after}.`, `lsheet__text fsheet__forecast${after >= BURST ? " lsheet__fight" : ""}`),
      linkButtons(site),
      actions(linkFromButton(site)),
    ].filter(Boolean);
  }
  if (f.kind === "source") {
    return [
      sheetHead(f.name, { sub: f.day ? "Skylight" : "Source" }),
      text(`Releases ${RES[f.res].name}: ${supplyOf(st, f)} this turn, one down each link a beat, its links in turn.${st.deep?.[f.id] ? ` Deepened: ${st.deep[f.id]} more every turn.` : ""}`),
      f.day ? text("A Skylight: it gives only by day, and nothing at night.", "lsheet__fight") : null,
      f.res === "oil" ? text("Oil reaching a part that wears (a recipe part, a Lens Grinder or an invention) takes its Wear back to nothing, and it goes no further. It crosses Relays.", "lsheet__fight") : null,
      deepenOffer(f),
      heldText(site),
      linkButtons(site),
      actions(linkFromButton(site)),
    ].filter(Boolean);
  }
  const wants = turnDef(st).goals.filter((g) => g.at === f.id).map((g) => goalText(st, g));
  const redundant = trace.topo.redundant.includes(f.id);
  return [
    sheetHead(f.name, { sub: f.night ? "Lamp" : "Terminal" }),
    f.night ? text(isNight(st) ? "A Lamp, lit tonight: it takes what reaches it." : "A Lamp: it takes only at night. By day its links carry nothing, and what's sent waits where it is.", "lsheet__fight") : null,
    text(`Takes only ${f.accepts.map((r) => PLURAL[r]).join(" and ")}; anything else sent here is lost.${f.accepts.includes("core") ? " Cores cross only Insulated links." : ""}`),
    f.nest ? text((st.nests?.[f.id] || 0) >= NEST_CLEAR ? "A Nest, cleared: its Mites don't come any more." : `A Nest: Mites come out of it. ${NEST_CLEAR} Oil delivered here, over the job, clears it: ${st.nests?.[f.id] || 0} so far.`, "lsheet__fight fsheet__mite") : null,
    text(wants.length ? `This turn: ${wants.join("; ")}.` : "Nothing wanted this turn."),
    redundant ? text("Redundant: two deliveries reach it by routes that share no source and no part. A must-goal here that falls short costs no Stability.", "lsheet__fight fsheet__shape") : null,
    !redundant && isUnlocked(st, "redundancy") && wants.length ? text("Feed it by two routes that share no source and no part, and it becomes Redundant: a must-goal here that falls short then costs no Stability.", "lsheet__text fsheet__forecast") : null,
    linkButtons(site),
  ].filter(Boolean);
}

// An Echo (1.24.0): what it heard last turn, and so sends again this turn.
function echoText(node) {
  const was = st.echo?.[node.uid] || [];
  const copies = was.map((r, k) => (r ? `${RES[r]?.name || r} on beat ${k + 1}` : null)).filter(Boolean);
  return text(copies.length ? `This turn it echoes what it passed last turn: ${andList(copies)}, as copies, besides whatever it passes now.` : "It heard nothing last turn, so it has nothing to echo this turn.", "lsheet__fight fsheet__echo");
}

function sheetPart(site, node) {
  const recipe = recipeOf(st, node);
  const name = nodeName(st, node);
  const what = node.kind === "fold"
    ? `Invention: ${recipeText(recipe)}, in one beat.`
    : KINDS[node.kind].text;
  const inv = node.kind === "fold" ? inventionOf(st, node.inv) : null;
  const primed = node.kind === "catalyst" ? frameAt(ui.beat).primed.includes(site) : false;
  const boostedBy = frameAt(ui.beat).primed.filter((s) => NEIGHBOURS[s].includes(site));
  // Riveted, or held by a riveted link (1.20.0): it stays where it is.
  const down = demolishCheck(st, site);
  const held = node.riveted || st.links.some((l) => l.riveted && (l.from === site || l.to === site)) ? down : null;
  return [
    sheetHead(name, { sub: `Ports ${portsUsed(st, site)}/${PORTS}` }),
    text(what),
    node.kind === "catalyst" ? text(primed ? "It holds a Signal: the parts next to it work twice a beat." : "Waiting for its Signal.", "lsheet__fight") : null,
    held ? text(held, "lsheet__fight fsheet__rivet") : null,
    node.kind === "echo" ? echoText(node) : null,
    wearText(node),
    boostedBy.length && node.kind !== "catalyst" ? text("A Catalyst beside it lets it work twice a beat.", "lsheet__fight") : null,
    inv ? text(`Folded from ${partsText(inv)}.`) : null,
    ...(inv?.wonders || []).map((w) => text(`A Wonder: ${WONDERS[w].name} ${WONDERS[w].mark}. ${WONDERS[w].text}`, "lsheet__fight fsheet__wonder")),
    inv ? actions(button("Rename", () => { ui.mode = "rename"; render(); $("#fold-rename")?.focus(); }, { cls: "button--chip", title: "Give the invention a name of your own." })) : null,
    ...shapesText(site),
    heldText(site),
    linkButtons(site),
    actions(
      KINDS[node.kind]?.still ? null : linkFromButton(site),
      button(`Move ◆${MOVE_COST}`, () => { ui.mode = "move"; ui.sel = { site }; render(); showHint(`Tap an empty site to move the ${name} there.`); },
        { disabled: st.insight < MOVE_COST || Boolean(held), title: held || (st.insight < MOVE_COST ? `Needs ${MOVE_COST} Insight.` : "Move it, with its links, to an empty site.") }),
      button("Take down", () => tryDo(() => commit(demolish(st, site))), { disabled: Boolean(held), title: held || undefined }),
    ),
  ].filter(Boolean);
}

function wearText(node) {
  if (!st.plan.wear || !wears(node)) return null;
  const w = wearOf(st, node);
  const max = wearLimit(node);
  if (isSeized(st, node)) return text(`Seized: Wear ${max} of ${max}. It does nothing until Oil reaches it.`, "lsheet__fight fsheet__wear");
  const after = trace.seized?.includes(Object.keys(st.nodes).find((x) => st.nodes[x] === node)) ? max : trace.wear?.[node.uid] || 0;
  return text(`Wear ${w} of ${max}, and ${after} after this turn as it stands: one more each time it works${node.kind === "fold" ? " (an invention is well made, and lasts twice as long)" : ""}. At ${max} it seizes. Oil reaching it takes its Wear back to nothing.`, "lsheet__text fsheet__wear");
}

// What the network's shape does for a part: a Circuit, a Triad, a Nexus.
const theName = (site) => `the ${placeName(site)}`;
const andList = (list) => (list.length < 2 ? list.join("") : `${list.slice(0, -1).join(", ")} and ${list.at(-1)}`);
function shapesText(site) {
  const t = trace.topo;
  const out = [];
  const circuit = t.circuits.find((c) => c.includes(site));
  if (circuit) {
    const others = circuit.filter((x) => x !== site).map(theName);
    const keeps = st.nodes[site].kind !== "relay";
    out.push(text(`On a Circuit with ${andList(others)}: ${keeps ? "what's left inside it at the end of the turn stays, up to two." : "it closes the loop (a Relay keeps nothing)."}`, "lsheet__fight fsheet__shape"));
  }
  const partners = [...new Set(t.triads.filter((x) => x.includes(site)).flat().filter((x) => x !== site))];
  if (partners.length) out.push(text(`In a Triad with ${andList(partners.map(theName))}: it can work on what waits inside them.`, "lsheet__fight fsheet__shape"));
  const from = trace.frames.findIndex((f) => f.nexus?.includes(site));
  if (from > 0) out.push(text(`A Nexus from beat ${from}: a Charge, a Matter and a Cell source met in its work, so it works twice a beat and its links carry two.`, "lsheet__fight fsheet__shape"));
  if (t.bridges?.includes(site)) out.push(text("A Bridge: it alone joins two networks, each with a source and a terminal, and both feed it. It works twice a beat all turn, and its links carry two.", "lsheet__fight fsheet__shape"));
  const node = st.nodes[site];
  if (node?.kind === "fold" && inventionOf(st, node.inv)?.loop) out.push(text("Folded from a Circuit: what's left inside it at the end of the turn stays, up to two, wherever it stands.", "lsheet__fight fsheet__shape"));
  // A catalysed reaction this turn: two Cells fused into a Core.
  const fused = trace.ops.filter((o) => o.site === site && o.ins.length === 2 && o.ins.every((id) => trace.toks[id] === "cell") && o.outs.length === 1 && trace.toks[o.outs[0]] === "core").length;
  if (fused) out.push(text(`Catalysed: next to the Catalyst it fuses two Cells into a Core (${fused} this turn). Fold it with what feeds it, and the invention keeps the reaction.`, "lsheet__fight fsheet__shape"));
  return out;
}

function partsText(inv) {
  return inv.parts.map((p) => (p.kind === "fold" ? inventionOf(st, p.inv)?.name || "an invention" : KINDS[p.kind].name)).join(" + ");
}

// A name a player types (1.17.0): one short line, saved to the run and
// the Journal.
function nameForm(id, current, onSave) {
  const input = html("input", {
    class: "input fname__input", id, maxlength: String(NAME_MAX), autocomplete: "off", spellcheck: "false",
    enterkeyhint: "done", value: current, "aria-label": "Name",
  });
  const form = html("form", { class: "field-row fname" }, [input, html("button", { type: "submit", class: "button", text: "Save" })]);
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = cleanName(input.value);
    if (!name) {
      showHint("A name needs a letter or two.");
      return;
    }
    onSave(name);
  });
  return form;
}

function sheetRename(site) {
  const node = st.nodes[site];
  const inv = node?.kind === "fold" ? inventionOf(st, node.inv) : null;
  if (!inv) return sheetSite(site);
  return [
    sheetHead(`Rename the ${inv.name}`, { close: false }),
    text(`Up to ${NAME_MAX} letters. The Journal keeps the new name. Not the turn's change, and free.`),
    nameForm("fold-rename", inv.name, (name) => {
      const key = inventionKey(st, inv);
      data = { ...data, journal: renameDiscovery(data.journal, key, name) };
      ui.mode = null;
      commit(renameInvention(st, inv.id, name), { keepSel: true });
      showHint(`Renamed: ${name}.`);
    }),
    actions(button("Cancel", () => { ui.mode = null; render(); })),
  ];
}

function sheetMoving() {
  return [
    sheetHead(`Move the ${placeName(ui.sel.site)}`, { close: false }),
    text(`Tap an empty site. Moving costs ◆${MOVE_COST} and isn't the turn's change: its links, their upgrades and what it holds go with it, and it can still be folded with what it worked with.`),
    actions(button("Cancel", () => { ui.mode = null; render(); })),
  ];
}

function sheetLinking() {
  return [
    sheetHead(`Link from ${placeName(ui.sel.site)}`, { close: false }),
    text("Tap where the link should go. Tokens cross a link in one beat, one a beat."),
    actions(button("Cancel", () => { ui.mode = null; render(); }, { coach: "cancel" })),
  ];
}

function sheetLink(i) {
  const l = st.links[i];
  const outs = outsOf(st, l.from);
  const first = outs[0] === l;
  const chips = [null, ...RES_IDS.filter((r) => resInPlay(st, r))].map((r) => html("button", {
    type: "button", class: "fchip", text: r ? RES[r].name : "Any", "aria-pressed": String(l.filter === r), "data-coach": `filter:${r}`,
    onclick: () => tryDo(() => commit(setFilter(st, i, r), { keepSel: true })),
  }));
  const rev = reverseCheck(st, i);
  const edit = linkEditWhy(st, i);
  const kept = st.charged?.[`${l.from}>${l.to}`]?.length || 0;
  const heavy = resInPlay(st, "alloy") ? (l.up === "reinforced" ? " It carries Alloy, one a beat." : " Alloy is heavy: only a Reinforced link carries it.") : "";
  const about = `${l.up ? `${UPGRADES[l.up].name}: ${UPGRADES[l.up].text}${kept ? ` It's keeping ${kept} for next turn.` : ""}` : "Carries one token a beat."}${heavy}`;
  const order = outs.length > 1 ? `${placeName(l.from)} sends down its ${outs.length} links in turn; this one is ${ordinal(outs.indexOf(l) + 1)}. ` : "";
  const ups = UPGRADE_IDS.filter((u) => offered(u) && u !== l.up).map((u) => {
    const why = upgradeCheck(st, i, u);
    return button(`${UPGRADES[u].name} ◆${UPGRADES[u].cost}`, () => tryDo(() => {
      commit(upgradeLink(st, i, u), { keepSel: true });
      showHint(`${UPGRADES[u].name}: ${UPGRADES[u].text}`);
    }), { disabled: Boolean(why), title: why || UPGRADES[u].text, cls: "button--chip" });
  });
  return [
    sheetHead(`${placeName(l.from)} ${l.up === "twoway" ? "⇄" : "→"} ${placeName(l.to)}`),
    text(order + about),
    l.riveted ? text("Riveted: it can be upgraded, but not removed, reversed, filtered, made to wait, or put first.", "lsheet__fight fsheet__rivet") : null,
    (trace.chewed || []).includes(i) ? text("Chewed by a Mite this turn: it carries nothing. Move it off the Mite's walk, or make it Insulated.", "lsheet__fight fsheet__mite") : null,
    weatherBlocks(st, l) ? text(weatherSites(st).now.kind === "fault" ? "A Fault at one end: it carries nothing this turn." : "In the Storm: it carries nothing this turn unless it's Insulated.", "lsheet__fight fsheet__weather") : null,
    html("div", { class: "fchips", role: "group", "aria-label": "Carries" }, chips),
    text(l.wait ? `It waits: it carries nothing until beat ${l.wait}, so what would go down it goes down the others first.` : "Starts on beat 1. Make it wait to spend what's sent across the turn:", "lsheet__text fsheet__pace"),
    html("div", { class: "fchips", role: "group", "aria-label": "Starts" }, [1, 2, 3].map((b) => html("button", {
      type: "button", class: "fchip", text: `Beat ${b}`, "aria-label": `Start on beat ${b}`, "aria-pressed": String((l.wait || 1) === b),
      onclick: () => tryDo(() => commit(setWait(st, i, b), { keepSel: true })),
    }))),
    ups.length ? text(st.upgraded ? "You've upgraded a link this turn." : "Upgrade it (one link a turn, besides your change):") : null,
    ups.length ? actions(...ups) : null,
    actions(
      outs.length > 1 ? button("Send first", () => tryDo(() => commit(sendFirst(st, i), { keepSel: false })), { disabled: first || Boolean(edit), title: edit || undefined, coach: "first" }) : null,
      button("Reverse", () => tryDo(() => commit(reverseLink(st, i), { keepSel: true })), { disabled: Boolean(rev), title: rev || undefined }),
      button("Remove", () => tryDo(() => commit(removeLink(st, i))), { disabled: Boolean(edit), title: edit || undefined, coach: "unlink" }),
    ),
  ].filter(Boolean);
}

// ---------- The tutorial coach (1.27.0) ----------
// In the tutorial, a way through (coach.js) can be followed a step at a
// time: the coach says what the next step is, marks the site or button to
// tap, can take the step itself, and notices when the network leaves the
// way. It only reads and points; every step is an ordinary action.

const coachRoute = () => (st?.plan.kind === "tutorial" && data.coach ? ROUTE[data.coach] || null : null);
// The network as this turn began: the first undo, or the network itself.
const turnStart = () => history[0] || st;
function coachWhere() {
  const route = coachRoute();
  return route ? whereOnRoute(route, st, turnStart()) : null;
}
function coachStep() {
  const w = coachWhere();
  return w?.at === "on" && !w.done ? coachRoute().turns[w.turn - 1].steps[w.step] : null;
}

// What to tap next for a step, as the board stands: a site, or a button
// marked with `data-coach`.
function coachTarget() {
  if (ui.playing || ui.mode === "ways") return null;
  const w = coachWhere();
  if (w?.at === "on" && w.done) return ui.mode ? { coach: "cancel" } : { coach: "run" };
  const step = coachStep();
  if (!step) return null;
  const [verb, a, b, c] = step;
  const idx = st.links.findIndex((l) => l.from === a && l.to === b);
  if (verb === "fold") {
    if (ui.mode === "fold") {
      const next = a.find((x) => !ui.foldSites.includes(x));
      return next ? { site: next } : { coach: "foldgo" };
    }
    return ui.mode ? { coach: "cancel" } : ui.sel ? { coach: "close" } : { coach: "fold" };
  }
  if (verb === "link" && ui.mode === "link" && ui.sel?.site === a) return { site: b };
  if (ui.mode) return { coach: "cancel" };
  if (verb === "build" || verb === "install") return ui.sel?.site === a ? { coach: `${verb}:${b}` } : { site: a };
  if (verb === "link") return ui.sel?.site === a ? { coach: "linkfrom" } : { site: a };
  // A link's own sheet: Send first, Remove, or a filter.
  if (idx >= 0 && ui.sel?.link === idx) return { coach: verb === "filter" ? `filter:${c}` : verb === "unlink" ? "unlink" : "first" };
  return ui.sel?.site === a ? { coach: `link:${a}>${b}` } : { site: a };
}

// The same target, in words.
function coachTapText(t) {
  if (!t) return "";
  if (t.site) return `Tap the ${placeName(t.site) === "site" ? "marked site" : placeName(t.site)}.`;
  const label = el.root.querySelector(`[data-coach="${CSS.escape(t.coach)}"]`)?.getAttribute("aria-label") || el.root.querySelector(`[data-coach="${CSS.escape(t.coach)}"]`)?.textContent;
  return t.coach === "close" ? "Close this sheet first." : t.coach === "cancel" ? "Cancel this first." : label ? `Tap ${label}.` : "";
}

// Take the next step for the person.
function coachDo() {
  const step = coachStep();
  if (!step) return;
  const [verb, a, b, c] = step;
  if (verb === "fold") {
    ui.mode = "fold";
    ui.foldSites = [...a];
    ui.sel = null;
    return doFold();
  }
  ui.mode = null;
  const idx = st.links.findIndex((l) => l.from === a && l.to === b);
  const next = tryDo(() => {
    switch (verb) {
      case "build": return build(st, a, b);
      case "install": return install(st, a, b);
      case "link": return addLink(st, a, b);
      case "unlink": return removeLink(st, idx);
      case "first": return sendFirst(st, idx);
      case "filter": return setFilter(st, idx, c);
      default: return null;
    }
  });
  if (next) commit(next);
}

function setCoach(id) {
  data = saveFold({ ...data, coach: id });
  ui.mode = null;
  render();
}

function restartOn(id) {
  if (!confirm("Start the tutorial again on this way? This tutorial's turns so far will be lost.")) return;
  data = saveFold({ ...data, coach: id });
  startRun(TUTORIAL);
}

function renderCoach() {
  const on = st?.plan.kind === "tutorial" && st.phase === "play" && !inCampaign();
  el.coach.hidden = !on;
  el.board.querySelector(".fb-coach")?.remove();
  for (const n of el.root.querySelectorAll(".is-coach")) n.classList.remove("is-coach");
  if (!on) return;
  const route = coachRoute();
  const chip = (label, fn, opts = {}) => button(label, fn, { cls: "button--chip", ...opts });
  const ways = (label = "Ways") => chip(label, () => { ui.mode = "ways"; ui.sel = null; render(); }, { coach: "ways" });
  // A line or two of words, a smaller line under it, and a button or two.
  const show = (main, sub, ...buttons) => el.coach.replaceChildren(
    html("div", { class: "fcoach__words" }, [
      html("p", { class: `fcoach__text${main.off ? " is-off" : ""}`, text: main.text || main }),
      sub ? html("p", { class: "fcoach__sub", text: sub }) : null,
    ]),
    html("div", { class: "fcoach__buttons" }, buttons.filter(Boolean)),
  );
  if (!route) return show("Want a hand? Follow a way through, a step at a time.", null, ways("Show me"));
  const w = coachWhere();
  const target = coachTarget();
  if (w.at === "on") {
    const where = w.steps ? `${route.name} · step ${Math.min(w.step + 1, w.steps)} of ${w.steps}` : route.name;
    const sub = (first) => [first, coachTapText(target)].filter(Boolean).join(" · ");
    if (w.done) show(w.steps ? "That's this turn's work. Run the turn." : "Nothing to change this turn. Run it.", sub(route.name), ways());
    else show(stepText(coachStep(), st, turnStart()), sub(where), chip("Do it", coachDo, { coach: "do", title: "Do this step for me" }), ways());
  } else if (w.at === "astray") {
    show({ text: "That isn't a step on this way. Undo to get back on it, or play on your own way.", off: true }, route.name, chip("Undo", undo), ways());
  } else {
    const other = routesAt(turnStart()).find((id) => id !== route.id);
    if (other) show({ text: `This turn began on another way: ${ROUTE[other].name}.`, off: true }, route.name, chip("Follow it", () => setCoach(other)), ways());
    else show({ text: "Your network left this way on an earlier turn. Play on, or start again on it.", off: true }, route.name, chip("Start again", () => restartOn(route.id)), ways());
  }
  // Mark what to tap.
  if (target?.site) {
    const { x, y } = px(target.site);
    make("circle", { class: "fb-coach", cx: x, cy: y, r: 40, "aria-hidden": "true", "data-for": target.site }, el.board);
  } else if (target?.coach) {
    el.root.querySelector(`[data-coach="${CSS.escape(target.coach)}"]`)?.classList.add("is-coach");
  }
}

// The ways through, to choose from, each with what it comes to.
function sheetWays() {
  const current = data.coach;
  const route = coachRoute();
  const note = route && coachWhere()?.at === "on" ? route.turns[st.turn - 1]?.note : null;
  return [
    sheetHead("Ways through the tutorial"),
    note ? html("div", { class: "fways__now" }, [html("p", { class: "fway__name", text: `${route.name}, turn ${st.turn}` }), html("p", { class: "fway__text", text: note })]) : null,
    text("Each of these wins the tutorial. Follow one and the coach marks every tap; you can still do anything yourself, and Undo gets you back on it. No way meets every goal: on turn 3 the Beacon's two Signals use all the Spark and the Quarry give, so the Clinic goes without."),
    html("ul", { class: "fways" }, ROUTES.map((r) => {
      const s = routeSummary(r);
      return html("li", { class: `fway${current === r.id ? " is-current" : ""}` }, [
        html("p", { class: "fway__name", text: r.name }),
        html("p", { class: "fway__text", text: r.text }),
        html("p", { class: "fway__stats", text: `${s.steps} steps · ${s.met} of ${s.goals} goals · ◆${s.insight} at the end · Stability ${s.stability} of ${START.stability}` }),
        actions(button(current === r.id ? "Following" : "Follow this way", () => {
          const where = whereOnRoute(r, st, turnStart());
          if (where.at === "off" && st.turn > 1) return restartOn(r.id);
          setCoach(r.id);
        }, { primary: current !== r.id, disabled: current === r.id, coach: `way:${r.id}` })),
      ]);
    })),
    current ? actions(button("Stop following", () => setCoach(null), { coach: "stop" })) : null,
  ].filter(Boolean);
}

const ordinal = (n) => ["first", "second", "third", "fourth"][n - 1] || `${n}th`;

function sheetFold() {
  const plan = ui.foldSites.length >= 2 ? foldPlan(st, ui.foldSites) : null;
  let status;
  if (!ui.foldSites.length) status = "Tap two or more linked parts that worked together last turn. The first you tap is where the invention goes.";
  else if (!plan) status = `${placeName(ui.foldSites[0])} chosen. Tap the parts it worked with.`;
  else if (plan.ok) status = `Invention: ${recipeText(plan.recipe)}. What passed between them will be gone.`;
  else status = plan.reason;
  return [
    sheetHead("Fold", { close: false }),
    text(status, plan && !plan.ok ? "lsheet__fight is-bad" : "lsheet__text"),
    actions(
      button(plan?.cost ? `Fold ◆${plan.cost}` : "Fold", doFold, { primary: true, disabled: !plan?.ok, coach: "foldgo" }),
      button("Cancel", () => { ui.mode = null; ui.foldSites = []; render(); }, { coach: "cancel" }),
    ),
  ];
}

function doFold() {
  const anchor = ui.foldSites[0];
  const res = tryDo(() => fold(st, ui.foldSites));
  if (!res) return;
  ui.mode = null;
  ui.foldSites = [];
  const disc = recordDiscovery(data.journal, res.state, res.invention, data.runs || 1);
  if (disc.isNew) disc.journal.at(-1).where = runLabel(st);
  data = { ...data, journal: disc.journal };
  commit(res.state, { sound: disc.isNew || res.wonders.length ? "invent" : "fold" });
  // Springworks: the press comes down on the invention.
  const at = px(anchor);
  works?.slam(at.x, at.y, { gold: res.wonders.length > 0 || disc.isNew });
  if (moving()) {
    el.board.querySelector(`[data-site="${anchor}"] .fb-part--fold`)?.animate([
      { transform: "scale(1.45)", filter: "brightness(2.2)" },
      { transform: "scale(0.9)", filter: "brightness(1.3)", offset: 0.45 },
      { transform: "scale(1.04)", offset: 0.75 },
      { transform: "scale(1)", filter: "none" },
    ], { duration: 520, easing: "ease-out" });
  }
  const wonder = res.wonders.length ? ` A Wonder: ${res.wonders.map((w) => `${WONDERS[w].name} ${WONDERS[w].mark}`).join(" and ")}!` : "";
  const dropped = res.dropped ? ` ${res.dropped} link${res.dropped > 1 ? "s" : ""} had no room and went.` : "";
  const merged = res.merged ? ` ${res.merged === 1 ? "Two links" : `${res.merged} pairs of links`} became one Reinforced link${res.merged > 1 ? " each" : ""}.` : "";
  showHint(`${disc.isNew ? "Invented" : "Folded"}: ${res.invention.name}, ${recipeText(res.invention)}.${wonder}${merged}${dropped}`);
}

function sheetOver() {
  const won = st.phase === "won";
  if (inCampaign()) {
    const stars = starsOf(st);
    return [
      sheetHead(won ? `Job done: ${JOB[st.plan.job].name}` : "The job failed", { close: false }),
      won ? starLines(stars) : text(st.plan.masterwork ? "Stability ran out. At Masterwork a job begins again from turn 1." : "Stability ran out. Try again from the start, or from the movement under way."),
      !won && rewinds(st) && !rewindCheck(st) ? rewindOffer() : null,
      actions(button("To the map", () => location.replace("#/fold/campaign"), { primary: true }), button("Play again", () => startJob(st.plan.job, { restart: true }))),
    ];
  }
  return [
    sheetHead(won ? "The run is complete" : "The network failed", { close: false }),
    text(won ? "Your inventions are in the Journal for good." : "Stability ran out. Your inventions are in the Journal for good."),
    actions(button("New run", () => startRun(seededPlan()), { primary: true }), button("Journal", () => location.replace("#/fold"))),
  ];
}

// ---------- Running a turn ----------

function runTheTurn() {
  if (ui.playing) return;
  ui.sel = null;
  ui.mode = null;
  // Springworks: wind the mainspring first, three clicks of the ratchet.
  const go = (fn) => {
    if (!works || !moving()) return fn();
    ui.playing = true;
    render();
    works.wind(3, () => { ui.playing = false; fn(); });
  };
  go(() => playPreview(() => {
    const before = st;
    const r = runTurn(st);
    st = r.state;
    history = [];
    if (inCampaign()) {
      // A job's stars are kept with its best; a movement that begins is
      // where it can be begun again.
      const had = pagesFound(progressOf(data.campaign));
      if (st.phase === "won") data = { ...data, campaign: recordJob(data.campaign, st.plan.job, starsOf(st), masterStar(st)) };
      pagesNew = pagesFound(progressOf(data.campaign)).filter((id) => !had.includes(id));
      if (st.phase === "play" && !st.plan.masterwork && movementStart(st.plan, st.turn) === st.turn) data = { ...data, campaign: { ...data.campaign, checkpoint: st } };
    } else if (st.phase !== "play") data = addRecord({ ...data, wins: (data.wins || 0) + (st.phase === "won" ? 1 : 0) }, st, st.phase);
    persist();
    refresh();
    showResult(before, r);
    const cues = turnCues(r, turnDef(before).goals, shieldedGoals(before, r.trace, r.met), st.phase);
    cue(cues);
    works?.result(st.phase === "won" ? "won" : st.phase === "lost" ? "lost" : cues.includes("missed") ? "missed" : "ok");
  }));
}

// The stars of a finished job, each with what it asks.
function starLines(stars) {
  const job = JOB[st.plan.job];
  const words = ["Finish the job", ...job.stars.map((x) => x.text)];
  const had = data.campaign.jobs[job.id]?.got || [];
  const lines = words.map((w, k) => html("li", { class: stars[k] ? "is-got" : had[k] ? "is-had" : "" }, [
    html("span", { class: "fcamp__star", "aria-hidden": "true", text: stars[k] ? "★" : "☆" }),
    html("span", { text: `${w}${!stars[k] && had[k] ? " (earned before)" : ""}` }),
  ]));
  // At Masterwork (1.25.0): the engraved star, for every star at once.
  if (st.plan.masterwork) {
    const got = masterStar(st);
    const before = data.campaign.jobs[job.id]?.master;
    lines.push(html("li", { class: `fcamp__master${got ? " is-got" : before ? " is-had" : ""}` }, [
      html("span", { class: "fcamp__star", "aria-hidden": "true", text: got || before ? "✪" : "○" }),
      html("span", { text: `Masterwork: every star at once${!got && before ? " (engraved before)" : got ? ", engraved" : ""}` }),
    ]));
  }
  return html("ul", { class: "fcamp__stars fcamp__stars--result" }, lines);
}

function showResult(before, r) {
  const goals = turnDef(before).goals;
  el.resultTitle.textContent = inCampaign() && st.phase !== "play"
    ? (st.phase === "won" ? `Job done: ${JOB[st.plan.job].name}` : "The job failed")
    : st.phase === "won" ? "The Grand Work stands" : st.phase === "lost" ? "The network failed" : `Turn ${before.turn} done`;
  const shield = shieldedGoals(before, r.trace, r.met);
  const items = goals.map((g, i) => html("li", { class: r.met[i] ? "is-ok" : "", text: `${cap(goalText(before, g))}${r.met[i] ? (g.keep && g.keep.k < g.keep.of ? " (kept up: keep going)" : ` (+◆${g.reward})`) : g.keep ? " (slipped)" : shield[i] ? " (shielded: Redundant, no Stability lost)" : g.must ? " (−1 Stability)" : ""}` }));
  if (!goals.length) items.push(html("li", { class: "is-note", text: "Nothing was asked." }));
  // The Steamworks' own lines: a burst, the gauge, and Steam lost.
  for (const id of r.burst || []) {
    const f = before.plan.features.find((x) => x.id === id);
    items.push(html("li", { class: "", text: `The ${f.name} burst (−1 Stability). It's cold next turn.` }));
  }
  for (const f of before.plan.features.filter((x) => x.boiler && !(r.burst || []).includes(x.id))) {
    const p = pressureOf(st, f.id);
    if (p > 0 || pressureOf(before, f.id) > 0) items.push(html("li", { class: "is-note", text: `${f.name}: Pressure ${p} of ${BURST}.` }));
  }
  // Lantern Row's own lines: Fine work, Lamps, Wear.
  const fineN = r.trace.delivered.filter((d) => d.fine).length;
  if (fineN) items.push(html("li", { class: "is-ok", text: `Fine deliveries: ${fineN}, each counted twice.` }));
  if (r.trace.seized?.length) items.push(html("li", { class: "", text: `Seized for want of Oil: ${andList([...new Set(r.trace.seized)].map(theName))}.` }));
  if (r.trace.oiled?.length) items.push(html("li", { class: "is-note", text: `Oiled: ${r.trace.oiled.length}.` }));
  const steamLost = r.trace.lost.filter((x) => x.fleeting).length;
  if (steamLost) items.push(html("li", { class: "is-note", text: `Steam lost on the way: ${steamLost}.` }));
  // The campaign's own lines: the Stalls' takings and an Order Book.
  if (r.sold) items.push(html("li", { class: "is-ok", text: `The stalls paid ◆${r.sold}.` }));
  for (const p of r.books || []) {
    if (p.filled) items.push(html("li", { class: "is-ok", text: `Order book filled: ${p.book.name} (+◆${p.book.reward}).` }));
    else if (p.failed) items.push(html("li", { class: "", text: `Order book missed: ${p.book.name}, ${p.now} of ${p.book.n}${p.book.must ? " (−1 Stability)" : ""}.` }));
    else if (p.add) items.push(html("li", { class: "is-note", text: `Order book: ${p.book.name}, ${p.now} of ${p.book.n}.` }));
  }
  if (inCampaign() && st.phase !== "play") {
    el.resultList.replaceChildren(...items);
    if (st.phase === "won") {
      el.resultList.append(html("li", { class: "is-note fresult__stars" }, [starLines(starsOf(st))]));
      for (const id of pagesNew) el.resultList.append(html("li", { class: "is-ok fresult__page", text: `❡ A Ledger page: ${LEDGER.find((p) => p.id === id).title}. It's in the Journal.` }));
    } else el.resultList.append(html("li", { class: "is-note", text: "Stability ran out." }));
    el.resultNext.textContent = st.phase === "won" ? "To the map" : "Try again";
    el.resultHome.textContent = st.phase === "won" ? "Play again" : "To the map";
    el.resultHome.hidden = false;
    const cp = data.campaign.checkpoint;
    el.resultMore.hidden = !(st.phase === "lost" && !st.plan.masterwork && cp && cp.turn > 1);
    el.result.hidden = false;
    el.resultNext.focus();
    return;
  }
  el.resultMore.hidden = true;
  el.resultHome.textContent = "Journal";
  if (st.phase === "play") {
    const e = turnDef(st).event;
    if (e?.kind === "windfall") items.push(html("li", { class: "is-note", text: "Windfall: +◆2 as the next turn begins." }));
    if (e?.kind === "respite") items.push(html("li", { class: "is-note", text: "Respite: a point of Stability back as the next turn begins." }));
    if (st.lastRun?.ops.length) items.push(html("li", { class: "is-note", text: "What worked can now be folded." }));
  } else {
    const rec = data.history[0];
    items.push(html("li", { class: "is-note", text: `Goals met: ${rec.met} of ${rec.goals}. Insight left: ◆${rec.insight}.` }));
    if (rec.inventions.length) items.push(html("li", { class: "is-note", text: `Invented: ${rec.inventions.join(", ")}.` }));
  }
  el.resultList.replaceChildren(...items);
  el.resultNext.textContent = st.phase === "play" ? "Next turn" : "New run";
  el.resultHome.hidden = st.phase === "play";
  el.result.hidden = false;
  el.resultNext.focus();
}

// A fresh seed: randomness is fine here, outside the rules.
function freshSeed() {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0] % SEED_LIMIT;
}

const seededPlan = (seed = freshSeed()) => generateRun(seed);

// Begin a run on `plan`. A run still under way is recorded as abandoned.
function beginRun(plan) {
  if (data.run && data.run.phase === "play" && data.run.log.length) data = addRecord(data, data.run, "abandoned");
  data = saveFold({ ...data, run: newRun(plan), runs: (data.runs || 0) + 1 });
  return data.run;
}

// A campaign job on the board (1.20.0): the one under way, the job from its
// start, or the Grand Work's movement under way from its start.
function startJob(id, { restart = false, movement = false } = {}) {
  data = loadFold();
  const c = data.campaign;
  let run = c.run;
  let checkpoint = c.checkpoint;
  if (movement && checkpoint && run && checkpoint.plan.job === id && !run.plan.masterwork) run = structuredClone(checkpoint);
  else if (restart || !run || run.plan.job !== id || run.phase !== "play") {
    // Masterwork (1.25.0), once the story is told: less Stability, no
    // assist, and no movement to begin again.
    const master = c.masterwork && masterworkOpen(progressOf(c));
    run = newRun(jobPlan(id, master ? { masterwork: true } : { assist: c.assist }));
    checkpoint = master ? null : run;
  }
  data = saveFold({ ...data, campaign: { ...c, run, checkpoint } });
  if (location.hash !== "#/fold/job") {
    location.hash = "#/fold/job";
    return;
  }
  st = data.campaign.run;
  history = [];
  ui = fresh();
  el.result.hidden = true;
  refresh();
  works?.mode("idle");
}

function startRun(plan) {
  st = beginRun(plan);
  history = [];
  ui = fresh();
  el.result.hidden = true;
  refresh();
  works?.mode("idle");
}

// ---------- Input ----------

function onBoardClick(event) {
  if (ui.playing || st.phase !== "play") return;
  if (ui.mode === "ways") ui.mode = null; // the board, tapped, closes the ways sheet
  const siteEl = event.target.closest("[data-site]");
  const linkEl = event.target.closest("[data-link]");
  if (siteEl) return tapSite(siteEl.dataset.site);
  if (linkEl && !ui.mode) {
    ui.sel = { link: Number(linkEl.dataset.link) };
    return render();
  }
  if (ui.mode) return;
  ui.sel = null;
  render();
}

function tapSite(site) {
  if (ui.mode === "link") {
    const from = ui.sel.site;
    if (site === from) {
      ui.mode = null;
      return render();
    }
    const why = linkCheck(st, from, site);
    if (why) return showHint(why);
    ui.mode = null;
    commit(addLink(st, from, site), { keepSel: true });
    return showHint(`${placeName(from)} → ${placeName(site)}`);
  }
  if (ui.mode === "move") {
    const from = ui.sel.site;
    ui.mode = null;
    if (site === from) return render();
    const why = moveCheck(st, from, site);
    if (why) {
      ui.mode = "move";
      return showHint(why);
    }
    const name = placeName(from);
    commit(move(st, from, site), { keepSel: true });
    ui.sel = { site };
    render();
    return showHint(`Moved the ${name}.`);
  }
  if (ui.mode === "fold") {
    const i = ui.foldSites.indexOf(site);
    if (i >= 0) ui.foldSites.splice(i, 1);
    else if (st.nodes[site]) ui.foldSites.push(site);
    else showHint("Only parts you built can be folded.");
    return render();
  }
  ui.sel = ui.sel?.site === site ? null : { site };
  render();
}

function undo() {
  if (!history.length || ui.playing) return;
  st = history.pop();
  ui.sel = null;
  ui.mode = null;
  ui.foldSites = [];
  persist();
  refresh();
}

// ---------- Home view and Journal ----------

function play(plan) {
  beginRun(plan);
  location.hash = "#/fold/play";
}

const RESULT = { won: "Complete", lost: "Failed", abandoned: "Abandoned" };

function renderHome() {
  data = loadFold();
  const run = data.run;
  const card = html("div", { class: "card card--accent fold-run" });
  if (run && run.phase === "play") {
    card.append(
      html("h3", { class: "card__title", text: `${runLabel(run)} · Turn ${run.turn} of ${run.plan.turns.length}` }),
      html("p", { class: "card__text", text: `${run.plan.turns[run.turn - 1].name}. ◆ ${run.insight} Insight, Stability ${run.stability} of ${START.stability}.` }),
      html("div", { class: "button-row" }, [
        html("a", { class: "button", href: "#/fold/play", text: "Continue" }),
        button("Abandon", () => {
          if (!confirm("Abandon this run? Its network will be lost; the Journal stays.")) return;
          data = saveFold({ ...(run.log.length ? addRecord(data, run, "abandoned") : data), run: null });
          renderHome();
        }),
      ]),
    );
  } else {
    const done = data.history.length || data.runs;
    card.append(
      html("h3", { class: "card__title", text: "Start a run" }),
      html("p", { class: "card__text", text: done
        ? `Each run is made from a seed: 12 to 20 turns, with events and a Grand Work at the end. Runs: ${data.runs}, complete: ${data.wins}.`
        : "New to Fold? The tutorial is eight turns that teach each idea. Runs are made from a seed: 12 to 20 turns, with events and a Grand Work at the end." }),
      html("div", { class: "button-row" }, [
        button("New run", () => play(seededPlan()), { primary: Boolean(done) }),
        button("Tutorial", () => play(TUTORIAL), { primary: !done }),
      ]),
    );
    const input = html("input", {
      class: "input fold-seed__input", id: "fold-seed", maxlength: "6", autocomplete: "off", autocapitalize: "characters",
      spellcheck: "false", enterkeyhint: "go", placeholder: "ABC234", "aria-label": "Seed",
    });
    const form = html("form", { class: "field-row fold-seed" }, [input, html("button", { type: "submit", class: "button button--ghost", text: "Play seed" })]);
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const seed = parseSeed(input.value);
      if (seed === null) {
        toastHint("A seed is six letters and digits.");
        return;
      }
      play(seededPlan(seed));
    });
    card.append(html("p", { class: "card__text card__text--small", text: "Or play a seed again:" }), form);
  }
  el.runCard.replaceChildren(card, dailyCard(run));
  el.campaignCard?.replaceChildren(campaignCard());
  renderLook();
  renderStyle();
  renderHistory();
  renderJournal();
}

// The campaign (1.20.0): where the tale has got to, and the way in.
function campaignCard() {
  const sum = campaignSummary(data);
  const run = data.campaign.run?.phase === "play" ? data.campaign.run : null;
  const status = run
    ? `Under way: ${JOB[run.plan.job].name}, turn ${run.turn} of ${run.plan.turns.length}.`
    : sum.next ? `Next: ${sum.next.name}.` : "Every job open so far is done.";
  return html("div", { class: "card card--accent fold-campaign", id: "fold-campaign-entry" }, [
    html("h3", { class: "card__title", text: "Campaign: The Regulator" }),
    html("p", { class: "card__text", text: `Hand-made jobs for the people of Coilhaven, each with three stars to earn, and a new idea every few jobs. The whole tale, from the Prologue to the Belltower: ${sum.total} jobs. ★ ${sum.stars} of ${STARS_MAX}. ${status}` }),
    html("div", { class: "button-row" }, [
      html("a", { class: "button", href: "#/fold/campaign", text: sum.stars || run ? "Open the map" : "Begin the campaign" }),
      run ? html("a", { class: "button button--ghost", href: "#/fold/job", text: "Continue the job" }) : null,
    ].filter(Boolean)),
  ]);
}

// Today's run: one seed a day for everyone, worked out from the date. The
// first finish is the day's result; it can be played again for fun.
function dailyCard(run) {
  const day = today();
  const seed = dailySeed(day);
  const res = data.daily?.[day];
  const streak = dailyStreak(data.daily, day);
  const playing = run?.phase === "play" && run.plan.daily === day;
  const status = res
    ? `${res.result === "won" ? "Complete" : "Failed"}: ${res.met} of ${res.goals} goals, ◆${res.insight}.${streak > 1 ? ` Won ${streak} days in a row.` : ""}`
    : playing ? `Under way: turn ${run.turn} of ${run.plan.turns.length}.`
      : `Not played yet.${streak ? ` Won ${streak} day${streak > 1 ? "s" : ""} in a row: keep it going.` : ""}`;
  const start = () => {
    if (run?.phase === "play" && !confirm("Start today's run? The run under way will be abandoned.")) return;
    play(dailyPlan(day));
  };
  return html("div", { class: "card fold-daily", id: "fold-daily" }, [
    html("h3", { class: "card__title", text: `Today's run · ${dayLabel(day)}` }),
    html("p", { class: "card__text", text: `Seed ${seedCode(seed)}, the same for everyone today, and it needs no connection. ${status}` }),
    html("div", { class: "button-row" }, [
      playing ? html("a", { class: "button", href: "#/fold/play", text: "Continue" })
        : button(res ? "Play again" : "Play today's run", start, { primary: !res && !(run?.phase === "play") }),
    ]),
    res ? html("p", { class: "card__text card__text--small", text: "Your first finish is the day's result; playing again doesn't change it." }) : null,
  ].filter(Boolean));
}

// ---------- The look ----------

// In the Laws look, every word Fold shows goes through say(): text as it is
// drawn (a MutationObserver sees each change before it is painted), titles
// and aria-labels. The words it was written with are kept, so switching
// back restores them. say() leaves its own words alone, so its changes
// settle at once.
const ATTRS = ["title", "aria-label"];
const spoken = new WeakMap(); // text node or element → what it said before
let lookObserver = null;

function speakNode(node) {
  if (node.nodeType === Node.TEXT_NODE) {
    const was = node.nodeValue;
    const now = say(was);
    if (now !== was) {
      spoken.set(node, was);
      node.nodeValue = now;
    }
    return;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return;
  const els = [node, ...node.querySelectorAll("[title], [aria-label]")];
  for (const e of els) speakAttrs(e);
  const walk = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
  for (let t = walk.nextNode(); t; t = walk.nextNode()) speakNode(t);
}

function speakAttrs(e) {
  for (const a of ATTRS) {
    const was = e.getAttribute?.(a);
    if (!was) continue;
    const now = say(was);
    if (now === was) continue;
    spoken.set(e, { ...(spoken.get(e) || {}), [a]: was });
    e.setAttribute(a, now);
  }
}

function unspeak(root) {
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let t = walk.nextNode(); t; t = walk.nextNode()) {
    if (spoken.has(t)) t.nodeValue = spoken.get(t);
  }
  for (const e of [root, ...root.querySelectorAll("[title], [aria-label]")]) {
    const was = spoken.get(e);
    if (was) for (const [a, v] of Object.entries(was)) e.setAttribute(a, v);
  }
}

const lookRoots = () => [el.home, el.root, el.guide, el.campaign].filter(Boolean);

function applyLook() {
  const laws = data.look === "laws";
  document.documentElement.dataset.foldLook = laws ? "laws" : "engineering";
  lookObserver?.disconnect();
  lookObserver = null;
  if (!laws) {
    lookRoots().forEach(unspeak);
    return;
  }
  lookRoots().forEach(speakNode);
  lookObserver = new MutationObserver((records) => {
    for (const r of records) {
      if (r.type === "childList") r.addedNodes.forEach(speakNode);
      else if (r.type === "characterData") speakNode(r.target);
      else if (r.type === "attributes") speakAttrs(r.target);
    }
  });
  for (const root of lookRoots()) {
    lookObserver.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
}

function renderLook() {
  if (!el.look) return;
  el.look.replaceChildren(...LOOK_IDS.map((id) => html("button", {
    type: "button", class: `button${data.look === id ? "" : " button--ghost"} fold-look__opt`, "aria-pressed": String(data.look === id), text: LOOKS[id].name, title: LOOKS[id].text,
    onclick: () => {
      data = saveFold({ ...loadFold(), look: id });
      applyLook();
      renderLook();
    },
  })));
}

// The home view has no hint bar: say it on the seed field instead.
function toastHint(message) {
  const input = $("#fold-seed");
  input?.setCustomValidity(message);
  input?.reportValidity();
  input?.addEventListener("input", () => input.setCustomValidity(""), { once: true });
}

function renderHistory() {
  const box = el.history;
  if (!box) return;
  box.closest(".card").hidden = !data.history.length;
  box.replaceChildren(html("ul", { class: "fhistory" }, data.history.map((r) => {
    const name = r.kind === "tutorial" ? "Tutorial" : r.daily ? `Daily ${dayLabel(r.daily)} (${seedCode(r.seed)})` : seedCode(r.seed);
    const again = r.kind === "seeded" && r.seed !== null
      ? button("Play again", () => {
        if (data.run?.phase === "play" && !confirm("Start this seed again? The run under way will be abandoned.")) return;
        play(seededPlan(r.seed));
      }, { cls: "button--chip" })
      : null;
    return html("li", { class: `fhistory__item is-${r.result}` }, [
      html("div", { class: "fhistory__text" }, [
        html("strong", { text: `${name} · ${RESULT[r.result]}` }),
        html("span", { class: "fhistory__meta", text: `Turn ${r.turn} of ${r.length} · ${r.met}/${r.goals} goals · ◆${r.insight}${r.inventions.length ? ` · ${r.inventions.length} invented` : ""}` }),
      ]),
      again,
    ]);
  })));
}

// An invention's ancestry, drawn as a tree: the invention at the top, the
// parts it was folded from below, and folded parts opened out in turn.
function ancestry(entry, byKey) {
  const SVGNS = SVG;
  const grow = (e, depth) => ({
    label: e.name, fold: true,
    kids: e.parts.map((p) => (p.kind === "fold" && byKey.has(p.sub) && depth < 3
      ? grow(byKey.get(p.sub), depth + 1)
      : { label: p.kind === "fold" ? "Invention" : KINDS[p.kind].name, fold: p.kind === "fold", kind: p.kind, kids: [] })),
  });
  const root = grow(entry, 0);
  let leaf = 0;
  let deepest = 0;
  const place = (n, depth) => {
    n.depth = depth;
    deepest = Math.max(deepest, depth);
    if (!n.kids.length) n.x = leaf++;
    else {
      n.kids.forEach((k) => place(k, depth + 1));
      n.x = (n.kids[0].x + n.kids.at(-1).x) / 2;
    }
  };
  place(root, 0);
  const W = 92;
  const H = 62;
  const width = Math.max(1, leaf) * W;
  const height = (deepest + 1) * H;
  const svg = document.createElementNS(SVGNS, "svg");
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.setAttribute("class", "ftree");
  svg.setAttribute("role", "img");
  const names = [];
  const pos = (n) => ({ x: n.x * W + W / 2, y: n.depth * H + 22 });
  const walk = (n) => {
    const p = pos(n);
    names.push(n.label);
    for (const k of n.kids) {
      const q = pos(k);
      make("path", { class: "ftree__edge", d: `M${p.x} ${p.y + 14}C${p.x} ${p.y + 34} ${q.x} ${q.y - 34} ${q.x} ${q.y - 14}` }, svg);
      walk(k);
    }
    const g = make("g", { class: `ftree__node${n.fold ? " is-fold" : ""}`, transform: `translate(${p.x} ${p.y})` }, svg);
    if (n.fold) make("path", { class: "ftree__shape", d: hexPath(14) }, g);
    else {
      make("circle", { class: "ftree__shape", r: 12 }, g);
      if (MARKS[n.kind]) make("path", { class: "ftree__mark", d: MARKS[n.kind], transform: "scale(0.7)" }, g);
    }
    make("text", { class: "ftree__label", y: 30 }, g).textContent = n.label;
  };
  walk(root);
  svg.setAttribute("aria-label", `${entry.name}, folded from ${names.slice(1).join(", ")}`);
  svg.style.setProperty("max-width", `${width * 1.1}px`);
  return svg;
}

// The Wonders (1.18.0; the Heartspring, 1.24.0), found or not: how to earn the ones still to find.
function wonderList() {
  const found = new Set(wondersFound(data.journal));
  return html("div", { class: "fwonders" }, [
    html("p", { class: "card__text card__text--small fwonders__head", text: `Wonders: ${found.size} of ${WONDER_IDS.length}` }),
    html("ul", { class: "fwonders__list" }, WONDER_IDS.map((w) => html("li", { class: `fwonder${found.has(w) ? " is-found" : ""}` }, [
      html("span", { class: "fwonder__mark", "aria-hidden": "true", text: found.has(w) ? WONDERS[w].mark : "?" }),
      html("span", {}, [
        html("strong", { text: WONDERS[w].name }),
        html("span", { class: "fwonder__how", text: ` ${found.has(w) ? `${WONDERS[w].text} Found: ${data.journal.find((e) => e.wonders?.includes(w)).name}.` : `${WONDERS[w].how}${WONDERS[w].campaign ? " Only the campaign's last Grand Work makes one." : ""}`}` }),
      ]),
    ]))),
  ]);
}

// The Ledger (1.26.0): Master Vance's twenty pages, by act, once the
// campaign has begun.
function ledgerJournal() {
  if (!Object.keys(data.campaign.jobs).length) return null;
  const prog = progressOf(data.campaign);
  return html("div", { class: "fjournal__ledger", id: "fold-ledger" }, [
    html("p", { class: "card__text card__text--small fwonders__head", text: `The Ledger: ${pagesFound(prog).length} of ${LEDGER.length} pages` }),
    html("p", { class: "card__text card__text--small", text: "Master Vance's notes, from the campaign's side jobs and from each Grand Work at three stars." }),
    ...ACTS.filter((a) => LEDGER.some((p) => p.act === a.id)).flatMap((a) => [
      html("p", { class: "fledger__act", text: a.place }),
      ledgerList(LEDGER.filter((p) => p.act === a.id), prog),
    ]),
  ]);
}

function renderJournal() {
  if (!data.journal.length) {
    el.journal.replaceChildren(html("p", { class: "card__text", text: "Nothing yet. Fold two parts that worked together, and the invention is written here." }), wonderList(), ...[ledgerJournal()].filter(Boolean));
    return;
  }
  const byKey = new Map(data.journal.map((e) => [e.key, e]));
  el.journal.replaceChildren(...[ledgerJournal()].filter(Boolean), wonderList(), html("ul", { class: "fjournal" }, data.journal.map((e) => html("li", { class: `fjournal__item${e.wonders?.length ? " is-wonder" : ""}` }, [
    html("details", {}, [
      html("summary", {}, [
        html("strong", { text: e.name }),
        html("span", { class: "fjournal__meta", text: ` ${recipeText(e)}${e.loop ? " ↻" : ""}${(e.wonders || []).map((w) => ` ${WONDERS[w].mark}`).join("")}` }),
      ]),
      html("div", { class: "fjournal__body" }, [
        ancestry(e, byKey),
        ...(e.wonders || []).map((w) => html("p", { class: "card__text card__text--small fjournal__wonder", text: `A Wonder: ${WONDERS[w].name}. ${WONDERS[w].text}` })),
        e.loop ? html("p", { class: "card__text card__text--small", text: "Folded from a Circuit: it keeps up to two leftovers, wherever it stands." }) : null,
        html("p", { class: "card__text card__text--small", text: `First folded on turn ${e.turn} of ${e.where === "Tutorial" ? "the tutorial" : e.where || `run ${e.run}`}.` }),
        nameForm(`fold-jname-${data.journal.indexOf(e)}`, e.name, (name) => {
          data = saveFold({ ...data, journal: renameDiscovery(data.journal, e.key, name) });
          renderJournal();
          toastHint(`Renamed: ${name}.`);
        }),
      ]),
    ]),
  ]))));
}

// ---------- The guide ----------
// A sheet over everything, opened from the home view, the board's ? button
// or a tutorial turn. Its worked examples are run with the real rules
// (guide.js) and drawn like the board.

let guideReturn = null; // where focus goes back to
let guideInert = [];

// Text with **bold** in it, as nodes.
function rich(t) {
  return t.split(/\*\*(.+?)\*\*/).map((part, i) => (i % 2 ? html("strong", { text: part }) : document.createTextNode(part)));
}

function openGuide(topic = null) {
  guideReturn = document.activeElement;
  if (!el.guideBody.childElementCount) renderGuide();
  el.guide.hidden = false;
  document.body.classList.add("in-guide");
  // Everything behind the guide is out of reach until it closes.
  guideInert = [...document.body.children].filter((n) => n !== el.guide && !n.inert && n.id !== "toast");
  guideInert.forEach((n) => (n.inert = true));
  const target = topic && el.guideBody.querySelector(`#fold-guide-${topic}`);
  el.guideBody.scrollTop = 0;
  if (target) target.scrollIntoView({ block: "start" });
  (target?.querySelector("h3") || el.guide.querySelector(".fguide__close")).focus({ preventScroll: true });
}

function closeGuide() {
  if (el.guide.hidden) return;
  el.guide.hidden = true;
  document.body.classList.remove("in-guide");
  guideInert.forEach((n) => (n.inert = false));
  guideInert = [];
  if (guideReturn?.isConnected) guideReturn.focus({ preventScroll: true });
}

function renderGuide() {
  el.guideToc.replaceChildren(...GUIDE.map((sec) => html("a", {
    class: "fchip fguide__chip", href: `#fold-guide-${sec.id}`, text: sec.title,
    onclick: (e) => {
      e.preventDefault();
      el.guideBody.querySelector(`#fold-guide-${sec.id}`).scrollIntoView({ block: "start", behavior: reduceMotion.matches ? "auto" : "smooth" });
    },
  })));
  el.guideBody.replaceChildren(...GUIDE.map((sec) => html("section", {
    class: "fguide__section", id: `fold-guide-${sec.id}`, "aria-labelledby": `fold-guide-${sec.id}-title`,
  }, [
    html("h3", { class: "fguide__title", id: `fold-guide-${sec.id}-title`, tabindex: "-1", text: sec.title }),
    ...sec.blocks.map(guideBlock),
  ])));
}

function guideBlock(b) {
  if (b.p) return html("p", { class: "fguide__p" }, rich(b.p));
  if (b.h) return html("h4", { class: "fguide__h", text: b.h });
  if (b.list) return html("ul", { class: "fguide__list" }, b.list.map((t) => html("li", {}, rich(t))));
  if (b.steps) return html("ol", { class: "fguide__list fguide__list--steps" }, b.steps.map((t) => html("li", {}, rich(t))));
  if (b.table) {
    return html("div", { class: "fguide__table-wrap" }, [html("table", { class: "fguide__table" }, [
      html("thead", {}, [html("tr", {}, b.table.head.map((t) => html("th", { scope: "col", text: t })))]),
      html("tbody", {}, b.table.rows.map((r) => html("tr", {}, r.map((t, i) => html(i ? "td" : "th", i ? {} : { scope: "row" }, rich(t)))))),
    ])]);
  }
  if (b.example) return guideExample(EXAMPLES[b.example]);
  if (b.shape) return guideShape(SHAPES[b.shape]);
  return null;
}

// A shape example: the network as it runs, with the shape drawn, and in
// words what it would do without that shape.
function guideShape(ex) {
  const r = runShape(ex);
  const kept = Object.entries(r.result.state.held).flatMap(([site, list]) => list.map((res) => `${RES[res].name} in the ${placeName(site, r.st)}`));
  const notes = [deliveredText(r.st, r.trace)];
  if (kept.length) notes.push(`Kept for next turn: ${kept.join(", ")}.`);
  if (r.result.shielded) notes.push(`Missed must-goals shielded: ${r.result.shielded}. Stability lost: ${r.result.loss}.`);
  return html("div", { class: "fguide__example fguide__example--shape" }, [
    html("h4", { class: "fguide__h", text: `Example: ${ex.title}` }),
    html("figure", { class: "fguide__fig" }, [
      miniBoard(r.st, r.trace, [], ex.title),
      html("figcaption", {}, [...rich(ex.text), " ", html("span", { class: "fguide__delivered", text: notes.join(" ") })]),
    ]),
    html("p", { class: "fguide__p fguide__without" }, rich(ex.without)),
  ]);
}

const deliveredText = (run, tr) => {
  if (!tr.delivered.length) return "Nothing is delivered.";
  const name = (id) => run.plan.features.find((f) => f.id === id)?.name;
  return `Delivered: ${tr.delivered.map((d) => `${RES[d.res].name} to the ${name(d.at)} in beat ${d.beat}`).join(", ")}.`;
};

function guideExample(ex) {
  const r = runExample(ex);
  const fig = (label, run, tr, note, foldSites = []) => html("figure", { class: "fguide__fig" }, [
    miniBoard(run, tr, foldSites, `${ex.title}, ${label.toLowerCase()}`),
    html("figcaption", {}, [html("strong", { text: `${label}. ` }), ...rich(note), " ", html("span", { class: "fguide__delivered", text: deliveredText(run, tr) })]),
  ]);
  if (!r.ok) return html("div", { class: "fguide__example" }, [html("h4", { class: "fguide__h", text: ex.title }), html("p", { class: "fguide__p", text: r.reason })]);
  return html("div", { class: "fguide__example" }, [
    html("h4", { class: "fguide__h", text: `Example: ${ex.title}` }),
    fig("Before", r.before, r.beforeTrace, ex.before, ex.fold),
    html("p", { class: "fguide__recipe" }, [
      html("span", { text: `Fold ${ex.fold.length} parts (◆${r.cost}) → ` }),
      html("strong", { text: r.invention.name }),
      html("span", { text: `: ${recipeText(r.recipe)}` }),
    ]),
    fig("After", r.after, r.afterTrace, ex.after),
  ]);
}

// A small, still copy of the board for the guide: only the fixtures in use,
// the parts, the links, and a numbered badge on each part to be folded.
function miniBoard(run, tr, foldSites, label) {
  const { w, h } = boardBox(run);
  const svg = make("svg", { class: "fold__board fguide__board", viewBox: `0 0 ${w} ${h}`, role: "img", "aria-label": label });
  const used = new Set(run.links.flatMap((l) => [l.from, l.to]));
  drawLinks(make("g", { class: "fb-links" }, svg), run, { topo: tr.topo });
  const frame = tr.frames[tr.frames.length - 1];
  const boosted = new Set(frame.primed.flatMap((s) => NEIGHBOURS[s]));
  for (const site of boardSites(run)) {
    const { x, y } = px(site.id);
    const g = make("g", { class: "fb-site", "data-site": site.id, transform: `translate(${x} ${y})` }, svg);
    const f = run.plan.features.find((k) => k.site === site.id);
    const node = run.nodes[site.id];
    if (f && used.has(site.id)) {
      g.classList.add(`is-${f.kind}`);
      if (f.kind === "source") {
        make("circle", { class: "fb-source__ring", r: R + 4 }, g);
        make("circle", { class: "fb-source", r: R - 2 }, g);
        glyph(f.res, 9, g);
      } else {
        make("rect", { class: "fb-terminal", x: -R, y: -R, width: R * 2, height: R * 2, rx: 7 }, g);
        glyph(f.accepts[0], 8, g);
        if (tr.topo.redundant.includes(f.id)) shieldMark(g);
      }
      make("text", { class: "fb-label", y: f.kind === "source" ? -R - 9 : R + 19 }, g).textContent = f.name;
    } else if (node) {
      drawPart(g, node, frame, boosted, run, tr.topo);
      if (node.kind !== "fold") make("text", { class: "fb-label fb-label--small", y: R + 17 }, g).textContent = KINDS[node.kind].name;
    } else if (!f) {
      make("circle", { class: "fb-site__dot", r: 5 }, g);
    }
    const n = foldSites.indexOf(site.id);
    if (n >= 0) {
      g.classList.add("is-folding");
      const b = make("g", { class: "fb-badge", transform: `translate(${R - 2} ${-R + 2})` }, g);
      make("circle", { r: 10 }, b);
      make("text", { y: 4 }, b).textContent = n + 1;
    }
  }
  return svg;
}

// ---------- Routing ----------

function open(which = "run") {
  data = loadFold();
  slot = which;
  if (inCampaign()) {
    st = data.campaign.run;
    if (!st) {
      location.replace("#/fold/campaign");
      return;
    }
    el.root.classList.add("is-campaign");
  } else {
    el.root.classList.remove("is-campaign");
    if (!data.run) beginRun(data.history.length ? seededPlan() : TUTORIAL);
    st = data.run;
  }
  history = [];
  ui = fresh();
  el.result.hidden = true;
  el.root.hidden = false;
  document.body.classList.add("in-game");
  refresh();
  works?.mode(st.phase === "lost" ? "jammed" : "idle");
  works?.start();
}

function close() {
  works?.stop();
  cancelAnimationFrame(anim);
  clearTimeout(anim);
  ui.playing = false;
  st = null;
  el.root.hidden = true;
  el.result.hidden = true;
  showHint("");
  document.body.classList.remove("in-game");
}

function onRoute() {
  const hash = location.hash;
  const board = hash === "#/fold/play" ? "run" : hash === "#/fold/job" ? "campaign" : null;
  if (board) {
    campaign?.hide();
    if (st && slot !== board) close();
    if (!st) open(board);
    return;
  }
  if (st) close();
  if (hash === "#/fold/campaign") {
    campaign.show();
    return;
  }
  if (campaign?.open) {
    campaign.hide();
    if (!st) document.body.classList.remove("in-game");
  }
  if (hash.startsWith("#/fold")) renderHome();
}

if (el.root) {
  if (el.campaign) {
    campaign = mountCampaign({
      root: el.campaign,
      body: el.campaignBody,
      scene: el.scene,
      onPlay: (id, opts) => startJob(id, opts),
      onLook: () => { data = loadFold(); applyStyle(); },
      onAssist: (on) => {
        data = loadFold();
        data = saveFold({ ...data, campaign: { ...data.campaign, assist: on } });
      },
    });
  }
  el.board.addEventListener("click", onBoardClick);
  el.stats.addEventListener("click", (e) => {
    const b = e.target.closest("[data-deck]");
    if (b && !ui.playing) showDeck(Number(b.dataset.deck));
  });
  // Audio may start only from a tap: wake it on the first one.
  el.root.addEventListener("pointerdown", wake, { passive: true });
  el.root.addEventListener("selectstart", (e) => e.preventDefault());
  $("#fold-back").addEventListener("click", () => location.replace(inCampaign() ? "#/fold/campaign" : "#/fold"));
  $("#fold-campaign-back").addEventListener("click", () => location.replace("#/fold"));
  el.undo.addEventListener("click", undo);
  el.resultNext.addEventListener("click", () => {
    el.result.hidden = true;
    if (st.phase === "play") return;
    if (!inCampaign()) startRun(seededPlan());
    else if (st.phase === "won") location.replace("#/fold/campaign");
    else startJob(st.plan.job, { restart: true });
  });
  el.resultHome.addEventListener("click", () => {
    if (!inCampaign()) return location.replace("#/fold");
    el.result.hidden = true;
    if (st.phase === "won") startJob(st.plan.job, { restart: true });
    else location.replace("#/fold/campaign");
  });
  el.resultMore.addEventListener("click", () => {
    el.result.hidden = true;
    startJob(st.plan.job, { movement: true });
  });
  $("#fold-guide-open").addEventListener("click", () => openGuide());
  el.guide.querySelector(".fguide__close").addEventListener("click", closeGuide);
  el.guide.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      closeGuide();
    }
  });
  // Leaving Fold (or its board) closes the guide.
  window.addEventListener("hashchange", closeGuide);
  el.guideCard.replaceChildren(...GUIDE.map((sec) => button(sec.title, () => openGuide(sec.id), { cls: "button--chip" })));
  window.addEventListener("keydown", (e) => {
    if (!st || el.root.hidden) return;
    if ((e.ctrlKey || e.metaKey) && e.key === "z") {
      e.preventDefault();
      undo();
    }
    if (e.key === "Escape" && (ui.sel || ui.mode)) {
      ui.sel = null;
      ui.mode = null;
      ui.foldSites = [];
      render();
    }
  });
  window.addEventListener("hashchange", onRoute);
  window.addEventListener("pocket:progress", () => {
    if (st) {
      close();
      location.replace("#/fold");
    }
    renderHome();
    applyLook();
  });
  // The machine rests while the page is hidden.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") works?.stop();
    else if (st && !el.root.hidden) works?.start();
  });
  reduceMotion.addEventListener?.("change", () => {
    if (works && st && !el.root.hidden) {
      works.stop();
      works.start();
    }
  });
  applyStyle();
  renderHome();
  applyLook();
  onRoute();
}
