import { test, expect } from "@playwright/test";
import { LOOM_MAP as L } from "../../app/lattice/loom-save.js";
import { sanitizeLoom, weave } from "../../app/lattice/loom.js";

// The Heart on screen (1.0.0): a Heart Knot untied with a Warden's seal,
// The Whole Cloth's records and the Heart as a waystone, and the Searching
// Hand at the Gate of the Pattern. Saves are built with the rules themselves.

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

test("a Heart Knot is untied with a Pattern Warden's seal, and none without one", async ({ page }) => {
  await setUp(page, pattern("r10_11", { wardens: WARDENS.slice(0, 1) }));
  await page.goto("./#/loom");
  await tap(page, "r10_10");
  await expect(sheet(page)).toContainText("Tied shut by a Heart Knot. Untie it with a Warden's seal.");
  await expect(sheet(page)).not.toContainText("with a Key");
  await expect(sheet(page)).toContainText("A Heart Knot answers only to a Warden's seal");
  await expect(sheet(page)).toContainText("Seals to spend: 1");
  await sheet(page).getByRole("button", { name: "Untie from Knotwork lore · a Warden's seal" }).click();
  expect((await saved(page)).untied["r10_10-r10_11"]).toBe(true);
  // One step up, the next Knot: the only seal is spent.
  await tap(page, "r10_11");
  await page.locator(".lpad").getByRole("button", { name: /^north: Passage, new/ }).click();
  expect((await saved(page)).at).toBe("r10_10");
  await tap(page, "r10_9");
  await expect(sheet(page)).toContainText("Seals to spend: 0");
  await expect(sheet(page).getByRole("button", { name: "Untie · no Warden's seal to spend" })).toBeDisabled();
});

test("once The Whole Cloth is won the Heart is a waystone, with the era's records", async ({ page }) => {
  const won = pattern("p10_11", { untied: HEART_KNOTS, heart: true, cloth: true, extra: { beat: 140, deep: 60, crossing: 41, seenAtEnd: 200 } });
  expect(won.at).toBe("p10_11");
  expect(won.crossing).toBe(41);
  await setUp(page, won);
  await page.goto("./#/loom");
  await expect(sheet(page)).toContainText("Era records: first crossing to the Heart in 41 Beats in the Pattern · 200 of 253 nodes seen when you won it");
  // An Ordeal has no par to show for each way in.
  await expect(sheet(page)).toContainText("From the east turn: The Hem is already down.");
  await expect(sheet(page)).not.toContainText("null");
  await expect(sheet(page)).not.toContainText("At Fray");
  await sheet(page).getByRole("button", { name: "Travel to Gate of the Pattern" }).click();
  expect((await saved(page)).at).toBe("hP");
  // And back from the Gate, where the records show too.
  await expect(sheet(page)).toContainText("Era records:");
  await sheet(page).getByRole("button", { name: "Travel to the Heart" }).click();
  expect((await saved(page)).at).toBe("p10_11");
});

test("the Searching Hand is offered at the Gate of the Pattern", async ({ page }) => {
  await setUp(page, pattern("hP", { extra: { beat: 40, spent: 0 } }));
  await page.goto("./#/loom");
  await expect(sheet(page)).toContainText("The Searching Hand: In the Pattern you see 1 thread further.");
  await sheet(page).getByRole("button", { name: /^The Searching Hand · \d+✦$/ }).click();
  expect((await saved(page)).doctrine).toBe("searching");
});
