import { test, expect } from "@playwright/test";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const offlineReady = (page) =>
  expect(page.locator("#main [data-offline-status]").first()).toHaveText("Ready", { timeout: 15_000 });

const problems = new WeakMap();

test.beforeEach(async ({ page }) => {
  const found = [];
  problems.set(page, found);
  page.on("pageerror", (error) => found.push(error.message));
  page.on("console", (message) => {
    if (/Content Security Policy/i.test(message.text())) found.push(message.text());
  });
});

test.afterEach(async ({ page }) => {
  expect(problems.get(page), "page errors or CSP violations").toEqual([]);
});

test("serves the production security headers", async ({ request }) => {
  const response = await request.get("./");
  expect(response.headers()["content-security-policy"]).toContain("default-src 'self'");
  expect((await request.get("./sw.js")).headers()["cache-control"]).toBe("no-cache");
  expect((await request.get("./_headers")).status()).toBe(404);
});

test("home renders, fits the phone screen and navigates with the tab bar", async ({ page }) => {
  await page.goto("./");
  await expect(page.locator("#home-title")).toHaveText(/^Good (morning|afternoon|evening|night)$/);
  await expect(page.locator('[data-tab="home"]')).toHaveAttribute("aria-current", "page");

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);

  await page.getByRole("link", { name: "Settings" }).click();
  await expect(page).toHaveURL(/#\/settings$/);
  await expect(page.getByRole("heading", { name: "Settings", level: 2 })).toBeVisible();
  await expect(page.locator("#home-title")).toBeHidden();
  await expect(page.locator('[data-tab="settings"]')).toHaveAttribute("aria-current", "page");

  await page.goto("./#/nowhere");
  await expect(page.locator("#home-title")).toBeVisible();
});

test("tab bar targets are at least 44px tall", async ({ page }) => {
  await page.goto("./");
  for (const tab of await page.locator(".tab-bar__item").all()) {
    const box = await tab.boundingBox();
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
});

test("install card matches the platform", async ({ page }, testInfo) => {
  await page.goto("./");
  if (testInfo.project.name === "iphone") {
    await expect(page.locator("#install-card")).toBeVisible();
    await expect(page.getByText("Add to Home Screen")).toBeVisible();
  } else {
    await expect(page.locator("#install-card")).toBeHidden();
  }
});

test("app name and theme persist across reloads", async ({ page }) => {
  await page.goto("./#/settings");
  await page.getByLabel("App name").fill("  My Pocket  ");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.locator(".top-bar__title")).toHaveText("My Pocket");

  await page.getByRole("radio", { name: "Dark" }).check();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  // The inline head script must apply the theme before app.js runs.
  await page.route("**/app.js", (route) => route.abort());
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.unroute("**/app.js");

  await page.reload();
  await expect(page.locator(".top-bar__title")).toHaveText("My Pocket");
  await expect(page).toHaveTitle("My Pocket");
  await expect(page.getByLabel("Dark")).toBeChecked();
});

test("a colour theme recolours the app at once, survives a reload, and paints first", async ({ page }) => {
  await page.goto("./#/settings");
  const html = page.locator("html");
  await expect(html).toHaveAttribute("data-palette", "lavender");
  await expect(page.getByRole("radio", { name: "Lavender" })).toBeChecked();
  const swatches = page.locator("#palette-list .swatch");
  await expect(swatches).toHaveCount(6);
  for (const box of await swatches.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height))) {
    expect(box).toBeGreaterThanOrEqual(44);
  }
  const accent = () => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--accent").trim());
  const bar = () => page.locator('meta[name="theme-color"]').first().getAttribute("content");
  await page.getByRole("radio", { name: "Light" }).check();
  expect(await accent()).toBe("#6d55c7");

  await page.getByRole("radio", { name: "Ocean" }).check();
  await expect(html).toHaveAttribute("data-palette", "ocean");
  expect(await accent()).toBe("#1d6a97");
  expect(await bar()).toBe("#edf3f6");
  await page.getByRole("radio", { name: "Dark" }).check();
  expect(await accent()).toBe("#6cc4f0");
  expect(await bar()).toBe("#0f1a21");
  // Each swatch shows its own palette in the current mode.
  const roseDot = await page.locator('.swatch[data-palette="rose"] .swatch__dot').first().evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(roseDot).toBe("rgb(255, 143, 191)");

  // The inline head script applies it before app.js runs.
  await page.route("**/app.js", (route) => route.abort());
  await page.reload();
  await expect(html).toHaveAttribute("data-palette", "ocean");
  await expect(html).toHaveAttribute("data-theme", "dark");
  await page.unroute("**/app.js");

  // An unknown palette falls back to the default.
  await page.evaluate(() => localStorage.setItem("pocket-preferences-v1", JSON.stringify({ theme: "light", palette: "plaid" })));
  await page.reload();
  await expect(html).toHaveAttribute("data-palette", "lavender");
  await expect(page.getByRole("radio", { name: "Lavender" })).toBeChecked();
});

test("works offline after the first visit", async ({ page, context }) => {
  await page.goto("./");
  await offlineReady(page);
  await expect(page.locator("#main [data-version]").first()).toHaveText(/^\d+\.\d+\.\d+$/);

  await context.setOffline(true);
  await page.reload();
  await expect(page.locator("#home-title")).toBeVisible();
  await expect(page.locator("#offline-banner")).toBeVisible();
  await expect(page.locator(".top-bar__title")).toHaveText("Pocket");
  await expect(page.locator("html")).toHaveAttribute("data-theme", /light|dark/);
  await context.setOffline(false);
});

// Serve a private copy of app/ so a test can publish a "new release" on disk.
async function withTempServer(run) {
  const root = await mkdtemp(join(tmpdir(), "pocket-release-"));
  await cp(fileURLToPath(new URL("../../app/", import.meta.url)), root, { recursive: true });
  const server = spawn(process.execPath, [fileURLToPath(new URL("../../scripts/serve.mjs", import.meta.url))], {
    env: { ...process.env, PORT: "0", POCKET_ROOT: root },
    stdio: ["ignore", "pipe", "inherit"],
  });
  try {
    const base = await new Promise((resolve) =>
      server.stdout.once("data", (chunk) => resolve(String(chunk).match(/http:\/\/\S+/)[0]))
    );
    await run({ base, swPath: join(root, "sw.js") });
  } finally {
    server.kill();
    await rm(root, { recursive: true, force: true });
  }
}

test("reloading after the offline copy installs still loads the app", async ({ page }) => {
  await page.goto("./");
  await offlineReady(page);
  await page.reload();
  await expect(page.locator("#home-title")).toBeVisible();
  await page.goto("./#/settings");
  await page.reload();
  await expect(page.getByRole("heading", { name: "Settings", level: 2 })).toBeVisible();
});

test("updates wait for the person to accept them", async ({ page }) => {
  await withTempServer(async ({ base, swPath }) => {
    await page.goto(base);
    await offlineReady(page);
    const before = await page.locator("#main [data-version]").first().textContent();

    const sw = await readFile(swPath, "utf8");
    await writeFile(swPath, sw.replace(/const VERSION = "[^"]+"/, 'const VERSION = "9.9.9"'));

    await page.goto(`${base}#/settings`);
    await page.getByRole("button", { name: "Check for update" }).click();
    await expect(page.locator("#update-banner")).toBeVisible({ timeout: 15_000 });
    // The new worker waits: the running version is unchanged until accepted.
    await page.goto(`${base}#/home`);
    await page.reload();
    await expect(page.locator("#update-banner")).toBeVisible({ timeout: 15_000 });
    await expect(page.locator("#main [data-version]").first()).toHaveText(before);

    await Promise.all([page.waitForEvent("load"), page.getByRole("button", { name: "Update" }).click()]);
    await expect(page.locator("#main [data-version]").first()).toHaveText("9.9.9", { timeout: 15_000 });
    await expect(page.locator("#update-banner")).toBeHidden();
  });
});

test("phones stuck on broken 0.1.0 recover on their own", async ({ page }) => {
  const broken = await readFile(new URL("./fixtures/sw-0.1.0.js", import.meta.url), "utf8");
  await withTempServer(async ({ base, swPath }) => {
    const fixed = await readFile(swPath, "utf8");
    await writeFile(swPath, broken);
    await page.goto(base);
    await offlineReady(page);
    await expect(page.reload()).rejects.toThrow(); // the 0.1.0 bug: later loads fail

    await writeFile(swPath, fixed);
    // A failed load still triggers the browser's update check; the fix then takes over.
    await expect(async () => {
      await page.goto(base).catch(() => {});
      await expect(page.locator("#home-title")).toBeVisible({ timeout: 1000 });
    }).toPass({ timeout: 20_000 });
    await expect(page.locator("#main [data-version]").first()).not.toHaveText("0.1.0", { timeout: 15_000 });
    await expect(page.locator("#update-banner")).toBeHidden();
  });
});

test("backup exports and imports settings", async ({ page }) => {
  await page.goto("./#/settings");
  await page.getByLabel("App name").fill("Backed Up");
  await page.getByRole("button", { name: "Save" }).click();
  await page.getByRole("radio", { name: "Dark" }).check();
  await page.getByRole("radio", { name: "Forest" }).check();

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Export backup" }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^pocket-backup-\d{4}-\d{2}-\d{2}\.json$/);
  const path = await download.path();
  const backup = JSON.parse(await readFile(path, "utf8"));
  expect(backup).toMatchObject({
    format: "pocket-backup",
    version: 27,
    data: {
      preferences: { appName: "Backed Up", theme: "dark", palette: "forest" },
      game: { levels: {}, sound: true, vibrate: true },
      lattice: { levels: {} },
      loom: { at: "hub", beat: 0, spent: 0, woven: {}, trials: {}, gateBeat: null, doctrine: null, paces: 0, untied: {}, drifters: {}, worn: {}, deep: 0, line: [], cut: false, laid: {}, treadles: {}, memo: {}, searched: {}, crossing: null, seenAtEnd: null, run: null, crossBest: null, frayBank: null, drawn: {} },
      fold: { run: null, journal: [], runs: 0, wins: 0, history: [] },
      palimpsest: null,
    },
  });

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Reset app" }).click();
  await expect(page.locator(".top-bar__title")).toHaveText("Pocket");

  await page.locator("#import-file").setInputFiles(path);
  await expect(page.locator("#toast")).toHaveText("Backup imported.");
  await expect(page.locator(".top-bar__title")).toHaveText("Backed Up");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("html")).toHaveAttribute("data-palette", "forest");
});

test("version 1 backups still import and keep game progress", async ({ page }) => {
  await page.goto("./#/settings");
  await page.evaluate(() =>
    localStorage.setItem("pocket-game-v1", JSON.stringify({ levels: { "1-1": { done: true, gem: true, best: 1 } } }))
  );
  await page.locator("#import-file").setInputFiles({
    name: "old.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ format: "pocket-backup", version: 1, data: { preferences: { appName: "Old", theme: "light" } } })),
  });
  await expect(page.locator("#toast")).toHaveText("Backup imported.");
  await expect(page.locator(".top-bar__title")).toHaveText("Old");
  const game = await page.evaluate(() => JSON.parse(localStorage.getItem("pocket-game-v1")));
  expect(game.levels["1-1"]).toEqual({ done: true, gem: true, best: 1 });
});

test("backups carry Lattice progress, and version 2 backups leave it alone", async ({ page }) => {
  await page.goto("./#/settings");
  const lattice = { levels: { "1-1": { done: true, relic: true, best: 4 } } };
  await page.locator("#import-file").setInputFiles({
    name: "v3.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ format: "pocket-backup", version: 3, data: { preferences: {}, lattice } })),
  });
  await expect(page.locator("#toast")).toHaveText("Backup imported.");
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("pocket-lattice-v1")))).toEqual(lattice);

  await page.locator("#import-file").setInputFiles({
    name: "v2.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ format: "pocket-backup", version: 2, data: { preferences: {}, game: { levels: {} } } })),
  });
  await expect(page.locator("#toast")).toHaveText("Backup imported.");
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("pocket-lattice-v1")))).toEqual(lattice);

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Reset app" }).click();
  await expect(page.locator("#toast")).toHaveText("Pocket was reset.");
  expect(await page.evaluate(() => localStorage.getItem("pocket-lattice-v1"))).toBeNull();
});

test("rejects files that are not Pocket backups", async ({ page }) => {
  await page.goto("./#/settings");
  await page.locator("#import-file").setInputFiles({
    name: "other.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ appName: "<img src=x onerror=alert(1)>" })),
  });
  await expect(page.locator("#toast")).toHaveText("That file isn't a Pocket backup.");
  await expect(page.locator(".top-bar__title")).toHaveText("Pocket");

  await page.locator("#import-file").setInputFiles({ name: "bad.json", mimeType: "application/json", buffer: Buffer.from("{nope") });
  await expect(page.locator("#toast")).toHaveText("That file isn't valid JSON.");
});
