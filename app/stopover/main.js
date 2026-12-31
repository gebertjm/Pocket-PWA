// Stopover (docs/stopover/). app.js loads this the first time the game is opened, and
// calls enter() for each of its routes:
//   #/stopover        who is on the roof, today's flock, the atlas and how to play
//   #/stopover/week   the stall, with the flock on the roof
//   #/stopover/today  the stall, with the flock of the day
//   #/stopover/atlas  every flock seen through
//   #/stopover/CODE   one of them (code.js)
import { el, icon } from "../quiet/dom.js";
import { setSound, soundOn, wake } from "../quiet/ring.js";
import { LOOKS, look, wear } from "./looks.js";
import { SCENE, dressed, plumage } from "./shapes.js";
import { hush, sing, song } from "./song.js";
import { fromCode, toCode } from "./code.js";
import { WAYS, dailyFlock, nextFlock, waysOf } from "./fair.js";
import { BIRDS, DAYS, LINES, kindOf, makeFlock } from "./flock.js";
import { deepKin, kinOf } from "./kin.js";
import { TRAITS, isDeep, traitsOf } from "./deep.js";
import { nextDeep } from "./proof.js";
import { dictionary, roomIn, symbolParts, written } from "./pieces.js";
import { stall } from "./play.js";
import { freshWeek, loadStopover, saveStopover } from "./save.js";
import { whereIs } from "./week.js";
import { EXTRAS, HOW, WAY_NAMES, cap, deepHabits, extrasText, habitsOf, speaker, wholeThing } from "./words.js";

const view = document.querySelector('[data-view="stopover"]');
const root = document.querySelector("#stopover");
const FIRST = 1; // whose picture shows the looks while the roof is empty
const SHOWN = 30; // flocks in the atlas before "Show them all"
let screen = null;
let asking = ""; // what is being asked about before it's done
let all = false; // whether the atlas shows every flock

// ---------- Days ----------
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const daysIn = (day) => Date.parse(`${day}T00:00:00Z`) / 864e5;
const dayText = (day) => new Date(`${day}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

// ---------- Which flock ----------
const isOver = (week) => whereIs(week).phase === "over";
const under = (week) => Boolean(week) && !isOver(week);
const known = ({ done }, seed) => done.some((d) => d.seed === seed);
const put = (seed) => saveStopover({ ...loadStopover(), week: freshWeek(seed) });
function land() {
  const { week, done, on } = loadStopover();
  const met = [...done.map((d) => d.seed), ...(week ? [week.seed] : [])];
  put(on.length ? nextDeep(met, on) : nextFlock(met));
}
const landToday = () => { const day = today(); saveStopover({ ...loadStopover(), daily: { day, week: freshWeek(dailyFlock(daysIn(day))) } }); };

function whereText(week) {
  const { phase, day, bird } = whereIs(week);
  if (phase === "over") return "They’ve gone, and their letter is answered.";
  if (phase === "letter") return `Their letter has come. ${week.pack.filter(Boolean).length} of ${LINES} lines packed.`;
  if (phase === "evening") return `Day ${day + 1} of ${DAYS}, evening.`;
  if (phase === "morning") return day ? `Day ${day + 1} of ${DAYS}, morning.` : "Just landed.";
  return `Day ${day + 1} of ${DAYS}, bird ${bird + 1} of ${BIRDS}.`;
}

// ---------- Pieces ----------
function scene(seed, { backdrop, birdMark, counter, standing } = look.art) {
  const { shape } = seed === null ? {} : kindOf(seed);
  const birds = seed === null ? "" : [0, 1, 2].map((n) => standing(birdMark(shape, isDeep(seed) ? dressed(makeFlock(seed), n) : plumage(seed, n)), 62 + n * 112)).join("");
  return icon(SCENE, backdrop() + birds + counter, "so-scene");
}
const dress = (seed) => ({ "data-look": look.id, "data-paint": String(seed === undefined ? 0 : kindOf(seed).paint) });
const card = (cls, children, props = {}) => el("div", { class: `card ${cls}`, ...props }, children);
const heading = (text) => el("h3", { class: "card__title", text });
const para = (text, cls = "") => el("p", { class: `card__text ${cls}`, text });
const button = (text, onclick, kind = "") => el("button", { type: "button", class: `button ${kind}`, text, onclick });
const bullets = (texts) => el("ul", { class: "feature-list" }, texts.map((text) => el("li", {}, [el("span", { class: "dot", "aria-hidden": "true" }), el("span", { text })])));
const back = (href, text) => el("p", { class: "view__back" }, el("a", { href, text }));
const heard = ({ letter, sold }) => `${letter} of ${LINES} lines, ${sold} of ${DAYS * BIRDS} birds pleased`;

// Something that loses a flock under way. It asks first, in place of its button, then
// draws the page again.
function askFirst(id, label, question, yes, redraw, act) {
  const box = el("div", { class: "so-ask", "data-ask": id });
  const show = (open) => {
    asking = open ? id : "";
    box.replaceChildren(...(open ? [
      para(question),
      button("Keep them", () => { show(false); box.querySelector("button").focus(); }, "button--ghost"),
      button(yes, () => { asking = ""; act(); redraw(); }, "button--danger"),
    ] : [button(label, () => { show(true); box.querySelector("button").focus(); }, "button--ghost")]));
  };
  show(asking === id);
  return box;
}

// ---------- The front page ----------
function roof({ week, on }) {
  const over = week && isOver(week);
  return card("so so-roof", [
    scene(week?.seed ?? null),
    heading(week ? `The ${kindOf(week.seed).name}` : "An empty roof"),
    para(week ? whereText(week) : "Flocks stop here for five days on their way somewhere else. Open a stall and one will land."),
    week && isDeep(week.seed) ? para(`An advanced flock, with ${extrasText(traitsOf(week.seed))}.`, "card__text--small") : null,
    on.length && !under(week) ? para(`The next flock will be an advanced one, with ${extrasText(on)}.`, "card__text--small") : null,
    el("a", { class: "button", href: "#/stopover/week", onclick: () => { if (!week || over) land(); }, text: !week ? "Open a stall" : over ? "Meet the next flock" : "Go to the stall" }),
    under(week) ? askFirst("roof", "Another flock instead", "Send them on, and lose what you’ve worked out? They won’t be in your atlas.", "Send them on", () => { front(); view.querySelector(".so-roof .button").focus(); }, land) : null,
  ], dress(week?.seed));
}

// What the next flock may have besides. It asks before sending anybody on.
function advanced({ week, on }) {
  const again = () => { const at = document.activeElement?.id; front(); if (at) view.querySelector(`#${at}`)?.focus({ preventScroll: true }); };
  const turn = (t, yes) => { const s = loadStopover(); saveStopover({ ...s, on: TRAITS.filter((x) => (x === t ? yes : s.on.includes(x))) }); again(); };
  return card("so-advanced", [
    heading("Advanced flocks"),
    para("If you’d like it harder, choose what else the next flock’s language can do. Mix as many as you like. Every one can still be worked out, but you’ll need more of what you hear."),
    ...TRAITS.map((t) => {
      const box = el("input", { type: "checkbox", class: "switch", id: `so-on-${t}`, "aria-describedby": `so-about-${t}`, onchange: () => turn(t, box.checked) });
      box.checked = on.includes(t);
      return el("label", { class: "switch-row" }, [el("span", {}, [el("strong", { text: EXTRAS[t][0] }), el("span", { class: "so-about", id: `so-about-${t}`, text: EXTRAS[t][1] })]), box]);
    }),
    !on.length ? para("With none chosen, flocks are as they’ve always been.", "card__text--small")
      : under(week) ? askFirst("deep", "Meet one now", `Send the ${kindOf(week.seed).name} on, and lose what you’ve worked out? They won’t be in your atlas.`, "Send them on", () => { location.hash = "#/stopover/week"; }, land)
        : el("a", { class: "button", href: "#/stopover/week", onclick: land, text: "Meet one now" }),
  ]);
}

// Each look as a small picture of whoever is on the roof.
function lookAndSound({ week }) {
  const seed = week?.seed ?? FIRST;
  const sound = el("input", { type: "checkbox", class: "switch", id: "stopover-sound", onchange: () => {
    setSound(sound.checked);
    window.dispatchEvent(new Event("pocket:progress")); // so the switch in Settings follows
    if (sound.checked) { wake(); sing(song(makeFlock(seed), [0, 1, 2]), 120); } else hush();
  } });
  sound.checked = soundOn();
  return card("", [
    el("h3", { class: "card__title", id: "so-looks", text: "Look and sound" }),
    el("div", { class: "so-looks", role: "radiogroup", "aria-labelledby": "so-looks" }, LOOKS.map(({ id, name, art }) => el("label", { class: "so-look" }, [
      el("input", { type: "radio", name: "stopover-look", value: id, checked: id === look.id, onchange: () => { wear(id); view.querySelector(".so-roof").replaceWith(roof(loadStopover())); } }),
      el("span", { class: "so so-look__roof", "data-look": id, "data-paint": String(kindOf(seed).paint), "aria-hidden": "true" }, icon(SCENE, art.backdrop() + art.standing(art.birdMark(kindOf(seed).shape, plumage(seed, 0)), 180) + art.counter, "so-scene")),
      el("span", { class: "so-look__name", text: name }),
    ]))),
    para("Change the look whenever you like. The birds and their language stay the same.", "card__text--small"),
    el("label", { class: "switch-row" }, [el("span", { text: "Sound, in every game" }), sound]),
    para("With sound on, every symbol has a call of its own.", "card__text--small"),
  ]);
}

function daily({ done, daily: now }) {
  const title = heading("Today’s flock");
  if (!now && !done.length) return card("so-daily", [title, para("Everybody gets the same flock on the same day. Yours will be here once you’ve seen your first flock through.")]);
  const late = now && now.day !== today();
  const name = now && `The ${kindOf(now.week.seed).name}`;
  const go = (text, onclick = null) => el("a", { class: "button", href: "#/stopover/today", text, ...(onclick ? { onclick } : {}) });
  if (now && under(now.week)) {
    return card("so-daily", [title, para(`${name}${late ? `, from ${dayText(now.day)}` : ""}. ${whereText(now.week)}`), go("Go to their stall"),
      late ? askFirst("daily", "Meet today’s instead", "Send them on, and lose what you’ve worked out? They won’t be in your atlas.", "Send them on", () => { front(); view.querySelector(".so-daily .button").focus(); }, landToday) : null]);
  }
  if (now && !late) return card("so-daily", [title, para(`${name}. They’ve gone, and there’ll be another flock tomorrow.`), el("a", { class: "button button--ghost", href: `#/stopover/${toCode(now.week.seed)}`, text: "See them in your atlas" })]);
  return card("so-daily", [title, para("Everybody gets the same flock today. It has a stall of its own, so the one on your roof can wait. Missing a day costs nothing."), go("Meet today’s flock", landToday)]);
}

const waysMet = (done) => new Set(done.flatMap((d) => waysOf(d.seed)));
function front() {
  const save = loadStopover();
  const { done } = save;
  view.replaceChildren(
    back("#/games", "‹ All games"),
    el("h2", { class: "view__title", text: "Stopover" }),
    el("p", { class: "view__lead", text: "Birds from far away, and a stall on a roof. Work out what they’re saying by selling them things." }),
    roof(save),
    daily(save),
    card("so-atlas-card", [
      heading("Your atlas"),
      para(done.length ? `${done.length === 1 ? "One flock" : `${done.length} flocks`}, and ${waysMet(done).size} of ${WAYS.length} ways of speaking.` : "Every flock you see through goes in here, with its dictionary, its letter and a code to meet it again."),
      el("a", { class: "button button--ghost", href: "#/stopover/atlas", text: "Open the atlas" }),
    ]),
    advanced(save),
    card("", [heading("How to play"), bullets([...HOW, "Every flock speaks a language of its own, and each one can be worked out from what the birds do."])]),
    lookAndSound(save),
  );
}

// ---------- The atlas ----------
function atlas() {
  const { week, done } = loadStopover();
  const ways = waysMet(done);
  const list = [...done].reverse();
  const says = el("p", { class: "card__text", role: "status" });
  const input = el("input", { class: "input so-code", id: "so-code", autocomplete: "off", autocapitalize: "characters", spellcheck: "false", maxlength: "12", placeholder: "XXXX-XXXX" });
  // By its code: somebody else's flock, or one of these again.
  const meet = (event) => {
    event.preventDefault();
    const seed = fromCode(input.value);
    if (seed === null) says.textContent = "That isn’t a flock’s code. Check each letter and number.";
    else if (under(week) && week.seed !== seed && says.dataset.asked !== String(seed)) {
      says.dataset.asked = String(seed);
      says.textContent = `The ${kindOf(week.seed).name} are still on your roof. Tap again to send them on and lose what you’ve worked out.`;
    } else {
      if (!under(week) || week.seed !== seed) put(seed);
      location.hash = "#/stopover/week";
    }
  };
  view.replaceChildren(
    back("#/stopover", "‹ Stopover"),
    el("h2", { class: "view__title", text: "Atlas" }),
    el("p", { class: "view__lead", text: done.length ? "The flocks you’ve seen through, and how it went the first time." : "No flocks yet. Each one you see through goes in here." }),
    ...(done.length ? [card("so-flocks", [
      el("ul", { class: "so-seen" }, list.slice(0, all ? list.length : SHOWN).map((d) => el("li", {}, el("a", { href: `#/stopover/${toCode(d.seed)}` }, [
        el("strong", { text: `The ${kindOf(d.seed).name}` }),
        el("span", { text: `${heard(d)}${isDeep(d.seed) ? `. Advanced: ${extrasText(traitsOf(d.seed))}` : ""}${d.day ? `. Flock of the day, ${dayText(d.day)}` : ""}` }),
      ])))),
      !all && list.length > SHOWN ? button(`Show all ${list.length}`, () => { all = true; atlas(); view.querySelectorAll(".so-seen a")[SHOWN].focus(); }, "button--ghost") : null,
    ])] : []),
    card("", [
      heading("Ways of speaking"),
      para(`You’ve met ${ways.size} of ${WAYS.length}. Each new flock brings one you haven’t, while there are any.`),
      el("ul", { class: "so-ways" }, WAYS.map((way) => el("li", { class: ways.has(way) ? "is-met" : "", text: ways.has(way) ? WAY_NAMES[way] : "Not met yet" }))),
    ]),
    el("form", { class: "card", onsubmit: meet }, [
      heading("Meet a flock by its code"),
      para("Every flock has a code. The same code brings the same birds and the same language, on any phone."),
      el("label", { class: "so-field", for: "so-code" }, [el("span", { text: "Code" }), input]),
      el("button", { type: "submit", class: "button", text: "Meet them" }),
      says,
    ]),
  );
}

// One flock: what they said, and what it meant.
function flockPage(seed) {
  const { week, done } = loadStopover();
  const d = done.find((x) => x.seed === seed);
  const flock = makeFlock(seed);
  const code = toCode(seed);
  const symbols = [...new Set([...flock.days.flat(), ...flock.letter].flatMap(flock.phrase))];
  const said = (phrase) => el("div", { class: "so-phrase so-phrase--mini" }, written(flock, phrase).map((u) => el("span", { class: "so-sym" }, symbolParts(flock, u, roomIn(flock, phrase)))));
  const copy = button("Copy the code", async () => {
    try {
      await navigator.clipboard.writeText(code);
      copy.textContent = "Copied";
    } catch {
      copy.textContent = "Couldn’t copy. Select it instead.";
    }
  }, "button--ghost");
  const again = () => { put(seed); location.hash = "#/stopover/week"; };
  const here = under(week) && week.seed === seed;
  view.replaceChildren(
    back("#/stopover/atlas", "‹ Atlas"),
    el("h2", { class: "view__title", text: `The ${flock.name}` }),
    card("so so-roof so-roof--met", [
      scene(seed),
      isDeep(seed) ? para(`An advanced flock, with ${extrasText(traitsOf(seed))}.`) : null,
      para(`The first time, you got ${heard(d)}.${d.day ? ` They were the flock of ${dayText(d.day)}.` : ""}`),
      para("Their code"),
      el("p", { class: "so-code__text", text: code }),
      copy,
      here ? el("a", { class: "button", href: "#/stopover/week", text: "Go to the stall" })
        : under(week) ? askFirst("again", "Meet them again", `The ${kindOf(week.seed).name} are still on your roof. Send them on, and lose what you’ve worked out?`, "Send them on", () => {}, again)
          : button("Meet them again", again),
    ], dress(seed)),
    card("so", [heading("Their dictionary"), dictionary(flock, symbols)], dress(seed)),
    card("so", [heading("Their habits"), bullets([...habitsOf(flock.habits), ...deepHabits(flock).map((x) => x.text)]), heading("People who speak that way"), bullets([...kinOf(flock.habits), ...deepHabits(flock).map((x) => deepKin(x.trait, flock.habits))])], dress(seed)),
    card("so", [heading("Their letter"), el("ol", { class: "so-heard" }, flock.letter.map((m) => el("li", { class: "so-line" }, [speaker(flock, m) ? el("p", { class: "so-hint", text: speaker(flock, m) }) : null, said(flock.phrase(m)), el("p", { text: `${cap(wholeThing(m))}${m.lies ? ", and never means it" : ""}.` })])))], dress(seed)),
  );
}

// ---------- The stall ----------
function play(id) {
  const daily = id === "today";
  const save = loadStopover();
  const { day, week } = daily ? save.daily : { day: null, week: save.week };
  screen = stall(root, {
    week,
    isFirst: !save.done.length,
    again: known(save, week.seed) && !isOver(week),
    ways: [...waysMet(save.done.filter((d) => d.seed !== week.seed))],
    keep: (now) => { const s = loadStopover(); return saveStopover(daily ? { ...s, daily: { day, week: now } } : { ...s, week: now }); },
    // The atlas keeps how it went the first time.
    finish: (score) => { const s = loadStopover(); if (!known(s, score.seed)) saveStopover({ ...s, done: [...s.done, daily ? { ...score, day } : score] }); },
    after: daily ? "Back to Stopover" : "Meet the next flock",
    next: () => {
      if (daily) { location.hash = "#/stopover"; return; }
      land();
      stop();
      play(id);
    },
  });
}

const cover = (on) => { root.hidden = !on; document.documentElement.classList.toggle("so-open", on); };
function stop() {
  screen?.stop();
  hush();
  screen = null;
  root.replaceChildren();
}

export function enter(id) {
  stop();
  wear();
  asking = "";
  all = false;
  const save = loadStopover();
  const seed = id ? fromCode(id) : null;
  const at = (id === "week" && Boolean(save.week)) || (id === "today" && Boolean(save.daily));
  const met = seed !== null && known(save, seed);
  if (id && !at && !met && id !== "atlas") {
    location.replace(seed === null ? "#/stopover" : "#/stopover/atlas");
    return;
  }
  cover(at);
  if (at) play(id);
  else if (met) flockPage(seed);
  else if (id) atlas();
  else front();
}

// Another part of the app is on screen now.
export function exit() {
  stop();
  cover(false);
}
