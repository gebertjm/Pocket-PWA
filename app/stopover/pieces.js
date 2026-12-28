// Small parts the stall and the notebook both show.
import { icon } from "../quiet/dom.js";
import { GOOD_BOX, goodMark } from "./art.js";
import { WORDS } from "./tongue.js";

export const good = (g) => icon(GOOD_BOX, goodMark(g), "so-good");
export const glyph = ({ d, dots }) => icon("0 0 24 25.6", `<path d="${d}"/>${dots.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8"/>`).join("")}`, "so-glyph");

// "seed or crust", or "" for no guess.
export function guessText(week, s) {
  const { words = [], own = "" } = week.guess[s] ?? {};
  return [...words.map((w) => WORDS[w]), ...(own.trim() ? [own.trim()] : [])].join(" or ");
}
