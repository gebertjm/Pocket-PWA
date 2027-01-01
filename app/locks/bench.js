// The bench: fit parts to the pins with the lid off, and hear at once whether the lock could be
// opened and how hard it would be. Nothing leaves the bench until its maker has opened it.
import { el } from "../quiet/dom.js";
import { KINDS, LEAST, SIZES, isGood, lockOf, numberOf, pinsOf, textOf, tryOf } from "./rules.js";
import { fairOf } from "./fair.js";
import { HOLD, READY } from "./play.js";
import { held, inside, plate, top } from "./parts.js";
import { NAME, WHAT, after, cap, partText, pinText, said, waysText, word } from "./words.js";

// What to tap, first and then second.
const ASK = {
  rod: ["Rod: tap the pin that does the knocking.", (a) => `Now the pin that ${a} knocks down.`],
  stop: ["Stop: tap the pin that won’t move at first.", (a) => `Now the pin that ${a} waits for.`],
  spring: ["Spring: tap the pin that drops by itself."],
  false: ["False catch: tap the pin that only seems to hold.", (a) => `Now the pin that has to be up before ${a}.`],
};

const put = (box, children) => box.replaceChildren(...children.filter(Boolean));

// `n` is the lock on the bench, and `keep(n)` saves it. `made(n, way)` puts it on the shelf once
// its maker has opened it, `onShelf(n)` is whether it's there already, and `send` is where to go next.
export function bench(root, { n, keep, made, onShelf, empty, send }) {
  let lock = lockOf(n);
  let kept = true;
  let kind = KINDS.find((k) => !lock.parts.some(([x]) => x === k)) ?? null; // the part in hand
  let from = null; // the first of its two pins
  let note = "";
  let trying = null; // while it's being opened: { now, slip, pressed, dropping, open }
  let timers = [];

  const { name, node: head } = top("The bench", "#/locks", "Leave the bench");
  const body = el("div", { class: "lk-body" });
  const foot = el("div", { class: "lk-foot" });
  root.replaceChildren(head, body, foot);
  let pins = null;

  const partOf = (k) => lock.parts.find(([x]) => x === k);
  const number = () => numberOf(lock);
  function fit(parts, pinsNow = lock.pins) {
    lock = { pins: pinsNow, parts: KINDS.flatMap((k) => parts.filter(([x]) => x === k)) };
    kept = keep(number());
  }
  function take(k) {
    kind = k;
    from = null;
    note = "";
    draw();
  }
  function tap(p) {
    if (!kind) return;
    note = "";
    if (kind !== "spring" && from === null) from = p;
    else if (from === p) note = "It needs two different pins.";
    else {
      fit([...lock.parts.filter(([x]) => x !== kind), kind === "spring" ? [kind, p] : [kind, from, p]]);
      kind = KINDS.find((k) => !partOf(k)) ?? null;
      from = null;
    }
    draw();
  }
  function size(many) {
    if (many === lock.pins) return;
    // Whatever was on a pin that isn't there any more comes off.
    fit(lock.parts.filter(([, ...at]) => at.every((p) => p < many)), many);
    take(KINDS.find((k) => !partOf(k)) ?? null);
  }

  // ---------- Building ----------
  function build() {
    const ok = isGood(number());
    const few = lock.parts.length < LEAST;
    const drawing = inside(lock, from === null ? [] : [from]);
    drawing.append(el("div", { class: "lk-in__taps" }, Array.from({ length: lock.pins }, (_, p) => el("button", { type: "button", "data-key": `pin-${p + 1}`, disabled: !kind, "aria-label": `Pin ${p + 1}`, "aria-pressed": String(from === p), onclick: () => tap(p) }))));
    put(body, [
      el("div", { class: "lk-sizes", role: "group", "aria-label": "How many pins" }, SIZES.map((many) => el("button", { type: "button", class: "lk-part", "data-key": `size-${many}`, "aria-pressed": String(many === lock.pins), onclick: () => size(many), text: `${cap(word(many))} pins` }))),
      el("div", { class: "lk-tray", role: "group", "aria-label": "Parts" }, KINDS.map((k) => el("button", { type: "button", "data-key": `part-${k}`, "aria-pressed": String(k === kind), onclick: () => take(k) }, [el("b", { text: NAME[k] }), el("span", { text: partOf(k) ? partText(partOf(k)) : "left out" })]))),
      el("div", { class: "lk-ask" }, [
        el("p", { role: "status", text: note || (!kind ? "Every part is in. Tap one to move it or take it out." : from === null ? ASK[kind][0] : ASK[kind][1](from + 1)) }),
        kind && partOf(kind) ? el("button", { type: "button", class: "lk-button", "data-key": "out", onclick: () => { fit(lock.parts.filter(([x]) => x !== kind)); take(kind); }, text: "Take it out" }) : null,
      ]),
      drawing,
      kind ? el("p", { class: "lk-what", text: WHAT[kind] }) : null,
    ]);
    const there = ok && onShelf(number());
    put(foot, [
      el("p", { class: `lk-news${!ok && !few ? " is-slip" : ""}`, "data-news": "", text: few ? "Fit at least two parts. Any of them can be left out." : ok ? `Fair number ${fairOf(number())}. ${waysText(number())}` : "Nobody could ever open this one. Move something." }),
      there ? el("button", { type: "button", class: "lk-button", "data-key": "new", onclick: clear, text: "Start another" }) : null,
      there ? el("a", { class: "lk-button lk-button--main", "data-key": "send", href: send, text: "It’s on your shelf" })
        : el("button", { type: "button", class: "lk-button lk-button--main", "data-key": "go", disabled: !ok, onclick: () => { trying = { now: "", slip: null, pressed: -1, dropping: false, open: false }; pins = plate(lock.pins, press); body.scrollTop = 0; draw(); }, text: ok ? "Now open it yourself" : "It has to open first" }),
    ]);
  }
  function clear() {
    trying = null;
    fit([], lockOf(empty).pins);
    take(KINDS[0]);
    name.focus({ preventScroll: true });
  }

  // ---------- Opening it, with the lid off ----------
  function press(p) {
    if (trying.dropping || trying.busy || trying.open || trying.now.includes(String(p + 1))) return;
    const now = trying.now + textOf([p]);
    const out = tryOf(lock, now);
    if (!out.end) trying = { now, slip: null, pressed: -1 };
    else if (out.end === "open") {
      trying = { now, slip: null, pressed: p, open: true };
      kept = made(number(), now);
    } else {
      trying = { now: "", slip: out, pressed: p, busy: true };
      draw();
      pins.jolt(out, p);
      timers = [setTimeout(() => { trying = { ...trying, dropping: true }; draw(); }, HOLD), setTimeout(() => { trying = { ...trying, busy: false, dropping: false }; draw(); }, READY)];
      return;
    }
    draw();
    if (trying.open) foot.querySelector("a")?.focus({ preventScroll: true });
  }
  function test() {
    const { now, slip, pressed, busy, dropping, open } = trying;
    pins.show({ up: busy ? (dropping ? [] : held(slip)) : pinsOf(now), slip, pressed, dropping: Boolean(busy) });
    if (!pins.node.isConnected) body.replaceChildren(pins.node, el("p", { class: "lk-news", role: "status", "data-news": "" }), inside(lock));
    const news = body.querySelector("[data-news]");
    news.className = `lk-news${open ? " is-open" : slip ? " is-slip" : ""}`;
    news.textContent = open ? "It opens, so it’s on your shelf and ready to send." : slip ? `${said(slip, pressed, lock.pins)} ${after(slip)}` : now ? `${pinText(pinsOf(now))} ${now.length > 1 ? "are" : "is"} up.` : "Open it once yourself, and it’s ready to send. These tries don’t count.";
    foot.replaceChildren(...(open ? [
      el("button", { type: "button", class: "lk-button", "data-key": "new", onclick: clear, text: "Build another" }),
      el("a", { class: "lk-button lk-button--main", "data-key": "send", href: send, text: "Go to the shelf" }),
    ] : [el("button", { type: "button", class: "lk-button", "data-key": "back", onclick: () => { timers.forEach(clearTimeout); trying = null; draw(); }, text: "Back to building" })]));
  }

  function draw() {
    const key = root.contains(document.activeElement) ? document.activeElement.dataset.key : null;
    if (trying) test();
    else build();
    name.textContent = !kept ? "Can’t save: storage is full" : trying ? "Your lock, lid off" : "The bench";
    if (key) root.querySelector(`[data-key="${key}"]:not(:disabled)`)?.focus({ preventScroll: true });
  }
  draw();
  name.focus({ preventScroll: true });
  return { stop() { timers.forEach(clearTimeout); } };
}
