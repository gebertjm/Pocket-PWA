// Everything drawn in Stopover, as SVG markup made from our own numbers. Colours are
// classes (stopover.css), so a flock's paint and the app's mode change them. How a
// bird answers is a pose, also in the CSS, so it can move or hold still.
import { BIG, SMALL } from "./tongue.js";
import { rng } from "./flock.js";

// What always shows. The drawing goes on past it on both sides, for wider spaces.
export const SCENE = "0 24 360 200";
export const LOW_SCENE = "0 108 360 116"; // without the sky, for a crate and a tray
const onAndOn = (inside) => at(-359.5, 0, inside) + inside + at(359.5, 0, inside);
const FLOOR = 196; // the top of the counter
const at = (x, y, inside, scale = 1) => `<g transform="translate(${x} ${y})${scale === 1 ? "" : ` scale(${scale})`}">${inside}</g>`;

// ---------- Goods, each about 40 across and centred on 0, 0 ----------
const crimps = Array.from({ length: 24 }, (_, i) => { const a = (i * Math.PI) / 12; const r = i % 2 ? 15 : 18; return `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; }).join("L");
const GOODS = [
  // seed
  '<path class="g-dark" d="M0-19C11-8 13 3 10 10 7 17-7 17-10 10-13 3-11-8 0-19z"/><path class="g-line g-line--pale" d="M0-12V12M-5-3C-6 3-6 7-4 11M5-3C6 3 6 7 4 11"/>',
  // crust
  '<path class="g-crust" d="M-18 14V-2C-24-14-10-19 0-17 12-20 24-12 18-1V14Q0 19-18 14z"/><path class="g-crumb" d="M-13 10V-2C-17-10-7-13 1-12 9-14 17-9 13-2V10Q0 13-13 10z"/><path class="g-line g-line--crust" d="M-6-4h3M5-6h3M-2 3h3M7 4h2M-9 5h2"/>',
  // berry
  '<circle class="g-red" cy="4" r="14.5"/><path class="g-leaf" d="M0-9C-4-13-11-13-13-9-8-5-4-6 0-7 4-6 8-5 13-9 11-13 4-13 0-9z"/><path class="g-line g-line--leaf" d="M0-9C0-14 2-17 5-19"/><path class="g-line g-line--pale" d="M-8 3C-8-1-5-4-2-4"/>',
  // string
  '<path class="g-line g-line--string" d="M-17 12C-20-2-8-15 3-12 14-9 13 7 2 8-8 9-9-4 0-5 10-6 11 12 18 13"/>',
  // button
  '<circle class="g-blue" r="16.5"/><circle class="g-line g-line--pale" r="11.5"/><g class="g-hole"><circle cx="-4" cy="-4" r="2.4"/><circle cx="4" cy="-4" r="2.4"/><circle cx="-4" cy="4" r="2.4"/><circle cx="4" cy="4" r="2.4"/></g>',
  // twig
  '<path class="g-line g-line--twig" d="M-18 12L17-10M-5 4L-9-9M5-3L13 8"/><path class="g-leaf" d="M-9-9C-17-10-17-18-14-19-7-18-5-13-9-9zM13 8C20 8 21 15 18 18 11 17 9 11 13 8z"/>',
  // cap, off a bottle
  `<path class="g-gold" d="M${crimps}z"/><circle class="g-red" r="11.5"/><path class="g-pale" d="M0-7L2-2 7-2 3 1 5 7 0 3-5 7-3 1-7-2-2-2z"/>`,
  // shell
  '<path class="g-pink" d="M-5 15C-14 10-21 0-18-7-12-18 12-18 18-7 21 0 14 10 5 15L6 19H-6z"/><path class="g-line g-line--shell" d="M0 13V-13M-3 13L-9-11M3 13L9-11M-5 11L-16-4M5 11L16-4"/>',
];
export const goodMark = (g) => GOODS[g];
export const GOOD_BOX = "-22 -22 44 44";

const scaleOf = (z) => (z === BIG ? 1.2 : z === SMALL ? 0.62 : 0.9);
// A row of the same thing, standing on y = 0 and centred on x = 0. The last one is
// marked, because it's the one a bird pushes back.
export function rowOf({ g, n, z }) {
  const k = scaleOf(z);
  const step = Math.min(37 * k, 38); // four big ones still fit the tray
  return Array.from({ length: n || 1 }, (_, i) => at((i - ((n || 1) - 1) / 2) * step, -19 * k, `<g class="so-item${i === (n || 1) - 1 ? " so-item--last" : ""}">${GOODS[g]}</g>`, k)).join("");
}

// ---------- Birds ----------
// Drawn round their feet at 0, 0, looking right. Each part that moves is drawn round
// the point it turns on.
const SHAPES = [
  { // plump
    legs: 24, hip: [2, -24], foot: 11,
    tail: "M-34-52L-74-40-70-60-36-70z", torso: "M-42-52C-42-86-12-100 14-92 44-84 48-52 36-34 24-16-12-14-28-26-38-34-42-42-42-52z", belly: "M36-34C24-16-8-15-24-24 0-30 26-46 41-66 44-54 42-42 36-34z", wing: "M-34-58C-26-78 0-82 12-70 8-48-16-38-40-44z",
    neck: [16, -84], head: "M-22-4C-24-30-4-44 14-38 32-32 32-8 22 2 10 14-16 12-22-4z", eye: [12, -18], beak: "M27-22L48-12 26-6z",
  },
  { // on long legs
    legs: 62, hip: [0, -62], foot: 13,
    tail: "M-36-84L-70-70-62-88-38-98z", torso: "M-46-84C-40-104-8-112 18-104 38-98 40-78 24-68 4-56-36-58-46-84z", belly: "M24-68C6-57-24-57-39-71-14-68 14-76 33-90 36-82 33-74 24-68z", wing: "M-40-86C-28-102-2-104 12-94 0-76-24-70-46-78z",
    neck: [22, -96], head: "M-12 4C-8-16-6-26-6-38-6-56 24-58 26-40 26-30 14-28 10-20 6-10 8 0 6 8 0 14-12 12-12 4z", eye: [12, -42], beak: "M25-44L68-30 24-34z",
  },
  { // crested, with a long tail
    legs: 26, hip: [4, -26], foot: 11,
    tail: "M-28-44L-88-22-92-36-30-66z", torso: "M-38-48C-34-80-6-98 18-90 40-82 42-54 32-38 18-18-18-20-38-48z", belly: "M32-38C20-20-6-19-24-30 4-32 24-50 36-72 40-60 38-46 32-38z", wing: "M-40-50C-30-74-4-80 10-70 4-46-24-32-56-34z",
    neck: [16, -82], head: "M-18-2C-22-24-6-38 10-34 26-30 27-8 18 2 8 12-14 12-18-2z", eye: [10, -17], beak: "M23-20L50-13 22-6z", crest: "M-10-28L-34-46-14-38-24-62-2-40 2-64 10-34z",
  },
  { // upright, with a great beak
    legs: 16, hip: [0, -16], foot: 12,
    tail: "M-26-34L-54-14-50-34-28-54z", torso: "M-32-50C-34-84-14-102 8-98 32-92 38-58 30-36 22-10-14-10-24-22-30-30-32-40-32-50z", belly: "M30-36C22-12-6-11-17-17 6-34 14-62 14-94 33-86 37-58 30-36z", wing: "M-32-56C-30-78-10-84 0-74 4-52-8-30-28-22z",
    neck: [4, -90], head: "M-22 0C-26-26-8-42 10-40 28-36 30-12 22 0 12 12-16 12-22 0z", eye: [6, -20], beak: "M22-34C44-38 58-22 56-6 44-4 30-4 22-4z",
  },
];
// Something it carries or wears, so that you know one bird from the next.
const EXTRAS = [
  "",
  '<path class="b-trim" d="M-19 0C-8 9 10 9 21 0L22 9C10 17-8 17-20 9z"/><path class="b-trim" d="M-16 7L-26 28-12 25-8 11z"/>', // a scarf, at the neck
  '<path class="b-trim" d="M-16-34C-14-52 18-52 20-34z"/><path class="b-trim" d="M-22-36H27V-30H-22z"/>', // a hat
  "",
];
const PEEP = { open: ([x, y]) => `<circle class="b-white" cx="${x}" cy="${y}" r="6"/><circle class="b-ink" cx="${x + 1.5}" cy="${y}" r="3.4"/>`, shut: ([x, y]) => `<path class="b-lid" d="M${x - 5} ${y}Q${x} ${y + 5} ${x + 5} ${y}"/>` };
const leg = (long, foot) => `<path class="b-leg" d="M0 0V${long - 1}M${-foot * 0.55} ${long - 1}H${foot}"/>`;

// Which one is it? `n` is the bird's number in the week.
export function plumage(seed, n) {
  const r = rng(seed + 977 * (n + 1));
  const coat = Math.floor(r() * 3);
  return { coat, extra: Math.floor(r() * EXTRAS.length) };
}
export function birdMark(shape, { coat, extra }, { asleep = false } = {}) {
  const b = SHAPES[shape];
  const hat = extra === 2 && !b.crest;
  const [ex, ey] = b.eye;
  return `<g class="so-bird__turn b-coat${coat}"><g class="so-bird__body">
    <path class="b-dark" d="${b.tail}"/></g>
    ${at(b.hip[0] - 9, b.hip[1], leg(b.legs, b.foot))}
    ${at(b.hip[0] + 9, b.hip[1], `<g class="so-foot">${leg(b.legs, b.foot)}</g>`)}
    <g class="so-bird__body"><path class="b-main" d="${b.torso}"/><path class="b-pale" d="${b.belly}"/><path class="b-dark" d="${b.wing}"/>
    ${at(...b.neck, `<g class="so-head">${b.crest ? `<path class="b-dark" d="${b.crest}"/>` : ""}<path class="b-main" d="${b.head}"/><path class="b-beak" d="${b.beak}"/>${PEEP[asleep ? "shut" : "open"](b.eye)}${hat ? at(ex - 9, ey + 18, EXTRAS[2]) : ""}</g>${extra === 1 ? EXTRAS[1] : ""}`)}</g></g>`;
}

// ---------- The roof ----------
const roofs = '<path class="s-far" d="M0 150L30 128 60 150V136H84V150L128 118 172 150H196V122H204V112H214V122H222V150L262 126 302 150V132H330V150H360V240H0z"/><path class="s-near" d="M0 176H22V152H18V146H46V152H42V176H146V170H214V176H306V160H302V154H332V160H328V176H360V240H0z"/>';
const aerial = '<path class="s-wire" d="M190 172V124M174 132H206M178 142H202"/>';
export const counter = onAndOn(`<path class="s-counter" d="M0 ${FLOOR}H361V240H0z"/><path class="s-edge" d="M0 ${FLOOR}H361V${FLOOR + 8}H0z"/>${Array.from({ length: 9 }, (_, i) => `<path class="s-stripe" d="M${i * 40} ${FLOOR + 8}H${i * 40 + 20}V228Q${i * 40 + 10} 238 ${i * 40} 228z"/>`).join("")}`);
export const backdrop = (night = false, low = 0) => `<rect class="s-sky" x="-360" y="-400" width="1080" height="640"/>${night ? '<circle class="s-moon" cx="300" cy="62" r="20"/><circle class="s-sky" cx="291" cy="56" r="17"/><g class="s-moon"><circle cx="40" cy="60" r="1.8"/><circle cx="92" cy="30" r="1.4"/><circle cx="238" cy="92" r="1.6"/><circle cx="28" cy="112" r="1.3"/><circle cx="332" cy="112" r="1.5"/></g>' : `<circle class="s-sun" cx="312" cy="${56 + low * 9}" r="26"/>`}${onAndOn(roofs)}${aerial}`;
const TRAY = [256, FLOOR];
export const tray = at(...TRAY, '<ellipse class="s-tray" rx="86" ry="5"/><g class="so-goods"></g>').replace("<g ", '<g class="so-tray" ');
export const payment = at(...TRAY, '<g class="so-coin"><circle class="g-gold" cy="-12" r="11"/><circle class="g-line g-line--coin" cy="-12" r="6.5"/></g>');
export const standing = (bird, x = 104) => at(x, FLOOR, `<g class="so-bird">${bird}</g>`);

// A crate, with things showing over its edge.
export function crate(items, x = 180, { shut = false } = {}) {
  const wide = 150;
  const each = Math.min(36, (wide - 26) / Math.max(1, items.length - 1));
  const k = items.length > 4 ? 0.8 : 1;
  const things = items.map(({ g, z }, i) => at((i - (items.length - 1) / 2) * each, -50 - (items.length > 4 && i % 2 ? 12 : 0), GOODS[g], (z === BIG ? 1.25 : z === SMALL ? 0.68 : 0.95) * k)).join("");
  return at(x, FLOOR, `<g class="so-crate"><path class="s-inside" d="M-72-46H72V-30H-72z"/><g class="so-goods">${things}</g><path class="s-wood" d="M-78-38H78L72 0H-72z"/><path class="s-slat" d="M-77-26H77M-75-13H75"/><path class="s-post" d="M-78-38H-64L-60 0H-72zM78-38H64L60 0H72z"/>${shut ? '<path class="s-post" d="M-84-50H84V-38H-84z"/>' : ""}</g>`);
}
export const lantern = at(56, FLOOR, '<path class="s-wire" d="M-9-34C-9-48 9-48 9-34"/><rect class="s-glow" x="-10" y="-32" width="20" height="26" rx="3"/><path class="s-post" d="M-13-36H13V-31H-13zM-13-6H13V0H-13z"/>');
