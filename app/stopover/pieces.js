// Small parts the stall, the notebook and the atlas all show.
import { el, icon } from "../quiet/dom.js";
import { look } from "./looks.js";
import { GOOD_BOX } from "./shapes.js";
import { meaningOf } from "./words.js";
import { meant, nameOf } from "./week.js";

export const good = (g) => icon(GOOD_BOX, look.art.goodMark(g), "so-good");
// What the goods are painted with, once on each page that has any.
export const goodDefs = () => icon("0 0 1 1", look.art.goodDefs, "so-defs");

// A picture with names of its own for the paints it brings along. The first page stays in the
// document while the stall is open, and by the same name its day would be the stall's night.
export function ownNames(inside) {
  const names = new Set([...inside.matchAll(/ id="([^"]+)"/g)].map(([, name]) => name));
  return inside.replace(/( id="|#)([\w-]+)(?="|\))/g, (all, before, name) => (names.has(name) ? `${before}stall-${name}` : all));
}

// A symbol. `mark` is one that goes on it, and `room` a mark to leave space for, so that
// everything in a phrase lines up. A mark by itself goes on an empty ring.
const inked = ({ d, dots, down }) => `<g transform="translate(0 ${down ?? 0})"><path d="${d}"/>${dots.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8"/>`).join("")}</g>`;
export function glyph(symbol, mark = null, room = mark) {
  const ring = '<circle class="so-host" cx="12" cy="12" r="7.5"/>';
  const tall = symbol.joins ? symbol : room;
  return icon(!tall ? "0 0 24 25.6" : tall.down ? "0 0 24 35" : "0 -10 24 35", (symbol.joins ? ring : "") + inked(symbol) + (mark ? inked(mark) : ""), `so-glyph${tall ? " so-glyph--tall" : ""}`);
}

// A phrase as it's written: each symbol `s` with the mark on it, if any, and its place
// `i` in the phrase. A mark with nothing before it stands alone.
export function written(flock, phrase) {
  const out = [];
  phrase.forEach((s, i) => {
    const last = out.at(-1);
    if (flock.joins(s) && last && last.mark === null && !flock.joins(last.s)) last.mark = s;
    else out.push({ s, i, mark: null });
  });
  return out;
}
export const soundOf = (flock, { s, mark = null }) => `${flock.joins(s) ? "-" : ""}${flock.sounds[s]}${mark === null ? "" : `-${flock.sounds[mark]}`}`;
export const aloud = (flock, phrase) => written(flock, phrase).map((u) => soundOf(flock, u)).join(" ");
export const roomIn = (flock, phrase) => { const s = phrase.find((x) => flock.joins(x)); return s === undefined ? null : flock.glyphs[s]; };

// "seed or crust", or "" for no guess.
export function guessText(week, s) {
  const { words = [], own = "" } = week.guess[s] ?? {};
  return [...words.map(nameOf), ...(own.trim() ? [own.trim()] : [])].join(" or ");
}
// The same for a symbol with a mark on it: "seed + ?"
export function guessOf(week, { s, mark = null }) {
  const [a, b] = [guessText(week, s), mark === null ? "" : guessText(week, mark)];
  return mark === null || !(a || b) ? a : `${a || "?"} + ${b || "?"}`;
}

// What's inside a symbol's button, or its place in a phrase that can't be tapped.
export const symbolParts = (flock, unit, room, guess) => [
  glyph(flock.glyphs[unit.s], unit.mark === null || unit.mark === undefined ? null : flock.glyphs[unit.mark], room),
  el("b", { text: soundOf(flock, unit) }),
  guess === undefined ? null : el("span", { class: guess ? "so-sym__guess" : "so-sym__guess is-blank", "aria-hidden": guess ? null : "true", text: guess || "?" }),
];

// A flock's own dictionary. `row(s)` adds what the player thought, where that's known.
export function dictionary(flock, symbols, thought = null) {
  const order = [...symbols].sort((a, b) => meant(flock, a) - meant(flock, b) || flock.wordOf[a] - flock.wordOf[b]);
  return el("table", { class: "so-words" }, [
    el("thead", {}, el("tr", {}, ["Symbol", "It means", ...(thought ? ["You thought"] : [])].map((text) => el("th", { scope: "col", text })))),
    el("tbody", {}, order.map((s) => el("tr", {}, [
      el("td", {}, el("span", { class: "so-words__sym" }, [glyph(flock.glyphs[s]), el("span", { text: soundOf(flock, { s }) })])),
      el("td", { text: meaningOf(flock.wordOf[s], flock.habits) }),
      thought ? el("td", { text: thought(s) }) : null,
    ]))),
  ]);
}
