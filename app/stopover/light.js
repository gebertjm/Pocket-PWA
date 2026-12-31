// Painted light. It comes from the sun, on the right: everything has a lit side, a shaded
// side and a shadow, and at night there's only the lantern.
import { AERIAL, CRATE, CRATE_BACK, CRATE_SLATS, FLOOR, HAT, SCARF, SHAPES, WEARS_HAT, WEARS_SCARF, at, awning, bird, coins, crates, onAndOn, rows, stands, times, trays } from "./shapes.js";
import { GOODS as FLAT } from "./flat.js";

const p = (cls, d, more = "") => `<path class="${cls}" d="${d}"${more}/>`;
const f = (id, d, more = "") => `<path fill="url(#${id})" d="${d}"${more}/>`;
// From one colour to the next: `stops` are [where, a class or a colour, how solid].
const [ACROSS, DOWN, SIDE] = ['x1="1" y1="0" x2="0" y2="1"', 'x1="0" y1="0" x2="0" y2="1"', 'x1="0" y1="0" x2="1" y2="0"'];
const fade = (id, stops, way = ACROSS) => `<linearGradient id="${id}" ${way}>${stops.map(([o, c, a]) => `<stop offset="${o}" ${c[0] === "#" ? `stop-color="${c}"` : `class="${c}"`}${a === undefined ? "" : ` stop-opacity="${a}"`}/>`).join("")}</linearGradient>`;

// The flat goods, lit. Each colour has a light end and a dark one.
const PAINTS = { "g-dark": ["#8a6a55", "#35262a"], "g-crust": ["#d58a45", "#7e3f1d"], "g-crumb": ["#ffe3ab", "#e2ab68"], "g-red": ["#ff7a5c", "#a3172f"], "g-leaf": ["#8fd06a", "#2c6e45"], "g-blue": ["#6db4ef", "#1c4a94"], "g-gold": ["#ffd765", "#b06d14"], "g-pink": ["#ffd0b5", "#d9695f"], "g-pale": ["#fffdf0", "#f1dcb4"] };
const SHINES = ["M4-9C8-3 8 3 6 8", "M-12-13C-6-15 2-14 8-15", "M4-5C8-4 11 0 11 4", "", "M4-13C9-11 12-8 13-4", "", "M2-9C6-8 8-5 9-2", "M8-12C12-10 15-7 16-4"];
const GOODS = FLAT.map((mark, g) => mark.replace(/class="(g-[a-z]+)"/g, (all, k) => (PAINTS[k] ? `fill="url(#v-${k})"` : all)) + (SHINES[g] ? p("v-shine", SHINES[g]) : ""));
const goodMark = (g) => GOODS[g];

const FEATHERS = times(6, (r) => times(12, (i) => `M${-92 + i * 10 + (r % 2) * 5} ${-104 + r * 13}q5 9 10 0`));
let made = 0;
function birdMark(shape, { coat, extra }, { asleep = false } = {}) {
  const b = SHAPES[shape];
  const [ex, ey] = b.eye;
  const id = `v-${made++ % 200}`; // its colours depend on whose bird it is, so each has its own
  const lit = (d, k) => p("v-rim", d) + f(id + k, d, ' transform="translate(-1.9 1.3)"');
  const { legs, foot } = b;
  return bird(b, `b-coat${coat}`, {
    tail: `<defs>${fade(`${id}m`, [[0, "v-hi"], [0.42, "v-mid"], [1, "v-lo"]])}${fade(`${id}d`, [[0, "v-dhi"], [1, "v-dlo"]])}${fade(`${id}p`, [[0, "v-phi"], [1, "v-plo"]])}${fade(`${id}b`, [[0, "v-bhi"], [1, "v-blo"]], DOWN)}<clipPath id="${id}w"><path d="${b.wing}"/></clipPath><clipPath id="${id}t"><path d="${b.torso}"/></clipPath></defs>${lit(b.tail, "d")}`,
    leg: p("v-leg", `M0 0V${legs - 1}M${-foot * 0.55} ${legs - 1}H${foot}M0 ${legs - 1}L${foot * 0.7} ${legs - 4}`),
    body: `${lit(b.torso, "m")}<g clip-path="url(#${id}t)">${f(`${id}p`, b.belly)}<ellipse class="v-deep" cx="-14" cy="${b.hip[1] + 2}" rx="40" ry="13"/></g>${p("v-under", b.wing, ' transform="translate(-1 4)"')}${f(`${id}d`, b.wing)}<g clip-path="url(#${id}w)">${p("v-feather", FEATHERS)}</g>`,
    head: `${b.crest ? lit(b.crest, "d") : ""}${lit(b.head, "m")}${f(`${id}b`, b.beak)}${asleep
      ? p("b-lid", `M${ex - 5} ${ey}Q${ex} ${ey + 5} ${ex + 5} ${ey}`)
      : `<circle class="b-white" cx="${ex}" cy="${ey}" r="6.2"/><circle class="b-ink" cx="${ex + 1.4}" cy="${ey}" r="4"/><circle class="b-white" cx="${ex + 2.8}" cy="${ey - 1.6}" r="1.3"/>`}${extra === WEARS_HAT && !b.crest ? at(ex - 9, ey + 18, p("b-trim", HAT) + p("v-band", "M-16-37H20V-34H-16z")) : ""}`,
    neck: extra === WEARS_SCARF ? p("b-trim", SCARF) + p("v-band", "M-19 3C-8 12 10 12 21 3L22 9C10 17-8 17-20 9z") : "",
  });
}

// ---------- The town, in four layers that get paler as they go ----------
const HILLS = "M0 128C30 116 60 122 92 112 130 100 170 118 210 110 250 100 300 118 360 128V240H0z";
const FAR = "M0 150V140L14 130 28 140V134H40V146L70 124 100 146V120H104V112H112V120H116V146H128V128H150V146L182 122 214 146V116Q222 106 230 116V146H246L272 126 298 146V134H320V140L340 128 360 142V240H0z";
const MID = "M0 164L20 150 40 164V152H58V164H84V146H80V140H100V146H96V164L130 146 164 164V156H190V164L226 148 262 164V150H258V145H278V150H274V164H306L332 148 360 164V240H0z";
const NEAR = "M0 178H22V154H18V148H46V154H42V178H146V171H214V178H306V162H302V156H332V162H328V178H360V240H0z";
const windows = (y, list) => list.map(([x, down = 0]) => `<path d="M${x} ${y + down}h4.5v6h-4.5z"/>`).join("");
const cloud = (x, y, k) => at(x, y, p("v-cloud", "M-34 8C-46 8-46-5-33-5-32-16-14-20-7-10 0-18 17-15 17-4 32-7 38 8 24 8z"), k);
const TOWN = onAndOn(`${p("v-hills", HILLS)}${p("v-far", FAR)}<g class="v-win v-win--far">${windows(148, [[18], [54], [106], [134], [222], [308]])}</g>${p("v-middle", MID)}${p("v-edge", "M20 150L40 164M130 146L164 164M226 148L262 164M332 148L360 164")}<g class="v-win">${windows(169, [[8, 2], [48], [64, 3], [110], [150, 2], [174], [208], [240, 3], [288], [318]])}</g>`)
  + p("s-wire", AERIAL) + onAndOn(f("v-near", NEAR) + p("v-edge", "M42 178V154H46V148M214 178V171H146M328 178V162H332V156"));
const glow = (id, stops) => `<radialGradient id="${id}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join("")}</radialGradient>`;
const DEFS = `<defs>${fade("v-sky", [[0, "v-s1"], [0.62, "v-s2"], [1, "v-s3"]], DOWN)}${fade("v-near", [[0, "v-n1"], [1, "v-n2"]], DOWN)}${fade("v-top", [[0, "v-w1"], [1, "v-w2"]], DOWN)}${fade("v-fold", [[0, "#000000", 0.2], [0.35, "#ffffff", 0.18], [1, "#000000", 0.14]], SIDE)}${fade("v-wood", [[0, "#efb873"], [1, "#a8662f"]])}${glow("v-sun", [[0, "#fffbe2", 0.95], [0.22, "#ffeeb0", 0.6], [1, "#ffd98a", 0]])}${glow("v-lamp", [[0, "#ffd67a", 0.85], [0.4, "#ffb14e", 0.32], [1, "#ff9d3c", 0]])}</defs>`;
const STARS = '<g class="s-moon"><circle cx="40" cy="60" r="1.8"/><circle cx="92" cy="30" r="1.3"/><circle cx="222" cy="88" r="1.5"/><circle cx="28" cy="102" r="1.2"/><circle cx="342" cy="112" r="1.4"/><circle cx="160" cy="58" r="1.1"/><circle cx="256" cy="38" r="1.2"/></g>';
const shade = (x, y, rx, ry) => `<ellipse class="v-shade" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`;

export const light = {
  goodDefs: `<defs>${Object.entries(PAINTS).map(([k, [a, b]]) => fade(`v-${k}`, [[0.1, a], [0.95, b]])).join("")}</defs>`,
  goodMark,
  birdMark,
  rowOf: rows(goodMark, (k) => shade(-9 * k, 0, 17 * k, 2.6 * k)),
  standing: stands(shade(-26, 1.5, 54, 4)),
  backdrop: (night = false, low = 0) => `${DEFS}<rect class="v-air" x="-360" y="-400" width="1080" height="640"/><rect fill="url(#v-sky)" x="-360" y="-190" width="1080" height="376"/>${night
    ? `<circle fill="url(#v-sun)" cx="300" cy="62" r="70" opacity=".5"/>${p("s-moon", "M306 42A21 21 0 1 0 320 74A18 18 0 0 1 306 42z")}${STARS}`
    : `${cloud(60, 66, 0.9)}${cloud(196, 44, 0.6)}${cloud(250, -46, 0.75)}${cloud(70, -104, 1.1)}<circle fill="url(#v-sun)" cx="306" cy="${58 + low * 8}" r="120"/><circle class="v-disc" cx="306" cy="${58 + low * 8}" r="22"/>${cloud(330, 96, 0.8)}`}${TOWN}`,
  counter: onAndOn(`${p("s-counter", `M0 ${FLOOR}H361V240H0z`)}${times(9, (i) => p("s-stripe", awning(i)) + f("v-fold", `M${i * 40} ${FLOOR + 8}H${i * 40 + 40}V228Q${i * 40 + 30} 238 ${i * 40 + 20} 228 ${i * 40 + 10} 238 ${i * 40} 228z`))}${p("v-lip", `M0 ${FLOOR + 8}H361V${FLOOR + 13}H0z`)}${f("v-top", `M0 ${FLOOR - 1}H361V${FLOOR + 8}H0z`)}${p("v-gleam", `M0 ${FLOOR - 1}H361`)}`),
  tray: trays(`${shade(-8, 3, 88, 4.5)}<ellipse class="v-plate" cy="1" rx="86" ry="5.6"/><ellipse class="s-tray" cy="-0.6" rx="86" ry="5"/>`),
  payment: coins('<circle fill="url(#v-g-gold)" cy="-12" r="11"/><circle class="g-line g-line--coin" cy="-12" r="6.5"/>'),
  crate: crates(goodMark, shade(-22, 1.5, 92, 4.5) + p("s-inside", CRATE_BACK), f("v-wood", CRATE) + p("s-slat", CRATE_SLATS) + p("s-post", "M-78-38H-64L-60 0H-72zM78-38H64L60 0H72z") + p("v-gleam", "M-78-38H78")),
  lantern: at(56, FLOOR, '<circle fill="url(#v-lamp)" cy="-20" r="150"/><path class="s-wire" d="M-9-34C-9-48 9-48 9-34"/><rect class="s-glow" x="-10" y="-32" width="20" height="26" rx="3"/><path class="v-flame" d="M0-28C6-20 5-12 0-11-5-12-6-20 0-28z"/><path class="s-post" d="M-13-36H13V-31H-13zM-13-6H13V0H-13z"/>'),
};
