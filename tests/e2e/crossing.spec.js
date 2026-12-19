import { test, expect } from "@playwright/test";
import { LOOM_MAP as L } from "../../app/lattice/loom-save.js";
import { sanitizeLoom, weave, beginCrossing, crossingRoute, step, walk, hold, reelIn, hook } from "../../app/lattice/loom.js";

// The Crossing on screen (1.1.0): begun at the Gate of the Pattern once The
// Whole Cloth is won, the map dark and the laid lines put by, given up, and
// finished in the Heart. Saves are built with the rules themselves.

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
const WARDENS = PATTERN.filter((n) => n.kind === "trial" && n.seal).map((n) => n.id);
const HEART_KNOTS = L.threads.filter((t) => t.heart).map((t) => t.pair);
const done = () => ({ done: true, relic: true, par: true, pure: true, best: 10, exits: {} });

const SPUR = ["r10_10", "r10_9", "r11_9"];
// Eras I and II done, through the Gate of the Pattern, then the Pattern
// woven but its trials, the Heart and the spur up to it under the Heart
// Knots (unless `heart`) and `except`; `wardens` beaten (and The Whole Cloth
// if `cloth`), `untied` Heart Knots open; standing at `at`.
function pattern(at, { wardens = WARDENS, untied = [], heart = false, cloth = false, except = [], extra = {} } = {}) {
  const woven = {};
  const trials = {};
  for (const n of Object.values(L.nodes)) {
    if (n.era === 3 || n.kind === "hub" || n.kind === "pattern") continue;
    if (n.kind === "trial") trials[n.id] = { ...done(), exits: Object.fromEntries((n.exits || []).map((x) => [x, true])) };
    else woven[n.id] = true;
  }
  const drifters = Object.fromEntries(L.drifters.map((d) => [d.id, true]));
  const knots = Object.fromEntries(L.threads.filter((t) => t.kind === "knot" && !t.heart).map((t) => [t.pair, true]));
  for (const p of untied) knots[p] = true;
  const st = weave(L, sanitizeLoom(L, { at: "hO", beat: 40, spent: 0, woven, trials, gateBeat: 40, doctrine: "swift", drifters, untied: knots }), "hP", CTX);
  const out = (n) => !heart && (n.region === "heart" || SPUR.includes(n.id));
  for (const n of PATTERN) if (n.kind !== "trial" && !out(n) && !except.includes(n.id)) st.woven[n.id] = true;
  for (const id of [...wardens, ...(cloth ? ["p10_11"] : [])]) st.trials[id] = done();
  return sanitizeLoom(L, { ...st, at, line: [at], ...extra });
}

const setUp = (page, loom) =>
  page.addInitScript(([chapters, loom]) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    const levels = {};
    for (let c = 1; c <= chapters; c++) for (let n = 1; n <= 4; n++) levels[`${c}-${n}`] = { done: true, relic: true, best: 99 };
    localStorage.setItem("pocket-lattice-v1", JSON.stringify({ levels }));
    localStorage.setItem("pocket-loom-v1", JSON.stringify(loom));
  }, [CHAPTERS, loom]);

const sheet = (page) => page.locator("#loom-sheet");
const tap = (page, id) => page.locator(`#loom-board [data-id="${id}"] .lm__hit`).tap({ force: true });
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("pocket-loom-v1")));

// The era won, standing at the Gate of the Pattern, with one laid line.
function won(extra = {}) {
  const st = pattern("hP", { untied: HEART_KNOTS, heart: true, cloth: true, extra: { beat: 300, deep: 200, crossing: 41, ...extra } });
  return st;
}
const replay = (s, moves) => moves.reduce((x, m) => (m.step ? step(L, x, m.step, CTX) : m.walk ? walk(L, x, m.walk, CTX) : m.hold ? hold(L, x, CTX) : m.reel ? reelIn(L, x) : hook(L, x, m.hook)), s);

test("the Crossing begins at the Gate once The Whole Cloth is won, and can be given up", async ({ page }) => {
  // A laid line from the Gate's side, to see it put by and brought back.
  const laid = { "hP-p10_1": ["hP", "p10_1"] };
  const start = sanitizeLoom(L, { ...won(), laid });
  expect(start.laid).toEqual(laid);
  await setUp(page, start);
  await page.goto("./#/loom");
  const before = await page.locator("#loom-board .lm.is-dark").count();
  await sheet(page).getByRole("button", { name: "Begin the Crossing" }).click();
  const st = await saved(page);
  expect(st.run.par).toBeGreaterThan(0);
  expect(st.laid).toEqual({});
  await expect(page.locator("#loom-sub")).toContainText(`Crossing · 0 Beats · par ${st.run.par}`);
  // The map is dark again, but round the Gate.
  expect(await page.locator("#loom-board .lm.is-dark").count()).toBeGreaterThan(before + 200);
  await expect(sheet(page)).toContainText("On the Crossing: 0 Beats so far");
  await expect(sheet(page).getByRole("button", { name: /^Travel to/ })).toHaveCount(0);
  await expect(sheet(page).getByRole("button", { name: /^The Searching Hand/ })).toHaveCount(0);
  await sheet(page).getByRole("button", { name: "Give up the Crossing" }).click();
  const after = await saved(page);
  expect(after.run).toBeNull();
  expect(after.laid).toEqual(start.laid);
  expect(await page.locator("#loom-board .lm.is-dark").count()).toBe(before);
});

test("reaching the Heart finishes the Crossing, with its Beats against par", async ({ page }) => {
  // Begun, then walked by the solver's route to one move short of the Heart.
  const run = beginCrossing(L, won());
  const route = crossingRoute(L, run);
  const near = replay(run, route.moves.slice(0, -1));
  expect(near.run).not.toBeNull();
  expect(route.moves.at(-1)).toEqual({ step: "p11_9" });
  await setUp(page, near);
  await page.goto("./#/loom");
  await page.locator(".lpad").getByRole("button", { name: /^Up, stitch to the Face/ }).click();
  await expect(page.locator("#loom-hint")).toContainText(`The Crossing is done: ${route.beats} Beats (par ${route.beats}, matched).`);
  const st = await saved(page);
  expect(st.run).toBeNull();
  expect(st.crossBest).toEqual({ beats: route.beats, par: route.beats });
  await expect(page.locator("#loom-sub")).not.toContainText("Crossing");
});

test("on the Crossing a cleared trial is walked through, not played", async ({ page }) => {
  // The par route walks over a cleared Warden's node: stop just before it.
  const run = beginCrossing(L, won());
  const route = crossingRoute(L, run);
  const k = route.moves.findIndex((m) => m.walk);
  expect(k).toBeGreaterThan(0);
  const id = route.moves[k].walk;
  await setUp(page, replay(run, route.moves.slice(0, k)));
  await page.goto("./#/loom");
  await tap(page, id);
  await expect(sheet(page)).toContainText("Trials wait while you're on the Crossing");
  await expect(sheet(page).getByRole("button", { name: /^(Play again|Enter trial)/ })).toHaveCount(0);
  await sheet(page).getByRole("button", { name: /^Walk here/ }).click();
  const st = await saved(page);
  expect(st.at).toBe(id);
  expect(st.run).not.toBeNull();
});

test("no Crossing before The Whole Cloth is won", async ({ page }) => {
  await setUp(page, pattern("hP", { untied: HEART_KNOTS, heart: true }));
  await page.goto("./#/loom");
  await expect(sheet(page)).toContainText("Gate of the Pattern");
  await expect(sheet(page).getByRole("button", { name: "Begin the Crossing" })).toHaveCount(0);
});
