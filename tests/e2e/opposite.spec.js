import { readFile } from "node:fs/promises";
import { test, expect } from "@playwright/test";
import { belongsIn, cellAt, homeOf, newDay } from "../../app/opposite/plan.js";
import * as story from "../../app/opposite/story.js";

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
  page.on("request", (r) => { if (/\/opposite\/(?!(save|story|deck|plan|nights|threads)\.js)/.test(r.url()) && !r.serviceWorker()) files.push(r.url()); });
});
test.afterEach(async ({ page }) => {
  expect(problems.get(page), "page errors, console errors or CSP violations").toEqual([]);
});

// There's no graphics chip here. One dot a pixel is a quarter of the drawing, and everything
// on the page is where it would be.
test.use({ deviceScaleFactor: 1 });

const KEY = "pocket-opposite-preview-v1";
const SAVE = "pocket-opposite-v1";
const SEED = { v: 1, seed: 7 }; // a house whose first door on the left has a bedroom, a kitchen and a linen cupboard
// The switch, and a clock that runs six times as fast. The house goes by how long each picture
// says it took, so the same day passes, in fewer pictures.
const switchOn = (page, save = SEED) => page.addInitScript(([key, where, save]) => {
  localStorage.setItem(key, "on");
  if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded", "1"); localStorage.setItem(where, JSON.stringify(save)); }
  const real = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (act) => real((now) => act(now * 6));
  addEventListener("click", ({ target }) => { const it = target.closest?.("[data-spot]"); if (it) window.turning = Boolean(it.dataset.away); }, true);
}, [KEY, SAVE, save]);
const root = (page) => page.locator("#opposite");
const spot = (page, id) => page.locator(`[data-spot="${id}"]`);
const says = (page) => page.locator(".on-says");
const press = (page, name) => page.getByRole("button", { name, exact: true }).click(SLOW);
const saved = (page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), SAVE);
// There's no graphics chip here, so a step can take a while when other tests are running.
const SLOW = { timeout: 45_000 };
const at = (page, step) => expect(root(page)).toHaveAttribute("data-step", step, SLOW);
// In a room, and free to do something.
const ready = async (page) => { await at(page, "room"); await expect(page.locator(".on-spot").first()).toBeAttached(SLOW); };
async function goIn(page) {
  await switchOn(page);
  await page.goto("/#/opposite");
  await page.getByRole("link", { name: "Go in" }).click();
  await expect(page.getByRole("heading", { name: "Job sheet" })).toBeVisible(SLOW);
  await press(page, "Let yourself in");
  await ready(page);
}
// Turns to whatever it is, if it's out of sight, and then touches it. Whether a tap turned or
// touched is noted as it lands: a picture can come between looking and tapping, and what was
// in sight needn't be any more, just after the screen changes size.
async function touch(page, id) {
  const until = Date.now() + SLOW.timeout;
  for (;;) {
    await expect(spot(page, id)).toHaveCount(1, SLOW);
    await expect(page.locator(`[data-spot="${id}"]:is([data-side], [data-away])`)).toHaveCount(1, SLOW);
    await page.evaluate(() => { window.turning = null; });
    if (await spot(page, id).getAttribute("data-away")) await spot(page, id).dispatchEvent("click");
    else await spot(page, id).click({ timeout: 5000 }).catch((error) => { if (error.name !== "TimeoutError") throw error; });
    const turning = await page.evaluate(() => window.turning);
    if (turning === false) return;
    if (turning === null) { expect(Date.now(), `${id} can be tapped`).toBeLessThan(until); continue; } // it went out of sight first
    await expect(page.locator(`[data-spot="${id}"]:not([data-away])`)).toBeVisible(SLOW);
  }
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
  const shown = (el) => el.checkVisibility() && el.getClientRects().length > 0 && !el.closest(".is-out");
  const page = document.querySelector(".on-page");
  const inPage = (el) => page?.contains(el) || el.parentElement.closest(".on-paper"); // what scrolls can be below the fold
  const home = document.querySelector("#opposite");
  const name = (el) => el.textContent.trim() || el.className;
  const buttons = [...home.querySelectorAll("button")].filter(shown);
  return {
    small: buttons.filter((el) => { const r = el.getBoundingClientRect(); return r.width < 43.9 || r.height < 43.9; }).map(name),
    off: [...buttons, ...[...home.querySelectorAll(".on-says, .on-end, .on-paper, .on-spot span, .on-now > *")].filter(shown)].filter((el) => !inPage(el)).filter((el) => { const r = el.getBoundingClientRect(); return r.left < -0.5 || r.right > innerWidth + 0.5 || r.top < -0.5 || r.bottom > innerHeight + 0.5; }).map(name),
    cut: [...home.querySelectorAll(".on-button, .on-turn, .on-plain, .on-cell span, .on-tabs button")].filter(shown).filter((el) => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1).map(name),
    over: buttons.filter((el) => !el.matches(".on-spot")).flatMap((el, i, all) => all.slice(i + 1).filter((other) => { const [a, b] = [el, other].map((e) => e.getBoundingClientRect()); return [".on-sheet", ".on-list"].every((where) => el.closest(where) === other.closest(where)) && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1; }).map((other) => `${name(el)} and ${name(other)}`)),
    wide: document.documentElement.scrollWidth - innerWidth,
  };
});
const FITS = { small: [], off: [], cut: [], over: [], wide: 0 };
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

test("a whole day, with things kept still: a door, a room, its lamp, the evening and the next morning", async ({ page }) => {
  test.setTimeout(240_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const size = page.viewportSize();
  const fits = async (where) => {
    for (const [width, height] of SIZES) {
      await page.setViewportSize({ width, height });
      await expect.poll(() => misfits(page), { message: `${where} at ${width} by ${height}`, ...SLOW }).toEqual(FITS);
    }
    await page.setViewportSize(size);
  };
  await goIn(page);
  await expect(page.locator(".on-time")).toHaveText("8:00", SLOW);
  await expect(page.locator(".on-purse")).toHaveText("24 rooms of light · 1 key · 2 fuses");
  await fits("the hall");

  await touch(page, "door-L");
  await at(page, "door");
  const go = page.locator(".on-go");
  await expect(page.getByRole("radio", { name: "Position 1" })).toBeChecked(SLOW);
  await expect(page.locator(".on-what")).toContainText("A bedroom");
  await expect(page.locator(".on-what")).toContainText("No way on");
  await fits("the door");

  // What's behind the glass changes with the dial, and some rooms take a fuse.
  const glass = { x: size.width * 0.3, y: size.height * 0.2, width: size.width * 0.4, height: size.height * 0.2 };
  const first = await colour(page, glass);
  await page.getByRole("radio", { name: "Position 2" }).click();
  await expect(page.locator(".on-what")).toContainText("A kitchen", SLOW);
  await expect(go).toHaveText("Go in, for 1 fuse");
  const second = await colour(page, glass);
  expect(apart(first, second), `${first} and ${second}`).toBeGreaterThan(15);

  // Going in costs some of the day, and what's in there is yours once.
  await go.click();
  await ready(page);
  await expect(page.locator(".on-purse")).toHaveText("23 rooms of light · 1 key · 1 fuse");
  await expect(page.locator(".on-time")).toHaveText("8:28", SLOW);
  await expect(page.locator(".on-view")).toHaveAttribute("aria-label", /A kitchen/);
  await fits("the room");
  await touch(page, "thing");
  await expect(says(page)).toContainText("8 more rooms of light", SLOW);
  await ready(page);
  await touch(page, "lamp");
  await expect(says(page)).toContainText("It’ll show from the square.", SLOW);
  await ready(page);

  // It's all in the notebook, and it's all there again after a reload.
  await press(page, "Notebook");
  await expect(page.getByRole("button", { name: "A kitchen, ground floor, window 2, lit, where you are" })).toBeVisible();
  await fits("the map");
  await page.getByRole("tab", { name: "Papers" }).click();
  await expect(page.getByText("Job sheet")).toBeVisible();
  await page.reload();
  await ready(page);
  await expect(page.locator(".on-purse")).toHaveText("31 rooms of light · 1 key · 1 fuse");
  await press(page, "Notebook");
  await page.getByRole("button", { name: /^The front hall/ }).click();
  await press(page, "Walk there");
  await ready(page);
  await expect(page.locator(".on-view")).toHaveAttribute("aria-label", /The front hall/, SLOW);
  await expect(page.locator(".on-purse")).toHaveText("30 rooms of light · 1 key · 1 fuse");

  // Evening comes when it's asked to, and the house is seen from outside.
  await press(page, "Notebook");
  await press(page, "Let evening come");
  await at(page, "end");
  await expect(page.getByRole("heading", { name: "Evening 1" })).toBeFocused();
  await expect(page.locator(".on-time")).toHaveText("8:36");
  await expect(page.getByRole("img", { name: "What you lit: floor 0, window 2; floor 0, window 3" })).toBeVisible();
  const sky = await colour(page, { x: 10, y: 60, width: 60, height: 30 });
  expect(Math.max(...sky), `a night sky: ${sky}`).toBeLessThan(110);
  await fits("the end");
  // Left there, it's where you come back to. Then there's another day.
  await page.reload();
  await at(page, "end");
  await press(page, "Sleep");
  await ready(page);
  await expect(page.locator(".on-time")).toHaveText("8:00", SLOW);
  expect(await saved(page)).toMatchObject({ number: 2, nights: 1, time: "day" });
  expect(Object.keys((await saved(page)).day.rooms)).toEqual(["2"]);
});

// SPOILERS from here to the next of these lines. A day of the climb, with somebody standing in
// `at`, and rooms put where they're wanted.
function climbing({ asked, at, rooms, ...more }) {
  const life = { ...story.fresh(7), asked, number: 20, nights: 19, time: "day", things: ["pencil", "servicekey", "dial", "jemmy", "photograph", "lodestone", "watch", "cagekey", "roofkey"].slice(0, asked), clocks: ["kitchen", "study", "bedroom", "library", "plants", "stairs", "bathroom", "linen", "store"], papers: ["slip-clocks", "slip-hands", "slip-house"], shown: story.ASKS.map(({ id }) => id).concat("after"), ...more };
  life.day = newDay(life.seed, life.number, story.extras(life));
  for (const [cell, id, doors, right = false, lit = false] of rooms) life.day.rooms[cell] = { id, doors, lit, took: false, right };
  Object.assign(life.day, { at, came: [2, at] });
  return life;
}
const fitsAll = async (page, where) => {
  const size = page.viewportSize();
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => misfits(page), { message: `${where} at ${width} by ${height}`, ...SLOW }).toEqual(FITS);
  }
  await page.setViewportSize(size);
};

test("the climb: a room's called to a door, comes home, and is there on the map", async ({ page }) => {
  test.setTimeout(240_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const home = homeOf("kitchen");
  const life = climbing({ asked: 8, at: home - 1, right: { gallery: "LRU", study: "LR" }, rooms: [[home - 1, "landing", "LR"], [homeOf("lookout"), "lookout", "LU"]] });
  life.papers.push("print");
  life.day.offers[`${home - 1}R`] = { to: home, locked: false, rooms: [{ id: "linen", doors: "L" }, { id: "corridor", doors: "LR" }, { id: "music", doors: "LR" }] };
  await switchOn(page, life);
  await page.goto("/#/opposite/house");
  await ready(page);
  // Tapped the moment it's there, while the blind's still going up.
  await page.evaluate(() => {
    const found = new MutationObserver(() => { const b = [...document.querySelectorAll(".on-panel button")].find((el) => el.textContent === "Lodestone"); if (b) { found.disconnect(); b.click(); } });
    found.observe(document.querySelector("#opposite"), { childList: true, subtree: true });
  });
  await touch(page, "door-R");
  await expect(page.getByText("Which room?")).toBeFocused({ timeout: 20_000 });
  // With a phone on its side there's some of the dial under the list, and it leaves that alone.
  const upright = page.viewportSize();
  await page.setViewportSize({ width: 852, height: 393 });
  await expect.poll(() => page.locator(".on-view").evaluate((el) => el.width > el.height), SLOW).toBe(true);
  for (const y of [300, 325, 345]) await page.mouse.click(426, y);
  expect(problems.get(page)).toEqual([]);
  await expect(page.getByText("Which room?")).toBeVisible();
  await page.setViewportSize(upright);
  await fitsAll(page, "the rooms to call");
  await press(page, "Kitchen");
  await expect(page.locator(".on-what")).toContainText("A kitchen", SLOW);
  await expect(page.getByRole("button", { name: "Lodestone" })).toHaveCount(0);
  await page.locator(".on-go").click(SLOW);
  await expect(says(page)).toContainText(/strikes/, SLOW);
  await ready(page);
  expect((await saved(page)).day.rooms[home]).toMatchObject({ id: "kitchen", right: true, doors: "LR" });
  await touch(page, "clock");
  await expect(says(page)).toContainText(/right/, SLOW);
  await ready(page);
  await touch(page, "lamp");
  await ready(page);
  await press(page, "Notebook");
  await expect(page.getByRole("button", { name: /^A kitchen, .*where it belongs, where you are/ })).toBeVisible();
  await expect(page.getByRole("img", { name: /where a bedroom belongs$/ })).toBeVisible();
  await expect(page.getByText(/3 so far/)).toBeVisible();
  await page.getByRole("button", { name: /^The front hall/ }).click();
  await expect(page.getByRole("button", { name: "Walk there" })).toBeVisible();
  await fitsAll(page, "the map");
  // A picture of your own front is from outside, so it's the other way round from the map.
  await page.getByRole("tab", { name: "Papers" }).click();
  await page.locator("summary", { hasText: "In the tray" }).click();
  await expect(page.getByRole("img", { name: `The front, as it would be this evening: floor 0, window 3; floor 1, window ${5 - (home % 5)}` })).toBeVisible();
});

test("the climb's end, and the morning after it", async ({ page }) => {
  test.setTimeout(240_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const top = homeOf("top");
  await switchOn(page, climbing({ asked: 9, at: top, rooms: [[top, "top", "LR", true], [cellAt(1, 8), "lookout", "LRU", true]], marks: ["top"] }));
  await page.goto("/#/opposite/house");
  await ready(page);
  // Through a telescope, next door.
  await press(page, "Notebook");
  await page.getByRole("button", { name: /^An observatory/ }).click();
  await press(page, "Walk there");
  await ready(page);
  await touch(page, "thing");
  await expect(says(page)).toContainText(/over there, on the/, SLOW);
  await expect(page.getByRole("button", { name: "Step back" })).toBeVisible(SLOW);
  await fitsAll(page, "the lens");
  await press(page, "Step back");
  await ready(page);
  await press(page, "Notebook");
  await page.getByRole("button", { name: /^The clock room/ }).click();
  await press(page, "Walk there");
  await ready(page);
  await touch(page, "wind");
  await at(page, "out");
  // It's done from the moment it's begun, so leaving in the middle of it loses nothing.
  expect(await saved(page)).toMatchObject({ home: 1, time: "night" });
  await at(page, "end");
  await expect(page.getByRole("heading", { name: "Evening 20" })).toBeFocused();
  await press(page, "Sleep");
  await ready(page);
  await expect(says(page)).toHaveText("The telephone’s ringing.");
  await touch(page, "thing");
  await press(page, "Hang up");
  await expect(page.locator(".on-paper h2")).toBeFocused(SLOW);
  await fitsAll(page, "the card");
  await press(page, "Go on");
  await ready(page);
  await expect(says(page)).not.toContainText("ringing");
  expect(await saved(page)).toMatchObject({ home: 2, number: 21, time: "day" });
});

test("the last of it: the lever, the switch, and the morning after", async ({ page }) => {
  test.setTimeout(240_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const life = climbing({ asked: 12, at: 2, home: 2, right: { kitchen: "LR", study: "LR" }, rooms: [], marks: [], thrown: [{ number: 19, clock: 0 }] });
  life.things.push("lever", "meter", "envelope");
  life.papers.push("crate", "phone-out");
  life.last = { lit: [2, 8], shown: [2], answered: true };
  await switchOn(page, life);
  await page.goto("/#/opposite/house");
  await ready(page);
  await touch(page, "service");
  await expect(says(page)).toHaveText("The cellar.", SLOW);
  await ready(page);
  await touch(page, "lever");
  await expect(says(page)).toContainText("2 lamps come on", SLOW);
  await ready(page);
  await touch(page, "cage");
  await expect(page.locator(".on-what strong")).toBeFocused(SLOW);
  await fitsAll(page, "the choice");
  await press(page, "Not yet");
  await ready(page);
  expect(await saved(page)).toMatchObject({ home: 2 });
  await touch(page, "cage");
  await press(page, "Turn it off");
  // It's off from the moment it's chosen. Anybody who leaves now comes back to the night, and
  // the morning's still to come.
  await expect.poll(async () => (await saved(page)).home, SLOW).toBe(3);
  await page.reload();
  await at(page, "end");
  await expect(page.getByRole("heading", { name: "Evening 20" })).toBeFocused();
  await press(page, "Sleep");
  await at(page, "after");
  await expect(page.getByRole("heading", { name: "In the envelope" })).toBeFocused(SLOW);
  await fitsAll(page, "the letter");
  await press(page, "Fold it up again");
  await expect(page.getByRole("heading", { name: "The end" })).toBeFocused(SLOW);
  await fitsAll(page, "the last card");
  await press(page, "Go back in");
  await ready(page);
  expect(await saved(page)).toMatchObject({ home: 4, number: 21, time: "day" });
});

test("what's under it: the pulls, the board, the door and the morning after", async ({ page }) => {
  test.setTimeout(240_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const life = climbing({ asked: 12, at: 0, home: 1, rooms: [[0, "nursery", "R", true], [1, "study", "LR", true], [3, "music", "LR", true]], marks: [] });
  const before = ["hall", "bedroom", "store", "gallery", "landing", "ladder", "laundry"];
  Object.assign(life.day, { rung: 7, swung: before });
  await switchOn(page, life);
  await page.goto("/#/opposite/house");
  await ready(page);
  const goTo = async (name) => { await press(page, "Notebook"); await page.getByRole("button", { name }).click(); await press(page, "Walk there"); await ready(page); };
  const cellar = async () => { await touch(page, "service"); await expect(says(page)).toHaveText("The cellar.", SLOW); await ready(page); };
  await touch(page, "sampler");
  await expect(page.getByRole("img", { name: /the sun, a cat and a mouse/ })).toBeVisible(SLOW);
  await fitsAll(page, "the needlework");
  await press(page, "Put it away");
  await ready(page);
  // The door's shut, and the board says what's been rung so far.
  await goTo(/^The front hall/);
  await cellar();
  await touch(page, "plank");
  await expect(says(page)).toContainText("no handle", SLOW);
  await ready(page);
  await touch(page, "bells");
  await expect(page.locator(".on-paper")).toContainText("Some are still swinging: the sun, a cat,", SLOW);
  await expect(page.locator(".on-bells canvas")).toHaveCount(31);
  await fitsAll(page, "the board");
  await press(page, "Step back");
  await ready(page);
  await touch(page, "up");
  await expect(says(page)).toHaveText("The front hall.", SLOW);
  await ready(page);
  // The last two, and it's kept as they're rung.
  await goTo(/^A study/);
  await touch(page, "pull");
  await expect(says(page)).toContainText("a bell rings eight times", SLOW);
  expect((await saved(page)).day.rung).toBe(8);
  await ready(page);
  await goTo(/^A music room/);
  await touch(page, "pull");
  await expect(says(page)).toContainText("a bell rings nine times", SLOW);
  expect((await saved(page)).under).toBe(1);
  await ready(page);
  await goTo(/^The front hall/);
  await cellar();
  await touch(page, "plank");
  await expect(says(page)).toHaveText("It’s warm in here.", SLOW);
  await ready(page);
  expect((await saved(page)).under).toBe(2);
  await touch(page, "orme");
  await expect(page.getByRole("heading", { name: "The household book" })).toBeVisible(SLOW);
  await fitsAll(page, "the book");
  await press(page, "Put it away");
  await ready(page);
  // And back up, the way down.
  await touch(page, "out");
  await expect(says(page)).toHaveText("The cellar.", SLOW);
  await ready(page);
  await touch(page, "up");
  await expect(says(page)).toHaveText("The front hall.", SLOW);
  await ready(page);
  await press(page, "Notebook");
  await page.getByRole("tab", { name: "Papers" }).click();
  await page.getByText("Bell-pulls", { exact: true }).click();
  await fitsAll(page, "what's been copied down");
  await page.getByRole("tab", { name: "Today" }).click();
  await press(page, "Let evening come");
  await at(page, "end");
  await press(page, "Sleep");
  await ready(page);
  const { day, log } = await saved(page);
  // Every day's record begins in the hall. This one was put down in the nursery after that.
  expect(log).toMatchObject([{ number: 20, went: [2, 1, 2, 1, 2, 3, 2] }]);
  await touch(page, "plate");
  await expect(says(page)).toContainText("4 more rooms of light", SLOW);
  expect((await saved(page)).day.light).toBe(day.light + 4);
  await expect(spot(page, "plate")).toHaveCount(0);
});

// A house at night, with everything in it that's ever there, and somebody in one of its rooms.
const nightly = ({ at = 2, beat = 0, lit = [], late = 1, kept = [], out = false, ...more }) => {
  const life = climbing({ asked: story.LAST, at: 2, rooms: [], home: 2, under: 3, right: {}, things: ["pencil", "servicekey", "lamp"], papers: ["orme"], plates: [], nights: 20, late, last: { lit: [2], shown: [], answered: false }, ...more });
  const rooms = Object.fromEntries(Array.from({ length: 45 }, (_, cell) => [cell, { id: cell === 2 ? "hall" : belongsIn(cell) || "corridor", doors: "LRU", lit: cell === 2 || lit.includes(cell), right: cell === 2 || Boolean(belongsIn(cell)) }]));
  life.left = rooms;
  return { life, late: { ...life, time: "late", night: { at, beat, down: false, out, kept, rooms } } };
};
const upAtNight = async (page, step = "late") => { await at(page, step); await expect(page.locator(".on-spot").first()).toBeAttached(SLOW); };

const inBoxroom = () => { const life = climbing({ asked: story.LAST, at: homeOf("boxroom"), home: 2, rooms: [[homeOf("boxroom"), "boxroom", "LR"]], things: ["pencil"], papers: [] }); Object.assign(life.day, { light: 28, keys: 1, fuses: 2 }); return life; };
test("what there is for the day doesn't run into the notebook's button", async ({ page }) => {
  await switchOn(page, inBoxroom());
  await page.goto("/#/opposite/house");
  await ready(page);
  await expect(page.locator(".on-purse")).toHaveText("28 rooms of light · 1 key · 2 fuses");
  const [purse, book] = await Promise.all([page.locator(".on-purse"), page.getByRole("button", { name: "Notebook" })].map((v) => v.boundingBox()));
  expect(purse.x + purse.width).toBeLessThanOrEqual(book.x);
});

test("what's been lifted isn't still on the floor", async ({ page }) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await switchOn(page, inBoxroom());
  await page.goto("/#/opposite/house");
  await ready(page);
  await expect(spot(page, "thing")).toHaveCount(1);
  await touch(page, "heavy");
  await expect(says(page)).toContainText("You’ve got it", SLOW);
  await ready(page);
  await expect(spot(page, "heavy")).toHaveCount(0);
  await expect(spot(page, "thing")).toHaveCount(0);
});

test("an evening with two lit here and one there isn't one window each", async ({ page }) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const evening = (lit) => climbing({ asked: story.LAST, at: 2, home: 2, rooms: [], things: ["pencil"], papers: [], nights: 16, time: "night", last: { lit, shown: [2], answered: false } });
  const line = page.locator(".on-two").locator("xpath=preceding-sibling::p");
  await switchOn(page, evening([2, 16]));
  await page.goto("/#/opposite/house");
  await at(page, "end");
  await expect(line).toHaveText("You’ve seen that before.");
  await page.evaluate(([key, life]) => localStorage.setItem(key, JSON.stringify(life)), [SAVE, evening([2])]);
  await page.reload();
  await at(page, "end");
  await expect(line).toHaveText("One window each.");
});

test("a night: staying up, what's heard and what's seen, and somewhere to be in time for", async ({ page }) => {
  test.setTimeout(240_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const { life } = nightly({});
  life.time = "night";
  await switchOn(page, life);
  await page.goto("/#/opposite/house");
  await at(page, "end");
  await expect(page.getByRole("button", { name: "Stay up" })).toBeVisible(SLOW);
  await fitsAll(page, "the evening's card");
  await press(page, "Stay up");
  await upAtNight(page);
  await expect(page.locator(".on-time")).toHaveText("9:00");
  await expect(says(page)).toContainText("as you left them");
  await fitsAll(page, "the hall at night");
  // Along to the left, twice, and up.
  for (const [to, time] of [[1, "9:10"], [0, "9:20"]]) {
    await touch(page, "door-L");
    await expect(page.locator(".on-time")).toHaveText(time, SLOW);
    await upAtNight(page);
    expect((await saved(page)).night.at).toBe(to);
  }
  await touch(page, "stairs");
  await expect(page.locator(".on-time")).toHaveText("9:30", SLOW);
  await expect(says(page)).toContainText("A larder.", SLOW);
  await upAtNight(page);
  await touch(page, "window");
  await expect(says(page)).toContainText("There’s a lamp going about", SLOW);
  await at(page, "watch");
  await fitsAll(page, "the window at night");
  await press(page, "Wait ten minutes");
  await expect(page.locator(".on-time")).toHaveText("9:40", SLOW);
  await expect(says(page)).toContainText("window 1", SLOW);
  // What comes in doesn't wait for you to have stepped back.
  await press(page, "Wait ten minutes");
  await expect(says(page)).toContainText("a bell rings, once", SLOW);
  await upAtNight(page);
  await fitsAll(page, "company");
  expect((await saved(page)).night.kept).toEqual([0]);
  // A reload's the same night, and no later.
  await page.reload();
  await upAtNight(page);
  await expect(page.locator(".on-time")).toHaveText("9:50");
  await press(page, "Wait ten minutes");
  await expect(page.locator(".on-time")).toHaveText("10:00", SLOW);
  await upAtNight(page);
  // The map's of tonight, and there's no daylight to be spent.
  await press(page, "Notebook");
  await expect(page.getByRole("heading", { name: "Night 20" })).toBeVisible();
  await page.getByRole("button", { name: /^A linen cupboard/ }).click();
  await expect(page.getByText("You’d be there at 10:50.")).toBeVisible();
  await fitsAll(page, "tonight's map");
  await page.getByRole("button", { name: /^The front hall/ }).click();
  await press(page, "Walk there");
  await expect(page.locator(".on-time")).toHaveText("10:30", SLOW);
  await upAtNight(page);
  await touch(page, "service");
  await expect(page.locator(".on-time")).toHaveText("10:40", SLOW);
  await upAtNight(page);
  await press(page, "Sit and listen");
  await expect(says(page)).toContainText("a pear", SLOW);
  await expect(page.locator(".on-time")).toHaveText("11:00");
  await upAtNight(page);
  await fitsAll(page, "the cellar at night");
  await touch(page, "bells");
  await expect(page.locator(".on-paper")).toContainText("One’s still swinging: a pear.", SLOW);
  await press(page, "Step back");
  await upAtNight(page);
  await touch(page, "up");
  await expect(says(page)).toContainText("The front hall.", SLOW);
  await upAtNight(page);
  await press(page, "Notebook");
  await page.getByRole("tab", { name: "Papers" }).click();
  await page.locator("summary", { hasText: "At night" }).click();
  await expect(page.locator(".on-page")).toContainText("9:50 the bell with an umbrella on it; a lamp on floor 1, window 1");
  await expect(page.locator(".on-page")).toContainText("11:00 the bell with a pear on it");
  await press(page, "Close");
  await press(page, "Go to bed");
  await fitsAll(page, "bedtime");
  await press(page, "Stay up");
  await upAtNight(page);
  await press(page, "Go to bed");
  await press(page, "Go to bed now");
  await ready(page);
  expect(await saved(page)).toMatchObject({ number: 21, time: "day", night: null, calls: [0, 1, 7] });
});

test("rooms used on one night are there on the next, and the morning says how far it went", async ({ page }) => {
  test.setTimeout(200_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const { life, late } = nightly({ at: 0, beat: 3, kept: [] });
  // One room that isn't where it belongs, between there and where the first of them is.
  const few = Object.fromEntries([2, 1, 0, 5].map((cell) => [cell, late.night.rooms[cell]]));
  few[1] = { id: "corridor", doors: "LR", lit: false, right: false };
  few[0] = { id: "backstairs", doors: "RU", lit: false, right: false };
  Object.assign(late, { left: few, night: { ...late.night, at: 2, beat: 0, rooms: few } });
  expect(life.card ?? null).toBe(null);
  await switchOn(page, late);
  await page.goto("/#/opposite/house");
  await upAtNight(page);
  await touch(page, "door-L");
  await expect(page.locator(".on-time")).toHaveText("9:10", SLOW);
  await upAtNight(page);
  await touch(page, "door-L");
  await expect(page.locator(".on-time")).toHaveText("9:20", SLOW);
  await upAtNight(page);
  await touch(page, "stairs");
  await expect(page.locator(".on-time")).toHaveText("9:30", SLOW);
  await upAtNight(page);
  for (const time of ["9:40", "9:50"]) { await press(page, "Wait ten minutes"); await expect(page.locator(".on-time")).toHaveText(time, SLOW); await upAtNight(page); }
  await expect(says(page)).toContainText("the keys are off again", SLOW);
  await press(page, "Go to bed");
  await press(page, "Go to bed now");
  await ready(page);
  await touch(page, "plate");
  await expect(says(page)).toContainText("of light", SLOW);
  await ready(page);
  await touch(page, "card");
  await expect(says(page)).toHaveText("“Company as far as the larder. I finished by myself. I’ve left the rooms you came by made up.”", SLOW);
  await ready(page);
  await fitsAll(page, "the card");
  // Nothing's built today or was yesterday, and the way's still there.
  const next = await saved(page);
  await page.evaluate(([key, v]) => localStorage.setItem(key, JSON.stringify(v)), [SAVE, { ...next, time: "night", last: { lit: [2], shown: [2], answered: false }, left: { 2: few[2] } }]);
  await page.reload();
  await at(page, "end");
  await press(page, "Stay up");
  await upAtNight(page);
  await expect(says(page)).toContainText("still made up");
  await fitsAll(page, "what a later night says first");
  await press(page, "Notebook");
  await page.getByRole("button", { name: /^A corridor/ }).click();
  await expect(page.locator(".on-about")).toContainText("It’s been left made up.");
});

test("the front that's sewn gets an answer: that evening, and with the breakfast", async ({ page }) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const lit = Array.from({ length: 45 }, (_, cell) => cell).filter((cell) => [".###.", "#####", "#...#", "#.#.#", "#.#.#", "#...#", "#####", "#...#", ".###."][Math.floor(cell / 5)][cell % 5] === "#");
  await switchOn(page, climbing({ asked: story.LAST, at: 2, home: 2, under: 3, rooms: [], things: ["pencil"], papers: [], nights: 16, time: "night", last: { lit, shown: [2], answered: false } }));
  await page.goto("/#/opposite/house");
  await at(page, "end");
  await expect(page.locator(".on-two").locator("xpath=preceding-sibling::p")).toHaveText("It’s a lamp, and it’s as tall as the house.");
  await press(page, "Sleep");
  await ready(page);
  await touch(page, "plate");
  await expect(says(page)).toContainText("of light", SLOW);
  await ready(page);
  await touch(page, "card");
  await expect(says(page)).toContainText("the lamp I sewed when I was nine", SLOW);
  await ready(page);
  await fitsAll(page, "the card about the lamp");
});

test("the last of them, and what it opens", async ({ page }) => {
  test.setTimeout(240_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const { late } = nightly({ at: homeOf("boxroom"), beat: 40, kept: [0, 1, 2, 3, 4, 5], lit: [7, 30] });
  await switchOn(page, late);
  await page.goto("/#/opposite/house");
  await upAtNight(page);
  await press(page, "Wait ten minutes");
  await expect(says(page)).toContainText("seven times", SLOW);
  await expect(says(page)).toContainText("draws a bolt", SLOW);
  await upAtNight(page);
  expect((await saved(page)).late).toBe(2);
  await touch(page, "stairs");
  await press(page, "Up");
  await expect(says(page)).toContainText("A ladder room.", SLOW);
  await upAtNight(page);
  await touch(page, "hatch");
  await upAtNight(page, "roof");
  await expect(says(page)).toContainText("nobody on it", SLOW);
  await fitsAll(page, "the roof");
  await touch(page, "edge");
  await expect(says(page)).toContainText("the ones you had on yesterday", SLOW);
  await upAtNight(page, "roof");
  await touch(page, "chairs");
  await expect(page.getByRole("heading", { name: "On the roof" })).toBeVisible(SLOW);
  await expect(page.getByRole("img", { name: /floor 1, window 3; floor 3, window 2; floor 5, window 1; floor 8, window 5$/ })).toBeVisible();
  await fitsAll(page, "what's cut there");
  await press(page, "Put it away");
  await upAtNight(page, "roof");
  await touch(page, "down");
  await expect(says(page)).toContainText("A ladder room.", SLOW);
  await upAtNight(page);
  // And by day it's bolted again.
  await press(page, "Go to bed");
  await press(page, "Go to bed now");
  await ready(page);
  expect((await saved(page)).late).toBe(3);
});

test("the roof, when there's somebody else on theirs", async ({ page }) => {
  test.setTimeout(240_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const { late } = nightly({ at: homeOf("ladder"), beat: 12, late: 3, lit: [7, 16, 25, 44], out: true });
  await switchOn(page, late);
  await page.goto("/#/opposite/house");
  await upAtNight(page);
  await touch(page, "window");
  await expect(says(page)).toContainText("on the roof across the square", SLOW);
  await press(page, "Step back");
  await upAtNight(page);
  await touch(page, "hatch");
  await expect(page.getByRole("heading", { name: "On the middle chair" })).toBeVisible(SLOW);
  await fitsAll(page, "the letter");
  await press(page, "Put it away");
  await ready(page);
  expect(await saved(page)).toMatchObject({ number: 21, late: 4, time: "day", night: null });
  expect((await saved(page)).things).toContain("passkey");
});

test("a picture in one of the rooms can be looked into, and a lamp can be borrowed", async ({ page }) => {
  test.setTimeout(200_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const life = climbing({ asked: story.LAST, at: 1, home: 2, under: 3, things: ["pencil", "servicekey"], papers: [], rooms: [[1, "study", "R"]] });
  await switchOn(page, life);
  await page.goto("/#/opposite/house");
  await ready(page);
  await touch(page, "painting");
  await expect(page.getByRole("img", { name: /floor 8, window 5; floor 5, window 1; floor 3, window 2; floor 1, window 3/ })).toBeVisible(SLOW);
  await fitsAll(page, "the picture");
  await press(page, "Step back");
  await ready(page);
  await touch(page, "door-R");
  await expect(says(page)).toHaveText("The front hall.", SLOW);
  await ready(page);
  await touch(page, "service");
  await expect(says(page)).toHaveText("The cellar.", SLOW);
  await ready(page);
  await touch(page, "plank");
  await expect(says(page)).toHaveText("The housekeeper’s room.", SLOW);
  await ready(page);
  await touch(page, "hooks");
  await expect(says(page)).toContainText("You take the last one down", SLOW);
  await ready(page);
  expect(await saved(page)).toMatchObject({ late: 1 });
  await touch(page, "hooks");
  await expect(says(page)).toContainText("nothing on any of them", SLOW);
  await ready(page);
  await touch(page, "orme");
  await expect(page.locator(".on-paper")).toContainText("the loan of it", SLOW);
  await fitsAll(page, "her book");
});
// What takes days. `deep` is how far it's gone, and the evenings are in the record.
const WISHED = [10, 13, 20, 24]; // floor 2, windows 1 and 4; floor 4, windows 1 and 5
const evening = (number, lit, last) => ({ number, clock: 0.4, lit: [2, ...lit], went: [7], house: { 2: "hall", 7: last } });
const threads = ({ deep, before = 0, log = [], rooms = [], ...more }) => climbing({
  rooms,
  asked: story.LAST, home: 2, under: 3, late: 4, number: 20, things: ["pencil", "servicekey", "lamp"], papers: ["orme"], deep,
  log: [...Array.from({ length: 11 }, (_, i) => evening(i + 3, i === 6 ? WISHED : [5 + i], i === 6 ? "library" : "study")), ...Array.from({ length: before }, (_, i) => evening(20 - before + i, WISHED, "study")), ...log],
  wish: deep > 1 ? { number: 9, lit: WISHED, last: "library", upto: 12 } : null, last: { lit: [2, ...(before ? WISHED : [5])], shown: [2], answered: false }, ...more,
});
test("something's carried down, and put where there's room for it", async ({ page }) => {
  test.setTimeout(200_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await switchOn(page, threads({ deep: 0, at: 1, rooms: [[1, "plants", "R"]] }));
  await page.goto("/#/opposite/house");
  await ready(page);
  await touch(page, "mark");
  await expect(says(page)).toContainText("it wants sixty years", SLOW);
  await ready(page);
  await touch(page, "heavy");
  await expect(says(page)).toContainText("BEST AT SIXTY", SLOW);
  expect((await saved(page)).day.carry).toBe("pear");
  await touch(page, "door-R");
  await expect(says(page)).toHaveText("The front hall.", SLOW);
  await ready(page);
  await touch(page, "service");
  await expect(says(page)).toHaveText("The cellar.", SLOW);
  await ready(page);
  await touch(page, "shaft"); // it isn't anything to do with that
  await expect(says(page)).toContainText("it’s the bottom already", SLOW);
  await ready(page);
  await touch(page, "plank");
  await expect(says(page)).toHaveText("The housekeeper’s room.", SLOW);
  await ready(page);
  await expect(spot(page, "table")).toContainText("there’s room on it");
  await touch(page, "table");
  await expect(says(page)).toContainText("You put it down", SLOW);
  await ready(page);
  expect(await saved(page)).toMatchObject({ deep: 1, day: { carry: "" } });
  await touch(page, "table");
  await expect(says(page)).toContainText("where you left it", SLOW);
  await ready(page);
  await touch(page, "orme");
  await expect(page.locator(".on-paper")).toContainText("left on my table", SLOW);
});
test("what's outside the front door by then, and what's cut in it", async ({ page }) => {
  test.setTimeout(200_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await switchOn(page, threads({ deep: 2, at: 2 }));
  await page.goto("/#/opposite/house");
  await ready(page);
  await expect(spot(page, "step")).toContainText("leaves have blown in");
  await touch(page, "step");
  await at(page, "tree");
  await expect(says(page)).toContainText("It’s a pear tree", SLOW);
  await fitsAll(page, "by the tree");
  await expect(spot(page, "up")).toContainText("A tin");
  await touch(page, "up");
  await expect(says(page)).toContainText("on the third floor, where your map would have window 5", SLOW);
  await at(page, "tree");
  await touch(page, "bark");
  await expect(page.getByRole("heading", { name: "Cut in the bark" })).toBeVisible(SLOW);
  await expect(page.getByRole("img", { name: /bottom 4 floors.*: floor 0, window 3; floor 2, window 1; floor 2, window 4\.$/ })).toBeVisible();
  await fitsAll(page, "the bark");
  await press(page, "Put it away");
  await at(page, "tree");
  await press(page, "Go back in");
  await ready(page);
  await expect(spot(page, "step")).not.toContainText("leaves");
  expect((await saved(page)).papers).toContain("bark");
});
test("the tin, the album in it, and a pear a day", async ({ page }) => {
  test.setTimeout(240_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  // The next window along to begin with.
  await switchOn(page, threads({ deep: 2, at: 18, rooms: [[18, "study", "R"], [19, "corridor", "L"]] }));
  await page.goto("/#/opposite/house");
  await ready(page);
  await touch(page, "window");
  await expect(says(page)).toContainText("outside the next window along", SLOW);
  await expect(spot(page, "tin")).toHaveCount(0);
  await press(page, "Step back");
  await ready(page);
  await touch(page, "door-R");
  await expect(says(page)).toHaveText("A corridor.", SLOW);
  await ready(page);
  await touch(page, "window");
  await at(page, "window");
  await expect(says(page)).toContainText("right outside", SLOW);
  await fitsAll(page, "the tin at the window");
  await touch(page, "tin");
  await expect(page.getByRole("heading", { name: "An album, in a tin" })).toBeVisible(SLOW);
  const card = page.locator(".on-paper");
  await expect(card).toContainText("It had four on, besides the hall.");
  await expect(card.locator("figure")).toHaveCount(9);
  await expect(card.locator("figure").last()).toContainText("Day 13");
  await expect(card.getByRole("button", { name: "Later" })).toBeDisabled();
  await card.getByRole("button", { name: "Earlier" }).click();
  await expect(card.locator("figure")).toHaveCount(2);
  await expect(card.getByRole("button", { name: "Earlier" })).toBeDisabled();
  await card.getByRole("button", { name: "Later" }).click();
  await expect(card.locator("figure").filter({ hasText: "Day 9" })).toContainText("A library");
  await fitsAll(page, "the album");
  await press(page, "Put it away");
  await at(page, "window");
  await expect(page.getByRole("button", { name: "Step back" })).toBeVisible();
  const { light } = (await saved(page)).day;
  await touch(page, "pear");
  await expect(says(page)).toContainText("2 more rooms of light", SLOW);
  expect(await saved(page)).toMatchObject({ deep: 3, day: { light: light + 2 } });
  await at(page, "window");
  await touch(page, "pear");
  await expect(says(page)).toContainText("You’ve had today’s", SLOW);
  // It's all in the notebook.
  await at(page, "window");
  await page.getByRole("button", { name: "Notebook" }).click();
  await page.getByRole("tab", { name: "Papers" }).click();
  await page.locator("summary", { hasText: "An album, in a tin" }).click();
  await page.getByRole("button", { name: "Earlier" }).click();
  await expect(page.locator(".on-album figure")).toHaveCount(2);
  await fitsAll(page, "the album in the notebook");
});
test("the evening after the evening before, and what's over the roof on the third", async ({ page }) => {
  test.setTimeout(300_000);
  const at4 = [[10, "study", "R"], [13, "kitchen", "L"], [20, "landing", "R"], [24, "music", "L"]].map((r) => [...r, false, true]);
  await switchOn(page, threads({ deep: 3, before: 2, at: 2, rooms: at4 }));
  await page.goto("/#/opposite/house");
  await ready(page);
  await page.getByRole("button", { name: "Notebook" }).click();
  await page.getByRole("button", { name: "Let evening come" }).first().click();
  await expect(says(page)).toContainText("Over her roof, there’s another one.", { timeout: 150_000 });
  await at(page, "end");
  const card = page.locator(".on-end");
  await expect(card).toContainText("It’s on in all three.");
  await expect(card.getByRole("img")).toHaveCount(3);
  await expect(card.getByRole("img", { name: /What the one behind it lit.*floor 2, window 2; floor 2, window 5; floor 4, window 1; floor 4, window 5/ })).toBeVisible();
  await fitsAll(page, "the card with three of them on it");
  expect(await saved(page)).toMatchObject({ deep: 4, time: "night" });
  // It's all still there if the app's been closed.
  await page.reload();
  await at(page, "end");
  await expect(page.locator(".on-end").getByRole("img")).toHaveCount(3);
  await press(page, "Sleep");
  await ready(page);
  await touch(page, "plate");
  await expect(says(page)).toContainText("more rooms of light", SLOW);
  await ready(page);
  await touch(page, "card");
  await expect(page.getByRole("heading", { name: "Under the plate" })).toBeVisible(SLOW);
  await fitsAll(page, "what's under the plate");
  await press(page, "Put it away");
  await ready(page);
  await expect(spot(page, "card")).toHaveCount(0);
  expect((await saved(page)).papers).toContain("all-three");
});
test("each house in that picture has its lights on the side that the card says", async ({ page }) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 800, height: 1100 });
  // All down the one side, for three evenings: window 1 on your map, and the other end from here.
  const side = [0, 5, 10, 15, 20, 25, 30, 35, 40];
  const lit = [2, ...side];
  const late = threads({ deep: 4, log: [18, 19, 20].map((n) => evening(n, side, "study")), last: { lit, shown: [2, ...side.map((cell) => cell + 4)], answered: false }, at: 2 });
  await switchOn(page, { ...late, time: "night" });
  await page.goto("/#/opposite/house");
  await at(page, "end");
  await expect(page.locator(".on-end").getByRole("img", { name: /What the one behind it lit: floor 0, window 3; floor 0, window 5;/ })).toBeVisible();
  // The one behind stands over the other, in the middle. Its right is the brighter half.
  await expect.poll(async () => { const [left, right] = [await colour(page, { x: 326, y: 246, width: 28, height: 190 }), await colour(page, { x: 448, y: 246, width: 28, height: 190 })]; return right[0] - left[0]; }, SLOW).toBeGreaterThan(25);
});
// No more SPOILERS.

test("what's written over the picture keeps clear of the rest of it", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 393, height: 852 });
  const life = climbing({ asked: 4, at: 2, rooms: [], ring: "clocks", step: ["slip-hands"], marks: [] });
  Object.assign(life.day, { light: 31, keys: 3, fuses: 4 });
  await switchOn(page, life);
  await page.goto("/#/opposite/house");
  await ready(page);
  // Nothing that's written covers anything else that is, whichever way you're looking.
  const covered = () => page.evaluate(() => {
    const words = (e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); };
    const shown = [...document.querySelectorAll(".on-spot:not(.is-out) span")].map((e) => [e.textContent, e.getBoundingClientRect()]);
    const top = [...document.querySelectorAll(".on-purse, .on-top .on-plain")].filter((e) => e.textContent).map((e) => [e.textContent, words(e)]);
    return [shown, top].flatMap((list) => list.flatMap(([name, a], i) => list.slice(i + 1).filter(([, b]) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > -1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0).map(([other]) => `${name} and ${other}`)));
  });
  await expect.poll(covered, { message: "at first", ...SLOW }).toEqual([]);
  await page.setViewportSize({ width: 320, height: 568 });
  for (let i = 0; i < 6; i++) {
    await expect.poll(covered, { message: `after ${i} turns, on a small phone`, ...SLOW }).toEqual([]);
    await page.locator(".on-view").focus();
    for (let n = 0; n < 4; n++) await page.keyboard.press("ArrowLeft");
    await page.waitForTimeout(400);
  }
});

test("looking, walking and turning the dial by hand, and leaving in the middle of it", async ({ page }) => {
  test.setTimeout(200_000);
  await goIn(page);
  const { width, height } = page.viewportSize();
  const view = page.locator(".on-view");
  const yaw = async () => Number(await view.getAttribute("data-yaw"));
  const drag = async (by) => { await page.mouse.move(width / 2, height * 0.78); await page.mouse.down(); await page.mouse.move(width / 2 + by, height * 0.78, { steps: 4 }); await page.waitForTimeout(150); await page.mouse.up(); };
  const before = await yaw();
  // What's under your finger goes with it, and the arrow keys do the same.
  await drag(80);
  await expect.poll(yaw, SLOW).toBeGreaterThan(before + 0.08);
  const mid = await yaw();
  await view.focus();
  await page.keyboard.press("ArrowLeft");
  await expect.poll(yaw, SLOW).toBeGreaterThan(mid + 0.1);
  // What's out of sight can still be got to without a finger, and is shown while it is.
  const away = page.locator(".on-spot.is-out").first();
  const name = await away.getAttribute("data-spot");
  await away.focus();
  await expect(spot(page, name)).not.toHaveClass(/is-out/, SLOW);
  await page.keyboard.press("Enter");
  await expect(page.locator(`[data-spot="${name}"]:not([data-away])`)).toBeVisible(SLOW);

  // A dial that's turned before the blind is up turns when it is.
  await touch(page, "door-L");
  await at(page, "door");
  await page.locator(".on-turn").nth(1).dispatchEvent("click");
  await page.locator(".on-turn").nth(2).dispatchEvent("click");
  await expect(page.locator(".on-what")).toContainText("A linen cupboard", SLOW);
  await expect(page.getByRole("radio", { name: "Position 3" })).toBeChecked();

  // However hard the view's flicked at the door, the door stays in it. It's all at once, as a
  // thumb does it: a slow machine would spread it out, and lose the flick.
  const door = await yaw();
  await view.evaluate((v) => {
    const send = (type, x) => v.dispatchEvent(new PointerEvent(type, { pointerId: 1, pointerType: "mouse", bubbles: true, clientX: x, clientY: 250 }));
    send("pointerdown", 20);
    for (const x of [120, 240, 370]) send("pointermove", x);
    send("pointerup", 370);
  });
  await page.waitForTimeout(1500);
  expect(await yaw()).toBeGreaterThan(door + 0.2);
  expect(await yaw()).toBeLessThanOrEqual(door + 0.501);

  // Leaving while you're walking in stops all of it, and the room's still yours.
  await press(page, "Go in");
  await at(page, "room");
  await press(page, "Leave");
  await expect(root(page)).toBeHidden();
  await expect(view).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.classList.contains("on-open"))).toBe(false);
  expect((await saved(page)).day).toMatchObject({ at: 1, light: 23 });
  await page.getByRole("link", { name: "Go in" }).click();
  await ready(page);
  await expect(view).toHaveAttribute("aria-label", /A linen cupboard/);
  await page.goBack();
  await expect(root(page)).toBeHidden();
});

test("a backup carries the days, an older one leaves them alone, and they can be forgotten", async ({ page }) => {
  const r = (id, doors) => ({ id, doors, lit: id === "hall", took: false });
  await switchOn(page, { v: 1, seed: 7, number: 3, nights: 2, time: "day", papers: ["sheet"], day: { seed: 7, number: 3, at: 2, light: 20, keys: 1, fuses: 2, walls: 1, unlocked: 1, clock: 0.2, rooms: { 1: r("study", "R"), 2: r("hall", "LRU") }, offers: {}, came: [2, 1] } });
  await page.goto("/#/settings");
  const download = async () => { const [file] = await Promise.all([page.waitForEvent("download"), page.locator("#export-data").click()]); return readFile(await file.path(), "utf8"); };
  const restore = async (body) => { await page.locator("#import-file").setInputFiles({ name: "b.json", mimeType: "application/json", buffer: Buffer.from(body) }); await expect(page.locator("#toast")).toHaveText("Backup imported."); };
  const text = await download();
  const { version, data } = JSON.parse(text);
  expect(version).toBe(55);
  expect(data.opposite).toMatchObject({ number: 3, day: { light: 20 } });
  expect(text).not.toMatch(/preview/);
  const before = await saved(page);
  await restore(JSON.stringify({ format: "pocket-backup", version: 49, data: { preferences: {} } }));
  expect(await saved(page)).toEqual(before);
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Reset app" }).click();
  await expect(page.locator("#toast")).toHaveText("Pocket was reset.");
  expect(await saved(page)).toBeNull();
  await restore(text);
  expect(await saved(page)).toEqual(data.opposite);

  await page.getByRole("checkbox", { name: "Opposite Number" }).check();
  await page.goto("/#/opposite");
  await expect(page.getByRole("heading", { name: "Day 3" })).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Start from the beginning" }).click();
  await expect(page.getByRole("heading", { name: "Day 3" })).toHaveCount(0);
  expect(await saved(page)).toBeNull();
});

test("the kettle's steam stays in the kitchen", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/manifest.webmanifest");
  await page.goto("/#/settings");
  const same = await page.evaluate(async () => {
    const [{ open, still }, { MAKES }] = await Promise.all([import("./opposite/stage.js"), import("./opposite/maker.js")]);
    const canvas = Object.assign(document.createElement("canvas"), { width: 196, height: 400 });
    const stage = await open(canvas, { make: async (name, ...more) => MAKES[name](...more) });
    const out = {};
    for (const id of ["kitchen", "study"]) {
      await stage.need(id);
      const shot = (steam) => { const s = { ...still(), here: { id, cell: 17, doors: "", lamp: 0 }, steam, time: 3, hour: 10, fade: 1, wind: 0, yaw: 0.35, pitch: -0.2, fov: 1.2 }; s.eye = [0.6, 1.6, 1]; stage.draw(s); return canvas.toDataURL(); };
      shot(0);
      out[id] = shot(0) === shot(1);
    }
    stage.close();
    return out;
  });
  expect(same).toEqual({ kitchen: false, study: true });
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
  await press(page, "Let yourself in");
  await ready(page);
  await page.evaluate(() => window.lastGL.getExtension("WEBGL_lose_context").loseContext());
  await expect(page.getByRole("alert")).toContainText("The day’s kept");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("alert")).toHaveCount(0, SLOW);
  await ready(page);

  // However often it has started again, leaving stops the one that's running.
  await page.evaluate(() => window.lastGL.getExtension("WEBGL_lose_context").loseContext());
  await page.getByRole("button", { name: "Try again" }).click();
  await ready(page);
  const running = () => page.evaluate(() => window.lastGL.isContextLost());
  expect(await running()).toBe(false);
  await page.getByRole("button", { name: "Leave" }).click();
  await expect(root(page)).toBeHidden();
  await expect.poll(running, SLOW).toBe(true); // it gave its memory back
});
