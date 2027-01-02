// The days in the house. stage.js draws whatever `s` says; this decides what that is, from
// what's tapped and how much time has passed. What can be done is up to plan.js, and what
// comes of an evening to story.js.
import { el } from "../quiet/dom.js";
import { setSound, soundOn, wake } from "../quiet/ring.js";
import { add, clamp, cross, ease, heading, lerp, mix3, nearTurn, project, step as part, times, unit, yawTo, pitchTo } from "./math.js";
import { ACROSS as SQUARE, GROUND, LIGHTS, placeOf } from "./house.js";
import { DIAL, PULL, WAYS } from "./shell.js";
import { SETS } from "./sets.js";
import { BELLS, CELLAR, KEEPER, LID, PLANK, ROOF, THINGS, THIRD, TREE, open, still } from "./stage.js";
import { maker } from "./maker.js";
import { gate, pacer } from "./pace.js";
import { NIGHT, aside, clearOf, clockText, clockWords, cloudOn, hourOf, shortWay, wayTo } from "./reckon.js";
import { ROOM } from "./deck.js";
import { DOOR, TALL, WIDE, beside, call, callable, cellAt, colOf, dice, distances, floorOf, goThrough, goTo, homeOf, litWindows, mirrored, offerAt, openWall, pathTo, redraw, setLamp, shaftFrom, stuck, take, unlock, wallsHere, wayOut } from "./plan.js";
import * as story from "./story.js";
import { BOARD, PLATE, bigness, goUnder, notePlate, noteIn, notedIn, pull as pullBell, readSampler, samplerIn } from "./bells.js";
import { CALLS, DUE, HATCH, TOWER, downstairs, finished, hers, hourAt, litBy, madeHere, isSewn, sitsOut, move, movesTo, onRoof, swinging } from "./nights.js";
import { BARK, GROWN, LEFT, OPENED, SEEN, TIN, facing as fromHere, inBark } from "./threads.js";
import { ABOUT, ACROSS, AGAIN, BREAKFAST, DOWN, DRAWING, END, FLOORS, HATCH as OVERHEAD, HEAVY, HOME, KEEPER as ORME, MARKS, MORNING, NIGHTS, PAINTED, PAPERS, PEAL, PLATES, PULLED, ROOF as UPTHERE, SEWN as SEWNUP, STRUCK, THINGS as KEPT, THREADS, TOUCH, WHOLE } from "./words.js";
import { loadOpposite, saveOpposite } from "./save.js";
import { albumPaper, barkPicture, bellsPicture, fronts, notebook, paintedPicture, picture, samplerPicture } from "./book.js";
import * as sound from "./sound.js";

const QUARTER = Math.PI / 2;
const TAP = { far: 9, long: 450 }; // further or longer than this is a drag
const NUMERALS = ["I", "II", "III"];
const WARM = [3, 2.1, 1.05];
const EYE = 1.6;
const SIDE = { L: "L", R: "R", U: "B", D: "B" }; // which wall the door that way is in
const COME = { L: "R", R: "L", U: "B", D: "B" }; // and which wall you come in by
// Where to stand at each door, and where you stop once you're through one, by the wall it's in.
const STAND = { L: { at: [-0.95, 1.5, 2.375], yaw: -QUARTER }, R: { at: [0.95, 1.5, 2.375], yaw: QUARTER }, B: { at: [-1.375, EYE, 3.95], yaw: 0 } };
const INSIDE = { L: { at: [-1.15, EYE, 1.25], yaw: 0.46 }, R: { at: [1.1, EYE, 1.3], yaw: -0.5 }, B: { at: [-1.2, EYE, 2.9], yaw: 2.72 } };
const STAIRS = [-1.375, 1.5, 6.35];
// SPOILERS. Where a certain picture hangs, in the rooms that have it.
const HUNG = { study: [0.05, 1.85], music: [0.5, 2], landing: [0.55, 1.85], corridor: [0.35, 1.95], bedroom: [0.5, 2.05], dining: [0.75, 2.05], sewing: [0.9, 2.2] };
const many = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;

export async function play(root, { leave }) {
  const ends = new AbortController();
  const on = (target, type, act) => target.addEventListener(type, act, { signal: ends.signal });
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  // ---------- The page over the picture ----------
  const canvas = el("canvas", { class: "on-view", tabindex: "0", role: "img", "aria-label": "The house" });
  const spots = el("div", { class: "on-spots" });
  const time = el("span", { class: "on-time" });
  const purse = el("span", { class: "on-purse" });
  const says = el("p", { class: "on-says", role: "status" });
  const panel = el("div", { class: "on-panel", hidden: true });
  const sheet = el("div", { class: "on-sheet", hidden: true });
  const bar = el("i");
  const cover = el("div", { class: "on-cover" }, [el("h2", { text: "Opposite Number", tabindex: "-1" }), el("p", { text: "Opening the house…", role: "status" }), el("div", { class: "on-bar", "aria-hidden": "true" }, bar)]);
  const book = el("button", { type: "button", class: "on-plain", text: "Notebook", hidden: true });
  const top = el("div", { class: "on-top" }, [el("button", { type: "button", class: "on-plain", text: "Leave", onclick: leave }), el("p", { class: "on-now" }, [time, purse]), book]);
  root.replaceChildren(canvas, spots, says, panel, cover, top, sheet);
  cover.querySelector("h2").focus({ preventScroll: true });

  let stage = null;
  let s = still();
  let step = ""; // start, room, door, window, lens, choice, dusk, out, end, after, and by night late, watch and roof
  let raf = 0;
  let stopped = false;
  const made = maker();
  const stop = () => { stopped = true; cancelAnimationFrame(raf); ends.abort(); sound.end(); made.close(); stage?.close(); root.replaceChildren(); };

  function trouble(text, again) {
    cancelAnimationFrame(raf);
    sound.end();
    cover.replaceChildren(el("h2", { text: "Opposite Number" }), el("p", { text, role: "alert" }), ...(again ? [el("button", { type: "button", class: "on-button", text: "Try again", onclick: again })] : []));
    cover.hidden = false;
  }
  const afresh = () => { stop(); play(root, { leave }).then((next) => { later.stop = () => next.stop(); }); };
  const later = { stop: () => stop() }; // what's handed back, which follows a fresh start
  let life = loadOpposite() ?? story.fresh(Math.floor(Math.random() * 2 ** 31));
  // The house you're walking about in, which at night isn't the day's.
  const late = () => life.time === "late";
  const house = () => (late() ? life.night : life.day);
  const indoors = () => (late() ? "late" : "room");
  try {
    stage = await open(canvas, { make: made.make, told: (far) => bar.style.setProperty("--far", String(far)) });
    if (stage) await stage.need(life.day ? house().rooms[house().at].id : "hall");
  } catch (error) {
    console.error(error);
    if (!stopped) trouble("This phone couldn’t draw the house.", afresh);
    return later;
  }
  if (stopped || !root.contains(canvas)) { stage?.close(); return later; }
  if (!stage) { trouble("This browser can’t draw in 3D, which the house needs (WebGL 2)."); return later; }
  on(canvas, "webglcontextlost", (e) => { e.preventDefault(); if (!stopped) trouble("The phone needed its memory back, so the picture went. The day’s kept.", afresh); });
  const keep = () => saveOpposite(life);

  // ---------- Time ----------
  // Everything that takes a while is here, and is moved on by how long each picture took.
  const going = new Set();
  const over = (secs, act, shape = ease) => new Promise((done) => { going.add({ at: 0, secs, act, shape, done }); });
  const wait = (secs) => over(secs, () => {});
  let clock = 0;
  let hurry = 1; // how much faster the evening goes, once you've asked it to
  let facing = 0; // which way you were looking in the last picture
  function pass(real) {
    const dt = real * hurry;
    clock += dt;
    s.time = clock;
    if (Math.floor(clock) !== Math.floor(clock - dt) && ["room", "late"].includes(step) && hurry === 1) {
      sound.once("tick", Math.floor(clock) % 2 === 1);
      if (late() && Math.floor(clock) % 47 === 20) sound.once("owl");
      if (step === "room" && life.ring && life.day?.at === DOOR && Math.floor(clock) % 4 === 0) sound.once("ring");
    }
    for (const g of [...going]) {
      g.at += dt;
      g.act(g.shape(clamp(g.at / g.secs)));
      if (g.at >= g.secs) { going.delete(g); g.done(); }
    }
    s.globe += spinning.globe * dt;
    spinning.globe *= Math.exp(-dt * 0.45);
    s.record += spinning.record * dt;
    // You see a little more of a door than of a room, so that its dial's in the picture.
    if (!["out", "end", "lens", "after", "roof"].includes(step)) s.fov = lerp(s.fov, lensNow(), 1 - Math.exp(-dt * 5));
    // A look keeps going for a moment after you let go. However long the picture took, it's
    // what a smooth one would have come to.
    if (!held && !busy && !calm.matches) { const far = (1 - Math.exp(-dt * 6)) / 6; turnBy(glide[0] * far, glide[1] * far); glide = glide.map((v) => v * Math.exp(-dt * 6)); }
    // A lamp in the hand lags behind you as you turn.
    s.sway = lerp(s.sway, s.hand && dt ? clamp(((facing - s.yaw) / dt) * 0.12, -0.3, 0.3) : 0, 1 - Math.exp(-dt * 5));
    facing = s.yaw;
  }

  // ---------- Looking about ----------
  let busy = true; // while something's being shown, and you can't steer
  let held = null;
  let glide = [0, 0];
  let home = null; // at a door or a window: which way it is, and how far from it you can look
  const spinning = { globe: 0, record: 0 };
  const tall = () => canvas.clientHeight || 1;
  function turnBy(yaw, pitch) {
    s.yaw += yaw;
    if (home) s.yaw = clamp(nearTurn(home[0], s.yaw), home[0] - home[1], home[0] + home[1]);
    s.pitch = clamp(s.pitch + pitch, -1.1, 1.1);
  }
  on(canvas, "pointerdown", (e) => {
    wake();
    sound.begin();
    if (step === "out" && life.nights > 1) { hurry = 5; say(""); }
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
  // Places are in the measure of the room you're in, and `real` is where that is in the house.
  const cellNow = () => s.here?.cell ?? s.there?.cell ?? DOOR;
  const real = (p, cell = cellNow()) => add(placeOf(cell), p);
  const inRoom = (p, cell = cellNow()) => add(p, times(placeOf(cell), -1));
  // A cut through black, for anybody who'd rather things didn't move, and for the stairs.
  async function cut(change, slow = 1) {
    const from = s.fade;
    await over(0.22 * slow, (t) => { s.fade = from * (1 - t); });
    await change();
    await over(0.3 * slow, (t) => { s.fade = t; });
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
    const took = secs || Math.max(0.6, length / 1.7, Math.abs(to - from.yaw) / 1.9);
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
  // To a clear place in the room, round whatever's in it.
  function stroll([x, y, z], more) {
    const from = clearOf([inRoom(s.eye)[0], inRoom(s.eye)[2]]);
    return walk([...wayTo(from, [x, z])].map(([u, w], i, all) => real([u, i === all.length - 1 ? y : EYE, w])), more);
  }
  const face = (at) => ({ yaw: yawTo(s.eye, at), pitch: clamp(pitchTo(s.eye, at), -0.6, 0.4) });
  const look = (at) => walk([s.eye], { ...face(at), quietly: true });
  // Over to one place in the room, to look at another.
  const upTo = (by, at) => { const from = real(by); return stroll(by, { yaw: yawTo(from, real(at)), pitch: clamp(pitchTo(from, real(at)), -0.6, 0.4) }); };
  let waiting = null; // what was tapped at a door while its blind was still going up
  async function busily(act) {
    if (busy) { if (step === "door") waiting = act; return; }
    busy = true;
    glide = [0, 0];
    held = null;
    spots.replaceChildren();
    places = [];
    try { await act(); } catch (error) { console.error(error); if (!stopped) trouble("Something went wrong in the house. The day’s kept.", afresh); } finally { busy = false; }
    if (stopped) return;
    offer();
    const next = waiting;
    waiting = null;
    if (step !== "door") return;
    if (next) busily(next);
    else if (want !== pick) turnTo(want);
  }

  // Which way a place on the screen is, and where that meets the floor.
  function rayAt(x, y) {
    const box = canvas.getBoundingClientRect();
    const tan = Math.tan(s.fov / 2);
    const ahead = heading(s.yaw, s.pitch);
    const right = unit(cross(ahead, [0, 1, 0]));
    const up = cross(right, ahead);
    return unit(add(ahead, add(times(right, ((x - box.left) / box.width * 2 - 1) * tan * (box.width / box.height)), times(up, (1 - (y - box.top) / box.height * 2) * tan))));
  }
  function tapped(x, y) {
    if (busy) return;
    const ray = rayAt(x, y);
    if (step === "door") {
      // The dial itself can be tapped, by its numerals, unless there's something else to choose.
      if (!panel.querySelector(".on-turn")) return;
      const way = s.here ? s.way : "B";
      const [face2, side] = way === "B" ? [[0, 0, -1], [-1, 0, 0]] : way === "R" ? [[1, 0, 0], [0, 0, 1]] : [[-1, 0, 0], [0, 0, -1]];
      const door = real([WAYS[way].at[0], DIAL.y, WAYS[way].at[1]]);
      const to = add(door, times(s.eye, -1));
      const along = (v, w) => v[0] * w[0] + v[1] * w[1] + v[2] * w[2];
      const far = (along(to, face2) - 0.03) / along(ray, face2);
      const hit = add(times(ray, far), times(to, -1));
      if (far > 0 && !locked() && Math.hypot(along(hit, side), hit[1]) < DIAL.r * 1.2) turnTo(Math.abs(along(hit, side)) < DIAL.r * 0.42 ? 1 : along(hit, side) < 0 ? 0 : 2);
      return;
    }
    if (!["room", "late"].includes(step) || ray[1] > -0.12) return;
    const low = inRoom(s.eye)[1];
    const hit = inRoom(add(s.eye, times(ray, -low / ray[1])));
    const to = clearOf([hit[0], hit[2]]);
    if (Math.hypot(to[0] - inRoom(s.eye)[0], to[1] - inRoom(s.eye)[2]) > 0.25) busily(() => stroll([to[0], EYE, to[1]]));
  }

  // ---------- What can be touched ----------
  let places = [];
  function put(list) {
    places = list.map((p) => {
      const button = el("button", { type: "button", class: `on-spot${p.lead ? " is-lead" : ""}`, "data-spot": p.id }, [el("i", { "aria-hidden": "true" }), el("span", {}, [p.label, p.more ? el("small", { text: p.more }) : null])]);
      // One that's out of sight says which way it is, and a tap turns you to it.
      button.addEventListener("click", () => { wake(); sound.begin(); if (button.dataset.away) busily(() => look(p.at)); else p.act(); });
      return { ...p, button };
    });
    spots.replaceChildren(...places.map((p) => p.button));
  }
  function place(view) {
    const [wide, high] = [canvas.clientWidth, canvas.clientHeight];
    const now = busy ? [] : places.map((p) => Object.assign(p, { on: project(view, p.at) })).map((p) => Object.assign(p, { seen: Boolean(p.on) && p.on[0] > 0.04 && p.on[0] < 0.96 && p.on[1] > 0.12 && p.on[1] < 0.9 }));
    // Two in sight whose labels would cover each other are moved apart.
    const span = (v) => { v.p.wide ??= 46 + v.p.button.querySelector("span").offsetWidth; return v.x > wide * 0.56 ? [v.x - v.p.wide + 24, v.x + 28] : [v.x - 28, v.x + v.p.wide - 24]; };
    const seen = now.filter((p) => p.seen).map((p) => ({ p, x: p.on[0] * wide, y: p.on[1] * high })).sort((a, b) => a.y - b.y);
    for (const [i, a] of seen.entries()) for (const b of seen.slice(0, i)) { const [l, m] = [span(a), span(b)]; if (l[0] < m[1] && m[0] < l[1] && a.y - b.y < 50) a.y = b.y + 50; }
    const spotOf = new Map(seen.map((v) => [v.p.id, v]));
    const taken = seen.map((v) => [...span(v), v.y]);
    for (const { id, at, seen: shown, lead, button } of now) {
      // The rest aren't drawn while they're out of sight, but the Tab key and a screen reader
      // still get to them, and then they're shown at the side like any other.
      const quiet = !shown && !lead && document.activeElement !== button;
      button.classList.toggle("is-out", quiet);
      let [x, y] = [0, 0];
      if (shown) {
        ({ x, y } = spotOf.get(id));
        delete button.dataset.away;
      } else {
        const left = nearTurn(0, yawTo(s.eye, at) - s.yaw) > 0;
        x = left ? 30 : wide - 30;
        if (quiet) { button.dataset.away = left ? "left" : "right"; continue; }
        // Wherever there's room for it beside what's already there.
        const [from, to] = span({ p: places.find((p) => p.id === id), x });
        y = high * ([0.56, 0.66, 0.46, 0.76, 0.36, 0.26].find((v) => taken.every(([l, r, t]) => Math.abs(t - v * high) > 54 || l > to || r < from)) ?? 0.56);
        taken.push([from, to, y]);
        button.dataset.away = left ? "left" : "right";
      }
      button.style.setProperty("--x", `${x.toFixed(1)}px`);
      button.style.setProperty("--y", `${y.toFixed(1)}px`);
      button.dataset.side = x > wide * 0.56 ? "left" : "right";
    }
  }
  const say = (text) => { says.textContent = text; };
  const button = (text, act, kind = "") => el("button", { type: "button", class: `on-button ${kind}`, text, onclick: () => { wake(); sound.begin(); act(); } });
  const plainButton = (text, act) => button(text, act, "on-button--plain");
  const hidePanel = () => { panel.replaceChildren(); panel.hidden = true; };
  const show = (...children) => { panel.replaceChildren(...children.filter(Boolean)); panel.hidden = false; };
  function enter(next, label) {
    step = next;
    root.dataset.step = next;
    if (label) canvas.setAttribute("aria-label", label);
    hidePanel();
    book.hidden = !["room", "window", "late"].includes(next);
    count();
  }
  // What's in your pockets, and how late it is.
  function count() {
    const { day } = life;
    purse.textContent = day && ["room", "door", "window", "choice"].includes(step) ? `${day.light ? `${many(day.light, "room")} of light` : "No light left"}\u00a0· ${many(day.keys, "key")}\u00a0· ${many(day.fuses, "fuse")}` : "";
  }

  // ---------- The rooms, as the day has them ----------
  // Which of a room's walls have a door that goes somewhere.
  function sidesOf(room, cell) {
    const { rooms } = house();
    const meets = (way, back) => { const to = beside(cell, way); return room.doors.includes(way) && to >= 0 && (!rooms[to] || rooms[to].doors.includes(back)); };
    const up = room.doors.includes("U") && beside(cell, "U") >= 0;
    const down = Boolean(rooms[beside(cell, "D")]?.doors.includes("U"));
    return `${meets("L", "R") ? "L" : ""}${meets("R", "L") ? "R" : ""}${up || down ? "B" : ""}`;
  }
  const roomAt = (cell) => { const r = house().rooms[cell]; return { id: r.id, cell, doors: sidesOf(r, cell), gone: story.shifted(life, r.id), lamp: r.lit || (late() && withYou() === cell) ? 1 : 0, wrong: r.right ? [0, 0] : ROOM[r.id].clock, plate: cell === DOOR && !late() && life.day.plate ? 1 : 0, scrawl: story.scrawledIn(life, r.id), note: notedIn(life, r.id), leaves: cell === DOOR && !late() && life.deep >= GROWN, carded: cell === DOOR && !late() && Boolean(life.card), open: late() && life.late > 1 && cell === HATCH && r.right }; };
  // Where somebody is who you're keeping company, or -1.
  const withYou = () => { const { night } = life; const cell = hers(night); return night.kept.some((i) => night.rooms[cell]?.id === CALLS[i]) ? cell : -1; };
  let newly = null; // how a room that's just come home looked before it had
  // The rooms on the dial of a door, as they'd stand in `to` if you came by `way`.
  const onDial = (offer, to, way) => offer.rooms.map((r) => { const sides = sidesOf(r, to); const by = COME[way]; return { id: r.id, doors: sides.includes(by) ? sides : sides + by, gone: story.shifted(life, r.id), wrong: ROOM[r.id].clock }; });
  const need = (ids) => Promise.all(ids.map((id) => stage.need(id)));
  // Has what's behind every door here made before you get to it.
  function prepare() {
    const day = house();
    for (const way of ["L", "R", "U", "D"]) {
      const out = wayOut(day, day.at, way);
      if (!out) continue;
      if (out.built) stage.need(day.rooms[out.to].id).catch(() => {});
      else if (!late() && day.light > 0) for (const r of offerAt(day, day.at, way).rooms) stage.need(r.id).catch(() => {});
    }
  }
  const nameOf = (id) => ROOM[id].name;
  const theRoom = (id) => nameOf(id).replace(/^(An?|The) /, "the ");
  function stand({ quiet = false } = {}) {
    const { day } = life;
    Object.assign(s, { here: { ...roomAt(house().at), ...newly }, there: null, way: "", dialed: false, door: 0, blind: 0, dial: { from: 0, to: 0, go: 1 } });
    home = null;
    enter(indoors(), `${nameOf(s.here.id)}. Arrow keys look around.`);
    prepare();
    keep();
    count();
    if (!quiet && !late()) say(day.light ? `${nameOf(s.here.id)}.` : "That’s the last of the light.");
  }
  const hourNow = () => (late() ? hourAt(life.night.beat) : hourOf(life.day.clock));
  // The light moves on while you walk.
  const later2 = () => { const from = s.hour; const to = Math.max(from, hourNow()); return (t) => { s.hour = lerp(from, to, t); }; };

  // ---------- Everything there is to do in a room ----------
  function offer() {
    if (busy || !sheet.hidden) return;
    count();
    if (step === "late") { lateSpots(); return; }
    if (step === "roof") { roofSpots(); return; }
    if (step === "tree") { treeSpots(); return; }
    if (step === "window") { put(reachable()); return; }
    if (step !== "room") { put([]); return; }
    if (s.here.id === "cellar") { cellarSpots(); return; }
    if (s.here.id === "keeper") { keeperSpots(); return; }
    const { day } = life;
    const cell = day.at;
    const mine = day.rooms[cell];
    const { id } = mine;
    const set = SETS[id];
    const list = [];
    const doorAt = (side, y = 1.35) => real([clamp(WAYS[side].at[0], -2, 2), y, clamp(WAYS[side].at[1], 0, 5)]);
    for (const way of ["L", "R"]) {
      const out = wayOut(day, cell, way);
      if (!out) continue;
      const shut = !out.built && day.offers[`${cell}${way}`]?.locked;
      list.push({ id: `door-${way}`, at: doorAt(way), label: out.built ? nameOf(day.rooms[out.to].id) : "A door", more: shut ? "locked" : "", lead: !out.built && day.light > 0, act: () => (out.built ? through(way) : toDoor(way)) });
    }
    const [up, down] = [wayOut(day, cell, "U"), wayOut(day, cell, "D")];
    if (up || down) list.push({ id: "stairs", at: doorAt("B"), label: "The stairs", more: up && down ? "up or down" : up ? "up" : "down", lead: Boolean(up && !up.built && day.light > 0), act: () => (up && down ? stairs(up, down) : climb(up ? "U" : "D")) });
    const gift = !mine.took && Object.keys(ROOM[id].gives).length > 0;
    if (id === "boxroom" && story.shifted(life, id)) { /* there's nothing there to touch */ } else if (!(id === "hall" && life.ring)) list.push({ id: "thing", at: real(set.touch.at), label: set.touch.label, lead: gift, act: touch });
    else list.push({ id: "thing", at: real(set.touch.at), label: "The telephone", more: "it’s ringing", lead: true, act: phone });
    if (id !== "hall") {
      list.push({ id: "lamp", at: add(real(set.lamp.at), [0, -0.05, 0]), label: mine.lit ? "Put the lamp out" : "Light the lamp", lead: !mine.lit, act: lamp });
      list.push({ id: "window", at: real([0, 1.5, 0]), label: "The window", act: toWindow });
    } else {
      list.push({ id: "step", at: real([0, 1.1, 0.1]), label: "The front door", more: life.step.length ? "something’s on the step" : grown() && !life.papers.includes("bark") ? THREADS.step : "", lead: life.step.length > 0 || (grown() && !life.papers.includes("bark")), act: () => (grown() && !life.step.length ? toTree() : doorstep()) });
      if (life.things.includes("servicekey")) list.push({ id: "service", at: real([1.95, 1.0, 3.55]), label: "The service door", act: toCellar });
    }
    list.push({ id: "clock", at: real(set.clock.at), label: "The clock", act: readClock });
    list.push({ id: "pull", at: real([PULL[0], PULL[1] - 0.2, 0]), label: "The bell-pull", more: life.plates.includes(id) ? PLATES[PLATE[id]] : "", act: ring });
    list.push(...onWalls(id, cell));
    if (samplerIn(id)) list.push({ id: "sampler", at: real([1.64, 1.72, 0]), label: "The sampler", act: () => busily(async () => { await upTo([1.15, EYE, 1.3], [1.64, 1.72, 0]); const key = readSampler(life, id); keep(); await read(key); }) });
    if (id === "hall" && day.plate) list.push({ id: "plate", at: real([1.3, 0.1, 1.7]), label: "A covered plate", more: life.card ? "and a card" : "", lead: true, act: () => busily(async () => { await look(real([1.3, 0.1, 1.7])); const much = story.eat(life); s.here.plate = 2; keep(); sound.once("lamp"); say(`${BREAKFAST[life.number % BREAKFAST.length]} ${given({ day: much })}.`); }) });
    if (id === "hall" && !day.plate && life.card) list.push({ id: "card", at: real([1.3, 0.1, 1.7]), label: "The card", lead: true, act: () => busily(async () => { await look(real([1.3, 0.1, 1.7])); sound.once("paper"); if (life.card.word === "three") { await read("all-three"); gainPaper("all-three"); life.card = null; s.here.carded = false; keep(); } else say(life.card.word ? THREADS.card[life.card.word] : ORME.card(life.card, theRoom)); }) });
    if (story.canWind(life)) list.push({ id: "wind", at: real([0.5, 1.0, 4.4]), label: "The winding handle", lead: true, act: windUp });
    if (ROOM[id].well) list.push({ id: "well", at: real([-1.9, 1.15, 0.62]), label: "The dumb waiter", more: day.carry ? `put ${HEAVY[day.carry].name} in` : "", act: well });
    const heavy = story.heavyIn(life);
    if (heavy) list.push({ id: "heavy", at: real(id === "workshop" ? [1.55, 0.5, 3.5] : id === "plants" ? [1.62, 0.3, 1.35] : [0.35, 0.28, 2.9]), label: HEAVY[heavy].label, act: () => { story.lift(life); s.here.gone = true; keep(); sound.once("shut"); say(THREADS.lifted[heavy]); offer(); } });
    else if (id === "plants" && !life.deep && !day.carry) list.push({ id: "pot", at: real([1.62, 0.3, 1.35]), label: "A stick in a pot", act: () => busily(async () => { await look(real([1.62, 0.25, 1.35])); say(THREADS.label); }) });
    if (id === "nursery") list.push({ id: "drawing", at: real([-0.35, 1.5, 4.95]), label: "The little picture", act: () => busily(async () => { await look(real([-0.35, 1.5, 4.95])); sound.once("paper"); if (!life.marks.includes("drawing")) life.marks.push("drawing"); keep(); say(DRAWING); }) });
    if (day.walls > 0) for (const way of wallsHere(day)) list.push({ id: `wall-${way}`, at: doorAt(SIDE[way], 1.6), label: "A thin wall", more: way === "U" ? "open it, to go up" : "open it", act: () => askWall(way) });
    put(list);
    if ((!day.light || stuck(day)) && panel.hidden) show(el("div", { class: "on-row" }, button("Let evening come", nightfall)));
  }

  // What's there to be looked at whatever time it is.
  function onWalls(id, cell) {
    const list = [];
    const note = noteIn(life, id);
    if (note) list.push({ id: "note", at: real([PULL[0], 1.62, 0]), label: "Pencil, by the bell-pull", act: () => busily(async () => { await look(real([PULL[0], 1.5, 0])); story.readMark(life, note); keep(); say(MARKS[note]); }) });
    const mark = story.markIn(life, id);
    if (mark) list.push({ id: "mark", at: real([-1.95, 1.42, 2.915]), label: "Pencil, by the door", act: () => busily(async () => { await upTo([-1.05, EYE, 2.75], [-1.96, 1.53, 2.915]); story.readMark(life, mark); keep(); say(MARKS[mark]); }) });
    if (HUNG[id]) list.push({ id: "painting", at: real([...HUNG[id], 4.95]), label: PAINTED.title, act: () => busily(async () => { await look(real([...HUNG[id], 4.95])); await hold(el("div", { class: "on-paper" }, [el("h2", { text: PAINTED.title, tabindex: "-1" }), paintedPicture(), el("p", { text: PAINTED.line })]), "Step back"); }) });
    if (id === "ladder") list.push({ id: "hatch", at: real(LID), label: "The hatch", lead: late() && life.late > 1 && cell === HATCH && s.here.open, act: overhead });
    return list;
  }

  const given = (gives) => [gives.day && `${many(gives.day, "more room")} of light`, gives.keys && many(gives.keys, "key"), gives.fuses && many(gives.fuses, "fuse")].filter(Boolean).join(", ");
  const touch = () => busily(async () => {
    const { day } = life;
    const { id } = day.rooms[day.at];
    await look(real(SETS[id].touch.at));
    if (id === "hall" && story.ringOut(life)) { keep(); sound.once("latch"); await wait(0.8); sound.once("ring"); await wait(calm.matches ? 0.2 : 2); await read("phone-out", "Hang up"); return; }
    const gives = take(day);
    const find = story.findIn(life, id);
    keep();
    if (find) { if (id === "switch") sound.once("latch"); await read(find); }
    if (id === "lookout") { await lens(); return; }
    const thing = THINGS[id]?.[0];
    if (thing === "globe") { spinning.globe = 7; sound.once("globe"); }
    if (thing === "kettle") { sound.once("kettle"); over(3, (t) => { s.steam = Math.max(s.steam, t); }); }
    if (thing === "record") { const go = spinning.record === 0; spinning.record = go ? 4.1 : 0; sound.record(go); say(AGAIN.record[go ? 0 : 1]); return; }
    if (id === "bathroom" || id === "ladder") sound.once("bath");
    if (id === "keys") sound.once("chime");
    if (gives) { sound.once("lamp"); say(`${ROOM[id].found} ${given(gives)}.`); } else say(TOUCH[id]);
  });
  // SPOILERS. The pull by the window. Its handle goes over and comes back, and what it does is
  // a long way off.
  const ring = () => busily(async () => {
    await upTo([-1.2, EYE, 0.95], PULL);
    const came = pullBell(life);
    keep();
    sound.once(came.rang ? "servant" : "slack", came.rang);
    await over(calm.matches ? 0.05 : 0.22, (t) => { s.here.crank = t; });
    say(PULLED(came, floorOf(life.day.at)));
    over(calm.matches ? 0.05 : 0.5, (t) => { s.here.crank = 1 - t; });
    if (came.opened) { await wait(calm.matches ? 0.5 : 5); sound.once("every"); await wait(calm.matches ? 0.5 : 3); } else await wait(0.3);
  });
  // Through the telescope: a room in the other house, where it belongs.
  async function lens() {
    const seen = story.lookAcross(life);
    keep();
    if (!seen && !life.home) { say(ACROSS.none); return; }
    const over2 = life.home >= story.OFF;
    const cell = seen?.cell ?? homeOf("library");
    const from = { eye: s.eye, yaw: s.yaw, pitch: s.pitch, fov: s.fov };
    const [x, y] = placeOf(cell);
    const at2 = [-x, y + 1.45, -SQUARE];
    const glass = el("div", { class: "on-lens" });
    await cut(() => {
      enter("lens", "The other house, through a telescope.");
      spots.before(glass);
      s.eye = add(placeOf(life.day.at), [0.2, 1.5, -1.3]);
      Object.assign(s, { ...face(at2), fov: 0.15 });
      s.cells[45 + cell] = [...WARM, 1];
      if (!seen && !over2) s.across = { cell, up: 1, wave: 0 };
      say(seen ? ACROSS.seen(nameOf(seen.id), FLOORS[floorOf(cell)], colOf(cell) + 1) : over2 ? ACROSS.after : ACROSS.her);
    }, 2);
    if (s.across && !calm.matches) over(5, (t) => { if (s.across) s.across.wave = t * 4; }, (t) => t);
    await new Promise((done) => { show(el("div", { class: "on-row" }, button("Step back", done))); });
    await cut(() => { glass.remove(); s.cells[45 + cell] = null; s.across = null; Object.assign(s, from); enter("room", `${nameOf(s.here.id)}. Arrow keys look around.`); }, 2);
  }
  const lamp = () => busily(async () => {
    const { day } = life;
    const mine = day.rooms[day.at];
    await look(add(real(SETS[mine.id].lamp.at), [0, -0.1, 0]));
    const now = !mine.lit;
    setLamp(day, now);
    keep();
    sound.once("lamp");
    const from = s.here.lamp;
    await over(0.3, (t) => { s.here.lamp = lerp(from, now ? 1 : 0, t); });
    say(!now ? "It’s out." : life.nights ? "It’ll show from the square." : "It’ll show from the square. When you’ve done enough for one day, let evening come, at a window or in the notebook.");
  });
  const readClock = () => busily(async () => {
    const { id } = s.here;
    await look(real(SETS[id].clock.at));
    const [h, m] = life.day.rooms[life.day.at].right && id !== "hall" ? [0, 0] : story.readClock(life, id);
    keep();
    say(h || m ? `It says ${clockWords(s.hour + h + m / 60)}. It’s ${clockWords(s.hour)}.` : `It says ${clockWords(s.hour)}, and it’s right.`);
  });
  let before = null;
  const toWindow = () => busily(async () => {
    before = { eye: s.eye, yaw: s.yaw, pitch: s.pitch };
    say("");
    await stroll([0.33, EYE, 0.72], { yaw: Math.PI, pitch: -0.05 });
    await walk([real([0.33, EYE, 0.42])], { secs: 0.5, quietly: true });
    home = [Math.PI, 0.85];
    enter("window", "The square, and a house across it exactly like this one.");
    if (life.deep === GROWN) say(THREADS.near[besideTin()] ?? (life.papers.includes("bark") ? "" : THREADS.sixty));
    atWindow();
  });
  const atWindow = () => show(el("div", { class: "on-row" }, [plainButton("Step back", awayFromWindow), button("Let evening come", () => { home = null; nightfall(); })]));
  // ---------- SPOILERS: what's grown ----------
  const grown = () => life.deep >= GROWN;
  const gainPaper = (key) => { if (!life.papers.includes(key)) life.papers.push(key); keep(); };
  // Where you are from what's hanging in it, if it's near enough to see from a window.
  const besideTin = () => { const { at: cell } = life.day; return cell === TIN ? "here" : cell === TIN - 1 ? "side" : cell === TIN - WIDE ? "up" : cell === TIN + WIDE ? "down" : ""; };
  function reachable() {
    if (life.day.at !== TIN) return [];
    if (life.deep === GROWN) return [{ id: "tin", at: add(TREE.tin, [0, -0.3, 0]), label: "The tin", lead: true, act: () => busily(async () => { await look(add(TREE.tin, [0, -0.3, 0])); sound.once("latch"); say(THREADS.opened); story.openTin(life); keep(); await wait(1.6); s.tree.tin = false; await read("tin"); atWindow(); }) }];
    return grown() ? [{ id: "pear", at: TREE.pear, label: "A pear", lead: story.canPick(life), act: () => busily(async () => { await look(TREE.pear); const light = story.pick(life); keep(); if (light) sound.once("lamp"); say(light ? THREADS.picked(given({ day: light })) : THREADS.eaten); }) }] : [];
  }
  const KERB = [7.4, GROUND + 1.75, -14.6]; // over the road, to get all of it in
  let closer = 0; // how near you're looking at something that's a long way up
  const toTree = () => busily(async () => {
    const first = !life.papers.includes("bark");
    await look(real([0, 1.1, 0.1]));
    sound.once("latch");
    sound.once("creak");
    say("");
    await cut(() => { s.eye = [...KERB]; Object.assign(s, { yaw: yawTo(s.eye, TREE.foot), pitch: 0.27 }); }, 3);
    sound.where({ night: 0, out: 1 });
    home = [s.yaw, 1.2];
    enter("tree", THREADS.outside);
    say(first ? THREADS.grown : THREADS.again);
  });
  function treeSpots() {
    const [x, y, z] = TREE.foot;
    put([
      { id: "bark", at: [x - 0.15, y + 1.55, z - 0.3], label: "The bark", lead: !life.papers.includes("bark"), act: () => busily(async () => { await walk([[9.9, GROUND + 1.75, -5.6]], { yaw: yawTo([9.9, 0, -5.6], TREE.foot), pitch: -0.05, secs: 1.6 }); gainPaper("bark"); await read("bark"); await walk([[...KERB]], { yaw: home[0], pitch: 0.27, secs: 1.4, quietly: true }); }) },
      { id: "up", at: add(TREE.tin, [0, -0.3, 0]), label: life.deep === GROWN ? "A tin" : "The pears", more: life.deep === GROWN ? "high up" : "", act: () => busily(async () => { await walk([s.eye], { yaw: yawTo(s.eye, TREE.tin), pitch: pitchTo(s.eye, TREE.tin), quietly: true }); say(life.deep === GROWN ? THREADS.tin : THREADS.pears); closer = 0.34; await wait(3); closer = 0; }) },
    ]);
    if (panel.hidden) show(el("div", { class: "on-row" }, button("Go back in", () => busily(async () => { home = null; hidePanel(); sound.once("shut"); await cut(() => { s.eye = real([0.2, EYE, 1.2], DOOR); Object.assign(s, { yaw: 0.35, pitch: -0.05 }); }, 3); sound.where({ night: 0, out: 0 }); stand(); }))));
  }
  const awayFromWindow = () => busily(async () => { home = null; enter("room", `${nameOf(s.here.id)}. Arrow keys look around.`); await walk([before.eye], before); });
  function askWall(way) {
    step = "choice";
    put([]);
    say("It’s only lath and plaster. You could have a door through it.");
    const back = () => { step = "room"; hidePanel(); say(""); offer(); };
    show(el("div", { class: "on-row" }, [plainButton("Leave it", back), button("Open it", () => {
      step = "room";
      hidePanel();
      busily(async () => {
        const side = SIDE[way];
        await look(real([clamp(WAYS[side].at[0], -2, 2), 1.3, clamp(WAYS[side].at[1], 0, 5)]));
        openWall(life.day, way);
        sound.once("wall");
        await cut(() => { s.here = roomAt(life.day.at); }, 2);
        prepare();
        keep();
        say("There was a door there once. There is now.");
      });
    })]));
  }

  // ---------- Papers, the telephone and the front door ----------
  const paper = (key) => { const { title } = PAPERS[key]; if (key === "tin") return albumPaper(life); if (key === "bark") return el("div", { class: "on-paper" }, [el("h2", { text: title, tabindex: "-1" }), ...PAPERS.bark.lines.map((text) => el("p", { text })), barkPicture(inBark(life.wish), BARK)]); const lines = key === "orme" && life.under > 2 ? [...PAPERS.orme.lines.slice(0, -1), ...ORME.since, ORME.round, life.late > 2 && ORME.chairs, life.late > 3 && ORME.sat, story.allRight(life) && ORME.whole, story.unhurried(life) && THREADS.space, grown() && THREADS.grew, grown() && THREADS.hung, life.deep >= OPENED && THREADS.wished(theRoom(life.wish.last)), life.deep === SEEN && THREADS.after, PAPERS.orme.lines.at(-1)].filter(Boolean) : PAPERS[key].lines; return el("div", { class: "on-paper" }, [el("h2", { text: title, tabindex: "-1" }), ...lines.map((text) => el("p", { text })), key === "photograph" ? picture(mirrored(life.photo), { label: "The front, with some windows lit" }) : key === "print" ? picture(mirrored(litWindows(life.day)), { label: "The front, as it would be this evening" }) : key === "roof" ? picture(TOWER, { label: "What’s cut into the lead, and which windows are filled in" }) : key.startsWith("sampler-") ? samplerPicture(key) : null]); };
  // Shows a paper over everything, until it's put away.
  const read = (key, done = "Put it away") => hold(paper(key), done);
  const hold = (card, done) => new Promise((put2) => {
    const close = button(done, () => { hidePanel(); root.dataset.step = step; put2(); });
    root.dataset.step = "paper";
    show(card, el("div", { class: "on-row" }, close));
    sound.once("paper");
    card.querySelector("h2").focus({ preventScroll: true });
  });
  const doorstep = () => busily(async () => {
    await look(real([0, 1.1, 0.1]));
    if (!life.step.length) { say("The step’s swept, and there’s nothing on it."); return; }
    sound.once("latch");
    sound.once("creak");
    say("");
    while (life.step.length) {
      const item = story.takeStep(life);
      keep();
      await read(life.papers.includes(`${item}-back`) ? `${item}-back` : item);
      if (KEPT[item]) say(`${KEPT[item]}. ${ABOUT[item]}`);
    }
    sound.once("shut");
  });
  // Where it stops, until there's more of it.
  const asFar = () => new Promise((done) => {
    root.dataset.step = "paper";
    const head = el("h2", { text: HOME.title, tabindex: "-1" });
    show(el("div", { class: "on-paper" }, [head, ...HOME.lines.map((text) => el("p", { text }))]), el("div", { class: "on-row" }, button("Go on", () => { hidePanel(); root.dataset.step = step; done(); })));
    head.focus({ preventScroll: true });
  });
  const phone = () => busily(async () => {
    await look(real(SETS.hall.touch.at));
    const said = story.answerPhone(life);
    keep();
    sound.once("latch");
    await wait(0.6);
    await read(`phone-${said}`, "Hang up");
    sound.once("latch");
    say(""); // it isn't ringing any more
    if (said === "home") await asFar();
  });

  // ---------- Down below ----------
  const homeLit = () => Object.values(life.day.rooms).some((v) => v.right && v.id !== "hall") && Object.values(life.day.rooms).every((v) => !v.right || v.lit || v.id === "hall");
  const cellarNow = () => ({ id: "cellar", cell: CELLAR, doors: "", lamp: late() ? 0 : 1, ...(life.things.includes("lever") ? { lever: homeLit() ? 1 : 0 } : {}), ...(life.papers.includes("crate") ? { down: life.home >= story.OFF ? 1 : 0 } : {}), bells: BOARD.map(({ id, cell, polished }) => ({ cell, polished, size: bigness(id), swing: swungNow().includes(id) ? 1 : 0 })), ajar: life.under && !late() ? 1 : 0 });
  const swungNow = () => (late() ? [swinging(life.night)].filter(Boolean) : life.day.swung);
  const pull = (what2, to, secs = 0.5) => { const from = s.here[what2]; return over(calm.matches ? 0.05 : secs, (t) => { s.here[what2] = lerp(from, to, t); }); };
  const toCellar = () => busily(async () => {
    await look(real([1.95, 1.0, 3.55]));
    sound.once("unlock");
    await stage.need("cellar");
    await wait(0.3);
    await cut(() => { s.here = cellarNow(); s.eye = real([-1.25, EYE, 1.3], CELLAR); s.yaw = 0.55; s.pitch = -0.1; sound.once("step", true); }, 3);
    enter("room", "The cellar. Arrow keys look around.");
    say("The cellar.");
  });
  const bells = () => busily(async () => { await stroll([0.95, EYE, 2.45], { yaw: -QUARTER, pitch: 0 }); const swung = swungNow(); await hold(el("div", { class: "on-paper" }, [el("h2", { text: PEAL.title, tabindex: "-1" }), bellsPicture(swung), ...PEAL.lines.map((text) => el("p", { text })), swung.length ? el("p", { text: PEAL.swinging(swung.map((id) => PLATE[id])) }) : null]), "Step back"); });
  function cellarSpots() {
    const sent = story.inCellar(life);
    const board = life.things.includes("board");
    const tell = (at, words, more = () => {}) => () => busily(async () => { await look(real(at)); more(); keep(); say(words); });
    put([
      { id: "bells", at: real([-1.95, BELLS.low + 1.1, BELLS.z]), label: "The bells", act: bells },
      { id: "plank", at: real([1.95, 1.3, PLANK.z]), label: life.under ? "The door by the cage" : "A door", more: life.under ? "it’s open" : "no handle", act: () => (life.under ? below() : busily(async () => { await stroll([-1.05, EYE, PLANK.z], { yaw: QUARTER, pitch: 0 }); say(ORME.shut); })) },
      { id: "up", at: real([-1.375, 1.4, 4.95]), label: "Back up to the hall", lead: true, act: () => busily(async () => { await look(real([-1.375, 1.2, 4.95])); await cut(() => { s.here = roomAt(DOOR); s.eye = real([0.9, EYE, 1.4], DOOR); s.yaw = 0.9; s.pitch = -0.1; }, 3); stand(); }) },
      { id: "board", at: real([0.4, 1.35, 4.85]), label: "The fuse board", act: () => (board && !life.papers.includes("board") ? busily(async () => { await look(real([0.4, 1.35, 4.85])); say(DOWN.board); sound.once("hum"); life.papers.push("board"); keep(); await wait(2.4); say(DOWN.boardDone); }) : tell([0.4, 1.35, 4.85], board ? DOWN.boardDone : TOUCH.cellar)()) },
      ...(life.things.includes("lever") ? [{ id: "lever", at: real([-0.52, 1.6, 4.85]), label: "The firm’s lever", act: () => busily(async () => { await look(real([-0.52, 1.6, 4.85])); sound.once("latch"); const on2 = story.pullLever(life); keep(); await pull("lever", on2 ? 1 : 0); if (on2 !== null) sound.once("hum"); const n = story.comeHome(life.day); say(on2 === null ? DOWN.leverNone : on2 ? DOWN.leverOn(n) : DOWN.leverOff(n)); }) }] : []),
      { id: "cage", at: real([1.6, 1.2, 3.9]), label: life.papers.includes("crate") ? "The red switch" : "The cage", lead: life.things.includes("envelope") && life.papers.includes("crate") && life.home < story.OFF, act: () => (life.home >= story.OFF ? tell([1.6, 1.2, 3.9], DOWN.done)() : life.things.includes("envelope") && life.papers.includes("crate") ? throwIt() : life.things.includes("cagekey") && !life.papers.includes("crate") ? busily(async () => { await look(real([1.6, 1.2, 3.9])); sound.once("unlock"); await wait(0.6); story.openCage(life); keep(); await read("crate"); s.here = cellarNow(); }) : tell([1.6, 1.2, 3.9], life.papers.includes("crate") ? DOWN.cageOpen : DOWN.cage)()) },
      { id: "shaft", at: real([-1.9, 0.9, 0.82]), label: "The foot of the shaft", act: () => (life.day.carry ? tell([-1.9, 0.9, 0.82], THREADS.under)() : sent.includes("trunk") && !life.papers.includes("trunk") ? busily(async () => { await look(real([-1.9, 0.9, 0.82])); say(DOWN.trunk); await wait(1.2); story.openTrunk(life); keep(); await read("trunk"); }) : tell([-1.9, 0.9, 0.82], sent.includes("accumulator") && !life.papers.includes("board") ? DOWN.accumulator : DOWN.empty)()) },
    ]);
  }
  // SPOILERS. The room beside it.
  const below = () => busily(async () => {
    await stroll([0.9, EYE, PLANK.z], { yaw: QUARTER, pitch: -0.05 });
    await stage.need("keeper");
    sound.once("creak");
    const first = life.under < 2;
    goUnder(life);
    keep();
    await cut(() => { s.here = { id: "keeper", cell: KEEPER, doors: "", lamp: 1, hooked: !life.things.includes("lamp"), potted: life.deep === LEFT }; s.eye = real([-1.25, EYE, 1.6], KEEPER); s.yaw = 0.95; s.pitch = -0.12; sound.once("step", true); }, 3);
    enter("room", "The housekeeper’s room. Arrow keys look around.");
    say(first ? ORME.inside : "The housekeeper’s room.");
  });
  function keeperSpots() {
    const tell = (at, words) => () => busily(async () => { await look(real(at)); say(words); });
    put([
      { id: "out", at: real([-1.95, 1.2, PLANK.z]), label: "Back to the cellar", lead: true, act: () => busily(async () => { await look(real([-1.95, 1.3, PLANK.z])); sound.once("shut"); await cut(() => { s.here = cellarNow(); s.eye = real([0.9, EYE, PLANK.z], CELLAR); s.yaw = -0.7; s.pitch = -0.1; }, 3); enter("room", "The cellar. Arrow keys look around."); say("The cellar."); }) },
      { id: "orme", at: real([0.02, 0.82, 2.62]), label: "The book", act: () => busily(async () => { await look(real([0.02, 0.82, 2.62])); if (!life.papers.includes("orme")) life.papers.push("orme"); keep(); await read("orme"); }) },
      ...(story.unhurried(life) || life.deep ? [{ id: "table", at: real([0.25, 0.95, 2.46]), label: "The table", more: life.day.carry === "pear" ? "there’s room on it" : "", lead: life.day.carry === "pear", act: () => busily(async () => { await look(real([0.25, 0.8, 2.46])); if (!story.leavePear(life)) { say(life.day.carry ? THREADS.big : life.deep === LEFT ? THREADS.there : life.deep ? THREADS.worn : THREADS.table); return; } s.here.potted = true; keep(); sound.once("shut"); say(THREADS.put); }) }] : []),
      { id: "cups", at: real([0.42, 0.8, 2.66]), label: "The cups", act: tell([0.42, 0.8, 2.66], life.late > 3 ? ORME.two : ORME.cups) },
      { id: "hooks", at: real([-1.9, 1.5, 3.35]), label: "The hooks", act: () => busily(async () => { await look(real([-1.9, 1.35, 3.35])); if (!story.borrowLamp(life)) { say(life.things.includes("lamp") ? ORME.hung : ORME.hooks); return; } keep(); sound.once("latch"); s.here.hooked = false; say(`${ORME.borrow} ${ABOUT.lamp}`); }) },
      { id: "calendar", at: real([0.75, 1.72, 4.95]), label: "The calendar", act: tell([0.75, 1.72, 4.95], ORME.calendar(life.things.includes("photograph"))) },
      { id: "fire", at: real([1.8, 0.45, 2.45]), label: "The fire", act: tell([1.8, 0.45, 2.45], ORME.fire) },
    ]);
  }
  const said = (clock) => clockWords(hourOf(clock));
  const throwIt = () => busily(async () => {
    await stroll([0.45, EYE, 3.1], face(real([1.6, 1.45, 3.84])));
    await look(real([1.6, 1.45, 3.84]));
    sound.once("unlock");
    const { came, then } = story.throwSwitch(life);
    keep();
    if (came !== "goes") { await pull("down", 0.16); await pull("down", 0, 0.35); sound.once("shut"); say(came === "missed" ? DOWN.missed(said(life.day.clock), said(then)) : came === "once" ? DOWN.once(said(life.day.clock)) : DOWN.cageOpen); return; }
    await pull("down", 0.16);
    await wait(0.5);
    sound.once("hum");
    pull("down", 0.86, 1.8);
    say(DOWN.again);
    await wait(1.6);
    const off = await new Promise((done) => {
      const ask = el("strong", { text: DOWN.ask, tabindex: "-1" });
      say("");
      show(el("div", { class: "on-what" }, ask), el("div", { class: "on-row" }, [plainButton("Not yet", () => done(false)), button("Turn it off", () => done(true))]));
      ask.focus({ preventScroll: true });
    });
    hidePanel();
    if (!off) { await pull("down", 0, 1.2); sound.once("latch"); say(DOWN.notYet); return; }
    await pull("down", 1, 0.18);
    await turnedOff();
  });
  const well = () => busily(async () => {
    const { day } = life;
    await look(real([-1.9, 1.1, 0.62]));
    const far = shaftFrom(day);
    const from = floorOf(day.at);
    const item = day.carry;
    if (!item) { say(far === -1 ? "You lean in. It goes all the way down, past the ground, and there’s air coming up." : far === from ? "You lean in. There’s a floor just under it, where the next room hasn’t a hatch." : `You lean in. It goes down as far as ${FLOORS[far]}.`); return; }
    if (item === "pear") { say(THREADS.tips); return; }
    sound.once("rope", far === -1 ? from + 1 : from - far);
    await wait(1.4);
    story.send(life);
    keep();
    say(far === -1 ? "It goes down, and down, and there’s a bump a long way under you." : far === from ? "It won’t go down at all. There’s nothing under it to go through." : `It goes down to ${FLOORS[far]} and stops. There’s no hatch under that one. You haul it back up.`);
  });

  // ---------- Doors ----------
  let pick = 0; // where the dial is, and where it's going
  let want = 0;
  let turning = false;
  let at = null; // the door you're at: { way, cell }
  const locked = () => at && offerAt(life.day, at.cell, at.way).locked;
  const swing = (to) => { const from = s.door; return over(calm.matches ? 0.01 : 0.9, (t) => { s.door = lerp(from, to, t); }); };
  const blind = (to) => { const from = s.blind; return over(calm.matches ? 0.01 : 0.7, (t) => { s.blind = lerp(from, to, t); }); };
  const near = () => (canvas.clientWidth > canvas.clientHeight ? -0.08 : -0.37); // enough of the glass and of the dial
  // Which way on each room has, as the map has it.
  const waysOn = (r, to, way) => { const sides = onDial({ rooms: [r] }, to, way)[0].doors; const words = [sides.includes("L") && way !== "R" && "left", sides.includes("R") && way !== "L" && "right", r.doors.includes("U") && beside(to, "U") >= 0 && "up"].filter(Boolean); return words.length ? `Ways on: ${words.join(", ")}` : "No way on"; };

  const toDoor = (way) => busily(async () => {
    say("");
    const side = SIDE[way];
    await stroll(STAND[side].at, { yaw: STAND[side].yaw, pitch: near() });
    await atDoor(way);
  });
  async function atDoor(way) {
    const { day } = life;
    const { at: cell } = day;
    const offer = offerAt(day, cell, way);
    keep();
    at = { way, cell };
    pick = want = 0;
    home = [way === "U" ? Math.PI : STAND[SIDE[way]].yaw, 0.5];
    enter("door", "A green door. There’s a room behind its glass, and a brass dial under it.");
    if (way !== "U") s.way = SIDE[way];
    Object.assign(s, { dialed: true, pointer: 0, dial: { from: 0, to: 0, go: 1 } });
    if (offer.locked) { doorPanel(); say("It’s locked."); return; }
    await lookThrough(offer);
  }
  // The rooms are ready behind it, and then the blind goes up.
  async function lookThrough(offer) {
    say("");
    await need(offer.rooms.map((r) => r.id));
    s.there = { cell: offer.to, from: COME[at.way], rooms: onDial(offer, offer.to, at.way), lamp: 0 };
    doorPanel();
    await blind(1);
  }
  function doorPanel() {
    const { day } = life;
    const offer = offerAt(day, at.cell, at.way);
    const back = plainButton("Step back", stepBack);
    if (offer.locked) {
      const open2 = button(day.keys ? "Unlock for a key" : "You’ve no key", () => busily(async () => { unlock(day, at.cell, at.way); keep(); count(); sound.once("unlock"); await wait(0.5); await lookThrough(offer); }));
      open2.disabled = !day.keys;
      show(el("div", { class: "on-row" }, [back, open2]));
      return;
    }
    const choices = NUMERALS.map((text, i) => el("button", { type: "button", class: "on-turn", role: "radio", "aria-checked": String(i === pick), "aria-label": `Position ${i + 1}`, text, onclick: () => { wake(); sound.begin(); turnTo(i); } }));
    const go = button("Go in", goIn, "on-go");
    const canCall = callable(day, at.cell, at.way, life.clocks).length > 0;
    const both = day.redraws > 0 && canCall;
    const spare = [day.redraws > 0 && plainButton(both ? "Spare dial" : "Hold the spare dial to it", another), canCall && plainButton(both ? "Lodestone" : "Hold the lodestone to it", chooseCall)].filter(Boolean);
    show(el("div", { class: "on-what" }), el("div", { class: "on-dial", role: "radiogroup", "aria-label": "The dial" }, choices), spare.length ? el("div", { class: "on-row" }, spare) : null, el("div", { class: "on-row" }, [back, go]));
    what();
  }
  // What's behind the door now, what it takes and where it goes on to.
  function what() {
    const offer = offerAt(life.day, at.cell, at.way);
    const r = offer.rooms[pick];
    const { cost } = ROOM[r.id];
    const line = panel.querySelector(".on-what");
    if (!line) return;
    line.replaceChildren(el("strong", { text: nameOf(r.id) }), el("span", { text: `${cost ? `${many(cost, "fuse")} to have it. ` : ""}${waysOn(r, offer.to, at.way)}.` }));
    const go = panel.querySelector(".on-go");
    go.disabled = cost > life.day.fuses;
    go.textContent = cost > life.day.fuses ? "Not enough fuses" : cost ? `Go in, for ${many(cost, "fuse")}` : "Go in";
  }
  // One turn at a time. If it's turned again on the way, it carries on to there.
  async function turnTo(next) {
    want = next;
    for (const [i, b] of [...panel.querySelectorAll(".on-turn")].entries()) b.setAttribute("aria-checked", String(i === next));
    if (next === pick && !turning) { what(); return; }
    panel.querySelector(".on-go").disabled = true;
    panel.querySelector(".on-what").replaceChildren();
    if (busy || turning) return; // it's turned as soon as it can be
    busy = true;
    turning = true;
    say("");
    while (want !== pick) {
      const [from, to] = [pick, want];
      const turned = s.pointer;
      sound.once("dial");
      await over(0.3, (t) => { s.pointer = lerp(turned, to, t); });
      pick = to;
      const go = { from, to: from + shortWay(from, to) };
      const settle = () => { s.dial = { from: to, to, go: 1 }; };
      if (calm.matches) await cut(settle);
      else { sound.once("slats", 2.1); await over(2.1, (t) => { s.dial = { ...go, go: t }; }, (t) => t); settle(); }
    }
    turning = false;
    busy = false;
    what();
    const then = waiting;
    waiting = null;
    if (then) busily(then);
  }
  const another = () => busily(async () => {
    const { day } = life;
    sound.once("dial");
    await blind(0);
    const offer = redraw(day, at.cell, at.way);
    keep();
    pick = want = 0;
    Object.assign(s, { pointer: 0, dial: { from: 0, to: 0, go: 1 }, there: null });
    sound.once("slats", 1.4);
    if (offer) await lookThrough(offer);
  });
  // The lodestone: a room that's asked for by name.
  const chooseCall = () => busily(async () => {
    const { day } = life;
    const known = callable(day, at.cell, at.way, life.clocks).sort((a, b) => nameOf(a).replace(/^An? /, "").localeCompare(nameOf(b).replace(/^An? /, "")));
    const head = el("strong", { text: "Which room?", tabindex: "-1" });
    show(el("div", { class: "on-what" }, head), el("div", { class: "on-list", role: "group", "aria-label": "Rooms whose clocks you’ve read" }, known.map((id) => plainButton(nameOf(id).replace(/^An? (.)/, (_, c) => c.toUpperCase()), () => called(id)))), el("div", { class: "on-row" }, button("Never mind", doorPanel)));
    head.focus({ preventScroll: true });
  });
  const called = (id) => busily(async () => {
    const { day } = life;
    hidePanel();
    sound.once("call");
    await blind(0);
    const where = call(day, at.cell, at.way, id, pick);
    keep();
    if (where !== null) pick = want = where;
    Object.assign(s, { pointer: pick, dial: { from: pick, to: pick, go: 1 }, there: null });
    sound.once("slats", 1.4);
    await lookThrough(offerAt(day, at.cell, at.way));
  });
  const stepBack = () => busily(async () => {
    const { way } = at;
    say("");
    home = null;
    if (way === "U") {
      await blind(0);
      await cut(() => { stand({ quiet: true }); s.eye = real(STAND.B.at); s.yaw = Math.PI - 0.5; s.pitch = -0.1; }, 2);
      return;
    }
    await blind(0);
    stand({ quiet: true });
    const [x, , z] = STAND[SIDE[way]].at;
    await walk([real([x * 1.1, EYE, z - 0.7])], { yaw: s.yaw + (way === "R" ? 0.5 : -0.5) * 1, pitch: -0.1 });
  });
  // Through the door and into what's behind it. The day's already been told.
  async function goInto(way) {
    const by = COME[way];
    const cell = s.there.cell;
    sound.once("latch");
    sound.once("creak");
    sound.record(false);
    spinning.record = 0;
    home = null;
    await swing(way === "R" || way === "L" ? 1.5 : 1.45);
    const { at: to, yaw } = INSIDE[by];
    const sill = by === "B" ? real([-1.375, EYE, 4.9], cell) : real([WAYS[by].at[0], EYE, 2.375], cell);
    s.steam = 0;
    await walk([sill, real(to, cell)], { yaw, pitch: -0.12, secs: 2.6, during: later2() });
    swing(0).then(() => { sound.once("shut"); });
    await wait(calm.matches ? 0.05 : 0.9);
    stand();
  }
  const goIn = () => busily(async () => {
    const { way } = at;
    const seen = s.there.rooms[pick];
    const went = goThrough(life.day, way, pick);
    if (!went) { what(); return; }
    if (went.right) newly = { doors: seen.doors, wrong: seen.wrong };
    keep();
    enter("room");
    count();
    say("");
    try { await goInto(way); } finally { newly = null; }
    const { id, took } = life.day.rooms[life.day.at];
    if (!took && !Object.keys(ROOM[id].gives).length) take(life.day);
    if (went.right) await strikes(id, seen);
  });
  // A room that's come to where it belongs. Its clock runs round to the right time and strikes,
  // and if that gives it a door it hadn't, the light dips while it comes.
  async function strikes(id, seen) {
    await look(real(SETS[id].clock.at));
    const [h, m] = seen.wrong;
    await over(calm.matches ? 0.01 : 1.6, (t) => { s.here.wrong = [h * (1 - t), m * (1 - t)]; });
    sound.once("strike");
    const so = story.comeHome(life.day);
    const whole = story.complete(life.day);
    say(whole ? WHOLE : STRUCK[so === 1 ? 0 : 1 + (so % 2)]);
    if (whole) for (let i = 0; i < 4; i++) { await wait(0.7); sound.once("strike"); }
    await wait(calm.matches ? 0.3 : 2.2);
    const now = roomAt(life.day.at);
    if (now.doors !== s.here.doors) await cut(() => { s.here = now; }, 1.5); else s.here = now;
    prepare();
    keep();
  }
  // To a room that's there already, which has nothing on its dial.
  const through = (way) => busily(async () => {
    say("");
    const { at: from, rooms } = house();
    const to = beside(from, way);
    if (!late() && life.day.light < 1 && !rooms[to].right) { say("It’s too dark to go any further."); return; }
    const side = SIDE[way];
    await stage.need(rooms[to].id);
    await stroll(STAND[side].at, { yaw: STAND[side].yaw, pitch: -0.05 });
    s.way = side;
    s.there = { cell: to, from: COME[way], rooms: [roomAt(to)], lamp: rooms[to].lit ? 1 : 0 };
    await onward(way, to);
  });
  // Through to a room that's there, by day or by night.
  async function onward(way, to) {
    const came = late() ? move(life.night, to) : (goTo(life.day, way), null);
    keep();
    count();
    blind(1);
    await goInto(way);
    if (came) await passed(came, true);
  }
  function stairs(up, down) {
    step = "choice";
    put([]);
    const day = house();
    const name = (out) => (out.built ? nameOf(day.rooms[out.to].id) : "");
    const go = (way) => () => { step = indoors(); hidePanel(); climb(way); };
    say(`Up: ${up.built ? name(up) : "a door with a dial"}. Down: ${name(down)}.`);
    show(el("div", { class: "on-row" }, [plainButton("Stay", () => { step = indoors(); hidePanel(); say(""); offer(); }), button("Down", go("D")), button("Up", go("U"))]));
  }
  const climb = (way) => busily(async () => {
    const day = house();
    say("");
    const out = wayOut(day, day.at, way);
    if (!late() && day.light < 1 && !(out.built && day.rooms[out.to].right)) { say("It’s too dark to go any further."); return; }
    if (out.built) await stage.need(day.rooms[out.to].id);
    await stroll(STAND.B.at, { yaw: 0, pitch: -0.05 });
    s.way = "B";
    sound.once("latch");
    sound.once("creak");
    await swing(-1.45);
    await walk([real([-1.375, EYE, 6.2])], { yaw: 0, pitch: way === "U" ? 0.15 : -0.3, secs: 1.3 });
    await cut(async () => {
      for (let i = 0; i < 5; i++) { sound.once("step", i % 2 === 0); await wait(0.24); }
      const lit = out.built && day.rooms[out.to].lit;
      Object.assign(s, { here: null, way: "", door: 0, blind: 0, dialed: !out.built, there: { cell: out.to, from: "B", rooms: out.built ? [roomAt(out.to)] : [], lamp: lit ? 1 : 0 }, yaw: Math.PI, pitch: near() });
      s.eye = add(placeOf(out.to), STAIRS);
    }, 1.6);
    if (!out.built) { await atDoor("U"); return; }
    await onward(way, out.to);
  });
  // A long way off, by the map: every room on the way costs what it always does.
  const goFar = (cell) => busily(async () => {
    if (late()) { await farAtNight(cell); return; }
    const { day } = life;
    const path = pathTo(day, cell);
    if (!path?.length || distances(day).get(cell) > day.light) return;
    say("");
    await stage.need(day.rooms[cell].id);
    await cut(async () => {
      for (const next of path) { const way = ["L", "R", "U", "D"].find((w) => { const out = wayOut(day, day.at, w); return out?.built && out.to === next; }); goTo(day, way); sound.once("step", next % 2 === 0); await wait(0.25); }
      s.here = roomAt(cell);
      s.there = null;
      s.eye = add(placeOf(cell), INSIDE.L.at);
      s.yaw = INSIDE.L.yaw;
      s.pitch = -0.12;
      s.hour = hourNow();
      stand();
    }, 2);
  });

  // ---------- The notebook ----------
  const pages = notebook(sheet, {
    life: () => life, here: () => (SETS[s.here?.id]?.dark ? -1 : house().at),
    walk: (cell) => { shut(); goFar(cell); }, evening: () => { shut(); nightfall(); }, close: () => shut(), paper,
    sound: () => { setSound(!soundOn()); wake(); sound.check(); sound.begin(); return soundOn(); }, soundOn,
  });
  const shut = () => { sheet.hidden = true; sheet.replaceChildren(); book.focus({ preventScroll: true }); offer(); };
  book.addEventListener("click", () => { if (busy) return; wake(); sound.begin(); sound.once("paper"); put([]); pages.open(); });
  on(root, "keydown", (e) => { if (e.key === "Escape" && !sheet.hidden) { e.stopPropagation(); shut(); } });

  // ---------- Evening ----------
  const posts = (t) => { s.posts = LIGHTS.map((_, i) => part(i * 0.13, i * 0.13 + 0.12, t)); };
  const nightAir = (t) => { sound.where({ night: t, out: 0 }); };
  const others = (lit) => { for (const cell of lit) if (cell !== s.here?.cell) s.cells[cell] = [...WARM, 1]; };
  // How much of the picture the whole house needs, whatever shape the screen is.
  const wholeHouse = (high = false) => { const wide = (canvas.clientWidth || 1) / tall(); const all = Math.max(1.02, 2 * Math.atan(0.272 / wide)); if (high && wide <= 1) return { fov: Math.max(1.18, all), pitch: 0.09, end: [0, 0] }; return wide > 1 ? { fov: 0.9, pitch: 0.3, end: [-0.34, 0] } : { fov: all, pitch: 0.17, end: [0, -0.15] }; };
  // With a light on the top floor, the card leaves that in sight as well.
  const topLit = () => Boolean(life.last?.shown.some((cell) => floorOf(cell) === TALL - 1));
  const nightfall = () => busily(async () => {
    const came = story.evening(life);
    keep();
    enter("dusk", "Evening comes.");
    say("");
    hurry = 1;
    sound.record(false);
    const from = s.hour;
    const dusk = (t) => { s.hour = lerp(from, NIGHT, t); s.stars = part(19.6, NIGHT, s.hour); nightAir(t); };
    const view = s.here.id !== "hall" && !SETS[s.here.id].dark;
    if (view) await stroll([0.2, EYE, 1.1], { yaw: Math.PI, pitch: -0.03 });
    if (calm.matches || !view) { await cut(() => dusk(1), 2); } else {
      const gone = over(5.5, dusk);
      await wait(3);
      // You turn to look at the room you've ended up in, and the window's opened behind you.
      sound.once("sash");
      over(2, (t) => { s.window = 1.5 * t; });
      await Promise.all([walk([real([0, 1.62, 0.9])], { yaw: 0, pitch: -0.03, secs: 2.8 }), gone]);
    }
    await outside(came, view);
  });
  async function outside(came, view) {
    enter("out", "The house from outside, with your windows lit.");
    others(came.lit);
    const from = { eye: s.eye, pitch: s.pitch, fov: s.fov, lamp: s.here.lamp };
    const end = wholeHouse();
    sound.where({ night: 1, out: 1 });
    if (life.nights > 1) say("Tap to hurry it along.");
    const back = (t) => {
      // Straight out of the window first, and only then down to the square.
      const down = part(0.1, 1, t);
      s.eye = [lerp(from.eye[0], 0, down), lerp(from.eye[1], -9.3, down), lerp(from.eye[2], -46.5, t)];
      s.pitch = lerp(from.pitch, end.pitch, down);
      s.fov = lerp(from.fov, end.fov, t);
      if (from.lamp) s.here.lamp = lerp(1, 2.3, t);
      s.smoke = part(0.3, 0.7, t);
      s.stars = 1;
    };
    if (calm.matches || !view) { await cut(() => { s.window = view ? 1.5 : 0; s.yaw = 0; back(1); posts(1); }, 2); sound.once("chords"); await wait(3.4); } else {
      sound.once("chords");
      over(9, (t) => { const was = s.posts.filter((v) => v > 0).length; posts(t); if (s.posts.filter((v) => v > 0).length > was) sound.once("post"); }, (t) => part(0.45, 1, t) * 0.9);
      await over(10.5, back);
      posts(1);
      await wait(2.2);
    }
    // And round, to the other one.
    const theirs = (cell) => 45 + cellAt(WIDE - 1 - colOf(cell), floorOf(cell));
    const light = (cells, v) => { for (const cell of cells) s.cells[theirs(cell)] = v > 0 ? [...WARM, v] : null; };
    if (came.answered) light(came.before, 1);
    await walk([[0, -9.3, -36], [0, -9.3, -25.5]], { yaw: Math.PI, pitch: end.pitch, secs: 5, quietly: true });
    await wait(1.2);
    if (came.answered) {
      // They've seen it. Everything goes off and on, twice, and then there's something new.
      for (let i = 0; i < 2; i++) { light(came.before, 0); await wait(0.35); light(came.before, 1); sound.once("answer", i); await wait(0.6); }
      if (!life.home) { await over(1, (t) => light(came.before, 1 - t)); light(came.before, 0); }
      await wait(1);
    }
    if (!(life.home && came.answered)) for (const [i, cell] of came.shows.entries()) {
      sound.once("answer", i % 3);
      await over(0.35, (t) => light([cell], Math.max(0.001, t)));
      await wait(came.shows.length > 16 ? 0.05 : came.shows.length > 6 ? 0.12 : 0.5);
    }
    await wait(came.shows.length ? 1.2 : 2.4);
    if (story.furthest(life)) await overTheRoof(came.third);
    hurry = 1;
    say("");
    finish();
  }

  // SPOILERS. What's behind the one across the square. The first time it's taken slowly.
  const ABOVE = [0, 27, -25.5];
  const thirdLit = () => { const cells = Array(45).fill(0); for (const cell of story.furthest(life)) cells[fromHere(cell)] = 1; return cells; };
  async function overTheRoof(first) {
    const lit = story.furthest(life);
    const from = { eye: s.eye, pitch: s.pitch, fov: s.fov };
    const { pitch, fov } = ending();
    s.third = { cells: Array(45).fill(0), up: 0 };
    const rise = (t) => { s.eye = mix3(from.eye, ABOVE, t); s.pitch = lerp(from.pitch, pitch, t); s.fov = lerp(from.fov, fov, t); };
    if (first) say("");
    if (calm.matches) await cut(() => rise(1), 2); else await over(first ? 7 : 3.4, rise);
    await wait(first ? 1.4 : 0.3);
    for (const [i, cell] of lit.entries()) { sound.once("answer", i % 3); await over(0.35, (t) => { s.third.cells[fromHere(cell)] = t; }); await wait(first ? 0.6 : 0.1); }
    if (!first) { await wait(0.8); return; }
    await wait(1.2);
    // Closer, to who's on the roof of it.
    const low = { eye: s.eye, pitch: s.pitch, fov: s.fov };
    const who = [0, ROOF.y + THIRD.y - 2, THIRD.z - ROOF.chairs[2]];
    const close = (t) => { s.pitch = lerp(low.pitch, pitchTo(s.eye, who), t); s.fov = lerp(low.fov, 0.3, t); };
    sound.once("home");
    if (calm.matches) await cut(() => close(1), 2); else await over(4, close);
    sound.once("chime");
    await over(calm.matches ? 0.05 : 1.6, (t) => { s.third.up = t; });
    say(THREADS.third);
    await wait(3);
    if (calm.matches) await cut(() => close(0), 2); else await over(3, (t) => close(1 - t));
    await wait(0.8);
  }
  // How the last picture of the day is framed.
  const ending = () => { const all = wholeHouse(topLit()); return s.third || story.furthest(life) ? { ...all, pitch: -0.19, end: [all.end[0], 0] } : all; };

  // ---------- SPOILERS: the top of the house ----------
  const windUp = () => busily(async () => {
    const top = homeOf("top");
    await look(real([0.55, 1.5, 4.5]));
    say("");
    sound.once("wind", 3.2);
    const came = story.wind(life);
    keep();
    enter("dusk", "The clock room, as the evening comes.");
    s.here.stopped = s.hour;
    await over(calm.matches ? 0.4 : 3.2, (t) => { s.wound = t; }, (t) => t);
    say("Both of them stop.");
    await wait(2);
    // The evening comes by itself.
    say("");
    const [from, lamp0] = [s.hour, s.here.lamp];
    const dusk = (t) => { s.hour = lerp(from, NIGHT, t); s.stars = part(19.6, NIGHT, s.hour); s.here.lamp = lerp(lamp0, 1, part(0.5, 0.8, t)); nightAir(t); };
    if (calm.matches) await cut(() => dusk(1), 2); else {
      const gone = over(6.5, dusk);
      await wait(1.5);
      await stroll([0.1, EYE, 1.1], { yaw: Math.PI, pitch: -0.03 });
      sound.once("sash");
      over(2, (t) => { s.window = 1.5 * t; });
      await Promise.all([walk([real([0, 1.62, 0.9])], { yaw: 0, pitch: 0.02, secs: 2.8 }), gone]);
    }
    enter("out", "The house from outside.");
    sound.where({ night: 1, out: 1 });
    others(came.lit);
    const end = wholeHouse();
    const begun = { eye: s.eye, pitch: s.pitch, fov: s.fov, lamp: s.here.lamp };
    // Each house lights from the ground up. `side` is 0 for this one and 45 for the other.
    const light = (side, floor, v) => { for (let col = 0; col < WIDE; col++) { const cell = cellAt(col, floor); if (side || cell !== top) s.cells[side + cell] = v > 0 ? [...WARM, v] : null; } };
    const rise = async (side) => { for (let f = 0; f < TALL; f++) { sound.once("floor", f); await over(0.45, (t) => light(side, f, Math.max(0.001, t))); await wait(0.25); } };
    const back = (t) => { const down = part(0.1, 1, t); s.eye = [lerp(begun.eye[0], 0, down), lerp(begun.eye[1], -9.3, down), lerp(begun.eye[2], -46.5, t)]; s.pitch = lerp(begun.pitch, end.pitch, down); s.fov = lerp(begun.fov, end.fov, t); s.here.lamp = lerp(begun.lamp, 2.3, t); s.smoke = part(0.3, 0.7, t); s.stars = 1; posts(part(0.4, 1, t)); };
    if (calm.matches) { await cut(() => { s.window = 1.5; s.yaw = 0; back(1); }, 2); await rise(0); } else {
      const out = over(11, back);
      await wait(4);
      await Promise.all([rise(0), out]);
    }
    await wait(1);
    await walk([[0, -9.3, -36], [0, -9.3, -25.5]], { yaw: Math.PI, pitch: end.pitch, secs: 5, quietly: true });
    await wait(1.4);
    await rise(45);
    await wait(1.6);
    // Then everything goes out, but for one in each.
    sound.once("home");
    const all = Array.from({ length: 45 }, (_, i) => i).filter((cell) => cell !== top);
    await over(2.2, (t) => { for (const cell of all) for (const side of [0, 45]) s.cells[side + cell] = t < 1 ? [...WARM, 1 - t] : null; });
    // And there's somebody in it.
    const near2 = [0, placeOf(top)[1] + 1.2, -SQUARE + 8];
    const low = { eye: s.eye, pitch: s.pitch, fov: s.fov };
    const wide = (canvas.clientWidth || 1) / tall();
    const close = clamp(0.44 / Math.min(1, wide * 1.3), 0.44, 0.8);
    s.across = { cell: top, up: 0, wave: 0 };
    const to = (t) => { s.eye = mix3(low.eye, near2, t); s.pitch = lerp(low.pitch, 0.02, t); s.fov = lerp(low.fov, close, t); };
    if (calm.matches) await cut(() => to(1), 2); else await over(7, to);
    await over(0.9, (t) => { s.across.up = t; });
    await over(4.2, (t) => { s.across.wave = calm.matches ? 0 : t * 3; }, (t) => t);
    await wait(1.4);
    const away = (t) => to(1 - t);
    if (calm.matches) await cut(() => away(1), 2); else await over(4, away);
    s.across = null;
    hurry = 1;
    say("");
    finish();
  });
  // ---------- SPOILERS: what the job sheet asked for ----------
  async function turnedOff() {
    // It's kept from here, and whatever happens next, the morning after it comes.
    story.turnOff(life);
    keep();
    enter("dusk", "The cellar, as everything goes off.");
    say("");
    sound.once("off");
    await over(calm.matches ? 0.3 : 1.6, (t) => { s.here.lamp = 1 - t; });
    await wait(1.2);
    enter("out", "Both houses, from the square.");
    // All of it at once, from above the square, and then floor by floor from the top.
    const end = wholeHouse();
    const show2 = (side, cells, v) => { for (const cell of cells) s.cells[side + cell] = v > 0 ? [...WARM, v] : null; };
    const allOut = async (side, cells) => { for (let f = TALL - 1; f >= 0; f--) { const on2 = cells.filter((c) => floorOf(c) === f); if (!on2.length) continue; sound.once("dark", TALL - 1 - f); await over(0.25, (t) => show2(side, on2, 1 - t)); await wait(0.16); } };
    const every = Array.from({ length: 45 }, (_, i) => i);
    await cut(() => { s.here = null; s.there = null; s.hour = NIGHT; s.stars = 1; s.smoke = 1; s.window = 0; posts(1); show2(0, every, 1); show2(45, every, 1); s.eye = [0, -9.3, -46.5]; Object.assign(s, { yaw: 0, pitch: end.pitch, fov: end.fov }); sound.where({ night: 1, out: 1 }); }, 2);
    await wait(1.4);
    await allOut(0, every);
    await wait(0.6);
    await walk([[0, -9.3, -36], [0, -9.3, -25.5]], { yaw: Math.PI, pitch: end.pitch, secs: 3.6, quietly: true });
    await wait(0.5);
    await allOut(45, every);
    await wait(1.2);
    await over(3, (t) => { s.posts = LIGHTS.map(() => 1 - t); });
    await wait(1.5);
    await reunion();
  }
  // The morning after. Anybody who left in the middle of the night comes back to this.
  async function reunion() {
    const from = s.fade;
    await over(1.4, (t) => { s.fade = from * (1 - t); });
    enter("after", "The square, in the morning.");
    dawn();
    const at2 = [-4.4, GROUND + 0.02, -34.6];
    const low = GROUND + 1.72;
    const turned = (from2) => Math.atan2(from2[0] - at2[0], from2[2] - at2[2]) + Math.PI;
    Object.assign(s, { here: null, hour: 8.4, cloud: 0.1, eye: [0, GROUND + 2, -2.2], yaw: Math.PI, pitch: 0.1, fov: 1.2, smoke: 1, cells: [], figure: { at: at2, yaw: turned([0, 0, -20]), up: 0, wave: 0 } });
    sound.where({ night: 0, out: 1 });
    hurry = 1;
    say(MORNING[0]);
    await over(2.2, (t) => { s.fade = t; });
    await wait(1.6);
    say(MORNING[1]);
    await wait(1.4);
    if (calm.matches) await cut(() => { s.eye = [0, low, -13]; s.pitch = 0.14; }, 2); else await walk([[0, low, -4.5], [0, low, -13]], { yaw: Math.PI, pitch: 0.14, secs: 8 });
    say(MORNING[2]);
    await wait(2.6);
    const near2 = [at2[0] + 0.55, GROUND + 1.66, at2[2] + 4.6];
    const look2 = { yaw: yawTo(near2, [at2[0], 0, at2[2]]), pitch: -0.07 };
    say(MORNING[3]);
    over(1, (t) => { if (s.figure) s.figure.up = t; });
    over(7, (t) => { if (s.figure) s.figure.wave = calm.matches ? 0 : t * 5; }, (t) => t);
    sound.once("home");
    if (calm.matches) await cut(() => { s.eye = near2; Object.assign(s, { ...look2, fov: 0.72 }); }, 2); else {
      const was2 = s.fov;
      await walk([[-1.6, low, -22], near2], { ...look2, secs: 9, during: (t) => { s.fov = lerp(was2, 0.72, t); s.figure.yaw = turned(s.eye); } });
    }
    s.figure.yaw = turned(s.eye);
    await over(0.8, (t) => { s.figure.up = 1 - t; });
    say(MORNING[4]);
    await wait(2.6);
    say("");
    await read("opened", "Fold it up again");
    story.meet(life);
    keep();
    await new Promise((done) => {
      root.dataset.step = "paper";
      const head = el("h2", { text: END.title, tabindex: "-1" });
      show(el("div", { class: "on-paper" }, [head, ...END.lines.map((text) => el("p", { text }))]), el("div", { class: "on-row" }, [plainButton("Leave the house", leave), button("Go back in", () => { hidePanel(); done(); })]));
      head.focus({ preventScroll: true });
    });
    await over(0.8, (t) => { s.fade = 1 - t; });
    await tomorrow();
  }
  function finish() {
    enter("end", "The house across the square, with some of its windows lit.");
    // The house moves over, so that the card doesn't cover what's lit.
    const { end, pitch, fov } = ending();
    const from = [s.yaw, s.pitch, s.fov];
    const to = aside(s.yaw, end[0]);
    over(calm.matches ? 0.01 : 1.4, (t) => { s.yaw = lerp(from[0], to, t); s.pitch = lerp(from[1], pitch + end[1], t); s.fov = lerp(from[2], fov, t); });
    const { last, nights } = life;
    const head = el("h2", { text: `Evening ${nights}`, tabindex: "-1" });
    const [mine, theirs] = [last.lit, last.shown].map(isSewn);
    const sewn = mine && theirs ? "both" : mine ? "mine" : theirs ? "theirs" : "";
    const ran = story.running(life);
    const run = life.deep === OPENED || ran > 2 ? ran : 0;
    const further = story.furthest(life);
    const line = run && life.home !== story.OFF ? THREADS.ends[Math.min(run, 3)] : nights === 1 ? "The job sheet said there was nobody in either of them." : life.home === story.OFF ? "Not one light, in either of them." : sewn && !last.answered ? SEWNUP[sewn] : life.home > story.OFF ? "Somebody’s having supper. Somebody’s practising the piano." : life.home && last.shown.length === 1 && last.lit.length === 1 ? "One window each." : last.answered ? `${life.home ? "She" : "Whoever it is, they"} saw.${last.shown.length ? "" : " And then they put everything out."}` : life.home ? (last.shown.length ? (further ? THREADS.before : "You’ve seen that before.") : "Not one light, in the whole of it.") : life.asked >= story.TOPMOST ? "There’s one light, right at the top." : last.shown.length ? "The same as last night." : "Not one light, in the whole of it.";
    show(el("div", { class: "on-end" }, [
      head,
      el("p", { text: line }),
      fronts(last, further),
      el("div", { class: "on-row" }, [story.canStayUp(life) && plainButton("Stay up", stayUp), button("Sleep", sleep)].filter(Boolean)),
    ]));
    head.focus({ preventScroll: true });
  }
  const sleep = async () => { hidePanel(); busy = true; await over(0.5, (t) => { s.fade = 1 - t; }); await tomorrow(); };

  // ---------- SPOILERS: the night ----------
  const byNight = () => { Object.assign(s, { hand: 1, hour: hourNow(), stars: 1, smoke: 1, posts: LIGHTS.map(() => 1), third: story.furthest(life) ? { cells: thirdLit(), up: 0 } : null }); sound.where({ night: 1, out: 0 }); };
  const stayUp = async () => {
    hidePanel();
    busy = true;
    await over(0.5, (t) => { s.fade = 1 - t; });
    story.stayUp(life);
    keep();
    await stage.need("hall");
    dawn();
    byNight();
    s.eye = real([0.35, EYE, 0.8], DOOR);
    Object.assign(s, { yaw: -0.35, pitch: -0.08 });
    stand({ quiet: true });
    busy = true;
    over(1.6, (t) => { s.fade = t; });
    await walk([real([-0.1, EYE, 1.4])], { yaw: 0.35, pitch: -0.1, secs: 2.4 });
    busy = false;
    say(Object.keys(life.night.rooms).some((cell) => madeHere(life, cell)) ? NIGHTS.made : life.late < 2 ? NIGHTS.first : NIGHTS.again);
    offer();
    canvas.focus({ preventScroll: true });
  };
  // Anybody who left in the middle of it.
  async function backAtNight() {
    byNight();
    const { night } = life;
    if (night.down) { await stage.need("cellar"); s.here = cellarNow(); s.eye = real([-1.25, EYE, 1.3], CELLAR); Object.assign(s, { yaw: 0.55, pitch: -0.1 }); enter("late", "The cellar. Arrow keys look around."); } else { s.eye = add(placeOf(night.at), INSIDE.L.at); Object.assign(s, { yaw: INSIDE.L.yaw, pitch: -0.12 }); stand(); }
    say(night.down ? NIGHTS.cellar : NIGHTS.room(nameOf(s.here.id), night.rooms[night.at].lit));
    over(0.8, (t) => { s.fade = t; });
    busy = false;
    offer();
    canvas.focus({ preventScroll: true });
  }
  function lateSpots() {
    const { night } = life;
    const cell = night.at;
    const list = [];
    const row = (...more) => { if (panel.hidden) show(el("div", { class: "on-row" }, [plainButton("Go to bed", bedtime), ...more])); };
    if (night.down) {
      put([
        { id: "bells", at: real([-1.95, BELLS.low + 1.1, BELLS.z]), label: "The bells", lead: Boolean(swinging(night)), act: bells },
        { id: "plank", at: real([1.95, 1.3, PLANK.z]), label: "The door by the cage", act: () => busily(async () => { await stroll([-1.05, EYE, PLANK.z], { yaw: QUARTER, pitch: 0 }); sound.once("latch"); say(NIGHTS.locked); }) },
        { id: "up", at: real([-1.375, 1.4, 4.95]), label: "Back up to the hall", lead: true, act: () => busily(async () => { await look(real([-1.375, 1.2, 4.95])); const came = downstairs(night, false); keep(); await cut(() => { s.here = roomAt(DOOR); s.eye = real([0.9, EYE, 1.4], DOOR); s.yaw = 0.9; s.pitch = -0.1; s.hour = hourNow(); }, 3); stand(); await passed(came, true); }) },
      ]);
      row(button("Sit and listen", listen));
      return;
    }
    const { id } = night.rooms[cell];
    const doorAt = (side, y = 1.35) => real([clamp(WAYS[side].at[0], -2, 2), y, clamp(WAYS[side].at[1], 0, 5)]);
    const shutUp = (side) => () => busily(async () => { await look(doorAt(side)); sound.once("latch"); say(NIGHTS.wall); });
    for (const way of ["L", "R"]) { const out = wayOut(night, cell, way); if (out) list.push({ id: `door-${way}`, at: doorAt(way), label: out.built ? nameOf(night.rooms[out.to].id) : "A door", lead: out.built, act: out.built ? () => through(way) : shutUp(way) }); }
    const [up, down] = ["U", "D"].map((way) => wayOut(night, cell, way)).map((out) => (out?.built ? out : null));
    if (up || down) list.push({ id: "stairs", at: doorAt("B"), label: "The stairs", more: up && down ? "up or down" : up ? "up" : "down", lead: true, act: () => (up && down ? stairs(up, down) : climb(up ? "U" : "D")) });
    else if (s.here.doors.includes("B")) list.push({ id: "stairs", at: doorAt("B"), label: "The stairs", act: shutUp("B") });
    if (id === "hall") list.push({ id: "service", at: real([1.95, 1.0, 3.55]), label: "The service door", act: () => busily(async () => { await look(real([1.95, 1.0, 3.55])); sound.once("unlock"); await stage.need("cellar"); const came = downstairs(night); keep(); await cut(() => { s.here = cellarNow(); s.eye = real([-1.25, EYE, 1.3], CELLAR); s.yaw = 0.55; s.pitch = -0.1; s.hour = hourNow(); sound.once("step", true); }, 3); enter("late", "The cellar. Arrow keys look around."); await passed(came, true); }) });
    else list.push({ id: "window", at: real([0, 1.5, 0]), label: "The window", act: toWatch });
    list.push({ id: "pull", at: real([PULL[0], PULL[1] - 0.2, 0]), label: "The bell-pull", more: life.plates.includes(id) ? PLATES[PLATE[id]] : "", act: () => busily(async () => { await upTo([-1.2, EYE, 0.95], PULL); notePlate(life, id); keep(); say(NIGHTS.plate(PLATE[id])); }) });
    list.push(...onWalls(id, cell));
    put(list);
    row(button("Wait ten minutes", waitHere));
  }
  // What comes of ten minutes. `arrived` is whether you've just got to where you are, and
  // `first` is anything to be said before the rest.
  async function passed(came, arrived = false, first = []) {
    const { night } = life;
    const mine = night.rooms[night.at];
    if (came.rang >= 0 && night.down) story.noteCall(life, came.rang);
    if (came.company) for (const i of [came.rang, came.rang + CALLS.length]) story.noteCall(life, i);
    keep();
    const words = [...first];
    if (arrived) words.push(night.down ? NIGHTS.cellar : NIGHTS.room(nameOf(mine.id), mine.lit));
    if (came.company) await company(came);
    else {
      if (came.rang >= 0) { words.push(night.down ? NIGHTS.below(PLATE[CALLS[came.rang]]) : NIGHTS.away); sound.once("servant", 1); }
      if (came.late >= 0) { words.push(NIGHTS.late); sound.once("slack"); }
      if (came.near) { words.push(NIGHTS.near[came.near]); sound.once(came.near === "U" || came.near === "D" ? "tread" : "keys"); }
      if (words.length) say(words.join(" "));
      if (came.late >= 0) { await look(real(PULL)); await over(calm.matches ? 0.05 : 1.8, (t) => { s.here.crank = Math.abs(Math.sin(t * 9)) * 0.5 * (1 - t); }, (t) => t); }
    }
    if (came.over) await light();
  }
  // You were there first.
  async function company(came) {
    const { night } = life;
    const n = night.kept.length;
    const was2 = night.rooms[night.at].lit ? 1 : 0;
    s.here.lamp = was2;
    await wait(calm.matches ? 0.1 : 0.7);
    sound.once("lamp");
    // One that's already on dips first.
    await over(calm.matches ? 0.05 : 1.7, (t) => { s.here.lamp = was2 ? 1 - 0.75 * Math.sin(Math.PI * t) : t; });
    await look(real(PULL));
    sound.once("keys");
    await over(calm.matches ? 0.05 : 0.3, (t) => { s.here.crank = t; });
    sound.once("servant", n);
    say(NIGHTS.company(n));
    over(calm.matches ? 0.05 : 0.6, (t) => { if (s.here) s.here.crank = 1 - t; });
    if (!came.all || !story.drawBolt(life)) { await wait(0.3); return; }
    keep();
    await wait(calm.matches ? 1 : 5);
    await walk([s.eye], { pitch: 0.55, quietly: true, secs: 1.4 });
    sound.once("bolt");
    await wait(0.6);
    say(NIGHTS.bolt);
    await wait(calm.matches ? 0.2 : 1.2);
  }
  // Ten minutes go by.
  const tenMinutes = async (secs = 1.3) => { const from = s.hour; const to = hourNow(); await over(calm.matches ? 0.15 : secs, (t) => { s.hour = lerp(from, to, t); }); };
  const waitHere = () => busily(async () => {
    say("");
    const came = move(life.night);
    await tenMinutes();
    s.here = { ...roomAt(life.night.at), ...(came.company ? { lamp: 0 } : {}) };
    await passed(came);
    if (!says.textContent) say(NIGHTS.nothing);
  });
  // Until something rings, or for half an hour if nothing's going to.
  const listen = () => busily(async () => {
    say("");
    const { night } = life;
    const quiet = finished(night);
    let came = null;
    for (let i = 0; !came || (came.rang < 0 && !came.over && !(quiet && i > 2)); i++) { came = move(night); s.here = cellarNow(); await tenMinutes(0.5); }
    s.here = cellarNow();
    await passed(came);
    if (came.rang < 0 && !came.over) say(NIGHTS.quiet);
  });
  async function farAtNight(cell) {
    const { night } = life;
    const path = movesTo(night).way(cell);
    if (!path?.length) return;
    say("");
    await Promise.all(path.map((to) => stage.need(night.rooms[to].id)));
    let came = null;
    let rang = false;
    await cut(async () => {
      for (const to of path) {
        if (came?.rang >= 0) rang = true;
        came = move(night, to);
        sound.once("step", to % 2 === 0);
        await wait(0.25);
        if (came.company || came.late >= 0 || came.over) break;
      }
      s.eye = add(placeOf(night.at), INSIDE.L.at);
      s.yaw = INSIDE.L.yaw;
      s.pitch = -0.12;
      s.hour = hourNow();
      stand();
      if (came.company) s.here.lamp = night.rooms[night.at].lit ? 1 : 0;
    }, 2);
    await passed(came, true, rang ? [NIGHTS.onway] : []);
  }
  // At a window, where it can be seen which room over there has a lamp in it.
  function across() {
    const { night } = life;
    const cell = hers(night);
    s.cells = [];
    s.roof = null;
    if (cell >= 0) s.cells[45 + cell] = [...WARM, 1.2];
    else if (onRoof(night)) s.roof = { company: 1, up: 0 };
    const i = night.out ? -1 : DUE.indexOf(night.beat);
    if (i >= 0) { story.noteCall(life, i + CALLS.length); keep(); }
    return cell >= 0 ? NIGHTS.across(FLOORS[floorOf(cell)], colOf(cell) + 1) : s.roof ? UPTHERE.sits : NIGHTS.dark;
  }
  const toWatch = () => busily(async () => {
    before = { eye: s.eye, yaw: s.yaw, pitch: s.pitch };
    say("");
    const seen = across();
    await stroll([0.33, EYE, 0.72], { yaw: Math.PI, pitch: 0 });
    // The sash goes up, so that there are no bars in the way.
    sound.once("sash");
    await walk([real([0.2, EYE, 0.36])], { secs: 1, quietly: true, during: (t) => { s.hand = Math.max(0.001, 1 - t); s.window = 1.5 * t; } });
    s.hand = 0;
    home = [Math.PI, 0.85];
    enter("watch", NIGHTS.view);
    say(seen);
    watchPanel();
  });
  const watchPanel = () => show(el("div", { class: "on-row" }, [plainButton("Step back", () => busily(fromWatch)), button("Wait ten minutes", () => busily(async () => {
    const { night } = life;
    say("");
    const came = move(night);
    await tenMinutes(0.9);
    const seen = across();
    if (!came.company && came.late < 0 && !came.over) { s.here = roomAt(night.at); await passed(came, false, [seen]); return; }
    await fromWatch();
    s.here = { ...roomAt(night.at), ...(came.company ? { lamp: 0 } : {}) };
    await passed(came);
  }))]));
  async function fromWatch() { home = null; Object.assign(s, { hand: 1, cells: [], roof: null, window: 0 }); say(""); enter("late", `${nameOf(s.here.id)}. Arrow keys look around.`); await walk([before.eye], before); }
  // Asked first, because there's no getting up again.
  function bedtime() {
    if (busy) return;
    step = "choice";
    put([]);
    say("");
    show(el("div", { class: "on-row" }, [plainButton("Stay up", () => { step = "late"; hidePanel(); offer(); }), button("Go to bed now", sleep)]));
  }
  // And that's the night gone.
  async function light() {
    keep();
    await wait(1.5);
    enter("dusk", "It’s getting light.");
    say(NIGHTS.light);
    const from = s.hour;
    await over(calm.matches ? 0.5 : 3, (t) => { s.hour = lerp(from, 30.3, t); s.stars = 1 - t; s.hand = Math.max(0.001, 1 - t); });
    await wait(1.6);
    await over(0.8, (t) => { s.fade = 1 - t; });
    await tomorrow();
  }

  // ---------- SPOILERS: and what's over it ----------
  const overhead = () => busily(async () => {
    const at2 = real(LID);
    await upTo([-0.35, EYE, 1.9], [LID[0], LID[1], LID[2]]);
    await walk([s.eye], { yaw: yawTo(s.eye, at2), pitch: 0.62, quietly: true, secs: 0.6 });
    if (!s.here.open) { sound.once("latch"); say(late() || life.late < 2 ? OVERHEAD.shut : OVERHEAD.day); return; }
    sound.once("latch");
    say(OVERHEAD.open);
    await wait(calm.matches ? 0.6 : 1.8);
    await upThere();
  });
  const OUT = { eye: [0.55, 24.5, 6.5], yaw: Math.PI, pitch: -0.08 };
  const wideOut = () => ((canvas.clientWidth || 1) / tall() > 1 ? 1 : 1.25);
  const notHer = [-ROOF.chairs[0], ROOF.y + 0.9, -SQUARE - ROOF.chairs[2]]; // where to look for somebody over there
  async function upThere() {
    const { night } = life;
    const there = onRoof(night);
    const first = story.goUp(life, there);
    keep();
    const from = { eye: s.eye, yaw: s.yaw, pitch: s.pitch };
    await cut(() => {
      for (let i = 0; i < 4; i++) sound.once("step", i % 2 === 0);
      Object.assign(s, { here: null, there: null, roof: { company: there ? 1 : 0, up: 0 }, cells: [], fov: wideOut(), ...OUT });
      for (const cell of litBy(night)) s.cells[cell] = [...WARM, 1];
      before = from;
      enter("roof", UPTHERE.view);
      sound.where({ night: 1, out: 1 });
      say("");
    }, 3);
    say(`${there ? UPTHERE.sits : sitsOut({ rooms: life.day.rooms }) ? UPTHERE.soon : UPTHERE.nobody}${s.third ? ` ${THREADS.beyond}` : ""}`);
    if (!there) return;
    await wait(calm.matches ? 0.5 : 2.4);
    await wave(first ? UPTHERE.waves : UPTHERE.again);
    if (!first) return;
    await look([ROOF.chairs[0], ROOF.y + 0.5, ROOF.chairs[2]]);
    await read("roof-letter");
    say(`${KEPT.passkey}. ${ABOUT.passkey}`);
    await wait(calm.matches ? 1.5 : 3.4);
    await over(1.6, (t) => { s.eye = mix3(OUT.eye, [0.72, 24.15, 4.1], t); s.yaw = lerp(s.yaw, Math.PI, t); s.pitch = lerp(s.pitch, 0.04, t); });
    say(UPTHERE.stays);
    const hour = s.hour;
    await over(calm.matches ? 1.5 : 9, (t) => { s.hour = lerp(hour, 30.3, t); s.stars = 1 - part(0.5, 1, t); s.hand = Math.max(0.001, 1 - t); }, (t) => t);
    await wait(1.2);
    await over(1, (t) => { s.fade = 1 - t; });
    await tomorrow();
  }
  // Closer, to where somebody's sitting, and back.
  async function wave(words) {
    const from = { yaw: s.yaw, pitch: s.pitch, fov: s.fov, hand: s.hand };
    const to = face(notHer);
    const yaw = nearTurn(from.yaw, to.yaw);
    const go = (t) => Object.assign(s, { yaw: lerp(from.yaw, yaw, t), pitch: lerp(from.pitch, to.pitch, t), fov: lerp(from.fov, 0.17, t), hand: Math.max(0, from.hand * (1 - t * 3)) });
    if (calm.matches) await cut(() => go(1), 1.5); else await over(2.8, go);
    say(words);
    sound.once("chime");
    await over(calm.matches ? 0.05 : 1.1, (t) => { s.roof.up = t; });
    await wait(2.2);
    await over(calm.matches ? 0.05 : 1, (t) => { s.roof.up = 1 - t; });
    if (calm.matches) await cut(() => go(0), 1.5); else await over(2.2, (t) => go(1 - t));
  }
  function roofSpots() {
    const { night } = life;
    const stand2 = () => walk([OUT.eye], { yaw: OUT.yaw, pitch: OUT.pitch, secs: 1.2 });
    put([
      { id: "chairs", at: [ROOF.chairs[0], ROOF.y + 0.6, ROOF.chairs[2]], label: "The chairs", lead: !s.roof.company, act: () => busily(async () => { await stand2(); await look([ROOF.chairs[0], ROOF.y, ROOF.chairs[2]]); if (life.late > 3) say(UPTHERE.sat); else await read("roof"); }) },
      { id: "edge", at: [0.36, ROOF.y, ROOF.from], label: "Over the edge", act: () => busily(async () => { await walk([[1.5, 24.5, 4], [1.5, 24.5, 1.3]], { yaw: Math.PI + 0.1, pitch: -0.5 }); say(UPTHERE.lights(litBy(night).length)); }) },
      ...(s.roof.company ? [{ id: "across", at: notHer, label: "The other roof", lead: true, act: () => busily(async () => { await stand2(); await wave(UPTHERE.again); }) }] : []),
      { id: "down", at: [0.5, ROOF.y + 0.2, ROOF.to], label: "Back down the ladder", lead: true, act: () => busily(async () => { await look([0.5, ROOF.y, ROOF.to]); await cut(() => { Object.assign(s, { ...before, roof: null, cells: [] }); stand(); sound.where({ night: 1, out: 0 }); }, 3); say(NIGHTS.room(nameOf(s.here.id), night.rooms[night.at].lit)); }) },
    ]);
  }

  // ---------- Morning ----------
  async function tomorrow() {
    if (life.home === story.OFF) { busy = true; try { await reunion(); } finally { busy = false; } return; }
    story.morning(life);
    keep();
    await stage.need("hall");
    dawn();
    s.eye = real([0.35, EYE, 0.8], DOOR);
    Object.assign(s, { yaw: -0.35, pitch: -0.02 });
    stand({ quiet: true });
    sound.where({ night: 0, out: 0 });
    busy = true;
    over(1.4, (t) => { s.fade = t; });
    await walk([real([-0.1, EYE, 1.4])], { yaw: 0.35, pitch: -0.08, secs: 2.4 });
    busy = false;
    say(life.number === 1 ? "Drag to look around. Tap a door to go to it." : life.ring ? "The telephone’s ringing." : life.step.length ? "There’s something on the front step." : story.leftOn(life) ? THREADS.kept : life.deep === GROWN && !life.papers.includes("bark") ? THREADS.leaves : life.day.plate ? "There’s something on the hall floor, with a lid on it." : `Day ${life.number}.`);
    offer();
    canvas.focus({ preventScroll: true });
  }
  // A day's light and weather, with nothing going on.
  function dawn() {
    const cloud = life.number === 1 ? 0.05 : cloudOn(dice(life.seed, life.number, "sky")());
    s = { ...still(), wind: calm.matches ? 0 : 1, hour: hourNow(), cloud, fade: 0, fov: s.fov, tree: grown() ? { tin: life.deep === GROWN } : null };
    spinning.globe = 0;
    spinning.record = 0;
  }
  async function begin() {
    cover.hidden = true;
    if (life.time === "before" && !life.number) {
      // The first time of all: what you were sent for.
      enter("start", "The house");
      s.fade = 0;
      if (!life.papers.includes("sheet")) life.papers.push("sheet");
      await read("sheet", "Let yourself in");
      await tomorrow();
      return;
    }
    if (life.time === "night" && life.last) {
      dawn();
      Object.assign(s, { here: roomAt(life.day.at), hour: NIGHT, stars: 1, smoke: 1, eye: [0, -9.3, -25.5], yaw: Math.PI, fade: 1, posts: LIGHTS.map(() => 1) });
      if (s.here.lamp) s.here.lamp = 2.3;
      others(life.last.lit);
      if (story.furthest(life)) Object.assign(s, { eye: [...ABOVE], third: { cells: thirdLit(), up: story.running(life) > 2 ? 1 : 0 } });
      for (const cell of life.last.shown) s.cells[45 + cellAt(WIDE - 1 - colOf(cell), floorOf(cell))] = [...WARM, 1];
      finish();
      fit();
      busy = false;
      return;
    }
    if (!life.day) { await tomorrow(); return; }
    dawn();
    if (late()) { await backAtNight(); return; }
    s.eye = add(placeOf(life.day.at), INSIDE.L.at);
    Object.assign(s, { yaw: INSIDE.L.yaw, pitch: -0.12 });
    stand();
    over(0.8, (t) => { s.fade = t; });
    busy = false;
    offer();
    canvas.focus({ preventScroll: true });
  }

  // ---------- Every picture ----------
  const pace = pacer();
  const way = gate(stage.gl);
  let sharp = 1;
  let was = 0;
  function lensNow() { if (closer) return closer; const shape = canvas.width / canvas.height; return (shape > 1 ? 1.08 : shape > 0.62 ? 1.2 : 1.3) + (step === "door" && shape < 1 ? 0.2 : 0); }
  function fit() {
    const dots = Math.min(window.devicePixelRatio || 1, 2) * sharp;
    const [wide, high] = [canvas.clientWidth, canvas.clientHeight].map((v) => Math.max(1, Math.round(v * dots)));
    if (canvas.width !== wide || canvas.height !== high) { canvas.width = wide; canvas.height = high; }
    if (step === "end") { const { fov, pitch, end } = ending(); Object.assign(s, { fov, yaw: aside(s.yaw, end[0]), pitch: pitch + end[1] }); }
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
    s.carrying = ["room", "window", "door", "paper"].includes(step) && life.day?.carry === "pear";
    place(stage.draw(s));
    way.sent(performance.now());
    canvas.dataset.yaw = s.yaw.toFixed(3);
    const at2 = step === "start" ? "" : clockText(s.hour);
    if (time.textContent !== at2) time.textContent = at2;
  }
  on(document, "visibilitychange", () => { was = 0; });

  fit();
  s.fov = lensNow();
  raf = requestAnimationFrame(frame);
  begin();
  return later;
}
