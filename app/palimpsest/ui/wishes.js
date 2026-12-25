// The list of what people have asked for, on a sheet where they have.
import { so } from "../engine/expedition.js";
import { html } from "./dom.js";
import { overWords } from "./words.js";

export const wishList = (content, run) => html("ul", { class: "pal-wishes" }, content.wishes.map((w) => {
  const met = so(content, run, w.when);
  return html("li", { class: [met ? "is-met" : "", w.mine ? "is-mine" : ""].join(" ").trim() || null }, [
    html("span", { class: "pal-wishes__mark", "aria-hidden": "true", text: w.mark }),
    html("span", {}, [html("b", { text: `${w.who}: ` }), html("span", { text: `${w.say}.${w.mine ? ` ${overWords(content, run)}` : ""}` }), html("small", { text: met ? "Done" : "Not yet" })]),
  ]);
}));

// What a move has done for them.
export function wishNews(content, before, after) {
  const met = (run) => content.wishes.filter((w) => so(content, run, w.when));
  const [was, is] = [met(before), met(after)];
  if (is.length === content.wishes.length && was.length < is.length) return "Everybody has what they asked for. The sheet is on the desk in the Vestibule.";
  const names = (list) => list.map((w) => w.who).join(" and ");
  const won = is.filter((w) => !was.includes(w));
  const lost = was.filter((w) => !is.includes(w));
  return [won.length ? `Done for ${names(won)}.` : "", lost.length ? `No longer done for ${names(lost)}.` : ""].filter(Boolean).join(" ");
}
