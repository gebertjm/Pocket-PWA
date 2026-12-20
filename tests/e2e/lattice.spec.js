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
  await expect(page.locator("[data-lattice]")).toHaveCount(52);
  await expect(page.locator("a[data-lattice]")).toHaveCount(1);
  await expect(page.getByRole("link", { name: /Stage 1-1, First light, 0 of 3 stars/ })).toBeVisible();
  await expect(page.locator("#lattice-star-total")).toHaveText("0 / 156");
  // The current stages are tutorial stages, one chapter per new idea.
  await expect(page.locator(".stage-group")).toHaveText(["Tutorial stages · Part 1", "Tutorial stages · Part 2"]);
  await expect(page.getByRole("heading", { name: "Chapter 4 · Currents" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Chapter 9 · Gears" })).toBeAttached();
});

test("Masterworks is optional: finishing chapter 2 opens chapters 3 and 4 together", async ({ page }) => {
  await page.addInitScript(() => {
    const levels = {};
    for (const id of ["1-1", "1-2", "1-3", "1-4", "2-1", "2-2", "2-3", "2-4"]) levels[id] = { done: true, relic: false, best: 99 };
    localStorage.setItem("pocket-lattice-v1", JSON.stringify({ levels }));
  });
  await page.goto("./#/lattice");
  await expect(page.locator(".world--optional .card__title")).toHaveText([
    "Chapter 3 · Masterworks Optional",
    "Chapter 8 · Masterworks II Optional",
    "Chapter 13 · Masterworks III Optional",
  ]);
  await expect(page.locator(".world--optional .world__tag").first()).toBeVisible();
  await expect(page.getByRole("link", { name: /Stage 3-1, / })).toBeVisible();
  await expect(page.getByRole("link", { name: /Stage 4-1, Downstream/ })).toBeVisible();
  await expect(page.locator("a[data-lattice]")).toHaveCount(10);
  await page.getByRole("link", { name: /Stage 4-1/ }).click();
  await expect(page.locator("#lattice-name")).toHaveText("4-1 Downstream");
});

test("a locked level's address goes back to the level list", async ({ page }) => {
  await page.goto("./#/lattice/3-4");
  await expect(page).toHaveURL(/#\/lattice$/);
  await expect(page.locator("#lattice")).toBeHidden();
});

test("playing 1-1: tap to look, tap again to step, attune, fight, win", async ({ page }) => {
  await page.goto("./#/lattice");
  await page.getByRole("link", { name: /Stage 1-1/ }).click();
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
  // The path walked is woven: a taut cord with its twist; the rest hang slack.
  await expect(page.locator("#lattice-board .le.is-lit")).toHaveCount(1);
  expect(await page.locator("#lattice-board .le.is-lit").getAttribute("d")).not.toContain("Q");
  await expect(page.locator("#lattice-board .yarn-plies.is-on")).toHaveCount(1);
  expect(await page.locator("#lattice-board .le:not(.is-lit)").first().getAttribute("d")).toContain("Q");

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

  await win.getByRole("button", { name: "Stages" }).click();
  await expect(page).toHaveURL(/#\/lattice$/);
  await expect(page.getByRole("link", { name: /Stage 1-1, First light, 2 of 3 stars/ })).toBeVisible();
  await expect(page.locator("a[data-lattice]")).toHaveCount(2);
  await page.reload();
  await expect(page.locator("#lattice-star-total")).toHaveText("2 / 156");
});

// Regression: leaving mid-step left the seeker's animation running on a
// closed board, which threw "Cannot set properties of null".
test("leaving a stage while the seeker is still moving throws nothing", async ({ page }) => {
  await page.goto("./#/lattice/1-1");
  await tap(page, "w1");
  await page.evaluate(() => {
    document.querySelector("#lattice-sheet .button").click();
    document.querySelector("#lattice-back").click();
  });
  await expect(page.locator("#lattice")).toBeHidden();
  await page.waitForTimeout(400);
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
    for (let c = 1; c <= 13; c++) for (let n = 1; n <= 3; n++) levels[`${c}-${n}`] = { done: true, relic: false, best: 99 };
    for (let c = 1; c <= 12; c++) levels[`${c}-4`] = { done: true, relic: false, best: 99 };
    localStorage.setItem("pocket-lattice-v1", JSON.stringify({ levels }));
  });
  for (let c = 1; c <= 13; c++) {
    const id = `${c}-4`;
    await page.goto(`./#/lattice/${id}`);
    await expect(page.locator("#lattice-name")).toContainText(id);
    expect(await page.locator("#lattice-board .ln").count()).toBeGreaterThan(5);
    await expect(page.locator("#lattice-board .ln.is-here")).toHaveCount(1);
    await expect(page.locator("#lattice-board .ln.is-near").first()).toBeVisible();
  }
});

// Every stage unlocked, for the mechanic tests below.
const unlockAll = (page) =>
  page.addInitScript(() => {
    const levels = {};
    for (let c = 1; c <= 13; c++) for (let n = 1; n <= 4; n++) levels[`${c}-${n}`] = { done: true, relic: false, best: 99 };
    localStorage.setItem("pocket-lattice-v1", JSON.stringify({ levels }));
  });
const step = async (page, id) => {
  await tap(page, id);
  await page.getByRole("button", { name: /^(Go|Fight|Unlock)/ }).click();
};

test("currents: drifting down one leaves no way back up", async ({ page }) => {
  await unlockAll(page);
  await page.goto("./#/lattice/4-1");
  await step(page, "c");
  await tap(page, "m");
  await expect(page.locator("#lattice-sheet")).toContainText("A current: you can't come back along it.");
  await page.getByRole("button", { name: "Go", exact: true }).click();
  await tap(page, "c");
  await expect(page.locator("#lattice-sheet")).toContainText("The current runs the other way");
  await expect(page.getByRole("button", { name: /^(Go|Fight)/ })).toHaveCount(0);
});

test("crumbling bridges fall once crossed", async ({ page }) => {
  await unlockAll(page);
  await page.goto("./#/lattice/5-1");
  await step(page, "c");
  await step(page, "s");
  await step(page, "f");
  await tap(page, "A");
  await expect(page.locator("#lattice-sheet")).toContainText("A crumbling bridge: it falls once you cross it.");
  await page.getByRole("button", { name: "Go", exact: true }).click();
  await expect(page.locator("#lattice-steps")).toHaveText("Steps 4 · par 5");
  await expect(page.locator("#lattice-board .le--crumble.is-gone")).toHaveCount(1);
  await tap(page, "f");
  await expect(page.locator("#lattice-sheet")).toContainText("The bridge between you has fallen.");
});

test("seals open only once the stat is high enough", async ({ page }) => {
  await unlockAll(page);
  await page.goto("./#/lattice/6-1");
  await step(page, "c");
  await step(page, "A");
  await tap(page, "S1");
  await expect(page.getByRole("button", { name: "Sealed: needs Might 4" })).toBeDisabled();
  await tap(page, "A"); // back to your own node for its actions
  await page.getByRole("button", { name: /^Attune/ }).click();
  await tap(page, "S1");
  await expect(page.locator("#lattice-sheet")).toContainText("Open: needs Might 4, and you have 4.");
  await page.getByRole("button", { name: "Go", exact: true }).click();
  await step(page, "W");
  await expect(page.locator("#lattice-win")).toBeVisible();
});

test("a waxing foe's might grows as you take steps", async ({ page }) => {
  await unlockAll(page);
  await page.goto("./#/lattice/7-1");
  const badge = node(page, "W").locator(".ln__wax text");
  await expect(badge).toHaveText("2");
  await step(page, "c");
  await step(page, "s");
  await expect(badge).toHaveText("3");
  await tap(page, "W");
  await expect(page.locator("#lattice-sheet")).toContainText("Waxing: +1 might every 2 steps you take.");
});

test("gears turn a notch each time you step on, and only their arms connect", async ({ page }) => {
  await unlockAll(page);
  await page.goto("./#/lattice/9-1");
  await step(page, "h");
  await tap(page, "G");
  await expect(page.locator("#lattice-sheet")).toContainText("Now: shard cache. Once you step on: might node.");
  await page.getByRole("button", { name: "Go", exact: true }).click();
  await expect(page.locator("#lattice-board .le--spoke.is-shut")).toHaveCount(3);
  await expect(page.locator("#lattice-board .le--spoke.is-next")).toHaveCount(1);
  await tap(page, "h");
  await expect(page.locator("#lattice-sheet")).toContainText("The gear's arm doesn't point this way now.");
  await step(page, "A");
  await expect(page.locator("#lattice-steps")).toHaveText("Steps 3 · par 8");
});

test("a patrol you can't beat blocks the step where you'd meet it", async ({ page }) => {
  await unlockAll(page);
  await page.goto("./#/lattice/10-1");
  await expect(page.locator("#lattice-board .lpatrol")).toHaveCount(1);
  await tap(page, "b");
  await expect(page.locator("#lattice-sheet")).toContainText("Sentry (HP 8 · Might 6 · Guard 2 · drops 2◆) stands here");
  await step(page, "a");
  await step(page, "c");
  await step(page, "a");
  await tap(page, "b");
  await expect(page.locator("#lattice-sheet")).toContainText("Sentry meets you here. You'd fall");
  await expect(page.getByRole("button", { name: "Too strong" })).toBeDisabled();
});

test("a shield raises a foe's guard against strikes from its side", async ({ page }) => {
  await unlockAll(page);
  await page.goto("./#/lattice/11-1");
  await expect(page.locator("#lattice-board .ln__side--shield")).toHaveCount(1);
  await step(page, "a");
  await tap(page, "F");
  await expect(page.locator("#lattice-sheet")).toContainText("Shielded toward the shard cache: guard +4");
  await expect(page.locator("#lattice-sheet")).toContainText("(its shield faces you)");
});

test("thorns cost HP to cross", async ({ page }) => {
  await unlockAll(page);
  await page.goto("./#/lattice/12-1");
  await step(page, "a");
  await tap(page, "m");
  await expect(page.locator("#lattice-sheet")).toContainText("Thorns: crossing costs 2 HP, either way.");
  await page.getByRole("button", { name: "Go (−2 HP)" }).click();
  await expect(page.locator(".lstat--hp")).toHaveText("8/10");
});
