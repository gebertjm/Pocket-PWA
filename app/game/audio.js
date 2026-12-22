// Tiny synthesized sound effects (no audio files). Starts on the first tap.
let ctx = null;

export function unlockAudio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  if (!ctx) ctx = new AC();
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
}

// The running context, for synths that need more than a tone (Fold's
// Springworks sounds). Null until a tap has started audio.
export const audioContext = () => (ctx && ctx.state === "running" ? ctx : null);

export function tone(freq, dur, { type = "square", to = freq, gain = 0.06, delay = 0 } = {}) {
  if (!ctx || ctx.state !== "running") return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

const SOUNDS = {
  jump: () => tone(320, 0.12, { to: 560 }),
  spring: () => tone(220, 0.28, { to: 880, type: "triangle", gain: 0.08 }),
  land: () => tone(140, 0.06, { to: 90, type: "triangle", gain: 0.05 }),
  pocket: () => { tone(660, 0.07, { to: 990, type: "triangle" }); tone(990, 0.08, { to: 1320, type: "triangle", delay: 0.06 }); },
  place: () => tone(520, 0.09, { to: 300, type: "triangle" }),
  denied: () => tone(160, 0.12, { to: 120, gain: 0.04 }),
  gem: () => [880, 1110, 1320].forEach((f, i) => tone(f, 0.1, { type: "triangle", delay: i * 0.07 })),
  break: () => tone(180, 0.25, { to: 50, type: "sawtooth", gain: 0.07 }),
  thud: () => tone(110, 0.1, { to: 60, type: "triangle", gain: 0.06 }),
  "door-open": () => tone(300, 0.1, { to: 420, type: "triangle", gain: 0.04 }),
  "door-close": () => tone(420, 0.1, { to: 300, type: "triangle", gain: 0.04 }),
  die: () => tone(400, 0.35, { to: 80, type: "sawtooth", gain: 0.06 }),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.14, { type: "triangle", delay: i * 0.09, gain: 0.07 })),
};

export function play(events) {
  for (const e of events) SOUNDS[e]?.();
}

const BUZZ = { land: 8, pocket: 12, place: 12, spring: 15, break: 30, die: [20, 40, 30], win: [15, 30, 15, 30, 40] };

export function buzz(events) {
  if (!navigator.vibrate) return;
  for (const e of events) {
    if (BUZZ[e]) {
      navigator.vibrate(BUZZ[e]);
      return;
    }
  }
}
