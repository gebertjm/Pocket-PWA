// The map of Tolling, which the puzzles are chosen from. A part of town goes
// dark, roof by roof, as its puzzles are solved.
import { ACROSS, AFTER, DOWN, LATER, PARTS, PLACES, RIVER } from "./tolling.js";
import { el, icon } from "./dom.js";
import { halves } from "./words.js";

const smooth = (points) => {
  let d = `M${points[0].map((n) => n * 100).join(" ")}`;
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]].map((p) => p.map((n) => n * 100));
    const mid = (a[1] + b[1]) / 2;
    d += `C${a[0]} ${mid} ${b[0]} ${mid} ${b[0]} ${b[1]}`;
  }
  return d;
};
const EAR = '<path d="M-7 5C-13 -2 -12 -15 0 -16C12 -16 14 -4 6 3C2 7 4 14 -3 15C-7 15 -8 12 -8 10M-4 -5C-4 -11 6 -11 5 -4C4 0 0 -1 0 4"/>';
const roof = (kind) => ([x, y]) => `<g transform="translate(${x * 100} ${y * 100}) scale(1.15)" class="${kind}"><path class="qh-map__wall" d="M-13 14V-3H13V14Z"/><path class="qh-map__roof" d="M-18 -2L0 -17L18 -2Z"/><rect class="qh-map__glass" x="-5" y="1" width="10" height="9"/></g>`;

// The frame round a part of town: its roofs, with its name over them.
export function frameOf({ roofs }) {
  const xs = roofs.map(([x]) => x);
  const ys = roofs.map(([, y]) => y);
  const [left, top] = [Math.min(...xs) - 0.32, Math.min(...ys) - 0.62];
  return { left, top, wide: Math.max(...xs) + 0.32 - left, tall: Math.max(...ys) + 0.24 - top };
}

// Where what somebody heard is written: beside the frame they live in, on the side
// nearer to them, an ear over a number. It keeps below the name of their street,
// which can be wider than the frame.
export function earOf([x, y]) {
  const part = PARTS.find((p) => p.roofs.some(([a, b]) => a === x && b === y));
  const { left, top, wide } = frameOf(part);
  const right = x > left + wide / 2;
  return { right, left: right ? left + wide + 0.06 : left - 0.7, top: Math.max(y - 0.38, top + 0.55), wide: 0.64, tall: 0.76 };
}

// `done` and `total` count each part's puzzles, `chosen` is the part shown under
// the map, and `reports` are the ones that have come in. `lit` has the parts whose
// windows are lit again. With `onPick` a place can be picked, and `picked` has
// rings round it, a step apart.
export function townMap({ parts, chosen, reports, lit = [], picked = null, onPick = null, onChoose }) {
  const of = (id) => parts.find((p) => p.id === id);
  const later = of(LATER.id);
  const shown = [...PARTS, LATER, AFTER].filter((p) => of(p.id));
  let s = `<path class="qh-map__bank" d="${smooth(RIVER)}"/><path class="qh-map__river" d="${smooth(RIVER)}"/>`;
  if (picked) {
    const [x, y] = PLACES.find((p) => p.id === picked).at.map((n) => n * 100);
    for (let r = 1; r <= 9; r++) {
      s += `<circle class="qh-map__ring" cx="${x}" cy="${y}" r="${r * 100}"/>`;
      // The number goes on each ring where there's most room for it.
      const [u, v] = [ACROSS * 50 - x, DOWN * 50 - y];
      const far = Math.hypot(u, v);
      s += `<text class="qh-map__far" x="${x + (u / far) * r * 100}" y="${y + (v / far) * r * 100 + 9}" text-anchor="middle">${r}</text>`;
    }
  }
  for (const { id, at, name } of PLACES) {
    if (id === "kiln" && of(AFTER.id)) continue;
    if (later && id === "lock") continue; // the last part has it
    const [x, y] = at.map((n) => n * 100);
    const [tx, anchor] = x < 90 ? [12, "start"] : x > 810 ? [888, "end"] : [x, "middle"];
    s += `<g class="qh-map__place${id === picked ? " is-picked" : ""}"><path d="M${x} ${y - 10}L${x + 10} ${y}L${x} ${y + 10}L${x - 10} ${y}Z"/><text x="${tx}" y="${y + 38}" text-anchor="${anchor}">${name}</text></g>`;
  }
  for (const part of shown) {
    const p = of(part.id);
    // In the Square it's the other way about: a window lights for whoever has the hour.
    const dark = part === LATER ? part.roofs.length : part === AFTER ? part.roofs.length - Math.round((p.done / p.total) * part.roofs.length) : lit.includes(part.id) ? 0 : Math.round((p.done / p.total) * part.roofs.length);
    s += part.roofs.map((r, i) => roof(i < dark ? "is-dark" : "is-lit")(r)).join("");
  }
  for (const { at, late } of reports) {
    const [x, y] = at.map((n) => n * 100);
    const ear = earOf(at);
    const edge = (ear.right ? ear.left : ear.left + ear.wide) * 100;
    s += `<g class="qh-map__ear"><circle cx="${x}" cy="${y}" r="25"/><text x="${edge}" y="${ear.top * 100 + 74}" text-anchor="${ear.right ? "start" : "end"}">${halves(late)}</text><g transform="translate(${edge + (ear.right ? 27 : -27)} ${ear.top * 100 + 20}) scale(1.15)">${EAR}</g></g>`;
  }
  // A step, for anyone who wants to measure.
  if (reports.length) s += '<g class="qh-map__step"><path d="M186 682V670H286V682"/><text x="236" y="656" text-anchor="middle">1 step</text></g>';

  const buttons = shown.map((part) => {
    const p = of(part.id);
    const node = el("button", { class: "qh-map__part", type: "button", "aria-pressed": String(part.id === chosen), "aria-label": `${part.name}, ${p.done} of ${p.total} solved`, onclick: () => onChoose(part.id), text: part.name });
    const { left, top, wide, tall } = frameOf(part);
    Object.assign(node.style, { left: `${(left / ACROSS) * 100}%`, top: `${(top / DOWN) * 100}%`, width: `${(wide / ACROSS) * 100}%`, height: `${(tall / DOWN) * 100}%` });
    return node;
  });
  if (onPick) for (const { id, name, at } of PLACES) {
    const node = el("button", { class: "qh-map__pick", type: "button", "aria-pressed": String(id === picked), "aria-label": name, onclick: () => onPick(id) });
    Object.assign(node.style, { left: `${(at[0] / ACROSS) * 100}%`, top: `${(at[1] / DOWN) * 100}%` });
    buttons.push(node);
  }
  return el("div", { class: `qh-map${later ? " is-high" : ""}`, role: "group", "aria-label": "Map of Tolling" }, [icon(`0 0 ${ACROSS * 100} ${DOWN * 100}`, s), ...buttons]);
}
