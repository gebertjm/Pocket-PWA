// Bare Ground on screen: a building taken down, put back and finished, its machine
// and its cards, and that there's none of it before it's turned on or before the
// end of the first game. What needs no screen is in
// tests/unit/palimpsest-bare.test.js. Spoilers.
import { readFile } from "node:fs/promises";
import { test, expect } from "@playwright/test";
import { EPILOGUE_DOCUMENTS } from "../../app/palimpsest/content/epilogue.js";
import { CONTENT, FAIR } from "../../app/palimpsest/content/index.js";
import { cardOf, fieldOf } from "../../app/palimpsest/engine/bare.js";
import { newExpedition } from "../../app/palimpsest/engine/expedition.js";
import { layAll } from "../../scripts/palimpsest-checks.mjs";
import { FAIR_WHERE } from "../../scripts/palimpsest-clues.mjs";
import { WIDE } from "../../scripts/palimpsest-measure.mjs";

const problemsOf = new WeakMap();
test.beforeEach(async ({ page }) => {
  const problems = [];
  problemsOf.set(page, problems);
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (m) => { if (m.type() === "error" || /Content Security Policy/i.test(m.text())) problems.push(m.text()); });
});
test.afterEach(async ({ page }) => { expect(problemsOf.get(page), "page errors, console errors or CSP violations").toEqual([]); });

const HOUSE = CONTENT.bare.houses[0];
const field = fieldOf(CONTENT, HOUSE);
const { b } = field;
// The best there is (npm run check:bareground).
const BEST = ["darkroom", "laboratory", "records", "twelfth", "dynamo", "furnace", "crossing", "passage-north", "passage-south", "refectory", "lodge", "drawing", "yard"];
const SHUT = ["lamps", "field", "main"];
const ROUND = ["pair", "late", "three", "two", "before"];
const PREVIEW = "pocket-palimpsest-bare-preview-v1";

const game = (page) => page.locator("#palimpsest");
const says = (page) => game(page).locator(".pal-say");
const does = (page, what) => game(page).locator(`.pal-row [data-do="${what}"]`);
const weather = (page) => game(page).locator(".pal-weather");
const dialog = (page) => page.locator("dialog[open]");
// A room by its name: its place in the plan is its place among those standing.
const room = async (page, name) => {
  const lifted = (await saved(page))?.houses[HOUSE.id].lifted || [];
  return game(page).locator(`[data-room="${1 + b.names.filter((n) => !lifted.includes(n)).indexOf(name)}"]`);
};
const at = (ids, number = 1) => ids.map((id) => ({ id, number }));
const signed = { number: 11, sheet: layAll(FAIR, FAIR_WHERE.plan).sheets.new, cut: [] };
const notes = { v: 1, expeditions: 11, plans: [], found: at(Object.keys(CONTENT.documents).filter((id) => !EPILOGUE_DOCUMENTS[id])), notes: [], links: [] };
const world = { v: 1, attested: [], pins: [], dry: 0, solved: at(["dynamo", "entry", "rest", "supper", "first"]), tools: [], tool: null, letters: false, ground: "fair", signed };
const record = (house = {}, more = {}) => ({ v: 1, read: true, houses: { [HOUSE.id]: { lifted: [], best: null, cards: {}, ...house } }, ...more });
const seed = (page, { on = true, ...save } = {}) => page.addInitScript(([parts, key]) => {
  if (sessionStorage.getItem("seeded")) return;
  sessionStorage.setItem("seeded", "1");
  if (key) localStorage.setItem(key, "on");
  for (const [name, part] of Object.entries(parts)) if (part) localStorage.setItem(`pocket-palimpsest-${name}-v1`, JSON.stringify(part));
}, [{ notes, world, ...save }, on && PREVIEW]);
const saved = (page, key = "bare") => page.evaluate((k) => JSON.parse(localStorage.getItem(`pocket-palimpsest-${k}-v1`)), key);
const open = async (page, bare = record()) => { await seed(page, { bare }); await page.goto("./#/palimpsest/bare"); await expect(game(page).getByRole("heading", { name: HOUSE.name })).toBeVisible(); };
const shutDown = async (page) => { for (const on of SHUT) await dialog(page).locator(`[data-on="${on}"]`).click(); await dialog(page).locator('[data-do="out"]').click(); };
const lift = async (page, name) => { await (await room(page, name)).press("Enter"); await does(page, "lift").click(); if (name === HOUSE.machine.room) await shutDown(page); };

test("there's nothing of it until it's turned on, and nothing until the last sheet is signed", async ({ page }) => {
  await seed(page, { on: false });
  await page.goto("./#/palimpsest");
  await expect(page.locator(".pal-house svg")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Bare Ground" })).toHaveCount(0);
  await page.goto("./#/palimpsest/bare");
  await expect(page).toHaveURL(/#\/palimpsest$/);
  await page.goto("./#/settings");
  const turn = page.getByRole("checkbox", { name: "Bare Ground" });
  await expect(turn).not.toBeChecked();
  await turn.check();
  await page.goto("./#/palimpsest");
  await expect(page.getByRole("heading", { name: "Bare Ground" })).toBeVisible();
  // Turned on early, it says nothing and can't be got at.
  await page.evaluate(() => { const w = JSON.parse(localStorage.getItem("pocket-palimpsest-world-v1")); delete w.signed; localStorage.setItem("pocket-palimpsest-world-v1", JSON.stringify(w)); });
  await page.reload();
  await expect(page.getByRole("button", { name: "Set out" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Bare Ground" })).toHaveCount(0);
  await page.goto("./#/palimpsest/bare");
  await expect(page).toHaveURL(/#\/palimpsest$/);
  await page.goto("./#/settings");
  await expect(turn).toBeChecked();
  await turn.uncheck();
  await page.reload();
  await expect(turn).not.toBeChecked();
});

for (const colorScheme of ["light", "dark"]) {
  test(`a building is taken down, room by room, and can be stood up again (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await seed(page);
    await page.goto("./#/palimpsest");
    await page.getByRole("button", { name: "Begin Bare Ground" }).click();
    await expect(dialog(page).getByRole("heading", { name: CONTENT.bare.letter.title })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(says(page)).toHaveText(CONTENT.bare.how[0]);
    await expect(does(page, "back")).toBeDisabled();
    for (const [i, name] of BEST.entries()) {
      await lift(page, name);
      if (name === HOUSE.hidden.room) { await expect(dialog(page)).toContainText(HOUSE.hidden.lines[0]); await page.keyboard.press("Escape"); }
      await expect(says(page)).toContainText(HOUSE.found[name]);
      if (i < 3) await expect(says(page)).toContainText(CONTENT.bare.how[i + 1]);
    }
    const cost = b.after(BEST).cost;
    await expect(weather(page)).toContainText(`${cost} / ${HOUSE.weather}`);
    await expect(says(page)).toContainText(HOUSE.down);
    await expect(says(page)).toContainText("a tidy job");
    await expect(game(page).locator("[data-room]")).toHaveCount(1);
    expect((await saved(page)).houses[HOUSE.id]).toMatchObject({ lifted: BEST, best: cost });
    // The page stays among the papers, and the hub says how it went.
    await game(page).getByRole("button", { name: "Papers" }).click();
    await expect(dialog(page).locator(".pal-entry")).toHaveText([CONTENT.bare.letter.title, HOUSE.hidden.name]);
    await page.keyboard.press("Escape");
    await does(page, "again").click();
    await expect(game(page).locator("[data-room]")).toHaveCount(1 + b.names.length);
    await expect(game(page).getByRole("button", { name: "Papers" })).toContainText("2");
    await game(page).getByRole("button", { name: "Back", exact: true }).click();
    await expect(page.locator(".pal-bare")).toContainText(`${b.names.length} rooms still standing`);
    await expect(page.locator(".pal-bare")).toContainText(`${cost} doorways, a tidy job`);
    // Nothing else has been touched.
    expect(await saved(page, "world")).toEqual(world);
    expect(await saved(page, "notes")).toEqual(notes);
  });
}

test("a room says why it can't go, and a mistake can be asked after and put right", async ({ page }) => {
  await open(page);
  await (await room(page, "passage-north")).press("Enter");
  await expect(says(page)).toContainText("Without it there'd be no way to");
  await expect(does(page, "lift")).toBeDisabled();
  await (await room(page, "refectory")).press("Enter");
  await expect(says(page)).toContainText(HOUSE.jobs.refectory.say);
  await expect(does(page, "lift")).toBeDisabled();
  await (await room(page, "yard")).press("Enter");
  await expect(says(page)).toContainText("There's no door to it.");
  await game(page).locator('[data-room="0"]').press("Enter");
  await expect(says(page)).toContainText("stays");
  // The two passages are told apart.
  await (await room(page, "passage-south")).press("Enter");
  await expect(does(page, "lift")).toHaveAccessibleName("Lift the Passage at C2–C3");
  await does(page, "cancel").click();
  for (const name of [...BEST.slice(0, 2), HOUSE.machine.room]) await lift(page, name);
  await does(page, "ask").click();
  await expect(says(page)).toContainText("The Records Room can't go any more");
  await does(page, "back").click();
  await expect(says(page)).toContainText("The Dynamo Room is back where it was.");
  await does(page, "ask").click();
  await expect(says(page)).toContainText("Every room could still go");
  await expect(weather(page)).toContainText(`${b.after(BEST.slice(0, 2)).cost} / ${HOUSE.weather}`);
  // It's all still there after a reload.
  await page.reload();
  await expect(game(page).locator("[data-room]")).toHaveCount(1 + b.names.length - 2);
  expect((await saved(page)).houses[HOUSE.id].lifted).toEqual(BEST.slice(0, 2));
});

test("a finger will do, and the way in is shown as a pencil line once it's gone", async ({ page }) => {
  await open(page);
  await game(page).getByRole("button", { name: /^Darkroom,/ }).click();
  await does(page, "lift").click();
  await expect(game(page).getByRole("button", { name: /^Darkroom,/ })).toHaveCount(0);
  await expect(game(page).locator(".pal-draught")).toHaveCount(1 + b.at(b.after(["darkroom"]).mask).open); // and the one beside the count
});

test("each room can be looked into, with its last job", async ({ page }) => {
  await open(page);
  for (const name of b.names) {
    await (await room(page, name)).press("Enter");
    if (!field.content.scenes[field.rooms[name].plate]) { await expect(does(page, "look")).toHaveCount(0); continue; }
    await does(page, "look").click();
    await expect(dialog(page).locator(".pal-scene [data-part], .pal-scene path").first()).toBeAttached();
    if (HOUSE.jobs[name]) await expect(dialog(page)).toContainText(HOUSE.jobs[name].say);
    await page.keyboard.press("Escape");
    await expect(dialog(page)).toHaveCount(0);
    await does(page, "cancel").click();
  }
});

test("the machine has to be shut down properly, and goes back to running if it's left", async ({ page }) => {
  await open(page);
  const start = async () => { await (await room(page, HOUSE.machine.room)).press("Enter"); await does(page, "lift").click(); };
  await start();
  await dialog(page).locator('[data-on="main"]').click();
  await expect(dialog(page).locator(".pal-board__say")).toContainText("A blue flash");
  await dialog(page).locator('[data-on="lamps"]').click();
  await expect(dialog(page)).toContainText("in the red");
  await dialog(page).getByRole("button", { name: "Leave it running" }).click();
  await expect(says(page)).toContainText(HOUSE.machine.left);
  expect((await saved(page)).houses[HOUSE.id].lifted).toEqual([]);
  await start();
  await shutDown(page);
  await expect(says(page)).toContainText(HOUSE.found.dynamo);
  expect((await saved(page)).houses[HOUSE.id].lifted).toEqual([HOUSE.machine.room]);
});

test("a card is tried, shown another way to take it, put right and left", async ({ page }) => {
  await open(page, record({ lifted: BEST, best: 60 }));
  const card = cardOf(field, "keys");
  await game(page).locator('[data-card="keys"]').click();
  const line = (id) => dialog(page).locator(`[data-line="${id}"]`);
  await expect(dialog(page).locator('[data-do="leave"]')).toBeDisabled();
  for (const id of ["pair", "fed", "never", "end", "late"]) await line(id).click();
  await line("two").click();
  await expect(dialog(page)).toContainText(CONTENT.bare.card.full);
  await dialog(page).locator('[data-do="leave"]').click();
  await expect(dialog(page)).toContainText(CONTENT.bare.card.wrong);
  await expect(dialog(page).locator(".pal-order")).toHaveCount(2);
  await expect(dialog(page).locator(".pal-order").first().locator("li")).toHaveText(card.answer.map((id) => field.content.puzzles.keys.names?.[id] || field.content.plates[id].short || field.content.plates[id].name));
  // The same card again is shown the same thing.
  await dialog(page).locator('[data-do="leave"]').click();
  await expect(dialog(page)).toContainText(CONTENT.bare.card.again);
  await expect(dialog(page).locator(".pal-order")).toHaveCount(2);
  // What's on it is kept, and so is what was shown.
  await page.reload();
  await game(page).locator('[data-card="keys"]').click();
  await expect(dialog(page).locator(".pal-order")).toHaveCount(2);
  await expect(dialog(page).locator('.pal-lines [aria-pressed="true"]')).toHaveCount(5);
  for (const id of ["fed", "never", "end"]) await line(id).click();
  for (const id of ["three", "two", "before"]) await line(id).click();
  await dialog(page).locator('[data-do="leave"]').click();
  await expect(dialog(page)).toContainText(CONTENT.bare.card.right);
  await expect(dialog(page).locator("[data-line]")).toHaveCount(5);
  await expect(dialog(page).locator("[data-line]").first()).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(game(page).locator('[data-card="keys"]')).toHaveAccessibleName(/Written$/);
  expect((await saved(page)).houses[HOUSE.id].cards.keys).toMatchObject({ done: true });
  await expect(says(page)).toContainText("There's still word to leave.");
});

test("with the building down and both cards left, that's the end of it so far", async ({ page }) => {
  const seats = field.cards.seats.lines.map((l) => l.id);
  await open(page, record({ lifted: BEST, best: 42, cards: { keys: { on: ROUND, shown: [], done: true } } }));
  // Whichever five it takes, found by trying: no more than the game shows.
  const { fits } = await import("../../app/palimpsest/engine/bare.js");
  const card = cardOf(field, "seats");
  const pick = (from, n) => (n ? from.flatMap((x, i) => pick(from.slice(i + 1), n - 1).map((r) => [x, ...r])) : [[]]);
  const five = pick(seats, card.room).find((on) => fits(card, card.lines.filter((l) => on.includes(l.id))).length === 1);
  await game(page).locator('[data-card="seats"]').click();
  for (const id of five) await dialog(page).locator(`[data-line="${id}"]`).click();
  await dialog(page).locator('[data-do="leave"]').click();
  await expect(dialog(page)).toContainText(CONTENT.bare.card.right);
  await page.keyboard.press("Escape");
  await expect(says(page)).toContainText(CONTENT.bare.end);
  await expect(says(page)).toContainText(CONTENT.bare.soon);
  await game(page).getByRole("button", { name: "Back", exact: true }).click();
  await expect(page.locator(".pal-bare")).toContainText("it's down. Cards written: 2 of 2.");
});

test("an expedition under way is waiting where it was", async ({ page }) => {
  const run = { ...newExpedition(FAIR, { seed: "K7M2QX", number: 12, from: { solved: ["dynamo", "entry", "rest", "supper", "first"] } }), open: true, inside: null };
  await seed(page, { run });
  await page.goto("./#/palimpsest");
  await expect(game(page).locator(".pal-stage")).toBeVisible();
  const tray = (await saved(page, "run")).tray;
  await page.goto("./#/palimpsest/bare");
  await expect(game(page).getByRole("heading", { name: HOUSE.name })).toBeVisible();
  await page.keyboard.press("Escape");
  await lift(page, "darkroom");
  await game(page).getByRole("button", { name: "Back", exact: true }).click();
  await page.getByRole("button", { name: /^Resume/ }).click();
  await expect(game(page).locator(".pal-card")).toHaveCount(tray.length);
  expect((await saved(page, "run")).tray).toEqual(tray);
});

test("a backup carries it, one from before it leaves it as it is, and a reset clears it", async ({ page }) => {
  const bare = record({ lifted: BEST.slice(0, 4), best: 55, cards: { keys: { on: ROUND, shown: [], done: true }, seats: { on: ["doctors"], shown: [], done: false } } });
  await seed(page, { bare });
  await page.goto("./#/settings");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Export backup" }).click()]);
  const backup = JSON.parse((await readFile(await download.path())).toString());
  expect(backup.version).toBe(34);
  expect(backup.data.palimpsest.bare).toEqual(bare);
  const reset = async () => {
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Reset app" }).click();
    await expect(page.locator("#toast")).toHaveText("Pocket was reset.");
  };
  const bring = async (body) => {
    await page.locator("#import-file").setInputFiles({ name: "b.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(body)) });
    await expect(page.locator("#toast")).toHaveText("Backup imported.");
  };
  await reset();
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("pocket-palimpsest-")))).toEqual([]);
  await expect(page.getByRole("checkbox", { name: "Bare Ground" })).not.toBeChecked();
  await bring(backup);
  expect(await saved(page)).toEqual(bare);
  // The switch is this device's own, and isn't in a backup.
  await expect(page.getByRole("checkbox", { name: "Bare Ground" })).not.toBeChecked();
  const { bare: _, ...before } = backup.data.palimpsest;
  await bring({ ...backup, version: 33, data: { ...backup.data, palimpsest: before } });
  expect(await saved(page)).toEqual(bare);
});

test("it plays offline", async ({ page, context }) => {
  test.setTimeout(60_000);
  await seed(page, { bare: record() });
  await page.goto("./");
  await expect(page.locator("#main [data-offline-status]").first()).toHaveText("Ready", { timeout: 15_000 });
  await context.setOffline(true);
  await page.goto("./#/palimpsest/bare");
  await expect(game(page).getByRole("heading", { name: HOUSE.name })).toBeVisible();
  await (await room(page, "laboratory")).press("Enter");
  await does(page, "look").click();
  await expect(dialog(page).locator(".pal-scene")).toBeVisible();
  await context.setOffline(false);
});

for (const size of [{ width: 320, height: 568 }, { width: 393, height: 659 }, { width: 844, height: 390 }]) {
  test(`all of it fits at ${size.width}×${size.height}`, async ({ page }) => {
    await page.setViewportSize(size);
    await open(page);
    const wide = () => game(page).evaluate((n, font) => { n.style.fontFamily = font; }, WIDE);
    const screen = () => page.evaluate(() => {
      const n = document.querySelector("#palimpsest");
      const cut = [...n.querySelectorAll(".pal-row .pal-button, .pal-top__title")].filter((e) => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > innerWidth).map((e) => e.textContent);
      const small = [...n.querySelectorAll("button")].filter((e) => { const r = e.getBoundingClientRect(); return r.height < 43.5 || r.width < 43.5; }).map((e) => e.textContent);
      return { across: n.scrollWidth - innerWidth, down: n.scrollHeight - innerHeight, cut, small };
    });
    const box = () => dialog(page).evaluate((n) => ({
      across: n.scrollWidth - n.clientWidth,
      small: [...n.querySelectorAll("button")].filter((e) => { const r = e.getBoundingClientRect(); return r.height < 43.5 || r.width < 43.5; }).map((e) => e.textContent),
      cut: [...n.querySelectorAll("button, button *")].filter((e) => e.scrollWidth > e.clientWidth + 1 && e.clientWidth).map((e) => e.textContent),
    }));
    const good = { across: 0, small: [], cut: [] };
    await wide();
    expect(await screen()).toEqual({ ...good, down: 0 });
    // The plan doesn't move when a room is tapped.
    const plan = () => game(page).locator(".pal-plan").evaluate((n) => { const r = n.getBoundingClientRect(); return [r.top, r.height]; });
    const before = await plan();
    await (await room(page, HOUSE.machine.room)).press("Enter");
    expect(await plan()).toEqual(before);
    expect(await screen()).toEqual({ ...good, down: 0 });
    await does(page, "lift").click();
    expect(await box()).toEqual(good);
    await dialog(page).locator('[data-on="lamps"]').click();
    expect(await box()).toEqual(good);
    await page.keyboard.press("Escape");
    for (const id of Object.keys(HOUSE.cards)) {
      await game(page).locator(`[data-card="${id}"]`).click();
      await dialog(page).locator("[data-line]").first().click();
      await dialog(page).locator('[data-do="leave"]').click();
      expect(await box(), id).toEqual(good);
      await page.keyboard.press("Escape");
    }
    await game(page).getByRole("button", { name: "Back", exact: true }).click();
    await expect(page.locator(".pal-bare")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    // Taken down, everything there is to say of it is in view.
    await page.evaluate(([key, r]) => localStorage.setItem(key, JSON.stringify(r)), ["pocket-palimpsest-bare-v1", record({ lifted: BEST, best: 42 })]);
    await page.goto("./#/palimpsest/bare");
    await expect(says(page)).toContainText("There's still word to leave.");
    expect(await screen()).toEqual({ ...good, down: 0 });
    expect(await says(page).evaluate((n) => n.scrollHeight - n.clientHeight)).toBeLessThanOrEqual(1);
  });
}
