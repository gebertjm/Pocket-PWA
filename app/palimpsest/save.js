// The Palimpsest's saves, all in localStorage: the expedition under way; the
// notes (past plans, documents found, and what the player wrote); and the world
// (rooms in ink, pins, puzzles solved for good, tools, and the sheet that was
// signed). Bare Ground keeps a record of its own beside them.
// They're written after every action.
// When an expedition ends, what lasts is written first, so closing the app
// between the two writes can repeat a plan but never lose one.
import { cleanBare } from "./engine/bare.js";
import { checkRun, checkSheet, cleanCuts, onSheet, sheetOf } from "./engine/expedition.js";
import { facesOf, facing, groundNamed, groundOfRun, groundsOf, over, tagOf } from "./engine/grounds.js";
import { attest, cleanWorld, endOn, gain, solve, trueRooms } from "./engine/ink.js";
import { left, middleOf, outlines, settle, standing } from "./engine/middle.js";
import { cleanJournal, inUse } from "./journal.js";
import { cleanTrestle } from "./trestle.js";

export const RUN_KEY = "pocket-palimpsest-run-v1";
export const NOTES_KEY = "pocket-palimpsest-notes-v1";
export const WORLD_KEY = "pocket-palimpsest-world-v1";
export const BARE_KEY = "pocket-palimpsest-bare-v1";
export const PLANS_KEPT = 40;
// Settings has a switch for Bare Ground, which isn't finished yet (app.js writes it).
export const PREVIEW_KEY = "pocket-palimpsest-bare-preview-v1";

function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

// False if the browser wouldn't keep it (storage full or blocked).
function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function forget(...keys) {
  try {
    for (const key of keys) localStorage.removeItem(key);
  } catch {
    // Nothing was kept, so there is nothing to clear.
  }
}

export function previewOn() {
  try {
    return localStorage.getItem(PREVIEW_KEY) === "on";
  } catch {
    return false;
  }
}

// ---------- What lasts ----------

const whole = (n, max = 1e6) => (Number.isInteger(n) && n >= 0 && n <= max ? n : 0);

// A sheet as it's kept in a plan: { sheet, cut, ink }, or null.
function cleanSheet(content, raw) {
  const sheet = checkSheet(content, raw?.sheet);
  return sheet && { sheet, cut: cleanCuts(raw.cut), ink: [...new Set(Array.isArray(raw.ink) ? raw.ink : [])].filter((i) => Number.isInteger(i) && i > 0 && i < sheet.length) };
}

// The plan of a ground of two sheets is that of the older, with the newer one
// as `over`.
function cleanPlan(all, raw) {
  const content = groundNamed(all, raw?.ground);
  const own = cleanSheet(content, raw);
  if (!own || !whole(raw.number)) return null;
  const newer = facesOf(content)[1];
  const top = newer && cleanSheet(newer, raw.over);
  return { number: raw.number, seed: String(raw.seed ?? "").slice(0, 12), ...own, coherence: whole(raw.coherence, 999), ...(top ? { over: top } : {}), ...tagOf(content) };
}

export function cleanNotes(content, raw) {
  const plans = (Array.isArray(raw?.plans) ? raw.plans : []).map((p) => cleanPlan(content, p)).filter(Boolean).slice(-PLANS_KEPT);
  const found = [...new Map((Array.isArray(raw?.found) ? raw.found : []).filter((f) => Object.hasOwn(content.documents, f?.id)).map((f) => [f.id, { id: f.id, number: whole(f.number) }])).values()];
  // The sheets of other grounds, if anything is on them.
  const others = groundsOf(content).slice(1).map((g) => [g.id, cleanTrestle(g, raw?.trestles?.[g.id])]).filter(([, t]) => t.rooms.length || t.under);
  return cleanJournal({ v: 1, expeditions: Math.max(whole(raw?.expeditions), ...plans.map((p) => p.number)), plans, found, trestle: cleanTrestle(groundsOf(content)[0], raw?.trestle), ...(others.length ? { trestles: Object.fromEntries(others) } : {}) }, raw);
}

export const loadNotes = (content) => cleanNotes(content, read(NOTES_KEY));
export const saveNotes = (notes) => write(NOTES_KEY, notes);

// Adds a finished plan. Doing it twice adds it once. When there are too many,
// the oldest goes that has no note or link on it.
export function record(notes, plan) {
  const plans = [...notes.plans.filter((p) => p.number !== plan.number), plan].sort((a, b) => a.number - b.number);
  while (plans.length > PLANS_KEPT) plans.splice(Math.max(0, plans.slice(0, -1).findIndex((p) => !inUse(notes, `plan:${p.number}`))), 1);
  return { ...notes, expeditions: Math.max(notes.expeditions, plan.number), plans };
}

// Notes a document as found on an expedition. Doing it twice adds it once.
export const find = (notes, id, number) => (notes.found.some((f) => f.id === id) ? notes : { ...notes, found: [...notes.found, { id, number }] });

const sheetIn = (content, run) => ({
  sheet: sheetOf(content, run),
  cut: onSheet(run, content.sheet).used.cut,
  ink: [...trueRooms(content, sheetOf(content, run)).keys()], // which rooms were in ink
});
export function planOf(content, run) {
  const [older, newer] = facesOf(content);
  return { number: run.number, seed: run.seed, ...sheetIn(older, run), coherence: run.coherence, ...(newer ? { over: sheetIn(newer, run) } : {}), ...tagOf(content) };
}

// The world, with the last sheet that was signed: { number, sheet, cut }; the
// last that was signed on top of it, as `over`; and what the player has chosen,
// of a plate and of things to keep (content/epilogue.js).
const signedOn = (content) => groundsOf(content).find((g) => g.blank);
function wholeWorld(content, raw) {
  const blank = signedOn(content);
  const kept = Object.fromEntries(["signed", "over"].map((key) => [key, blank && raw?.[key] && cleanSheet(blank, raw[key])]).filter(([, plan]) => plan).map(([key, { sheet, cut }]) => [key, { number: whole(raw[key].number), sheet, cut }]));
  const world = cleanWorld(content, raw);
  const things = [...new Set(Array.isArray(raw?.things) ? raw.things : [])].filter((id) => Object.hasOwn(content.epilogue?.things || {}, id)).slice(0, content.epilogue?.most || 0);
  const pencil = cleanPencil(content, world, raw?.pencil);
  return { ...world, ...kept, ...(pencil.length ? { pencil } : {}), ...(typeof raw?.yours === "string" && over(blank, raw.yours) !== blank ? { yours: raw.yours } : {}), ...(things.length ? { things } : {}) };
}

// What is pencilled in on the sheet with no plates: no more of a room than there
// were, and nothing over what is in ink.
function cleanPencil(content, world, raw) {
  const middle = middleOf(content);
  if (!middle || !raw) return [];
  const more = left(middle, world);
  return cleanTrestle(outlines(middle, world), { rooms: raw }).rooms.filter((o) => more[o.plate]-- > 0);
}

export const loadWorld = (content) => wholeWorld(content, read(WORLD_KEY));
export const saveWorld = (world) => write(WORLD_KEY, world);

// Keeps what a run has put in ink. Called before the run itself is saved.
export function keepInk(content, run) {
  const world = loadWorld(content);
  const next = facesOf(content).reduce((w, face) => attest(face, w, sheetOf(face, run), run.number), world);
  return next === world || saveWorld(next);
}

// Keeps what lasts from something done in a room (see outcome() in
// engine/expedition.js). Called before the run itself is saved.
export function keepGrants(content, grants, number) {
  const notes = loadNotes(content);
  const world = loadWorld(content);
  const found = grants.filter((g) => g.type === "evidence").reduce((n, g) => find(n, g.id, number), notes);
  const solved = grants.reduce((w, g) => (g.type === "solve" ? solve(w, g.id, number) : g.type === "tool" ? gain(w, g.id, number) : g.type === "sign" ? { ...w, [g.over ? "over" : "signed"]: { number, ...g.plan } } : w), world);
  const a = found === notes || saveNotes(found);
  const b = solved === world || saveWorld(solved);
  return a && b;
}

// ---------- The expedition under way ----------

// `open`: whether the expedition was on screen, so the game comes back to it;
// `inside`: the room you were in, by its place in the sheet, or null. `up` is
// whether that sheet is the one with no plates.
export const saveRun = (run, open = true, inside = null, up = false) => write(RUN_KEY, { ...run, open, inside, ...(up ? { up } : {}) });

export const clearRun = () => forget(RUN_KEY);

// { run, open, inside, up, closed }. A run that can't be played any more is dropped; if its
// plan can still be drawn it joins the past plans, and `closed` is its number.
export function loadRun(all) {
  const raw = read(RUN_KEY);
  const content = groundOfRun(all, raw);
  if (!raw) return { run: null, open: false, inside: null, closed: 0 };
  const run = checkRun(content, raw);
  if (run) {
    const up = raw.up === true && Boolean(content.middle);
    const face = up ? content.middle : facing(content, run);
    const place = (up ? standing(face, loadWorld(all)) : sheetOf(face, run))[raw.inside];
    return { run, open: raw.open === true, inside: place && face.scenes[place.plate] ? raw.inside : null, ...(up ? { up } : {}), closed: 0 };
  }
  let plan = null;
  try {
    const [own, top] = facesOf(content).map((face) => ({ sheet: raw.sheets?.[face.sheet], cut: onSheet(raw, face.sheet).used?.cut }));
    plan = cleanPlan(content, { ...raw, ...own, over: top, ...tagOf(content) });
  } catch {
    // Too damaged to draw.
  }
  if (plan) saveNotes(record(loadNotes(content), plan));
  clearRun();
  return { run: null, open: false, inside: null, closed: plan ? plan.number : 0 };
}

// `after`: whether what comes after the end has begun.
export function endRun(content, run, { after = false } = {}) {
  const plan = planOf(content, run);
  keepInk(content, run);
  if (after && content.middle) {
    const world = loadWorld(content);
    const next = settle(content, run, world);
    if (next !== world) saveWorld(next);
  }
  const notes = loadNotes(content);
  // Counted once, even if the app closed before the run was cleared.
  if (!notes.plans.some((p) => p.number === plan.number)) saveWorld(endOn(loadWorld(content)));
  const kept = saveNotes(record(notes, plan));
  if (kept) clearRun();
  return { plan, kept };
}

// ---------- Bare Ground ----------

export const loadBare = (content) => cleanBare(content, read(BARE_KEY));
export const saveBare = (bare) => write(BARE_KEY, bare);

// ---------- Backups ----------

// Everything from a backup, in place of what is here: all of it or, if there is
// no room, none (false). The expedition is read like any saved one when the
// game next loads, so one that can't go on closes and keeps its plan. A backup
// from before Bare Ground has nothing to say of it, and leaves it as it is.
export function restoreSaves(content, { run, notes, world, bare }) {
  const before = [RUN_KEY, NOTES_KEY, WORLD_KEY, BARE_KEY].map((key) => [key, read(key)]);
  if (saveNotes(cleanNotes(content, notes)) && saveWorld(wholeWorld(content, world)) && (!bare || saveBare(cleanBare(content, bare)))) {
    if (bare === null) forget(BARE_KEY);
    if (!run || typeof run !== "object") {
      clearRun();
      return true;
    }
    if (write(RUN_KEY, { ...run, open: false })) return true;
  }
  clearPalimpsest();
  for (const [key, value] of before) if (value !== null) write(key, value);
  return false;
}

export const clearPalimpsest = () => forget(RUN_KEY, NOTES_KEY, WORLD_KEY, BARE_KEY);
