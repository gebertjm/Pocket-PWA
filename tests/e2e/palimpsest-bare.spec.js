// Bare Ground on screen: its buildings taken down, put back and finished, their
// machines and cards, and that there's none of it before it's turned on or before the
// end of the first game. What needs no screen is in
// tests/unit/palimpsest-bare.test.js. Spoilers.
import { readFile } from "node:fs/promises";
import { test, expect } from "@playwright/test";
import { EPILOGUE_DOCUMENTS } from "../../app/palimpsest/content/epilogue.js";
import { CONTENT, FAIR } from "../../app/palimpsest/content/index.js";
import { cardOf, cleanBare, fieldOf, fits } from "../../app/palimpsest/engine/bare.js";
import { newExpedition } from "../../app/palimpsest/engine/expedition.js";
import { solve } from "../../scripts/bareground/lift.mjs";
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
// The other buildings, and how each machine is shut.
const REST = CONTENT.bare.houses.slice(1);
const WAYS = { dynamo: SHUT, pump: ["left", "right", "middle", "left", "right"], fire: ["rake", "ash", "damper"] };
const pick = (from, n) => (n ? from.flatMap((x, i) => pick(from.slice(i + 1), n - 1).map((r) => [x, ...r])) : [[]]);
// The five for a card, found by trying: no more than the game shows.
const five = (at, id) => { const card = cardOf(at, id); return pick(card.lines.map((l) => l.id), card.room).find((on) => fits(card, card.lines.filter((l) => on.includes(l.id))).length === 1); };
const PREVIEW = "pocket-palimpsest-bare-preview-v1";

const game = (page) => page.locator("#palimpsest");
const says = (page) => game(page).locator(".pal-say");
const does = (page, what) => game(page).locator(`.pal-row [data-do="${what}"]`);
const weather = (page) => game(page).locator(".pal-weather");
const dialog = (page) => page.locator("dialog[open]");
// A room by its name: its place in the plan is its place among those standing.
const room = async (page, name, house = HOUSE) => {
  const lifted = (await saved(page))?.houses[house.id]?.lifted || [];
  return game(page).locator(`[data-room="${1 + fieldOf(CONTENT, house).b.names.filter((n) => !lifted.includes(n)).indexOf(name)}"]`);
};
const at = (ids, number = 1) => ids.map((id) => ({ id, number }));
const signed = { number: 11, sheet: layAll(FAIR, FAIR_WHERE.plan).sheets.new, cut: [] };
const notes = { v: 1, expeditions: 11, plans: [], found: at(Object.keys(CONTENT.documents).filter((id) => !EPILOGUE_DOCUMENTS[id])), notes: [], links: [] };
const world = { v: 1, attested: [], pins: [], dry: 0, solved: at(["dynamo", "entry", "rest", "supper", "first"]), tools: [], tool: null, letters: false, ground: "fair", signed };
// A record with this of the first building, or of another: then those before it are down.
const record = (part = {}, house = HOUSE) => {
  const before = CONTENT.bare.houses.slice(0, CONTENT.bare.houses.indexOf(house));
  return cleanBare(CONTENT, { on: house.id, houses: { ...Object.fromEntries(before.map((h) => [h.id, { read: true, best: h.weather }])), [house.id]: { read: true, ...part } } });
};
const seed = (page, { on = true, ...save } = {}) => page.addInitScript(([parts, key]) => {
  if (sessionStorage.getItem("seeded")) return;
  sessionStorage.setItem("seeded", "1");
  if (key) localStorage.setItem(key, "on");
  for (const [name, part] of Object.entries(parts)) if (part) localStorage.setItem(`pocket-palimpsest-${name}-v1`, JSON.stringify(part));
}, [{ notes, world, ...save }, on && PREVIEW]);
const saved = (page, key = "bare") => page.evaluate((k) => JSON.parse(localStorage.getItem(`pocket-palimpsest-${k}-v1`)), key);
const open = async (page, bare = record(), house = HOUSE) => { await seed(page, { bare }); await page.goto("./#/palimpsest/bare"); await expect(game(page).getByRole("heading", { name: house.name })).toBeVisible(); };
const shutDown = async (page, { machine } = HOUSE) => { for (const on of WAYS[machine.id]) await dialog(page).locator(`[data-on="${on}"]`).click(); await dialog(page).locator('[data-do="out"]').click(); await expect(dialog(page)).toHaveCount(0); };
const lift = async (page, name, house = HOUSE) => { await (await room(page, name, house)).press("Enter"); await does(page, "lift").click(); if (name === house.machine?.room) await shutDown(page, house); };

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
    await expect(dialog(page).getByRole("heading", { name: HOUSE.letter.title })).toBeVisible();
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
    await expect(dialog(page).locator(".pal-entry")).toHaveText([HOUSE.letter.title, HOUSE.hidden.name]);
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

for (const [n, house] of REST.entries()) {
  test(`${house.name} is taken down in its turn`, async ({ page }) => {
    const at = fieldOf(CONTENT, house);
    const best = solve(at.b).best();
    // From the building before it, which has just gone.
    const before = CONTENT.bare.houses[n];
    await open(page, record({ best: before.weather, lifted: solve(fieldOf(CONTENT, before).b).best() }, before), before);
    await does(page, "next").click();
    await expect(game(page).getByRole("heading", { name: house.name })).toBeVisible();
    await expect(dialog(page).getByRole("heading", { name: house.letter.title })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(says(page)).toHaveText(house.rules[0]);
    // A ring for each last job, filled in for those that can be done now.
    const jobs = Object.keys(house.jobs);
    await expect(game(page).locator(".pal-wish")).toHaveCount(jobs.length);
    await expect(game(page).locator(".pal-wish.is-met")).toHaveCount(jobs.filter((name) => at.b.ready(at.b.full, at.b.names.indexOf(name))).length);
    for (const name of best) {
      await lift(page, name, house);
      if (name === house.hidden.room) { await expect(dialog(page)).toContainText(house.hidden.lines[0]); await page.keyboard.press("Escape"); }
      await expect(says(page)).toContainText(house.found[name]);
    }
    const { cost } = at.b.after(best);
    await expect(weather(page)).toContainText(`${cost} / ${house.weather}`);
    await expect(says(page)).toContainText(house.down);
    await expect(says(page)).toContainText("There's still word to leave.");
    expect((await saved(page)).houses[house.id]).toMatchObject({ read: true, lifted: best, best: cost });
    await expect(does(page, "next")).toHaveCount(n < 2 ? 1 : 0);
    if (n === 2) await expect(says(page)).toContainText(`There's a card to write for the house of 1941, the Annexe and the house of 1937. ${CONTENT.bare.last.words}`);
    // The hub has all that are open, and any of them can be gone back to.
    await game(page).getByRole("button", { name: "Back", exact: true }).click();
    const which = page.locator(".pal-bare [data-house]");
    await expect(which).toHaveCount(Math.min(4, n + 3));
    await expect(page.locator(`.pal-bare [data-house="${house.id}"]`)).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".pal-bare")).toContainText("it's down");
    await which.first().click();
    await expect(which.first()).toBeFocused();
    await expect(page.locator(".pal-bare")).toContainText(`${HOUSE.name}:`);
    await page.locator(".pal-bare .button-row button").click();
    await expect(game(page).getByRole("heading", { name: HOUSE.name })).toBeVisible();
  });

  test(`${house.name}: each room can be looked into, and says why it can't go`, async ({ page }) => {
    const { b: its, content, rooms } = fieldOf(CONTENT, house);
    await open(page, record({}, house), house);
    for (const [i, name] of its.names.entries()) {
      await (await room(page, name, house)).press("Enter");
      const why = its.why(its.full, i);
      await expect(does(page, "lift")).toBeEnabled({ enabled: !why });
      if (house.jobs[name]) await expect(says(page)).toContainText(house.jobs[name].say);
      const { when } = house.jobs[name] || {};
      if (when) await expect(says(page)).toContainText(/ still stands\.$|would stand open\.$/);
      if (!content.scenes[rooms[name].plate]) { await expect(does(page, "look")).toHaveCount(0); continue; }
      await does(page, "look").click();
      await expect(dialog(page).locator(".pal-scene path").first()).toBeAttached();
      await page.keyboard.press("Escape");
      await expect(dialog(page)).toHaveCount(0);
      await does(page, "cancel").click();
    }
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

test("the pump and the fire say what they do, and stay as they were if they're left", async ({ page }) => {
  for (const [n, house, say, state] of [[1, REST[0], "The chain goes round.", "closed"], [0, REST[2], "It falls into three pieces", null]]) {
    if (n) await open(page, record({}, house), house);
    else { await page.evaluate(([key, r]) => localStorage.setItem(key, JSON.stringify(r)), ["pocket-palimpsest-bare-v1", record({}, house)]); await page.reload(); }
    // With nothing in the way of it.
    const { machine } = house;
    const at = fieldOf(CONTENT, house);
    const best = solve(at.b).best();
    const until = best.slice(0, best.indexOf(machine.room));
    await page.evaluate(([key, r]) => localStorage.setItem(key, JSON.stringify(r)), ["pocket-palimpsest-bare-v1", record({ lifted: until }, house)]);
    await page.reload();
    await (await room(page, machine.room, house)).press("Enter");
    await expect(does(page, "lift")).toHaveText(machine.does);
    await does(page, "lift").click();
    const [first] = WAYS[machine.id];
    await dialog(page).locator(`[data-on="${first}"]`).click();
    await expect(dialog(page).locator(".pal-board__say")).toContainText(say);
    if (state) await expect(dialog(page).locator(`[data-on="${first}"]`)).toHaveAccessibleName(new RegExp(`${state}$`));
    await dialog(page).getByRole("button", { name: machine.leave }).click();
    await expect(says(page)).toContainText(machine.left);
    expect((await saved(page)).houses[house.id].lifted).toEqual(until);
  }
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

test("the model's card shows the rooms it's about, and is taken by who was in which", async ({ page }) => {
  const [house] = REST;
  await open(page, record({}, house), house);
  await game(page).locator('[data-card="model"]').click();
  await expect(dialog(page).locator(".pal-places svg")).toHaveAccessibleName("The Gatehouse: 3 doors, and no window. The Infirmary: one door, and a window. The Size Kitchen: 2 doors, and a window. The Vat Room: one door, and no window. From west to east: the Gatehouse, the Vat Room, the Size Kitchen and the Infirmary.");
  await expect(dialog(page).locator(".pal-order li")).toHaveText(["Gate: Fenn", "Infirmary: Dr Ellery", "Size: Miss Pell", "Vat: Dr Sarr", "Away: Mr Wray"]);
  for (const id of five(fieldOf(CONTENT, house), "model")) await dialog(page).locator(`[data-line="${id}"]`).click();
  await dialog(page).locator('[data-do="leave"]').click();
  await expect(dialog(page)).toContainText(CONTENT.bare.card.right);
});

test("with every building down and every card left, that's the end of it so far", async ({ page }) => {
  // All but the last of them, which is written here.
  const down = Object.fromEntries(CONTENT.bare.houses.map((h) => { const at = fieldOf(CONTENT, h); return [h.id, { read: true, lifted: solve(at.b).best(), best: h.weather, cards: Object.fromEntries(Object.keys(h.cards).filter((id) => id !== "pegs").map((id) => [id, { on: five(at, id), shown: [], done: true }])) }]; }));
  const last = REST[2];
  await open(page, cleanBare(CONTENT, { on: last.id, houses: down }), last);
  await expect(says(page)).toContainText("There's still word to leave.");
  await expect(says(page)).toContainText(CONTENT.bare.last.words);
  await game(page).locator('[data-card="pegs"]').click();
  for (const id of five(fieldOf(CONTENT, last), "pegs")) await dialog(page).locator(`[data-line="${id}"]`).click();
  await dialog(page).locator('[data-do="leave"]').click();
  await page.keyboard.press("Escape");
  await expect(says(page)).toContainText(CONTENT.bare.end[0]);
  await expect(says(page)).toContainText(CONTENT.bare.last.soon);
  await game(page).getByRole("button", { name: "Back", exact: true }).click();
  await expect(page.locator(".pal-bare")).toContainText("it's down. Cards written: 1 of 1.");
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
  expect(backup.version).toBe(35);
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
  for (const house of CONTENT.bare.houses) test(`all of ${house.short} fits at ${size.width}×${size.height}`, async ({ page }) => {
    const at = fieldOf(CONTENT, house);
    const best = solve(at.b).best();
    const until = house.machine ? best.slice(0, best.indexOf(house.machine.room)) : [];
    await page.setViewportSize(size);
    await open(page, record({ lifted: until }, house), house);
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
    await (await room(page, house.machine?.room || best[0], house)).press("Enter");
    expect(await plan()).toEqual(before);
    expect(await screen()).toEqual({ ...good, down: 0 });
    if (house.machine) {
      await does(page, "lift").click();
      expect(await box()).toEqual(good);
      await dialog(page).locator("[data-on]").first().click();
      expect(await box()).toEqual(good);
      await page.keyboard.press("Escape");
    }
    for (const id of Object.keys(house.cards)) {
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
    await page.evaluate(([key, r]) => localStorage.setItem(key, JSON.stringify(r)), ["pocket-palimpsest-bare-v1", record({ lifted: best, best: house.weather }, house)]);
    await page.goto("./#/palimpsest/bare");
    await expect(says(page)).toContainText("There's still word to leave.");
    expect(await screen()).toEqual({ ...good, down: 0 });
    expect(await says(page).evaluate((n) => n.scrollHeight - n.clientHeight)).toBeLessThanOrEqual(1);
  });
}
