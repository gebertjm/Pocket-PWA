// Plays what tune.js says, while a boat is on screen and Sound is on. There's one tune at a
// time. It keeps quiet while the app is out of sight, and takes itself apart when it's stopped.
import { audioContext } from "../game/audio.js";
import { soundOn } from "../quiet/ring.js";
import { BEAT, beat, heard } from "./tune.js";

const AHEAD = 0.4; // seconds of tune made ready, so a busy moment doesn't leave a gap
const EVERY = 120; // milliseconds between looking whether more is needed
const LOUD = 1.5;
const hz = (note) => 440 * 2 ** ((note - 69) / 12);

let kind = null; // what's playing, or null
let boat = {}; // who's aboard, which crossing it is and how it leans
let rig = null; // everything that's sounding, once a tap has let the phone play
let timer = 0;
let ending = 0;

// ---------- Putting it together ----------
function build(ctx) {
  const out = ctx.createGain();
  const cap = ctx.createDynamicsCompressor();
  const tune = ctx.createGain();
  out.gain.value = LOUD;
  cap.threshold.value = -10;
  cap.ratio.value = 8;
  tune.connect(out).connect(cap).connect(ctx.destination);
  const noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  // The water: soft noise that swells and falls, slowly and never quite in step.
  const sea = ctx.createGain();
  sea.gain.value = 0;
  const wash = ctx.createBiquadFilter();
  wash.type = "lowpass";
  wash.frequency.value = 900;
  const swell = ctx.createGain();
  swell.gain.value = 0.6;
  const run = ctx.createBufferSource();
  run.buffer = noise;
  run.loop = true;
  run.connect(wash).connect(swell).connect(sea).connect(out);
  const always = [run];
  for (const [rate, much] of [[0.13, 0.28], [0.31, 0.16]]) {
    const slow = ctx.createOscillator();
    const by = ctx.createGain();
    slow.frequency.value = rate;
    by.gain.value = much;
    slow.connect(by).connect(swell.gain);
    always.push(slow);
  }
  for (const source of always) source.start();
  return { ctx, out, cap, tune, noise, sea, wash, always, count: 0, when: ctx.currentTime + 0.15, hush: 0 };
}

// ---------- Voices ----------
// Everything here starts at `t` and goes to `to`, the tune or straight out.
function shape(t, secs, loud, to, { rise = 0.006, hold = 0 } = {}) {
  const g = rig.ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(loud, t + rise);
  if (hold) g.gain.setValueAtTime(loud, t + rise + hold);
  g.gain.exponentialRampToValueAtTime(0.0001, t + secs);
  g.connect(to);
  return g;
}
function osc(type, from, t, secs, slide, into) {
  const o = rig.ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + secs);
  o.connect(into);
  o.start(t);
  o.stop(t + secs + 0.03);
  return o;
}
function filter(type, f, q, into) {
  const b = rig.ctx.createBiquadFilter();
  b.type = type;
  b.frequency.value = f;
  b.Q.value = q;
  b.connect(into);
  return b;
}
const tone = (f, t, secs, loud, to, { type = "sine", slide = 0, ...rest } = {}) => osc(type, f, t, secs, slide, shape(t, secs, loud, to, rest));
function hiss(t, secs, loud, to, { type = "bandpass", from = 900, slide = 0, q = 0.8, ...rest } = {}) {
  const b = filter(type, from, q, shape(t, secs, loud, to, rest));
  if (slide) { b.frequency.setValueAtTime(from, t); b.frequency.exponentialRampToValueAtTime(slide, t + secs); }
  const s = rig.ctx.createBufferSource();
  s.buffer = rig.noise;
  s.loop = true;
  s.connect(b);
  s.start(t, Math.random() * 3);
  s.stop(t + secs + 0.03);
}

const VOICES = {
  pluck(t, to, { note, loud }) {
    tone(hz(note), t, 1.1, loud, to, { type: "triangle" });
    tone(hz(note) * 2, t, 0.5, loud * 0.45, to);
    tone(hz(note) * 4, t, 0.22, loud * 0.2, to);
  },
  bell(t, to, { note, loud, secs = 1.6 }) { for (const [times, much] of [[1, 1], [2.76, 0.32], [5.4, 0.12]]) tone(hz(note) * times, t, secs / Math.sqrt(times), loud * much, to); },
  fiddle(t, to, { note, secs, loud }) {
    const g = shape(t, secs + 0.08, loud, to, { rise: Math.min(0.09, secs * 0.3), hold: secs * 0.55 });
    const string = osc("sawtooth", hz(note), t, secs + 0.08, 0, filter("lowpass", 2100, 0.6, filter("peaking", 900, 1, g)));
    const shake = rig.ctx.createGain();
    shake.gain.setValueAtTime(0, t);
    shake.gain.linearRampToValueAtTime(hz(note) * 0.007, t + Math.min(0.45, secs));
    shake.connect(string.frequency);
    osc("sine", 5.4, t, secs + 0.08, 0, shake);
  },
  honk(t, to, { loud }) { osc("sawtooth", 350, t, 0.24, 262, filter("bandpass", 880, 2.2, shape(t, 0.24, loud * 2, to, { rise: 0.02, hold: 0.09 }))); },
  bleat(t, to, { hz: f, loud, secs }) {
    const shiver = rig.ctx.createGain();
    shiver.gain.value = 0.55;
    shiver.connect(filter("bandpass", 1150, 1.6, shape(t, secs, loud * 2, to, { rise: 0.03, hold: secs * 0.5 })));
    const by = rig.ctx.createGain();
    by.gain.value = 0.42;
    by.connect(shiver.gain);
    osc("sine", 11, t, secs, 0, by);
    osc("sawtooth", f, t, secs, f * 0.82, shiver);
  },
  meow(t, to, { hz: f, loud, secs }) {
    const mouth = filter("bandpass", 900, 1.5, shape(t, secs, loud * 2, to, { rise: 0.08, hold: secs * 0.4 }));
    mouth.frequency.setValueAtTime(800, t);
    mouth.frequency.linearRampToValueAtTime(1500, t + secs * 0.4);
    mouth.frequency.linearRampToValueAtTime(700, t + secs);
    const o = osc("sawtooth", f, t, secs, 0, mouth);
    o.frequency.linearRampToValueAtTime(f * 1.4, t + secs * 0.35);
    o.frequency.linearRampToValueAtTime(f * 0.85, t + secs);
  },
  snore(t, to, { loud }) {
    osc("sawtooth", 46, t, 0.95, 62, filter("lowpass", 1000, 1, shape(t, 0.95, loud, to, { rise: 0.45, hold: 0.2 })));
    tone(1150, t + 1.15, 0.6, loud * 0.16, to, { slide: 860, rise: 0.12 });
  },
  whistle: (t, to, { note, secs, loud }) => tone(hz(note), t, secs, loud, to, { rise: 0.03, hold: secs * 0.5 }),
  tick: (t, to, { loud, hz: f }) => hiss(t, 0.05, loud, to, { from: f, q: 1.2 }),
  shush: (t, to, { loud }) => hiss(t, 0.3, loud, to, { from: 3800, q: 1.4, rise: 0.1 }),
  knock(t, to, { loud, hz: f }) {
    tone(f, t, 0.16, loud, to, { slide: f * 0.5 });
    tone(f * 4.2, t, 0.07, loud * 0.28, to, { slide: f * 2.6 }); // for a phone's speaker, which has no low notes
    hiss(t, 0.05, loud * 0.5, to, { from: 500 + f * 5 });
  },
  creak: (t, to, { loud, hz: f }) => osc("sawtooth", f * 0.35, t, 0.42, f * 0.5, filter("bandpass", f * 3.4, 5, shape(t, 0.42, loud * 3, to, { rise: 0.12 }))),
  plink: (t, to, { note, loud }) => tone(hz(note), t, 0.2, loud, to, { slide: hz(note) * 1.9 }),
  drop(t, to, { note }) { VOICES.plink(t, to, { note, loud: 0.26 }); VOICES.plink(t + 0.07, to, { note: note + 7, loud: 0.1 }); },
  coin(t, to, { step }) { tone(hz(91 + step), t, 0.3, 0.05, to); tone(hz(98 + step), t + 0.045, 0.34, 0.045, to); },
  splash(t, to, { loud, secs }) {
    hiss(t, secs, loud, to, { slide: 1700, from: 500, q: 0.5, rise: secs * 0.3 });
    hiss(t + secs * 0.3, secs, loud * 0.8, to, { type: "highpass", from: 2400, q: 0.3, rise: 0.05 });
  },
  swell: (t, to) => hiss(t, 0.7, 0.16, to, { type: "lowpass", from: 180, slide: 700, rise: 0.55 }),
  sorry: (t, to, { note, secs, falls }) => tone(hz(note), t, secs, 0.13, to, { type: "triangle", slide: falls ? hz(note - 2) : 0, rise: 0.04, hold: 0.1 }),
  horn(t, to) { for (const [f, loud] of [[87.3, 0.13], [174.6, 0.07], [261.6, 0.06], [349.2, 0.05]]) tone(f, t, 2.6, loud, to, { rise: 0.5, hold: 1.2 }); },
};
const play = (notes, t, to) => { for (const note of notes) VOICES[note.play](t + note.at, to, note); };

// ---------- Keeping it going ----------
function tick() {
  if (!rig) {
    const ctx = audioContext();
    if (!ctx) return; // no tap yet, or the phone is using the sound for something else
    rig = build(ctx);
    settle();
  }
  const { ctx } = rig;
  if (ctx.state !== "running") return;
  if (rig.when < ctx.currentTime) rig.when = ctx.currentTime + 0.05;
  for (; rig.when < ctx.currentTime + AHEAD; rig.when += BEAT) {
    const notes = beat(kind, rig.count, boat);
    rig.count += 1;
    if (rig.when >= rig.hush) play(notes, rig.when, rig.tune);
  }
}
// The water is louder and brighter the rougher it is.
function settle() {
  if (!rig) return;
  const { sea, wash, ctx } = rig;
  const { crossing = 0 } = boat;
  sea.gain.setTargetAtTime((kind === "water" ? 0.3 : 0.12) * (1 + crossing * 0.3), ctx.currentTime, 0.4);
  wash.frequency.setTargetAtTime(850 + crossing * 220, ctx.currentTime, 0.6);
}
function quiet() {
  clearInterval(timer);
  timer = 0;
  if (!rig) return;
  const { ctx, out, cap, always } = rig;
  rig = null;
  out.gain.setTargetAtTime(0, ctx.currentTime, 0.06);
  for (const source of always) source.stop(ctx.currentTime + 0.5);
  setTimeout(() => cap.disconnect(), 600); // and everything still to be played with it
}
function begin() {
  quiet();
  timer = setInterval(tick, EVERY);
  tick();
}
const seen = () => { if (document.hidden) quiet(); else if (kind) begin(); };

// ---------- For the game ----------
// `id` is one of SOUNDS. Nothing plays before the first tap, which `wake` in ring.js waits for.
export function start(id) {
  stop();
  if (!soundOn()) return;
  kind = id;
  document.addEventListener("visibilitychange", seen);
  if (!document.hidden) begin();
}
export function stop() {
  clearTimeout(ending);
  document.removeEventListener("visibilitychange", seen);
  kind = null;
  boat = {};
  quiet();
}
// The night as it is now.
export function follow(g) {
  const aboard = {};
  for (const { kind: who } of g.boat.who) aboard[who] = (aboard[who] ?? 0) + 1;
  boat = { aboard, crossing: Math.min(2, g.crossing), lean: g.boat.lean };
  settle();
}
export function hear(what, more) {
  if (!timer) return;
  tick();
  if (!rig || rig.ctx.state !== "running") return;
  const t = rig.ctx.currentTime + 0.02;
  const { notes, room, lost } = heard(what, more);
  if (room) { // the tune makes way
    const { gain } = rig.tune;
    gain.cancelScheduledValues(t);
    gain.setTargetAtTime(lost ? 0 : 0.35, t, 0.05);
    gain.setTargetAtTime(1, t + room, 0.35);
  }
  if (lost) rig.hush = t + room;
  play(notes, t, rig.out);
}
// One thing by itself, away from the boat, with the sea around it.
export function once(what) {
  start("still");
  if (!kind) return;
  hear(what);
  ending = setTimeout(stop, 4500);
}
// A few bars, with a boatful, to choose by.
export function sample(id) {
  start(id);
  if (!kind) return;
  boat = { aboard: { fiddler: 2, smith: 1, goose: 1, twin: 2, sleeper: 1, clerk: 1, gambler: 1 }, crossing: id === "water" ? 1 : 0, lean: 2 };
  settle();
  ending = setTimeout(stop, BEAT * 24 * 1000);
}
