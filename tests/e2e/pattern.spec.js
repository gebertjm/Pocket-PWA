import { test, expect } from "@playwright/test";
import { LOOM_MAP as L } from "../../app/lattice/loom-save.js";
import { sanitizeLoom, weave, step, spoolLength } from "../../app/lattice/loom.js";

// The Loom's era III, the Pattern, on screen: the Dark, the step pad, your
// line, reeling in, tying off and the map button. Saves are built with the
// rules themselves, so they stay valid when the map changes.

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

// Eras I and II done (the Weft's Drifters beaten), standing at `at` outside
// the Pattern.
function erasDone(at = "hO") {
  const woven = {};
  const trials = {};
  for (const n of Object.values(L.nodes)) {
    if (n.era === 3 || n.kind === "hub" || n.kind === "pattern") continue;
    if (n.kind === "trial") {
      trials[n.id] = { done: true, relic: true, par: true, pure: true, best: 10, exits: Object.fromEntries((n.exits || []).map((x) => [x, true])) };
    } else woven[n.id] = true;
  }
  const drifters = Object.fromEntries(L.drifters.filter((d) => d.id !== "dUnpicker").map((d) => [d.id, true]));
  const untied = Object.fromEntries(L.threads.filter((t) => t.kind === "knot").map((t) => [t.pair, true]));
  return sanitizeLoom(L, { at, beat: 40, spent: 0, woven, trials, gateBeat: 40, doctrine: "swift", drifters, untied });
}
// ...then through the Gate of the Pattern and along `ids`.
const inPattern = (ids = []) => ids.reduce((s, id) => step(L, s, id, CTX), weave(L, erasDone(), "hP", CTX));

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
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("pocket-loom-v1")));

test("weaving the Gate of the Pattern opens it: the map past it is dark", async ({ page }) => {
  await setUp(page, erasDone());
  await page.goto("./#/loom");
  await node(page, "hP").locator(".lm__ring").tap({ force: true });
  await expect(sheet(page)).toContainText("It needs 3 reach seals; you have 4.");
  await sheet(page).getByRole("button", { name: /^Weave/ }).click();
  await expect(node(page, "hP")).toHaveClass(/is-here/);
  await expect(page.locator("#loom-hint")).toContainText("Past the Gate the Pattern is dark");
  // Only the Anchor beyond the Gate is seen; the rest is dark.
  await expect(node(page, "p10_1")).toBeVisible();
  await expect(node(page, "p9_1")).toBeHidden();
  await expect(node(page, "p10_18")).toBeHidden();
  await expect(page.locator("#loom-stats .lstat--spool")).toHaveText(`0/${spoolLength(L, await saved(page))}`);
  await expect(pad(page).getByRole("button", { name: /^south: Anchor/ })).toBeEnabled();
});

test("the step pad walks one thread at a time, weaving as it goes; there's no Recall", async ({ page }) => {
  await setUp(page, inPattern(["p10_1"]));
  await page.goto("./#/loom");
  await expect(page.locator("#loom-recall")).toBeDisabled();
  await pad(page).getByRole("button", { name: "west: Passage, new" }).click();
  let st = await saved(page);
  expect(st.at).toBe("p9_1");
  expect(st.line).toEqual(["p10_1", "p9_1"]);
  await expect(page.locator("#loom-stats .lstat--spool")).toHaveText(/^1\//);
  await expect(node(page, "p9_2")).toBeVisible();
  await expect(sheet(page)).toContainText("Your line: 1 of");
  await expect(sheet(page)).toContainText("There's no Recall in the Pattern");
  // Wait: a Beat passes, free.
  await pad(page).getByRole("button", { name: "Wait a Beat" }).click();
  st = await saved(page);
  expect(st.beat).toBe(inPattern(["p10_1", "p9_1"]).beat + 1);
  expect(st.spent).toBe(0);
  // Back onto your line winds it in.
  await pad(page).getByRole("button", { name: /^east: Anchor/ }).click();
  expect((await saved(page)).line).toEqual(["p10_1"]);
});

const OUT = ["p10_1", "p9_1", "p9_2", "p9_3", "p8_3", "p8_4", "p9_4"];

test("reel in to your Anchor, for no Beats", async ({ page }) => {
  const st = inPattern(OUT);
  await setUp(page, st);
  await page.goto("./#/loom");
  await sheet(page).getByRole("button", { name: "Reel in to Anchor by the Gate · no Beats" }).click();
  const after = await saved(page);
  expect(after.at).toBe("p10_1");
  expect(after.line).toEqual(["p10_1"]);
  expect(after.beat).toBe(st.beat);
});

test("tie off on another Anchor to lay a line, and run it in 1 Beat", async ({ page }) => {
  const far = inPattern([...OUT, "p10_4", "p11_4", "p11_3"]);
  await setUp(page, far);
  await page.goto("./#/loom");
  await sheet(page).getByRole("button", { name: "Tie off · lay a line to Anchor by the Gate" }).click();
  let st = await saved(page);
  expect(Object.values(st.laid)).toEqual([far.line]);
  await expect(page.locator(".lm-laid__line")).toHaveCount(1);
  await sheet(page).getByRole("button", { name: "Run the laid line to Anchor by the Gate · 1 Beat" }).click();
  st = await saved(page);
  expect(st.at).toBe("p10_1");
  expect(st.beat).toBe(far.beat + 1);
});

test("the map button shows all you've seen, and back", async ({ page }) => {
  await setUp(page, inPattern(["p10_1", "p9_1", "p9_2"]));
  await page.goto("./#/loom");
  const box = () => page.locator("#loom-board").getAttribute("viewBox");
  const near = await box();
  await page.locator("#loom-map").click();
  await expect(page.locator("#loom-map")).toHaveAttribute("aria-pressed", "true");
  const far = await box();
  expect(Number(far.split(" ")[2])).toBeGreaterThanOrEqual(Number(near.split(" ")[2]));
  await page.locator("#loom-map").click();
  await expect(page.locator("#loom-map")).toHaveAttribute("aria-pressed", "false");
  expect(await box()).toBe(near);
});

// All of the Pattern woven but its trials and `except`, standing at `at`
// (an Anchor), then along `ids`.
function wovenPattern(at, except = [], ids = []) {
  const st = inPattern();
  const woven = { ...st.woven };
  for (const n of Object.values(L.nodes)) if (n.era === 3 && n.kind !== "trial" && !except.includes(n.id)) woven[n.id] = true;
  return ids.reduce((s, id) => step(L, s, id, CTX), sanitizeLoom(L, { ...st, woven, at, line: [at] }));
}
const thread = (page, pair) => page.locator(`#loom-board .lt[data-pair="${pair}"]`);

test("a treadle raises its set; a thread that changed out of sight stays as you saw it, faded", async ({ page }) => {
  // No Lamplighter and no Heddles motif: you see one thread round you, and
  // your map can be out of date.
  await setUp(page, wovenPattern("p3_11", ["p13_2", "p3_6"], ["p3_10"]));
  await page.goto("./#/loom");
  await expect(page.locator("#loom-stats .lstat--treadle")).toHaveClass(/lstat--set1/);
  await expect(sheet(page)).toContainText("The Heddles: set 1 (solid) is raised.");
  await expect(thread(page, "p3_9-p4_9")).toHaveClass(/is-open/);
  await pad(page).locator('[data-step="p2_10"]').click();
  await expect(page.locator("#loom-hint")).toContainText("A treadle raises its set of threads and lowers the others");
  const st = await saved(page);
  expect(st.treadles).toEqual({ heddles: "2" });
  expect(st.memo["p3_9-p4_9"]).toBe(true);
  await expect(page.locator("#loom-stats .lstat--treadle")).toHaveClass(/lstat--set2/);
  // Out of sight, the set 1 thread still looks open on your map, faded.
  await expect(thread(page, "p3_9-p4_9")).toHaveClass(/is-stale/);
  await expect(thread(page, "p3_9-p4_9")).toHaveClass(/is-open/);
  await expect(sheet(page)).toContainText(`${Object.keys(st.memo).length} threads may have changed since you saw them`);
});

test("a float carries you past an eddy; with the Grip you can stop there and ride on", async ({ page }) => {
  await setUp(page, wovenPattern("p17_7", ["p13_15", "p14_16"]));
  await page.goto("./#/loom");
  // Without Grip the pad's float move goes to the float's end.
  const ride = pad(page).locator('[data-step="p17_11"]');
  await expect(ride).toHaveAttribute("aria-label", /float · 1 Beat/);
  await expect(pad(page).locator('[data-step="p17_9"]')).toHaveCount(0);
  await ride.click();
  let st = await saved(page);
  expect(st.at).toBe("p17_11");
  expect(st.line).toEqual(["p17_7", "p17_11"]);
});

test("with the Grip, stop at an eddy and ride on from there", async ({ page }) => {
  await setUp(page, wovenPattern("p17_7", ["p14_16"]));
  await page.goto("./#/loom");
  // The pad stops at the eddy; riding on to the float's end is a button.
  await expect(sheet(page).getByRole("button", { name: /^Ride on to .* · 1 Beat$/ })).toBeVisible();
  await pad(page).locator('[data-step="p17_9"]').click();
  expect((await saved(page)).at).toBe("p17_9");
  await expect(sheet(page)).toContainText("An eddy: still water partway along a float.");
  await pad(page).locator('[data-step="p17_11"]').click();
  const st = await saved(page);
  expect(st.at).toBe("p17_11");
  expect(st.line).toEqual(["p17_7", "p17_9", "p17_11"]);
});

test("a Warden's sheet names its region's seal once (no \"the The\")", async ({ page }) => {
  await setUp(page, wovenPattern("p6_10"));
  await page.goto("./#/loom");
  await node(page, "p6_9").locator(".lm__ring").tap({ force: true });
  await expect(sheet(page)).toContainText("Beat it for the Heddles seal.");
  await expect(sheet(page)).not.toContainText("the The");
});
