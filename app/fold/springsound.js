// The Springworks look's sounds (1.19.0): clockwork, synthesized. No audio
// files. Escapement ticks and tocks are filtered noise with a ping; the
// press is a thump, a burst and a ring of inharmonic partials; bells use a
// bell's own overtones. Everything passes through a short, generated
// workshop reverb, so it sounds like a room, not a speaker.
import { audioContext } from "../game/audio.js";

let room = null; // { ctx, dry, wet }
function bus() {
  const ctx = audioContext();
  if (!ctx) return null;
  if (room?.ctx === ctx) return room;
  const dry = ctx.createGain();
  dry.gain.value = 0.9;
  dry.connect(ctx.destination);
  // A small room: decaying stereo noise, 1.1 seconds.
  const len = Math.floor(ctx.sampleRate * 1.1);
  const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2;
  }
  const verb = ctx.createConvolver();
  verb.buffer = ir;
  const wet = ctx.createGain();
  wet.gain.value = 0.22;
  verb.connect(wet).connect(ctx.destination);
  const send = ctx.createGain();
  send.connect(dry);
  send.connect(verb);
  room = { ctx, out: send };
  return room;
}

let noiseBuf = null;
function noise(ctx) {
  if (noiseBuf?.sampleRate === ctx.sampleRate) return noiseBuf;
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuf;
}

// A burst of filtered noise.
function burst(r, { at = 0, dur = 0.02, freq = 3000, q = 6, gain = 0.2, type = "bandpass" }) {
  const { ctx, out } = r;
  const t = ctx.currentTime + at;
  const src = ctx.createBufferSource();
  src.buffer = noise(ctx);
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(out);
  src.start(t, Math.random() * 0.5);
  src.stop(t + dur + 0.02);
}

// A decaying sine (or a bank of them).
function ping(r, { at = 0, freq = 2000, to = freq, dur = 0.08, gain = 0.05, type = "sine" }) {
  const { ctx, out } = r;
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to !== freq) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.02);
}

// A bell: a bell's partials (hum, prime, tierce, quint, nominal, ...).
const BELL = [[0.5, 0.5, 2.2], [1, 1, 1.6], [1.183, 0.5, 1.2], [1.506, 0.35, 1], [2, 0.6, 0.8], [2.514, 0.2, 0.6], [3.011, 0.18, 0.45], [4.166, 0.1, 0.3]];
function bell(r, freq, { at = 0, gain = 0.05, len = 1 } = {}) {
  for (const [k, amp, dur] of BELL) ping(r, { at, freq: freq * k, dur: dur * len, gain: gain * amp });
}

const NOTE = { charge: 523.25, matter: 392.0, cell: 659.25, signal: 783.99, core: 1046.5 };

export const SPRING_SOUNDS = {
  // The escapement: tick high, tock lower, with a thump of the train.
  tick: (r) => { burst(r, { dur: 0.012, freq: 3400, q: 9, gain: 0.035 }); ping(r, { freq: 2600, dur: 0.05, gain: 0.004 }); },
  tock: (r) => { burst(r, { dur: 0.014, freq: 2000, q: 8, gain: 0.035 }); ping(r, { freq: 1500, dur: 0.06, gain: 0.004 }); },
  beat: (r, n = 1) => {
    burst(r, { dur: 0.018, freq: n % 2 ? 3000 : 1900, q: 7, gain: 0.3 });
    ping(r, { freq: 80, to: 50, dur: 0.16, gain: 0.16 });
    burst(r, { at: 0.012, dur: 0.05, freq: 900, q: 1.2, gain: 0.06, type: "lowpass" });
  },
  ratchet: (r) => { for (let i = 0; i < 3; i++) burst(r, { at: i * 0.022, dur: 0.01, freq: 2600 + i * 300, q: 10, gain: 0.18 }); ping(r, { freq: 140, to: 90, dur: 0.08, gain: 0.08 }); },
  deliver: (r, res) => bell(r, (NOTE[res] || 523.25) * 2, { gain: 0.022, len: 0.45 }),
  lost: (r) => { burst(r, { dur: 0.09, freq: 500, q: 2, gain: 0.08 }); ping(r, { freq: 220, to: 110, dur: 0.2, gain: 0.04, type: "triangle" }); },
  build: (r) => { burst(r, { dur: 0.03, freq: 1400, q: 3, gain: 0.18 }); ping(r, { freq: 160, to: 90, dur: 0.12, gain: 0.12 }); bell(r, 880, { at: 0.02, gain: 0.012, len: 0.3 }); },
  link: (r) => { for (let i = 0; i < 4; i++) burst(r, { at: i * 0.018, dur: 0.008, freq: 3800, q: 12, gain: 0.09 }); },
  remove: (r) => { burst(r, { dur: 0.06, freq: 800, q: 2, gain: 0.12 }); ping(r, { freq: 300, to: 120, dur: 0.18, gain: 0.05, type: "triangle" }); },
  upgrade: (r) => { burst(r, { dur: 0.02, freq: 2400, q: 6, gain: 0.15 }); bell(r, 1318.5, { at: 0.03, gain: 0.02, len: 0.5 }); },
  denied: (r) => { burst(r, { dur: 0.05, freq: 700, q: 3, gain: 0.12 }); ping(r, { freq: 180, to: 140, dur: 0.12, gain: 0.05, type: "square" }); },
  // The press: a deep thump, a burst, and the metal rings.
  fold: (r) => {
    ping(r, { freq: 95, to: 38, dur: 0.45, gain: 0.32 });
    burst(r, { dur: 0.18, freq: 700, q: 0.8, gain: 0.35, type: "lowpass" });
    for (const [k, a] of [[1, 1], [2.76, 0.6], [5.4, 0.35], [8.93, 0.2]]) ping(r, { at: 0.01, freq: 311 * k, dur: 1.4 / Math.sqrt(k), gain: 0.03 * a });
  },
  invent: (r) => { SPRING_SOUNDS.fold(r); [0, 0.18, 0.36].forEach((at, i) => bell(r, [784, 988, 1175][i], { at: 0.25 + at, gain: 0.04 })); },
  shape: (r) => [1568, 2093].forEach((f, i) => bell(r, f, { at: i * 0.06, gain: 0.018, len: 0.5 })),
  met: (r) => bell(r, 880, { gain: 0.05 }),
  missed: (r) => { ping(r, { freq: 120, to: 60, dur: 0.5, gain: 0.12, type: "sawtooth" }); burst(r, { dur: 0.35, freq: 400, q: 1.5, gain: 0.1 }); },
  shielded: (r) => bell(r, 440, { gain: 0.04, len: 0.7 }),
  // The Belltower (1.24.0): the fourth beat's bell, a deep bronze strike;
  // and the Rewind, the train running backwards a few teeth.
  chime: (r) => { bell(r, 196, { gain: 0.06, len: 2.2 }); bell(r, 392 * 1.2, { at: 0.01, gain: 0.02, len: 1.4 }); },
  rewind: (r) => { for (let i = 0; i < 6; i++) burst(r, { at: i * 0.03, dur: 0.01, freq: 3600 - i * 300, q: 10, gain: 0.14 }); bell(r, 659.25, { at: 0.2, gain: 0.02, len: 0.6 }); },
  won: (r) => [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => bell(r, f, { at: i * 0.16, gain: 0.05, len: 1.3 })),
  // The mainspring lets go: a boing that wobbles down, and a clatter.
  failed: (r) => {
    const { ctx, out } = r;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    lfo.frequency.value = 23;
    depth.gain.setValueAtTime(60, t);
    depth.gain.exponentialRampToValueAtTime(2, t + 1.1);
    lfo.connect(depth).connect(o.frequency);
    o.type = "triangle";
    o.frequency.setValueAtTime(330, t);
    o.frequency.exponentialRampToValueAtTime(70, t + 1.1);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    o.connect(g).connect(out);
    o.start(t);
    lfo.start(t);
    o.stop(t + 1.25);
    lfo.stop(t + 1.25);
    for (let i = 0; i < 7; i++) burst(r, { at: 0.15 + i * (0.05 + i * 0.012), dur: 0.02, freq: 1500 + ((i * 397) % 1400), q: 6, gain: 0.1 / (1 + i * 0.3) });
  },
};

// Play one: true if it was played (false when audio isn't running yet).
export function playSpring(name, arg) {
  const r = bus();
  const s = SPRING_SOUNDS[name];
  if (!r || !s) return false;
  s(r, arg);
  return true;
}
