// The Trestle's page in the journal. It draws what the player pencils and says
// nothing about it. Its rules are in ../trestle.js.
import { cellName, parseCell, stand } from "../engine/grid.js";
import { OUTLINES_KEPT, move, pencil, rubOut, turn } from "../trestle.js";
import { button, html } from "./dom.js";
import { drawPlate, drawTrestle } from "./plan.js";
import { doorsOf, where } from "./words.js";

// `get` gives the trestle as it is; `change` saves it changed.
export function trestlePage(content, { get, change }) {
  let on = null; // the outline in hand
  const sheet = html("div", { class: "pal-trestle" });
  const say = html("p", { class: "pal-trestle__say", "aria-live": "polite" });
  const row = html("div", { class: "pal-row pal-row--plain" });
  const cards = html("div", { class: "pal-outlines", role: "group", "aria-label": "Rooms to pencil in" });
  const name = (o) => content.plates[o.plate].name;
  const act = (fn) => { change(fn); render(); };

  for (const [id, p] of Object.entries(content.plates)) {
    if (id === content.start.plate || p.lost || !p.copies) continue;
    cards.append(html("button", { type: "button", class: "pal-outline", "data-pencil": id, "aria-label": `Pencil in the ${p.name}`, onclick: () => { change((t) => pencil(content, t, id)); on = get().rooms.length - 1; render(); } }, [drawPlate(content, id), html("span", { text: p.short || p.name })]));
  }
  const under = html("input", { type: "checkbox", checked: get().under, onchange: () => change((t) => ({ ...t, under: under.checked })) });

  function render() {
    const trestle = get();
    if (!trestle.rooms[on]) on = null;
    const cell = document.activeElement?.closest?.(".pal-trestle [data-cell]")?.dataset.cell;
    sheet.replaceChildren(drawTrestle(content, trestle.rooms, on));
    if (cell) sheet.querySelector(`[data-cell="${cell}"]`).focus({ preventScroll: true });
    const o = trestle.rooms[on];
    const full = trestle.rooms.length >= OUTLINES_KEPT;
    const room = o && stand(content, o);
    say.textContent = o ? `${name(o)}, ${where(room)}, ${doorsOf(room)}. Tap the sheet to move it.` : full ? "The sheet is full. Rub something out first." : trestle.rooms.length ? "Tap an outline to pick it up." : (content.blank ? "Pencil in a room, to see how a house might go together." : "Pencil in a room and put it where you think it stood.");
    row.replaceChildren(
      button("Turn", () => act((t) => turn(content, t, on)), { disabled: !o }),
      button("Rub out", () => act((t) => rubOut(t, on)), { disabled: !o }),
      button("Put down", () => { on = null; render(); }, { cls: "pal-button--quiet", disabled: !o }),
    );
    for (const c of cards.children) c.disabled = full;
  }

  function press(event) {
    const key = event.target.closest?.("[data-cell]")?.dataset.cell;
    if (!key) return;
    const at = parseCell(key);
    const { rooms } = get();
    const covers = (o) => stand(content, o).cells.some((c) => cellName(c) === key);
    // The outline in hand turns; else it goes where you tap; else you pick one up.
    if (on !== null) return act((t) => (covers(rooms[on]) ? turn(content, t, on) : move(content, t, on, at)));
    const top = rooms.findLastIndex(covers);
    if (top >= 0) { on = top; render(); }
  }
  sheet.addEventListener("click", press);
  sheet.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    press(event);
  });
  render();

  return [
    cards, sheet, say, row,
    html("label", { class: "pal-check" }, [under, html("span", { text: "Show it faintly under the plan" })]),
    html("h3", { text: "What still stands in the grass" }),
    html("ul", { class: "pal-words" }, content.survivals.map((s) => html("li", {}, [html("b", { text: `${s.name[0].toUpperCase()}${s.name.slice(1)}, ${s.between || cellName(s.at)}. ` }), html("span", { text: s.say })]))),
    html("p", { class: "pal-note", text: "The Trestle is yours. Nothing you put on it is ever checked." }),
  ];
}
