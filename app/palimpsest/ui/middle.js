// The sheet that has no plates (engine/middle.js): what is in ink there, and a
// pencil. It says where an outline is, and never whether it's right.
import { look, sheetOf } from "../engine/expedition.js";
import { cellName, parseCell, stand } from "../engine/grid.js";
import { left, outlines, upThere } from "../engine/middle.js";
import { move, pencil, rubOut, turn } from "../trestle.js";
import { button, html } from "./dom.js";
import { journalButton } from "./journal.js";
import { drawMiddle, drawPlate } from "./plan.js";
import { doorsOf, list, roomWords, the, where } from "./words.js";

// `middle` is that sheet's content. `through` are the sheets on either side of
// it, the older first, as { content, rooms }: what is known of each. `change`
// takes a function from world to world, and gives the new one and whether it
// could be saved. `next` is the sheet that the year at the top turns to. `tip`
// is added to how to begin.
export function middleScreen(middle, root, { run, world, through, next, tip = "", change, onTurn, onBack, onEnter, onJournal }) {
  const here = upThere(middle, run, world);
  const plan = look(middle, here);
  const sheet = sheetOf(middle, here);
  const name = (plate) => middle.plates[plate].name;
  const turns = (plate) => new Set(middle.plates[plate].cells.map(([x]) => x)).size !== new Set(middle.plates[plate].cells.map(([, y]) => y)).size;
  // What has come since they were last here.
  const last = new Set(world.attested.filter((a) => a.number === run.number - 1).map((a) => a.id));
  const wet = new Set([...sheet.keys()].filter((i) => Object.entries(middle.truth[middle.sheet]).some(([id, e]) => last.has(id) && e.plate === sheet[i].plate && String(e.at) === String(sheet[i].at))));
  let on = null; // the outline in hand
  let chosen = null; // a room in ink
  let shown = new Set([through[0].content.sheet]);
  const came = [...wet].map((i) => sheet[i].plate);
  const kinds = [...new Set(came)].map((p) => (came.indexOf(p) === came.lastIndexOf(p) ? the(middle, p) : `both ${middle.plates[p].name}s`));
  let news = came.length ? `In ink since you were last here: ${kinds.length > 2 ? `${came.length} rooms` : list(kinds)}.` : "";

  const rooms = () => world.pencil || [];
  // The pencil's part of the world, through the Trestle's functions.
  function act(fn) {
    const done = change((w) => { const { pencil: _, ...rest } = w; const to = fn(outlines(middle, w), { rooms: w.pencil || [] }).rooms; return { ...rest, ...(to.length ? { pencil: to } : {}) }; });
    world = done.world;
    news = done.saved ? "" : "This couldn't be saved. Storage may be full or blocked.";
  }

  const el = {
    title: html("h2", { class: "pal-top__title visually-hidden", tabindex: "-1", text: `Expedition ${run.number}, the sheet of ${middle.sheet}` }),
    stage: html("div", { class: "pal-stage pal-stage--pencil" }),
    say: html("div", { class: "pal-say", "aria-live": "polite" }),
    row: html("div", { class: "pal-row" }),
    cards: html("div", { class: "pal-tray pal-tray--pencil", role: "group", "aria-label": "Rooms to pencil in" }),
  };
  root.replaceChildren(
    html("header", { class: "pal-top" }, [
      button("‹", onBack, { cls: "pal-button--icon", "aria-label": "Back" }),
      el.title,
      html("button", { type: "button", class: "pal-button pal-top__year", "aria-label": `The sheet of ${middle.sheet}. Turn to ${next}`, onclick: onTurn }, [html("b", { text: middle.sheet }), html("small", {}, ["⇄", html("span", { text: ` ${next}` })])]),
      journalButton(() => onJournal()),
    ]),
    el.stage, el.say, el.row, el.cards,
  );
  const cards = Object.keys(left(middle, world)).map((id) => {
    const count = html("small");
    const card = html("button", { type: "button", class: "pal-card", "data-pencil": id, onclick: () => { act((c, t) => pencil(c, t, id)); on = rooms().length - 1; chosen = null; render(); } }, [drawPlate(outlines(middle, world), id), html("b", { text: middle.plates[id].short || name(id) }), count]);
    el.cards.append(card);
    return { id, card, count };
  });

  function words() {
    if (on !== null) return `${name(rooms()[on].plate)}, ${where(stand(outlines(middle, world), rooms()[on]))}. Tap the sheet to move it${turns(rooms()[on].plate) ? ", or the outline to turn it" : ""}.`;
    if (chosen !== null) { const room = plan.rooms[chosen]; return `${name(room.plate)}, ${where(room)}, ${doorsOf(room)}. ${roomWords(middle, here, room)}`; }
    if (!Object.values(left(middle, { ...world, pencil: [] })).some((n) => n > 0)) return "Every room on the key is in ink.";
    if (rooms().length) return "Tap an outline to pick it up, or a room in ink to go in.";
    if (tip) return `Choose a room below, to pencil it in. ${tip}`;
    return sheet.length > 1 ? "Tap a room in ink to go in, or pencil in another." : "Only the front hall is in ink. Choose a room below, to pencil it in.";
  }

  function render() {
    const at = document.activeElement;
    const place = at?.dataset?.cell && el.stage.contains(at) ? [el.stage, `[data-cell="${at.dataset.cell}"]`] : at?.dataset?.do && el.row.contains(at) ? [el.row, `[data-do="${at.dataset.do}"]`] : null;
    const bare = outlines(middle, world);
    const drawn = drawMiddle(middle, plan, rooms().map((o) => stand(bare, o)), { on, chosen, wet, through: through.filter((t) => shown.has(t.content.sheet)) });
    // The new cell has the focus before the old one goes, so a tap shows no ring.
    const old = [...el.stage.children];
    el.stage.append(drawn);
    if (place?.[0] === el.stage) drawn.querySelector(place[1])?.focus({ preventScroll: true });
    for (const o of old) o.remove();
    el.say.replaceChildren(html("p", { text: news || words() }));
    const more = left(middle, world);
    for (const { id, card, count } of cards) {
      const squares = middle.plates[id].cells.length;
      card.disabled = more[id] < 1;
      count.textContent = more[id] < 1 ? "on the sheet" : `${squares} ${squares > 1 ? "cells" : "cell"}${more[id] > 1 ? `, ×${more[id]}` : ""}`;
      card.setAttribute("aria-label", `Pencil in the ${name(id)}, ${squares} ${squares > 1 ? "cells" : "cell"}${more[id] > 1 ? `, ${more[id]} left` : more[id] < 1 ? ", on the sheet already" : ""}`);
    }
    const room = chosen === null ? null : plan.rooms[chosen];
    el.row.replaceChildren(...(on !== null ? [
      button("Rub out", () => { act((c, t) => rubOut(t, on)); on = null; render(); }, { "data-do": "rub" }),
      button("Turn", () => { act((c, t) => turn(c, t, on)); render(); }, { "data-do": "turn", disabled: !turns(rooms()[on].plate) }),
      button("Put down", () => { on = null; render(); }, { cls: "pal-button--go", "data-do": "down" }),
    ] : room ? [
      button("Cancel", () => { chosen = null; render(); }, { cls: "pal-button--quiet", "data-do": "cancel" }),
      middle.scenes[room.plate] && plan.reach.has(room) ? button("Go in", () => onEnter(chosen), { cls: "pal-button--go", "data-do": "in", "aria-label": `Go into ${the(middle, room.plate)}` }) : "",
    ] : through.map(({ content }) => {
      const is = shown.has(content.sheet);
      return button(`${is ? "Hide" : "Show"} ${content.sheet}`, () => { shown = new Set(shown); if (is) shown.delete(content.sheet); else shown.add(content.sheet); news = ""; render(); }, { "data-do": content.sheet, "aria-pressed": String(is), "aria-label": `Show what you know of ${content.sheet} through the sheet` });
    })));
    if (place && !el.stage.contains(document.activeElement)) (place[0].querySelector(`${place[1]}:not(:disabled)`) || el.row.querySelector("button:not(:disabled)") || el.title).focus({ preventScroll: true });
  }

  function press(event) {
    const key = event.target.closest?.("[data-cell]")?.dataset.cell;
    if (!key) return;
    const covers = (room) => room.cells.some((c) => cellName(c) === key);
    const bare = outlines(middle, world);
    const over = rooms().map((o) => covers(stand(bare, o)));
    news = "";
    if (on !== null) act((c, t) => (over[on] ? turn(c, t, on) : move(c, t, on, parseCell(key))));
    else if (over.includes(true)) { on = over.lastIndexOf(true); chosen = null; }
    else { const i = plan.rooms.findIndex(covers); chosen = i < 0 || i === chosen ? null : i; }
    render();
  }
  el.stage.addEventListener("click", press);
  el.stage.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    press(event);
  });

  return {
    show(_, { room = null } = {}) { chosen = room; render(); el.title.focus({ preventScroll: true }); },
    refresh() { if (el.stage.isConnected) render(); },
  };
}
