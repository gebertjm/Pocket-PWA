// The estuary by night: the town and your quay at the bottom, the sea at the top, and a lamp
// at each landing. It's drawn once in full and shown through a mask, so a lamp lets you see
// what's around it. What it's coloured in is in looks.css.
import { icon } from "../quiet/dom.js";
import { LAMPS } from "./save.js";

export const WIDE = 360;
export const HIGH = 470;
// Where each lamp stands.
export const SPOTS = {
  home: [180, 398],
  mill: [88, 330], yard: [82, 232], rock: [112, 136], light: [97, 44],
  sands: [276, 336], eel: [282, 238], fair: [262, 140], isle: [268, 46],
};

const p = (cls, d) => `<path class="lf-m-${cls}" d="${d}"/>`;
const c = (cls, x, y, r) => `<circle class="lf-m-${cls}" cx="${x}" cy="${y}" r="${r}"/>`;
const LEFT = "M0-12h30c1 4 2 8 4 12 10 22 20 34 16 62-4 26-22 40-14 70 7 26 30 40 28 74-2 32-12 44-2 70 10 28 30 38 40 62 8 22 22 34 44 44 10 6 14 30 16 88H0z";
const RIGHT = "M360 90c-22 8-34 30-32 56 2 24 16 32 12 62-4 28-14 40-16 66-2 34-10 58-34 82-18 18-38 24-52 38-12 14-16 32-18 76h140z";
const house = (x, y, w, h, tall = 10) => p("wall", `M${x} ${y}h${w}v${-h}h${-w}z`) + p("roof", `M${x - 3} ${y - h}h${w + 6}l${-w / 2 - 3} ${-tall}z`) + p("pane", `M${x + w / 2 - 2} ${y - h + 4}h4v5h-4z`);
// What there is to see at each, once its lamp is lit.
const SIGHTS = {
  home: house(142, 446, 20, 20) + house(120, 452, 18, 16) + house(200, 450, 22, 24, 12) + house(226, 456, 18, 16) + p("wood", "M150 424h62v5h-62z") + p("line", "M156 429v12M206 429v12M181 429v12") + p("boat", "M160 412h38c-2 7-6 10-10 10h-18c-5 0-9-3-10-10z"),
  mill: p("wall", "M22 336h38v-46H22z") + p("roof", "M18 290h46L41 270z") + p("pane", "M31 298h6v8h-6zM45 298h6v8h-6zM31 315h6v8h-6z") + c("ring", 66, 326, 14) + p("line", "M66 312v28M52 326h28M56 316l20 20M76 316l-20 20") + p("wood", "M58 340h12v4h6v4h6v4h6v5H58z"),
  yard: p("wall", "M14 240h48v-26H14z") + p("roof", "M8 215l30-20 30 20z") + p("dark", "M22 240v-18h32v18z") + p("boat", "M34 246h48c-3 9-8 13-14 13H48c-7 0-12-4-14-13z") + p("line", "M42 247l2 11M52 247v12M62 247v12M73 247l-3 11M58 246v-26l14 20z"),
  rock: p("rock", "M72 150c2-14 10-22 20-24 14-4 26 4 30 14 4 6 6 10 6 14-16 6-42 6-56-4z") + p("line", "M86 146l6-10M108 150l4-10M96 152l2-6") + p("wall", "M80 132h14v-12H80z") + p("roof", "M77 121l10-9 10 9z") + p("pane", "M85 124h4v5h-4z"),
  light: p("rock", "M50 60c6-14 18-18 32-16 14 0 22 8 26 18-18 6-40 6-58-2z") + p("wall", "M58 52l4-42h14l4 42z") + p("stripe", "M60.500 38h17l1 8H59.700zM61.900 22h14.400l.8 8H61.100z") + p("pane", "M62 2h14v8H62z") + p("roof", "M59 2l10-9 10 9z") + p("line", "M58 10h22"),
  sands: p("sand", "M232 352c14-8 40-10 60-6-10 10-44 14-60 6zM250 372c10-6 26-8 38-4-8 8-28 10-38 4zM226 330c8-4 18-4 26-1-6 6-20 6-26 1z") + p("seal", "M242 348c0-7 4-10 8-10 3 0 4 3 3 5 4 1 9 3 12 7zM262 368c0-5 3-7 6-7 2 0 3 2 2 4 3 1 6 2 8 4z") + p("dark", "M231 328c1-5 5-7 9-5 3 1 4 3 4 6z") + p("line", "M262 340h16M296 352h10"),
  eel: p("wall", "M296 240h30v-20h-30z") + p("roof", "M292 221h38l-8-12h-22z") + p("pane", "M307 226h7v7h-7z") + p("line", "M300 240v16M322 240v16M311 240v16") + p("reed", "M262 262c0-12-2-18-6-26M268 264c1-14 2-20 6-30M275 264c0-10-2-16-5-20M286 262c1-10 3-14 7-20") + p("line", "M326 224c8 4 10 14 10 26M330 232l6 4M332 242l5 2"),
  fair: p("wood", "M240 156h92v5h-92z") + p("line", "M246 161v14M264 161v12M284 161v12M304 161v12M322 161v10") + c("ring", 300, 128, 24) + p("line", "M300 104v48M276 128h48M283 111l34 34M317 111l-34 34M292 156l8-28 8 28") + [[300, 104], [324, 128], [300, 152], [276, 128], [317, 111], [283, 111]].map(([x, y]) => c("car", x, y, 4)).join("") + p("roof", "M242 144h18l-9-12z") + p("wall", "M244 144h14v12h-14z"),
  isle: p("rock", "M224 62c4-10 10-16 16-26 6 6 10 10 14 12 8-3 20-3 28 0 4-2 8-6 14-12 6 10 12 16 14 26-20 12-66 12-86 0z") + p("wall", "M246 60h13V50h-13zM280 60h13V50h-13z") + p("roof", "M243 51l9.500-8 9.500 8zM277 51l9.500-8 9.500 8z") + p("pane", "M250.500 53h4v4h-4zM284.500 53h4v4h-4z") + p("line", "M262 64c4 3 10 3 14 0"),
};
const post = (id, state, shade) => {
  const [x, y] = SPOTS[id];
  return `<g class="lf-m-post" data-state="${state}" data-lamp="${id}"><circle class="lf-m-halo" cx="${x}" cy="${y - 18}" r="34" fill="url(#${shade}-h)"/>${c("ringed", x, y - 17, 13)}<path class="lf-m-pole" d="M${x} ${y}v-13"/><path class="lf-m-lamp" d="M${x - 5.5} ${y - 13}h11l-1.500-10h-8z"/><path class="lf-m-cap" d="M${x - 6.5} ${y - 23.500}h13l-6.500-5z"/></g>`;
};

let made = 0;
// `lit` is the lamps that are, `near` those in reach. `only` shows that landing and what's
// around it, instead of everything. `lighting` is the one being lit now.
export function estuary({ lit, near = [], only = "", lighting = "" }) {
  const id = `lf-dark-${(made += 1)}`;
  const light = ["home", ...lit];
  const all = lit.length === LAMPS.length;
  const box = only ? `${Math.max(0, Math.min(WIDE - 210, SPOTS[only][0] - 105))} ${Math.max(-12, Math.min(HIGH - 112, SPOTS[only][1] - 74))} 210 112` : `0 -12 ${WIDE} ${HIGH + 12}`;
  const picture = icon(box, [
    `<defs><radialGradient id="${id}-g"><stop stop-color="#fff"/><stop offset=".68" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><radialGradient id="${id}-h"><stop class="lf-m-h1"/><stop class="lf-m-h2" offset="1"/></radialGradient>`,
    `<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="-12" width="${WIDE}" height="${HIGH + 12}"><rect y="-12" width="${WIDE}" height="${HIGH + 12}" fill="${all && !lighting ? "#fff" : "#000"}"/>`,
    ...light.map((at) => `<circle class="lf-m-shine${at === lighting ? " is-lighting" : ""}" cx="${SPOTS[at][0]}" cy="${SPOTS[at][1] - 10}" r="96" fill="url(#${id}-g)"/>`),
    "</mask></defs>",
    `<rect class="lf-m-night" y="-12" width="${WIDE}" height="${HIGH + 12}"/>`, p("nightland", LEFT), p("nightland", RIGHT),
    `<g mask="url(#${id})"><rect class="lf-m-sea" y="-12" width="${WIDE}" height="${HIGH + 12}"/>`,
    p("wave", "M130 40h18M196 24h26M176 74h20M150 108h16M214 112h22M178 160h28M136 196h22M214 204h18M166 236h20M228 268h18M132 286h26M188 306h24M152 340h18M216 352h16M176 372h22M120 24h12M202 254h14"),
    p("land", LEFT), p("land", RIGHT), p("trees", "M20 90h.01M30 102h.01M16 112h.01M24 176h.01M38 184h.01M20 286h.01M32 372h.01M52 384h.01M44 398h.01M340 116h.01M350 130h.01M348 206h.01M344 290h.01M330 330h.01M344 344h.01M320 392h.01M338 402h.01M304 410h.01"),
    ...Object.values(SIGHTS), "</g>",
    ...["home", ...LAMPS].map((at) => post(at, light.includes(at) ? (at === lighting ? "lighting" : "lit") : near.includes(at) ? "near" : "dark", id)),
  ].join(""), "lf-map__picture");
  picture.setAttribute("preserveAspectRatio", "xMidYMid slice");
  return picture;
}
