// Quiet Hours (docs/quiet/). app.js loads this the first time the game is
// opened, and calls enter() for each of its routes:
//   #/quiet          the map, and the puzzles of one part of town
//   #/quiet/<id>     one of them
//   #/quiet/reports  the map again, at what people have heard
//   #/quiet/morning  the map again, at what is there once it's all over
import { halves } from "./words.js";
import { mapsOf, soundsOf } from "./sound.js";
import { CHAPTERS, TOWN, TOWNS } from "./towns.js";
import { townArt } from "./art.js";
import { el, icon } from "./dom.js";
import { townMap } from "./hub.js";
import { LOOKS, lookOf } from "./looks.js";
import { playScreen, stars } from "./play.js";
import { hush, pitch, ring, setSound, soundOn, wake } from "./ring.js";
import { loadQuiet, lookId, saveQuiet, setLook, solved } from "./save.js";
import { CHOICES, CLERK, FOUND, LETTER, MORNING, REPORTS, SLIPS, STRAY, VANE } from "./story.js";
import { FIND, IDS, THAW, doubt, isFinding, isFound, isOver, openNow, reportsIn } from "./stray.js";
import { LIGHTS, PLACES } from "./tolling.js";
import { makeWater } from "./water.js";

const view = document.querySelector('[data-view="quiet"]');
const root = document.querySelector("#quiet");
let screen = null;

const LOCK = '<path d="M7 10V8a5 5 0 0 1 10 0v2h1v10H6V10zm2 0h6V8a3 3 0 0 0-6 0z"/>';

function tile(town, i, save, open) {
  const inside = [el("span", { class: "qh-tile__n", text: String(i + 1) }), el("span", { class: "qh-tile__name", text: town.name })];
  if (!open) return el("div", { class: "qh-tile is-shut" }, [...inside, icon("0 0 24 24", LOCK), el("span", { class: "visually-hidden", text: "not open yet" })]);
  const done = save.done[town.id];
  const says = done ? (done.first ? "solved on the first strike" : "solved") : save.tries[town.id] ? "started" : "not solved yet";
  return el("a", { class: `qh-tile${town.id === save.last ? " is-last" : ""}`, href: `#/quiet/${town.id}` }, [...inside, stars(done), el("span", { class: "visually-hidden", text: says })]);
}

// The part of town shown under the map: the one last chosen here, or where the
// next puzzle is.
let chosen = null;
// The last part isn't there until it's found.
const chaptersOf = (save) => (isFound(save) ? CHAPTERS : CHAPTERS.slice(0, -1));
const partOf = (id) => CHAPTERS.find(({ from, to }) => { const i = IDS.indexOf(id); return i >= from && i < to; });
function partNow(save) {
  if (chosen) return chosen;
  const last = save.last && partOf(save.last);
  const open = (c) => TOWNS.slice(c.from, c.to).some((t) => !save.done[t.id]);
  return (last && open(last) ? last : chaptersOf(save).find(open) ?? last ?? CHAPTERS[0]).id;
}

const point = (text) => el("li", {}, [el("span", { class: "dot", "aria-hidden": "true" }), el("span", { text })]);
// What each part of town adds is told once somebody has got that far.
const howTo = (seen) => el("div", { class: "card" }, [
  el("h3", { class: "card__title", text: "How to play" }),
  el("ul", { class: "feature-list" }, [
    point("Sound spreads in rings, a step at a time, and goes round walls."),
    point("A high sound and a low one that arrive together cancel out."),
    point("Choose a tower for each bell, and how late it rings after the clock."),
    point("Everyone asleep must hear nothing. Everyone awake must hear something."),
    ...(seen("the-lanes") ? [
      point("Somebody marked ×2 only hears two sounds at once, both high or both low. That goes for heavy sleepers too, so one sound won’t wake them."),
      point("In gold, the bell in your hand arrives together with another like it."),
    ] : []),
    ...(seen("midwinter") ? [
      point("Snow is slow. Sound takes twice as long to cross it, and gets half as far."),
      point("Somebody with a dotted trail sets off when the clock strikes. Tap them to see where each sound catches up."),
    ] : []),
    ...(seen("the-waterside") ? [
      point("The frozen river is quick. Sound takes half as long to cross it, and gets twice as far."),
      point("Button barks once, in a low voice, at the first sound to reach her. She may bark or sleep: only people have to be right."),
    ] : []),
    ...(seen("the-far-bank") ? [
      point("The Far Bank has a clock of its own. It strikes a tick after the first."),
      point("The rock face sends the clock back. Your bells are too small to echo."),
    ] : []),
    ...(seen("the-thaw") ? [
      point("When the ice goes there is no clock, only your bells. Everybody has to hear one, and Button too, before the water gets to them."),
      point("The number on a house is how many ticks it stays dry."),
      point("A high bell and a low one still cancel out. Put the calm where nobody lives."),
    ] : []),
  ]),
  el("p", { class: "card__text card__text--small", text: "Stars: solve it, and solve it on the first strike without a hint." }),
]);
const letter = ({ date, title, lines } = LETTER, signed = CLERK) => [
  el("p", { class: "qh-slip__date", text: date }),
  el("p", { class: "qh-slip__title", text: title }),
  ...lines.map((text) => el("p", { text })),
  el("p", { class: "qh-slip__signed", text: signed }),
];

// What has been written so far, to read again.
function winter(save) {
  const read = TOWNS.filter((t) => save.done[t.id]);
  return el("details", { class: "card qh-winter" }, [
    el("summary", { class: "card__title", text: "The winter so far" }),
    el("div", { class: "qh-slip" }, letter()),
    ...read.flatMap((t) => [...(t.id === THAW[0] ? [el("div", { class: "qh-slip" }, letter(FOUND, VANE))] : []), el("div", { class: "qh-slip" }, [
      el("p", { class: "qh-slip__date", text: SLIPS[t.id].date }),
      el("p", { class: "qh-slip__title", text: t.name }),
      el("p", { text: SLIPS[t.id].slip }),
      el("p", { class: "qh-slip__after", text: SLIPS[t.id].after }),
    ])]),
  ]);
}

// Each look as a small picture of the first street, with the hour being struck.
function lookAndSound(part) {
  const now = lookOf(lookId()).id;
  const town = TOWN["one-window"];
  let maps = null;
  const plan = town.answer.map(([tower, late]) => ({ tower, late }));
  const picture = (look, i) => {
    const light = look.light[part];
    const canvas = el("canvas");
    // A moment later, one by one, so that the page isn't kept waiting.
    setTimeout(() => {
      if (!canvas.isConnected) return;
      maps ??= mapsOf(town);
      const sounds = soundsOf(town, plan, maps);
      const water = makeWater(canvas, light);
      water.load(maps);
      water.light(town);
      water.frame(sounds, 2.6);
    }, 150 + i * 80);
    return el("span", { class: "qh-look__town", "aria-hidden": "true" }, [canvas, icon("0 0 700 900", townArt(town, { plan, hand: -1, heard: null, listening: null, hints: new Map() }, light.art))]);
  };
  const sound = el("input", { type: "checkbox", class: "switch", id: "quiet-sound", onchange: () => {
    setSound(sound.checked);
    window.dispatchEvent(new Event("pocket:progress"));
    if (sound.checked) { wake(); setTimeout(() => ring([{ at: 0, pitch: pitch([], null), loud: 0.8 }], 1), 120); } else hush();
  } });
  sound.checked = soundOn();
  return el("div", { class: "card" }, [
    el("h3", { class: "card__title", id: "qh-looks", text: "Look and sound" }),
    el("div", { class: "qh-looks", role: "radiogroup", "aria-labelledby": "qh-looks" }, LOOKS.map((look, i) => el("label", { class: "qh-look" }, [
      el("input", { type: "radio", name: "quiet-look", value: look.id, checked: look.id === now, onchange: () => setLook(look.id) }),
      picture(look, i),
      el("span", { class: "qh-look__name", text: look.name }),
    ]))),
    el("p", { class: "card__text card__text--small", text: "Change the look whenever you like. The puzzles stay the same." }),
    el("label", { class: "switch-row" }, [el("span", { text: "Sound, in every game" }), sound]),
  ]);
}

function reportCard(reports) {
  return el("div", { class: "card qh-reports" }, [
    el("h3", { class: "card__title", id: "quiet-reports", tabindex: "-1", text: STRAY.title }),
    ...reports.map((r) => el("blockquote", { class: "qh-report" }, [el("p", { text: `“${r.says}”` }), el("p", { class: "qh-report__who", text: r.who })])),
    el("p", { class: "card__text", text: STRAY.clerk[reports.length - 1] }),
    el("p", { class: "card__text card__text--small", text: "It’s marked on the map. That was before the snow and the ice, so sound went straight, a step a tick." }),
  ]);
}

// Once every report is in: where was it rung from? `picked` is a place on the map.
let picked = null;
let doubted = null; // what was wrong with the last one looked at
const placeName = (id) => { const { name } = PLACES.find((p) => p.id === id); return `the ${name[0].toLowerCase()}${name.slice(1)}`; };
const rang = (n) => (n === 0 ? "with the clock" : `${halves(Math.abs(n))} ${Math.abs(n) <= 1 ? "tick" : "ticks"} ${n < 0 ? "before the clock" : "after it"}`);
function findCard(again) {
  const look = () => {
    const save = loadQuiet();
    const tried = save.tries[FIND]?.strikes ?? 0;
    const why = doubt(picked);
    if (why) {
      const [a, b] = why;
      doubted = `You walk out to ${placeName(picked)}, and there’s no bell. It rang once that night. From there, to reach ${a.who} when it did, it would have rung ${rang(a.at)}. To reach ${b.who}, ${rang(b.at)}.`;
      saveQuiet({ ...save, tries: { ...save.tries, [FIND]: { bells: [], strikes: tried + 1, hints: 0 } } });
      again();
      return;
    }
    saveQuiet(solved(save, FIND, tried === 0));
    [picked, doubted, chosen] = [null, null, "the-thaw"];
    list();
    const note = view.querySelector("#quiet-found");
    note.scrollIntoView({ block: "start" });
    note.focus({ preventScroll: true });
  };
  return el("div", { class: "card qh-find" }, [
    el("h3", { class: "card__title", text: "Where was it?" }),
    el("p", { class: "card__text", role: "status", text: doubted ?? (picked ? `The rings are a step apart. If the bell was at ${placeName(picked)}, all five of them heard it from there.` : "It rang once, and five people heard it. Tap a place on the map to try it.") }),
    el("button", { type: "button", class: "button", disabled: !picked || Boolean(doubted), onclick: look, text: doubted ? "Choose another place" : picked ? `Go out to ${placeName(picked)}` : "Choose a place" }),
  ]);
}

// What the council writes when it's over, and what comes of the answer.
function ending(save) {
  const choose = (choice) => { saveQuiet({ ...loadQuiet(), choice }); list(); const title = view.querySelector("#quiet-morning"); title.scrollIntoView({ block: "center" }); title.focus({ preventScroll: true }); };
  const made = CHOICES[save.choice];
  return el("div", { class: "qh-slip qh-letter" }, [
    ...(made ? [
      el("p", { class: "qh-slip__title", id: "quiet-morning", tabindex: "-1", text: made.says }),
      ...made.lines.map((text) => el("p", { text })),
      el("button", { type: "button", class: "button button--ghost", text: "Think again", onclick: () => choose(null) }),
    ] : [
      ...letter(MORNING),
      el("div", { class: "qh-choice", id: "quiet-morning", tabindex: "-1", role: "group", "aria-label": "Your answer" }, Object.entries(CHOICES).map(([id, { says }]) => el("button", { type: "button", class: "button", text: says, onclick: () => choose(id) }))),
    ]),
  ]);
}

function list() {
  const save = loadQuiet();
  const open = openNow(save);
  const finding = isFinding(save);
  const chapters = chaptersOf(save);
  const count = IDS.filter((id) => save.done[id]).length;
  const first = IDS.filter((id) => save.done[id]?.first).length;
  const listened = IDS.filter((id) => save.listened.includes(id)).length;
  const reports = reportsIn(save);
  const lit = Object.entries(LIGHTS).flatMap(([id, parts]) => (save.done[id] ? parts : []));
  const at = partNow(save);
  const seen = (id) => { const { from, to } = CHAPTERS.find((c) => c.id === id); return IDS.slice(from, to).some((i) => open.has(i)); };
  const parts = chapters.map((c) => ({ id: c.id, total: c.to - c.from, done: IDS.slice(c.from, c.to).filter((id) => save.done[id]).length }));
  const street = el("div", { class: "qh-street" });
  const shown = el("div");
  const show = (id, focus = false) => {
    const { name, from, to } = CHAPTERS.find((c) => c.id === id);
    const map = townMap({ parts, chosen: id, reports, lit, picked: finding ? picked : null, onChoose: (next) => { chosen = next; show(next, true); },
      onPick: finding ? (place) => { picked = place; doubted = null; show(id); shown.querySelector('.qh-map__pick[aria-pressed="true"]').focus({ preventScroll: true }); } : null });
    shown.replaceChildren(map, ...(finding ? [findCard(() => show(id))] : []));
    street.replaceChildren(el("section", { class: "qh-chapter", "aria-labelledby": `qh-${id}` }, [
      el("h3", { class: "qh-chapter__name", id: `qh-${id}` }, [name, el("span", { class: "qh-chapter__count", text: `${parts.find((p) => p.id === id).done} of ${to - from}` })]),
      el("div", { class: "qh-tiles" }, TOWNS.slice(from, to).map((t, i) => tile(t, from + i, save, open.has(t.id)))),
    ]));
    if (focus) shown.querySelector('.qh-map__part[aria-pressed="true"]').focus({ preventScroll: true });
  };
  show(at);
  view.replaceChildren(
    el("p", { class: "view__back" }, el("a", { href: "#/games", text: "‹ All games" })),
    el("h2", { class: "view__title", id: "quiet-title", tabindex: "-1", text: "Quiet Hours" }),
    el("p", { class: "view__lead", text: "The town clock can’t be stopped. Hang bells that cancel it over the beds of everyone asleep." }),
    ...(count ? [] : [el("div", { class: "qh-slip qh-letter" }, letter())]),
    ...(isOver(save) ? [ending(save)] : isFound(save) && !THAW.some((id) => save.done[id]) ? [el("div", { class: "qh-slip qh-letter", id: "quiet-found", tabindex: "-1" }, letter(FOUND, VANE))] : []),
    shown,
    ...(finding ? [reportCard(reports)] : []),
    street,
    el("p", { class: "footnote qh-tally", text: count === IDS.length
      ? `All ${IDS.length} solved, ${first} of them on the first strike. You listened at a window in ${listened}.`
      : finding && !IDS.some((id) => open.has(id) && !save.done[id]) ? `${count} of ${IDS.length} solved. The rest have to do with a bell that nobody hung.`
      : `${count} of ${IDS.length} solved. Three are always open, so you can leave a hard one for later.` }),
    ...(reports.length && !finding ? [reportCard(reports)] : []),
    ...(count ? [winter(save), lookAndSound(at), howTo(seen)] : [howTo(seen), lookAndSound(at)]),
  );
}

// The next one to play: the first that isn't solved after this one, or before it.
function after(save, id) {
  const at = IDS.indexOf(id);
  const open = openNow(save);
  return [...IDS.slice(at + 1), ...IDS.slice(0, at)].map((i) => TOWN[i]).find((t) => !save.done[t.id] && open.has(t.id)) || null;
}

function play(town) {
  const id = town.id;
  const save = loadQuiet();
  saveQuiet({ ...save, last: id });
  const look = lookOf(lookId());
  root.dataset.look = look.id;
  chosen = null;
  screen = playScreen(root, town, {
    number: IDS.indexOf(id) + 1,
    light: look.light[partOf(id).id],
    story: THAW.includes(id) ? { ...SLIPS[id], signed: VANE } : SLIPS[id],
    done: save.done[id],
    tried: save.tries[id],
    onChange: (tried) => { const now = loadQuiet(); saveQuiet({ ...now, tries: { ...now.tries, [id]: tried } }); },
    onListen: () => { const now = loadQuiet(); if (!now.listened.includes(id)) saveQuiet({ ...now, listened: [...now.listened, id] }); },
    onSolved(first) {
      const was = loadQuiet();
      const now = solved(was, id, first);
      const report = !was.done[id] && REPORTS.find((r) => r.after === id);
      const next = after(now, id);
      const then = id === THAW.at(-1) ? { to: "#/quiet/morning", says: "In the morning" } : report ? { to: "#/quiet/reports", says: `What ${report.who} heard` } : next ? { to: `#/quiet/${next.id}`, says: `Next: ${next.name}` } : { to: "#/quiet", says: "The town map" };
      return { kept: saveQuiet(now), done: now.done[id], then };
    },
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
  const save = loadQuiet();
  const at = id === "reports" && reportsIn(save).length ? "#quiet-reports" : id === "morning" && isOver(save) ? "#quiet-title" : null;
  const town = Object.hasOwn(TOWN, id ?? "") ? TOWN[id] : null;
  if (id && !at && !(town && openNow(save).has(id))) {
    location.replace("#/quiet");
    return;
  }
  cover(Boolean(town));
  if (town) play(town);
  else list();
  if (at) {
    const title = view.querySelector(at);
    (title.closest(".card") ?? title).scrollIntoView({ block: "center" });
    title.focus({ preventScroll: true });
  }
}

// Another part of the app is on screen now.
export function exit() {
  stop();
  cover(false);
}
