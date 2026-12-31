// The field notebook: loose watercolour, darker at its edges, with an ink line that
// doesn't quite follow it. The paint is two shaky layers and some paler patches.
import { AERIAL, CHIMNEYS, CRATE, CRATE_BACK, CRATE_SLATS, CRIMPS, FLOOR, HAT, ROOFS, SCARF, SHAPES, WEARS_HAT, WEARS_SCARF, at, awning, bird, coins, crates, onAndOn, rows, stands, times, trays } from "./shapes.js";
import { shaky } from "./pen.js";

const p = (cls, d, more = "") => `<path class="${cls}" d="${d}"${more}/>`;
const ground = (d) => p("w-ground", d);
const pen = (d, by = 1.5, cls = "k") => p(cls, shaky(d, by, 3)) + p("k k--ghost", shaky(d, by * 1.6, 8));
// Paint inside `d`, in the colour of `cls`. `patch` is the pattern of paler places.
const paint = (cls, d, by = 3, patch = "w-patch") => `<g class="${cls}">${p("w-one", shaky(d, by, 1))}${p("w-two", shaky(d, by * 1.5, 5))}</g><path class="w-pale" fill="url(#${patch})" d="${shaky(d, by, 1)}"/>`;
const ring = (r, y = 0) => { const k = r * 0.5523; return `M${-r} ${y}C${-r} ${y - k} ${-k} ${y - r} 0 ${y - r}C${k} ${y - r} ${r} ${y - k} ${r} ${y}C${r} ${y + k} ${k} ${y + r} 0 ${y + r}C${-k} ${y + r} ${-r} ${y + k} ${-r} ${y}z`; };
const hole = (x, y) => `M${x - 2} ${y}a2 2 0 1 0 4 0a2 2 0 1 0-4 0`;

const LEAVES = ["M0-9C-4-13-11-13-13-9-8-5-4-6 0-7 4-6 8-5 13-9 11-13 4-13 0-9z", "M-9-9C-17-10-17-18-14-19-7-18-5-13-9-9zM13 8C20 8 21 15 18 18 11 17 9 11 13 8z"];
const STAR = "M0-7L2-2 7-2 3 1 5 7 0 3-5 7-3 1-7-2-2-2z";
// Its paint, its outline, the lines on it, and a second colour with its own outline.
const GOODS = [
  ["w-seed", "M0-19C11-8 13 3 10 10 7 17-7 17-10 10-13 3-11-8 0-19z", "M0-13V11M-4-4C-6 2-6 7-4 12M4-4C6 2 6 7 4 12"],
  ["w-crust", "M-18 14V-2C-24-14-10-19 0-17 12-20 24-12 18-1V14Q0 19-18 14z", "M-14 10V-2C-18-10-8-14 1-13 10-15 18-9 14-2V10Q0 13-14 10zM-6-4h3M5-6h3M-2 3h3M7 4h2M-9 5h2"],
  ["w-red", ring(14.5, 4), "M0-9C0-14 2-17 5-19M-8 4C-8 0-5-3-2-3", "w-leaf", LEAVES[0]],
  ["", "", "M-17 14C-21-3-8-17 3-14 16-10 15 9 2 10-9 11-11-6 0-7 9-8 12 14 18 15M-17 10C-19 0-8-12 3-10 12-7 11 5 2 6-6 7-7-2 0-3 9-4 9 10 18 11"],
  ["w-blue", ring(16.5), `${ring(11.5)}${hole(-4, -4)}${hole(4, -4)}${hole(-4, 4)}${hole(4, 4)}`],
  ["", "", "M-19 14L17-8M-17 10L18-12M-5 6L-10-8M-3 2L-7-9M5-1L12 9M8-3L14 7", "w-leaf", LEAVES[1]],
  ["w-gold", CRIMPS, `${ring(11)}${STAR}`, "w-red", ring(11)],
  ["w-pink", "M-5 15C-14 10-21 0-18-7-12-18 12-18 18-7 21 0 14 10 5 15L6 19H-6z", "M0 13V-13M-3 13L-9-11M3 13L9-11M-5 11L-16-4M5 11L16-4"],
].map(([cls, out, lines, more, edge], g) => `${out ? ground(out) + at(1.1, -0.8, paint(cls, out, 1.6, "w-dab")) : ""}${g === 3 ? p("w-string", "M-17 12C-20-2-8-15 3-12 14-9 13 7 2 8-8 9-9-4 0-5 10-6 11 12 18 13") : ""}${g === 5 ? p("w-twig", "M-18 12L17-10M-5 4L-9-9M5-3L13 8") : ""}${more ? paint(more, edge, 1.2, "w-dab") : ""}${p("k k--good", `${out}${more === "w-leaf" ? edge : ""}${lines}`)}`);
const goodMark = (g) => GOODS[g];

const QUILLS = times(7, (r) => times(11, (i) => `M${-92 + i * 11 + (r % 2) * 5.5} ${-104 + r * 12}q3 7 7 1`));
const DOWN = times(34, (i) => `M${-30 + ((i * 37) % 66)} ${-94 + ((i * 23) % 74)}q-2 3-4 4`);
const loose = (inside) => at(2.2, -1.5, inside);
const wears = (d) => ground(d) + paint("b-trim", d, 1.4, "w-dab") + pen(d, 0.8);
let made = 0;
function birdMark(shape, { coat, extra }, { asleep = false } = {}) {
  const b = SHAPES[shape];
  const [ex, ey] = b.eye;
  const id = `w-${made++ % 200}`;
  const { legs, foot } = b;
  return bird(b, `b-coat${coat}`, {
    tail: ground(b.tail) + loose(paint("b-dark", b.tail)) + pen(b.tail),
    leg: p("w-leg", `M0 0V${legs - 1}M${-foot * 0.55} ${legs - 1}H${foot}`) + p("k k--thin", `M-1.8 0L-1.2 ${legs - 3}L${-foot * 0.55} ${legs}M1.8 0L1.4 ${legs - 3}L${foot} ${legs}M1 ${legs - 2}L${foot * 0.5} ${legs + 1}`),
    body: `<defs><clipPath id="${id}w"><path d="${b.wing}"/></clipPath><clipPath id="${id}t"><path d="${b.torso}"/></clipPath></defs>${ground(b.torso)}${loose(paint("b-main", b.torso))}${ground(b.belly)}${paint("b-pale", b.belly)}<g clip-path="url(#${id}t)">${p("k k--thin", DOWN)}</g>${pen(b.torso)}${loose(paint("b-dark", b.wing))}<g clip-path="url(#${id}w)">${p("k k--quill", QUILLS)}</g>${pen(b.wing)}`,
    head: `${b.crest ? paint("b-dark", b.crest, 1.6) + pen(b.crest, 1) : ""}${ground(b.head)}${loose(paint("b-main", b.head))}${pen(b.head)}${ground(b.beak)}${paint("b-beak", b.beak, 1.6)}${pen(b.beak, 0.9)}${asleep
      ? p("k", `M${ex - 5} ${ey}Q${ex} ${ey + 5} ${ex + 5} ${ey}`)
      : `<circle class="w-eye" cx="${ex}" cy="${ey}" r="6"/><circle class="k k--thin" cx="${ex}" cy="${ey}" r="6"/><circle class="w-ink" cx="${ex + 1.2}" cy="${ey}" r="3.6"/><circle class="w-eye" cx="${ex + 2.4}" cy="${ey - 1.4}" r="1.1"/>`}${extra === WEARS_HAT && !b.crest ? at(ex - 9, ey + 18, wears(HAT)) : ""}`,
    neck: extra === WEARS_SCARF ? wears(SCARF) : "",
  });
}

// Soft patches on a tile, `w` by `h`, as [x, y, how wide, how high, how strong]. One that
// goes over an edge comes in at the other, so the tiles don't show.
const patches = (id, w, h, list) => `<pattern id="${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse">${list.flatMap(([x, y, rx, ry, much]) => [-w, 0, w].flatMap((dx) => [-h, 0, h].filter((dy) => x + dx + rx > 0 && x + dx - rx < w && y + dy + ry > 0 && y + dy - ry < h).map((dy) => `<ellipse fill="url(#${id}-soft)" cx="${x + dx}" cy="${y + dy}" rx="${rx}" ry="${ry}" opacity="${much}"/>`))).join("")}</pattern><radialGradient id="${id}-soft"><stop class="w-stop" offset="0" stop-opacity=".9"/><stop class="w-stop" offset=".55" stop-opacity=".5"/><stop class="w-stop" offset="1" stop-opacity="0"/></radialGradient>`;
const open = (d) => d.replace(/V240H0z$/, ""); // without its bottom, for a line
const TILES = "M128 118L118 150M128 118L128 150M128 118L140 150M30 128L24 150M30 128L36 150M262 126L254 150M262 126L272 150M62 141H84M302 138H330M26 158H40M26 164H40M306 166H326M150 176H212";
const DEFS = `<defs>${patches("w-patch", 70, 60, [[14, 14, 17, 10, 0.55], [48, 26, 14, 15, 0.4], [22, 46, 20, 9, 0.45], [58, 52, 9, 7, 0.6]])}${patches("w-air", 420, 230, [[70, 50, 150, 70, 0.6], [270, 40, 120, 60, 0.45], [300, 150, 150, 80, 0.55], [110, 170, 130, 60, 0.6], [200, 110, 70, 34, 0.4], [40, 120, 60, 40, 0.35]])}<pattern id="w-hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-52)"><path class="k-hatch" d="M0 2.5H5"/></pattern></defs>`;
const STARS = "M40 56v8M36 60h8M92 27v6M89 30h6M222 84v7M218.5 87.5h7M334 108v6M331 111h6M160 54v5M157.5 56.5h5M28 100v5M25.5 102.5h5";
const [ROOFS_INK, CHIMNEYS_INK] = [pen(open(ROOFS), 1.6, "k k--far") + p("k k--far", TILES), pen(open(CHIMNEYS), 1.4)];

export const wash = {
  goodDefs: `<defs>${patches("w-dab", 30, 26, [[7, 7, 8, 5, 0.6], [21, 13, 7, 7, 0.45], [9, 21, 9, 4, 0.5]])}</defs>`,
  goodMark,
  birdMark,
  rowOf: rows(goodMark),
  standing: stands(),
  backdrop: (night = false, low = 0) => `${DEFS}<rect class="s-sky" x="-360" y="-400" width="1080" height="640"/><rect class="w-air" fill="url(#w-air)" x="-360" y="-400" width="1080" height="640"/>${night
    ? `<path class="w-moon" d="M306 40A22 22 0 1 0 322 74A19 19 0 0 1 306 40z"/>${p("w-star", STARS)}`
    : `${at(304, 60 + low * 8, `${p("w-glow", shaky(ring(29), 3, 2))}${paint("w-sun", ring(25), 2.4)}`)}${p("k k--faint", "M40 74q14-14 28-2 10-14 26-3 18-2 14 8M178 48q10-10 20-2 8-9 18-2 12 0 10 6M96-52q14-14 28-2 10-14 26-3 18-2 14 8")}`}${onAndOn(ground(ROOFS) + paint("s-far", ROOFS) + ROOFS_INK + paint("s-near", CHIMNEYS) + `<path fill="url(#w-hatch)" d="${CHIMNEYS}"/>${CHIMNEYS_INK}`)}${p("k", shaky(AERIAL, 1, 3))}`,
  counter: onAndOn(`${ground(`M0 ${FLOOR}H361V240H0z`)}${times(9, (i) => paint("s-stripe", awning(i), 1.6, "w-dab") + p("k", `M${i * 40} ${FLOOR + 8}V228Q${i * 40 + 10} 238 ${i * 40 + 20} 228V${FLOOR + 8}M${i * 40 + 20} 228Q${i * 40 + 30} 238 ${i * 40 + 40} 228`))}${paint("s-edge", `M0 ${FLOOR}H361V${FLOOR + 8}H0z`, 1)}${p("k", `M0 ${FLOOR}H361M0 ${FLOOR + 8}H361`)}`),
  tray: trays('<ellipse class="w-ground" rx="86" ry="5.4"/><ellipse class="k" rx="86" ry="5.4"/>'),
  payment: coins(`<circle class="w-ground" cy="-12" r="11"/>${paint("w-gold", ring(11, -12), 1.2, "w-dab")}${p("k", ring(11, -12) + ring(6.5, -12))}`),
  crate: crates(goodMark, ground(CRATE_BACK) + `<path fill="url(#w-hatch)" d="${CRATE_BACK}"/>`, ground(CRATE) + paint("s-wood", CRATE, 2) + pen(`${CRATE}${CRATE_SLATS}M-64-38L-60 0M64-38L60 0`, 0.9)),
  lantern: at(56, FLOOR, `<circle class="w-halo" cy="-20" r="46"/><circle class="w-halo" cy="-20" r="30"/><path class="k" d="M-9-34C-9-48 9-48 9-34"/><rect class="w-ground" x="-10" y="-32" width="20" height="26"/><rect class="s-glow" x="-10" y="-32" width="20" height="26"/><path class="k" d="M-10-32H10V-6H-10zM-13-36H13V-31H-13zM-13-6H13V0H-13zM0-24C5-18 4-12 0-11-4-12-5-18 0-24z"/>`),
};
