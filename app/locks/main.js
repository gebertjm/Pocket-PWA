// Locksmiths (docs/locks/). app.js loads this the first time the game is opened, and calls
// enter() for each of its routes:
//   #/locks            the lock of the day, the first six, the bench, the swaps and how to play
//   #/locks/day        the lock of the day, learn-1 to learn-6 the first six, and more a made-up one
//   #/locks/bench      building a lock, and shelf the ones that are built, to send
//   #/locks/post       the swaps, and where a message is pasted
//   #/locks/swap-3     one swap: for-3-1 is the first of their locks, watch-3-1 their go at the
//                      first of mine, and send-3 choosing locks to send back
//   #/locks/seen       a go that was pasted and isn't part of a swap
import { el } from "../quiet/dom.js";
import { lockOf, score } from "./rules.js";
import { fairOf } from "./fair.js";
import { read, toCode, toReply } from "./code.js";
import { EMPTY_BENCH, SWAP, begin, isDone, loadLocks, nextId, playOf, saveLocks, withPlay, withSwap } from "./save.js";
import { LEARN, SHOWS, dayLock, makeLock } from "./more.js";
import { cracking } from "./play.js";
import { bench } from "./bench.js";
import { watching } from "./watch.js";
import { sendable } from "./parts.js";
import { street } from "./art.js";
import { HOW, NAME, WHAT, backMessage, cap, count, dayMessage, dayText, insideText, locksMessage, some, tries, wentText, word } from "./words.js";

const view = document.querySelector('[data-view="locks"]');
const root = document.querySelector("#locks");
const SHOWN = 10; // swaps, or locks on the shelf, before "Show them all"
let screen = null;
let all = false; // whether a list shows everything
let asking = ""; // what is being asked about before it's done
let chosen = []; // locks picked on the shelf
let told = ""; // what came of the last message, for the page it led to
let held = null; // locks from a message that could belong to more than one swap
let seen = null; // a go to watch that isn't part of a swap

const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const daysIn = (day) => Date.parse(`${day}T00:00:00Z`) / 864e5;
const go = (to) => { location.hash = `#/locks${to ? `/${to}` : ""}`; };
const change = (how) => saveLocks(how(loadLocks()));

// ---------- Pieces ----------
const card = (children, cls = "") => el("div", { class: `card ${cls}` }, children);
const heading = (text) => el("h3", { class: "card__title", text });
const para = (text, cls = "") => el("p", { class: `card__text ${cls}`, text });
const button = (text, onclick, kind = "") => el("button", { type: "button", class: `button ${kind}`, text, onclick });
const link = (text, to, kind = "") => el("a", { class: `button ${kind}`, href: `#/locks/${to}`, text });
const back = (href, text) => el("p", { class: "view__back" }, el("a", { href, text }));
const bullets = (items) => el("ul", { class: "feature-list" }, items.map((item) => el("li", {}, [el("span", { class: "dot", "aria-hidden": "true" }), el("span", {}, item)])));
const page = (title, lead, children, from = back("#/locks", "‹ Locksmiths")) => view.replaceChildren(...[from, el("h2", { class: "view__title", text: title }), el("p", { class: "view__lead", text: lead }), ...children].filter(Boolean));
// What came of pasting something, said once.
function news() {
  const text = told;
  told = "";
  return text ? el("p", { class: "card lk-told", role: "status", text }) : null;
}
// Something that can't be undone. It asks first, in place of its button.
function askFirst(id, label, question, yes, act) {
  const box = el("div", { class: "lk-askfirst" });
  const show = (open) => {
    asking = open ? id : "";
    box.replaceChildren(...(open ? [para(question), button("Keep it", () => { show(false); box.querySelector("button").focus(); }, "button--ghost"), button(yes, () => { asking = ""; act(); }, "button--danger")]
      : [button(label, () => { show(true); box.querySelector("button").focus(); }, "button--ghost")]));
  };
  show(asking === id);
  return box;
}

// ---------- The front page ----------
const howFar = (play) => (!play || (!play.tries.length && !play.now) ? "" : isDone(play) ? `${wentText(play)}.` : `${tries(play.tries.length)} so far.`);

function dayCard(save) {
  const play = playOf(save, dayLock(daysIn(today())));
  const done = isDone(play);
  return card([
    heading("The lock of the day"),
    para(done ? `${wentText(play)}, and its fair number was ${fairOf(play.n)}. There’ll be another tomorrow.` : `Everybody has the same one, and one go at it. ${howFar(play) || "Missing a day costs nothing."}`),
    link(done ? "See how it went" : play ? "Go on with it" : "Open today’s lock", "day", done ? "button--ghost" : ""),
  ]);
}
function learnCard(save) {
  const plays = LEARN.map((n) => playOf(save, n));
  const many = plays.filter(isDone).length;
  return card([
    heading("Six to learn on"),
    para(many === LEARN.length ? "You’ve been through all six." : "The first three each bring in a new part. They get harder after that."),
    el("div", { class: "lk-six" }, plays.map((play, i) => el("a", { href: `#/locks/learn-${i + 1}`, class: isDone(play) ? "is-done" : "", "aria-label": `Lock ${i + 1}${play ? `. ${howFar(play)}` : ""}` }, [el("b", { text: String(i + 1) }), el("span", { text: isDone(play) ? (play.gave ? "seen" : tries(play.tries.length)) : play?.tries.length ? "begun" : "" })]))),
  ]);
}
const waiting = (save) => save.swaps.reduce((sum, { theirs }) => sum + theirs.filter((n) => !isDone(playOf(save, n))).length, 0);
function swapCard(save) {
  const many = waiting(save);
  return card([
    heading("The shop across the street"),
    para(many ? `${cap(some(many))} ${many === 1 ? "is" : "are"} waiting for you to open.` : "Build up to three locks and send them to a friend. They send theirs, and whoever needs fewer tries wins."),
    el("div", { class: "button-row" }, [link("Swaps", "post", many ? "" : "button--ghost"), link(save.shelf.length ? "The bench" : "Build a lock", "bench", many ? "button--ghost" : ""), save.shelf.length ? link(`Your shelf (${save.shelf.length})`, "shelf", "button--ghost") : null]),
  ]);
}
const moreUnder = (save) => save.plays.findLast((p) => p.as === "more" && !isDone(p));
function another(pins) {
  const save = loadLocks();
  const n = makeLock(pins, Math.random, (x) => Boolean(playOf(save, x)));
  saveLocks(begin(save, n, "more"));
}
function moreCard(save) {
  const under = moreUnder(save);
  const open = save.plays.filter((p) => p.as === "more" && isDone(p) && !p.gave);
  const [took, fair] = [open.reduce((sum, p) => sum + p.tries.length, 0), open.reduce((sum, p) => sum + fairOf(p.n), 0)];
  return card([
    heading("More locks"),
    para(under ? `There’s one under way, with ${word(lockOf(under.n).pins)} pins. ${howFar(under)}` : open.length ? `You’ve opened ${open.length}, in ${tries(took)}. Their fair numbers add up to ${fair}.` : "As many as you like, each made up on the spot, and always one that opens."),
    under ? link("Go on with it", "more") : el("div", { class: "button-row" }, [4, 5].map((pins) => button(`${cap(word(pins))} pins`, () => { another(pins); go("more"); }, pins === 4 ? "button--ghost" : ""))),
  ]);
}

function front() {
  const save = loadLocks();
  page("Locksmiths", "Work out how a lock is put together from the way it refuses to open. Then build one for somebody else.", [
    street(),
    dayCard(save),
    learnCard(save),
    swapCard(save),
    moreCard(save),
    card([heading("How to crack a lock"), bullets(HOW), heading("The parts"), bullets(Object.keys(NAME).map((kind) => [el("b", { text: `${NAME[kind]}. ` }), WHAT[kind]]))]),
    para("This is a preview. A proper look and sound come next, and then a shelf of old locks with makers of their own.", "card__text--small lk-small"),
  ], back("#/games", "‹ All games"));
}

// ---------- The shelf, and choosing locks to send ----------
function shelf(swap = null) {
  const save = loadLocks();
  const need = swap?.theirs.length ?? 0; // as many back as they sent, so that the tries can be compared
  const most = need || SWAP;
  chosen = chosen.filter((n) => save.shelf.some((k) => k.n === n)).slice(0, most);
  const sent = (n) => save.swaps.filter((s) => s.mine.includes(n)).length;
  const kept = [...save.shelf].reverse();
  const send = el("button", { type: "button", class: "button", onclick: () => post(swap) });
  const count_ = el("p", { class: "card__text", role: "status" });
  const label = () => {
    const ok = need ? chosen.length === need : chosen.length > 0;
    send.disabled = !ok;
    send.textContent = ok ? `Send ${chosen.length === 1 ? "this lock" : `these ${word(chosen.length)}`}` : need ? `Choose ${word(need)}` : "Choose some to send";
    count_.textContent = need ? `They sent ${word(need)}, so it’s ${word(need)} back.${save.shelf.length < need ? ` You need ${some(need - save.shelf.length)} more.` : ""}` : "Up to three go in one swap. Three is fairest, because any one lock can be lucky.";
    view.querySelectorAll(".lk-kept input").forEach((box) => { box.disabled = !box.checked && chosen.length >= most; });
  };
  page(swap ? "Send some back" : "Your shelf", kept.length ? "Locks you’ve built and opened yourself. Only you can see inside them." : "Nothing here yet. A lock goes on the shelf once you’ve opened it yourself.", [
    kept.length ? card([
      count_,
      el("ul", { class: "lk-kept" }, kept.slice(0, all ? kept.length : SHOWN).map(({ n }) => el("li", {}, [
        el("label", {}, [
          el("input", { type: "checkbox", checked: chosen.includes(n), onchange: (e) => { chosen = e.target.checked ? [...chosen, n] : chosen.filter((x) => x !== n); label(); } }),
          el("span", {}, [el("b", { text: `${cap(word(lockOf(n).pins))} pins, fair number ${fairOf(n)}` }), el("span", { text: cap(insideText(lockOf(n))) }), sent(n) ? el("span", { text: `Sent ${sent(n) === 1 ? "once" : `${sent(n)} times`}` }) : null]),
        ]),
        swap ? null : askFirst(`scrap-${n}`, "Scrap it", "Take this lock off the shelf? Swaps it’s in stay as they are.", "Scrap it", () => { change((s) => ({ ...s, shelf: s.shelf.filter((k) => k.n !== n) })); shelf(); }),
      ]))),
      !all && kept.length > SHOWN ? button(`Show all ${kept.length}`, () => { all = true; shelf(swap); }, "button--ghost") : null,
      send,
    ]) : null,
    el("p", {}, link(kept.length ? "Build another" : "Build a lock", "bench", kept.length ? "button--ghost" : "")),
  ], swap ? back(`#/locks/swap-${swap.id}`, "‹ The swap") : undefined);
  label();
}
function post(swap) {
  const save = loadLocks();
  const now = { ...(swap ?? { id: nextId(save), day: today(), theirs: [] }), mine: chosen, back: chosen.map(() => null) };
  chosen = [];
  saveLocks(withSwap(save, now));
  go(`swap-${now.id}`);
}

// ---------- Pasting ----------
// What a message brings. Replies go to the locks they're about, and locks start a swap or finish one.
function take(text) {
  const { locks, replies, broken } = read(text);
  const before = loadLocks();
  let save = before;
  const says = [];
  let to = "";
  for (const reply of replies) {
    const at = (swap) => swap.mine.indexOf(reply.n);
    const mine = save.swaps.filter((swap) => at(swap) >= 0);
    const open = mine.findLast((swap) => !swap.back[at(swap)]);
    const same = mine.findLast((swap) => swap.back[at(swap)]?.tries.join() === reply.tries.join());
    if (same) to ||= `swap-${same.id}`;
    else if (open) {
      save = withSwap(save, { ...open, back: open.back.map((b, i) => (i === at(open) ? { tries: reply.tries, gave: reply.gave } : b)) });
      to ||= `swap-${open.id}`;
    } else if (mine.length || isDone(playOf(save, reply.n)) || save.shelf.some(({ n }) => n === reply.n)) {
      seen = reply;
      to ||= "seen";
    } else says.push("That’s how somebody got on with a lock you haven’t opened. Open it first, and then paste this again.");
  }
  const own = new Set([...save.swaps.flatMap((s) => s.mine), ...save.shelf.map(({ n }) => n)]);
  const theirs = locks.filter((n) => !own.has(n)).slice(0, SWAP);
  const again = save.swaps.findLast((s) => theirs.length && s.theirs.join() === theirs.join());
  if (locks.length && !theirs.length) says.push(locks.length === 1 ? "You built that lock. It’s for somebody else to open." : "You built those locks. They’re for somebody else to open.");
  if (again) to = `swap-${again.id}`;
  else if (theirs.length) {
    const open = save.swaps.filter((s) => !s.theirs.length);
    if (open.length) {
      held = theirs;
      to = "post";
    } else {
      const swap = { id: nextId(save), day: today(), mine: [], theirs, back: [] };
      save = withSwap(save, swap);
      to = `swap-${swap.id}`;
    }
  }
  if (save !== before && !saveLocks(save)) says.push("Couldn’t save that. Storage may be full or blocked.");
  if (broken && !to) says.push("There’s a letter or number wrong in that code. Ask for the message again, and copy all of it.");
  else if (broken) says.push("One of the codes in that message was broken, so it was left out.");
  if (!locks.length && !replies.length && !broken) says.push("There’s no lock in that message. Copy all of it, and try again.");
  return { to, says: says.join(" ") };
}
function pasteCard(where) {
  const says = el("p", { class: "card__text", role: "status" });
  const box = el("textarea", { class: "input lk-message", id: "lk-paste", rows: "3", autocomplete: "off", autocapitalize: "characters", spellcheck: "false", placeholder: "XXX-XXX" });
  const open = (event) => {
    event?.preventDefault();
    const { to, says: words } = take(box.value);
    if (!to) { says.textContent = words; return; }
    told = words;
    if (to === where) enter(where); else go(to);
  };
  const paste = async () => {
    try {
      box.value = await navigator.clipboard.readText();
    } catch {
      says.textContent = "Couldn’t read what you copied. Hold your finger on the box, and paste it there.";
      box.focus();
      return;
    }
    open();
  };
  return el("form", { class: "card", onsubmit: open }, [
    el("h3", { class: "card__title" }, el("label", { for: "lk-paste", text: "A message from a friend" })),
    para("Copy their whole message, with a lock or a reply in it, and paste it here."),
    box,
    el("div", { class: "button-row" }, [navigator.clipboard?.readText ? button("Paste", paste) : null, el("button", { type: "submit", class: "button button--ghost", text: "Open it" })]),
    says,
  ]);
}

// ---------- Swaps ----------
const sums = (save, swap) => {
  const plays = swap.theirs.map((n) => playOf(save, n));
  const [mine, yours] = [plays.length > 0 && plays.every(isDone), swap.back.length > 0 && swap.back.every(Boolean)];
  return { plays, you: mine ? plays.reduce((sum, p) => sum + score(p), 0) : null, them: yours ? swap.back.reduce((sum, b) => sum + score(b), 0) : null };
};
function verdict(save, swap) {
  const { you, them } = sums(save, swap);
  if (!swap.theirs.length) return them === null ? "Waiting for their locks, and for how they got on with yours." : `They took ${tries(them)}. Now it’s their turn to send some.`;
  const left = swap.theirs.filter((n) => !isDone(playOf(save, n))).length;
  if (left) return `${cap(some(left))} to open.`;
  if (!swap.mine.length) return `You took ${tries(you)}. Send some back.`;
  if (them === null) return `You took ${tries(you)}. Waiting to hear how they got on.`;
  if (swap.mine.length !== swap.theirs.length) return `You took ${tries(you)} and they took ${them}, but not for the same number of locks, so nobody won.`;
  return you === them ? `${cap(word(you))} tries each. The argument goes on.` : `You took ${you} and they took ${them}, so ${you < them ? "you won" : "they won"}.`;
}

function swaps() {
  const save = loadLocks();
  const list = [...save.swaps].reverse();
  const settle = (swap) => { const to = swap ? { ...swap, theirs: held } : { id: nextId(save), day: today(), mine: [], theirs: held, back: [] }; held = null; change((s) => withSwap(s, to)); go(`swap-${to.id}`); };
  page("Swaps", "Locks between you and your friends. The first go at each lock is the one that counts.", [
    news(),
    held ? card([
      heading(`${cap(some(held.length))} came`),
      para(`Did ${held.length === 1 ? "it" : "they"} come from somebody you’ve sent locks to?`),
      el("div", { class: "lk-which" }, [...save.swaps.filter((s) => !s.theirs.length).reverse().slice(0, 5).map((s) => button(`Yes, the ${word(s.mine.length)} I sent on ${dayText(s.day, false)}`, () => settle(s), "button--ghost")), button("No, it’s a new swap", () => settle(null), "button--ghost")]),
    ]) : null,
    pasteCard("post"),
    list.length ? card([heading("So far"), el("ul", { class: "lk-swaps" }, list.slice(0, all ? list.length : SHOWN).map((s) => el("li", {}, el("a", { href: `#/locks/swap-${s.id}` }, [el("b", { text: dayText(s.day) }), el("span", { text: verdict(save, s) })])))),
      !all && list.length > SHOWN ? button(`Show all ${list.length}`, () => { all = true; swaps(); }, "button--ghost") : null]) : null,
    card([heading("Start a swap"), para("Choose locks from your shelf, and send them in a message. Your friend needs Pocket too, with Locksmiths turned on in Settings, under Preview."), link(save.shelf.length ? "Choose from your shelf" : "Build a lock", save.shelf.length ? "shelf" : "bench")]),
  ]);
}

function swapPage(swap) {
  const save = loadLocks();
  const { plays, you, them } = sums(save, swap);
  const row = (i, text, action) => el("li", {}, [el("p", {}, [el("b", { text: `Lock ${i + 1}` }), el("span", { text })]), action]);
  const theirs = swap.theirs.length ? card([
    heading("Their locks, for you"),
    el("ul", { class: "lk-locks" }, plays.map((play, i) => row(i, `Fair number ${fairOf(swap.theirs[i])}. ${howFar(play)}`, link(isDone(play) ? "Look" : play ? "Go on" : "Crack it", `for-${swap.id}-${i + 1}`, isDone(play) ? "button--ghost" : "")))),
  ]) : null;
  page(`Swap of ${dayText(swap.day, false)}`, verdict(save, swap), [
    news(),
    el("div", { class: "card lk-score" }, [["You", you], ["Them", them]].map(([who, n]) => el("p", {}, [el("span", { text: who }), el("b", { text: n === null ? "–" : String(n) }), el("span", { text: n === null ? "not done yet" : n === 1 ? "try" : "tries" })]))),
    you === null ? theirs : null,
    you === null ? null : card([heading("Tell them how you got on"), para("They can watch every press."), sendable(backMessage(plays, plays.map((p) => toReply(p.n, p.tries))))]),
    swap.mine.length ? card([
      heading("Your locks, for them"),
      el("ul", { class: "lk-locks" }, swap.mine.map((n, i) => { const went = swap.back[i]; return row(i, `Fair number ${fairOf(n)}. ${went ? `${wentText(went)}.` : "No word yet."}`, went ? link("Watch", `watch-${swap.id}-${i + 1}`) : null); })),
      swap.back.some((b) => !b) ? sendable(locksMessage(swap.mine.map(toCode))) : null,
    ]) : card([heading("Your locks, for them"), para(`They sent ${word(swap.theirs.length)}, so it’s ${word(swap.theirs.length)} back.`), save.shelf.length ? link("Choose from your shelf", `send-${swap.id}`, "button--ghost") : link("Build a lock", "bench", "button--ghost")]),
    you === null ? null : theirs,
    pasteCard(`swap-${swap.id}`),
    askFirst(`end-${swap.id}`, "Clear this swap away", "Clear it away? What’s here goes with it. The locks on your shelf stay.", "Clear it away", () => { change((s) => ({ ...s, swaps: s.swaps.filter((x) => x.id !== swap.id) })); go("post"); }),
  ], back("#/locks/post", "‹ Swaps"));
}

// ---------- The screens that fill the phone ----------
const keepPlay = (play) => saveLocks(withPlay(loadLocks(), play));
function crack(n, as, { day, ...how }) {
  saveLocks(begin(loadLocks(), n, as, day));
  // If nothing can be saved, it can still be played.
  const play = playOf(loadLocks(), n) ?? { n, as, ...(day ? { day } : {}), tries: [], now: "", gave: false };
  return () => cracking(root, { play, keep: keepPlay, ...how });
}
const SCREENS = {
  day() {
    const day = today();
    return crack(dayLock(daysIn(day)), "day", { day, title: "Lock of the day", back: "#/locks", give: 6, next: () => ["Back to Locksmiths", null, "#/locks"], extra: (play) => el("div", { class: "lk-extra" }, [el("p", { text: "Know somebody else who’s opened it? They can watch how you did." }), sendable(dayMessage({ ...play, day }, toReply(play.n, play.tries)))]) });
  },
  learn(i) {
    if (!LEARN[i - 1]) return null;
    const next = () => { const save = loadLocks(); const at = LEARN.findIndex((n, j) => j >= i && !isDone(playOf(save, n))); return at < 0 ? ["Back to Locksmiths", null, "#/locks"] : ["Next lock", null, `#/locks/learn-${at + 1}`]; };
    return crack(LEARN[i - 1], "learn", { title: `Lock ${i} of ${LEARN.length}`, back: "#/locks", shows: SHOWS[i - 1], next });
  },
  more() {
    const under = moreUnder(loadLocks());
    if (!under) return null;
    const { pins } = lockOf(under.n);
    return crack(under.n, "more", { title: "A made-up lock", back: "#/locks", next: () => ["Another lock", () => { another(pins); enter("more"); }] });
  },
  for(id, i) {
    const swap = loadLocks().swaps.find((s) => s.id === id);
    const n = swap?.theirs[i - 1];
    if (n === undefined) return null;
    const next = () => { const save = loadLocks(); const at = swap.theirs.findIndex((x) => !isDone(playOf(save, x))); return at < 0 ? ["Back to the swap", null, `#/locks/swap-${id}`] : ["Their next lock", null, `#/locks/for-${id}-${at + 1}`]; };
    return crack(n, "post", { title: `Their lock ${i}`, back: `#/locks/swap-${id}`, give: 6, counts: true, next });
  },
  watch(id, i) {
    const swap = loadLocks().swaps.find((s) => s.id === id);
    const went = swap?.back[i - 1];
    return went ? () => watching(root, { n: swap.mine[i - 1], ...went, title: `Their go at lock ${i}`, back: `#/locks/swap-${id}` }) : null;
  },
  seen: () => (seen ? () => watching(root, { ...seen, title: "Somebody’s go", back: "#/locks/post" }) : null),
  bench: () => () => bench(root, {
    n: loadLocks().bench,
    empty: EMPTY_BENCH,
    keep: (n) => change((s) => ({ ...s, bench: n })),
    made: (n, way) => { chosen = [n]; return change((s) => (s.shelf.some((k) => k.n === n) ? s : { ...s, shelf: [...s.shelf, { n, way }] })); },
    onShelf: (n) => loadLocks().shelf.some((k) => k.n === n),
    send: "#/locks/shelf",
  }),
};

const cover = (on) => { root.hidden = !on; document.documentElement.classList.toggle("lk-open-screen", on); };
function stop() {
  screen?.stop();
  screen = null;
  root.replaceChildren();
}

export function enter(id) {
  stop();
  asking = "";
  all = false;
  const [what, ...at] = (id ?? "").split("-");
  const numbers = at.map(Number);
  const open = Object.hasOwn(SCREENS, what) ? SCREENS[what](...numbers) : null;
  const swap = ["swap", "send"].includes(what) ? loadLocks().swaps.find((s) => s.id === numbers[0]) : null;
  if (what !== "post") held = null;
  cover(Boolean(open));
  if (open || !["post", "swap"].includes(what)) told = "";
  if (open) screen = open();
  else if (what === "shelf") shelf();
  else if (what === "post") swaps();
  else if (what === "send" && swap && !swap.mine.length) shelf(swap);
  else if (what === "swap" && swap) swapPage(swap);
  else if (id) location.replace("#/locks");
  else front();
}

// Another part of the app is on screen now.
export function exit() {
  stop();
  cover(false);
}
