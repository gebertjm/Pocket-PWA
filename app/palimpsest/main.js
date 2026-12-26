// The Palimpsest (docs/palimpsest/). app.js loads this the first time the game
// is opened, and calls enter() for each of its routes:
//   #/palimpsest            the game's page
//   #/palimpsest/plan       the expedition under way
//   #/palimpsest/room       inside one of its rooms
//   #/palimpsest/bare       Bare Ground, once the first game is finished
//   #/palimpsest/inspect    developer tools
import { CONTENT } from "./content/index.js";
import { fieldOf, openHouses } from "./engine/bare.js";
import { beginOwn, endOpen, ownField } from "./engine/bare-end.js";
import { apply, newExpedition, outcome } from "./engine/expedition.js";
import { stand } from "./engine/grid.js";
import { facesOf, facing, groundNamed, groundOfRun, over } from "./engine/grounds.js";
import { placeIn } from "./engine/history.js";
import { beginning, keptOf, lastingSheet } from "./engine/ink.js";
import { inkIn, upThere } from "./engine/middle.js";
import { begun, factsOf, groundsFound, letterFor, middleFound, noticeOf } from "./letters.js";
import { seedFrom } from "./engine/rng.js";
import { clearPalimpsest, endRun, find, keepGrants, keepInk, loadBare, loadNotes, loadRun, loadWorld, saveBare, saveNotes, saveRun, saveWorld } from "./save.js";
import { bareScreen, standing } from "./ui/bare.js";
import { endWords, papersScreen } from "./ui/bare-end.js";
import { expeditionScreen } from "./ui/expedition.js";
import { renderHub, renderSummary } from "./ui/hub.js";
import { documentBody } from "./ui/document.js";
import { openDialog } from "./ui/dom.js";
import { openJournal } from "./ui/journal.js";
import { openKeep } from "./ui/keep.js";
import { middleScreen } from "./ui/middle.js";
import { sceneScreen } from "./ui/scene.js";
import { trestleOf } from "./trestle.js";

const HUB = "#/palimpsest";
const PLAN = "#/palimpsest/plan";
const ROOM = "#/palimpsest/room";
const BARE = "#/palimpsest/bare";

// A room's drawing, fetched when it is first entered: scenes/<plate>.js, or the
// file that the plate names.
const drawingOf = async (plate, file = plate) => (await import(`./scenes/${file}.js`))[plate];

const view = document.querySelector('[data-view="palimpsest"]');
const root = document.querySelector("#palimpsest");

let { run, open, inside, up = false, closed } = loadRun(CONTENT);
let screen = null;
let first = false; // the first expedition has just been set out on
let ended = null; // the plan just finished, while its summary shows

const go = (hash) => { if (location.hash === hash) enter("plan"); else location.hash = hash; };

// The journal opens over any screen, and that screen waits underneath. It is
// given what the player can already see, and nothing else.
const { documents } = CONTENT;
const seen = ({ id, name, after, sheet, blank, place, carries, plates, start, footprint, survivals }) => ({ id, name, after, sheet, blank, place, carries, plates, start, footprint, survivals });
// With where that room was in the house beneath, if there is one.
const ringed = (g) => (g.yours ? { ...g, place: placeIn(g.beneath, run?.yours ? run.sheets[g.beneath.sheet] : loadWorld(CONTENT).signed.sheet, "middle") } : g);
// The ground under way, or the one to set out on.
const found = () => { const world = loadWorld(CONTENT); return groundsFound(CONTENT, loadNotes(CONTENT), world).map((g) => (world.signed ? over(g, world.yours) : g)); };
const here = () => (run ? groundOfRun(CONTENT, run) : found().find((g) => g.id === loadWorld(CONTENT).ground) || CONTENT);
// The sheet in view, where the ground under way has two.
const face = () => facing(here(), run);
// Whether what comes after the end has begun.
const after = () => begun(CONTENT, loadNotes(CONTENT), loadWorld(CONTENT));
// The sheet between a ground's two, once it is known of. `up` is whether it's the
// one in view.
const between = (ground = here()) => (after() ? middleFound(ground, loadNotes(CONTENT), loadWorld(CONTENT)) : null);
const journal = (host, at = null, write = false) => {
  const ground = here();
  const dialog = openJournal({ documents, grounds: [...new Map([...found(), ground].map((g) => [g.id, g])).values()].map(ringed).map(seen) }, host, {
    on: ground.id, at, write, get: () => loadNotes(CONTENT), set: saveNotes, number: () => (run ? run.number : loadNotes(CONTENT).expeditions),
  });
  dialog.addEventListener("close", () => screen?.refresh()); // for the Trestle
};

function setOut() {
  const { expeditions, plans } = loadNotes(CONTENT);
  const ground = here();
  // The first expedition on a ground is the same for everyone.
  const seed = expeditions && (ground === CONTENT || plans.some((p) => p.ground === ground.id)) ? seedFrom(crypto.getRandomValues(new Uint32Array(1))[0]) : ground.first;
  const world = loadWorld(CONTENT);
  run = newExpedition(ground, { seed, number: expeditions + 1, from: beginning(ground, world), under: world.signed?.sheet });
  first = !expeditions;
  ended = null;
  closed = 0;
  screen = null;
  inside = null;
  up = false;
  saveRun(run);
  go(PLAN);
}

function leave(last) {
  const { plan, kept } = endRun(here(), last, { after: after() });
  run = null;
  screen = null;
  ended = { plan, kept, ground: groundNamed(CONTENT, plan.ground), laid: last.log.filter((l) => l.startsWith("lay ")).length };
  enter("plan");
}

function paper(id) {
  const dialog = openDialog(root, documents[id].title, () => [documentBody(CONTENT, id)]);
  dialog.classList.add("pal-dialog--doc");
}
const read = (id) => { const notes = loadNotes(CONTENT); const next = find(notes, id, run.number); if (next !== notes) saveNotes(next); };

// The letter that begins it all, over the empty ground. It is on the desk and
// in the journal afterwards.
function begin() {
  first = false;
  read("commission");
  paper("commission");
}
// A number that is answered with a paper, unless the cabinet has that plate.
const reply = (number) => { const { slips } = CONTENT.epilogue; return after() && !Object.values(here().plates).some((p) => p.number === number && p.copies) && Object.hasOwn(slips, number) ? () => { read(slips[number]); paper(slips[number]); } : null; };

// What the player has learned for good, for conditions that ask, and what stands
// on every sheet of the expedition.
const lasting = () => ({ known: new Set(loadNotes(CONTENT).found.map((f) => f.id)), attested: new Set(loadWorld(CONTENT).attested.map((a) => a.id)), inked: inkIn(here(), run), kept: keptOf(loadWorld(CONTENT)), after: after() });

// Something done in a room. What lasts is written first, as when leaving.
function act(action) {
  const done = outcome(face(), run, action, lasting());
  const kept = keepGrants(here(), done.grants, run.number);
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
  saveRun(run, true, index, up);
  const content = up ? between() : face();
  const there = up ? upThere(content, run, loadWorld(CONTENT)) : run;
  const { plate } = there.sheets[content.sheet][index];
  let drawing;
  try {
    drawing = await drawingOf(plate, content.plates[plate].drawn);
  } catch {
    location.replace(PLAN);
    return;
  }
  // They may have walked on, or out, while it loaded.
  if (inside !== index || root.hidden) return;
  sceneScreen(content, root, {
    run: there, index, drawing, lasting,
    onAct: act,
    onKeep: (what, done) => openKeep(CONTENT.epilogue, root, what, { get: () => loadWorld(CONTENT), change, facts: () => factsOf(loadNotes(CONTENT), loadWorld(CONTENT)), done }),
    onWalk: (next) => { inside = next; showRoom(); },
    onPlan: () => { location.hash = PLAN; },
    onRead: read,
    onJournal: (at, write) => journal(root, at, write),
  });
}

// The sheet with no plates.
function middleOver(middle) {
  const world = loadWorld(CONTENT);
  const [older, newer] = facesOf(here());
  const known = (content) => ({ content, rooms: lastingSheet(content, world).map((entry) => stand(content, entry)) });
  return middleScreen(middle, root, {
    run, world, through: [known(older), known(newer)], next: newer.sheet, change,
    tip: loadNotes(CONTENT).found.some((f) => f.id === "pencil-note") ? "" : "There was something on the banister, too.",
    onTurn: () => { if (run.on === older.sheet) run = apply(older, run, { type: "turn" }); up = false; screen = null; enter("plan"); },
    onBack: () => { location.hash = HUB; },
    onEnter: (index) => { inside = index; location.hash = ROOM; },
    onJournal: () => journal(root),
  });
}

// Bare Ground is for whoever has signed the last sheet. The building in hand is the one
// its record names. The last is a copy of the house that they signed, and until
// they've begun on it it's a copy of the latest.
function field() {
  const { signed } = loadWorld(CONTENT);
  if (!signed) return null;
  let all = loadBare(CONTENT);
  if (all.on !== "own") return fieldOf(CONTENT, CONTENT.bare.houses.find((h) => h.id === all.on));
  if (!all.own.lifted.length && JSON.stringify([signed.sheet, signed.cut]) !== JSON.stringify([all.own.sheet, all.own.cut])) { choose("own"); all = loadBare(CONTENT); }
  return ownField(CONTENT, all.own);
}
function choose(id, again = false) {
  const all = loadBare(CONTENT);
  const own = id !== "own" || (all.own?.lifted.length && !again) ? all.own : beginOwn(loadWorld(CONTENT).signed, all.own);
  saveBare({ ...all, on: id, ...(own ? { own } : {}) });
}
function bareCard(at) {
  const all = loadBare(CONTENT);
  const record = at.own ? all.own : all.houses[at.id];
  return { bare: CONTENT.bare, field: at, record, says: at.own ? endWords(record, at) : null, open: [...openHouses(CONTENT, all), ...(endOpen(CONTENT, all) ? [{ id: "own", ...CONTENT.bare.own }] : [])], run: standing(at, at.b.after(record.lifted).mask), onOpen: () => { location.hash = BARE; }, onChoose: (id) => { choose(id); enter(); view.querySelector(`[data-house="${id}"]`)?.focus({ preventScroll: true }); } };
}

// Closes whatever is open over a screen. The phone's back leaves the screen
// underneath, and a dialog hidden with it would still hold every tap.
const shut = () => { for (const host of [root, view]) for (const dialog of host.querySelectorAll("dialog[open]")) dialog.close(); };

// Shows one of the game's screens. `fresh` is true when it was just loaded.
export function enter(sub, { fresh = false } = {}) {
  shut();
  // They may have turned that sheet off since.
  if (up && !(run && between())) {
    up = false;
    inside = null;
    screen = null;
  }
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
  const at = field();
  if (sub === "bare" && !at) {
    location.replace(HUB);
    return;
  }
  const full = ["plan", "room", "bare"].includes(sub);
  root.hidden = !full;
  document.documentElement.classList.toggle("pal-open", full);
  if (sub === "bare") {
    ended = null;
    screen = null; // the plan is built again
    if (run) saveRun(run, false, inside, up);
    const has = { get: () => loadBare(CONTENT), set: saveBare, onBack: () => { location.hash = HUB; } };
    if (at.own && has.get().own.out) papersScreen(at, root, { ...has, onHouse: () => enter("bare"), onAgain: () => { choose("own", true); enter("bare"); } });
    else bareScreen(CONTENT, at, root, { ...has, drawing: drawingOf, onNext: (id, again) => { choose(id, again); enter("bare"); } });
    return;
  }
  if (full && ended) {
    renderSummary(ended.ground, root, ended.plan, { kept: ended.kept, laid: ended.laid, world: loadWorld(CONTENT), letter: letterFor(CONTENT, loadNotes(CONTENT), loadWorld(CONTENT), after()), onWorld: change, onAgain: setOut, onJournal: (at) => journal(root, at), onDone: () => { ended = null; location.hash = HUB; } });
    return;
  }
  if (sub === "room") {
    showRoom();
    return;
  }
  if (full) {
    const room = inside; // just walked out of, by a button or the phone's back
    inside = null;
    if (!screen && up) screen = middleOver(between());
    if (!screen) {
      const ground = here();
      screen = expeditionScreen(ground, root, {
        onChange: (next) => { run = next; const kept = keepInk(ground, run); return saveRun(run) && kept; },
        onLeave: leave,
        onBack: () => { location.hash = HUB; },
        onEnter: (index) => { inside = index; location.hash = ROOM; },
        onJournal: () => journal(root),
        between: () => { const middle = between(ground); const { attested, pencil } = loadWorld(CONTENT); return middle && { sheet: middle.sheet, fresh: !pencil && !attested.some((a) => Object.hasOwn(middle.truth[middle.sheet], a.id)) }; },
        onUp: () => { up = true; screen = null; enter("plan"); },
        reply,
        under: (content) => { const trestle = trestleOf(loadNotes(CONTENT), content); return trestle.under ? trestle.rooms : []; },
      });
    }
    saveRun(run, true, null, up);
    screen.show(run, { fresh: true, room });
    if (first) begin();
    return;
  }
  ended = null;
  if (run) saveRun(run, false, inside, up);
  if (sub === "inspect") {
    import("./ui/inspector.js").then(({ renderInspector }) => renderInspector(CONTENT, view, {
      run, number: loadNotes(CONTENT).expeditions + 1, onUse: (next) => { run = next; inside = null; up = false; screen = null; saveRun(run); location.hash = PLAN; },
    }));
    return;
  }
  const [notes, world] = [loadNotes(CONTENT), loadWorld(CONTENT)];
  renderHub(here(), view, {
    grounds: found(), again: (id) => { enter(); view.querySelector(`[data-ground="${id}"]`)?.focus({ preventScroll: true }); },
    run, notes, world, closed, notice: noticeOf(CONTENT, notes, world, after()), letter: letterFor(CONTENT, notes, { ...world, letters: true }, after()), middle: between(), bare: at && bareCard(at),
    onWorld: change, onSetOut: setOut, onResume: () => go(PLAN), onJournal: (at) => journal(view, at),
  });
}

// Another part of the app is on screen now.
export function exit() {
  shut();
  if (root.hidden) return;
  root.hidden = true;
  document.documentElement.classList.remove("pal-open");
  if (run) saveRun(run, false, inside, up);
  ended = null;
}

// The saves were changed from outside: a backup was imported.
export function reload() {
  ({ run, open, inside, up = false, closed } = loadRun(CONTENT));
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
  up = false;
  closed = 0;
}
