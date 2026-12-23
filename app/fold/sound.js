// Fold's sounds and haptics: tiny synthesized tones (no audio files), using
// the shared tone maker and the Sound and Vibration switches in Settings.
// What to play is worked out by pure functions (tested); `cue` plays it.
import { unlockAudio, tone } from "../game/audio.js";
import { loadProgress } from "../game/save.js";
import { playSpring } from "./springsound.js";

// Each resource has its own note, on a pentatonic scale, so a beat's
// deliveries make a chord rather than a clash.
const NOTE = { charge: 523.25, matter: 392.0, cell: 659.25, signal: 783.99, core: 1046.5 };

const SOUNDS = {
  beat: (n = 1) => tone([196, 220, 247][n - 1] || 196, 0.05, { type: "triangle", gain: 0.025 }),
  deliver: (res) => tone(NOTE[res] || 523.25, 0.16, { type: "triangle", gain: 0.05 }),
  lost: () => tone(170, 0.12, { to: 110, type: "triangle", gain: 0.03 }),
  build: () => tone(392, 0.09, { to: 523, type: "triangle", gain: 0.05 }),
  link: () => tone(660, 0.05, { to: 880, type: "sine", gain: 0.04 }),
  remove: () => tone(330, 0.1, { to: 196, type: "triangle", gain: 0.04 }),
  upgrade: () => { tone(523, 0.06, { type: "triangle", gain: 0.04 }); tone(784, 0.08, { type: "triangle", gain: 0.04, delay: 0.05 }); },
  denied: () => tone(160, 0.12, { to: 120, type: "square", gain: 0.03 }),
  fold: () => [392, 494, 587, 784].forEach((f, i) => tone(f, 0.18, { type: "triangle", gain: 0.05, delay: i * 0.06 })),
  invent: () => [392, 494, 587, 784, 988].forEach((f, i) => tone(f, 0.22, { type: "triangle", gain: 0.055, delay: i * 0.07 })),
  shape: () => [1175, 1568].forEach((f, i) => tone(f, 0.12, { type: "sine", gain: 0.035, delay: i * 0.05 })),
  met: () => tone(880, 0.12, { to: 988, type: "triangle", gain: 0.045 }),
  missed: () => tone(196, 0.3, { to: 147, type: "sawtooth", gain: 0.04 }),
  shielded: () => tone(440, 0.2, { to: 392, type: "sine", gain: 0.04 }),
  chime: () => { tone(196, 1.2, { type: "sine", gain: 0.06 }); tone(470, 0.8, { type: "sine", gain: 0.02, delay: 0.01 }); },
  rewind: () => [988, 784, 659, 523].forEach((f, i) => tone(f, 0.08, { type: "triangle", gain: 0.04, delay: i * 0.05 })),
  won: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.2, { type: "triangle", delay: i * 0.1, gain: 0.06 })),
  failed: () => tone(330, 0.6, { to: 82, type: "sawtooth", gain: 0.05 }),
};

const BUZZ = { chime: [20, 40, 20], rewind: [10, 20, 10, 20, 10], build: 10, fold: [15, 30, 15], invent: [15, 30, 15, 30, 25], missed: 40, won: [15, 30, 15, 30, 40], failed: [60, 40, 60], denied: 8 };
// Springworks is heavier in the hand: each beat is felt, the press lands.
const SPRING_BUZZ = { ...BUZZ, beat: 7, ratchet: 6, fold: [35, 25, 70], invent: [35, 25, 70, 40, 20, 40, 20], failed: [90, 40, 30, 40, 20, 40, 10] };

// Which set plays: "plain" (tones) or "springworks" (clockwork).
let set = "plain";
export const setSoundSet = (name) => { set = name === "springworks" ? "springworks" : "plain"; };

// A cue is a name, or [name, argument].
export function cue(cues) {
  const prefs = loadProgress();
  const list = cues.map((c) => (Array.isArray(c) ? c : [c]));
  const spring = set === "springworks";
  if (prefs.sound) {
    unlockAudio();
    for (const [name, arg] of list) {
      if (!spring || !playSpring(name, arg)) SOUNDS[name]?.(arg);
    }
  }
  const buzz = spring ? SPRING_BUZZ : BUZZ;
  if (prefs.vibrate && navigator.vibrate) {
    const hit = list.find(([name]) => buzz[name]);
    if (hit) navigator.vibrate(buzz[hit[0]]);
  }
}

// The escapement ticking while you think: Springworks only, very quiet, and
// never buzzes.
export function ambient(name) {
  if (set !== "springworks" || !loadProgress().sound) return;
  playSpring(name);
}

// Make sure audio can start: browsers allow it only from a tap.
export const wake = () => { if (loadProgress().sound) unlockAudio(); };

// ---------- What to play (pure) ----------

// A beat of the preview: a tick, a note for each kind of resource that
// reached a terminal (once each, so a busy beat stays a chord), and a low
// note if anything was lost.
export function beatCues(trace, beat) {
  const got = [...new Set(trace.delivered.filter((d) => d.beat === beat).map((d) => d.res))];
  const lost = trace.lost.some((l) => l.beat === beat) || trace.rejected?.some((d) => d.beat === beat);
  // The fourth beat of a chiming turn (1.24.0) rings the bell.
  return [["beat", beat], ...(beat > 3 ? ["chime"] : []), ...got.map((r) => ["deliver", r]), ...(lost ? ["lost"] : [])];
}

const shapeCount = (topo) => (topo ? topo.triads.length + topo.circuits.length + topo.nexus.length + topo.redundant.length : 0);

// A change to the network: what it was, from the states before and after,
// and a sparkle if it made a new shape.
export function changeCues(before, after, beforeTopo, afterTopo) {
  const out = [];
  const nodes = (s) => Object.keys(s.nodes).length;
  const ups = (s) => s.links.filter((l) => l.up).length;
  if (after.inventions.length > before.inventions.length) out.push("fold");
  else if (nodes(after) > nodes(before)) out.push("build");
  else if (nodes(after) < nodes(before) || after.links.length < before.links.length) out.push("remove");
  else if (ups(after) > ups(before)) out.push("upgrade");
  else out.push("link");
  if (shapeCount(afterTopo) > shapeCount(beforeTopo)) out.push("shape");
  return out;
}

// The end of a turn: a chime for each goal met, a low note for a must-goal
// missed (a softer one if Redundancy shielded it), and the run's end.
export function turnCues(result, goals, shielded, phase) {
  const out = [];
  goals.forEach((g, i) => {
    if (result.met[i]) out.push("met");
    else if (shielded[i]) out.push("shielded");
    else if (g.must) out.push("missed");
  });
  if (phase === "won") out.push("won");
  if (phase === "lost") out.push("failed");
  return [...new Set(out)];
}
