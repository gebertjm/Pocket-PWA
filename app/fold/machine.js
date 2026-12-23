// The Springworks look (1.19.0): the clockwork behind the Fold board.
//
// Two halves. The physics at the top is pure (no DOM, no clock): an
// escapement and a gear train, stepped by `stepMachine(m, dt)`, and the
// geometry that meshes the gears tooth to tooth. It is unit tested. The
// driver below it builds the gears as images behind the board and turns
// them from requestAnimationFrame, only while the board is on screen, the
// look is Springworks and motion is allowed.
//
// How it moves, like a clock: the balance wheel swings; each time it passes
// the middle, the escapement lets the train advance one step. The train
// doesn't jump there: it follows on an underdamped spring, so each step
// lands with weight, overshoots a little and settles. A beat of a turn is a
// much bigger step; folding is a slam; a lost run jams it.
import { GEAR_SPECS, pitchRadius, artHalf } from "./machine-specs.js";

// ---------- Physics (pure) ----------

export const SPRING = { k: 520, zeta: 0.38 }; // the train's follow: ~0.35s to settle, ~25% overshoot
const MODES = {
  idle: { period: 1.6, amp: 150, tick: 1.6 }, // balance period (s), swing (deg), train step per tick (deg)
  run: { period: 0.9, amp: 230, tick: 3 },
  jammed: { period: 1.6, amp: 0, tick: 0 },
  won: { period: 0.7, amp: 260, tick: 5 },
};

export function createMachine() {
  return { time: 0, mode: "idle", angle: 0, vel: 0, target: 0, phase: 0, amp: MODES.idle.amp, ticks: 0, glow: 0 };
}

// Advance by dt seconds. Returns the new machine and what happened
// ("tick" or "tock" each time the escapement lets go).
export function stepMachine(m, dt) {
  const mode = MODES[m.mode] || MODES.idle;
  const events = [];
  let { time, angle, vel, target, phase, amp, ticks, glow } = m;
  const steps = Math.max(1, Math.ceil(dt / (1 / 120)));
  const h = Math.min(dt, 0.25) / steps;
  const c = 2 * SPRING.zeta * Math.sqrt(SPRING.k);
  for (let i = 0; i < steps; i++) {
    time += h;
    // The balance: its swing eases toward the mode's (a jam lets it die away).
    amp += (mode.amp - amp) * Math.min(1, h * (m.mode === "jammed" ? 1.2 : 2.5));
    const before = Math.floor(phase / Math.PI);
    phase += (2 * Math.PI * h) / mode.period;
    if (Math.floor(phase / Math.PI) !== before && amp > 8) {
      ticks++;
      target += mode.tick;
      events.push(ticks % 2 ? "tick" : "tock");
    }
    // The train follows its target on a damped spring (semi-implicit Euler).
    vel += (SPRING.k * (target - angle) - c * vel) * h;
    angle += vel * h;
    glow = Math.max(0, glow - h * 1.4);
  }
  return { m: { ...m, time, angle, vel, target, phase, amp, ticks, glow }, events };
}

// A step of the train, in degrees of the great wheel: a beat, a slam.
export const kick = (m, deg, glow = 0) => ({ ...m, target: m.target + deg, glow: Math.max(m.glow, glow) });
export const setMode = (m, mode) => (MODES[mode] ? { ...m, mode } : m);
export const balanceAngle = (m) => m.amp * Math.sin(m.phase);

// How a token with mass moves along a chain: slow to start as the chain
// takes up the slack (cubic), then a landing that overshoots about 3% and
// settles back.
export function heavyEase(t) {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  if (t < 0.5) return 4 * t * t * t;
  const c = 1.3;
  const u = 2 * t - 2;
  return 1 + (u * u * ((c + 1) * u + c)) / 2;
}

// The gear train, laid out in a stage w × h pixels. Each gear meshes the
// one before: centres a pitch-radius sum apart, turning the other way at the
// ratio of their teeth, phased so a tooth of one sits in a gap of the other.
// Returns { scale, gears: [{ id, x, y, size, ratio, phase, teeth }], balance }.
export function layoutTrain(w, h) {
  const scale = Math.max(0.4, Math.min(w, h * 1.15) / 360); // art units to px
  const g = [];
  const at = (id, x, y, ratio, phase) => {
    const t = GEAR_SPECS[id].teeth;
    g.push({ id, x, y, size: artHalf(t) * 2 * scale, ratio, phase, teeth: t });
  };
  // The great wheel, low on the left, mostly below the board.
  at("great", w * 0.06, h * 1.02, 1, 0);
  // Then each next gear from the one before, at an angle (degrees, screen).
  const chain = [["wheel", -38], ["third", 8], ["pinion", -62]];
  for (const [id, dir] of chain) {
    const a = g[g.length - 1];
    const tb = GEAR_SPECS[id].teeth;
    const d = (pitchRadius(a.teeth) + pitchRadius(tb)) * scale;
    const rad = (dir * Math.PI) / 180;
    const ratio = -a.ratio * (a.teeth / tb);
    at(id, a.x + d * Math.cos(rad), a.y + d * Math.sin(rad), ratio, meshPhase(a, tb, dir));
  }
  // The mainspring barrel, high on the right, and the escape wheel by the
  // balance, high on the left: both turn with the train.
  const barrel = { id: "barrel", x: w * 0.98, y: h * -0.04, size: artHalf(72) * 2 * scale, ratio: -64 / 72, phase: 0, teeth: 72 };
  const escape = { id: "escape", x: w * 0.36, y: h * 0.05, size: artHalf(15) * 2 * scale, ratio: 64 / 15 / 2, phase: 0, teeth: 15 };
  const balance = { x: w * 0.12, y: h * 0.07, size: 140 * scale, spring: 80 * scale };
  return { scale, gears: [...g, escape, barrel], balance };
}

// The phase (deg) that meshes gear b (tb teeth) with gear a at direction
// `dir`: when a has a tooth pointing at b, b has a gap pointing back.
// Teeth in the art start pointing up (-90°).
export function meshPhase(a, tb, dir) {
  const alpha0 = -90;
  const sb = 360 / tb;
  // a's own angle when its tooth points along dir, then b's angle there.
  const thetaA = a.ratio === 0 ? 0 : (dir - alpha0 - a.phase) / a.ratio;
  const thetaB = dir + 180 - alpha0 - 0.5 * sb;
  const ratio = -a.ratio * (a.teeth / tb);
  return thetaB - ratio * thetaA;
}

// A gear's angle for the great wheel at `angle`.
export const gearAngle = (gear, angle) => gear.phase + gear.ratio * angle;

// ---------- Driver (DOM) ----------

const ART = (name) => new URL(`./art/${name}.svg`, import.meta.url).href;

export function mountWorks(stage, { reduceMotion, onEvents = () => {} }) {
  const works = document.createElement("div");
  works.className = "fsw-works";
  works.setAttribute("aria-hidden", "true");
  const glass = document.createElement("div");
  glass.className = "fsw-glass";
  const lamp = document.createElement("div");
  lamp.className = "fsw-lamp";
  const motes = document.createElement("div");
  motes.className = "fsw-motes";
  for (let i = 0; i < 9; i++) {
    const d = document.createElement("i");
    d.className = `fsw-mote fsw-mote--${i}`;
    motes.append(d);
  }
  // The Regulator style (1.25.0): the Heartspring, turning slowly behind the
  // train. CSS shows it only in that style.
  const heart = document.createElement("div");
  heart.className = "fsw-heartspring";
  heart.setAttribute("aria-hidden", "true");
  stage.prepend(works);
  works.before(heart);
  works.after(glass);
  glass.after(lamp);
  stage.append(motes);
  const fx = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  fx.setAttribute("class", "fsw-fx");
  fx.setAttribute("aria-hidden", "true");
  stage.append(fx);

  const img = (name, cls) => {
    const i = new Image();
    i.src = ART(name);
    i.alt = "";
    i.decoding = "async";
    i.draggable = false;
    i.className = `fsw-part ${cls}`;
    works.append(i);
    return i;
  };
  let layout = null;
  let nodes = [];
  let balance = null;
  let hair = null;
  const build = () => {
    const r = stage.getBoundingClientRect();
    if (!r.width || !r.height) return;
    layout = layoutTrain(r.width, r.height);
    works.replaceChildren();
    nodes = layout.gears.map((g) => {
      const i = img(g.id === "barrel" ? "barrel" : `gear-${g.id}`, `fsw-gear fsw-gear--${g.id}`);
      i.style.setProperty("width", `${g.size}px`);
      i.style.setProperty("height", `${g.size}px`);
      i.style.setProperty("left", `${g.x - g.size / 2}px`);
      i.style.setProperty("top", `${g.y - g.size / 2}px`);
      return { g, i };
    });
    const b = layout.balance;
    balance = img("balance", "fsw-balance");
    hair = img("hairspring", "fsw-hair");
    for (const [el, size] of [[balance, b.size], [hair, b.spring]]) {
      el.style.setProperty("width", `${size}px`);
      el.style.setProperty("height", `${size}px`);
      el.style.setProperty("left", `${b.x - size / 2}px`);
      el.style.setProperty("top", `${b.y - size / 2}px`);
    }
    draw();
  };

  let m = createMachine();
  let raf = 0;
  let last = 0;
  let running = false;
  const draw = () => {
    for (const { g, i } of nodes) i.style.setProperty("transform", `rotate(${gearAngle(g, m.angle).toFixed(2)}deg)`);
    const a = balanceAngle(m);
    balance?.style.setProperty("transform", `rotate(${a.toFixed(1)}deg)`);
    // The hairspring breathes with the swing: it winds and opens a little.
    hair?.style.setProperty("transform", `rotate(${(a * 0.5).toFixed(1)}deg) scale(${(1 + a / 2400).toFixed(3)})`);
    stage.style.setProperty("--sw-glow", m.glow.toFixed(3));
  };
  const frame = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const r = stepMachine(m, dt);
    m = r.m;
    if (r.events.length) onEvents(r.events, m.mode);
    draw();
    raf = requestAnimationFrame(frame);
  };
  const moving = () => !reduceMotion.matches;
  const ro = new ResizeObserver(() => build());
  ro.observe(stage);

  const api = {
    start() {
      if (running) return;
      running = true;
      build();
      if (!moving()) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    },
    stop() {
      running = false;
      cancelAnimationFrame(raf);
    },
    mode(name) {
      m = setMode(m, name);
      if (name === "idle") m = { ...m, amp: Math.max(m.amp, 60) };
    },
    // A beat of the preview: a big step, harder when things arrive.
    beat(weight = 1) {
      m = kick(m, 10 + 6 * weight, 0.25 + 0.15 * weight);
      if (weight > 1) shake(1.6);
    },
    // Winding before a run: three ratchet clicks of the barrel.
    wind(clicks, done) {
      if (!moving() || !running) return done();
      let k = 0;
      const step = () => {
        m = kick(m, -7);
        onEvents(["ratchet"], m.mode);
        stage.classList.remove("is-winding");
        void stage.offsetWidth;
        stage.classList.add("is-winding");
        if (++k < clicks) setTimeout(step, 130);
        else setTimeout(() => { stage.classList.remove("is-winding"); done(); }, 160);
      };
      step();
    },
    // A fold: the press comes down. Sparks fly from (x, y) in board units.
    slam(x, y, { gold = false } = {}) {
      m = kick(m, 26, 1);
      shake(5);
      if (moving()) sparks(x, y, gold ? 26 : 16, gold);
    },
    result(kind) {
      if (kind === "won") {
        m = setMode(kick(m, 120, 1), "won");
        shake(3);
        setTimeout(() => api.mode("idle"), 2600);
      } else if (kind === "lost") {
        // The mainspring lets go: a lurch back, then the works stop.
        m = setMode(kick(m, -40, 0.6), "jammed");
        shake(7);
      } else if (kind === "missed") shake(2.5);
      else m = kick(m, 14, 0.4);
    },
    // The fx layer shares the board's viewBox, so sparks land on parts.
    viewBox(vb) {
      fx.setAttribute("viewBox", vb);
    },
    destroy() {
      api.stop();
      ro.disconnect();
      works.remove();
      heart.remove();
      glass.remove();
      lamp.remove();
      motes.remove();
      fx.remove();
    },
  };

  // A shake of the whole stage: a few decaying, random jolts.
  function shake(px) {
    if (!moving()) return;
    const frames = [];
    for (let i = 0; i < 7; i++) {
      const k = px * (1 - i / 7) ** 1.6;
      frames.push({ transform: `translate(${((Math.random() * 2 - 1) * k).toFixed(2)}px, ${((Math.random() * 2 - 1) * k).toFixed(2)}px)` });
    }
    frames.push({ transform: "translate(0, 0)" });
    stage.animate(frames, { duration: 320 + px * 30, easing: "ease-out" });
  }

  function sparks(x, y, n, gold) {
    const NS = "http://www.w3.org/2000/svg";
    for (let i = 0; i < n; i++) {
      const s = document.createElementNS(NS, "line");
      const len = 8 + Math.random() * 12;
      s.setAttribute("class", `fsw-spark${gold ? " is-gold" : ""}`);
      s.setAttribute("x1", "0");
      s.setAttribute("y1", "0");
      s.setAttribute("x2", String(len));
      s.setAttribute("y2", "0");
      fx.append(s);
      const a = Math.random() * Math.PI * 2;
      const v = 60 + Math.random() * 120;
      const dx = Math.cos(a) * v;
      const dy = Math.sin(a) * v;
      const deg = (a * 180) / Math.PI;
      // Thrown out, then pulled down: gravity bends the path.
      const anim = s.animate([
        { transform: `translate(${x}px, ${y}px) rotate(${deg}deg)`, opacity: 1 },
        { transform: `translate(${x + dx * 0.6}px, ${y + dy * 0.6 + 8}px) rotate(${deg + 20}deg)`, opacity: 0.9, offset: 0.45 },
        { transform: `translate(${x + dx}px, ${y + dy + 46}px) rotate(${deg + 60}deg)`, opacity: 0 },
      ], { duration: 620 + Math.random() * 480, easing: "cubic-bezier(.15,.7,.4,1)" });
      anim.onfinish = () => s.remove();
    }
    const ring = document.createElementNS(NS, "circle");
    ring.setAttribute("class", `fsw-flash${gold ? " is-gold" : ""}`);
    ring.setAttribute("cx", String(x));
    ring.setAttribute("cy", String(y));
    ring.setAttribute("r", "30");
    fx.append(ring);
    ring.animate([{ opacity: 0.9, transform: "scale(.4)" }, { opacity: 0, transform: "scale(2.4)" }], { duration: 600, easing: "ease-out" }).onfinish = () => ring.remove();
  }

  return api;
}
