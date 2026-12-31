// The poster print: two inks on paper, a and b, and x where they overlap. Shades are dots
// and lines, and the inks sit a little off from where they should.
import { AERIAL, CHIMNEYS, CRATE, CRATE_BACK, CRATE_SLATS, CRIMPS, FLOOR, HAT, ROOFS, SCARF, SHAPES, WEARS_HAT, WEARS_SCARF, at, awning, bird, coins, crates, onAndOn, rows, stands, times, trays } from "./shapes.js";
import { SPECKS } from "./pen.js";

const p = (cls, d) => `<path class="${cls}" d="${d}"/>`;
const f = (id, d, more = "") => `<path fill="url(#${id})" d="${d}"${more}/>`;
const off = (inside) => `<g transform="translate(1.7 -1.3)">${inside}</g>`;
const dots = (id, ink, r) => `<pattern id="${id}" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(32)"><circle class="${ink}" cx="2.5" cy="2.5" r="${r}"/></pattern>`;

const [SEED, CRUST, CRUMB, SHELL] = [
  "M0-19C11-8 13 3 10 10 7 17-7 17-10 10-13 3-11-8 0-19z",
  "M-18 14V-2C-24-14-10-19 0-17 12-20 24-12 18-1V14Q0 19-18 14z",
  "M-13 10V-2C-17-10-7-13 1-12 9-14 17-9 13-2V10Q0 13-13 10z",
  "M-5 15C-14 10-21 0-18-7-12-18 12-18 18-7 21 0 14 10 5 15L6 19H-6z",
];
const COIL = "M-17 12C-20-2-8-15 3-12 14-9 13 7 2 8-8 9-9-4 0-5 10-6 11 12 18 13";
const GOODS = [
  p("i-p", SEED) + off(p("i-b", SEED)) + p("l l-p", "M1-12V11M-4-3C-5 3-5 7-3 11M6-3C7 3 7 7 5 11"),
  p("i-p", CRUST) + off(p("i-a", CRUST)) + p("i-p", CRUMB) + f("p-ga", CRUMB) + p("l l-b", "M-6-4h3M5-6h3M-2 3h3M7 4h2M-9 5h2"),
  `<circle class="i-p" cy="4" r="14.5"/>${off('<circle class="i-a" cy="4" r="14.5"/>')}${f("p-gb", "M10-6A14.5 14.5 0 0 1 -6 17A18 18 0 0 0 10-6z")}${p("i-b", "M0-9C-4-13-11-13-13-9-8-5-4-6 0-7 4-6 8-5 13-9 11-13 4-13 0-9z")}${p("l l-b", "M0-9C0-14 2-17 5-19")}`,
  p("l l-bw", COIL) + off(p("l l-aw", COIL)),
  `<circle class="i-p" r="16.5"/>${off('<circle class="i-b" r="16.5"/>')}<circle class="l l-p" r="11.5"/><g class="i-p"><circle cx="-4" cy="-4" r="2.4"/><circle cx="4" cy="-4" r="2.4"/><circle cx="-4" cy="4" r="2.4"/><circle cx="4" cy="4" r="2.4"/></g>`,
  p("l l-bw", "M-18 12L17-10M-5 4L-9-9M5-3L13 8") + off(p("i-a", "M-9-9C-17-10-17-18-14-19-7-18-5-13-9-9zM13 8C20 8 21 15 18 18 11 17 9 11 13 8z")),
  `${p("i-b", CRIMPS)}${off('<circle class="i-a" r="11.5"/>')}${p("i-p", "M0-7L2-2 7-2 3 1 5 7 0 3-5 7-3 1-7-2-2-2z")}`,
  p("i-p", SHELL) + off(f("p-ga", SHELL)) + p("l l-b", `${SHELL}M0 13V-13M-3 13L-9-11M3 13L9-11M-5 11L-16-4M5 11L16-4`),
];
const goodMark = (g) => GOODS[g];

// For each coat: the ink of its body, of its wing, of the dots on its front and of its tail.
const COATS = [["i-a", "i-x", "p-al", "i-b"], ["i-b", "i-x", "p-b", "i-x"], ["i-p", "i-b", "p-a", "i-a"]];
function birdMark(shape, { coat, extra }, { asleep = false } = {}) {
  const b = SHAPES[shape];
  const [main, wing, front, tail] = COATS[coat];
  const [ex, ey] = b.eye;
  const pale = coat === 2; // on bare paper, so it needs a line round it
  const line = (d) => (pale ? p("l l-b", d) : "");
  const wears = (d) => p("l-key", d);
  return bird(b, "", {
    tail: p("i-p", b.tail) + off(p(tail, b.tail)),
    leg: p("l l-leg", `M0 0V${b.legs - 1}M${-b.foot * 0.55} ${b.legs - 1}H${b.foot}`),
    body: p("i-p", b.torso) + off(p(main, b.torso) + line(b.torso)) + p(coat === 1 ? "i-a" : "i-p", b.belly) + f(front, b.belly) + off(p(wing, b.wing)) + f("p-p", b.wing, ' opacity=".35"'),
    head: `${b.crest ? off(p(coat === 1 ? "i-a" : "i-b", b.crest)) : ""}${p("i-p", b.head)}${p(main, b.head)}${line(b.head)}${p("i-p", b.beak)}${off(p(coat === 0 ? "i-b" : "i-a", b.beak))}${asleep
      ? p(`l ${pale ? "l-b" : "l-p"}`, `M${ex - 5} ${ey}Q${ex} ${ey + 5} ${ex + 5} ${ey}`)
      : `<circle class="i-p" cx="${ex}" cy="${ey}" r="6.4"/><circle class="i-k" cx="${ex + 1.4}" cy="${ey}" r="3.6"/>${pale ? `<circle class="l l-b" cx="${ex}" cy="${ey}" r="6.4"/>` : ""}`}${extra === WEARS_HAT && !b.crest ? at(ex - 9, ey + 18, wears(HAT)) : ""}`,
    neck: extra === WEARS_SCARF ? wears(SCARF) : "",
  });
}

const DEFS = `<defs>${dots("p-a", "i-a", 1.35)}${dots("p-al", "i-a", 0.8)}${dots("p-b", "i-b", 1.2)}${dots("p-p", "i-p", 1.15)}<pattern id="p-h" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><path class="i-lx" d="M0 2H4"/></pattern><pattern id="p-g" width="140" height="140" patternUnits="userSpaceOnUse"><g class="i-p">${SPECKS}</g></pattern></defs>`;
// The sky: rows of dots that grow towards the roofs, each one a dotted line.
const SKY = times(46, (i) => `<path class="i-row" stroke-width="${(0.9 + Math.max(0, i - 6) ** 1.5 * 0.026).toFixed(2)}" d="M${i % 2 ? -355.5 : -360} ${-228 + i * 8}H720"/>`);
const WINDOWS = times(16, (i) => `<path d="M${8 + (i * 47) % 340} ${184 + (i % 2) * 7}h5v5h-5z"/>`);
const STARS = '<g class="i-p"><circle cx="40" cy="60" r="2"/><circle cx="92" cy="34" r="1.5"/><circle cx="208" cy="88" r="1.7"/><circle cx="28" cy="106" r="1.4"/><circle cx="332" cy="112" r="1.6"/><circle cx="150" cy="52" r="1.3"/></g>';

export const print = {
  goodDefs: `<defs>${dots("p-ga", "i-a", 1.35)}${dots("p-gb", "i-b", 1.2)}</defs>`,
  goodMark,
  birdMark,
  rowOf: rows(goodMark),
  standing: stands(),
  backdrop: (night = false, low = 0) => `${DEFS}<rect class="${night ? "i-x" : "i-p"}" x="-360" y="-400" width="1080" height="640"/>${night
    ? `<circle class="i-p" cx="292" cy="62" r="25"/><circle class="i-x" cx="280" cy="54" r="22"/>${STARS}`
    : `${SKY}<circle class="i-p" cx="298" cy="${62 + low * 8}" r="49"/><circle class="i-a" cx="299.7" cy="${60.7 + low * 8}" r="48"/>`}${onAndOn(p("i-p", ROOFS) + f("p-a", ROOFS) + f("p-h", ROOFS, ' opacity=".55"') + p("i-b", CHIMNEYS) + `<g class="${night ? "i-a" : "i-p"}">${WINDOWS}</g>`)}${p("l l-wire", AERIAL)}`,
  counter: `${onAndOn(`${p("i-p", `M0 ${FLOOR}H361V240H0z`)}${times(9, (i) => off(p("i-a", awning(i))))}${p("i-b", `M0 ${FLOOR}H361V${FLOOR + 8}H0z`)}`)}<rect fill="url(#p-g)" x="-360" y="-200" width="1080" height="440"/>`,
  tray: trays('<ellipse class="i-p" rx="86" ry="5.4"/><ellipse class="l l-b" rx="86" ry="5.4"/>'),
  payment: coins('<circle class="i-a" cy="-12" r="11"/><circle class="l l-b" cy="-12" r="11"/><circle class="l l-b" cy="-12" r="6"/>'),
  crate: crates(goodMark, p("i-x", CRATE_BACK), p("i-p", CRATE) + f("p-a", CRATE) + p("l l-b", `${CRATE}${CRATE_SLATS}M-64-38L-60 0M64-38L60 0`)),
  lantern: at(56, FLOOR, '<circle class="i-a" cy="-19" r="30" opacity=".35"/><path class="l l-p" d="M-9-34C-9-48 9-48 9-34"/><rect class="i-a" x="-10" y="-32" width="20" height="26"/><path class="i-p" d="M-13-36H13V-31H-13zM-13-6H13V0H-13zM-4-26Q0-32 4-26V-14H-4z"/>'),
};
