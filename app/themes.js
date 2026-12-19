// Colour themes. Each palette is a set of CSS custom properties in
// styles.css, one block for light and one for dark ([data-palette="id"]);
// <html data-palette> picks one and <html data-theme> the mode. The shell,
// the Lattice board's glow and Stash & Dash's sky, walls and player all follow
// it; colours that mean something in a game (node kinds, hazards) don't.
// tests/unit/themes.test.js checks every palette's contrast.

export const PALETTES = Object.freeze([
  { id: "lavender", name: "Lavender" },
  { id: "ocean", name: "Ocean" },
  { id: "forest", name: "Forest" },
  { id: "ember", name: "Ember" },
  { id: "rose", name: "Rose" },
  { id: "graphite", name: "Graphite" },
]);
export const DEFAULT_PALETTE = "lavender";
export const PALETTE_IDS = Object.freeze(PALETTES.map((p) => p.id));

// "#rrggbb" (or "#rgb") to [r, g, b]; null for anything else.
export function parseHex(value) {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(value).trim());
  if (!m) return null;
  const h = m[1].length === 3 ? m[1].replace(/./g, "$&$&") : m[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}

const toHex = (rgb) => `#${rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("")}`;

// `a` mixed with `b`, `t` of the way to `b` (0..1); both "#rrggbb".
export function mix(a, b, t) {
  const x = parseHex(a);
  const y = parseHex(b);
  if (!x || !y) return a;
  return toHex(x.map((v, i) => v + (y[i] - v) * t));
}

// The theme's colours as the page has them now: { bg, accent, ... } for each
// `--name` asked for that is a hex colour.
export function themeColors(names, root = document.documentElement) {
  const style = getComputedStyle(root);
  const out = {};
  for (const name of names) {
    const value = style.getPropertyValue(`--${name}`).trim();
    if (parseHex(value)) out[name] = value;
  }
  return out;
}
