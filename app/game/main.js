// Stash & Dash: level select, game loop, pause and results.
import { LEVELS, WORLDS } from "./levels.js";
import { parseLevel, createState, step, starsFor } from "./sim.js";
import { Renderer } from "./render.js";
import { Input } from "./input.js";
import { unlockAudio, play, buzz } from "./audio.js";
import { loadProgress, recordWin, isUnlocked, starsOf } from "./save.js";

const STEP_MS = 1000 / 60;
const MAX_STEPS_PER_FRAME = 4;
const RESPAWN_FRAMES = 36;
const WIN_FRAMES = 40;

const $ = (sel) => document.querySelector(sel);
const parsed = new Map(LEVELS.map((l) => [l.id, parseLevel(l)]));

const el = {
  game: $("#game"),
  canvas: $("#game-canvas"),
  controls: $("#game-controls"),
  name: $("#game-level-name"),
  hint: $("#game-hint"),
  placements: $("#game-placements"),
  slot: $("#pocket-slot"),
  icon: $("#pocket-icon"),
  pause: $("#pause-dialog"),
  win: $("#win-dialog"),
  winStars: $("#win-stars"),
  winList: $("#win-list"),
  winNext: $("#win-next"),
  select: $("#level-select"),
  total: $("#star-total"),
};

const renderer = new Renderer(el.canvas);
const input = new Input(el.controls, [el.canvas]);
let progress = loadProgress();
let current = null; // { def, level, state }
let mode = "off"; // off | playing | paused | won
let raf = 0;
let last = null;
let hintTimer = 0;
let acc = 0;
let deadFrames = 0;
let wonFrames = 0;
let lastPocket = undefined;
let lastPlacements = -1;

// ---------- Level select ----------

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
  for (const world of WORLDS) {
    const levels = LEVELS.filter((l) => l.id.startsWith(`${world.id}-`));
    const card = document.createElement("section");
    card.className = "card world";
    const h = document.createElement("h3");
    h.className = "card__title";
    h.textContent = `World ${world.id} · ${world.name}`;
    const grid = document.createElement("div");
    grid.className = "level-grid";
    for (const level of levels) {
      const stars = starsOf(progress, level);
      total += stars;
      const unlocked = isUnlocked(progress, level.id);
      const item = document.createElement(unlocked ? "a" : "span");
      item.className = unlocked ? "level" : "level is-locked";
      item.dataset.level = level.id;
      const num = document.createElement("span");
      num.className = "level__num";
      num.textContent = level.id;
      const name = document.createElement("span");
      name.className = "level__name";
      name.textContent = unlocked ? level.name : "Locked";
      item.append(num, name);
      if (unlocked) {
        item.href = `#/play/${level.id}`;
        item.setAttribute("aria-label", `Level ${level.id}, ${level.name}, ${stars} of 3 stars`);
        item.append(starIcons(stars));
      } else {
        item.setAttribute("aria-label", `Level ${level.id}, locked`);
      }
      grid.append(item);
    }
    card.append(h, grid);
    el.select.append(card);
  }
  if (el.total) el.total.textContent = `${total} / ${LEVELS.length * 3}`;
}

// ---------- Playing ----------

function hud() {
  const s = current.state;
  const kind = s.pocket?.kind ?? null;
  if (kind !== lastPocket) {
    lastPocket = kind;
    el.slot.setAttribute("aria-label", kind ? `Pocket: ${kind}` : "Pocket: empty");
    el.slot.classList.toggle("is-full", Boolean(kind));
    renderer.drawIcon(el.icon, kind);
  }
  if (s.placements !== lastPlacements) {
    lastPlacements = s.placements;
    el.placements.textContent = `Placed ${s.placements} · goal ${current.def.target}`;
  }
}

function restart() {
  current.state = createState(current.level);
  deadFrames = 0;
  wonFrames = 0;
  lastPocket = undefined;
  lastPlacements = -1;
  renderer.reset();
  hud();
}

function fit() {
  renderer.resize();
  const hud = document.querySelector(".game__hud").getBoundingClientRect();
  const pads = [...el.controls.querySelectorAll(".pad")].map((p) => p.getBoundingClientRect());
  const controlsTop = Math.min(...pads.map((r) => r.top));
  renderer.setInsets(hud.bottom, Math.max(0, window.innerHeight - controlsTop) * 0.75);
}

function start(id) {
  clearSelection();
  const def = LEVELS.find((l) => l.id === id);
  current = { def, level: parsed.get(id), state: null };
  el.name.textContent = `${def.id} ${def.name}`;
  showHint(def.hint);
  el.pause.hidden = true;
  el.win.hidden = true;
  el.game.hidden = false;
  document.body.classList.add("in-game");
  fit();
  restart();
  resume();
}

// A level's hint shows for a few seconds when it starts.
function showHint(text) {
  clearTimeout(hintTimer);
  el.hint.textContent = text || "";
  el.hint.hidden = !text;
  if (text) hintTimer = setTimeout(() => (el.hint.hidden = true), 6000);
}

function stop() {
  showHint("");
  mode = "off";
  cancelAnimationFrame(raf);
  input.enabled = false;
  input.clear();
  el.game.hidden = true;
  el.pause.hidden = true;
  el.win.hidden = true;
  document.body.classList.remove("in-game");
  const id = current?.def.id;
  current = null;
  renderSelect();
  if (id) document.querySelector(`[data-level="${id}"]`)?.focus({ preventScroll: false });
}

function resume() {
  mode = "playing";
  el.pause.hidden = true;
  input.clear();
  input.enabled = true;
  last = null;
  acc = 0;
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(loop);
}

function pause() {
  if (mode !== "playing") return;
  mode = "paused";
  input.enabled = false;
  input.clear();
  cancelAnimationFrame(raf);
  el.pause.hidden = false;
  el.pause.querySelector("button")?.focus();
}

function tick() {
  const s = current.state;
  if (s.dead) {
    deadFrames += 1;
    if (deadFrames >= RESPAWN_FRAMES) restart();
    return;
  }
  if (s.won) {
    wonFrames += 1;
    if (wonFrames >= WIN_FRAMES) finish();
    return;
  }
  step(s, input.sample());
  if (s.events.length) {
    renderer.react(s);
    if (progress.sound) play(s.events);
    if (progress.vibrate) buzz(s.events);
    hud();
  }
}

function loop(ts) {
  if (mode !== "playing") return;
  if (last === null) last = ts;
  acc += Math.min(ts - last, 100);
  last = ts;
  let n = 0;
  while (acc >= STEP_MS && n < MAX_STEPS_PER_FRAME && mode === "playing") {
    acc -= STEP_MS;
    n += 1;
    tick();
  }
  if (n === MAX_STEPS_PER_FRAME) acc = 0;
  if (!current) return;
  renderer.draw(current.state, { dying: current.state.dead ? deadFrames / RESPAWN_FRAMES : 0 });
  if (mode === "playing") raf = requestAnimationFrame(loop);
}

function finish() {
  mode = "won";
  input.enabled = false;
  input.clear();
  const { def, state } = current;
  progress = recordWin(progress, def.id, state);
  const stars = starsFor(state, def.target);
  el.winStars.replaceChildren(starIcons(stars, `${stars} of 3 stars this run`));
  const best = progress.levels[def.id];
  const items = [
    ["Finished", true],
    [state.gemTaken ? "Found the gem" : best.gem ? "Gem found before" : "Gem not found", state.gemTaken || best.gem],
    [`Placed ${state.placements} (goal ${def.target})`, state.placements <= def.target],
  ];
  el.winList.replaceChildren(
    ...items.map(([text, ok]) => {
      const li = document.createElement("li");
      li.className = ok ? "is-ok" : "";
      li.textContent = text;
      return li;
    })
  );
  const next = LEVELS[LEVELS.indexOf(def) + 1];
  el.winNext.hidden = !next;
  el.winNext.dataset.next = next ? next.id : "";
  el.win.hidden = false;
  (next ? el.winNext : el.win.querySelector("button"))?.focus();
}

// ---------- Routing ----------

function onRoute() {
  const m = location.hash.match(/^#\/play\/([\w-]+)$/);
  if (m && parsed.has(m[1])) {
    if (!isUnlocked(progress, m[1])) {
      location.replace("#/play");
      return;
    }
    if (!current || current.def.id !== m[1]) start(m[1]);
    return;
  }
  if (current) stop();
  else renderSelect();
}

// ---------- Wiring ----------

window.addEventListener("hashchange", onRoute);
window.addEventListener("resize", () => {
  if (current) fit();
  if (current && mode !== "playing") renderer.draw(current.state);
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
// Settings or a backup import changed saved progress.
window.addEventListener("pocket:progress", () => {
  progress = loadProgress();
  renderSelect();
});
el.game.addEventListener("pointerdown", unlockAudio);
el.game.addEventListener("pointerup", unlockAudio);
// Nothing in the game screen is text to copy. Block selections from starting,
// and drop any that already exist (one left on the page below can keep iOS's
// selection handles grabbing touches meant for the controls).
el.game.addEventListener("selectstart", (e) => e.preventDefault());
function clearSelection() {
  const selection = getSelection();
  if (selection && selection.rangeCount) selection.removeAllRanges();
}
document.addEventListener("selectionchange", () => {
  if (!el.game.hidden) clearSelection();
});
window.addEventListener("keydown", (e) => {
  if (!current) return;
  unlockAudio();
  if (e.code === "Escape" || e.code === "KeyP") {
    if (mode === "playing") pause();
    else if (mode === "paused") resume();
  } else if (e.code === "KeyR" && mode === "playing") {
    restart();
  }
});

$("#game-pause").addEventListener("click", pause);
$("#game-restart").addEventListener("click", () => {
  restart();
  if (mode !== "playing") resume();
});
$("#pause-resume").addEventListener("click", resume);
$("#pause-restart").addEventListener("click", () => {
  restart();
  resume();
});
for (const button of document.querySelectorAll("[data-game-levels]")) {
  button.addEventListener("click", () => location.replace("#/play"));
}
$("#win-replay").addEventListener("click", () => {
  el.win.hidden = true;
  restart();
  resume();
});
el.winNext.addEventListener("click", () => {
  if (el.winNext.dataset.next) location.replace(`#/play/${el.winNext.dataset.next}`);
});

onRoute();
