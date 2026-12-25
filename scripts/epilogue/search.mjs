// SPOILERS. Every way the rooms of 1931 could have stood, given its key (names
// and how many squares) and what is known. A player pencils outlines, so doors
// aren't told apart here; what is left over on the sheet is left over.
import { DEEP } from "../../app/palimpsest/content/index.js";
import { SIDES, beyond, cellName, hasOpening, inside, layout, opposite, stand } from "../../app/palimpsest/engine/grid.js";
import { facesOf } from "../../app/palimpsest/engine/grounds.js";
import { MIDDLE_PLATES, MIDDLE_TRUTH } from "./sheet.mjs";

export const MIDDLE = { ...DEEP.faces["1924"], sheet: "1931", plates: MIDDLE_PLATES, truth: { 1931: MIDDLE_TRUTH }, faces: undefined };
const whole = (content) => layout(content, [content.start, ...Object.values(content.truth[content.sheet])]);
const [older, newer] = facesOf(DEEP).map(whole);
export const PLANS = { older, newer, middle: whole(MIDDLE) };

// A line of a plan: two squares side by side with a wall between them.
const lineOn = (plan, a, b) => plan.on(a) !== plan.on(b);
const all = Array.from({ length: 30 }, (_, i) => [i % 5, Math.floor(i / 5)]);
export const pairs = all.flatMap((c) => ["N", "E"].map((s) => [c, beyond(c, s), s])).filter(([, b]) => inside(MIDDLE, b));
export const BOTH = pairs.filter(([a, b]) => lineOn(older, a, b) && lineOn(newer, a, b));
export const NEITHER = pairs.filter(([a, b]) => !lineOn(older, a, b) && !lineOn(newer, a, b));

// What of the two rules the true sheet breaks: nothing, or the lines, doors and
// windows that do.
export function copied(middle = PLANS.middle) {
  const door = (plan, a, s) => { const [r, o] = [plan.on(a), plan.on(beyond(a, s))]; return Boolean(r && o && hasOpening(r.doors, a, s) && hasOpening(o.doors, beyond(a, s), opposite(s))); };
  const glass = (plan, a, s) => Boolean(plan.on(a) && hasOpening(plan.on(a).windows, a, s));
  const wrong = [];
  const compare = (what, is, a, b, s) => {
    const [o, m, n] = [older, middle, newer].map((plan) => is(plan, a, b, s));
    if (o && n && !m) wrong.push(`${what} ${cellName(a)}${s} is on both and not on it`);
    if (m && !o && !n) wrong.push(`${what} ${cellName(a)}${s} is on it and on neither`);
  };
  for (const [a, b, s] of pairs) { compare("line", lineOn, a, b, s); compare("door", (plan) => door(plan, a, s), a, b, s); }
  for (const a of all) for (const s of SIDES) compare("window", (plan) => glass(plan, a, s), a, null, s);
  return wrong;
}

const key = (c) => c[1] * 5 + c[0];
const mask = (cells) => cells.reduce((m, c) => m | (1 << key(c)), 0);
const NAMES = Object.keys(MIDDLE_PLATES).filter((id) => id !== "vestibule" && MIDDLE_PLATES[id].copies);

// Arrangements that fit `clues`, up to `most`. A clue has `of` (the rooms it's
// about) and `holds(rooms)`, given their squares. The two rules are clues with
// `rule` "both" or "neither".
export function arrangements(clues, most = 1e5) {
  const has = (rule) => clues.some((c) => c.rule === rule);
  const cut = (cells, list) => list.some(([a, b]) => cells.some((c) => key(c) === key(a)) && cells.some((c) => key(c) === key(b)));
  const edge = (cells, list) => list.some(([a, b]) => cells.some((c) => key(c) === key(a)) !== cells.some((c) => key(c) === key(b)));
  const pieces = NAMES.flatMap((id) => (id === "crossing" ? ["crossing", "crossing-west"] : [id]));
  const plate = (id) => id.replace("-west", "");
  const alone = (id) => clues.filter((c) => c.holds && c.of.length === 1 && c.of[0] === id);
  const spots = Object.fromEntries(pieces.map((id) => {
    const seen = new Map();
    for (const at of all) for (const turn of [0, 1]) {
      const { cells } = stand(MIDDLE, { plate: plate(id), at, turn });
      if (cells.some((c) => !inside(MIDDLE, c) || key(c) === 2)) continue;
      if ((has("both") && cut(cells, BOTH)) || (has("neither") && edge(cells, NEITHER))) continue;
      if (alone(id).every((c) => c.holds({ [id]: cells }))) seen.set(mask(cells), cells);
    }
    return [id, [...seen]];
  }));
  const more = clues.filter((c) => c.holds && c.of.length > 1);
  const order = [...pieces].sort((a, b) => spots[a].length - spots[b].length);
  const out = [];
  const rooms = {};
  (function place(i, used) {
    if (out.length >= most) return;
    if (i === order.length) return void out.push(Object.fromEntries(Object.entries(rooms).map(([id, cells]) => [id, cells.map(cellName).sort()])));
    const id = order[i];
    for (const [m, cells] of spots[id]) {
      if (used & m) continue;
      // The two Crossings are alike: only one way round of them.
      if (id === "crossing-west" && rooms.crossing && !more.some((c) => c.of.includes(id)) && !alone(id).length && key(rooms.crossing[0]) < key(cells[0])) continue;
      rooms[id] = cells;
      if (more.every((c) => !c.of.includes(id) || c.of.some((o) => !rooms[o]) || c.holds(rooms))) place(i + 1, used | m);
      delete rooms[id];
    }
  })(0, 1 << 2);
  return out;
}

// Where they did stand, as `arrangements` gives it.
export const TRUE_ROOMS = Object.fromEntries(Object.entries(MIDDLE_TRUTH).filter(([, e]) => MIDDLE_PLATES[e.plate].copies).map(([id, e]) => [id.slice(4), stand(MIDDLE, e).cells.map(cellName).sort()]));

// Whether it can be reasoned out, the way a person would with a pencil. A spot is
// struck out if it leaves some other room with nowhere to go; and, when that
// gets no further, if trying it would. Never more than one "what if" deep. Gives
// the steps, and whether they end with one place for each room.
export function reason(clues) {
  const ids = Object.keys(TRUE_ROOMS);
  const plate = (id) => id.replace("-west", "");
  const cut = (cells, [a, b]) => cells.some((c) => key(c) === key(a)) !== cells.some((c) => key(c) === key(b));
  const spots = (id) => {
    const seen = new Map();
    for (const at of all) for (const turn of [0, 1]) {
      const { cells } = stand(MIDDLE, { plate: plate(id), at, turn });
      if (cells.some((c) => !inside(MIDDLE, c) || key(c) === 2)) continue;
      const held = (pair) => pair.slice(0, 2).every((p) => cells.some((c) => key(c) === key(p)));
      if (BOTH.some(held) || NEITHER.some((pair) => cut(cells, pair))) continue;
      if (clues.every((c) => !c.holds || c.of.length !== 1 || c.of[0] !== id || c.holds({ [id]: cells }))) seen.set(mask(cells), cells);
    }
    return [...seen.values()];
  };
  const pairs2 = clues.filter((c) => c.holds && c.of.length === 2);
  const wide = clues.filter((c) => c.holds && c.of.length > 2);
  const agree = (i, a, j, b) => !(mask(a) & mask(b)) && pairs2.every((c) => !(c.of.includes(i) && c.of.includes(j)) || c.holds({ [i]: a, [j]: b }));
  const squares = ids.reduce((n, id) => n + MIDDLE_PLATES[plate(id)].cells.length, 0);
  // A clue about every room is asked of one at a time, once the Crossing is placed.
  const alone = (left, i, a) => left.crossing.length !== 1 || wide.every((c) => c.holds({ crossing: left.crossing[0], [i]: a }));
  const prune = (left) => {
    for (let before = -1; ;) {
      for (const i of ids) left[i] = left[i].filter((a) => alone(left, i, a) && ids.every((j) => j === i || left[j].some((b) => agree(i, a, j, b))));
      const n = ids.reduce((sum, i) => sum + left[i].length, 0);
      if (ids.some((i) => !left[i].length) || new Set(ids.flatMap((i) => left[i].flat().map(key))).size < squares) return null;
      if (n === before) return left;
      before = n;
    }
  };
  let left = prune(Object.fromEntries(ids.map((id) => [id, spots(id)])));
  const steps = [];
  for (let hit = true; hit && left;) {
    hit = false;
    for (const i of [...ids].sort((a, b) => left[a].length - left[b].length)) {
      const bad = left[i].length > 1 && left[i].find((a) => !prune({ ...Object.fromEntries(ids.map((j) => [j, [...left[j]]])), [i]: [a] }));
      if (!bad) continue;
      left[i] = left[i].filter((a) => a !== bad);
      left = prune(left);
      steps.push(`not ${i} at ${bad.map(cellName).sort().join("-")}`);
      hit = true;
      break;
    }
  }
  return { steps, done: Boolean(left) && ids.every((i) => left[i].length === 1 && left[i][0].map(cellName).sort().join() === TRUE_ROOMS[i].join()) };
}
