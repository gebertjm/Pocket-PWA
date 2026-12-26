// The end of Bare Ground on screen: the player's own house taken down, the papers
// chosen, and somebody else trying them. What needs no screen is in
// tests/unit/palimpsest-bare-end.test.js. Spoilers.
import { readFile } from "node:fs/promises";
import { test, expect } from "@playwright/test";
import { EPILOGUE_DOCUMENTS } from "../../app/palimpsest/content/epilogue.js";
import { CONTENT, FAIR } from "../../app/palimpsest/content/index.js";
import { fieldOf } from "../../app/palimpsest/engine/bare.js";
import { beginOwn, cleanAll, fewest, gladOf, ownField, papersOf, survey } from "../../app/palimpsest/engine/bare-end.js";
import { doorways, layout, reachable } from "../../app/palimpsest/engine/grid.js";
import { answer } from "../../app/palimpsest/ui/bare-end.js";
import { leftWords, paperWords } from "../../app/palimpsest/ui/words.js";
import { firsts, right } from "../../scripts/bareground/check.mjs";
import { solve } from "../../scripts/bareground/lift.mjs";
import { CARDS } from "../../scripts/bareground/plan.mjs";
import { WIDE } from "../../scripts/palimpsest-measure.mjs";

const problemsOf = new WeakMap();
test.beforeEach(async ({ page }) => {
  const problems = [];
  problemsOf.set(page, problems);
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (m) => { if (m.type() === "error" || /Content Security Policy/i.test(m.text())) problems.push(m.text()); });
});
test.afterEach(async ({ page }) => { expect(problemsOf.get(page), "page errors, console errors or CSP violations").toEqual([]); });

const { own: OWN } = CONTENT.bare;
const [[, SHEET], [, OTHER]] = firsts();
const field = ownField(CONTENT, { sheet: SHEET, cut: [] });
const { b, content } = field;
const PAPERS = papersOf(content, SHEET);
// An order in which whoever still has what they asked for goes first, Miss Lorne last.
const ORDER = (() => {
  const out = [];
  const worth = (name) => (name === "middle" ? -1 : gladOf(field, [...out, name]).length);
  for (let mask = b.full; mask; mask = b.without(mask, b.names.indexOf(out.at(-1)))) out.push(b.lifts(mask).map((i) => b.names[i]).sort((x, y) => worth(y) - worth(x))[0]);
  return out;
})();
const GLAD = gladOf(field, ORDER);
// The first order that comes, for another house.
const anyOrder = (its) => { const out = []; for (let mask = its.full; mask; mask = its.without(mask, its.names.indexOf(out.at(-1)))) out.push(its.names[its.lifts(mask)[0]]); return out; };
// The fewest papers that are enough, by the names of their rooms.
const ENOUGH = (() => {
  const of = (mask) => PAPERS.filter((_, i) => (mask >> i) & 1);
  const steps = fewest(PAPERS.length, (mask) => survey(content, SHEET, of(mask)).done);
  let s = steps.next();
  while (!s.done) s = steps.next();
  const { room, enough } = s.value;
  for (let mask = 0; ; mask++) if (of(mask).length === room && enough(mask)) return b.names.filter((_, i) => (mask >> i) & 1);
})();

const game = (page) => page.locator("#palimpsest");
const says = (page) => game(page).locator(".pal-say");
const does = (page, what) => game(page).locator(`.pal-row [data-do="${what}"]`);
const count = (page) => game(page).locator(".pal-weather");
const dialog = (page) => page.locator("dialog[open]");
const saved = (page, key = "bare") => page.evaluate((k) => JSON.parse(localStorage.getItem(`pocket-palimpsest-${k}-v1`)), key);
const room = (page, name, lifted = []) => game(page).locator(`[data-room="${1 + b.names.filter((n) => !lifted.includes(n)).indexOf(name)}"]`);
const leave = async (page, name) => { await room(page, name).press("Enter"); await does(page, "leave").click(); };

const at = (ids, number = 1) => ids.map((id) => ({ id, number }));
const signed = { number: 11, sheet: SHEET, cut: [] };
const notes = { v: 1, expeditions: 11, plans: [], found: at(Object.keys(CONTENT.documents).filter((id) => !EPILOGUE_DOCUMENTS[id])), notes: [], links: [] };
const world = { v: 1, attested: [], pins: [], dry: 0, solved: at(["dynamo", "entry", "rest", "supper", "first"]), tools: [], tool: null, letters: false, ground: "fair", signed };
const houses = Object.fromEntries(CONTENT.bare.houses.map((h) => [h.id, { read: true, lifted: solve(fieldOf(CONTENT, h).b).best(), best: h.weather, cards: Object.fromEntries(Object.keys(h.cards).map((id) => [id, { on: right(CARDS[id])[0].map((l) => l.id), shown: [], done: true }])) }]));
const record = (own) => cleanAll(CONTENT, { on: own ? "own" : CONTENT.bare.houses.at(-1).id, houses, own: own && { ...beginOwn(signed), read: true, ...own } });
const PAPER = { lifted: ORDER, out: true };
const seed = (page, bare, save = {}) => page.addInitScript((parts) => {
  if (sessionStorage.getItem("seeded")) return;
  sessionStorage.setItem("seeded", "1");
  for (const [name, part] of Object.entries(parts)) localStorage.setItem(`pocket-palimpsest-${name}-v1`, JSON.stringify(part));
}, { notes, world, bare, ...save });
const open = async (page, own, title = own?.out ? "The papers" : OWN.name) => { await seed(page, record(own), own?.sheet && { world: { ...world, signed: { ...signed, sheet: own.sheet } } }); await page.goto("./#/palimpsest/bare"); await expect(game(page).getByRole("heading", { name: title })).toBeVisible(); };

for (const colorScheme of ["light", "dark"]) {
  test(`your own house is taken down, its papers chosen, and somebody finds it all (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await open(page, null, CONTENT.bare.houses.at(-1).name);
    await does(page, "next").click();
    await expect(dialog(page).getByRole("heading", { name: OWN.letter.title })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(says(page)).toHaveText(OWN.how[0]);
    await expect(game(page).locator(".pal-wish")).toHaveCount(7);
    await expect(game(page).locator(".pal-wish.is-met")).toHaveCount(6);
    for (const [i, name] of ORDER.entries()) {
      await room(page, name, ORDER.slice(0, i)).press("Enter");
      await does(page, "lift").click();
      const who = content.wishes.find((w) => w.plate === field.rooms[name].plate);
      await expect(says(page)).toContainText(who ? OWN.leave[who.id][GLAD.includes(who.id) ? "glad" : "else"] : paperWords(content, PAPERS[b.names.indexOf(name)]));
      if (i < 2) await expect(says(page)).toContainText(OWN.how[i + 1]);
    }
    await expect(count(page)).toContainText(`${GLAD.length} glad`);
    await expect(says(page)).toContainText(leftWords(GLAD.length));
    await expect(says(page)).toContainText(OWN.down);
    await does(page, "next").click();
    await expect(game(page).getByRole("heading", { name: "The papers" })).toBeVisible();
    await expect(count(page)).toContainText(`0 / ${ENOUGH.length + 1}`);
    await expect(does(page, "try")).toBeDisabled();
    // What is over the Vestibule's doors is there for anybody to read.
    await game(page).locator('[data-room="0"]').press("Enter");
    await expect(says(page)).toContainText("The Vestibule stays, with a name over each of its doors. North: ");
    for (const name of ENOUGH) {
      await room(page, name).press("Enter");
      await expect(says(page)).toContainText(paperWords(content, PAPERS[b.names.indexOf(name)]));
      await does(page, "leave").click();
      await expect(room(page, name)).toBeFocused();
      await expect(room(page, name)).toHaveAccessibleName(/Its paper is left\.$/);
    }
    // With one of them taken back, they get stuck, and say on what.
    await leave(page, ENOUGH[0]);
    await does(page, "try").click();
    await expect(says(page)).toContainText(/(Then they stop|back in their pocket)\. They can't tell where .* was\./);
    const { placed } = survey(content, SHEET, PAPERS.filter((_, i) => ENOUGH.slice(1).includes(b.names[i])));
    await expect(game(page).locator(".pal-room")).toHaveCount(1 + placed.length);
    expect((await saved(page)).own.won).toBe(null);
    await does(page, "papers").click();
    await leave(page, ENOUGH[0]);
    await does(page, "try").click();
    const won = { papers: ENOUGH.length, spare: null, glad: GLAD.length };
    for (const line of answer(content, won).lines) await expect(dialog(page)).toContainText(line);
    await page.keyboard.press("Escape");
    await expect(says(page)).toContainText(OWN.done);
    await expect(says(page)).toContainText(OWN.end);
    expect((await saved(page)).own).toMatchObject({ lifted: ORDER, out: true, won });
    await game(page).locator("[data-papers]").click();
    await expect(dialog(page).locator(".pal-entry")).toHaveText([OWN.letter.title, answer(content, won).title]);
    await page.keyboard.press("Escape");
    // The page for the game says how it ended, and the house that was signed still stands.
    await game(page).getByRole("button", { name: "Back", exact: true }).click();
    await expect(page.locator('.pal-bare [data-house="own"]')).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".pal-bare")).toContainText(`They found every room with ${["", "", "two", "three", "four", "five"][ENOUGH.length]} papers, and couldn't have with one fewer. ${leftWords(GLAD.length)}`);
    await expect(page.locator(".pal-house svg").first()).toBeVisible();
    expect(await saved(page, "world")).toEqual(world);
    expect(await saved(page, "notes")).toEqual(notes);
  });
}

test("rooms are pegged out one at a time, or all at once if it's skipped, and a paper too many is noticed", async ({ page }) => {
  await open(page, { ...PAPER, papers: ENOUGH });
  const spare = b.names.find((name) => !ENOUGH.includes(name));
  await leave(page, spare);
  // There's no room for another.
  const more = b.names.find((name) => !ENOUGH.includes(name) && name !== spare);
  await room(page, more).press("Enter");
  await expect(says(page)).toContainText("There's only room for ");
  await expect(does(page, "leave")).toBeDisabled();
  await does(page, "cancel").click();
  await expect(room(page, more)).toBeFocused();
  await does(page, "try").click();
  await expect(does(page, "skip")).toBeVisible();
  await expect(game(page).locator(".pal-room")).not.toHaveCount(1 + PAPERS.length);
  await does(page, "skip").click();
  await expect(dialog(page)).toContainText("I'd have got there without the one from ");
  await page.keyboard.press("Escape");
  await expect(game(page).locator(".pal-room")).toHaveCount(1 + PAPERS.length);
  // Leaving while they're at it stops them.
  await does(page, "papers").click();
  await leave(page, spare);
  await does(page, "try").click();
  await game(page).getByRole("button", { name: "Back", exact: true }).click();
  await expect(page.locator(".pal-bare")).toBeVisible();
  await page.waitForTimeout(1200);
  await expect(dialog(page)).toHaveCount(0);
});

test("the house can be gone back to, and put back, and the papers chosen stay chosen", async ({ page }) => {
  await open(page, { ...PAPER, papers: ENOUGH });
  await does(page, "house").click();
  await expect(game(page).getByRole("heading", { name: OWN.name })).toBeVisible();
  await does(page, "back").click();
  await expect(does(page, "next")).toHaveCount(0);
  await room(page, ORDER.at(-1), ORDER.slice(0, -1)).press("Enter");
  await does(page, "lift").click();
  await does(page, "next").click();
  await expect(count(page)).toContainText(`${ENOUGH.length} / `);
  expect((await saved(page)).own.papers).toEqual(ENOUGH);
});

test("it's a copy of the last house signed, until some of it is down", async ({ page }) => {
  const sheetIs = async (sheet) => expect((await saved(page)).own.sheet).toEqual(sheet);
  const sign = (sheet) => page.evaluate(([key, w]) => localStorage.setItem(key, JSON.stringify(w)), ["pocket-palimpsest-world-v1", { ...world, signed: { ...signed, sheet } }]);
  await open(page, {});
  await sign(OTHER);
  await page.reload();
  await expect(game(page).locator(".pal-room").first()).toBeVisible();
  await sheetIs(OTHER);
  await sign(SHEET);
  await page.reload();
  await room(page, ORDER[0]).press("Enter");
  await does(page, "lift").click();
  await sign(OTHER);
  await page.reload();
  await expect(count(page)).toContainText("glad");
  await sheetIs(SHEET);
  // Beginning again is with the latest, and how it ended is kept.
  await page.evaluate(([key, r]) => localStorage.setItem(key, JSON.stringify(r)), ["pocket-palimpsest-bare-v1", record({ lifted: ORDER, won: { papers: 4, spare: null, glad: 5 } })]);
  await page.reload();
  await does(page, "again").click();
  await expect(game(page).locator(".pal-wish")).toHaveCount(7);
  expect((await saved(page)).own).toEqual({ sheet: OTHER, cut: [], read: true, lifted: [], out: false, papers: [], won: { papers: 4, spare: null, glad: 5 } });
});

test("each of its rooms can be looked into, and says whose it is", async ({ page }) => {
  await open(page, {});
  for (const [i, name] of b.names.entries()) {
    const { plate } = field.rooms[name];
    await room(page, name).press("Enter");
    await expect(does(page, "lift")).toBeEnabled({ enabled: !b.why(b.full, i) });
    const who = content.wishes.find((w) => w.plate === plate);
    if (who) await expect(says(page)).toContainText(`${who.who} asked for ${who.say}.`);
    if (!content.scenes[plate]) { await does(page, "cancel").click(); continue; }
    await does(page, "look").click();
    await expect(dialog(page).locator(".pal-scene path").first()).toBeAttached();
    await page.keyboard.press("Escape");
    await expect(dialog(page)).toHaveCount(0);
    await does(page, "cancel").click();
  }
});

test("nothing can be laid here, though a door opens on the grass", async ({ page }) => {
  const sheet = firsts().map(([, s]) => s).find((s) => { const plan = layout(FAIR, s); return doorways(FAIR, { ...plan, reach: reachable(plan) }).length > 0; });
  const lifted = anyOrder(ownField(CONTENT, { sheet, cut: [] }).b);
  await open(page, { sheet });
  await expect(game(page).locator(".pal-room")).toHaveCount(sheet.length);
  await expect(game(page).locator(".pal-way")).toHaveCount(0);
  await page.evaluate(([key, r]) => localStorage.setItem(key, JSON.stringify(r)), ["pocket-palimpsest-bare-v1", record({ sheet, lifted, out: true })]);
  await page.evaluate(([key, w]) => localStorage.setItem(key, JSON.stringify(w)), ["pocket-palimpsest-world-v1", { ...world, signed: { ...signed, sheet } }]);
  await page.reload();
  await expect(count(page)).toContainText(/0 \/ \d/);
  await expect(game(page).locator(".pal-room")).toHaveCount(sheet.length);
  await expect(game(page).locator(".pal-way")).toHaveCount(0);
});

test("what the grass shows besides, and a doorway that was cut, are explained", async ({ page }) => {
  // One of the few houses that all its papers together aren't enough for.
  const sheet = [["vestibule", 2, 0, 0], ["drawing", 2, 1, 3], ["boardroom", 0, 0, 3], ["kitchen", 0, 2, 0], ["lodge", 3, 0, 3], ["furnace", 3, 1, 1], ["crossing", 4, 0, 0], ["middle", 1, 3, 2], ["twelfth", 1, 5, 0], ["darkroom", 0, 4, 3], ["passage", 2, 4, 1], ["study", 2, 3, 3]].map(([plate, x, y, turn]) => ({ plate, at: [x, y], turn }));
  const its = ownField(CONTENT, { sheet, cut: [] }).b;
  await open(page, { sheet, lifted: anyOrder(its), out: true });
  await expect(count(page)).toContainText(/0 \/ \d/);
  await game(page).locator(`[data-room="${1 + its.names.indexOf("darkroom")}"]`).press("Enter");
  await expect(says(page)).toContainText("The grass shows its outline.");
  await game(page).locator(`[data-room="${1 + its.names.indexOf("study")}"]`).press("Enter");
  await expect(says(page)).not.toContainText("outline");
  const how = async () => { await game(page).getByRole("button", { name: "How it works" }).click(); return dialog(page).innerText(); };
  expect(await how()).toContain("The grass also shows the outline of Miss Lorne's Room and the Darkroom");
  // And one with a doorway of the player's own.
  const cut = [{ at: [1, 0], side: "W" }];
  await page.evaluate(([key, w]) => localStorage.setItem(key, JSON.stringify(w)), ["pocket-palimpsest-world-v1", { ...world, signed: { ...signed, cut } }]);
  await page.evaluate(([key, r]) => localStorage.setItem(key, JSON.stringify(r)), ["pocket-palimpsest-bare-v1", record({ ...PAPER, cut, papers: ENOUGH })]);
  await page.reload();
  await expect(count(page)).toContainText(`${ENOUGH.length} / `);
  const words = await how();
  expect(words).toContain(OWN.cutting);
  expect(words).not.toContain("outline");
  expect((await saved(page)).own.cut).toEqual(cut);
});

test("a backup carries it", async ({ page }) => {
  const bare = record({ ...PAPER, papers: ENOUGH.slice(1), won: { papers: 5, spare: "study", glad: 3 } });
  await seed(page, bare);
  await page.goto("./#/settings");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Export backup" }).click()]);
  const backup = JSON.parse((await readFile(await download.path())).toString());
  expect(backup.data.palimpsest.bare).toEqual(bare);
  await page.evaluate(() => localStorage.removeItem("pocket-palimpsest-bare-v1"));
  await page.locator("#import-file").setInputFiles({ name: "b.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(backup)) });
  await expect(page.locator("#toast")).toHaveText("Backup imported.");
  expect(await saved(page)).toEqual(bare);
});

for (const size of [{ width: 320, height: 568 }, { width: 393, height: 659 }, { width: 844, height: 390 }]) {
  test(`all of it fits at ${size.width}×${size.height}`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page, { lifted: ORDER.slice(0, 3) });
    const wide = () => game(page).evaluate((n, font) => { n.style.fontFamily = font; }, WIDE);
    const screen = () => page.evaluate(() => {
      const n = document.querySelector("#palimpsest");
      const cut = [...n.querySelectorAll(".pal-row .pal-button, .pal-top__title")].filter((e) => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > innerWidth).map((e) => e.textContent);
      const small = [...n.querySelectorAll("button")].filter((e) => { const r = e.getBoundingClientRect(); return r.height < 43.5 || r.width < 43.5; }).map((e) => e.textContent);
      return { across: n.scrollWidth - innerWidth, down: n.scrollHeight - innerHeight, cut, small };
    });
    const good = { across: 0, down: 0, small: [], cut: [] };
    const plan = () => game(page).locator(".pal-plan").evaluate((n) => { const r = n.getBoundingClientRect(); return [r.top, r.height]; });
    const still = async (name, lifted) => { const before = await plan(); await room(page, name, lifted).press("Enter"); expect(await plan()).toEqual(before); expect(await screen()).toEqual(good); };
    await wide();
    await still("middle", ORDER.slice(0, 3));
    const go = async (own) => { await page.evaluate(([key, r]) => localStorage.setItem(key, JSON.stringify(r)), ["pocket-palimpsest-bare-v1", record(own)]); await page.reload(); await expect(count(page)).toContainText(/\d/); await wide(); };
    await go({ lifted: ORDER });
    expect(await screen()).toEqual(good);
    await go({ ...PAPER, papers: ENOUGH });
    await still("middle");
    await does(page, "cancel").click();
    await does(page, "try").click();
    await expect(dialog(page)).toBeVisible();
    expect(await dialog(page).evaluate((n) => n.scrollWidth - n.clientWidth)).toBe(0);
    await page.keyboard.press("Escape");
    await expect(page.locator("dialog")).toHaveCount(0); // gone, and not only closed
    expect(await screen()).toEqual(good);
    await game(page).getByRole("button", { name: "Back", exact: true }).click();
    await expect(page.locator(".pal-bare")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
}
