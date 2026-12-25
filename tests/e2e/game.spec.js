import { test, expect } from "@playwright/test";

// A route through 1-1 that tolerates a frame or two of timing drift: walking
// into walls absorbs it, and the mid-air placement has a wide window.
const ROUTE_1_1 = "L40 P2 -2 R80 J14 JP2 J20 -10 RJ30 R120";
const KEY = { L: "ArrowLeft", R: "ArrowRight", J: "Space", P: "KeyE" };
const FRAME = 1000 / 60;

async function playRoute(page, route) {
  const held = new Set();
  let frames = 0;
  let t = 0;
  for (const token of route.split(" ")) {
    const [, keys, n] = token.match(/^([LRJP-]+)(\d+)$/);
    const want = new Set([...keys].filter((k) => k !== "-"));
    for (const k of [...held]) if (!want.has(k)) { await page.keyboard.up(KEY[k]); held.delete(k); }
    for (const k of want) if (!held.has(k)) { await page.keyboard.down(KEY[k]); held.add(k); }
    frames += Number(n);
    const target = Math.round(frames * FRAME);
    await page.clock.runFor(target - t);
    t = target;
  }
  for (const k of held) await page.keyboard.up(KEY[k]);
}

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

test("Stash & Dash, from the Play tab, lists every level with only the first unlocked", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("link", { name: "Play" }).click();
  await page.getByRole("link", { name: /^Stash & Dash/ }).click();
  await expect(page.getByRole("heading", { name: "Stash & Dash" })).toBeVisible();
  const levels = page.locator("[data-level]");
  await expect(levels).toHaveCount(37);
  await expect(page.locator("a[data-level]")).toHaveCount(1);
  await expect(page.getByRole("link", { name: /Level 1-1, First step, 0 of 3 stars/ })).toBeVisible();
  await expect(page.locator("#star-total")).toHaveText("0 / 111");
});

test("a locked level's address goes back to the level list", async ({ page }) => {
  await page.goto("./#/play/3-2");
  await expect(page).toHaveURL(/#\/play$/);
  await expect(page.locator("#game")).toBeHidden();
});

test("a level with a hint shows it when it starts, then hides it", async ({ page }) => {
  await page.clock.install();
  await page.addInitScript(() => {
    const levels = {};
    for (const w of [1, 2, 3, 4, 5]) for (let n = 1; n <= 6; n++) levels[`${w}-${n}`] = { done: true, gem: false, best: 9 };
    localStorage.setItem("pocket-game-v1", JSON.stringify({ levels }));
  });
  await page.goto("./#/play/6-1");
  await page.clock.runFor(100);
  await expect(page.locator("#game-level-name")).toHaveText("6-1 Conveyor");
  const hint = page.locator("#game-hint");
  await expect(hint).toBeVisible();
  await expect(hint).toHaveText(/Belts carry you/);
  await page.clock.runFor(6500);
  await expect(hint).toBeHidden();
});

test("finishing a level earns stars, unlocks the next and is remembered", async ({ page }) => {
  await page.clock.install();
  await page.goto("./#/play");
  await page.getByRole("link", { name: /Level 1-1/ }).click();
  await expect(page.locator("#game")).toBeVisible();
  await expect(page.locator("#game-placements")).toHaveText("Placed 0 · goal 1");
  await page.clock.runFor(100);

  await playRoute(page, ROUTE_1_1);
  await page.clock.runFor(1500);
  await expect(page.locator("#win-dialog")).toBeVisible();
  await expect(page.locator("#win-stars .stars")).toHaveAttribute("aria-label", "3 of 3 stars this run");
  await expect(page.locator("#win-list")).toContainText("Found the gem");

  await page.getByRole("button", { name: "Next level" }).click();
  await expect(page).toHaveURL(/#\/play\/1-2$/);
  await expect(page.locator("#game-level-name")).toHaveText("1-2 Mind the gap");

  await page.locator("#game-pause").click();
  await expect(page.locator("#pause-dialog")).toBeVisible();
  await page.locator("#pause-dialog").getByRole("button", { name: "Levels" }).click();
  await expect(page.locator("#game")).toBeHidden();
  await expect(page.getByRole("link", { name: /Level 1-1, First step, 3 of 3 stars/ })).toBeVisible();
  await expect(page.locator("a[data-level]")).toHaveCount(2);

  await page.reload();
  await page.clock.runFor(100);
  await expect(page.locator("#star-total")).toHaveText("3 / 111");
  await expect(page.locator("a[data-level]")).toHaveCount(2);
});

test("touch controls: hold a direction and press Pocket with a second finger", async ({ page }) => {
  await page.clock.install();
  await page.goto("./#/play/1-1");
  await page.clock.runFor(100);
  const center = async (sel) => {
    const box = await page.locator(sel).boundingBox();
    return { clientX: box.x + box.width / 2, clientY: box.y + box.height / 2 };
  };
  const touch = (type, id, at) =>
    page.locator("#game-controls").dispatchEvent(type, { pointerId: id, pointerType: "touch", isPrimary: id === 1, bubbles: true, ...at });

  const left = await center('[data-action="left"]');
  const pocket = await center('[data-action="pocket"]');
  await touch("pointerdown", 1, left);
  await expect(page.locator('[data-action="left"]')).toHaveClass(/is-down/);
  await page.clock.runFor(800);
  await touch("pointerdown", 2, pocket);
  await page.clock.runFor(50);
  await touch("pointerup", 2, pocket);
  await touch("pointerup", 1, left);
  await page.clock.runFor(50);
  await expect(page.locator("#pocket-slot")).toHaveAttribute("aria-label", "Pocket: block");
  await expect(page.locator('[data-action="left"]')).not.toHaveClass(/is-down/);
});

test("holding the controls never starts a text selection", async ({ page }) => {
  // iOS treats a held thumb as a long press: it selects text, shows the
  // magnifier and cancels the touch, freezing the controls. Chromium can't
  // replay that gesture, so check each guard that stops it.
  await page.clock.install();
  await page.goto("./#/play");
  // A selection left over from the level list is cleared on entering a level.
  await page.evaluate(() => getSelection().selectAllChildren(document.querySelector("#level-select")));
  await page.goto("./#/play/1-1");
  await page.clock.runFor(100);
  expect(await page.evaluate(() => String(getSelection()))).toBe("");

  const result = await page.evaluate(() => {
    const press = (el) => {
      const r = el.getBoundingClientRect();
      const touch = new Touch({ identifier: 1, target: el, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2 });
      const event = new TouchEvent("touchstart", { cancelable: true, bubbles: true, touches: [touch], targetTouches: [touch], changedTouches: [touch] });
      return el.dispatchEvent(event) ? "allowed" : "claimed";
    };
    const selectstart = (el) => (el.dispatchEvent(new Event("selectstart", { cancelable: true, bubbles: true })) ? "allowed" : "blocked");
    const css = (el) => {
      const style = getComputedStyle(el);
      return `${style.webkitUserSelect || style.userSelect} ${style.webkitTouchCallout ?? "none"}`;
    };
    const game = document.querySelector("#game");
    return {
      touch: {
        jump: press(document.querySelector('[data-action="jump"]')),
        left: press(document.querySelector('[data-action="left"] svg')),
        controls: press(document.querySelector("#game-controls")),
        canvas: press(document.querySelector("#game-canvas")),
        // HUD buttons still need their tap to become a click.
        pause: press(document.querySelector("#game-pause")),
      },
      selectstart: [selectstart(document.querySelector("#game-level-name")), selectstart(document.querySelector('[data-action="pocket"]'))],
      css: [...game.querySelectorAll("*")].filter((el) => css(el) !== "none none").map((el) => el.id || el.className || el.tagName),
    };
  });
  expect(result).toEqual({
    touch: { jump: "claimed", left: "claimed", controls: "claimed", canvas: "claimed", pause: "allowed" },
    selectstart: ["blocked", "blocked"],
    css: [],
  });

  // The controls still work after a claimed touch.
  await page.locator("#game-controls").dispatchEvent("pointerdown", { pointerId: 1, pointerType: "touch", isPrimary: true, bubbles: true, ...(await page.locator('[data-action="right"]').boundingBox().then((b) => ({ clientX: b.x + b.width / 2, clientY: b.y + b.height / 2 }))) });
  await expect(page.locator('[data-action="right"]')).toHaveClass(/is-down/);
});

test("the back button leaves a level", async ({ page }) => {
  await page.goto("./#/play");
  await page.getByRole("link", { name: /Level 1-1/ }).click();
  await expect(page.locator("#game")).toBeVisible();
  await page.goBack();
  await expect(page.locator("#game")).toBeHidden();
  await expect(page.getByRole("heading", { name: "Stash & Dash" })).toBeVisible();
});

test("the game works offline", async ({ page, context }) => {
  await page.goto("./");
  await expect(page.locator("#main [data-offline-status]").first()).toHaveText("Ready", { timeout: 15_000 });
  await context.setOffline(true);
  await page.goto("./#/play/1-1");
  await page.reload();
  await expect(page.locator("#game")).toBeVisible();
  await expect(page.locator("#game-level-name")).toHaveText("1-1 First step");
  await context.setOffline(false);
});

test("game sound and vibration settings are saved", async ({ page }) => {
  await page.goto("./#/settings");
  const sound = page.getByLabel("Sound");
  await expect(sound).toBeChecked();
  await sound.uncheck();
  await page.reload();
  await expect(page.getByLabel("Sound")).not.toBeChecked();
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("pocket-game-v1")));
  expect(stored.sound).toBe(false);
});
