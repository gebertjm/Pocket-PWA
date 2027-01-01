// The walk through the house: the landing, the door and its dial, the room behind it, and then
// evening. stage.js draws whatever `s` says; this decides what that is, from what's tapped and
// how much time has passed.
import { el } from "../quiet/dom.js";
import { setSound, soundOn, wake } from "../quiet/ring.js";
import { add, clamp, cross, ease, heading, lerp, mix3, nearTurn, project, step as part, times, unit, yawTo, pitchTo } from "./math.js";
import { LIGHTS } from "./house.js";
import { DIAL, DOOR, MIDS, SETS } from "./rooms.js";
import { THINGS, open, still } from "./stage.js";
import { gate, pacer } from "./pace.js";
import { aside, clockText, shortWay } from "./reckon.js";
import * as sound from "./sound.js";

const [LANDING, ROOM] = MIDS;
const MIDDLE = (DOOR.near + DOOR.far) / 2;
const QUARTER = Math.PI / 2;
const TAP = { far: 9, long: 450 }; // further or longer than this is a drag
// Where you can walk to by tapping the floor: clear of whatever's standing there.
const CLEAR = { landing: [[-5, 1.9], [-2.8, 3.5]], 0: [[-1.4, 0.6], [1.3, 2.3]], 1: [[-1.4, 0.6], [1.1, 1.5]], 2: [[-1.4, 0.6], [1.3, 0.95]] };
// What the dial brings, and the one thing in each to touch. `lamp` is how far the lamp itself is
// from the middle of its light.
const ROOMS = [
  { name: "A study", thing: "globe", label: "The globe", lamp: -0.2 },
  { name: "A kitchen", thing: "kettle", label: "The kettle", lamp: 0 },
  { name: "A music room", thing: "record", label: "The gramophone", lamp: 0 },
];
const NUMERALS = ["I", "II", "III"];
const ANSWER = [63, 62, 61]; // three windows over there, from the left as you see them
const WARM = [3, 2.1, 1.05];
const START = { eye: [LANDING - 0.85, 1.6, 3.75], yaw: 2.75, pitch: -0.08 };

export async function play(root, { leave }) {
  const ends = new AbortController();
  const on = (target, type, act) => target.addEventListener(type, act, { signal: ends.signal });
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  // ---------- The page over the picture ----------
  const canvas = el("canvas", { class: "on-view", tabindex: "0", role: "img", "aria-label": "The house" });
  const spots = el("div", { class: "on-spots" });
  const time = el("p", { class: "on-time" });
  const says = el("p", { class: "on-says", role: "status" });
  const panel = el("div", { class: "on-panel" });
  const bar = el("i");
  const cover = el("div", { class: "on-cover" }, [el("h2", { text: "Opposite Number", tabindex: "-1" }), el("p", { text: "Opening the house…", role: "status" }), el("div", { class: "on-bar", "aria-hidden": "true" }, bar)]);
  const quiet = el("button", { type: "button", class: "on-plain", "aria-pressed": "false" });
  const showSound = () => { quiet.textContent = soundOn() ? "Sound on" : "Sound off"; quiet.setAttribute("aria-pressed", String(soundOn())); };
  quiet.addEventListener("click", () => { setSound(!soundOn()); wake(); showSound(); sound.check(); sound.begin(); });
  showSound();
  const top = el("div", { class: "on-top" }, [el("button", { type: "button", class: "on-plain", text: "Leave", onclick: leave }), time, quiet]);
  root.replaceChildren(canvas, spots, says, panel, cover, top);
  cover.querySelector("h2").focus({ preventScroll: true });

  let stage = null;
  let s = still();
  let step = ""; // landing, door, room, window, dusk, out, end
  let room = 0;
  let raf = 0;
  let stopped = false;
  const stop = () => { stopped = true; cancelAnimationFrame(raf); ends.abort(); sound.end(); stage?.close(); root.replaceChildren(); };

  function trouble(text, again) {
    cancelAnimationFrame(raf);
    sound.end();
    cover.replaceChildren(el("h2", { text: "Opposite Number" }), el("p", { text, role: "alert" }), ...(again ? [el("button", { type: "button", class: "on-button", text: "Try again", onclick: again })] : []));
    cover.hidden = false;
  }
  const afresh = () => { stop(); play(root, { leave }).then((next) => { later.stop = () => next.stop(); }); };
  const later = { stop: () => stop() }; // what's handed back, which follows a fresh start
  try {
    stage = await open(canvas, (far) => bar.style.setProperty("--far", String(far)));
  } catch (error) {
    console.error(error);
    if (!stopped) trouble("This phone couldn’t draw the house.", afresh);
    return later;
  }
  if (stopped || !root.contains(canvas)) { stage?.close(); return later; }
  if (!stage) { trouble("This browser can’t draw in 3D, which the house needs (WebGL 2)."); return later; }
  on(canvas, "webglcontextlost", (e) => { e.preventDefault(); if (!stopped) trouble("The phone needed its memory back, so the picture went. You can start again.", afresh); });

  // ---------- Time ----------
  // Everything that takes a while is here, and is moved on by how long each picture took.
  const going = new Set();
  const over = (secs, act, shape = ease) => new Promise((done) => { going.add({ at: 0, secs, act, shape, done }); });
  const wait = (secs) => over(secs, () => {});
  let clock = 0;
  function pass(dt) {
    clock += dt;
    s.time = clock;
    if (Math.floor(clock) !== Math.floor(clock - dt) && ["landing", "door"].includes(step)) sound.once("tick", Math.floor(clock) % 2 === 1);
    for (const g of [...going]) {
      g.at += dt;
      g.act(g.shape(clamp(g.at / g.secs)));
      if (g.at >= g.secs) { going.delete(g); g.done(); }
    }
    s.globe += spinning.globe * dt;
    spinning.globe *= Math.exp(-dt * 0.45);
    s.record += spinning.record * dt;
    // A look keeps going for a moment after you let go. However long the picture took, it's
    // what a smooth one would have come to.
    if (!held && !busy && !calm.matches) { const far = (1 - Math.exp(-dt * 6)) / 6; turnBy(glide[0] * far, glide[1] * far); glide = glide.map((v) => v * Math.exp(-dt * 6)); }
  }

  // ---------- Looking about ----------
  let busy = true; // while something's being shown, and you can't steer
  let held = null;
  let glide = [0, 0];
  const spinning = { globe: 0, record: 0 };
  const tall = () => canvas.clientHeight || 1;
  function turnBy(yaw, pitch) {
    const home = step === "door" ? [QUARTER, 0.5] : step === "window" ? [Math.PI, 0.85] : null;
    s.yaw += yaw;
    if (home) s.yaw = clamp(nearTurn(home[0], s.yaw), home[0] - home[1], home[0] + home[1]);
    s.pitch = clamp(s.pitch + pitch, -1.1, 1.1);
  }
  on(canvas, "pointerdown", (e) => {
    wake();
    sound.begin();
    if (held || busy) return;
    held = { id: e.pointerId, x: e.clientX, y: e.clientY, from: [e.clientX, e.clientY], at: e.timeStamp, last: e.timeStamp, far: 0 };
    glide = [0, 0];
    canvas.setPointerCapture(e.pointerId);
  });
  on(canvas, "pointermove", (e) => {
    if (held?.id !== e.pointerId || busy) return;
    const k = s.fov / tall();
    const [dx, dy] = [(e.clientX - held.x) * k, (e.clientY - held.y) * k];
    const dt = Math.max(0.004, (e.timeStamp - held.last) / 1000);
    glide = [lerp(glide[0], dx / dt, 0.4), lerp(glide[1], dy / dt, 0.4)].map((v) => clamp(v, -5, 5));
    Object.assign(held, { x: e.clientX, y: e.clientY, last: e.timeStamp, far: Math.max(held.far, Math.hypot(e.clientX - held.from[0], e.clientY - held.from[1])) });
    turnBy(dx, dy);
  });
  const letGo = (e) => {
    if (held?.id !== e.pointerId) return;
    const { far, at, last } = held;
    held = null;
    if (e.timeStamp - last > 90) glide = [0, 0];
    if (e.type === "pointerup" && far < TAP.far && e.timeStamp - at < TAP.long) { glide = [0, 0]; tapped(e.clientX, e.clientY); }
  };
  on(canvas, "pointerup", letGo);
  on(canvas, "pointercancel", letGo);
  on(canvas, "keydown", (e) => {
    const way = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (!way || busy) return;
    e.preventDefault();
    turnBy(way[0] * 0.14, way[1] * 0.1);
  });

  // ---------- Getting about ----------
  // A cut through black, for anybody who'd rather things didn't move.
  async function cut(change) {
    await over(0.22, (t) => { s.fade = 1 - t; });
    change();
    await over(0.3, (t) => { s.fade = t; });
  }
  // Along some places, turning to look as it says. Corners are rounded off.
  async function walk(way, { yaw = s.yaw, pitch = s.pitch, secs = 0, quietly = false, during = () => {} } = {}) {
    const path = [s.eye, ...way];
    const to = nearTurn(s.yaw, yaw);
    const from = { yaw: s.yaw, pitch: s.pitch };
    if (calm.matches) return cut(() => { s.eye = path.at(-1); s.yaw = to; s.pitch = pitch; during(1); });
    const legs = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1], p[2] - path[i][2]));
    const length = legs.reduce((a, b) => a + b, 0);
    const at = (d) => { let left = clamp(d, 0, length); for (const [i, leg] of legs.entries()) { if (left <= leg || i === legs.length - 1) return mix3(path[i], path[i + 1], leg ? clamp(left / leg) : 1); left -= leg; } return path.at(-1); };
    const took = secs || Math.max(0.7, length / 1.35, Math.abs(to - from.yaw) / 1.5);
    let feet = 0;
    return over(took, (t) => {
      const d = t * length;
      const round = Math.min(0.35, d, length - d);
      const spot = times(add(add(at(d - round), at(d)), at(d + round)), 1 / 3);
      const stride = Math.floor(d / 0.68);
      if (stride > feet && !quietly) { feet = stride; sound.once("step", stride % 2 === 0); }
      s.eye = add(spot, [0, quietly ? 0 : Math.abs(Math.sin((d / 0.68) * Math.PI)) * 0.018 * Math.min(1, round * 4), 0]);
      s.yaw = lerp(from.yaw, to, t);
      s.pitch = lerp(from.pitch, pitch, t);
      during(t);
    });
  }
  const face = (at) => ({ yaw: yawTo(s.eye, at), pitch: clamp(pitchTo(s.eye, at), -0.6, 0.4) });
  async function busily(act) {
    if (busy) return;
    busy = true;
    glide = [0, 0];
    held = null;
    spots.replaceChildren();
    try { await act(); } finally { busy = false; }
  }

  // Which way a place on the screen is, and where that meets the floor.
  function rayAt(x, y) {
    const box = canvas.getBoundingClientRect();
    const tan = Math.tan(s.fov / 2);
    const look = heading(s.yaw, s.pitch);
    const right = unit(cross(look, [0, 1, 0]));
    const up = cross(right, look);
    return unit(add(look, add(times(right, ((x - box.left) / box.width * 2 - 1) * tan * (box.width / box.height)), times(up, (1 - (y - box.top) / box.height * 2) * tan))));
  }
  function tapped(x, y) {
    if (busy) return;
    const ray = rayAt(x, y);
    if (step === "door") {
      // The dial itself can be tapped, by its numerals.
      const far = (DOOR.x - 0.13 - s.eye[0]) / ray[0];
      const hit = add(s.eye, times(ray, far));
      const [side, high] = [hit[2] - MIDDLE, hit[1] - DIAL.y];
      if (far > 0 && Math.hypot(side, high) < DIAL.r * 1.15) turnTo(Math.abs(side) < DIAL.r * 0.42 ? 1 : side < 0 ? 0 : 2);
      return;
    }
    if (step !== "landing" && step !== "room" || ray[1] > -0.12) return;
    const hit = add(s.eye, times(ray, -s.eye[1] / ray[1]));
    const [[x0, z0], [x1, z1]] = CLEAR[step === "landing" ? step : room];
    const to = [clamp(hit[0], x0, x1), 1.6, clamp(hit[2], z0, z1)];
    if (Math.hypot(to[0] - s.eye[0], to[2] - s.eye[2]) > 0.25) busily(() => walk([to])).then(offer);
  }

  // ---------- What can be touched ----------
  let places = [];
  function put(list) {
    places = list.map((p) => {
      const button = el("button", { type: "button", class: `on-spot${p.lead ? " is-lead" : ""}`, "data-spot": p.id, hidden: true }, [el("i", { "aria-hidden": "true" }), el("span", {}, [p.label, p.more ? el("small", { text: p.more }) : null])]);
      // One that's out of sight says which way it is, and a tap turns you to it.
      button.addEventListener("click", () => { wake(); sound.begin(); if (button.dataset.away) busily(() => walk([s.eye], { ...face(p.at), quietly: true })).then(offer); else p.act(); });
      return { ...p, button };
    });
    spots.replaceChildren(...places.map((p) => p.button));
  }
  function place(view) {
    const [wide, high] = [canvas.clientWidth, canvas.clientHeight];
    const now = busy ? [] : places.map((p) => ({ ...p, on: project(view, p.at) })).map((p) => ({ ...p, seen: Boolean(p.on) && p.on[0] > 0.04 && p.on[0] < 0.96 && p.on[1] > 0.1 && p.on[1] < 0.9 }));
    const taken = now.filter((p) => p.seen).map((p) => p.on[1] * high);
    for (const { at, on, seen, lead, button } of now) {
      button.hidden = !seen && !lead;
      if (button.hidden) continue;
      let [x, y] = [0, 0];
      if (seen) {
        [x, y] = [on[0] * wide, on[1] * high];
        delete button.dataset.away;
      } else {
        const left = nearTurn(0, yawTo(s.eye, at) - s.yaw) > 0;
        x = left ? 34 : wide - 34;
        // Wherever there's room for it beside what's already there.
        y = high * ([0.55, 0.68, 0.42, 0.3].find((v) => taken.every((t) => Math.abs(t - v * high) > 58)) ?? 0.55);
        button.dataset.away = left ? "left" : "right";
      }
      button.style.setProperty("--x", `${x.toFixed(1)}px`);
      button.style.setProperty("--y", `${y.toFixed(1)}px`);
      button.dataset.side = x > wide * 0.6 ? "left" : "right";
    }
  }
  function offer() {
    if (busy) return;
    if (step === "landing") {
      put([
        { id: "door", at: [DOOR.x - 0.1, 1.35, MIDDLE], label: "The door", lead: true, act: toDoor },
        { id: "window", at: [LANDING, 1.5, 0], label: "The window", act: () => toWindow(LANDING) },
      ]);
    } else if (step === "room") {
      const { thing, label, lamp } = ROOMS[room];
      put([
        { id: "lamp", at: add(SETS[room].lamp.at, [0, lamp, 0]), label: "Light the lamp", more: "and let evening come", lead: true, act: evening },
        { id: thing, at: THINGS[thing], label, act: () => touch(thing) },
        { id: "window", at: [ROOM, 1.5, 0], label: "The window", act: () => toWindow(ROOM) },
        { id: "door", at: [DOOR.x + 0.1, 1.25, MIDDLE], label: "Back to the landing", act: goBack },
      ]);
    } else put([]);
  }
  const say = (text) => { says.textContent = text; };
  const button = (text, act, kind = "") => el("button", { type: "button", class: `on-button ${kind}`, text, onclick: () => { wake(); sound.begin(); act(); } });
  const LABELS = {
    landing: "The landing. A tall window, a clock, and a green door with glass in it. Arrow keys look around.",
    door: "The green door. There’s a room behind its glass, and a brass dial under it.",
    window: "The square, and a house across it exactly like this one.",
    dusk: "Evening comes to the room.",
    out: "The house from outside, with two windows lit.",
    end: "The house across the square, with three windows lit.",
  };
  function enter(next) {
    step = next;
    root.dataset.step = next;
    canvas.setAttribute("aria-label", LABELS[next] ?? `${ROOMS[room].name}. Arrow keys look around.`);
    panel.replaceChildren();
    panel.hidden = true;
  }
  const show = (...children) => { panel.replaceChildren(...children); panel.hidden = false; };

  // ---------- The landing and the door ----------
  async function begin() {
    s = { ...still(), ...START, wind: calm.matches ? 0 : 1, fade: 0, dial: { from: room, to: room, go: 1 }, pointer: room };
    spinning.globe = 0;
    spinning.record = 0;
    sound.record(false);
    sound.where({ night: 0, out: 0 });
    enter("landing");
    say("");
    busy = true;
    fit();
    over(1.4, (t) => { s.fade = t; });
    if (!calm.matches) await wait(1);
    await walk([[LANDING - 0.55, 1.6, 2.9]], { yaw: 1.75, pitch: -0.1, secs: 4.6 });
    busy = false;
    say("Drag to look around. Tap the floor to walk.");
    offer();
  }
  const near = () => (s.fov < 1.2 ? -0.1 : -0.3); // enough of the glass and of the dial
  const toDoor = () => busily(async () => {
    say("");
    await walk([[LANDING + 0.5, 1.45, MIDDLE]], { yaw: QUARTER, pitch: near() });
    atDoor();
  });
  function atDoor() {
    enter("door");
    put([]);
    const choices = NUMERALS.map((text, i) => el("button", { type: "button", class: "on-turn", role: "radio", "aria-checked": String(i === room), "aria-label": `Position ${i + 1}`, text, onclick: () => { wake(); sound.begin(); turnTo(i); } }));
    show(el("div", { class: "on-dial", role: "radiogroup", "aria-label": "The dial" }, choices), el("div", { class: "on-row" }, [button("Step back", stepBack, "on-button--plain"), button("Go in", goIn, "on-go")]));
    say("Turn the dial, and watch through the glass.");
  }
  // One turn at a time. If it's turned again on the way, it carries on to there.
  let want = null;
  async function turnTo(next) {
    want = next;
    for (const [i, b] of [...panel.querySelectorAll(".on-turn")].entries()) b.setAttribute("aria-checked", String(i === next));
    if (busy || next === room) return;
    busy = true;
    panel.querySelector(".on-go").disabled = true;
    say("");
    while (want !== room) {
      const to = want;
      const from = room;
      const turned = s.pointer;
      sound.once("dial");
      await over(0.34, (t) => { s.pointer = lerp(turned, to, t); });
      room = to;
      const go = { from, to: from + shortWay(from, to) };
      const settle = () => { s.dial = { from: to, to, go: 1 }; };
      if (calm.matches) await cut(settle);
      else { sound.once("slats", 2.7); await over(2.7, (t) => { s.dial = { ...go, go: t }; }, (t) => t); settle(); }
    }
    busy = false;
    say(`${ROOMS[room].name}.`);
    const goButton = panel.querySelector(".on-go");
    if (goButton) goButton.disabled = false;
  }
  const stepBack = () => busily(async () => { enter("landing"); say(""); await walk([[LANDING - 0.1, 1.6, 2.7]], { yaw: QUARTER + 0.2, pitch: -0.1 }); }).then(offer);
  // Going through a door is what the day is spent on.
  const spend = (to) => { const from = s.day; return (t) => { s.day = lerp(from, Math.max(from, to), t); }; };
  const swing = (to) => { const from = s.door; return over(calm.matches ? 0.01 : 1.1, (t) => { s.door = lerp(from, to, t); }); };
  const goIn = () => busily(async () => {
    enter("room");
    say("");
    sound.once("latch");
    sound.once("creak");
    await swing(1.5);
    await walk([[DOOR.x, 1.6, MIDDLE], [-1.05, 1.6, 1.05]], { yaw: 0.45, pitch: -0.14, secs: 4.2, during: spend(s.day < 0.4 ? 0.42 : Math.min(0.56, s.day + 0.04)) });
    swing(0).then(() => sound.once("shut"));
    say(`It’s ${clockText(s.day)}. Every door you open costs some of the day.`);
  }).then(offer);
  const goBack = () => busily(async () => {
    say("");
    await walk([[-1.35, 1.6, MIDDLE]], { yaw: -QUARTER, pitch: -0.1 });
    sound.once("latch");
    sound.once("creak");
    sound.record(false);
    spinning.record = 0;
    s.steam = 0;
    await swing(1.5);
    await walk([[DOOR.x, 1.6, MIDDLE], [LANDING + 0.3, 1.5, MIDDLE]], { yaw: -QUARTER, pitch: -0.1 });
    swing(0).then(() => sound.once("shut"));
    await walk([[LANDING + 0.5, 1.45, MIDDLE]], { yaw: QUARTER, pitch: near(), secs: 1.8, quietly: true });
    atDoor();
  });

  // ---------- In the room ----------
  const touch = (thing) => busily(async () => {
    await walk([s.eye], { ...face(THINGS[thing]), quietly: true });
    if (thing === "globe") { spinning.globe = 7; sound.once("globe"); say("It spins for a long time."); }
    if (thing === "kettle") { sound.once("kettle"); over(3, (t) => { s.steam = Math.max(s.steam, t); }); say("It’s still hot. It won’t be long."); }
    if (thing === "record") { const go = spinning.record === 0; spinning.record = go ? 4.1 : 0; sound.record(go); say(go ? "A waltz, a little worn." : "It stops."); }
  }).then(offer);
  let before = null;
  const toWindow = (mid) => busily(async () => {
    before = { step, eye: s.eye, yaw: s.yaw, pitch: s.pitch };
    say("");
    await walk([[mid + 0.36, 1.6, 0.42]], { yaw: Math.PI, pitch: -0.05 });
    enter("window");
    put([]);
    show(el("div", { class: "on-row" }, button("Step back", awayFromWindow, "on-button--plain")));
    say("The same house, across the square.");
  });
  const awayFromWindow = () => busily(async () => { enter(before.step); say(""); await walk([before.eye], before); }).then(offer);

  // ---------- Evening ----------
  const evening = () => busily(async () => {
    const lampless = s.lamps;
    await walk([s.eye], { ...face(SETS[room].lamp.at), quietly: true });
    enter("dusk");
    say("");
    put([]);
    sound.once("lamp");
    await over(0.3, (t) => { s.lamps = lampless.map(() => t); });
    sound.record(false);
    const from = s.day;
    const dusk = (t) => { s.day = lerp(from, 1, t); s.stars = part(0.75, 1, s.day); sound.where({ night: t, out: 0 }); };
    if (calm.matches) await cut(() => dusk(1));
    else {
      const gone = over(7.5, dusk);
      await wait(4);
      // To the middle of the window, looking in, and the window's opened behind you.
      sound.once("sash");
      over(2.4, (t) => { s.window = 1.5 * t; });
      await Promise.all([walk([[ROOM, 1.62, 0.9]], { yaw: 0, pitch: -0.03, secs: 3.5 }), gone]);
    }
    await outside();
  });
  // How much of the picture the whole house needs, whatever shape the screen is.
  const wholeHouse = () => { const wide = (canvas.clientWidth || 1) / tall(); return wide > 1 ? { fov: 0.9, pitch: 0.3, end: [-0.34, 0] } : { fov: Math.max(1.02, 2 * Math.atan(0.272 / wide)), pitch: 0.17, end: [0, -0.15] }; };
  const posts = (t) => { s.posts = LIGHTS.map((_, i) => part(i * 0.13, i * 0.13 + 0.12, t)); };
  async function outside() {
    enter("out");
    const view = wholeHouse();
    const from = { eye: s.eye, pitch: s.pitch, fov: s.fov };
    sound.where({ night: 1, out: 1 });
    const back = (t) => {
      // Straight out of the window first, and only then down to the square.
      const down = part(0.1, 1, t);
      s.eye = [0, lerp(from.eye[1], -9.3, down), lerp(from.eye[2], -46.5, t)];
      s.pitch = lerp(from.pitch, view.pitch, down);
      s.fov = lerp(from.fov, view.fov, t);
      s.lamps = [1, 1].map((v) => lerp(v, 2.4, t));
      s.smoke = part(0.3, 0.7, t);
      s.stars = 1;
    };
    if (calm.matches) { await cut(() => { s.window = 1.5; s.yaw = 0; back(1); posts(1); }); await wait(2.4); } else {
      sound.once("chords");
      over(9, (t) => { const was = s.posts.filter((v) => v > 0).length; posts(t); if (s.posts.filter((v) => v > 0).length > was) sound.once("post"); }, (t) => part(0.45, 1, t) * 0.9);
      await over(10.5, back);
      posts(1);
      await wait(2.2);
    }
    // And round, to the other one.
    await walk([[0, -9.3, -36], [0, -9.3, -25.5]], { yaw: Math.PI, pitch: view.pitch, secs: 6, quietly: true });
    await wait(1.5);
    for (const [i, id] of ANSWER.entries()) {
      sound.once("answer", i);
      await over(0.5, (t) => { s.cells[id] = [...WARM, Math.max(0.001, t)]; });
      await wait(0.75);
    }
    await wait(1.8);
    finish();
  }
  function finish() {
    enter("end");
    // The house moves over, so that the card doesn't cover what's lit.
    const { end, pitch } = wholeHouse();
    const from = [s.yaw, s.pitch];
    const to = aside(s.yaw, end[0]);
    over(calm.matches ? 0.01 : 1.8, (t) => { s.yaw = lerp(from[0], to, t); s.pitch = lerp(from[1], pitch + end[1], t); });
    const { rate, sharp } = pace.report();
    const head = el("h2", { text: "That’s as far as it goes", tabindex: "-1" });
    show(el("div", { class: "on-end" }, [
      head,
      el("p", { text: "There’s nothing to solve yet. This was to find out:" }),
      el("ul", {}, ["Did it feel like being there?", "Would you turn that dial again?", "How was the house from outside?", "Did it stutter or look wrong?"].map((text) => el("li", { text }))),
      el("p", { class: "on-rate", text: `${rate} pictures a second, ${Math.round(sharp * 100)}% sharp.` }),
      el("div", { class: "on-row" }, [button("Leave", leave, "on-button--plain"), button("Again", again)]),
    ]));
    head.focus({ preventScroll: true });
  }
  const again = async () => { panel.hidden = true; await over(0.4, (t) => { s.fade = 1 - t; }); begin(); canvas.focus({ preventScroll: true }); };

  // ---------- Every picture ----------
  const pace = pacer();
  const way = gate(stage.gl);
  let sharp = 1;
  let was = 0;
  function fit() {
    const dots = Math.min(window.devicePixelRatio || 1, 2) * sharp;
    const [wide, high] = [canvas.clientWidth, canvas.clientHeight].map((v) => Math.max(1, Math.round(v * dots)));
    if (canvas.width !== wide || canvas.height !== high) { canvas.width = wide; canvas.height = high; }
    if (!["out", "end"].includes(step)) { const shape = wide / high; s.fov = shape > 1 ? 1.08 : shape > 0.62 ? 1.2 : 1.3; }
    else if (step === "end") { const { fov, pitch, end } = wholeHouse(); Object.assign(s, { fov, yaw: aside(s.yaw, end[0]), pitch: pitch + end[1] }); }
  }
  new ResizeObserver(fit).observe(canvas);
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (!way.open(performance.now())) return;
    const ms = was ? now - was : 16;
    was = now;
    const next = pace.note(ms);
    if (next) { sharp = next; fit(); }
    pass(Math.min(ms, 1000) / 1000);
    place(stage.draw(s));
    way.sent(performance.now());
    canvas.dataset.yaw = s.yaw.toFixed(3);
    const at = clockText(s.day);
    if (time.textContent !== at) time.textContent = at;
  }
  on(document, "visibilitychange", () => { was = 0; });

  begin();
  cover.hidden = true;
  canvas.focus({ preventScroll: true });
  raf = requestAnimationFrame(frame);
  return later;
}
