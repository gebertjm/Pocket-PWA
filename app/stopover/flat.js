// The flat look: plain colours with nothing on them.
import { AERIAL, CHIMNEYS, CRATE, CRATE_BACK, CRATE_SLATS, CRIMPS, FLOOR, HAT, ROOFS, SCARF, SHAPES, WEARS_HAT, WEARS_SCARF, at, awning, bird, coins, crates, onAndOn, rows, stands, times, trays } from "./shapes.js";

// Each about 40 across and centred on 0, 0.
export const GOODS = [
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
  `<path class="g-gold" d="${CRIMPS}"/><circle class="g-red" r="11.5"/><path class="g-pale" d="M0-7L2-2 7-2 3 1 5 7 0 3-5 7-3 1-7-2-2-2z"/>`,
  // shell
  '<path class="g-pink" d="M-5 15C-14 10-21 0-18-7-12-18 12-18 18-7 21 0 14 10 5 15L6 19H-6z"/><path class="g-line g-line--shell" d="M0 13V-13M-3 13L-9-11M3 13L9-11M-5 11L-16-4M5 11L16-4"/>',
];
const goodMark = (g) => GOODS[g];
const open = ([x, y]) => `<circle class="b-white" cx="${x}" cy="${y}" r="6"/><circle class="b-ink" cx="${x + 1.5}" cy="${y}" r="3.4"/>`;
const shut = ([x, y]) => `<path class="b-lid" d="M${x - 5} ${y}Q${x} ${y + 5} ${x + 5} ${y}"/>`;
const p = (cls, d) => `<path class="${cls}" d="${d}"/>`;

function birdMark(shape, { coat, extra }, { asleep = false } = {}) {
  const b = SHAPES[shape];
  const [ex, ey] = b.eye;
  return bird(b, `b-coat${coat}`, {
    tail: p("b-dark", b.tail),
    leg: p("b-leg", `M0 0V${b.legs - 1}M${-b.foot * 0.55} ${b.legs - 1}H${b.foot}`),
    body: p("b-main", b.torso) + p("b-pale", b.belly) + p("b-dark", b.wing),
    head: `${b.crest ? p("b-dark", b.crest) : ""}${p("b-main", b.head)}${p("b-beak", b.beak)}${(asleep ? shut : open)(b.eye)}${extra === WEARS_HAT && !b.crest ? at(ex - 9, ey + 18, p("b-trim", HAT)) : ""}`,
    neck: extra === WEARS_SCARF ? p("b-trim", SCARF) : "",
  });
}

export const flat = {
  goodDefs: "",
  goodMark,
  birdMark,
  rowOf: rows(goodMark),
  standing: stands(),
  backdrop: (night = false, low = 0) => `<rect class="s-sky" x="-360" y="-400" width="1080" height="640"/>${night ? '<circle class="s-moon" cx="300" cy="62" r="20"/><circle class="s-sky" cx="291" cy="56" r="17"/><g class="s-moon"><circle cx="40" cy="60" r="1.8"/><circle cx="92" cy="30" r="1.4"/><circle cx="238" cy="92" r="1.6"/><circle cx="28" cy="112" r="1.3"/><circle cx="332" cy="112" r="1.5"/></g>' : `<circle class="s-sun" cx="312" cy="${56 + low * 9}" r="26"/>`}${onAndOn(p("s-far", ROOFS) + p("s-near", CHIMNEYS))}${p("s-wire", AERIAL)}`,
  counter: onAndOn(`${p("s-counter", `M0 ${FLOOR}H361V240H0z`)}${p("s-edge", `M0 ${FLOOR}H361V${FLOOR + 8}H0z`)}${times(9, (i) => p("s-stripe", awning(i)))}`),
  tray: trays('<ellipse class="s-tray" rx="86" ry="5"/>'),
  payment: coins('<circle class="g-gold" cy="-12" r="11"/><circle class="g-line g-line--coin" cy="-12" r="6.5"/>'),
  crate: crates(goodMark, p("s-inside", CRATE_BACK), p("s-wood", CRATE) + p("s-slat", CRATE_SLATS) + p("s-post", "M-78-38H-64L-60 0H-72zM78-38H64L60 0H72z")),
  lantern: at(56, FLOOR, '<path class="s-wire" d="M-9-34C-9-48 9-48 9-34"/><rect class="s-glow" x="-10" y="-32" width="20" height="26" rx="3"/><path class="s-post" d="M-13-36H13V-31H-13zM-13-6H13V0H-13z"/>'),
};
