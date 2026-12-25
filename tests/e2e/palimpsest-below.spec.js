// The Palimpsest's third ground, two sheets deep, on screen. Everything about
// it that needs no screen is in tests/unit/palimpsest-below.test.js.
import { readFile } from "node:fs/promises";
import { test, expect } from "@playwright/test";
import { BELOW, CONTENT } from "../../app/palimpsest/content/index.js";
import { newExpedition, onSheet } from "../../app/palimpsest/engine/expedition.js";
import { facesOf } from "../../app/palimpsest/engine/grounds.js";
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

const [OLDER, NEWER] = facesOf(BELOW);
const game = (page) => page.locator("#palimpsest");
const touch = (page, key) => game(page).locator(`[data-touch="${key}"]`);
const board = (page) => page.locator(".pal-dialog--board");
const year = (page) => game(page).locator(".pal-top__year");
const at = (ids, number = 1) => ids.map((id) => ({ id, number }));
const BEFORE = at(["dynamo", "entry", "rest"]);
const READ = { v: 1, expeditions: 9, plans: [], found: at(Object.keys(CONTENT.documents)), notes: [], links: [] };
const TOLD = { v: 1, attested: [], pins: [], dry: 0, solved: BEFORE, tools: [], tool: null, letters: false, ground: "below" };
// Before the first page of a test only, so that what the game saves is kept.
const seed = (page, save) => page.addInitScript((parts) => {
  if (sessionStorage.getItem("seeded")) return;
  sessionStorage.setItem("seeded", "1");
  for (const [key, part] of Object.entries(parts)) if (part) localStorage.setItem(`pocket-palimpsest-${key}-v1`, JSON.stringify(part));
}, save);
const saved = (page, key) => page.evaluate((k) => JSON.parse(localStorage.getItem(`pocket-palimpsest-${k}-v1`)), key);
// Left first, since the game writes its own save as it goes.
const put = async (page, run) => { await page.goto("./#/settings"); await page.evaluate((r) => localStorage.setItem("pocket-palimpsest-run-v1", JSON.stringify(r)), run); await page.reload(); await page.goto("./#/palimpsest"); };
// An expedition with these rooms standing where they stood on the two sheets,
// `on` in view, and the player in the last of its rooms.
const inside = (down, up, on = OLDER, over = {}) => {
  let run = newExpedition(BELOW, { seed: "K7M2QX", number: 10, from: { solved: BEFORE.map((s) => s.id) } });
  for (const [face, ids] of [[OLDER, down], [NEWER, up]]) {
    run = onSheet(run, face.sheet);
    const rooms = ids.map((id) => face.truth[face.sheet][id]);
    const rest = [...run.tray, ...run.cabinet];
    for (const { plate } of rooms) if (rest.includes(plate)) rest.splice(rest.indexOf(plate), 1);
    run = { ...run, tray: rest.slice(0, 3), cabinet: rest.slice(3), sheets: { ...run.sheets, [face.sheet]: [...run.sheets[face.sheet].filter((r) => !rooms.some((o) => o.plate === r.plate && String(o.at) === String(r.at))), ...rooms] } };
  }
  run = onSheet(run, on.sheet);
  return { ...run, open: true, inside: run.sheets[on.sheet].length - 1, ...over };
};
const PIPES = ["old-crossing-west", "old-crossing-middle", "old-crossing-east", "old-passage-south", "old-passage-north"];
const ABOVE = ["passage-south", "refectory", "lodge", "dynamo", "furnace"];
const fits = (page) => page.evaluate(() => { const n = document.querySelector("#palimpsest"); return [n.scrollWidth - innerWidth, n.scrollHeight - innerHeight, [...n.querySelectorAll("button")].filter((b) => { const r = b.getBoundingClientRect(); return r.height < 43.5 || r.width < 43.5; }).map((b) => b.textContent)]; });

test("nobody hears of a third ground until the second story is told", async ({ page }) => {
  await seed(page, { notes: { ...READ, found: at(CONTENT.papers) }, world: { ...TOLD, solved: at(["entry"]), ground: undefined } });
  await page.goto("./#/palimpsest");
  await expect(page.locator('[data-ground="annexe"]')).toBeVisible();
  await expect(page.locator('[data-ground="below"]')).toHaveCount(0);
});

for (const colorScheme of ["light", "dark"]) {
  test(`set out on two sheets, turn from one to the other, lay on both, and leave (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await seed(page, { notes: { ...READ, found: at([...CONTENT.papers, ...CONTENT.grounds.annexe.papers]) }, world: { ...TOLD, ground: undefined } });
    await page.goto("./#/palimpsest");
    await expect(page.getByText(/two sheets deep/)).toBeVisible();
    await page.locator('[data-ground="below"]').click();
    await page.getByRole("button", { name: "Set out" }).click();
    await expect(game(page).locator(".pal-plan")).toBeVisible();
    expect((await saved(page, "run")).seed).toBe(BELOW.first);
    await expect(year(page)).toHaveAccessibleName("The sheet of 1937. Turn to 1941");
    // A room on each. The other sheet can be seen through the one in view.
    const lay = async () => {
      await game(page).locator('[data-slot="0"]').click();
      await expect(game(page).getByRole("button", { name: /^Lay it/ })).toBeEnabled();
      await page.waitForTimeout(380); // see SETTLE in ui/expedition.js
      await game(page).getByRole("button", { name: /^Lay it/ }).click();
    };
    await lay();
    await expect.poll(async () => (await saved(page, "run")).sheets["1937"].length).toBe(2);
    await expect(game(page).locator(".is-other")).toHaveCount(2); // the front door, and Room XII
    await year(page).click();
    await expect(year(page)).toBeFocused();
    await expect(year(page)).toHaveAccessibleName("The sheet of 1941. Turn to 1937");
    await expect(game(page).locator(".is-other")).toHaveCount(2);
    await lay();
    await expect.poll(async () => (await saved(page, "run")).sheets["1941"].length).toBe(3); // and Room XII
    // It comes back as it was left.
    const run = await saved(page, "run");
    await page.reload();
    await expect(year(page)).toHaveAccessibleName("The sheet of 1941. Turn to 1937");
    expect(await saved(page, "run")).toEqual(run);
    // The letter is on the older sheet.
    await year(page).click();
    await game(page).locator('[data-room="0"]').press("Enter");
    await game(page).getByRole("button", { name: /^Go in/ }).click();
    await touch(page, "letter").press("Enter");
    await expect(page.getByRole("dialog", { name: "A third letter from the Trustees" })).toBeVisible();
    await page.keyboard.press("Escape");
    await game(page).getByRole("button", { name: "back to The plan", exact: true }).click();
    await game(page).getByRole("button", { name: "Menu" }).click();
    await page.getByRole("button", { name: "Leave" }).click();
    await page.getByRole("button", { name: "Tap again to leave" }).click();
    await expect(game(page).getByRole("button", { name: "Done" })).toBeVisible();
    const [plan] = (await saved(page, "notes")).plans;
    expect([plan.ground, plan.sheet.length, plan.over.sheet.length]).toEqual(["below", 2, 3]);
    await game(page).getByRole("button", { name: "Done" }).click();
    await page.getByRole("button", { name: /^Expedition 10, 3 rooms/ }).click();
    await expect(page.getByRole("dialog", { name: "Journal" }).getByRole("img", { name: /1937|1941/ }).or(page.getByRole("dialog", { name: "Journal" }).locator("svg")).first()).toBeVisible();
  });
}

test("a lay below says what it does above", async ({ page }) => {
  // All the pipe but the last length, and a Laboratory waiting at the end of it.
  const run = inside(PIPES.slice(0, 4), [...ABOVE, "laboratory"], OLDER, { inside: null, machines: { dynamo: "running" }, coherence: 9 });
  run.cabinet = [...run.cabinet, ...run.tray.filter((id) => id !== "passage")];
  const spare = run.cabinet.indexOf("passage");
  if (!run.tray.includes("passage")) run.cabinet.splice(spare, 1);
  run.tray = ["passage"];
  run.tray.push(...run.cabinet.splice(0, 2));
  await seed(page, { run, notes: READ, world: TOLD });
  await page.goto("./#/palimpsest/plan");
  await game(page).locator('[data-slot="0"]').click();
  const words = game(page).locator(".pal-say").first();
  // Tapping a doorway stands it there, and tapping again turns it.
  const way = game(page).locator('[data-cell="E4"]');
  await expect(way).toHaveCount(1);
  let said = "";
  for (let i = 0; i < 6 && !/starts working/.test(said); i++) { await way.press("Enter"); said = await game(page).innerText(); }
  expect(said).toContain("Above, the Laboratory starts working.");
  expect(said).toContain("Above, its pipe runs under");
  await expect(words).toBeVisible();
});

test("a hollow in a wall can be opened from the room above, by tapping or by keyboard", async ({ page }) => {
  await seed(page, { run: inside([...PIPES, "old-study"], [...ABOVE, "passage-north"], NEWER, {}), notes: READ, world: TOLD });
  await page.goto("./#/palimpsest");
  await expect(game(page).getByRole("heading", { name: "Passage" })).toBeVisible();
  const none = game(page).locator("[data-hollow]");
  await expect(none).toHaveCount(1);
  await none.press("Enter");
  await expect(game(page).locator(".pal-say")).toContainText("there's an envelope");
  await game(page).getByRole("button", { name: /^Take/ }).click();
  await expect.poll(async () => (await saved(page, "run")).pockets).toEqual(["envelope"]);
  await none.click();
  await expect(game(page).locator(".pal-say")).toContainText("Four years of dust");
  // And not from one with nothing behind its walls.
  await put(page, inside([...PIPES, "old-study"], ABOVE, NEWER));
  await expect(game(page).getByRole("heading", { name: "Furnace Room" })).toBeVisible();
  await expect(none).toHaveCount(0);
});

test("the bells are put in order two at a time", async ({ page }) => {
  await seed(page, { run: inside(["old-kitchen"], []), notes: READ, world: TOLD });
  await page.goto("./#/palimpsest");
  await touch(page, "bells").press("Enter");
  const { order, names, say } = BELOW.puzzles.bells;
  const spot = (i) => board(page).locator(`[data-on="at-${i}"]`);
  const now = [...order.begin];
  for (const [i, want] of order.answer.entries()) {
    const j = now.indexOf(want);
    if (i === j) continue;
    await spot(i).click();
    await spot(j).click();
    [now[i], now[j]] = [now[j], now[i]];
    await expect(spot(i)).toHaveAccessibleName(new RegExp(`: labelled ${names[want]}$`));
  }
  await expect(board(page).locator(".pal-board__say")).toHaveText(say.solved);
  await board(page).getByRole("button", { name: "Close" }).click();
  await touch(page, "hoist").press("Enter");
  await expect(game(page).locator(".pal-say")).toContainText("A flat wooden box");
});

test("the telephone and the glass answer to a choice", async ({ page }) => {
  await seed(page, { run: inside(["old-crossing-middle", "old-crossing-west", "old-telephone"], []), notes: READ, world: TOLD });
  await page.goto("./#/palimpsest");
  await touch(page, "telephone").press("Enter");
  await game(page).getByRole("button", { name: "Library" }).click();
  await expect(game(page).locator(".pal-say")).toContainText("reproachfully");
  await touch(page, "telephone").press("Enter");
  await game(page).getByRole("button", { name: "Tracing Room" }).click();
  await expect(page.getByRole("dialog", { name: "A telephone call" })).toBeVisible();
  await page.keyboard.press("Escape");
  await put(page, inside(["old-waiting", "old-passage-south", "old-passage-north", "old-tracing"], []));
  await touch(page, "glass").press("Enter");
  await game(page).getByRole("button", { name: BELOW.puzzles.hands.choices.at(-1)[1] }).click();
  await expect(game(page).locator(".pal-say")).toContainText("they stop being two");
});

test("the third form is sent from the older sheet, and the story goes on", async ({ page }) => {
  await seed(page, { run: inside([], [], OLDER, { inside: 0 }), notes: READ, world: TOLD });
  await page.goto("./#/palimpsest");
  await touch(page, "form").press("Enter");
  const { form, say } = BELOW.puzzles.supper;
  for (const [i, { label }] of form.blanks.entries()) await board(page).getByLabel(label).selectOption(form.answer[i]);
  await board(page).getByRole("button", { name: "Send it" }).click();
  await expect(board(page).locator(".pal-board__say")).toHaveText(say.solved);
  await board(page).getByRole("button", { name: "Close" }).click();
  await expect(page.getByRole("dialog", { name: "A reply" })).toBeVisible();
  await page.keyboard.press("Escape");
  await game(page).getByRole("button", { name: "back to The plan", exact: true }).click();
  await game(page).getByRole("button", { name: "Menu" }).click();
  await page.getByRole("button", { name: "Leave" }).click();
  await page.getByRole("button", { name: "Tap again to leave" }).click();
  await game(page).getByRole("button", { name: "Set out again" }).click();
  await expect(game(page).locator(".pal-plan")).toContainText("Boardroom");
  await page.goto("./#/palimpsest");
  await expect(page.getByRole("button", { name: "Resume" })).toBeVisible();
  // They end with the last ground: see palimpsest-deep.spec.js.
  await expect(page.getByRole("heading", { name: "Letters" })).toHaveCount(1);
});

test("rooms in ink are pinned for each sheet, and stand on their own", async ({ page }) => {
  await seed(page, { notes: READ, world: { ...TOLD, attested: at(["old-study", "old-kitchen", "furnace", "lodge"]) } });
  await page.goto("./#/palimpsest");
  for (const id of ["old-study", "old-kitchen", "furnace", "lodge"]) { await page.locator(`[data-pin="${id}"]`).click(); await expect(page.locator(`[data-pin="${id}"]`)).toHaveAttribute("aria-pressed", "true"); }
  await page.getByRole("button", { name: "Set out" }).click();
  await expect(game(page).locator(".pal-plan")).toContainText("Study");
  const { sheets } = await saved(page, "run");
  expect([sheets["1937"].map((r) => r.plate), sheets["1941"].map((r) => r.plate).sort()]).toEqual([["vestibule", "study", "kitchen"], ["furnace", "lodge", "twelfth", "vestibule"]]);
});

test("every room of both sheets can be tapped in every state", async ({ page }) => {
  test.setTimeout(90_000);
  await seed(page, { run: inside([], [], OLDER, { inside: null }), world: TOLD });
  await page.goto("./#/palimpsest/plan");
  await expect(game(page).locator(".pal-plan")).toBeVisible();
  const wrong = [];
  for (const size of [{ width: 320, height: 568 }, { width: 393, height: 659 }, { width: 844, height: 390 }]) {
    await page.setViewportSize(size);
    for (const face of [OLDER, NEWER]) for (const plate of Object.keys(face.scenes)) {
      // The rooms of 1941 that are as they were have a test of their own.
      if (face === NEWER && JSON.stringify(face.scenes[plate]) === JSON.stringify(CONTENT.scenes[plate])) continue;
      for (const [name, { there, ...pose }] of Object.entries(poses(face, plate))) {
        await page.evaluate(stand, { plate, pose, ground: "below", sheet: face.sheet });
        const { reach, across, down, ...shape } = await page.evaluate(measure, WIDE);
        if (across > 0 || down > 0 || shape.broken.length || shape.small.length || shape.wrong.length) wrong.push({ sheet: face.sheet, plate, name, width: size.width, across, down, ...shape });
      }
    }
  }
  expect(wrong).toEqual([]);
});

for (const size of [{ width: 320, height: 568 }, { width: 393, height: 659 }, { width: 844, height: 390 }]) {
  test(`both plans, the bells, the form and the summary fit at ${size.width}×${size.height}`, async ({ page }) => {
    await page.setViewportSize(size);
    await seed(page, { notes: READ, world: { ...TOLD, attested: at([...PIPES, "old-study", "dynamo"]) } });
    await page.goto("./#/palimpsest");
    const wide = () => game(page).evaluate((n, font) => { n.style.fontFamily = font; }, WIDE);
    for (const [ids, part] of [[["old-kitchen"], "bells"], [[], "form"]]) {
      await put(page, inside(ids, []));
      await wide();
      await touch(page, part).press("Enter");
      await expect(board(page)).toBeVisible();
      expect(await board(page).evaluate((n) => ({
        across: n.scrollWidth - n.clientWidth,
        small: [...n.querySelectorAll("button, select")].filter((b) => { const r = b.getBoundingClientRect(); return r.height < 43.5 || r.width < 43.5; }).length,
        cut: [...n.querySelectorAll("button *")].filter((m) => m.scrollWidth > m.clientWidth + 1 && m.clientWidth).map((m) => m.textContent),
      })), part).toEqual({ across: 0, small: 0, cut: [] });
    }
    for (const face of [OLDER, NEWER]) {
      await put(page, inside([...PIPES, "old-study"], [...ABOVE, "laboratory"], face, { inside: null }));
      await expect(game(page).locator(".pal-plan")).toBeVisible();
      await wide();
      expect(await fits(page), face.sheet).toEqual([0, 0, []]);
      await game(page).locator('[data-slot="0"]').click();
      expect(await fits(page), `${face.sheet}, a plate chosen`).toEqual([0, 0, []]);
    }
    // A room with a hollow has one more button than any other.
    await put(page, inside([...PIPES, "old-study"], [...ABOVE, "passage-north"], NEWER));
    await wide();
    await expect(game(page).locator("[data-hollow]")).toBeVisible();
    expect(await fits(page), "a hollow").toEqual([0, 0, []]);
    const say = game(page).locator(".pal-say");
    await game(page).locator("[data-hollow]").click();
    expect(await say.evaluate((n) => n.scrollHeight - n.clientHeight)).toBeLessThanOrEqual(0);
    await put(page, inside([...PIPES, "old-study"], [...ABOVE, "laboratory"], NEWER, { inside: null }));
    await page.goto("./#/palimpsest/plan");
    await game(page).getByRole("button", { name: "Menu" }).click();
    await page.getByRole("button", { name: "Leave" }).click();
    await page.getByRole("button", { name: "Tap again to leave" }).click();
    await wide();
    await expect(game(page).getByRole("button", { name: "Done" })).toBeVisible();
    expect((await fits(page))[0]).toBe(0);
    expect((await fits(page))[2]).toEqual([]);
  });
}

test("every room there opens offline, on both sheets", async ({ page, context }) => {
  test.setTimeout(60_000);
  await seed(page, { notes: READ, world: TOLD });
  await page.goto("./");
  await expect(page.locator("#main [data-offline-status]").first()).toHaveText("Ready", { timeout: 15_000 });
  await context.setOffline(true);
  await page.goto("./#/palimpsest");
  const seen = new Set();
  for (const face of [OLDER, NEWER]) {
    const every = (of) => Object.entries(of.truth[of.sheet]).filter(([, e]) => !of.plates[e.plate].lost).map(([id]) => id);
    const all = inside(every(OLDER), every(NEWER), face);
    for (const [i, { plate }] of all.sheets[face.sheet].entries()) {
      if (seen.has(`${face.sheet} ${plate}`)) continue;
      seen.add(`${face.sheet} ${plate}`);
      await put(page, { ...all, inside: i });
      await expect(game(page).getByRole("heading", { name: face.plates[plate].name })).toBeVisible();
      await expect(game(page).locator(".pal-scene [data-part]").first()).toBeAttached();
    }
  }
  expect(seen.size).toBe(Object.keys(OLDER.scenes).length + Object.keys(NEWER.scenes).length);
  await page.getByRole("button", { name: "Journal" }).click();
  await page.locator('[data-key="doc:photo-supper"]').click();
  await expect(page.locator(".pal-picture")).toBeVisible();
  await context.setOffline(false);
});

test("a backup carries two sheets to another phone", async ({ page }) => {
  const plan = { number: 9, seed: "K7M2QX", sheet: [OLDER.start, OLDER.truth["1937"]["old-kitchen"]], cut: [], ink: [1], coherence: 4, over: { sheet: [NEWER.start, NEWER.truth["1941"].lodge], cut: [], ink: [1] }, ground: "below" };
  await seed(page, { run: inside(PIPES, ABOVE, NEWER, { inside: null }), notes: { ...READ, plans: [plan] }, world: { ...TOLD, attested: at(["old-study"]), pins: ["old-study"] } });
  await page.goto("./#/palimpsest/plan");
  await expect(game(page).locator(".pal-plan")).toBeVisible();
  await page.goto("./#/settings");
  const before = { run: await saved(page, "run"), notes: await saved(page, "notes"), world: await saved(page, "world") };
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Export backup" }).click()]);
  const buffer = await readFile(await download.path());
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Reset app" }).click();
  await expect(page.locator("#toast")).toHaveText("Pocket was reset.");
  await page.locator("#import-file").setInputFiles({ name: "b.json", mimeType: "application/json", buffer });
  await expect(page.locator("#toast")).toHaveText("Backup imported.");
  expect(await saved(page, "run")).toEqual({ ...before.run, open: false });
  expect((await saved(page, "notes")).plans).toEqual([plan]);
  expect(await saved(page, "world")).toEqual(before.world);
  await page.goto("./#/palimpsest");
  await page.getByRole("button", { name: "Resume" }).click();
  await expect(year(page)).toHaveAccessibleName("The sheet of 1941. Turn to 1937");
});
