// The bells aloud, made from a few pure tones each (no audio files). It follows
// the Sound switch in Settings. `score` says what is heard and when, and is
// pure; `ring` plays it.
import { audioContext, unlockAudio } from "../game/audio.js";
import { loadProgress, saveProgress } from "../game/save.js";
import { HIGH } from "./sound.js";

export const soundOn = () => loadProgress().sound;
export const wake = () => { if (soundOn()) unlockAudio(); };
export const setSound = (on) => { saveProgress({ ...loadProgress(), sound: on }); };

// The clock is G. The bells sit round it, so that whatever rings together makes
// a chord: E and G for the low ones, and B for a high one.
const CLOCK = 392;
const LOWS = [196, 164.8, 220];
const HIGHS = [493.9, 587.3];
export function pitch(bells, i) {
  if (i === null) return CLOCK;
  const alike = bells.flatMap((b, j) => (b.voice === bells[i].voice ? [j] : []));
  const set = bells[i].voice === HIGH ? HIGHS : LOWS;
  return set[alike.indexOf(i) % set.length];
}

// What there is to hear, as { at, pitch, loud }, `at` in ticks. `heard` comes from
// sound.js: at a window it is what gets there, so sounds that cancel are silent.
// Without a window it is each bell where it hangs.
export const score = (bells, heard) => heard.filter((s) => s.gone === null).map((s) => ({ at: s.time, pitch: pitch(bells, s.bell), loud: 1 - 0.65 * (s.faint ?? 0) }));

// A struck bell: a hum an octave under it, a minor third over it, and tones above
// that die away sooner. [times the pitch, how loud, seconds]
const TONES = [[0.5, 0.32, 5], [1, 0.5, 3.6], [1.2, 0.24, 2.4], [1.5, 0.12, 1.7], [2, 0.34, 1.5], [2.67, 0.12, 0.7], [4.07, 0.07, 0.3]];

function bell(ctx, out, { pitch: note, loud }, when) {
  for (const [times, share, secs] of TONES) {
    const f = note * times;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const long = secs * Math.min(1.25, Math.max(0.6, 300 / note));
    osc.frequency.value = f;
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(share * loud, when + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + long);
    osc.connect(gain).connect(out);
    osc.start(when);
    osc.stop(when + long + 0.02);
  }
}

let playing = null;
// Fades out whatever is ringing.
export function hush(seconds = 0.12) {
  if (!playing) return;
  const { ctx, out } = playing;
  playing = null;
  out.gain.cancelScheduledValues(ctx.currentTime);
  out.gain.setTargetAtTime(0, ctx.currentTime, seconds / 3);
  setTimeout(() => out.disconnect(), seconds * 1000 + 200);
}

// Rings a score, `pace` milliseconds to a tick, after `wait` milliseconds.
export function ring(notes, pace, wait = 0) {
  hush();
  if (!soundOn()) return;
  unlockAudio();
  const ctx = audioContext();
  if (!ctx || !notes.length) return;
  const out = ctx.createGain();
  out.gain.value = 0.23; // four at once stay under full volume
  out.connect(ctx.destination);
  playing = { ctx, out };
  const start = ctx.currentTime + 0.03 + wait / 1000;
  for (const note of notes) bell(ctx, out, note, start + (note.at * pace) / 1000);
}
