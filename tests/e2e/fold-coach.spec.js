// Fold 1.27.0: the tutorial coach. A way through is followed a step at a
// time: the coach says the step, marks what to tap, can take it, and
// notices when the network leaves the way.
import { test, expect } from "@playwright/test";
import * as F from "../../app/fold/sim.js";
import { ROUTES, ROUTE, routeSummary, routeStates } from "../../app/fold/coach.js";

const problems = new WeakMap();
test.beforeEach(async ({ page }) => {
  const found = [];
  problems.set(page, found);
  page.on("pageerror", (error) => found.push(error.message));
  page.on("console", (m) => {
    if (m.type() === "error" || /Content Security Policy/i.test(m.text())) found.push(m.text());
  });
  page.on("dialog", (d) => d.accept());
  await page.emulateMedia({ reducedMotion: "reduce" });
});
test.afterEach(async ({ page }) => {
  expect(problems.get(page), "page errors, console errors or CSP violations").toEqual([]);
});

const seed = (page, data) => page.addInitScript((d) => {
  if (sessionStorage.getItem("seeded")) return;
  sessionStorage.setItem("seeded", "1");
  localStorage.setItem("pocket-fold-v1", JSON.stringify(d));
}, data);
const coach = (page) => page.locator("#fold-coach");
const site = (page, id) => page.locator(`#fold-board [data-site="${id}"]`);
const tap = (page, id) => site(page, id).locator(".fb-site__hit").click({ force: true });

// Tap whatever the coach marks, until it says to run the turn; then run it.
async function followTurn(page) {
  for (let n = 0; n < 40; n++) {
    if (process.env.COACH_DEBUG) console.log(n, (await coach(page).innerText()).replace(/\n/g, " | ").slice(0, 160), await page.locator(".is-coach").count());
    const ring = page.locator("#fold-board .fb-coach");
    if (await ring.count()) {
      await tap(page, await ring.getAttribute("data-for"));
      continue;
    }
    const marked = page.locator(".is-coach");
    await expect(marked).toHaveCount(1);
    const isRun = (await marked.getAttribute("data-coach")) === "run";
    await marked.click();
    if (isRun) return;
  }
  throw new Error("the coach never got to Run turn");
}

for (const route of ROUTES) {
  test(`following ${route.name} by its marks alone wins the tutorial as it says`, async ({ page }) => {
    await seed(page, { journal: [], runs: 0, wins: 0 });
    await page.goto("./#/fold");
    await page.getByRole("button", { name: "Tutorial" }).click();
    await expect(coach(page)).toContainText("Want a hand?");
    await coach(page).getByRole("button", { name: "Show me" }).click();
    const s = routeSummary(route);
    const card = page.locator(".fway").filter({ hasText: route.name });
    await expect(card.locator(".fway__stats")).toHaveText(`${s.steps} steps · ${s.met} of ${s.goals} goals · ◆${s.insight} at the end · Stability 3 of 3`);
    await card.getByRole("button", { name: "Follow this way" }).click();
    for (let turn = 1; turn <= 8; turn++) {
      await expect(page.locator("#fold-sub")).toHaveText(`Tutorial · turn ${turn} of 8`);
      await expect(coach(page).locator(".fcoach__sub")).toContainText(route.name);
      await followTurn(page);
      await expect(page.locator("#fold-result")).toBeVisible();
      if (turn < 8) await page.locator("#fold-result-next").click();
    }
    await expect(page.locator("#fold-result-title")).toHaveText("The Grand Work stands");
    await expect(page.locator("#fold-result-list")).toContainText(`Goals met: ${s.met} of ${s.goals}. Insight left: ◆${s.insight}.`);
  });
}

// A tutorial at the start of `turn`, on a way.
function onRoute(id, turn) {
  return routeStates(ROUTE[id]).turns[turn - 1].states[0];
}

test("the coach says the step and marks it; Do it for me takes it; a wrong step is noticed and Undo puts it right", async ({ page }) => {
  await seed(page, { run: onRoute("efficient", 2), journal: [], runs: 1, wins: 0, coach: "efficient" });
  await page.goto("./#/fold/play");
  await expect(coach(page).locator(".fcoach__sub")).toHaveText("Most efficient · step 1 of 4 · Tap the marked site.");
  await expect(coach(page).locator(".fcoach__text")).toHaveText("Build a Tuner on the marked site.");
  await expect(page.locator("#fold-board .fb-coach")).toHaveAttribute("data-for", "s22");
  // Tap it: the sheet's Tuner button is marked.
  await tap(page, "s22");
  await expect(page.locator('#fold-sheet [data-coach="build:tuner"]')).toHaveClass(/is-coach/);
  await expect(coach(page).locator(".fcoach__sub")).toHaveText("Most efficient · step 1 of 4 · Tap Tuner ◆1.");
  await coach(page).getByRole("button", { name: "Do it", exact: true }).click();
  await expect(page.locator("#fold-stats")).toContainText("2/6");
  await expect(coach(page).locator(".fcoach__sub")).toHaveText("Most efficient · step 2 of 4 · Tap the Binder.");
  await expect(coach(page).locator(".fcoach__text")).toHaveText("Link the Binder to the Tuner.");
  await expect(page.locator("#fold-board .fb-coach")).toHaveAttribute("data-for", "s11");
  // Off the way: a link it never makes.
  await tap(page, "s22");
  await page.locator("#fold-sheet").getByRole("button", { name: "Link from here" }).click();
  await tap(page, "s31");
  await expect(coach(page).locator(".fcoach__text")).toHaveText("That isn't a step on this way. Undo to get back on it, or play on your own way.");
  await expect(page.locator("#fold-board .fb-coach")).toHaveCount(0);
  await coach(page).getByRole("button", { name: "Undo" }).click();
  await expect(coach(page).locator(".fcoach__text")).toHaveText("Link the Binder to the Tuner.");
});

test("a turn begun on another way says so and offers it; one begun on no way offers to start again", async ({ page }) => {
  // Turn 8 of the lessons' way, with the coach on the most efficient.
  await seed(page, { run: onRoute("lessons", 8), journal: [], runs: 1, wins: 0, coach: "efficient" });
  await page.goto("./#/fold/play");
  await expect(coach(page).locator(".fcoach__text")).toHaveText("This turn began on another way: The lessons' way.");
  await coach(page).getByRole("button", { name: "Follow it" }).click();
  await expect(coach(page).locator(".fcoach__sub")).toContainText("The lessons' way · step 1 of 7");
  expect((await page.evaluate(() => JSON.parse(localStorage.getItem("pocket-fold-v1")))).coach).toBe("lessons");
});

test("a network of its own: the coach offers to start the tutorial again on the way", async ({ page }) => {
  let run = F.newRun();
  run = F.runTurn(run).state; // turn 1 run with nothing built
  await seed(page, { run, journal: [], runs: 1, wins: 0, coach: "looms" });
  await page.goto("./#/fold/play");
  await expect(coach(page).locator(".fcoach__text")).toHaveText("Your network left this way on an earlier turn. Play on, or start again on it.");
  await coach(page).getByRole("button", { name: "Start again" }).click();
  await expect(page.locator("#fold-sub")).toHaveText("Tutorial · turn 1 of 8");
  await expect(coach(page).locator(".fcoach__sub")).toContainText("Two Looms · step 1 of 4");
});

test("the Ways sheet says why this turn goes so; Stop following ends the coaching", async ({ page }) => {
  await seed(page, { run: onRoute("looms", 1), journal: [], runs: 1, wins: 0, coach: "looms" });
  await page.goto("./#/fold/play");
  await coach(page).getByRole("button", { name: "Ways" }).click();
  await expect(page.locator(".fways__now")).toContainText("Two Looms, turn 1");
  await expect(page.locator("#fold-board .fb-coach")).toHaveCount(0);
  await page.locator("#fold-sheet").getByRole("button", { name: "Stop following" }).click();
  await expect(coach(page)).toContainText("Want a hand?");
  await expect(page.locator("#fold-board .fb-coach")).toHaveCount(0);
  await expect(page.locator(".is-coach")).toHaveCount(0);
});

test("a run that isn't the tutorial has no coach, even with a way saved", async ({ page }) => {
  // A finished tutorial in the history: the board opens on a seeded run.
  await seed(page, { run: null, journal: [], runs: 1, wins: 1, history: [{ kind: "tutorial", result: "won", length: 8, turn: 8 }], coach: "efficient" });
  await page.goto("./#/fold/play");
  await expect(page.locator("#fold-sub")).not.toContainText("Tutorial");
  await expect(coach(page)).toBeHidden();
  await expect(page.locator("#fold-board .fb-coach")).toHaveCount(0);
});

test("the coach and the ways fit a phone in light and dark, with 44px buttons", async ({ page }) => {
  await seed(page, { run: onRoute("efficient", 5), journal: [], runs: 1, wins: 0, coach: "efficient" });
  for (const theme of ["light", "dark"]) {
    await page.addInitScript((t) => localStorage.setItem("pocket-preferences-v1", JSON.stringify({ theme: t })), theme);
    await page.goto("./#/fold/play");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    await expect(coach(page)).toBeVisible();
    const fit = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth <= innerWidth,
      big: [...document.querySelectorAll("#fold-coach button")].every((b) => b.getBoundingClientRect().height >= 44),
    }));
    expect(fit).toEqual({ scroll: true, big: true });
    await coach(page).getByRole("button", { name: "Ways" }).click();
    await expect(page.locator(".fway")).toHaveCount(3);
    await expect(page.locator(".fway.is-current .fway__name")).toHaveText("Most efficient");
    const wide = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    expect(wide).toBe(false);
  }
});
