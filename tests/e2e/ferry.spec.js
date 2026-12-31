import { readFile } from "node:fs/promises";
import { test, expect } from "@playwright/test";
import { CAST, CROSSINGS, KINDS, ON, WAIT, ashore, pot, replay, seatIn, seatsOf } from "../../app/ferry/rules.js";
import { sail } from "../../app/ferry/skippers.js";
import { nightOf, toCode } from "../../app/ferry/code.js";
import { WHO, cap } from "../../app/ferry/words.js";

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
  page.on("request", (r) => { if (/\/ferry\/(?!save\.js)/.test(r.url()) && !r.serviceWorker()) files.push(r.url()); });
});
test.afterEach(async ({ page }) => {
  expect(problems.get(page), "page errors, console errors or CSP violations").toEqual([]);
});

const KEY = "pocket-ferry-v1";
const PREVIEW = "pocket-ferry-preview-v1";
const LOOKS = ["lamp", "paper", "tile"];
const DONE = [{ seed: 9, pays: [31, null, 40] }];
// Nights stopped where something has just happened.
const WAVE = { seed: 3, moves: "c.m.h.g.d.b.l.e!|c.i.b.m.j|h.m.c.n.g.I." }; // the third drop
const DIP = { seed: 1, before: "c.G.b.o.", moves: "c.G.b.o.l" };
const GOATS = { seed: 1, before: "c.G.b.o.m.a.", moves: "c.G.b.o.m.a.d" };
const LEANT = { seed: 1, before: "c.G.b.o.m.a.e.d!|h.g.i.d.n.l.c.f.", moves: "c.G.b.o.m.a.e.d!|h.g.i.d.n.l.c.f.a" }; // lost
const DROWNED = { seed: 2, moves: "m.h.d.b." }; // lost to a wave
const FULL = { seed: 1, moves: "c.G.b.o.m.a.e.d!|h.g.i.d.n.l.c.f.j.b.m!|c.m.h.i.a.n.f.l.d.j.k.g" };
const NO_ROOM = { seed: 32, moves: "m.g.c.i.h.n.a.j|k.n.l.c.i.h.b.d.g.m!|h.a.i.d.l.g.n.b." };
const OVER = { seed: 6064, moves: sail(6064, "odds").moves };

// A save, once: a reload keeps what the page wrote. The preview is on unless it's told not to be.
const seed = (page, save = {}) => page.addInitScript(([key, preview, text]) => {
  if (sessionStorage.getItem("seeded")) return;
  sessionStorage.setItem("seeded", "1");
  localStorage.setItem(preview, "on");
  localStorage.setItem(key, text);
}, [KEY, PREVIEW, JSON.stringify({ done: DONE, ...save })]);
const saved = (page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), KEY);
const write = (page, save) => page.evaluate(([key, text]) => localStorage.setItem(key, text), [KEY, JSON.stringify(save)]);
const at = ({ seed: n, moves, before }, stopped = moves) => ({ night: { seed: n, moves: before === undefined ? stopped : before, again: false } });
const game = (page) => page.locator("#ferry");
const go = (page) => game(page).locator(".lf-go");
const wait = (page) => game(page).locator(".lf-wait");
const spot = (page, m) => game(page).locator(`[data-key="s-${seatsOf(seatIn(m))[0]}"]`);
const heading = (page) => game(page).getByRole("heading", { level: 2 }).first();
const boxes = (page) => game(page).locator(".lf-water-in > span");
const said = (page) => game(page).getByRole("status");
const start = async (page, save) => {
  await seed(page, save);
  await page.goto("./#/ferry/night");
  await expect(heading(page)).toBeVisible();
};
// One move, as somebody would tap it.
async function tap(page, m) {
  if (m === WAIT) await wait(page).click();
  else if (m === CAST || m === ON) await go(page).click();
  else { await spot(page, m).click(); await go(page).click(); }
}

test("it's a preview: off until it's switched on in Settings, and fetched when it's opened", async ({ page }) => {
  await page.goto("./#/games");
  await expect(page.locator("#ferry-card")).toBeHidden();
  await page.goto("./#/ferry");
  await expect(page.locator('[data-view="home"]')).toBeVisible();
  await page.goto("./#/settings");
  const box = page.getByRole("checkbox", { name: "Last Ferry" });
  await expect(box).not.toBeChecked();
  await box.check();
  await page.reload();
  await expect(box).toBeChecked();
  await page.locator('[data-tab="play"]').click();
  await expect(page.locator(".game-card__name").filter({ visible: true })).toHaveText(["Stash & Dash", "Lattice", "Fold", "The Palimpsest", "Quiet Hours", "Stopover", "Last Ferry Preview"]);
  expect(fetched.get(page)).toEqual([]);
  await page.locator(".game-card", { hasText: "Last Ferry" }).click();
  await expect(page.getByRole("heading", { name: "Last Ferry", exact: true })).toBeVisible();
  await expect(page.locator('[data-tab="play"]')).toHaveAttribute("aria-current", "page");
  expect(fetched.get(page).length).toBeGreaterThan(5);
  // There's no boat without a night.
  await page.goto("./#/ferry/night");
  await expect(page).toHaveURL(/#\/ferry$/);
  // Switched off, it's gone, and what was earned isn't.
  await write(page, { done: DONE, earned: 90 });
  await page.goto("./#/settings");
  await box.uncheck();
  await page.goto("./#/games");
  await expect(page.locator("#ferry-card")).toBeHidden();
  expect((await saved(page)).earned).toBe(90);
});

test("a whole first night, by tapping: three crossings, the fares put by, and another night", async ({ page }) => {
  test.slow();
  const NIGHT = 6064;
  const all = OVER.moves;
  await seed(page, { ...at({ seed: NIGHT, moves: "" }), done: [] });
  await page.goto("./#/ferry/night");
  // The first night of all begins with how it's played.
  await expect(game(page).getByRole("heading", { name: "The last boat of the night" })).toBeVisible();
  await expect(game(page).locator(".lf-boat")).toBeHidden();
  await go(page).click();
  let g = replay(NIGHT, "");
  for (const m of all) {
    if (g.stage === "seat") {
      const kind = g.queue[g.at];
      await expect(game(page).locator(".lf-next")).toContainText(`${cap(kind)}${WHO[kind]}`);
      await expect(go(page)).toBeDisabled();
    }
    if (g.stage === "choose") await expect(go(page)).toContainText(`Cast off with ${pot(g.boat)}`);
    await tap(page, m);
    g = replay(NIGHT, g.moves + m);
    if (g.stage !== "over") await expect(heading(page)).toHaveText(`Crossing ${g.crossing + 1} of 3`);
  }
  await expect(game(page).locator(".lf-total")).toHaveText(`${ashore(g)} coins tonight`);
  await expect(game(page).locator(".lf-total")).toHaveCSS("font-size", "20px"); // and not as small as what's under it
  await expect(game(page).locator(".lf-boats li")).toHaveCount(CROSSINGS);
  await expect(game(page).locator(".lf-panel")).toContainText(`That makes ${ashore(g)} coins put by`);
  await expect(game(page).locator(".lf-bar.is-you b")).toHaveText(String(ashore(g)));
  await expect(game(page).locator(".lf-code b")).toHaveText(toCode(NIGHT));
  expect(await saved(page)).toEqual({ night: { seed: NIGHT, moves: all, again: false }, daily: null, done: [{ seed: NIGHT, pays: g.landed.map((b) => b.pay) }], earned: ashore(g) });
  await go(page).click();
  await expect(heading(page)).toHaveText("Crossing 1 of 3");
  await expect(game(page).locator(".lf-next")).toBeVisible(); // no lesson the second time
  const next = await saved(page);
  expect(next.night.seed).not.toBe(NIGHT);
  expect([next.night.moves, next.done.length]).toEqual(["", 1]);
  await game(page).getByRole("link", { name: "Leave the boat" }).click();
  await expect(page.locator(".lf-earned")).toHaveText(`${ashore(g)} coins put by`);
  await expect(page.locator(".lf-logbook")).toContainText(`1 night. The best brought ${ashore(g)} coins ashore.`);
});

test("a wave shows what it did, and still does after a reload", async ({ page }) => {
  // Every wait until one brings a wave.
  await start(page, at(WAVE, WAVE.moves.slice(0, -1)));
  await expect(boxes(page).filter({ hasText: "wave" })).toHaveCount(1);
  await wait(page).click();
  await expect(game(page).locator(".lf-splash.is-wave b")).toHaveText("2 drops in");
  await expect(game(page).locator(".lf-news")).toHaveText("A wave: 2 drops in. One more loses all 19 coins.");
  await expect(said(page)).toContainText("A wave: 2 drops in. One more loses all 19 coins.");
  for (const again of [false, true]) {
    if (again) await page.reload();
    await expect(boxes(page)).toHaveText(["wave", "wave", "wave", "sinks"]);
    await expect(boxes(page).last()).toHaveClass("is-end");
    await expect(game(page).locator(".lf-water-in")).toHaveAttribute("aria-label", "3 drops in: wave, wave, wave. The fourth sinks the boat.");
    await expect(game(page).locator(".lf-news")).toBeVisible();
    await expect(game(page).locator(".lf-hull")).toHaveAttribute("data-low", "right");
    expect(await game(page).locator(".lf-hull").evaluate((el) => el.style.getPropertyValue("--wet"))).toBe("3");
  }
});

test("a seat shows what it would do before it's taken, and nothing happens until then", async ({ page }) => {
  await start(page, at(GOATS));
  await expect(boxes(page)).toHaveText(["", "", "", "sinks"]);
  await spot(page, "d").click();
  await expect(boxes(page)).toHaveText(["goats", "goats", "goats", "sinks"]);
  await expect(boxes(page).first()).toHaveClass("is-coming");
  await expect(game(page).locator(".lf-panel")).toContainText("The goats would fight: 3 drops would come in. The next would sink you.");
  expect((await saved(page)).night.moves).toBe(GOATS.before);
  // Tapped again, or somewhere else, it's as if it never was.
  await spot(page, "d").click();
  await expect(boxes(page).first()).toHaveClass("");
  await expect(go(page)).toBeDisabled();
  await spot(page, "i").click();
  await spot(page, "d").click();
  await expect(game(page).locator(".is-trying")).toHaveCount(1);
  await go(page).click();
  await expect(game(page).locator(".lf-news")).toHaveText("The goats fought: 3 drops in. One more loses all 25 coins.");
  await expect(boxes(page).first()).toHaveClass(/is-in/);
  await expect(game(page).locator(".lf-panel")).toContainText("A wave is 1 in 12, and would sink you.");
  expect((await saved(page)).night.moves).toBe(GOATS.moves);
});

test("leaning too far says so, before and after", async ({ page }) => {
  await start(page, at(DIP));
  await spot(page, "l").click();
  await expect(game(page).locator(".lf-leans")).toHaveText("Leans 5 left, safe up to 4");
  await expect(game(page).locator(".lf-leans .lf-warn")).toBeVisible();
  await expect(game(page).locator(".lf-panel")).toContainText("Fares go from 11 to 16. 1 drop would come in.");
  await go(page).click();
  await expect(game(page).locator(".lf-splash b")).toHaveText("1 drop in");
  await expect(game(page).locator(".lf-news")).toHaveText("The boat dipped: 1 drop in. 3 more lose all 16 coins.");
  await expect(boxes(page)).toHaveText(["lean", "", "", "sinks"]);
});

test("a lost boat says what it cost for as long as it's there, and the next starts dry", async ({ page }) => {
  await start(page, { ...at(LEANT), earned: 30, done: [...DONE, { seed: 1, pays: [30] }] });
  await spot(page, "a").click();
  await expect(game(page).locator(".lf-panel")).toContainText("That would fill the boat. This crossing would pay nothing.");
  await go(page).click();
  for (const again of [false, true]) {
    if (again) await page.reload();
    await expect(game(page).locator(".lf-splash.is-lost b")).toHaveText("34 coins lost");
    await expect(game(page).locator(".lf-hull")).toHaveClass(/is-lost/);
    await expect(game(page).getByRole("heading", { name: "The boat leaned too far and filled" })).toBeVisible();
    await expect(game(page).locator(".lf-purse")).toHaveText("30ashore");
  }
  expect(await saved(page)).toMatchObject({ earned: 101, done: [DONE[0], { seed: 1, pays: [30, null] }] });
  await go(page).click();
  await expect(heading(page)).toHaveText("Crossing 3 of 3");
  await expect(game(page).locator(".lf-splash b")).toHaveCount(0);
  await expect(boxes(page)).toHaveText(["", "", "", "sinks"]);
  await expect(game(page).locator(".lf-hull")).not.toHaveClass(/is-lost/);

  await write(page, { ...at(DROWNED), done: DONE });
  await page.reload();
  await expect(game(page).getByRole("heading", { name: "A wave filled the boat" })).toBeVisible();
  await expect(game(page).locator(".lf-splash.is-lost b")).toHaveText("10 coins lost");
});

test("you see an outline of who's next, and everybody it could be, but never who", async ({ page }) => {
  const g = replay(1, "c.G.b.o.m.a.e");
  await start(page, at({ seed: 1, moves: g.moves }));
  const next = g.queue[g.at];
  const { size } = KINDS[next];
  const could = [...new Set(g.queue.slice(g.at).filter((kind) => KINDS[kind].size === size))];
  expect(could.length).toBeGreaterThan(1);
  const chips = game(page).locator(".lf-could button");
  await expect(chips).toHaveCount(could.length);
  expect((await chips.evaluateAll((all) => all.map((b) => b.dataset.kind))).sort()).toEqual(could.sort());
  await expect(game(page).locator(".lf-quay .is-next")).toHaveCount(1);
  // The same night with somebody else of that size next looks just the same.
  const html = await game(page).locator(".lf-boat").evaluate((el) => el.querySelector(".lf-quay").outerHTML);
  expect(html).not.toMatch(new RegExp(Object.keys(KINDS).join("|"), "i"));
  await expect(game(page).locator(".lf-quay")).toHaveAttribute("aria-label", `On the quay, ${34 - g.at} waiting. Next is somebody ${["small", "middling", "big"][size]}.`);
  // Tap one to see what they pay, and somebody aboard too.
  await chips.first().click();
  await expect(chips.first()).toHaveAttribute("aria-pressed", "true");
  await expect(game(page).locator(".lf-panel")).toContainText(WHO[await chips.first().getAttribute("data-kind")]);
  await game(page).locator('.lf-seat[data-kind="sleeper"]').click();
  await expect(game(page).locator(".lf-panel")).toContainText(`Sleeper. ${WHO.sleeper}`);
});

test("a double tap on a seat's button doesn't cast off, and the keyboard can play", async ({ page }) => {
  await start(page, at(DIP));
  await spot(page, "i").click();
  await go(page).dblclick();
  await expect(wait(page)).toBeEnabled();
  expect((await saved(page)).night.moves).toBe(`${DIP.before}i`);
  await wait(page).focus();
  await page.keyboard.press("Enter");
  await expect(game(page).locator(".lf-next")).toBeVisible();
  await expect(heading(page)).toBeFocused();
  const free = game(page).locator(".lf-seat--free:not(:disabled)").first();
  const key = await free.getAttribute("data-key");
  await free.focus();
  await page.keyboard.press("Enter");
  await expect(game(page).locator(`[data-key="${key}"]`)).toBeFocused();
  await expect(game(page).locator(`[data-key="${key}"]`)).toHaveAccessibleName(/trying this seat/);
});

test("the rules open over the boat, with everybody and how many are left", async ({ page }) => {
  await start(page, at(NO_ROOM));
  await expect(game(page).locator(".lf-panel")).toContainText("There was no room for the sleeper, so you cast off.");
  await game(page).getByRole("button", { name: "Rules" }).click();
  const book = page.getByRole("dialog", { name: "Rules" });
  await expect(book.locator(".lf-everybody li")).toHaveCount(10);
  const g = replay(NO_ROOM.seed, NO_ROOM.moves);
  const goats = g.queue.slice(g.at).filter((k) => k === "goat").length;
  await expect(book.getByRole("listitem").filter({ hasText: WHO.goat })).toContainText(`${goats} left`);
  await book.getByRole("button", { name: "Done" }).click();
  await expect(book).toBeHidden();
  await expect(game(page).getByRole("button", { name: "Rules" })).toBeFocused();
});

test("tonight's crossing is the same for everybody, has a boat of its own, and waits if it isn't finished", async ({ page }) => {
  const day = (d) => Date.UTC(2027, 0, d) / 864e5;
  const mine = nightOf(day(2));
  const plan = sail(mine, "odds");
  const card = page.locator(".lf-nightly");
  await page.clock.setFixedTime(new Date(2027, 0, 2, 23, 30));
  await seed(page, at(DIP));
  await page.goto("./#/ferry");
  await card.getByRole("link", { name: "Sail tonight’s crossing" }).click();
  await expect(heading(page)).toHaveText("Crossing 1 of 3");
  await tap(page, plan.moves[0]);
  let now = await saved(page);
  expect(now.daily).toEqual({ day: "2027-01-02", seed: mine, moves: plan.moves[0], again: false });
  expect(now.night).toEqual({ seed: 1, moves: DIP.before, again: false });

  // After midnight it's still there, and leaving it for the next is asked about.
  await page.clock.setFixedTime(new Date(2027, 0, 3, 0, 5));
  await page.goto("./#/ferry");
  await expect(card).toContainText("From 2 January 2027. Crossing 1 of 3, calm water, with 1 aboard.");
  await card.getByRole("button", { name: "Tonight’s instead" }).click();
  await card.getByRole("button", { name: "Stay with it" }).click();
  await expect(card.getByRole("button", { name: "Tonight’s instead" })).toBeFocused();

  // Finished, it's in the log with its date, and there's no streak to keep.
  await write(page, { ...now, daily: { ...now.daily, moves: plan.moves.slice(0, -2) }, done: [{ seed: mine, pays: plan.landed.slice(0, 2).map((b) => b.pay), day: "2027-01-02" }] });
  await page.goto("./#/ferry/today");
  await go(page).click();
  await go(page).click();
  await expect(go(page)).toHaveText("Back to Last Ferry");
  await go(page).click();
  now = await saved(page);
  expect(now.done).toEqual([{ seed: mine, pays: plan.landed.map((b) => b.pay), day: "2027-01-02" }]);
  await expect(card).toContainText("Missing a night costs nothing");
  await card.getByRole("link", { name: "Sail tonight’s crossing" }).click();
  expect((await saved(page)).daily).toMatchObject({ day: "2027-01-03", seed: nightOf(day(3)), moves: "" });
  await write(page, { daily: { day: "2027-01-03", seed: nightOf(day(3)), moves: sail(nightOf(day(3)), "odds").moves } });
  await page.goto("./#/ferry");
  await expect(card).toContainText("There’ll be another tomorrow night.");
  await card.getByRole("link", { name: "See how it went" }).click();
  await expect(game(page).locator(".lf-total")).toBeVisible();
  await page.goto("./#/ferry/log");
  await write(page, now);
  await page.reload();
  await expect(page.locator(".lf-nights")).toContainText("Nightly crossing, 2 January 2027");
});

test("a code brings its night, a wrong one is caught, and a boat being filled is asked about", async ({ page }) => {
  await seed(page, at(DIP));
  await page.goto("./#/ferry/log");
  const input = page.getByLabel("Code");
  const sailIt = page.getByRole("button", { name: "Sail it", exact: true });
  const says = page.locator('[data-view="ferry"]').getByRole("status");
  await input.fill("ABC-DEF");
  await sailIt.click();
  await expect(says).toHaveText("That isn’t a night’s code. Check each letter and number.");
  await input.fill(toCode(6064).toLowerCase());
  await sailIt.click();
  await expect(says).toContainText("You’re still filling a boat.");
  expect((await saved(page)).night.seed).toBe(1);
  await sailIt.click();
  await expect(heading(page)).toHaveText("Crossing 1 of 3");
  expect((await saved(page)).night).toEqual({ seed: 6064, moves: "", again: false });
});

test("a night sailed again is just for fun: its fares count once", async ({ page }) => {
  const g = replay(OVER.seed, OVER.moves);
  await seed(page, { done: [{ seed: OVER.seed, pays: g.landed.map((b) => b.pay) }], earned: 500 });
  await page.goto("./#/ferry/log");
  await expect(page.locator(".lf-nights li")).toHaveText(new RegExp(`${ashore(g)} coins.*${toCode(OVER.seed)}`));
  await page.getByRole("button", { name: "Sail it again" }).click();
  expect((await saved(page)).night).toEqual({ seed: OVER.seed, moves: "", again: true });
  await write(page, { ...(await saved(page)), night: { seed: OVER.seed, moves: OVER.moves.slice(0, -2), again: true } });
  await page.reload();
  await go(page).click();
  await go(page).click();
  await expect(game(page).locator(".lf-panel")).toContainText("You’ve sailed this night before, so its fares were counted then.");
  expect((await saved(page)).earned).toBe(500);
  expect((await saved(page)).done).toHaveLength(1);
});

test("another night instead is asked about first, and what's ashore stays", async ({ page }) => {
  await seed(page, { ...at(LEANT), done: [{ seed: 1, pays: [30] }], earned: 30 });
  await page.goto("./#/ferry");
  const card = page.locator(".lf-mine");
  await expect(card).toContainText("Crossing 2 of 3, choppy water, with 8 aboard. 30 coins ashore so far.");
  await card.getByRole("button", { name: "Another night instead" }).click();
  await card.getByRole("button", { name: "Stay with it" }).click();
  expect((await saved(page)).night.moves).toBe(LEANT.before);
  await card.getByRole("button", { name: "Another night instead" }).click();
  await card.getByRole("button", { name: "Leave it" }).click();
  await expect(heading(page)).toHaveText("Crossing 1 of 3");
  const now = await saved(page);
  expect([now.night.moves, now.earned, now.done]).toEqual(["", 30, [{ seed: 1, pays: [30] }]]);
  expect(now.night.seed).not.toBe(1);
});

test("a backup carries it, an older one leaves it alone, and a reset clears it and its switch", async ({ page }) => {
  const kept = { night: { seed: 1, moves: DIP.moves, again: false }, daily: { day: "2026-12-31", seed: 5, moves: "", again: false }, done: [...DONE, { seed: 4, pays: [8], day: "2026-12-30" }], earned: 200 };
  await seed(page, kept);
  await page.addInitScript(() => { delete Navigator.prototype.canShare; });
  await page.goto("./#/settings");
  const [download] = await Promise.all([page.waitForEvent("download"), page.locator("#export-data").click()]);
  const text = await readFile(await download.path(), "utf8");
  expect(JSON.parse(text)).toMatchObject({ version: 45, data: { ferry: kept } });
  expect(text).not.toMatch(/preview/);
  const restore = (body) => page.locator("#import-file").setInputFiles({ name: "b.json", mimeType: "application/json", buffer: Buffer.from(body) });
  await restore(JSON.stringify({ format: "pocket-backup", version: 44, data: { preferences: {} } }));
  await expect(page.locator("#toast")).toHaveText("Backup imported.");
  expect(await saved(page)).toEqual(kept);
  page.once("dialog", (d) => d.accept());
  await page.locator("#reset-data").click();
  await expect(page.locator("#toast")).toHaveText("Pocket was reset.");
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("pocket-ferry")))).toEqual([]);
  await expect(page.getByRole("checkbox", { name: "Last Ferry" })).not.toBeChecked();
  await restore(text);
  await expect(page.locator("#toast")).toHaveText("Backup imported.");
  expect(await saved(page)).toEqual(kept);
});

test("moves that can't have happened are left out, and a full phone says so", async ({ page }) => {
  await start(page, { night: { seed: 1, moves: "c.G.b.Gaaa!" }, done: DONE });
  await expect(game(page).locator(".lf-seat[data-kind]")).toHaveCount(3);
  await expect(game(page).locator(".lf-next")).toBeVisible();
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new Error("full"); }; });
  await spot(page, "o").click();
  await go(page).click();
  await expect(game(page).locator(".lf-top__sub")).toHaveText("Can’t save: storage is full or blocked");
  await expect(game(page).locator(".lf-seat[data-kind]")).toHaveCount(4);
});

const MOMENTS = {
  "first night": { night: { seed: 5, moves: "" }, done: [] },
  "first seat": at({ seed: 5, moves: "" }),
  choosing: at(DIP, DIP.moves), wave: at(WAVE), goats: { night: { seed: 1, moves: GOATS.moves } }, dip: { night: { seed: 1, moves: DIP.moves } },
  full: at(FULL), "no room": at(NO_ROOM), lost: { night: { seed: 1, moves: LEANT.moves } }, drowned: at(DROWNED), over: { ...at(OVER), earned: 1234567 },
};
for (const [name, size] of Object.entries({ "as it is": null, "at 320 by 568": { width: 320, height: 568 }, "at 375 by 553": { width: 375, height: 553 }, "on its side": { width: 740, height: 360 } })) {
  test(`every part of it fits ${name}, with nothing too small to tap or hidden`, async ({ page }) => {
    if (size) await page.setViewportSize(size);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await seed(page);
    await page.goto("./#/ferry");
    await expect(page.locator('[data-view="ferry"] .view__title')).toBeVisible();
    // Letters are drawn a hair wider on some machines, so nothing may fit by only a pixel or two.
    // (A button doesn't take its letter spacing from what it's in, unless told to.)
    await page.evaluate(() => {
      const wider = new CSSStyleSheet();
      wider.replaceSync("#ferry, #ferry button { letter-spacing: 0.012em; }");
      document.adoptedStyleSheets = [wider];
      return document.fonts.load("16px Archivo");
    });
    for (const [moment, save] of Object.entries(MOMENTS)) {
      await page.goto("./#/ferry");
      await write(page, { done: DONE, ...save });
      await page.goto("./#/ferry/night");
      await expect(go(page)).toBeInViewport({ ratio: 1 });
      // Somebody being tried in the first free seat has the most to say.
      for (const trying of [false, true]) {
        const free = game(page).locator(".lf-seat--free:not(:disabled)").first();
        if (trying && !(await free.count())) continue;
        if (trying) await free.click();
        for (const look of await page.evaluate((ids) => ids.map((id) => {
          const root = document.querySelector("#ferry");
          root.dataset.look = id;
          const box = (el) => el.getBoundingClientRect();
          const shown = [...root.querySelectorAll("button, a")].filter((el) => el.checkVisibility());
          const panel = root.querySelector(".lf-panel");
          const level = (el) => el.offsetHeight; // a leaning boat's box is bigger than its seats
          return {
            id,
            small: shown.filter((el) => level(el) < 44 || el.offsetWidth < 44).map((el) => `${el.className} ${el.textContent}`),
            spilt: [...root.querySelectorAll(".lf-seat, .lf-could button, .lf-water-in > span, .lf-foot button")].filter((el) => el.checkVisibility() && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)).map((el) => el.textContent),
            cut: [...root.querySelectorAll(".lf-top__title, .lf-top__sub")].filter((el) => el.scrollWidth > el.clientWidth).map((el) => el.textContent),
            wide: Math.max(document.documentElement.scrollWidth - innerWidth, root.scrollWidth - root.clientWidth, panel.scrollWidth - panel.clientWidth),
            tall: root.scrollHeight - root.clientHeight,
            hidden: panel.scrollHeight - panel.clientHeight,
            gap: [...panel.querySelectorAll(".lf-scene")].filter((el) => el.checkVisibility()).map((el) => Math.round(box(el).top - box(panel).top)),
            over: root.querySelector(".lf-boat").checkVisibility() && innerHeight > innerWidth ? box(root.querySelector(".lf-gauge")).bottom - box(panel).top : 0,
          };
        }), LOOKS)) {
        const where = `${moment}${trying ? ", trying a seat" : ""}, in ${look.id}`;
        expect(look.small, where).toEqual([]);
        expect(look.spilt, `${where}: more than its button holds`).toEqual([]);
        expect(look.cut, `${where}: cut short`).toEqual([]);
        expect(look.wide, `${where}: wider than the screen`).toBeLessThanOrEqual(0);
        expect(look.tall, `${where}: taller than the screen`).toBeLessThanOrEqual(0);
        expect(look.gap.every((n) => n === 0), `${where}: a band above the picture, ${look.gap}`).toBe(true);
        expect(look.over, `${where}: the boat runs into what's under it`).toBeLessThanOrEqual(0);
        // How a night went may be scrolled. While there's a choice to make, everything is in sight.
        if (moment !== "over") expect(look.hidden, `${where}: something to scroll for`).toBeLessThanOrEqual(1);
        }
      }
    }
    await write(page, { night: MOMENTS.lost.night, daily: { day: "2026-12-30", seed: 5, moves: DIP.before.slice(0, 1) }, done: Array.from({ length: 30 }, (_, i) => ({ seed: i, pays: [31, null, 40], day: "2026-12-30" })), earned: 1234567 });
    for (const [at_, title] of [["", "Last Ferry"], ["/log", "Log"]]) {
      await page.goto(`./#/ferry${at_}`);
      await expect(page.locator('[data-view="ferry"] .view__title')).toHaveText(title);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), title).toBeLessThanOrEqual(0);
      expect(await page.evaluate(() => [...document.querySelectorAll('[data-view="ferry"] :is(a, button, input)')].map((el) => el.closest("label") ?? el).filter((el) => el.getBoundingClientRect().height < 43.5).map((el) => el.textContent)), title).toEqual([]);
    }
    await page.getByRole("button", { name: "Show all 30" }).click();
    await expect(page.locator(".lf-nights li")).toHaveCount(30);
  });
}

for (const theme of ["light", "dark"]) for (const look of LOOKS) {
  test(`its words can be read, in ${look}, ${theme}`, async ({ page }) => {
    await page.addInitScript((id) => localStorage.setItem("pocket-ferry-look-v1", id), look);
    await page.addInitScript((t) => localStorage.setItem("pocket-preferences-v1", JSON.stringify({ theme: t })), theme);
    await start(page, at(DIP));
    await expect(game(page)).toHaveAttribute("data-look", look);
    const poor = await page.evaluate(() => {
      const root = document.querySelector("#ferry");
      const ctx = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
      const probe = root.appendChild(document.createElement("i"));
      const light = (name) => {
        probe.style.color = `var(${name})`;
        ctx.fillStyle = getComputedStyle(probe).color;
        ctx.fillRect(0, 0, 1, 1);
        const [r, g, b] = [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const out = [];
      for (const [text, on] of [["--lf-ink", "--lf-bg"], ["--lf-ink", "--lf-paper"], ["--lf-soft", "--lf-bg"], ["--lf-soft", "--lf-paper"], ["--lf-warn", "--lf-bg"], ["--lf-warn", "--lf-paper"], ["--lf-press-text", "--lf-press"], ["--lf-coral-ink", "--lf-coral"], ["--lf-wet-ink", "--lf-wet"], ["--lf-grain", "--lf-plank"], ["--lf-foam-ink", "--lf-foam"]]) {
        const [a, b] = [light(text), light(on)].sort((x, y) => y - x);
        if ((a + 0.05) / (b + 0.05) < 4.5) out.push(`${text} on ${on}: ${((a + 0.05) / (b + 0.05)).toFixed(2)}`);
      }
      probe.remove();
      return out;
    });
    expect(poor).toEqual([]);
  });
}

test("the look is chosen from pictures, worn by the boat, and kept on this device alone", async ({ page }) => {
  await seed(page, at(DIP));
  await page.goto("./#/ferry");
  const looks = page.getByRole("radiogroup", { name: "Look and sound" });
  const picture = page.locator(".lf-mine .lf-art");
  await expect(looks.getByRole("radio")).toHaveCount(3);
  await expect(looks.getByRole("radio", { name: "Lamplight" })).toBeChecked();
  await expect(picture).toHaveAttribute("data-look", "lamp");
  const sky = () => page.locator(".lf-mine .lf-g1").evaluate((el) => getComputedStyle(el).stopColor);
  const before = await sky();
  await looks.getByRole("radio", { name: "Paper" }).check({ force: true });
  await expect(picture).toHaveAttribute("data-look", "paper");
  expect(await sky()).not.toBe(before);
  await page.reload();
  await expect(looks.getByRole("radio", { name: "Paper" })).toBeChecked();
  await page.getByRole("link", { name: "Back to the boat" }).click();
  await expect(game(page)).toHaveAttribute("data-look", "paper");
  // One this version doesn't have is the first.
  await page.evaluate(() => localStorage.setItem("pocket-ferry-look-v1", "gone"));
  await page.reload();
  await expect(game(page)).toHaveAttribute("data-look", "lamp");
  await page.goto("./#/settings");
  const [download] = await Promise.all([page.waitForEvent("download"), page.locator("#export-data").click()]);
  expect(Object.keys(JSON.parse(await readFile(await download.path(), "utf8")).data.ferry).sort()).toEqual(["daily", "done", "earned", "night"]);
  page.once("dialog", (d) => d.accept());
  await page.locator("#reset-data").click();
  await expect(page.locator("#toast")).toHaveText("Pocket was reset.");
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("pocket-ferry")))).toEqual([]);
});

test("the boat is heard while it's on screen, in the sound that was chosen, and never with Sound off", async ({ page }) => {
  // Counts everything that is started, and what is running at the end of it all.
  await page.addInitScript(() => {
    window.heard = 0;
    for (const Kind of [OscillatorNode, AudioBufferSourceNode]) {
      const { start } = Kind.prototype;
      Kind.prototype.start = function (...when) { window.heard += 1; return start.apply(this, when); };
    }
  });
  const heard = () => page.evaluate(() => window.heard);
  const more = async (than) => expect.poll(heard).toBeGreaterThan(than);
  const still = async () => { await page.waitForTimeout(300); const n = await heard(); await page.waitForTimeout(1000); expect(await heard()).toBe(n); };
  await seed(page, at(DIP));
  await page.goto("./#/ferry");
  await page.waitForTimeout(400);
  expect(await heard()).toBe(0); // not before a tap
  const kinds = page.getByRole("radiogroup", { name: "Sound on the boat" });
  await expect(kinds.getByRole("radio", { name: "Everybody" })).toBeChecked();
  await kinds.getByRole("radio", { name: "Fiddles" }).click();
  await more(0); // a little of it
  await page.goto("./#/ferry/log");
  await still();

  await page.goto("./#/ferry");
  await expect(kinds.getByRole("radio", { name: "Fiddles" })).toBeChecked();
  let n = await heard();
  await page.getByRole("link", { name: "Back to the boat" }).click();
  await more(n); // the tune
  n = await heard();
  await spot(page, "l").click();
  await more(n);
  await go(page).click();
  await expect(boxes(page).first()).toHaveText("lean");
  // Out of sight it stops, and it comes back.
  const hide = (hidden) => page.evaluate((on) => { Object.defineProperty(document, "hidden", { configurable: true, get: () => on }); document.dispatchEvent(new Event("visibilitychange")); }, hidden);
  await hide(true);
  await still();
  n = await heard();
  await hide(false);
  await more(n);

  await page.goto("./#/ferry");
  await still();
  await page.getByRole("checkbox", { name: "Sound, in every game" }).uncheck();
  n = await heard();
  await page.getByRole("link", { name: "Back to the boat" }).click();
  await wait(page).click();
  await page.waitForTimeout(600);
  expect(await heard()).toBe(n);
  await page.goto("./#/settings");
  await expect(page.locator("#game-sound")).not.toBeChecked();
});

test("in every look, whatever is picked out stands out", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await start(page, at(WAVE, WAVE.moves.slice(0, -1)));
  await game(page).locator(".lf-could button").first().click();
  // What each look gives a part, by itself and picked out.
  const both = (part, picked, what) => page.evaluate(([ids, one, two, name]) => ids.map((id) => {
    const root = document.querySelector("#ferry");
    root.dataset.look = id;
    return [one, two].map((q) => getComputedStyle(root.querySelector(q))[name]);
  }), [LOOKS, part, picked, what]);
  for (const [plain, picked] of await both(".lf-could button:not(.is-open)", ".lf-could .is-open", "boxShadow")) expect(picked).not.toBe(plain);
  for (const [plain, picked] of await both(".lf-outline:not(.is-next)", ".lf-outline.is-next", "opacity")) expect(Number(picked)).toBeGreaterThan(Number(plain));
  await write(page, { done: DONE, ...at(OVER) });
  await page.reload();
  await expect(game(page).locator(".lf-bar")).toHaveCount(3);
  for (const [plain, picked] of await both(".lf-bar:not(.is-you) i", ".lf-bar.is-you i", "backgroundColor")) expect(picked).not.toBe(plain);
});

test("with less motion asked for, everything is still said, and holds still", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await start(page, at(WAVE, WAVE.moves.slice(0, -1)));
  await wait(page).click();
  await expect(boxes(page)).toHaveText(["wave", "wave", "wave", "sinks"]);
  await expect(game(page).locator(".lf-news")).toBeVisible();
  expect(await game(page).evaluate((root) => root.getAnimations({ subtree: true }).length)).toBe(0);
});

test("it plays offline, even if it was never opened before", async ({ page, context }) => {
  await seed(page, {});
  await page.goto("./");
  await expect(page.locator("#main [data-offline-status]").first()).toHaveText("Ready", { timeout: 15_000 });
  await context.setOffline(true);
  await page.goto("./#/ferry");
  await page.getByRole("link", { name: "Start a night" }).click();
  await spot(page, "h").click();
  await go(page).click();
  await expect(game(page).locator(".lf-seat[data-kind]")).toHaveCount(1);
});
