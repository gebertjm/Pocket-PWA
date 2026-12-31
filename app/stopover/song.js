// The birds aloud, made from pure tones (no audio files), when Sound is on. Every symbol
// has a call of its own in its flock, so the language can be heard as well as read. A
// call comes from the symbol's place and never from what it means. `calls`, `song` and
// `reply` say what is heard and are pure; `sing` plays it.
import { audioContext } from "../game/audio.js";
import { soundOn } from "../quiet/ring.js";
import { rng } from "./flock.js";
import { isDeep } from "./deep.js";

// One for each of a flock's sixteen symbols, and eight more for the advanced ones: notes that go from one pitch to another, as
// shares of the bird's own.
const CALLS = [
  [[1, 1.5]], [[1.5, 1]], [[1, 2]], [[2, 1]],
  [[1, 1], [1, 1]], [[1, 1], [1.33, 1.33]], [[1.33, 1.33], [1, 1]], [[1, 1.25], [1, 1.25]],
  [[1.5, 1], [1.5, 1]], [[1, 1.5], [1.5, 1]], [[1.5, 1], [1, 1.5]], [[1, 1], [1, 1], [1, 1]],
  [[1, 1], [1.25, 1.25], [1.5, 1.5]], [[1.5, 1.5], [1.25, 1.25], [1, 1]], [[1, 1], [1.5, 1.5], [1, 1]], [[1.5, 1.5], [1, 1], [1.5, 1.5]],
];
const MORE = [
  [[1, 1.25]], [[1.25, 1]], [[1, 1.5], [1, 1]], [[1.5, 1.5], [1, 1.5]], [[1, 2], [2, 1]], [[2, 1], [1, 2]], [[1, 1], [1.5, 1.5], [2, 2]], [[2, 2], [1.5, 1.5], [1, 1]],
];
const VOICES = [1750, 1020, 1950, 1320]; // for each kind of bird, in hertz
const LONG = 0.24; // seconds to a call
const NEXT = 0.34; // and to the start of the next one

export function calls(seed) {
  const r = rng(seed ^ 0x51a9);
  const out = [...CALLS, ...(isDeep(seed) ? MORE : [])];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
const voiceOf = ({ seed, shape }) => VOICES[shape] * (0.94 + rng(seed ^ 0x77)() * 0.12);
const noted = (call, voice, at) => call.map(([from, to], i) => ({ at: at + (i * LONG) / call.length, from: from * voice, to: to * voice, secs: (LONG / call.length) * 0.86 }));

// Some symbols one after another, as { at, from, to, secs }: seconds and hertz.
export const song = (flock, symbols) => { const [all, voice] = [calls(flock.seed), voiceOf(flock)]; return symbols.flatMap((s, i) => noted(all[s], voice, i * NEXT)); };

// What a bird makes of an offer, by its pose. It says no more than the pose does.
const REPLIES = {
  ok: [[1.5, 1.9], [1.5, 1.9]],
  thing: [[1, 1.7]],
  back: [[0.62, 0.45]],
  few: [[1.2, 1.3], [1.2, 1.3], [1.2, 1.3]],
  many: [[1.2, 0.8], [1.05, 0.7]],
  size: [[1, 1.4], [1.4, 1]],
  curt: [[0.8, 0.8], [0.8, 0.6]],
  grand: [[1.6, 1.8], [1.8, 1.6], [1.6, 1.8]],
  whose: [[1.1, 1.1], [1.1, 1.6]],
};
const COIN = [2093, 3136].map((f, i) => ({ at: 0.56 + i * 0.07, from: f, to: f, secs: 0.3, coin: true }));
export function reply(flock, pose) {
  const voice = voiceOf(flock);
  return [...pose.split(" ").flatMap((p, i) => noted(REPLIES[p], voice, i * NEXT)), ...(pose === "ok" ? COIN : [])];
}
// Three birds landing, and a crate being put down.
export const chorus = (flock) => [0, 5, 9].flatMap((s, i) => noted(calls(flock.seed)[s], voiceOf(flock) * [1, 1.12, 0.9][i], i * 0.21));
export const THUD = [{ at: 0, from: 130, to: 62, secs: 0.16, low: true }, { at: 0.13, from: 105, to: 58, secs: 0.12, low: true }];

let timer = 0;
let out = null;
export function hush() {
  clearTimeout(timer);
  out?.gain.setTargetAtTime(0, out.context.currentTime, 0.02);
  out = null;
}

// Plays notes after `wait` milliseconds, which also gives a phone time to start its sound.
export function sing(notes, wait = 60) {
  hush();
  if (!soundOn()) return;
  timer = setTimeout(() => {
    const ctx = audioContext();
    if (!ctx) return;
    out = ctx.createGain();
    out.gain.value = 0.16;
    out.connect(ctx.destination);
    for (const { at, from, to, secs, coin, low } of notes) {
      const when = ctx.currentTime + 0.02 + at;
      // A pure tone and a little of the one above it, so it's a whistle and not a beep.
      for (const [times, loud] of low ? [[1, 2.4]] : [[1, coin ? 0.5 : 1], [2, 0.16]]) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.setValueAtTime(from * times, when);
        osc.frequency.exponentialRampToValueAtTime(to * times, when + secs);
        gain.gain.setValueAtTime(0, when);
        gain.gain.linearRampToValueAtTime(loud, when + (coin ? 0.004 : 0.018));
        gain.gain.exponentialRampToValueAtTime(0.001, when + secs);
        osc.connect(gain).connect(out);
        osc.start(when);
        osc.stop(when + secs + 0.02);
      }
    }
  }, wait);
}
