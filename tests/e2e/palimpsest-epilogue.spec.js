// What comes after the end of The Palimpsest, on screen, and that it isn't there
// unless it's asked for. What needs no screen is in
// tests/unit/palimpsest-middle.test.js. Spoilers.
import { readFile } from "node:fs/promises";
import { test, expect } from "@playwright/test";
import { EPILOGUE_DOCUMENTS } from "../../app/palimpsest/content/epilogue.js";
import { CONTENT, DEEP, FAIR } from "../../app/palimpsest/content/index.js";
import { newExpedition } from "../../app/palimpsest/engine/expedition.js";
import { facesOf } from "../../app/palimpsest/engine/grounds.js";
import { layAll } from "../../scripts/palimpsest-checks.mjs";
import { FAIR_WHERE } from "../../scripts/palimpsest-clues.mjs";
import { measure, stand, WIDE } from "../../scripts/palimpsest-measure.mjs";
import { poses } from "../../scripts/palimpsest-paper.mjs";

const problemsOf = new WeakMap();
test.beforeEach(async ({ page }) => {
  const problems = [];
  problemsOf.set(page, problems);
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (m) => { if (m.type() === "error" || /Content Security Policy/i.test(m.text())) problems.push(m.text()); });
});
test.afterEach(async ({ page }) => { expect(problemsOf.get(page), "page errors, console errors or CSP violations").toEqual([]); });

const [OLDER, NEWER] = facesOf(DEEP);
const { middle: MIDDLE } = DEEP;
const TRUE = MIDDLE.truth[MIDDLE.sheet];
const game = (page) => page.locator("#palimpsest");
const touch = (page, key) => game(page).locator(`[data-touch="${key}"]`);
const year = (page) => game(page).locator(".pal-top__year");
const says = (page) => game(page).locator(".pal-say");
const cell = (page, key) => game(page).locator(`.pal-stage--pencil [data-cell="${key}"]`);
const at = (ids, number = 1) => ids.map((id) => ({ id, number }));
const GAME = Object.keys(CONTENT.documents).filter((id) => !EPILOGUE_DOCUMENTS[id]);
const notes = (...more) => ({ v: 1, expeditions: 11, plans: [], found: at([...GAME, ...more]), notes: [], links: [] });
const signed = { number: 11, sheet: layAll(FAIR, FAIR_WHERE.plan).sheets.new, cut: [] };
const world = (more = {}) => ({ v: 1, attested: [], pins: [], dry: 0, solved: at(["dynamo", "entry", "rest", "supper", "first"]), tools: [], tool: null, letters: false, ground: "deep", signed, ...more });
const seed = (page, save, { on = true } = {}) => page.addInitScript(([parts, preview]) => {
  if (sessionStorage.getItem("seeded")) return;
  sessionStorage.setItem("seeded", "1");
  if (preview) localStorage.setItem("pocket-palimpsest-preview-v1", "on");
  for (const [key, part] of Object.entries(parts)) if (part) localStorage.setItem(`pocket-palimpsest-${key}-v1`, JSON.stringify(part));
}, [save, on]);
const saved = (page, key) => page.evaluate((k) => JSON.parse(localStorage.getItem(`pocket-palimpsest-${k}-v1`)), key);
const sheetOf = (face, ids) => [face.start, ...ids.map((id) => face.truth[face.sheet][id])];
const every = (face) => Object.keys(face.truth[face.sheet]);
// An expedition with these rooms where they stood on the two sheets of the ground.
const run = (down, up, more = {}) => {
  const start = newExpedition(DEEP, { seed: "K7M2QX", number: 12, from: { solved: ["dynamo", "entry", "rest", "supper"] } });
  const hand = (face, ids) => { const rest = Object.entries(face.plates).flatMap(([id, p]) => new Array(p.copies).fill(id)); for (const id of ids) { const i = rest.indexOf(face.truth[face.sheet][id].plate); if (i >= 0) rest.splice(i, 1); } return { tray: rest.slice(0, 3), cabinet: rest.slice(3) }; };
  return { ...start, ...hand(OLDER, down), other: { ...start.other, ...hand(NEWER, up) }, sheets: { ...start.sheets, [OLDER.sheet]: sheetOf(OLDER, down), [NEWER.sheet]: sheetOf(NEWER, up) }, open: true, inside: null, ...more };
};
const leave = async (page) => {
  await game(page).getByRole("button", { name: "Menu" }).click();
  await page.getByRole("button", { name: "Leave" }).click();
  await page.getByRole("button", { name: "Tap again to leave" }).click();
  await game(page).getByRole("button", { name: "Done" }).click();
};

test("it's off until it's turned on in Settings, and then the game is as it was", async ({ page }) => {
  // Everything there is to know is known, so that whatever could show would.
  await seed(page, { run: run(["early-crossing", "early-stair"], ["old-kitchen"], { inside: 2 }), notes: notes(...Object.keys(EPILOGUE_DOCUMENTS)), world: world({ pencil: [TRUE["mid-motor"]] }) }, { on: false });
  await page.goto("./#/palimpsest");
  await touch(page, "stairs").press("Enter");
  await expect(says(page)).not.toContainText("fourteen");
  await expect(game(page).getByRole("button", { name: "Read it" })).toHaveCount(0);
  await game(page).getByRole("button", { name: "back to The plan", exact: true }).click();
  await expect(year(page)).toHaveAccessibleName("The sheet of 1924. Turn to 1937");
  await year(page).click();
  await expect(year(page)).toHaveAccessibleName("The sheet of 1937. Turn to 1924");
  await game(page).getByRole("button", { name: "Back", exact: true }).click();
  await expect(page.getByRole("heading", { name: "The house" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Letters" })).toHaveCount(0);
  await expect(page.getByText("1931", { exact: true })).toHaveCount(0);
  await page.goto("./#/settings");
  const preview = page.getByRole("checkbox", { name: "After The Palimpsest" });
  await expect(preview).not.toBeChecked();
  await preview.check();
  await page.reload();
  await expect(preview).toBeChecked();
  await page.goto("./#/palimpsest");
  await expect(page.getByText("1931", { exact: true })).toBeVisible();
  // Off again, from the sheet itself, and nothing is lost by it.
  await page.getByRole("button", { name: /^Resume/ }).click();
  await year(page).click();
  await year(page).click();
  await expect(year(page)).toHaveAccessibleName("The sheet of 1931. Turn to 1937");
  await page.goto("./#/settings");
  await preview.uncheck();
  await page.goto("./#/palimpsest");
  await page.getByRole("button", { name: /^Resume/ }).click();
  await expect(year(page)).toHaveAccessibleName("The sheet of 1924. Turn to 1937");
  expect((await saved(page, "world")).pencil).toEqual([TRUE["mid-motor"]]);
  page.once("dialog", (dialog) => dialog.accept());
  await page.goto("./#/settings");
  await preview.check();
  await page.getByRole("button", { name: "Reset app" }).click();
  await expect(preview).not.toBeChecked();
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("pocket-palimpsest-")))).toEqual([]);
});

test("turned on before the end, it shows nothing", async ({ page }) => {
  const { signed: _, ...before } = world();
  await seed(page, { run: run(["early-crossing", "early-stair"], ["old-kitchen"], { inside: 2 }), notes: { ...notes(), found: at(GAME.filter((id) => id !== "last-letter")) }, world: before });
  await page.goto("./#/palimpsest");
  await touch(page, "stairs").press("Enter");
  await expect(game(page).getByRole("button", { name: "Read it" })).toHaveCount(0);
  await game(page).getByRole("button", { name: "back to The plan", exact: true }).click();
  await expect(year(page)).toHaveAccessibleName("The sheet of 1924. Turn to 1937");
});

test("a number on a slip is answered with a paper, and no slip is spent", async ({ page }) => {
  await seed(page, { run: run([], []), notes: notes(), world: world() });
  await page.goto("./#/palimpsest");
  const ask = async (number) => {
    await game(page).getByRole("button", { name: "Use a slip" }).click();
    const slip = page.locator("dialog[open]");
    await slip.locator("input").fill(number);
    await slip.getByRole("button", { name: /^Send|^Ask/ }).click();
  };
  const { slips } = await saved(page, "run");
  await ask("xlii");
  await expect(page.getByRole("dialog", { name: "A slip, sent back" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog[open]")).toHaveCount(0);
  expect((await saved(page, "run")).slips).toBe(slips);
  expect((await saved(page, "notes")).found.at(-1)).toEqual({ id: "slip-42", number: 12 });
});

test("things have more to say, after what they said, and there's something to read", async ({ page }) => {
  const kitchen = run([], ["old-kitchen"], { inside: 1 });
  await seed(page, { run: { ...kitchen, on: NEWER.sheet, tray: kitchen.other.tray, cabinet: kitchen.other.cabinet, other: { ...kitchen.other, on: OLDER.sheet, tray: kitchen.tray, cabinet: kitchen.cabinet } }, notes: notes(), world: world() });
  await page.goto("./#/palimpsest");
  const { say } = NEWER.scenes.kitchen.parts.table || {};
  if (say) {
    await touch(page, "table").press("Enter");
    await expect(says(page)).toContainText(typeof say === "string" ? say : Object.values(say)[1]);
  }
  await page.goto("./#/settings");
  await page.evaluate((r) => localStorage.setItem("pocket-palimpsest-run-v1", JSON.stringify(r)), run(["early-crossing", "early-stair"], ["old-kitchen"], { inside: 2 }));
  await page.reload();
  await page.goto("./#/palimpsest");
  await touch(page, "stairs").press("Enter");
  await expect(says(page)).toContainText("there are fourteen");
  await game(page).getByRole("button", { name: "Read it" }).click();
  await expect(page.getByRole("dialog", { name: "The key to the sheet of 1931" })).toBeVisible();
  await page.keyboard.press("Escape");
  await touch(page, "banister").press("Enter");
  await game(page).getByRole("button", { name: "Read it" }).click();
  await expect(page.getByRole("dialog", { name: "A note on the banister" })).toBeVisible();
  await page.keyboard.press("Escape");
  await game(page).getByRole("button", { name: "back to The plan", exact: true }).click();
  await expect(says(page)).toContainText("a stop that it didn't have before: 1931");
  await expect(year(page)).toHaveAccessibleName("The sheet of 1924. Turn to 1931");
});

for (const colorScheme of ["light", "dark"]) {
  test(`rooms are pencilled in, and the ones that are right are there next time (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await seed(page, { run: run(every(OLDER).filter((id) => !OLDER.plates[OLDER.truth[OLDER.sheet][id].plate].lost), every(NEWER)), notes: notes("key-1931", "pencil-note"), world: world({ attested: at([...every(OLDER), ...every(NEWER)]) }) });
    await page.goto("./#/palimpsest");
    await year(page).click();
    await expect(says(page)).toContainText("Only the front hall is in ink");
    const pick = (id) => game(page).locator(`[data-pencil="${id}"]`);
    // The Motor House, where it was; and the Cold Store, where it wasn't.
    await pick("motor").click();
    await cell(page, "D2").click();
    await expect(says(page)).toContainText("Motor House, D2–E2");
    await expect(pick("motor")).toBeDisabled();
    await game(page).getByRole("button", { name: "Put down" }).click();
    await pick("cold").click();
    const upright = await says(page).innerText();
    expect(upright).toMatch(/Cold Store, ([A-E])\d–\1\d\./);
    await game(page).getByRole("button", { name: "Turn", exact: true }).click();
    await expect(says(page)).toContainText(/Cold Store, \w(\d)–\w\1\./);
    await game(page).getByRole("button", { name: "Put down" }).click();
    // One more, and rubbed out again.
    await pick("landing").click();
    await game(page).getByRole("button", { name: "Rub out" }).click();
    await expect(pick("landing")).toBeEnabled();
    expect((await saved(page, "world")).pencil.map((o) => o.plate)).toEqual(["motor", "cold"]);
    // It's there after a reload, on the same sheet.
    await page.reload();
    await expect(year(page)).toHaveAccessibleName("The sheet of 1931. Turn to 1937");
    await expect(cell(page, "E2")).toHaveAccessibleName(/^E2, Motor House in pencil\. 1924: /);
    await game(page).getByRole("button", { name: /^Hide|^Show what you know of 1937/ }).last().click();
    await expect(cell(page, "E2")).toHaveAccessibleName(/1924: .+\. 1937: .+/);
    // Round to the newer sheet, and out.
    await year(page).click();
    await expect(year(page)).toHaveAccessibleName("The sheet of 1937. Turn to 1924");
    await leave(page);
    const after = await saved(page, "world");
    expect(after.attested.filter((a) => a.id.startsWith("mid-"))).toEqual([{ id: "mid-motor", number: 12 }]);
    expect(after.pencil.map((o) => o.plate)).toEqual(["cold"]);
    await expect(page.locator('.pal-stays__plan [aria-label="The sheet of 1931"], .pal-stays__plan').last()).toBeVisible();
    await page.getByRole("button", { name: "Set out" }).click();
    await year(page).click();
    await expect(says(page)).toContainText("In ink since you were last here: the Motor House.");
    await expect(cell(page, "D2")).toHaveAccessibleName(/^D2, Motor House in ink/);
    // It isn't joined to the hall yet, so there's no way in.
    await cell(page, "D2").click();
    await expect(game(page).getByRole("button", { name: /^Go in/ })).toHaveCount(0);
  });
}

test("the rooms there are walked, to the one that nobody pencilled", async ({ page }) => {
  await seed(page, { run: run([], []), notes: notes("key-1931", "pencil-note"), world: world({ attested: at(every(MIDDLE)) }) });
  await page.goto("./#/palimpsest");
  await year(page).click();
  await expect(says(page)).toContainText("Every room on the key is in ink.");
  await expect(game(page).locator("[data-pencil]:enabled")).toHaveCount(0);
  await cell(page, "C1").click();
  await game(page).getByRole("button", { name: /^Go in/ }).click();
  await expect(game(page).getByRole("heading", { name: "Vestibule" })).toBeVisible();
  await expect(game(page).locator(".pal-top")).toContainText("1931");
  for (const name of ["Crossing", "Space"]) {
    await game(page).locator(".pal-exits [data-door]").filter({ hasText: "north" }).click();
    await expect(game(page).getByRole("heading", { name, exact: true })).toBeVisible();
  }
  await touch(page, "chair").press("Enter");
  await expect(page.getByRole("dialog", { name: "A card on a chair" })).toBeVisible();
  await page.keyboard.press("Escape");
  await touch(page, "chair").press("Enter");
  await expect(says(page)).toContainText("XLII");
  // Back in the same room after a reload, and out by the plan.
  await page.reload();
  await expect(game(page).getByRole("heading", { name: "Space", exact: true })).toBeVisible();
  await game(page).getByRole("button", { name: "back to The plan", exact: true }).click();
  await expect(year(page)).toHaveAccessibleName("The sheet of 1931. Turn to 1937");
});

test("a pencil can be used from the keyboard", async ({ page }) => {
  await seed(page, { run: run([], []), notes: notes("key-1931"), world: world() });
  await page.goto("./#/palimpsest");
  await year(page).press("Enter");
  await expect(says(page)).toContainText("something on the banister");
  await game(page).locator('[data-pencil="reading"]').press("Enter");
  await cell(page, "A2").press("Enter");
  await expect(says(page)).toContainText("Reading Room, A2–A4");
  await expect(cell(page, "A2")).toBeFocused();
  await cell(page, "A2").press(" ");
  await expect(says(page)).toContainText(/Reading Room, A\d–C\d/);
  await game(page).getByRole("button", { name: "Put down" }).press("Enter");
  const button = game(page).getByRole("button", { name: /what you know of 1924/ });
  await expect(button).toHaveAttribute("aria-pressed", "true");
  await button.press("Enter");
  await expect(button).toHaveAttribute("aria-pressed", "false");
  await expect(button).toBeFocused();
});

const SIZES = [{ width: 320, height: 568 }, { width: 393, height: 659 }, { width: 844, height: 390 }];
test("every room up there can be tapped in every state", async ({ page }) => {
  test.setTimeout(90_000);
  await seed(page, { run: run([], []), notes: notes("key-1931"), world: world() });
  await page.goto("./#/palimpsest/plan");
  await expect(game(page).locator(".pal-plan")).toBeVisible();
  const wrong = [];
  for (const size of SIZES) {
    await page.setViewportSize(size);
    for (const plate of Object.keys(MIDDLE.scenes)) for (const [name, { there, ...pose }] of Object.entries(poses(MIDDLE, plate))) {
      await page.evaluate(stand, { plate, pose, ground: "deep", sheet: MIDDLE.sheet });
      const { reach, across, down, ...shape } = await page.evaluate(measure, WIDE);
      if (across > 0 || down > 0 || shape.broken.length || shape.small.length || shape.wrong.length) wrong.push({ plate, name, width: size.width, across, down, ...shape });
    }
  }
  expect(wrong).toEqual([]);
});

for (const size of SIZES) {
  test(`the sheet, its pencil and what's in Settings fit at ${size.width}×${size.height}`, async ({ page }) => {
    await page.setViewportSize(size);
    await seed(page, { run: run([], []), notes: notes("key-1931"), world: world({ letters: true, attested: [...at([...every(OLDER), ...every(NEWER)]), ...at(["mid-motor", "mid-crossing", "mid-crossing-west", "mid-reading"], 11)], pencil: [TRUE["mid-smoking"]] }) });
    await page.goto("./#/palimpsest");
    await year(page).click();
    // A wide font, as some phones have, and every line that can be said there.
    await game(page).evaluate((n, font) => { n.style.fontFamily = font; }, WIDE);
    const fits = () => game(page).evaluate((n) => ({
      across: n.scrollWidth - innerWidth, down: n.scrollHeight - innerHeight,
      small: [...n.querySelectorAll("button, .pal-stage--pencil [data-cell]")].filter((b) => { const r = b.getBoundingClientRect(); return r.height < 43.5 || r.width < 43.5; }).map((b) => b.textContent || b.dataset.cell),
      cut: [n.querySelector(".pal-say")].filter((s) => s.scrollHeight > s.clientHeight + 1).map((s) => s.textContent),
    }));
    const good = { across: 0, down: 0, small: [], cut: [] };
    expect(await fits(), "at first").toEqual(good);
    await game(page).getByRole("button", { name: "Show what you know of 1937 through the sheet" }).click();
    expect(await fits(), "both sheets").toEqual(good);
    await cell(page, "A5").click();
    expect(await fits(), "an outline").toEqual(good);
    await game(page).getByRole("button", { name: "Put down" }).click();
    await cell(page, "D2").click();
    expect(await fits(), "a room").toEqual(good);
    await game(page).getByRole("button", { name: "Cancel" }).click();
    // Whatever is pencilled in, and wherever it comes to stand.
    for (const card of await game(page).locator("[data-pencil]:enabled").all()) {
      await card.click();
      expect(await fits(), await says(page).innerText()).toEqual(good);
      await game(page).getByRole("button", { name: "Rub out" }).click();
    }
    await game(page).getByRole("button", { name: "Back", exact: true }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await page.goto("./#/settings");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    const box = await page.locator("label", { hasText: "After The Palimpsest" }).boundingBox();
    expect(box.height).toBeGreaterThanOrEqual(43.5);
  });
}

test("it's all there offline, and a letter comes for whoever has asked for letters", async ({ page, context }) => {
  test.setTimeout(60_000);
  await seed(page, { notes: { ...notes(), expeditions: 20 }, world: world({ letters: true, attested: at(every(MIDDLE)) }) });
  await page.goto("./");
  await expect(page.locator("#main [data-offline-status]").first()).toHaveText("Ready", { timeout: 15_000 });
  await context.setOffline(true);
  await page.goto("./#/palimpsest");
  await expect(page.getByRole("heading", { name: "Letters" })).toBeVisible();
  await expect(page.locator(".pal-letter")).toContainText(/Fenn|C\. Wray|Pell/);
  const plates = [MIDDLE.start.plate, ...Object.values(TRUE).map((e) => e.plate)];
  const seen = new Set();
  for (const plate of Object.keys(MIDDLE.scenes)) {
    await page.goto("./#/settings");
    // By its place on the sheet as it stands: the first room, those attested, and
    // then what those close in.
    await page.evaluate(([r, n]) => { localStorage.setItem("pocket-palimpsest-run-v1", JSON.stringify(r)); localStorage.setItem("pocket-palimpsest-notes-v1", JSON.stringify(n)); }, [run([], [], { up: true, inside: plates.indexOf(plate) }), notes("key-1931", "space-card")]);
    await page.reload();
    await page.goto("./#/palimpsest");
    await expect(game(page).getByRole("heading", { name: MIDDLE.plates[plate].name, exact: true })).toBeVisible();
    await expect(game(page).locator(".pal-scene [data-part]").first()).toBeAttached();
    seen.add(plate);
  }
  expect(seen.size).toBe(13);
  await context.setOffline(false);
});

test("a backup carries it to another phone but for the switch, and an older one still opens", async ({ page }) => {
  await seed(page, { run: run([], [], { up: true }), notes: notes("key-1931"), world: world({ attested: at(["mid-motor"]), pencil: [TRUE["mid-smoking"]] }) });
  await page.goto("./#/palimpsest");
  await expect(year(page)).toHaveAccessibleName("The sheet of 1931. Turn to 1937");
  await page.goto("./#/settings");
  const before = { run: await saved(page, "run"), world: await saved(page, "world") };
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Export backup" }).click()]);
  const buffer = await readFile(await download.path());
  expect(buffer.toString()).not.toContain("preview");
  const bring = async (body) => {
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "Reset app" }).click();
    await expect(page.locator("#toast")).toHaveText("Pocket was reset.");
    await page.locator("#import-file").setInputFiles({ name: "b.json", mimeType: "application/json", buffer: body });
    await expect(page.locator("#toast")).toHaveText("Backup imported.");
  };
  await bring(buffer);
  expect(await saved(page, "world")).toEqual(before.world);
  expect(await saved(page, "run")).toEqual({ ...before.run, open: false });
  await expect(page.getByRole("checkbox", { name: "After The Palimpsest" })).not.toBeChecked();
  // Without the switch, that expedition is as any other.
  await page.goto("./#/palimpsest");
  await page.getByRole("button", { name: /^Resume/ }).click();
  await expect(year(page)).toHaveAccessibleName("The sheet of 1924. Turn to 1937");
  // From before there was any of this.
  await page.goto("./#/settings");
  const old = JSON.parse(buffer.toString());
  expect(old.version).toBe(33);
  old.version = 31;
  old.data.palimpsest.run = null;
  delete old.data.palimpsest.world.pencil;
  old.data.palimpsest.world.attested = [];
  await bring(Buffer.from(JSON.stringify(old)));
  const after = await saved(page, "world");
  expect([after.pencil, after.signed]).toEqual([undefined, before.world.signed]);
});
