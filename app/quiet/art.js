// The town's walls, towers and houses, as SVG over the water. A step is 100.
import { HIGH } from "./sound.js";

const PALE = "#eef3e6";
const DARK = "#0f2a30";
const HAND = "#ff9d7a";
const SHADE = "#0b2228";
const at = ([x, y]) => `transform="translate(${x * 100} ${y * 100})"`;

// Bells are told apart by shape: the low one is broad, the high one small and
// ringing. Drawn round 0,0 about 40 tall.
export const LOW_BELL = '<path d="M-15 18L-10 11V0A10 10 0 0 1 10 0V11L15 18Z"/><circle cy="23" r="4.5"/>';
export const HIGH_BELL = '<path d="M-9 14L-6 9V-6A6 6 0 0 1 6 -6V9L9 14Z"/><circle cy="19" r="3.4"/><path d="M-17 -5V9H-14V-5ZM14 -5V9H17V-5Z"/>';
export const bellShape = (voice) => (voice === HIGH ? HIGH_BELL : LOW_BELL);

function wall([x, y, w, h]) {
  const [X, Y, A, B] = [x * 100, y * 100, w * 100, h * 100];
  const wide = A > B;
  let s = `<rect x="${X}" y="${Y}" width="${A}" height="${B}" fill="#a65a4a"/><rect x="${X}" y="${Y}" width="${wide ? A : A / 2}" height="${wide ? B / 2 : B}" fill="#c97a63"/>`;
  for (let q = 38; q < (wide ? A : B) - 14; q += 46) {
    s += wide ? `<rect x="${X + q}" y="${Y + B * 0.3}" width="12" height="14" fill="#5d2f28"/>` : `<rect x="${X + A * 0.3}" y="${Y + q}" width="14" height="12" fill="#5d2f28"/>`;
  }
  return s;
}
const wallShade = ([x, y, w, h]) => `<rect x="${x * 100 + 7}" y="${y * 100 + 9}" width="${w * 100}" height="${h * 100}" fill="${SHADE}" opacity=".55"/>`;

function tower(place, { bell, inHand, hint }) {
  const line = !bell ? "#8fb1af" : inHand ? HAND : PALE;
  const box = "M-22 34V-14L0 -40L22 -14V34Z";
  let s = `<g ${at(place)}>`;
  if (hint) s += `<circle r="50" fill="none" stroke="#ffe9a8" stroke-width="6"/><text y="${place[1] > 8 ? -60 : 78}" text-anchor="middle" class="qh-hint">${hint}</text>`;
  s += `<path d="${box}" fill="${SHADE}" opacity=".5" transform="translate(5 6)"/><path d="${box}" fill="${bell ? DARK : "#23505a"}" stroke="${line}" stroke-width="${bell ? 4.5 : 3}"${bell ? "" : ' stroke-dasharray="7 6"'}/>`;
  if (bell) s += `<g fill="${line}">${bellShape(bell.voice)}</g>`;
  return `${s}</g>`;
}

const clock = (place) => `<g ${at(place)}><path d="M-27 40V-22L0 -56L27 -22V40Z" fill="${SHADE}" opacity=".5" transform="translate(6 7)"/><path d="M-27 40V-22L0 -56L27 -22V40Z" fill="${PALE}"/><circle cy="2" r="19" fill="${DARK}"/><path d="M0 -11V2L8 8" stroke="${PALE}" stroke-width="4" fill="none" stroke-linecap="round"/></g>`;

const MOON = `<path d="M8 -62a13 13 0 1 0 12 18a11 11 0 0 1 -12 -18Z" fill="${PALE}"/>`;
const WOKEN = '<path d="M-24 -50L-15 -40M0 -58V-44M24 -50L15 -40" stroke="#ffe9a8" stroke-width="6" stroke-linecap="round"/>';
const HEARD = `<path d="M-9 -44A13 13 0 0 1 9 -44M-17 -54A24 24 0 0 1 17 -54" stroke="${PALE}" stroke-width="5" fill="none" stroke-linecap="round"/>`;

// `heard` is null while planning, and afterwards whether a sound got through.
function house({ place, asleep }, heard, listening) {
  const light = heard ? (asleep ? "#ffe9a8" : "#e8a53a") : asleep ? "#14262a" : heard === false ? "#5b6b68" : "#8a9a8f";
  const over = asleep ? (heard ? WOKEN : MOON) : heard ? HEARD : "";
  return `<g ${at(place)}>${listening ? `<circle r="50" cy="-4" fill="${DARK}" fill-opacity=".35" stroke="${PALE}" stroke-width="5"/>` : ""}
    <path d="M-25 26V-6L0 -29L25 -6V26Z" fill="${SHADE}" opacity=".5" transform="translate(5 6)"/>
    <rect x="-21" y="-8" width="42" height="34" fill="${asleep ? "#64818a" : "#dfe6d3"}"/><path d="M-28 -4L0 -31L28 -4Z" fill="${asleep ? "#13262b" : "#8d4c3e"}"/>
    <rect x="-9" y="2" width="18" height="15" fill="${light}"/>${over}</g>`;
}

// Everything over the water. Only numbers and our own shapes go into it.
export function townArt(town, { plan, hand, heard, listening, hints }) {
  const hung = (i) => plan.findIndex((b) => b.tower === i);
  return [
    ...town.walls.map(wallShade), ...town.walls.map(wall),
    ...town.towers.map((place, i) => { const b = hung(i); return tower(place, { bell: town.bells[b], inHand: b === hand, hint: hints.get(i) }); }),
    clock(town.clock),
    ...town.houses.map((h, i) => house(h, heard && heard[i], listening === i)),
  ].join("");
}
