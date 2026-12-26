// The town's walls, towers and houses, as SVG over the water. A step is 100.
// Each look in looks.js has its own way to draw them; what they say is the same
// in all of them, and is always said by a shape as well as a colour.
import { HIGH } from "./sound.js";

export const PALE = "#eef3e6";
export const HAND = "#ff9d7a";
const at = ([x, y]) => `transform="translate(${x * 100} ${y * 100})"`;

// Bells are told apart by shape: the low one is broad, the high one small and
// ringing. Drawn round 0,0 about 40 tall.
export const LOW_BELL = '<path d="M-15 18L-10 11V0A10 10 0 0 1 10 0V11L15 18Z"/><circle cy="23" r="4.5"/>';
export const HIGH_BELL = '<path d="M-9 14L-6 9V-6A6 6 0 0 1 6 -6V9L9 14Z"/><circle cy="19" r="3.4"/><path d="M-17 -5V9H-14V-5ZM14 -5V9H17V-5Z"/>';
export const bellShape = (voice) => (voice === HIGH ? HIGH_BELL : LOW_BELL);

// Over a house: a moon for asleep, rays for woken, and arcs for awake and heard.
const MOON = `<path d="M8 -62a13 13 0 1 0 12 18a11 11 0 0 1 -12 -18Z" fill="${PALE}"/>`;
const WOKEN = '<path d="M-24 -50L-15 -40M0 -58V-44M24 -50L15 -40" stroke="#ffe9a8" stroke-width="6" stroke-linecap="round"/>';
const HEARD = `<path d="M-9 -44A13 13 0 0 1 9 -44M-17 -54A24 24 0 0 1 17 -54" stroke="${PALE}" stroke-width="5" fill="none" stroke-linecap="round"/>`;

// Everything over the water. Only numbers and our own shapes go into it.
// `heard` is null while planning, and afterwards whether a sound reached each
// house; `hints` has a label for each tower that a hint has lit.
export function townArt(town, { plan, hand, heard, listening, hints }, draw) {
  const hung = (i) => plan.findIndex((b) => b.tower === i);
  return [
    draw.defs ?? "",
    ...town.walls.map(draw.wallShade), ...town.walls.map(draw.wall),
    ...town.towers.map((place, i) => {
      const b = hung(i);
      const hint = hints.get(i);
      const ring = hint ? `<circle r="50" fill="none" stroke="#ffe9a8" stroke-width="6"/><text y="${place[1] > 8 ? -60 : 78}" text-anchor="middle" class="qh-hint">${hint}</text>` : "";
      const line = b < 0 ? null : b === hand ? HAND : PALE;
      return `<g ${at(place)}>${ring}${draw.tower(line)}${line ? `<g fill="${line}">${bellShape(town.bells[b].voice)}</g>` : ""}</g>`;
    }),
    `<g ${at(town.clock)}>${draw.clock}</g>`,
    ...town.houses.map(({ place, asleep, out }, i) => {
      const h = heard && heard[i];
      const ring = listening === i ? `<circle r="50" cy="-4" fill="#0f2a30" fill-opacity=".35" stroke="${PALE}" stroke-width="5"/>` : "";
      const over = out ? "" : asleep ? (h ? WOKEN : MOON) : h ? HEARD : "";
      return `<g ${at(place)}>${ring}${draw.house({ asleep, out, heard: h })}${over}</g>`;
    }),
  ].join("");
}
