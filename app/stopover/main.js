// Stopover (docs/stopover/). app.js loads this the first time the game is opened, and
// calls enter() for each of its routes:
//   #/stopover       who is on the roof, how to play, and the flocks seen so far
//   #/stopover/week  the stall
import { el, icon } from "../quiet/dom.js";
import { SCENE, backdrop, birdMark, counter, plumage, standing } from "./art.js";
import { nextFlock } from "./fair.js";
import { BIRDS, DAYS, LINES, kindOf } from "./flock.js";
import { stall } from "./play.js";
import { freshWeek, loadStopover, saveStopover } from "./save.js";
import { whereIs } from "./week.js";
import { HOW } from "./words.js";

const view = document.querySelector('[data-view="stopover"]');
const root = document.querySelector("#stopover");
const SHOWN = 12; // flocks in the list
let screen = null;
let sure = false; // whether "Send them on" has been tapped once

const lastSeed = ({ week, done }) => week?.seed ?? done.at(-1)?.seed ?? null;
function land() {
  const save = loadStopover();
  saveStopover({ ...save, week: freshWeek(nextFlock(lastSeed(save))) });
}

function whereText(week) {
  const { phase, day, bird } = whereIs(week);
  if (phase === "over") return "They’ve gone, and their letter is answered.";
  if (phase === "letter") return `Their letter has come. ${week.pack.filter(Boolean).length} of ${LINES} lines packed.`;
  if (phase === "evening") return `Day ${day + 1} of ${DAYS}, evening.`;
  if (phase === "morning") return day ? `Day ${day + 1} of ${DAYS}, morning.` : "Just landed.";
  return `Day ${day + 1} of ${DAYS}, bird ${bird + 1} of ${BIRDS}.`;
}

function roof(week) {
  const { name, paint, shape } = week ? kindOf(week.seed) : { paint: 0 };
  const birds = week ? [0, 1, 2].map((n) => standing(birdMark(shape, plumage(week.seed, n)), 62 + n * 112)).join("") : "";
  const over = week && whereIs(week).phase === "over";
  const begin = () => { if (!week || over) land(); };
  return el("div", { class: "card so so-roof", "data-paint": String(paint) }, [
    icon(SCENE, backdrop() + birds + counter, "so-scene"),
    el("h3", { class: "card__title", text: week ? `The ${name}` : "An empty roof" }),
    el("p", { class: "card__text", text: week ? whereText(week) : "Flocks stop here for five days on their way somewhere else. Open a stall and one will land." }),
    el("a", { class: "button", href: "#/stopover/week", onclick: begin, text: !week ? "Open a stall" : over ? "Meet the next flock" : "Go to the stall" }),
    week && !over ? sendOn() : null,
  ]);
}

// Another flock instead of this one. It asks first.
function sendOn() {
  const again = () => { list(); view.querySelector(".so-sendon button").focus(); };
  return el("div", { class: "so-sendon", role: "group", "aria-label": "Another flock" }, sure ? [
    el("p", { class: "card__text", text: "Send them on, and lose what you’ve worked out? They won’t be in the list below." }),
    el("button", { type: "button", class: "button button--ghost", text: "Keep them", onclick: () => { sure = false; again(); } }),
    el("button", { type: "button", class: "button button--danger", text: "Send them on", onclick: () => { sure = false; land(); list(); view.querySelector(".so-roof .button").focus(); } }),
  ] : el("button", { type: "button", class: "button button--ghost", text: "Another flock instead", onclick: () => { sure = true; again(); } }));
}

function list() {
  const { week, done } = loadStopover();
  view.replaceChildren(
    el("p", { class: "view__back" }, el("a", { href: "#/games", text: "‹ All games" })),
    el("h2", { class: "view__title", text: "Stopover" }),
    el("p", { class: "view__lead", text: "Birds from far away, and a stall on a roof. Work out what they’re saying by selling them things." }),
    roof(week),
    ...(done.length ? [el("div", { class: "card" }, [
      el("h3", { class: "card__title", text: `Flocks you’ve seen: ${done.length}` }),
      el("ul", { class: "so-seen" }, done.slice(-SHOWN).reverse().map((d) => el("li", {}, [
        el("strong", { text: `The ${kindOf(d.seed).name}` }),
        el("span", { text: `${d.letter} of ${LINES} lines, ${d.sold} of ${DAYS * BIRDS} birds pleased` }),
      ]))),
      done.length > SHOWN ? el("p", { class: "card__text card__text--small", text: `And ${done.length - SHOWN} before them.` }) : null,
    ])] : []),
    el("div", { class: "card" }, [
      el("h3", { class: "card__title", text: "How to play" }),
      el("ul", { class: "feature-list" }, [...HOW, "Every flock speaks a language of its own, and each one can be worked out from what the birds do."].map((text) => el("li", {}, [el("span", { class: "dot", "aria-hidden": "true" }), el("span", { text })]))),
    ]),
  );
}

function play() {
  const save = loadStopover();
  screen = stall(root, {
    week: save.week,
    isFirst: !save.done.length,
    keep: (week) => saveStopover({ ...loadStopover(), week }),
    finish: (score) => { const now = loadStopover(); saveStopover({ ...now, done: [...now.done, score] }); },
    next: () => { land(); stop(); play(); },
  });
}

const cover = (on) => { root.hidden = !on; document.documentElement.classList.toggle("so-open", on); };
function stop() {
  screen?.stop();
  screen = null;
  root.replaceChildren();
}

export function enter(id) {
  stop();
  sure = false;
  const at = id === "week" && Boolean(loadStopover().week);
  if (id && !at) {
    location.replace("#/stopover");
    return;
  }
  cover(at);
  if (at) play();
  else list();
}

// Another part of the app is on screen now.
export function exit() {
  stop();
  cover(false);
}
