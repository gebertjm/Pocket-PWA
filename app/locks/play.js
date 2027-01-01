// Cracking a lock. Everything on the screen comes from the tries so far, so it's the same after
// a reload. What a slip did stays there until the next press: motion only gets it there.
import { el } from "../quiet/dom.js";
import { keys, lockOf, pinsOf, textOf, tryOf } from "./rules.js";
import { fairOf } from "./fair.js";
import { held, inside, lid, plate, top, tryRow } from "./parts.js";
import { GAVE, WHAT, after, against, pinText, said, tries, waysText } from "./words.js";
import { isDone } from "./save.js";

// Milliseconds that the slip is held up to be seen, and until a pin can be pressed again.
// Somebody tapping fast would otherwise start the next try without meaning to.
export const HOLD = 620;
export const READY = 950;

// `play` is the go so far (save.js), `keep(play)` saves it and says whether that worked.
// `shows` is the part this lock is there to show. `give` is how many tries before giving up is
// offered. `counts` is whether the tries are counted against somebody. `next(play)` is what to
// do when it's done, as [words, act] or [words, null, address], and `extra(play)` something more to show then.
export function cracking(root, { play, title, back, keep, shows = null, give = 2, counts = false, next, extra = null }) {
  const lock = lockOf(play.n);
  const kinds = lock.parts.map(([kind]) => kind);
  let about = kinds.includes(shows) ? shows : kinds[0];
  let kept = true;
  let busy = null; // a slip being shown: { slip, pressed, dropping }
  let giving = false;
  let timers = [];

  const side = el("p", { class: "lk-count" });
  const { name, node: head } = top(title, back, "Leave the lock", side);
  const over = el("div", { class: "lk-over" });
  const pins = plate(lock.pins, press);
  const open = el("div", { class: "lk-open" });
  const news = el("p", { class: "lk-news", role: "status" });
  const acts = el("div", { class: "lk-acts" });
  const list = el("ol", { class: "lk-tries", "aria-label": "Your tries, newest first" });
  const more = el("div");
  root.replaceChildren(head, el("div", { class: "lk-body" }, [over, pins.node, open, news, acts, more, list]));

  function press(p) {
    if (busy || isDone(play)) return;
    giving = false;
    if (play.now.includes(String(p + 1))) {
      news.className = "lk-news";
      news.textContent = `${p + 1} is already up.`;
      return;
    }
    const now = play.now + textOf([p]);
    const out = tryOf(lock, now);
    if (!out.end) {
      play = { ...play, now };
      kept = keep(play);
      draw();
      return;
    }
    play = { ...play, now: "", tries: [...play.tries, now] };
    kept = keep(play);
    if (out.end === "open") {
      draw();
      acts.querySelector("button, a")?.focus({ preventScroll: true });
      return;
    }
    busy = { slip: out, pressed: p, dropping: false };
    draw();
    pins.jolt(out, p);
    timers = [setTimeout(() => { busy = { ...busy, dropping: true }; draw(); }, HOLD), setTimeout(() => { busy = null; draw(); }, READY)];
  }

  function giveUp() {
    play = { ...play, now: "", gave: true };
    kept = keep(play);
    draw();
    acts.querySelector("button, a")?.focus({ preventScroll: true });
  }

  function endNews() {
    const many = play.tries.length;
    return play.gave ? `One way in was ${[...textOf(keys(lock)[0])].join(" ")}. ${waysText(play.n)}` : `Open in ${tries(many)}, ${against(many, play.n)}. ${waysText(play.n)}`;
  }

  function draw() {
    const done = isDone(play);
    const was = play.tries.at(-1);
    const slip = busy?.slip ?? (!play.now && !done && was ? tryOf(lock, was) : null);
    const pressed = busy?.pressed ?? (was ? pinsOf(was).at(-1) : -1);
    const key = root.contains(document.activeElement) ? document.activeElement.dataset.key : null;
    side.replaceChildren(el("b", { text: done ? (play.gave ? "Lid off" : `${tries(play.tries.length)}`) : `Try ${play.tries.length + (busy ? 0 : 1)}` }), !kept ? "Can’t save: storage is full" : `Fair number ${fairOf(play.n)}`);
    over.replaceChildren(...(done ? [] : [lid(kinds, about, (kind) => { about = kind; draw(); }), el("p", { class: "lk-what", text: WHAT[about] })]));
    pins.node.hidden = done;
    pins.show({ up: busy ? (busy.dropping ? [] : held(busy.slip)) : pinsOf(play.now), slip, pressed, dropping: Boolean(busy) });
    open.replaceChildren(...(done ? [inside(lock)] : []));
    news.className = `lk-news${done && !play.gave ? " is-open" : slip ? " is-slip" : ""}`;
    news.textContent = done ? endNews() : slip ? `${said(slip, pressed, lock.pins)} ${after(slip)}` : play.now ? `${pinText(pinsOf(play.now))} ${play.now.length > 1 ? "are" : "is"} up.` : "Press any pin to start. Get them all up in one go: one slip drops them all.";
    acts.replaceChildren(...(done ? end() : !busy && play.tries.length >= give ? [giving
      ? el("div", { class: "lk-sure" }, [el("p", { text: `Take the lid off? This lock can’t be tried again.${counts ? ` ${GAVE}` : ""}` }), el("button", { type: "button", class: "lk-button", "data-key": "give", onclick: () => { giving = false; draw(); }, text: "Keep trying" }), el("button", { type: "button", class: "lk-button lk-button--main", "data-key": "sure", onclick: giveUp, text: "Take it off" })])
      : el("button", { type: "button", class: "lk-button", "data-key": "give", onclick: () => { giving = true; draw(); }, text: "Give up and look inside" })] : []));
    more.replaceChildren(...[done && extra ? extra(play) : null].filter(Boolean));
    list.replaceChildren(...play.tries.map((text, i) => el("li", {}, tryRow(lock, text, i))).reverse());
    if (key) root.querySelector(`[data-key="${key}"]`)?.focus({ preventScroll: true });
  }
  function end() {
    const [words, act, href] = next(play);
    return [href ? el("a", { class: "lk-button lk-button--main", "data-key": "next", href, text: words }) : el("button", { type: "button", class: "lk-button lk-button--main", "data-key": "next", onclick: act, text: words })];
  }

  const typed = (e) => { if (/^[1-9]$/.test(e.key) && Number(e.key) <= lock.pins && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) press(Number(e.key) - 1); };
  document.addEventListener("keydown", typed);
  draw();
  name.focus({ preventScroll: true });
  return { stop() { timers.forEach(clearTimeout); document.removeEventListener("keydown", typed); } };
}
