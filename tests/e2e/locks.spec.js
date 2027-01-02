import { readFile } from "node:fs/promises";
import { test, expect } from "@playwright/test";
import { keys, lockOf, numberOf, textOf, tryOf } from "../../app/locks/rules.js";
import { fairOf } from "../../app/locks/fair.js";
import { toCode, toReply } from "../../app/locks/code.js";
import { LEARN, dayLock } from "../../app/locks/more.js";
import { pinText, said } from "../../app/locks/words.js";

const problems = new WeakMap();
const fetched = new WeakMap();
function listen(page) {
  const [found, files] = [[], []];
  problems.set(page, found);
  fetched.set(page, files);
  page.on("pageerror", (error) => found.push(error.message));
  page.on("console", (m) => { if (m.type() === "error" || /Content Security Policy/i.test(m.text())) found.push(m.text()); });
  page.on("request", (r) => { if (/\/locks\/(?!save\.js|rules\.js)/.test(r.url()) && !r.serviceWorker()) files.push(r.url()); });
}
test.beforeEach(({ page }) => listen(page));
test.afterEach(({ page }) => { expect(problems.get(page), "page errors, console errors or CSP violations").toEqual([]); });

const KEY = "pocket-locks-v1";
const PREVIEW = "pocket-locks-preview-v1";
const WIDE = '"DejaVu Sans", "Verdana", sans-serif'; // wider letters than any phone's
const way = (n) => textOf(keys(lockOf(n))[0]);
function ending(n, how, so = "") {
  for (let p = 1; p <= lockOf(n).pins; p++) {
    if (so.includes(String(p))) continue;
    const { end } = tryOf(lockOf(n), so + p);
    const found = end === how ? so + p : end ? null : ending(n, how, so + p);
    if (found) return found;
  }
  return null;
}
const play = (n, as, tries, more = {}) => ({ n, as, tries, now: "", gave: false, ...more });
const MINE = [numberOf({ pins: 5, parts: [["rod", 1, 3], ["stop", 4, 0], ["spring", 2], ["false", 0, 1]] }), numberOf({ pins: 4, parts: [["rod", 0, 1], ["spring", 2]] }), LEARN[4]];
const THEIRS = [20001, 30001, 41633].map((n) => { let m = n; while (!fairOf(m) || lockOf(m).parts.length < 4) m++; return m; });
const SHELF = MINE.map((n) => ({ n, way: way(n) }));

// A save, once: a reload keeps what the page wrote. The preview is on.
const seed = (page, save = {}) => page.addInitScript(([key, preview, text]) => {
  if (sessionStorage.getItem("seeded")) return;
  sessionStorage.setItem("seeded", "1");
  localStorage.setItem(preview, "on");
  localStorage.setItem(key, text);
}, [KEY, PREVIEW, JSON.stringify(save)]);
const saved = (page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), KEY);
const view = (page) => page.locator('[data-view="locks"]');
const game = (page) => page.locator("#locks");
const pin = (page, p) => game(page).locator(`.lk-slot[data-key="pin-${p}"]`);
const news = (page) => game(page).locator(".lk-news");
const rows = (page) => game(page).locator(".lk-tries li");
// As somebody would tap it. After a slip, it waits until the pins can be pressed again.
async function tap(page, text) {
  for (const p of text) await pin(page, p).click();
}
const settle = (page) => expect(game(page).locator(".lk-slot.is-dropping")).toHaveCount(0);
const paste = async (page, text) => { await page.locator("#lk-paste").fill(text); await view(page).getByRole("button", { name: "Open it" }).click(); };
const message = (page, i = 0) => view(page).getByRole("textbox", { name: "The message" }).nth(i).inputValue();

test("it's a preview: off until it's switched on in Settings, and fetched when it's opened", async ({ page }) => {
  await page.goto("./#/games");
  await expect(page.locator("#locks-card")).toBeHidden();
  await page.goto("./#/locks");
  await expect(page.locator('[data-view="home"]')).toBeVisible();
  await page.goto("./#/settings");
  const box = page.getByRole("checkbox", { name: "Locksmiths" });
  await expect(box).not.toBeChecked();
  await box.check();
  await page.reload();
  await expect(box).toBeChecked();
  await page.locator('[data-tab="play"]').click();
  expect(fetched.get(page)).toEqual([]);
  await page.locator(".game-card", { hasText: "Locksmiths" }).click();
  await expect(page.getByRole("heading", { name: "Locksmiths", exact: true })).toBeVisible();
  await expect(page.locator('[data-tab="play"]')).toHaveAttribute("aria-current", "page");
  expect(fetched.get(page).length).toBeGreaterThan(8);
  // Nowhere that isn't there.
  for (const gone of ["more", "swap-4", "watch-1-1", "for-9-1", "learn-7", "seen", "toString", "send-1"]) {
    await page.goto(`./#/locks/${gone}`);
    await expect(page, gone).toHaveURL(/#\/locks$/);
  }
  // Switched off, it's gone, and what was done in it isn't.
  await page.goto("./#/locks/learn-1");
  await tap(page, way(LEARN[0]));
  await page.goto("./#/settings");
  await box.uncheck();
  await page.goto("./#/games");
  await expect(page.locator("#locks-card")).toBeHidden();
  expect((await saved(page)).plays).toHaveLength(1);
});

test("a slip can't be missed: what fell is marked, it's said, and it's still there after a reload", async ({ page }) => {
  const n = LEARN[3];
  const slip = ending(n, "fell");
  const out = tryOf(lockOf(n), slip);
  await seed(page);
  await page.goto("./#/locks/learn-4");
  await expect(news(page)).toContainText("Press any pin to start");
  await tap(page, slip);
  const words = `${said(out, slip.at(-1) - 1, 5)} They all dropped.`;
  await expect(news(page)).toHaveText(words);
  // Somebody tapping on doesn't begin the next try by accident.
  for (const p of "123") await pin(page, p).click();
  await settle(page);
  expect((await saved(page)).plays[0]).toMatchObject({ tries: [slip], now: "" });
  for (const again of [false, true]) {
    if (again) await page.reload();
    await expect(news(page)).toHaveText(words);
    await expect(news(page)).toHaveClass(/is-slip/);
    await expect(pin(page, out.fell[0] + 1).locator(".lk-tag")).toHaveText("fell");
    await expect(pin(page, slip.at(-1)).locator(".lk-tag")).toHaveText("pressed");
    await expect(game(page).locator(".is-up")).toHaveCount(0);
    await expect(rows(page)).toHaveText([`Try 1${slip}${pinText(out.fell)} fell`]);
    await expect(game(page).locator(".lk-count")).toHaveText(`Try 2Fair number ${fairOf(n)}`);
  }
  // The next press clears it away, and a half-done try is kept as well.
  await tap(page, way(n).slice(0, 2));
  await expect(game(page).locator(".lk-tag").filter({ visible: true })).toHaveCount(0);
  await page.reload();
  await expect(game(page).locator(".is-up")).toHaveCount(2);
  await pin(page, way(n)[0]).click();
  await expect(news(page)).toHaveText(`${way(n)[0]} is already up.`);
});

test("the six to learn on, by tapping: stuck, still shut, open, and on to the next", async ({ page }) => {
  await seed(page);
  await page.goto("./#/locks");
  await view(page).locator(".lk-six a").first().click();
  const stuck = ending(LEARN[0], "stuck");
  await tap(page, stuck);
  await expect(news(page)).toContainText(`${stuck.at(-1)} wouldn’t move.`);
  await expect(pin(page, stuck.at(-1)).locator(".lk-tag")).toHaveText("stuck");
  await settle(page);
  await tap(page, way(LEARN[0]));
  await expect(news(page)).toContainText("Open in 2 tries, right on the fair number.");
  await expect(game(page).locator(".lk-in svg")).toHaveAttribute("aria-label", /^Inside the lock: \d knocks \d down, \d waits for \d$/);
  await expect(game(page).locator(".lk-plate")).toBeHidden();
  await game(page).getByRole("link", { name: "Next lock" }).click();
  await expect(page).toHaveURL(/learn-2$/);
  await expect(game(page).locator(".lk-part[aria-pressed=true]")).toHaveText("Spring"); // what's new in it
  await game(page).getByRole("button", { name: "Stop", exact: true }).click();
  await expect(game(page).locator(".lk-what")).toHaveText("One pin won’t move until a certain other pin is up.");
  await page.goto("./#/locks/learn-3");
  await tap(page, ending(LEARN[2], "shut"));
  await expect(news(page)).toHaveText("All four up, and still shut. One of them isn’t really holding.");
  await settle(page);
  // With keys as well, and the pins say they're up.
  await page.keyboard.press(way(LEARN[2])[0]);
  await expect(pin(page, way(LEARN[2])[0])).toHaveAttribute("aria-label", `Pin ${way(LEARN[2])[0]}, up`);
  await game(page).getByRole("link", { name: "Leave the lock" }).click();
  await expect(view(page).locator(".lk-six a")).toHaveText(["12 tries", "2", "3begun", "4", "5", "6"]);
});

test("giving up asks first, and is only offered after a couple of tries", async ({ page }) => {
  const slip = ending(LEARN[1], "fell");
  await seed(page, { plays: [play(LEARN[1], "learn", [slip])] });
  await page.goto("./#/locks/learn-2");
  const give = game(page).getByRole("button", { name: "Give up and look inside" });
  await expect(give).toHaveCount(0);
  await tap(page, slip);
  await give.click();
  await game(page).getByRole("button", { name: "Keep trying" }).click();
  await give.click();
  await game(page).getByRole("button", { name: "Take it off" }).click();
  await expect(news(page)).toContainText(/^One way in was( \d){4}\. /);
  await page.reload();
  await expect(game(page).locator(".lk-in")).toBeVisible();
  await expect(game(page).locator(".lk-count")).toContainText("Lid off");
});

test("the bench: says at once what can't be opened, and nothing is sent until its maker has opened it", async ({ page }) => {
  await seed(page);
  await page.goto("./#/locks/bench");
  const part = (name) => game(page).locator(".lk-tray button", { hasText: name });
  const at = (p) => game(page).getByRole("button", { name: `Pin ${p}`, exact: true }).click();
  const ask = game(page).getByRole("status");
  await expect(news(page)).toHaveText("Fit at least two parts. Any of them can be left out.");
  await expect(ask).toHaveText("Rod: tap the pin that does the knocking.");
  await at(2);
  await expect(ask).toHaveText("Now the pin that 2 knocks down.");
  await at(2);
  await expect(ask).toHaveText("It needs two different pins.");
  await at(4);
  await expect(part("Rod")).toContainText("2 knocks 4 down");
  // A stop the other way about: 4 up first, and then knocked down. No order does that.
  await at(2);
  await at(4);
  await expect(news(page)).toHaveText("Nobody could ever open this one. Move something.");
  await expect(game(page).getByRole("button", { name: "It has to open first" })).toBeDisabled();
  await part("Stop").click();
  await at(5);
  await at(1);
  await expect(news(page)).toHaveText(/^Fair number \d\. It opens in \d+ different orders\.$/);
  await part("Spring").click();
  await at(3);
  await at(1);
  await at(2);
  await expect(news(page)).toHaveText(`Fair number ${fairOf(MINE[0])}. It opens in ${keys(lockOf(MINE[0])).length} different orders.`);
  // It's still there after a reload, and a part can be taken out and put back.
  await page.reload();
  expect((await saved(page)).bench).toBe(MINE[0]);
  await part("Spring").click();
  await game(page).getByRole("button", { name: "Take it out" }).click();
  await expect(part("Spring")).toContainText("left out");
  await at(3);
  // Opening it, with a slip that isn't counted.
  await game(page).getByRole("button", { name: "Now open it yourself" }).click();
  await tap(page, ending(MINE[0], "fell"));
  await expect(news(page)).toHaveClass(/is-slip/);
  await settle(page);
  expect((await saved(page)).shelf).toEqual([]);
  await tap(page, way(MINE[0]));
  await expect(news(page)).toHaveText("It opens, so it’s on your shelf and ready to send.");
  expect((await saved(page)).shelf).toEqual([{ n: MINE[0], way: way(MINE[0]) }]);
  await game(page).getByRole("link", { name: "Go to the shelf" }).click();
  await expect(view(page).getByRole("checkbox")).toBeChecked();
  await expect(view(page).getByRole("button", { name: "Send this lock" })).toBeEnabled();
  // With fewer pins, whatever was on the one that's gone comes off.
  await page.goto("./#/locks/bench");
  await game(page).getByRole("button", { name: "Four pins" }).click();
  await expect(part("Stop")).toContainText("left out");
  await expect(part("Rod")).toContainText("2 knocks 4 down");
});

test("a swap between two phones, from the shelf to the last reply", async ({ page, browser, baseURL }, info) => {
  test.slow();
  const other = await (await browser.newContext({ ...info.project.use, baseURL })).newPage();
  listen(other);
  await seed(page, { shelf: SHELF });
  await seed(other, { shelf: THEIRS.map((n) => ({ n, way: way(n) })) });
  // I choose three and send them.
  await page.goto("./#/locks/shelf");
  await expect(view(page).getByRole("button", { name: "Choose some to send" })).toBeDisabled();
  for (const box of await view(page).getByRole("checkbox").all()) await box.check();
  await view(page).getByRole("button", { name: "Send these three" }).click();
  await expect(view(page).locator(".view__lead")).toHaveText("Waiting for their locks, and for how they got on with yours.");
  // They paste the whole message, and open them one after another.
  await other.goto("./#/locks/post");
  await paste(other, await message(page));
  await expect(view(other).locator(".view__lead")).toHaveText("Three locks to open.");
  const mine = (await saved(page)).swaps[0].mine;
  expect((await saved(other)).swaps[0].theirs).toEqual(mine);
  await view(other).getByRole("link", { name: "Crack it" }).first().click();
  const slip = ending(mine[0], "fell");
  await tap(other, slip);
  await settle(other);
  for (const [i, n] of mine.entries()) {
    await expect(game(other).locator(".lk-top__name")).toHaveText(`Their lock ${i + 1}`);
    await tap(other, way(n));
    await game(other).getByRole("link", { name: i < 2 ? "Their next lock" : "Back to the swap" }).click();
  }
  await expect(view(other).locator(".view__lead")).toHaveText("You took 4 tries. Send some back.");
  // As many back as came.
  const reply = await message(other);
  expect(reply).toMatch(/^Your three locks: open in 2, open in 1 and open in 1\. /);
  await view(other).getByRole("link", { name: "Choose from your shelf" }).click();
  await view(other).getByRole("checkbox").first().check();
  await expect(view(other).getByRole("button", { name: "Choose three" })).toBeDisabled();
  for (const box of (await view(other).getByRole("checkbox").all()).slice(1)) await box.check();
  await view(other).getByRole("button", { name: "Send these three" }).click();
  // Both messages at once, as somebody might copy them.
  await paste(page, `${reply}\n\n${await message(other, 1)}`);
  await expect(view(page).getByText("Three locks came")).toBeVisible();
  await view(page).getByRole("button", { name: /^Yes, the three I sent/ }).click();
  await expect(view(page).locator(".lk-score")).toHaveText("You–not done yetThem4tries");
  // I do worse, with one given up on.
  const theirs = (await saved(page)).swaps[0].theirs;
  await page.goto("./#/locks/for-1-1");
  const stuck = ending(theirs[0], "stuck");
  for (let i = 0; i < 6; i++) { await expect(game(page).getByRole("button", { name: "Give up and look inside" })).toHaveCount(0); await tap(page, stuck); await settle(page); }
  await game(page).getByRole("button", { name: "Give up and look inside" }).click();
  await expect(game(page).locator(".lk-sure")).toContainText("Giving up counts as five more tries.");
  await game(page).getByRole("button", { name: "Take it off" }).click();
  for (const n of theirs.slice(1)) { await game(page).getByRole("link", { name: "Their next lock" }).click(); await tap(page, way(n)); }
  await game(page).getByRole("link", { name: "Back to the swap" }).click();
  await expect(view(page).locator(".view__lead")).toHaveText("You took 13 and they took 4, so they won.");
  await paste(other, await message(page));
  await expect(view(other).locator(".view__lead")).toHaveText("You took 4 and they took 13, so you won.");
  // Pasting the same thing again changes nothing.
  const before = await saved(page);
  await paste(page, reply);
  expect(await saved(page)).toEqual(before);
  // And I watch what they did to my lock.
  await view(page).getByRole("link", { name: "Watch" }).first().click();
  await expect(game(page).locator(".lk-top__name")).toHaveText("Their go at lock 1");
  await expect(news(page)).toHaveClass(/is-slip/, { timeout: 8000 });
  await expect(game(page).getByRole("button", { name: "Try 2" })).toHaveAttribute("aria-current", "true", { timeout: 8000 });
  await expect(news(page)).toHaveText("Open in 2 tries.", { timeout: 8000 });
  await game(page).getByRole("button", { name: "Watch it again" }).click();
  await game(page).getByRole("button", { name: "Pause" }).click();
  await expect(news(page)).toHaveText("Try 1 of 2.");
  expect(problems.get(other)).toEqual([]);
  await other.context().close();
});

test("a message that can't be used says why, and changes nothing", async ({ page }) => {
  await seed(page, { shelf: SHELF, plays: [play(LEARN[5], "learn", [way(LEARN[5])])] });
  await page.goto("./#/locks/post");
  const says = view(page).locator("form [role=status]");
  const before = await saved(page);
  const code = toCode(THEIRS[0]);
  const wrong = code.slice(0, -1) + (code.endsWith("A") ? "B" : "A");
  for (const [text, want] of [
    ["", "There’s no lock in that message."],
    ["See you at SIX", "There’s no lock in that message."],
    [`Here: ${wrong}`, "There’s a letter or number wrong in that code."],
    [toCode(MINE[0]), "You built that lock."],
    [toReply(THEIRS[0], [way(THEIRS[0])]), "a lock you haven’t opened"],
  ]) {
    await paste(page, text);
    await expect(says).toContainText(want);
    expect(await saved(page)).toEqual(before);
  }
  // A go at a lock that I've opened too can be watched, and isn't kept.
  await paste(page, toReply(LEARN[5], [ending(LEARN[5], "fell"), way(LEARN[5])]));
  await expect(game(page).locator(".lk-top__name")).toHaveText("Somebody’s go");
  expect(await saved(page)).toEqual(before);
  await game(page).getByRole("link", { name: "Stop watching" }).click();
  await expect(game(page)).toBeHidden(); // the page behind it is drawn again first
  // The good half of a message is used.
  await paste(page, `${wrong} ${toCode(THEIRS[1])}`);
  await expect(view(page).getByText("One of the codes in that message was broken, so it was left out.")).toBeVisible();
  expect((await saved(page)).swaps).toMatchObject([{ theirs: [THEIRS[1]], mine: [] }]);
  // Clearing a swap away asks first.
  await view(page).getByRole("button", { name: "Clear this swap away" }).click();
  await view(page).getByRole("button", { name: "Keep it" }).click();
  await view(page).getByRole("button", { name: "Clear this swap away" }).click();
  await view(page).getByRole("button", { name: "Clear it away" }).click();
  await expect(page).toHaveURL(/post$/);
  expect(await saved(page)).toMatchObject({ swaps: [], shelf: SHELF });
});

test("copying a message, and pasting one, go through the phone's clipboard", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await seed(page, { shelf: SHELF });
  await page.goto("./#/locks/shelf");
  await view(page).getByRole("checkbox").first().check();
  await view(page).getByRole("button", { name: "Send this lock" }).click();
  await view(page).getByRole("button", { name: "Copy the message" }).click();
  await expect(view(page).getByText("Copied. Paste it into a message.")).toBeVisible();
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toBe(await message(page));
  expect(text).toMatch(/^One lock for you to crack\. Copy this whole message and paste it into Locksmiths, in Pocket\.\n\w{3}-\w{3}$/);
  await page.evaluate((t) => navigator.clipboard.writeText(t), `Yours! ${toCode(THEIRS[0])}`);
  await view(page).getByRole("button", { name: "Paste", exact: true }).click();
  await view(page).getByRole("button", { name: "No, it’s a new swap" }).click();
  await expect(view(page).locator(".view__lead")).toHaveText("One lock to open.");
});

test("the lock of the day is the date's, has one go, and can be told about", async ({ page }) => {
  await page.clock.install({ time: new Date("2027-01-04T12:00:00") });
  await seed(page);
  await page.goto("./#/locks");
  await view(page).getByRole("link", { name: "Open today’s lock" }).click();
  const n = dayLock(Date.parse("2027-01-04T00:00:00Z") / 864e5);
  await tap(page, way(n));
  await expect(news(page)).toContainText("Open in 1 try, better than the fair number.");
  expect(await game(page).getByRole("textbox").inputValue()).toBe(`Lock of the day, 4 January 2027: open in 1 try, fair number ${fairOf(n)}. Once you’ve done it too, paste this into Locksmiths to watch me.\n${toReply(n, [way(n)])}`);
  await game(page).getByRole("link", { name: "Back to Locksmiths" }).click();
  await expect(view(page).getByText("There’ll be another tomorrow.")).toBeVisible();
  await view(page).getByRole("link", { name: "See how it went" }).click();
  await expect(game(page).locator(".lk-in")).toBeVisible();
  await page.clock.setSystemTime(new Date("2027-01-05T08:00:00"));
  await page.goto("./#/locks");
  await expect(view(page).getByRole("link", { name: "Open today’s lock" })).toBeVisible();
  expect((await saved(page)).plays).toEqual([play(n, "day", [way(n)], { day: "2027-01-04" })]);
});

test("made-up locks go on for as long as anybody likes, and add up", async ({ page }) => {
  await seed(page);
  await page.goto("./#/locks");
  await view(page).getByRole("button", { name: "Four pins" }).click();
  const last = async () => (await saved(page)).plays.at(-1).n;
  const first = await last();
  await tap(page, way(first)[0]);
  await game(page).getByRole("link", { name: "Leave the lock" }).click();
  await view(page).getByRole("link", { name: "Go on with it" }).click();
  await tap(page, way(first).slice(1));
  await game(page).getByRole("button", { name: "Another lock" }).click();
  const second = await last();
  expect(second).not.toBe(first);
  expect(lockOf(second).pins).toBe(4);
  await expect(rows(page)).toHaveCount(0);
  await tap(page, way(second));
  await game(page).getByRole("link", { name: "Leave the lock" }).click();
  await expect(view(page).getByText(`You’ve opened 2, in 2 tries. Their fair numbers add up to ${fairOf(first) + fairOf(second)}.`)).toBeVisible();
});

test("a backup carries it, an older one leaves it alone, and a reset clears it and the preview", async ({ page }) => {
  const kept = { plays: [play(LEARN[0], "learn", [way(LEARN[0])])], bench: MINE[0], shelf: SHELF, swaps: [{ id: 2, day: "2027-01-01", mine: [MINE[0]], theirs: THEIRS, back: [{ tries: [way(MINE[0])], gave: false }] }] };
  await seed(page, kept);
  await page.goto("./#/settings");
  const [download] = await Promise.all([page.waitForEvent("download"), page.locator("#export-data").click()]);
  const text = await readFile(await download.path(), "utf8");
  expect(JSON.parse(text)).toMatchObject({ version: 55, data: { locks: kept } });
  expect(text).not.toMatch(/preview/);
  const restore = (body) => page.locator("#import-file").setInputFiles({ name: "b.json", mimeType: "application/json", buffer: Buffer.from(body) });
  await restore(JSON.stringify({ format: "pocket-backup", version: 48, data: { preferences: {} } }));
  await expect(page.locator("#toast")).toHaveText("Backup imported.");
  expect(await saved(page)).toEqual(kept);
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Reset app" }).click();
  await expect(page.locator("#toast")).toHaveText("Pocket was reset.");
  expect(await saved(page)).toBeNull();
  await expect(page.getByRole("checkbox", { name: "Locksmiths" })).not.toBeChecked();
  await restore(text);
  await expect(page.locator("#toast")).toHaveText("Backup imported.");
  expect(await saved(page)).toEqual(kept);
});

for (const [width, height, theme] of [[320, 568, "dark"], [393, 659, "light"], [659, 393, "dark"]]) {
  test(`every screen fits at ${width} by ${height}, with room for a thumb`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.addInitScript((t) => localStorage.setItem("pocket-preferences-v1", JSON.stringify({ theme: t })), theme);
    const went = { tries: [ending(MINE[0], "fell"), way(MINE[0])], gave: false };
    await seed(page, {
      shelf: SHELF, bench: MINE[0],
      plays: [play(LEARN[2], "learn", [ending(LEARN[2], "fell"), ending(LEARN[2], "shut")]), play(LEARN[3], "learn", [way(LEARN[3])]), ...THEIRS.map((n) => play(n, "post", [ending(n, "stuck"), way(n)]))],
      swaps: [{ id: 1, day: "2027-01-01", mine: [MINE[0], MINE[1]], theirs: THEIRS, back: [went, null] }, { id: 2, day: "2027-01-02", mine: [], theirs: THEIRS.slice(0, 1), back: [] }],
    });
    for (const route of ["", "learn-1", "learn-3", "learn-4", "day", "bench", "shelf", "post", "swap-1", "send-2", "for-1-1", "watch-1-1"]) {
      await page.goto(`./#/locks${route ? `/${route}` : ""}`);
      await expect(route && !/^(shelf|post|swap|send)/.test(route) ? game(page).locator(".lk-body") : view(page).locator(".view__title")).toBeVisible();
      await page.evaluate((wide) => { document.body.style.fontFamily = wide; }, WIDE);
      const { over, small } = await page.evaluate(() => {
        const box = document.querySelector("#locks").hidden ? document.documentElement : document.querySelector("#locks .lk-body");
        const all = [...document.querySelectorAll('#locks :is(a, button), [data-view="locks"] :is(a, button, li label)')].map((n) => [n, n.getBoundingClientRect()]).filter(([, r]) => r.height);
        return { over: box.scrollWidth - box.clientWidth, small: all.filter(([n, r]) => r.height < 43.5 || (r.width < 43.5 && !n.matches(".view__back a"))).map(([n, r]) => `${n.textContent} ${Math.round(r.width)} by ${Math.round(r.height)}`) };
      });
      expect({ route, over, small }).toEqual({ route, over: 0, small: [] });
    }
    // On a phone held upright, the lock and what it says are in sight together.
    if (height > width) {
      await page.goto("./#/locks/learn-3");
      for (const part of [".lk-plate", ".lk-news"]) expect(await game(page).locator(part).evaluate((n) => n.getBoundingClientRect().bottom <= innerHeight)).toBe(true);
    }
  });
}
