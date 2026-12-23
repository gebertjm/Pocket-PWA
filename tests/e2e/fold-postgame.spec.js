// Fold 1.25.0: the post-game. The Hours open from the Heartspring once the
// story is told; Masterwork starts a job with less Stability and engraves
// its own star; the Curios earned decorate the Great Machine and change the
// board's looks; and the Regulator style turns the Heartspring behind it.
import { test, expect } from "@playwright/test";
import { JOBS, jobPlan, HOURS } from "../../app/fold/campaign.js";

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
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("pocket-fold-v1")));
// The story told: every job before the Hours finished (with `stars`), the Choice made, every scene seen.
function told({ stars = [true, false, false], hours = 0, master = false } = {}) {
  const jobs = {};
  for (const j of JOBS) {
    if (!j.plan) continue;
    if (j.act === "hours" && j.hour > hours) continue;
    jobs[j.id] = { got: stars, ...(master ? { master: true } : {}) };
  }
  return { jobs, seen: JOBS.flatMap((j) => [`${j.id}:before`, `${j.id}:after`]), choice: "free" };
}

test("the story told: the Heartspring opens the Hours, twelve on a clock face, any one can be played", async ({ page }) => {
  await seed(page, { campaign: told() });
  await page.goto("./#/fold/campaign");
  // Until an Hour is played, the dial stays at the Belltower and its ending.
  await expect(page.locator("#fold-epilogue")).toBeVisible();
  const heart = page.locator(".fcd-heart[role=button]");
  await expect(heart).toHaveAttribute("aria-label", "The Hours");
  await heart.click();
  await expect(page.locator("#fold-camp-act")).toHaveText("After the story: The Hours");
  await expect(page.locator(".fcamp__mapwrap .fcm-stop")).toHaveCount(12);
  await expect(page.locator(".fcm-clock__count")).toHaveText("0 of 12");
  const list = page.locator(".fcamp__job");
  await expect(list).toHaveCount(12);
  await expect(list.nth(8)).toContainText("IX · Rhythm in the Dark");
  await list.nth(8).click();
  await expect(page.locator("#fold-job-name")).toHaveText("Rhythm in the Dark");
  await page.locator("#fold-job-card").getByRole("button", { name: "Play" }).click();
  await expect(page).toHaveURL(/#\/fold\/job$/);
  await expect(page.locator("#fold-sub")).toContainText("Rhythm in the Dark · turn 1 of 6");
});

test("before the story is told there is no Masterwork, no Hours and no Regulator style", async ({ page }) => {
  const t = told();
  delete t.jobs.eg;
  await seed(page, { campaign: t });
  await page.goto("./#/fold/campaign");
  await expect(page.locator(".fcd-heart[role=button]")).toHaveCount(0);
  await expect(page.locator("#fold-masterwork")).toHaveCount(0);
  await expect(page.locator(".fcamp__count")).not.toContainText("✪");
  await page.goto("./#/fold");
  await expect(page.locator("#fold-style")).not.toContainText("Regulator");
});

test("Masterwork: a job starts with one less Stability and no movement to begin again; every star at once engraves its star", async ({ page }) => {
  await seed(page, { campaign: { ...told({ stars: [true, true, true] }), assist: true } });
  await page.goto("./#/fold/campaign");
  const mw = page.locator("#fold-masterwork");
  await expect(mw).toBeVisible();
  await mw.getByRole("button", { name: "On" }).click();
  await expect(mw.getByRole("button", { name: "On" })).toHaveAttribute("aria-pressed", "true");
  expect((await saved(page)).campaign.masterwork).toBe(true);
  await expect(page.locator(".fcamp__count")).toContainText("✪ 0 of 69");
  // The Brasswick dial's first job, again at Masterwork.
  await page.locator(".fcd-district.is-open").nth(1).click();
  await page.locator(".fcamp__job").first().click();
  await expect(page.locator("#fold-job-card")).toContainText("at Masterwork");
  await expect(page.locator("#fold-job-card .fcamp__master")).toContainText("Masterwork: every star at once");
  await page.locator("#fold-job-card").getByRole("button", { name: "Play again" }).click();
  await expect(page).toHaveURL(/#\/fold\/job$/);
  await expect(page.locator("#fold-sub")).toContainText("· Masterwork ·");
  const run = (await saved(page)).campaign;
  const base = jobPlan(run.run.plan.job);
  expect(run.run.plan.masterwork).toBe(true);
  expect(run.run.stability).toBe(Math.max(1, base.stability - 1)); // no assist either
  expect(run.checkpoint).toBeNull();
});

test("a Masterwork star is engraved in the save, shown in the list and the count", async ({ page }) => {
  const t = told({ stars: [true, true, true] });
  t.jobs.a1.master = true;
  await seed(page, { campaign: t });
  await page.goto("./#/fold/campaign");
  await expect(page.locator(".fcamp__count")).toContainText("✪ 1 of 69");
  await page.locator(".fcd-district.is-open").nth(1).click();
  await expect(page.locator(".fcamp__job").first()).toContainText("✪");
  await page.locator(".fcamp__job").first().click();
  await expect(page.locator("#fold-job-card .fcamp__master")).toHaveClass(/is-got/);
});

test("the Curios: earned ones sit on the Great Machine, and a look chosen changes the board", async ({ page }) => {
  await seed(page, { campaign: told({ stars: [true, true, true], hours: 12, master: true }) });
  await page.goto("./#/fold/campaign");
  const card = page.locator("#fold-curios");
  await expect(card).toContainText("Curios · 12 of 12");
  for (const id of ["bells", "cuckoo", "moon", "pendulum", "orrery", "burin"]) await expect(page.locator(`.fcd-curio--${id}`)).toHaveCount(1);
  await card.locator('[data-look="plate:blued"]').click();
  await card.locator('[data-look="jewels:enamel"]').click();
  await card.locator('[data-look="lamp:green"]').click();
  await expect(card.locator('[data-look="plate:blued"]')).toHaveAttribute("aria-pressed", "true");
  const look = (await saved(page)).campaign.look;
  expect(look).toEqual({ jewels: "enamel", plate: "blued", lamp: "green" });
  await expect(page.locator("html")).toHaveAttribute("data-fold-plate", "blued");
  await expect(page.locator("html")).toHaveAttribute("data-fold-jewels", "enamel");
  await expect(page.locator("html")).toHaveAttribute("data-fold-lamp", "green");
});

test("a look not yet earned isn't offered, and a saved one not earned isn't shown", async ({ page }) => {
  await seed(page, { campaign: { ...told(), look: { jewels: "moonstone", plate: "blued", lamp: "gaslight" } } });
  await page.goto("./#/fold/campaign");
  await expect(page.locator("#fold-curios")).toContainText("Not yet");
  await expect(page.locator('#fold-curios [data-look="jewels:moonstone"]')).toHaveCount(0);
  await expect(page.locator("html")).toHaveAttribute("data-fold-jewels", "gems");
  await expect(page.locator("html")).toHaveAttribute("data-fold-plate", "gilt");
});

test("the Regulator style: offered once the story is told, it turns the Heartspring behind the board", async ({ page }) => {
  await seed(page, { campaign: told() });
  await page.goto("./#/fold");
  const regulator = page.locator("#fold-style").getByRole("button", { name: "Regulator" });
  await regulator.click();
  await expect(regulator).toHaveAttribute("aria-pressed", "true");
  expect((await saved(page)).style).toBe("regulator");
  await expect(page.locator("html")).toHaveAttribute("data-fold-style", "springworks");
  await expect(page.locator("html")).toHaveAttribute("data-fold-regulator", "on");
  await page.goto("./#/fold/campaign");
  await page.locator(".fcamp__job").first().click();
  await page.locator("#fold-job-card").getByRole("button", { name: /^Play/ }).click();
  await expect(page).toHaveURL(/#\/fold\/job$/);
  await expect(page.locator(".fsw-heartspring")).toBeVisible();
  // Springworks has it too, but hidden.
  await page.evaluate(() => {
    const d = JSON.parse(localStorage.getItem("pocket-fold-v1"));
    localStorage.setItem("pocket-fold-v1", JSON.stringify({ ...d, style: "springworks" }));
  });
  await page.reload();
  await expect(page.locator(".fsw-heartspring")).toBeHidden();
  await expect(page.locator("html")).toHaveAttribute("data-fold-regulator", "off");
});

test("the Hours, Masterwork and the Curios fit a phone in light and dark, with 44px buttons", async ({ page }) => {
  for (const theme of ["light", "dark"]) {
    await page.addInitScript((t) => localStorage.setItem("pocket-preferences-v1", JSON.stringify({ theme: t })), theme);
    await seed(page, { style: "regulator", campaign: { ...told({ stars: [true, true, true], hours: 6, master: true }), masterwork: true } });
    await page.goto("./#/fold/campaign");
    await page.locator(".fcd-heart[role=button]").click();
    await expect(page.locator(".fcm-clock__count")).toHaveText(`6 of ${HOURS.length}`);
    const out = await page.evaluate(() => ({
      wide: document.documentElement.scrollWidth > innerWidth,
      small: [...document.querySelectorAll("#fold-masterwork button, #fold-curios button, .fcamp__job")].filter((b) => b.getBoundingClientRect().height < 44).map((b) => b.textContent),
    }));
    expect(out).toEqual({ wide: false, small: [] });
    await page.evaluate(() => sessionStorage.clear());
  }
});
