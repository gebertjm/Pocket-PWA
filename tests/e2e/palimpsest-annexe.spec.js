// The Palimpsest's second ground, on screen. Everything about it that needs no
// screen is in tests/unit/palimpsest-annexe.test.js.
import { test, expect } from "@playwright/test";
import { ANNEXE, CONTENT } from "../../app/palimpsest/content/index.js";
import { newExpedition } from "../../app/palimpsest/engine/expedition.js";
import { measure, stand, WIDE } from "../../scripts/palimpsest-measure.mjs";
import { poses } from "../../scripts/palimpsest-paper.mjs";

const found = new WeakMap();
test.beforeEach(async ({ page }) => {
  const problems = [];
  found.set(page, problems);
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (m) => { if (m.type() === "error" || /Content Security Policy/i.test(m.text())) problems.push(m.text()); });
});
test.afterEach(async ({ page }) => { expect(found.get(page), "page errors, console errors or CSP violations").toEqual([]); });

const TRUTH = ANNEXE.truth[ANNEXE.sheet];
const game = (page) => page.locator("#palimpsest");
const touch = (page, key) => game(page).locator(`[data-touch="${key}"]`);
const board = (page) => page.locator(".pal-dialog--board");
const at = (ids, number = 1) => ids.map((id) => ({ id, number }));
const READ = { v: 1, expeditions: 9, plans: [], found: at(Object.keys(CONTENT.documents)), notes: [], links: [] };
const TOLD = { v: 1, attested: [], pins: [], dry: 0, solved: at(["entry"]), tools: [], tool: null, letters: false };
// Before the first page of a test only, so that what the game saves is kept.
const seed = (page, save) => page.addInitScript((parts) => {
  if (sessionStorage.getItem("seeded")) return;
  sessionStorage.setItem("seeded", "1");
  for (const [key, part] of Object.entries(parts)) if (part) localStorage.setItem(`pocket-palimpsest-${key}-v1`, JSON.stringify(part));
}, save);
const saved = (page, key) => page.evaluate((k) => JSON.parse(localStorage.getItem(`pocket-palimpsest-${k}-v1`)), key);
// An expedition with these rooms standing where they stood, and the player in
// the last of them.
const inside = (ids, over = {}) => {
  const run = newExpedition(ANNEXE, { seed: "K7M2QX", number: 10 });
  const rest = [...run.tray, ...run.cabinet];
  for (const { plate } of ids.map((id) => TRUTH[id])) if (rest.includes(plate)) rest.splice(rest.indexOf(plate), 1);
  return { ...run, open: true, inside: ids.length, sheets: { [ANNEXE.sheet]: [ANNEXE.start, ...ids.map((id) => TRUTH[id])] }, tray: rest.slice(0, 3), cabinet: rest.slice(3), ...over };
};
const NEAR = ["crossing-gate", "pump", "glasshouse", "passage-annexe"];
const EVERY = [...NEAR, "crossing-middle", "size", "rags", "loft", "fan", "infirmary", "crossing-end", "listening", "model", "vat"];

test("nobody hears of a second ground until the first story is told", async ({ page }) => {
  await seed(page, { notes: READ, world: { ...TOLD, solved: [] } });
  await page.goto("./#/palimpsest");
  await expect(page.getByRole("button", { name: "Set out" })).toBeVisible();
  await expect(page.locator("[data-ground]")).toHaveCount(0);
  await expect(page.getByText("Annexe")).toHaveCount(0);
});

for (const colorScheme of ["light", "dark"]) {
  test(`then it can be chosen, set out on and left, and each ground keeps its own (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await seed(page, { notes: { ...READ, found: at(CONTENT.papers) }, world: TOLD });
    await page.goto("./#/palimpsest");
    await expect(page.getByText(/second building, behind the first/)).toBeVisible();
    const annexe = page.locator('[data-ground="annexe"]');
    await expect(annexe).toHaveAttribute("aria-pressed", "false");
    await annexe.click();
    await expect(annexe).toHaveAttribute("aria-pressed", "true");
    await expect(annexe).toBeFocused();
    await page.reload();
    await expect(annexe).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Set out" }).click();
    await expect(game(page).locator(".pal-plan")).toContainText("Gate");
    expect((await saved(page, "run")).seed).toBe(ANNEXE.first);
    // The letter is on the counter.
    await game(page).locator('[data-room="0"]').press("Enter");
    await game(page).getByRole("button", { name: "Go in" }).click();
    await expect(game(page).getByRole("heading", { name: "Gatehouse" })).toBeVisible();
    await touch(page, "letter").press("Enter");
    await expect(page.getByRole("dialog", { name: "A second letter from the Trustees" })).toBeVisible();
    await page.keyboard.press("Escape");
    await game(page).getByRole("button", { name: "back to The plan", exact: true }).click();
    await game(page).getByRole("button", { name: "Menu" }).click();
    await page.getByRole("button", { name: "Leave" }).click();
    await page.getByRole("button", { name: "Tap again to leave" }).click();
    await game(page).getByRole("button", { name: "Done" }).click();
    expect((await saved(page, "notes")).plans.map((p) => p.ground)).toEqual(["annexe"]);
    await expect(page.getByText(/second building, behind the first/)).toHaveCount(0);
    await page.locator('[data-ground="institute"]').click();
    await page.getByRole("button", { name: "Set out" }).click();
    await expect(game(page).locator(".pal-plan")).not.toContainText("Gate");
    expect(Object.keys((await saved(page, "run")).sheets)).toEqual(["1941"]);
  });
}

test("three wheels start the pump, which waters the rooms beside it, for good", async ({ page }) => {
  await seed(page, { run: inside(["crossing-gate", "glasshouse", "pump"]), notes: READ, world: TOLD });
  await page.goto("./#/palimpsest");
  await touch(page, "wheels").press("Enter");
  const wheel = (on) => board(page).locator(`[data-on="${on}"]`);
  await expect(wheel("left")).toHaveAccessibleName("Draw, open");
  await expect(wheel("middle")).toHaveAccessibleName("Prime, closed");
  for (const on of ["left", "middle", "right"]) { await wheel(on).click(); await expect(wheel(on)).toBeFocused(); }
  for (const on of ["left", "middle", "right"]) await expect(wheel(on)).toHaveAccessibleName(/, open$/);
  await board(page).getByRole("button", { name: "Close" }).click();
  expect((await saved(page, "world")).solved.map((s) => s.id)).toEqual(["entry", "pump"]);
  await game(page).locator('[data-door="1"]').click();
  await expect(game(page).getByRole("heading", { name: "Glasshouse" })).toBeVisible();
  await touch(page, "vine").press("Enter");
  await expect(game(page).locator(".pal-say")).toContainText("put out a leaf");
});

for (const [name, ids, part, puzzle, gives] of [
  ["the jars", ["crossing-gate", "crossing-middle", "size"], "jars", "size", "The size book"],
  ["the model", ["crossing-gate", "crossing-middle", "passage-annexe", "crossing-end", "model"], "model", "model", "A drawer under the model"],
]) {
  test(`${name} are put in order two at a time`, async ({ page }) => {
    await seed(page, { run: inside(ids), notes: READ, world: TOLD });
    await page.goto("./#/palimpsest");
    await touch(page, part).press("Enter");
    const { order, names, say } = ANNEXE.puzzles[puzzle];
    const spot = (i) => board(page).locator(`[data-on="at-${i}"]`);
    const now = [...order.begin];
    for (const [i, want] of order.answer.entries()) {
      const j = now.indexOf(want);
      if (i === j) continue;
      await spot(i).click();
      await spot(j).click();
      [now[i], now[j]] = [now[j], now[i]];
      await expect(spot(i)).toHaveAccessibleName(new RegExp(`: ${names[want]}$`));
    }
    await expect(board(page).locator(".pal-board__say")).toHaveText(say.solved);
    await board(page).getByRole("button", { name: "Close" }).click();
    await expect(game(page).getByRole("button", { name: gives })).toBeVisible();
  });
}

test("the second form is sent from the Gatehouse, once an expedition", async ({ page }) => {
  const world = { ...TOLD, attested: at(["vat"], 9), ground: "annexe" };
  await seed(page, { run: inside([], { inside: 0 }), notes: READ, world });
  await page.goto("./#/palimpsest");
  await touch(page, "form").press("Enter");
  const send = board(page).getByRole("button", { name: "Send it" });
  await expect(send).toBeDisabled();
  for (const [i, { label }] of ANNEXE.puzzles.rest.form.blanks.entries()) await board(page).getByLabel(label).selectOption(ANNEXE.puzzles.rest.form.answer[i]);
  await send.click();
  await expect(board(page).locator(".pal-board__say")).toHaveText(ANNEXE.puzzles.rest.say.solved);
  await board(page).getByRole("button", { name: "Close" }).click();
  await expect(page.getByRole("dialog", { name: "The Trustees' second reply" })).toBeVisible();
  await page.keyboard.press("Escape");
  await game(page).getByRole("button", { name: "back to The plan", exact: true }).click();
  await game(page).getByRole("button", { name: "Menu" }).click();
  await page.getByRole("button", { name: "Leave" }).click();
  await page.getByRole("button", { name: "Tap again to leave" }).click();
  await game(page).getByRole("button", { name: "Set out again" }).click();
  await expect(game(page).locator(".pal-plan")).toContainText("Vat");
  // With both stories told, the Trustees have nothing left to write about.
  await page.goto("./#/palimpsest");
  await expect(page.getByRole("button", { name: "Resume" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Letters" })).toHaveCount(0);
});

test("the journal and the Trestle keep a page for each ground", async ({ page }) => {
  const plan = { number: 9, seed: "K7M2QX", ground: "annexe", sheet: inside(NEAR).sheets[ANNEXE.sheet], cut: [], coherence: 1, ink: [] };
  await seed(page, { notes: { ...READ, plans: [plan] }, world: { ...TOLD, ground: "annexe" } });
  await page.goto("./#/palimpsest");
  // A plan with a Passage and a Crossing in it, which carry water and air there.
  await page.getByRole("button", { name: /^Expedition 9, 4 rooms/ }).click();
  const journal = page.getByRole("dialog", { name: "Journal" });
  await expect(journal.locator(".pal-plan, svg").first()).toBeVisible();
  await journal.getByRole("button", { name: "Close" }).click();
  await page.getByRole("button", { name: "Journal" }).click();
  await journal.locator('[data-key="doc:blotter"]').click();
  await expect(journal.getByRole("img", { name: /Stains on a sheet/ })).toBeVisible();
  await journal.getByRole("button", { name: "Back" }).click();
  await journal.getByRole("button", { name: "The Trestle" }).click();
  await journal.getByRole("button", { name: "Pencil in the Pump Room" }).click();
  await expect(journal.locator(".is-outline")).toHaveCount(1);
  await journal.getByRole("button", { name: "The Institute" }).click();
  await expect(journal.locator(".is-outline")).toHaveCount(0);
  await expect(journal.getByRole("button", { name: "Pencil in the Darkroom" })).toBeVisible();
  await journal.getByRole("button", { name: "The Annexe" }).click();
  await expect(journal.locator(".is-outline")).toHaveCount(1);
  const notes = await saved(page, "notes");
  expect([notes.trestle?.rooms?.length || 0, notes.trestles.annexe.rooms.length]).toEqual([0, 1]);
});

test("every room there can be tapped in every state", async ({ page }) => {
  test.setTimeout(60_000);
  await seed(page, { run: inside([], { inside: null }) });
  await page.goto("./#/palimpsest/plan");
  await expect(game(page).locator(".pal-plan")).toBeVisible();
  const wrong = [];
  for (const size of [{ width: 320, height: 568 }, { width: 393, height: 659 }, { width: 844, height: 390 }]) {
    await page.setViewportSize(size);
    for (const plate of Object.keys(ANNEXE.scenes)) for (const [name, { there, ...pose }] of Object.entries(poses(ANNEXE, plate))) {
      await page.evaluate(stand, { plate, pose, ground: "annexe" });
      const { reach, across, down, ...shape } = await page.evaluate(measure, WIDE);
      if (across > 0 || down > 0 || shape.broken.length || shape.small.length || shape.wrong.length) wrong.push({ plate, name, width: size.width, across, down, ...shape });
    }
  }
  expect(wrong).toEqual([]);
});

for (const size of [{ width: 320, height: 568 }, { width: 844, height: 390 }]) {
  test(`its plan and its boards fit at ${size.width}×${size.height}`, async ({ page }) => {
    await page.setViewportSize(size);
    await seed(page, { notes: READ, world: { ...TOLD, attested: at(["vat"], 9) } });
    await page.goto("./#/palimpsest");
    for (const [ids, part] of [[["crossing-gate", "pump"], "wheels"], [["crossing-gate", "crossing-middle", "size"], "jars"], [["crossing-gate", "crossing-middle", "passage-annexe", "crossing-end", "model"], "model"], [[], "form"]]) {
      await page.evaluate((run) => localStorage.setItem("pocket-palimpsest-run-v1", JSON.stringify(run)), inside(ids));
      await page.reload();
      await game(page).evaluate((n, wide) => { n.style.fontFamily = wide; }, WIDE);
      await touch(page, part).press("Enter");
      await expect(board(page)).toBeVisible();
      expect(await board(page).evaluate((n) => ({
        across: n.scrollWidth - n.clientWidth,
        small: [...n.querySelectorAll("button, select")].filter((b) => { const r = b.getBoundingClientRect(); return r.height < 43.5 || r.width < 43.5; }).length,
        cut: [...n.querySelectorAll("button *")].filter((m) => m.scrollWidth > m.clientWidth + 1 && m.clientWidth).map((m) => m.textContent),
      })), part).toEqual({ across: 0, small: 0, cut: [] });
    }
    await page.evaluate((run) => localStorage.setItem("pocket-palimpsest-run-v1", JSON.stringify(run)), inside(EVERY, { inside: null }));
    await page.reload();
    await expect(game(page).locator(".pal-plan")).toBeVisible();
    expect(await page.evaluate(() => { const n = document.querySelector("#palimpsest"); return [n.scrollWidth - innerWidth, n.scrollHeight - innerHeight, [...n.querySelectorAll("button")].filter((b) => b.getBoundingClientRect().height < 43.5 || b.getBoundingClientRect().width < 43.5).length]; })).toEqual([0, 0, 0]);
  });
}

test("every room there opens offline", async ({ page, context }) => {
  test.setTimeout(60_000);
  await seed(page, { notes: READ, world: TOLD });
  await page.goto("./");
  await expect(page.locator("#main [data-offline-status]").first()).toHaveText("Ready", { timeout: 15_000 });
  await context.setOffline(true);
  const all = inside(EVERY);
  const sheet = all.sheets[ANNEXE.sheet];
  expect([...new Set(sheet.map(({ plate }) => plate))].sort()).toEqual(Object.keys(ANNEXE.scenes).sort());
  await page.goto("./#/palimpsest");
  for (const [i, { plate }] of sheet.entries()) {
    await page.evaluate((run) => localStorage.setItem("pocket-palimpsest-run-v1", JSON.stringify(run)), { ...all, inside: i });
    await page.reload();
    await expect(game(page).getByRole("heading", { name: ANNEXE.plates[plate].name })).toBeVisible();
    await expect(game(page).locator(".pal-scene [data-part]").first()).toBeAttached();
  }
  await context.setOffline(false);
});

test("a backup carries the second ground to another phone", async ({ page }) => {
  await seed(page, { run: inside(NEAR, { inside: null }), notes: { ...READ, plans: [{ number: 9, seed: "K7M2QX", sheet: [ANNEXE.start], cut: [], coherence: 4, ink: [], ground: "annexe" }] }, world: { ...TOLD, attested: at(["pump"]), pins: ["pump"], ground: "annexe" } });
  await page.goto("./#/palimpsest/plan");
  await expect(game(page).locator(".pal-plan")).toBeVisible();
  await page.goto("./#/settings");
  const before = { run: await saved(page, "run"), notes: await saved(page, "notes"), world: await saved(page, "world") };
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Export backup" }).click()]);
  const file = await download.path();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Reset app" }).click();
  await expect(page.locator("#toast")).toHaveText("Pocket was reset.");
  expect(await saved(page, "run")).toBeNull();
  await page.locator("#import-file").setInputFiles({ name: "b.json", mimeType: "application/json", buffer: await (await import("node:fs/promises")).readFile(file) });
  await expect(page.locator("#toast")).toHaveText("Backup imported.");
  expect(await saved(page, "run")).toEqual({ ...before.run, open: false });
  expect((await saved(page, "notes")).plans).toEqual(before.notes.plans);
  expect(await saved(page, "world")).toEqual(before.world);
});

test("the stamp and the card index: found there, and used on either ground, two at a time once both stories are told", async ({ page }) => {
  await seed(page, { run: inside(["crossing-gate", "rags"]), notes: READ, world: { ...TOLD, solved: at(["entry", "rest"]), ground: "annexe" } });
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("./#/palimpsest");
  await touch(page, "stamp").press("Enter");
  await game(page).getByRole("button", { name: "Take it" }).click();
  await expect(game(page).locator(".pal-say")).toContainText("until the next expedition");
  await expect(touch(page, "stamp")).toHaveCount(0);
  await game(page).getByRole("button", { name: "back to The plan", exact: true }).click();
  const cards = game(page).locator(".pal-tray .pal-card");
  const name = await cards.nth(1).locator("b").textContent();
  const coherence = (await saved(page, "run")).coherence;
  await cards.nth(1).click();
  await game(page).getByRole("button", { name: /^Stamp it: withdraw/ }).click();
  await expect(game(page).locator(".pal-say")).toContainText("is withdrawn until your next expedition");
  const run = await saved(page, "run");
  expect([run.coherence, run.used.withdrawn.length, run.tray.length]).toEqual([coherence, 1, 3]);
  await page.reload();
  await expect(cards).toHaveCount(3);
  expect((await saved(page, "run")).used.withdrawn.map((id) => ANNEXE.plates[id].short || ANNEXE.plates[id].name)).toEqual([name]);
  // With every tool found, two of them can go along, and all of it still fits.
  await page.evaluate(() => {
    const key = "pocket-palimpsest-world-v1";
    localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)), tools: ["stamp", "index", "paperweight", "chisel"].map((id) => ({ id, number: 1 })), tool: "stamp", ground: undefined }));
    localStorage.removeItem("pocket-palimpsest-run-v1");
  });
  await page.goto("./?again#/palimpsest");
  await expect(page.getByText("Two tools go with you")).toBeVisible();
  const tool = (id) => page.locator(`[data-tool="${id}"]`);
  await tool("index").click();
  await expect(tool("stamp")).toHaveAttribute("aria-pressed", "true");
  await expect(tool("index")).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Set out" }).click();
  const next = (await saved(page, "run")).cabinet.slice(0, 3).map((id) => CONTENT.plates[id].short || CONTENT.plates[id].name);
  await expect(game(page).locator(".pal-say__next")).toHaveText(`Next up: ${next.join(", ")}.`);
  const shape = () => page.evaluate((wide) => {
    const n = document.querySelector("#palimpsest");
    n.style.fontFamily = wide;
    const cut = [...n.querySelectorAll(".pal-row .pal-button, .pal-say")].filter((b) => b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1 || b.getBoundingClientRect().right > innerWidth).map((b) => b.textContent);
    const small = [...n.querySelectorAll("button")].filter((b) => b.getBoundingClientRect().height < 43.5 || b.getBoundingClientRect().width < 43.5).map((b) => b.textContent);
    return { across: n.scrollWidth - innerWidth, down: n.scrollHeight - innerHeight, cut, small };
  }, WIDE);
  expect(await shape()).toEqual({ across: 0, down: 0, cut: [], small: [] });
  // After a new tray there is news to tell as well.
  await game(page).getByRole("button", { name: /^New tray/ }).click();
  await expect(game(page).locator(".pal-say")).toContainText("A new tray.");
  await expect(cards.locator("b")).toHaveText(next);
  expect(await shape()).toEqual({ across: 0, down: 0, cut: [], small: [] });
  // The fullest row there is: the paperweight and the stamp.
  await page.evaluate(() => { const key = "pocket-palimpsest-run-v1"; localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)), tool: "stamp", second: "paperweight" })); });
  await page.reload();
  await cards.nth(0).click();
  await expect(game(page).getByRole("button", { name: "Hold", exact: true })).toBeVisible();
  expect((await shape()).small).toEqual([]);
  expect((await shape()).cut.filter((text) => text.length < 20)).toEqual([]);
  await game(page).getByRole("button", { name: "Cancel" }).click();
  await game(page).getByRole("button", { name: "Menu" }).click();
  await expect(page.getByRole("dialog")).toContainText("Your other tool is the paperweight");
});
