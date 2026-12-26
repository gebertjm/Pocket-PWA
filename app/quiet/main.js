// Quiet Hours (docs/quiet/). app.js loads this the first time the game is
// opened, and calls enter() for each of its routes:
//   #/quiet          the list of puzzles
//   #/quiet/<id>     one of them
import { CHAPTERS, TOWN, TOWNS } from "./towns.js";
import { el, icon } from "./dom.js";
import { playScreen, stars } from "./play.js";
import { loadQuiet, openIds, saveQuiet, solved } from "./save.js";

const view = document.querySelector('[data-view="quiet"]');
const root = document.querySelector("#quiet");
const IDS = TOWNS.map((t) => t.id);
let screen = null;

const LOCK = '<path d="M7 10V8a5 5 0 0 1 10 0v2h1v10H6V10zm2 0h6V8a3 3 0 0 0-6 0z"/>';

function tile(town, i, save, open) {
  const inside = [el("span", { class: "qh-tile__n", text: String(i + 1) }), el("span", { class: "qh-tile__name", text: town.name })];
  if (!open) return el("div", { class: "qh-tile is-shut" }, [...inside, icon("0 0 24 24", LOCK), el("span", { class: "visually-hidden", text: "not open yet" })]);
  const done = save.done[town.id];
  const says = done ? (done.first ? "solved on the first strike" : "solved") : save.tries[town.id] ? "started" : "not solved yet";
  return el("a", { class: `qh-tile${town.id === save.last ? " is-last" : ""}`, href: `#/quiet/${town.id}` }, [...inside, stars(done), el("span", { class: "visually-hidden", text: says })]);
}

function list() {
  const save = loadQuiet();
  const open = openIds(save, IDS);
  const count = IDS.filter((id) => save.done[id]).length;
  const first = IDS.filter((id) => save.done[id]?.first).length;
  const listened = IDS.filter((id) => save.listened.includes(id)).length;
  const point = (text) => el("li", {}, [el("span", { class: "dot", "aria-hidden": "true" }), el("span", { text })]);
  view.replaceChildren(
    el("p", { class: "view__back" }, el("a", { href: "#/games", text: "‹ All games" })),
    el("h2", { class: "view__title", id: "quiet-title", tabindex: "-1", text: "Quiet Hours" }),
    el("p", { class: "view__lead", text: "The town clock can’t be stopped. Hang bells that cancel it over the beds of everyone asleep." }),
    el("div", { class: "card" }, [
      el("h3", { class: "card__title", text: "How to play" }),
      el("ul", { class: "feature-list" }, [
        point("Sound spreads in rings, a step at a time, and goes round walls."),
        point("A high sound and a low one that arrive together cancel out."),
        point("Choose a tower for each bell, and how late it rings after the clock."),
        point("Everyone asleep must hear nothing. Everyone awake must hear something."),
      ]),
      el("p", { class: "card__text card__text--small", text: "Stars: solve it, and solve it on the first strike without a hint." }),
    ]),
    ...CHAPTERS.map(({ id, name, from, to }) => el("section", { class: "qh-chapter", "aria-labelledby": `qh-${id}` }, [
      el("h3", { class: "qh-chapter__name", id: `qh-${id}`, text: name }),
      el("div", { class: "qh-tiles" }, TOWNS.slice(from, to).map((t, i) => tile(t, from + i, save, open.has(t.id)))),
    ])),
    el("p", { class: "footnote qh-tally", text: count === IDS.length
      ? `That’s all ${IDS.length} for now. ${first} on the first strike, and you listened at a window in ${listened}.`
      : `${count} of ${IDS.length} solved. Three are always open, so you can leave a hard one for later.` }),
  );
}

// The next one to play: the first that isn't solved after this one, or before it.
function after(save, id) {
  const at = IDS.indexOf(id);
  const open = openIds(save, IDS);
  return [...IDS.slice(at + 1), ...IDS.slice(0, at)].map((i) => TOWN[i]).find((t) => !save.done[t.id] && open.has(t.id)) || null;
}

function play(town) {
  const id = town.id;
  const save = loadQuiet();
  saveQuiet({ ...save, last: id });
  screen = playScreen(root, town, {
    number: IDS.indexOf(id) + 1,
    done: save.done[id],
    tried: save.tries[id],
    onChange: (tried) => { const now = loadQuiet(); saveQuiet({ ...now, tries: { ...now.tries, [id]: tried } }); },
    onListen: () => { const now = loadQuiet(); if (!now.listened.includes(id)) saveQuiet({ ...now, listened: [...now.listened, id] }); },
    onSolved: (first) => { const now = solved(loadQuiet(), id, first); return { kept: saveQuiet(now), done: now.done[id], next: after(now, id) }; },
  });
}

const cover = (on) => { root.hidden = !on; document.documentElement.classList.toggle("qh-open", on); };
function stop() {
  screen?.stop();
  screen = null;
  root.replaceChildren();
}

export function enter(id) {
  stop();
  const town = Object.hasOwn(TOWN, id ?? "") ? TOWN[id] : null;
  if (id && !(town && openIds(loadQuiet(), IDS).has(id))) {
    location.replace("#/quiet");
    return;
  }
  cover(Boolean(town));
  if (town) play(town);
  else list();
}

// Another part of the app is on screen now.
export function exit() {
  stop();
  cover(false);
}
