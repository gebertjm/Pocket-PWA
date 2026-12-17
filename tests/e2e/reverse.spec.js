import { test, expect } from "@playwright/test";
import { LOOM_MAP as L } from "../../app/lattice/loom-save.js";
import { sanitizeLoom, weave, drifterAt } from "../../app/lattice/loom.js";

// The Pattern's Reverse on screen (0.12.0): going through a stitch, the
// layer button, a hidden trial dressed as a passage, and the Moth, seen only
// in view. Saves are built with the rules themselves.

const problems = new WeakMap();
test.beforeEach(async ({ page }) => {
  const found = [];
  problems.set(page, found);
  page.on("pageerror", (error) => found.push(error.message));
  page.on("console", (m) => {
    if (m.type() === "error" || /Content Security Policy/i.test(m.text())) found.push(m.text());
  });
});
test.afterEach(async ({ page }) => {
  expect(problems.get(page), "page errors, console errors or CSP violations").toEqual([]);
});

const CHAPTERS = 13;
const CTX = { chapters: new Set(Array.from({ length: CHAPTERS }, (_, i) => i + 1)), stars: CHAPTERS * 4 * 3 };
const PATTERN = Object.values(L.nodes).filter((n) => n.era === 3);
const moth = L.drifters.find((d) => d.id === "dMoth");

// Eras I and II done, through the Gate of the Pattern; then every node of
// the Pattern woven that `keep` says (its trials aside), standing at `at`.
// The Moth walks unless `mothGone`.
function pattern(at, keep, { mothGone = true, beat = null } = {}) {
  const woven = {};
  const trials = {};
  for (const n of Object.values(L.nodes)) {
    if (n.era === 3 || n.kind === "hub" || n.kind === "pattern") continue;
    if (n.kind === "trial") {
      trials[n.id] = { done: true, relic: true, par: true, pure: true, best: 10, exits: Object.fromEntries((n.exits || []).map((x) => [x, true])) };
    } else woven[n.id] = true;
  }
  const drifters = Object.fromEntries(L.drifters.filter((d) => d.id !== "dUnpicker" && (mothGone || d !== moth)).map((d) => [d.id, true]));
  const untied = Object.fromEntries(L.threads.filter((t) => t.kind === "knot").map((t) => [t.pair, true]));
  const st = weave(L, sanitizeLoom(L, { at: "hO", beat: 40, spent: 0, woven, trials, gateBeat: 40, doctrine: "swift", drifters, untied }), "hP", CTX);
  for (const n of PATTERN) if (n.kind !== "trial" && keep(n)) st.woven[n.id] = true;
  return sanitizeLoom(L, { ...st, at, line: [at], beat: beat ?? st.beat });
}
const onFace = (n) => n.layer === "face";

const setUp = (page, loom) =>
  page.addInitScript(([chapters, loom]) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    const levels = {};
    for (let c = 1; c <= chapters; c++) for (let n = 1; n <= 4; n++) levels[`${c}-${n}`] = { done: true, relic: true, best: 99 };
    localStorage.setItem("pocket-lattice-v1", JSON.stringify({ levels }));
    localStorage.setItem("pocket-loom-v1", JSON.stringify(loom));
  }, [CHAPTERS, loom]);

const node = (page, id) => page.locator(`#loom-board [data-id="${id}"]`);
const sheet = (page) => page.locator("#loom-sheet");
const pad = (page) => page.locator(".lpad");
const board = (page) => page.locator("#loom-board");
const layerButton = (page) => page.locator("#loom-layer");
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("pocket-loom-v1")));
const opacity = (loc) => loc.evaluate((x) => Number(getComputedStyle(x).opacity));

test("a stitch takes you down to the Reverse for no Beat, and the view goes with you", async ({ page }) => {
  const start = pattern("p5_7", onFace);
  await setUp(page, start);
  await page.goto("./#/loom");
  // On the Face, with the Reverse below seen only at the stitch.
  await expect(board(page)).not.toHaveClass(/is-reverse/);
  await expect(layerButton(page)).toBeVisible();
  await expect(layerButton(page)).toHaveAttribute("aria-pressed", "false");
  await expect(sheet(page)).toContainText("Stitch to the Reverse");
  await pad(page).getByRole("button", { name: "Down, stitch to the Reverse · new · no Beat" }).click();
  const st = await saved(page);
  expect(st.at).toBe("r5_7");
  expect(st.beat).toBe(start.beat);
  await expect(board(page)).toHaveClass(/is-reverse/);
  await expect(layerButton(page)).toHaveAttribute("aria-pressed", "true");
  await expect(layerButton(page)).toHaveAttribute("aria-label", "Show the Face");
  await expect(page.locator("#loom-hint")).toContainText("You're on the Reverse");
  // And back up.
  await pad(page).getByRole("button", { name: "Up, stitch to the Face · no Beat" }).click();
  expect((await saved(page)).at).toBe("p5_7");
  await expect(board(page)).not.toHaveClass(/is-reverse/);
});

test("the layer button shows the other layer, with the first faint beneath it", async ({ page }) => {
  await setUp(page, pattern("r5_8", (n) => onFace(n) || n.region === "underweave"));
  await page.goto("./#/loom");
  await expect(board(page)).toHaveClass(/is-reverse/);
  // The Reverse is shown; the Face under it is faint and can't be tapped.
  expect(await opacity(node(page, "r5_8"))).toBe(1);
  expect(await opacity(node(page, "p5_8"))).toBeLessThan(0.5);
  await layerButton(page).click();
  await expect(board(page)).not.toHaveClass(/is-reverse/);
  await expect(layerButton(page)).toHaveAttribute("aria-pressed", "false");
  expect(await opacity(node(page, "p5_8"))).toBe(1);
  expect(await opacity(node(page, "r5_8"))).toBeLessThan(0.5);
  // The Needle hasn't moved: switching layers is only the view.
  expect((await saved(page)).at).toBe("r5_8");
  await layerButton(page).click();
  await expect(board(page)).toHaveClass(/is-reverse/);
});

test("the layer button stays hidden until you've seen the Reverse", async ({ page }) => {
  await setUp(page, pattern("p10_1", (n) => n.id === "p10_1"));
  await page.goto("./#/loom");
  await expect(node(page, "p10_1")).toBeVisible();
  await expect(layerButton(page)).toBeHidden();
});

test("a hidden trial looks like a passage until you stand next to it", async ({ page }) => {
  // The Underweave woven but the Blind Weave's two neighbours: its Beacon
  // shows the trial's spot, but not what it is.
  const near = ["r17_10", "r17_12"];
  await setUp(page, pattern("r16_12", (n) => onFace(n) || (n.region === "underweave" && !near.includes(n.id))));
  await page.goto("./#/loom");
  await expect(node(page, "r17_11")).toHaveClass(/is-veiled/);
  await node(page, "r17_11").locator(".lm__hit").tap({ force: true });
  await expect(sheet(page)).toContainText("Passage · Underweave");
  await expect(sheet(page)).toContainText("Stand next to it to see what");
  await expect(sheet(page).getByRole("button", { name: /Enter trial/ })).toHaveCount(0);
  // One step closer and it shows for what it is.
  await node(page, "r16_12").locator(".lm__hit").tap({ force: true });
  await pad(page).getByRole("button", { name: /^east: Passage, new/ }).click();
  await expect(node(page, "r17_11")).not.toHaveClass(/is-veiled/);
  await node(page, "r17_11").locator(".lm__hit").tap({ force: true });
  await expect(sheet(page)).toContainText("The Blind Weave");
  await expect(sheet(page)).toContainText("Clearing it gives the Signet charm");
});

test("the Moth is drawn only while it's in view", async ({ page }) => {
  // Standing by its ring as it walks past, then far from it.
  const beat = Math.ceil(41 / moth.route.length) * moth.route.length;
  const under = (n) => onFace(n) || n.region === "underweave";
  const near = pattern("r14_12", under, { mothGone: false, beat });
  expect(drifterAt(moth, near.beat)).toBe("r13_13");
  await setUp(page, near);
  await page.goto("./#/loom");
  await expect(page.locator('[data-drifter="dMoth"]')).toBeVisible();
  await page.evaluate((far) => {
    localStorage.setItem("pocket-loom-v1", JSON.stringify(far));
  }, pattern("r3_7", under, { mothGone: false, beat }));
  await page.reload();
  await expect(node(page, "r3_7")).toBeVisible();
  await expect(page.locator('[data-drifter="dMoth"]')).toBeHidden();
});
