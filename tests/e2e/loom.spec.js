import { test, expect } from "@playwright/test";

const problems = new WeakMap();
test.beforeEach(async ({ page }) => {
  const found = [];
  problems.set(page, found);
  page.on("pageerror", (error) => found.push(error.message));
  page.on("console", (m) => {
    if (m.type() === "error" || /Content Security Policy/i.test(m.text())) found.push(m.text());
  });
});
test.afterEach(async ({ page }) => {
  expect(problems.get(page), "page errors, console errors or CSP violations").toEqual([]);
});

// Tutorial chapters 1..last won (one star each), and optionally a Loom save.
const setUp = (page, last, loom = null) =>
  page.addInitScript(([last, loom]) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    const levels = {};
    for (let c = 1; c <= last; c++) for (let n = 1; n <= 4; n++) levels[`${c}-${n}`] = { done: true, relic: false, best: 99 };
    localStorage.setItem("pocket-lattice-v1", JSON.stringify({ levels }));
    if (loom) localStorage.setItem("pocket-loom-v1", JSON.stringify(loom));
  }, [last, loom]);

const loomNode = (page, id) => page.locator(`#loom-board [data-id="${id}"] .lm__ring`);
const boardNode = (page, id) => page.locator(`#lattice-board [data-id="${id}"] .ln__ring`);

// Play a replay on the stage board: a node id steps there (tap, then Go or
// Fight); ".a" attunes, ".u" upgrades, ".r" rests, ".w" takes a second wind.
async function play(page, script) {
  for (const token of script.split(" ")) {
    if (token.startsWith(".")) {
      const name = { a: /^Attune/, u: /^Upgrade/, r: /^Rest/, w: /^Second wind/, t: /^Linchpin/ }[token[1]];
      await page.locator("#lattice-sheet").getByRole("button", { name }).click();
    } else {
      await boardNode(page, token).tap({ force: true });
      await page.locator("#lattice-sheet").getByRole("button", { name: /^(Go|Fight|Unlock)/ }).click();
    }
  }
}

test("the Loom stays shut until chapter 7, and its address leads back", async ({ page }) => {
  await setUp(page, 6);
  await page.goto("./#/lattice");
  await expect(page.locator(".loom-entry")).toContainText("Win chapter 7 · Waxing to open it.");
  await expect(page.locator("#loom-open")).toHaveCount(0);
  await page.goto("./#/loom");
  await expect(page).toHaveURL(/#\/lattice$/);
  await expect(page.locator("#loom")).toBeHidden();
});

test("open the Loom, win a trial by one exit, and weave the thread it opens", async ({ page }) => {
  await setUp(page, 7);
  await page.goto("./#/lattice");
  await page.locator("#loom-open").click();
  await expect(page.locator("#loom")).toBeVisible();
  await expect(page.locator("#loom-sub")).toHaveText("Beat 0 · tide out, turns in 4");
  // 28 tutorial stars give 2 Thread.
  await expect(page.locator("#loom-stats")).toContainText("2✦");

  // A lane that needs later chapters says so.
  await loomNode(page, "c1").tap({ force: true });
  await expect(page.locator("#loom-sheet").getByRole("button", { name: /^Win chapter 9/ })).toBeDisabled();

  await loomNode(page, "t1").tap({ force: true });
  await expect(page.locator("#loom-sheet")).toContainText("Low water");
  await expect(page.locator("#loom-sheet")).toContainText("Ways out:");
  await page.locator("#loom-sheet").getByRole("button", { name: "Enter trial" }).click();
  await expect(page).toHaveURL(/#\/loom\/t1$/);
  await expect(page.locator("#lattice-name")).toHaveText("Low water");
  await expect(page.locator("#lattice-steps")).toHaveText("Steps 0 · par 8");

  // Leave by the Weir (the "on" exit), which leads to the Tides lore stone.
  await play(page, "e s a A .a .u a j R .r m p N");
  await expect(page.locator("#lattice-win")).toBeVisible();
  await expect(page.locator("#lattice-win-list")).toContainText("New thread: to the tides lore");
  await page.getByRole("button", { name: "Back to the Loom" }).click();
  await expect(page.locator("#loom")).toBeVisible();
  await expect(page.locator("#loom-sub")).toContainText("Beat 1");
  await expect(page.locator('#loom-board [data-id="t1"]')).toHaveClass(/is-woven/);
  await expect(page.locator('#loom-board [data-id="t1"]')).toHaveClass(/is-here/);

  await loomNode(page, "tL").tap({ force: true });
  await page.locator("#loom-sheet").getByRole("button", { name: "Weave · 1✦" }).click();
  await expect(page.locator("#loom-sub")).toContainText("Beat 2");
  await expect(page.locator('#loom-board [data-id="tL"]')).toHaveClass(/is-here/);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("pocket-loom-v1")));
  expect(saved.woven).toEqual({ tL: true });
  expect(saved.trials.t1.exits).toEqual({ on: true });

  // Recall is free and takes no Beat.
  await page.locator("#loom-recall").click();
  await expect(page.locator('#loom-board [data-id="hub"]')).toHaveClass(/is-here/);
  await expect(page.locator("#loom-sub")).toContainText("Beat 2");
});

test("bring a charm into a trial: its par, and Second wind's button", async ({ page }) => {
  await setUp(page, 13, { at: "hub", beat: 0, spent: 0, woven: { bH: true }, trials: {} });
  await page.goto("./#/loom");
  await loomNode(page, "t1").tap({ force: true });
  await page.locator("#loom-sheet").getByRole("radio", { name: /^Second wind · par 7/ }).click();
  await expect(page.locator("#loom-sheet").getByRole("radio", { name: /^Second wind/ })).toHaveAttribute("aria-checked", "true");
  await page.locator("#loom-sheet").getByRole("button", { name: "Enter trial" }).click();
  await expect(page).toHaveURL(/#\/loom\/t1\/wind$/);
  await expect(page.locator("#lattice-name")).toHaveText("Low water · Second wind");
  await expect(page.locator("#lattice-steps")).toHaveText("Steps 0 · par 7");
  await play(page, "e");
  await play(page, ".w");
  await expect(page.locator("#lattice-stats")).toContainText("Second wind · used");
  // Back leaves for the Loom, not the stage list.
  await page.locator("#lattice-back").click();
  await expect(page.locator("#loom")).toBeVisible();
});

test("a charm you don't own can't be brought in by address", async ({ page }) => {
  await setUp(page, 13);
  await page.goto("./#/loom/t1/wind");
  await expect(page).toHaveURL(/#\/loom$/);
  await expect(page.locator("#loom")).toBeVisible();
});

test("hold at a waystone to let a Beat pass", async ({ page }) => {
  await setUp(page, 13, { at: "tC", beat: 0, spent: 0, woven: { tL: true, tC: true }, trials: { t1: { done: true, exits: { on: true } } } });
  await page.goto("./#/loom");
  await expect(page.locator("#loom-sheet")).toContainText("you are here");
  await page.locator("#loom-sheet").getByRole("button", { name: /^Hold/ }).click();
  await expect(page.locator("#loom-sub")).toContainText("Beat 1");
});

test("backups carry the Loom; version 3 backups leave it alone", async ({ page }) => {
  await page.goto("./#/settings");
  const loom = { at: "t1", beat: 3, spent: 1, woven: { tL: true }, trials: { t1: { done: true, relic: true, par: false, pure: false, best: 12, exits: { on: true } } } };
  await page.locator("#import-file").setInputFiles({
    name: "v4.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ format: "pocket-backup", version: 4, data: { preferences: {}, loom } })),
  });
  await expect(page.locator("#toast")).toHaveText("Backup imported.");
  // A version 4 Loom gains era II's and era III's fields, empty.
  const migrated = { ...loom, gateBeat: null, doctrine: null, paces: 0, untied: {}, drifters: {}, worn: {}, deep: 0, line: [], cut: false, laid: {}, treadles: {}, memo: {}, searched: {}, crossing: null, seenAtEnd: null, run: null, crossBest: null, frayBank: null, drawn: {} };
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("pocket-loom-v1")))).toEqual(migrated);

  await page.locator("#import-file").setInputFiles({
    name: "v3.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ format: "pocket-backup", version: 3, data: { preferences: {}, lattice: { levels: {} } } })),
  });
  await expect(page.locator("#toast")).toHaveText("Backup imported.");
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("pocket-loom-v1")))).toEqual(migrated);

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Reset app" }).click();
  await expect(page.locator("#toast")).toHaveText("Pocket was reset.");
  expect(await page.evaluate(() => localStorage.getItem("pocket-loom-v1"))).toBeNull();
});

test("walk back onto a cleared trial without playing it again", async ({ page }) => {
  // Tidepool won by its "on" exit, standing on the tides lore beyond it.
  const loom = { at: "tL", beat: 2, spent: 0, woven: { tL: true }, trials: { t1: { done: true, relic: false, par: false, pure: false, best: 12, exits: { on: true } } } };
  await setUp(page, 7, loom);
  await page.goto("./#/loom");
  await loomNode(page, "t1").tap({ force: true });
  await expect(page.locator("#loom-sheet").getByRole("button", { name: /^Play again/ })).toBeVisible();
  await page.locator("#loom-sheet").getByRole("button", { name: "Walk here" }).click();
  await expect(page.locator('#loom-board [data-id="t1"]')).toHaveClass(/is-here/);
  await expect(page).toHaveURL(/#\/loom$/);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("pocket-loom-v1")).at)).toBe("t1");
});

test("the Loom is drawn as a loom, and what you weave becomes cloth", async ({ page }) => {
  await setUp(page, 7, { at: "hub", beat: 0, spent: 0, woven: {}, trials: { t1: { done: true, best: 9, exits: { on: true } } } });
  await page.goto("./#/loom");
  await expect(page.locator("#loom")).toBeVisible();
  const board = page.locator("#loom-board");
  // The floor loom's frame, era I's hoop loom and its weft rings.
  await expect(board.locator(".lw-frame")).toHaveCount(1);
  await expect(board.locator(".lw-hoop")).toHaveCount(1);
  await expect(board.locator(".lw-weft .lm-ring")).toHaveCount(4);
  // The Needle is a needle, and a trial is a little frame loom.
  await expect(board.locator(".needle .needle__core")).toHaveCount(1);
  await expect(board.locator('[data-id="t1"] rect.lm__ring')).toHaveCount(1);
  await expect(board.locator('[data-id="t1"] .lm__warp line')).toHaveCount(5);
  // Cloth lies under the woven trial, but not yet under the thread beyond it.
  const patches = board.locator(".lw-patch.is-on");
  const before = await patches.count();
  const bands = await board.locator(".lw-band.is-on").count();
  await page.locator('#loom-board [data-id="tL"] .lm__ring').tap({ force: true });
  await page.locator("#loom-sheet").getByRole("button", { name: "Weave · 1✦" }).click();
  await expect(page.locator('#loom-board [data-id="tL"]')).toHaveClass(/is-here/);
  await expect(patches).toHaveCount(before + 1);
  await expect(board.locator(".lw-band.is-on")).toHaveCount(bands + 1);
  // Threads are yarn: woven ones taut cords with a twist, the rest slack.
  const pair = await board.locator(".lt.is-lit").first().getAttribute("data-pair");
  expect(await board.locator(`.lt[data-pair="${pair}"]`).getAttribute("d")).not.toContain("Q");
  await expect(board.locator(".yarn-plies.is-on")).not.toHaveCount(0);
  const slack = board.locator(".lt--plain:not(.is-lit)").first();
  expect(await slack.getAttribute("d")).toContain("Q");
});

test("every board wears a scene: its chapter's, or its place on the Loom's", async ({ page }) => {
  await setUp(page, 13);
  for (const [hash, scene] of [["#/lattice/1-1", "dawn"], ["#/lattice/3-1", "gilt"], ["#/lattice/9-1", "gears"], ["#/lattice/12-1", "thorns"], ["#/loom/t1", "currents"]]) {
    await page.goto(`./${hash}`);
    await expect(page.locator("#lattice")).toHaveAttribute("data-scene", scene);
    await expect(page.locator("#lattice-board > .ls-scene")).toHaveCount(1);
  }
});
