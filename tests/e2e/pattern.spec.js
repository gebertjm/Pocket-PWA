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
