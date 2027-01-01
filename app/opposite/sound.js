// What the house sounds like, made as it's played (no audio files). Nothing in the game can be
// heard that can't also be seen. It keeps quiet while the app is out of sight.
import { audioContext } from "../game/audio.js";
import { soundOn } from "../quiet/ring.js";

const LOUD = 0.9;
const hz = (note) => 440 * 2 ** ((note - 69) / 12);

let rig = null; // everything that's sounding, once a tap has let the phone play
let wanted = false;
let air = { night: 0, out: 0 }; // how late it is, and how far outside you are
let turning = null; // the gramophone

function build(ctx) {
  const out = ctx.createGain();
  const cap = ctx.createDynamicsCompressor();
  out.gain.value = 0;
  out.gain.linearRampToValueAtTime(LOUD, ctx.currentTime + 0.8);
  cap.threshold.value = -12;
  cap.ratio.value = 6;
  out.connect(cap).connect(ctx.destination);
  const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  // A hall to hear it in: noise that dies away over a second and a half.
  const hall = ctx.createConvolver();
  const tail = ctx.createBuffer(2, ctx.sampleRate * 1.6, ctx.sampleRate);
  for (const side of [0, 1]) { const d = tail.getChannelData(side); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.4; }
  hall.buffer = tail;
  const wet = ctx.createGain();
  wet.gain.value = 0.22;
  hall.connect(wet).connect(out);

  // The air: a low hush indoors that opens up outside, and stirs a little.
  const hush = ctx.createBufferSource();
  hush.buffer = noise;
  hush.loop = true;
  const dull = ctx.createBiquadFilter();
  dull.type = "lowpass";
  dull.frequency.value = 240;
  const breeze = ctx.createGain();
  breeze.gain.value = 0.05;
  const stir = ctx.createOscillator();
  const by = ctx.createGain();
  stir.frequency.value = 0.11;
  by.gain.value = 0.018;
  stir.connect(by).connect(breeze.gain);
  hush.connect(dull).connect(breeze).connect(out);
  hush.start();
  stir.start();
  return { ctx, out, cap, hall, noise, dull, breeze, always: [hush, stir] };
}

// ---------- Voices ----------
function shape(t, secs, loud, { rise = 0.004, hold = 0, hall = 0.6, to = rig.out } = {}) {
  const g = rig.ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, loud), t + rise);
  if (hold) g.gain.setValueAtTime(loud, t + rise + hold);
  g.gain.exponentialRampToValueAtTime(0.0001, t + secs);
  g.connect(to);
  if (hall) { const s = rig.ctx.createGain(); s.gain.value = hall; g.connect(s).connect(rig.hall); }
  return g;
}
function tone(f, t, secs, loud, { type = "sine", slide = 0, low = 0, ...rest } = {}) {
  const o = rig.ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + secs);
  let into = shape(t, secs, loud, rest);
  if (low) { const b = rig.ctx.createBiquadFilter(); b.type = "lowpass"; b.frequency.value = low; b.connect(into); into = b; }
  o.connect(into);
  o.start(t);
  o.stop(t + secs + 0.03);
  return o;
}
function hiss(t, secs, loud, { type = "bandpass", from = 900, slide = 0, q = 1, ...rest } = {}) {
  const b = rig.ctx.createBiquadFilter();
  b.type = type;
  b.Q.value = q;
  b.frequency.setValueAtTime(from, t);
  if (slide) b.frequency.exponentialRampToValueAtTime(slide, t + secs);
  b.connect(shape(t, secs, loud, rest));
  const s = rig.ctx.createBufferSource();
  s.buffer = rig.noise;
  s.loop = true;
  s.connect(b);
  s.start(t, Math.random() * 2);
  s.stop(t + secs + 0.03);
}
const knock = (t, loud, f = 190) => { tone(f, t, 0.09, loud, { slide: f * 0.6 }); hiss(t, 0.035, loud * 0.8, { from: f * 7, q: 0.8 }); };
const bell = (t, note, loud, secs = 2.6, rest = {}) => { for (const [times, much] of [[1, 1], [2.01, 0.3], [3.02, 0.14], [5.4, 0.05]]) tone(hz(note) * times, t, secs / Math.sqrt(times), loud * much, rest); };

const VOICES = {
  tick: (t, tock) => { tone(tock ? 1500 : 1900, t, 0.03, 0.02, { hall: 0.3 }); hiss(t, 0.02, 0.03, { from: tock ? 2400 : 3000, q: 3, hall: 0.3 }); },
  step: (t, left) => { tone(left ? 92 : 104, t, 0.11, 0.16, { slide: 55 }); hiss(t, 0.06, 0.035, { from: left ? 520 : 640, q: 0.7 }); },
  dial: (t) => { for (let i = 0; i < 4; i++) { hiss(t + i * 0.075, 0.03, 0.1, { from: 2600, q: 4 }); tone(740, t + i * 0.075, 0.03, 0.03); } knock(t + 0.34, 0.26, 150); },
  // The room turning over: a slat at a time, and then whatever stands in it.
  slats: (t, secs) => {
    for (let i = 0; i < 34; i++) { const at = t + (i / 34) ** 1.1 * secs * 0.86; hiss(at, 0.05, 0.05 + Math.random() * 0.04, { from: 700 + Math.random() * 900, q: 2.5 }); tone(150 + Math.random() * 130, at, 0.06, 0.05); }
    hiss(t, secs, 0.05, { from: 180, slide: 320, q: 0.6, rise: 0.4, hold: secs * 0.4 });
    for (const [at, f] of [[0.66, 96], [0.74, 80], [0.83, 104], [0.9, 72]]) knock(t + secs * at, 0.3, f);
  },
  latch: (t) => { knock(t, 0.14, 420); knock(t + 0.07, 0.1, 300); },
  creak: (t) => { tone(210, t + 0.1, 0.9, 0.022, { type: "sawtooth", slide: 330, low: 900, rise: 0.2, hold: 0.3 }); tone(317, t + 0.25, 0.7, 0.012, { type: "sawtooth", slide: 250, low: 1200, rise: 0.2, hold: 0.2 }); },
  shut: (t) => { knock(t, 0.34, 110); knock(t + 0.05, 0.12, 380); },
  lamp: (t) => { hiss(t, 0.02, 0.2, { from: 3200, q: 2 }); knock(t + 0.012, 0.16, 520); tone(100, t + 0.05, 1.4, 0.012, { rise: 0.3, hold: 0.5 }); },
  sash: (t) => { knock(t, 0.16, 260); hiss(t + 0.1, 1.6, 0.09, { from: 300, slide: 900, q: 0.5, rise: 0.6, hold: 0.3 }); },
  post: (t) => { hiss(t, 0.03, 0.14, { from: 3600, q: 3 }); tone(1320, t + 0.02, 0.5, 0.035); },
  globe: (t) => { for (let i = 0, at = 0; i < 26; i++, at += 0.05 + i * 0.006) hiss(t + at, 0.02, 0.24 * (1 - i / 30), { from: 1700, q: 5 }); },
  kettle: (t) => { hiss(t, 7, 0.05, { from: 500, slide: 2600, q: 0.7, rise: 3, hold: 2.4 }); for (const f of [1180, 1480]) tone(f, t + 3.4, 3.6, 0.011, { slide: f * 1.06, rise: 1.2, hold: 1.2 }); },
  // Our house lit: four slow chords, each let go as the next one comes.
  chords: (t) => {
    [[38, 57, 62, 65, 69], [34, 58, 62, 65, 72], [41, 57, 60, 65, 69], [36, 55, 64, 67, 74]].forEach((notes, i) => {
      for (const n of notes) { tone(hz(n), t + i * 2.9, 4.6, 0.032, { type: "triangle", low: 1400, rise: 1.3, hold: 1.5, hall: 1 }); tone(hz(n) * 1.003, t + i * 2.9, 4.6, 0.012, { type: "sawtooth", low: 700, rise: 1.7, hold: 1.1, hall: 1 }); }
      bell(t + i * 2.9 + 1.2, notes[4] + 12, 0.03, 2.6, { hall: 1 });
    });
  },
  ring: (t) => { for (const at of [0, 0.45]) for (let i = 0; i < 9; i++) for (const f of [1320, 1660]) tone(f, t + at + i * 0.04, 0.07, 0.05, { type: "triangle", hall: 0.8 }); },
  unlock: (t) => { hiss(t, 0.05, 0.12, { from: 3000, q: 5 }); knock(t + 0.18, 0.2, 620); knock(t + 0.34, 0.3, 240); },
  wall: (t) => { for (const [at, f] of [[0, 120], [0.3, 100], [0.62, 84]]) { knock(t + at, 0.4, f); hiss(t + at, 0.3, 0.12, { from: 600, q: 0.5 }); } hiss(t + 0.8, 1.2, 0.08, { from: 1400, slide: 400, q: 0.4, rise: 0.05 }); },
  rope: (t, far) => { for (let i = 0; i < 4 + far * 3; i++) { hiss(t + i * 0.22, 0.14, 0.07, { from: 420 + (i % 2) * 120, q: 3 }); } knock(t + 0.4 + (4 + far * 3) * 0.22, 0.34, 90); },
  paper: (t) => { for (let i = 0; i < 5; i++) hiss(t + i * 0.05, 0.05, 0.07, { from: 3600 + Math.random() * 1600, q: 1.2, hall: 0.2 }); },
  hum: (t) => { for (const f of [50, 100, 150]) tone(f, t, 3.4, 0.07, { type: "triangle", rise: 1, hold: 1.4 }); for (let i = 0; i < 7; i++) knock(t + 0.1 + i * 0.13, 0.14, 500 + i * 40); },
  bath: (t) => hiss(t, 2.6, 0.08, { from: 1800, slide: 1300, q: 0.6, rise: 0.2, hold: 1.4 }),
  // A room coming home: three low strokes of a clock, and the walls after it.
  strike: (t) => { for (let i = 0; i < 3; i++) { bell(t + i * 0.95, 57, 0.2, 4.2, { hall: 1 }); bell(t + i * 0.95, 45, 0.12, 4.6, { hall: 1 }); knock(t + i * 0.95, 0.12, 700); } for (const [at, f] of [[2.3, 92], [2.55, 74], [2.72, 84]]) knock(t + at, 0.3, f); },
  call: (t) => { for (const [i, n] of [64, 71, 76].entries()) tone(hz(n), t + i * 0.16, 2.2, 0.05, { rise: 0.3, hold: 0.4, hall: 1 }); },
  wind: (t, secs) => { for (let i = 0; i < 22; i++) { hiss(t + (i / 22) * secs, 0.03, 0.17, { from: 1500 + (i % 2) * 500, q: 5 }); knock(t + (i / 22) * secs, 0.1, 330); } tone(64, t, secs, 0.05, { type: "sawtooth", slide: 96, low: 320, rise: 0.4, hold: secs * 0.6 }); bell(t + secs + 0.3, 45, 0.26, 7, { hall: 1 }); },
  // A floor lighting, from the ground up.
  floor: (t, i) => { const n = [45, 52, 57, 60, 64, 67, 69, 72, 76][i]; for (const [at, up] of [[0, 0], [0.05, 12]]) tone(hz(n + up), t + at, 3.6, 0.05, { type: "triangle", low: 1600, rise: 0.08, hold: 0.8, hall: 1 }); bell(t, n + 12, 0.07, 3, { hall: 1 }); },
  // The switch going: its own weight, and everything that had been humming running down.
  off: (t) => { knock(t, 1.1, 130); knock(t + 0.05, 0.7, 420); tone(100, t + 0.1, 5.5, 0.09, { type: "sawtooth", slide: 24, low: 420, rise: 0.05, hold: 0.6, hall: 1 }); tone(50, t + 0.1, 6, 0.14, { slide: 18, rise: 0.05, hold: 1, hall: 1 }); bell(t + 0.2, 33, 0.3, 9, { hall: 1 }); },
  dark: (t, i) => { knock(t, 0.5, 300 - i * 14); tone(hz(64 - i * 3), t, 1.2, 0.03, { type: "triangle", low: 900, rise: 0.02, hold: 0.1, hall: 1 }); },
  home: (t) => { [[45, 57, 64, 69, 73], [50, 57, 62, 69, 74], [40, 56, 64, 68, 71], [45, 57, 64, 73, 81]].forEach((notes, i) => { for (const n of notes) tone(hz(n), t + i * 2.3, i === 3 ? 7 : 3.9, 0.036, { type: "triangle", low: 1700, rise: 0.9, hold: i === 3 ? 3 : 1.4, hall: 1 }); bell(t + i * 2.3 + 0.5, notes[4] + 12, 0.05, 3.4, { hall: 1 }); }); },
  // A servant's bell, a long way off, rung so many times; a wire with nothing on it; and all
  // of them together.
  servant: (t, n) => { for (let i = 0; i < n; i++) { bell(t + 0.35 + i * 0.52, 79, 0.06, 1.3, { hall: 1 }); bell(t + 0.42 + i * 0.52, 79, 0.035, 1, { hall: 1 }); } },
  slack: (t) => { knock(t + 0.05, 0.12, 640); hiss(t + 0.1, 0.16, 0.05, { from: 2200, q: 4 }); knock(t + 0.4, 0.07, 520); },
  every: (t) => { for (let i = 0; i < 44; i++) bell(t + (i / 44) * 2.6 + Math.random() * 0.1, 72 + [0, 2, 4, 7, 9, 12, 14][i % 7], 0.05, 1.4, { hall: 1 }); knock(t + 3.1, 0.5, 150); knock(t + 3.18, 0.3, 90); },
  chime: (t) => bell(t, 84, 0.12, 1.6),
  // Somebody's keys going by, and their feet overhead or underneath; a bolt; and an owl.
  keys: (t) => { for (let i = 0; i < 9; i++) { const at = t + i * 0.13 + Math.random() * 0.05; const loud = 0.03 * Math.sin(((i + 1) / 10) * Math.PI); for (const f of [3100, 4250, 5300]) tone(f * (0.96 + Math.random() * 0.08), at, 0.09, loud, { hall: 0.9 }); } },
  tread: (t) => { for (let i = 0; i < 5; i++) { tone(i % 2 ? 66 : 72, t + i * 0.46, 0.2, 0.2, { slide: 44, hall: 0.9 }); if (i === 2) tone(260, t + i * 0.46 + 0.1, 0.3, 0.008, { type: "sawtooth", slide: 300, low: 700, rise: 0.1, hall: 1 }); } },
  bolt: (t) => { hiss(t, 0.5, 0.2, { from: 700, slide: 1500, q: 2, rise: 0.05, hold: 0.3, hall: 1 }); tone(180, t, 0.5, 0.05, { type: "sawtooth", slide: 240, low: 600, rise: 0.06, hold: 0.3, hall: 1 }); knock(t + 0.56, 0.6, 150); knock(t + 0.6, 0.3, 430); },
  owl: (t) => { for (const [at, secs] of [[0, 0.5], [0.85, 0.16], [1.1, 0.16], [1.34, 0.9]]) tone(392, t + at, secs, 0.03, { slide: 372, rise: 0.07, hold: secs * 0.5, hall: 1 }); },
  answer: (t, i) => { bell(t, [69, 72, 76][i], 0.16, 3.6, { hall: 1 }); tone(hz([45, 45, 48][i]), t, 3.4, 0.07, { type: "triangle", low: 500, rise: 0.05, hall: 1 }); },
};

// The record: a slow waltz, a little worn. Each bar is its bass and two notes of chord, with
// the tune over them as [note, beats].
const BARS = [[43, 62, 67], [43, 62, 67], [48, 64, 67], [48, 64, 67], [50, 66, 72], [50, 66, 72], [43, 62, 67], [43, 62, 67]];
const TUNE = [[74, 2], [71, 1], [67, 3], [72, 2], [76, 1], [74, 3], [72, 1], [69, 1], [66, 1], [69, 2], [74, 1], [71, 1], [69, 1], [71, 1], [67, 3]];
function spin() {
  const { ctx } = rig;
  const horn = ctx.createBiquadFilter();
  horn.type = "bandpass";
  horn.frequency.value = 1150;
  horn.Q.value = 0.55;
  const much = ctx.createGain();
  much.gain.value = 1;
  horn.connect(much).connect(rig.out);
  const t = ctx.currentTime + 0.5;
  const beat = 0.44;
  for (const round of [0, 1]) {
    const from = t + round * 24 * beat;
    BARS.forEach(([bass, a, b], i) => { const at = from + i * 3 * beat; tone(hz(bass), at, 0.7, 0.3, { type: "triangle", to: horn }); for (const n of [1, 2]) for (const note of [a, b]) tone(hz(note), at + n * beat, 0.3, 0.1, { type: "triangle", to: horn }); });
    TUNE.reduce((at, [note, beats]) => { tone(hz(note), at, beats * beat * 1.1, 0.24, { type: "sawtooth", low: 2400, rise: 0.05, hold: beats * beat * 0.5, to: horn }); return at + beats * beat; }, from);
  }
  hiss(t - 0.4, 48 * beat + 1.6, 0.07, { from: 3200, q: 0.4, hold: 48 * beat, hall: 0, to: horn });
  for (let i = 0; i < 90; i++) hiss(t + Math.random() * 48 * beat, 0.012, 0.16, { from: 2600, q: 2, hall: 0, to: horn });
  return { much, until: t + 48 * beat };
}

// ---------- What the game asks for ----------
function setAir() {
  if (!rig) return;
  const t = rig.ctx.currentTime;
  rig.dull.frequency.setTargetAtTime(240 + 900 * air.out, t, 0.6);
  rig.breeze.gain.setTargetAtTime(0.05 - 0.012 * air.out - 0.012 * air.night, t, 0.6);
}
function ready() {
  const ctx = audioContext();
  if (!wanted || !ctx || !soundOn() || document.hidden) return null;
  if (!rig) { rig = build(ctx); setAir(); }
  return rig;
}
function hush(slow = 0.15) {
  if (!rig) return;
  const old = rig;
  rig = null;
  turning = null;
  old.out.gain.cancelScheduledValues(old.ctx.currentTime);
  old.out.gain.setTargetAtTime(0, old.ctx.currentTime, slow / 3);
  setTimeout(() => { for (const s of old.always) s.stop(); old.out.disconnect(); old.cap.disconnect(); }, slow * 1000 + 200);
}
export function begin() { wanted = true; ready(); }
export function end() { wanted = false; hush(); }
export function once(name, ...more) { if (ready()) VOICES[name](rig.ctx.currentTime + 0.01, ...more); }
export function where(next) { air = next; setAir(); }
// Says whether the record is playing, and starts or lifts it.
export function record(on) {
  if (turning) { turning.much.gain.setTargetAtTime(0, turning.much.context.currentTime, 0.12); turning = null; }
  if (on && ready()) turning = spin();
}
// Settings changed, or the app went out of sight or came back.
export function check() { if (!ready()) hush(); }
document.addEventListener("visibilitychange", check);
