import { test, expect } from "@playwright/test";

// Drag with real touch events, as a finger does (Playwright's touchscreen only taps).
async function drag(page, from, to) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [from] });
  for (let i = 1; i <= 10; i++) {
    const x = from.x + ((to.x - from.x) * i) / 10;
    const y = from.y + ((to.y - from.y) * i) / 10;
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y }] });
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const levels = {};
    for (const id of ["1-1", "1-2", "1-3", "1-4", "2-1", "2-2", "2-3", "2-4", "3-1", "3-2", "3-3"]) {
      levels[id] = { done: true, relic: false, best: 99 };
    }
    localStorage.setItem("pocket-lattice-v1", JSON.stringify({ levels }));
  });
});

// iOS Safari ignores touch-action on SVG, so a drag there turns into a page
// gesture and the board gets pointercancel. Mimic that by removing it.
for (const ios of [false, true]) {
  test(`dragging the board pans it${ios ? " where touch-action is ignored (iOS)" : ""}`, async ({ page }) => {
    await page.goto("./#/lattice/3-4");
    await expect(page.locator("#lattice-name")).toContainText("3-4");
    if (ios) await page.locator("#lattice-board").evaluate((el) => { el.style.touchAction = "auto"; });
    const board = page.locator("#lattice-board");
    const box = await board.boundingBox();
    const before = (await board.getAttribute("viewBox")).split(" ").map(Number);
    const mid = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    await drag(page, { x: mid.x + 120, y: mid.y + 100 }, { x: mid.x - 120, y: mid.y - 100 });
    await expect
      .poll(async () => {
        const after = (await board.getAttribute("viewBox")).split(" ").map(Number);
        return Math.hypot(after[0] - before[0], after[1] - before[1]);
      })
      .toBeGreaterThan(100);
    // The drag was a pan, not a tap: nothing was selected or moved to.
    await expect(page.locator("#lattice-steps")).toHaveText(/^Steps 0/);
  });
}

// iOS Safari resolved the SVG's height: 100% against the whole screen, not
// its grid row, so the board ran down behind the sheet and the view thought
// it showed far more than it did (so it hardly panned). Mimic that.
test("the board stays between the stats and the sheet even if the SVG is sized against the whole screen (iOS)", async ({ page }) => {
  await page.route("**/styles.css", async (route) => {
    const response = await route.fetch();
    const css = (await response.text()) + "\n.lattice__board { height: 100vh; }\n";
    await route.fulfill({ response, body: css });
  });
  for (const id of ["1-1", "3-4"]) {
    await page.goto(`./#/lattice/${id}`);
    await expect(page.locator("#lattice-name")).toContainText(id);
    const board = await page.locator("#lattice-board").boundingBox();
    const stats = await page.locator("#lattice-stats").boundingBox();
    const sheet = await page.locator("#lattice-sheet").boundingBox();
    expect(board.y, `${id}: board starts below the stats`).toBeGreaterThanOrEqual(stats.y + stats.height - 1);
    expect(board.y + board.height, `${id}: board ends above the sheet`).toBeLessThanOrEqual(sheet.y + 1);
  }

  // And you can drag far enough to see the far end: on 1-1, the Warden.
  await page.goto("./#/lattice/1-1");
  await expect(page.locator("#lattice-name")).toContainText("1-1");
  const stage = await page.locator("#lattice-stage").boundingBox();
  const warden = page.locator('#lattice-board [data-id="W"] .ln__ring');
  const mid = { x: stage.x + stage.width / 2, y: stage.y + stage.height / 2 };
  await drag(page, { x: mid.x + 60, y: mid.y + 150 }, { x: mid.x - 60, y: mid.y - 150 });
  await drag(page, { x: mid.x + 60, y: mid.y + 150 }, { x: mid.x - 60, y: mid.y - 150 });
  await expect
    .poll(async () => {
      const w = await warden.boundingBox();
      return w.y >= stage.y && w.y + w.height <= stage.y + stage.height && w.x >= stage.x && w.x + w.width <= stage.x + stage.width;
    }, { message: "the Warden can be dragged fully into view" })
    .toBe(true);
});
