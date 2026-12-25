// What the player chooses to keep, once the end has been (content/epilogue.js):
// the plate for a room of their own, and the things that stand in it. It's kept
// in the world, so it's the same on every expedition from the next one on.
import { holds } from "../engine/rules.js";
import { UNSAVED, button, html, openDialog, pin, unsaved } from "./dom.js";
import { drawPlate } from "./plan.js";

// What the button in the room says.
export const KEEP = { plate: "Look at the plate", things: "Look in the box" };

// One way to ink the plate, or back under the card with it.
function plates({ yours }, world, close, change) {
  const choose = (kind, said) => {
    const { saved } = change(({ yours: _, ...w }) => (kind ? { ...w, yours: kind } : w));
    close(saved ? said : UNSAVED);
  };
  return [
    html("p", { text: "Two squares, in ink. The doors and windows are in pencil, three ways. Go over one of them, and that's what it is. You can always come back and think better of it." }),
    html("div", { class: "pal-stays__pins" }, Object.entries(yours).map(([kind, plate]) => pin(world.yours === kind, { "data-keep": kind, onclick: () => choose(kind, "You go over it in ink, and the other two fade. It will be in the cabinet of the new sheet when you next set out there.") }, [
      html("span", { class: "pal-keep" }, [drawPlate({ plates: yours }, kind), html("span", { text: `${plate.shape}.` })]),
    ]))),
    world.yours ? html("div", { class: "pal-row pal-row--plain" }, button("Put it back", () => choose(null, "You slide it back under the card, and the ink goes with it. The new sheet is only a new sheet again."), { "data-keep": "none" })) : null,
  ];
}

// Some of what there is, and no more than `most`.
function things({ things: all, most }, get, facts, change) {
  const box = html("div", { class: "pal-stays__pins" });
  const fill = (saved = true) => {
    const has = get().things || [];
    const now = facts();
    box.replaceChildren(...Object.entries(all).filter(([id, thing]) => has.includes(id) || holds(now, thing.when)).map(([id, thing]) => {
      const on = has.includes(id);
      return pin(on, { "data-keep": id, disabled: !on && has.length >= most, onclick: () => {
        const done = change(({ things: old = [], ...w }) => { const next = on ? old.filter((t) => t !== id) : [...old, id].slice(0, most); return { ...w, ...(next.length ? { things: next } : {}) }; });
        fill(done.saved);
        box.querySelector(`[data-keep="${id}"]`).focus({ preventScroll: true });
      } }, [html("span", { text: thing.name }), html("small", { text: on ? "in the room" : "" })]);
    }), unsaved(!saved) || "");
  };
  fill();
  return [html("p", { text: "Put out what you like. There's room for five, and it'll be there in every room of yours from now on." }), box];
}

// `keeps` is the content; `done(said)` is told once it's closed, with what came of
// it, if anything did.
export function openKeep(keeps, host, what, { get, change, facts, done }) {
  let said = "";
  const dialog = openDialog(host, what === "plate" ? "Plate XLII" : "A box by the door", (close) => (what === "plate" ? plates(keeps, get(), (text) => { said = text; close(); }, change) : things(keeps, get, facts, change)));
  dialog.addEventListener("close", () => done(said));
  return dialog;
}
