import { readFile } from "node:fs/promises";
import { test, expect } from "@playwright/test";
import { BIG, NOT, ONE, OTHER_TWO, SMALL, WANT } from "../../app/stopover/tongue.js";
import { toCode } from "../../app/stopover/code.js";
import { dailyFlock, isFair, isUnlike, waysOf } from "../../app/stopover/fair.js";
import { LATE, SEEDS, kindOf, makeFlock } from "../../app/stopover/flock.js";
import { MINE, SHORE, TRAITS, YOURS, mixFor, traitsOf } from "../../app/stopover/deep.js";
import { isDeepFair } from "../../app/stopover/proof.js";
import { freshWeek } from "../../app/stopover/save.js";
import { cap, meaningOf, speaker, thing } from "../../app/stopover/words.js";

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
  page.on("request", (r) => { if (/\/stopover\/(?!save\.js)/.test(r.url()) && !r.serviceWorker()) files.push(r.url()); });
});
test.afterEach(async ({ page }) => {
  expect(problems.get(page), "page errors, console errors or CSP violations").toEqual([]);
});

const KEY = "pocket-stopover-v1";
const LOOK = "pocket-stopover-look-v1";
const SEED = 1000003; // counts by adding
const TWICE = 1000007; // has no word for two
// The first fair flocks of the newer kind that join a size to its thing, that join "not",
// and whose numbers change with the thing.
const first = (test) => { for (let s = LATE; ; s++) if (test(kindOf(s).habits) && isFair(makeFlock(s))) return s; };
const JOINED = first((h) => h.join === "size" && h.count === "words");
const JOINED_NOT = first((h) => h.join === "not");
const KINDS = first((h) => h.count === "kind" && !h.join);
// An advanced flock with some of the six things, or all of them.
const deep = (on, test = () => true) => { for (let s = mixFor(on) * SEEDS; ; s++) if (test(kindOf(s).habits) && isDeepFair(makeFlock(s))) return s; };
const ALL = deep(TRAITS, (h) => h.count === "adding");
const DONE = { seed: 7, letter: 5, sold: 31, first: 20, words: 12, heard: 15 };
// A save, once: a reload keeps what the page wrote.
const seed = (page, week, done = [DONE], daily = null, more = {}) => page.addInitScript(([key, text]) => {
  if (sessionStorage.getItem("seeded")) return;
  sessionStorage.setItem("seeded", "1");
  localStorage.setItem(key, text);
}, [KEY, JSON.stringify({ week, done, daily, ...more })]);
const saved = (page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), KEY);

const game = (page) => page.locator("#stopover");
const go = (page) => game(page).locator(".so-go");
const says = (page) => game(page).getByRole("status");
const pose = (page) => game(page).locator(".so-scene");
const book = (page) => page.getByRole("dialog", { name: "Notebook" });
const choice = (page, group, name) => game(page).getByRole("group", { name: group }).getByRole("button", { name, exact: true });
const GOOD = ["Seed", "Crust", "Berry", "String", "Button", "Twig", "Cap", "Shell"];
const NUMBER = ["", "One", "Two", "Three", "Four"];
async function put(page, { g, n = 1, z = 0 }) {
  await choice(page, "What", GOOD[g]).click();
  if (await game(page).getByRole("group", { name: "How many" }).count()) await choice(page, "How many", NUMBER[n || 1]).click();
  if (await game(page).getByRole("group", { name: "Which size" }).count()) await choice(page, "Which size", z === SMALL ? "Small" : "Big").click();
}
const right = (m) => (m.not ? { g: (m.g + 1) % 8 } : m);
// The week so far, everything sold at the first try, up to bird `n` (0 to 40).
function weekAt(n, { id = SEED, ...more } = {}) {
  const flock = makeFlock(id);
  const all = flock.days.flat().map((m) => { const o = right(m); return [[o.g, o.n || 1, o.z || BIG]]; });
  return { ...freshWeek(id), birds: all.slice(0, n), orders: Array(Math.min(4, Math.floor(n / 8))).fill([]), open: true, ...more };
}
const evening = (n, more) => { const w = weekAt(n, more); return { ...w, orders: w.orders.slice(1), open: false, ...more }; };
const start = async (page, week, done) => {
  await seed(page, week, done);
  await page.goto("./#/stopover/week");
  await expect(game(page).getByRole("heading").first()).toBeVisible();
};

test("Stopover is under Play like any other game, and isn't fetched until it's opened", async ({ page }) => {
  await page.goto("./#/settings");
  await expect(page.getByRole("checkbox", { name: "Stopover" })).toHaveCount(0); // it isn't a preview any more
  await page.locator('[data-tab="play"]').click();
  await expect(page.locator(".game-card__name").filter({ visible: true })).toHaveText(["Stash & Dash", "Lattice", "Fold", "The Palimpsest", "Quiet Hours", "Stopover", "Last Ferry"]);
  expect(fetched.get(page)).toEqual([]);
  await page.locator(".game-card", { hasText: "Stopover" }).click();
  await expect(page.getByRole("heading", { name: "Stopover", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "An empty roof" })).toBeVisible();
  expect(fetched.get(page).length).toBeGreaterThan(5);
  // There's no stall without a flock.
  await page.goto("./#/stopover/week");
  await expect(page).toHaveURL(/#\/stopover$/);
});

const LOOKS = { light: "Painted light", print: "Poster print", wash: "Field notebook", flat: "Flat colour" };
test("a look is chosen on its page and stays, and the birds say and do the same in all of them", async ({ page }) => {
  const [first] = makeFlock(SEED).days[0];
  await seed(page, weekAt(0));
  await page.goto("./#/stopover");
  const looks = page.getByRole("radiogroup", { name: "Look and sound" });
  await expect(looks.getByRole("radio")).toHaveCount(4);
  await expect(looks.getByRole("radio", { name: LOOKS.light })).toBeChecked();
  const said = new Set();
  const drawn = new Set();
  for (const id of ["print", "wash", "flat", "light"]) {
    const name = LOOKS[id];
    await page.goto("./#/stopover");
    await looks.getByRole("radio", { name }).check({ force: true });
    await expect(page.locator(".so-roof")).toHaveAttribute("data-look", id);
    await expect(looks.getByRole("radio", { name })).toBeFocused();
    await page.evaluate(([k, w]) => localStorage.setItem(k, JSON.stringify({ week: w, done: [] })), [KEY, weekAt(0)]);
    await page.goto("./#/stopover/week");
    await expect(game(page)).toHaveAttribute("data-look", id);
    said.add(await game(page).locator(".so-phrase").innerText());
    drawn.add(await game(page).locator(".so-scene").innerHTML());
    await put(page, first);
    await go(page).click();
    await expect(says(page)).toHaveText("It bobs twice and pays.");
    await expect(pose(page)).toHaveAttribute("data-pose", "ok");
    await expect(game(page).locator(".so-coin")).toBeVisible();
  }
  expect(said.size).toBe(1);
  expect(drawn.size).toBe(4);
  await page.goto("./#/stopover");
  await looks.getByRole("radio", { name: LOOKS.print }).check({ force: true });
  await page.reload();
  await expect(looks.getByRole("radio", { name: LOOKS.print })).toBeChecked();
  await expect(page.locator(".so-roof")).toHaveAttribute("data-look", "print");
});

test("with sound on the birds are heard, and with it off nothing is", async ({ page }) => {
  await page.addInitScript(() => {
    window.sung = 0;
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...args) { window.sung++; return start.apply(this, args); };
  });
  const sung = () => page.evaluate(() => { const n = window.sung; window.sung = 0; return n; });
  const heard = async (what) => { await expect.poll(() => page.evaluate(() => window.sung), what).toBeGreaterThan(0); await sung(); };
  await seed(page, freshWeek(SEED));
  await page.goto("./#/stopover");
  await page.getByRole("link", { name: "Go to the stall" }).click();
  await go(page).click();
  await heard("the first bird says what it wants");
  await go(page).click();
  await heard("it answers");
  await game(page).locator(".so-label .so-sym").first().click();
  await heard("a symbol by itself, in the notebook");
  await book(page).getByRole("button", { name: "Done" }).click();

  await page.goto("./#/stopover");
  await page.getByRole("checkbox", { name: "Sound, in every game" }).uncheck();
  await page.waitForTimeout(100);
  await sung();
  await page.goto("./#/stopover/week");
  await game(page).locator(".so-label .so-sym").first().click();
  await book(page).getByRole("button", { name: "Done" }).click();
  await page.waitForTimeout(500);
  expect(await sung()).toBe(0);
  await page.goto("./#/settings");
  await expect(page.locator("#game-sound")).not.toBeChecked();
});

test("a whole stay, by tapping: forty birds, four orders, a letter, and another flock", async ({ page }) => {
  test.slow();
  await page.goto("./#/stopover");
  await page.getByRole("link", { name: "Open a stall" }).click();
  await expect(game(page).locator(".so-how li")).toHaveCount(5);
  const { week } = await saved(page);
  const flock = makeFlock(week.seed);
  expect(isFair(flock)).toBe(true);
  expect(waysOf(week.seed)).toEqual(["words"]);
  await expect(game(page).locator(".so-label")).toHaveText(`The ${flock.name} have landed`);
  for (const [d, birds] of flock.days.entries()) {
    await go(page).click();
    for (const [b, m] of birds.entries()) {
      await expect(game(page).getByRole("heading").first()).toHaveText(`Day ${d + 1}, bird ${b + 1} of 8`);
      await expect(game(page).locator(".so-label .so-sym b")).toHaveText(flock.phrase(m).map((s) => flock.sounds[s]));
      await put(page, right(m));
      await go(page).click();
      await expect(says(page)).toHaveText("It bobs twice and pays.");
      await go(page).click();
    }
    if (d === 4) break;
    await expect(game(page).getByRole("heading").first()).toHaveText(`Day ${d + 1}, evening`);
    const order = { g: d, n: d ? 3 : 0, z: 0 };
    for (const s of flock.phrase(order)) await game(page).locator(`[data-key="say-${s}"]`).click();
    await go(page).click();
    await expect(says(page)).toHaveText(`${cap(thing(order))} came.`);
  }
  await expect(says(page)).toHaveText("The flock has gone. This came from its next stop: six things to send on.");
  for (const m of flock.letter) {
    await put(page, m);
    await go(page).click();
  }
  await expect(go(page)).toHaveText("Seal the crate");
  await go(page).click();
  await expect(game(page).locator(".so-verdict")).toContainText("6 of 6");
  await expect(game(page).locator(".so-verdict")).toContainText("40 of 40 birds went away pleased, 40 of them at the first try.");
  const after = await saved(page);
  expect(after.done).toMatchObject([{ seed: week.seed, letter: 6, sold: 40, first: 40, words: 0 }]);

  // The page can be left and come back to, and the crate isn't counted twice.
  await page.reload();
  await expect(game(page).locator(".so-verdict")).toContainText("6 of 6");
  await go(page).click();
  const next = await saved(page);
  expect(next.done).toHaveLength(1);
  expect(isUnlike(next.week.seed, week.seed)).toBe(true);
  await expect(game(page).locator(".so-label")).toHaveText(`The ${makeFlock(next.week.seed).name} have landed`);
  await expect(game(page).locator(".so-how li")).toHaveCount(0);
  await game(page).getByRole("link", { name: "Leave the stall" }).click();
  await expect(page.locator(".so-atlas-card")).toContainText("One flock, and 1 of 5 ways of speaking.");
  await page.getByRole("link", { name: "Open the atlas" }).click();
  await expect(page.locator(".so-seen li")).toHaveText([`The ${flock.name}6 of 6 lines, 40 of 40 birds pleased`]);
});

test("birds answer with their bodies: too few, too many, wrong size, wrong thing, and the one thing refused", async ({ page }) => {
  const flock = makeFlock(SEED);
  const all = flock.days.flat();
  const find = (test) => all.findIndex((m, i) => i >= 24 && test(m));
  const few = find((m) => m.n === 3 && m.z);
  await start(page, weekAt(few));
  await put(page, { ...all[few], n: 1 });
  await go(page).click();
  await expect(says(page)).toHaveText("It holds out a foot. Too few. One more try.");
  await expect(pose(page)).toHaveAttribute("data-pose", "few");
  await expect(go(page)).toHaveText("It has just seen that");
  await expect(go(page)).toBeDisabled();
  await put(page, { ...all[few], n: 4, z: BIG + SMALL - all[few].z });
  await expect(pose(page)).toHaveAttribute("data-pose", "");
  await go(page).click();
  await expect(says(page)).toHaveText("It nudges some back. Too many, and the wrong size. It flies on, and you lose the sale.");
  await expect(pose(page)).toHaveAttribute("data-pose", "many size");
  await expect(game(page).locator(".so-tries li")).toHaveCount(2);
  await expect(game(page).locator(".so-tries li").first()).toContainText(": too few.");

  const cases = [
    [find((m) => m.n === 2 && m.z), (m) => ({ ...m, z: BIG + SMALL - m.z }), "It turns it over and gives it back. Right number, wrong size. One more try.", "size"],
    [find((m) => !m.not), (m) => ({ ...m, g: (m.g + 1) % 8 }), "It tilts its head. Wrong thing. One more try.", "thing"],
    [find((m) => m.not), (m) => ({ g: m.g }), "It turns its back. That’s the one thing it didn’t want. One more try.", "back"],
  ];
  for (const [i, wrong, says_, pose_] of cases) {
    await page.goto("./#/stopover");
    await page.evaluate(([key, week]) => localStorage.setItem(key, JSON.stringify({ week, done: [] })), [KEY, weekAt(i)]);
    await page.goto("./#/stopover/week");
    await put(page, wrong(all[i]));
    await go(page).click();
    await expect(says(page)).toHaveText(says_);
    await expect(pose(page)).toHaveAttribute("data-pose", pose_);
  }
});

test("a double tap on the offer doesn't skip the answer, and the keyboard keeps its place", async ({ page }) => {
  const m = makeFlock(SEED).days[0][0];
  await start(page, weekAt(0));
  await put(page, m);
  await go(page).dblclick();
  await expect(says(page)).toHaveText("It bobs twice and pays.");
  expect((await saved(page)).week.birds).toHaveLength(0);
  await expect(go(page)).toBeEnabled();
  await go(page).focus();
  await page.keyboard.press("Enter");
  await expect(game(page).getByRole("heading").first()).toBeFocused();
  await expect(game(page).getByRole("heading").first()).toHaveText("Day 1, bird 2 of 8");
  await go(page).click();
  await expect(says(page)).not.toHaveText("What do you offer?");
  while (await go(page).textContent() !== "Next bird") {
    await choice(page, "What", "String").click();
    await go(page).click();
  }
  await go(page).dblclick();
  await expect(game(page).getByRole("heading").first()).toHaveText("Day 1, bird 3 of 8");
  await expect(go(page)).toBeEnabled();
  expect((await saved(page)).week.tries, "a double tap on the last one doesn't use up a try").toEqual([]);
  await choice(page, "What", "Crust").focus();
  await page.keyboard.press("Enter");
  await expect(choice(page, "What", "Crust")).toBeFocused();
  await expect(choice(page, "What", "Crust")).toHaveAttribute("aria-pressed", "true");
});

test("closing the stall with a double tap doesn't order nothing, and ordering nothing doesn't skip the morning", async ({ page }) => {
  const m = right(makeFlock(SEED).days[0][7]);
  await start(page, weekAt(7, { tries: [[m.g, 1, 0]] }));
  await expect(go(page)).toHaveText("Close the stall");
  // "Order nothing" turns up under the left end of it.
  const { x, y, height } = await go(page).boundingBox();
  await page.mouse.dblclick(x + 20, y + height / 2);
  await expect(game(page).getByRole("heading").first()).toHaveText("Day 1, evening");
  const nothing = game(page).getByRole("button", { name: "Order nothing" });
  await expect(nothing).toBeEnabled();
  expect((await saved(page)).week.orders).toEqual([]);
  await nothing.dblclick();
  await expect(says(page)).toHaveText("You didn’t order anything.");
  await expect(go(page)).toBeEnabled();
  expect((await saved(page)).week).toMatchObject({ orders: [[]], open: false });
});

test("a crate that's packed but not sealed can be sealed after a reload", async ({ page }) => {
  const pack = makeFlock(SEED).letter.map((m) => [m.g, m.n || 1, m.z || BIG]);
  await start(page, weekAt(40, { pack }));
  await expect(go(page)).toHaveText("Seal the crate");
  await go(page).click();
  await expect(game(page).locator(".so-verdict")).toContainText("6 of 6");
});

test("the notebook keeps guesses, words of your own and notes, and never says if they're right", async ({ page }) => {
  const flock = makeFlock(SEED);
  const want = flock.symbolOf[WANT];
  const said = flock.phrase(flock.days[0][2]);
  await start(page, weekAt(2));
  await game(page).locator(".so-label .so-sym").nth(said.indexOf(want)).click();
  await expect(book(page).getByRole("heading").first()).toHaveText(flock.sounds[want]);
  await expect(book(page).locator(".so-log > li")).toHaveCount(3);
  await expect(book(page).locator(".so-log > li").first()).toContainText("Day 1, now");
  // Only words that could have come up by now.
  await expect(book(page).locator(".so-means button")).toHaveText(["Seed", "Crust", "Berry", "String", "Want", "One"]);
  await book(page).getByRole("button", { name: "Want", exact: true }).click();
  await book(page).getByRole("button", { name: "One", exact: true }).click();
  await book(page).getByRole("textbox", { name: "Or in your own words" }).fill("<i>hm</i>");
  await book(page).getByRole("button", { name: "Done" }).click();
  await expect(game(page).locator(".so-label .so-sym__guess").nth(said.indexOf(want))).toHaveText("want or one or <i>hm</i>");
  await game(page).getByRole("button", { name: "Notebook" }).click();
  await book(page).getByRole("textbox", { name: "Your own notes" }).fill("</textarea><b>last?");
  await page.keyboard.press("Escape");
  await expect(book(page)).toBeHidden();
  await page.reload();
  await expect(game(page).locator(".so-label .so-sym__guess").nth(said.indexOf(want))).toHaveText("want or one or <i>hm</i>");
  await game(page).getByRole("button", { name: "Notebook" }).click();
  await expect(book(page).getByRole("textbox", { name: "Your own notes" })).toHaveValue("</textarea><b>last?");
  // From one symbol to another, and back to all of them.
  await book(page).locator(".so-keys .so-sym").first().click();
  await book(page).locator(".so-log .so-sym:not(.is-page)").first().click();
  await expect(book(page).locator(".so-means [aria-pressed=true]")).toHaveCount(0);
  await book(page).getByRole("button", { name: "The whole notebook" }).click();
  await expect(book(page).getByRole("heading", { name: "Everything so far" })).toBeVisible();
  const { guess } = (await saved(page)).week;
  expect(guess).toEqual({ [want]: { words: [WANT, 8], own: "<i>hm</i>" } });
});

test("an evening's order brings what was said: a thing, everything but one, nonsense, or nothing", async ({ page }) => {
  const flock = makeFlock(TWICE);
  const key = (s) => game(page).locator(`[data-key="say-${s}"]`);
  await start(page, evening(32, { id: TWICE }));
  await expect(go(page)).toBeDisabled();
  const [want, not] = [flock.symbolOf[WANT], flock.symbolOf[NOT]];
  await key(want).click();
  await key(not).click();
  await game(page).getByRole("group", { name: "Your order" }).getByRole("button").nth(1).click();
  await expect(game(page).getByRole("group", { name: "Your order" }).getByRole("button")).toHaveCount(1);
  await key(want).click();
  // It's still there after a look elsewhere.
  await page.reload();
  await expect(game(page).getByRole("group", { name: "Your order" }).getByRole("button")).toHaveCount(2);
  await go(page).click();
  await expect(says(page)).toHaveText("Nothing came. They couldn’t make sense of it.");
  await game(page).getByRole("button", { name: "Notebook" }).click();
  await expect(book(page).locator(".so-log > li").first()).toContainText("Day 4, your order");
  await expect(book(page).locator(".so-log > li").first()).toContainText("Nothing came.");

  const again = async (week) => {
    await page.goto("./#/stopover");
    await page.evaluate(([k, w]) => localStorage.setItem(k, JSON.stringify({ week: w, done: [] })), [KEY, week]);
    await page.goto("./#/stopover/week");
  };
  await again(evening(32, { id: TWICE, order: flock.phrase({ g: 2, n: 0, z: 0, not: true }) }));
  await go(page).click();
  await expect(says(page)).toHaveText("One of everything came, except berries.");
  await again(evening(16, { id: TWICE, order: flock.phrase({ g: 1, n: 2, z: 0 }) }));
  await go(page).click();
  await expect(says(page)).toHaveText("Two crusts came.");
  await again(evening(16, { id: TWICE }));
  await game(page).getByRole("button", { name: "Order nothing" }).click();
  await expect(says(page)).toHaveText("You didn’t order anything.");
  // Repeating a bird is one tap.
  await again(evening(16, { id: TWICE }));
  await game(page).locator('[data-key="echo-0"]').click();
  await expect(game(page).getByRole("group", { name: "Your order" }).locator("b")).toHaveText(flock.phrase(flock.days[1][0]).map((s) => flock.sounds[s]));
});

test("twice in a stay they name what's pointed at, and it comes in the morning", async ({ page }) => {
  const flock = makeFlock(KINDS);
  await start(page, evening(32, { id: KINDS, order: [1, 2] }));
  const point = game(page).getByRole("button", { name: "Point at something instead" });
  await point.click();
  await expect(says(page)).toContainText("You can do this twice");
  await game(page).getByRole("button", { name: "Write an order instead" }).click();
  await expect(game(page).getByRole("group", { name: "Your order" }).locator("b")).toHaveCount(2);
  await point.click();
  await choice(page, "What", "Berry").click();
  await choice(page, "Which size", "Small").click();
  // They've no word for four, and saying so costs nothing.
  await choice(page, "How many", "Four").click();
  await go(page).click();
  await expect(says(page)).toHaveText("They look at each other. They’ve no words for that many.");
  await choice(page, "How many", "Three").click();
  await expect(go(page)).toBeEnabled();
  await go(page).click();
  const said = flock.phrase({ g: 2, n: 3, z: SMALL, not: false });
  await expect(says(page)).toHaveText("Three small berries came.");
  await expect(game(page).locator(".so-label")).toContainText("You pointed, and they said");
  await expect(game(page).locator(".so-label .so-sym b")).toHaveText(said.map((s) => flock.sounds[s]));
  expect((await saved(page)).week).toMatchObject({ asked: [3], order: [], orders: [[], [], [], said] });
  await game(page).getByRole("button", { name: "Notebook" }).click();
  await expect(book(page).locator(".so-log > li").first()).toContainText("Day 4, you pointed");
  // Twice and no more.
  await page.goto("./#/stopover");
  await page.evaluate(([k, w]) => localStorage.setItem(k, JSON.stringify({ week: w, done: [] })), [KEY, evening(32, { id: KINDS, asked: [0, 1] })]);
  await page.goto("./#/stopover/week");
  await expect(go(page)).toBeVisible();
  await expect(point).toHaveCount(0);
});

test("the notebook keeps rules for how words go together, tries them out, and says how they were at the end", async ({ page }) => {
  const flock = makeFlock(SEED); // counts by adding, which hasn't been met
  const { habits } = flock;
  const guess = Object.fromEntries([0, WANT, ONE + 1].map((w) => [flock.symbolOf[w], { words: [w], own: "" }]));
  await start(page, weekAt(8, { guess, open: true, orders: [[]] }), []);
  await game(page).getByRole("button", { name: "Notebook" }).click();
  await book(page).getByRole("button", { name: "How they put words together" }).click();
  const rule = (group, name) => book(page).getByRole("group", { name: group }).getByRole("button", { name, exact: true });
  await expect(book(page).getByRole("group", { name: "Where sizes go" })).toHaveCount(0); // nobody has said one yet
  await expect(book(page).getByRole("group", { name: "How they count" }).getByRole("button")).toHaveText(["A word for each number", "Some other way"]);
  await expect(book(page)).toContainText("Fill in the rules it needs first.");
  await rule("Where “want” goes", habits.want ? "Last" : "First").click();
  await expect(rule("Where “want” goes", habits.want ? "Last" : "First")).toBeFocused();
  const made = book(page).getByRole("group", { name: "How you’d say it" }).locator("b");
  await expect(made).toHaveText(flock.phrase({ g: 0, n: 0, z: 0, not: false }).map((s) => flock.sounds[s]));
  await rule("How many", "Two").click();
  await expect(made).toHaveCount(0);
  await rule("Where numbers go", habits.num ? "After the thing" : "Before the thing").click();
  await rule("How they count", "Some other way").click();
  await expect(made).toHaveText(flock.phrase({ g: 0, n: 2, z: 0, not: false }).map((s) => flock.sounds[s]));
  await rule("What", "Crust").click();
  await expect(made.filter({ hasText: "none yet" })).toHaveCount(1);
  // Tapping one that's chosen takes it back.
  await rule("Where numbers go", habits.num ? "After the thing" : "Before the thing").click();
  const wrong = habits.num ? "Before the thing" : "After the thing";
  await rule("Where numbers go", wrong).click();
  const { rules } = (await saved(page)).week;
  expect(rules).toEqual({ want: Number(habits.want), num: Number(!habits.num), count: "other" });

  await page.goto("./#/stopover");
  await page.evaluate(([k, w]) => localStorage.setItem(k, JSON.stringify({ week: w, done: [] })), [KEY, weekAt(40, { rules, pack: flock.letter.map((m) => [m.g, m.n || 1, m.z || BIG]), sealed: true })]);
  await page.goto("./#/stopover/week");
  await expect(game(page)).toContainText("You had 2 of 5 right in your notebook.");
  await expect(game(page)).toContainText(`You thought: ${wrong}. Not this time.`);
  await expect(game(page)).toContainText("You thought: Some other way. Right.");
  await expect(game(page)).toContainText("The Gumulgal people of the Torres Strait counted this way");
});

test("a symbol's page sets phrases side by side that differ by it alone", async ({ page }) => {
  const flock = makeFlock(SEED);
  await start(page, weekAt(33));
  await game(page).getByRole("button", { name: "Notebook" }).click();
  await book(page).locator(`[data-key="page-${flock.symbolOf[ONE + 1]}"]`).click();
  const pairs = book(page).locator("h3", { hasText: "Nearly the same" }).locator("~ .so-log").first().locator("> li");
  expect(await pairs.count()).toBeGreaterThan(0);
  for (const pair of await pairs.all()) {
    await expect(pair.locator(".so-phrase")).toHaveCount(2);
    await expect(pair.locator(".so-phrase").first().locator(".is-page")).not.toHaveCount(0);
    await expect(pair.locator(".so-offer")).toHaveCount(2);
  }
});

test("a letter's lines can be changed until the crate is sealed, then the dictionary opens beside your guesses", async ({ page }) => {
  const flock = makeFlock(SEED);
  const pack = flock.letter.map((m) => [m.g, m.n || 1, m.z || BIG]);
  pack[1] = [(pack[1][0] + 1) % 8, 1, BIG];
  pack[4] = null;
  const [want, not] = [flock.symbolOf[WANT], flock.symbolOf[NOT]];
  await start(page, weekAt(40, { pack, guess: { [want]: { words: [WANT], own: "" }, [not]: { words: [BIG], own: "" } } }));
  await expect(game(page).locator(".so-label")).toContainText("The letter, line 5 of 6");
  await put(page, { g: (flock.letter[4].g + 1) % 8 });
  await go(page).click();
  await expect(go(page)).toHaveText("Seal the crate");
  await game(page).getByRole("button", { name: /^Line 5, / }).click();
  await put(page, flock.letter[4]);
  await go(page).click();
  // A double tap seals it, and doesn't go on to the next flock.
  await expect(go(page)).toHaveText("Seal the crate");
  await go(page).dblclick();
  await expect(game(page).locator(".so-verdict")).toContainText("5 of 6");
  expect((await saved(page)).done).toHaveLength(2);
  await expect(game(page).locator(".so-line", { hasText: "Wrong" })).toHaveCount(1);
  await expect(game(page).locator(".so-line", { hasText: "Wrong" })).toContainText(`It said ${thing(flock.letter[1])}.`);
  const row = (s) => game(page).locator(".so-words tbody tr").filter({ has: page.locator("span span", { hasText: new RegExp(`^${flock.sounds[s]}$`) }) }).locator("td");
  await expect(row(want)).toHaveText([flock.sounds[want], "want", "The same"]);
  await expect(row(not)).toHaveText([flock.sounds[not], "not", "big"]);
  expect((await saved(page)).done.at(-1)).toMatchObject({ letter: 5, words: 1 });
});

test("another flock instead is asked about first, and isn't counted", async ({ page }) => {
  await seed(page, weekAt(5));
  await page.goto("./#/stopover");
  await expect(page.locator(".so-roof")).toContainText("Day 1 of 5, bird 6 of 8.");
  await page.getByRole("button", { name: "Another flock instead" }).click();
  await page.getByRole("button", { name: "Keep them" }).click();
  expect((await saved(page)).week.seed).toBe(SEED);
  await page.getByRole("button", { name: "Another flock instead" }).click();
  await page.getByRole("button", { name: "Send them on" }).click();
  await expect(page.locator(".so-roof")).toContainText("Just landed.");
  const now = await saved(page);
  expect(isUnlike(now.week.seed, SEED)).toBe(true);
  expect(now.done).toEqual([DONE]);
});

test("a backup carries it, an older one leaves it alone, and a reset clears it and its look", async ({ page }) => {
  const kept = { week: weekAt(11, { notes: "hm" }), done: [DONE, { ...DONE, seed: SEED, day: "2026-12-30" }], daily: { day: "2026-12-31", week: weekAt(3, { id: JOINED }) }, on: ["liar", "match"] };
  await seed(page, kept.week, kept.done, kept.daily, { on: kept.on });
  await page.addInitScript((key) => { if (!sessionStorage.getItem(key)) { sessionStorage.setItem(key, "1"); localStorage.setItem(key, "print"); localStorage.setItem("pocket-stopover-preview-v1", "on"); } }, LOOK);
  await page.addInitScript(() => { delete Navigator.prototype.canShare; });
  await page.goto("./#/settings");
  const [download] = await Promise.all([page.waitForEvent("download"), page.locator("#export-data").click()]);
  const text = await readFile(await download.path(), "utf8");
  expect(JSON.parse(text)).toMatchObject({ version: 47, data: { stopover: kept } });
  expect(text).not.toMatch(/preview|print/);
  const restore = (body) => page.locator("#import-file").setInputFiles({ name: "b.json", mimeType: "application/json", buffer: Buffer.from(body) });
  await restore(JSON.stringify({ format: "pocket-backup", version: 40, data: { preferences: {} } }));
  await expect(page.locator("#toast")).toHaveText("Backup imported.");
  expect(await saved(page)).toEqual(kept);
  page.once("dialog", (d) => d.accept());
  await page.locator("#reset-data").click();
  await expect(page.locator("#toast")).toHaveText("Pocket was reset.");
  expect(await saved(page)).toBeNull();
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("pocket-stopover")))).toEqual([]);
  await restore(text);
  await expect(page.locator("#toast")).toHaveText("Backup imported.");
  expect(await saved(page)).toEqual(kept);
  // One from 1.58.0 has no flock of the day and asks for nothing more, and still opens.
  await restore(JSON.stringify({ format: "pocket-backup", version: 41, data: { preferences: {}, stopover: { week: kept.week, done: [DONE] } } }));
  await expect.poll(async () => await saved(page)).toEqual({ week: kept.week, done: [DONE], daily: null, on: [] });
});

test("a mark on a symbol is heard, written down and ordered as a part of it", async ({ page }) => {
  const flock = makeFlock(JOINED);
  const small = flock.symbolOf[SMALL];
  const at = flock.days.flat().findIndex((m) => m.z === SMALL);
  const m = flock.days.flat()[at];
  const thing_ = flock.symbolOf[m.g];
  const joined = `${flock.sounds[thing_]}-${flock.sounds[small]}`;
  await start(page, weekAt(at, { id: JOINED }));
  // One symbol, with the mark drawn on it.
  await expect(game(page).locator(".so-label .so-sym")).toHaveCount(flock.phrase(m).length - 1);
  const both = game(page).locator(".so-label .so-sym", { hasText: joined });
  await both.click();
  const parts = book(page).getByRole("group", { name: "The symbol and its mark" });
  await expect(parts.getByRole("button")).toHaveText([`The symbol, ${flock.sounds[thing_]}`, `The mark, -${flock.sounds[small]}`]);
  await parts.getByRole("button").nth(1).click();
  await expect(book(page).getByRole("heading").first()).toHaveText(`-${flock.sounds[small]}`);
  await book(page).getByRole("button", { name: "Small", exact: true }).click();
  await expect(parts.getByRole("button").nth(1)).toHaveAttribute("aria-pressed", "true");
  await book(page).getByRole("button", { name: "Done" }).click();
  await expect(both.locator(".so-sym__guess")).toHaveText("? + small");
  expect((await saved(page)).week.guess).toEqual({ [small]: { words: [SMALL], own: "" } });
  await put(page, m);
  await go(page).click();
  await expect(says(page)).toHaveText("It bobs twice and pays.");

  // In an order it goes on the symbol before it, and nowhere else.
  await page.goto("./#/stopover");
  await page.evaluate(([k, w]) => localStorage.setItem(k, JSON.stringify({ week: w, done: [] })), [KEY, evening(32, { id: JOINED })]);
  await page.goto("./#/stopover/week");
  const key = (s) => game(page).locator(`[data-key="say-${s}"]`);
  const order = game(page).getByRole("group", { name: "Your order" });
  await expect(key(small)).toBeDisabled();
  for (const s of flock.phrase({ g: 6, n: 2, z: SMALL })) await key(s).click();
  await expect(order.getByRole("button")).toHaveCount(3);
  await order.getByRole("button", { name: new RegExp(`${flock.sounds[flock.symbolOf[6]]}-${flock.sounds[small]}`) }).click();
  await expect(order.getByRole("button")).toHaveCount(2); // the mark goes with it
  await page.evaluate(([k, w]) => localStorage.setItem(k, JSON.stringify({ week: w, done: [] })), [KEY, evening(32, { id: JOINED, order: flock.phrase({ g: 6, n: 2, z: SMALL }) })]);
  await page.reload();
  await go(page).click();
  await expect(says(page)).toHaveText("Two small caps came.");
});

test("a mark for “not”, and two words for two, are in the dictionary at the end", async ({ page }) => {
  for (const [id, rows] of [[JOINED_NOT, [[NOT, "not", "The same"]]], [KINDS, [[ONE + 1, /^two, for (food|round things)$/, "The same"], [OTHER_TWO, "two, for anything else", "The same"]]]]) {
    const flock = makeFlock(id);
    const pack = flock.letter.map((m) => [m.g, m.n || 1, m.z || BIG]);
    const guess = Object.fromEntries(rows.map(([w]) => [flock.symbolOf[w], { words: [w === OTHER_TWO ? ONE + 1 : w], own: "" }]));
    await page.goto("./#/stopover");
    await page.evaluate(([k, w]) => { localStorage.setItem(k, JSON.stringify({ week: w, done: [] })); }, [KEY, weekAt(40, { id, pack, guess })]);
    await page.goto("./#/stopover/week");
    await go(page).click();
    await expect(game(page).locator(".so-verdict")).toContainText("6 of 6");
    for (const [w, means, thought] of rows) {
      const s = flock.symbolOf[w];
      await expect(game(page).locator(".so-words tbody tr").filter({ has: page.locator("span span", { hasText: new RegExp(`^${flock.joins(s) ? "-" : ""}${flock.sounds[s]}$`) }) }).locator("td").nth(1)).toHaveText(means);
      await expect(game(page).locator(".so-words tbody tr").filter({ has: page.locator("span span", { hasText: new RegExp(`^${flock.joins(s) ? "-" : ""}${flock.sounds[s]}$`) }) }).locator("td").nth(2)).toHaveText(thought);
    }
  }
});

test("the atlas keeps each flock's dictionary, habits, letter and code, and says which ways of speaking are left", async ({ page }) => {
  const flock = makeFlock(KINDS);
  await seed(page, weekAt(5), [{ ...DONE, seed: 7 }, { ...DONE, seed: KINDS, day: "2026-12-30" }]);
  await page.goto("./#/stopover/atlas");
  await expect(page.locator(".so-seen li")).toHaveText([`The ${flock.name}5 of 6 lines, 31 of 40 birds pleased. Flock of the day, 30 December 2026`, `The ${kindOf(7).name}5 of 6 lines, 31 of 40 birds pleased`]);
  await expect(page.locator(".so-ways .is-met")).toHaveCount(2);
  await expect(page.locator(".so-ways li", { hasText: "Not met yet" })).toHaveCount(3);
  await page.getByRole("link", { name: `The ${flock.name}` }).click();
  await expect(page).toHaveURL(new RegExp(`#/stopover/${toCode(KINDS)}$`));
  await expect(page.locator(".so-code__text")).toHaveText(toCode(KINDS));
  await expect(page.locator(".so-words tbody tr")).toHaveCount(16);
  await expect(page.locator(".so-line")).toHaveText(flock.letter.map((m) => new RegExp(`${cap(thing(m))}\\.$`)));
  // Meeting them again asks first, because somebody is on the roof.
  await page.getByRole("button", { name: "Meet them again" }).click();
  await page.getByRole("button", { name: "Keep them" }).click();
  expect((await saved(page)).week.seed).toBe(SEED);
  await page.getByRole("button", { name: "Meet them again" }).click();
  await page.getByRole("button", { name: "Send them on" }).click();
  await expect(game(page).locator(".so-label")).toHaveText(`The ${flock.name} have landed`);
  expect((await saved(page)).week.seed).toBe(KINDS);
  // An address for a flock that hasn't been met goes to the atlas, and tells nothing.
  await page.goto(`./#/stopover/${toCode(JOINED)}`);
  await expect(page).toHaveURL(/#\/stopover\/atlas$/);
  await page.goto("./#/stopover/nonsense");
  await expect(page).toHaveURL(/#\/stopover$/);
});

test("a flock met again doesn't change how it went the first time", async ({ page }) => {
  const pack = makeFlock(SEED).letter.map((m) => [m.g, m.n || 1, m.z || BIG]);
  const before = { ...DONE, seed: SEED, letter: 2 };
  await start(page, weekAt(40, { pack }), [before]);
  await go(page).click();
  await expect(game(page).locator(".so-verdict")).toContainText("6 of 6");
  await expect(game(page).locator(".so-panel")).toContainText("your atlas keeps how it went the first time");
  expect((await saved(page)).done).toEqual([before]);
});

test("a code brings its flock, a wrong one is caught, and a flock on the roof is asked about", async ({ page }) => {
  await seed(page, null);
  await page.goto("./#/stopover/atlas");
  const code = page.getByRole("textbox", { name: "Code" });
  const said = page.locator('[data-view="stopover"] [role="status"]');
  const wrong = toCode(JOINED).replace(/.$/, (c) => (c === "7" ? "8" : "7"));
  await code.fill(wrong);
  await page.getByRole("button", { name: "Meet them" }).click();
  await expect(said).toHaveText("That isn’t a flock’s code. Check each letter and number.");
  await code.fill(` ${toCode(JOINED).toLowerCase().replace("-", " ")}`);
  await code.press("Enter");
  await expect(game(page).locator(".so-label")).toHaveText(`The ${kindOf(JOINED).name} have landed`);
  await go(page).click();
  await page.goto("./#/stopover/atlas");
  await code.fill(toCode(KINDS));
  await page.getByRole("button", { name: "Meet them" }).click();
  await expect(said).toContainText("are still on your roof. Tap again");
  expect((await saved(page)).week.seed).toBe(JOINED);
  await page.getByRole("button", { name: "Meet them" }).click();
  await expect(game(page).locator(".so-label")).toHaveText(`The ${kindOf(KINDS).name} have landed`);
});

test("today's flock is the same for everybody, has its own stall, and waits if it isn't finished", async ({ page }) => {
  const day = (d) => Date.UTC(2027, 0, d) / 864e5;
  const flock = makeFlock(dailyFlock(day(2)));
  const card = page.locator(".so-daily");
  await page.clock.setFixedTime(new Date(2027, 0, 2, 23, 30));
  // Not until a flock has been seen through.
  await page.goto("./#/stopover");
  await expect(card).toContainText("once you’ve seen your first flock through");
  await expect(card.getByRole("link")).toHaveCount(0);
  await page.goto("./#/stopover/today");
  await expect(page).toHaveURL(/#\/stopover$/);
  const put_ = (save) => page.evaluate(([k, s]) => localStorage.setItem(k, JSON.stringify(s)), [KEY, save]);
  await put_({ week: weekAt(5), done: [DONE] });
  await page.reload();
  await card.getByRole("link", { name: "Meet today’s flock" }).click();
  await expect(game(page).locator(".so-label")).toHaveText(`The ${flock.name} have landed`);
  await go(page).click();
  let now = await saved(page);
  expect(now.daily).toMatchObject({ day: "2027-01-02", week: { seed: flock.seed, open: true } });
  expect(now.week).toEqual(weekAt(5));

  // The next day it's still there, and today's is asked about.
  await page.clock.setFixedTime(new Date(2027, 0, 3, 0, 5));
  await page.goto("./#/stopover");
  await expect(card).toContainText(`The ${flock.name}, from 2 January 2027. Day 1 of 5, bird 1 of 8.`);
  await card.getByRole("button", { name: "Meet today’s instead" }).click();
  await card.getByRole("button", { name: "Keep them" }).click();

  // Seen through, it's in the atlas with its day, and the roof hasn't changed.
  const pack = flock.letter.map((m) => [m.g, m.n || 1, m.z || BIG]);
  await put_({ week: weekAt(5), done: [DONE], daily: { day: "2027-01-02", week: weekAt(40, { id: flock.seed, pack }) } });
  await page.goto("./#/stopover/today");
  await go(page).click();
  await expect(game(page).locator(".so-verdict")).toContainText("6 of 6");
  await expect(go(page)).toHaveText("Back to Stopover");
  await go(page).click();
  now = await saved(page);
  expect(now.done.at(-1)).toMatchObject({ seed: flock.seed, letter: 6, day: "2027-01-02" });
  expect(now.week).toEqual(weekAt(5));
  await card.getByRole("link", { name: "Meet today’s flock" }).click();
  expect((await saved(page)).daily).toMatchObject({ day: "2027-01-03", week: { seed: dailyFlock(day(3)) } });
  // Finished today: nothing more until tomorrow.
  const next = makeFlock(dailyFlock(day(3)));
  await page.goto("./#/stopover");
  await put_({ week: null, done: [DONE, { ...DONE, seed: next.seed, day: "2027-01-03" }], daily: { day: "2027-01-03", week: weekAt(40, { id: next.seed, pack: next.letter.map((m) => [m.g, m.n || 1, m.z || BIG]), sealed: true }) } });
  await page.reload();
  await expect(card).toContainText("there’ll be another flock tomorrow");
  await expect(card.getByRole("link")).toHaveText("See them in your atlas");
});

test("the stall's picture is painted with its own paints, not the first page's", async ({ page }) => {
  // The first page is still there, hidden. By the same names its day was the evening's sky.
  await seed(page, weekAt(16, { orders: [[]], open: false }));
  for (const look of ["light", "print", "wash"]) {
    await page.goto("./#/stopover");
    await page.evaluate((l) => localStorage.setItem("pocket-stopover-look-v1", l), look);
    await page.reload();
    await expect(page.locator(".so-roof .so-scene defs").first()).toBeAttached();
    await page.goto("./#/stopover/week");
    await expect(page.locator(".so-stage.is-night .so-scene defs").first()).toBeAttached();
    const [mine, shared, lost] = await page.evaluate(() => {
      const names = (all) => all.map((e) => e.id);
      const scene = document.querySelector(".so-stage .so-scene");
      const ours = names([...scene.querySelectorAll("[id]")]);
      const others = names([...document.querySelectorAll("svg [id]")].filter((e) => !scene.contains(e)));
      const used = [...scene.innerHTML.matchAll(/url\(#([^)]+)\)/g)].map(([, n]) => n);
      return [ours.length, ours.filter((n) => others.includes(n)), used.filter((n) => !document.getElementById(n))];
    });
    expect(mine).toBeGreaterThan(0);
    expect([shared, lost], look).toEqual([[], []]);
  }
});

// ---------- Advanced flocks ----------
const how = (m) => [...(m.not || m.lies ? [(m.g + 1) % 8, 1, BIG] : [m.g, m.n || 1, m.z || BIG]), m.polite ? 1 : 0, m.own || YOURS];
// One that's got to bird `n`, with everything sold.
function deepAt(n, more = {}) {
  const all = makeFlock(ALL).days.flat().map((m, i) => { const o = how(m); return [[(m.lies || m.not) && i < 16 ? (m.g + 1) % 4 : o[0], ...o.slice(1, 3), i < 16 ? 0 : o[3], i < 16 ? 0 : o[4]]]; });
  return { ...freshWeek(ALL), birds: all.slice(0, n), orders: Array(Math.min(4, Math.floor(n / 8))).fill([]), open: true, ...more };
}

test("advanced flocks are asked for, one by one or mixed, and land only then", async ({ page }) => {
  await seed(page, null);
  await page.goto("./#/stopover");
  const card = page.locator(".so-advanced");
  const box = (name) => card.getByRole("checkbox", { name: new RegExp(`^${name}`) });
  await expect(card.getByRole("checkbox")).toHaveCount(6);
  await expect(card.getByRole("checkbox", { checked: true })).toHaveCount(0);
  await expect(card.getByRole("link")).toHaveCount(0);
  await box("Manners").check();
  await expect(box("Manners")).toBeFocused();
  await box("A liar").check();
  await expect(page.locator(".so-roof")).toContainText("The next flock will be an advanced one, with manners and a liar.");
  await page.reload();
  await expect(card.getByRole("checkbox", { checked: true })).toHaveCount(2);
  await card.getByRole("link", { name: "Meet one now" }).click();
  await expect(go(page)).toHaveText("Open the stall");
  const first_ = (await saved(page)).week.seed;
  expect(traitsOf(first_)).toEqual(["manners", "liar"]);
  expect(isDeepFair(makeFlock(first_))).toBe(true);
  // With one on the roof it asks first, and with none chosen the next is as they always were.
  await page.goto("./#/stopover");
  await card.getByRole("button", { name: "Meet one now" }).click();
  await card.getByRole("button", { name: "Keep them" }).click();
  expect((await saved(page)).week.seed).toBe(first_);
  await box("Manners").uncheck();
  await box("A liar").uncheck();
  await page.locator(".so-roof").getByRole("button", { name: "Another flock instead" }).click();
  await page.locator(".so-roof").getByRole("button", { name: "Send them on" }).click();
  const { week, on } = await saved(page);
  expect([on, week.seed < SEEDS]).toEqual([[], true]);
});

test("a whole stay with all six things going on, by tapping", async ({ page }) => {
  test.setTimeout(120_000);
  const flock = makeFlock(ALL);
  await start(page, freshWeek(ALL));
  const tap = async ([g, n, z, polite, own], day) => {
    await choice(page, "What", GOOD[g]).click();
    if (day > 0) await choice(page, "How many", NUMBER[n]).click();
    if (day > 2) await choice(page, "Which size", z === SMALL ? "Small" : "Big").click();
    if (day > 1) {
      await choice(page, "How to offer it", polite ? "Politely" : "Plainly").click();
      await choice(page, "Where from", own === MINE ? "Their box" : "Your shelf").click();
    } else await expect(game(page).getByRole("group", { name: "How to offer it" })).toHaveCount(0);
    await go(page).click();
  };
  for (const [day, birds] of flock.days.entries()) {
    if (day === 1) await expect(game(page)).toContainText(`${flock.regulars[0].name}, ${flock.regulars[1].name} and ${flock.regulars[2].name}. One of them never wants what it asks for`);
    await go(page).click();
    for (const m of birds) {
      const who = speaker(flock, m);
      if (who) await expect(game(page).locator(".so-label .so-label__small")).toHaveText(who);
      const o = how(m);
      if (m.lies || m.not) o[0] = (m.g + 1) % (day < 2 ? 4 : 8);
      await tap(o, day);
      await expect(says(page)).toHaveText("It bobs twice and pays.");
      await go(page).click();
    }
    if (day < 4) { await game(page).locator('[data-key="echo-0"]').click(); await go(page).click(); }
  }
  for (const m of flock.letter) await tap(how(m), 4);
  await go(page).click();
  await expect(game(page).locator(".so-verdict")).toContainText("6 of 6");
  await expect(game(page).locator(".so-verdict")).toContainText("40 of 40 birds went away pleased, 40 of them");
  await expect(game(page)).toContainText(`${flock.regulars[flock.habits.liar].name} never wanted what it asked for.`);
  await expect(game(page)).toContainText("“Handschuh”");
  await expect(game(page).locator(".so-words")).toContainText(meaningOf(SHORE, flock.habits));
  await page.goto("./#/stopover/atlas");
  await expect(page.locator(".so-seen li").first()).toContainText("Advanced: manners, two dialects");
  // Its code brings it back.
  await page.locator(".so-code").fill(toCode(ALL));
  await page.getByRole("button", { name: "Meet them" }).click();
  await expect(go(page)).toHaveText("Open the stall");
  expect((await saved(page)).week).toEqual(freshWeek(ALL));
});

test("a bird minds how it's spoken to and where a thing is from, and says so with its body", async ({ page }) => {
  const flock = makeFlock(ALL);
  const n = flock.days.flat().findIndex((m) => m.polite && m.own === MINE);
  const m = flock.days.flat()[n];
  await start(page, deepAt(n));
  await put(page, m);
  await go(page).click();
  await expect(says(page)).toHaveText("It ruffles its feathers. Too plain, from the wrong place. One more try.");
  await expect(pose(page)).toHaveAttribute("data-pose", "curt whose");
  await choice(page, "How to offer it", "Politely").click();
  await choice(page, "Where from", "Their box").click();
  await go(page).click();
  await expect(pose(page)).toHaveAttribute("data-pose", "ok");
  await expect(game(page).locator(".so-tries li").last()).toContainText("from their box, politely: pleased.");
  // The one that lies turns its back on just what it asked for.
  const liar = flock.days.flat().findIndex((x) => x.lies);
  await page.goto("./#/stopover");
  await page.evaluate(([k, w]) => localStorage.setItem(k, JSON.stringify({ week: w, done: [] })), [KEY, deepAt(liar)]);
  await page.goto("./#/stopover/week");
  await put(page, flock.days.flat()[liar]);
  await go(page).click();
  await expect(pose(page)).toHaveAttribute("data-pose", "back");
});

test("the notebook has a place for what only advanced flocks do", async ({ page }) => {
  const flock = makeFlock(ALL);
  await start(page, deepAt(17));
  await game(page).getByRole("button", { name: "Notebook" }).click();
  await expect(book(page).locator(".so-log > li").filter({ hasText: flock.regulars[1].name }).first()).toContainText(`${flock.regulars[1].name}, from the shore`);
  await book(page).locator(".so-keys .so-sym").first().click();
  for (const name of ["Polite", "My", "Your", "Goes with it"]) await expect(book(page).locator(".so-means").getByRole("button", { name, exact: true })).toBeVisible();
  await book(page).locator(".so-means").getByRole("button", { name: "Goes with it" }).click();
  await book(page).getByRole("button", { name: "The whole notebook" }).click();
  await book(page).getByRole("button", { name: "How they put words together" }).click();
  await book(page).getByRole("group", { name: "Who never means it" }).getByRole("button", { name: flock.regulars[2].name }).click();
  await book(page).getByRole("group", { name: "What shore birds turn round" }).getByRole("button", { name: "Where numbers go" }).click();
  const { rules, guess } = (await saved(page)).week;
  expect(rules).toEqual({ liar: 2, shore: "num" });
  expect(Object.values(guess)).toEqual([{ words: [21], own: "" }]);
});

// Every part of a stay, with the longest phrases and guesses there are.
const LONG_JOINED = first((h) => h.join === "size" && h.count === "adding");
const LONG = Object.fromEntries(Array.from({ length: 16 }, (_, s) => [s, { words: [3, 4], own: "perhapsitmeanssomething" }]));
const DEEP_LONG = Object.fromEntries(Array.from({ length: makeFlock(ALL).wordOf.length }, (_, s) => [s, { words: [3, 21], own: "perhapsitmeanssomething" }]));
const longest = (flock, from, to) => { const at = flock.days.flat().map((m, i) => [flock.phrase(m).length, i]).filter(([, i]) => i >= from && i < to); return at.reduce((a, b) => (b[0] > a[0] ? b : a))[1]; };
const MOMENTS = {
  landing: () => ({ ...freshWeek(SEED) }),
  "first bird": () => weekAt(0),
  "longest joined phrase": () => weekAt(longest(makeFlock(LONG_JOINED), 24, 40), { id: LONG_JOINED, guess: LONG }),
  "joined evening": () => evening(32, { id: LONG_JOINED, guess: LONG, order: makeFlock(LONG_JOINED).phrase({ g: 1, n: 4, z: SMALL }) }),
  "advanced bird": () => deepAt(longest(makeFlock(ALL), 24, 40), { guess: DEEP_LONG }),
  "advanced evening": () => ({ ...deepAt(32, { guess: DEEP_LONG, order: makeFlock(ALL).phrase(makeFlock(ALL).days.flat()[longest(makeFlock(ALL), 24, 40)]) }), orders: [[], [], []], open: false }),
  "advanced morning": () => deepAt(16, { open: false, orders: [[], makeFlock(ALL).phrase({ g: 1, n: 4, z: 0 })] }),
  "advanced letter": () => deepAt(40, { guess: DEEP_LONG }),
  "advanced over": () => deepAt(40, { guess: DEEP_LONG, pack: makeFlock(ALL).letter.map(how), sealed: true }),
  pointing: () => evening(32, { id: LONG_JOINED, guess: LONG }),
  "longest phrase": () => weekAt(longest(makeFlock(SEED), 24, 40), { guess: LONG }),
  evening: () => evening(32, { guess: LONG, order: [0, 1, 2, 3, 4, 5] }),
  morning: () => weekAt(32, { open: false, orders: [[], [], [], makeFlock(SEED).phrase({ g: 1, n: 0, z: 0, not: true })], guess: LONG }),
  letter: () => weekAt(40, { guess: LONG }),
  over: () => weekAt(40, { guess: LONG, pack: Array(6).fill([5, 4, SMALL]), sealed: true }),
};
for (const [name, size] of Object.entries({ "as it is": null, "at 320 by 568": { width: 320, height: 568 }, "on its side": { width: 740, height: 360 } })) for (const [id, called] of Object.entries(LOOKS)) {
  test(`every part of it fits ${name}, in ${called}, with nothing too small to tap or hidden`, async ({ page }) => {
    await page.addInitScript(([key, look]) => localStorage.setItem(key, look), [LOOK, id]);
    if (size) await page.setViewportSize(size);
    await page.emulateMedia({ reducedMotion: "reduce" }); // birds that have landed
    await seed(page, null);
    await page.goto("./#/stopover");
    for (const [moment, week] of Object.entries(MOMENTS)) {
      await page.goto("./#/stopover");
      await page.evaluate(([k, w]) => localStorage.setItem(k, JSON.stringify({ week: w, done: [] })), [KEY, week()]);
      await page.goto("./#/stopover/week");
      if (moment === "pointing") {
        await game(page).locator('[data-key="point"]').click();
        await game(page).locator('[data-key="n-3"]').click();
      }
      await expect(go(page)).toBeInViewport({ ratio: 1 });
      const look = await page.evaluate(() => {
        const root = document.querySelector("#stopover");
        const box = (el) => el.getBoundingClientRect();
        const small = [...root.querySelectorAll("button, a, input, textarea")].filter((el) => el.checkVisibility()).filter((el) => box(el).height < 43.5 || box(el).width < 43.5).map((el) => `${el.className} ${el.textContent}`);
        const spilt = [...root.querySelectorAll(".so-choice")].filter((el) => el.checkVisibility() && el.scrollWidth > el.clientWidth + 1).map((el) => el.textContent);
        const words = [...root.querySelectorAll(".so-label .so-sym b")].filter((el) => el.checkVisibility()).map((el) => { const r = document.createRange(); r.selectNodeContents(el); return { text: el.textContent, at: r.getBoundingClientRect() }; });
        const touching = words.slice(1).filter(({ at }, i) => Math.abs(at.top - words[i].at.top) < 10 && at.left - words[i].at.right < 3).map(({ text }) => text);
        const label = root.querySelector(".so-label");
        const bird = root.querySelector(".so-bird .so-head");
        const stage = root.querySelector(".so-stage");
        const scene = root.querySelector(".so-stage .so-scene");
        const shown = (el) => el.checkVisibility();
        return {
          over: shown(stage) && shown(label) ? box(label).bottom - box(stage).bottom : 0,
          picture: shown(scene) && innerHeight > innerWidth ? box(scene).height : 99,
          small, spilt, touching,
          wide: Math.max(document.documentElement.scrollWidth - innerWidth, root.scrollWidth - root.clientWidth, root.querySelector(".so-panel").scrollWidth - root.querySelector(".so-panel").clientWidth),
          tall: root.scrollHeight - root.clientHeight,
          covered: label.checkVisibility() && bird?.checkVisibility() ? box(label).bottom - box(bird).top : 0,
          cut: label.checkVisibility() ? Math.max(0, box(label).right - innerWidth, -box(label).left) : 0,
        };
      });
      expect(look.small, moment).toEqual([]);
      expect(look.spilt, `${moment}: wider than its button`).toEqual([]);
      expect(look.touching, `${moment}: one word runs into the next`).toEqual([]);
      expect(look.wide, `${moment}: wider than the screen`).toBeLessThanOrEqual(0);
      expect(look.tall, `${moment}: taller than the screen`).toBeLessThanOrEqual(0);
      expect(look.covered, `${moment}: the label is over the bird`).toBeLessThanOrEqual(0);
      expect(look.cut, `${moment}: the label is cut off`).toBeLessThanOrEqual(0);
      expect(look.over, `${moment}: the label is cut off below`).toBeLessThanOrEqual(0);
      expect(look.picture, `${moment}: the picture is too small to tell anything from`).toBeGreaterThan(48);
    }
    // Its pages in the app, with every kind of thing on them.
    const code = toCode(KINDS);
    await page.evaluate(([k, w, seeds]) => localStorage.setItem(k, JSON.stringify({ week: w, done: seeds.map((s) => ({ seed: s, letter: 5, sold: 31, first: 20, words: 12, heard: 15, day: "2026-12-30" })), daily: { day: "2026-12-30", week: w } })), [KEY, weekAt(9), [KINDS, JOINED, ALL]]);
    for (const [at, name] of [["", "Stopover"], ["/atlas", "Atlas"], [`/${code}`, `The ${kindOf(KINDS).name}`], [`/${toCode(ALL)}`, `The ${kindOf(ALL).name}`]]) {
      await page.goto(`./#/stopover${at}`);
      await expect(page.locator('[data-view="stopover"] .view__title')).toHaveText(name);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), name).toBeLessThanOrEqual(0);
      expect(await page.evaluate(() => [...document.querySelectorAll('[data-view="stopover"] :is(.card a, button, input)')].map((el) => el.closest(".switch-row") ?? el).filter((el) => el.getBoundingClientRect().height < 43.5).map((el) => el.textContent)), name).toEqual([]);
    }
  });
}

for (const theme of ["light", "dark"]) {
  test(`its words can be read in every look and paint, in ${theme}`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem("pocket-preferences-v1", JSON.stringify({ theme: t })), theme);
    await start(page, weekAt(0));
    const poor = await page.evaluate(() => {
      const root = document.querySelector("#stopover");
      const ctx = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
      const probe = root.appendChild(document.createElement("i"));
      const light = (name) => {
        probe.className = "";
        probe.style.color = `var(${name})`;
        ctx.fillStyle = getComputedStyle(probe).color;
        ctx.fillRect(0, 0, 1, 1);
        const [r, g, b] = [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const out = [];
      for (const look of ["light", "print", "wash", "flat"]) for (let paint = 0; paint < 6; paint++) {
        root.dataset.look = look;
        root.dataset.paint = paint;
        for (const [text, on] of [["--so-ink", "--so-bg"], ["--so-ink", "--so-paper"], ["--so-soft", "--so-bg"], ["--so-soft", "--so-paper"], ["--so-field-ink", "--so-field"], ["--so-press-text", "--so-press"]]) {
          const [a, b] = [light(text), light(on)].sort((x, y) => y - x);
          if ((a + 0.05) / (b + 0.05) < 4.5) out.push(`${look} ${paint} ${text} on ${on}: ${((a + 0.05) / (b + 0.05)).toFixed(2)}`);
        }
      }
      probe.remove();
      return out;
    });
    expect(poor).toEqual([]);
  });
}

test("with less motion asked for, a bird still shows its answer, and holds still", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const m = makeFlock(SEED).days[0][0];
  await start(page, weekAt(0));
  await put(page, { g: (m.g + 1) % 4 });
  await go(page).click();
  await expect(says(page)).toHaveText("It tilts its head. Wrong thing. One more try.");
  expect(await game(page).evaluate((root) => root.getAnimations({ subtree: true }).length)).toBe(0);
  expect(await game(page).locator(".so-head").evaluate((el) => getComputedStyle(el).transform)).not.toBe("none");
});

test("it lands a flock and plays offline, even if it was never opened before", async ({ page, context }) => {
  await page.goto("./");
  await expect(page.locator("#main [data-offline-status]").first()).toHaveText("Ready", { timeout: 15_000 });
  await context.setOffline(true);
  await page.goto("./#/stopover");
  await page.getByRole("link", { name: "Open a stall" }).click();
  await go(page).click();
  await go(page).click();
  await expect(says(page)).toHaveText(/^It (bobs|tilts)/);
});
