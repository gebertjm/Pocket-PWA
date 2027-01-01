// Opposite Number (docs/opposite/). app.js loads this the first time it's opened, and calls
// enter() for each of its routes:
//   #/opposite        what it is
//   #/opposite/house  the house
import { el } from "../quiet/dom.js";
import { wake } from "../quiet/ring.js";
import { play } from "./play.js";

const view = document.querySelector('[data-view="opposite"]');
const root = document.querySelector("#opposite");
let inside = null;

const para = (text) => el("p", { class: "card__text", text });

function front() {
  view.replaceChildren(
    el("p", { class: "view__back" }, el("a", { href: "#/games", text: "‹ All games" })),
    el("h2", { class: "view__title", tabindex: "-1", text: "Opposite Number" }),
    el("p", { class: "view__lead", text: "A tall, narrow house, and one exactly like it across the square." }),
    el("div", { class: "card" }, [
      el("h3", { class: "card__title", text: "A first look" }),
      para("This is one landing, one door and an evening, to find out whether the house is a good place to be. It takes about three minutes, and there’s nothing to solve yet."),
      para("It’s better with sound, and with the phone held upright."),
      el("a", { class: "button", href: "#/opposite/house", text: "Go in", onclick: wake }),
    ]),
  );
}

function close() {
  if (!inside) return;
  inside.then((game) => game.stop());
  inside = null;
  root.hidden = true;
  root.replaceChildren();
  delete root.dataset.step;
  document.documentElement.classList.remove("on-open");
}

export function enter(sub) {
  front();
  if (sub !== "house") { close(); return; }
  if (inside) return;
  root.hidden = false;
  document.documentElement.classList.add("on-open");
  inside = play(root, { leave: () => { location.hash = "#/opposite"; } });
}
export const exit = close;
