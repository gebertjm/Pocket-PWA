// The Palimpsest (docs/palimpsest/). app.js loads this the first time the game
// is opened, and calls enter() for each of its routes:
//   #/palimpsest            the game's page
//   #/palimpsest/plan       the expedition under way
//   #/palimpsest/room       inside one of its rooms
//   #/palimpsest/inspect    developer tools
import { CONTENT } from "./content/index.js";
import { newExpedition, outcome } from "./engine/expedition.js";
import { beginning } from "./engine/ink.js";
import { letterFor, noticeOf } from "./letters.js";
import { seedFrom } from "./engine/rng.js";
import { clearPalimpsest, endRun, find, keepGrants, keepInk, loadNotes, loadRun, loadWorld, saveNotes, saveRun, saveWorld } from "./save.js";
import { expeditionScreen } from "./ui/expedition.js";
import { renderHub, renderSummary } from "./ui/hub.js";
import { documentBody } from "./ui/document.js";
import { openDialog } from "./ui/dom.js";
import { openJournal } from "./ui/journal.js";
import { sceneScreen } from "./ui/scene.js";

const HUB = "#/palimpsest";
const PLAN = "#/palimpsest/plan";
const ROOM = "#/palimpsest/room";

// Each room's drawing, fetched when it is first entered.
const DRAWINGS = {
  vestibule: () => import("./scenes/vestibule.js").then((m) => m.vestibule),
  passage: () => import("./scenes/passage.js").then((m) => m.passage),
  crossing: () => import("./scenes/crossing.js").then((m) => m.crossing),
  drawing: () => import("./scenes/drawing.js").then((m) => m.drawing),
  furnace: () => import("./scenes/furnace.js").then((m) => m.furnace),
  dynamo: () => import("./scenes/dynamo.js").then((m) => m.dynamo),
  lodge: () => import("./scenes/lodge.js").then((m) => m.lodge),
  refectory: () => import("./scenes/refectory.js").then((m) => m.refectory),
  laboratory: () => import("./scenes/laboratory.js").then((m) => m.laboratory),
  darkroom: () => import("./scenes/darkroom.js").then((m) => m.darkroom),
  twelfth: () => import("./scenes/twelfth.js").then((m) => m.twelfth),
  records: () => import("./scenes/records.js").then((m) => m.records),
};

const view = document.querySelector('[data-view="palimpsest"]');
const root = document.querySelector("#palimpsest");

let { run, open, inside, closed } = loadRun(CONTENT);
let screen = null;
let first = false; // the first expedition has just been set out on
let ended = null; // the plan just finished, while its summary shows

const go = (hash) => { if (location.hash === hash) enter("plan"); else location.hash = hash; };

// The journal opens over any screen, and that screen waits underneath. It is
// given what the player can already see, and nothing else.
const { documents, plates, start, footprint, survivals } = CONTENT;
const journal = (host, at = null, write = false) => {
  const dialog = openJournal({ documents, plates, start, footprint, survivals }, host, {
    at, write, get: () => loadNotes(CONTENT), set: saveNotes, number: () => (run ? run.number : loadNotes(CONTENT).expeditions),
  });
  dialog.addEventListener("close", () => screen?.refresh()); // for the Trestle
};

function setOut() {
  const { expeditions } = loadNotes(CONTENT);
  const seed = expeditions ? seedFrom(crypto.getRandomValues(new Uint32Array(1))[0]) : CONTENT.first;
  run = newExpedition(CONTENT, { seed, number: expeditions + 1, from: beginning(CONTENT, loadWorld(CONTENT)) });
  first = !expeditions;
  ended = null;
  closed = 0;
  screen = null;
  inside = null;
  saveRun(run);
  go(PLAN);
}

function leave(last) {
  const { plan, kept } = endRun(CONTENT, last);
  run = null;
  screen = null;
  ended = { plan, kept, laid: last.log.filter((l) => l.startsWith("lay ")).length };
  enter("plan");
}

const read = (id) => { const notes = loadNotes(CONTENT); const next = find(notes, id, run.number); if (next !== notes) saveNotes(next); };

// The letter that begins it all, over the empty ground. It is on the desk and
// in the journal afterwards.
function begin() {
  first = false;
  read("commission");
  const dialog = openDialog(root, documents.commission.title, () => [documentBody(CONTENT, "commission")]);
  dialog.classList.add("pal-dialog--doc");
}

// What the player has learned for good, for conditions that ask.
const lasting = () => ({ known: new Set(loadNotes(CONTENT).found.map((f) => f.id)), attested: new Set(loadWorld(CONTENT).attested.map((a) => a.id)) });

// Something done in a room. What lasts is written first, as when leaving.
function act(action) {
  const done = outcome(CONTENT, run, action, lasting());
  const kept = keepGrants(CONTENT, done.grants, run.number);
  run = done.run;
  return { ...done, kept: saveRun(run, true, inside) && kept };
}

// Pins and tools: always changed from what is saved, never from an old copy.
function change(fn) {
  const world = fn(loadWorld(CONTENT));
  return { world, saved: saveWorld(world) };
}

async function showRoom() {
  const index = inside;
  screen = null; // the plan is built again on the way out
  saveRun(run, true, index);
  const { plate } = run.sheets[CONTENT.sheet][index];
  let drawing;
  try {
    drawing = await DRAWINGS[plate]();
  } catch {
    location.replace(PLAN);
    return;
  }
  // They may have walked on, or out, while it loaded.
  if (inside !== index || root.hidden) return;
  sceneScreen(CONTENT, root, {
    run, index, drawing, lasting,
    onAct: act,
    onWalk: (next) => { inside = next; showRoom(); },
    onPlan: () => { location.hash = PLAN; },
    onRead: read,
    onJournal: (at, write) => journal(root, at, write),
  });
}

// Closes whatever is open over a screen. The phone's back leaves the screen
// underneath, and a dialog hidden with it would still hold every tap.
const shut = () => { for (const host of [root, view]) for (const dialog of host.querySelectorAll("dialog[open]")) dialog.close(); };

// Shows one of the game's screens. `fresh` is true when it was just loaded.
export function enter(sub, { fresh = false } = {}) {
  shut();
  if (fresh && !sub && run && open) {
    location.replace(inside === null ? PLAN : ROOM);
    return;
  }
  if (sub === "plan" && !run && !ended) {
    location.replace(HUB);
    return;
  }
  if (sub === "room" && (!run || inside === null)) {
    location.replace(run ? PLAN : HUB);
    return;
  }
  const full = sub === "plan" || sub === "room";
  root.hidden = !full;
  document.documentElement.classList.toggle("pal-open", full);
  if (full && ended) {
    renderSummary(CONTENT, root, ended.plan, { kept: ended.kept, laid: ended.laid, world: loadWorld(CONTENT), letter: letterFor(CONTENT, loadNotes(CONTENT), loadWorld(CONTENT)), onWorld: change, onAgain: setOut, onJournal: (at) => journal(root, at), onDone: () => { ended = null; location.hash = HUB; } });
    return;
  }
  if (sub === "room") {
    showRoom();
    return;
  }
  if (full) {
    const room = inside; // just walked out of, by a button or the phone's back
    inside = null;
    if (!screen) {
      screen = expeditionScreen(CONTENT, root, {
        onChange: (next) => { run = next; const kept = keepInk(CONTENT, run); return saveRun(run) && kept; },
        onLeave: leave,
        onBack: () => { location.hash = HUB; },
        onEnter: (index) => { inside = index; location.hash = ROOM; },
        onJournal: () => journal(root),
        under: () => { const { trestle } = loadNotes(CONTENT); return trestle.under ? trestle.rooms : []; },
      });
    }
    saveRun(run);
    screen.show(run, { fresh: true, room });
    if (first) begin();
    return;
  }
  ended = null;
  if (run) saveRun(run, false, inside);
  if (sub === "inspect") {
    import("./ui/inspector.js").then(({ renderInspector }) => renderInspector(CONTENT, view, {
      run, number: loadNotes(CONTENT).expeditions + 1, onUse: (next) => { run = next; inside = null; screen = null; saveRun(run); location.hash = PLAN; },
    }));
    return;
  }
  const [notes, world] = [loadNotes(CONTENT), loadWorld(CONTENT)];
  renderHub(CONTENT, view, {
    run, notes, world, closed, notice: noticeOf(CONTENT, notes, world), letter: letterFor(CONTENT, notes, { ...world, letters: true }), ended: world.solved.some((s) => s.id === "entry"),
    onWorld: change, onSetOut: setOut, onResume: () => go(PLAN), onJournal: (at) => journal(view, at),
  });
}

// Another part of the app is on screen now.
export function exit() {
  shut();
  if (root.hidden) return;
  root.hidden = true;
  document.documentElement.classList.remove("pal-open");
  if (run) saveRun(run, false, inside);
  ended = null;
}

// The saves were changed from outside: a backup was imported.
export function reload() {
  ({ run, open, inside, closed } = loadRun(CONTENT));
  screen = null;
  ended = null;
}

// The app was reset.
export function forget() {
  clearPalimpsest();
  run = null;
  screen = null;
  ended = null;
  inside = null;
  closed = 0;
}
