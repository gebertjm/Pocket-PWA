// Opposite Number (docs/opposite/). app.js loads this the first time it's opened, and calls
// enter() for each of its routes:
//   #/opposite        what it is
//   #/opposite/house  the house
import { el } from "../quiet/dom.js";
import { wake } from "../quiet/ring.js";
import { play } from "./play.js";
import { loadOpposite, saveOpposite } from "./save.js";

const view = document.querySelector('[data-view="opposite"]');
const root = document.querySelector("#opposite");
let inside = null;

const para = (text) => el("p", { class: "card__text", text });

function front() {
  const life = loadOpposite();
  view.replaceChildren(
    el("p", { class: "view__back" }, el("a", { href: "#/games", text: "‹ All games" })),
    el("h2", { class: "view__title", tabindex: "-1", text: "Opposite Number" }),
    el("p", { class: "view__lead", text: "A tall, narrow house, and one exactly like it across the square." }),
    el("div", { class: "card" }, [
      el("h3", { class: "card__title", text: life?.number ? `Day ${life.number}` : "A job for an electrician" }),
      para(life?.number ? "It’s as you left it." : "The house has been empty for years, and its meter’s still turning. Every door has a brass dial, and the room behind it depends on where the dial’s set."),
      para("It’s better with sound, and with the phone held upright. Everything’s kept as you go."),
      el("a", { class: "button", href: "#/opposite/house", text: "Go in", onclick: wake }),
    ]),
    el("div", { class: "card" }, [
      el("h3", { class: "card__title", text: "How a day goes" }),
      para("You start in the front hall each morning with so much daylight, and every room you walk into takes some of it. Some rooms take fuses, and some doors take a key. What you find is for that day."),
      para("When you’ve had enough, or the light goes, let evening come. Whatever lamps you’ve lit can be seen from the square. By morning the rooms have all changed."),
    ]),
    life?.number ? el("div", { class: "card" }, [
      el("h3", { class: "card__title", text: "Begin again" }),
      para("Forgets every day so far, and starts from the first."),
      el("button", { type: "button", class: "button button--ghost", text: "Start from the beginning", onclick: () => { if (confirm("Forget every day in the house so far, and start again?")) { saveOpposite(null); front(); } } }),
    ]) : "",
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
