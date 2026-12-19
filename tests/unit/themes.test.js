// Colour themes: every palette app/themes.js lists has a light and a dark
// block in styles.css that sets every colour, and each pair of colours that
// meet on screen is readable (WCAG 2 contrast).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PALETTES, PALETTE_IDS, DEFAULT_PALETTE, parseHex, mix } from "../../app/themes.js";
import { themed } from "../../app/game/render.js";

const css = readFileSync(new URL("../../app/styles.css", import.meta.url), "utf8");
const KEYS = ["bg", "surface", "surface-2", "text", "muted", "accent", "accent-text", "accent-soft", "danger", "border"];

// The custom properties set by the first rule whose selector list starts with
// `selector`.
function block(selector) {
  const at = css.indexOf(`${selector} {`) >= 0 ? css.indexOf(`${selector} {`) : css.indexOf(`${selector},`);
  if (at < 0) return null;
  const body = css.slice(css.indexOf("{", at) + 1, css.indexOf("}", at));
  return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
}
const light = (id) => block(`[data-palette="${id}"]`);
const dark = (id) => block(`[data-theme="dark"][data-palette="${id}"]`);

function luminance(hex) {
  return parseHex(hex)
    .map((v) => v / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
}
const contrast = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

test("every colour theme sets every colour, in light and in dark", () => {
  assert.ok(PALETTE_IDS.includes(DEFAULT_PALETTE));
  assert.equal(new Set(PALETTE_IDS).size, PALETTES.length, "ids are unique");
  for (const id of PALETTE_IDS) {
    assert.match(id, /^[a-z]{1,16}$/, "the theme script in index.html only takes ids like this");
    for (const [mode, vars] of [["light", light(id)], ["dark", dark(id)]]) {
      assert.ok(vars, `${id} has a ${mode} block`);
      for (const k of KEYS) assert.ok(parseHex(vars[k]), `${id} (${mode}) sets --${k} to a hex colour`);
    }
  }
  // And nothing in styles.css themes a palette the picker doesn't offer.
  const inCss = new Set([...css.matchAll(/\[data-palette="([a-z]+)"\]/g)].map((m) => m[1]));
  assert.deepEqual([...inCss].sort(), [...PALETTE_IDS].sort());
});

test("the default theme is the original look: :root holds the same colours", () => {
  const root = block(":root");
  const rootDark = block(':root[data-theme="dark"]');
  for (const k of KEYS) {
    assert.equal(root[k], light(DEFAULT_PALETTE)[k], `--${k} (light)`);
    assert.equal(rootDark[k], dark(DEFAULT_PALETTE)[k], `--${k} (dark)`);
  }
});

test("every colour theme is readable in light and in dark", () => {
  const fails = [];
  const need = (id, mode, what, a, b, min) => {
    const c = contrast(a, b);
    if (c < min) fails.push(`${id} ${mode}: ${what} ${c.toFixed(2)} < ${min}`);
  };
  for (const id of PALETTE_IDS) {
    for (const [mode, v] of [["light", light(id)], ["dark", dark(id)]]) {
      for (const bg of ["bg", "surface", "surface-2", "accent-soft"]) need(id, mode, `text on ${bg}`, v.text, v[bg], 7);
      for (const bg of ["bg", "surface", "surface-2"]) need(id, mode, `muted on ${bg}`, v.muted, v[bg], 4.5);
      need(id, mode, "button text on accent", v["accent-text"], v.accent, 4.5);
      for (const bg of ["bg", "surface"]) need(id, mode, `accent on ${bg}`, v.accent, v[bg], 4.5);
      need(id, mode, "danger on surface", v.danger, v.surface, 4.5);
    }
  }
  assert.deepEqual(fails, []);
});

test("Stash & Dash takes its sky, walls and player from the theme", () => {
  const base = { sky: "#000000", wall: "#000000", player: "#000000", gem: "#e0447c", spike: "#b3261e" };
  for (const id of PALETTE_IDS) {
    const l = themed(base, "light", light(id));
    assert.equal(l.sky, light(id).bg);
    assert.equal(l.player, light(id).accent);
    assert.equal(l.gem, base.gem, "colours that mean something stay");
    assert.equal(l.spike, base.spike);
    assert.ok(contrast(l.player, l.sky) >= 3, `${id}: the player stands out from the sky`);
    const d = themed(base, "dark", dark(id));
    assert.equal(d.sky, dark(id).bg);
    assert.equal(d.wall, dark(id)["accent-soft"]);
    assert.ok(contrast(d.player, d.sky) >= 3, `${id} (dark): the player stands out from the sky`);
  }
  assert.equal(themed(base, "light", {}), base, "no theme colours: the base palette");
  assert.equal(mix("#000000", "#ffffff", 0.5), "#808080");
});
