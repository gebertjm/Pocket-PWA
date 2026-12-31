import { readFile } from "node:fs/promises";
import { test, expect } from "@playwright/test";
import { CHOICES, FOUND, MORNING, REPORTS, SLIPS, STRAY } from "../../app/quiet/story.js";
import { LEDGER } from "../../app/quiet/after.js";
import { pageTown } from "../../app/quiet/almanac.js";
import { INTRO, LASTPAGE, NOTES, slipFor } from "../../app/quiet/later.js";
import { FIND, PAGES, SQUARE, THAW, doubt } from "../../app/quiet/stray.js";
import { PLACES } from "../../app/quiet/tolling.js";
import { CHAPTERS, TOWN, TOWNS } from "../../app/quiet/towns.js";

const townOf = (id) => TOWN[id] ?? LEDGER.find((t) => t.id === id);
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
  page.on("request", (r) => { if (/\/quiet\/(?!save\.js)/.test(r.url()) && !r.serviceWorker()) files.push(r.url()); });
});
test.afterEach(async ({ page }) => {
  expect(problems.get(page), "page errors, console errors or CSP violations").toEqual([]);
});

const KEY = "pocket-quiet-v1";
const EMPTY = { done: {}, tries: {}, listened: [], last: null, choice: null, streak: { last: null, run: 0, best: 0 } };
const STORY = TOWNS.slice(0, 68);
const ALL = Object.fromEntries([...TOWNS.map((t) => t.id), ...PAGES, FIND].map((id) => [id, { first: false }]));
// A save, once: a reload keeps what the page wrote.
const seed = (page, save = null) => page.addInitScript(([key, text]) => {
  if (sessionStorage.getItem("seeded")) return;
  sessionStorage.setItem("seeded", "1");
  if (text) localStorage.setItem(key, text);
}, [KEY, save && JSON.stringify({ ...EMPTY, ...save })]);
const saved = (page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), KEY);

const game = (page) => page.locator("#quiet");
const say = (page) => game(page).locator(".qh-say");
const go = (page) => game(page).locator(".qh-go");
const later = (page) => game(page).getByRole("button", { name: "Ring half a tick later" });
const slider = (page) => game(page).getByRole("slider");
// Taps the town itself, as a finger does, at a place in steps.
const tap = async (page, [x, y]) => {
  const town = game(page).locator(".qh-town");
  const box = await town.boundingBox();
  await town.click({ position: { x: (x / 7) * box.width, y: (y / 9) * box.height } });
};
const hang = async (page, town) => {
  for (const [i, [tower, ...lates]] of town.answer.entries()) {
    if (town.bells.length > 1) await game(page).locator(".qh-bell").nth(i).click();
    await tap(page, town.towers[tower]);
    for (const [h, late] of lates.flat().entries()) {
      if (town.hours) await hour(page, h).click();
      for (let n = 0; n < late * 2; n++) await later(page).click();
    }
  }
};
const hour = (page, h) => game(page).locator(".qh-hour").nth(h);
const slip = (page) => game(page).getByRole("dialog");
// Opens a puzzle, and puts its slip away if it is there.
const open = async (page, id) => {
  await page.goto(`./#/quiet/${id}`);
  await expect(game(page).locator(".qh-town")).toBeVisible();
  if (await slip(page).count()) await slip(page).getByRole("button", { name: "To work" }).click();
};

// Phones have fonts of their own, some wider than others. These two are about as
// far apart as they come, wherever the second is installed.
const FONTS = ["", '"DejaVu Sans", Verdana'];
const setFont = (page, font) => page.evaluate((f) => { document.body.style.fontFamily = f; }, font);

test("Quiet Hours is under Play with the others, loads only when it's opened, and an old switch changes nothing", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("pocket-quiet-preview-v1", "off"));
  await page.goto("./#/settings");
  await expect(page.getByRole("checkbox", { name: "Quiet Hours" })).toHaveCount(0);
  await page.locator('[data-tab="play"]').click();
  await expect(page.locator(".game-card__name").filter({ visible: true })).toHaveText(["Stash & Dash", "Lattice", "Fold", "The Palimpsest", "Quiet Hours", "Stopover", "Last Ferry"]);
  expect(fetched.get(page)).toEqual([]);
  await page.getByRole("link", { name: "Quiet Hours" }).click();
  await expect(page.locator("#quiet-title")).toHaveText("Quiet Hours");
  expect(fetched.get(page).length).toBeGreaterThan(5);
  await expect(page.locator('[data-tab="play"]')).toHaveAttribute("aria-current", "page");
  await expect(page.locator(".qh-tile")).toHaveCount(8);
  await expect(page.locator("a.qh-tile")).toHaveCount(3);
  // The last part isn't on the map until it's found, and has no address either.
  await expect(page.locator("button.qh-map__part")).toHaveCount(CHAPTERS.length - 2);
  await expect(page.locator(".qh-tonight")).toHaveCount(0);
  for (const id of ["the-thaw", "the-square", SQUARE[0], PAGES[0], "d-0101"]) {
    await page.goto(`./#/quiet/${id}`);
    await expect(page).toHaveURL(/#\/quiet$/);
  }
});

test("the first puzzle, by finger: hang the bell, listen, slide it, and strike", async ({ page }) => {
  await seed(page);
  await page.goto("./#/quiet");
  await page.getByRole("link", { name: "1 One window" }).click();
  const town = TOWN["one-window"];
  await slip(page).getByRole("button", { name: "To work" }).click();
  await expect(go(page)).toBeDisabled();
  await expect(slider(page)).toHaveAttribute("aria-disabled", "true");
  await tap(page, town.towers[0]);
  await expect(go(page)).toBeEnabled();

  const bed = town.houses.find((h) => h.asleep);
  await tap(page, bed.place);
  await expect(say(page)).toHaveText("Bram the baker, asleep. Hears the low bell and the clock.");
  // Drag the bell's mark along the strip, from where it arrives to later.
  const late = town.answer[0][1];
  const art = await game(page).locator(".qh-strip__art").boundingBox();
  const mine = await game(page).locator(".qh-strip__mark.is-mine").boundingBox();
  const from = mine.x + mine.width / 2;
  await page.mouse.move(from, art.y + art.height / 2);
  await page.mouse.down();
  await page.mouse.move(from + ((late + 0.1) * 24 * art.width) / 272, art.y + art.height / 2, { steps: 6 });
  await page.mouse.up();
  await expect(slider(page)).toHaveAttribute("aria-valuenow", String(late));
  await expect(say(page)).toHaveText("Bram the baker, asleep. The sounds cancel out, so it’s quiet here.");

  await go(page).click();
  await expect(go(page)).toHaveText("Skip");
  await expect(say(page)).toHaveText("The clock strikes.");
  // It ends by itself, and how it went is told even with a window still open.
  await expect(say(page)).toHaveText("Everyone slept, and everyone awake heard the hour. Solved on the first strike.", { timeout: 10_000 });
  await expect(game(page).locator(".qh-top .qh-stars .is-on")).toHaveCount(2);
  await expect(go(page)).toHaveText("Next: The other tower");
  expect(await saved(page)).toEqual({ done: { "one-window": { first: true } }, tries: {}, listened: ["one-window"], last: "one-window", choice: null, streak: EMPTY.streak });
  await go(page).click();
  await expect(game(page).getByRole("heading")).toContainText("2. The other tower");
  await slip(page).getByRole("button", { name: "To work" }).click();
  await game(page).getByRole("link", { name: "All puzzles" }).click();
  await expect(page.locator("#quiet-title")).toBeVisible();
  await expect(page.locator("a.qh-tile")).toHaveCount(4);
  await expect(page.locator(".qh-tally")).toContainText(`1 of ${STORY.length} solved.`);
});

test("a strike that goes wrong says who woke, and costs only the second star", async ({ page }) => {
  await seed(page);
  await open(page, "one-window");
  const town = TOWN["one-window"];
  await tap(page, town.towers[0]);
  await go(page).click();
  await go(page).click(); // Skip
  await expect(say(page)).toHaveText("Bram woke up.");
  await expect(go(page)).toHaveText("Strike again");
  await expect(game(page).locator(".qh-top__sub")).toContainText("1 strike");
  // The bells stay as they are over a reload, and so does the count.
  await page.reload();
  await expect(game(page).locator(".qh-top__sub")).toContainText("1 strike");
  for (let n = 0; n < town.answer[0][1] * 2; n++) await later(page).click();
  await go(page).click();
  await go(page).click();
  await expect(say(page)).toHaveText("Everyone slept, and everyone awake heard the hour. Solved in 2 strikes.");
  await expect(game(page).locator(".qh-top .qh-stars .is-on")).toHaveCount(1);
  // Played again from the start, the star can still be won.
  await game(page).getByRole("button", { name: "Take the bells down" }).click();
  await expect(go(page)).toBeDisabled();
  await hang(page, town);
  await go(page).click();
  await go(page).click();
  await expect(game(page).locator(".qh-top .qh-stars .is-on")).toHaveCount(2);
});

test("a hint warns first, then gives one fact at a time", async ({ page }) => {
  await seed(page);
  await open(page, "one-window");
  const hint = game(page).getByRole("button", { name: "Hint", exact: true });
  await hint.click();
  await expect(say(page)).toContainText("gives up the first-strike star");
  expect((await saved(page)).tries).toEqual({});
  await hint.click();
  await expect(say(page)).toHaveText("A low bell belongs in the lit tower.");
  await expect(game(page).getByRole("button", { name: /lit by a hint/ })).toHaveCount(1);
  await hint.click();
  await expect(say(page)).toContainText("The low bell in the lit tower rings");
  await expect(hint).toBeDisabled();
  await hang(page, TOWN["one-window"]);
  await go(page).click();
  await go(page).click();
  await expect(say(page)).toContainText("Solved, with a hint.");
  expect((await saved(page)).done).toEqual({ "one-window": { first: false } });
});

for (const [name, from, to] of [["High Street", 0, 8], ["Church Row, first half", 8, 13], ["Church Row, second half", 13, 18],
  ["The Lanes, first half", 19, 24], ["The Lanes, second half", 24, 30], ["The Market, first half", 30, 36], ["The Market, second half", 36, 41],
  ["The Waterside, first half", 41, 46], ["The Waterside, second half", 46, 52], ["The Far Bank, first half", 52, 57], ["The Far Bank, second half", 57, 63], ["the last part", 63, 68], ["the extra part, first half", 68, 73], ["the extra part, second half", 73, 78], ["the first half of the ledger", 78, 84], ["the second half of the ledger", 84, 90]]) {
  test(`every puzzle on ${name} can be solved by hand`, async ({ page }) => {
    test.slow();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await seed(page, { done: ALL });
    for (const town of [...TOWNS, ...LEDGER].slice(from, to)) {
      await open(page, town.id);
      await expect(game(page).getByRole("heading")).toContainText(town.name);
      await hang(page, town);
      await go(page).click();
      await expect(say(page), town.id).toHaveText(`${town.flood ? (town.real ? "Everybody is up, and out of doors." : "That would get everybody up in time.") : town.stand ? `They all had the hour when it was due${town.houses.some((h) => h.asleep && !h.dog) ? ", and the rest slept" : ""}.` : town.hours ? "Three hours went by, and nobody lost a wink." : "Everyone slept, and everyone awake heard the hour."} Solved on the first strike.`);
    }
  });
}

test("tapping a hung bell picks it up, and the other tower takes it", async ({ page }) => {
  await seed(page, { done: ALL });
  await open(page, "two-bells");
  const { towers } = TOWN["two-bells"];
  const bells = game(page).locator(".qh-bell");
  await tap(page, towers[0]);
  await bells.nth(1).click();
  await tap(page, towers[1]);
  await expect(bells.nth(1)).toHaveAttribute("aria-pressed", "true");
  await tap(page, towers[0]);
  await expect(bells.nth(0)).toHaveAttribute("aria-pressed", "true");
  await tap(page, towers[2]);
  expect((await saved(page)).tries["two-bells"].bells).toEqual([[2, 0], [1, 0]]);
  await game(page).getByRole("button", { name: "Take the bells down" }).click();
  expect((await saved(page)).tries["two-bells"].bells).toEqual([[null, 0], [null, 0]]);
});

test("it can be played from the keyboard, and says what it shows", async ({ page }) => {
  await seed(page);
  await open(page, "one-window");
  await expect(game(page).getByRole("heading")).toBeFocused();
  await game(page).getByRole("button", { name: /^Tower 1,/ }).focus();
  await page.keyboard.press("Enter");
  await expect(game(page).getByRole("button", { name: /^Tower 1,.*low bell/ })).toBeFocused();
  await game(page).getByRole("button", { name: /^Bram the baker, asleep/ }).focus();
  await page.keyboard.press("Space");
  await expect(game(page).getByRole("button", { name: /^Bram the baker/ })).toHaveAttribute("aria-pressed", "true");
  await expect(game(page).locator(".qh-panel")).toContainText(/The clock arrives at \d\.\d\./);
  await slider(page).focus();
  for (let n = 0; n < TOWN["one-window"].answer[0][1] * 2; n++) await page.keyboard.press("ArrowRight");
  await expect(slider(page)).toHaveAttribute("aria-valuetext", /late$/);
  await go(page).focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await expect(say(page)).toContainText("Solved on the first strike.");
  await expect(game(page).getByRole("button", { name: /^Bram the baker.*heard nothing/ })).toHaveCount(1);
});

test("a puzzle that isn't open yet, or isn't one, leads back to the list", async ({ page }) => {
  await seed(page);
  for (const id of ["church-row", "nonsense", "constructor"]) {
    await page.goto(`./#/quiet/${id}`);
    await expect(page.locator("#quiet-title")).toBeVisible();
    await expect(page).toHaveURL(/#\/quiet$/);
    await expect(game(page)).toBeHidden();
  }
});

test("a slip comes with each new puzzle, goes at a tap, and can be read again", async ({ page }) => {
  await seed(page);
  await page.goto("./#/quiet");
  await expect(page.locator(".qh-letter")).toContainText("To the new bell-hanger");
  await page.goto("./#/quiet/one-window");
  await expect(slip(page)).toContainText(SLIPS["one-window"].slip);
  await expect(slip(page).getByRole("button")).toBeFocused();
  await page.mouse.click(5, 5); // anywhere will do
  await expect(slip(page)).toHaveCount(0);
  expect((await saved(page)).tries, "that wasn't a move").toEqual({});
  const read = game(page).getByRole("button", { name: "Read the slip" });
  await read.click();
  await expect(slip(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(slip(page)).toHaveCount(0);

  // Not again once there's a try under way, and then what came of it.
  await hang(page, TOWN["one-window"]);
  await page.reload();
  await expect(go(page)).toBeEnabled();
  await expect(slip(page)).toHaveCount(0);
  await expect(game(page).locator(".qh-after")).toBeHidden();
  await go(page).click();
  await go(page).click();
  await expect(game(page).locator(".qh-after")).toHaveText(SLIPS["one-window"].after);
  // Listening at a window brings the strip back.
  await tap(page, TOWN["one-window"].houses[0].place);
  await expect(game(page).locator(".qh-after")).toBeHidden();
  await expect(slider(page)).toBeVisible();

  await page.goto("./#/quiet");
  await expect(page.locator(".qh-letter")).toHaveCount(0);
  await page.getByText("The winter so far").click();
  await expect(page.locator(".qh-winter .qh-slip")).toHaveCount(2);
  await expect(page.locator(".qh-winter")).toContainText(SLIPS["one-window"].after);
});

test("a whole night: bells hung once, three hours, and then somebody has heard something", async ({ page }) => {
  const night = TOWN["the-first-night"];
  await seed(page, { done: Object.fromEntries(TOWNS.slice(0, 18).map((t) => [t.id, { first: false }])) });
  await page.goto("./#/quiet");
  await expect(page.locator("#quiet-reports")).toHaveCount(0);
  await page.goto("./#/quiet/reports");
  await expect(page).toHaveURL(/#\/quiet$/);

  await open(page, night.id);
  await hang(page, night);
  // The last bell a tick out at three, and only then.
  const was = (await saved(page)).tries[night.id].bells;
  expect(was).toEqual(night.answer.map(([tower, lates]) => [tower, ...lates]));
  await later(page).click();
  await later(page).click();
  await go(page).click();
  await expect(say(page)).toHaveText("The clock strikes. It’s eleven.");
  await expect(hour(page, 2)).toBeDisabled();
  await go(page).click(); // Skip
  await expect(say(page)).toHaveText(/^At three, .* woke up\./);
  await expect(hour(page, 0)).toHaveAccessibleName("Eleven, went well");
  await expect(hour(page, 2)).toHaveAccessibleName("Three, went wrong");
  await expect(hour(page, 2)).toHaveAttribute("aria-pressed", "true");
  // The other hours can be looked at, with their own people and times.
  await hour(page, 0).click();
  await expect(game(page).getByRole("button", { name: /^Bram the baker, asleep.*heard nothing/ })).toHaveCount(1);
  await hour(page, 1).click();
  await expect(game(page).getByRole("button", { name: /^Bram the baker, out/ })).toHaveCount(1);
  await tap(page, night.houses[0].place);
  await expect(say(page)).toHaveText("Bram the baker, out for now. Nothing here can wake them.");

  // Everything is as it was left, and one change puts it right.
  await page.reload();
  await expect(game(page).locator(".qh-top__sub")).toContainText("1 strike");
  await hour(page, 2).click();
  await game(page).locator(".qh-bell").nth(1).click();
  const sooner = game(page).getByRole("button", { name: "Ring half a tick sooner" });
  await sooner.click();
  await sooner.click();
  expect((await saved(page)).tries[night.id].bells).toEqual(was);
  await go(page).click();
  await go(page).click();
  await expect(say(page)).toHaveText("Three hours went by, and nobody lost a wink. Solved in 2 strikes.");
  await expect(go(page)).toHaveText("What Ines heard");
  await go(page).click();
  await expect(page.locator("#quiet-reports")).toBeFocused();
  await expect(page.locator("#quiet-reports")).toBeInViewport();
  await expect(page.locator(".qh-report")).toHaveCount(1);
  await expect(page.locator(".qh-map__ear")).toHaveCount(1);
});

test("a save from before The Lanes goes on there, and more reports come in after each night", async ({ page }) => {
  await seed(page, { done: Object.fromEntries(TOWNS.slice(0, 19).map((t) => [t.id, { first: true }])), last: "the-first-night" });
  await page.goto("./#/quiet");
  await expect(page.locator("button.qh-map__part", { hasText: "The Lanes" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".qh-tally")).toContainText(`19 of ${STORY.length} solved.`);
  await expect(page.locator("a.qh-tile")).toHaveCount(3);
  await expect(page.locator(".qh-report")).toHaveCount(1);
  await expect(page.locator(".qh-reports")).toContainText(STRAY.clerk[0]);
  // How to play tells of what is new once you've got that far, and not before.
  const how = page.locator('[data-view="quiet"] .card', { hasText: "How to play" });
  await expect(how).toContainText("×2");
  await expect(how).not.toContainText("Snow");
  for (const [n, report] of REPORTS.entries()) {
    if (!n) continue;
    await page.evaluate(([key, ids]) => { const save = JSON.parse(localStorage.getItem(key)); for (const id of ids) save.done[id] = { first: true }; localStorage.setItem(key, JSON.stringify(save)); }, [KEY, TOWNS.slice(0, TOWNS.findIndex((t) => t.id === report.after) + 1).map((t) => t.id)]);
    await page.goto("./#/games");
    await page.goto("./#/quiet/reports");
    await expect(page.locator("#quiet-reports")).toBeFocused();
    await expect(page.locator(".qh-report")).toHaveCount(n + 1);
    await expect(page.locator(".qh-map__ear")).toHaveCount(n + 1);
    await expect(page.locator(".qh-report").last()).toContainText(report.who);
    await expect(page.locator(".qh-reports")).toContainText(STRAY.clerk[n]);
  }
  for (const text of ["Snow is slow.", "The frozen river is quick.", "Button barks once", "a clock of its own", "too small to echo"]) await expect(how).toContainText(text);
  await expect(page.locator(".qh-tally")).toContainText(`63 of ${STORY.length} solved. The rest have to do with a bell that nobody hung.`);
});

test("Harrow hears nothing until two bells arrive together, and gold shows where they do", async ({ page }) => {
  await seed(page, { done: Object.fromEntries(TOWNS.slice(0, 19).map((t) => [t.id, { first: false }])) });
  await open(page, "the-sexton");
  const town = TOWN["the-sexton"];
  const harrow = town.houses.find((h) => h.two);
  const gold = () => game(page).locator(".qh-town canvas").evaluate((c) => {
    const { data } = c.getContext("2d").getImageData(0, 0, c.width, c.height);
    let n = 0;
    for (let i = 0; i < data.length; i += 4) if (data[i] > 190 && data[i + 1] > 160 && data[i + 2] < 130) n++;
    return n / (c.width * c.height);
  });
  await expect(say(page)).toHaveText(town.tip);
  await expect(game(page).getByRole("button", { name: /^Harrow the sexton, awake, hears only two sounds at once/ })).toHaveCount(1);
  await tap(page, harrow.place);
  await expect(say(page)).toHaveText("Harrow the sexton, awake. Hard of hearing: it takes two at once. The clock arrives alone.");
  await tap(page, harrow.place);
  const before = await gold();
  await hang(page, town);
  expect(await gold() - before, "a stripe of gold across the town").toBeGreaterThan(0.01);
  await tap(page, harrow.place);
  await expect(say(page)).toHaveText("Harrow the sexton, awake. Hard of hearing: it takes two at once. Hears both low bells together.");
  await expect(game(page).locator(".qh-strip__two")).toHaveCount(1);
  // Half a tick out they are two single sounds, and he never hears the hour.
  await later(page).click();
  await later(page).click();
  await go(page).click();
  await go(page).click();
  await expect(say(page)).toContainText("Harrow never heard the hour.");
});

test("Wick walks while the hour is struck, and each sound is marked where it catches up with him", async ({ page }) => {
  await seed(page, { done: ALL });
  const town = TOWN["the-lamplighter"];
  const { place } = town.houses.find((h) => h.walk);
  await open(page, town.id);
  await hang(page, town);
  await tap(page, place);
  await expect(say(page)).toHaveText("Wick the lamplighter, awake and walking. Hears the clock and the low bell.");
  // The clock's ring is the big one, and both are away from where he sets off.
  const rings = game(page).locator('.qh-town circle[r="30"], .qh-town circle[r="22"]');
  await expect(rings).toHaveCount(2);
  const wick = game(page).locator(".qh-walker");
  const at = () => wick.getAttribute("transform");
  const home = `translate(${place[0] * 100} ${place[1] * 100})`;
  expect(await at()).toBe(home);
  await go(page).click();
  await expect.poll(at, { timeout: 5000 }).not.toBe(home);
  await expect(say(page)).toContainText("Solved on the first strike.", { timeout: 12_000 });
  expect(await at(), "back for another try").toBe(home);
  // With less motion he stays put, and what is right doesn't change.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await go(page).focus();
  await open(page, "the-sleepwalker");
  await hang(page, TOWN["the-sleepwalker"]);
  await go(page).click();
  await expect(say(page)).toContainText("Solved on the first strike.");
});

test("Button barks at the first sound to reach her, or sleeps on, and either is all right", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await seed(page, { done: ALL });
  const place = (town, name) => town.houses.find((h) => h.who.name === name).place;
  const awake = TOWN.button;
  await open(page, awake.id);
  await expect(say(page)).toHaveText(awake.tip);
  await hang(page, awake);
  await tap(page, place(awake, "Button"));
  await expect(say(page)).toHaveText("Button, Tam’s dog, asleep. The clock reaches her, and she barks once.");
  await tap(page, place(awake, "Tam"));
  await expect(say(page)).toHaveText("Tam the ferryman, awake. Hears Button.");
  await tap(page, place(awake, "Tam"));
  await go(page).click();
  await expect(say(page)).toContainText("Everyone slept, and everyone awake heard the hour.");
  await expect(game(page).getByRole("button", { name: /^Button, Tam’s dog, asleep.*barked/ })).toHaveCount(1);
  const quiet = TOWN["let-her-lie"];
  await open(page, quiet.id);
  await hang(page, quiet);
  await tap(page, place(quiet, "Button"));
  await expect(say(page)).toHaveText("Button, Tam’s dog, asleep. The sounds cancel out, so she sleeps on.");
  await tap(page, place(quiet, "Button"));
  await go(page).click();
  await expect(game(page).getByRole("button", { name: /^Button, Tam’s dog, asleep.*slept on/ })).toHaveCount(1);
});

test("over the river there is a second clock and an echo, on the strip and at the windows", async ({ page }) => {
  await seed(page, { done: ALL });
  const marks = game(page).locator(".qh-strip__mark");
  for (const [id, says] of [["two-clocks", "Mabb from the quarry, asleep. Hears the clock and the second clock."], ["the-quarry", "Mabb from the quarry, asleep. Hears the clock and the echo."]]) {
    const town = TOWN[id];
    await open(page, id);
    await expect(say(page)).toHaveText(town.tip);
    await expect(marks).toHaveCount(2);
    await tap(page, town.houses.find((h) => h.who.name === "Mabb").place);
    await expect(say(page)).toHaveText(says);
    await expect(marks).toHaveCount(2);
    await expect(marks.locator(".qh-arc")).toHaveCount(id === "the-quarry" ? 1 : 0);
  }
});

test("a night is struck an hour at a time, and ends by itself", async ({ page }) => {
  test.slow();
  const night = TOWN["the-first-night"];
  await seed(page, { done: ALL, tries: { [night.id]: { bells: night.answer.map(([tower, lates]) => [tower, ...lates]), strikes: 0, hints: 0 } } });
  await open(page, night.id);
  await go(page).click();
  for (const name of ["eleven", "one", "three"]) await expect(say(page)).toHaveText(`The clock strikes. It’s ${name}.`, { timeout: 12_000 });
  await expect(say(page)).toHaveText("Three hours went by, and nobody lost a wink. Solved on the first strike.", { timeout: 12_000 });
});

test("the map chooses a part of town, and goes dark as it's solved", async ({ page }) => {
  await seed(page, { done: Object.fromEntries(TOWNS.slice(0, 8).map((t) => [t.id, { first: true }])) });
  await page.goto("./#/quiet");
  const part = (name) => page.locator("button.qh-map__part", { hasText: name });
  // It starts where the next puzzle is.
  await expect(part("Church Row")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".qh-tile")).toHaveCount(11);
  await expect(page.locator(".qh-map .is-lit")).toHaveCount(9 + 8 + 7 + 6 + 6);
  await expect(page.locator(".qh-map .is-dark")).toHaveCount(9);
  await part("High Street").click();
  await expect(part("High Street")).toBeFocused();
  await expect(part("High Street")).toHaveAccessibleName("High Street, 8 of 8 solved");
  await expect(page.locator(".qh-tile")).toHaveCount(8);
  await expect(page.locator("button.qh-map__part")).toHaveCount(CHAPTERS.length - 2);
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 700 });
    const sizes = await page.locator("button.qh-map__part").evaluateAll((all) => all.map((n) => { const b = n.getBoundingClientRect(); return Math.min(b.width, b.height); }));
    expect(Math.min(...sizes), `${width}: big enough to tap`).toBeGreaterThanOrEqual(44);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

// SPOILERS from here to the next test: how the last part opens, and how it ends.
test("a bell is looked for on the map, and everything after it, to the end and back", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await seed(page, { done: Object.fromEntries(TOWNS.slice(0, 63).map((t) => [t.id, { first: true }])) });
  await page.goto("./#/quiet");
  const pick = (id) => page.locator(".qh-map").getByRole("button", { name: PLACES.find((p) => p.id === id).name, exact: true });
  const look = page.locator(".qh-find .button");
  await expect(look).toBeDisabled();
  const sizes = await page.locator(".qh-map__pick").evaluateAll((all) => all.map((n) => { const b = n.getBoundingClientRect(); return Math.min(b.width, b.height); }));
  expect(sizes.length).toBe(PLACES.length);
  expect(Math.min(...sizes)).toBeGreaterThanOrEqual(44);
  await pick("quarry").click();
  await expect(pick("quarry")).toBeFocused();
  await expect(page.locator(".qh-map__ring")).toHaveCount(9);
  await look.click();
  await expect(page.locator(".qh-find [role=status]")).toContainText("there’s no bell");
  await expect(look).toBeDisabled();
  await pick(PLACES.find((p) => !doubt(p.id)).id).click();
  await look.click();
  await expect(page.locator("#quiet-found")).toBeFocused();
  await expect(page.locator("#quiet-found")).toContainText(FOUND.lines[0]);
  expect((await saved(page)).done[FIND]).toEqual({ first: false });
  const last = CHAPTERS.at(-2);
  await expect(page.locator(".qh-map__part", { hasText: last.name })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".qh-tiles .qh-tile")).toHaveCount(last.to - last.from);
  await expect(page.locator(".qh-tiles a.qh-tile")).toHaveCount(3);

  // Not in time, and then in time.
  const [town] = TOWNS.slice(last.from);
  await open(page, town.id);
  await expect(game(page).locator(".qh-strip__water")).toHaveCount(0);
  await tap(page, town.houses[0].place);
  await expect(say(page)).toContainText("Dry until");
  await expect(game(page).locator(".qh-strip__water")).toHaveCount(1);
  await tap(page, town.houses[0].place);
  await open(page, THAW[1]);
  await hang(page, { ...TOWN[THAW[1]], answer: [[0, 0], [1, 3], [2, 0]] });
  await go(page).click();
  await expect(say(page)).toContainText(/would sleep through it|The water would get to/);
  await expect(go(page)).toHaveText("Try again");

  // The whole of it, and the question at the end.
  await page.evaluate(([key, ids]) => { const save = JSON.parse(localStorage.getItem(key)); for (const id of ids) save.done[id] = { first: true }; localStorage.setItem(key, JSON.stringify(save)); }, [KEY, THAW.slice(0, -1)]);
  await page.goto("./#/games");
  await open(page, THAW.at(-1));
  await expect(go(page)).toHaveText("Ring the bells");
  await hang(page, STORY.at(-1));
  await go(page).click();
  await expect(say(page)).toContainText("Everybody is up, and out of doors.");
  await go(page).click();
  await expect(page).toHaveURL(/#\/quiet\/morning$/);
  const letter = page.locator(".qh-letter");
  await expect(letter).toContainText(MORNING.lines[0]);
  await expect(page.locator(".qh-map .is-dark")).toHaveCount(3 + 4); // the last part, and the one that has just come
  for (const [id, { says, lines }] of Object.entries(CHOICES)) {
    await letter.getByRole("button", { name: says }).click();
    await expect(page.locator("#quiet-morning")).toBeFocused();
    await expect(letter).toContainText(lines.at(-1));
    expect((await saved(page)).choice).toBe(id);
    await page.reload();
    await expect(letter).toContainText(lines.at(-1));
    await letter.getByRole("button", { name: "Think again" }).click();
    expect((await saved(page)).choice).toBeNull();
  }
  // And then there's more, with a letter that waits until some of it is done.
  await letter.getByRole("button", { name: CHOICES.rest.says }).click();
  await expect(page.locator(".qh-tally")).toContainText(`68 of ${TOWNS.length} solved. Three are always open`);
  await expect(page.locator("button.qh-map__part")).toHaveCount(CHAPTERS.length);
  await expect(page.locator(".qh-tile[href]:not(.qh-tonight)")).toHaveCount(6);
  const ledger = page.getByRole("region", { name: INTRO.title });
  await expect(ledger).toContainText(INTRO.says);
  await open(page, SQUARE[0]);
  await hang(page, TOWN[SQUARE[0]]);
  await expect(go(page)).toHaveText("Ring the hour");
  await go(page).click();
  await expect(say(page)).toContainText("They all had the hour when it was due.");
  await expect(go(page)).toHaveText(`Next: ${TOWN[SQUARE[1]].name}`);
  await page.goto("./#/quiet");
  await expect(page.locator("#quiet-morning")).toBeHidden();
  await page.getByText("The story so far").click();
  await expect(page.locator(".qh-winter")).toContainText(CHOICES.rest.lines.at(-1));
  await expect(page.locator(".qh-winter")).toContainText(REPORTS[0].says);
  await expect(ledger).not.toContainText(LASTPAGE.lines[0]);
});

test("the ledger goes on from page to page, and has something on its last", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const most = { ...ALL };
  delete most[PAGES.at(-1)];
  delete most[PAGES[0]];
  await seed(page, { done: most, choice: "strike" });
  await page.goto(`./#/quiet/${PAGES[0]}`);
  await expect(slip(page)).toContainText(NOTES[PAGES[0]].slip);
  await slip(page).getByRole("button", { name: "To work" }).click();
  await hang(page, LEDGER[0]);
  await go(page).click();
  await expect(go(page)).toHaveText(`Next: ${LEDGER.at(-1).name}`);
  await open(page, PAGES.at(-1));
  await hang(page, LEDGER.at(-1));
  await go(page).click();
  await expect(go(page)).toHaveText("The town map");
  await go(page).click();
  await expect(page.getByRole("region", { name: INTRO.title })).toContainText(LASTPAGE.lines[0]);
});

test("the extra part keeps its own rule, and says so at the windows and after a strike", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await seed(page, { done: ALL });
  const town = TOWN[SQUARE[0]];
  await open(page, town.id);
  const [tower, late] = town.answer[0];
  await hang(page, town);
  await tap(page, town.houses[0].place);
  await expect(say(page)).toContainText("right on the hour.");
  await expect(game(page).locator(".qh-strip__due")).toHaveCount(1);
  await later(page).click();
  await expect(say(page)).toContainText("too late.");
  expect(tower).toBeGreaterThanOrEqual(0);
  for (let n = 0; n < late * 2 + 1; n++) await game(page).getByRole("button", { name: "Ring half a tick sooner" }).click();
  await expect(say(page)).toContainText("too early.");
  await go(page).click();
  await expect(say(page)).toContainText("The hour came too early for");
  await expect(game(page).getByRole("button", { name: /too early/ })).toHaveCount(town.houses.length);
});

// SPOILERS end here.
const READY = Object.fromEntries(STORY.slice(0, 56).map((t) => [t.id, { first: true }])); // up to the last new idea
test("the almanac has a page for tonight, keeps the last week open, and counts nights in a row", async ({ page }) => {
  await page.clock.setSystemTime(new Date(2028, 1, 28, 21, 0));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await seed(page, { done: READY });
  await page.goto("./#/quiet");
  const tonight = page.locator(".qh-tonight");
  await expect(tonight).toHaveAccessibleName(/28.*Tonight in the almanac.*not solved yet/);
  await expect(page.locator(".qh-day")).toHaveText([/27 Feb/, /26 Feb/, /25 Feb/, /24 Feb/, /23 Feb/, /22 Feb/]);
  await expect(page.locator(".qh-almanac")).toContainText("0 of 366 solved.");
  for (const id of ["d-0221", "d-0229", "d-0230"]) {
    await page.goto(`./#/quiet/${id}`);
    await expect(page, id).toHaveURL(/#\/quiet$/);
  }
  await tonight.click();
  await expect(game(page).getByRole("heading")).toHaveText("28 February");
  await expect(slip(page)).toContainText(slipFor(pageTown("d-0228")).slip);
  const solve = async (id) => {
    await open(page, id);
    await hang(page, pageTown(id));
    await go(page).click();
    await expect(say(page)).toContainText("Solved on the first strike.");
    await expect(go(page)).toHaveText("The town map");
    await go(page).click();
  };
  await slip(page).getByRole("button", { name: "To work" }).click();
  await solve("d-0228");
  await expect(tonight).toContainText("1 night in a row");
  // One from earlier in the week is solved, but not on its night.
  await solve("d-0225");
  expect((await saved(page)).streak).toEqual({ last: "2028-02-28", run: 1, best: 1 });
  await expect(page.locator(".qh-almanac")).toContainText("2 of 366 solved.");
  // The next day is the 29th, one year in four.
  await page.clock.setSystemTime(new Date(2028, 1, 29, 8, 0));
  await page.reload();
  await expect(tonight).toContainText("1 night in a row");
  await solve("d-0229");
  await expect(tonight).toContainText("2 nights in a row");
  await page.clock.setSystemTime(new Date(2028, 2, 12, 8, 0));
  await page.reload();
  await expect(tonight).not.toContainText("in a row");
  await expect(page.locator(".qh-almanac")).toContainText("The most in a row is 2.");
  // A solved page can always be opened again.
  await open(page, "d-0225");
  await expect(game(page).getByRole("heading")).toHaveText("25 February");
});

for (const [name, ids] of [["winter", ["d-0104", "d-0131", "d-0214", "d-0309", "d-1213"]], ["summer", ["d-0430", "d-0517", "d-0606", "d-0721", "d-0902"]]]) {
  test(`pages of the almanac from the ${name} can be solved by hand`, async ({ page }) => {
    test.slow();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await seed(page, { done: { ...ALL, ...Object.fromEntries(ids.map((id) => [id, { first: false }])) } });
    for (const id of ids) {
      await open(page, id);
      await hang(page, pageTown(id));
      await go(page).click();
      await expect(say(page), id).toContainText("Solved on the first strike.");
    }
  });
}

test("a look is chosen on the map, and every one of them can be played", async ({ page }) => {
  await seed(page, { done: ALL });
  await page.goto("./#/quiet");
  const looks = page.getByRole("radiogroup", { name: "Look and sound" });
  await expect(looks.getByRole("radio")).toHaveCount(3);
  await expect(looks.getByRole("radio", { name: "Lamplight" })).toBeChecked();
  const seen = new Set();
  for (const name of ["Engraved", "Cut paper", "Lamplight"]) {
    await page.goto("./#/quiet");
    await looks.getByRole("radio", { name }).check({ force: true });
    await open(page, "one-window");
    seen.add(await game(page).getAttribute("data-look"));
    await hang(page, TOWN["one-window"]);
    await go(page).click();
    await expect(say(page)).toHaveText("The clock strikes.");
    await go(page).click();
    await expect(say(page)).toContainText("Solved on the first strike.");
  }
  expect(seen.size).toBe(3);
  await page.goto("./#/quiet");
  await looks.getByRole("radio", { name: "Engraved" }).check({ force: true });
  await page.reload();
  await expect(looks.getByRole("radio", { name: "Engraved" })).toBeChecked();
});

test("the bells are heard as the town hears them, and the Sound switch is everybody's", async ({ page }) => {
  await page.addInitScript(() => {
    window.rung = 0;
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...args) { window.rung++; return start.apply(this, args); };
  });
  await seed(page);
  await open(page, "one-window");
  const town = TOWN["one-window"];
  const rung = async (fn, wait = 0) => { await page.evaluate(() => { window.rung = 0; }); await fn(); if (wait) await page.waitForTimeout(wait); return page.evaluate(() => window.rung); };
  await tap(page, town.towers[0]); // the first tap wakes the sound
  await tap(page, town.houses[0].place);
  await expect.poll(() => page.evaluate(() => window.rung), "the bell and the clock, at the window").toBeGreaterThan(0);
  const both = await rung(async () => { await tap(page, town.houses[0].place); await tap(page, town.houses[0].place); }, 300);
  // Slid until they cancel, the window is quiet, and so is a strike heard from it.
  for (let n = 0; n < town.answer[0][1] * 2; n++) await later(page).click();
  await page.waitForTimeout(500);
  expect(await rung(async () => { await tap(page, town.houses[0].place); await tap(page, town.houses[0].place); }, 300)).toBe(0);
  expect(await rung(() => go(page).click(), 200)).toBe(0);
  await go(page).click();
  // At the other window there's still something.
  const one = await rung(() => tap(page, town.houses[1].place), 300);
  expect(one).toBeGreaterThan(0);
  expect(one).toBeLessThanOrEqual(both);

  await page.goto("./#/quiet");
  await page.getByRole("checkbox", { name: "Sound, in every game" }).uncheck();
  await page.goto("./#/settings");
  await expect(page.locator("#game-sound")).not.toBeChecked();
  await page.goto("./#/quiet/one-window");
  expect(await rung(async () => { await hang(page, town); await go(page).click(); }, 300)).toBe(0);
});

for (const [part, ids, away] of [["on Church Row", ["the-first-night", "church-row", "the-far-bed"], 3], ["in The Lanes and The Market", ["the-lanes", "two-old-friends", "the-market"], 1], ["over the water", ["harrows-shadow", "three-strokes", "the-far-bank"], 1]]) test(`the words on the strip keep clear of its marks, at every window ${part}`, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const hung = ids.map((id) => TOWN[id]);
  await seed(page, { done: ALL, tries: Object.fromEntries(hung.map((t) => [t.id, { bells: t.answer.map(([tower, late]) => [tower, ...[].concat(late)]), strikes: 0, hints: 0 }])) });
  const covered = [];
  let far = 0;
  for (const font of FONTS) for (const town of hung) {
    await open(page, town.id);
    await setFont(page, font);
    for (const [b] of town.bells.entries()) {
      await game(page).locator(".qh-bell").nth(b).click();
      for (const { place, who } of town.houses) {
        await tap(page, place);
        const seen = await game(page).locator(".qh-strip__art").evaluate((art) => {
          const words = art.querySelector(".qh-strip__late");
          const w = words.getBoundingClientRect();
          const over = [...art.querySelectorAll(".qh-strip__mark:not(.is-mine)")].filter((n) => { const m = n.getBoundingClientRect(); return m.left < w.right - 1 && m.right > w.left + 1 && m.top < w.bottom - 3 && m.bottom > w.top + 3; });
          return { over: over.length, text: words.textContent };
        });
        if (/reach/.test(seen.text)) far++;
        if (seen.over) covered.push(`${font || "usual font"}: ${town.id}, ${who.name}, bell ${b + 1}: ${seen.text}`);
        await tap(page, place);
      }
    }
  }
  expect(far, "some are out of a bell's reach").toBeGreaterThan(away);
  expect(covered).toEqual([]);
});

test("closing a window just after sliding a bell stops what was about to be heard there", async ({ page }) => {
  await seed(page);
  await open(page, "one-window");
  const town = TOWN["one-window"];
  await tap(page, town.towers[0]);
  await tap(page, town.houses[0].place);
  await later(page).click();
  await tap(page, [0.6, 8.6]); // open ground
  await expect(game(page).getByRole("button", { name: /^Bram the baker/ })).toHaveAttribute("aria-pressed", "false");
  await page.waitForTimeout(600); // afterEach finds any error
});

test("sound switched off here is off in a game that was already open, and stays off when that saves", async ({ page }) => {
  await seed(page);
  await page.goto("./#/play"); // Stash & Dash keeps its progress in memory
  await expect(page.locator('[data-view="play"]')).toBeVisible();
  await page.goto("./#/quiet");
  await page.getByRole("checkbox", { name: "Sound, in every game" }).uncheck();
  // It hears of it the way it hears of a change in Settings.
  const told = await page.evaluate(() => new Promise((done) => {
    window.addEventListener("pocket:progress", () => done(true), { once: true });
    document.querySelector("#quiet-sound").click();
    setTimeout(() => done(false), 300);
  }));
  expect(told).toBe(true);
  await page.getByRole("checkbox", { name: "Sound, in every game" }).uncheck();
  await page.goto("./#/settings");
  await expect(page.locator("#game-sound")).not.toBeChecked();
});

test("everything fits, on small phones, on their sides and on a tablet, in both modes", async ({ page }) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await seed(page, { done: ALL });
  for (const [width, height] of [[320, 480], [320, 568], [360, 640], [430, 932], [568, 320], [852, 393], [834, 1112]]) {
    await page.setViewportSize({ width, height });
    for (const font of FONTS) for (const [id, colorScheme] of [["church-row", "light"], ["church-row", "dark"], ["the-first-night", "dark"], ["the-first-night", "light"], ["the-far-bank", "light"], ["the-thaw", "dark"], ["put-it-elsewhere", "light"], [SQUARE.at(-1), "dark"]]) {
      await page.emulateMedia({ colorScheme });
      await open(page, id);
      await setFont(page, font);
      await expect(game(page).getByRole("heading")).toContainText(TOWN[id].name);
      const at = `${width}×${height} ${id} ${colorScheme} ${font}`;
      const seen = await page.evaluate(() => {
        const root = document.querySelector("#quiet");
        const boxes = [...root.querySelectorAll(".qh-top > *, .qh-town, .qh-hours:not([hidden]) > *, .qh-say, .qh-strip > *, .qh-bell, .qh-go")].map((n) => n.getBoundingClientRect());
        const small = [...root.querySelectorAll("button:not(.qh-tap), .qh-top a")].filter((n) => n.offsetParent).filter((n) => { const b = n.getBoundingClientRect(); return b.width < 43.5 || b.height < 43.5; }).map((n) => n.getAttribute("aria-label") || n.textContent);
        const town = root.querySelector(".qh-town").getBoundingClientRect();
        return { out: boxes.filter((b) => b.left < -0.5 || b.top < -0.5 || b.right > innerWidth + 0.5 || b.bottom > innerHeight + 0.5).length, small, step: town.width / 7, square: town.height / 9 / (town.width / 7), sideways: document.documentElement.scrollWidth > innerWidth };
      });
      expect(seen.out, `${at}: nothing is cut off`).toBe(0);
      expect(seen.small, `${at}: big enough to tap`).toEqual([]);
      expect(seen.sideways, at).toBe(false);
      // Things to tap are a step apart or more, and a tap goes to the nearest. The
      // least is 22 pixels, on the smallest phone on its side.
      expect(seen.step, `${at}: a step is wide enough for a finger`).toBeGreaterThan(22);
      expect(Math.abs(seen.square - 1), at).toBeLessThan(0.02);
    }
  }
});

for (const [part, ids] of [["on this side of the river", ["the-sexton", "the-coalman", "heavy-sleepers", "the-lanes", "first-snow", "the-lamplighter", "a-long-night", "the-small-hours"]],
  ["by the river and over it", ["the-ice", "the-ferryman", "button", "let-her-lie", "harrows-shadow", "thin-shoes", "two-clocks", "twice-told", "the-quarry", "say-that-again", "both-banks"]], ["in the last part", THAW], ["after it", SQUARE], ["in the ledger", PAGES]]) test(`on the smallest phones the town keeps its size, whatever is said at a window ${part}`, async ({ page }) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await seed(page, { done: ALL, tries: Object.fromEntries(ids.map((id) => [id, { bells: townOf(id).answer.map(([tower, late]) => [tower, ...[].concat(late)]), strikes: 0, hints: 0 }])) });
  const bad = [];
  for (const [width, height] of [[320, 480], [320, 568]]) {
    await page.setViewportSize({ width, height });
    for (const font of FONTS) for (const id of ids) {
      const town = townOf(id);
      await open(page, id);
      await setFont(page, font);
      const check = async (what) => {
        const seen = await page.evaluate(() => {
          const root = document.querySelector("#quiet");
          const out = [...root.querySelectorAll(".qh-top > *, .qh-town, .qh-hours:not([hidden]) > *, .qh-say, .qh-strip > *, .qh-bell, .qh-go")].map((n) => n.getBoundingClientRect()).filter((b) => b.left < -0.5 || b.top < -0.5 || b.right > innerWidth + 0.5 || b.bottom > innerHeight + 0.5).length;
          return { out, step: root.querySelector(".qh-town").getBoundingClientRect().width / 7 };
        });
        if (seen.out || seen.step <= 22) bad.push(`${width}×${height} ${id} ${what} ${font}: ${seen.out} cut off, a step is ${seen.step.toFixed(1)}`);
      };
      await check("tip");
      for (const { place, who, two, walk, dog } of town.houses) {
        if (!two && !walk && !dog && !town.flood && !town.stand) continue;
        await tap(page, place);
        await check(who.name);
        await tap(page, place);
      }
    }
  }
  expect(bad).toEqual([]);
});

test("a backup carries it to another phone, an older one leaves it alone, and a reset clears it", async ({ page }) => {
  const save = { done: { "one-window": { first: true } }, tries: { "two-beds": { bells: [[1, 2.5]], strikes: 3, hints: 1 }, "the-first-night": { bells: [[0, 1, 2, 0.5], [null, 0, 0, 0]], strikes: 0, hints: 2 } }, listened: ["one-window"], last: "two-beds", choice: "rest", streak: { last: "2026-12-24", run: 4, best: 9 } };
  await seed(page, save);
  await open(page, "one-window"); // loaded, so that an import has to reach it
  await page.goto("./#/settings");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Export backup" }).click()]);
  const text = await readFile(await download.path(), "utf8");
  const kept = { ...save, last: "one-window" };
  expect(JSON.parse(text)).toMatchObject({ version: 48, data: { quiet: kept } });

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Reset app" }).click();
  await expect(page.locator("#toast")).toHaveText("Pocket was reset.");
  expect(await saved(page)).toBeNull();

  const importing = async (backup) => {
    await page.evaluate(() => { document.querySelector("#toast").textContent = ""; });
    await page.locator("#import-file").setInputFiles({ name: "b.json", mimeType: "application/json", buffer: Buffer.from(typeof backup === "string" ? backup : JSON.stringify(backup)) });
    await expect(page.locator("#toast")).toHaveText("Backup imported.");
  };
  await importing(text);
  expect(await saved(page)).toEqual(kept);
  await importing({ format: "pocket-backup", version: 36, data: { preferences: {} } });
  expect(await saved(page)).toEqual(kept);
  // One from the first Quiet Hours is taken as it is.
  const { choice, streak, ...old } = { ...kept, tries: { "two-beds": kept.tries["two-beds"] } };
  expect([choice, streak.run]).toEqual(["rest", 4]);
  await importing({ format: "pocket-backup", version: 37, data: { quiet: old } });
  expect(await saved(page)).toEqual({ ...old, choice: null, streak: EMPTY.streak });
  await page.goto("./#/quiet");
  await expect(page.locator(".qh-tally")).toContainText(`1 of ${STORY.length} solved.`);
});

test("a damaged save is read as far as it can be, and a full phone is told so", async ({ page }) => {
  await seed(page, { done: { "one-window": 1, "other-tower": { first: "x" } }, tries: { "one-window": { bells: [[9, 0]], strikes: 1 } }, listened: 4 });
  await page.goto("./#/quiet");
  await expect(page.locator(".qh-tally")).toContainText(`1 of ${STORY.length} solved.`);
  await open(page, "one-window");
  await expect(go(page)).toBeDisabled();
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException("full", "QuotaExceededError"); }; });
  await hang(page, TOWN["one-window"]);
  await go(page).click();
  await go(page).click();
  await expect(say(page)).toHaveText("Solved, but it couldn’t be saved. Storage may be full or blocked.");
});

test("it opens and plays offline, even if it was never opened before", async ({ page, context }) => {
  await seed(page);
  await page.goto("./#/settings");
  await expect(page.locator("[data-offline-status]").first()).toHaveText("Ready", { timeout: 15_000 });
  await context.setOffline(true);
  await page.reload();
  await open(page, "one-window");
  await hang(page, TOWN["one-window"]);
  await go(page).click();
  await go(page).click();
  await expect(say(page)).toContainText("Solved on the first strike.");
  await context.setOffline(false);
});
