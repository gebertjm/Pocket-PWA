// Last Ferry (docs/ferry/). app.js loads this the first time the game is opened, and calls
// enter() for each of its routes:
//   #/ferry        a night of your own, the estuary, tonight's crossing and how to play
//   #/ferry/<id>   a landing by its name in landings.js: to light its lamp, or sail from it
//   #/ferry/night  the boat, on a night of your own
//   #/ferry/today  the boat, on the night everybody has today
//   #/ferry/log    every night so far, and a night by its code
//   #/ferry/end    once every lamp is lit
import { el } from "../quiet/dom.js";
import { setSound, soundOn, wake } from "../quiet/ring.js";
import { CROSSINGS, ashore, replay } from "./rules.js";
import { fromCode, nightOf, toCode } from "./code.js";
import { sailing } from "./play.js";
import { person, scene } from "./art.js";
import { HIGH, SPOTS, WIDE, estuary } from "./map.js";
import { LOOKS, lookNow, soundNow, tuneTo, wear } from "./looks.js";
import { SOUNDS } from "./tune.js";
import * as sound from "./sound.js";
import { LAMPS, NIGHTS, PARTS, canLight, findNight, inReach, light, loadFerry, price, purse, saveFerry, withBoat } from "./save.js";
import { AFTER, ENDING, REGULARS } from "./stories.js";
import { HOW, PLACES, WHO, cap, coins, count, guestOf, manyOf, missing, waterOf } from "./words.js";

const view = document.querySelector('[data-view="ferry"]');
const root = document.querySelector("#ferry");
const SHOWN = 20; // nights in the log before "Show them all"
let screen = null;
let asking = ""; // what is being asked about before it's done
let all = false; // whether the log shows every night
let lighting = ""; // the lamp that has just been lit

// ---------- Days ----------
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const daysIn = (day) => Date.parse(`${day}T00:00:00Z`) / 864e5;
const dayText = (day) => new Date(`${day}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

// ---------- Which night ----------
const at = (night) => (night ? replay(night.seed, night.moves, night.from) : null);
const under = (g) => Boolean(g) && g.stage !== "over";
const wasDone = (save, night) => findNight(save, night)?.pays.length === CROSSINGS;
const isOpen = (save, from) => from === "home" || save.lit.includes(from);
const nights = ({ done }) => done.filter((d) => d.pays.length === CROSSINGS);
const sum = ({ pays }) => pays.reduce((a, b) => a + b, 0);
// `again` is for the end of it: whether these fares have been counted already.
const put = (seed, from) => { const save = loadFerry(); saveFerry({ ...save, night: { ...(from === "home" ? {} : { from }), seed, moves: "", again: wasDone(save, { seed, from }) } }); };
function anyNight(from) {
  const save = loadFerry();
  let seed = 0;
  do seed = Math.floor(Math.random() * NIGHTS); while (findNight(save, { seed, from }));
  put(seed, from);
}
const meetToday = () => { const day = today(); const seed = nightOf(daysIn(day)); const save = loadFerry(); saveFerry({ ...save, daily: { day, seed, moves: "", again: wasDone(save, { seed }) } }); };

function whereText(g) {
  const so = ashore(g);
  const far = g.stage === "ashore" ? `Crossing ${g.crossing + 1} of ${CROSSINGS} is over` : !g.moves ? "Nobody has come aboard yet" : `Crossing ${g.crossing + 1} of ${CROSSINGS}, ${waterOf(g.from, g.crossing)} water, with ${g.boat.who.length} aboard`;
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
const picture = (look, kinds) => el("div", { class: "lf-art", "data-look": look, "aria-hidden": "true" }, scene(kinds, loadFerry().lit));

// ---------- The front page ----------
function mine(save) {
  const g = at(save.night);
  const from = g?.from ?? "home";
  const where = save.lit.length ? ` from ${PLACES[from].at}` : "";
  return card("lf-mine", [
    picture(lookNow(), under(g) ? g.boat.who.map((p) => p.kind) : []),
    heading("A night of your own"),
    para(under(g) ? `${where ? `You sailed${where}. ` : ""}${whereText(g)}` : g ? `Last time you brought ${coins(ashore(g))} ashore. Every night has a crowd of its own.` : "Three crossings, and a crowd of its own every time. It takes a few minutes, and waits if you leave it."),
    under(g) ? link("Back to the boat", "#/ferry/night") : link(g ? "Start another night" : "Start a night", "#/ferry/night", () => anyNight(from)),
    under(g) ? askFirst("mine", "Another night instead", () => { anyNight(from); toBoat(); }) : null,
    where && !under(g) ? para(`It sails${where}. Tap any lit lamp below to sail from there instead.`, "card__text--small lf-from") : null,
  ]);
}

// ---------- The estuary ----------
const nameOf = (id) => (id === "home" ? "Your quay" : PLACES[id].name);
function theLamps(save) {
  const near = inReach(save);
  const have = purse(save);
  const cost = price(save.lit.length);
  const map = el("nav", { class: "lf-map lf-art", "data-look": lookNow(), "aria-label": "The estuary" }, [
    estuary({ lit: save.lit, near }),
    ...["home", ...LAMPS].map((id) => {
      const state = isOpen(save, id) ? "lit" : near.includes(id) ? "near" : "dark";
      const spot = state === "dark" ? el("span", { class: "lf-spot" }, el("span", { class: "visually-hidden", text: "A lamp further out, still dark." }))
        : el("a", { class: "lf-spot", href: `#/ferry/${id}`, "data-state": state }, [el("strong", { text: nameOf(id) }), state === "near" ? el("span", { class: "visually-hidden", text: ", still dark" }) : null]);
      spot.style.setProperty("--x", `${(SPOTS[id][0] / WIDE) * 100}%`);
      spot.style.setProperty("--y", `${((SPOTS[id][1] + 12) / (HIGH + 12)) * 100}%`);
      return spot;
    }),
  ]);
  const says = !near.length ? "Every lamp on the estuary is lit, thanks to you."
    : have >= cost ? near.length === 1 ? "You can light the last lamp. Tap it to see what’s there." : "You can light a lamp. Tap either of the two in reach to see what’s there."
    : `${save.lit.length ? `The next lamp costs ${coins(cost)}` : `The lamps along the estuary have gone out. Your fares can light them again, and the first costs ${coins(cost)}`}. That’s ${cost - have} more.`;
  return card("lf-estuary", [
    heading("The estuary"),
    el("p", { class: "lf-earned" }, [el("b", { text: String(have) }), have === 1 ? " coin put by" : " coins put by", el("span", { text: `${save.lit.length} of ${LAMPS.length} lamps lit` })]),
    para(says),
    map,
    near.length ? null : link("The night they all came down", "#/ferry/end", null, "button--ghost"),
  ]);
}

// A landing: what's different there, and lighting its lamp or sailing from it.
function landing(id) {
  const save = loadFerry();
  const open = isOpen(save, id);
  const place = PLACES[id];
  const guest = guestOf(id);
  const without = missing(id);
  const g = at(save.night);
  const past = nights(save).filter((d) => (d.from ?? "home") === id && !d.day);
  const cost = price(save.lit.length);
  const have = purse(save);
  const { kind, name, parts } = REGULARS[id];
  const heard = save.told[id] ?? 0;
  const toSail = () => { anyNight(id); toBoat(); };
  const lamp = el("button", { type: "button", class: "button", text: `Light it for ${coins(cost)}`, disabled: have < cost, onclick: () => lightIt(id) });
  view.replaceChildren(...[
    back("#/ferry", "‹ Last Ferry"),
    el("h2", { class: "view__title", tabindex: "-1", text: place.name }),
    card("lf-place", [
      el("div", { class: "lf-art", "data-look": lookNow(), "aria-hidden": "true" }, estuary({ lit: save.lit, near: open ? [] : [id], only: id, lighting: lighting === id ? id : "" })),
      lighting === id ? el("p", { class: "card__text lf-now", role: "status" }, [el("strong", { text: "The lamp is lit. " }), have ? `You have ${coins(have)} left.` : "That was the last of your coins."]) : null,
      para(place.about),
      guest ? el("div", { class: "lf-guest" }, [el("div", { class: "lf-art", "data-look": lookNow(), "aria-hidden": "true" }, person(guest)), el("p", { class: "card__text" }, [el("strong", { text: `${cap(guest)}. ` }), WHO[guest], " They board nowhere else."])]) : null,
      without.length ? para(`There are no ${without.map((k) => manyOf(2, k).slice(2)).join(" or ")} here.`) : null,
      ...(!open ? [lamp, have < cost ? para(`You have ${coins(have)} put by. It needs ${cost - have} more.`, "card__text--small") : null]
        : under(g) ? [(g.from === id ? link("Back to the boat", "#/ferry/night") : null), askFirst("sail", g.from === id ? "Another night instead" : "Sail from here", toSail)]
        : [link("Sail from here", "#/ferry/night", () => anyNight(id))]),
      past.length ? para(`${count(past.length, "night")} of your own from here. The best brought ${coins(Math.max(...past.map(sum)))} ashore.`, "card__text--small lf-from") : null,
    ]),
    open ? card("lf-regular", [
      el("div", { class: "lf-guest" }, [el("div", { class: "lf-art", "data-look": lookNow(), "aria-hidden": "true" }, person(kind)), el("h3", { class: "card__title", text: heard ? name : "A regular" })]),
      ...parts.slice(0, heard).map((part) => para(part)),
      para(heard === PARTS ? "They still cross most nights." : `The first ${kind} to board each night${id === "home" ? " from here" : ""} is ${heard ? name.replace(/^The /, "the ") : "always the same one"}. Bring them ashore to hear ${heard ? "more" : "about them"}.`, "card__text--small"),
    ]) : null,
  ].filter(Boolean));
}
function lightIt(id) {
  const save = loadFerry();
  if (!canLight(save, id)) return;
  if (!saveFerry(light(save, id))) {
    view.querySelector(".lf-place").append(el("p", { class: "card__text", role: "alert", text: "This phone’s storage is full or blocked, so the lamp couldn’t be saved. Your coins are safe." }));
    return;
  }
  wake();
  sound.once("lamp");
  lighting = id;
  if (loadFerry().lit.length === LAMPS.length) { location.hash = "#/ferry/end"; return; }
  landing(id);
  lighting = "";
  scrollTo(0, 0);
  view.querySelector("h2").focus({ preventScroll: true });
}

// Every lamp lit.
function end() {
  const { lit } = loadFerry();
  const now = lighting;
  lighting = "";
  view.replaceChildren(
    back("#/ferry", "‹ Last Ferry"),
    el("h2", { class: "view__title", tabindex: "-1", text: "All the lamps are lit" }),
    card("lf-place lf-end", [
      el("div", { class: "lf-art", "data-look": lookNow(), "aria-hidden": "true" }, estuary({ lit, lighting: now })),
      para(ENDING[0]),
      picture(lookNow(), Object.values(REGULARS).map(({ kind }) => kind)),
      ...ENDING.slice(1).map((text) => para(text)),
      para(AFTER, "card__text--small"),
      link("Back to the quay", "#/ferry"),
    ]),
  );
  if (now) view.querySelector("h2").focus({ preventScroll: true });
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
      el("input", { type: "radio", name: "ferry-look", value: id, checked: id === lookNow(), onchange: () => { wear(id); for (const art of view.querySelectorAll(":is(.lf-mine, .lf-estuary) .lf-art")) art.dataset.look = id; } }),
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
    theLamps(save),
    nightly(save),
    card("lf-logbook", [
      heading("Your log"),
      para(past.length ? `${count(past.length, "night")}. The best brought ${coins(Math.max(...past.map(sum)))} ashore.` : "Every night you finish goes in here, with its code. A code brings the same night again, on any phone."),
      link("Open the log", "#/ferry/log", null, "button--ghost"),
    ]),
    card("", [heading("How to play"), bullets([...HOW, "Who sits beside whom changes what they pay. Tap anybody to see how."])]),
    lookAndSound(),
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
  const sail = (seed, from) => { put(seed, from); toBoat(); };
  const meet = (event) => {
    event.preventDefault();
    const night = fromCode(input.value);
    if (!night) { says.textContent = "That isn’t a night’s code. Check each letter and number."; return; }
    const { seed, from } = night;
    const code = toCode(seed, from);
    if (!isOpen(save, from)) says.textContent = `That night sails from ${PLACES[from].at}. Light its lamp first.`;
    else if (under(g) && g.seed === seed && g.from === from) toBoat();
    else if (under(g) && says.dataset.asked !== code) {
      says.dataset.asked = code;
      says.textContent = "You’re still filling a boat. Tap again to leave it. What’s already ashore stays yours.";
    } else sail(seed, from);
  };
  const again = ({ seed, from = "home" }) => {
    const here = under(g) && g.seed === seed && g.from === from;
    return under(g) && !here ? askFirst(`log-${toCode(seed, from)}`, "Sail it again", () => sail(seed, from)) : button("Sail it again", () => (here ? toBoat() : sail(seed, from)), "button--ghost");
  };
  view.replaceChildren(
    back("#/ferry", "‹ Last Ferry"),
    el("h2", { class: "view__title", text: "Log" }),
    el("p", { class: "view__lead", text: past.length ? `${count(past.length, "night")}, and ${boats.filter((p) => p !== null).length} of ${boats.length} boats ashore. Each night is as it went the first time.` : "No nights yet. Each one you finish goes in here." }),
    ...(past.length ? [card("lf-past", [
      el("ul", { class: "lf-nights" }, past.slice(0, all ? past.length : SHOWN).map((d) => el("li", {}, [
        el("p", {}, [el("strong", { text: coins(sum(d)) }), el("span", { text: d.pays.map((p) => p ?? "lost").join(", ") }), d.day ? el("span", { text: `Nightly crossing, ${dayText(d.day)}` }) : d.from ? el("span", { text: `From ${PLACES[d.from].at}` }) : null, el("span", { class: "lf-nights__code", text: toCode(d.seed, d.from) })]),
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
  const { from = "home", seed, moves, day, again } = save[key];
  const mineToo = { ...(from === "home" ? {} : { from }), seed };
  root.dataset.look = lookNow();
  sound.start(soundNow());
  sound.follow(replay(seed, moves, from));
  screen = sailing(root, {
    from, seed, moves, again, lit: save.lit,
    hear: (what, g, more) => { sound.follow(g); sound.hear(what, more); },
    title: day ? "Tonight’s crossing" : from === "home" ? "A night of your own" : PLACES[from].name,
    first: !nights(save).length,
    fresh: from !== "home" && !nights(save).some((d) => d.from === from),
    purse: () => {
      const s = loadFerry();
      const [have, next] = [purse(s), price(s.lit.length)];
      if (!inReach(s).length) return { text: `That makes ${coins(have)} put by, and every lamp is lit.` };
      return have >= next ? { text: `That makes ${coins(have)} put by.`, offer: "Light a lamp" } : { text: `That makes ${coins(have)} put by. The next lamp costs ${next}.` };
    },
    story: () => {
      const { told } = findNight(loadFerry(), { from, seed }) ?? {};
      return told && !again ? { ...REGULARS[from], text: REGULARS[from].parts[told - 1] } : null;
    },
    keep: (now, boat) => { const s = loadFerry(); const next = { ...s, [key]: { ...s[key], ...mineToo, moves: now } }; return saveFerry(boat ? withBoat(next, { from, seed, day, ...boat }) : next); },
    after: day ? "Back to Last Ferry" : "Start another night",
    next: () => {
      if (day) { location.hash = "#/ferry"; return; }
      anyNight(from);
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
  if (!lighting) stop(); // a lamp is still heard on the way to the end
  asking = "";
  all = false;
  const save = loadFerry();
  const boat = (id === "night" && Boolean(save.night)) || (id === "today" && Boolean(save.daily));
  const page = id === "log" ? log : id === "end" && save.lit.length === LAMPS.length ? end
    : PLACES[id] && (isOpen(save, id) || inReach(save).includes(id)) ? () => landing(id) : null;
  if (id && !boat && !page) {
    location.replace("#/ferry");
    return;
  }
  cover(boat);
  if (boat) play(id);
  else if (page) page();
  else front();
}

// Another part of the app is on screen now.
export function exit() {
  stop();
  cover(false);
}
