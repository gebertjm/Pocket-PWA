// Scenes behind the Lattice boards: every stage, trial and skirmish wears a
// scene; every scene has a light and a dark palette in styles.css; and the
// board's ink stays readable on each scene's ground (WCAG 2 contrast).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SCENES, sceneFor } from "../../app/lattice/scenes.js";
import { LEVELS } from "../../app/lattice/levels.js";
import { TRIALS, SKIRMISHES } from "../../app/lattice/trials.js";
import { LOOM_MAP } from "../../app/lattice/loom-save.js";
import { parseHex } from "../../app/themes.js";
import { FRAME } from "../../app/lattice/loom-art.js";

const css = readFileSync(new URL("../../app/styles.css", import.meta.url), "utf8");

function block(selector) {
  const at = css.indexOf(`${selector} {`);
  if (at < 0) return null;
  const body = css.slice(css.indexOf("{", at) + 1, css.indexOf("}", at));
  return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
}

function luminance(hex) {
  return parseHex(hex)
    .map((v) => v / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
}
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

test("every stage wears its chapter's scene, and Masterworks are gilded", () => {
  const byChapter = new Map();
  for (const level of LEVELS) {
    const scene = sceneFor(level, false);
    assert.ok(SCENES.includes(scene), `${level.id}: ${scene}`);
    const chapter = Number(level.id.split("-")[0]);
    if (byChapter.has(chapter)) assert.equal(scene, byChapter.get(chapter), level.id);
    byChapter.set(chapter, scene);
  }
  for (const c of [3, 8, 13]) assert.equal(byChapter.get(c), "gilt", `chapter ${c}`);
  // The other chapters each have a scene of their own.
  const plain = [...byChapter].filter(([c]) => ![3, 8, 13].includes(c)).map(([, s]) => s);
  assert.equal(new Set(plain).size, plain.length, plain.join(" "));
});

test("trials wear their lane's or reach's scene; each Ordeal has its own", () => {
  const ordeals = new Set();
  for (const def of [...TRIALS, ...SKIRMISHES]) {
    const scene = sceneFor(def, true);
    assert.ok(SCENES.includes(scene), `${def.id}: ${scene}`);
    if (def.ordeal) ordeals.add(scene);
  }
  assert.deepEqual([...ordeals].sort(), ["clock", "loom", "tapestry"]);
  const others = [...TRIALS, ...SKIRMISHES].filter((d) => !d.ordeal).map((d) => sceneFor(d, true));
  for (const s of ordeals) assert.ok(!others.includes(s), `${s} is the Ordeal's alone`);
  assert.equal(sceneFor(TRIALS.find((t) => t.id === "t1"), true), "currents");
  assert.equal(sceneFor(TRIALS.find((t) => t.id === "f1"), true), "forge");
  // The Pattern: its Face is woven cloth, its Reverse the back of the cloth.
  for (const def of TRIALS.filter((t) => LOOM_MAP.nodes[t.id].era === 3 && !t.ordeal)) {
    assert.equal(sceneFor(def, true), LOOM_MAP.nodes[def.id].layer === "reverse" ? "reverse" : "cloth", def.id);
  }
  assert.equal(sceneFor(SKIRMISHES.find((s) => s.id === "dMoth"), true), "reverse");
});

test("every scene has a light and a dark palette, and the board's ink reads on it", () => {
  const ink = { light: block(".lattice")["l-ink"], dark: block(':root[data-theme="dark"] .lattice')["l-ink"] };
  for (const scene of SCENES) {
    for (const [theme, sel] of [["light", `.lattice[data-scene="${scene}"]`], ["dark", `:root[data-theme="dark"] .lattice[data-scene="${scene}"]`]]) {
      const b = block(sel);
      assert.ok(b, `${scene} ${theme}: no palette`);
      for (const k of ["l-bg", "l-halo", "s-a", "s-b"]) assert.match(b[k] ?? "", /^#[0-9a-f]{6}$/i, `${scene} ${theme} --${k}`);
      assert.equal(b["l-halo"], b["l-bg"], `${scene} ${theme}: label halos match the ground`);
      const ratio = contrast(ink[theme], b["l-bg"]);
      assert.ok(ratio >= 7, `${scene} ${theme}: ink on ground ${ratio.toFixed(2)}`);
    }
  }
});

test("the Loom's frame takes room on every side of the map", () => {
  for (const side of ["top", "bottom", "side"]) assert.ok(FRAME[side] > 0.5, side);
});
