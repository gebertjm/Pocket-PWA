// The town's walls, towers and houses, as SVG over the water. A step is 100.
// Each look in looks.js has its own way to draw them; what they say is the same
// in all of them, and is always said by a shape as well as a colour.
import { HIGH, STRIDE, along, bed } from "./sound.js";
import { halves } from "./words.js";

export const PALE = "#eef3e6";
export const HAND = "#ff9d7a";
const at = ([x, y]) => `transform="translate(${x * 100} ${y * 100})"`;

// Bells are told apart by shape: the low one is broad, the high one small and
// ringing. Drawn round 0,0 about 40 tall.
export const LOW_BELL = '<path d="M-15 18L-10 11V0A10 10 0 0 1 10 0V11L15 18Z"/><circle cy="23" r="4.5"/>';
export const HIGH_BELL = '<path d="M-9 14L-6 9V-6A6 6 0 0 1 6 -6V9L9 14Z"/><circle cy="19" r="3.4"/><path d="M-17 -5V9H-14V-5ZM14 -5V9H17V-5Z"/>';
export const bellShape = (voice) => (voice === HIGH ? HIGH_BELL : LOW_BELL);

// And for what isn't a bell: the second clock, with a flat top, the echo, thrown
// back off a wall, and the dog. The first clock is a plain ring where one is needed.
export const SIGNS = {
  second: '<path d="M-9 9V-10H-6V-7H-2V-10H2V-7H6V-10H9V9Z"/><path class="qh-strip__hands" d="M0 -3V2L3 4"/>',
  echo: '<path d="M-9 -11H-5V11H-9Z"/><path class="qh-arc" d="M-1 -5A7 7 0 0 1 -1 5M3 -10A14 14 0 0 1 3 10"/>',
  dog: '<path d="M-5 -9H5L11 -6L10 3L7 3L5 10H-5L-7 3L-10 3L-11 -6Z"/><path class="qh-strip__hands" d="M-6 -6L-6 1M6 -6L6 1M-2.5 -2V-1.5M2.5 -2V-1.5M-1 5H1"/>',
};

// Over a house: a moon for asleep, rays for woken, and arcs for awake and heard.
const MOON = `<path d="M8 -62a13 13 0 1 0 12 18a11 11 0 0 1 -12 -18Z" fill="${PALE}"/>`;
const WOKEN = '<path d="M-24 -50L-15 -40M0 -58V-44M24 -50L15 -40" stroke="#ffe9a8" stroke-width="6" stroke-linecap="round"/>';
const HEARD = `<path d="M-9 -44A13 13 0 0 1 9 -44M-17 -54A24 24 0 0 1 17 -54" stroke="${PALE}" stroke-width="5" fill="none" stroke-linecap="round"/>`;

// On somebody who only hears two sounds at once.
const twice = (x) => `<g transform="translate(${Math.min(32, 675 - x * 100)} 20) scale(1.2)"><rect x="-19" y="-14" width="38" height="28" rx="14" fill="${PALE}"/><text y="8.5" text-anchor="middle" class="qh-twice">×2</text></g>`;

// How long a house stays dry, on a mark like a wave.
const dry = (last, x) => `<g transform="translate(${Math.max(-33, 26 - x * 100)} 21)"><path d="M-23 -9q5.75 -9 11.5 0t11.5 0t11.5 0t11.5 0V15H-23Z" fill="${PALE}"/><text y="11" text-anchor="middle" class="qh-twice">${halves(last)}</text></g>`;
// Over a house that the water would get to first.
const WET = `<path d="M-24 -46q6 -9 12 0t12 0t12 0t12 0M-24 -58q6 -9 12 0t12 0t12 0t12 0" stroke="${PALE}" stroke-width="5" fill="none" stroke-linecap="round"/>`;

// Over somebody who was told the hour, but not on it.
const off = (says) => `<g transform="translate(0 -62)"><rect x="-37" y="-17" width="74" height="33" rx="9" fill="${PALE}"/><text y="8" text-anchor="middle" class="qh-twice">${says}</text></g>`;
// Round the tower while the clock is at the mender's.
const SCAFFOLD = `<path d="M-37 44V-52M37 44V-52M-43 -34H43M-43 -4H43M-43 26H43M-37 26L37 -4M37 -4L-37 -34" fill="none" stroke="#1b2438" stroke-width="7" stroke-linecap="round"/><path d="M-37 44V-52M37 44V-52M-43 -34H43M-43 -4H43M-43 26H43M-37 26L37 -4M37 -4L-37 -34" fill="none" stroke="${PALE}" stroke-width="3" stroke-linecap="round"/>`;

// A walk: a dot for each tick of it, and a ring where it ends.
function trail({ walk, out }) {
  const long = walk.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - walk[i][0], p[1] - walk[i][1]), 0);
  let s = "";
  for (let t = 1; t * STRIDE < long - 0.2; t++) s += `<circle ${at(along(walk, t))} r="5"/>`;
  return `<g fill="${PALE}" opacity="${out ? 0.25 : 0.8}">${s}<circle ${at(walk.at(-1))} r="11" fill="none" stroke="${PALE}" stroke-width="5"/></g>`;
}
// Where each sound catches up with somebody on a walk, from sound.js's hear().
const caught = (walk, sounds, bells, hand) => sounds.map((s) => {
  const mine = s.bell === hand;
  return `<g ${at(along(walk, s.time))}><circle r="${s.by === "clock" ? 30 : 22}" fill="none" stroke="${mine ? HAND : PALE}" stroke-width="6"/>${s.bell === null ? `<g fill="${PALE}">${SIGNS[s.by] ?? ""}</g>` : `<g fill="${mine ? HAND : PALE}" transform="scale(.6) translate(0 -3)">${bellShape(bells[s.bell].voice)}</g>`}</g>`;
}).join("");

// Everything over the water. Only numbers and our own shapes go into it.
// `heard` is null while planning, and afterwards whether a sound reached each
// house, or "early" or "late" for somebody told the hour at the wrong time; `hints` has a label for each tower that a hint has lit. `here` is what
// arrives at the window we listen at, and `now` the moment, for people walking.
export function townArt(town, { plan, hand, heard, listening, hints, here = [], now = 0 }, draw) {
  const walks = town.houses.filter((h) => h.walk);
  const whose = listening === null ? null : town.houses[listening];
  const hung = (i) => plan.findIndex((b) => b.tower === i);
  return [
    draw.defs ?? "",
    town.river ? draw.river(bed(town.river), town.river.wide * 100) : "",
    town.flood ? draw.thaw(bed(town.flood), town.flood.wide * 100) : "",
    draw.snow(town.snow ?? []),
    ...town.walls.map(draw.wallShade), ...town.walls.map(draw.wall),
    town.cliff ? draw.cliff(town.cliff) : "",
    ...walks.map(trail),
    ...town.towers.map((place, i) => {
      const b = hung(i);
      const hint = hints.get(i);
      const ring = hint ? `<circle r="50" fill="none" stroke="#ffe9a8" stroke-width="6"/><text y="${place[1] > 8 ? -60 : 78}" text-anchor="middle" class="qh-hint">${hint}</text>` : "";
      const line = b < 0 ? null : b === hand ? HAND : PALE;
      return `<g ${at(place)}>${ring}${draw.tower(line)}${line ? `<g fill="${line}">${bellShape(town.bells[b].voice)}</g>` : ""}</g>`;
    }),
    `<g ${at(town.clock)}>${town.stand ? `<g opacity=".6">${draw.clock}</g>${SCAFFOLD}` : draw.clock}</g>`,
    town.second ? `<g ${at(town.second)}>${draw.second}</g>` : "",
    whose?.walk && !whose.out ? caught(whose.walk, here, town.bells, hand) : "",
    ...town.houses.map(({ place, asleep, out, two, walk, dog, last }, i) => {
      const h = heard && heard[i];
      const ring = listening === i ? `<circle r="50" cy="-4" fill="#0f2a30" fill-opacity=".35" stroke="${PALE}" stroke-width="5"/>` : "";
      // In a flood `heard` is null for whoever still has time.
      const over = out ? "" : town.flood ? (h ? WOKEN : h === false ? WET : dog ? "" : MOON) : asleep ? (h ? WOKEN : MOON) : h === "early" || h === "late" ? off(h) : h ? HEARD : "";
      if (dog) return `<g ${at(place)}>${ring}${draw.dog(Boolean(h))}${last === undefined ? "" : `${h === false ? WET : ""}${dry(last, place[0])}`}</g>`;
      if (walk && out) return `<g ${at(place)}>${ring}<g opacity=".35">${draw.walker({ asleep: true, heard: null })}</g></g>`;
      if (walk) return `<g class="qh-walker" data-house="${i}" ${at(along(walk, now))}>${ring}${draw.walker({ asleep, heard: h })}${over}</g>`;
      return `<g ${at(place)}>${ring}${draw.house({ asleep, out, heard: h })}${over}${two && !out ? twice(place[0]) : ""}${last === undefined ? "" : dry(last, place[0])}</g>`;
    }),
  ].join("");
}
