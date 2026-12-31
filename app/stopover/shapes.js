// What the looks in looks.js draw: the outlines of the birds, the goods and the roof,
// where everything stands, and which bird is which. Nothing here has a colour.
import { BIG, SMALL } from "./tongue.js";
import { rng } from "./flock.js";

// What always shows. The drawing goes on past it on both sides, for wider spaces.
export const SCENE = "0 24 360 200";
export const LOW_SCENE = "0 108 360 116"; // without the sky, for a crate and a tray
export const GOOD_BOX = "-22 -22 44 44";
export const FLOOR = 196; // the top of the counter
export const at = (x, y, inside, scale = 1) => `<g transform="translate(${x} ${y})${scale === 1 ? "" : ` scale(${scale})`}">${inside}</g>`;
export const onAndOn = (inside) => at(-359.5, 0, inside) + inside + at(359.5, 0, inside);
export const times = (n, make) => Array.from({ length: n }, (_, i) => make(i)).join("");

// The edge of a bottle cap.
export const CRIMPS = `M${Array.from({ length: 24 }, (_, i) => { const a = (i * Math.PI) / 12; const r = i % 2 ? 15 : 18; return `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; }).join("L")}z`;

const scaleOf = (z) => (z === BIG ? 1.2 : z === SMALL ? 0.62 : 0.9);
// A row of the same thing, standing on y = 0 and centred on x = 0. The last one is
// marked, because it's the one a bird pushes back. `under` is drawn below each.
export const rows = (good, under = () => "") => ({ g, n, z }) => {
  const k = scaleOf(z);
  const step = Math.min(37 * k, 38); // four big ones still fit the tray
  return times(n || 1, (i) => at((i - ((n || 1) - 1) / 2) * step, 0, under(k) + at(0, -19 * k, `<g class="so-item${i === (n || 1) - 1 ? " so-item--last" : ""}">${good(g)}</g>`, k)));
};
// A crate, with things showing over its edge. `back` is its inside, and `front` its side.
export const crates = (good, back, front) => (items, x = 180) => {
  const each = Math.min(36, 124 / Math.max(1, items.length - 1));
  const k = items.length > 4 ? 0.8 : 1;
  const things = items.map(({ g, z }, i) => at((i - (items.length - 1) / 2) * each, -50 - (items.length > 4 && i % 2 ? 12 : 0), good(g), (z === BIG ? 1.25 : z === SMALL ? 0.68 : 0.95) * k)).join("");
  return at(x, FLOOR, `<g class="so-crate">${back}<g class="so-goods">${things}</g>${front}</g>`);
};
export const CRATE_BACK = "M-72-46H72V-30H-72z";
export const CRATE = "M-78-38H78L72 0H-72z";
export const CRATE_SLATS = "M-77-26H77M-75-13H75";

const TRAY = [256, FLOOR];
export const trays = (plate) => at(...TRAY, `${plate}<g class="so-goods"></g>`).replace("<g ", '<g class="so-tray" ');
export const coins = (coin) => at(...TRAY, `<g class="so-coin">${coin}</g>`);
export const stands = (under = "") => (bird, x = 104) => at(x, FLOOR, `${under}<g class="so-bird">${bird}</g>`);

export const ROOFS = "M0 150L30 128 60 150V136H84V150L128 118 172 150H196V122H204V112H214V122H222V150L262 126 302 150V132H330V150H360V240H0z";
export const CHIMNEYS = "M0 176H22V152H18V146H46V152H42V176H146V170H214V176H306V160H302V154H332V160H328V176H360V240H0z";
export const AERIAL = "M190 172V124M174 132H206M178 142H202";
export const awning = (i) => `M${i * 40} ${FLOOR + 8}H${i * 40 + 20}V228Q${i * 40 + 10} 238 ${i * 40} 228z`;

// ---------- Birds ----------
// Drawn round their feet at 0, 0, looking right. Each part that moves is drawn round
// the point it turns on.
export const SHAPES = [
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
export const SCARF = "M-19 0C-8 9 10 9 21 0L22 9C10 17-8 17-20 9zM-16 7L-26 28-12 25-8 11z";
export const HAT = "M-16-34C-14-52 18-52 20-34zM-22-36H27V-30H-22z";
export const [WEARS_SCARF, WEARS_HAT] = [1, 2];

// Which one is it? `n` is the bird's number in the week.
export function plumage(seed, n) {
  const r = rng(seed + 977 * (n + 1));
  const coat = Math.floor(r() * 3);
  return { coat, extra: Math.floor(r() * 4) };
}
// The same in a flock, where advanced ones may have more to tell by looking: birds from
// the shore are the only ones in scarves, and each regular always looks the same.
export function dressed(flock, n, m = flock.days.flat()[n]) {
  const usual = plumage(flock.seed, n);
  const { on = [] } = flock.habits;
  if (m.who !== undefined) return { coat: flock.regulars[m.who].coat, extra: m.shore ? WEARS_SCARF : WEARS_HAT };
  if (on.includes("shore")) return { ...usual, extra: m.shore ? WEARS_SCARF : usual.extra === WEARS_SCARF || on.includes("liar") ? 0 : usual.extra };
  return on.includes("liar") && usual.extra === WEARS_HAT ? { ...usual, extra: 0 } : usual;
}
// A bird, from the parts a look draws for it. Those that move are in groups that the
// CSS turns: the body, one foot and the head.
export const bird = (b, cls, { tail, leg, body, head, neck = "" }) => `<g class="so-bird__turn ${cls}"><g class="so-bird__body">${tail}</g>${at(b.hip[0] - 9, b.hip[1], leg)}${at(b.hip[0] + 9, b.hip[1], `<g class="so-foot">${leg}</g>`)}<g class="so-bird__body">${body}${at(...b.neck, `<g class="so-head">${head}</g>${neck}`)}</g></g>`;
