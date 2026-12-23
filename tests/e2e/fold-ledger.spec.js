// Fold 1.26.0: the Ledger. Finishing a side job finds one of Master Vance's
// pages (a Grand Work's, at three stars); the result says so, the job card
// and the district's card show it, and the Journal holds all twenty.
import { test, expect } from "@playwright/test";
import * as F from "../../app/fold/sim.js";
import { JOBS, jobPlan, LEDGER } from "../../app/fold/campaign.js";
import { CAMPAIGN_SOLUTIONS as SOL } from "../unit/fold-campaign-solutions.js";

const problems = new WeakMap();
test.beforeEach(async ({ page }) => {
  const found = [];
  problems.set(page, found);
  page.on("pageerror", (error) => found.push(error.message));
  page.on("console", (m) => {
    if (m.type() === "error" || /Content Security Policy/i.test(m.text())) found.push(m.text());
  });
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
const seen = JOBS.flatMap((j) => [`${j.id}:before`, `${j.id}:after`]);
// Every job before `id` finished with `got`, and every scene seen.
function upTo(id, got = [true, false, false]) {
  const ids = JOBS.map((j) => j.id);
  return Object.fromEntries(ids.slice(0, ids.indexOf(id)).filter((j) => JOBS.find((x) => x.id === j).plan).map((j) => [j, { got }]));
}
// A job's best replay up to its last turn, that turn's work done but not run.
function lastTurn(id) {
  const turns = SOL[id].best;
  let st = F.newRun(jobPlan(id));
  for (const t of turns.slice(0, -1)) st = F.runTurn(t.reduce(F.applyAction, st)).state;
  return turns.at(-1).reduce(F.applyAction, st);
}
const runTurn = (page) => page.locator("#fold-beats").getByRole("button", { name: "Run turn" }).click();

test("finishing a side job finds its Ledger page: the result says so, and the job and district cards show it", async ({ page }) => {
  await seed(page, { campaign: { jobs: upTo("a8"), seen, job: "a8", run: lastTurn("a8") } });
  await page.goto("./#/fold/job");
  await expect(page.locator("#fold-sub")).toContainText("The Pawnbroker's Music Box");
  await runTurn(page);
  const result = page.locator("#fold-result");
  await expect(result).toBeVisible();
  await expect(page.locator("#fold-result-title")).toHaveText("Job done: The Pawnbroker's Music Box");
  await expect(page.locator(".fresult__page")).toHaveText("❡ A Ledger page: The Music Box. It's in the Journal.");
  await page.locator("#fold-result-next").click();
  await expect(page).toHaveURL(/#\/fold\/campaign$/);
  // The map moves on to the next job; the one just done is a tap away.
  await expect(page.locator("#fold-job-name")).toHaveText("Tamsin's Shortcut");
  await page.locator(".fcamp__job").filter({ hasText: "The Pawnbroker's Music Box" }).click();
  const card = page.locator("#fold-job-card");
  await expect(card.locator("#fold-job-name")).toHaveText("The Pawnbroker's Music Box");
  await expect(card.locator(".fcamp__page")).toHaveText("❡ Its Ledger page: The Music Box.");
  const ledger = page.locator("#fold-ledger-act");
  await expect(ledger.locator(".card__title")).toHaveText("The Ledger · 3 of 4 here"); // the duel and the trial were done before
  const pageItem = ledger.locator('[data-page="l1"]');
  await pageItem.locator("summary").click();
  await expect(pageItem.locator(".fledger__text")).toContainText("wind it backwards");
  await expect(page.locator(".fcamp__count")).toContainText("❡ 3 of 20");
});

test("playing it again finds no second page", async ({ page }) => {
  const jobs = { ...upTo("a8"), a8: { got: [true, false, false] } };
  await seed(page, { campaign: { jobs, seen, job: "a8", run: lastTurn("a8") } });
  await page.goto("./#/fold/job");
  await runTurn(page);
  await expect(page.locator("#fold-result")).toBeVisible();
  await expect(page.locator(".fresult__page")).toHaveCount(0);
});

test("a Grand Work keeps its page for three stars; a job without a page says nothing of one", async ({ page }) => {
  await seed(page, { campaign: { jobs: { ...upTo("b1"), ag: { got: [true, true, false] } }, seen } });
  await page.goto("./#/fold/campaign");
  await page.locator('.fcd-district[aria-label="Brasswick"]').click();
  await expect(page.locator("#fold-camp-act")).toContainText("Brasswick");
  const job = (name) => page.locator(".fcamp__job").filter({ hasText: name });
  await job("The Market Clock").click();
  await expect(page.locator("#fold-job-name")).toHaveText("The Market Clock");
  await expect(page.locator("#fold-job-card .fcamp__page")).toHaveText("❡ It holds a Ledger page, for all three stars.");
  const ledger = page.locator("#fold-ledger-act");
  await expect(ledger.locator(".card__title")).toHaveText("The Ledger · 3 of 4 here");
  await expect(ledger.locator('[data-page="l4"]')).toHaveText("·Missing: found in The Market Clock, at three stars.");
  await job("Market Day").click();
  await expect(page.locator("#fold-job-name")).toHaveText("Market Day");
  await expect(page.locator("#fold-job-card .fcamp__page")).toHaveCount(0);
});

test("the Journal holds all twenty pages by act, once the campaign has begun; a page not yet in reach says only where", async ({ page }) => {
  await seed(page, { campaign: { jobs: { ...upTo("b1"), b4: { got: [true, false, false] } }, seen } });
  await page.goto("./#/fold");
  const ledger = page.locator("#fold-ledger");
  await expect(ledger.locator(".fwonders__head")).toHaveText("The Ledger: 4 of 20 pages");
  await expect(ledger.locator(".fledger__act")).toHaveText(["Brasswick", "The Steamworks", "Lantern Row", "The Undercroft", "The Belltower"]);
  await expect(ledger.locator(".fledger__page")).toHaveCount(LEDGER.length);
  await expect(ledger.locator(".fledger__page.is-found")).toHaveCount(4);
  await expect(ledger.locator('[data-page="l5"] summary')).toHaveText("❡The Plans");
  await expect(ledger.locator('[data-page="l4"]')).toHaveText("·Missing: found in The Market Clock, at three stars.");
  await expect(ledger.locator('[data-page="l6"]')).toHaveText("·Missing: somewhere in the Steamworks.");
  await expect(ledger.locator('[data-page="l20"]')).toHaveText("·Missing: somewhere in the Belltower.");
  await expect(ledger).not.toContainText("The Last Page");
  // A duel's page is found in the duel, not in the person.
  await expect(ledger.locator('[data-page="l2"] .fledger__from')).toHaveText("Found in the duel with Wendell Pike.");
});

test("no Ledger in the Journal before the campaign begins", async ({ page }) => {
  await page.goto("./#/fold");
  await expect(page.locator("#fold-journal")).toBeVisible();
  await expect(page.locator("#fold-ledger")).toHaveCount(0);
});

test("the Ledger fits a phone in light and dark, with no sideways scroll and pages to tap", async ({ page }) => {
  const jobs = Object.fromEntries(JOBS.filter((j) => j.plan && j.act !== "hours").map((j) => [j.id, { got: [true, true, true] }]));
  await seed(page, { campaign: { jobs, seen, choice: "free" } });
  for (const theme of ["light", "dark"]) {
    await page.addInitScript((t) => localStorage.setItem("pocket-preferences-v1", JSON.stringify({ theme: t })), theme);
    await page.goto("./#/fold");
    await page.reload(); // the second time round, the same URL alone wouldn't load it again
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    const ledger = page.locator("#fold-ledger");
    await expect(ledger.locator(".fledger__page.is-found")).toHaveCount(20);
    await ledger.locator('[data-page="l20"] summary').click();
    await expect(ledger.locator('[data-page="l20"] .fledger__text')).toBeVisible();
    const fit = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth <= innerWidth,
      tall: [...document.querySelectorAll("#fold-ledger summary")].every((s) => s.getBoundingClientRect().height >= 32),
    }));
    expect(fit).toEqual({ scroll: true, tall: true });
  }
});
