// The drawings: a shape and one mark for each passenger, so they can be told apart when
// they're small, and an outline for each size. Colours come from ferry.css.
import { icon } from "../quiet/dom.js";
import { KINDS } from "./rules.js";

const mark = (inside) => `<g class="lf-mark">${inside}</g>`;
const line = (d) => `<path class="lf-line" d="${d}"/>`;
const BODY = '<path d="M10 38c0-12 4-17 10-17s10 5 10 17z"/><circle cx="20" cy="14" r="6"/>';
export const ART = {
  clerk: BODY + mark('<path d="M13 10a7 6.5 0 0 1 14 0z"/><rect x="10" y="9.5" width="20" height="2.5" rx="1.2"/>'),
  twin: '<path d="M12 38c0-9 3-13 8-13s8 4 8 13z"/><circle cx="20" cy="19" r="5.5"/>' + mark('<circle cx="12.5" cy="17" r="3"/><circle cx="27.5" cy="17" r="3"/>'),
  goose: '<ellipse cx="17" cy="29" rx="12" ry="7.5"/><path d="M25 30c5-4 1-10 2-18a4.5 4.5 0 1 1 6 2c-2 6 0 12-4 18z"/>' + mark('<path d="M34 9l6 2.5-6 2z"/><path d="M8 27c6-3 11-2 15 2-6 3-11 3-15-2z"/>'),
  fiddler: BODY + mark('<ellipse cx="27" cy="25" rx="4" ry="6" transform="rotate(50 27 25)"/>') + line("M14 31L36 17M29 22l6 8"),
  sleeper: '<circle cx="9" cy="27" r="5.5"/><path d="M12 36c1-9 8-11 14-10s12 4 13 10z"/>' + line("M14 12h6l-6 7h6M25 5h5l-5 6h5"),
  smuggler: BODY + mark('<path d="M7 11c6 2 20 2 26 0-3-2-6-2-7-3l-2-4h-8l-2 4c-1 1-4 1-7 3z"/><path d="M12 24l8 5 8-5v4l-8 5-8-5z"/>'),
  inspector: BODY + mark('<path d="M12 9c2-5 14-5 16 0l1 3H11z"/><rect x="22" y="25" width="9" height="11" rx="1"/>'),
  gambler: BODY + mark('<rect x="14" y="1" width="12" height="9"/><rect x="10" y="9" width="20" height="2.5" rx="1"/><rect x="25" y="22" width="7" height="10" rx="1" transform="rotate(18 28 27)"/>'),
  smith: '<path d="M4 38c0-13 6-19 16-19s16 6 16 19z"/><circle cx="20" cy="12" r="6.5"/>' + mark('<rect x="26" y="12" width="11" height="6" rx="1"/><rect x="30" y="17" width="3" height="16" rx="1"/>'),
  goat: '<path d="M7 20h18l4-8 7 5-3 5-5 1-1 7v8h-4v-7H13v7H9v-9c-3-2-3-6-2-9z"/>' + mark('<path d="M29 13c-2-5-6-6-9-5 4 1 5 4 6 7zM33 23l1 5-3-4z"/>'),
};
const OUTLINE = [
  '<path d="M10 40c0-14 3-22 10-22s10 8 10 22z"/>',
  '<path d="M8 40C8 20 11 8 20 8s12 12 12 32z"/>',
  '<path d="M1 40C1 18 8 4 20 4s19 14 19 36z"/>',
];
export const person = (kind) => icon("0 0 40 40", ART[kind], "lf-who");
export const outline = (size, cls = "") => icon("0 0 40 40", OUTLINE[size], `lf-outline ${cls}`);
export const drop = () => icon("0 0 18 22", '<path d="M9 1c4 6 7 9 7 13a7 7 0 0 1-14 0c0-4 3-7 7-13z"/>', "lf-drop");

// The boat on the estuary, with whoever is aboard, for the first page. Eight lamps wait
// along the far shore, and none of them is lit yet.
const LAMPS = [24, 66, 104, 150, 196, 246, 292, 338];
export function scene(kinds) {
  const shown = kinds.slice(0, 9);
  const seat = (kind, i) => `<g transform="translate(${180 - shown.length * 11 + i * 22 - 4} ${KINDS[kind].size === 2 ? 75 : 78}) scale(.76)">${ART[kind]}</g>`;
  const picture = icon("0 0 360 158", [
    '<rect class="lf-sky" width="360" height="96"/><circle class="lf-moon" cx="298" cy="32" r="13"/>',
    '<path class="lf-far" d="M0 82c40-14 70-10 110-4s70-12 120-8 90-4 130 6v22H0z"/>',
    `<path class="lf-posts" d="${LAMPS.map((x) => `M${x} 88V74m-3 0h6v-6h-6z`).join("")}"/>`,
    '<rect class="lf-water" y="90" width="360" height="68"/>',
    '<path class="lf-ripple" d="M14 104h40M88 98h22M262 101h44M322 112h26M30 142h34M290 144h46M120 150h28"/>',
    `<g class="lf-crowd">${shown.map(seat).join("")}</g>`,
    '<path class="lf-hull-side" d="M54 108h252c-6 20-18 30-34 30H92c-20 0-32-12-38-30z"/><path class="lf-rail" d="M54 108h252"/>',
    '<path class="lf-pole" d="M284 108V72"/><circle class="lf-glow" cx="284" cy="68" r="17"/><circle class="lf-lamp" cx="284" cy="68" r="5"/>',
    '<path class="lf-ripple" d="M70 138h26M240 140h38"/>',
  ].join(""), "lf-scene");
  picture.setAttribute("preserveAspectRatio", "xMidYMid slice"); // on a short phone its top and bottom go
  return picture;
}
