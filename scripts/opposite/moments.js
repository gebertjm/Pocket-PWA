// Moments to take a picture of, for scripts/opposite/look.mjs. Each is a state for stage.js.
import { still } from "../../app/opposite/stage.js";
import { ROOMS, ROOM } from "../../app/opposite/deck.js";
import { BOARD, bigness } from "../../app/opposite/bells.js";
import { GROUND, placeOf } from "../../app/opposite/house.js";

const at = (cell, [x, y, z]) => { const p = placeOf(cell); return [p[0] + x, p[1] + y, p[2] + z]; };
const moment = (more) => ({ ...still(), ...more });
const WARM = [3, 2.1, 1.05];
const DARK = { cellar: -3, keeper: -2 };
const inside = (id, more = {}) => { const cell = id === "hall" ? 2 : DARK[id] ?? 16; return moment({ here: { id, cell, doors: "LRB", lamp: 0, wrong: ROOM[id]?.clock }, eye: at(cell, [-1.35, 1.6, 0.85]), yaw: 0.42, pitch: -0.14, ...more }); };
// At the door to the right of a landing, with three rooms behind it.
const door = (more = {}) => moment({ here: { id: "landing", cell: 16, doors: "LR", lamp: 0 }, there: { cell: 17, from: "L", rooms: [{ id: "study", doors: "LR" }, { id: "kitchen", doors: "LRB" }, { id: "music", doors: "LR" }], lamp: 0 }, way: "R", dialed: true, blind: 1, eye: at(16, [0.95, 1.5, 2.375]), yaw: Math.PI / 2, pitch: -0.16, ...more });
const turning = (go) => door({ dial: { from: 0, to: 1, go }, pointer: 1 });
const bells = (rung = []) => BOARD.map(({ id, cell, polished }) => ({ cell, size: bigness(id), polished, swing: rung.includes(id) ? 1 : 0 }));
const front = (cells) => { const list = []; for (const id of cells) list[id] = [...WARM, 1]; return list; };
const square = { eye: [0, -9.3, -46.5], yaw: 0, pitch: 0.17, fov: 1.05, hour: 20.6, stars: 1, smoke: 1, posts: [1, 1, 1, 1, 1, 1] };

const late = { hour: 23, stars: 1, hand: 1, wind: 1 };
const roof = { ...late, here: null, eye: [0.5, 24.5, 6.4], yaw: Math.PI, pitch: -0.1, fov: 1.25, posts: [1, 1, 1, 1, 1, 1], smoke: 1 };

export const MOMENTS = {
  ...Object.fromEntries(["hall", "stairs", "linen", "study", "ladder", "kitchen", "nursery", "gallery"].map((id) => [`${id}-late`, inside(id, { ...late, pitch: -0.05 })])),
  "ladder-open": inside("ladder", { ...late, here: { ...inside("ladder").here, open: 1 }, pitch: 0.35 }),
  "ladder-shut": inside("ladder", { pitch: 0.35 }),
  "window-late": moment({ ...late, here: { id: "study", cell: 22, doors: "LR", lamp: 0 }, hand: 0, eye: at(22, [0.33, 1.6, -0.3]), yaw: Math.PI, pitch: 0.04, fov: 1.1, posts: [1, 1, 1, 1, 1, 1], cells: (() => { const c = []; c[45 + 30] = [...WARM, 0.8]; return c; })() }),
  roof: moment({ ...roof, roof: { company: 0 } }),
  "roof-down": moment({ ...roof, roof: { company: 0 }, eye: [0.9, 24.5, 1.2], pitch: -0.5, cells: front([11, 16, 25, 44]) }),
  "roof-sits": moment({ ...roof, roof: { company: 1, up: 0 }, fov: 0.14, eye: [0.5, 24.5, 1.5], hand: 0, yaw: Math.PI, pitch: -0.01 }),
  "roof-waves": moment({ ...roof, roof: { company: 1, up: 1 }, fov: 0.14, eye: [0.5, 24.5, 1.5], hand: 0, yaw: Math.PI, pitch: -0.01 }),
  "roof-wide": moment({ ...roof, roof: { company: 1, up: 1 }, fov: 0.7, eye: [0.5, 24.5, 5] }),

  ...Object.fromEntries([...ROOMS.map(({ id }) => id), "cellar", "keeper"].flatMap((id) => [[id, inside(id, DARK[id] ? { here: { id, cell: DARK[id], doors: "", lamp: 1, ...(id === "cellar" ? { bells: bells(), ajar: 0 } : {}) } } : {})], [`${id}-night`, inside(id, { hour: 20.4, here: { ...inside(id).here, lamp: 1 } })], [`${id}-out`, inside(id, { eye: at(id === "hall" ? 2 : DARK[id] ?? 16, [0.9, 1.6, 4.3]), yaw: Math.PI + 0.35, pitch: -0.1 })]])),
  morning: inside("bedroom", { hour: 8.2, eye: at(16, [0.3, 1.6, 0.5]), yaw: Math.PI, pitch: -0.05 }),
  noon: inside("library", { hour: 13.5 }),
  grey: inside("corridor", { hour: 11, cloud: 1, eye: at(16, [0.3, 1.6, 0.6]), yaw: Math.PI, pitch: -0.05 }),
  door: door(), turn1: turning(0.3), turn2: turning(0.55), turn3: turning(0.8),
  leftdoor: moment({ here: { id: "landing", cell: 17, doors: "LR", lamp: 0 }, there: { cell: 16, from: "R", rooms: [{ id: "plants", doors: "LR" }, { id: "gallery", doors: "LRB" }, { id: "hall", doors: "LR" }], lamp: 0 }, way: "L", dialed: true, blind: 1, eye: at(17, [-0.95, 1.5, 2.375]), yaw: -Math.PI / 2, pitch: -0.16 }),
  climb: moment({ there: { cell: 21, from: "B", rooms: [{ id: "bedroom", doors: "LB" }, { id: "store", doors: "RB" }, { id: "stairs", doors: "LRB" }], lamp: 0 }, dialed: true, blind: 1, eye: at(21, [-1.375, 1.5, 6.35]), yaw: Math.PI, pitch: -0.16 }),
  climbturn: moment({ there: { cell: 21, from: "B", rooms: [{ id: "bedroom", doors: "LB" }, { id: "store", doors: "RB" }, { id: "stairs", doors: "LRB" }], lamp: 0 }, dialed: true, blind: 1, dial: { from: 0, to: 1, go: 0.5 }, eye: at(21, [-1.375, 1.5, 6.35]), yaw: Math.PI, pitch: -0.16 }),
  high: inside("bedroom", { here: { id: "bedroom", cell: 42, doors: "L", lamp: 0 }, eye: at(42, [0.2, 1.6, 0.4]), yaw: Math.PI, pitch: -0.25 }),
  outside: moment({ ...square, here: { id: "study", cell: 17, doors: "L", lamp: 2.2 }, cells: front([2, 16, 18]), window: 1.5 }),
  // SPOILERS: how the climb ends.
  somebody: moment({ eye: [0, placeOf(42)[1] + 1.2, -64], yaw: Math.PI, pitch: 0.02, fov: 0.57, hour: 20.6, stars: 1, smoke: 1, posts: [1, 1, 1, 1, 1, 1], across: { cell: 42, up: 1, wave: 0.2 }, cells: front([42, 87]) }),
  ablaze: moment({ ...square, eye: [0, -9.3, -25.5], yaw: Math.PI, cells: front(Array.from({ length: 90 }, (_, i) => i)) }),
  reunion: moment({ hour: 9.2, eye: [-4.9, -11.4 + 1.75, -30.6], yaw: Math.PI + 0.06, pitch: -0.09, fov: 0.75, figure: { at: [-5.2, GROUND + 0.02, -34.6], yaw: Math.PI, up: 1, wave: 0.1 } }),
  doorway: moment({ hour: 9.2, eye: [0, GROUND + 1.9, -2], yaw: Math.PI, pitch: 0.05, fov: 1.1, figure: { at: [-5.2, GROUND + 0.02, -34.6], yaw: Math.PI, up: 0, wave: 0 } }),
  switch2: inside("cellar", { here: { id: "cellar", cell: -3, doors: "", lamp: 1, lever: 0, down: 0 }, eye: at(-3, [0.45, 1.6, 3.1]), yaw: 1.05, pitch: -0.12 }),
  board2: inside("cellar", { here: { id: "cellar", cell: -3, doors: "", lamp: 1, lever: 1, down: 1 }, eye: at(-3, [-0.9, 1.6, 2.4]), yaw: 0.25, pitch: -0.1 }),
  // And what's under it all.
  pull: moment({ here: { id: "gallery", cell: 38, doors: "LR", lamp: 0, crank: 0.6 }, eye: at(38, [-1.15, 1.6, 0.95]), yaw: Math.PI + 0.45, pitch: -0.25 }),
  bells: inside("cellar", { here: { id: "cellar", cell: -3, doors: "", lamp: 1, bells: bells(["hall", "bedroom"]), ajar: 0 }, eye: at(-3, [0.5, 1.6, 2.6]), yaw: -Math.PI / 2, pitch: 0, time: 0.4 }),
  plank: inside("cellar", { here: { id: "cellar", cell: -3, doors: "", lamp: 1, bells: bells(), ajar: 1 }, eye: at(-3, [-0.9, 1.6, 1.5]), yaw: Math.PI / 2 + 0.1, pitch: -0.05 }),
  keeper2: inside("keeper", { here: { id: "keeper", cell: -2, doors: "", lamp: 1 }, eye: at(-2, [1.1, 1.6, 2.2]), yaw: -Math.PI / 2 + 0.5, pitch: -0.05 }),
  keeper3: inside("keeper", { here: { id: "keeper", cell: -2, doors: "", lamp: 1 }, eye: at(-2, [-1.2, 1.6, 3.6]), yaw: Math.PI - 0.55, pitch: -0.12 }),
  breakfast: inside("hall", { here: { id: "hall", cell: 2, doors: "LRB", lamp: 1, plate: true }, eye: at(2, [-0.1, 1.6, 1.0]), yaw: 0.95, pitch: -0.35, hour: 8.3 }),
  lens: moment({ hour: 12, eye: [0.2, 21, -1.3], yaw: Math.PI, pitch: -0.11, fov: 0.15, cells: front([45 + 25]) }),
  across: moment({ ...square, eye: [0, -9.3, -25.5], yaw: Math.PI, here: { id: "study", cell: 17, doors: "L", lamp: 2.2 }, cells: front([61, 62, 63]) }),
};
