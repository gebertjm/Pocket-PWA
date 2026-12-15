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
