import { readFile } from "node:fs/promises";
import { test, expect } from "@playwright/test";
import { CONTENT } from "../../app/palimpsest/content/index.js";
import { measure, stand, WIDE } from "../../scripts/palimpsest-measure.mjs";
import { poses, starter } from "../../scripts/palimpsest-paper.mjs";
import { apply, changeCost, newExpedition, options, readAction } from "../../app/palimpsest/engine/expedition.js";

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
  page.on("request", (r) => { if (r.url().includes("/palimpsest/") && !r.serviceWorker()) files.push(r.url()); });
});
test.afterEach(async ({ page }) => {
  expect(problems.get(page), "page errors, console errors or CSP violations").toEqual([]);
});

const RUN = "pocket-palimpsest-run-v1";
const preview = (page, run = null) => page.addInitScript(([key, save]) => {
  if (sessionStorage.getItem("seeded")) return;
  sessionStorage.setItem("seeded", "1");
  if (save) localStorage.setItem(key, JSON.stringify(save));
}, [RUN, run && { ...run, open: true }]);
const saved = (page) => page.evaluate((key) => { const s = JSON.parse(localStorage.getItem(key)); if (s) delete s.open; return s; }, RUN);
const game = (page) => page.locator("#palimpsest");
const card = (page, slot) => game(page).locator(`[data-slot="${slot}"]`);
const lay = (page) => game(page).getByRole("button", { name: /^Lay/ });
// Phones' fonts differ in width; this one is wider than most.
const settle = (page) => page.waitForTimeout(380); // see SETTLE in ui/expedition.js

const fresh = (over = {}) => ({ ...newExpedition(CONTENT, { seed: "K7M2QX" }), ...over });
// The example expedition's cabinet (docs/palimpsest/4-example-expedition.md).
// All ten rooms that fit together, legally laid.
const everyRoom = () => {
  const run = example();
  const laid = [["furnace", 1, 0], ["crossing", 2, 1], ["refectory", 3, 0], ["records", 2, 2], ["lodge", 1, 3], ["laboratory", 0, 4], ["dynamo", 4, 2], ["darkroom", 4, 5], ["passage", 0, 2], ["drawing", 2, 5]].map(([plate, x, y]) => ({ plate, at: [x, y], turn: 0 }));
  const rest = [...run.tray, ...run.cabinet];
  for (const { plate } of laid) rest.splice(rest.indexOf(plate), 1);
  return { ...run, tray: rest.slice(0, 3), cabinet: rest.slice(3), sheets: { 1941: [...run.sheets[1941], ...laid] } };
};
const example = () => fresh({ tray: ["passage", "furnace", "darkroom"], cabinet: ["crossing", "crossing", "laboratory", "passage", "passage", "lodge", "refectory", "records", "drawing", "passage", "crossing", "dynamo"] });

test("the Play tab lists every game, and this one's files load only when it's opened", async ({ page }) => {
  await page.goto("./");
  await page.locator('[data-tab="play"]').click();
  await expect(page.getByRole("heading", { name: "Games", level: 2 })).toBeVisible();
  await expect(page.locator(".game-card__name").filter({ visible: true })).toHaveText(["Stash & Dash", "Lattice", "Fold", "The Palimpsest", "Quiet Hours", "Stopover", "Last Ferry"]);
  for (const [name, id] of [["Stash & Dash", "play"], ["Lattice", "lattice"], ["Fold", "fold"]]) {
    await page.locator(".game-card", { hasText: name }).click();
    await expect(page.locator(`#${id}-title`)).toBeVisible();
    await expect(page.locator('[data-tab="play"]')).toHaveAttribute("aria-current", "page");
    await page.locator(`[data-view="${id}"]`).getByRole("link", { name: "‹ All games" }).click();
    await expect(page.locator("#games-title")).toBeVisible();
  }
  expect(fetched.get(page)).toEqual([]);
  await page.locator(".game-card", { hasText: "The Palimpsest" }).click();
  await expect(page.locator("#palimpsest-title")).toHaveText("The Palimpsest");
  expect(fetched.get(page).length).toBeGreaterThan(5);
  await expect(page.locator('[data-tab="play"]')).toHaveAttribute("aria-current", "page");
  await page.getByRole("link", { name: "‹ All games" }).click();
  await expect(page.locator("#games-title")).toBeVisible();
});

for (const size of [{ width: 320, height: 568 }, { width: 393, height: 659 }]) {
  test(`the list of games fits at ${size.width}`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.addInitScript(() => { for (const game of ["locks", "opposite"]) localStorage.setItem(`pocket-${game}-preview-v1`, "on"); }); // with the previews' cards as well
    await page.goto("./#/games");
    await expect(page.locator("[data-view=games] a").filter({ visible: true })).toHaveCount(9);
    await page.evaluate((wide) => { document.body.style.fontFamily = wide; }, WIDE);
    expect(await page.evaluate(() => [document.documentElement.scrollWidth - innerWidth, [...document.querySelectorAll("[data-view=games] a")].filter((n) => n.getBoundingClientRect().height < 44).length])).toEqual([0, 0]);
  });
}

test("set out, lay a room by tapping, and see what it will cost first", async ({ page }) => {
  await preview(page, example());
  await page.goto("./#/palimpsest");
  await expect(page).toHaveURL(/#\/palimpsest\/plan$/); // it was on screen when last closed
  await card(page, 1).click();
  await expect(lay(page)).toHaveText("Lay ◇2");
  await expect(game(page).locator(".is-ghost")).toBeVisible();
  await game(page).locator('[data-cell="B1"]').click();
  await expect(game(page).locator(".pal-say")).toContainText("Furnace Room, B1–B2");
  // Tapping the same doorway again turns the plate, as Turn does.
  const say = game(page).locator(".pal-say");
  await card(page, 0).click();
  await expect(say).toContainText(/Passage, .*\(1 of 2\)/);
  await game(page).locator('[data-cell="B1"]').click();
  await expect(say).toContainText("(2 of 2)");
  await game(page).getByRole("button", { name: "Turn" }).click();
  await expect(say).toContainText("(1 of 2)");
  await card(page, 1).click();
  await lay(page).click();
  await expect(game(page).getByRole("img", { name: "18 coherence" })).toBeVisible();
  await expect(game(page).locator(".pal-say")).toContainText("Laid the Furnace Room at B1–B2.");
  await expect(card(page, 0)).toContainText("Darkroom");
  // Tap a standing room to ask about it.
  await game(page).locator('[data-room="1"]').first().click();
  await expect(game(page).locator(".pal-say")).toContainText("Furnace Room, B1–B2");
});

test("a double tap on Lay spends nothing extra", async ({ page }) => {
  await preview(page, example());
  await page.goto("./#/palimpsest/plan");
  await card(page, 1).click();
  await lay(page).dblclick();
  await settle(page);
  expect((await saved(page)).log).toHaveLength(1);
});

test("the example expedition can be played on screen, and every step survives a reload", async ({ page }) => {
  test.setTimeout(60_000);
  await preview(page, example());
  await page.goto("./#/palimpsest/plan");
  let run = example();
  const steps = ["lay 1 furnace B1 0", "lay 1 crossing C2 2", "lay 2 passage C3 0", "lay 0 laboratory D3 1", "slip works", "lay 3 dynamo D2 3"];
  for (const line of steps) {
    const action = readAction(line);
    if (action.type === "slip") {
      await game(page).getByRole("button", { name: "Use a slip" }).click();
      await page.getByRole("dialog").getByRole("button", { name: "Works" }).click();
    } else {
      await card(page, action.slot).click();
      const cell = line.split(" ")[3];
      const plate = run.tray[action.slot];
      // The doorway this lay stands on, and Turn until it is this way round.
      const want = options(CONTENT, run).find((o) => o.plate === plate && o.turn === action.turn && line.includes(` ${String.fromCharCode(65 + o.at[0])}${o.at[1] + 1} `));
      expect(want, line).toBeTruthy();
      const doorway = await game(page).locator("[data-cell]").evaluateAll((all) => all.map((n) => n.dataset.cell));
      const over = want.cells.map(([x, y]) => String.fromCharCode(65 + x) + (y + 1)).find((c) => doorway.includes(c));
      if (!(await game(page).locator(`[data-cell="${over}"].is-on`).count())) await game(page).locator(`[data-cell="${over}"]`).click();
      const name = CONTENT.plates[plate].name;
      for (let i = 0; i < 4; i++) {
        const text = await game(page).locator(".pal-say").innerText();
        if (text.includes(`${name}, ${cell}`) && (await lay(page).innerText()) === `Lay ◇${want.cost}`) break;
        await game(page).getByRole("button", { name: "Turn" }).click();
      }
      await settle(page);
      await lay(page).click();
    }
    run = apply(CONTENT, run, action);
    const now = await saved(page);
    expect(now.coherence, line).toBe(run.coherence);
    expect(now.tray, line).toEqual(run.tray);
    await page.reload();
    await expect(game(page).getByRole("img", { name: `${run.coherence} coherence` })).toBeVisible();
    expect(await saved(page), line).toEqual(now);
  }
  // The dynamo is warm now, and waits for someone to start it.
  await game(page).locator('[data-room="5"]').first().click();
  await expect(game(page).locator(".pal-say")).toContainText("nobody has started it");
  await game(page).getByRole("button", { name: "Go into the Dynamo Room" }).click();
  const touch = (key) => game(page).locator(`[data-touch="${key}"]`);
  await touch("lamp").click();
  await expect(game(page).locator(".pal-say")).toContainText("Dead.");
  await touch("board").press("Enter");
  const board = page.getByRole("dialog", { name: "The switchboard" });
  const flip = (name) => board.getByRole("button", { name: new RegExp(`^${name}`) });
  await flip("Lamps").click();
  await expect(board.locator(".pal-board__say")).toContainText("A blue flash");
  await flip("Field").click();
  await expect(flip("Field")).toHaveAttribute("aria-pressed", "true");
  // Closing the app half way keeps the switches as they are.
  await page.reload();
  await expect(game(page).getByRole("heading", { name: "Dynamo Room" })).toBeVisible();
  await touch("board").click();
  await expect(flip("Field")).toHaveAttribute("aria-pressed", "true");
  await flip("Main").click();
  await expect(flip("Main")).toBeFocused();
  await flip("Lamps").click();
  await page.keyboard.press("Escape");
  await expect(touch("board")).toBeFocused();
  await expect(game(page).locator(".pal-say")).toContainText("Overhead the lamp comes up");
  await touch("lamp").click();
  await expect(game(page).locator(".pal-say")).toContainText("Lit.");
  expect((await page.evaluate(() => JSON.parse(localStorage.getItem("pocket-palimpsest-world-v1")))).solved).toEqual([{ id: "dynamo", number: 1 }]);
  await game(page).getByRole("button", { name: "back to The plan", exact: true }).click();
  await expect(game(page).locator(".pal-say")).toContainText("Dynamo Room");
});

test("the whole game can be played from the list, with the keyboard", async ({ page }) => {
  await preview(page, example());
  await page.goto("./#/palimpsest/plan");
  await game(page).getByRole("button", { name: "Menu" }).press("Enter");
  await page.getByRole("dialog").getByRole("button", { name: "The plan as a list" }).press("Enter");
  const list = page.getByRole("dialog");
  await expect(list).toContainText("Vestibule, C1");
  await list.getByRole("button", { name: /^B1–B2, .*◇2$/ }).first().press("Enter");
  await expect(list).toBeHidden();
  await expect(lay(page)).toBeFocused();
  await lay(page).press("Enter");
  expect((await saved(page)).log).toHaveLength(1);
});

test("a new tray, a slip by number, and a cut doorway", async ({ page }) => {
  await preview(page, example());
  await page.goto("./#/palimpsest/plan");
  await game(page).getByRole("button", { name: "New tray ◇1" }).click();
  await expect(game(page).getByRole("img", { name: "19 coherence" })).toBeVisible();
  await game(page).getByRole("button", { name: "Use a slip" }).click();
  const box = page.getByRole("dialog").getByLabel("Number");
  await box.fill("XIV");
  await box.press("Enter");
  await expect(page.getByRole("alert")).toContainText("no plate with that number");
  await box.fill("v");
  await box.press("Enter");
  await expect(card(page, 3)).toContainText("Dynamo");
  await settle(page);
  // Lay the Dynamo Room, which has a plain wall to cut.
  await card(page, 3).click();
  await lay(page).click();
  await settle(page);
  await game(page).getByRole("button", { name: /^Cut a doorway/ }).click();
  const before = (await saved(page)).coherence;
  await game(page).getByRole("button", { name: "Cut ◇2", exact: true }).click();
  const after = await saved(page);
  expect(after.coherence).toBe(before - 2);
  expect(after.used.cut).toHaveLength(1);
  await expect(game(page).getByRole("button", { name: /^Cut a doorway/ })).toBeDisabled();
});

test("leaving keeps the plan, then the next expedition begins", async ({ page }) => {
  await preview(page, example());
  await page.goto("./#/palimpsest/plan");
  await card(page, 1).click();
  await lay(page).click();
  await game(page).getByRole("button", { name: "Menu" }).click();
  await page.getByRole("button", { name: "Leave" }).click();
  await page.getByRole("button", { name: "Tap again to leave" }).click();
  await expect(game(page).getByRole("heading", { name: "Expedition 1 is over" })).toBeVisible();
  await expect(game(page)).toContainText("1 room laid, ◇ 18 left.");
  await game(page).getByRole("button", { name: "Set out again" }).click();
  await expect(game(page).getByRole("heading", { name: "Expedition 2" })).toBeVisible();
  await game(page).getByRole("button", { name: "Back", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Expedition 2 is under way" })).toBeVisible();
  await page.getByRole("button", { name: /^Expedition 1, 1 room/ }).click();
  await expect(page.getByRole("dialog").locator(".pal-plan")).toBeVisible();
  await page.getByRole("button", { name: "Close" }).click();
  // Away from the plan when it closed, so it opens here again.
  await page.reload();
  await expect(page.getByRole("button", { name: "Resume" })).toBeVisible();
  await expect(game(page)).toBeHidden();
});

test("the first expedition begins with a letter, and says how to lay, go in and leave", async ({ page }) => {
  await preview(page);
  await page.goto("./#/palimpsest");
  await expect(page.getByRole("heading", { name: "Letters" })).toHaveCount(0);
  await page.getByRole("button", { name: "Set out" }).click();
  const letter = page.getByRole("dialog", { name: "A letter from the Trustees" });
  await expect(letter).toContainText("To the Surveyor.");
  await letter.getByRole("button", { name: "Close" }).click();
  expect((await saved(page)).seed).toBe(CONTENT.first);
  const say = game(page).locator(".pal-say");
  const all = () => say.evaluate((n) => n.scrollHeight - n.clientHeight);
  await game(page).evaluate((n, wide) => { n.style.fontFamily = wide; }, WIDE);
  await expect(say).toHaveText("Choose a plate below to see where it could stand.");
  await card(page, 2).click();
  await expect(say).toContainText("Turn it, or tap another doorway. Then lay it.");
  for (const size of [{ width: 320, height: 568 }, { width: 844, height: 390 }, { width: 393, height: 659 }]) {
    await page.setViewportSize(size);
    expect(await all(), `${size.width}`).toBeLessThanOrEqual(0);
  }
  await lay(page).click();
  await settle(page);
  await card(page, 0).click();
  await expect(say).not.toContainText("Then lay it.");
  await game(page).getByRole("button", { name: "Cancel" }).click();
  await expect(say).toHaveText("Tap a room to go in and look around. It stands until you leave.");
  for (let i = 0; i < 2; i++) { await card(page, 1).click(); await lay(page).click(); await settle(page); await card(page, 0).click(); await game(page).getByRole("button", { name: "Cancel" }).click(); }
  await expect(say).toHaveText("Leave from the menu (≡) whenever you like. Your plans are kept.");
  // It is in the journal, and doesn't come again.
  await page.reload();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await game(page).getByRole("button", { name: "Menu" }).click();
  await page.getByRole("button", { name: "Leave" }).click();
  await page.getByRole("button", { name: "Tap again to leave" }).click();
  await game(page).getByRole("button", { name: "Set out again" }).click();
  await expect(game(page).locator(".pal-plan")).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const next = await saved(page);
  expect([next.number, next.seed === CONTENT.first]).toEqual([2, false]);
  await expect(say).toHaveText("Choose a plate, then tap a doorway to move it.");
  await game(page).getByRole("button", { name: "Journal" }).click();
  await expect(page.locator('[data-key="doc:commission"]')).toBeVisible();
});

test("a stuck player hears from the Trustees only if they asked to", async ({ page }) => {
  await preview(page);
  await seedNotes(page, { v: 1, expeditions: 4, plans: [], found: [{ id: "commission", number: 1 }, { id: "stoker-card", number: 1 }] });
  await page.goto("./#/palimpsest");
  const ask = page.getByRole("button", { name: "Let them write" });
  await expect(ask).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator(".pal-letter")).toHaveCount(0);
  await ask.click();
  await expect(ask).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".pal-letter")).toContainText("‘The stoker's card’ is worth reading again. They won't say why.");
  await page.reload();
  await page.locator(".pal-letter").getByRole("button", { name: "Read it again" }).click();
  await expect(page.getByRole("dialog")).toContainText("To whoever has the shovel.");
  await page.getByRole("dialog").getByRole("button", { name: "Close" }).click();
  await ask.click();
  await expect(page.locator(".pal-letter")).toHaveCount(0);
});

test("a damaged expedition closes with a message and the app goes on", async ({ page }) => {
  await preview(page, { ...example(), tray: ["ballroom"] });
  await page.goto("./#/palimpsest");
  await expect(page.getByText("couldn't continue in this version")).toBeVisible();
  await page.getByRole("button", { name: "Set out" }).click();
  await expect(game(page).locator(".pal-plan")).toBeVisible();
});

test("back leaves the plan, and other tabs and games are unharmed", async ({ page }) => {
  await preview(page);
  await page.goto("./#/games");
  await page.getByRole("link", { name: /The Palimpsest/ }).click();
  await page.getByRole("button", { name: "Set out" }).click();
  await expect(game(page).locator(".pal-plan")).toBeVisible();
  await page.goBack();
  await expect(game(page)).toBeHidden();
  await expect(page.getByRole("button", { name: "Resume" })).toBeVisible();
  await page.goBack();
  await expect(page.locator("#games-title")).toBeVisible();
  expect(await page.evaluate(() => getComputedStyle(document.body).overflow)).not.toBe("hidden");
});

test("going back with a paper or the journal open leaves nothing in the way", async ({ page }) => {
  await preview(page);
  await page.goto("./#/games");
  await page.getByRole("link", { name: /The Palimpsest/ }).click();
  await page.getByRole("button", { name: "Set out" }).click();
  await expect(page.getByRole("dialog")).toBeVisible(); // the opening letter
  await page.goBack();
  await page.getByRole("button", { name: "Resume" }).click({ timeout: 3000 });
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.goBack();
  await page.getByRole("button", { name: "Journal" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.goBack();
  await page.locator('[data-tab="settings"]').click({ timeout: 3000 });
  await expect(page.locator("#settings-title")).toBeVisible();
});

test("it opens and plays offline", async ({ page, context }) => {
  await preview(page);
  await page.goto("./");
  await expect(page.locator("#main [data-offline-status]").first()).toHaveText("Ready", { timeout: 15_000 });
  await context.setOffline(true);
  await page.goto("./#/palimpsest");
  await page.reload();
  await page.getByRole("button", { name: "Set out" }).click();
  await expect(game(page).locator(".pal-plan")).toBeVisible();
  await page.reload();
  await expect(game(page).locator(".pal-plan")).toBeVisible();
  await context.setOffline(false);
});

test("a whole turn can be played from a keyboard without losing your place", async ({ page }) => {
  await preview(page, inside(LAST.slice(0, 2), { number: 2, inside: null }));
  await page.goto("./#/palimpsest/plan");
  await expect(card(page, 0)).toBeVisible();
  const at = () => page.evaluate(() => document.activeElement.dataset.slot || document.activeElement.textContent);
  const press = async (button, then) => {
    await button.press("Enter");
    expect(await at()).toMatch(then);
  };
  const named = (name) => game(page).getByRole("button", { name });
  await press(card(page, 1), /^1$/);
  if (await named("Turn").isEnabled()) await press(named("Turn"), /^Turn$/);
  await press(card(page, 1), /^1$/);
  await press(card(page, 2), /^2$/);
  await press(named("Cancel"), /^2$/); // back to the card it was about
  await press(named(/^Cut a doorway/), /^Next wall$/);
  await press(named("Next wall"), /^Next wall$/);
  await press(named("Cancel"), /^Cut/);
  await press(named("New tray"), /^New tray/);
  await press(card(page, 0), /^0$/);
  await page.waitForTimeout(500); // a second press straight after the first is ignored
  await press(lay(page), /^0$/);
});

test("papers follow a larger text size, and still fit", async ({ page }) => {
  await preview(page, inside([["furnace", [1, 0], 0]]));
  await page.goto("./#/palimpsest");
  await game(page).locator('[data-touch="card"]').press("Enter");
  const line = page.locator(".pal-doc p").first();
  const size = () => line.evaluate((n) => parseFloat(getComputedStyle(n).fontSize));
  expect(await size()).toBeGreaterThanOrEqual(16);
  const before = await size();
  await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
  expect(await size()).toBeCloseTo(before * 2, 0);
  await expect(page.getByRole("dialog").getByRole("button", { name: "Close" })).toBeInViewport();
  expect(await page.getByRole("dialog").evaluate((n) => Math.max(...[...n.querySelectorAll("*"), n].map((m) => m.scrollWidth - m.clientWidth).filter((d, i, l) => l.length && d > 0 && Number.isFinite(d)), 0))).toBeLessThanOrEqual(1);
});

test("every room, paper and board opens offline", async ({ page, context }) => {
  test.setTimeout(60_000);
  await page.goto("./");
  await expect(page.locator("#main [data-offline-status]").first()).toHaveText("Ready", { timeout: 15_000 });
  await context.setOffline(true);
  const all = everyRoom();
  const last = inside(LAST);
  await page.evaluate(([key, notes]) => { localStorage.setItem("pocket-palimpsest-notes-v1", JSON.stringify(notes)); localStorage.removeItem(key); }, [RUN, { expeditions: 1, found: Object.keys(CONTENT.documents).map((id) => ({ id, number: 1 })) }]);
  const rooms = [...all.sheets[1941].map(({ plate }, i) => [plate, { ...all, open: true, inside: i }]), ["twelfth", last]];
  expect(rooms.map(([plate]) => plate).sort()).toEqual(Object.keys(CONTENT.scenes).sort());
  await page.goto("./#/palimpsest");
  for (const [plate, save] of rooms) {
    await page.evaluate(([key, value]) => localStorage.setItem(key, JSON.stringify(value)), [RUN, save]);
    await page.reload();
    await expect(game(page).getByRole("heading", { name: CONTENT.plates[plate].name })).toBeVisible();
    await expect(game(page).locator(".pal-scene [data-part]").first()).toBeAttached();
  }
  await game(page).getByRole("button", { name: "Journal" }).click();
  for (const id of ["survey-1941", "survey-whole", "photo-north", "struck-line", "brochure"]) {
    await page.locator(`[data-key="doc:${id}"]`).click();
    await expect(page.locator(".pal-picture")).toBeVisible();
    await page.getByRole("dialog").getByRole("button", { name: "Back" }).click();
  }
  await context.setOffline(false);
});

const importing = (page, version, data) => page.locator("#import-file").setInputFiles({ name: "b.json", mimeType: "application/json", buffer: Buffer.from(typeof data === "string" ? data : JSON.stringify({ format: "pocket-backup", version, data })) });
const stored = (page) => page.evaluate(() => Object.fromEntries(["run", "notes", "world"].map((k) => [k, JSON.parse(localStorage.getItem(`pocket-palimpsest-${k}-v1`))])));

test("a backup carries the game to another phone, and one from before leaves it alone", async ({ page }) => {
  const run = inside(LAST.slice(0, 3), { number: 4, seed: "K7M2QX", inside: null });
  const notes = { v: 1, expeditions: 3, plans: [], found: [{ id: "commission", number: 1 }], notes: [{ id: 1, text: "The drain — “here”", about: null, question: true, number: 2 }], links: [] };
  const world = { v: 1, attested: [{ id: "lodge", number: 2 }], pins: ["lodge"], dry: 0, solved: [{ id: "dynamo", number: 2 }], tools: [{ id: "chisel", number: 3 }], tool: "chisel", letters: true };
  await preview(page, run);
  await seedNotes(page, notes);
  await seedWorld(page, world);
  await page.goto("./#/palimpsest/plan");
  await expect(game(page).locator(".pal-plan")).toBeVisible();
  await page.goto("./#/settings");
  const before = await stored(page);
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Export backup" }).click()]);
  const text = await readFile(await download.path(), "utf8");
  const file = JSON.parse(text);
  expect([file.version, file.data.palimpsest]).toEqual([52, { ...before, bare: null }]);
  // Reset, and put it back: with the game already loaded, it goes on from there.
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Reset app" }).click();
  await expect(page.locator("#toast")).toHaveText("Pocket was reset.");
  expect(await stored(page)).toEqual({ run: null, notes: null, world: null });
  await importing(page, 32, text);
  await expect(page.locator("#toast")).toHaveText("Backup imported.");
  const after = await stored(page);
  expect(after.run).toEqual({ ...before.run, open: false });
  expect([after.world, after.notes.found, after.notes.notes[0].text]).toEqual([world, notes.found, notes.notes[0].text]);
  await page.goto("./#/palimpsest");
  await expect(page.getByText("Expedition 4 is under way")).toBeVisible();
  await page.getByRole("button", { name: "Resume" }).click();
  await expect(game(page).locator(".pal-plan")).toContainText("Crossing");
  // One from before 1.39.0, and one from a phone that never played.
  await page.goto("./#/settings");
  for (const [version, data] of [[26, { preferences: {}, fold: {} }], [28, { preferences: {}, palimpsest: null }]]) {
    await page.evaluate(() => { document.querySelector("#toast").textContent = ""; });
    await importing(page, version, data);
    await expect(page.locator("#toast")).toHaveText("Backup imported.");
    expect((await stored(page)).notes).toEqual(after.notes);
    expect((await stored(page)).world).toEqual(after.world);
  }
  // Damage in a backup is read as strictly as damage in a save.
  await importing(page, 27, { preferences: {}, palimpsest: { run: { ...run, tray: ["ballroom"], open: true }, notes: { expeditions: 3, found: [{ id: "nothing" }, { id: "brochure", number: 2 }] }, world: "x" } });
  await expect.poll(async () => (await stored(page)).notes.found).toEqual([{ id: "brochure", number: 2 }]);
  await page.goto("./#/palimpsest");
  await expect(page.getByText("Expedition 4 couldn't continue in this version")).toBeVisible();
  await expect(page.getByRole("button", { name: "Expedition 4, 3 rooms." })).toBeVisible();
});

test("with no room for this game's part, a backup says so and the other games still get theirs", async ({ page }) => {
  await seedNotes(page, { v: 1, expeditions: 7, plans: [], found: [], notes: [], links: [] });
  await page.goto("./#/lattice");
  await expect(page.locator("#lattice-star-total")).toHaveText("0 / 156");
  await page.goto("./#/settings");
  await page.evaluate(() => {
    const set = Storage.prototype.setItem;
    let refused = false;
    Storage.prototype.setItem = function (k, v) {
      if (k === "pocket-palimpsest-world-v1" && !refused) { refused = true; throw new Error("full"); }
      set.call(this, k, v);
    };
  });
  await importing(page, 27, { preferences: {}, lattice: { levels: { "1-1": { done: true, relic: true, best: 4 } } }, palimpsest: { notes: { expeditions: 2 }, world: {}, run: null } });
  await expect(page.locator("#toast")).toHaveText("The Palimpsest's part couldn't be saved. Storage may be full.");
  expect((await stored(page)).notes.expeditions).toBe(7);
  await page.goto("./#/lattice");
  await expect(page.locator("#lattice-star-total")).not.toHaveText("0 / 156");
});

test("a backup as full as the limits allow can be imported again", async ({ page }) => {
  const plan = { seed: "K7M2QX", sheet: [CONTENT.start, ...LAST.map(([plate, at, turn]) => ({ plate, at, turn }))], cut: [], coherence: 3, ink: [1, 2, 3] };
  const notes = { v: 1, expeditions: 40, plans: Array.from({ length: 40 }, (_, i) => ({ number: i + 1, ...plan })), found: Object.keys(CONTENT.documents).map((id) => ({ id, number: 1 })), notes: Array.from({ length: 200 }, (_, i) => ({ id: i + 1, text: "…".repeat(1000), about: null, question: false, number: 1 })), links: [] };
  await seedNotes(page, notes);
  await page.goto("./#/settings");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Export backup" }).click()]);
  await page.evaluate(() => localStorage.removeItem("pocket-palimpsest-notes-v1"));
  await page.locator("#import-file").setInputFiles(await download.path());
  await expect(page.locator("#toast")).toHaveText("Backup imported.");
  const back = (await stored(page)).notes;
  expect([back.plans.length, back.notes.length, back.notes[199].text.length]).toEqual([40, 200, 1000]);
});

test("resetting the app clears the game", async ({ page }) => {
  await preview(page, example());
  await page.goto("./#/palimpsest/plan");
  await expect(game(page).locator(".pal-plan")).toBeVisible();
  await page.goto("./#/settings");
  await expect(game(page)).toBeHidden();
  page.on("dialog", (d) => d.accept());
  await page.locator("#reset-data").click();
  await expect.poll(() => page.evaluate(() => Object.keys(localStorage).filter((k) => /palimpsest|preview/.test(k)))).toEqual([]);
});

test("the inspector starts from a seed and replays a log", async ({ page }) => {
  await preview(page);
  await page.goto("./#/palimpsest/inspect");
  await page.locator("#pal-i-seed").fill("K7M2QX");
  let run = fresh();
  while (changeCost(CONTENT, run) !== 1) run = apply(CONTENT, run, { type: "change" });
  await page.getByRole("textbox", { name: "Log" }).fill("change");
  await page.getByRole("button", { name: "Replay log" }).click();
  await expect(game(page).getByRole("img", { name: "19 coherence" })).toBeVisible();
});

test("go into the Vestibule, look, read, and come back to the same room after closing", async ({ page }) => {
  // The Furnace Room to the west, the Drawing Office to the east with its light.
  const run = example();
  await preview(page, { ...run, tray: ["passage", "darkroom", "crossing"], cabinet: run.cabinet.filter((p) => p !== "drawing").slice(1).concat("crossing").slice(0, 10), sheets: { 1941: [...run.sheets[1941], { plate: "furnace", at: [1, 0], turn: 0 }, { plate: "drawing", at: [3, 0], turn: 0 }] } });
  await page.goto("./#/palimpsest/plan");
  await game(page).locator('[data-room="0"]').first().click();
  await game(page).getByRole("button", { name: "Go into the Vestibule" }).click();
  await expect(page).toHaveURL(/#\/palimpsest\/room$/);
  const say = game(page).locator(".pal-say");
  const touch = (key) => game(page).locator(`[data-touch="${key}"]`);
  await expect(say).toContainText("Light comes in from the Drawing Office.");
  await touch("radiator").click();
  await expect(say).toContainText("Warm.");
  await touch("lamp").click();
  await expect(say).toContainText("Dead.");
  await touch("door-0").click();
  await expect(say).toContainText("The north door is shut. Nothing stands behind it yet.");
  await game(page).getByRole("button", { name: /open on the Drawing Office/ }).last().click();
  await expect(game(page).getByRole("heading", { name: "Drawing Office" })).toBeFocused();
  await game(page).getByRole("button", { name: /open on the Vestibule/ }).last().click();
  await game(page).getByRole("button", { name: /open on the Furnace Room/ }).last().click();
  await expect(game(page).getByRole("heading", { name: "Furnace Room" })).toBeFocused();
  await touch("card").click();
  await expect(page.getByRole("dialog")).toContainText("To whoever has the shovel.");
  await page.keyboard.press("Escape");
  await game(page).getByRole("button", { name: /open on the Vestibule/ }).last().click();
  await expect(game(page).getByRole("heading", { name: "Vestibule" })).toBeVisible();
  await touch("letter").press("Enter");
  await expect(page.getByRole("dialog")).toContainText("To the Surveyor.");
  await page.keyboard.press("Escape");
  await touch("survey").click();
  await expect(page.getByRole("dialog").getByRole("img", { name: /a line struck out, Darkroom/ })).toBeVisible();
  await page.keyboard.press("Escape");
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("pocket-palimpsest-notes-v1")).found)).toEqual([{ id: "stoker-card", number: 1 }, { id: "commission", number: 1 }, { id: "survey-1941", number: 1 }]);
  await page.reload();
  await expect(game(page).getByRole("heading", { name: "Vestibule" })).toBeVisible();
  await expect(touch("letter").locator(".is-seen")).toHaveCount(1);
  await expect(touch("brochure").locator(".is-seen")).toHaveCount(0);
  await game(page).getByRole("button", { name: "back to The plan", exact: true }).click();
  await expect(game(page).locator('[data-room="0"].is-chosen')).toHaveCount(1);
  await page.reload();
  await expect(game(page).locator(".pal-plan")).toBeVisible();
});

const NOTES = "pocket-palimpsest-notes-v1";
const kept = (page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), NOTES);

test("write a note while reading, close the app mid-sentence, then ask, link, search and delete", async ({ page }) => {
  await preview(page, { ...example(), inside: 0 });
  await page.goto("./#/palimpsest");
  await game(page).locator('[data-touch="survey"]').click();
  // Two taps from a thing in a room to writing about it.
  await page.getByRole("button", { name: "Write a note" }).click();
  const journal = page.getByRole("dialog", { name: "Journal" });
  await expect(journal.getByLabel("Note", { exact: true })).toBeFocused();
  await page.keyboard.type("One line is struck");
  // The app is closed at once, before the pause that saves.
  await page.reload();
  await expect(game(page).getByRole("heading", { name: "Vestibule" })).toBeVisible();
  expect((await kept(page)).notes).toEqual([{ id: 1, text: "One line is struck", about: "doc:survey-1941", question: false, number: 1 }]);

  // From the plan, one tap opens it. The plate chosen stays chosen underneath.
  await game(page).getByRole("button", { name: "back to The plan", exact: true }).click();
  await card(page, 1).click();
  await game(page).getByRole("button", { name: "Journal" }).click();
  await journal.locator('[data-key="note:1"]').click();
  await journal.getByLabel("Note", { exact: true }).fill("One line is struck out. Who did it?");
  await journal.getByLabel("A question: keep it at the top").check();
  await journal.getByText("Read it here").click();
  await expect(journal.getByRole("img", { name: /a line struck out/ })).toBeVisible();
  await journal.getByRole("button", { name: "Back" }).click();
  await expect(journal.locator("h3").first()).toHaveText("Questions");

  // A second note, linked to the first. The link is named.
  await journal.getByRole("button", { name: "New note" }).click();
  await journal.getByLabel("Note", { exact: true }).fill("Ask in the café");
  await journal.getByRole("button", { name: "Link to…" }).click();
  await journal.locator('[data-key="note:1"]').click();
  await journal.getByLabel(/^How it's linked/).fill("ink?");
  await journal.getByRole("button", { name: "Back" }).click();
  expect((await kept(page)).links).toEqual([{ a: "note:2", b: "note:1", name: "ink?" }]);

  // An empty note is never kept.
  await journal.getByRole("button", { name: "New note" }).click();
  await journal.getByRole("button", { name: "Back" }).click();
  expect((await kept(page)).notes).toHaveLength(2);

  await journal.getByLabel("Search the journal").fill("CAFE");
  await expect(journal.locator("[data-key]")).toHaveCount(1);
  await journal.getByLabel("Search the journal").fill("elephant");
  await expect(journal).toContainText("Nothing in the journal has those words.");
  await journal.getByLabel("Search the journal").fill("");
  await journal.locator('[data-key="note:2"]').click();
  await journal.getByRole("button", { name: "Delete" }).click();
  await journal.getByRole("button", { name: "Tap again to delete" }).click();
  await expect(journal.locator('[data-key="note:2"]')).toHaveCount(0);
  expect(await kept(page)).toMatchObject({ notes: [{ id: 1, question: true }], links: [] });
  await page.keyboard.press("Escape");
  await expect(journal).toHaveCount(0);
  await expect(card(page, 1)).toHaveAttribute("aria-pressed", "true");
});

test("the journal says so when a note can't be saved", async ({ page }) => {
  await preview(page, example());
  await page.goto("./#/palimpsest");
  await page.evaluate((key) => { const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === key) throw new Error("full"); set.call(this, k, v); }; }, NOTES);
  await game(page).getByRole("button", { name: "Journal" }).click();
  await page.getByRole("button", { name: "New note" }).click();
  await expect(page.getByRole("alert")).toContainText("couldn't be saved");
});

const WORLD = "pocket-palimpsest-world-v1";
const seedNotes = (page, notes) => page.addInitScript((save) => { if (!localStorage.getItem("pocket-palimpsest-notes-v1")) localStorage.setItem("pocket-palimpsest-notes-v1", JSON.stringify(save)); }, notes);
const seedWorld = (page, world) => page.addInitScript(([key, save]) => { if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(save)); }, [WORLD, world]);

test("a true lay goes over to ink, lasts, and can be pinned for the next expedition", async ({ page }) => {
  // After three dry expeditions the first tray is sure to hold a Passage.
  await preview(page);
  await seedWorld(page, { v: 1, attested: [], pins: [], dry: 3 });
  await page.goto("./#/palimpsest");
  await expect(page.locator(".pal-stays")).toHaveCount(0); // no word of it yet
  await page.getByRole("button", { name: "Set out" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Close" }).click(); // the opening letter
  // Choosing it and tapping Lay is enough. Nothing beforehand sets it apart.
  await game(page).getByRole("button", { name: /^Passage, plate II/ }).first().click();
  await expect(game(page).locator(".pal-room.is-ghost.is-ink")).toHaveCount(0);
  await expect(game(page).locator(".pal-say")).not.toContainText("ink");
  await lay(page).click();
  await expect(game(page).locator('[data-room="1"].is-ink')).toHaveAttribute("aria-label", /^Passage, C2–C3.* Drawn in ink\.$/);
  await expect(game(page).locator(".pal-say .visually-hidden")).toHaveText("Its lines are drawn in ink.");
  expect((await saved(page)).coherence).toBe(18);
  await settle(page);

  await game(page).getByRole("button", { name: "Menu" }).click();
  await page.getByRole("button", { name: "Leave" }).click();
  await page.getByRole("button", { name: "Tap again to leave" }).click();
  await game(page).getByRole("button", { name: "Passage, C2–C3" }).click();
  await expect(game(page).getByRole("button", { name: /Passage, C2–C3/ })).toHaveAttribute("aria-pressed", "true");
  await game(page).getByRole("button", { name: "Set out again" }).click();
  await expect(game(page).getByRole("heading", { name: "Expedition 2" })).toBeVisible();
  await expect(game(page).locator('[data-room="1"].is-ink')).toHaveCount(1);
  const next = await saved(page);
  expect(next.coherence).toBe(20);
  expect([...next.tray, ...next.cabinet].filter((p) => p === "passage")).toHaveLength(3);
  // The game's page has it too, with the plan of what stays.
  await game(page).getByRole("button", { name: "Back", exact: true }).click();
  await expect(page.getByRole("img", { name: "What stays in ink" })).toBeVisible();
  await page.getByRole("button", { name: /Passage, C2–C3/ }).click();
  expect((await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), WORLD)).pins).toEqual([]);
});

for (const size of [{ width: 320, height: 568 }, { width: 844, height: 390 }]) {
  test(`the end of an expedition fits at ${size.width}×${size.height} with everything in ink`, async ({ page }) => {
    await page.setViewportSize(size);
    await preview(page, example());
    await seedWorld(page, { v: 1, attested: Object.keys(CONTENT.truth[1941]).map((id) => ({ id, number: 1 })), pins: ["records", "lodge"], dry: 0 });
    await page.goto("./#/palimpsest/plan");
    await game(page).evaluate((n, wide) => { n.style.fontFamily = wide; }, WIDE);
    await game(page).getByRole("button", { name: "Menu" }).click();
    await page.getByRole("button", { name: "Leave" }).click();
    await page.getByRole("button", { name: "Tap again to leave" }).click();
    // The way on is in reach without scrolling, and the last pin can be scrolled to.
    await expect(game(page).getByRole("button", { name: "Set out again" })).toBeInViewport({ ratio: 1 });
    await expect(game(page).locator("[data-pin]:disabled")).toHaveCount(9);
    const across = () => page.evaluate(() => { const n = document.querySelector(".pal-summary"); return [n.scrollWidth - n.clientWidth, [...document.querySelectorAll("#palimpsest button")].filter((b) => b.getBoundingClientRect().height < 43.5).length]; });
    expect(await across()).toEqual([0, 0]);
    await game(page).locator("[data-pin]").last().scrollIntoViewIfNeeded();
    await game(page).getByRole("button", { name: "Done" }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  });
}

for (const size of [{ width: 320, height: 568 }, { width: 844, height: 390 }]) {
  test(`the journal fits at ${size.width}×${size.height}, and is big enough to tap`, async ({ page }) => {
    await page.setViewportSize(size);
    await preview(page, example());
    await page.addInitScript(([key, notes]) => localStorage.setItem(key, JSON.stringify(notes)), [NOTES, {
      v: 1, expeditions: 1, plans: [], found: ["commission", "survey-1941", "meal-list"].map((id) => ({ id, number: 1 })),
      notes: [{ id: 1, text: "Longwordwithoutanyspaces".repeat(6), about: "doc:meal-list", question: true, number: 1 }], links: [{ a: "doc:meal-list", b: "doc:commission", name: "a name" }],
    }]);
    await page.goto("./#/palimpsest");
    await game(page).getByRole("button", { name: "Journal" }).click();
    const journal = page.getByRole("dialog", { name: "Journal" });
    await page.locator("#palimpsest").evaluate((n, wide) => { n.style.fontFamily = wide; }, WIDE);
    const fits = () => journal.evaluate((d) => ({
      across: d.scrollWidth - d.clientWidth,
      small: [...d.querySelectorAll("button, input:not([type=checkbox]), textarea, label, summary")].filter((n) => n.getClientRects().length).filter((n) => n.getBoundingClientRect().height < 43.5 || n.getBoundingClientRect().width < 43.5).map((n) => n.outerHTML.slice(0, 80)),
      text: [...d.querySelectorAll("input:not([type=checkbox]), textarea")].filter((n) => parseFloat(getComputedStyle(n).fontSize) < 16).length,
    }));
    expect(await fits()).toEqual({ across: 0, small: [], text: 0 });
    await journal.locator('[data-key="doc:meal-list"]').click();
    expect(await fits()).toEqual({ across: 0, small: [], text: 0 });
    await journal.locator('[data-key="note:1"]').click();
    expect(await fits()).toEqual({ across: 0, small: [], text: 0 });
    await journal.getByRole("button", { name: "Back" }).click();
    await journal.getByRole("button", { name: "Back" }).click();
    await journal.getByRole("button", { name: "The Trestle" }).click();
    await journal.getByRole("button", { name: "Pencil in the Drawing Office" }).click();
    expect(await fits()).toEqual({ across: 0, small: [], text: 0 });
    const cell = await journal.locator('[data-cell="C4"]').boundingBox();
    expect(Math.min(cell.width, cell.height)).toBeGreaterThan(43.5);
  });
}

test("the Trestle: pencil rooms in, move and turn them, and see them under the plan", async ({ page }) => {
  await preview(page, example());
  await page.goto("./#/palimpsest");
  await expect(card(page, 0)).toBeVisible();
  const before = await saved(page);
  await game(page).getByRole("button", { name: "Journal" }).click();
  const journal = page.getByRole("dialog", { name: "Journal" });
  await journal.getByRole("button", { name: "The Trestle" }).click();
  await expect(journal.getByRole("heading", { name: "The Trestle" })).toBeVisible();
  await journal.getByRole("button", { name: "Pencil in the Darkroom" }).click();
  await expect(journal).toContainText("Darkroom, A6");
  await journal.locator('[data-cell="B4"]').click();
  await expect(journal).toContainText("Darkroom, B4, door south");
  await journal.locator('[data-cell="B4"]').click(); // a tap on it turns it
  await expect(journal).toContainText("Darkroom, B4, door west");
  await journal.getByRole("button", { name: "Put down" }).click();
  await journal.getByRole("button", { name: "Pencil in the Passage" }).click();
  await journal.getByRole("button", { name: "Rub out" }).click();
  await expect(journal.locator(".is-outline")).toHaveCount(1);
  // By keyboard: pick it up and move it.
  await journal.locator('[data-cell="B4"]').press("Enter");
  await journal.locator('[data-cell="D3"]').press("Enter");
  await expect(journal.locator('[data-cell="D3"]')).toBeFocused();
  await expect(journal.locator('[data-cell="D3"]')).toHaveAccessibleName("D3, Darkroom");
  await journal.getByLabel("Show it faintly under the plan").check();
  await journal.getByRole("button", { name: "Close" }).click();
  await expect(game(page).locator(".is-under")).toHaveCount(1);
  await page.reload();
  await expect(game(page).locator(".is-under")).toHaveCount(1);
  expect(await saved(page)).toEqual(before); // it changes nothing about the expedition
  // Going back from it leads to the journal, and unticking hides it.
  await game(page).getByRole("button", { name: "Journal" }).click();
  await journal.getByRole("button", { name: "The Trestle" }).click();
  await journal.getByLabel("Show it faintly under the plan").uncheck();
  await journal.getByRole("button", { name: "Back" }).click();
  await expect(journal.getByRole("button", { name: "New note" })).toBeVisible();
  await journal.getByRole("button", { name: "Close" }).click();
  await expect(game(page).locator(".is-under")).toHaveCount(0);
});

test("what still stands in the grass can be looked at", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await preview(page, example());
  await page.goto("./#/palimpsest");
  const say = game(page).locator(".pal-say");
  await game(page).evaluate((n, wide) => { n.style.fontFamily = wide; }, WIDE);
  for (const { id, say: words } of CONTENT.survivals) {
    await game(page).locator(`[data-relic="${id}"]`).click();
    await expect(say).toContainText(words);
    expect(await say.evaluate((n) => n.scrollHeight - n.clientHeight), id).toBeLessThanOrEqual(0);
  }
  await game(page).locator('[data-relic="standing-door"]').click();
  await expect(say).toContainText("Choose a plate");
});

// Spoilers: the last plan, and the room that nobody laid.
const LAST = [["passage", [2, 1], 0], ["passage", [2, 3], 2], ["crossing", [1, 3], 0], ["refectory", [3, 1], 0], ["laboratory", [3, 3], 0], ["records", [0, 4], 0], ["darkroom", [4, 5], 0], ["twelfth", [2, 5], 0]];

test("the last room, the older sheet, and what comes through", async ({ page }) => {
  const run = inside(LAST.slice(0, 6), { inside: null });
  const left = [...run.tray, ...run.cabinet].filter((p) => p !== "darkroom");
  await preview(page, { ...run, tray: ["darkroom", ...left.slice(0, 2)], cabinet: left.slice(2) });
  await page.goto("./#/palimpsest");
  await card(page, 0).click();
  await game(page).locator('[data-cell="E6"]').click();
  await expect(game(page).locator(".pal-say")).toContainText("Darkroom, E6");
  await lay(page).click();
  // It comes back beside the lay, and only a screen reader is told in words.
  await expect(game(page).locator(".is-back")).toHaveCount(1);
  await expect(game(page).locator(".pal-say")).toContainText("Room XII is standing at C6–D6, drawn in ink.");
  await expect(game(page).getByRole("img", { name: /coherence/ })).toHaveAttribute("aria-label", "19 coherence");
  await settle(page);
  await game(page).locator('[data-room="2"]').first().click();
  await game(page).getByRole("button", { name: "Go into the Passage" }).click();
  await game(page).getByRole("button", { name: "The north door, open on Room XII." }).last().click();
  await expect(game(page).getByRole("heading", { name: "Room XII" })).toBeVisible();
  await game(page).locator('[data-touch="note"]').press("Enter");
  await expect(page.getByRole("dialog")).toContainText("the back of the cupboard");
  await page.getByRole("dialog").getByRole("button", { name: "Close" }).click();
  // A wrong place says nothing but that it stays pencil; it can be moved and turned.
  await game(page).locator('[data-touch="table"]').press("Enter");
  const board = page.locator(".pal-dialog--board");
  const say = board.locator(".pal-board__say");
  await board.locator('[data-cell="D5"]').click();
  await expect(say).toHaveText("Director's Study, D5–D6, door east, the cupboard west.");
  await board.getByRole("button", { name: "Turn" }).click();
  await expect(say).toContainText("the cupboard north");
  await board.getByRole("button", { name: "Lay it" }).click();
  await expect(say).toHaveText(CONTENT.puzzles.study.say.wrong);
  await board.locator('[data-cell="D4"]').press("Enter");
  await expect(board.locator('[data-cell="D4"]')).toBeFocused();
  for (let i = 0; i < 3; i++) await board.getByRole("button", { name: "Turn" }).click();
  await expect(say).toHaveText("Director's Study, D4–D5, door east, the cupboard west.");
  await board.getByRole("button", { name: "Lay it" }).click();
  await expect(say).toHaveText(CONTENT.puzzles.study.say.solved);
  await expect(board.getByRole("button", { name: "Lay it" })).toBeDisabled();
  await board.getByRole("button", { name: "Close" }).click();
  // The hollow is in the Laboratory's wall, now and after closing the app.
  await page.reload();
  await expect(game(page).getByRole("heading", { name: "Room XII" })).toBeVisible();
  await game(page).getByRole("button", { name: "Back to the plan", exact: true }).click();
  await game(page).locator('[data-room="5"]').first().click();
  await game(page).getByRole("button", { name: "Go into the Laboratory" }).click();
  await game(page).locator('[data-touch="cupboard"]').click();
  await expect(page.getByRole("dialog", { name: "A note from Lucan Hale" })).toBeVisible();
  // It can't be pinned like the others.
  await page.goto("./#/palimpsest");
  await expect(page.locator('[data-pin="records"]')).toBeVisible();
  await expect(page.locator('[data-pin="twelfth"]')).toHaveCount(0);
});

const READ = ["struck-line", "commission", "rounds-log", "plate-book", "meal-list", "photo-dated"].map((id) => ({ id, number: 1 }));

test("the last question: one answer an expedition, and what changes when it's right", async ({ page }) => {
  await preview(page, { ...fresh(), number: 4, inside: 0 });
  await seedWorld(page, { v: 1, attested: [{ id: "twelfth", number: 3 }], pins: [], dry: 0 });
  await seedNotes(page, { v: 1, expeditions: 3, plans: [], found: READ });
  const form = game(page).locator('[data-touch="form"]');
  const dialog = page.getByRole("dialog");
  const fill = async (...list) => { for (const [i, text] of list.entries()) await dialog.locator("select").nth(i).selectOption(text); };
  await page.goto("./#/palimpsest");
  await expect(game(page).getByRole("heading", { name: "Vestibule" })).toBeVisible();
  await expect(game(page).locator('[data-touch="coat"]')).toHaveCount(0);
  await form.press("Enter");
  const send = dialog.getByRole("button", { name: "Send it" });
  await expect(send).toBeDisabled();
  await fill("Mr Wray", "Mr Hale", "2 March 1941");
  await send.click();
  await expect(dialog).toContainText("they can't accept this entry");
  await expect(send).toBeDisabled();
  // It stays sent, whatever they try.
  await page.reload();
  await form.press("Enter");
  await expect(dialog).toContainText("There will be another next time.");
  await expect(dialog.getByLabel("The room was that of")).toBeDisabled();
  await dialog.getByRole("button", { name: "Close" }).click();
  await game(page).getByRole("button", { name: "Back to the plan", exact: true }).click();
  await game(page).getByRole("button", { name: "Menu" }).click();
  await page.getByRole("button", { name: "Leave" }).click();
  await page.getByRole("button", { name: "Tap again to leave" }).click();
  await game(page).getByRole("button", { name: "Done" }).click();
  await expect(page.getByText("Something has been pushed under the door")).toBeVisible();
  await page.getByRole("button", { name: "Set out", exact: true }).click();
  await game(page).locator('[data-room="0"]').first().click();
  await game(page).getByRole("button", { name: "Go into the Vestibule" }).click();
  await form.press("Enter");
  await fill("Mr Hale", "Mr Hale", "2 March 1941");
  await send.click();
  await expect(dialog).toContainText("Then a letter does.");
  await dialog.getByRole("button", { name: "Close" }).click();
  await expect(page.getByRole("dialog", { name: "The Trustees' reply" })).toBeVisible();
  await dialog.getByRole("button", { name: "Close" }).click();
  await expect(form).toHaveCount(0);
  await game(page).locator('[data-touch="coat"]').click();
  await expect(game(page).locator(".pal-say")).toContainText("The snow isn't melting.");
  await game(page).locator('[data-touch="survey"]').click();
  await expect(page.getByRole("dialog", { name: "The survey, made good" })).toBeVisible();
  // From now on the room is there when they set out.
  await page.goto("./#/palimpsest");
  await expect(page.getByText("The Trustees have accepted your entry.")).toBeVisible();
  // There is a second story to write about. The letters end with that one
  // (palimpsest-annexe.spec.js).
  await expect(page.getByRole("heading", { name: "Letters" })).toBeVisible();
  await page.getByRole("button", { name: "Resume" }).click();
  await game(page).getByRole("button", { name: "Menu" }).click();
  await page.getByRole("button", { name: "Leave" }).click();
  await page.getByRole("button", { name: "Tap again to leave" }).click();
  await game(page).getByRole("button", { name: "Set out again" }).click();
  await expect(game(page).locator(".pal-plan")).toContainText("XII");
  expect((await saved(page)).coherence).toBe(20);
});

for (const size of [{ width: 320, height: 568 }, { width: 393, height: 659 }, { width: 844, height: 390 }]) {
  test(`inside every room at ${size.width}×${size.height}, each thing can be tapped`, async ({ page }) => {
    await page.setViewportSize(size);
    const full = everyRoom();
    await preview(page, { ...full, inside: 0 });
    await page.goto("./#/palimpsest");
    const last = inside(LAST, { machines: { study: "D4 0" } });
    // Every room, with the doors in sight from where the player stands.
    for (const [inside, name, reach, machines = {}, extra] of [[0, "Vestibule", 3], [1, "Furnace Room", 2], [3, "Refectory", 2], [4, "Records Room", 0], [5, "Porter's Lodge", 2], [6, "Laboratory", 1], [7, "Dynamo Room", 2], [8, "Darkroom", 0], [2, "Crossing", 3], [9, "Passage", 2], [10, "Drawing Office", 2], [8, "Darkroom", 0, { develop: "printed" }], [6, "Laboratory", 1, { lamp: "seen" }], [5, "Porter's Lodge", 2, { keys: CONTENT.puzzles.keys.order.answer.join(" ") }], [8, "Room XII", 0, null], [5, "Laboratory", 1, null], [0, "Vestibule", 3, {}, "form"], [0, "Vestibule", 3, {}, "coat"]]) {
      await page.evaluate(([key, save]) => localStorage.setItem(key, JSON.stringify(save)), [RUN, machines ? { ...full, open: true, inside, machines } : { ...last, inside }]);
      if (extra) await page.evaluate(([notes, solved]) => { localStorage.setItem("pocket-palimpsest-notes-v1", JSON.stringify(notes)); localStorage.setItem("pocket-palimpsest-world-v1", JSON.stringify({ attested: [{ id: "twelfth", number: 1 }] })); if (solved) { const r = JSON.parse(localStorage.getItem("pocket-palimpsest-run-v1")); localStorage.setItem("pocket-palimpsest-run-v1", JSON.stringify({ ...r, machines: { entry: "hale hale 2-march" } })); } }, [{ found: READ }, extra === "coat"]);
      await page.reload();
      if (extra) await expect(game(page).locator(`[data-touch="${extra}"]`)).toHaveCount(1);
      await expect(game(page).getByRole("heading", { name })).toBeVisible();
      const shape = await page.evaluate(measure, WIDE);
      expect(shape, name).toEqual({ broken: [], across: 0, down: 0, small: [], wrong: [], reach });
    }
  });
}

// Every room by itself, in every state its drawing has, and with no list to
// keep: a new room is tested as soon as it is in content/scenes.js.
const RIGHT = { broken: [], small: [], wrong: [] };
test("every room can be tapped in every state", async ({ page }) => {
  await preview(page, example());
  await page.goto("./#/palimpsest/plan");
  await expect(card(page, 0)).toBeVisible();
  const wrong = [];
  for (const size of [{ width: 320, height: 568 }, { width: 393, height: 659 }, { width: 844, height: 390 }]) {
    await page.setViewportSize(size);
    for (const plate of Object.keys(CONTENT.scenes)) for (const [name, { there, ...pose }] of Object.entries(poses(CONTENT, plate))) {
      await page.evaluate(stand, { plate, pose });
      const { reach, across, down, ...shape } = await page.evaluate(measure, WIDE);
      if (across > 0 || down > 0 || JSON.stringify(shape) !== JSON.stringify(RIGHT)) wrong.push({ plate, name, width: size.width, across, down, ...shape });
    }
  }
  expect(wrong).toEqual([]);
});

// Made by `npm run room -- new`, for a plate the game doesn't have.
test("a new room can be entered and tapped before it has been drawn properly", async ({ page }) => {
  const plate = { number: "XX", name: "Pump Room", department: "works", copies: 1, cells: [[0, 0], [1, 0], [0, 1], [1, 1]], doors: [[0, "S"], [2, "W"], [3, "N"], [1, "E"]], windows: [[3, "E"]] };
  const scene = { about: "Not drawn yet.", parts: Object.fromEntries(["radiator", "pump", "valve", "gauge", "lamp"].map((key) => [key, { name: key, say: `The ${key}.` }])) };
  const content = { ...CONTENT, plates: { ...CONTENT.plates, pumps: plate }, scenes: { ...CONTENT.scenes, pumps: scene } };
  await page.route("**/scenes/pumps.js", (route) => route.fulfill({ contentType: "text/javascript", body: starter(content, "pumps") }));
  await preview(page, example());
  await page.goto("./#/palimpsest/plan");
  await expect(card(page, 0)).toBeVisible();
  for (const [name, { there, ...pose }] of Object.entries(poses(content, "pumps"))) {
    await page.evaluate(stand, { plate: "pumps", pose, extra: { plate, scene } });
    expect(await page.evaluate(measure, WIDE), name).toMatchObject({ ...RIGHT, reach: 3 });
  }
  await game(page).locator('[data-touch="pump"]').click();
  await expect(game(page).locator(".pal-say")).toHaveText("The pump.");
});

for (const size of [{ width: 320, height: 568 }, { width: 375, height: 553 }, { width: 393, height: 659 }, { width: 844, height: 390 }]) {
  test(`everything fits at ${size.width}×${size.height}, and is big enough to tap`, async ({ page }) => {
    await page.setViewportSize(size);
    await preview(page, example());
    await page.goto("./#/palimpsest/plan");
    await card(page, 1).click();
    await game(page).evaluate((n, wide) => { n.style.fontFamily = wide; }, WIDE);
    const shape = await page.evaluate(() => {
      const root = document.querySelector("#palimpsest");
      const box = (n) => n.getBoundingClientRect();
      return {
        across: root.scrollWidth - innerWidth, down: root.scrollHeight - innerHeight, page: document.documentElement.scrollWidth - innerWidth,
        small: [...root.querySelectorAll("button")].filter((b) => box(b).height < 43.5 || box(b).width < 43.5).map((b) => b.textContent),
        cell: Math.min(...[...root.querySelectorAll(".pal-way__hit")].map((n) => box(n).height)),
        cut: [...root.querySelectorAll(".pal-button, .pal-card b")].filter((b) => b.scrollWidth > b.clientWidth + 1 && b.clientWidth).map((b) => b.textContent),
      };
    });
    expect(shape).toMatchObject({ across: 0, down: 0, page: 0, small: [], cut: [] });
    // On its side the plan is as tall as the screen allows; the list view has full-size buttons.
    expect(shape.cell).toBeGreaterThanOrEqual(size.height > size.width ? 43.5 : 32);
  });
}

// Boards of puzzles: [room, rooms standing, the thing to touch].
const BOARDS = [
  ["dynamo", [["furnace", [1, 0], 0], ["dynamo", [2, 1], 0]], "board"],
  ["lodge", [["lodge", [1, 0], 0]], "keys"],
  ["refectory", [["passage", [2, 1], 0], ["refectory", [3, 1], 0]], "places"],
  ["twelfth", LAST, "table"],
  ["vestibule", [], "form"],
];
// An expedition with these rooms standing, and the player in the last of them.
const inside = (rooms, over = {}) => {
  const run = fresh();
  const left = [...run.tray, ...run.cabinet];
  for (const [plate] of rooms) if (left.includes(plate)) left.splice(left.indexOf(plate), 1);
  return { ...run, open: true, inside: rooms.length, sheets: { 1941: [...run.sheets[1941], ...rooms.map(([plate, at, turn]) => ({ plate, at, turn }))] }, tray: left.slice(0, 3), cabinet: left.slice(3), ...over };
};

for (const [name, rooms, part, places, found] of [
  ["the key board", [["lodge", [1, 0], 0]], "keys", CONTENT.puzzles.keys.order, null],
  ["the supper table", [["passage", [2, 1], 0], ["refectory", [3, 1], 0]], "places", CONTENT.puzzles.seats.order, "The backs of the place cards"],
]) {
  test(`${name} is put in order by tapping two at a time, and stays in order`, async ({ page }) => {
    await preview(page, inside(rooms));
    await page.goto("./#/palimpsest");
    await game(page).locator(`[data-touch="${part}"]`).press("Enter");
    const board = page.locator(".pal-dialog--board");
    const at = (i) => board.locator(`[data-on="at-${i}"]`);
    // Picking one and tapping it again puts it back.
    await at(1).click();
    await expect(at(1)).toHaveAttribute("aria-pressed", "true");
    await at(1).click();
    await expect(at(1)).toHaveAttribute("aria-pressed", "false");
    const now = [...places.begin];
    for (const [i, want] of places.answer.entries()) {
      const j = now.indexOf(want);
      if (i === j) continue;
      const label = await at(j).getAttribute("aria-label");
      await at(i).click();
      await at(j).click();
      await expect(at(j)).toBeFocused();
      [now[i], now[j]] = [now[j], now[i]];
      expect((await at(i).getAttribute("aria-label")).split(": ")[1].split(".")[0]).toBe(label.split(": ")[1].split(".")[0]);
    }
    const { say } = CONTENT.puzzles[part === "keys" ? "keys" : "seats"];
    await expect(board.locator(".pal-board__say")).toHaveText(say.solved);
    await at(0).click();
    await expect(board.locator(".pal-board__say")).toHaveText(say.after);
    await board.getByRole("button", { name: "Close" }).click();
    if (found) {
      const doc = page.getByRole("dialog", { name: found });
      await expect(doc).toBeVisible();
      await doc.getByRole("button", { name: "Close" }).click();
    } else {
      await game(page).locator('[data-touch="drawer"]').press("Enter");
      await expect(page.getByRole("dialog", { name: "The rounds log" })).toBeVisible();
      await page.keyboard.press("Escape");
    }
    // Solved for good: it is already so on the next expedition.
    const world = await page.evaluate(() => JSON.parse(localStorage.getItem("pocket-palimpsest-world-v1")));
    expect(world.solved).toEqual([{ id: part === "keys" ? "keys" : "seats", number: 1 }]);
  });
}

test("closing a board never takes focus from something chosen since", async ({ page }) => {
  await preview(page, inside([["lodge", [1, 0], 0]]));
  await page.goto("./#/palimpsest");
  await game(page).locator('[data-touch="keys"]').press("Enter");
  await page.locator('.pal-dialog--board [data-on="at-0"]').click();
  await page.locator('.pal-dialog--board [data-on="at-1"]').click();
  // The dialog says it closed a moment after it has, so choose at once.
  await page.evaluate(async () => {
    const closed = new Promise((done) => document.querySelector(".pal-dialog--board").addEventListener("close", () => setTimeout(done)));
    document.querySelector(".pal-dialog--board").close();
    document.querySelector('[data-touch="card"]').focus();
    await closed;
  });
  await expect(game(page).locator('[data-touch="card"]')).toBeFocused();
});

test("things can be carried from room to room, and tried where they might help", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await preview(page, inside([["laboratory", [2, 1], 0], ["darkroom", [3, 3], 0]], { inside: 0 }));
  await page.goto("./#/palimpsest");
  const say = game(page).locator(".pal-say");
  const touch = (key) => game(page).locator(`[data-touch="${key}"]`);
  // The survey can be read, and then taken; it leaves the desk.
  await touch("survey").press("Enter");
  await page.getByRole("dialog", { name: "The survey of 1941" }).getByRole("button", { name: "Take it with you" }).click();
  await expect(say).toContainText("roll up what is left");
  await expect(touch("survey")).toHaveCount(0);
  await game(page).locator('[data-door="0"]').click();
  await expect(game(page).getByRole("heading", { name: "Laboratory" })).toBeVisible();
  // No power: nothing comes of it, and nothing is lost.
  await touch("benchlamp").press("Enter");
  await game(page).getByRole("button", { name: "Use the survey" }).click();
  await expect(say).toContainText("dead lamp");
  await touch("rack").press("Enter");
  await game(page).getByRole("button", { name: "Leave it" }).click();
  await expect(touch("rack")).toBeFocused();
  await touch("rack").press("Enter");
  await game(page).getByRole("button", { name: "Take it" }).click();
  await touch("rack").press("Enter");
  await expect(say).toContainText("Empty now.");
  await expect(game(page).getByRole("button", { name: "Take it" })).toHaveCount(0);
  await page.reload();
  await game(page).locator('[data-door="1"]').click();
  await expect(game(page).getByRole("heading", { name: "Darkroom" })).toBeVisible();
  await touch("trays").press("Enter");
  await game(page).getByRole("button", { name: "Use the glass plate" }).click();
  const photo = page.getByRole("dialog", { name: "A photograph of the north front" });
  await expect(photo.getByRole("img")).toBeVisible();
  await photo.getByRole("button", { name: "Close" }).click();
  // The print hangs on the line, and is in the journal.
  await touch("line").press("Enter");
  await expect(photo).toBeVisible();
  await photo.getByRole("button", { name: "Close" }).click();
  await game(page).getByRole("button", { name: "Journal" }).click();
  await expect(page.getByRole("dialog", { name: "Journal" })).toContainText("A photograph of the north front");
  await page.keyboard.press("Escape");
  await game(page).getByRole("button", { name: "back to The plan", exact: true }).click();
  await game(page).getByRole("button", { name: "Menu" }).click();
  await expect(page.getByRole("dialog")).toContainText("You are carrying the survey and the glass plate.");
  expect(errors).toEqual([]);
});

test("the survey under the violet lamp", async ({ page }) => {
  const rooms = [["furnace", [1, 0], 0], ["crossing", [2, 1], 0], ["passage", [2, 2], 0], ["dynamo", [3, 1], 3], ["laboratory", [3, 2], 1]];
  await preview(page, inside(rooms, { machines: { dynamo: "running" }, pockets: ["survey"] }));
  await page.goto("./#/palimpsest");
  await game(page).locator('[data-touch="benchlamp"]').press("Enter");
  await game(page).getByRole("button", { name: "Use the survey" }).click();
  await expect(page.getByRole("dialog", { name: "The survey under the lamp" }).getByRole("img")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(game(page).locator('[data-touch="benchlamp"]')).toHaveAttribute("aria-label", "The survey, under the lamp");
});

for (const size of [{ width: 320, height: 568 }, { width: 844, height: 390 }]) {
  test(`puzzle boards fit at ${size.width}×${size.height}, with room for a fingertip`, async ({ page }) => {
    await page.setViewportSize(size);
    for (const [room, rooms, part] of BOARDS) {
      const save = inside(rooms);
      expect(rooms.at(-1)?.[0] ?? "vestibule").toBe(room);
      await page.goto("./");
      await page.evaluate(([key, s, notes, world]) => { localStorage.setItem(key, JSON.stringify(s)); localStorage.setItem("pocket-palimpsest-notes-v1", JSON.stringify(notes)); localStorage.setItem("pocket-palimpsest-world-v1", JSON.stringify(world)); }, [RUN, save, { found: READ }, { attested: [{ id: "twelfth", number: 1 }] }]);
      await page.goto("./#/palimpsest");
      await page.reload();
      await game(page).evaluate((n, wide) => { n.style.fontFamily = wide; }, WIDE);
      await game(page).locator(`[data-touch="${part}"]`).press("Enter");
      const board = page.locator(".pal-dialog--board");
      await expect(board).toBeVisible();
      expect(await board.evaluate((n) => [n.scrollWidth - n.clientWidth, [...n.querySelectorAll("button, select")].filter((b) => { const r = b.getBoundingClientRect(); return r.height < 43.5 || r.width < 43.5; }).length]), room).toEqual([0, 0]);
    }
  });
}

for (const [width, height] of [[390, 664], [320, 568]]) {
  test(`in a Crossing between four long names at ${width}px, no name is broken in any font`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await preview(page, inside([["laboratory", [3, 0], 1], ["refectory", [0, 0], 1], ["darkroom", [2, 2], 0], ["crossing", [2, 1], 0]]));
    await page.goto("./#/palimpsest");
    const names = game(page).locator(".pal-exits [data-door] span");
    await expect(names).toHaveCount(4);
    const broken = () => names.evaluateAll((list) => list.filter((n) => { const r = document.createRange(); r.selectNodeContents(n); return new Set([...r.getClientRects()].map((b) => Math.round(b.y))).size > 1; }).map((n) => n.textContent));
    expect(await broken()).toEqual([]);
    await game(page).evaluate((n, wide) => { n.style.fontFamily = wide; }, WIDE);
    expect(await broken()).toEqual([]);
    expect(await page.evaluate(() => Math.min(...[...document.querySelectorAll("#palimpsest .pal-touch__hit, #palimpsest .pal-exits button")].map((n) => n.getBoundingClientRect()).flatMap((b) => [b.width, b.height])))).toBeGreaterThanOrEqual(43.9);
    expect(await page.evaluate(() => { const n = document.querySelector("#palimpsest"); return [n.scrollWidth - innerWidth, n.scrollHeight - innerHeight]; })).toEqual([0, 0]);
  });
}

test("a tool is found, kept, and chosen before setting out", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await preview(page, inside([["drawing", [3, 0], 0]]));
  await page.goto("./#/palimpsest");
  await game(page).locator('[data-touch="paperweight"]').press("Enter");
  await game(page).getByRole("button", { name: "Take it" }).click();
  await expect(game(page).locator(".pal-say")).toContainText("It can hold one plate");
  await expect(game(page).locator('[data-touch="paperweight"]')).toHaveCount(0);
  await game(page).getByRole("button", { name: "back to The plan", exact: true }).click();
  // Hold a plate: it stays through a new tray, and says so.
  const cards = game(page).locator(".pal-tray .pal-card");
  await cards.nth(1).click();
  await game(page).getByRole("button", { name: "Hold", exact: true }).click();
  await expect(cards.nth(1)).toHaveAttribute("aria-label", /, held$/);
  const name = await cards.nth(1).locator("b").textContent();
  await page.waitForTimeout(400);
  await game(page).getByRole("button", { name: /^New tray/ }).click();
  await expect(cards.first()).toHaveAttribute("aria-label", /, held$/);
  expect(await cards.first().locator("b").textContent()).toBe(name);
  await page.reload();
  await expect(cards.first()).toHaveAttribute("aria-label", /, held$/);
  await cards.first().click();
  await expect(game(page).getByRole("button", { name: "Let go", exact: true })).toBeVisible();
  // Four buttons in the row still fit on the narrowest phone.
  await page.setViewportSize({ width: 320, height: 568 });
  await game(page).evaluate((n, wide) => { n.style.fontFamily = wide; }, WIDE);
  expect(await page.evaluate(() => [...document.querySelectorAll("#palimpsest .pal-row .pal-button")].filter((b) => b.scrollWidth > b.clientWidth + 1 || b.getBoundingClientRect().right > innerWidth || b.getBoundingClientRect().width < 43.5).map((b) => b.textContent))).toEqual([]);
  // After leaving, it can be left behind or taken again.
  await game(page).getByRole("button", { name: "Cancel" }).click();
  await game(page).getByRole("button", { name: "Menu" }).click();
  await expect(page.getByRole("dialog")).toContainText("Your tool is the paperweight");
  await page.getByRole("button", { name: "Leave" }).click();
  await page.getByRole("button", { name: "Tap again to leave" }).click();
  const tool = game(page).locator('[data-tool="paperweight"]');
  await expect(tool).toHaveAttribute("aria-pressed", "true");
  await tool.click();
  await expect(tool).toBeFocused();
  await expect(tool).toHaveAttribute("aria-pressed", "false");
  await game(page).getByRole("button", { name: "Set out again" }).click();
  expect((await saved(page)).tool).toBeNull();
  expect((await saved(page)).tools).toEqual(["paperweight"]);
  expect(errors).toEqual([]);
});

test("pins and tools chosen on one page don't undo each other", async ({ page }) => {
  await preview(page, null);
  await seedWorld(page, { v: 1, attested: [{ id: "lodge", number: 1 }], pins: [], dry: 0, solved: [], tools: [{ id: "chisel", number: 1 }, { id: "paperweight", number: 1 }], tool: "chisel" });
  await page.goto("./#/palimpsest");
  await page.locator('[data-tool="paperweight"]').click();
  await page.locator('[data-pin="lodge"]').click();
  await page.locator('[data-tool="chisel"]').click();
  const world = await page.evaluate(() => JSON.parse(localStorage.getItem("pocket-palimpsest-world-v1")));
  expect([world.tool, world.pins, world.attested.length, world.tools.length]).toEqual(["chisel", ["lodge"], 1, 2]);
});

test("a number nobody listed gets an answer, and keeps the slip", async ({ page }) => {
  await preview(page, fresh({ open: true }));
  await page.goto("./#/palimpsest/plan");
  await game(page).getByRole("button", { name: "Use a slip" }).click();
  const slip = page.getByRole("dialog", { name: "Requisition slip" });
  for (const [number, words] of [["xi", "Withdrawn, 1940"], ["XII", "comes back blank"], ["xiv", "no plate with that number"]]) {
    await slip.getByLabel("Number").fill(number);
    await slip.getByRole("button", { name: "Send" }).click();
    await expect(slip.getByRole("alert")).toContainText(words);
  }
  await slip.getByLabel("Number").fill("x");
  await slip.getByRole("button", { name: "Send" }).click();
  await expect(game(page).locator(".pal-say")).toContainText("The slip brought the Laboratory.");
});

test("the photograph is set beside its entry in the book", async ({ page }) => {
  await preview(page, inside([["passage", [2, 1], 0], ["passage", [2, 3], 2], ["crossing", [1, 3], 0], ["records", [0, 4], 0]]));
  await page.addInitScript(([key, notes]) => { if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(notes)); }, [NOTES, { v: 1, expeditions: 1, plans: [], found: [{ id: "photo-north", number: 1 }], notes: [], links: [] }]);
  await page.goto("./#/palimpsest");
  const book = game(page).locator('[data-touch="platebook"]');
  await book.press("Enter");
  await game(page).getByRole("button", { name: "Read it" }).click();
  await expect(page.getByRole("dialog", { name: "The book of photographs" })).toBeVisible();
  await page.keyboard.press("Escape");
  await book.press("Enter");
  await game(page).getByRole("button", { name: "17", exact: true }).click();
  await expect(game(page).locator(".pal-say")).toContainText("don't agree");
  await book.press("Enter");
  await game(page).getByRole("button", { name: "19", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "The back of the photograph" })).toBeVisible();
  await page.keyboard.press("Escape");
  // From now on the book is just a book.
  await book.press("Enter");
  await expect(page.getByRole("dialog", { name: "The book of photographs" })).toBeVisible();
});

for (const [width, height] of [[393, 740], [320, 568], [844, 390]]) {
  test(`the words about a room are never cut off at ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    // A Laboratory with light coming in has the most to say.
    await preview(page, inside([["passage", [2, 1], 0], ["refectory", [3, 1], 0], ["laboratory", [3, 3], 0]]));
    await page.goto("./#/palimpsest");
    const say = game(page).locator(".pal-say--scene");
    await expect(say).toContainText("Light comes in from the Refectory.");
    for (const font of ["", WIDE]) {
      await game(page).evaluate((n, f) => { n.style.fontFamily = f; }, font);
      expect(await say.evaluate((n) => n.scrollHeight - n.clientHeight), font || "usual font").toBeLessThanOrEqual(0);
      expect(await page.evaluate(() => { const n = document.querySelector("#palimpsest"); return n.scrollHeight - innerHeight; })).toBe(0);
    }
    // The room itself is still there to be looked at.
    expect((await game(page).locator(".pal-scene").boundingBox()).height).toBeGreaterThan(height * 0.4);
  });
}
