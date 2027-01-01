// The pieces of Locksmiths that more than one screen needs: the plate with its pins, the lock
// with its lid off, the list of tries, and something to send.
import { el, icon } from "../quiet/dom.js";
import { pinsOf, tryOf } from "./rules.js";
import { NAME, insideText, short, word } from "./words.js";

const BACK = '<path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>';

// The top of every screen that fills the phone. `side` is what goes on the right of it.
export function top(title, back, label, side = null) {
  const name = el("h2", { class: "lk-top__name", tabindex: "-1", text: title });
  return { name, node: el("header", { class: "lk-top" }, [el("a", { class: "lk-plain", href: back, "aria-label": label }, icon("0 0 24 24", BACK)), name, side]) };
}

// ---------- The plate ----------
// `press(pin)` is for somebody's finger. Without it the plate is only to look at.
export function plate(pins, press = null) {
  const all = Array.from({ length: pins }, (_, p) => {
    const tag = el("span", { class: "lk-tag", hidden: true });
    const inner = [el("span", { class: "lk-pin", text: String(p + 1) }), tag];
    const node = press ? el("button", { type: "button", class: "lk-slot", "data-key": `pin-${p + 1}`, onclick: () => press(p) }, inner) : el("div", { class: "lk-slot" }, inner);
    return { node, tag };
  });
  const node = el("div", { class: "lk-plate", ...(press ? { role: "group", "aria-label": "The lock" } : { "aria-hidden": "true" }) }, all.map((a) => a.node));
  return {
    node,
    // `up` is the pins that are up. `slip` is how the last try ended, if it's still to be seen,
    // and `pressed` the pin that ended it. `dropping` is while they're on their way down.
    show({ up = [], slip = null, pressed = -1, dropping = false }) {
      all.forEach(({ node: slot, tag }, p) => {
        const bad = slip && (slip.fell.includes(p) || (slip.end === "stuck" && p === pressed));
        const soft = slip && slip.end === "fell" && p === pressed;
        slot.className = `lk-slot${up.includes(p) ? " is-up" : ""}${dropping ? " is-dropping" : ""}${bad ? " is-bad" : ""}`;
        tag.hidden = !(bad || soft);
        tag.className = `lk-tag${soft ? " lk-tag--soft" : ""}`;
        tag.textContent = soft ? "pressed" : slip?.end === "stuck" ? "stuck" : "fell";
        if (press) slot.setAttribute("aria-label", `Pin ${p + 1}${up.includes(p) ? ", up" : ""}`);
      });
    },
    // The jolt of a slip: the whole lock when it stays shut, or the pin it happened to.
    jolt(slip, pressed) {
      const at = slip.end === "shut" ? node : all[slip.end === "stuck" ? pressed : slip.fell[0]].node;
      at.classList.remove("is-jolted");
      void at.offsetWidth;
      at.classList.add("is-jolted");
    },
  };
}
// What stays up at each moment of a slip: whatever didn't fall, and then nothing.
export const held = (slip) => slip.up.filter((p) => !slip.fell.includes(p));

// ---------- With its lid off ----------
const WIDE = 360;
const TOP = 78;
const LOW = 146;
export const pinAt = (pins, p) => (WIDE / pins) * (p + 0.5);
export function inside(lock, marked = []) {
  const x = (p) => pinAt(lock.pins, p);
  const part = (kind) => lock.parts.find(([k]) => k === kind);
  const mid = (a, b, half) => Math.min(WIDE - half - 4, Math.max(half + 4, (x(a) + x(b)) / 2));
  const says = (at, y, words) => `<text class="lk-in__says" x="${at}" y="${y}" text-anchor="middle">${words}</text>`;
  // From one pin to another, by way of a height above or below them both, with a point at its end.
  const wire = (a, b, y, aside, edge) => { const way = y > edge ? 1 : -1; const to = x(b) + aside; return `<path class="lk-in__wire" d="M${x(a) + aside} ${edge}V${y}H${to}V${edge + 11 * way}"/><path class="lk-in__point" d="M${to} ${edge + 2 * way}l-5 ${10 * way}h10z"/>`; };
  const [rod, stop, spring, lie] = ["rod", "stop", "spring", "false"].map(part);
  let drawn = "";
  if (stop) drawn += wire(stop[2], stop[1], 38, 8, TOP);
  if (rod) drawn += wire(rod[1], rod[2], 174, -8, LOW);
  if (lie) drawn += wire(lie[2], lie[1], 214, 8, LOW);
  if (spring) drawn += `<path class="lk-in__wire" d="M${x(spring[1]) - 6} ${TOP}l-7 -3 14 -5 -14 -5 14 -5 -7 -3"/>`;
  for (let p = 0; p < lock.pins; p++) drawn += `<rect class="lk-in__pin${marked.includes(p) ? " is-marked" : ""}" x="${x(p) - 19}" y="${TOP}" width="38" height="${LOW - TOP}" rx="8"/><text class="lk-in__number" x="${x(p)}" y="${TOP + 43}" text-anchor="middle">${p + 1}</text>`;
  if (stop) drawn += says(mid(stop[1], stop[2], 105), 26, `Stop: ${stop[1] + 1} waits for ${stop[2] + 1}`);
  if (spring) drawn += says(Math.min(WIDE - 34, Math.max(34, x(spring[1]))), 54, "Spring");
  if (rod) drawn += says(mid(rod[1], rod[2], 105), 193, `Rod: ${rod[1] + 1} knocks ${rod[2] + 1} down`);
  if (lie) drawn += says(mid(lie[1], lie[2], 125), 234, `False catch: ${lie[1] + 1} holds only after ${lie[2] + 1}`);
  const svg = icon(`0 0 ${WIDE} 246`, drawn, "lk-in__drawing");
  svg.removeAttribute("aria-hidden");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", lock.parts.length ? `Inside the lock: ${insideText(lock)}` : `${word(lock.pins)} pins, and nothing else yet`);
  return el("div", { class: "lk-in" }, [svg]);
}

// ---------- The lid ----------
// Which parts are inside. Tapping one says what it does.
export const lid = (kinds, open, choose) => el("div", { class: "lk-lid", role: "group", "aria-label": "Parts in this lock" }, [el("span", { text: "Inside:" }), ...kinds.map((kind) => el("button", { type: "button", class: "lk-part", "data-key": `part-${kind}`, "aria-pressed": String(kind === open), onclick: () => choose(kind), text: NAME[kind] }))]);

// ---------- Tries ----------
// `row(i, content)` is for a list where a try can be tapped.
export function tryRow(lock, text, i) {
  const out = tryOf(lock, text);
  const last = pinsOf(text).at(-1);
  return [
    el("span", { class: "lk-try__n", text: `Try ${i + 1}` }),
    el("span", { class: "lk-try__pins" }, [...text].map((c, j) => el("i", { class: j === text.length - 1 && !["open", "shut"].includes(out.end) ? "is-bad" : "", text: c }))),
    el("span", { text: short(out, last) }),
  ];
}

// ---------- Something to send ----------
export function sendable(text, label = "Send it") {
  const says = el("p", { class: "card__text card__text--small", role: "status" });
  const box = el("textarea", { class: "input lk-message", readonly: true, "aria-label": "The message" });
  box.value = text;
  // All of it to be seen, however wide the phone is.
  requestAnimationFrame(() => { box.style.height = `${box.scrollHeight + 4}px`; });
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      says.textContent = "Copied. Paste it into a message.";
    } catch {
      box.focus();
      box.select();
      says.textContent = "Couldn’t copy. It’s selected, so copy it from there.";
    }
  };
  const share = async () => {
    try {
      await navigator.share({ text });
    } catch (error) {
      if (error.name !== "AbortError") copy();
    }
  };
  return el("div", { class: "lk-send" }, [
    box,
    el("div", { class: "button-row" }, [
      navigator.share ? el("button", { type: "button", class: "button", onclick: share, text: label }) : null,
      el("button", { type: "button", class: `button ${navigator.share ? "button--ghost" : ""}`, onclick: copy, text: "Copy the message" }),
    ]),
    says,
  ]);
}
