// The map of Tolling, which the puzzles are chosen from. A part of town goes
// dark, roof by roof, as its puzzles are solved.
import { ACROSS, DOWN, PARTS, PLACES, RIVER } from "./tolling.js";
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
// nearer to them, an ear over a number.
export function earOf([x, y]) {
  const part = PARTS.find((p) => p.roofs.some(([a, b]) => a === x && b === y));
  const { left, wide } = frameOf(part);
  const right = x > left + wide / 2;
  return { right, left: right ? left + wide + 0.06 : left - 0.7, top: y - 0.38, wide: 0.64, tall: 0.76 };
}

// `done` and `total` count each part's puzzles, `chosen` is the part shown under
// the map, and `reports` are the ones that have come in.
export function townMap({ parts, chosen, reports, onChoose }) {
  const of = (id) => parts.find((p) => p.id === id);
  let s = `<path class="qh-map__bank" d="${smooth(RIVER)}"/><path class="qh-map__river" d="${smooth(RIVER)}"/>`;
  for (const { at, name } of PLACES) {
    const [x, y] = at.map((n) => n * 100);
    const [tx, anchor] = x < 90 ? [12, "start"] : x > 810 ? [888, "end"] : [x, "middle"];
    s += `<g class="qh-map__place"><path d="M${x} ${y - 10}L${x + 10} ${y}L${x} ${y + 10}L${x - 10} ${y}Z"/><text x="${tx}" y="${y + 38}" text-anchor="${anchor}">${name}</text></g>`;
  }
  for (const part of PARTS) {
    const p = of(part.id);
    const dark = p ? Math.round((p.done / p.total) * part.roofs.length) : 0;
    s += part.roofs.map((r, i) => roof(!p ? "is-later" : i < dark ? "is-dark" : "is-lit")(r)).join("");
  }
  for (const { at, late } of reports) {
    const [x, y] = at.map((n) => n * 100);
    const ear = earOf(at);
    const edge = (ear.right ? ear.left : ear.left + ear.wide) * 100;
    s += `<g class="qh-map__ear"><circle cx="${x}" cy="${y}" r="25"/><text x="${edge}" y="${y + 36}" text-anchor="${ear.right ? "start" : "end"}">${halves(late)}</text><g transform="translate(${edge + (ear.right ? 27 : -27)} ${y - 18}) scale(1.15)">${EAR}</g></g>`;
  }
  // A step, for anyone who wants to measure.
  if (reports.length) s += '<g class="qh-map__step"><path d="M186 682V670H286V682"/><text x="236" y="656" text-anchor="middle">1 step</text></g>';

  const buttons = PARTS.map((part) => {
    const p = of(part.id);
    const cls = `qh-map__part${p ? "" : " is-later"}`;
    const node = p
      ? el("button", { class: cls, type: "button", "aria-pressed": String(part.id === chosen), "aria-label": `${part.name}, ${p.done} of ${p.total} solved`, onclick: () => onChoose(part.id), text: part.name })
      : el("span", { class: cls }, [part.name, el("span", { class: "visually-hidden", text: ", not built yet" })]);
    const { left, top, wide, tall } = frameOf(part);
    Object.assign(node.style, { left: `${(left / ACROSS) * 100}%`, top: `${(top / DOWN) * 100}%`, width: `${(wide / ACROSS) * 100}%`, height: `${(tall / DOWN) * 100}%` });
    return node;
  });
  return el("div", { class: "qh-map", role: "group", "aria-label": "Map of Tolling" }, [icon(`0 0 ${ACROSS * 100} ${DOWN * 100}`, s), ...buttons]);
}
