// The Palimpsest (docs/palimpsest/). app.js loads this the first time the game
// is opened, and calls enter() for each of its routes:
//   #/palimpsest            the game's page
//   #/palimpsest/plan       the expedition under way
//   #/palimpsest/inspect    developer tools
import { CONTENT } from "./content/index.js";
import { newExpedition } from "./engine/expedition.js";
import { seedFrom } from "./engine/rng.js";
import { clearPalimpsest, endRun, loadNotes, loadRun, saveRun } from "./save.js";
import { expeditionScreen } from "./ui/expedition.js";
import { renderHub, renderSummary } from "./ui/hub.js";

const HUB = "#/palimpsest";
const PLAN = "#/palimpsest/plan";

const view = document.querySelector('[data-view="palimpsest"]');
const root = document.querySelector("#palimpsest");

let { run, open, closed } = loadRun(CONTENT);
let screen = null;
let ended = null; // the plan just finished, while its summary shows

const go = (hash) => { if (location.hash === hash) enter("plan"); else location.hash = hash; };

function setOut() {
  const n = crypto.getRandomValues(new Uint32Array(1))[0];
  run = newExpedition(CONTENT, { seed: seedFrom(n), number: loadNotes(CONTENT).expeditions + 1 });
  ended = null;
  closed = 0;
  screen = null;
  saveRun(run);
  go(PLAN);
}

function leave(last) {
  const { plan, kept } = endRun(CONTENT, last);
  run = null;
  screen = null;
  ended = { plan, kept };
  enter("plan");
}

// Shows one of the game's screens. `fresh` is true when it was just loaded.
export function enter(sub, { fresh = false } = {}) {
  if (fresh && !sub && run && open) {
    location.replace(PLAN);
    return;
  }
  if (sub === "plan" && !run && !ended) {
    location.replace(HUB);
    return;
  }
  const full = sub === "plan";
  root.hidden = !full;
  document.documentElement.classList.toggle("pal-open", full);
  if (full && ended) {
    renderSummary(CONTENT, root, ended.plan, { kept: ended.kept, onAgain: setOut, onDone: () => { ended = null; location.hash = HUB; } });
    return;
  }
  if (full) {
    if (!screen) {
      screen = expeditionScreen(CONTENT, root, {
        onChange: (next) => { run = next; return saveRun(run); },
        onLeave: leave,
        onBack: () => { location.hash = HUB; },
      });
    }
    saveRun(run);
    screen.show(run, { fresh: true });
    return;
  }
  ended = null;
  if (run) saveRun(run, false);
  if (sub === "inspect") {
    import("./ui/inspector.js").then(({ renderInspector }) => renderInspector(CONTENT, view, {
      run, number: loadNotes(CONTENT).expeditions + 1, onUse: (next) => { run = next; screen = null; saveRun(run); location.hash = PLAN; },
    }));
    return;
  }
  renderHub(CONTENT, view, { run, notes: loadNotes(CONTENT), closed, onSetOut: setOut, onResume: () => go(PLAN) });
}

// Another part of the app is on screen now.
export function exit() {
  if (root.hidden) return;
  root.hidden = true;
  document.documentElement.classList.remove("pal-open");
  if (run) saveRun(run, false);
  ended = null;
}

// The app was reset.
export function forget() {
  clearPalimpsest();
  run = null;
  screen = null;
  ended = null;
  closed = 0;
}
