import { test, expect } from "@playwright/test";
import * as F from "../../app/fold/sim.js";
import { FOLD_SOLUTION } from "../unit/fold-solution.js";
import { generate, seedCode, dailySeed } from "../../app/fold/gen.js";
import { SHAPES, runShape, GUIDE } from "../../app/fold/guide.js";
import { recordDiscovery } from "../../app/fold/save.js";

const problems = new WeakMap();
test.beforeEach(async ({ page }) => {
  const found = [];
  problems.set(page, found);
  page.on("pageerror", (error) => found.push(error.message));
  page.on("console", (m) => {
    if (m.type() === "error" || /Content Security Policy/i.test(m.text())) found.push(m.text());
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
});
test.afterEach(async ({ page }) => {
  expect(problems.get(page), "page errors, console errors or CSP violations").toEqual([]);
});

const site = (page, id) => page.locator(`#fold-board [data-site="${id}"]`);
const tap = (page, id) => site(page, id).locator(".fb-site__hit").click({ force: true });
const sheet = (page) => page.locator("#fold-sheet");

async function link(page, from, to) {
  await tap(page, from);
  await sheet(page).getByRole("button", { name: "Link from here" }).click();
  await tap(page, to);
}

// A run at the start of turn `n`, played by the reference solution.
function runAt(n) {
  let st = F.newRun();
  for (let i = 0; i < n - 1; i++) {
    for (const [verb, ...a] of FOLD_SOLUTION[i]) {
      if (verb === "build") st = F.build(st, a[0], a[1]);
      else if (verb === "link") st = F.addLink(st, a[0], a[1]);
      else if (verb === "unlink") st = F.removeLink(st, F.linkIndex(st, a[0], a[1]));
      else if (verb === "first") st = F.sendFirst(st, F.linkIndex(st, a[0], a[1]));
      else if (verb === "filter") st = F.setFilter(st, F.linkIndex(st, a[0], a[1]), a[2]);
      else if (verb === "fold") st = F.fold(st, a[0]).state;
      else if (verb === "install") st = F.install(st, a[0], a[1]);
    }
    st = F.runTurn(st).state;
  }
  return st;
}

const seed_ = (page, data) => page.addInitScript((d) => {
  if (sessionStorage.getItem("seeded")) return;
  sessionStorage.setItem("seeded", "1");
  localStorage.setItem("pocket-fold-v1", JSON.stringify(d));
}, data);

test("Fold is in the game switcher; build, link, preview and run the first turn", async ({ page }) => {
  await page.goto("./#/play");
  await page.getByRole("navigation", { name: "Games" }).getByRole("link", { name: "Fold" }).click();
  await expect(page).toHaveURL(/#\/fold$/);
  await expect(page.locator('[data-tab="play"]')).toHaveAttribute("aria-current", "page");
  await expect(page.locator("#fold-journal")).toContainText("Nothing yet");
  await page.getByRole("button", { name: "Tutorial" }).click();
  await expect(page).toHaveURL(/#\/fold\/play$/);
  await expect(page.locator("#fold-sub")).toHaveText("Tutorial · turn 1 of 8");
  await expect(page.locator("#fold-name")).toHaveText("First Cell");
  await expect(site(page, "s33")).toHaveClass(/is-coming/);

  // Build a Binder: the turn's one change.
  await tap(page, "s11");
  await sheet(page).getByRole("button", { name: "Binder ◆1" }).click();
  await expect(site(page, "s11")).toHaveClass(/is-binder/);
  await expect(page.locator("#fold-stats")).toContainText("◆ 1");
  await tap(page, "s12");
  await expect(sheet(page).getByRole("button", { name: "Tuner ◆1" })).toBeDisabled();
  await expect(sheet(page).getByRole("button", { name: "Relay" })).toBeEnabled();

  // Wire it; links are free.
  await link(page, "s01", "s11");
  await link(page, "s02", "s11");
  await link(page, "s11", "s31");
  await expect(page.locator("#fold-board [data-link]")).toHaveCount(3);
  await expect(site(page, "s31")).toHaveClass(/is-served/);

  // The preview: at the start the Spark holds its Charge; by beat 2 the Cell is delivered.
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(site(page, "s01").locator(".fg--charge.fb-token")).toHaveCount(1);
  await page.getByRole("button", { name: "Beat 1", exact: true }).click();
  await expect(site(page, "s11").locator(".fg--cell.fb-token")).toHaveCount(1);
  await expect(site(page, "s31")).not.toHaveClass(/is-served/);
  await page.getByRole("button", { name: "Beat 2", exact: true }).click();
  await expect(site(page, "s31")).toHaveClass(/is-served/);

  // Run it, and the result is kept.
  await page.locator("#fold-beats").getByRole("button", { name: "Run turn" }).click();
  await expect(page.locator("#fold-result")).toBeVisible();
  await expect(page.locator("#fold-result-title")).toHaveText("Turn 1 done");
  await expect(page.locator("#fold-result-list li.is-ok")).toHaveText(["A Cell to the Clinic (+◆1)"]);
  await page.getByRole("button", { name: "Next turn" }).click();
  await expect(page.locator("#fold-name")).toHaveText("A Signal");
  await page.reload();
  await expect(page.locator("#fold-name")).toHaveText("A Signal");
  await expect(site(page, "s11")).toHaveClass(/is-binder/);
  await expect(site(page, "s33")).not.toHaveClass(/is-coming/);
});

test("links can be filtered, reordered, reversed and removed, and undo puts things back", async ({ page }) => {
  await seed_(page, { run: runAt(2), journal: [], runs: 1, wins: 0 });
  await page.goto("./#/fold/play");
  await tap(page, "s12");
  await sheet(page).getByRole("button", { name: "Tuner ◆1" }).click();
  await link(page, "s11", "s12");
  await link(page, "s12", "s33");
  // The Binder sends to the Clinic first, so the Tuner's Cell comes too late.
  const goals = sheet(page).locator(".fgoal");
  await tap(page, "s12"); // deselect: back to the turn sheet
  await expect(goals).toHaveCount(2);
  await expect(goals.nth(0)).not.toHaveClass(/is-ok/);
  await tap(page, "s11");
  await sheet(page).getByRole("button", { name: "→ Tuner" }).click();
  await expect(sheet(page)).toContainText("this one is second");
  await sheet(page).getByRole("button", { name: "Send first" }).click();
  await expect(goals.nth(0)).toHaveClass(/is-ok/);
  await expect(goals.nth(1)).toHaveClass(/is-ok/);

  // Filter a link: only Signals may go to the Clinic, so nothing does.
  await tap(page, "s31");
  await sheet(page).getByRole("button", { name: "← Binder" }).click();
  await sheet(page).getByRole("button", { name: "Signal" }).click();
  await expect(sheet(page).getByRole("button", { name: "Signal" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#fold-board .fb-link__filter")).toHaveCount(1);
  await expect(sheet(page).getByRole("button", { name: "Reverse" })).toBeDisabled(); // the Clinic only takes
  await sheet(page).getByRole("button", { name: "Remove" }).click();
  await expect(page.locator("#fold-board [data-link]")).toHaveCount(4);

  // Undo, three times: the link, its filter, the order.
  for (let i = 0; i < 3; i++) await page.locator("#fold-undo").click();
  await expect(page.locator("#fold-board [data-link]")).toHaveCount(5);
  await expect(page.locator("#fold-board .fb-link__filter")).toHaveCount(0);
});

test("fold the Binder and Tuner that worked into a Signal Loom; it goes in the Journal for good", async ({ page }) => {
  await seed_(page, { run: runAt(3), journal: [], runs: 1, wins: 0 });
  await page.goto("./#/fold/play");
  await expect(page.locator("#fold-name")).toHaveText("Two Signals");
  await sheet(page).getByRole("button", { name: "Fold…" }).click();
  await tap(page, "s11");
  await expect(sheet(page)).toContainText("Tap the parts it worked with");
  await tap(page, "s22");
  await expect(sheet(page)).toContainText("Invention: Charge + Matter → Signal");
  await expect(site(page, "s11").locator(".fb-badge")).toHaveText("1");
  await sheet(page).getByRole("button", { name: "Fold ◆2" }).click();
  await expect(page.locator("#fold-hint")).toContainText("Invented: Signal Loom");
  await expect(site(page, "s11")).toHaveClass(/is-fold/);
  await expect(site(page, "s22")).toHaveClass(/is-empty/);
  await expect(page.locator("#fold-stats")).toContainText("made");

  // The Signal Loom is faster: with the Clinic unlinked, two Signals arrive.
  await tap(page, "s31");
  await sheet(page).getByRole("button", { name: "← Signal Loom" }).click();
  await sheet(page).getByRole("button", { name: "Remove" }).click();
  await tap(page, "s11");
  await tap(page, "s11");
  await expect(sheet(page).locator(".fgoal").first()).toHaveClass(/is-ok/);

  await page.locator("#fold-back").click();
  await expect(page).toHaveURL(/#\/fold$/);
  await expect(page.locator(".fjournal__item")).toHaveCount(1);
  await expect(page.locator(".fjournal__item summary").first()).toContainText("Signal Loom");
  await page.locator(".fjournal__item summary").first().click();
  // The ancestry tree: the Signal Loom above the Binder and the Tuner.
  await expect(page.locator(".ftree")).toHaveAttribute("aria-label", "Signal Loom, folded from Binder, Tuner");
  await expect(page.locator(".ftree__label")).toHaveText(["Binder", "Tuner", "Signal Loom"]);
});

test("a fold that isn't a real reaction says why, and Cancel leaves the network alone", async ({ page }) => {
  await seed_(page, { run: runAt(5), journal: [], runs: 1, wins: 0 });
  await page.goto("./#/fold/play");
  await sheet(page).getByRole("button", { name: "Fold…" }).click();
  await tap(page, "s11");
  await tap(page, "s12");
  await expect(sheet(page)).toContainText("linked to each other");
  await expect(sheet(page).getByRole("button", { name: /^Fold/ })).toBeDisabled();
  await sheet(page).getByRole("button", { name: "Cancel" }).click();
  await expect(page.locator("#fold-board .fb-badge")).toHaveCount(0);
  await expect(page.locator("#fold-stats")).toContainText("ready");
});

test("missing a must-meet goal costs Stability, and at none the network fails", async ({ page }) => {
  await seed_(page, { run: { ...F.newRun(), stability: 1 }, journal: [], runs: 1, wins: 0 });
  await page.goto("./#/fold/play");
  await page.locator("#fold-beats").getByRole("button", { name: "Run turn" }).click();
  await expect(page.locator("#fold-result-title")).toHaveText("The network failed");
  await expect(page.locator("#fold-result-list li")).toHaveText(["A Cell to the Clinic (−1 Stability)", "Goals met: 0 of 1. Insight left: ◆2."]);
  await expect(page.locator("#fold-beats").getByRole("button", { name: "Run turn" })).toBeDisabled();
  await page.locator("#fold-result-home").click();
  await expect(page.locator(".fhistory__item")).toHaveCount(1);
  await expect(page.locator(".fhistory__item")).toContainText("Tutorial · Failed");
  await expect(page.locator(".fhistory__item")).toContainText("Turn 1 of 8 · 0/1 goals");
  await page.getByRole("button", { name: "Tutorial" }).click();
  await expect(page.locator("#fold-name")).toHaveText("First Cell");
  await expect(page.locator("#fold-stats")).toContainText("♥♥♥");
});

test("a seeded run: 12 to 20 turns, a forecast of two, and a seed that plays the same run again", async ({ page }) => {
  await page.goto("./#/fold");
  await page.getByRole("button", { name: "New run" }).click();
  await expect(page.locator("#fold-sub")).toHaveText(/^Run [2-9A-HJ-NP-Z]{6} · turn 1 of (1[2-9]|20)$/);
  const code = (await page.locator("#fold-sub").textContent()).slice(4, 10);
  await expect(page.locator("#fold-name")).toHaveText("First Cell");
  await expect(sheet(page).locator(".fsheet__forecast")).toHaveCount(2);
  await expect(sheet(page).locator(".fsheet__forecast").first()).toHaveText(/^Next: /);
  await expect(sheet(page).locator(".fsheet__forecast").nth(1)).toHaveText(/^Then: /);
  const layout = await page.locator("#fold-board .is-source, #fold-board .is-terminal").evaluateAll((els) => els.map((e) => e.dataset.site));

  // Abandon it from the home view; the history offers it again.
  await page.locator("#fold-back").click();
  await expect(page.locator("#fold-run-card")).toContainText(`Run ${code}`);
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Abandon" }).click();
  await expect(page.locator(".fhistory__item")).toHaveCount(0); // nothing was played: no record

  // Play the same seed by typing it: the same fixtures in the same places.
  await page.getByLabel("Seed").fill(code.toLowerCase());
  await page.getByRole("button", { name: "Play seed" }).click();
  await expect(page.locator("#fold-sub")).toHaveText(new RegExp(`^Run ${code} · turn 1`));
  expect(await page.locator("#fold-board .is-source, #fold-board .is-terminal").evaluateAll((els) => els.map((e) => e.dataset.site))).toEqual(layout);
});

test("events show on their turn, Expand grows the network, and a played run is kept in the history", async ({ page }) => {
  // A seed whose turn 3 has an event, played by its ghost to turn 3.
  let seed = 1;
  let made;
  for (;; seed++) {
    made = generate(seed);
    if (made.plan.turns[2].event) break;
  }
  let st = F.newRun(made.plan);
  for (let i = 0; i < 2; i++) st = F.runTurn(made.witness[i].reduce(F.applyAction, st)).state;
  st = { ...st, insight: 9 };
  await seed_(page, { run: st, journal: [], runs: 1, wins: 0, history: [] });
  await page.goto("./#/fold/play");
  const kind = made.plan.turns[2].event.kind;
  await expect(sheet(page).locator(".fevent")).toHaveText(kind[0].toUpperCase() + kind.slice(1));
  await expect(page.locator("#fold-stats")).toContainText("/6");
  await sheet(page).getByRole("button", { name: "Expand ◆3" }).click();
  await expect(page.locator("#fold-stats")).toContainText("/7");
  await expect(page.locator("#fold-stats")).toContainText("◆ 6");
  await page.locator("#fold-back").click();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Abandon" }).click();
  await expect(page.locator(".fhistory__item")).toContainText(`${seedCode(seed)} · Abandoned`);
  await expect(page.locator(".fhistory__item")).toContainText(`Turn 2 of ${made.plan.turns.length}`);
  await expect(page.locator(".fhistory__item").getByRole("button", { name: "Play again" })).toBeVisible();
});

// A seeded run, put straight to turn `turn` with some parts built: each
// action allowed as if it were its own turn's change.
function depthRun(seed, turn, actions, extra = {}) {
  const { plan } = generate(seed);
  let st = { ...F.newRun(plan), turn, insight: 30, slots: 8 };
  for (const a of actions) {
    st = F.applyAction(st, a);
    st.acted = false;
    st.upgraded = false;
  }
  return { ...st, ...extra };
}

test("new parts arrive turn by turn; a link upgrade costs Insight, one a turn besides the change, and undo takes it back", async ({ page }) => {
  const { plan } = generate(1);
  const early = Math.min(plan.unlocks.reinforced, plan.unlocks.synchronizer - 1);
  const st = depthRun(1, early, [["build", "s10", "binder"], ["link", "s00", "s10"], ["link", "s01", "s10"], ["link", "s10", "s31"]]);
  await seed_(page, { run: st, journal: [], runs: 1, wins: 0, history: [] });
  await page.goto("./#/fold/play");

  // The Synchronizer isn't here yet: its button says when it comes.
  await tap(page, "s11");
  await expect(sheet(page).getByRole("button", { name: "Synchronizer ◆2" })).toBeDisabled();
  await expect(sheet(page).getByRole("button", { name: "Synchronizer ◆2" })).toHaveAttribute("title", `The Synchronizer comes on turn ${plan.unlocks.synchronizer}.`);

  // Upgrade the Ember's link: Reinforced, drawn as two strands.
  await page.locator('#fold-board .fb-link[data-link="0"] .fb-link__hit').dispatchEvent("click");
  await expect(sheet(page)).toContainText("Carries one token a beat.");
  await sheet(page).getByRole("button", { name: "Reinforced ◆2" }).click();
  await expect(page.locator('#fold-board .fb-link[data-link="0"]')).toHaveClass(/is-reinforced/);
  await expect(page.locator('#fold-board .fb-link[data-link="0"] .fb-link__line--strand')).toHaveCount(2);
  await expect(page.locator("#fold-stats")).toContainText(`◆ ${st.insight - 2}`);
  await expect(sheet(page)).toContainText("Reinforced: Carries two tokens a beat.");

  // One upgrade a turn; the turn's change is still to make.
  await page.locator('#fold-board .fb-link[data-link="1"] .fb-link__hit').dispatchEvent("click");
  await expect(sheet(page).getByRole("button", { name: "Two-way ◆1" })).toBeDisabled();
  await expect(sheet(page)).toContainText("You've upgraded a link this turn.");
  await expect(page.locator("#fold-stats")).toContainText("ready");

  await page.locator("#fold-undo").click();
  await expect(page.locator('#fold-board .fb-link[data-link="0"]')).not.toHaveClass(/is-reinforced/);
  await expect(page.locator("#fold-stats")).toContainText(`◆ ${st.insight}`);
});

test("a Synchronizer joins a Cell and a Signal that arrive in the same beat into a Core, and only an Insulated link carries it", async ({ page }) => {
  const { plan } = generate(1);
  const turn = Math.max(...Object.values(plan.unlocks));
  const engine = plan.features.find((f) => f.accepts?.includes("core"));
  const parts = [
    ["build", "s11", "tuner"], ["link", "s02", "s11"], ["build", "s12", "synchronizer"], ["link", "s02", "s12"], ["link", "s11", "s12"],
    ["link", "s12", engine.site],
  ];
  // Spring gives Cells: one goes straight to the Synchronizer, one through the Tuner.
  expect(plan.features.find((f) => f.site === "s02").res).toBe("cell");
  const st = depthRun(1, turn, parts);
  expect(st.turn >= engine.from).toBe(true);
  await seed_(page, { run: st, journal: [], runs: 1, wins: 0, history: [] });
  await page.goto("./#/fold/play");
  await expect(site(page, "s12")).toHaveClass(/is-synchronizer/);

  // The Signal arrives a beat late: the Cell is lost at beat 1.
  await page.getByRole("button", { name: "Beat 1", exact: true }).click();
  await expect(site(page, "s12").locator(".fb-lost")).toHaveCount(1);

  // An Instant link from the Tuner makes them arrive together; a Core is made, but a plain link won't carry it.
  const tunerLink = st.links.findIndex((l) => l.from === "s11" && l.to === "s12");
  await page.locator(`#fold-board .fb-link[data-link="${tunerLink}"] .fb-link__hit`).dispatchEvent("click");
  await sheet(page).getByRole("button", { name: "Instant ◆3" }).click();
  await page.getByRole("button", { name: "Beat 1", exact: true }).click();
  await expect(site(page, "s12").locator(".fb-lost")).toHaveCount(0);
  await expect(site(page, "s12").locator(".fg--core.fb-token")).toHaveCount(1);
  await page.getByRole("button", { name: "Beat 3", exact: true }).click();
  await expect(site(page, "s12").locator(".fg--core.fb-token")).toHaveCount(1);

  // Next turn, Insulate the link to the Engine, and the Core is delivered.
  await page.evaluate(([run]) => {
    localStorage.setItem("pocket-fold-v1", JSON.stringify({ run, journal: [], runs: 1, wins: 0, history: [] }));
  }, [{ ...F.applyAction({ ...st }, ["upgrade", "s11", "s12", "instant"]), upgraded: false }]);
  await page.reload();
  const out = st.links.findIndex((l) => l.from === "s12");
  await page.locator(`#fold-board .fb-link[data-link="${out}"] .fb-link__hit`).dispatchEvent("click");
  await sheet(page).getByRole("button", { name: "Insulated ◆1" }).click();
  await expect(page.locator(`#fold-board .fb-link[data-link="${out}"] .fb-link__sheath`)).toHaveCount(1);
  await page.getByRole("button", { name: "Beat 3", exact: true }).click();
  await expect(site(page, "s12").locator(".fg--core.fb-token")).toHaveCount(0);
  await tap(page, engine.site);
  await expect(sheet(page)).toContainText("Cores cross only Insulated links.");
});

test("a fold goal asks for an invention that holds an invention, and the goal list counts it", async ({ page }) => {
  // A seed and turn whose goals include a fold goal, played by its ghost up to that turn.
  let seed = 1;
  let made;
  let at = -1;
  for (; at < 0; seed++) {
    made = generate(seed);
    at = made.plan.turns.findIndex((t) => t.goals.some((g) => g.fold));
  }
  let st = F.newRun(made.plan);
  for (let i = 0; i < at; i++) st = F.runTurn(made.witness[i].reduce(F.applyAction, st)).state;
  await seed_(page, { run: st, journal: [], runs: 1, wins: 0, history: [] });
  await page.goto("./#/fold/play");
  const row = sheet(page).locator(".fgoal", { hasText: "Fold an invention that holds an invention" });
  await expect(row).toHaveCount(1);
  await expect(row.locator(".fgoal__count")).toHaveText("0/1");

  // The ghost's change this turn is the nested fold: with it made, the goal is met.
  const done = made.witness[at].reduce(F.applyAction, st);
  await page.evaluate(([run]) => {
    localStorage.setItem("pocket-fold-v1", JSON.stringify({ run, journal: [], runs: 1, wins: 0, history: [] }));
  }, [done]);
  await page.reload();
  await expect(row.locator(".fgoal__count")).toHaveText("1/1");
  await expect(row).toHaveClass(/is-ok/);
});

test("the guide opens from the home view, the board and a tutorial turn, shows worked folds, and closes back to where you were", async ({ page }) => {
  await page.goto("./#/fold");
  const guide = page.locator("#fold-guide");
  await page.locator("#fold-guide-card").getByRole("button", { name: "Folding" }).click();
  await expect(guide).toBeVisible();
  await expect(page.locator("#fold-guide-folding-title")).toBeInViewport();
  // The worked examples, folded with the real rules.
  await expect(guide.locator(".fguide__example:not(.fguide__example--shape)")).toHaveCount(5);
  await expect(guide.locator(".fguide__example--shape")).toHaveCount(5);
  await expect(guide.locator(".fguide__example--shape .fb-site.in-triad")).toHaveCount(3);
  await expect(guide.locator(".fguide__example--shape .fb-site.in-bridge")).toHaveCount(1);
  await expect(guide.locator(".fguide__example--shape .fb-site.is-redundant")).toHaveCount(1);
  await expect(guide.locator(".fguide__recipe").first()).toHaveText("Fold 2 parts (◆2) → Signal Loom: Charge + Matter → Signal");
  await expect(guide.locator(".fguide__recipe", { hasText: "Charge Still Works" })).toContainText("Charge + Cell → Charge + Signal");
  await expect(guide.locator(".fguide__example:not(.fguide__example--shape) .fguide__board")).toHaveCount(10);
  await expect(guide.locator(".fguide__example--shape .fguide__board")).toHaveCount(5);
  // What's behind it is out of reach.
  const behind = () => page.evaluate(() => [...document.body.children].filter((n) => n.id !== "fold-guide" && n.id !== "toast" && n.tagName !== "SCRIPT").map((n) => n.inert));
  expect((await behind()).every(Boolean)).toBe(true);
  await guide.getByRole("button", { name: "Close the guide" }).click();
  await expect(guide).toBeHidden();
  expect((await behind()).some(Boolean)).toBe(false);

  // From a tutorial turn, at its topic; Escape closes it, and the board is as it was.
  await page.getByRole("button", { name: "Tutorial" }).click();
  await tap(page, "s11");
  await sheet(page).getByRole("button", { name: "Binder ◆1" }).click();
  await page.locator("#fold-sheet .fsheet__close").click();
  await sheet(page).getByRole("button", { name: "Guide: How a turn works" }).click();
  await expect(page.locator("#fold-guide-turn-title")).toBeInViewport();
  await page.keyboard.press("Escape");
  await expect(guide).toBeHidden();
  await expect(site(page, "s11")).toHaveClass(/is-binder/);

  // From the board's ? button, at the top.
  await page.getByRole("button", { name: "Guide", exact: true }).click();
  await expect(guide).toBeVisible();
  await expect(guide.getByRole("navigation", { name: "Guide sections" }).getByRole("link")).toHaveCount(GUIDE.length);
  await guide.getByRole("navigation", { name: "Guide sections" }).getByRole("link", { name: "Links" }).click();
  await expect(page.locator("#fold-guide-links-title")).toBeInViewport();
  await guide.getByRole("button", { name: "Close the guide" }).click();
  await expect(page.getByRole("button", { name: "Guide", exact: true })).toBeFocused();
});

test("Overtime buys a second change for Insight, dearer each time; a part moves with its links for ◆1, and can still be folded", async ({ page }) => {
  // Turn 3 of the tutorial, with Insight to spare.
  await seed_(page, { run: { ...runAt(3), insight: 20 }, journal: [], runs: 1, wins: 0 });
  await page.goto("./#/fold/play");
  await expect(page.locator("#fold-name")).toHaveText("Two Signals");
  // No Overtime before the turn's change.
  await expect(sheet(page).getByRole("button", { name: /Overtime/ })).toHaveCount(0);

  // Move the Tuner: ◆1, not the change, and its links go with it.
  await tap(page, "s22");
  await sheet(page).getByRole("button", { name: "Move ◆1" }).click();
  await expect(sheet(page)).toContainText("Move the Tuner");
  await expect(site(page, "s21")).toHaveClass(/is-target/);
  await expect(site(page, "s31")).not.toHaveClass(/is-target/);
  await tap(page, "s31");
  await expect(page.locator("#fold-hint")).toContainText("Nothing can stand there.");
  await tap(page, "s21");
  await expect(page.locator("#fold-hint")).toContainText("Moved the Tuner.");
  await expect(site(page, "s21")).toHaveClass(/is-tuner/);
  await expect(site(page, "s22")).toHaveClass(/is-empty/);
  await expect(sheet(page).getByRole("button", { name: "← Binder" })).toBeVisible();
  await expect(sheet(page).getByRole("button", { name: "→ Beacon" })).toBeVisible();
  await expect(page.locator("#fold-stats")).toContainText("◆ 19");
  await expect(page.locator("#fold-stats")).toContainText("ready");

  // It still folds with the Binder it worked with last turn.
  await sheet(page).locator(".fsheet__close").click();
  await sheet(page).getByRole("button", { name: "Fold…" }).click();
  await tap(page, "s11");
  await tap(page, "s21");
  await expect(sheet(page)).toContainText("Invention: Charge + Matter → Signal");
  await sheet(page).getByRole("button", { name: "Fold ◆2" }).click();
  await expect(page.locator("#fold-stats")).toContainText("◆ 17");

  // The change is made: Overtime offers one more, for ◆6.
  await sheet(page).getByRole("button", { name: "Overtime ◆6" }).click();
  await expect(page.locator("#fold-hint")).toContainText("The next costs ◆9.");
  await expect(page.locator("#fold-stats")).toContainText("◆ 11");
  await expect(page.locator("#fold-stats").getByLabel(/second change/)).toContainText("ready");
  await expect(sheet(page).getByRole("button", { name: /Overtime/ })).toHaveCount(0);
  await tap(page, "s12");
  await sheet(page).getByRole("button", { name: "Binder ◆1" }).click();
  await expect(site(page, "s12")).toHaveClass(/is-binder/);
  await expect(sheet(page)).not.toContainText("Overtime ◆");
  await tap(page, "s13");
  await expect(sheet(page)).toContainText("You've made this turn's two changes.");
  await expect(sheet(page).getByRole("button", { name: "Tuner ◆1" })).toBeDisabled();

  // Undo takes the second change back, then Overtime, with its Insight.
  await page.locator("#fold-undo").click();
  await page.locator("#fold-undo").click();
  await expect(page.locator("#fold-stats")).toContainText("◆ 17");
  await expect(sheet(page).getByRole("button", { name: "Overtime ◆6" })).toBeEnabled();
  // With no Insight, a part can't be moved.
  await page.evaluate(() => {
    const d = JSON.parse(localStorage.getItem("pocket-fold-v1"));
    d.run.insight = 0;
    localStorage.setItem("pocket-fold-v1", JSON.stringify(d));
  });
  await page.reload();
  await tap(page, "s11");
  await expect(sheet(page).getByRole("button", { name: "Move ◆1" })).toBeDisabled();
});

// A guide example's network as a run at turn 1, with these goals.
function shapeRun(key, goals) {
  const { st } = runShape(SHAPES[key]);
  const plan = { ...st.plan, turns: st.plan.turns.map((t, i) => (i ? t : { ...t, goals: goals ?? t.goals })) };
  return { ...st, plan, acted: false, upgraded: false };
}

test("shapes come from the links: a Triad is marked on the board, meets its goal, and moves with its parts", async ({ page }) => {
  await seed_(page, { run: shapeRun("triad", [{ topo: "triad", n: 1, by: 3, must: false, reward: 2 }]), journal: [], runs: 1, wins: 0, history: [] });
  await page.goto("./#/fold/play");
  // The turn sheet says what is in the preview, and the goal is met.
  await expect(sheet(page)).toContainText("Shapes in the preview: a Triad.");
  await expect(sheet(page).locator(".fgoal")).toHaveClass(/is-ok/);
  await expect(sheet(page)).toContainText("Make a Triad");
  // Its three parts are marked, and the links between them.
  for (const id of ["s11", "s12", "s21"]) await expect(site(page, id)).toHaveClass(/in-triad/);
  await expect(page.locator("#fold-board .fb-link.is-triad")).toHaveCount(3);
  await tap(page, "s11");
  await expect(sheet(page)).toContainText("In a Triad with the Tuner and the Separator: it can work on what waits inside them.");

  // Moving a part keeps its shape.
  await sheet(page).getByRole("button", { name: "Move ◆1" }).click();
  await tap(page, "s10");
  await expect(site(page, "s10")).toHaveClass(/in-triad/);
  await sheet(page).locator(".fsheet__close").click();
  await expect(sheet(page)).toContainText("Shapes in the preview: a Triad.");
});

test("a Nexus is ringed from the beat it forms", async ({ page }) => {
  await seed_(page, { run: shapeRun("nexus"), journal: [], runs: 1, wins: 0, history: [] });
  await page.goto("./#/fold/play");
  await expect(sheet(page)).toContainText("a Nexus");
  await page.getByRole("button", { name: "Beat 1" }).click();
  await expect(site(page, "s22")).not.toHaveClass(/is-nexus/);
  await page.getByRole("button", { name: "Beat 2" }).click();
  await expect(site(page, "s22")).toHaveClass(/is-nexus/);
  await tap(page, "s22");
  await expect(sheet(page)).toContainText("A Nexus from beat 2");
});

test("a Redundant terminal is shielded: its missed must-goal costs no Stability", async ({ page }) => {
  await seed_(page, { run: shapeRun("redundancy"), journal: [], runs: 1, wins: 0, history: [] });
  await page.goto("./#/fold/play");
  await expect(sheet(page).locator(".fgoal__tag")).toHaveText("shielded");
  await page.getByRole("button", { name: "Beat 3" }).click();
  await expect(site(page, "s31")).toHaveClass(/is-redundant/);
  await tap(page, "s31");
  await expect(sheet(page)).toContainText("Redundant: two deliveries reach it");
  await sheet(page).locator(".fsheet__close").click();
  await page.locator("#fold-beats").getByRole("button", { name: "Run turn" }).click();
  await expect(page.locator("#fold-result")).toContainText("shielded: Redundant, no Stability lost");
  await expect(page.locator("#fold-stats")).toContainText("♥♥♥");
});

test("today's run: one seed from the date, the first finish is the day's result, and a streak", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-22T10:00:00"));
  await seed_(page, { run: null, journal: [], runs: 2, wins: 1, history: [], daily: { "2026-12-20": { result: "won", met: 9, goals: 10, insight: 4, turn: 14 }, "2026-12-21": { result: "won", met: 8, goals: 9, insight: 2, turn: 12 } } });
  await page.goto("./#/fold");
  const card = page.locator("#fold-daily");
  await expect(card).toContainText("Today's run · 22 Dec");
  await expect(card).toContainText(`Seed ${seedCode(dailySeed("2026-12-22"))}`);
  await expect(card).toContainText("Not played yet. Won 2 days in a row: keep it going.");
  await card.getByRole("button", { name: "Play today's run" }).click();
  await expect(page).toHaveURL(/#\/fold\/play$/);
  await expect(page.locator("#fold-sub")).toContainText("Daily 22 Dec");
  // Back home, it's under way.
  await page.locator("#fold-back").click();
  await expect(card).toContainText("Under way: turn 1 of");
  await expect(card.getByRole("link", { name: "Continue" })).toBeVisible();
});

test("the Laws of reality look changes the words everywhere in Fold, and only the words, and switching back restores them", async ({ page }) => {
  await seed_(page, { run: shapeRun("nexus"), journal: [], runs: 1, wins: 0, history: [] });
  await page.goto("./#/fold");
  await expect(page.locator(".view__lead").filter({ hasText: "Charge and Matter" })).toBeVisible();
  await page.locator("#fold-look").getByRole("button", { name: "Laws of reality" }).click();
  await expect(page.locator("#fold-look").getByRole("button", { name: "Laws of reality" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator('[data-view="fold"]')).toContainText("strike Motion against Stone");
  await expect(page.locator('[data-view="fold"]')).not.toContainText("Synchronizer");
  // The board, drawn after the switch, speaks it too, and keeps its rules.
  await page.goto("./#/fold/play");
  await tap(page, "s22");
  await expect(sheet(page).locator(".lsheet__title")).toHaveText("Cradle");
  await expect(sheet(page)).toContainText("Where Flame and Light meet in the same beat, a Seed takes root.");
  await expect(sheet(page)).toContainText("A Nexus from beat 2");
  await page.locator("#fold-guide-open").click();
  await expect(page.locator("#fold-guide")).toContainText("Striker");
  await expect(page.locator("#fold-guide")).not.toContainText("Binder");
  await page.locator("#fold-guide").getByRole("button", { name: "Close the guide" }).click();
  // Back home and back to Engineering: every word returns.
  await page.locator("#fold-back").click();
  await page.locator("#fold-look").getByRole("button", { name: "Engineering" }).click();
  await expect(page.locator(".view__lead").filter({ hasText: "Charge and Matter" })).toBeVisible();
  await expect(page.locator('[data-view="fold"]')).toContainText("the Synchronizer makes Cores from a Cell and a Signal");
  await page.goto("./#/fold/play");
  await tap(page, "s22");
  await expect(sheet(page)).toContainText("Joins a Cell and a Signal into a Core");
});

// A seeded run's first turn with an event of `kind`, played by its ghost up
// to the turn before (`ahead`) or to the turn itself.
function eventRun(kind, ok = () => true, ahead = 0) {
  for (let seed = 1; ; seed++) {
    const made = generate(seed);
    const i = made.plan.turns.findIndex((t) => t.event?.kind === kind);
    if (i < 0 || !ok(made, i)) continue;
    let st = F.newRun(made.plan);
    for (let k = 0; k < i - ahead; k++) st = F.runTurn(made.witness[k].reduce(F.applyAction, st)).state;
    return { st: { ...st, insight: Math.max(st.insight, 6) }, made, i };
  }
}

test("a Fault is forecast a turn ahead on its site", async ({ page }) => {
  const { st: before, made, i } = eventRun("fault", (m, k) => m.witness[k].some((a) => a[0] === "move"), 1);
  const at = made.plan.turns[i].event.site;
  await seed_(page, { run: before, journal: [], runs: 1, wins: 0, history: [] });
  await page.goto("./#/fold/play");
  await expect(site(page, at)).toHaveClass(/is-fault-next/);
  await expect(site(page, at).locator(".fb-weather--next")).toHaveCount(1);
  await tap(page, at);
  await expect(sheet(page)).toContainText("Next turn a Fault strikes this site");
});

test("on a Fault's turn its part and links stop, and moving the part away gets round it", async ({ page }) => {
  const { st, made, i } = eventRun("fault", (m, k) => m.witness[k].some((a) => a[0] === "move"));
  const at = made.plan.turns[i].event.site;
  const to = made.witness[i].find((a) => a[0] === "move")[2];
  await seed_(page, { run: st, journal: [], runs: 1, wins: 0, history: [] });
  await page.goto("./#/fold/play");
  await expect(sheet(page).locator(".fevent")).toHaveText("Fault");
  await expect(site(page, at)).toHaveClass(/is-fault(?!-)/);
  const touching = st.links.filter((l) => l.from === at || l.to === at).length;
  await expect(page.locator("#fold-board .fb-link.is-blocked")).toHaveCount(touching);
  await tap(page, at);
  await expect(sheet(page)).toContainText("Fault: this site fails this turn.");
  await sheet(page).getByRole("button", { name: "Move ◆1" }).click();
  await tap(page, to);
  await expect(page.locator("#fold-board .fb-link.is-blocked")).toHaveCount(0);
  await expect(site(page, to)).not.toHaveClass(/is-fault/);
});

test("a Storm over a fixture stops its plain links, and an Insulated link carries through it", async ({ page }) => {
  const { st, made, i } = eventRun("storm", (m, k) => {
    let s = F.newRun(m.plan);
    for (let j = 0; j < k; j++) s = F.runTurn(m.witness[j].reduce(F.applyAction, s)).state;
    const f = m.plan.features.find((x) => x.id === m.plan.turns[k].event.at);
    return s.links.some((l) => (l.from === f.site || l.to === f.site) && !l.up);
  });
  const f = made.plan.features.find((x) => x.id === made.plan.turns[i].event.at);
  await seed_(page, { run: st, journal: [], runs: 1, wins: 0, history: [] });
  await page.goto("./#/fold/play");
  await expect(sheet(page).locator(".fevent")).toHaveText("Storm");
  await expect(sheet(page)).toContainText(`A storm over the ${f.name}`);
  await expect(site(page, f.site)).toHaveClass(/is-storm/);
  const plain = st.links.map((l, k) => ({ l, k })).filter(({ l }) => (l.from === f.site || l.to === f.site) && l.up !== "insulated");
  await expect(page.locator("#fold-board .fb-link.is-blocked")).toHaveCount(plain.length);
  const { k } = plain[0];
  await page.locator(`#fold-board .fb-link[data-link="${k}"] .fb-link__hit`).dispatchEvent("click");
  await expect(sheet(page)).toContainText("In the Storm: it carries nothing this turn unless it's Insulated.");
  await sheet(page).getByRole("button", { name: "Insulated ◆1" }).click();
  await expect(page.locator(`#fold-board .fb-link[data-link="${k}"]`)).not.toHaveClass(/is-blocked/);
  await expect(page.locator("#fold-board .fb-link.is-blocked")).toHaveCount(plain.length - 1);
});

test("a Boom: the forecast and the turn say what is wanted where, and it pays ◆4", async ({ page }) => {
  const { st, made, i } = eventRun("boom");
  const e = made.plan.turns[i].event;
  await seed_(page, { run: st, journal: [], runs: 1, wins: 0, history: [] });
  await page.goto("./#/fold/play");
  await expect(sheet(page).locator(".fevent")).toHaveText("Boom");
  const f = made.plan.features.find((x) => x.id === e.at);
  await expect(sheet(page)).toContainText(`wanted at the ${f.name}: all of it pays ◆4`);
  await expect(sheet(page).locator(".fgoal").filter({ hasText: "◆4" })).toHaveCount(1);
});

// A seeded run played by its ghost to the first turn where `ok(turn)`.
function turnRun(ok) {
  for (let seed = 1; ; seed++) {
    const made = generate(seed);
    const i = made.plan.turns.findIndex(ok);
    if (i < 0) continue;
    let st = F.newRun(made.plan);
    for (let k = 0; k < i; k++) st = F.runTurn(made.witness[k].reduce(F.applyAction, st)).state;
    return { st, made, i };
  }
}

test("a kept-up goal shows which turn of three it is, and pays only on the last", async ({ page }) => {
  const { st, made, i } = turnRun((t) => t.goals.some((g) => g.keep?.k === 2));
  const g = made.plan.turns[i].goals.find((x) => x.keep?.k === 2);
  // The turn's change made as the ghost made it.
  await seed_(page, { run: made.witness[i].reduce(F.applyAction, st), journal: [], runs: 1, wins: 0, history: [] });
  await page.goto("./#/fold/play");
  const row = sheet(page).locator(".fgoal").filter({ hasText: "three turns running (2 of 3)" });
  await expect(row).toHaveCount(1);
  await expect(row.locator(".fgoal__tag")).toHaveText("keep 2/3");
  await expect(row).toHaveClass(/is-ok/);
  expect(g.reward).toBe(0);
  // Run, it is met and keeps going: it pays nothing yet.
  await page.locator("#fold-beats").getByRole("button", { name: "Run turn" }).click();
  await expect(page.locator("#fold-result")).toContainText("three turns running (2 of 3) (kept up: keep going)");
});

test("a same-beat goal says so", async ({ page }) => {
  const { st } = turnRun((t) => t.goals.some((g) => g.pair));
  await seed_(page, { run: st, journal: [], runs: 1, wins: 0, history: [] });
  await page.goto("./#/fold/play");
  await expect(sheet(page).locator(".fgoal").filter({ hasText: "delivered in the same beat" })).toHaveCount(1);
});

test("the first turn of a two-part Grand Work says so, and the forecast says what comes after", async ({ page }) => {
  const { st, made, i } = turnRun((t, k, all) => t.grand && all[k + 1]?.grand);
  await seed_(page, { run: st, journal: [], runs: 1, wins: 0, history: [] });
  await page.goto("./#/fold/play");
  await expect(sheet(page).locator(".lsheet__title, h2").first()).toContainText(`Grand Work 1/2: ${made.plan.turns[i].name}`);
  await expect(sheet(page)).toContainText("The Grand Work begins, part 1 of 2");
  await expect(sheet(page)).toContainText("the Grand Work (part 2 of 2)");
});

test("Deepen a source from its sheet: one more every turn, as the change, and undo takes it back", async ({ page }) => {
  const { plan } = generate(1);
  const st = { ...F.newRun(plan), insight: 20 };
  const src = plan.features[0];
  await seed_(page, { run: st, journal: [], runs: 1, wins: 0, history: [] });
  await page.goto("./#/fold/play");
  const n = plan.turns[0].supply[src.id];
  await expect(site(page, src.site).locator(".fb-label")).toHaveText(`${src.name} ×${n}`);
  await tap(page, src.site);
  await sheet(page).getByRole("button", { name: `Deepen ◆${F.DEEPEN_COST}` }).click();
  await expect(site(page, src.site).locator(".fb-label")).toHaveText(`${src.name} ×${n + 1} ↑`);
  await expect(sheet(page)).toContainText("Deepened: 1 more every turn.");
  await expect(page.locator("#fold-stats")).toContainText(`◆ ${20 - F.DEEPEN_COST}`);
  await expect(sheet(page).getByRole("button", { name: `Deepen ◆${F.DEEPEN_COST + F.DEEPEN_STEP}` })).toBeDisabled();
  await page.locator("#fold-undo").click();
  await expect(site(page, src.site).locator(".fb-label")).toHaveText(`${src.name} ×${n}`);
});

test("Study ahead from the turn sheet: an unlock arrives now, and the part can be built", async ({ page }) => {
  const { plan } = generate(1);
  const st = { ...F.newRun(plan), insight: 40 };
  const key = Object.keys(plan.unlocks).filter((k) => plan.unlocks[k] > 1).sort((a, b) => plan.unlocks[a] - plan.unlocks[b] || a.localeCompare(b))[0];
  await seed_(page, { run: st, journal: [], runs: 1, wins: 0, history: [] });
  await page.goto("./#/fold/play");
  await expect(sheet(page)).toContainText("Study ahead");
  const cost = F.studyCost(st, key);
  const study = sheet(page).locator(".fsheet__study").getByRole("button").first();
  await expect(study).toHaveText(new RegExp(`◆${cost}$`));
  await study.click();
  await expect(page.locator("#fold-stats")).toContainText(`◆ ${40 - cost}`);
  await expect(page.locator("#fold-stats")).toContainText("ready");
});

test("a Bridge is marked on the board and its sheet says why, and the turn asks for one", async ({ page }) => {
  await seed_(page, { run: shapeRun("bridge", [{ topo: "bridge", n: 1, by: 3, must: false, reward: 2 }]), journal: [], runs: 1, wins: 0, history: [] });
  await page.goto("./#/fold/play");
  await expect(sheet(page)).toContainText("Make a Bridge");
  await expect(sheet(page).locator(".fgoal")).toHaveClass(/is-ok/);
  await expect(site(page, "s21")).toHaveClass(/in-bridge/);
  await expect(site(page, "s21").locator(".fb-shape--bridge")).toHaveText("⇋");
  await tap(page, "s21");
  await expect(sheet(page)).toContainText("A Bridge: it alone joins two networks");
});

test("a Synchronizer next to a primed Catalyst fuses two Cells, and its sheet says so", async ({ page }) => {
  const { plan } = generate(1);
  let st = { ...F.newRun({ ...plan, unlocks: Object.fromEntries(Object.keys(plan.unlocks).map((k) => [k, 1])) }), insight: 40, slots: 9 };
  const spring = plan.features.find((f) => f.kind === "source" && f.res === "cell");
  const engine = plan.features.find((f) => f.kind === "terminal" && f.accepts.includes("core"));
  st = { ...st, turn: Math.max(spring.from, engine.from) };
  for (const a of [["build", "s11", "synchronizer"], ["build", "s12", "catalyst"], ["link", spring.site, "s11"], ["link", "s11", engine.site], ["upgrade", "s11", engine.site, "insulated"]]) {
    st = { ...F.applyAction(st, a), acted: false, upgraded: false };
  }
  st.nodes.s12.primed = true;
  st.plan.turns[st.turn - 1].supply[spring.id] = 4;
  await seed_(page, { run: st, journal: [], runs: 1, wins: 0, history: [] });
  await page.goto("./#/fold/play");
  await tap(page, "s11");
  await expect(sheet(page)).toContainText("Catalysed: next to the Catalyst it fuses two Cells into a Core");
});

// A run on the guide's board, turn 1, with this supply, goals and network.
function guideRun(supply, actions, goals = []) {
  const base = runShape(SHAPES.bridge).st.plan;
  const plan = { ...base, turns: base.turns.map((t) => ({ ...t, supply: { ...supply }, goals })) };
  let st = { ...F.newRun(plan), insight: 40, slots: 9 };
  for (const a of actions) st = { ...F.applyAction(st, a), acted: false, upgraded: false };
  return st;
}
const PACE = [["link", "s00", "s31"], ["build", "s21", "tuner"], ["link", "s00", "s21"], ["link", "s21", "s32"]];

test("holding a link back to beat 3 sends the Spring's Cells down the other first", async ({ page }) => {
  const goals = [{ at: "beacon", res: "signal", n: 2, by: 3, must: true, reward: 2 }];
  await seed_(page, { run: guideRun({ spring: 2 }, PACE, goals), journal: [], runs: 1, wins: 0, history: [] });
  await page.goto("./#/fold/play");
  await expect(sheet(page).locator(".fgoal").first()).not.toHaveClass(/is-ok/);
  await page.locator('#fold-board .fb-link[data-link="0"] .fb-link__hit').dispatchEvent("click");
  await expect(sheet(page)).toContainText("Starts on beat 1");
  await sheet(page).getByRole("button", { name: "Start on beat 3" }).click();
  await expect(sheet(page).getByRole("button", { name: "Start on beat 3" })).toHaveAttribute("aria-pressed", "true");
  await expect(sheet(page)).toContainText("It waits: it carries nothing until beat 3");
  await expect(page.locator('#fold-board .fb-link[data-link="0"] .fb-link__wait')).toHaveText("b3");
  await page.reload();
  await expect(sheet(page).locator(".fgoal").first()).toHaveClass(/is-ok/);
  await expect(page.locator('#fold-board .fb-link[data-link="0"] .fb-link__wait')).toHaveText("b3");
});

test("rename an invention on the board and in the Journal; the name is kept", async ({ page }) => {
  const net = [["build", "s11", "binder"], ["build", "s21", "tuner"], ["link", "s01", "s11"], ["link", "s02", "s11"], ["link", "s11", "s21"], ["link", "s21", "s32"]];
  const ran = F.runTurn(guideRun({ spark: 2, quarry: 2 }, net)).state;
  const { state, invention } = F.fold(ran, ["s11", "s21"]);
  const { journal } = recordDiscovery([], state, invention, 1);
  await seed_(page, { run: { ...state, acted: false }, journal, runs: 1, wins: 0, history: [] });
  await page.goto("./#/fold/play");
  await tap(page, "s11");
  await sheet(page).getByRole("button", { name: "Rename" }).click();
  await expect(page.locator("#fold-rename")).toBeFocused();
  await expect(page.locator("#fold-rename")).toHaveAttribute("maxlength", "24");
  // The form fits the sheet, and the board's no-select rule doesn't reach it.
  await expect(sheet(page).getByRole("button", { name: "Save" })).toBeInViewport({ ratio: 1 });
  expect(await page.locator("#fold-rename").evaluate((e) => getComputedStyle(e).userSelect || getComputedStyle(e).webkitUserSelect)).toBe("text");
  await page.locator("#fold-rename").fill("  The   Lantern ");
  await sheet(page).getByRole("button", { name: "Save" }).click();
  await expect(page.locator("#fold-hint")).toContainText("Renamed: The Lantern.");
  await expect(sheet(page).locator("h2, .lsheet__title").first()).toContainText("The Lantern");
  await page.locator("#fold-back").click();
  await expect(page.locator(".fjournal__item summary").first()).toContainText("The Lantern");
  await page.locator(".fjournal__item summary").first().click();
  const input = page.locator(".fjournal__item .fname__input");
  await expect(input).toHaveValue("The Lantern");
  // The name field can't widen the Journal past the screen (it did in 1.17.0).
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  await input.fill("Lamp");
  await page.locator(".fjournal__item").getByRole("button", { name: "Save" }).click();
  await expect(page.locator(".fjournal__item summary").first()).toContainText("Lamp");
  await page.reload();
  await expect(page.locator(".fjournal__item summary").first()).toContainText("Lamp");
});

test("fold a Wonder: the hint names it, the board marks it, its sheet and the Journal keep it", async ({ page }) => {
  const net = [["build", "s11", "tuner"], ["link", "s00", "s11"], ["build", "s12", "synchronizer"], ["link", "s00", "s12"], ["link", "s11", "s12"],
    ["upgrade", "s11", "s12", "instant"], ["link", "s12", "s33"], ["upgrade", "s12", "s33", "insulated"]];
  const ran = F.runTurn(guideRun({ spring: 3 }, net)).state;
  await seed_(page, { run: ran, journal: [], runs: 1, wins: 0, history: [] });
  await page.goto("./#/fold");
  await expect(page.locator(".fwonders__head")).toHaveText("Wonders: 0 of 4");
  await expect(page.locator(".fwonder.is-found")).toHaveCount(0);
  await page.goto("./#/fold/play");
  await sheet(page).getByRole("button", { name: "Fold…" }).click();
  await tap(page, "s11");
  await tap(page, "s12");
  await sheet(page).getByRole("button", { name: /^Fold ◆/ }).click();
  await expect(page.locator("#fold-hint")).toContainText("A Wonder: Clockwork of Time ⧗!");
  await expect(site(page, "s11")).toHaveClass(/is-wonder/);
  await expect(site(page, "s11").locator(".fb-wonder")).toHaveText("⧗");
  await tap(page, "s11");
  await expect(sheet(page)).toContainText("A Wonder: Clockwork of Time ⧗.");
  await page.locator("#fold-back").click();
  await expect(page.locator(".fwonders__head")).toHaveText("Wonders: 1 of 4");
  await expect(page.locator(".fwonder.is-found")).toContainText("Clockwork of Time");
  await expect(page.locator(".fjournal__item.is-wonder summary")).toContainText("⧗");
  await page.reload();
  await expect(page.locator(".fwonders__head")).toHaveText("Wonders: 1 of 4");
});

// 1.19.0: the Springworks style, the clockwork board, is the default; Plain
// is the flat one. Both play the same.
test("Springworks is the default style: the works turn behind the board, and Plain takes them away, kept", async ({ page }) => {
  await seed_(page, { run: runAt(3), journal: [], runs: 1, wins: 0, history: [] });
  await page.goto("./#/fold");
  const style = page.locator("#fold-style");
  await expect(style.getByRole("button", { name: "Springworks" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("html")).toHaveAttribute("data-fold-style", "springworks");
  await page.goto("./#/fold/play");
  // The train is drawn from its art, and every piece of it loads.
  const parts = page.locator("#fold-stage .fsw-works img");
  await expect(parts).toHaveCount(8);
  await expect.poll(() => parts.evaluateAll((imgs) => imgs.every((i) => i.complete && i.naturalWidth > 0))).toBe(true);
  // Parts are on cogs, terminals are gauges with needles, sources are barrels.
  await expect(site(page, "s11").locator(".fsw-cog")).toHaveCount(1);
  await expect(page.locator("#fold-board .fsw-needle").first()).toBeVisible();
  await expect(page.locator("#fold-board .fsw-spring").first()).toBeVisible();
  // It's behind the board: taps still reach the parts.
  await tap(page, "s11");
  await expect(sheet(page).locator(".lsheet__title")).toHaveText("Binder");
  // Nothing on the board is wider than the screen.
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);

  await page.locator("#fold-back").click();
  await style.getByRole("button", { name: "Plain" }).click();
  await expect(style.getByRole("button", { name: "Plain" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("html")).toHaveAttribute("data-fold-style", "plain");
  await page.goto("./#/fold/play");
  await expect(page.locator("#fold-stage .fsw-works")).toHaveCount(0);
  await expect(page.locator("#fold-board .fsw-cog, #fold-board .fsw-needle")).toHaveCount(0);
  await expect(page.locator("#fold-board .fb-terminal").first()).toBeVisible();
  // Kept, through a reload.
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-fold-style", "plain");
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("pocket-fold-v1")).style)).toBe("plain");
});

test("Springworks sets Fold in Archivo, loaded from the app itself; Plain keeps the system font", async ({ page }) => {
  await seed_(page, { run: runAt(1), journal: [], runs: 1, wins: 0, history: [] });
  await page.goto("./#/fold/play");
  const family = (sel) => page.locator(sel).evaluate((e) => getComputedStyle(e).fontFamily);
  await expect.poll(() => family("#fold-sheet")).toMatch(/^"?Archivo"?,/);
  // The file itself loads (a wrong path or a missing file would leave the fallback).
  await expect.poll(() => page.evaluate(async () => {
    await document.fonts.load('650 16px "Archivo"');
    return document.fonts.check('650 16px "Archivo"');
  })).toBe(true);
  expect(await page.evaluate(() => [...document.fonts].some((f) => f.family.replace(/"/g, "") === "Archivo" && f.status === "loaded"))).toBe(true);
  // Labels are narrower than the body.
  expect(await page.locator("#fold-board .fb-label").first().evaluate((e) => getComputedStyle(e).fontStretch)).toBe("85%");
  expect(await page.locator("#fold-sheet").evaluate((e) => getComputedStyle(e).fontStretch)).toBe("100%");

  await page.evaluate(() => {
    const d = JSON.parse(localStorage.getItem("pocket-fold-v1"));
    localStorage.setItem("pocket-fold-v1", JSON.stringify({ ...d, style: "plain" }));
  });
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-fold-style", "plain");
  expect(await family("#fold-sheet")).not.toMatch(/Archivo/);
});

test("with motion on, Springworks winds, runs and slams a fold without a fault, and cleans up after itself", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await seed_(page, { run: runAt(3), journal: [], runs: 1, wins: 0, history: [] });
  await page.goto("./#/fold/play");
  await expect(page.locator("#fold-name")).toHaveText("Two Signals");
  // The fold sparks, and the sparks don't stay.
  await sheet(page).getByRole("button", { name: "Fold…" }).click();
  await tap(page, "s11");
  await tap(page, "s22");
  await sheet(page).getByRole("button", { name: "Fold ◆2" }).click();
  await expect(page.locator(".fsw-fx .fsw-spark").first()).toBeAttached();
  await expect(site(page, "s11")).toHaveClass(/is-fold/);
  await expect(page.locator(".fsw-fx .fsw-spark")).toHaveCount(0, { timeout: 4000 });
  // The machine keeps time on its own.
  const angle = () => page.locator(".fsw-gear--great").evaluate((i) => i.style.getPropertyValue("transform"));
  const before = await angle();
  await expect.poll(angle, { timeout: 4000 }).not.toBe(before);
  // Run: the mainspring winds, the preview plays, the turn's result comes.
  await page.locator(".fold__run").click();
  await expect(page.locator(".fold__run")).toBeDisabled();
  await expect(page.locator("#fold-result")).toBeVisible({ timeout: 15000 });
  await expect(page.locator("#fold-result-title")).toContainText("done");
  await page.locator("#fold-result-next").click();
  await expect(page.locator("#fold-result")).toBeHidden();
});
