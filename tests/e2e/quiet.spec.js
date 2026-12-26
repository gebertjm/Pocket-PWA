import { readFile } from "node:fs/promises";
import { test, expect } from "@playwright/test";
import { TOWN, TOWNS } from "../../app/quiet/towns.js";

const problems = new WeakMap();
const fetched = new WeakMap();
test.beforeEach(async ({ page }) => {
  const found = [];
  const files = [];
  problems.set(page, found);
  fetched.set(page, files);
  page.on("pageerror", (error) => found.push(error.message));
  page.on("console", (m) => {
    if (m.type() === "error" || /Content Security Policy/i.test(m.text())) found.push(m.text());
  });
  page.on("request", (r) => { if (/\/quiet\/(?!save\.js)/.test(r.url()) && !r.serviceWorker()) files.push(r.url()); });
});
test.afterEach(async ({ page }) => {
  expect(problems.get(page), "page errors, console errors or CSP violations").toEqual([]);
});

const KEY = "pocket-quiet-v1";
const EMPTY = { done: {}, tries: {}, listened: [], last: null };
const ALL = Object.fromEntries(TOWNS.map((t) => [t.id, { first: false }]));
// The Preview switch on, and a save, once: a reload keeps what the page wrote.
const seed = (page, save = null) => page.addInitScript(([key, text]) => {
  if (sessionStorage.getItem("seeded")) return;
  sessionStorage.setItem("seeded", "1");
  localStorage.setItem("pocket-quiet-preview-v1", "on");
  if (text) localStorage.setItem(key, text);
}, [KEY, save && JSON.stringify({ ...EMPTY, ...save })]);
const saved = (page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), KEY);

const game = (page) => page.locator("#quiet");
const say = (page) => game(page).locator(".qh-say");
const go = (page) => game(page).locator(".qh-go");
const later = (page) => game(page).getByRole("button", { name: "Ring half a tick later" });
const slider = (page) => game(page).getByRole("slider");
// Taps the town itself, as a finger does, at a place in steps.
const tap = async (page, [x, y]) => {
  const town = game(page).locator(".qh-town");
  const box = await town.boundingBox();
  await town.click({ position: { x: (x / 7) * box.width, y: (y / 9) * box.height } });
};
const hang = async (page, town, answer = town.answer) => {
  for (const [i, [tower, late]] of answer.entries()) {
    if (town.bells.length > 1) await game(page).locator(".qh-bell").nth(i).click();
    await tap(page, town.towers[tower]);
    for (let n = 0; n < late * 2; n++) await later(page).click();
  }
};
const open = async (page, id) => {
  await page.goto(`./#/quiet/${id}`);
  await expect(game(page).locator(".qh-town")).toBeVisible();
};

test("Quiet Hours is off until Preview is switched on, and loads only when it's opened", async ({ page }) => {
  await page.goto("./#/games");
  await expect(page.locator(".game-card__name")).toHaveCount(5);
  await expect(page.locator("#quiet-card")).toBeHidden();
  await page.goto("./#/quiet/one-window");
  await expect(page.locator("#home-title")).toBeVisible();
  await expect(game(page)).toBeHidden();

  await page.goto("./#/settings");
  const toggle = page.getByRole("checkbox", { name: "Quiet Hours" });
  await expect(toggle).not.toBeChecked();
  await toggle.check();
  await page.locator('[data-tab="play"]').click();
  await expect(page.locator("#quiet-card")).toBeVisible();
  expect(fetched.get(page)).toEqual([]);
  await page.locator("#quiet-card a").click();
  await expect(page.locator("#quiet-title")).toHaveText("Quiet Hours");
  expect(fetched.get(page).length).toBeGreaterThan(5);
  await expect(page.locator('[data-tab="play"]')).toHaveAttribute("aria-current", "page");
  await expect(page.locator(".qh-tile")).toHaveCount(18);
  await expect(page.locator("a.qh-tile")).toHaveCount(3);

  // Off again, and it stays as the switch was left.
  await page.goto("./#/settings");
  await toggle.uncheck();
  await page.reload();
  await expect(toggle).not.toBeChecked();
  await page.goto("./#/games");
  await expect(page.locator("#quiet-card")).toBeHidden();
});

test("the first puzzle, by finger: hang the bell, listen, slide it, and strike", async ({ page }) => {
  await seed(page);
  await page.goto("./#/quiet");
  await page.getByRole("link", { name: "1 One window" }).click();
  const town = TOWN["one-window"];
  await expect(go(page)).toBeDisabled();
  await expect(slider(page)).toHaveAttribute("aria-disabled", "true");
  await tap(page, town.towers[0]);
  await expect(go(page)).toBeEnabled();

  const bed = town.houses.find((h) => h.asleep);
  await tap(page, bed.place);
  await expect(say(page)).toHaveText("The baker, asleep. Hears the low bell and the clock.");
  // Drag the bell's mark along the strip, from where it arrives to later.
  const late = town.answer[0][1];
  const art = await game(page).locator(".qh-strip__art").boundingBox();
  const mine = await game(page).locator(".qh-strip__mark.is-mine").boundingBox();
  const from = mine.x + mine.width / 2;
  await page.mouse.move(from, art.y + art.height / 2);
  await page.mouse.down();
  await page.mouse.move(from + ((late + 0.1) * 24 * art.width) / 272, art.y + art.height / 2, { steps: 6 });
  await page.mouse.up();
  await expect(slider(page)).toHaveAttribute("aria-valuenow", String(late));
  await expect(say(page)).toHaveText("The baker, asleep. The sounds cancel out, so it’s quiet here.");

  await go(page).click();
  await expect(go(page)).toHaveText("Skip");
  await expect(say(page)).toHaveText("The clock strikes.");
  // It ends by itself, and how it went is told even with a window still open.
  await expect(say(page)).toHaveText("Everyone slept, and everyone awake heard the hour. Solved on the first strike.", { timeout: 10_000 });
  await expect(game(page).locator(".qh-top .qh-stars .is-on")).toHaveCount(2);
  await expect(go(page)).toHaveText("Next: The other tower");
  expect(await saved(page)).toEqual({ done: { "one-window": { first: true } }, tries: {}, listened: ["one-window"], last: "one-window" });
  await go(page).click();
  await expect(game(page).getByRole("heading")).toContainText("2. The other tower");
  await game(page).getByRole("link", { name: "All puzzles" }).click();
  await expect(page.locator("#quiet-title")).toBeVisible();
  await expect(page.locator("a.qh-tile")).toHaveCount(4);
  await expect(page.locator(".qh-tally")).toContainText("1 of 18 solved.");
});

test("a strike that goes wrong says who woke, and costs only the second star", async ({ page }) => {
  await seed(page);
  await open(page, "one-window");
  const town = TOWN["one-window"];
  await tap(page, town.towers[0]);
  await go(page).click();
  await go(page).click(); // Skip
  await expect(say(page)).toHaveText("The baker woke up.");
  await expect(go(page)).toHaveText("Strike again");
  await expect(game(page).locator(".qh-top__sub")).toContainText("1 strike");
  // The bells stay as they are over a reload, and so does the count.
  await page.reload();
  await expect(game(page).locator(".qh-top__sub")).toContainText("1 strike");
  for (let n = 0; n < town.answer[0][1] * 2; n++) await later(page).click();
  await go(page).click();
  await go(page).click();
  await expect(say(page)).toHaveText("Everyone slept, and everyone awake heard the hour. Solved in 2 strikes.");
  await expect(game(page).locator(".qh-top .qh-stars .is-on")).toHaveCount(1);
  // Played again from the start, the star can still be won.
  await game(page).getByRole("button", { name: "Take the bells down" }).click();
  await expect(go(page)).toBeDisabled();
  await hang(page, town);
  await go(page).click();
  await go(page).click();
  await expect(game(page).locator(".qh-top .qh-stars .is-on")).toHaveCount(2);
});

test("a hint warns first, then gives one fact at a time", async ({ page }) => {
  await seed(page);
  await open(page, "one-window");
  const hint = game(page).getByRole("button", { name: "Hint", exact: true });
  await hint.click();
  await expect(say(page)).toContainText("gives up the first-strike star");
  expect((await saved(page)).tries).toEqual({});
  await hint.click();
  await expect(say(page)).toHaveText("A low bell belongs in the lit tower.");
  await expect(game(page).getByRole("button", { name: /lit by a hint/ })).toHaveCount(1);
  await hint.click();
  await expect(say(page)).toContainText("The low bell in the lit tower rings");
  await expect(hint).toBeDisabled();
  await hang(page, TOWN["one-window"]);
  await go(page).click();
  await go(page).click();
  await expect(say(page)).toContainText("Solved, with a hint.");
  expect((await saved(page)).done).toEqual({ "one-window": { first: false } });
});

for (const [name, from, to] of [["High Street", 0, 8], ["Church Row, first half", 8, 13], ["Church Row, second half", 13, 18]]) {
  test(`every puzzle on ${name} can be solved by hand`, async ({ page }) => {
    test.slow();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await seed(page, { done: ALL });
    for (const town of TOWNS.slice(from, to)) {
      await open(page, town.id);
      await expect(game(page).getByRole("heading")).toContainText(town.name);
      await hang(page, town);
      await go(page).click();
      await expect(say(page), town.id).toHaveText("Everyone slept, and everyone awake heard the hour. Solved on the first strike.");
    }
  });
}

test("tapping a hung bell picks it up, and the other tower takes it", async ({ page }) => {
  await seed(page, { done: ALL });
  await open(page, "two-bells");
  const { towers } = TOWN["two-bells"];
  const bells = game(page).locator(".qh-bell");
  await tap(page, towers[0]);
  await bells.nth(1).click();
  await tap(page, towers[1]);
  await expect(bells.nth(1)).toHaveAttribute("aria-pressed", "true");
  await tap(page, towers[0]);
  await expect(bells.nth(0)).toHaveAttribute("aria-pressed", "true");
  await tap(page, towers[2]);
  expect((await saved(page)).tries["two-bells"].bells).toEqual([[2, 0], [1, 0]]);
  await game(page).getByRole("button", { name: "Take the bells down" }).click();
  expect((await saved(page)).tries["two-bells"].bells).toEqual([[null, 0], [null, 0]]);
});

test("it can be played from the keyboard, and says what it shows", async ({ page }) => {
  await seed(page);
  await open(page, "one-window");
  await expect(game(page).getByRole("heading")).toBeFocused();
  await game(page).getByRole("button", { name: /^Tower 1,/ }).focus();
  await page.keyboard.press("Enter");
  await expect(game(page).getByRole("button", { name: /^Tower 1,.*low bell/ })).toBeFocused();
  await game(page).getByRole("button", { name: /^The baker, asleep/ }).focus();
  await page.keyboard.press("Space");
  await expect(game(page).getByRole("button", { name: /^The baker/ })).toHaveAttribute("aria-pressed", "true");
  await expect(game(page).locator(".qh-panel")).toContainText(/The clock arrives at \d\.\d\./);
  await slider(page).focus();
  for (let n = 0; n < TOWN["one-window"].answer[0][1] * 2; n++) await page.keyboard.press("ArrowRight");
  await expect(slider(page)).toHaveAttribute("aria-valuetext", /late$/);
  await go(page).focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await expect(say(page)).toContainText("Solved on the first strike.");
  await expect(game(page).getByRole("button", { name: /^The baker.*heard nothing/ })).toHaveCount(1);
});

test("a puzzle that isn't open yet, or isn't one, leads back to the list", async ({ page }) => {
  await seed(page);
  for (const id of ["church-row", "nonsense", "constructor"]) {
    await page.goto(`./#/quiet/${id}`);
    await expect(page.locator("#quiet-title")).toBeVisible();
    await expect(page).toHaveURL(/#\/quiet$/);
    await expect(game(page)).toBeHidden();
  }
});

test("everything fits, on small phones, on their sides and on a tablet, in both modes", async ({ page }) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await seed(page, { done: ALL });
  for (const [width, height] of [[320, 480], [320, 568], [360, 640], [430, 932], [568, 320], [852, 393], [834, 1112]]) {
    await page.setViewportSize({ width, height });
    for (const colorScheme of ["light", "dark"]) {
      await page.emulateMedia({ colorScheme });
      await open(page, "church-row");
      const at = `${width}×${height} ${colorScheme}`;
      const seen = await page.evaluate(() => {
        const root = document.querySelector("#quiet");
        const boxes = [...root.querySelectorAll(".qh-top > *, .qh-town, .qh-say, .qh-strip > *, .qh-bell, .qh-go")].map((n) => n.getBoundingClientRect());
        const small = [...root.querySelectorAll("button:not(.qh-tap), .qh-top a")].filter((n) => { const b = n.getBoundingClientRect(); return b.width < 43.5 || b.height < 43.5; }).map((n) => n.getAttribute("aria-label") || n.textContent);
        const town = root.querySelector(".qh-town").getBoundingClientRect();
        return { out: boxes.filter((b) => b.left < -0.5 || b.top < -0.5 || b.right > innerWidth + 0.5 || b.bottom > innerHeight + 0.5).length, small, step: town.width / 7, square: town.height / 9 / (town.width / 7), sideways: document.documentElement.scrollWidth > innerWidth };
      });
      expect(seen.out, `${at}: nothing is cut off`).toBe(0);
      expect(seen.small, `${at}: big enough to tap`).toEqual([]);
      expect(seen.sideways, at).toBe(false);
      // Things to tap are a step apart or more, and a tap goes to the nearest. The
      // least is 22 pixels, on the smallest phone on its side.
      expect(seen.step, `${at}: a step is wide enough for a finger`).toBeGreaterThan(22);
      expect(Math.abs(seen.square - 1), at).toBeLessThan(0.02);
    }
  }
});

test("a backup carries it to another phone, an older one leaves it alone, and a reset clears it", async ({ page }) => {
  const save = { done: { "one-window": { first: true } }, tries: { "two-beds": { bells: [[1, 2.5]], strikes: 3, hints: 1 } }, listened: ["one-window"], last: "two-beds" };
  await seed(page, save);
  await open(page, "one-window"); // loaded, so that an import has to reach it
  await page.goto("./#/settings");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Export backup" }).click()]);
  const text = await readFile(await download.path(), "utf8");
  const kept = { ...save, last: "one-window" };
  expect(JSON.parse(text)).toMatchObject({ version: 37, data: { quiet: kept } });

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Reset app" }).click();
  await expect(page.locator("#toast")).toHaveText("Pocket was reset.");
  expect(await saved(page)).toBeNull();
  await expect(page.getByRole("checkbox", { name: "Quiet Hours" })).not.toBeChecked();

  const importing = async (backup) => {
    await page.evaluate(() => { document.querySelector("#toast").textContent = ""; });
    await page.locator("#import-file").setInputFiles({ name: "b.json", mimeType: "application/json", buffer: Buffer.from(typeof backup === "string" ? backup : JSON.stringify(backup)) });
    await expect(page.locator("#toast")).toHaveText("Backup imported.");
  };
  await importing(text);
  expect(await saved(page)).toEqual(kept);
  await importing({ format: "pocket-backup", version: 36, data: { preferences: {} } });
  expect(await saved(page)).toEqual(kept);
  await page.getByRole("checkbox", { name: "Quiet Hours" }).check();
  await page.goto("./#/quiet");
  await expect(page.locator(".qh-tally")).toContainText("1 of 18 solved.");
});

test("a damaged save is read as far as it can be, and a full phone is told so", async ({ page }) => {
  await seed(page, { done: { "one-window": 1, "other-tower": { first: "x" } }, tries: { "one-window": { bells: [[9, 0]], strikes: 1 } }, listened: 4 });
  await page.goto("./#/quiet");
  await expect(page.locator(".qh-tally")).toContainText("1 of 18 solved.");
  await open(page, "one-window");
  await expect(go(page)).toBeDisabled();
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException("full", "QuotaExceededError"); }; });
  await hang(page, TOWN["one-window"]);
  await go(page).click();
  await go(page).click();
  await expect(say(page)).toHaveText("Solved, but it couldn’t be saved. Storage may be full or blocked.");
});

test("it opens and plays offline, even if it was never opened before", async ({ page, context }) => {
  await seed(page);
  await page.goto("./#/settings");
  await expect(page.locator("[data-offline-status]").first()).toHaveText("Ready", { timeout: 15_000 });
  await context.setOffline(true);
  await page.reload();
  await open(page, "one-window");
  await hang(page, TOWN["one-window"]);
  await go(page).click();
  await go(page).click();
  await expect(say(page)).toContainText("Solved on the first strike.");
  await context.setOffline(false);
});
