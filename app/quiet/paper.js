// A sheet of the council's paper over the screen: a slip or a letter. A tap
// anywhere puts it away.
import { el } from "./dom.js";
import { CLERK } from "./story.js";

export function paper({ date, title, slip, lines = [slip], signed = CLERK, done, onClose }) {
  const close = () => { sheet.remove(); onClose(); };
  const sheet = el("div", { class: "qh-sheet", role: "dialog", "aria-modal": "true", "aria-label": signed === CLERK ? `Slip from the council: ${title}` : `Note: ${title}`, onclick: close,
    onkeydown: (event) => { if (event.key === "Escape") close(); if (event.key === "Tab") event.preventDefault(); } },
  el("div", { class: "qh-slip" }, [
    el("p", { class: "qh-slip__date", text: date }),
    el("p", { class: "qh-slip__title", text: title }),
    ...lines.map((text) => el("p", { text })),
    el("p", { class: "qh-slip__signed", text: signed }),
    el("button", { type: "button", class: "button", text: done }),
  ]));
  return sheet;
}
