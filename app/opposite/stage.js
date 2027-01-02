// Draws the house. `open` gets everything ready, and then `draw` shows one moment of it:
// where you look from, how late it is, which rooms are where, what the dial says and what's
// lit. It knows nothing about the game, so a picture of any moment can be made by itself
// (scripts/opposite/look.mjs).
//
// No more than two rooms are ever really there: the one you're in (`here`), and the one
// through the door you're at (`there`), which may be any of the three on the dial. All the
// other windows have pictures of rooms in them (WINDOW_FS).
import { IDENTITY, add, clamp, cross, dot, ease, heading, lerp, lookAt, mix3, move, mul, ortho, perspective, times, turn, unit } from "./math.js";
import { STRIDE } from "./build.js";
import { PAINT, PAINTS, SIDE, painted } from "./paint.js";
import { DIAL, DOOR, PANE, PARTS, PULL, WAYS, lateAt } from "./shell.js";
import { SETS } from "./sets.js";
import { ACROSS, FLOOR, GROUND, LIGHTS, UP, placeOf } from "./house.js";
import * as GL from "./shaders.js";
import { REACH } from "./under.js";

const SUN_MAP = 2048;
const LAMP_MAP = 512; // one side of the cube a lamp sees
// The wheels in the clock room: where, how big across, and how fast.
const WHEELS = [[-0.27, 1.17, 4.78, 0.54, 1], [1.47, 1.17, 4.78, 0.54, 1], [0.6, 1.33, 4.46, 0.26, -2.08]];
const DOTS = 260; // of dust
const WARM = [3, 2.1, 1.05];
// What moves by itself in some of the rooms, and where its middle is.
export const THINGS = { study: ["globe", [1.32, 0.9, 3.55]], kitchen: ["kettle", [1.66, 0.957, 4.08]], music: ["record", [1.42, 0.885, 4.42]] };
// The hall has its front door under its window, and the cellar's window is bricked up.
const windowOf = (id) => (id === "hall" ? [2.34, 0.35, 0.5] : SETS[id]?.dark ? [1.53, 1.16, 0] : [1.53, 1.16, 1]);
const opens = (id) => id !== "hall" && !SETS[id].dark;
export const CELLAR = -3; // the cell right under the hall's
export const KEEPER = -2; // and the one beside it
// Where a bell hangs on the board in the cellar, by the cell it's for, and where that board and
// the door beside the cage are.
export const BELLS = { z: 2.55, low: 0.62, along: 0.25, up: 0.24 };
export const bellAt = (cell) => [-1.94, BELLS.low + Math.floor(cell / 5) * BELLS.up + 0.15, BELLS.z - ((cell % 5) - 2) * BELLS.along];
export const PLANK = { z: 1.95, half: 0.42 };
export const LID = [0.45, 3.055, 4]; // over the ladder room's ladder
// SPOILERS. What's grown by the railings, what hangs in it, and the front that's behind the one
// across the square. Theirs is the same place, from where they are.
const PLANTED = [11.7, GROUND + 0.1, -3.45];
export const TREE = { foot: PLANTED, tin: [PLANTED[0] + REACH[0], PLANTED[1] + REACH[1], PLANTED[2] + REACH[2]], pear: [PLANTED[0] - 2.52, PLANTED[1] + 12.94, PLANTED[2] + 1.62] };
const HALF = 0.55; // how big it is over there, where it's only had half as long
export const THIRD = { z: -2 * ACROSS, y: 26 };
// The flat part of the roof, and where its chairs are. The other house has the same.
export const ROOF = { y: 22.9, from: 2.1, to: 8.1, chairs: [0, 22.9, 3.1] };

// Which room the dial has brought, and how far up something in room `k` is, at [x, z]. It's
// what the shader does with the rest of the furniture, so that they move together.
const third = (n) => ((Math.round(n) % 3) + 3) % 3;
// What can be carried out of a room: what it is, and where it stands until then.
const CARRIED = { workshop: ["accumulator", 1.55, 3.55, -0.2], boxroom: ["trunk", 0.25, 3.15, -0.25], plants: ["pear", 1.62, 1.35, 0.4] };
// No two rooms' pencil need look the same, and there are four shapes of it.
const scrawlOf = (id, more = 0) => `scrawl${([...id].reduce((n, c) => n + c.charCodeAt(0), 0) + more) % 4}`;
export const standing = ({ from, to, go }) => third(go < 0.5 ? from : to);
export function risen({ from, to, go }, k, [x, z], way) {
  if (from === to) return third(to) === k ? 1 : 0;
  const late = lateAt([x, z], way);
  if (third(to) === k) return ease((go - 0.42 - late * 0.3) / 0.28);
  return third(from) === k ? 1 - ease((go - late * 0.16) / 0.26) : 0;
}

// ---------- The light at any time ----------
// The front looks west: the sun's behind the house all morning, comes round to the windows
// after one, and goes down at about twenty past seven behind the house across the square.
const HOURS = [
  { at: 8, up: 0.3, round: 2.5, zenith: [0.2, 0.36, 0.72], horizon: [0.92, 0.9, 0.86], glow: [0.2, 0.16, 0.1], sun: [7.4, 5.9, 4.1], inside: [3.0, 3.15, 3.4], fill: [0.5, 0.5, 0.52], exposure: 0.74 },
  { at: 12.5, up: 0.98, round: 1.52, zenith: [0.19, 0.37, 0.78], horizon: [0.93, 0.92, 0.88], glow: [0.35, 0.28, 0.16], sun: [9, 8, 6.3], inside: [3.3, 3.4, 3.55], fill: [0.55, 0.54, 0.52], exposure: 0.68 },
  { at: 16.5, up: 0.56, round: 0.72, zenith: [0.2, 0.36, 0.72], horizon: [0.95, 0.88, 0.76], glow: [0.55, 0.4, 0.2], sun: [8.6, 7.1, 4.9], inside: [3.1, 3.1, 3.1], fill: [0.52, 0.49, 0.45], exposure: 0.7 },
  { at: 18.2, up: 0.2, round: 0.43, zenith: [0.2, 0.3, 0.56], horizon: [1.05, 0.74, 0.46], glow: [1.5, 0.72, 0.24], sun: [10.5, 6.1, 2.7], inside: [2.6, 2.25, 1.95], fill: [0.48, 0.41, 0.35], exposure: 0.7 },
  { at: 19.35, up: -0.03, round: 0.3, zenith: [0.11, 0.14, 0.34], horizon: [0.78, 0.36, 0.24], glow: [1.5, 0.45, 0.12], sun: [0, 0, 0], inside: [0.7, 0.52, 0.6], fill: [0.12, 0.1, 0.11], exposure: 0.95 },
  { at: 20.6, up: -0.05, round: 0.3, zenith: [0.008, 0.017, 0.066], horizon: [0.045, 0.055, 0.13], glow: [0.5, 0.19, 0.06], sun: [0, 0, 0], inside: [0.05, 0.065, 0.14], fill: [0.02, 0.019, 0.026], exposure: 1.15 },
  // The middle of the night, and six in the morning.
  { at: 21.5, up: -0.3, round: 0.3, zenith: [0.004, 0.009, 0.034], horizon: [0.02, 0.03, 0.075], glow: [0.03, 0.02, 0.03], sun: [0, 0, 0], inside: [0.05, 0.075, 0.17], fill: [0.011, 0.013, 0.024], exposure: 1.2 },
  { at: 28.4, up: -0.3, round: 0.3, zenith: [0.004, 0.009, 0.034], horizon: [0.02, 0.03, 0.075], glow: [0, 0, 0], sun: [0, 0, 0], inside: [0.05, 0.075, 0.17], fill: [0.011, 0.013, 0.024], exposure: 1.2 },
  { at: 30, up: -0.1, round: 0.3, zenith: [0.07, 0.11, 0.25], horizon: [0.42, 0.36, 0.38], glow: [0, 0, 0], sun: [0, 0, 0], inside: [0.42, 0.46, 0.6], fill: [0.08, 0.08, 0.1], exposure: 1.05 },
];
// `cloud` is how much of it there is, from 0 to 1.
export function lightAt(hour, cloud = 0) {
  const t = clamp(hour, HOURS[0].at, HOURS.at(-1).at);
  const i = Math.max(1, HOURS.findIndex((h) => h.at >= t));
  const [a, b] = [HOURS[i - 1], HOURS[i]];
  const s = (t - a.at) / (b.at - a.at);
  const out = { exposure: lerp(a.exposure, b.exposure, s) * (1 + cloud * 0.12) };
  for (const key of ["zenith", "horizon", "glow", "sun", "inside", "fill"]) out[key] = mix3(a[key], b[key], s);
  const grey = (c, by) => { const v = (c[0] + c[1] * 1.4 + c[2] * 0.6) / 3; return mix3(c, [v * 0.97, v, v * 1.06], by * cloud); };
  out.zenith = mix3(grey(out.zenith, 0.8), times(out.horizon, 0.62), cloud * 0.55);
  out.horizon = times(grey(out.horizon, 0.8), 1 - cloud * 0.2);
  out.inside = times(grey(out.inside, 0.8), 1 - cloud * 0.22);
  out.glow = times(out.glow, 1 - cloud * 0.8);
  out.sun = times(out.sun, 1 - cloud * 0.97);
  const [up, round] = [lerp(a.up, b.up, s), lerp(a.round, b.round, s)];
  out.toSun = unit([-Math.sin(round) * Math.cos(up), Math.sin(up), -Math.cos(round) * Math.cos(up)]);
  // None of it gets into a room until it's come round to the front.
  out.sunIn = times(out.sun, clamp((-out.toSun[2] - 0.03) / 0.12));
  return out;
}

function compile(gl, vs, fs) {
  const program = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(kind);
    gl.shaderSource(s, text);
    gl.compileShader(s);
    gl.attachShader(program, s);
  }
  gl.linkProgram(program);
  return program;
}
// Asked for after they've all been sent off, so the phone can work on them side by side.
function ready(gl, program) {
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
    const logs = gl.getAttachedShaders(program).map((s) => gl.getShaderInfoLog(s)).join("\n");
    throw new Error(`A shader didn't compile: ${gl.getProgramInfoLog(program)}\n${logs}`);
  }
  const at = {};
  const n = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) ?? 0;
  for (let i = 0; i < n; i++) {
    const { name } = gl.getActiveUniform(program, i);
    at[name.replace("[0]", "")] = gl.getUniformLocation(program, name);
  }
  return { program, at };
}


const breathe = () => new Promise((done) => setTimeout(done, 0));
const grow = (x, y, z) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
// The triangles to draw for a room with these `doors`, as runs of [from, how many].
export function runsOf(parts, doors, { over = true, shades = true } = {}) {
  const runs = [];
  for (const name of PARTS) {
    const [from, n] = parts[name];
    const side = name.at(-1);
    if (!n || (name.startsWith("fill") && doors.includes(side)) || (name.startsWith("over") && (!over || !doors.includes(side))) || (name === "shades" && !shades)) continue;
    const last = runs.at(-1);
    if (last && last[0] + last[1] === from) last[1] += n;
    else runs.push([from, n]);
  }
  return runs;
}

// `make(name, ...)` gives the shapes, wherever they're made (maker.js). `told` hears how far
// along it is, from 0 to 1.
export async function open(canvas, { make, told = () => {} }) {
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: false, stencil: false, powerPreference: "high-performance" });
  if (!gl) return null;
  // All of it is made somewhere else while the paint's done here.
  const shapes = Object.fromEntries(["shell", "behind", "hull", "stairhead", "parts", "front", "town"].map((name) => { const made = make(name); made.catch(() => {}); return [name, made]; }));

  const sent = {
    room: compile(gl, GL.SOLID_VS, GL.ROOM_FS), out: compile(gl, GL.SOLID_VS, GL.OUT_FS), pane: compile(gl, GL.SOLID_VS, GL.PANE_FS), window: compile(gl, GL.SOLID_VS, GL.WINDOW_FS),
    shadow: compile(gl, GL.SHADOW_VS, GL.SHADOW_FS), sky: compile(gl, GL.SKY_VS, GL.SKY_FS), dust: compile(gl, GL.DUST_VS, GL.DUST_FS), puff: compile(gl, GL.PUFF_VS, GL.PUFF_FS), halo: compile(gl, GL.HALO_VS, GL.HALO_FS),
  };

  // ---------- Paint ----------
  const paint = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, paint);
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.log2(SIDE) + 1, gl.SRGB8_ALPHA8, SIDE, SIDE, PAINTS);
  const names = Object.keys(PAINT);
  for (const [i, name] of names.entries()) {
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, paint);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, SIDE, SIDE, 1, gl.RGBA, gl.UNSIGNED_BYTE, painted(name));
    told((0.5 * (i + 1)) / names.length);
    await breathe();
  }
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, paint);
  gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const fine = gl.getExtension("EXT_texture_filter_anisotropic");
  if (fine) gl.texParameterf(gl.TEXTURE_2D_ARRAY, fine.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(fine.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));

  // ---------- Shapes ----------
  const meshOf = ({ data, index, count, parts }) => {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    [[3, gl.FLOAT, false, 0], [3, gl.BYTE, true, 12], [2, gl.FLOAT, false, 16], [4, gl.UNSIGNED_BYTE, true, 24], [4, gl.UNSIGNED_BYTE, false, 28], [4, gl.UNSIGNED_BYTE, false, 32], [3, gl.FLOAT, false, 36]].forEach(([n, type, norm, at], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, type, norm, STRIDE, at); });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, count, parts };
  };
  const shared = {};
  for (const name of ["shell", "behind", "hull", "stairhead"]) { shared[name] = meshOf(await shapes[name]); await breathe(); }
  const parts = Object.fromEntries(Object.entries(await shapes.parts).map(([name, { solid, glass }]) => [name, { solid: meshOf(solid), glass: glass && meshOf(glass) }]));
  told(0.7);
  const house = await shapes.front;
  const front = meshOf(house.front);
  const windows = meshOf(house.glass);
  await breathe();
  told(0.8);
  const outside = await shapes.town;
  const town = meshOf(outside.town);
  const ground = meshOf(outside.ground);
  told(0.9);
  await breathe();
  // Rooms come as they're wanted, and then they're kept.
  const rooms = {};
  const coming = {};
  const need = (id) => (coming[id] ??= make("room", id).then((made) => { if (!gl.isContextLost()) rooms[id] = meshOf(made); }, (error) => { delete coming[id]; throw error; }));

  const dust = gl.createVertexArray();
  gl.bindVertexArray(dust);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(Array.from({ length: DOTS * 4 }, () => Math.random())), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  const nothing = gl.createVertexArray();
  gl.bindVertexArray(null);

  // ---------- Shadows ----------
  const depth = (target, wide, high, layers) => {
    const t = gl.createTexture();
    gl.bindTexture(target, t);
    if (layers) gl.texStorage3D(target, 1, gl.DEPTH_COMPONENT24, wide, high, layers);
    else gl.texStorage2D(target, 1, gl.DEPTH_COMPONENT24, wide, high);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(target, k, v);
    return t;
  };
  const sunMap = depth(gl.TEXTURE_2D, SUN_MAP, SUN_MAP);
  const lampMap = depth(gl.TEXTURE_2D_ARRAY, LAMP_MAP * 3, LAMP_MAP * 2, 2);
  const frames = [0, 1, 2].map((i) => {
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    if (i) gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, lampMap, 0, i - 1);
    else gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, sunMap, 0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    return f;
  });
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  const made2 = Object.fromEntries(Object.entries(sent).map(([name, p]) => [name, ready(gl, p)]));
  told(1);

  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.disable(gl.CULL_FACE);

  let on = null; // the program in use
  const use = (name) => { on = made2[name]; gl.useProgram(on.program); return on.at; };
  const set = (name, value, kind) => { const u = on.at[name]; if (u) gl[`uniform${kind}`](u, value); };
  const set4 = (name, ...v) => { const u = on.at[name]; if (u) gl.uniform4f(u, ...v); };
  const matrix = (name, m) => { const u = on.at[name]; if (u) gl.uniformMatrix4fv(u, false, m); };
  const show = (mesh, model = IDENTITY, runs = null) => {
    matrix("uModel", model);
    gl.bindVertexArray(mesh.vao);
    if (!runs) gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_INT, 0);
    else for (const [from, n] of runs) gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, from * 4);
  };
  // What's the same for everything that's drawn at once: which room it's in, its place on the
  // dial, and where the floor is that it may have gone through.
  let dialNow = [0, 0, 1, 0];
  const within = ({ k = 2, place = 0, turning = false, way = [-2, 2.4], low = -1000 }) => {
    set("uK", k, "1i");
    set("uSet", place, "1f");
    set4("uDial", ...(turning ? dialNow : [0, 0, 1, dialNow[3]]));
    set("uWay", way, "2fv");
    set("uLow", low, "1f");
  };

  // ---------- What's there, and where ----------
  // The rooms there are at this moment, from what `s` says. `k` is which of the two it is, and
  // `place` where on the dial.
  function standingIn(s) {
    const list = [];
    if (s.here) list.push({ k: 0, at: placeOf(s.here.cell), place: 0, turning: false, ...s.here });
    if (s.there) for (const [place, room] of s.there.rooms.entries()) list.push({ k: 1, at: placeOf(s.there.cell), place, turning: true, cell: s.there.cell, lamp: s.there.lamp, from: s.there.from, ...room });
    return list.filter(({ id }) => rooms[id]);
  }
  // The slats and the furniture that show in a room's place at rest.
  const shown = (s, r) => !r.turning || s.dial.from !== s.dial.to || third(s.dial.to) === r.place;
  const wayOf = (from) => { const { at } = WAYS[from ?? "L"]; return [clamp(at[0], -2, 2), clamp(at[1], 0, 5)]; };
  const doorAt = (at, way, outside = false) => mul(move(at[0] + WAYS[way].at[0], at[1], WAYS[way].at[1]), turn("y", WAYS[way].yaw + (outside ? Math.PI : 0)));
  // Everything that moves by itself: [name, where, which room it's in, the floor it's gone through].
  function pieces(s, list) {
    const all = [];
    const wide = DOOR.half * 2 - 0.01;
    const tall = DOOR.high - 0.112;
    const hang = (frame, { k, low = -1000, open = 0, blind = 0, dial = false }) => {
      all.push(["doorway", frame, k, low]);
      const leaf = mul(mul(frame, move(0, 0.008, DOOR.half - 0.005)), turn("y", -open));
      all.push(["door", leaf, k, low]);
      if (blind < 0.995) all.push(["blind", mul(mul(leaf, move(0, tall, -wide / 2)), grow(1, 1.23 * (1 - blind) + 0.02, 1)), k, low]);
      if (!dial) return;
      const face = mul(mul(leaf, move(-0.012, DIAL.y, -wide / 2)), turn("y", -Math.PI / 2));
      all.push(["dial", face, k, low]);
      all.push(["pointer", mul(mul(face, move(0, 0, 0.014)), turn("z", -(s.pointer - 1) * 1.05)), k, low]);
    };
    const active = { open: s.door, blind: s.blind, dial: s.dialed, k: 2 };
    if (s.here) for (const way of s.here.doors) hang(doorAt(placeOf(s.here.cell), way), way === s.way ? active : { k: 0 });
    else if (s.there) hang(doorAt(placeOf(s.there.cell), "B", true), active);
    const windows = new Set();
    for (const r of list) {
      const { at, id, k, place } = r;
      if (opens(id) && !windows.has(k)) {
        windows.add(k);
        const wind = k ? 0 : s.window;
        all.push(["leafA", mul(move(at[0] - PANE.half, at[1] + PANE.low, -0.12), turn("y", -wind)), k]);
        all.push(["leafB", mul(move(at[0] + PANE.half, at[1] + PANE.low, -0.12), turn("y", wind)), k]);
      }
      const way = wayOf(r.from);
      const up = (p) => (r.turning ? risen(s.dial, place, p, way) : 1);
      if (r.turning) for (const side of r.doors) { if (side === r.from) continue; const h = up(WAYS[side].at); if (h > 0) hang(mul(move(0, (h - 1) * 2.9, 0), doorAt(at, side)), { k, low: h < 1 ? at[1] - 0.02 : undefined }); }
      if (THINGS[id]) {
        const [name, [x, y, z]] = THINGS[id];
        const h = up([x, z]);
        const tilt = { globe: mul(turn("z", 0.4), turn("y", s.globe)), kettle: turn("y", 0.9), record: turn("y", -s.record) };
        if (h > 0) all.push([name, mul(move(at[0] + x, at[1] + y - (1 - h) * 2.9, z), tilt[name]), k, at[1] - 0.02]);
      }
      for (const clock of [SETS[id].clock, SETS[id].also]) {
        if (!clock || up([clock.at[0], clock.at[2]]) !== 1) continue;
        // Every clock has an idea of its own about what time it is.
        const hour = (r.stopped ?? s.hour) + (r.wrong?.[0] ?? 0) + (r.wrong?.[1] ?? 0) / 60;
        const face = mul(mul(move(at[0] + clock.at[0], at[1] + clock.at[1], clock.at[2]), turn("y", clock.yaw)), grow(clock.r / 0.2, clock.r / 0.2, 1));
        const off = clock.tall ? 0.002 : 0.041;
        all.push(["hour", mul(mul(face, move(0, 0, off)), turn("z", -(hour / 12) * Math.PI * 2)), k]);
        all.push(["minute", mul(mul(face, move(0, 0, off + 0.004)), turn("z", -hour * Math.PI * 2)), k]);
        if (clock.tall) all.push(["pendulum", mul(mul(move(at[0] - 1.98, at[1], 3.5), turn("y", Math.PI / 2)), mul(move(0, 1.52, 0.14), turn("z", Math.sin(s.time * Math.PI) * 0.07))), k]);
      }
      if (!SETS[id].dark) { const h = up([PULL[0], 0.1]); if (h > 0) all.push(["crank", mul(move(at[0] + PULL[0], at[1] + PULL[1] - 0.07 - (1 - h) * 2.9, 0.019), turn("z", -(r.crank ?? 0) * 1.1)), k, at[1] - 0.02]); }
      // Something heavy, unless it's been carried off.
      if (CARRIED[id] && !r.gone) { const [name, x, z, yaw] = CARRIED[id]; const h = up([x, z]); if (h > 0) all.push([name, mul(move(at[0] + x, at[1] - (1 - h) * 2.9, z), turn("y", yaw)), k, at[1] - 0.02]); }
      // Pencil by the door, and by the bell-pull.
      if (r.scrawl && up([-1.9, 3.0]) === 1) all.push([scrawlOf(id), mul(move(at[0] - (r.doors.includes("L") ? 1.964 : 1.998), at[1] + 1.55, 2.915), turn("y", Math.PI / 2)), k]);
      if (r.note && up([PULL[0], 0.1]) === 1) all.push([scrawlOf(id, 1), mul(move(at[0] + PULL[0], at[1] + 1.54, 0.004), grow(1.1, 1.1, 1)), k]);
      if (id === "ladder") { const h = up([LID[0], LID[2]]); if (h === 1) all.push([r.open ? "gap" : "lid", move(at[0] + LID[0], at[1] + LID[1], LID[2]), k]); }
      if (r.carded) all.push(["card", mul(move(at[0] + 1.02, at[1] + 0.003, 1.5), turn("y", 0.3)), k]);
      if (r.leaves) all.push(["fallen", move(at[0], at[1], 0), k]);
      if (r.potted) all.push(["pear", move(at[0] + 0.25, at[1] + 0.737, 2.46), k]);
      if (r.hooked) all.push(["hooked", move(at[0] - 1.895, at[1] + 1.15, 3.69), k]);
      if (r.plate) all.push([r.plate === 2 ? "eaten" : "covered", mul(move(at[0] + 1.3, at[1] + 0.002, 1.7), turn("y", 0.5)), k]);
      if (id === "cellar") {
        for (const [i, { cell, size, polished, swing }] of (r.bells ?? []).entries()) { const [x, y, z] = bellAt(cell); all.push([polished ? "bell" : "oldbell", mul(mul(mul(move(at[0] + x, at[1] + y, z), turn("y", Math.PI / 2)), grow(size, size, 1)), turn("z", (swing ?? 0) * (s.wind ? Math.sin(s.time * 7 + i) * 0.4 : 0.35))), k]); }
        if (r.ajar !== undefined) {
          const wall = (z, y = 0) => mul(move(at[0] + 1.97, at[1] + y, z), turn("y", -Math.PI / 2));
          all.push(["plank", mul(wall(PLANK.z - PLANK.half), turn("y", -r.ajar * 1.15)), k]);
          all.push(["bell", mul(wall(PLANK.z, 2.5), grow(1.7, 1.7, 1.4)), k]);
        }
        if (r.lever !== undefined) all.push(["lever", mul(move(at[0] - 0.52, at[1] + 1.45, 4.9), turn("x", lerp(-0.25, -2.3, r.lever))), k]);
        if (r.down !== undefined) {
          const box = mul(move(at[0] + 1.66, at[1] + 1.3, 3.84), turn("y", -Math.PI / 2));
          all.push(["switch", box, k], ["handle", mul(mul(box, move(0, 0.2, 0.07)), turn("x", lerp(0.35, 2.75, r.down))), k]);
        }
      }
      if (id === "top" && up([0.6, 4.7]) === 1) {
        // Its works, going round by how far it's been wound, and its two weights.
        for (const [x, y, z, size, by] of WHEELS) all.push(["wheel", mul(mul(move(at[0] + x, at[1] + y, z), grow(size, size, 0.7)), turn("z", by * (s.time * 0.25 + s.wound * 20))), k]);
        for (const [x, way2] of [[0.24, 1], [0.96, -1]]) all.push(["weight", move(at[0] + x, at[1] + 0.86 + way2 * (0.5 - s.wound) * 0.16, 4.72), k]);
      }
    }
    return all;
  }
  const NOWHERE = { at: [0, -1000, 0], bulb: 0.1, light: [0, 0, 0], side: [0, 0, 0], up: 0, down: 0, on: 0 };
  // The lamp of each of the two.
  function lampsOf(s, list) {
    return [0, 1].map((k) => {
      const r = list.find((one) => one.k === k && (!one.turning || one.place === standing(s.dial)));
      if (!r) return NOWHERE;
      const { lamp } = SETS[r.id];
      return { ...lamp, at: add(r.at, lamp.at), on: r.lamp ?? 0 };
    });
  }
  const FACES = [[[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]];
  const wideLook = perspective(Math.PI / 2, 1, 0.06, 9);
  const faceView = (at, [ahead, right, up]) => mul(wideLook, [right[0], up[0], -ahead[0], 0, right[1], up[1], -ahead[1], 0, right[2], up[2], -ahead[2], 0, -dot(right, at), -dot(up, at), dot(ahead, at), 1]);
  function sunViewOf(toSun, middle) {
    const at = add(middle, [0, 1.55, 2.35]);
    const view = lookAt(add(at, times(toSun, 12)), at);
    const [right, up] = [[view[0], view[4], view[8]], [view[1], view[5], view[9]]];
    const reach = (v) => Math.abs(v[0]) * 4.5 + Math.abs(v[1]) * 1.75 + Math.abs(v[2]) * 2.75;
    return mul(ortho(reach(right) * 2, reach(up) * 2, 4, 20), view);
  }

  // The lamp you're carrying, if there is one: where its flame is, and how it hangs. It's a
  // little behind your hand as you turn.
  const held = (s, look, aspect) => {
    const right = unit(cross(look, [0, 1, 0]));
    const up = cross(right, look);
    const tan = Math.tan(s.fov / 2);
    const at = add(add(add(s.eye, times(look, 0.62)), times(right, 0.62 * tan * Math.min(aspect, 1.3) - 0.085)), times(up, 0.62 * tan * -0.3 + (s.wind ? Math.sin(s.time * 1.3) * 0.004 : 0)));
    const swing = s.wind ? Math.sin(s.time * 1.9) * 0.05 + clamp(s.sway ?? 0, -0.3, 0.3) : 0;
    const yaw = Math.atan2(look[0], look[2]);
    return { model: mul(mul(mul(move(...at), turn("y", yaw + Math.PI)), turn("z", swing)), grow(0.5, 0.5, 0.5)), flame: add(at, [0, -0.1, 0]) };
  };
  // And a pot that's being carried, low down and in front.
  const inArms = (s, look, aspect) => {
    const right = unit(cross(look, [0, 1, 0]));
    const tan = Math.tan(s.fov / 2);
    const at = add(add(add(s.eye, times(look, 0.7)), times(right, 0.7 * tan * Math.min(aspect, 1) * 0.62)), times(cross(right, look), 0.7 * tan * -0.86 + (s.wind ? Math.sin(s.time * 1.3) * 0.004 : 0)));
    return mul(mul(move(...at), turn("y", Math.atan2(look[0], look[2]) + 2.4)), grow(0.72, 0.72, 0.72));
  };
  // A flame's never quite still.
  const flicker = (s, by = 0) => (s.wind ? 0.94 + 0.04 * Math.sin(s.time * 9.1 + by) + 0.03 * Math.sin(s.time * 13.7 + by * 2) : 0.95);
  const last = ["", ""]; // what each lamp's shadows were drawn for
  let lastSun = "";
  let age = 0; // pictures since the sun's were
  function shadows(s, light, list, moving, lamps, middle) {
    const pose = JSON.stringify([s.here?.id, s.here?.cell, s.here?.doors, s.here?.ajar, s.here?.plate, s.there, s.way, s.dial, s.door, s.blind, s.window, list.length]);
    const sunView = sunViewOf(light.toSun, middle);
    const cast = (view) => {
      matrix("uView", view);
      for (const r of list) {
        if (!shown(s, r)) continue;
        within({ ...r, way: wayOf(r.from) });
        if (!r.turning || r.place === standing(s.dial)) show(shared.hull, move(...r.at), runsOf(shared.hull.parts, r.doors, { over: false }));
        within({ ...r, way: wayOf(r.from) });
        show(rooms[r.id], move(...r.at), runsOf(rooms[r.id].parts, r.doors, { shades: false }));
      }
      for (const [name, model, k, low] of moving) { within({ k, low }); show(parts[name].solid, model); }
    };
    const begin = () => { use("shadow"); set("uWind", s.wind, "1f"); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); };
    const sunny = pose + light.toSun.join();
    // The curtains stir all the time, but too little to draw it afresh for every picture.
    age += 1;
    if (light.sunIn[0] > 0.01 && (sunny !== lastSun || age >= 4)) {
      lastSun = sunny;
      age = 0;
      begin();
      gl.bindFramebuffer(gl.FRAMEBUFFER, frames[0]);
      gl.viewport(0, 0, SUN_MAP, SUN_MAP);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      cast(sunView);
    }
    lamps.forEach(({ at, on: lit }, i) => {
      if (lit <= 0) return;
      const now = pose + at.join();
      if (last[i] === now) return;
      last[i] = now;
      begin();
      gl.bindFramebuffer(gl.FRAMEBUFFER, frames[i + 1]);
      gl.viewport(0, 0, LAMP_MAP * 3, LAMP_MAP * 2);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      FACES.forEach((face, k) => { gl.viewport((k % 3) * LAMP_MAP, Math.floor(k / 3) * LAMP_MAP, LAMP_MAP, LAMP_MAP); cast(faceView(at, face)); });
    });
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return sunView;
  }

  // Where the middle of the sun's patch falls, and how much light it throws back.
  function bounceOf(room, light) {
    if (light.sunIn[0] < 0.01) return { at: add(room, [0, 0.3, 2]), light: [0, 0, 0] };
    const d = times(light.toSun, -1);
    const from = [0, 1.5, 0];
    const t = Math.min(d[1] < 0 ? from[1] / -d[1] : 9, 4.9 / d[2], d[0] > 0 ? 1.95 / d[0] : 9);
    const at = add(from, times(d, t * 0.96));
    const { sunIn: sun } = light;
    return { at: add(room, [at[0], Math.max(0.15, at[1]), at[2]]), light: times([sun[0], sun[1] * 0.8, sun[2] * 0.6], 0.052) };
  }

  // Whether any of a window, sill and all, could be on the screen. It can't when all its corners are off the
  // same side.
  function inSight(view, [x0, y0]) {
    const corners = [-1, 1].flatMap((i) => [PANE.low - 0.35, PANE.high + 0.35].flatMap((y) => [0.15, -0.3].map((z) => [x0 + i * (PANE.half + 0.35), y0 + y, z])));
    const seen = corners.map(([x, y, z]) => [0, 1, 3].map((k) => view[k] * x + view[k + 4] * y + view[k + 8] * z + view[k + 12]));
    return ![([x, , w]) => x < -w, ([x, , w]) => x > w, ([, y, w]) => y < -w, ([, y, w]) => y > w].some((off) => seen.every(off));
  }

  // ---------- One picture ----------
  // Returns what turns a place in the house into one on the screen.
  function draw(s) {
    const { width, height } = canvas;
    const light = lightAt(s.hour, s.cloud);
    if (s.here && SETS[s.here.id].dark) light.sunIn = [0, 0, 0];
    dialNow = [s.dial.from, s.dial.to, s.dial.go, s.time];
    const list = standingIn(s);
    const moving = pieces(s, list);
    const lamps = lampsOf(s, list);
    const places = [s.here, s.there].map((r) => (r ? placeOf(r.cell) : [1000, 0, 0]));
    const real = [s.here, s.there].filter(Boolean).map((r) => placeOf(r.cell));
    const middle = real.length ? times(real.reduce(add), 1 / real.length) : [0, 0, 0];
    const sunView = shadows(s, light, list, moving, lamps, middle);

    const aspect = width / height;
    const look = s.look ?? heading(s.yaw, s.pitch);
    const view = mul(perspective(s.fov, aspect, 0.05, 420), lookAt(s.eye, add(s.eye, look)));
    const mine = s.hand > 0 ? held(s, look, aspect) : null;
    // Somebody else's, on the roof across the square.
    const there2 = s.roof?.company ? add(ROOF.chairs, [0, 0, 0]) : null;
    const hand = there2 && (() => { const a = (s.roof.up ?? 0) * 1.25; const [y, z] = [-0.16, -0.31]; return [there2[0] + 0.23, there2[1] + 0.94 + y * Math.cos(a) - z * Math.sin(a), there2[2] + 0.03 + y * Math.sin(a) + z * Math.cos(a)]; })();
    const theirs = hand && [-hand[0], hand[1] - 0.28, -ACROSS - hand[2]];
    const hands = [...(mine ? [...mine.flame, s.hand * 3.9 * flicker(s)] : [0, 0, 0, 0]), ...(theirs ? [...theirs, 2.6 * flicker(s, 2)] : [0, 0, 0, 0])];
    gl.viewport(0, 0, width, height);
    gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, paint);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, sunMap);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, lampMap);

    const ids = [0, 1].map((k) => (k ? s.there?.rooms[standing(s.dial)]?.id : s.here?.id));
    const panes = ids.map((id, k) => (id && list.some((r) => r.k === k) ? windowOf(id) : [1.53, 1.16, 0]));
    const live = list.map((r) => r.cell).filter((cell) => cell >= 0);
    const cells = new Float32Array(90 * 4);
    for (const [i, c] of s.cells.entries()) if (c) cells.set(c, i * 4);
    for (const id of live) cells[id * 4 + 3] = -1;
    // The one behind theirs is drawn as theirs is, with its own lights.
    const further = s.third && new Float32Array(90 * 4);
    if (further) for (const [i, v] of s.third.cells.entries()) if (v > 0) further.set([3, 2.1, 1.05, v], (45 + i) * 4);
    // The frames of the windows with a room behind them are made of `pieces` instead.
    const frameRuns = [[0, house.walls]];
    house.sashesOf.forEach(([from, n], id) => {
      if (live.includes(id) && list.some((r) => r.cell === id && opens(r.id))) return;
      const end = frameRuns.at(-1);
      if (end[0] + end[1] === from) end[1] += n;
      else frameRuns.push([from, n]);
    });
    const outdoors = s.eye[2] < -1;
    const faint = ids.map((id) => (id && SETS[id].dark ? 0.16 : id ? 1 : 0.1));
    let through = view;
    let eye = s.eye;
    const common = (inside = false) => {
      matrix("uView", through);
      within({});
      set("uWind", s.wind, "1f");
      set("uEye", eye, "3fv");
      set4("uFrame", width, height, s.time % 1000, light.exposure * s.exposure);
      set("uFade", s.fade, "1f");
      set("uPaint", 0, "1i");
      set("uSunMap", 1, "1i");
      set("uLampMap", 2, "1i");
      matrix("uSunView", sunView);
      set("uSunDir", light.toSun, "3fv");
      set("uSunCol", inside ? light.sunIn : light.sun, "3fv");
      set("uZenith", light.zenith, "3fv");
      set("uHorizon", light.horizon, "3fv");
      set("uGlow", light.glow, "3fv");
      set("uSkyIn", light.inside, "3fv");
      set("uAt", places.flat(), "3fv");
      set("uPane", panes.flat(), "3fv");
      set("uFill", faint.flatMap((v) => times(light.fill, v)), "3fv");
      set("uLamp", lamps.flatMap(({ at, bulb }) => [...at, bulb]), "4fv");
      set("uLampCol", lamps.flatMap((l) => times(l.light, l.on)), "3fv");
      set("uSideCol", lamps.flatMap((l) => times(l.side, l.on)), "3fv");
      set("uShape", lamps.flatMap((l) => [l.up, l.down, 0, 0]), "4fv");
      const bounces = places.map((at, k) => (panes[k][2] > 0 ? bounceOf(at, light) : { at, light: [0, 0, 0] }));
      set("uBounce", bounces.flatMap(({ at }) => [...at, 1]), "4fv");
      set("uBounceCol", bounces.flatMap((b, k) => times(b.light, panes[k][2])), "3fv");
      set("uMist", s.mist, "1f");
      set("uPost", LIGHTS.flatMap((p, i) => [...p, s.posts[i]]), "4fv");
      set("uPostCol", s.posts.some((v) => v > 0) ? [9, 5.6, 2.7] : [0, 0, 0], "3fv");
      set("uCells", cells, "4fv");
      set("uHand", hands, "4fv");
      set("uTown", [ACROSS, FLOOR, UP * FLOOR], "3fv");
      set("uHaze", s.haze, "1f");
      set("uWet", outdoors ? 1 : 0, "1f");
    };
    const faced = mul(move(0, 0, -ACROSS), turn("y", Math.PI));
    // Turned away from a front, it isn't drawn.
    const nearby = !outdoors || look[2] > -0.35;
    // And indoors, the street isn't unless there's a window to see it through.
    const street = outdoors || Boolean(s.roof) || list.some((r) => panes[r.k][2] > 0 && inSight(view, r.at));

    const indoors = () => {
      use("room");
      common(true);
      for (const r of list) {
        const frame = { ...r, way: wayOf(r.from) };
        within(frame);
        if (shown(s, r)) show(rooms[r.id], move(...r.at), runsOf(rooms[r.id].parts, r.doors));
      }
      for (const k of [0, 1]) {
        const r = list.find((one) => one.k === k);
        if (!r) continue;
        within({ k });
        show(shared.shell, move(...r.at));
        if (k && s.dial.from !== s.dial.to) show(shared.behind, move(...r.at), runsOf(shared.behind.parts, r.from));
      }
      if (!s.here ? s.there : s.way === "B") {
        const at = placeOf((s.here ?? s.there).cell);
        // The dark at the top of the stairs: whatever's in it comes through the door.
        within({ k: 0 });
        if (s.here) { set("uAt", [1000, 0, 0, ...places[1]], "3fv"); set("uFill", [...times(light.fill, 0.34), ...times(light.fill, faint[1])], "3fv"); }
        show(shared.stairhead, move(...at));
        if (s.here) { set("uAt", places.flat(), "3fv"); set("uFill", faint.flatMap((v) => times(light.fill, v)), "3fv"); }
      }
      for (const [name, model, k, low] of moving) { within({ k, low }); show(parts[name].solid, model); }
      if (s.carrying) { within({}); gl.depthRange(0, 0.02); show(parts.pear.solid, inArms(s, look, aspect)); gl.depthRange(0, 1); }
      // Nearer than anything else, so that it's never half in a wall.
      if (mine && !s.roof) { within({}); gl.depthRange(0, 0.02); show(parts.held.solid, mine.model); gl.depthRange(0, 1); }
    };
    const third = mul(move(0, THIRD.y, THIRD.z), turn("y", Math.PI));
    const all = () => {
      if (nearby) indoors();
      if (!street) return;
      use("out");
      common();
      if (nearby) show(front, IDENTITY, frameRuns);
      show(town);
      if (!outdoors || look[2] < 0.35) show(front, faced);
      if (s.tree) {
        show(parts.peartree.solid, move(...TREE.foot));
        show(parts.peartree.solid, mul(mul(faced, move(...TREE.foot)), grow(HALF, HALF, HALF)));
        if (s.tree.tin) show(parts.tin.solid, mul(move(...TREE.tin), turn("z", Math.sin(s.time * 0.9) * 0.05 * s.wind)));
      }
      if (s.third) {
        show(front, third);
        const her = mul(third, move(...ROOF.chairs));
        show(parts.orme.solid, her);
        show(parts.ormearm.solid, mul(mul(her, move(0.17, 0.94, 0.03)), turn("x", s.third.up * 1.25)));
      }
      if (s.roof) {
        for (const over2 of [IDENTITY, faced]) { if (over2 === IDENTITY || !s.roof.company) { show(parts.chairs.solid, mul(over2, move(...ROOF.chairs))); continue; } show(parts.chairs.solid, mul(over2, move(ROOF.chairs[0] + 2.1, ROOF.chairs[1], ROOF.chairs[2] + 0.3))); }
        if (s.roof.company) {
          const her = mul(faced, move(...ROOF.chairs));
          show(parts.orme.solid, her);
          show(parts.ormearm.solid, mul(mul(her, move(0.17, 0.94, 0.03)), turn("x", (s.roof.up ?? 0) * 1.25)));
          show(parts.ormelamp.solid, mul(faced, move(hand[0], hand[1] - 0.41, hand[2] - 0.02)));
        }
        if (mine) { gl.depthRange(0, 0.02); show(parts.held.solid, mine.model); gl.depthRange(0, 1); }
      }
      if (s.across) {
        // Somebody at one of the windows over there.
        const [x, y] = placeOf(s.across.cell);
        const there = mul(faced, move(x, y, -0.3));
        show(parts.somebody.solid, there);
        show(parts.arm.solid, mul(mul(there, move(0.15, 1.3, 0)), turn("z", Math.sin(s.across.wave * Math.PI * 2) * 0.28 - 2.3 * (1 - s.across.up))));
      }
      if (s.figure) {
        const there = mul(move(...s.figure.at), turn("y", s.figure.yaw));
        show(parts.older.solid, there);
        show(parts.olderarm.solid, mul(mul(mul(there, move(-0.15, 1.3, 0)), turn("y", Math.PI)), turn("z", Math.sin(s.figure.wave * Math.PI * 2) * 0.24 - 2.5 * (1 - s.figure.up))));
      }
      use("window");
      common();
      if (nearby) show(windows);
      if (!outdoors || look[2] < 0.35) show(windows, faced);
      if (s.third) { set("uCells", further, "4fv"); show(windows, third); set("uCells", cells, "4fv"); }
    };
    all();
    if (outdoors) {
      through = mul(view, [1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 2 * GROUND, 0, 1]);
      eye = [s.eye[0], 2 * GROUND - s.eye[1], s.eye[2]];
      all();
      through = view;
      eye = s.eye;
    }

    const tan = Math.tan(s.fov / 2);
    use("sky");
    common();
    const right = unit(cross(look, [0, 1, 0]));
    const up = cross(right, look);
    const u = on.at.uLook;
    if (u) gl.uniformMatrix3fv(u, false, [...times(right, tan * aspect), ...times(up, tan), ...look]);
    set("uStars", s.stars * (1 - s.cloud), "1f");
    gl.bindVertexArray(nothing);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    if (street) { use("out"); common(); show(ground); }
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    const dots = height / (2 * tan);
    if (nearby) {
      use("pane");
      common(true);
      for (const [name, model, k, low] of moving) if (parts[name].glass) { within({ k, low }); show(parts[name].glass, model); }
      if (light.sunIn[0] > 0.01 && !outdoors) {
        use("dust");
        common(true);
        gl.bindVertexArray(dust);
        for (const k of [0, 1]) if (panes[k][2] > 0) { set("uSpot", places[k], "3fv"); set4("uDust", s.time, dots, 0.55 * clamp(light.sunIn[0] / 6), 0); gl.drawArrays(gl.POINTS, 0, DOTS); }
      }
      if (s.steam > 0 && s.here?.id === "kitchen") {
        use("puff");
        common();
        set4("uFrom", ...add(places[0], [1.5, 1.14, 3.95]), s.time * 2.4);
        set4("uPuff", 0.62, 0.34, dots, 0.2 * s.steam);
        set("uTone", times(add(light.inside, times(lamps[0].light, 0.35 * lamps[0].on)), 0.42), "3fv");
        gl.bindVertexArray(nothing);
        gl.drawArrays(gl.POINTS, 0, 22);
      }
    }
    if (s.smoke > 0) {
      use("puff");
      common();
      for (const [x, z] of [[-10.2, 1.7], [9.1, -ACROSS - 1.7]]) {
        set4("uFrom", x, 25.6, z, s.time * 0.5);
        set4("uPuff", 9, 3.4, dots, 0.16 * s.smoke);
        set("uTone", times(mix3(light.zenith, light.horizon, 0.45), 0.8), "3fv");
        gl.bindVertexArray(nothing);
        gl.drawArrays(gl.POINTS, 0, 22);
      }
    }
    if (outdoors || s.roof) {
      use("halo");
      common();
      gl.bindVertexArray(nothing);
      const spot = (x, y, z, wide, tone) => { set4("uSpot", x, y, z, wide * dots); set("uTone", tone, "3fv"); gl.drawArrays(gl.POINTS, 0, 1); };
      for (let id = 0; id < 90; id++) {
        const ours = id < 45;
        const room = ours ? list.find((r) => r.cell === id) : null;
        const c = room ? times(WARM, 0.055 * clamp(room.lamp ?? 0)) : s.cells[id] ? times(s.cells[id], 0.07 * s.cells[id][3]) : null;
        if (!c || c[0] <= 0 || (ours ? !nearby : look[2] > 0.35)) continue;
        const [x, floor] = placeOf(id % 45);
        const y = floor + (id % 45 === 2 ? 2.34 : 1.53);
        for (const flip of outdoors ? [1, 0] : [0]) spot(ours ? x : -x, flip ? 2 * GROUND - y : y, ours ? -0.9 : -ACROSS + 0.9, 6.5, times(c, flip ? 0.25 : 1));
      }
      if (s.third) {
        for (const [id, v] of s.third.cells.entries()) if (v > 0) { const [x, floor] = placeOf(id); spot(-x, floor + THIRD.y + (id === 2 ? 2.34 : 1.53), THIRD.z + 0.9, 6.5, times([0.21, 0.147, 0.0735], v)); }
        // And a lamp on its roof, held up.
        if (s.third.up > 0) spot(-0.4, ROOF.y + THIRD.y + 1 + s.third.up * 0.9, THIRD.z - ROOF.chairs[2] + 0.5, 7, times([0.5, 0.33, 0.15], flicker(s, 2) * s.third.up));
      }
      if (theirs) spot(...theirs, 3.2, times([0.42, 0.27, 0.12], flicker(s, 2)));
      // From up on the roof, what your own windows throw on the square.
      if (s.roof) for (let id = 0; id < 45; id++) if (s.cells[id]) { const [x] = placeOf(id); spot(x, GROUND + 0.3, -18 - Math.floor(id / 5) * 4.4, 9, [0.2, 0.13, 0.055]); }
      LIGHTS.forEach((p, i) => { if (s.posts[i] > 0) spot(...p, 4, [0.3 * s.posts[i], 0.19 * s.posts[i], 0.09 * s.posts[i]]); });
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
    return view;
  }

  return { gl, canvas, draw, need, has: (id) => Boolean(rooms[id]), lost: () => gl.isContextLost(), close: () => gl.getExtension("WEBGL_lose_context")?.loseContext() };
}

// A moment with nothing happening in it, to change from.
//   here    { id, cell, doors, lamp, wrong, stopped }: the room you're in. `doors` is any of L,
//           R and B, and `stopped` the time its clocks say if they aren't going. In the cellar,
//           `lever` and `down` are how far its lever and its switch have been pulled, if they're there.
//   there   { cell, from, rooms: [{ id, doors, wrong }], lamp }: what's through the door you're at.
//           `from` is which of its own walls that door is in.
//   across  { cell, up, wave }: somebody at a window of the other house, and their arm.
//   figure  { at, yaw, up, wave }: somebody standing in the square, and their arm.
//   hand    how bright the lamp you're carrying is, from 0, and `sway` how far it's swung out
//   roof    { company, up }: you're up on it, and whether there's somebody on the one across the
//           square, with their lamp held up so far. In a ladder room, `open` is its hatch.
//   carrying  whether there's something in a pot in your arms
//   tree    { tin }: what's been planted has grown, and whether there's still a tin in it
//   third   { cells, up }: the front behind the one across the square. How lit each of its
//           windows is, from 0, in the other house's order, and how far its lamp's held up.
//   way     which of `here`'s doors you're at, if any. With no `here`, you're at the top of the
//           back stairs, outside `there`.
export const still = () => ({
  eye: [0, 1.6, 4], yaw: 2.6, pitch: -0.05, fov: 1.3, look: null, hour: 16.7, cloud: 0, time: 0, exposure: 1, fade: 1, mist: 0.011, haze: 0.0022, stars: 0, smoke: 0, wind: 1,
  here: null, there: null, way: "", dial: { from: 0, to: 0, go: 1 }, dialed: false, pointer: 0, door: 0, blind: 0, window: 0, posts: [0, 0, 0, 0, 0, 0], cells: [], globe: 0, record: 0, steam: 0, wound: 0, across: null, figure: null, hand: 0, sway: 0, roof: null, carrying: false, tree: null, third: null,
});
