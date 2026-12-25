// The end of what comes after the end of The Palimpsest, on screen: the plate
// that is chosen, the house drawn over the first, and what is kept. What needs no
// screen is in tests/unit/palimpsest-second.test.js. Spoilers.
import { readFile } from "node:fs/promises";
import { test, expect } from "@playwright/test";
import { THINGS } from "../../app/palimpsest/content/epilogue.js";
import { CONTENT, DEEP, FAIR } from "../../app/palimpsest/content/index.js";
import { newExpedition } from "../../app/palimpsest/engine/expedition.js";
import { firstHouse, parseHouse } from "../../scripts/epilogue/check.mjs";
import { HOUSES } from "../../scripts/epilogue/houses.mjs";
import { layAll } from "../../scripts/palimpsest-checks.mjs";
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

const PLACE = "C3-C4";
const FIRST = firstHouse(PLACE);
const { middle: MIDDLE } = DEEP;
const TRUE = MIDDLE.truth[MIDDLE.sheet];
const game = (page) => page.locator("#palimpsest");
const touch = (page, key) => game(page).locator(`[data-touch="${key}"]`);
const says = (page) => game(page).locator(".pal-say");
const dialog = (page) => page.locator("dialog[open]");
const back = (page) => game(page).getByRole("button", { name: "back to The plan", exact: true });
const at = (ids, number = 1) => ids.map((id) => ({ id, number }));
const LAST = ["second-letter", "pencil-label", "field-1-later"];
const notes = (...more) => ({ v: 1, expeditions: 11, plans: [], found: at([...Object.keys(CONTENT.documents).filter((id) => !LAST.includes(id)), ...more]), notes: [], links: [] });
const SOLVED = ["dynamo", "entry", "rest", "supper", "first", ...Object.values(THINGS).map((t) => t.when.solved)];
const world = (more = {}) => ({ v: 1, attested: at(Object.keys(TRUE)), pins: [], dry: 0, solved: at([...new Set(SOLVED)]), tools: [], tool: null, letters: true, ground: "fair", signed: { number: 11, sheet: FIRST, cut: [] }, ...more });
const seed = (page, save, { on = true } = {}) => page.addInitScript(([parts, preview]) => {
  if (sessionStorage.getItem("seeded")) return;
  sessionStorage.setItem("seeded", "1");
  if (preview) localStorage.setItem("pocket-palimpsest-preview-v1", "on");
  for (const [key, part] of Object.entries(parts)) if (part) localStorage.setItem(`pocket-palimpsest-${key}-v1`, JSON.stringify(part));
}, [save, on]);
const saved = (page, key) => page.evaluate((k) => JSON.parse(localStorage.getItem(`pocket-palimpsest-${k}-v1`)), key);
// The second house, in the order it can be laid.
const whole = (kind) => layAll(FAIR.over[kind], parseHouse(HOUSES[kind][PLACE]), { under: FIRST }).sheets.new;
// All of it but the last few rooms, whose plates are in the tray.
const house = (kind, { but = 0, inside = null } = {}) => {
  const plan = whole(kind);
  const run = layAll(FAIR.over[kind], plan.slice(0, plan.length - but), { under: FIRST });
  const all = [...run.tray, ...run.cabinet];
  for (const { plate } of plan.slice(plan.length - but)) { all.splice(all.indexOf(plate), 1); all.unshift(plate); }
  return { ...run, number: 12, tray: all.slice(0, 4), cabinet: all.slice(4), open: true, inside: typeof inside === "string" ? run.sheets.new.findIndex((e) => e.plate === inside) : inside };
};
const over = (kind) => ({ number: 12, sheet: house(kind).sheets.new, cut: [] });
// On the oldest sheet, in the Field Room.
const field = (solved) => {
  const start = newExpedition(DEEP, { seed: "K7M2QX", number: 13, from: { solved } });
  const truth = DEEP.truth[DEEP.sheet];
  const stood = Object.values(truth).filter((e) => e.plate === "field").slice(0, 1);
  const rest = Object.entries(DEEP.plates).flatMap(([id, p]) => new Array(p.copies).fill(id));
  for (const { plate } of stood) rest.splice(rest.indexOf(plate), 1);
  return { ...start, sheets: { ...start.sheets, [DEEP.sheet]: [DEEP.start, ...stood] }, tray: rest.slice(0, 3), cabinet: rest.slice(3), open: true, inside: 1 };
};
const goIn = async (page, name) => { await game(page).locator(".pal-plan [data-room]").and(page.getByRole("button", { name })).press("Enter"); await game(page).getByRole("button", { name: /^Go in/ }).click(); };
const above = (inside) => ({ ...newExpedition(DEEP, { seed: "K7M2QX", number: 12 }), open: true, up: true, inside });
const SPACE = [MIDDLE.start.plate, ...Object.values(TRUE).map((e) => e.plate)].indexOf("space");

for (const colorScheme of ["light", "dark"]) {
  test(`a plate is chosen, and can be changed or put back (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await seed(page, { run: above(SPACE), notes: notes(), world: world({ ground: "deep" }) });
    await page.goto("./#/palimpsest");
    const look = async () => { await touch(page, "chair").press("Enter"); await game(page).getByRole("button", { name: "Look at the plate" }).click(); };
    await look();
    await expect(dialog(page).locator("[data-keep]")).toHaveCount(3);
    await expect(dialog(page).getByRole("button", { name: "Put it back" })).toHaveCount(0);
    // Closed without choosing, nothing is chosen.
    await page.keyboard.press("Escape");
    await expect(dialog(page)).toHaveCount(0);
    await expect(touch(page, "chair")).toBeFocused();
    expect((await saved(page, "world")).yours).toBeUndefined();
    await look();
    await dialog(page).locator('[data-keep="corner"]').press("Enter");
    await expect(says(page)).toContainText("in the cabinet of the new sheet");
    expect((await saved(page, "world")).yours).toBe("corner");
    await look();
    await expect(dialog(page).locator('[aria-pressed="true"]')).toHaveCount(1);
    await dialog(page).locator('[data-keep="ends"]').click();
    expect((await saved(page, "world")).yours).toBe("ends");
    await look();
    await dialog(page).getByRole("button", { name: "Put it back" }).click();
    await expect(says(page)).toContainText("only a new sheet again");
    expect((await saved(page, "world")).yours).toBeUndefined();
  });

  test(`a second house is laid over the first and signed, and both are kept (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await seed(page, { notes: notes(), world: world({ yours: "bay" }) });
    await page.goto("./#/palimpsest");
    await expect(page.getByText(/Plate XLII is in the cabinet of the new sheet/)).toBeVisible();
    await expect(page.getByRole("heading", { name: "The house", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Set out", exact: true }).click();
    await expect(says(page)).toContainText("Your first house shows through from below. Miss Lorne's was at C3–C4. It's ringed.");
    await expect(game(page).locator(".pal-plan__place")).toHaveCount(1);
    await expect(game(page).locator(".pal-plan .is-other")).toHaveCount(FIRST.length);
    const fresh = await saved(page, "run");
    expect([fresh.yours, fresh.sheets.first, fresh.coherence]).toEqual(["bay", FIRST, FAIR.rules.coherence + 2]);
    // Its number is a plate now, and no longer a paper.
    await game(page).getByRole("button", { name: "Use a slip" }).click();
    await dialog(page).locator("input").fill("XLII");
    await dialog(page).getByRole("button", { name: /^Send|^Ask/ }).click();
    await expect(dialog(page)).toHaveCount(0);
    expect((await saved(page, "run")).tray).toContain("bay");
    // Most of the way there, one room short.
    await page.goto("./#/settings");
    await page.evaluate((r) => localStorage.setItem("pocket-palimpsest-run-v1", JSON.stringify(r)), house("bay", { but: 1 }));
    await page.reload();
    await page.goto("./#/palimpsest");
    const last = whole("bay").at(-1);
    await game(page).locator('[data-slot="0"]').click();
    const spot = `${"ABCDE"[last.at[0]]}${last.at[1] + 1}`;
    for (let i = 0; i < 12 && !(await game(page).innerText()).includes("would have what they asked for"); i++) await game(page).locator(`[data-cell="${spot}"]`).first().press("Enter");
    await game(page).getByRole("button", { name: /^Lay it/ }).click();
    await expect(says(page)).toContainText("Everybody has what they asked for");
    await goIn(page, /^Vestibule/);
    await touch(page, "survey").press("Enter");
    await expect(dialog(page).locator("li.is-met")).toHaveCount(9);
    await expect(dialog(page).locator("li.is-mine")).toContainText("Miss Lorne's was at C3–C4.");
    await dialog(page).getByRole("button", { name: "Sign it" }).click();
    const letter = page.getByRole("dialog", { name: "Another letter from everybody" });
    await expect(letter).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(says(page)).toContainText("One of them is yours.");
    await touch(page, "letter").press("Enter");
    await expect(letter).toBeVisible();
    await page.keyboard.press("Escape");
    const after = await saved(page, "world");
    expect(after.signed).toEqual(world().signed);
    expect([after.over.number, after.over.sheet]).toEqual([12, house("bay").sheets.new]);
    await page.goto("./#/palimpsest");
    const card = page.locator(".pal-house");
    await expect(card.getByRole("heading", { name: "Both houses" })).toBeVisible();
    await expect(card.locator("svg.pal-plan")).toHaveCount(2);
    await expect(card.getByRole("img", { name: "The front door, with a letter flap in it" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Letters" })).toHaveCount(0);
  });
}

test("there is one thing more, and nothing says so", async ({ page }) => {
  await seed(page, { run: house("ends", { inside: "middle" }), notes: notes("second-letter"), world: world({ yours: "ends", over: over("ends") }) });
  await page.goto("./#/palimpsest");
  await touch(page, "line").press("Enter");
  await game(page).getByRole("button", { name: "Read it" }).click();
  await expect(page.getByRole("dialog", { name: "A label on a pencil" })).toBeVisible();
  await page.keyboard.press("Escape");
  await touch(page, "line").press("Enter");
  await game(page).getByRole("button", { name: "Take it" }).click();
  await expect(says(page)).toContainText("It's warm");
  await back(page).click();
  await goIn(page, /^Vestibule/);
  await touch(page, "flap").press("Enter");
  await game(page).getByRole("button", { name: "Use the pencil" }).click();
  await expect(says(page)).toContainText("a long way down");
  await expect(touch(page, "flap")).toHaveCount(0);
  await page.goto("./#/palimpsest");
  await expect(page.getByRole("img", { name: "The front door, standing open" })).toBeVisible();
  // Then on the oldest sheet, the book has another page, beside the first.
  await page.goto("./#/settings");
  const old = (await saved(page, "world")).solved.map((x) => x.id);
  await page.evaluate((r) => localStorage.setItem("pocket-palimpsest-run-v1", JSON.stringify(r)), field(old));
  await page.reload();
  await page.goto("./#/palimpsest");
  await touch(page, "book").press("Enter");
  await expect(says(page)).toContainText("had stuck together");
  await game(page).getByRole("button", { name: "The page after" }).click();
  await expect(page.getByRole("dialog", { name: "The field book, the same evening" })).toBeVisible();
  await page.keyboard.press("Escape");
  await touch(page, "book").press("Enter");
  await game(page).getByRole("button", { name: CONTENT.documents["field-1"].title, exact: true }).click();
  await expect(page.getByRole("dialog", { name: CONTENT.documents["field-1"].title })).toBeVisible();
});

test("things are put out in the player's own room, no more than there's room for", async ({ page }) => {
  await seed(page, { run: house("corner", { inside: "corner" }), notes: notes(), world: world({ yours: "corner", solved: at(SOLVED.filter((id) => id !== "clock")) }) });
  await page.goto("./#/palimpsest");
  await expect(game(page).getByRole("heading", { name: "Your Room" })).toBeVisible();
  await touch(page, "box").press("Enter");
  await game(page).getByRole("button", { name: "Look in the box" }).click();
  // Only what has come of something that was put right.
  await expect(dialog(page).locator("[data-keep]")).toHaveCount(Object.keys(THINGS).length - 1);
  const picks = ["model", "cress", "key", "broth", "seat"];
  for (const id of picks) await dialog(page).locator(`[data-keep="${id}"]`).press("Enter");
  await expect(dialog(page).locator('[data-keep="seat"]')).toBeFocused();
  await expect(dialog(page).locator('[data-keep="twenty"]')).toBeDisabled();
  await dialog(page).locator('[data-keep="broth"]').click();
  await dialog(page).locator('[data-keep="twenty"]').click();
  await page.keyboard.press("Escape");
  for (const [id, n] of [["model", 1], ["cress", 1], ["key", 1], ["broth", 0], ["seat", 1], ["twenty", 1], ["clock", 0], ["wax", 0]]) await expect(touch(page, id), id).toHaveCount(n);
  await page.reload();
  await touch(page, "key").press("Enter");
  await expect(says(page)).toContainText("On a hook of its own");
  await touch(page, "bed").press("Enter");
  await expect(says(page)).toContainText("somebody humming");
  expect((await saved(page, "world")).things).toEqual(["model", "cress", "key", "seat", "twenty"]);
});

test("turned off part of the way through, the expedition goes on, and the next is as it was before", async ({ page }) => {
  await seed(page, { run: house("bay"), notes: notes("second-letter"), world: world({ yours: "bay", over: over("bay") }) }, { on: false });
  await page.goto("./#/palimpsest");
  await expect(says(page)).toContainText("Everybody has what they asked for");
  // The journal has one new sheet, the one that is under way.
  await game(page).getByRole("button", { name: "Journal" }).click();
  await dialog(page).getByRole("button", { name: /^The Trestle/ }).click();
  await expect(dialog(page).getByRole("button", { name: "The new sheet" })).toHaveCount(1);
  await expect(dialog(page)).toContainText("to see how a house might go together");
  await expect(dialog(page).locator(".pal-plan__place")).toHaveCount(1);
  await expect(dialog(page).getByRole("button", { name: "C4, blank, ringed" })).toBeAttached();
  await page.keyboard.press("Escape");
  await game(page).getByRole("button", { name: "Menu" }).click();
  await page.getByRole("button", { name: "Leave" }).click();
  await page.getByRole("button", { name: "Tap again to leave" }).click();
  await game(page).getByRole("button", { name: "Done" }).click();
  // The first house, and nothing of another.
  await expect(page.getByRole("heading", { name: "The house", exact: true })).toBeVisible();
  await expect(page.getByText("on expedition 11")).toBeVisible();
  await page.getByRole("button", { name: "Set out", exact: true }).click();
  await expect(game(page).locator(".pal-plan__place, .pal-plan .is-other")).toHaveCount(0);
  const run = await saved(page, "run");
  expect([run.yours, run.sheets.first, run.coherence]).toEqual([undefined, undefined, FAIR.rules.coherence]);
  // Nothing that was chosen or signed has gone.
  const kept = await saved(page, "world");
  expect([kept.yours, kept.over.number, kept.signed.number]).toEqual(["bay", 12, 11]);
});

test("the list says what the plan shows, and what stands in the house below", async ({ page }) => {
  await seed(page, { run: house("ends"), notes: notes(), world: world({ yours: "ends" }) });
  await page.goto("./#/palimpsest");
  await game(page).getByRole("button", { name: "Menu" }).click();
  await page.getByRole("button", { name: "The plan as a list" }).click();
  await expect(page.getByRole("heading", { name: "The house below" })).toBeVisible();
  await expect(game(page)).toContainText("Miss Lorne's Room, C3–C4.");
  await expect(game(page)).toContainText("It's over where Miss Lorne's was.");
});

test("a backup carries both houses and what was chosen, and one from before still opens", async ({ page }) => {
  await seed(page, { run: house("corner"), notes: notes("second-letter"), world: world({ yours: "corner", over: over("corner"), things: ["cress", "wax"] }) });
  await page.goto("./#/palimpsest");
  await expect(game(page).locator(".pal-plan")).toBeVisible();
  await page.goto("./#/settings");
  const before = { run: await saved(page, "run"), world: await saved(page, "world") };
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Export backup" }).click()]);
  const buffer = await readFile(await download.path());
  const bring = async (body) => {
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Reset app" }).click();
    await expect(page.locator("#toast")).toHaveText("Pocket was reset.");
    await page.locator("#import-file").setInputFiles({ name: "b.json", mimeType: "application/json", buffer: body });
    await expect(page.locator("#toast")).toHaveText("Backup imported.");
  };
  await bring(buffer);
  expect(await saved(page, "world")).toEqual(before.world);
  expect(await saved(page, "run")).toEqual({ ...before.run, open: false });
  const old = JSON.parse(buffer.toString());
  old.version = 32;
  old.data.palimpsest.run = null;
  for (const key of ["yours", "over", "things"]) delete old.data.palimpsest.world[key];
  await bring(Buffer.from(JSON.stringify(old)));
  const after = await saved(page, "world");
  expect([after.yours, after.over, after.things, after.signed]).toEqual([undefined, undefined, undefined, before.world.signed]);
});

const SIZES = [{ width: 320, height: 568 }, { width: 393, height: 659 }, { width: 844, height: 390 }];
test("the player's own room, and the hall, can be tapped in every state", async ({ page }) => {
  test.setTimeout(90_000);
  await seed(page, { run: house("ends"), notes: notes(), world: world({ yours: "ends" }) });
  await page.goto("./#/palimpsest/plan");
  await expect(game(page).locator(".pal-plan")).toBeVisible();
  const wrong = [];
  for (const size of SIZES) {
    await page.setViewportSize(size);
    for (const plate of [...Object.keys(FAIR.over), "vestibule"]) for (const [name, { there, ...pose }] of Object.entries(poses(FAIR, plate))) {
      await page.evaluate(stand, { plate, pose, ground: "fair", drawn: FAIR.plates[plate].drawn || plate });
      const { reach, across, down, ...shape } = await page.evaluate(measure, WIDE);
      if (across > 0 || down > 0 || shape.broken.length || shape.small.length || shape.wrong.length) wrong.push({ plate, name, width: size.width, across, down, ...shape });
    }
  }
  expect(wrong).toEqual([]);
});

for (const size of SIZES) {
  test(`the plan, both dialogs and the houses fit at ${size.width}×${size.height}`, async ({ page }) => {
    await page.setViewportSize(size);
    await seed(page, { run: house("bay", { inside: "bay" }), notes: notes("second-letter"), world: world({ yours: "bay", over: over("bay") }) });
    await page.goto("./#/palimpsest");
    const wide = () => page.evaluate((font) => { document.body.style.fontFamily = font; document.querySelector("#palimpsest").style.fontFamily = font; }, WIDE);
    await wide();
    const small = () => page.evaluate(() => {
      const box = document.querySelector("dialog[open]") || document.querySelector("#palimpsest");
      const { left, right, top, bottom } = box.getBoundingClientRect();
      return { across: Math.max(0, box.scrollWidth - Math.ceil(right - left)), out: left < 0 || top < 0 || right > innerWidth + 0.5 || bottom > innerHeight + 0.5, small: [...box.querySelectorAll("button")].filter((b) => { const r = b.getBoundingClientRect(); return r.width && (r.height < 43.5 || r.width < 43.5); }).map((b) => b.textContent) };
    });
    const good = { across: 0, out: false, small: [] };
    await touch(page, "box").press("Enter");
    await game(page).getByRole("button", { name: "Look in the box" }).click();
    expect(await small(), "the box").toEqual(good);
    await dialog(page).locator("[data-keep]").last().scrollIntoViewIfNeeded();
    await dialog(page).locator("[data-keep]").last().click();
    await page.keyboard.press("Escape");
    await back(page).click();
    expect(await small(), "the plan").toEqual(good);
    await page.goto("./#/settings");
    await page.evaluate((r) => localStorage.setItem("pocket-palimpsest-run-v1", JSON.stringify(r)), above(SPACE));
    await page.reload();
    await page.goto("./#/palimpsest");
    await wide();
    await touch(page, "chair").press("Enter");
    await game(page).getByRole("button", { name: "Look at the plate" }).click();
    expect(await small(), "the plate").toEqual(good);
    await dialog(page).getByRole("button", { name: "Put it back" }).scrollIntoViewIfNeeded();
    await dialog(page).getByRole("button", { name: "Put it back" }).click();
    await page.goto("./#/settings");
    await page.goto("./#/palimpsest/none");
    await page.goto("./#/palimpsest");
    await wide();
    await expect(page.locator(".pal-house")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
}

test("the second house is there offline, with every room it can have", async ({ page, context }) => {
  test.setTimeout(60_000);
  await seed(page, { notes: notes(), world: world({ yours: "ends" }) });
  await page.goto("./");
  await expect(page.locator("#main [data-offline-status]").first()).toHaveText("Ready", { timeout: 15_000 });
  await context.setOffline(true);
  for (const kind of Object.keys(FAIR.over)) {
    await page.goto("./#/settings");
    await page.evaluate((r) => localStorage.setItem("pocket-palimpsest-run-v1", JSON.stringify(r)), house(kind, { inside: kind }));
    await page.reload();
    await page.goto("./#/palimpsest");
    await expect(game(page).getByRole("heading", { name: "Your Room" })).toBeVisible();
    await expect(game(page).locator('.pal-scene [data-part="box"]')).toBeAttached();
  }
  await context.setOffline(false);
});
