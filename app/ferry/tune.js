// What there is to hear on the boat, as notes: { at, play, … } with `at` in seconds. This is
// pure. sound.js plays them, from tones and noise and never a recording.
export const SOUNDS = [
  { id: "band", name: "Everybody", about: "Everyone aboard plays a part of the tune." },
  { id: "fiddles", name: "Fiddles", about: "A slow tune, with a line for each fiddler aboard." },
  { id: "water", name: "Just water", about: "No tune. Water, wood and a foghorn far away." },
];
export const soundOf = (id) => SOUNDS.find((s) => s.id === id) ?? SOUNDS[0];

// A slow waltz of sixteen bars, written for this game, as [pitch, beats]. Pitches are
// counted in half steps, with 69 for the A at 440 hertz.
const TUNE = [
  [69, 2], [74, 1], [77, 1.5], [76, 0.5], [74, 1], [76, 2], [72, 1], [69, 3],
  [72, 1], [77, 1], [81, 1], [79, 2], [76, 1], [72, 1], [76, 1], [71, 1], [69, 3],
  [69, 2], [74, 1], [77, 1.5], [79, 0.5], [81, 1], [82, 2], [81, 1], [77, 3],
  [79, 1], [77, 1], [74, 1], [77, 2], [74, 1], [76, 1.5], [74, 0.5], [73, 1], [74, 3],
];
// One for each bar, the lowest note first.
export const CHORDS = [
  [50, 57, 65], [50, 57, 65], [48, 55, 64], [50, 57, 65], [53, 60, 69], [48, 55, 64], [45, 52, 60], [45, 52, 60],
  [50, 57, 65], [50, 57, 65], [46, 53, 62], [53, 60, 69], [43, 55, 62], [50, 57, 65], [45, 52, 61], [50, 57, 65],
];
export const BEAT = 0.62; // seconds
export const ROUND = CHORDS.length * 3; // beats before it comes round again

// The tune by the beat each note starts on, with a second line under it that keeps to the chord.
export const LINE = [];
let start = 0;
for (const [note, beats] of TUNE) {
  const chord = CHORDS[Math.floor(start / 3)];
  const under = Array.from({ length: 12 }, (_, i) => note - 3 - i).find((n) => chord.some((c) => (n - c) % 12 === 0));
  LINE.push({ on: start, note, beats, under });
  start += beats;
}

const n = (at, play, more = {}) => ({ at, play, ...more });
const some = (many, make) => Array.from({ length: many }, (_, i) => make(i));

// ---------- The tune ----------
// What each passenger plays when everybody joins in: how many of them there are, the bar,
// the beat of it (0 to 2) and its chord. The fiddlers have the tune itself.
const PARTS = {
  clerk: (many, bar, b) => (b ? [n(0, "knock", { loud: 0.05 + many * 0.012, hz: 460 })] : []),
  twin: (many, bar, b, c) => [
    ...(bar % 2 && b < 2 ? [n(0, "bell", { note: c[b ? 1 : 2] + 24, loud: 0.04 + many * 0.009 })] : []),
    ...(many > 1 && bar % 4 === 0 && b === 2 ? [n(0, "bell", { note: c[0] + 36, loud: 0.035 })] : []),
  ],
  goose: (many, bar, b) => (bar % 4 === 3 && b === 1 ? some(Math.min(3, many), (i) => n(i * BEAT * 0.5, "honk", { loud: 0.075 })) : []),
  sleeper: (many, bar, b) => (b || bar % 2 ? [] : [n(0, "snore", { loud: 0.13 })]),
  smuggler: (many, bar, b, c) => (b === 2 ? [n(BEAT / 2, "pluck", { note: c[1] - 12, loud: 0.11 })] : []),
  inspector: (many, bar, b, c) => (bar % 8 === 6 && !b ? [n(0, "whistle", { note: c[2] + 24, secs: BEAT * 2.6, loud: 0.022 })] : []),
  gambler: (many) => [0, 0.5].map((x) => n(x * BEAT, "tick", { loud: (x ? 0.045 : 0.025) + many * 0.006, hz: 5200 })),
  smith: (many, bar, b) => (b ? [] : [n(0, "knock", { loud: 0.24 + many * 0.03, hz: 78 })]),
  goat: (many, bar, b) => (bar === 7 && b === 1 ? [n(0, "bleat", { hz: 440, loud: 0.07, secs: 0.6 })] : []),
  baker: (many, bar, b) => (b === 1 ? [0, 0.5].map((x) => n(x * BEAT, "knock", { loud: 0.05 + many * 0.008, hz: 300 })) : []),
  pilot: (many, bar, b, c) => (bar % 4 === 2 && !b ? [n(0, "bell", { note: c[0] + 12, loud: 0.07, secs: 2.2 }), n(BEAT / 2, "bell", { note: c[0] + 12, loud: 0.05, secs: 2.2 })] : []),
  hermit: (many, bar, b, c) => (bar % 8 === 3 && !b ? [n(0, "whistle", { note: c[0] + 12, secs: BEAT * 2.8, loud: 0.04 })] : []),
  reporter: (many, bar, b) => (bar % 2 && b < 2 ? some(b ? 2 : 4, (i) => n((i * BEAT) / 4, "tick", { loud: 0.05, hz: 3000 + (i % 3) * 250 })) : []),
  child: (many, bar, b, c) => (bar % 2 === 0 && b ? [n(b === 1 ? 0 : BEAT / 2, "whistle", { note: c[b] + 24, secs: 0.2, loud: 0.02 + many * 0.004 })] : []),
  fisher: (many, bar, b, c) => (bar % 4 === 1 && b === 2 ? [n(0, "plink", { note: c[1] + 12, loud: 0.06 + many * 0.008 })] : []),
  balloonist: (many, bar, b, c) => (bar % 4 === 0 ? [n(0, "pluck", { note: c[b] + 24, loud: 0.035 + many * 0.006 })] : []),
  cat: (many, bar, b) => (bar % 4 === 3 && !b ? [n(0, "meow", { hz: 520, loud: 0.05, secs: 0.5 })] : []),
  swimmer: (many, bar, b, c) => (bar % 4 === 0 && b === 2 ? [n(0, "plink", { note: c[2] + 12, loud: 0.05 + many * 0.008 }), n(BEAT / 2, "plink", { note: c[1] + 12, loud: 0.04 })] : []),
  snowman: (many, bar, b, c) => (bar % 2 && !b ? [n(0, "bell", { note: c[2] + 36, loud: 0.02 + many * 0.006, secs: 1.8 })] : []),
  duchess: (many, bar, b, c) => (bar % 4 === 1 ? [n(0, "bell", { note: c[2 - b] + 12, loud: 0.045 + many * 0.006, secs: 1.2 })] : []),
  poodle: (many, bar, b, c) => (bar % 4 === 2 && b ? [n(0, "whistle", { note: c[2] + 24, secs: 0.09, loud: 0.02 + many * 0.004 })] : []),
  elephant: (many, bar, b, c) => (b ? [] : [n(0, "knock", { loud: 0.3 + many * 0.04, hz: 52 }), ...(bar === 5 ? [n(BEAT, "sorry", { note: c[2] + 12, secs: BEAT * 1.4, loud: 0.05 })] : [])]),
  mouse: (many, bar, b) => (bar % 2 === 0 && b === 2 ? some(Math.min(4, many + 1), (i) => n((i * BEAT) / 4, "tick", { loud: 0.035, hz: 6400 })) : []),
  plumber: (many, bar, b) => (bar % 4 === 3 && b < 2 ? [n(0, "bell", { note: b ? 91 : 86, loud: 0.03 + many * 0.004, secs: 0.4 })] : []),
  bride: (many, bar, b, c) => (bar % 8 < 2 && !b ? [n(0, "bell", { note: c[0] + 24, loud: 0.05, secs: 2.4 }), n(BEAT * 1.5, "bell", { note: c[1] + 24, loud: 0.04, secs: 2.4 })] : []),
  judge: (many, bar, b) => (bar % 4 === 0 && !b ? [0, 0.5].map((x) => n(x * BEAT, "knock", { loud: 0.14 + many * 0.02, hz: 210 })) : []),
  reveller: (many, bar, b, c) => (bar % 4 === 3 && b === 2 ? some(Math.min(3, many), (i) => n((i * BEAT) / 3, "whistle", { note: c[2] + 12 + i * 4, secs: 0.12, loud: 0.03 })) : []),
  pirate: (many, bar, b, c) => (b === 1 ? [n(0, "pluck", { note: c[0] - 12, loud: 0.09 + many * 0.012 })] : []),
  acrobat: (many, bar, b, c) => (bar % 4 === 1 && !b ? some(4, (i) => n((i * BEAT) / 2, "pluck", { note: c[i % 3] + 24 + (i === 3 ? 12 : 0), loud: 0.03 + many * 0.006 })) : []),
  granny: (many, bar, b, c) => (bar % 8 === 5 && b < 2 ? [n(0, "bell", { note: c[b + 1] + 24, loud: 0.035 + many * 0.006, secs: 1 })] : []),
  cook: (many, bar, b) => (bar % 2 === 0 && b ? [n(b === 1 ? 0 : BEAT / 2, "bell", { note: b === 1 ? 95 : 98, loud: 0.018 + many * 0.004, secs: 0.25 })] : []),
  farmer: (many, bar, b) => (b === 0 ? [n(BEAT / 2, "knock", { loud: 0.06 + many * 0.012, hz: 180 })] : []),
  fox: (many, bar, b, c) => (bar % 4 === 2 && b === 2 ? [n(0, "pluck", { note: c[2], loud: 0.06 + many * 0.008 }), n(BEAT / 3, "pluck", { note: c[2] - 1, loud: 0.05 })] : []),
};

// One beat of whatever is playing, counted from when it began. `aboard` is how many there are
// of each kind, `crossing` 0 to 2 and `lean` as in rules.js.
export function beat(kind, count, { aboard = {}, crossing = 0, lean = 0 } = {}) {
  if (kind === "still") return []; // only the sea
  const at = count % ROUND;
  const [bar, b] = [Math.floor(at / 3), at % 3];
  const buoy = [n(0, "bell", { note: 62, loud: 0.07, secs: 2.6 }), n(0.85, "bell", { note: 60, loud: 0.045, secs: 2.6 })];
  if (kind === "water") {
    return [
      ...(count % 7 === 3 ? [n(0, "creak", { loud: 0.028 + Math.abs(lean) * 0.007, hz: 190 + (count % 4) * 24 })] : []),
      ...(crossing && count % (crossing === 2 ? 9 : 18) === 5 ? buoy : []),
      ...(count % 44 === 8 ? [n(0, "horn")] : []),
      ...(count % 5 === 1 ? [n(0.2, "plink", { note: 72 + (count % 3) * 4, loud: 0.02 })] : []),
    ];
  }
  const chord = CHORDS[bar];
  const bows = Math.min(3, aboard.fiddler ?? 0);
  return [
    n(0, "pluck", { note: chord[b], loud: b ? 0.06 : 0.11 }),
    ...(bows ? LINE.filter(({ on }) => on >= at && on < at + 1) : []).flatMap(({ on, note, beats, under }) => {
      const [when, secs] = [(on - at) * BEAT, beats * BEAT * 0.94];
      return [n(when, "fiddle", { note, secs, loud: 0.07 }), ...(bows > 1 ? [n(when, "fiddle", { note: under, secs, loud: 0.045 })] : [])];
    }),
    ...(bows > 2 && !b ? [n(0, "fiddle", { note: chord[1], secs: BEAT * 2.85, loud: 0.045 })] : []),
    ...(kind === "band" ? Object.entries(aboard).flatMap(([who, many]) => (many ? PARTS[who]?.(many, bar, b, chord) ?? [] : [])) : []),
    ...(crossing === 2 && at % 12 === 0 ? [n(0, "bell", { note: 62, loud: 0.03, secs: 2.4 })] : []),
  ];
}

// ---------- What happens ----------
// What each passenger says as they sit.
const VOICES = {
  clerk: [n(0, "knock", { loud: 0.12, hz: 420 }), n(0.12, "knock", { loud: 0.09, hz: 420 })],
  twin: [n(0, "bell", { note: 81, loud: 0.1, secs: 0.8 }), n(0.13, "bell", { note: 84, loud: 0.1, secs: 0.8 })],
  goose: [n(0, "honk", { loud: 0.16 })],
  fiddler: [n(0, "pluck", { note: 69, loud: 0.13 }), n(0.11, "pluck", { note: 76, loud: 0.13 })],
  sleeper: [n(0, "snore", { loud: 0.2 })],
  smuggler: [n(0, "shush", { loud: 0.12 })],
  inspector: [n(0, "whistle", { note: 96, secs: 0.24, loud: 0.03 }), n(0, "whistle", { note: 97, secs: 0.24, loud: 0.03 })],
  gambler: some(6, (i) => n(i * 0.035, "tick", { loud: 0.1, hz: 2600 + i * 180 })),
  smith: [n(0, "knock", { loud: 0.4, hz: 88 }), n(0.16, "bell", { note: 79, loud: 0.05, secs: 0.9 })],
  goat: [n(0, "bleat", { hz: 430, loud: 0.13, secs: 0.62 })],
  baker: [n(0, "knock", { loud: 0.14, hz: 300 }), n(0.13, "knock", { loud: 0.14, hz: 300 }), n(0.26, "bell", { note: 88, loud: 0.06, secs: 0.8 })],
  pilot: [n(0, "bell", { note: 74, loud: 0.11, secs: 1.4 }), n(0.2, "bell", { note: 74, loud: 0.09, secs: 1.4 })],
  hermit: [n(0, "whistle", { note: 62, secs: 0.7, loud: 0.06 })],
  reporter: [...some(5, (i) => n(i * 0.06, "tick", { loud: 0.11, hz: 3000 + (i % 3) * 250 })), n(0.36, "bell", { note: 93, loud: 0.07, secs: 0.8 })],
  child: [n(0, "whistle", { note: 84, secs: 0.12, loud: 0.05 }), n(0.13, "whistle", { note: 88, secs: 0.2, loud: 0.05 })],
  fisher: [...some(5, (i) => n(i * 0.045, "tick", { loud: 0.06, hz: 1900 })), n(0.28, "plink", { note: 70, loud: 0.16 })],
  balloonist: some(4, (i) => n(i * 0.07, "pluck", { note: 74 + [0, 4, 7, 12][i], loud: 0.08 })),
  cat: [n(0, "meow", { hz: 500, loud: 0.12, secs: 0.55 })],
  swimmer: [n(0, "splash", { loud: 0.12, secs: 0.5 }), n(0.2, "shush", { loud: 0.08 })],
  snowman: some(3, (i) => n(i * 0.1, "bell", { note: 98 - i * 5, loud: 0.05, secs: 1.2 })),
  duchess: some(3, (i) => n(i * 0.12, "bell", { note: [79, 83, 86][i], loud: 0.08, secs: 1.1 })),
  poodle: [n(0, "whistle", { note: 86, secs: 0.09, loud: 0.06 }), n(0.16, "whistle", { note: 88, secs: 0.09, loud: 0.06 })],
  elephant: [n(0, "knock", { loud: 0.4, hz: 50 }), n(0.2, "sorry", { note: 69, secs: 0.6, loud: 0.12 })],
  mouse: some(4, (i) => n(i * 0.05, "tick", { loud: 0.08, hz: 6400 })),
  plumber: [n(0, "creak", { loud: 0.1, hz: 260 }), n(0.22, "creak", { loud: 0.1, hz: 220 }), n(0.42, "splash", { loud: 0.1, secs: 0.4 })],
  bride: [n(0, "bell", { note: 74, loud: 0.1, secs: 1.6 }), n(0.16, "bell", { note: 78, loud: 0.09, secs: 1.6 }), n(0.32, "bell", { note: 81, loud: 0.08, secs: 1.6 })],
  judge: some(3, (i) => n(i * 0.15, "knock", { loud: 0.28, hz: 210 })),
  reveller: [n(0, "whistle", { note: 76, secs: 0.14, loud: 0.06 }), n(0.15, "whistle", { note: 81, secs: 0.34, loud: 0.06 }), ...some(3, (i) => n(0.5 + i * 0.05, "tick", { loud: 0.07, hz: 5000 }))],
  pirate: [n(0, "knock", { loud: 0.3, hz: 120 }), n(0.24, "knock", { loud: 0.2, hz: 330 }), n(0.44, "creak", { loud: 0.1, hz: 170 })],
  acrobat: some(5, (i) => n(i * 0.06, "pluck", { note: 70 + [0, 5, 9, 12, 17][i], loud: 0.08 })),
  granny: [n(0, "bell", { note: 86, loud: 0.07, secs: 0.9 }), n(0.2, "bell", { note: 81, loud: 0.07, secs: 1.2 })],
  cook: [n(0, "bell", { note: 96, loud: 0.08, secs: 0.3 }), n(0.12, "bell", { note: 91, loud: 0.08, secs: 0.4 }), n(0.24, "knock", { loud: 0.14, hz: 260 })],
  farmer: [n(0, "knock", { loud: 0.3, hz: 100 }), n(0.2, "whistle", { note: 74, secs: 0.16, loud: 0.05 }), n(0.36, "whistle", { note: 79, secs: 0.24, loud: 0.05 })],
  fox: [n(0, "pluck", { note: 64, loud: 0.1 }), n(0.1, "pluck", { note: 63, loud: 0.1 }), n(0.2, "pluck", { note: 62, loud: 0.12 })],
};
const later = (secs, notes) => notes.map((note) => ({ ...note, at: note.at + secs }));
const knock = (at, loud = 0.3, hz = 150) => n(at, "knock", { loud, hz });
const bell = (at, note, loud) => n(at, "bell", { note, loud, secs: 2 });
const creak = (at, loud, hz) => n(at, "creak", { loud, hz });
const splash = (at, loud, secs) => n(at, "splash", { loud, secs });
// Each drop is heard, one by one.
const water = (at, drops) => some(drops, (i) => n(at + i * 0.24, "drop", { note: 76 - i * 3 }));

const EVENTS = {
  try: ({ lean = 0 }) => [creak(0, 0.04 + Math.min(6, Math.abs(lean)) * 0.012, 200 + Math.abs(lean) * 14)],
  sit: ({ kind }) => [knock(0), ...later(0.1, VOICES[kind]), n(0.42, "coin", { step: 0 })],
  next: () => some(3, (i) => knock(i * 0.17, 0.06, 240 - i * 20)),
  on: () => [bell(0, 74, 0.12)],
  // A lamp is lit: a match, a breath, and a light coming up.
  lamp: () => [n(0, "tick", { loud: 0.14, hz: 4200 }), n(0.08, "shush", { loud: 0.16 }), n(0.5, "swell"), ...[62, 69, 74, 78, 81, 86].map((note, i) => n(0.75 + i * 0.16, "bell", { note, loud: 0.1 - i * 0.008, secs: 2.4 }))],
  // Something is fitted to the boat: a few taps of a hammer, and the bell to say it's done.
  fit: () => [...[0, 0.17, 0.34, 0.7].map((at, i) => knock(at, i === 3 ? 0.4 : 0.26, i === 3 ? 190 : 260)), creak(0.5, 0.06, 210), bell(1, 81, 0.09)],
  cast: () => [bell(0, 74, 0.14), bell(0.24, 81, 0.12), splash(0.5, 0.07, 0.8), splash(1.4, 0.055, 0.8), ...[0, 3, 5, 7, 10, 12, 15].map((step, i) => n(0.75 + i * 0.09, "coin", { step }))],
  wave: ({ drops }) => [n(0, "swell"), splash(0.35, 0.34, 1.3), creak(0.5, 0.1, 170), ...water(1.1, drops)],
  lean: ({ drops }) => [knock(0), creak(0.05, 0.12, 160), splash(0.2, 0.17, 0.7), ...water(0.55, drops)],
  goats: ({ drops }) => [
    ...[[0, 400, 0.62], [0.3, 520, 0.62], [1, 560, 0.5]].map(([at, hz, secs]) => n(at, "bleat", { hz, secs, loud: 0.13 })),
    knock(0.75, 0.4, 230), knock(0.79, 0.3, 310), creak(0.8, 0.12, 170), splash(1, 0.2, 0.8), ...water(1.35, drops),
  ],
};
// Down it goes, with a sorry tune, and the last word from somebody's goose.
const LOST = [
  splash(0, 0.3, 1.6), ...some(9, (i) => n(0.5 + i * 0.13, "plink", { note: 64 - i * 2, loud: 0.13 })),
  ...[57, 56, 55, 52].map((note, i) => n(1.9 + i * 0.34, "sorry", { note, secs: i === 3 ? 1.3 : 0.4, falls: i === 3 })), n(3.7, "honk", { loud: 0.12 }),
];

// What just happened: trying a seat, somebody sitting, the next one stepping up, casting off,
// the next crossing, or water coming in. `room` is how long the tune is kept down for it.
export function heard(what, more = {}) {
  const notes = EVENTS[what](more);
  const room = { wave: 1.7, goats: 1.9, lean: 1, cast: 1.6 }[what] ?? 0;
  return more.lost ? { notes: [...notes, ...later(1.3, LOST)], room: 5.5, lost: true } : { notes, room, lost: false };
}
