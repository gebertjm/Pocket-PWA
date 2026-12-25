// A document's own words and picture, for a room and for the journal.
import { html } from "./dom.js";

export function documentBody(content, id) {
  const doc = content.documents[id];
  const picture = doc.picture ? html("div", { class: `pal-doc__picture pal-doc__picture--${doc.picture}` }) : null;
  if (picture) import("../scenes/pictures.js").then(({ PICTURES }) => picture.append(PICTURES[doc.picture]()));
  return html("article", { class: "pal-doc" }, [picture, ...doc.lines.map((text) => html("p", { text }))]);
}
