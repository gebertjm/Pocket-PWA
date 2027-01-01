// Draws the house. `open` gets everything ready, and then `draw` shows one moment of it:
// where you look from, how late it is, what the dial says and what's lit. It knows nothing
// about the game, so a picture of any moment can be made by itself (scripts/opposite/look.mjs).
import { IDENTITY, add, clamp, cross, dot, ease, heading, lerp, lookAt, mix3, move, mul, ortho, perspective, times, turn, unit } from "./math.js";
import { STRIDE } from "./build.js";
import { PAINT, PAINTS, SIDE, painted } from "./paint.js";
import { DIAL, DOOR, LANDING_LAMP, MIDS, PANE, SETS, lateAt, makeParts, makeRooms } from "./rooms.js";
import { ACROSS, COLS, FLOOR, GROUND, LIGHTS, LIVE, UP, makeFront, makeTown } from "./house.js";
import * as GL from "./shaders.js";

const SUN_MAP = 2048;
const LAMP_MAP = 512; // one side of the cube a lamp sees
const DOTS = 260; // of dust
// What can be touched in each room, and where its middle is.
export const THINGS = { globe: [-1.28, 0.9, 3.62], kettle: [1.66, 0.957, 3.35], record: [1.42, 0.885, 4.42] };

// Which room the dial has brought, and how far up something in room `k` is, at [x, z]. It's
// what the shader does with the rest of the furniture, so that they move together.
const third = (n) => ((Math.round(n) % 3) + 3) % 3;
export const standing = ({ from, to, go }) => third(go < 0.5 ? from : to);
export function risen({ from, to, go }, k, [x, z]) {
  if (from === to) return third(to) === k ? 1 : 0;
  const late = lateAt([x, z]);
  if (third(to) === k) return ease((go - 0.42 - late * 0.3) / 0.28);
  return third(from) === k ? 1 - ease((go - late * 0.16) / 0.26) : 0;
}

// ---------- The light at any time ----------
// 0 is half past four, 0.42 a quarter past six, 0.7 sunset and 1 a little after half past eight.
const HOURS = [
  { at: 0, zenith: [0.2, 0.36, 0.72], horizon: [0.95, 0.88, 0.76], glow: [0.55, 0.4, 0.2], sun: [8.6, 7.1, 4.9], inside: [2.5, 2.55, 2.6], fill: [0.42, 0.4, 0.37], exposure: 0.62 },
  { at: 0.42, zenith: [0.2, 0.3, 0.56], horizon: [1.05, 0.74, 0.46], glow: [1.5, 0.72, 0.24], sun: [10.5, 6.1, 2.7], inside: [2.3, 2.0, 1.75], fill: [0.42, 0.36, 0.31], exposure: 0.66 },
  { at: 0.7, zenith: [0.11, 0.14, 0.34], horizon: [0.78, 0.36, 0.24], glow: [1.5, 0.45, 0.12], sun: [0, 0, 0], inside: [0.7, 0.52, 0.6], fill: [0.12, 0.1, 0.11], exposure: 0.95 },
  { at: 1, zenith: [0.008, 0.017, 0.066], horizon: [0.045, 0.055, 0.13], glow: [0.5, 0.19, 0.06], sun: [0, 0, 0], inside: [0.05, 0.065, 0.14], fill: [0.02, 0.019, 0.026], exposure: 1.15 },
];
export function lightAt(day) {
  const t = clamp(day);
  const i = Math.max(1, HOURS.findIndex((h) => h.at >= t));
  const [a, b] = [HOURS[i - 1], HOURS[i]];
  const s = (t - a.at) / (b.at - a.at);
  const out = { exposure: lerp(a.exposure, b.exposure, s) };
  for (const key of ["zenith", "horizon", "glow", "sun", "inside", "fill"]) out[key] = mix3(a[key], b[key], s);
  const up = lerp(0.56, -0.05, clamp(t / 0.72)) ;
  const round = lerp(0.72, 0.3, clamp(t / 0.6));
  out.toSun = unit([-Math.sin(round) * Math.cos(up), Math.sin(Math.max(up, -0.05)), -Math.cos(round) * Math.cos(up)]);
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

// `told` hears how far along it is, from 0 to 1.
export async function open(canvas, told = () => {}) {
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: false, stencil: false, powerPreference: "high-performance" });
  if (!gl) return null;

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
  const meshOf = ({ data, index, count, casts = count }) => {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    [[3, gl.FLOAT, false, 0], [3, gl.BYTE, true, 12], [2, gl.FLOAT, false, 16], [4, gl.UNSIGNED_BYTE, true, 24], [4, gl.UNSIGNED_BYTE, false, 28], [4, gl.UNSIGNED_BYTE, false, 32], [3, gl.FLOAT, false, 36]].forEach(([n, type, norm, at], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, type, norm, STRIDE, at); });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, count, casts };
  };
  told(0.52);
  await breathe();
  const made = makeRooms();
  const rooms = meshOf(made.rooms);
  const hull = meshOf(made.hull);
  told(0.72);
  await breathe();
  const parts = Object.fromEntries(Object.entries(makeParts()).map(([name, { solid, glass }]) => [name, { solid: meshOf(solid), glass: glass && meshOf(glass) }]));
  const house = makeFront();
  const front = meshOf(house.front);
  const windows = meshOf(house.glass);
  const spare = meshOf(house.spare);
  told(0.86);
  await breathe();
  const outside = makeTown();
  const town = meshOf(outside.town);
  const ground = meshOf(outside.ground);
  told(0.96);
  await breathe();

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
  const show = (mesh, model = IDENTITY, count = mesh.count) => { matrix("uModel", model); gl.bindVertexArray(mesh.vao); gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0); };

  // ---------- What moves, and where it is ----------
  const mid = MIDS[0];
  function pieces(s) {
    const list = [];
    for (const [m, open2] of [[MIDS[0], 0], [MIDS[1], s.window]]) {
      list.push(["leafA", mul(move(m - PANE.half, PANE.low, -0.12), turn("y", -open2))]);
      list.push(["leafB", mul(move(m + PANE.half, PANE.low, -0.12), turn("y", open2))]);
    }
    list.push(["door", mul(move(DOOR.x - 0.1, 0.008, DOOR.far - 0.005), turn("y", -s.door))]);
    // The dial is on the door's face, which looks along -x.
    const wide = DOOR.far - DOOR.near - 0.01;
    list.push(["pointer", mul(mul(list.at(-1)[1], mul(move(-0.026, DIAL.y, -wide / 2), turn("y", -Math.PI / 2))), turn("z", -(s.pointer - 1) * 1.05))]);
    // The tall clock faces +x. It's in the same hour as the sky.
    const hour = 16.5 + s.day * 4.1;
    const clock = mul(move(mid - 1.98, 0, 3.15), turn("y", Math.PI / 2));
    list.push(["hour", mul(mul(clock, move(0, 1.88, 0.276)), turn("z", -(hour / 12) * Math.PI * 2))]);
    list.push(["minute", mul(mul(clock, move(0, 1.88, 0.28)), turn("z", -hour * Math.PI * 2))]);
    list.push(["pendulum", mul(mul(clock, move(0, 1.52, 0.14)), turn("z", Math.sin(s.time * Math.PI) * 0.07))]);
    // And what stands on the furniture, which goes up and down with it.
    const tilt = { globe: mul(turn("z", 0.4), turn("y", s.globe)), kettle: turn("y", 0.9), record: turn("y", -s.record) };
    for (const [k, name] of ["globe", "kettle", "record"].entries()) {
      const [x, y, z] = THINGS[name];
      const up = risen(s.dial, k, [x, z]);
      if (up > 0) list.push([name, mul(move(x, y - (1 - up) * 2.9, z), tilt[name])]);
    }
    return list;
  }

  const lampsOf = (s) => [LANDING_LAMP, SETS[standing(s.dial)].lamp];
  const FACES = [[[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]];
  const wideLook = perspective(Math.PI / 2, 1, 0.06, 9);
  const faceView = (at, [ahead, right, up]) => mul(wideLook, [right[0], up[0], -ahead[0], 0, right[1], up[1], -ahead[1], 0, right[2], up[2], -ahead[2], 0, -dot(right, at), -dot(up, at), dot(ahead, at), 1]);
  function sunViewOf(toSun) {
    const at = [-2.15, 1.55, 2.35];
    const view = lookAt(add(at, times(toSun, 12)), at);
    const [right, up] = [[view[0], view[4], view[8]], [view[1], view[5], view[9]]];
    const reach = (v) => Math.abs(v[0]) * 4.3 + Math.abs(v[1]) * 1.75 + Math.abs(v[2]) * 2.75;
    return mul(ortho(reach(right) * 2, reach(up) * 2, 4, 20), view);
  }

  const last = ["", ""]; // what each lamp's shadows were drawn for
  let lastSun = "";
  let age = 0; // pictures since the sun's were
  function shadows(s, light, moving, dial) {
    const pose = JSON.stringify([dial.slice(0, 3), s.door]);
    const sunView = sunViewOf(light.toSun);
    const cast = (view) => {
      matrix("uView", view);
      show(hull);
      show(rooms, IDENTITY, rooms.casts);
      for (const [name, model] of moving) show(parts[name].solid, model);
    };
    const begin = () => { use("shadow"); set4("uDial", ...dial); set("uWind", s.wind, "1f"); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); };
    const sunny = pose + light.toSun.join();
    // The curtains stir all the time, but too little to draw it afresh for every picture.
    age += 1;
    if (light.sun[0] > 0.01 && (sunny !== lastSun || age >= 4)) {
      lastSun = sunny;
      age = 0;
      begin();
      gl.bindFramebuffer(gl.FRAMEBUFFER, frames[0]);
      gl.viewport(0, 0, SUN_MAP, SUN_MAP);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      cast(sunView);
    }
    lampsOf(s).forEach(({ at }, i) => {
      if (s.lamps[i] <= 0) return;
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
  function bounceOf(m, light) {
    if (light.sun[0] < 0.01) return { at: [m, 0.3, 2], light: [0, 0, 0] };
    const d = times(light.toSun, -1);
    const from = [m, 1.5, 0];
    const t = Math.min(d[1] < 0 ? from[1] / -d[1] : 9, 4.9 / d[2], d[0] > 0 ? 1.95 / d[0] : 9);
    const at = add(from, times(d, t * 0.96));
    return { at: [at[0], Math.max(0.15, at[1]), at[2]], light: times(mix3(light.sun, [light.sun[0], light.sun[1] * 0.8, light.sun[2] * 0.6], 1), 0.052) };
  }

  // Whether any of a window, sill and all, could be on the screen. It can't when all its corners are off the
  // same side.
  function inSight(view, m) {
    const corners = [-1, 1].flatMap((i) => [PANE.low - 0.35, PANE.high + 0.35].flatMap((y) => [0.15, -0.3].map((z) => [m + i * (PANE.half + 0.35), y, z])));
    const on = corners.map(([x, y, z]) => [0, 1, 3].map((k) => view[k] * x + view[k + 4] * y + view[k + 8] * z + view[k + 12]));
    return ![([x, , w]) => x < -w, ([x, , w]) => x > w, ([, y, w]) => y < -w, ([, y, w]) => y > w].some((off) => on.every(off));
  }

  // ---------- One picture ----------
  // Returns what turns a place in the house into one on the screen.
  function draw(s) {
    const { width, height } = canvas;
    const light = lightAt(s.day);
    const moving = pieces(s);
    const dial = [s.dial.from, s.dial.to, s.dial.go, s.time];
    const sunView = shadows(s, light, moving, dial);

    const aspect = width / height;
    const look = s.look ?? heading(s.yaw, s.pitch);
    const view = mul(perspective(s.fov, aspect, 0.05, 420), lookAt(s.eye, add(s.eye, look)));
    gl.viewport(0, 0, width, height);
    gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, paint);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, sunMap);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, lampMap);

    const lamps = lampsOf(s);
    const cells = new Float32Array(90 * 4);
    for (const [i, c] of s.cells.entries()) if (c) cells.set(c, i * 4);
    for (const id of LIVE) cells[id * 4 + 3] = -1;
    let through = view;
    let eye = s.eye;
    const common = () => {
      matrix("uView", through);
      set4("uDial", ...dial);
      set("uWind", s.wind, "1f");
      set("uEye", eye, "3fv");
      set4("uFrame", width, height, s.time % 1000, light.exposure * s.exposure);
      set("uFade", s.fade, "1f");
      set("uPaint", 0, "1i");
      set("uSunMap", 1, "1i");
      set("uLampMap", 2, "1i");
      matrix("uSunView", sunView);
      set("uSunDir", light.toSun, "3fv");
      set("uSunCol", light.sun, "3fv");
      set("uZenith", light.zenith, "3fv");
      set("uHorizon", light.horizon, "3fv");
      set("uGlow", light.glow, "3fv");
      set("uSkyIn", light.inside, "3fv");
      set("uMid", MIDS, "2fv");
      set("uFill", [...light.fill, ...light.fill], "3fv");
      set("uLamp", lamps.flatMap(({ at, bulb }) => [...at, bulb]), "4fv");
      set("uLampCol", lamps.flatMap((l, i) => times(l.light, s.lamps[i])), "3fv");
      set("uSideCol", lamps.flatMap((l, i) => times(l.side, s.lamps[i])), "3fv");
      set("uShape", lamps.flatMap((l) => [l.up, l.down, 0, 0]), "4fv");
      const bounces = MIDS.map((m) => bounceOf(m, light));
      set("uBounce", bounces.flatMap(({ at }) => [...at, 1]), "4fv");
      set("uBounceCol", bounces.flatMap((b) => b.light), "3fv");
      set("uMist", s.mist, "1f");
      set("uPost", LIGHTS.flatMap((p, i) => [...p, s.posts[i]]), "4fv");
      set("uPostCol", s.posts.some((v) => v > 0) ? [9, 5.6, 2.7] : [0, 0, 0], "3fv");
      set("uCells", cells, "4fv");
      set("uTown", [ACROSS, FLOOR, UP * FLOOR], "3fv");
      set("uHaze", s.haze, "1f");
      set("uWet", outdoors ? 1 : 0, "1f");
    };
    const faced = mul(move(0, 0, -ACROSS), turn("y", Math.PI));
    const outdoors = s.eye[2] < -1;
    // Turned away from a front, it isn't drawn.
    const nearby = !outdoors || look[2] > -0.35;
    // And indoors, the street isn't unless there's a window to see it through.
    const street = outdoors || MIDS.some((m) => inSight(view, m));

    const all = () => {
      if (nearby) { use("room"); common(); show(rooms); for (const [name, model] of moving) show(parts[name].solid, model); }
      if (!street) return;
      use("out");
      common();
      if (nearby) show(front);
      show(town);
      if (!outdoors || look[2] < 0.35) { show(front, faced); show(spare, faced); }
      use("window");
      common();
      if (nearby) show(windows);
      if (!outdoors || look[2] < 0.35) show(windows, faced);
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
    set("uStars", s.stars, "1f");
    gl.bindVertexArray(nothing);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    if (street) { use("out"); common(); show(ground); }
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    if (nearby) {
      use("pane");
      common();
      for (const [name, model] of moving) if (parts[name].glass) show(parts[name].glass, model);
      const dots = height / (2 * tan);
      if (light.sun[0] > 0.01 && s.eye[2] > -1) {
        use("dust");
        common();
        gl.bindVertexArray(dust);
        for (const m of MIDS) { set4("uDust", s.time, dots, 0.55 * clamp(light.sun[0] / 6), m); gl.drawArrays(gl.POINTS, 0, DOTS); }
      }
      if (s.set === 1 && s.steam > 0) {
        use("puff");
        common();
        set4("uFrom", 1.5, 1.14, 3.22, s.time * 2.4);
        set4("uPuff", 0.62, 0.34, dots, 0.2 * s.steam);
        set("uTone", times(add(light.inside, times(lamps[1].light, 0.35 * s.lamps[1])), 0.42), "3fv");
        gl.bindVertexArray(nothing);
        gl.drawArrays(gl.POINTS, 0, 22);
      }
    }
    if (s.smoke > 0) {
      use("puff");
      common();
      for (const [x, z, sign] of [[-10.2, 1.7, 1], [9.1, -ACROSS - 1.7, -1]]) {
        set4("uFrom", x, 25.6, z, s.time * 0.5);
        set4("uPuff", 9 * sign * sign, 3.4, height / (2 * tan), 0.16 * s.smoke);
        set("uTone", times(mix3(light.zenith, light.horizon, 0.45), 0.8), "3fv");
        gl.bindVertexArray(nothing);
        gl.drawArrays(gl.POINTS, 0, 22);
      }
    }
    if (outdoors) {
      use("halo");
      common();
      gl.bindVertexArray(nothing);
      const dots = height / (2 * tan);
      const spot = (x, y, z, wide, tone) => { set4("uSpot", x, y, z, wide * dots); set("uTone", tone, "3fv"); gl.drawArrays(gl.POINTS, 0, 1); };
      for (let id = 0; id < 90; id++) {
        const ours = id < 45;
        const live = ours && LIVE.includes(id);
        const c = live ? [1, 0.72, 0.4].map((v) => v * 0.16 * clamp(s.lamps[LIVE.indexOf(id)])) : s.cells[id] ? times(s.cells[id], 0.07 * s.cells[id][3]) : null;
        if (!c || c[0] <= 0 || (ours ? !nearby : look[2] > 0.35)) continue;
        const [x, y] = [((id % 45) % COLS - 2) * 4.3, (Math.floor((id % 45) / COLS) - UP) * FLOOR + 1.53];
        for (const flip of [1, 0]) spot(ours ? x : -x, flip ? 2 * GROUND - y : y, ours ? -0.9 : -ACROSS + 0.9, 6.5, times(c, flip ? 0.25 : 1));
      }
      LIGHTS.forEach((p, i) => { if (s.posts[i] > 0) spot(...p, 4, [0.3 * s.posts[i], 0.19 * s.posts[i], 0.09 * s.posts[i]]); });
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
    return view;
  }

  return { gl, canvas, draw, lost: () => gl.isContextLost(), close: () => gl.getExtension("WEBGL_lose_context")?.loseContext() };
}

// A moment with nothing happening in it, to change from.
export const still = () => ({
  eye: [MIDS[0] - 1, 1.6, 4], yaw: 2.6, pitch: -0.05, fov: 1.3, look: null, day: 0.05, time: 0, exposure: 1, fade: 1, mist: 0.011, haze: 0.0022, stars: 0, smoke: 0, wind: 1,
  dial: { from: 0, to: 0, go: 1 }, pointer: 0, door: 0, window: 0, lamps: [0, 0], posts: [0, 0, 0, 0, 0, 0], cells: [], globe: 0, record: 0, steam: 0,
});
