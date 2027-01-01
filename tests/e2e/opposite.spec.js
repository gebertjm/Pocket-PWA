import { test, expect } from "@playwright/test";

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
  page.on("request", (r) => { if (/\/opposite\/(?!save\.js)/.test(r.url()) && !r.serviceWorker()) files.push(r.url()); });
});
test.afterEach(async ({ page }) => {
  expect(problems.get(page), "page errors, console errors or CSP violations").toEqual([]);
});

// There's no graphics chip here. One dot a pixel is a quarter of the drawing, and everything
// on the page is where it would be.
test.use({ deviceScaleFactor: 1 });

const KEY = "pocket-opposite-preview-v1";
// The switch, and a clock that runs four times as fast. The house goes by how long each picture
// says it took, so the same evening passes, in fewer pictures.
const switchOn = (page) => page.addInitScript((key) => {
  localStorage.setItem(key, "on");
  const real = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (act) => real((now) => act(now * 4));
}, KEY);
const root = (page) => page.locator("#opposite");
const spot = (page, id) => page.locator(`[data-spot="${id}"]`);
const says = (page) => page.locator(".on-says");
// There's no graphics chip here, so a step can take a while when other tests are running.
const SLOW = { timeout: 45_000 };
const at = (page, step) => expect(root(page)).toHaveAttribute("data-step", step, SLOW);
async function goIn(page) {
  await switchOn(page);
  await page.goto("/#/opposite");
  await page.getByRole("link", { name: "Go in" }).click();
  await at(page, "landing");
  await expect(spot(page, "door")).toBeVisible(SLOW);
}
// Turns to whatever it is, if it's out of sight, and then touches it.
async function touch(page, id) {
  await expect(spot(page, id)).toHaveCount(1, SLOW);
  if (await spot(page, id).getAttribute("data-away")) {
    await spot(page, id).click();
    await expect(page.locator(`[data-spot="${id}"]:not([data-away])`)).toBeVisible(SLOW);
  }
  await spot(page, id).click();
}
// The average colour of part of the screen, as [red, green, blue], from 0 to 255.
async function colour(page, { x, y, width, height }) {
  const shot = await page.screenshot({ clip: { x, y, width, height }, scale: "css" });
  return page.evaluate(async (data) => {
    const img = new Image();
    img.src = `data:image/png;base64,${data}`;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = c.height = 1;
    const g = c.getContext("2d");
    g.drawImage(img, 0, 0, 1, 1);
    return [...g.getImageData(0, 0, 1, 1).data.slice(0, 3)];
  }, shot.toString("base64"));
}
const apart = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
// What doesn't fit, or is too small for a thumb, at the size the screen is now.
const misfits = (page) => page.evaluate(() => {
  const shown = (el) => el.checkVisibility() && el.getClientRects().length > 0;
  const home = document.querySelector("#opposite");
  const name = (el) => el.textContent.trim() || el.className;
  const buttons = [...home.querySelectorAll("button")].filter(shown);
  return {
    small: buttons.filter((el) => { const r = el.getBoundingClientRect(); return r.width < 43.9 || r.height < 43.9; }).map(name),
    off: [...buttons, ...[...home.querySelectorAll(".on-says, .on-end, .on-spot span")].filter(shown)].filter((el) => { const r = el.getBoundingClientRect(); return r.left < -0.5 || r.right > innerWidth + 0.5 || r.top < -0.5 || r.bottom > innerHeight + 0.5; }).map(name),
    cut: [...home.querySelectorAll(".on-button, .on-turn, .on-plain")].filter(shown).filter((el) => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1).map(name),
    wide: document.documentElement.scrollWidth - innerWidth,
  };
});
const FITS = { small: [], off: [], cut: [], wide: 0 };
const SIZES = [[320, 568], [852, 393], [1280, 800]];

test("it's behind a switch in Settings, and nothing of it is fetched until it's opened", async ({ page }) => {
  await page.goto("/#/games");
  const card = page.locator("#opposite-card");
  await expect(card).toBeHidden();
  await page.goto("/#/opposite");
  await expect(page.locator('[data-view="home"]')).toBeVisible();

  await page.goto("/#/settings");
  await page.getByRole("checkbox", { name: "Opposite Number" }).check();
  await page.goto("/#/games");
  await expect(card).toBeVisible();
  await expect(card).toContainText("Preview");
  expect(fetched.get(page)).toEqual([]);
  await card.getByRole("link").click();
  await expect(page.getByRole("heading", { name: "Opposite Number" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Go in" })).toBeVisible();
  for (const theme of ["light", "dark"]) {
    await page.emulateMedia({ colorScheme: theme });
    for (const width of [320, 393]) {
      await page.setViewportSize({ width, height: 700 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    }
  }

  // Off again, and it's as if it had never been there. A reset turns it off too.
  await page.goto("/#/settings");
  await page.getByRole("checkbox", { name: "Opposite Number" }).uncheck();
  expect(await page.evaluate((key) => localStorage.getItem(key), KEY)).toBeNull();
  await page.getByRole("checkbox", { name: "Opposite Number" }).check();
  await page.reload();
  await expect(page.getByRole("checkbox", { name: "Opposite Number" })).toBeChecked();
  page.once("dialog", (d) => d.accept());
  await page.locator("#reset-data").click();
  await expect(page.locator("#toast")).toHaveText("Pocket was reset.");
  await expect(page.getByRole("checkbox", { name: "Opposite Number" })).not.toBeChecked();
  await expect(card).toHaveAttribute("hidden", "");
  expect(await page.evaluate((key) => localStorage.getItem(key), KEY)).toBeNull();
});

test("the whole evening, with things kept still: the dial, the room, the lamp and both houses", async ({ page }) => {
  test.setTimeout(200_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const size = page.viewportSize();
  await goIn(page);
  await expect(page.locator(".on-time")).toHaveText("4:42");
  const fits = async (where) => {
    for (const [width, height] of SIZES) {
      await page.setViewportSize({ width, height });
      await expect.poll(() => misfits(page), { message: `${where} at ${width} by ${height}`, ...SLOW }).toEqual(FITS);
    }
    await page.setViewportSize(size);
  };

  await touch(page, "door");
  await at(page, "door");
  await expect(page.getByRole("radio", { name: "Position 1" })).toBeChecked();
  await fits("the door");

  // What's behind the glass changes with the dial.
  const glass = { x: size.width * 0.3, y: size.height * 0.26, width: size.width * 0.4, height: size.height * 0.2 };
  const study = await colour(page, glass);
  await page.getByRole("radio", { name: "Position 2" }).click();
  await expect(says(page)).toHaveText("A kitchen.", SLOW);
  await expect(page.getByRole("radio", { name: "Position 2" })).toBeChecked();
  const kitchen = await colour(page, glass);
  expect(apart(study, kitchen), `${study} and ${kitchen}`).toBeGreaterThan(25);

  // Going in costs some of the day.
  await page.getByRole("button", { name: "Go in" }).click();
  await at(page, "room");
  await expect(says(page)).toContainText("6:13", SLOW);
  await expect(page.locator(".on-time")).toHaveText("6:13");
  await expect(page.locator(".on-view")).toHaveAttribute("aria-label", /A kitchen/);
  await expect(spot(page, "lamp")).toBeVisible(SLOW);
  await fits("the room");

  // Evening comes with the lamp, and the house is seen from outside.
  await touch(page, "lamp");
  await at(page, "out");
  await expect(page.locator(".on-time")).toHaveText("8:36", SLOW);
  await expect(spot(page, "lamp")).toHaveCount(0);
  await at(page, "end");
  const sky = await colour(page, { x: 10, y: 60, width: 60, height: 30 });
  expect(Math.max(...sky), `a night sky: ${sky}`).toBeLessThan(110);
  await expect(page.getByRole("heading", { name: "That’s as far as it goes" })).toBeFocused();
  await expect(page.locator(".on-rate")).toHaveText(/^\d+ pictures a second, \d+% sharp\.$/);
  await fits("the end");

  // Round again, from the start of the day, with the dial where it was.
  await page.getByRole("button", { name: "Again" }).click();
  await at(page, "landing");
  await expect(page.locator(".on-time")).toHaveText("4:42", SLOW);
  await touch(page, "door");
  await expect(page.getByRole("radio", { name: "Position 2" })).toBeChecked(SLOW);
});

test("looking, walking and turning the dial by hand, and leaving in the middle of it", async ({ page }) => {
  test.setTimeout(180_000);
  await goIn(page);
  const { width, height } = page.viewportSize();
  const where = () => spot(page, "door").evaluate((el) => [el.dataset.away ?? "", Number.parseFloat(el.style.getPropertyValue("--x"))]);
  const drag = async (by) => { await page.mouse.move(width / 2, height * 0.7); await page.mouse.down(); await page.mouse.move(width / 2 + by / 2, height * 0.7, { steps: 3 }); await page.mouse.move(width / 2 + by, height * 0.7, { steps: 3 }); await page.waitForTimeout(150); await page.mouse.up(); };
  const [, before] = await where();
  // What's under your finger goes with it.
  await drag(60);
  await expect.poll(async () => (await where())[1], SLOW).toBeGreaterThan(before + 25);
  // A long way round and it's out of sight, with an arrow to it. A tap turns you back.
  await drag(-width * 0.49);
  await drag(-width * 0.49);
  await drag(-width * 0.49);
  await drag(-width * 0.49);
  await expect(spot(page, "door")).toHaveAttribute("data-away", "left", SLOW);
  await spot(page, "door").click();
  await expect(page.locator('[data-spot="door"]:not([data-away])')).toBeVisible(SLOW);
  await at(page, "landing");

  // The arrow keys do the same.
  const [, mid] = await where();
  await page.locator(".on-view").focus();
  await page.keyboard.press("ArrowLeft");
  await expect.poll(async () => (await where())[1], SLOW).toBeGreaterThan(mid + 10);

  await touch(page, "door");
  await at(page, "door");
  await expect(page.getByRole("button", { name: "Go in" })).toBeEnabled(SLOW);
  await expect(says(page)).toHaveText(/Turn the dial/, SLOW);
  // The dial's own III, on the door. It goes the short way round and the room follows.
  const box = await page.locator(".on-view").boundingBox();
  await expect(says(page)).toHaveText(/Turn the dial/, SLOW);
  await page.mouse.click(box.x + box.width * 0.6, box.y + box.height * 0.665);
  await expect(page.getByRole("radio", { name: "Position 3" })).toBeChecked();
  await expect(page.getByRole("button", { name: "Go in" })).toBeDisabled();
  // Changed again on the way, it carries on to there.
  await page.getByRole("radio", { name: "Position 1" }).click();
  await expect(says(page)).toHaveText("A study.", SLOW);
  await expect(page.getByRole("button", { name: "Go in" })).toBeEnabled();

  // Leaving while you're walking in stops all of it, and it can be opened again.
  await page.getByRole("button", { name: "Go in" }).click();
  await at(page, "room");
  await page.getByRole("button", { name: "Leave" }).click();
  await expect(root(page)).toBeHidden();
  await expect(page.locator(".on-view")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.classList.contains("on-open"))).toBe(false);
  await page.getByRole("link", { name: "Go in" }).click();
  await at(page, "landing");
  await page.goBack();
  await expect(root(page)).toBeHidden();
});

test("a browser without 3D says so, and one that loses the picture can start again", async ({ page }) => {
  test.setTimeout(90_000);
  await switchOn(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function getContext(kind, ...more) {
      if (kind === "webgl2" && sessionStorage.getItem("no3d")) return null;
      const got = real.call(this, kind, ...more);
      if (kind === "webgl2") window.lastGL = got;
      return got;
    };
    if (!sessionStorage.getItem("been")) { sessionStorage.setItem("been", "1"); sessionStorage.setItem("no3d", "1"); }
  });
  await page.goto("/#/opposite/house");
  await expect(page.getByRole("alert")).toContainText("can’t draw in 3D", SLOW);
  await page.getByRole("button", { name: "Leave" }).click();
  await expect(root(page)).toBeHidden();

  await page.evaluate(() => sessionStorage.removeItem("no3d"));
  await page.getByRole("link", { name: "Go in" }).click();
  await at(page, "landing");
  await page.evaluate(() => window.lastGL.getExtension("WEBGL_lose_context").loseContext());
  await expect(page.getByRole("alert")).toContainText("start again");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("alert")).toHaveCount(0, SLOW);
  await expect(spot(page, "door")).toBeVisible(SLOW);

  // However often it has started again, leaving stops the one that's running.
  await page.evaluate(() => window.lastGL.getExtension("WEBGL_lose_context").loseContext());
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(spot(page, "door")).toBeVisible(SLOW);
  const running = () => page.evaluate(() => window.lastGL.isContextLost());
  expect(await running()).toBe(false);
  await page.getByRole("button", { name: "Leave" }).click();
  await expect(root(page)).toBeHidden();
  await expect.poll(running, SLOW).toBe(true); // it gave its memory back
});

test("however hard the view is flicked at the door, the door stays in it", async ({ page }) => {
  test.setTimeout(90_000);
  await goIn(page);
  await touch(page, "door");
  await at(page, "door");
  await expect(says(page)).toHaveText(/Turn the dial/, SLOW);
  // All at once, as a thumb does it: a slow machine would spread it out, and lose the flick.
  await page.locator(".on-view").evaluate((view) => {
    const send = (type, x) => view.dispatchEvent(new PointerEvent(type, { pointerId: 1, pointerType: "mouse", bubbles: true, clientX: x, clientY: 250 }));
    send("pointerdown", 20);
    for (const x of [120, 240, 370]) send("pointermove", x);
    send("pointerup", 370);
  });
  await page.waitForTimeout(1500);
  const yaw = Number(await page.locator(".on-view").getAttribute("data-yaw"));
  expect(yaw).toBeGreaterThan(Math.PI / 2 + 0.2);
  expect(yaw).toBeLessThanOrEqual(Math.PI / 2 + 0.501);
});
