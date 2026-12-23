// Fold 1.20.0: the campaign, "The Regulator". The dial, scenes, a job on
// the board in its own save slot, its stars, a Restoration's rivets and
// budget, the assist, and beginning a Grand Work's movement again.
import { test, expect } from "@playwright/test";
import * as F from "../../app/fold/sim.js";
import { jobPlan, JOBS } from "../../app/fold/campaign.js";
import { CAMPAIGN_UNLOCKS } from "../../app/fold/content.js";
import { CAMPAIGN_SOLUTIONS as SOL } from "../unit/fold-campaign-solutions.js";

const MAX = JOBS.length * 3;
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

const site = (page, id) => page.locator(`#fold-board [data-site="${id}"]`);
const tap = (page, id) => site(page, id).locator(".fb-site__hit").click({ force: true });
const sheet = (page) => page.locator("#fold-sheet");
const runTurn = (page) => page.locator("#fold-beats").getByRole("button", { name: "Run turn" }).click();
async function link(page, from, to) {
  await tap(page, from);
  await sheet(page).getByRole("button", { name: "Link from here" }).click();
  await tap(page, to);
}
const seed = (page, data) => page.addInitScript((d) => {
  if (sessionStorage.getItem("seeded")) return;
  sessionStorage.setItem("seeded", "1");
  localStorage.setItem("pocket-fold-v1", JSON.stringify(d));
}, data);
// Every job before `id` finished, with one star, and its scenes seen.
function upTo(id) {
  const ids = JOBS.map((j) => j.id);
  const done = ids.slice(0, ids.indexOf(id));
  return {
    jobs: Object.fromEntries(done.map((j) => [j, { got: [true, false, false] }])),
    seen: ids.flatMap((j) => (done.includes(j) || j === id ? [`${j}:before`, `${j}:after`] : [])),
  };
}

test("the campaign: the home card opens the dial, a scene, a job played on the board, its stars, and the next job opens; a run under way is left alone", async ({ page }) => {
  await seed(page, { run: F.newRun(), journal: [], runs: 1, wins: 0 });
  await page.goto("./#/fold");
  await expect(page.locator("#fold-campaign-entry")).toContainText(`★ 0 of ${MAX}`);
  await page.getByRole("link", { name: "Begin the campaign" }).click();
  await expect(page).toHaveURL(/#\/fold\/campaign$/);
  await expect(page.getByRole("heading", { name: "The Regulator", exact: true })).toBeVisible();
  await expect(page.locator(".fcamp__count")).toHaveText(`★ 0 of ${MAX}`);
  await expect(page.locator(".fcamp__job:not([disabled])")).toHaveCount(1);
  await expect(page.locator("#fold-job-name")).toHaveText("Sweeping Up");

  // The scene before the first job: a line at a time.
  await page.locator("#fold-job-card").getByRole("button", { name: "Play", exact: true }).click();
  await expect(page.locator("#fold-scene")).toBeVisible();
  await expect(page.locator("#fold-scene-name")).toHaveText("Master Odile Vance");
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.locator("#fold-scene-name")).toHaveText("Tamsin Rook");
  await page.getByRole("button", { name: "Begin" }).click();
  await expect(page).toHaveURL(/#\/fold\/job$/);
  await expect(page.locator("#fold-sub")).toHaveText("Sweeping Up · turn 1 of 3");

  // The job, on the board.
  await tap(page, "s11");
  await sheet(page).getByRole("button", { name: "Binder ◆1" }).click();
  await link(page, "s01", "s11");
  await link(page, "s02", "s11");
  await link(page, "s11", "s31");
  await runTurn(page);
  await page.getByRole("button", { name: "Next turn" }).click();
  await page.reload();
  await expect(page.locator("#fold-sub")).toHaveText("Sweeping Up · turn 2 of 3");
  await runTurn(page);
  await page.getByRole("button", { name: "Next turn" }).click();
  await runTurn(page);
  await expect(page.locator("#fold-result-title")).toHaveText("Job done: Sweeping Up");
  await expect(page.locator("#fold-result-list .fcamp__stars li.is-got")).toHaveCount(3);

  // Back on the map: the scene after, once, then three stars and the next job.
  await page.locator("#fold-result-next").click();
  await expect(page).toHaveURL(/#\/fold\/campaign$/);
  await expect(page.locator("#fold-scene-name")).toHaveText("Master Odile Vance");
  await page.getByRole("button", { name: "Close" }).click();
  await expect(page.locator("#fold-scene")).toBeHidden();
  await expect(page.locator(".fcamp__count")).toHaveText(`★ 3 of ${MAX}`);
  await expect(page.locator("#fold-job-name")).toHaveText("The Second Hand");
  await page.reload();
  await expect(page.locator("#fold-scene")).toBeHidden();
  await expect(page.locator(".fcamp__count")).toHaveText(`★ 3 of ${MAX}`);

  // The run under way is where it was.
  await page.locator("#fold-campaign-back").click();
  await expect(page).toHaveURL(/#\/fold$/);
  await expect(page.locator("#fold-run-card")).toContainText("Tutorial · Turn 1 of 8");
  await expect(page.locator("#fold-campaign-entry")).toContainText(`★ 3 of ${MAX}`);
  await expect(page.locator("#fold-campaign")).toBeHidden();
  await expect(page.locator("body")).not.toHaveClass(/in-game/);
});

test("a Restoration: riveted parts and links stay put, every edit spends one of the job's changes, and the job is kept", async ({ page }) => {
  await seed(page, { campaign: upTo("a2") });
  await page.goto("./#/fold/campaign");
  await page.locator(".fcamp__job").filter({ hasText: /The Cobbler's Clock/ }).click();
  await page.locator("#fold-job-card").getByRole("button", { name: "Play", exact: true }).click();
  await expect(page).toHaveURL(/#\/fold\/job$/);
  await expect(page.locator("#fold-stats")).toContainText("3changes left");
  await expect(site(page, "s11")).toHaveClass(/is-riveted/);
  await expect(page.locator("#fold-board .fb-link.is-riveted")).toHaveCount(4);

  // The Binder is riveted: it won't move or come down.
  await tap(page, "s11");
  await expect(sheet(page)).toContainText("riveted in place");
  await expect(sheet(page).getByRole("button", { name: "Take down" })).toBeDisabled();
  await expect(sheet(page).getByRole("button", { name: /^Move/ })).toBeDisabled();
  // A riveted link can't be rewired.
  await sheet(page).getByRole("button", { name: "← Spark" }).click();
  await expect(sheet(page)).toContainText("Riveted:");
  await expect(sheet(page).getByRole("button", { name: "Remove" })).toBeDisabled();
  // The one that's the wrong way round can: and that's a change.
  await tap(page, "s11");
  await sheet(page).getByRole("button", { name: "← Tuner" }).click();
  await sheet(page).getByRole("button", { name: "Reverse" }).click();
  await expect(page.locator("#fold-stats")).toContainText("2changes left");
  await tap(page, "s11");
  await tap(page, "s11");
  await expect(sheet(page).locator(".fgoal.is-ok")).toHaveCount(2);

  await page.reload();
  await expect(page.locator("#fold-stats")).toContainText("2changes left");
  await page.locator("#fold-back").click();
  await expect(page).toHaveURL(/#\/fold\/campaign$/);
  await expect(page.locator("#fold-job-card").getByRole("button", { name: "Continue" })).toBeVisible();
});

test("the assist gives a job one more Stability; Market Stalls and an Order Book show on the board and the sheet", async ({ page }) => {
  await seed(page, { campaign: upTo("a3") });
  await page.goto("./#/fold/campaign");
  await page.locator(".fcamp__assist").getByRole("button", { name: "On" }).click();
  await expect(page.locator(".fcamp__assist").getByRole("button", { name: "On" })).toHaveAttribute("aria-pressed", "true");
  await page.locator(".fcamp__job").filter({ hasText: /Market Day/ }).click();
  await page.locator("#fold-job-card").getByRole("button", { name: "Play", exact: true }).click();
  await expect(page.locator("#fold-stats")).toContainText("♥♥♥♥");
  await tap(page, "s11");
  await sheet(page).getByRole("button", { name: "Binder ◆1" }).click();
  await link(page, "s01", "s11");
  await link(page, "s02", "s11");
  await link(page, "s11", "s30");
  await link(page, "s01", "s20");
  await tap(page, "s01"); // links keep the part they came from picked; put it down for the turn sheet
  await expect(sheet(page)).toContainText("This turn they'd pay ◆5");
  await expect(site(page, "s30").locator(".fb-stall")).toHaveText("◆3");
  await runTurn(page);
  await expect(page.locator("#fold-result-list")).toContainText("The stalls paid ◆5.");
  await page.getByRole("button", { name: "Next turn" }).click();
  await expect(page.locator("#fold-stats")).toContainText("◆ 7");

  // The Lamplighter's order book, from the map.
  await page.locator("#fold-back").click();
  await page.locator(".fcamp__job").filter({ hasText: /The Lamplighter's Errand/ }).click();
  page.once("dialog", (d) => d.accept());
  await page.locator("#fold-job-card").getByRole("button", { name: "Play again" }).click();
  await expect(page.locator("#fold-sub")).toHaveText("The Lamplighter's Errand · turn 1 of 5");
  await expect(page.locator("#fold-stats .fstat--book")).toContainText("0/8");
  await expect(sheet(page)).toContainText("Order book, Lamp oil: 8 Signals by the end of turn 5");
});

test("a Rhythm goal counts each beat, and an extra breaks it as surely as a gap", async ({ page }) => {
  await seed(page, { campaign: upTo("a6") });
  await page.goto("./#/fold/campaign");
  await page.locator(".fcamp__job").filter({ hasText: /The Bell That Rang Thirteen/ }).click();
  await page.locator("#fold-job-card").getByRole("button", { name: "Play", exact: true }).click();
  const goal = sheet(page).locator(".fgoal").first();
  await link(page, "s01", "s30");
  await tap(page, "s30");
  await tap(page, "s30");
  await expect(goal.locator(".fgoal__rhythm span")).toHaveText(["1", "1", "0"]);
  await expect(goal).not.toHaveClass(/is-ok/);
  await expect(site(page, "s30").locator(".fb-rhythm__pip.is-off")).toHaveCount(2);
  // A Relay that waits for beat 3 makes the late stroke.
  await tap(page, "s20");
  await sheet(page).getByRole("button", { name: "Relay" }).click();
  await link(page, "s01", "s20");
  await link(page, "s20", "s30");
  await sheet(page).getByRole("button", { name: "→ Bell" }).click();
  await sheet(page).getByRole("button", { name: "Start on beat 3" }).click();
  await tap(page, "s20");
  await tap(page, "s20");
  await expect(goal.locator(".fgoal__rhythm span")).toHaveText(["1", "0", "1"]);
  await expect(goal).toHaveClass(/is-ok/);
});

test("a Grand Work lost in its second movement can be begun again from that movement", async ({ page }) => {
  // The Market Clock at the start of turn 5, played to there by its replay.
  let st = F.newRun(jobPlan("ag"));
  for (const turn of SOL.ag.best.slice(0, 4)) st = F.runTurn(turn.reduce(F.applyAction, st)).state;
  const checkpoint = st;
  // Then everything taken down, and one Stability left.
  let broken = { ...st, stability: 1 };
  for (const s of Object.keys(broken.nodes)) broken = F.demolish(broken, s);
  await seed(page, { campaign: { ...upTo("ag"), run: broken, checkpoint } });
  await page.goto("./#/fold/job");
  await expect(page.locator("#fold-sub")).toHaveText("The Market Clock · turn 5 of 8");
  await runTurn(page);
  await expect(page.locator("#fold-result-title")).toHaveText("The job failed");
  await page.getByRole("button", { name: "Begin the movement again" }).click();
  await expect(page.locator("#fold-sub")).toHaveText("The Market Clock · turn 5 of 8");
  await expect(page.locator("#fold-stats")).toContainText("♥♥♥");
  await expect(site(page, "s11")).toHaveClass(/is-fold/);
});

test("the Steamworks: Steam through a Relay is lost, the Boiler's gauge shows its Pressure and the burst to come, and the Press's Alloy needs a Reinforced link", async ({ page }) => {
  await seed(page, { campaign: upTo("b4") });
  await page.goto("./#/fold/campaign");
  await expect(page.getByRole("heading", { name: "Act II: The Steamworks" })).toBeVisible();
  await page.locator(".fcamp__job").filter({ hasText: /First Shift/ }).click();
  await page.locator("#fold-job-card").getByRole("button", { name: "Play again" }).click();
  await expect(page.locator("#fold-sub")).toHaveText("First Shift · turn 1 of 6");
  // A Relay holds Steam a beat, and Steam won't wait.
  await tap(page, "s22");
  await sheet(page).getByRole("button", { name: "Relay" }).click();
  await link(page, "s01", "s22");
  await link(page, "s22", "s32");
  await tap(page, "s22");
  await expect(sheet(page).locator(".fgoal").first()).not.toHaveClass(/is-ok/);
  await runTurn(page);
  await expect(page.locator("#fold-result-list")).toContainText("Steam lost on the way: 2.");
  await expect(page.locator("#fold-result-list")).toContainText("(−1 Stability)");

  // The Burst Main starts at four on the gauge; as laid, two more would burst it.
  await page.getByRole("button", { name: "Next turn" }).click();
  await page.locator("#fold-back").click();
  await page.locator(".fcamp__job").filter({ hasText: /The Burst Main/ }).click();
  page.once("dialog", (d) => d.accept());
  await page.locator("#fold-job-card").getByRole("button", { name: "Play", exact: true }).click();
  const boiler = site(page, "s01");
  await expect(boiler.locator(".fb-press__pip.is-on")).toHaveCount(4);
  await expect(boiler.locator(".fb-press__pip.is-coming")).toHaveCount(2);
  await tap(page, "s01");
  await expect(sheet(page)).toContainText("Pressure 4 of 6");
  await expect(sheet(page)).toContainText("2 Steam stays in it this turn: Pressure 6, and it bursts");
  await sheet(page).getByRole("button", { name: "Link from here" }).click();
  await tap(page, "s30");
  await expect(boiler.locator(".fb-press__pip.is-coming")).toHaveCount(0);
  await runTurn(page);
  await expect(page.locator("#fold-result-list")).toContainText("Boiler: Pressure 3 of 6.");
});

test("the Press is the Steamworks' own: offered there, with Alloy's links explained, and never in Brasswick", async ({ page }) => {
  expect(CAMPAIGN_UNLOCKS).toEqual(["press", "lens", "lantern", "sentry"]);
  await seed(page, { campaign: upTo("b3") });
  await page.goto("./#/fold/campaign");
  await page.locator(".fcamp__job").filter({ has: page.locator(".fcamp__job-name", { hasText: /^The Press$/ }) }).click();
  await expect(page.locator("#fold-job-name")).toHaveText("The Press");
  await page.locator("#fold-job-card").getByRole("button", { name: "Play", exact: true }).click();
  await expect(page.locator("#fold-sub")).toHaveText(/^The Press · turn 1 of/);
  await tap(page, "s12");
  await sheet(page).getByRole("button", { name: "Press ◆2" }).click();
  await sheet(page).getByRole("button", { name: "Link from here" }).click(); // the Press is still picked
  await tap(page, "s32");
  await page.locator('#fold-board .fb-link[data-link="0"] .fb-link__hit').dispatchEvent("click");
  await expect(sheet(page)).toContainText("Alloy is heavy: only a Reinforced link carries it.");
  await expect(sheet(page).getByRole("button", { name: "Alloy", exact: true })).toBeVisible();
  await sheet(page).getByRole("button", { name: "Reinforced ◆2" }).click();
  await expect(sheet(page)).toContainText("It carries Alloy, one a beat.");

  // A Brasswick job offers no Press, and its filters know nothing of Steam.
  await page.locator("#fold-back").click();
  await page.getByRole("button", { name: "Brasswick", exact: true }).click();
  await page.locator(".fcamp__job").filter({ hasText: /Market Day/ }).click();
  page.once("dialog", (d) => d.accept());
  await page.locator("#fold-job-card").getByRole("button", { name: "Play again" }).click();
  await expect(page.locator("#fold-sub")).toHaveText(/^Market Day · turn 1 of/); // the new board is up
  await tap(page, "s11");
  await expect(sheet(page).getByRole("button", { name: /^Press/ })).toHaveCount(0);
  await expect(sheet(page).getByRole("button", { name: /^(Lantern|Sentry)/ })).toHaveCount(0); // nor the Undercroft's parts
  await expect(sheet(page).getByRole("button", { name: "Relay" })).toBeVisible();
});

test("Lantern Row: a board five wide, a Lens Grinder whose Fine work counts twice, a Lamp shut by day, and a part's Wear", async ({ page }) => {
  await seed(page, { campaign: upTo("c3") });
  await page.goto("./#/fold/campaign");
  await expect(page.getByRole("heading", { name: "Act III: Lantern Row" })).toBeVisible();
  await page.locator(".fcamp__job").filter({ hasText: /The Lens Grinder's Daughter/ }).click();
  await page.locator("#fold-job-card").getByRole("button", { name: "Play again" }).click();
  await expect(page.locator("#fold-sub")).toHaveText(/^The Lens Grinder's Daughter · turn 1 of/);
  await expect(page.locator("#fold-board [data-site]")).toHaveCount(20);
  // A Lens Grinder grinds the Charge Fine: one delivery counts as two.
  await tap(page, "s20");
  await sheet(page).getByRole("button", { name: "Lens Grinder ◆2" }).click();
  await link(page, "s01", "s20");
  await link(page, "s20", "s30");
  await expect(site(page, "s30")).toContainText("Optician 2/2");
  await runTurn(page);
  await expect(page.locator("#fold-result-list")).toContainText("Fine deliveries: 1, each counted twice.");
  await expect(page.locator("#fold-result-list")).not.toContainText("Stability");

  // Lamplight: the Lamps are shut by day, and say so.
  await page.getByRole("button", { name: "Next turn" }).click();
  await page.locator("#fold-back").click();
  await page.locator(".fcamp__job").filter({ hasText: /Lamplight/ }).click();
  page.once("dialog", (d) => d.accept());
  await page.locator("#fold-job-card").getByRole("button", { name: "Play again" }).click();
  await expect(page.locator("#fold-sub")).toHaveText(/^Lamplight · turn 1 of/); // the new board is up
  await expect(page.locator("#fold").first()).not.toHaveClass(/is-night/);
  await expect(site(page, "s30")).toHaveClass(/is-lamp/);
  await expect(site(page, "s30")).toHaveClass(/is-off/);
  await tap(page, "s30");
  await expect(sheet(page)).toContainText("A Lamp: it takes only at night.");

  // Squeak: a Binder wears as it works, and the sheet says when it seizes.
  await page.locator("#fold-back").click();
  await page.locator(".fcamp__job").filter({ hasText: /Squeak/ }).click();
  page.once("dialog", (d) => d.accept());
  await page.locator("#fold-job-card").getByRole("button", { name: "Play", exact: true }).click();
  await expect(page.locator("#fold-sub")).toHaveText(/^Squeak · turn 1 of/); // the new board is up
  await tap(page, "s11");
  await sheet(page).getByRole("button", { name: "Binder" }).click();
  await link(page, "s00", "s11");
  await link(page, "s04", "s11");
  await tap(page, "s11");
  await expect(sheet(page)).toContainText("Wear 0 of 6, and 2 after this turn as it stands");
  await expect(site(page, "s11").locator(".fb-wear")).toHaveCount(1);
});

test("a five-wide board and its beats bar fit the smallest phone, 320 across, with no sideways scroll", async ({ page }) => {
  // 1.22.0 regression: at 320px the beats bar ran off both sides of the screen.
  await page.setViewportSize({ width: 320, height: 568 });
  await seed(page, { campaign: upTo("c2") });
  await page.goto("./#/fold/campaign");
  await page.locator(".fcamp__job").filter({ hasText: /Lamplight/ }).click();
  await page.locator("#fold-job-card").getByRole("button", { name: "Play", exact: true }).click();
  await expect(page.locator("#fold-board [data-site]")).toHaveCount(20);
  const run = page.locator("#fold-beats").getByRole("button", { name: "Run turn" });
  await expect(run).toBeVisible();
  const fits = await page.evaluate(() => {
    const bar = document.querySelector("#fold-beats");
    const boxes = [...bar.querySelectorAll("button")].map((b) => b.getBoundingClientRect());
    return {
      inside: boxes.every((r) => r.left >= 0 && r.right <= innerWidth),
      tall: boxes.every((r) => r.height >= 44 && r.width >= 44),
      scroll: document.documentElement.scrollWidth <= innerWidth,
    };
  });
  expect(fits).toEqual({ inside: true, tall: true, scroll: true });
});

test("the campaign screen fits a phone in light and dark, with no sideways scroll", async ({ page }) => {
  for (const theme of ["light", "dark"]) {
    await page.addInitScript((t) => localStorage.setItem("pocket-preferences-v1", JSON.stringify({ theme: t })), theme);
    await page.goto("./#/fold/campaign");
    await expect(page.locator(".fcamp__dial")).toBeVisible();
    const wide = await page.evaluate(() => {
      const body = document.querySelector("#fold-campaign-body");
      return document.documentElement.scrollWidth > innerWidth || body.scrollWidth > body.clientWidth;
    });
    expect(wide).toBe(false);
  }
});

// A job's run under way, seeded straight onto the board.
async function onJob(page, id, st, more = {}) {
  const ids = JOBS.map((j) => j.id);
  const jobs = Object.fromEntries(ids.slice(0, ids.indexOf(id)).map((j) => [j, { got: [true, false, false] }]));
  const seen = ids.flatMap((j) => [`${j}:before`, `${j}:after`]);
  await seed(page, { ...more, campaign: { jobs, seen, job: id, run: st } });
  await page.goto("./#/fold/job");
  await expect(page.locator("#fold-sub")).toHaveText(new RegExp(`^${JOBS.find((j) => j.id === id).name} · turn ${st.turn} of`));
}

test("the Run turn button reads \"Run turn\", with its space", async ({ page }) => {
  // 1.22.0 regression: the space before "turn" was lost in the button's flex
  // box of the Plain style, and it read "Runturn".
  await onJob(page, "d3", F.newRun(jobPlan("d3")), { style: "plain" });
  const gap = await page.locator(".fold__run").evaluate((b) => {
    const [a, c] = [...b.querySelectorAll("span")].map((s) => s.getBoundingClientRect());
    return c.left - a.right;
  });
  expect(gap).toBeGreaterThanOrEqual(3);
});

test("what a site holds is counted in words: 2 Cells, not 2 Cell", async ({ page }) => {
  // 1.22.0 regression: the sheet said "it holds 2 Cell".
  const st = F.runTurn(F.newRun(jobPlan("d3"))).state; // the Kiln gives 2 Cells on turn 2
  await onJob(page, "d3", st);
  await page.locator("#fold-beats").getByRole("button", { name: /Start/ }).click();
  await tap(page, "s04");
  await expect(sheet(page)).toContainText("At the start it holds 2 Cells.");
});

test("the Undercroft: the fog hides the Coal Seam until a Lantern finds it, and a site in the fog can't be built on", async ({ page }) => {
  await onJob(page, "d1", F.newRun(jobPlan("d1")));
  await expect(page.locator("#fold-board [data-site]")).toHaveCount(20);
  await expect(page.locator("#fold-decks")).toHaveCount(0); // one deck only
  await expect(page.locator("#fold-stats")).not.toContainText("null");
  await expect(site(page, "s13")).toHaveClass(/is-fog/);
  await expect(site(page, "s13")).not.toContainText("Coal Seam");
  await tap(page, "s13");
  await expect(sheet(page)).toContainText("In the fog");
  await expect(sheet(page).getByRole("button", { name: /◆/ })).toHaveCount(0); // nothing to build
  // A Relay by the Spark finds the sites round it; a Lantern there lights two sites round.
  await expect(site(page, "s11")).toHaveClass(/is-fog/);
  await tap(page, "s10");
  await sheet(page).getByRole("button", { name: /^Relay/ }).click();
  await expect(site(page, "s11")).not.toHaveClass(/is-fog/);
  await expect(site(page, "s13")).toHaveClass(/is-fog/);
  await tap(page, "s11");
  await sheet(page).getByRole("button", { name: "Lantern ◆1" }).click();
  await expect(site(page, "s13")).not.toHaveClass(/is-fog/);
  await expect(site(page, "s13")).toContainText("Coal Seam");
  // A Lantern takes no links.
  await tap(page, "s11");
  await expect(sheet(page).getByRole("button", { name: "Link from here" })).toHaveCount(0);
});

test("the Undercroft: a Mite's walk is drawn, the link it crosses is chewed and says so, and next turn's walk shows faintly", async ({ page }) => {
  let st = F.newRun(jobPlan("d2"));
  st = F.applyAction(st, ["link", "s00", "s30"]);
  st = F.applyAction(st, ["link", "s04", "s30"]);
  st = F.runTurn(st).state; // turn 2: a Mite walks the second row
  await onJob(page, "d2", st);
  await expect(page.locator(".fb-mite--now")).toHaveCount(1);
  await expect(page.locator(".fb-mite--next")).toHaveCount(1);
  await expect(page.locator(".fb-link.is-chewed")).toHaveCount(1);
  await page.locator(".fb-link.is-chewed .fb-link__hit").click({ force: true });
  await expect(sheet(page)).toContainText("Chewed by a Mite this turn: it carries nothing.");
  await tap(page, "s11");
  await expect(sheet(page)).toContainText("A Mite walks through here this turn");
});

test("the Undercroft: two decks, one shown at a time, joined by Shafts that say which way they go", async ({ page }) => {
  await onJob(page, "d4", F.newRun(jobPlan("d4")));
  const decks = page.locator("#fold-decks");
  await expect(decks).toBeVisible();
  await expect(decks.getByRole("button", { name: "Upper deck" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#fold-board [data-site]")).toHaveCount(20);
  await expect(page.locator('#fold-board [data-site^="u"]')).toHaveCount(0);
  await expect(site(page, "s21")).toContainText("in ↓");
  await tap(page, "s21");
  await expect(sheet(page)).toContainText("The Shaft's mouth");
  await sheet(page).getByRole("button", { name: "Show the lower deck" }).click();
  await expect(decks.getByRole("button", { name: "Lower deck" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator('#fold-board [data-site^="s"]')).toHaveCount(0);
  await expect(site(page, "u21")).toContainText("out ↓");
  // Build on the lower deck, from the Shaft's foot.
  await tap(page, "u22");
  await sheet(page).getByRole("button", { name: /^Binder/ }).click();
  await link(page, "u21", "u22");
  await expect(page.locator("#fold-board .fb-link")).toHaveCount(1);
  await decks.getByRole("button", { name: "Upper deck" }).click();
  await expect(page.locator("#fold-board .fb-link")).toHaveCount(0);
  await expect(page.locator("#fold-stats")).toContainText("1/8");
});
