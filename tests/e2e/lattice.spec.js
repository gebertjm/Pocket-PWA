import { test, expect } from "@playwright/test";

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

const node = (page, id) => page.locator(`#lattice-board [data-id="${id}"]`);
// Tap a node's centre (its ring), as a finger would.
const tap = async (page, id) => {
  await node(page, id).locator(".ln__ring").tap({ force: true });
};

test("the game switcher leads to Lattice, which lists every level with only the first open", async ({ page }) => {
  await page.goto("./#/play");
  await page.getByRole("navigation", { name: "Games" }).getByRole("link", { name: "Lattice" }).click();
  await expect(page).toHaveURL(/#\/lattice$/);
  await expect(page.getByRole("heading", { name: "Lattice", level: 2 })).toBeVisible();
  // The Play tab stays highlighted for either game.
  await expect(page.locator('[data-tab="play"]')).toHaveAttribute("aria-current", "page");
  await expect(page.locator("[data-lattice]")).toHaveCount(12);
  await expect(page.locator("a[data-lattice]")).toHaveCount(1);
  await expect(page.getByRole("link", { name: /Lattice 1-1, First light, 0 of 3 stars/ })).toBeVisible();
  await expect(page.locator("#lattice-star-total")).toHaveText("0 / 36");
});

test("a locked level's address goes back to the level list", async ({ page }) => {
  await page.goto("./#/lattice/3-4");
  await expect(page).toHaveURL(/#\/lattice$/);
  await expect(page.locator("#lattice")).toBeHidden();
});

test("playing 1-1: tap to look, tap again to step, attune, fight, win", async ({ page }) => {
  await page.goto("./#/lattice");
  await page.getByRole("link", { name: /Lattice 1-1/ }).click();
  await expect(page.locator("#lattice")).toBeVisible();
  await expect(page.locator("#lattice-name")).toHaveText("1-1 First light");
  await expect(page.locator("#lattice-steps")).toHaveText("Steps 0 · par 4");
  await expect(page.locator("#lattice-hint")).toBeVisible();
  await expect(page.locator("#lattice-undo")).toBeDisabled();

  // The Warden is too far away to reach yet.
  await tap(page, "W");
  await expect(page.locator("#lattice-sheet")).toContainText("Not next to you");

  // First tap shows the foe and its certain outcome; the second steps there.
  await tap(page, "w1");
  await expect(page.locator("#lattice-sheet")).toContainText("You win in");
  await tap(page, "w1");
  await expect(page.locator("#lattice-steps")).toHaveText("Steps 1 · par 4");
  await expect(node(page, "w1")).toHaveClass(/is-here/);

  await tap(page, "c1");
  await page.getByRole("button", { name: "Go", exact: true }).click();
  await expect(page.getByLabel("4 shards")).toBeVisible();

  await tap(page, "m");
  await page.getByRole("button", { name: "Go", exact: true }).click();
  await page.getByRole("button", { name: /Attune: \+1 Might/ }).click();
  await expect(page.getByLabel("Might 3")).toBeVisible();

  // Undo puts the shards back; attune again.
  await page.locator("#lattice-undo").click();
  await expect(page.getByLabel("Might 2")).toBeVisible();
  await page.getByRole("button", { name: /Attune/ }).click();

  await tap(page, "W");
  await page.getByRole("button", { name: "Fight" }).click();
  const win = page.locator("#lattice-win");
  await expect(win).toBeVisible();
  await expect(win.locator(".win-list li.is-ok")).toHaveCount(2);
  await expect(page.locator("#lattice-win-stars .star.is-on")).toHaveCount(2);

  await win.getByRole("button", { name: "Levels" }).click();
  await expect(page).toHaveURL(/#\/lattice$/);
  await expect(page.getByRole("link", { name: /Lattice 1-1, First light, 2 of 3 stars/ })).toBeVisible();
  await expect(page.locator("a[data-lattice]")).toHaveCount(2);
  await page.reload();
  await expect(page.locator("#lattice-star-total")).toHaveText("2 / 36");
});

test("a fight you would lose is shown and refused", async ({ page }) => {
  await page.goto("./#/lattice/1-1");
  await tap(page, "w1");
  await tap(page, "w1");
  await tap(page, "r");
  await tap(page, "r");
  await tap(page, "m");
  await tap(page, "m");
  // Without attuning, the Warden would take 10 HP of your 8.
  await tap(page, "W");
  await expect(page.locator("#lattice-sheet")).toContainText("You'd fall: 6 blows costs 10 HP and you have 8.");
  await expect(page.getByRole("button", { name: "Too strong" })).toBeDisabled();
  await expect(node(page, "W")).toHaveClass(/is-blocked/);
  // Tapping it again doesn't start the fight.
  await tap(page, "W");
  await expect(page.locator("#lattice-steps")).toHaveText("Steps 3 · par 4");
});

test("restart puts the level back to its start", async ({ page }) => {
  await page.goto("./#/lattice/1-1");
  await tap(page, "w1");
  await tap(page, "w1");
  await expect(page.locator("#lattice-steps")).toHaveText("Steps 1 · par 4");
  await page.locator("#lattice-restart").click();
  await expect(page.locator("#lattice-steps")).toHaveText("Steps 0 · par 4");
  await expect(node(page, "s")).toHaveClass(/is-here/);
});

test("a level from each chapter opens and draws its board", async ({ page }) => {
  await page.addInitScript(() => {
    const levels = {};
    for (const id of ["1-1", "1-2", "1-3", "1-4", "2-1", "2-2", "2-3", "2-4", "3-1", "3-2", "3-3"]) {
      levels[id] = { done: true, relic: false, best: 99 };
    }
    localStorage.setItem("pocket-lattice-v1", JSON.stringify({ levels }));
  });
  for (const id of ["1-1", "2-4", "3-4"]) {
    await page.goto(`./#/lattice/${id}`);
    await expect(page.locator("#lattice-name")).toContainText(id);
    expect(await page.locator("#lattice-board .ln").count()).toBeGreaterThan(5);
    await expect(page.locator("#lattice-board .ln.is-here")).toHaveCount(1);
    await expect(page.locator("#lattice-board .ln.is-near").first()).toBeVisible();
  }
});
