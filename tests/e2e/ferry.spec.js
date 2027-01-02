import { readFile } from "node:fs/promises";
import { test, expect } from "@playwright/test";
import { CAST, CROSSINGS, KINDS, ON, WAIT, ashore, move, night, places, pot, replay, seatIn, seatsOf } from "../../app/ferry/rules.js";
import { couldBe, sail } from "../../app/ferry/skippers.js";
import { nightOf, toCode } from "../../app/ferry/code.js";
import { FITS, LAMPS, NIGHTS, PARTS } from "../../app/ferry/save.js";
import { ENDING, REGULARS } from "../../app/ferry/stories.js";
import { FITTED, PLACES, WHO, broughtBy, cap, guestOf } from "../../app/ferry/words.js";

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

// A save, once: a reload keeps what the page wrote.
const seed = (page, save = {}) => page.addInitScript(([key, text]) => {
  if (sessionStorage.getItem("seeded")) return;
  sessionStorage.setItem("seeded", "1");
  localStorage.setItem(key, text);
}, [KEY, JSON.stringify({ done: DONE, ...save })]);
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
// The first night that's dealt is this one, not any at random.
const deals = (page, n) => page.addInitScript(([key, n, all]) => {
  const any = Math.random;
  Math.random = () => (localStorage.getItem(key)?.includes(`"seed":${n},`) ? any() : (n + 0.5) / all);
}, [KEY, n, NIGHTS]);
// One move, as somebody would tap it.
async function tap(page, m) {
  if (m === WAIT) await wait(page).click();
  else if (m === CAST || m === ON) await go(page).click();
  else { await spot(page, m).click(); await go(page).click(); }
}

test("it's in the list of games, and fetched when it's opened", async ({ page }) => {
  await page.goto("./#/settings");
  await expect(page.getByRole("checkbox", { name: "Last Ferry" })).toHaveCount(0); // it isn't a preview any more
  await page.locator('[data-tab="play"]').click();
  await expect(page.locator(".game-card__name").filter({ visible: true })).toHaveText(["Stash & Dash", "Lattice", "Fold", "The Palimpsest", "Quiet Hours", "Stopover", "Last Ferry"]);
  expect(fetched.get(page)).toEqual([]);
  await page.locator(".game-card", { hasText: "Last Ferry" }).click();
  await expect(page.getByRole("heading", { name: "Last Ferry", exact: true })).toBeVisible();
  await expect(page.locator('[data-tab="play"]')).toHaveAttribute("aria-current", "page");
  expect(fetched.get(page).length).toBeGreaterThan(5);
  // There's no boat without a night, no page for a landing out of reach, and no ending yet.
  await expect(page.locator(".lf-outfit")).toHaveCount(0); // nor anything to fit out before a first night
  for (const nowhere of ["night", "light", "moon", "end"]) {
    await page.goto(`./#/ferry/${nowhere}`);
    await expect(page).toHaveURL(/#\/ferry$/);
  }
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
  await expect(game(page).locator(".lf-panel")).toContainText(`That makes ${ashore(g)} coins put by.`);
  await expect(game(page).getByRole("link", { name: "Light a lamp" })).toBeVisible();
  await expect(game(page).locator(".lf-bar.is-you b")).toHaveText(String(ashore(g)));
  await expect(game(page).locator(".lf-code b")).toHaveText(toCode(NIGHT));
  // The regular was aboard, and has something to tell.
  await expect(game(page).locator(".lf-tale")).toHaveText(`${REGULARS.home.name}. ${REGULARS.home.parts[0]}`);
  expect(await saved(page)).toEqual({ night: { seed: NIGHT, moves: all, again: false }, daily: null, done: [{ seed: NIGHT, pays: g.landed.map((b) => b.pay), told: 1 }], earned: ashore(g), lit: [], fits: [], fit: "", told: { home: 1 } });
  await go(page).click();
  await expect(heading(page)).toHaveText("Crossing 1 of 3");
  await expect(game(page).locator(".lf-next")).toBeVisible(); // no lesson the second time
  const next = await saved(page);
  expect(next.night.seed).not.toBe(NIGHT);
  expect([next.night.moves, next.done.length]).toEqual(["", 1]);
  await game(page).getByRole("link", { name: "Leave the boat" }).click();
  await expect(page.locator(".lf-earned")).toContainText(`${ashore(g)} coins put by`);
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
  await write(page, { ...now, daily: { ...now.daily, moves: plan.moves.slice(0, -2) }, done: [{ seed: mine, pays: plan.landed.slice(0, 2).map((b) => b.pay), day: "2027-01-02", told: 1 }], told: { home: 1 } });
  await page.goto("./#/ferry/today");
  await go(page).click();
  await go(page).click();
  await expect(go(page)).toHaveText("Back to Last Ferry");
  await go(page).click();
  now = await saved(page);
  expect(now.done).toEqual([{ seed: mine, pays: plan.landed.map((b) => b.pay), day: "2027-01-02", told: 1 }]);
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

test("a backup carries it, an older one leaves it alone, and a reset clears it and the switch it had", async ({ page }) => {
  const kept = { night: { seed: 1, moves: DIP.moves, again: false }, daily: { day: "2026-12-31", seed: 5, moves: "", again: false }, done: [...DONE, { seed: 4, pays: [8], day: "2026-12-30" }, { from: "mill", seed: 4, pays: [9], told: 1 }, { from: "mill", fit: "cabin", seed: 4, pays: [3] }], earned: 700, lit: ["mill", "sands"], fits: ["cabin", "pump"], fit: "pump", told: { home: 2, mill: 1 } };
  await seed(page, kept);
  await page.addInitScript(() => { localStorage.setItem("pocket-ferry-preview-v1", "on"); delete Navigator.prototype.canShare; });
  await page.goto("./#/settings");
  const [download] = await Promise.all([page.waitForEvent("download"), page.locator("#export-data").click()]);
  const text = await readFile(await download.path(), "utf8");
  expect(JSON.parse(text)).toMatchObject({ version: 55, data: { ferry: kept } });
  expect(text).not.toMatch(/preview/);
  const restore = (body) => page.locator("#import-file").setInputFiles({ name: "b.json", mimeType: "application/json", buffer: Buffer.from(body) });
  await restore(JSON.stringify({ format: "pocket-backup", version: 44, data: { preferences: {} } }));
  await expect(page.locator("#toast")).toHaveText("Backup imported.");
  expect(await saved(page)).toEqual(kept);
  page.once("dialog", (d) => d.accept());
  await page.locator("#reset-data").click();
  await expect(page.locator("#toast")).toHaveText("Pocket was reset.");
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("pocket-ferry")))).toEqual([]);
  await restore(text);
  await expect(page.locator("#toast")).toHaveText("Backup imported.");
  expect(await saved(page)).toEqual(kept);
  // One from before the lamps still brings its nights and its coins.
  await restore(JSON.stringify({ format: "pocket-backup", version: 45, data: { preferences: {}, ferry: { night: null, daily: null, done: DONE, earned: 300 } } }));
  await expect.poll(() => saved(page)).toEqual({ night: null, daily: null, done: DONE, earned: 300, lit: [], fits: [], fit: "", told: {} });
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
const SIZES = { "as it is": null, "at 320 by 568": { width: 320, height: 568 }, "at 375 by 553": { width: 375, height: 553 }, "on its side": { width: 740, height: 360 } };
// Letters are drawn a hair wider on some machines, so nothing may fit by only a pixel or two.
// (A button doesn't take its letter spacing from what it's in, unless told to.)
async function open(page, size) {
  if (size) await page.setViewportSize(size);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await seed(page);
  await page.goto("./#/ferry");
  await expect(page.locator('[data-view="ferry"] .view__title')).toBeVisible();
  await page.evaluate(() => {
    const wider = new CSSStyleSheet();
    wider.replaceSync("#ferry, #ferry button { letter-spacing: 0.012em; }");
    document.adoptedStyleSheets = [wider];
    return document.fonts.load("16px Archivo");
  });
}
// A boat in one of its moments. Somebody being tried in the first free seat has the most to say.
async function boatFits(page, moment, save) {
  await page.goto("./#/ferry");
  await write(page, { done: DONE, ...save });
  await page.goto("./#/ferry/night");
  await expect(go(page)).toBeInViewport({ ratio: 1 });
  await fits(page, moment, moment.endsWith("over"));
  const free = game(page).locator(".lf-seat--free:not(:disabled)").first();
  if (!(await free.count())) return;
  await free.click();
  await fits(page, `${moment}, trying a seat`);
}
// Everything about the boat's screen, in every look: nothing too small to tap, cut short,
// spilt or hidden. `here` says what it was, and `read` is for a page that may be scrolled.
async function fits(page, here, read = false) {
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
    const where = `${here}, in ${look.id}`;
    expect(look.small, where).toEqual([]);
    expect(look.spilt, `${where}: more than its button holds`).toEqual([]);
    expect(look.cut, `${where}: cut short`).toEqual([]);
    expect(look.wide, `${where}: wider than the screen`).toBeLessThanOrEqual(0);
    expect(look.tall, `${where}: taller than the screen`).toBeLessThanOrEqual(0);
    expect(look.gap.every((n) => n === 0), `${where}: a band above the picture, ${look.gap}`).toBe(true);
    expect(look.over, `${where}: the boat runs into what's under it`).toBeLessThanOrEqual(0);
    // How a night went may be scrolled. While there's a choice to make, everything is in sight.
    if (!read) expect(look.hidden, `${where}: something to scroll for`).toBeLessThanOrEqual(1);
    }
}
for (const [name, size] of Object.entries(SIZES)) {
  test(`every part of it fits ${name}, with nothing too small to tap or hidden`, async ({ page }) => {
    await open(page, size);
    for (const [moment, save] of Object.entries(MOMENTS)) await boatFits(page, moment, save);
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

// The fullest moments of a night from each landing: the first of all, its own passenger to
// seat with water coming in, and as many as there can be to choose from.
function busiest(from, fit = "", who = guestOf(from)) {
  let [guest, most] = [null, null];
  const score = (g) => g.boat.drops.length + (g.moves.endsWith(ON) ? 0 : 3 * (g.boat.drops.length > replay(g.seed, g.moves.slice(0, -1), from, fit).boat.drops.length));
  for (let n = 0; n < 40; n++) {
    let g = night(n, from, fit);
    for (const m of sail(n, "habit", from, fit).moves) {
      if (g.stage === "seat" && g.queue[g.at] === who && (!guest || score(g) > score(guest))) guest = g;
      if (g.stage === "choose") {
        const wide = (h) => 4 * Object.keys(couldBe(h)).length + score(h);
        if (!most || wide(g) > wide(most)) most = g;
      }
      g = move(g, m);
    }
  }
  return { guest, most };
}
for (const [name, size] of Object.entries(SIZES)) {
  test(`the boats from the other landings, their pages and the map fit ${name}`, async ({ page }) => {
    test.slow();
    await open(page, size);
    const save = { done: DONE, earned: 2200, lit: LAMPS };
    for (const from of LAMPS) {
      const { guest, most } = busiest(from);
      await boatFits(page, `${from}, new`, { ...save, night: { from, seed: 5, moves: "" } });
      for (const [moment, g] of Object.entries({ guest, most })) await boatFits(page, `${from}, ${moment}`, { ...save, done: [...DONE, { from, seed: 5, pays: [1, 2, 3] }], night: { from, seed: g.seed, moves: g.moves } });
    }
    const told = Object.fromEntries(["home", ...LAMPS].map((id) => [id, PARTS]));
    const early = { earned: 123, lit: [] };
    for (const [state, places_] of [[early, ["", "/mill", "/sands"]], [{ ...save, told, night: { from: "fair", seed: 5, moves: "" } }, ["", "/end", "/home", ...LAMPS.map((id) => `/${id}`)]]]) {
      await page.goto("./#/settings");
      await write(page, { done: DONE, ...state });
      for (const at_ of places_) {
        await page.goto(`./#/ferry${at_}`);
        await expect(page.locator('[data-view="ferry"] .view__title')).toHaveText({ "": "Last Ferry", "/end": "All the lamps are lit" }[at_] ?? PLACES[at_.slice(1)].name);
        const found = await page.evaluate(() => {
          const view = document.querySelector('[data-view="ferry"]');
          const map = view.querySelector(".lf-map")?.getBoundingClientRect();
          const names = map ? [...view.querySelectorAll(".lf-spot strong")].map((el) => ({ name: el.textContent, box: el.getBoundingClientRect() })) : [];
          return {
            wide: document.documentElement.scrollWidth - innerWidth,
            small: [...view.querySelectorAll("a, button, input")].map((el) => el.closest("label") ?? el).filter((el) => el.getBoundingClientRect().height < 43.5).map((el) => el.textContent),
            off: names.filter(({ box }) => box.left < map.left || box.right > map.right || box.bottom > map.bottom).map(({ name }) => name),
            // Whatever is under a name's middle is that name, and not a neighbour's.
            under: [...view.querySelectorAll(".lf-spot strong")].filter((el) => {
              el.scrollIntoView({ block: "center" });
              const box = el.getBoundingClientRect();
              return document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2) !== el;
            }).map((el) => el.textContent),
            over: names.flatMap((a, i) => names.slice(i + 1).filter((b) => a.box.left < b.box.right && b.box.left < a.box.right && a.box.top < b.box.bottom && b.box.top < a.box.bottom).map((b) => `${a.name} and ${b.name}`)),
          };
        });
        expect(found, `${at_ || "the front page"}, ${state.lit.length} lit`).toEqual({ wide: 0, small: [], off: [], under: [], over: [] });
      }
    }
  });
}

for (const [name, size] of Object.entries(SIZES)) for (const [part, fits] of [["the first four", FITS.slice(0, 4)], ["the rest", FITS.slice(4)]]) {
  test(`the boat with each thing fitted, and the page to fit it out, fit ${name}: ${part}`, async ({ page }) => {
    test.slow();
    await open(page, size);
    const all = [...DONE, ...FITS.map((fit) => ({ fit, seed: 5, pays: [1, 2, 3] })), ...LAMPS.map((from) => ({ from, seed: 5, pays: [1, 2, 3] }))];
    const save = { done: all, earned: 4900, lit: LAMPS, fits: FITS };
    for (const fit of fits) {
      await boatFits(page, `${fit}, new`, { ...save, done: DONE, night: { fit, seed: 5, moves: "" } });
      for (const from of ["home", "sands"]) {
        const [a, b] = broughtBy(fit).map((kind) => busiest(from, fit, kind));
        for (const [moment, g] of Object.entries({ first: a.guest, second: b.guest, most: a.most })) await boatFits(page, `${from} with ${fit}, ${moment}`, { ...save, night: { from, fit, seed: g.seed, moves: g.moves } });
      }
    }
    for (const state of [{ earned: 0 }, { earned: 1200, lit: ["mill"], fits: ["keel", "cabin"], fit: "cabin", night: { fit: "cabin", seed: 5, moves: "" } }]) for (const at_ of ["", "/boat"]) {
      await page.goto("./#/settings");
      await write(page, { done: DONE, ...state });
      await page.goto(`./#/ferry${at_}`);
      await expect(page.locator('[data-view="ferry"] .view__title')).toHaveText(at_ ? "Your boat" : "Last Ferry");
      expect(await page.evaluate(() => {
        const view = document.querySelector('[data-view="ferry"]');
        return {
          wide: document.documentElement.scrollWidth - innerWidth,
          small: [...view.querySelectorAll("a, button, input")].map((el) => el.closest("label") ?? el).filter((el) => el.getBoundingClientRect().height < 43.5).map((el) => el.textContent),
          spilt: [...view.querySelectorAll(":is(.lf-outfit, .lf-fit), :is(.lf-outfit, .lf-fit) *")].filter((el) => el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).display !== "inline" && !el.closest("svg")).map((el) => el.className || el.textContent),
        };
      }), `${at_ || "the front page"}, ${state.earned}`).toEqual({ wide: 0, small: [], spilt: [] });
    }
  });
}

test("the boat is fitted out with the fares, one thing on it at a time", async ({ page }) => {
  await seed(page, { done: DONE, earned: 71 });
  await deals(page, 6); // it ends with somebody sitting down, where most end with casting off
  await page.goto("./#/ferry");
  await expect(page.locator(".lf-outfit")).toContainText("The first costs 150 coins.");
  await page.getByRole("link", { name: "Fit out the boat" }).click();
  await expect(page.getByRole("heading", { name: "Your boat" })).toBeVisible();
  const cards = page.locator(".lf-fit");
  await expect(cards).toHaveCount(8);
  const card = (name) => cards.filter({ has: page.getByRole("heading", { name }) });
  // It says who comes before it's paid for, and can't be had for less.
  for (const kind of broughtBy("stove")) await expect(card("The stove")).toContainText(`${cap(kind)}. ${WHO[kind]}`);
  await expect(card("The stove").getByRole("button")).toBeDisabled();
  await expect(card("The stove")).toContainText("It needs 79 more.");

  await write(page, { done: DONE, earned: 380 });
  await page.reload();
  await card("The stove").getByRole("button", { name: "Fit it for 150 coins" }).click();
  await expect(page.getByRole("status").filter({ hasText: "stove" })).toHaveText("The stove is on the boat. You have 230 coins left.");
  await expect(card("The stove").getByRole("button", { name: "Take it off" })).toBeFocused();
  await expect(card("The stove")).toHaveClass(/is-on/);
  await card("The pump").getByRole("button", { name: "Fit it for 200 coins" }).click();
  expect(await saved(page)).toMatchObject({ earned: 380, fits: ["stove", "pump"], fit: "pump" });
  await expect(page.locator(".lf-fit.is-on")).toHaveCount(1);
  await expect(card("The cabin").getByRole("button")).toBeDisabled(); // 250, with 30 left
  await card("The pump").getByRole("button", { name: "Take it off" }).click();
  await expect(card("The pump").getByRole("status")).toHaveText("The pump is off the boat.");
  await card("The stove").getByRole("button", { name: "Put it on" }).click();
  await page.reload();
  await expect(card("The stove")).toHaveClass(/is-on/);
  expect(await saved(page)).toMatchObject({ earned: 380, fits: ["stove", "pump"], fit: "stove" });

  // The next night sails with it, says so once, and keeps it whatever is changed meanwhile.
  await page.getByRole("link", { name: "Back to the quay" }).click();
  await expect(page.locator(".lf-outfit")).toContainText("It has the stove on it. The next thing to fit costs 250 coins.");
  await page.getByRole("button", { name: "Start a night" }).or(page.getByRole("link", { name: "Start a night" })).click();
  await expect(game(page).locator(".lf-panel")).toContainText(FITTED.stove.about);
  await go(page).click();
  await expect(game(page).locator(".lf-gap")).toHaveCount(1);
  await expect(game(page).locator(".lf-seat")).toHaveCount(14);
  const { night: one } = await saved(page);
  expect(one).toEqual({ fit: "stove", seed: one.seed, moves: "", again: false });
  await page.goto("./#/ferry/boat");
  await expect(page.locator('[data-view="ferry"]')).toContainText("The boat you’re filling now stays as it is.");
  await card("The stove").getByRole("button", { name: "Take it off" }).click();
  await page.getByRole("link", { name: "Back to the boat" }).click();
  await go(page).click(); // nobody has boarded yet, so it begins as it did
  await expect(game(page).locator(".lf-gap")).toHaveCount(1);
  // The end of it has its code, and the log says what was on the boat.
  const plan = sail(one.seed, "odds", "home", "stove");
  await write(page, { ...(await saved(page)), done: [...DONE, { fit: "stove", seed: one.seed, pays: plan.landed.slice(0, 2).map((b) => b.pay) }], night: { ...one, moves: plan.moves.slice(0, -2) } });
  await page.reload();
  for (const m of plan.moves.slice(-2)) await tap(page, m);
  await expect(game(page).locator(".lf-code b")).toHaveText(toCode(one.seed, "home", "stove"));
  await page.goto("./#/ferry/log");
  await expect(page.locator(".lf-nights li").first()).toContainText("With the stove");
});

test("tonight's crossing sails without whatever is on the boat", async ({ page }) => {
  await seed(page, { done: DONE, earned: 500, fits: ["stove"], fit: "stove" });
  await page.goto("./#/ferry");
  await page.getByRole("button", { name: "Sail tonight’s crossing" }).or(page.getByRole("link", { name: "Sail tonight’s crossing" })).click();
  await expect(game(page).locator(".lf-seat")).toHaveCount(15);
  expect((await saved(page)).daily).not.toHaveProperty("fit");
});

test("a code for a boat fitted out differently says what it needs, and once it's bought it sails", async ({ page }) => {
  await seed(page, { done: DONE, earned: 500 });
  await page.goto("./#/ferry/log");
  const code = toCode(6064, "home", "keel");
  await page.getByLabel("Code").fill(code);
  await page.getByRole("button", { name: "Sail it", exact: true }).click();
  await expect(page.locator('[data-view="ferry"]').getByRole("status")).toHaveText("That night sails with the deep keel, which your boat hasn’t had yet.");
  await write(page, { done: DONE, earned: 500, fits: ["keel", "stove"], fit: "stove" });
  await page.reload();
  await page.getByLabel("Code").fill(code);
  await page.getByRole("button", { name: "Sail it", exact: true }).click();
  await expect(go(page)).toHaveText("Let them aboard");
  expect(await saved(page)).toMatchObject({ night: { fit: "keel", seed: 6064 }, fit: "stove" });
});

test("a full phone says a fitting couldn't be saved, and keeps the coins", async ({ page }) => {
  await seed(page, { done: DONE, earned: 200 });
  await page.goto("./#/ferry/boat");
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new Error("full"); }; });
  await page.getByRole("button", { name: "Fit it for 150 coins: the cabin" }).click();
  await expect(page.locator(".lf-fit").nth(1).getByRole("status")).toContainText("Your coins are safe.");
  await expect(page.getByRole("button", { name: "Fit it for 150 coins: the cabin" })).toBeEnabled();
});

test("a plumber's drop is seen going before they sit, and said when they have", async ({ page }) => {
  // The first night on which one boards with water in the boat, and room to sit without more of it.
  let found;
  for (let n = 1; !found; n++) {
    let g = night(n, "home", "pump");
    for (const m of sail(n, "odds", "home", "pump").moves) {
      const next = move(g, m);
      if (g.stage === "seat" && g.queue[g.at] === "plumber" && g.boat.drops.length && next.boat.drops.length < g.boat.drops.length) { found = { g, m }; break; }
      g = next;
    }
  }
  const { g, m } = found;
  const wet = g.boat.drops.length;
  await start(page, { done: [...DONE, { fit: "pump", seed: 9, pays: [1, 2, 3] }], earned: 500, fits: ["pump"], fit: "pump", night: { fit: "pump", seed: g.seed, moves: g.moves } });
  await expect(game(page).locator(".lf-water-in .is-in")).toHaveCount(wet);
  await spot(page, m).click();
  await expect(game(page).locator(".lf-water-in .is-going")).toHaveText("out");
  await expect(game(page).locator(".lf-panel")).toContainText("The plumber pumps a drop out.");
  await go(page).click();
  await expect(game(page).locator(".lf-water-in .is-in")).toHaveCount(wet - 1);
  await expect(game(page).locator(".lf-news")).toHaveText("The plumber pumps a drop out.");
});

test("the cabin's seats look and read as the cabin's", async ({ page }) => {
  await start(page, { fits: ["cabin"], fit: "cabin", earned: 200, done: [...DONE, { fit: "cabin", seed: 9, pays: [1, 2, 3] }], night: { fit: "cabin", seed: 5, moves: "" } });
  const seats = game(page).locator(".lf-seat--cabin");
  await expect(seats).toHaveCount(2);
  for (const n of [0, 1]) await expect(seats.nth(n)).toHaveAccessibleName(/, in the cabin/);
});

for (const [fit, where, seats] of [["table", "at the table", [5, 6, 7, 8, 9]], ["pen", "in the pen", [10]]]) {
  test(`the seats ${where} are marked and named, taken or free`, async ({ page }) => {
    await seed(page, { done: DONE, earned: 4900, fits: FITS, fit, night: { fit, seed: 5, moves: "" } });
    await page.goto("./#/ferry/night");
    await go(page).click();
    const marked = game(page).locator(`.lf-seat--${fit}`);
    await expect(marked).toHaveCount(seats.length);
    expect(await marked.evaluateAll((all) => all.map((el) => Number(el.dataset.key.slice(2))))).toEqual(seats);
    for (const s of seats) await expect(game(page).locator(`[data-key="s-${s}"]`)).toHaveAccessibleName(new RegExp(`, ${where}$`));
    // Somebody sits there, and it's still what it was.
    await marked.first().click();
    await expect(marked.first()).toHaveClass(/is-trying/);
    await expect(marked).toHaveCount(seats.length);
    await page.getByRole("button", { name: "Rules" }).click();
    await expect(game(page)).toContainText(FITTED[fit].rule[1]);
  });
}

test("a lamp is lit with the fares, stays lit, and opens its landing", async ({ page }) => {
  await seed(page, { done: DONE, earned: 71 });
  await deals(page, 29); // the same, from here
  await page.goto("./#/ferry");
  const map = page.getByRole("navigation", { name: "The estuary" });
  const estuary = page.locator(".lf-estuary");
  await expect(estuary).toContainText("71 coins put by0 of 8 lamps lit");
  await expect(estuary).toContainText("the first costs 100 coins. That’s 29 more.");
  await expect(map.getByRole("link")).toHaveText(["Your quay", "Mill Stairs, still dark", "The Sands, still dark"]);
  // It says what's there before it's paid for, and can't be lit for less.
  await map.getByRole("link", { name: "Mill Stairs" }).click();
  await expect(page.locator(".lf-place")).toContainText(WHO.baker);
  await expect(page.getByRole("button", { name: "Light it for 100 coins" })).toBeDisabled();
  await expect(page.locator(".lf-place")).toContainText("You have 71 coins put by. It needs 29 more.");
  await expect(page.getByText("Sail from here")).toHaveCount(0);

  await write(page, { done: DONE, earned: 130 });
  await page.reload();
  await page.getByRole("button", { name: "Light it for 100 coins" }).click();
  await expect(page.getByRole("status").filter({ hasText: "lit" })).toHaveText("The lamp is lit. You have 30 coins left.");
  await expect(page.getByRole("heading", { name: "Mill Stairs" })).toBeFocused();
  expect(await saved(page)).toMatchObject({ earned: 130, lit: ["mill"] });
  await page.reload();
  await expect(page.locator(".lf-now")).toHaveCount(0);
  await page.getByRole("link", { name: "‹ Last Ferry" }).click();
  await expect(estuary).toContainText("30 coins put by1 of 8 lamps lit");
  await expect(estuary).toContainText("The next lamp costs 150 coins. That’s 120 more.");
  await expect(map.getByRole("link")).toHaveText(["Your quay", "Mill Stairs", "The Boatyard, still dark", "The Sands, still dark"]);

  // A night from there says what's new, once, and is there again after a reload.
  await map.getByRole("link", { name: "Mill Stairs" }).click();
  await page.getByRole("link", { name: "Sail from here" }).click();
  await expect(game(page).locator(".lf-panel")).toContainText(PLACES.mill.about);
  await go(page).click();
  await expect(game(page).locator(".lf-top__sub")).toHaveText("Mill Stairs");
  const { night: one } = await saved(page);
  expect(one).toEqual({ from: "mill", seed: one.seed, moves: "", again: false });
  const plan = sail(one.seed, "odds", "mill");
  for (const m of plan.moves.slice(0, 5)) await tap(page, m);
  await page.reload();
  await expect(game(page).locator(".lf-seat[data-kind]")).toHaveCount(3);
  await write(page, { ...(await saved(page)), done: [...DONE, { from: "mill", seed: one.seed, pays: plan.landed.slice(0, 2).map((b) => b.pay) }], night: { ...one, moves: plan.moves.slice(0, -2) } });
  await page.reload();
  for (const m of plan.moves.slice(-2)) await tap(page, m);
  await expect(game(page).locator(".lf-code b")).toHaveText(toCode(one.seed, "mill"));
  await go(page).click(); // another, from the same place, and straight to it
  await expect(game(page).locator(".lf-next")).toBeVisible();
  const two = (await saved(page)).night;
  expect([two.from, two.moves, two.seed === one.seed]).toEqual(["mill", "", false]);
  await page.goto("./#/ferry/log");
  await expect(page.locator(".lf-nights li").first()).toContainText("From Mill Stairs");
});

test("leaving a boat for another landing is asked about, and a code for a dark one says to light it", async ({ page }) => {
  await seed(page, { ...at(DIP), done: DONE, earned: 300, lit: ["mill"] });
  await page.goto("./#/ferry/mill");
  await page.getByRole("button", { name: "Sail from here" }).click();
  await page.getByRole("button", { name: "Stay with it" }).click();
  expect((await saved(page)).night).toEqual({ seed: 1, moves: DIP.before, again: false });
  await page.goto("./#/ferry/log");
  const says = page.locator('[data-view="ferry"]').getByRole("status");
  const sailIt = page.getByRole("button", { name: "Sail it", exact: true });
  await page.getByLabel("Code").fill(toCode(6064, "sands"));
  await sailIt.click();
  await expect(says).toHaveText("That night sails from the Sands. Light its lamp first.");
  await page.getByLabel("Code").fill(toCode(6064, "mill"));
  await sailIt.click();
  await sailIt.click();
  await expect(go(page)).toHaveText("Let them aboard");
  expect((await saved(page)).night).toEqual({ from: "mill", seed: 6064, moves: "", again: false });
});

test("a regular's story is heard at the end of the night, and kept at their landing", async ({ page }) => {
  // The first of all the bakers, on the last boat of the night or an earlier one.
  const g = sail(5000, "odds", "mill");
  await seed(page, { done: [...DONE, { from: "mill", seed: 7, pays: [1, 2, 3], told: 1 }], earned: 200, lit: ["mill"], told: { mill: 1 }, night: { from: "mill", seed: 5000, moves: "" } });
  await page.goto("./#/ferry/night");
  for (const m of g.moves) await tap(page, m);
  await expect(game(page).locator(".lf-tale")).toHaveText(`${REGULARS.mill.name}. ${REGULARS.mill.parts[1]}`);
  expect((await saved(page)).told).toEqual({ mill: 2 });
  await page.goto("./#/ferry/mill");
  const card = page.locator(".lf-regular");
  await expect(card.getByRole("heading")).toHaveText(REGULARS.mill.name);
  for (const part of REGULARS.mill.parts.slice(0, 2)) await expect(card).toContainText(part);
  await expect(card).not.toContainText(REGULARS.mill.parts[2]);
  await write(page, { done: DONE, earned: 2200, lit: LAMPS, told: { isle: 1 } });
  await page.goto("./#/ferry/isle");
  await expect(card).toContainText("The first cat to board each night is the cat.");
  await page.goto("./#/ferry/home"); // not heard yet
  await expect(card.getByRole("heading")).toHaveText("A regular");
});

test("the last lamp brings the ending, which can be read again, and the nights go on", async ({ page }) => {
  await seed(page, { done: DONE, earned: 2200, lit: LAMPS.filter((id) => id !== "light") });
  await page.goto("./#/ferry");
  await expect(page.locator(".lf-estuary")).toContainText("You can light the last lamp. Tap it to see what’s there.");
  await page.getByRole("navigation", { name: "The estuary" }).getByRole("link", { name: "The Lighthouse" }).click();
  await page.getByRole("button", { name: "Light it for 450 coins" }).click();
  await expect(page).toHaveURL(/#\/ferry\/end$/);
  await expect(page.getByRole("heading", { name: "All the lamps are lit" })).toBeFocused();
  for (const part of ENDING) await expect(page.locator(".lf-end")).toContainText(part);
  expect(await page.locator(".lf-end .lf-fig").evaluateAll((all) => all.map((el) => el.dataset.who).sort())).toEqual(Object.values(REGULARS).map(({ kind }) => kind).sort()); // everybody came
  await page.getByRole("link", { name: "Back to the quay" }).click();
  await expect(page.locator(".lf-estuary")).toContainText("8 of 8 lamps lit");
  await expect(page.getByRole("navigation", { name: "The estuary" }).getByRole("link")).toHaveCount(9);
  await page.locator(".lf-estuary > .button").click();
  await expect(page.locator(".lf-end")).toBeVisible();
  await page.goto("./#/ferry/light");
  await page.getByRole("link", { name: "Sail from here" }).click();
  await expect(go(page)).toHaveText("Let them aboard");
});

test("a phone that can't save a lit lamp says so, and keeps the coins", async ({ page }) => {
  await seed(page, { done: DONE, earned: 130 });
  await page.goto("./#/ferry/mill");
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new Error("full"); }; });
  await page.getByRole("button", { name: "Light it for 100 coins" }).click();
  await expect(page.getByRole("alert")).toContainText("Your coins are safe.");
  await expect(page.getByRole("button", { name: "Light it for 100 coins" })).toBeEnabled();
});

test("each boat shows what it hasn't got, and a cat its own seat", async ({ page }) => {
  await seed(page);
  const lit = { done: LAMPS.map((from) => ({ from, seed: 5, pays: [1, 2, 3] })), earned: 2200, lit: LAMPS };
  const show = async (from, g) => { await page.goto("./#/ferry"); await write(page, { ...lit, night: { from, seed: g.seed, moves: g.moves } }); await page.goto("./#/ferry/night"); await expect(go(page)).toBeVisible(); };
  await show("rock", night(5, "rock"));
  await expect(game(page).locator(".lf-seat")).toHaveCount(14);
  await expect(game(page).locator(".lf-gap .lf-mast")).toHaveCount(1);
  await show("eel", night(5, "eel"));
  await expect(boxes(page)).toHaveText(["leak", "", "", "sinks"]);
  await show("fair", night(5, "fair"));
  await expect(game(page).locator(".lf-leans")).toHaveText("Leans 3 right, safe up to 6");
  const { guest } = busiest("isle");
  await show("isle", guest);
  await expect(game(page).locator(".lf-gap")).toHaveCount(3);
  const free = game(page).locator(".lf-seat--free:not(:disabled)");
  await expect(free).toHaveCount(1);
  await expect(free).toHaveAttribute("data-key", `s-${seatsOf(places(guest.boat, "cat")[0])[0]}`);
});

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

test("the names on the map can be read in every look", async ({ page }) => {
  await seed(page, { done: DONE, lit: ["mill"], earned: 500 });
  await page.goto("./#/ferry");
  await expect(page.locator(".lf-map")).toBeVisible();
  const ratios = await page.evaluate((looks) => looks.flatMap((id) => {
    const map = document.querySelector(".lf-map");
    map.dataset.look = id;
    const light = (css) => { const [r, g, b] = css.match(/[\d.]+/g).slice(0, 3).map((v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    return [...map.querySelectorAll("strong")].map((el) => { const s = getComputedStyle(el); const [a, b] = [light(s.color), light(s.backgroundColor)].sort((x, y) => y - x); return (a + 0.05) / (b + 0.05); });
  }), LOOKS);
  expect(ratios).toHaveLength(12);
  expect(Math.min(...ratios)).toBeGreaterThan(4.5);
});

// A shape no rule colours is filled black by the browser. Until 1.65.0 the lines along the
// boat in the pictures were, in every look.
test("nothing in the pictures is left black for want of a colour", async ({ page }) => {
  await seed(page, { done: DONE, lit: LAMPS, earned: 4900, fits: FITS, fit: "stove" });
  const bare = async () => page.evaluate((looks) => {
    const all = [...document.querySelectorAll(".lf-art")].map((art) => [art, art.dataset.look]);
    const found = looks.flatMap((look) => {
      for (const [art] of all) art.dataset.look = look;
      return all.flatMap(([art]) => [...art.querySelectorAll("path, circle, ellipse, rect, polygon")])
        .filter((el) => !el.closest("mask, defs, clipPath, pattern") && el.checkVisibility({ opacityProperty: true }) && getComputedStyle(el).fill === "rgb(0, 0, 0)")
        .map((el) => `${look}: ${el.closest("[data-who]")?.dataset.who ?? ""} ${el.getAttribute("class") ?? el.outerHTML.slice(0, 80)}`);
    });
    for (const [art, look] of all) if (look) art.dataset.look = look; else delete art.dataset.look;
    return [...new Set(found)];
  }, LOOKS);
  for (const at of ["", "/boat", "/end", ...LAMPS.map((id) => `/${id}`)]) {
    await page.goto(`./#/ferry${at}`);
    await expect(page.locator(".lf-art svg").first()).toBeVisible();
    expect(await bare(), at).toEqual([]);
  }
});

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
  expect(Object.keys(JSON.parse(await readFile(await download.path(), "utf8")).data.ferry).sort()).toEqual(["daily", "done", "earned", "fit", "fits", "lit", "night", "told"]);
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
  // So is a lamp being lit.
  await write(page, { ...at(DIP), done: DONE, earned: 130 });
  await page.goto("./#/ferry/mill");
  const quiet = await heard();
  await page.getByRole("button", { name: "Light it for 100 coins" }).click();
  await more(quiet + 5);

  await page.goto("./#/ferry");
  await still();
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
