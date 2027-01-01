// Moments to take a picture of, for scripts/opposite/look.mjs. Each is a state for stage.js.
import { still } from "../../app/opposite/stage.js";
import { MIDS } from "../../app/opposite/rooms.js";

const L = MIDS[0];
const at = (over) => ({ ...still(), ...over });
export const MOMENTS = {
  start: at({ eye: [L - 1, 1.6, 4.1], yaw: 2.75, pitch: -0.1 }),
  door: at({ eye: [L + 0.5, 1.45, 2.37], yaw: Math.PI / 2, pitch: -0.32 }),
  clock: at({ eye: [L + 0.6, 1.5, 2.4], yaw: -1.3, pitch: -0.1 }),
  study: at({ eye: [-1, 1.6, 0.9], yaw: 0.45, pitch: -0.14, day: 0.42 }),
  kitchen: at({ eye: [-1, 1.6, 0.9], yaw: 0.45, pitch: -0.14, day: 0.42, dial: { from: 1, to: 1, go: 1 }, steam: 1 }),
  music: at({ eye: [-1, 1.6, 0.9], yaw: 0.45, pitch: -0.14, day: 0.42, dial: { from: 2, to: 2, go: 1 } }),
  turning: at({ eye: [-1, 1.6, 0.9], yaw: 0.45, pitch: -0.1, day: 0.3, dial: { from: 0, to: 1, go: 0.5 } }),
  nightstudy: at({ eye: [0, 1.55, 0.9], yaw: 0, pitch: -0.08, day: 0.92, lamps: [0, 1] }),
  nightkitchen: at({ eye: [0, 1.55, 0.9], yaw: 0, pitch: -0.08, day: 0.92, dial: { from: 1, to: 1, go: 1 }, lamps: [0, 1], steam: 1 }),
  nightmusic: at({ eye: [0, 1.55, 0.9], yaw: 0, pitch: -0.08, day: 0.92, dial: { from: 2, to: 2, go: 1 }, lamps: [0, 1] }),
  leaving: at({ eye: [0, 1.7, -3.2], yaw: 0, pitch: -0.02, day: 0.95, lamps: [1, 1], window: 1.5, fov: 1.2 }),
  through: at({ eye: [-3.3, 1.6, 2.37], yaw: Math.PI / 2, pitch: -0.05, day: 0.2, door: 1.55 }),
  window: at({ eye: [0, 1.6, 0.75], yaw: Math.PI, pitch: -0.08, day: 0.42 }),
  sideways: at({ eye: [0, -9.3, -36], yaw: Math.PI / 2, pitch: 0.14, fov: 1.06, day: 1, lamps: [2.4, 2.4], posts: [1, 1, 1, 1, 1, 1], stars: 1, smoke: 1 }),
  stove: at({ eye: [-1.05, 1.6, 1.05], yaw: 0.86, pitch: -0.18, day: 0.42, dial: { from: 1, to: 1, go: 1 }, steam: 1 }),
  ours: at({ eye: [0, -9.3, -46.5], yaw: 0, pitch: 0.17, fov: 1.06, day: 1, lamps: [2.4, 2.4], posts: [1, 1, 1, 1, 1, 1], stars: 1, smoke: 1 }),
  theirs: at({ eye: [0, -9.3, -25.5], yaw: Math.PI, pitch: 0.17, fov: 1.06, day: 1, lamps: [2.4, 2.4], posts: [1, 1, 1, 1, 1, 1], stars: 1, smoke: 1, cells: Object.assign([], { 61: [3, 2.1, 1.05, 1], 62: [3, 2.1, 1.05, 1], 63: [3, 2.1, 1.05, 1] }) }),
};
