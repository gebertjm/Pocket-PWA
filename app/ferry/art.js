// The passengers and the picture of the estuary, drawn once. Every part has a class for what
// it is (coat, skin, hair…), and looks.css colours it for each look.
import { icon } from "../quiet/dom.js";
import { KINDS } from "./rules.js";

const p = (c, d) => `<path class="lf-${c}" d="${d}"/>`;
const c = (cls, x, y, r) => `<circle class="lf-${cls}" cx="${x}" cy="${y}" r="${r}"/>`;
const flip = (s) => s + `<g transform="matrix(-1 0 0 1 48 0)">${s}</g>`;
const eyes = (y = 18.5, gap = 3.2) => p("ey", `M${24 - gap} ${y}h.01M${24 + gap} ${y}h.01`);
const BUST = p("co", "M7 48c0-13 6-20 17-20s17 7 17 20z");
const HEAD = c("sk", 24, 18, 8.5);

export const ART = {
  clerk: BUST + p("wh", "M18.500 28.500l5.500 9 5.500-9z") + p("c2", "M22.800 31.500h2.400l1.600 8-2.800 4-2.800-4z") + HEAD
    + c("ln", 20.7, 18.5, 2.7) + c("ln", 27.3, 18.5, 2.7) + p("ln", "M23.300 18.500h1.400M22 24h4") + eyes()
    + p("hr", "M15.500 13C15.500 6 19 3 24 3s8.500 3 8.500 10z") + p("hr", "M12 12.200h24a1.500 1.500 0 0 1 0 3H12a1.500 1.500 0 0 1 0-3z") + p("c2", "M15.600 10h16.800v2.200H15.600z"),
  twin: p("co", "M10 48c0-10 5-15 14-15s14 5 14 15z") + p("lc", "M12.500 40c7 2.300 16 2.300 23 0M10.800 45c8 2.300 18 2.300 26.400 0") + flip(c("hr", 11.5, 21, 4.8) + c("c2", 15.2, 18.6, 2.2)) + c("sk", 24, 24, 9)
    + p("hr", "M14.800 24c-.5-7.500 3.700-11 9.200-11s9.700 3.500 9.200 11c-3-.7-5.200-2.400-6.400-5-2.300 2.900-6.500 4.700-12 5z") + eyes(25) + p("ln", "M21 29c1.800 1.700 4.200 1.700 6 0"),
  goose: p("co", "M3 31c2 10 9 15 19 15 11 0 17-5 17-13 0-4-2-6-2-10V13a6.500 6.500 0 0 0-13-.6c0 6 2.500 9 .5 12.600-2.500 4-9 3-13.500 3-3 0-5.500.6-8 .4z") + p("sh", "M9.500 34c6-3 14-2.600 18.500 1.200C24 41.500 14.500 42 9.500 34z") + p("c2", "M36.300 9.500l9.700 3.600-9.500 3.700c-1.500-2-1.600-5-.2-7.300z") + p("ey", "M32 11.500h.01"),
  fiddler: BUST + p("wh", "M19 28.600l5 6 5-6z") + HEAD + p("hr", "M14.500 19C11 9 17 4 24 5c8-2 13 5 9.500 14-1-3.500-2.500-6-5-7-4 2-10 1.500-14 7z") + p("ln", "M19 18.700c.9.700 2 .7 3 0M26 18.700c.9.700 2 .7 3 0M22 23.400c1.300.9 2.700.9 4 0")
    + `<g transform="rotate(-24 30 34)">` + p("c2", "M20 29.500c4-2.500 6 .6 8.500.6s4.500-2.600 8.500-.6c3.500 2 3.500 8 0 10-4 2-6-.6-8.500-.6s-4.500 3-8.500.6c-3.500-2-3.500-8 0-10z") + p("hr", "M33 32.900h15v3H33z") + p("ln", "M22 34.500h14") + "</g>" + p("lc", "M14 24.500L43 41"),
  sleeper: p("wh", "M3 37c0-6 5-8 13-8 9 0 13 3 13 8s-4 8-13 8S3 43 3 37z") + c("sk", 18, 30, 8.5) + p("co", "M20 46c1-14 11-19 23-19 17 0 34 5 37 19z") + p("lc", "M31 32c8 3 32 3 42 3M25 39c12 2 40 2 53 1") + p("sh", "M47 30.500h12v10H47z") + p("ln", "M13 30.500c1 1 2.500 1 3.500 0M19 30.500c1 1 2.500 1 3.500 0")
    + p("c2", "M9.600 27C10 19 15 16 20 18c5 1.500 7 5 6.500 9-5-3-12-3-16.900 0z") + p("c2", "M11 23C4 18 2 23 3.500 28c1.800-1.700 4-2.500 6.500-2.400z") + c("wh", 4, 30, 2.6) + p("lc", "M38 6h9l-9 10h9M53 2h7l-7 8h7"),
  smuggler: BUST + HEAD + p("hr", "M14.500 20h19v8c-6 4-13 4-19 0z") + p("co", "M11 34c-1-6 1-11 4-12 4 5 14 5 18 0 3 1 5 6 4 12-7 5-19 5-26 0z") + eyes(17.8) + p("hr", "M3.500 15c4-3 9-3.300 11.500-3.500C15.500 6 18 3 21 4c2 .8 4 .8 6 0 3-1 5.500 2 6 7.500 2.500.2 7.500.5 11.500 3.500-9 3.600-32 3.600-41 0z") + p("c2", "M15 9.700h18l.2 2.800H14.800z") + p("sh", "M29 38h13v10H29z") + p("lc", "M35.500 38v10M29 42.500h13"),
  inspector: BUST + p("me", "M24 34h.01M24 39h.01M24 44h.01") + p("wh", "M19 28.400l5 4 5-4z") + HEAD + eyes(18) + p("hr", "M24 21.500c3-2 6-1 9 1-2 3-7 3-9 .8-2 2.200-7 2.200-9-.8 3-2 6-3 9-1z") + p("c2", "M13 12c0-5 4-8.500 11-8.500S35 7 35 12l-1.500 2.500h-19z") + p("hr", "M14 13.500c6-1.700 14-1.700 20 0 .8 1.200 1 2.400.7 3-6-2.500-15.400-2.500-21.400 0-.3-.6-.1-1.800.7-3z") + c("me", 24, 8.5, 1.4) + p("wh", "M32 33h11v13H32z") + p("ln", "M34.500 36.500h6M34.500 39.500h6M34.500 42.500h4"),
  gambler: BUST + p("wh", "M18.500 28.500l5.500 10 5.500-10z") + p("c2", "M24 31l-5-2.500v5zM24 31l5-2.500v5z") + HEAD + eyes() + c("ln", 27.3, 18.5, 3) + p("ln", "M30 20l1.500 8M20.500 23.500c2 1.500 5 1 6.500-.6") + p("hr", "M16.500 1.500h15L31 12H17z") + p("hr", "M11.500 11.500h25a1.500 1.500 0 0 1 0 3h-25a1.500 1.500 0 0 1 0-3z") + p("c2", "M16.900 8.500h14.200v3H16.900z")
    + `<g transform="rotate(-20 36 46)">` + p("wh", "M30 31h9v13h-9z") + `</g><g transform="rotate(12 36 46)">` + p("wh", "M31 31h9v13h-9z") + p("c2", "M35.500 34l2.500 3.500-2.500 3.500-2.500-3.500z") + "</g>",
  smith: p("co", "M1 48c0-17 8-24 23-24s23 7 23 24z") + p("c2", "M14 48V33c6 3 14 3 20 0v15z") + c("sk", 24, 14, 9) + p("hr", "M14.500 13c1 4 4 4.500 9.500 4.500s8.500-.5 9.500-4.500c2 9-1 18-9.500 18s-11.500-9-9.500-18z") + eyes(12.5) + p("ln", "M18.500 9.500l4 1M29.500 9.500l-4 1") + p("sk", "M21.500 18.800h5c-.6 2-4.400 2-5 0z") + p("hr", "M38 27h3v21h-3z") + p("me", "M32 21.500h15v8H32z"),
  goat: p("sh", "M9 48c1-9 6-13 15-13s14 4 15 13z") + flip(p("me", "M20.500 13.500C14 12 9.500 7 11 .5 14 5 18 6.500 22 9.500z") + p("co", "M15.500 18C10 14.500 5 15 1.500 18.500 6 22.500 11 23 16 22z")) + p("co", "M14.500 16.500c1-6.500 18-6.500 19 0 .8 7-2.500 11-3.500 16.500-.8 4.500-3.500 6.500-6 6.500s-5.200-2-6-6.500c-1-5.500-4.300-9.500-3.500-16.500z") + p("wh", "M20 39c.8 4.500 2.600 7 4 9 1.400-2 3.200-4.500 4-9-2 1.200-6 1.200-8 0z") + p("c2", "M19.500 32.500c2-1.800 7-1.800 9 0-.6 3.500-2.500 4.800-4.500 4.800s-3.900-1.300-4.500-4.800z") + p("ln", "M17.500 21.500h4M26.500 21.500h4M16.800 17.500l5 1.800M31.200 17.500l-5 1.800"),
};
const OUTLINE = [
  '<path d="M10 40c0-14 3-22 10-22s10 8 10 22z"/>',
  '<path d="M8 40C8 20 11 8 20 8s12 12 12 32z"/>',
  '<path d="M1 40C1 18 8 4 20 4s19 14 19 36z"/>',
];
const boxOf = (kind) => (KINDS[kind].wide ? "0 0 84 48" : "0 0 48 48");
// Three copies: what lies under a figure (its shadow, or the lamp's light on its edge), the
// paper it's cut from, and itself. Each look shows those it needs.
const figure = (kind) => `<g class="lf-fig" data-who="${kind}"><g class="lf-f-under">${ART[kind]}</g><g class="lf-f-cut">${ART[kind]}</g><g class="lf-f-self">${ART[kind]}</g></g>`;
export const person = (kind) => icon(boxOf(kind), figure(kind), `lf-who${KINDS[kind].wide ? " lf-who--wide" : ""}`);
export const outline = (size, cls = "") => icon("0 0 40 40", OUTLINE[size], `lf-outline ${cls}`);
export const drop = () => icon("0 0 18 22", '<path d="M9 1c4 6 7 9 7 13a7 7 0 0 1-14 0c0-4 3-7 7-13z"/>', "lf-drop");

// The boat on the estuary. Eight lamps along the far shore wait to be lit.
const LAMPS = [[22, 88], [64, 82], [104, 85], [150, 88], [196, 84], [240, 82], [292, 87], [336, 82]];
const STARS = [[30, 22], [62, 44], [92, 16], [128, 36], [160, 14], [196, 42], [226, 18], [262, 52], [338, 20], [346, 56], [14, 58]];
const wave = (y, n, h) => { const w = 360 / n; return `M-${w} 200V${y}` + Array.from({ length: n + 2 }, () => `q${w / 2} -${h} ${w} 0`).join("") + "V200z"; };
let made = 0; // each picture has shades of its own, by name
export function scene(kinds) {
  const id = `lf-shade-${(made += 1)}`;
  const shown = (kinds.length ? kinds : ["smuggler", "twin", "twin", "goose", "smith", "goat"]).slice(0, 7);
  const step = Math.min(30, 200 / shown.length);
  const seat = (kind, i) => `<g transform="translate(${174 - (shown.length * step) / 2 + i * step - 5} ${kind === "twin" ? 95 : 92}) scale(.86)">${figure(kind)}</g>`;
  const picture = icon("0 0 360 190", [
    `<defs><linearGradient id="${id}-sky" x2="0" y2="1"><stop class="lf-g1"/><stop class="lf-g2" offset="1"/></linearGradient><radialGradient id="${id}-glow"><stop class="lf-w1"/><stop class="lf-w2" offset=".35"/><stop class="lf-w3" offset="1"/></radialGradient></defs>`,
    `<rect class="lf-s-sky" width="360" height="130" fill="url(#${id}-sky)"/>`, `<path class="lf-s-stars" d="${STARS.map(([x, y]) => `M${x} ${y}h.01`).join("")}"/>`,
    '<circle class="lf-s-moon" cx="312" cy="50" r="13"/>',
    '<path class="lf-s-far2" d="M0 92c50-22 90-10 140-4 60-22 120-18 220 0v40H0z"/>', '<path class="lf-s-far" d="M0 108c40-16 80-12 120-6s80-10 130-6 80-2 110 4v30H0z"/>',
    `<path class="lf-s-posts" d="${LAMPS.map(([x, y]) => `M${x} ${y + 20}V${y}m-3.500 0h7v-8h-7zm0-8l3.500-3 3.500 3`).join("")}"/>`,
    '<rect class="lf-s-water" y="118" width="360" height="72"/>', `<path class="lf-s-w1" d="${wave(132, 11, 9)}"/>`,
    '<path class="lf-s-ripple" d="M14 130h34M82 125h20M286 128h42M330 142h24M8 152h26M306 160h40"/>',
    `<circle class="lf-s-glow" cx="291" cy="88" r="110" fill="url(#${id}-glow)"/>`,
    `<g class="lf-s-crowd">${shown.map(seat).join("")}</g>`,
    '<path class="lf-s-pole" d="M291 132V92"/><path class="lf-s-lamp" d="M285 92h12l-1.500-13h-9z"/><path class="lf-s-pole" d="M284 78.500h14M287 75a4 4 0 0 1 8 0"/>',
    '<path class="lf-s-hull" d="M46 128c40 4 220 4 268 0-6 24-20 36-40 36H88c-22 0-36-14-42-36z"/><path class="lf-s-strake" d="M52 141c50 4 200 4 256 0M62 152c50 3 186 3 236 0"/><path class="lf-s-rail" d="M44 128c42 4.500 226 4.500 272 0"/>',
    `<path class="lf-s-w2" d="${wave(160, 9, 12)}"/><path class="lf-s-w3" d="${wave(175, 7, 13)}"/>`,
  ].join(""), "lf-scene");
  picture.setAttribute("preserveAspectRatio", "xMidYMid slice");
  return picture;
}
