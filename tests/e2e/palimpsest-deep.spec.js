// The Palimpsest's fourth ground and its last, on screen. Everything about them
// that needs no screen is in tests/unit/palimpsest-deep.test.js and -fair.
import { readFile } from "node:fs/promises";
import { test, expect } from "@playwright/test";
import { CONTENT, DEEP, FAIR } from "../../app/palimpsest/content/index.js";
import { newExpedition, onSheet } from "../../app/palimpsest/engine/expedition.js";
import { facesOf } from "../../app/palimpsest/engine/grounds.js";
import { layAll } from "../../scripts/palimpsest-checks.mjs";
import { FAIR_WHERE } from "../../scripts/palimpsest-clues.mjs";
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

const [OLDER, NEWER] = facesOf(DEEP);
const game = (page) => page.locator("#palimpsest");
const touch = (page, key) => game(page).locator(`[data-touch="${key}"]`);
const board = (page) => page.locator(".pal-dialog--board");
const year = (page) => game(page).locator(".pal-top__year");
const says = (page) => game(page).locator(".pal-say");
const at = (ids, number = 1) => ids.map((id) => ({ id, number }));
const BEFORE = ["dynamo", "entry", "rest", "supper"];
const papers = (...skip) => at(Object.keys(CONTENT.documents).filter((id) => !skip.some((g) => g.papers.includes(id))));
const notes = (list) => ({ v: 1, expeditions: 9, plans: [], found: list, notes: [], links: [] });
const world = (solved, ground, more = {}) => ({ v: 1, attested: [], pins: [], dry: 0, solved: at(solved), tools: [], tool: null, letters: false, ground, ...more });
const DOWN = world(BEFORE, "deep");
const LAST = world([...BEFORE, "first"], "fair");
// Before the first page of a test only, so that what the game saves is kept.
const seed = (page, save) => page.addInitScript((parts) => {
  if (sessionStorage.getItem("seeded")) return;
  sessionStorage.setItem("seeded", "1");
  for (const [key, part] of Object.entries(parts)) if (part) localStorage.setItem(`pocket-palimpsest-${key}-v1`, JSON.stringify(part));
}, save);
const saved = (page, key) => page.evaluate((k) => JSON.parse(localStorage.getItem(`pocket-palimpsest-${k}-v1`)), key);
const put = async (page, run) => { await page.goto("./#/settings"); await page.evaluate((r) => localStorage.setItem("pocket-palimpsest-run-v1", JSON.stringify(r)), run); await page.reload(); await page.goto("./#/palimpsest"); };
// An expedition with these rooms standing where they stood on the two sheets,
// `on` in view, and the player in the last of its rooms.
const inside = (down, up, on = OLDER, over = {}) => {
  let run = newExpedition(DEEP, { seed: "K7M2QX", number: 10, from: { solved: BEFORE } });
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
// The house in scripts/palimpsest-clues.mjs, or its first few rooms.
const whole = layAll(FAIR, FAIR_WHERE.plan).sheets.new;
const house = (rooms = whole.length, over = {}) => { const run = layAll(FAIR, whole.slice(0, rooms)); const all = [...run.tray, ...run.cabinet]; return { ...run, number: 12, tray: all.slice(0, 4), cabinet: all.slice(4), open: true, inside: null, ...over }; };
const fits = (page) => page.evaluate(() => { const n = document.querySelector("#palimpsest"); return [n.scrollWidth - innerWidth, n.scrollHeight - innerHeight, [...n.querySelectorAll("button")].filter((b) => { const r = b.getBoundingClientRect(); return r.height < 43.5 || r.width < 43.5; }).map((b) => b.textContent)]; });
const leave = async (page) => {
  await game(page).getByRole("button", { name: "Menu" }).click();
  await page.getByRole("button", { name: "Leave" }).click();
  await page.getByRole("button", { name: "Tap again to leave" }).click();
};

test("each of the last two grounds is found when the story before it ends", async ({ page }) => {
  await seed(page, { notes: notes(papers(DEEP, FAIR)), world: world(["dynamo", "entry", "rest"]) });
  await page.goto("./#/palimpsest");
  await expect(page.locator('[data-ground="below"]')).toBeVisible();
  await expect(page.locator('[data-ground="deep"], [data-ground="fair"]')).toHaveCount(0);
  const become = async (w) => { await page.goto("./#/settings"); await page.evaluate((v) => localStorage.setItem("pocket-palimpsest-world-v1", JSON.stringify(v)), w); await page.reload(); await page.goto("./#/palimpsest"); };
  await become(world(BEFORE));
  await expect(page.locator('[data-ground="deep"]')).toBeVisible();
  await expect(page.locator('[data-ground="fair"]')).toHaveCount(0);
  await become(LAST);
  await expect(page.locator('[data-ground="fair"]')).toHaveAttribute("aria-pressed", "true");
  expect(await page.locator("[data-ground]").evaluateAll((all) => all.filter((b) => b.scrollWidth > b.clientWidth || b.getBoundingClientRect().height < 43.5).length)).toBe(0);
});

for (const colorScheme of ["light", "dark"]) {
  test(`set out on the oldest sheet and lay on both (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await seed(page, { notes: notes(papers(DEEP, FAIR)), world: { ...DOWN, ground: undefined } });
    await page.goto("./#/palimpsest");
    await page.locator('[data-ground="deep"]').click();
    await page.getByRole("button", { name: "Set out" }).click();
    await expect(year(page)).toHaveAccessibleName("The sheet of 1924. Turn to 1937");
    expect((await saved(page, "run")).seed).toBe(DEEP.first);
    const lay = async () => {
      await game(page).locator('[data-slot="0"]').click();
      await expect(game(page).getByRole("button", { name: /^Lay it/ })).toBeEnabled();
      await page.waitForTimeout(380); // see SETTLE in ui/expedition.js
      await game(page).getByRole("button", { name: /^Lay it/ }).click();
    };
    await lay();
    await expect.poll(async () => (await saved(page, "run")).sheets["1924"].length).toBe(2);
    await year(page).click();
    await lay();
    await expect.poll(async () => (await saved(page, "run")).sheets["1937"].length).toBe(3); // and the Boardroom
    const run = await saved(page, "run");
    await page.reload();
    await expect(year(page)).toHaveAccessibleName("The sheet of 1937. Turn to 1924");
    expect(await saved(page, "run")).toEqual(run);
    await leave(page);
    await expect(game(page).getByRole("button", { name: "Done" })).toBeVisible();
    const [plan] = (await saved(page, "notes")).plans;
    expect([plan.ground, plan.sheet.length, plan.over.sheet.length]).toEqual(["deep", 2, 3]);
  });
}

test("a fire is laid below, and its chimney is seen on both sheets", async ({ page }) => {
  await seed(page, { run: inside(["early-crossing", "early-field", "early-hearth"], ["old-crossing-middle", "old-crossing-west", "old-library"]), notes: notes(papers(FAIR)), world: DOWN });
  await page.goto("./#/palimpsest");
  for (const name of ["Pull the damper", "Put in paper", "Put in sticks", "Strike a match"]) {
    await touch(page, "grate").press("Enter");
    await game(page).getByRole("button", { name, exact: true }).click();
  }
  await expect(says(page)).toContainText("One match.");
  await game(page).getByRole("button", { name: "back to The plan", exact: true }).click();
  await expect(game(page).locator(".pal-room__flue:not(.is-off)")).toHaveCount(1);
  await year(page).click();
  await expect(game(page).locator(".pal-room__flue:not(.is-off)")).toHaveCount(1);
  await game(page).locator('[data-room="4"]').press("Enter");
  await expect(says(page)).toContainText(/Library.*chimney/i);
  await game(page).getByRole("button", { name: /^Go in/ }).click();
  await touch(page, "builder").press("Enter");
  await game(page).getByRole("button", { name: "Turn the page" }).click();
  await expect(page.getByRole("dialog", { name: "Mr Wray's copy-book" })).toBeVisible();
});

test("the pegs are put in order, and a drawer opens", async ({ page }) => {
  await seed(page, { run: inside(["early-crossing", "early-shed", "early-instruments"], []), notes: notes(papers(DEEP, FAIR)), world: DOWN });
  await page.goto("./#/palimpsest");
  await touch(page, "pegs").press("Enter");
  const { order, names, say } = DEEP.puzzles.pegs;
  const spot = (i) => board(page).locator(`[data-on="at-${i}"]`);
  const now = [...order.begin];
  for (const [i, want] of order.answer.entries()) {
    const j = now.indexOf(want);
    if (i === j) continue;
    await spot(i).click();
    await spot(j).click();
    [now[i], now[j]] = [now[j], now[i]];
    await expect(spot(i)).toHaveAccessibleName(`Peg ${i + 1}: ${names[want]}`);
  }
  await expect(board(page).locator(".pal-board__say")).toHaveText(say.solved);
});

test("the fourth form is sent, and the last sheet is there", async ({ page }) => {
  await seed(page, { run: inside([], [], OLDER, { inside: 0 }), notes: notes(papers(FAIR)), world: { ...DOWN, attested: at(["early-middle"]) } });
  await page.goto("./#/palimpsest");
  await touch(page, "form").press("Enter");
  const { form, say } = DEEP.puzzles.first;
  for (const [i, { label }] of form.blanks.entries()) await board(page).getByLabel(label).selectOption(form.answer[i]);
  await board(page).getByRole("button", { name: "Send it" }).click();
  await expect(board(page).locator(".pal-board__say")).toHaveText(say.solved);
  await board(page).getByRole("button", { name: "Close" }).click();
  await expect(page.getByRole("dialog", { name: "Mr Wray's answer" })).toBeVisible();
  await page.keyboard.press("Escape");
  await game(page).getByRole("button", { name: "back to The plan", exact: true }).click();
  await leave(page);
  await game(page).getByRole("button", { name: "Done" }).click();
  await page.locator('[data-ground="fair"]').click();
  await page.getByRole("button", { name: "Set out" }).click();
  await expect(game(page).locator(".pal-plan.is-violet")).toBeVisible();
  expect(await saved(page, "run")).toMatchObject({ seed: FAIR.first, coherence: FAIR.rules.coherence });
});

test("a room is laid on the last sheet, and rubbed out again", async ({ page }) => {
  await seed(page, { run: house(5), notes: notes(papers(FAIR)), world: LAST });
  await page.goto("./#/palimpsest");
  const before = await saved(page, "run");
  await game(page).locator('[data-room="0"]').press("Enter");
  await expect(game(page).locator('[data-do="rub"]')).toHaveCount(0); // the Vestibule stays
  await game(page).getByRole("button", { name: "Cancel" }).click();
  await game(page).locator('[data-room="4"]').press("Enter");
  await game(page).locator('[data-do="rub"]').click();
  await expect(says(page)).toContainText("Rubbed out");
  await expect.poll(async () => (await saved(page, "run")).sheets.new.length).toBe(4);
  const after = await saved(page, "run");
  const gone = before.sheets.new[4].plate;
  expect([after.coherence - before.coherence, after.tray.at(-1)]).toEqual([FAIR.plates[gone].cells.length - 1, gone]);
  await expect(game(page).locator("[data-slot]")).toHaveCount(5);
  await page.reload();
  await expect(game(page).locator("[data-slot]")).toHaveCount(5);
});

// Nothing stood on the last sheet, so there's nowhere that a room "stood".
test("the Trestle says what it's for on the last sheet, and on the others", async ({ page }) => {
  await seed(page, { run: house(3), notes: notes(papers(FAIR)), world: LAST });
  await page.goto("./#/palimpsest");
  await game(page).getByRole("button", { name: "Journal" }).click();
  const journal = page.locator("dialog[open]");
  await journal.getByRole("button", { name: /^The Trestle/ }).click();
  await journal.getByRole("button", { name: "The new sheet" }).click();
  await expect(journal).toContainText("Pencil in a room, to see how a house might go together.");
  await journal.getByRole("button", { name: "1937" }).click();
  await expect(journal).toContainText("Pencil in a room and put it where you think it stood.");
});

for (const colorScheme of ["light", "dark"]) {
  test(`the list fills up, the sheet is signed, and the house is kept (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    // One room short, with its plate in the tray.
    const last = whole.at(-1);
    const run = house(whole.length - 1);
    const rest = [...run.tray, ...run.cabinet];
    rest.splice(rest.indexOf(last.plate), 1);
    await seed(page, { run: { ...run, tray: [last.plate, ...rest.slice(0, 3)], cabinet: rest.slice(3) }, notes: notes(papers(FAIR)), world: LAST });
    await page.goto("./#/palimpsest");
    const met = game(page).locator(".pal-wish.is-met");
    await expect(met.first()).toBeAttached();
    const had = await met.count();
    expect(had).toBeLessThan(FAIR.wishes.length);
    const goIn = async () => { await game(page).locator('[data-room="0"]').press("Enter"); await game(page).getByRole("button", { name: /^Go in/ }).click(); };
    await goIn();
    await touch(page, "survey").press("Enter");
    const list = page.getByRole("dialog", { name: "The sheet on the desk" });
    await expect(list.locator("li.is-met")).toHaveCount(had);
    await list.getByRole("button", { name: "Sign it" }).click();
    await expect(says(page)).toContainText("nowhere to stand");
    expect((await saved(page, "world")).signed).toBeUndefined();
    await game(page).getByRole("button", { name: "back to The plan", exact: true }).click();
    // Lay it where the plan has it.
    await game(page).locator('[data-slot="0"]').click();
    const spot = `${"ABCDE"[last.at[0]]}${last.at[1] + 1}`;
    for (let i = 0; i < 12 && !(await game(page).innerText()).includes("would have what they asked for"); i++) await game(page).locator(`[data-cell="${spot}"]`).first().press("Enter");
    await page.waitForTimeout(380);
    await game(page).getByRole("button", { name: /^Lay it/ }).click();
    await expect(met).toHaveCount(FAIR.wishes.length);
    await expect(says(page)).toContainText("Everybody has what they asked for");
    await goIn();
    await touch(page, "survey").press("Enter");
    await list.getByRole("button", { name: "Sign it" }).click();
    await expect(page.getByRole("dialog", { name: "A letter from everybody" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(touch(page, "coat")).toHaveCount(1);
    const { signed } = await saved(page, "world");
    expect([signed.number, signed.sheet.length]).toEqual([12, whole.length]);
    await game(page).getByRole("button", { name: "back to The plan", exact: true }).click();
    await expect(game(page).locator(".pal-plan.is-violet")).toHaveCount(0);
    await leave(page);
    await game(page).getByRole("button", { name: "Done" }).click();
    await expect(page.getByRole("heading", { name: "The house" })).toBeVisible();
    await expect(page.getByText("Drawn and signed by you, on expedition 12.")).toBeVisible();
    // Letters can still be asked for, as before: nothing says why.
    await expect(page.getByRole("button", { name: /^Let them write/ })).toHaveAttribute("aria-pressed", "false");
    await expect(page.locator(".pal-letter")).toHaveCount(0);
    // It's there for good, and can be drawn again.
    await page.reload();
    await expect(page.locator(".pal-house svg")).toBeVisible();
    await page.getByRole("button", { name: "Set out" }).click();
    await expect(game(page).locator(".pal-plan.is-violet")).toBeVisible();
    expect((await saved(page, "world")).signed).toEqual(signed);
  });
}

for (const [ground, faces] of [[DEEP, facesOf(DEEP)], [FAIR, [FAIR]]]) {
  test(`every room of ${ground.id} can be tapped in every state`, async ({ page }) => {
    test.setTimeout(90_000);
    await seed(page, { run: ground === DEEP ? inside([], [], OLDER, { inside: null }) : house(3), world: ground === DEEP ? DOWN : LAST });
    await page.goto("./#/palimpsest/plan");
    await expect(game(page).locator(".pal-plan")).toBeVisible();
    const wrong = [];
    for (const size of [{ width: 320, height: 568 }, { width: 393, height: 659 }, { width: 844, height: 390 }]) {
      await page.setViewportSize(size);
      for (const face of faces) for (const plate of Object.keys(face.scenes)) {
        for (const [name, { there, ...pose }] of Object.entries(poses(face, plate))) {
          await page.evaluate(stand, { plate, pose, ground: ground.id, sheet: face.sheet, drawn: face.plates[plate].drawn });
          const { reach, across, down, ...shape } = await page.evaluate(measure, WIDE);
          if (across > 0 || down > 0 || shape.broken.length || shape.small.length || shape.wrong.length) wrong.push({ sheet: face.sheet, plate, name, width: size.width, across, down, ...shape });
        }
      }
    }
    expect(wrong).toEqual([]);
  });
}

for (const size of [{ width: 320, height: 568 }, { width: 393, height: 659 }, { width: 844, height: 390 }]) {
  test(`the plans, the pegs, the list and the end fit at ${size.width}×${size.height}`, async ({ page }) => {
    await page.setViewportSize(size);
    await seed(page, { notes: notes(papers()), world: { ...LAST, signed: { number: 3, sheet: whole, cut: [] }, attested: at(["early-middle", "early-hearth", "early-pantry"]) } });
    await page.goto("./#/palimpsest");
    await expect(page.locator(".pal-house svg")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    const wide = () => game(page).evaluate((n, font) => { n.style.fontFamily = font; }, WIDE);
    const small = (box) => box.evaluate((n) => ({
      across: n.scrollWidth - n.clientWidth,
      small: [...n.querySelectorAll("button, select")].filter((b) => { const r = b.getBoundingClientRect(); return r.height < 43.5 || r.width < 43.5; }).length,
      cut: [...n.querySelectorAll("button *")].filter((m) => m.scrollWidth > m.clientWidth + 1 && m.clientWidth).map((m) => m.textContent),
    }));
    for (const [ids, part] of [[["early-crossing", "early-shed", "early-instruments"], "pegs"], [[], "form"]]) {
      await put(page, inside(ids, []));
      await wide();
      await touch(page, part).press("Enter");
      expect(await small(board(page)), part).toEqual({ across: 0, small: 0, cut: [] });
    }
    for (const run of [inside(["early-crossing", "early-field", "early-shed", "early-hearth"], ["old-library"], OLDER, { inside: null, machines: { fire: "lit" } }), inside(["early-hearth"], ["old-crossing-middle", "old-library"], NEWER, { inside: null }), house(7), house()]) {
      await put(page, run);
      await expect(game(page).locator(".pal-plan")).toBeVisible();
      await wide();
      expect(await fits(page)).toEqual([0, 0, []]);
      await game(page).locator('[data-room="1"]').press("Enter");
      expect(await fits(page), "a room chosen").toEqual([0, 0, []]);
      await game(page).locator('[data-slot="0"]').click();
      expect(await fits(page), "a plate chosen").toEqual([0, 0, []]);
    }
    await put(page, house(whole.length, { inside: 0 }));
    await wide();
    await touch(page, "survey").press("Enter");
    const list = page.getByRole("dialog", { name: "The sheet on the desk" });
    expect(await small(list)).toEqual({ across: 0, small: 0, cut: [] });
    await list.getByRole("button", { name: "Sign it" }).click();
    expect(await small(page.getByRole("dialog", { name: "A letter from everybody" }))).toEqual({ across: 0, small: 0, cut: [] });
  });
}

test("every room of the last grounds opens offline", async ({ page, context }) => {
  test.setTimeout(90_000);
  await seed(page, { notes: notes(papers()), world: { ...LAST, ground: "deep" } });
  await page.goto("./");
  await expect(page.locator("#main [data-offline-status]").first()).toHaveText("Ready", { timeout: 15_000 });
  await context.setOffline(true);
  await page.goto("./#/palimpsest");
  const every = (face) => Object.entries(face.truth[face.sheet]).filter(([, e]) => e.plate !== "garden").map(([id]) => id);
  const seen = new Set();
  const all = [
    ...[OLDER, NEWER].map((face) => [face, inside(every(OLDER), every(NEWER), face)]),
    [FAIR, house()],
    // What that house hasn't got: it needn't stand well to be looked into.
    ...[["hearth", "parlour", "music", "field"], Object.keys(FAIR.over)].map((plates) => [FAIR, { ...house(1), sheets: { new: [FAIR.start, ...plates.map((plate, i) => ({ plate, at: [[0, 2], [2, 2], [0, 4], [2, 4]][i], turn: 0 }))] } }]),
  ];
  for (const [face, run] of all) for (const [i, { plate }] of run.sheets[face.sheet].entries()) {
    if (seen.has(`${face.id} ${face.sheet} ${plate}`)) continue;
    await put(page, { ...run, inside: i });
    const name = game(page).getByRole("heading", { name: face.plates[plate].name });
    if (face === FAIR && !(await name.isVisible().catch(() => false)) && !whole.some((r) => r.plate === plate)) {
      // Not a sheet the game would keep: the drawing alone, then.
      await put(page, house());
      await page.goto("./#/palimpsest/plan");
      await expect(game(page).locator(".pal-plan")).toBeVisible();
      await page.evaluate(stand, { plate, pose: (({ there, ...pose }) => pose)(poses(FAIR, plate).alive), ground: "fair", sheet: "new", drawn: FAIR.plates[plate].drawn });
    } else await expect(name).toBeVisible();
    await expect(game(page).locator(".pal-scene [data-part]").first()).toBeAttached();
    seen.add(`${face.id} ${face.sheet} ${plate}`);
  }
  expect(seen.size).toBe([OLDER, NEWER, FAIR].reduce((n, f) => n + Object.keys(f.scenes).length, 0));
  await page.goto("./#/palimpsest");
  await page.getByRole("button", { name: "Journal" }).first().click();
  await page.locator('[data-key="doc:first-seen"]').click();
  await expect(page.locator(".pal-picture")).toBeVisible();
  await context.setOffline(false);
});

test("a backup carries the signed house to another phone, and an older one still opens", async ({ page }) => {
  await seed(page, { run: house(6), notes: notes(papers()), world: { ...LAST, attested: at(["early-hearth"]), pins: ["early-hearth"], signed: { number: 11, sheet: whole, cut: [] } } });
  await page.goto("./#/palimpsest/plan");
  await expect(game(page).locator(".pal-plan")).toBeVisible();
  await page.goto("./#/settings");
  const before = { run: await saved(page, "run"), world: await saved(page, "world") };
  expect(before.world.signed.sheet).toEqual(whole);
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Export backup" }).click()]);
  const buffer = await readFile(await download.path());
  const bring = async (body) => {
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "Reset app" }).click();
    await expect(page.locator("#toast")).toHaveText("Pocket was reset.");
    await page.locator("#import-file").setInputFiles({ name: "b.json", mimeType: "application/json", buffer: body });
    await expect(page.locator("#toast")).toHaveText("Backup imported.");
  };
  await bring(buffer);
  expect(await saved(page, "run")).toEqual({ ...before.run, open: false });
  expect(await saved(page, "world")).toEqual(before.world);
  // From before there was a last sheet.
  const old = JSON.parse(buffer.toString());
  old.version = 30;
  old.data.palimpsest.run = null;
  delete old.data.palimpsest.world.signed;
  await bring(Buffer.from(JSON.stringify(old)));
  expect((await saved(page, "world")).signed).toBeUndefined();
  await page.goto("./#/palimpsest");
  await expect(page.getByRole("heading", { name: "The house" })).toHaveCount(0);
  await expect(page.locator('[data-ground="fair"]')).toBeVisible();
});
