// Watching somebody else's go, press by press, with the lid off.
import { el } from "../quiet/dom.js";
import { lockOf, pinsOf, run } from "./rules.js";
import { held, inside, plate, top, tryRow } from "./parts.js";
import { after, pinText, said, wentText } from "./words.js";

const STEP = 650; // milliseconds between one press and the next
const SLIP = 1500; // to look at a slip
const DROP = 450;

// `tries` and `gave` are how it went (code.js).
export function watching(root, { n, tries, gave, title, back }) {
  const lock = lockOf(n);
  let [at, far, dropping] = [0, 0, false]; // which try, how many of its presses, and whether they're falling
  let going = true;
  let timer = 0;

  const { name, node: head } = top(title, back, "Stop watching");
  const pins = plate(lock.pins);
  const news = el("p", { class: "lk-news", role: "status" });
  const list = el("ol", { class: "lk-tries lk-tries--tap", "aria-label": "Tries, in order" }, tries.map((text, i) => el("li", {}, el("button", { type: "button", "data-key": `try-${i}`, onclick: () => jump(i) }, tryRow(lock, text, i)))));
  const foot = el("div", { class: "lk-foot" });
  const body = el("div", { class: "lk-body" }, [pins.node, news, inside(lock), list]);
  root.replaceChildren(head, body, foot);

  const out = () => run(lock, pinsOf(tries[at].slice(0, far)));
  const over = () => at === tries.length - 1 && far === tries[at].length;
  function jump(i) {
    [at, far, dropping] = [i, 0, false];
    going = true;
    body.scrollTop = 0; // where the lock is, from a try further down
    draw();
  }
  function step() {
    const { end } = out();
    if (over() && (end === "open" || dropping)) going = false;
    else if (end && !dropping) dropping = true;
    else if (end) [at, far, dropping] = [at + 1, 0, false];
    else far++;
    draw();
  }
  function draw() {
    clearTimeout(timer);
    const so = out();
    const pressed = far ? pinsOf(tries[at])[far - 1] : -1;
    const slip = so.end && so.end !== "open" ? so : null;
    pins.show({ up: dropping ? [] : slip ? held(slip) : so.up, slip, pressed, dropping });
    if (slip && !dropping && going) pins.jolt(slip, pressed);
    news.className = `lk-news${so.end === "open" ? " is-open" : slip ? " is-slip" : ""}`;
    news.textContent = so.end === "open" ? `${wentText({ tries, gave })}.` : slip ? `${said(slip, pressed, lock.pins)} ${over() && gave && dropping ? `${wentText({ tries, gave })}.` : after(slip)}` : far ? `Try ${at + 1}: ${pinText(so.up)} ${far > 1 ? "are" : "is"} up.` : `Try ${at + 1} of ${tries.length}.`;
    list.querySelectorAll("button").forEach((b, i) => { if (i === at) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
    const end = over() && !going;
    const main = end ? "Watch it again" : going ? "Pause" : "Go on";
    if (!foot.children.length) foot.append(el("button", { type: "button", class: "lk-button", onclick: () => jump(at + 1) }), el("button", { type: "button", class: "lk-button lk-button--main", onclick: () => { if (over() && !going) jump(0); else { going = !going; draw(); } } }));
    foot.children[0].textContent = "Next try";
    foot.children[0].disabled = at === tries.length - 1;
    foot.children[1].textContent = main;
    if (going) timer = setTimeout(step, slip && !dropping ? SLIP : dropping ? DROP : STEP);
  }
  draw();
  name.focus({ preventScroll: true });
  return { stop() { clearTimeout(timer); } };
}
