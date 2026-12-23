// Fold's two looks. "Engineering" is the game as written. "Laws of
// reality" is the design's own suggested theme (section 11 of the PDF):
// you aren't building machines, you're discovering how the universe works,
// from Heat, Stone, Motion and Light up. It changes only words on the
// screen, never the rules, saves or seeds, so it can be switched at any
// time and back.
export const LOOKS = {
  engineering: { name: "Engineering", text: "The game as written: a workshop of parts and resources." },
  laws: { name: "Laws of reality", text: "Motion and Stone, Flame and Light: discover how the world works." },
};
export const LOOK_IDS = Object.keys(LOOKS);

// Whole words, capitalised as the game writes them, and their plurals.
export const LAWS = {
  Charge: "Motion",
  Matter: "Stone",
  Cell: "Flame",
  Cells: "Flames",
  Signal: "Light",
  Signals: "Lights",
  Core: "Seed",
  Cores: "Seeds",
  Binder: "Striker",
  Binders: "Strikers",
  Tuner: "Lamp",
  Tuners: "Lamps",
  Separator: "Damper",
  Separators: "Dampers",
  Synchronizer: "Cradle",
  Synchronizers: "Cradles",
  Catalyst: "Mirror",
  Catalysts: "Mirrors",
  Reservoir: "Hearth",
  Reservoirs: "Hearths",
  Relay: "Conduit",
  Relays: "Conduits",
  // The Steamworks (1.21.0).
  Steam: "Breath",
  Alloy: "Iron",
  Press: "Anvil",
  Presses: "Anvils",
  // Lantern Row (1.22.0).
  Oil: "Dew",
  "Lens Grinder": "Prism",
  "Lens Grinders": "Prisms",
  // The Undercroft (1.23.0). Lantern Row is a place, and keeps its name.
  "Lantern Row": "Lantern Row",
  Lantern: "Beacon",
  Lanterns: "Beacons",
  Sentry: "Ward",
  Sentries: "Wards",
  // The Belltower (1.24.0).
  Moment: "Tick",
  Moments: "Ticks",
  Echo: "Ripple",
  Echoes: "Ripples",
};

// Whole lines that read better rewritten than word for word: what each
// part does, said as a law.
export const LAW_LINES = {
  "Binds a Charge and a Matter into a Cell.": "Strikes Motion against Stone, and a Flame catches.",
  "Tunes a Cell into a Signal.": "A Flame, tended, gives Light.",
  "Splits a Cell back into a Charge and a Matter.": "Damps a Flame back into the Motion and Stone it came from.",
  "Joins a Cell and a Signal into a Core, but only if they arrive in the same beat. Whatever is left at the end of a beat is lost. Next to a Catalyst that holds a Signal, it also fuses two Cells into a Core.":
    "Where Flame and Light meet in the same beat, a Seed takes root. Whatever waits alone at the end of a beat is lost. Beside a Mirror that holds a Light, two Flames are enough.",
  "Takes in one Signal and keeps it for good. While it holds one, the parts next to it work twice a beat, and their links carry two; a Synchronizer next to it can fuse two Cells into a Core.":
    "Catches one Light and keeps it for good. While it shines, the parts beside it work twice a beat, and their links carry two; a Cradle beside it can root a Seed from two Flames.",
  "Build a network that turns Charge and Matter into what the world needs. When a process works, fold it into a part of its own.":
    "Discover how the world works: strike Motion against Stone, tend the Flame into Light. When a process works, fold it into a law of your own.",
};

const RE = new RegExp(`\\b(${Object.keys(LAWS).sort((a, b) => b.length - a.length).join("|")})\\b`, "g");

// A text in the Laws look. Already-changed text is left as it is.
export function say(text) {
  if (!text) return text;
  if (LAW_LINES[text]) return LAW_LINES[text];
  const trimmed = text.trim();
  if (trimmed !== text && LAW_LINES[trimmed]) return text.replace(trimmed, LAW_LINES[trimmed]);
  return text.replace(RE, (w) => LAWS[w]);
}
