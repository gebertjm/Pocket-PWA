// Last Ferry (docs/ferry/). app.js loads this the first time the game is opened, and calls
// enter() for each of its routes:
//   #/ferry        tonight's crossing, a night of your own, the fares and how to play
//   #/ferry/night  the boat, on a night of your own
//   #/ferry/today  the boat, on the night everybody has today
//   #/ferry/log    every night so far, and a night by its code
import { el } from "../quiet/dom.js";
import { setSound, soundOn, wake } from "../quiet/ring.js";
import { CROSSINGS, ashore, replay } from "./rules.js";
import { fromCode, nightOf, toCode } from "./code.js";
import { sailing } from "./play.js";
import { scene } from "./art.js";
import { LOOKS, lookNow, soundNow, tuneTo, wear } from "./looks.js";
import { SOUNDS } from "./tune.js";
import * as sound from "./sound.js";
import { NIGHTS, loadFerry, saveFerry, withBoat } from "./save.js";
import { HOW, WATERS, coins, count } from "./words.js";

const view = document.querySelector('[data-view="ferry"]');
const root = document.querySelector("#ferry");
const SHOWN = 20; // nights in the log before "Show them all"
let screen = null;
let asking = ""; // what is being asked about before it's done
let all = false; // whether the log shows every night

// ---------- Days ----------
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const daysIn = (day) => Date.parse(`${day}T00:00:00Z`) / 864e5;
const dayText = (day) => new Date(`${day}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

// ---------- Which night ----------
const at = (night) => (night ? replay(night.seed, night.moves) : null);
const under = (g) => Boolean(g) && g.stage !== "over";
const wasDone = ({ done }, seed) => done.some((d) => d.seed === seed && d.pays.length === CROSSINGS);
const nights = ({ done }) => done.filter((d) => d.pays.length === CROSSINGS);
const sum = ({ pays }) => pays.reduce((a, b) => a + b, 0);
// `again` is for the end of it: whether these fares have been counted already.
const put = (seed) => { const save = loadFerry(); saveFerry({ ...save, night: { seed, moves: "", again: wasDone(save, seed) } }); };
function anyNight() {
  const { done } = loadFerry();
  let seed = 0;
  do seed = Math.floor(Math.random() * NIGHTS); while (done.some((d) => d.seed === seed));
  put(seed);
}
const meetToday = () => { const day = today(); const seed = nightOf(daysIn(day)); const save = loadFerry(); saveFerry({ ...save, daily: { day, seed, moves: "", again: wasDone(save, seed) } }); };

function whereText(g) {
  const so = ashore(g);
  const far = g.stage === "ashore" ? `Crossing ${g.crossing + 1} of ${CROSSINGS} is over` : !g.moves ? "Nobody has come aboard yet" : `Crossing ${g.crossing + 1} of ${CROSSINGS}, ${WATERS[g.crossing]} water, with ${g.boat.who.length} aboard`;
  return `${far}.${g.landed.length ? ` ${coins(so)} ashore so far.` : ""}`;
}

// ---------- Pieces ----------
const card = (cls, children) => el("div", { class: `card ${cls}` }, children);
const heading = (text) => el("h3", { class: "card__title", text });
const para = (text, cls = "") => el("p", { class: `card__text ${cls}`, text });
const button = (text, onclick, kind = "") => el("button", { type: "button", class: `button ${kind}`, text, onclick });
const bullets = (texts) => el("ul", { class: "feature-list" }, texts.map((text) => el("li", {}, [el("span", { class: "dot", "aria-hidden": "true" }), el("span", { text })])));
const back = (href, text) => el("p", { class: "view__back" }, el("a", { href, text }));
const link = (text, href, onclick = null, kind = "") => el("a", { class: `button ${kind}`, href, text, ...(onclick ? { onclick } : {}) });

// Something that leaves a boat behind. It asks first, in place of its button.
function askFirst(id, label, act) {
  const box = el("div", { class: "lf-ask", "data-ask": id });
  const show = (open) => {
    asking = open ? id : "";
    box.replaceChildren(...(open ? [
      para("Leave the boat you’re filling? What’s already ashore stays yours."),
      button("Stay with it", () => { show(false); box.querySelector("button").focus(); }, "button--ghost"),
      button("Leave it", () => { asking = ""; act(); }, "button--danger"),
    ] : [button(label, () => { show(true); box.querySelector("button").focus(); }, "button--ghost")]));
  };
  show(asking === id);
  return box;
}
const toBoat = () => { location.hash = "#/ferry/night"; };

// The estuary and the last boat, in any look.
const picture = (look, kinds) => el("div", { class: "lf-art", "data-look": look, "aria-hidden": "true" }, scene(kinds));

// ---------- The front page ----------
function mine({ night }) {
  const g = at(night);
  return card("lf-mine", [
    picture(lookNow(), under(g) ? g.boat.who.map((p) => p.kind) : []),
    heading("A night of your own"),
    para(under(g) ? whereText(g) : g ? `Last time you brought ${coins(ashore(g))} ashore. Every night has a crowd of its own.` : "Three crossings, and a crowd of its own every time. It takes a few minutes, and waits if you leave it."),
    under(g) ? link("Back to the boat", "#/ferry/night") : link(g ? "Start another night" : "Start a night", "#/ferry/night", anyNight),
    under(g) ? askFirst("mine", "Another night instead", () => { anyNight(); toBoat(); }) : null,
  ]);
}

function nightly({ daily }) {
  const g = at(daily);
  const late = daily && daily.day !== today();
  const title = heading("Tonight’s crossing");
  if (under(g)) {
    return card("lf-nightly", [title, para(`${late ? `From ${dayText(daily.day)}. ` : ""}${whereText(g)}`), link("Back to the boat", "#/ferry/today"),
      late ? askFirst("daily", "Tonight’s instead", () => { meetToday(); location.hash = "#/ferry/today"; }) : null]);
  }
  if (g && !late) return card("lf-nightly", [title, para(`You brought ${coins(ashore(g))} ashore. There’ll be another tomorrow night.`), link("See how it went", "#/ferry/today", null, "button--ghost")]);
  return card("lf-nightly", [title, para("Tonight everybody has the same passengers and the same waves. Missing a night costs nothing."), link("Sail tonight’s crossing", "#/ferry/today", meetToday)]);
}

// Choosing a sound plays a little of it.
function lookAndSound() {
  const on = el("input", { type: "checkbox", class: "switch", id: "ferry-sound", onchange: () => {
    setSound(on.checked);
    window.dispatchEvent(new Event("pocket:progress")); // so the switch in Settings follows
    if (on.checked) listen(); else sound.stop();
  } });
  on.checked = soundOn();
  const listen = () => { wake(); sound.sample(soundNow()); };
  return card("lf-choose", [
    el("h3", { class: "card__title", id: "lf-looks", text: "Look and sound" }),
    el("div", { class: "lf-looks", role: "radiogroup", "aria-labelledby": "lf-looks" }, LOOKS.map(({ id, name }) => el("label", { class: "lf-look" }, [
      el("input", { type: "radio", name: "ferry-look", value: id, checked: id === lookNow(), onchange: () => { wear(id); view.querySelector(".lf-mine .lf-art").dataset.look = id; } }),
      picture(id, ["smuggler", "goose", "goat"]),
      el("span", { class: "lf-look__name", text: name }),
    ]))),
    el("div", { class: "lf-sounds", role: "radiogroup", "aria-label": "Sound on the boat" }, SOUNDS.map(({ id, name, about }) => el("label", { class: "lf-sound" }, [
      el("input", { type: "radio", name: "ferry-sound", value: id, checked: id === soundNow(), onclick: () => { tuneTo(id); listen(); } }),
      el("span", {}, [el("strong", { text: name }), el("span", { text: about })]),
    ]))),
    el("label", { class: "switch-row" }, [el("span", { text: "Sound, in every game" }), on]),
    para("With sound on, tap one to hear a little of it.", "card__text--small"),
  ]);
}

function front() {
  const save = loadFerry();
  const past = nights(save);
  view.replaceChildren(
    back("#/games", "‹ All games"),
    el("h2", { class: "view__title", text: "Last Ferry" }),
    el("p", { class: "view__lead", text: "Find everybody a seat, and keep the boat level. Wait for one more fare, or cast off with what you have?" }),
    mine(save),
    nightly(save),
    card("lf-fares", [
      heading("Your fares"),
      el("p", { class: "lf-earned" }, [el("b", { text: String(save.earned) }), save.earned === 1 ? " coin put by" : " coins put by"]),
      para("The lamps along the estuary have gone out. Lighting them is what the fares are for, and that part is still being made. Every coin you bring ashore from now on will count."),
    ]),
    card("lf-logbook", [
      heading("Your log"),
      para(past.length ? `${count(past.length, "night")}. The best brought ${coins(Math.max(...past.map(sum)))} ashore.` : "Every night you finish goes in here, with its code. A code brings the same night again, on any phone."),
      link("Open the log", "#/ferry/log", null, "button--ghost"),
    ]),
    card("", [heading("How to play"), bullets([...HOW, "Who sits beside whom changes what they pay. Tap anybody to see how."])]),
    lookAndSound(),
    para("This is a preview. The estuary comes next.", "card__text--small lf-preview"),
  );
}

// ---------- The log ----------
function log() {
  const save = loadFerry();
  const g = at(save.night);
  const past = nights(save).reverse();
  const boats = past.flatMap((d) => d.pays);
  const says = el("p", { class: "card__text", role: "status" });
  const input = el("input", { class: "input lf-typed", id: "lf-code", autocomplete: "off", autocapitalize: "characters", spellcheck: "false", maxlength: "10", placeholder: "XXX-XXX" });
  const sail = (seed) => { put(seed); toBoat(); };
  const meet = (event) => {
    event.preventDefault();
    const seed = fromCode(input.value);
    if (seed === null) says.textContent = "That isn’t a night’s code. Check each letter and number.";
    else if (under(g) && g.seed === seed) toBoat();
    else if (under(g) && says.dataset.asked !== String(seed)) {
      says.dataset.asked = String(seed);
      says.textContent = "You’re still filling a boat. Tap again to leave it. What’s already ashore stays yours.";
    } else sail(seed);
  };
  const again = ({ seed }) => (under(g) && g.seed !== seed ? askFirst(`log-${seed}`, "Sail it again", () => sail(seed)) : button("Sail it again", () => (under(g) ? toBoat() : sail(seed)), "button--ghost"));
  view.replaceChildren(
    back("#/ferry", "‹ Last Ferry"),
    el("h2", { class: "view__title", text: "Log" }),
    el("p", { class: "view__lead", text: past.length ? `${count(past.length, "night")}, and ${boats.filter((p) => p !== null).length} of ${boats.length} boats ashore. Each night is as it went the first time.` : "No nights yet. Each one you finish goes in here." }),
    ...(past.length ? [card("lf-past", [
      el("ul", { class: "lf-nights" }, past.slice(0, all ? past.length : SHOWN).map((d) => el("li", {}, [
        el("p", {}, [el("strong", { text: coins(sum(d)) }), el("span", { text: d.pays.map((p) => p ?? "lost").join(", ") }), d.day ? el("span", { text: `Nightly crossing, ${dayText(d.day)}` }) : null, el("span", { class: "lf-nights__code", text: toCode(d.seed) })]),
        again(d),
      ]))),
      !all && past.length > SHOWN ? button(`Show all ${past.length}`, () => { all = true; log(); view.querySelectorAll(".lf-nights li")[SHOWN].querySelector("button").focus(); }, "button--ghost") : null,
    ])] : []),
    el("form", { class: "card", onsubmit: meet }, [
      heading("Sail a night by its code"),
      para("Every night has a code. The same code brings the same passengers and the same waves, on any phone. A night’s fares count once."),
      el("label", { class: "lf-field", for: "lf-code" }, [el("span", { text: "Code" }), input]),
      el("button", { type: "submit", class: "button", text: "Sail it" }),
      says,
    ]),
  );
}

// ---------- The boat ----------
function play(id) {
  const key = id === "today" ? "daily" : "night";
  const save = loadFerry();
  const { seed, moves, day, again } = save[key];
  root.dataset.look = lookNow();
  sound.start(soundNow());
  sound.follow(replay(seed, moves));
  screen = sailing(root, {
    seed, moves, again,
    hear: (what, g, more) => { sound.follow(g); sound.hear(what, more); },
    title: day ? "Tonight’s crossing" : "A night of your own",
    first: !nights(save).length,
    earned: () => loadFerry().earned,
    keep: (now, boat) => { const s = loadFerry(); const next = { ...s, [key]: { ...s[key], seed, moves: now } }; return saveFerry(boat ? withBoat(next, { seed, day, ...boat }) : next); },
    after: day ? "Back to Last Ferry" : "Start another night",
    next: () => {
      if (day) { location.hash = "#/ferry"; return; }
      anyNight();
      stop();
      play(id);
    },
  });
}

const cover = (on) => { root.hidden = !on; document.documentElement.classList.toggle("lf-open", on); };
function stop() {
  screen?.stop();
  sound.stop();
  screen = null;
  root.replaceChildren();
}

// A phone plays nothing until it has been tapped.
for (const place of [view, root]) place.addEventListener("click", wake);

export function enter(id) {
  stop();
  asking = "";
  all = false;
  const save = loadFerry();
  const boat = (id === "night" && Boolean(save.night)) || (id === "today" && Boolean(save.daily));
  if (id && !boat && id !== "log") {
    location.replace("#/ferry");
    return;
  }
  cover(boat);
  if (boat) play(id);
  else if (id) log();
  else front();
}

// Another part of the app is on screen now.
export function exit() {
  stop();
  cover(false);
}
