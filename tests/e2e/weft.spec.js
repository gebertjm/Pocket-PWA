import { test, expect } from "@playwright/test";
import { LOOM_MAP as L } from "../../app/lattice/loom-save.js";
import {
  sanitizeLoom, chooseDoctrine, weave, goToTrial, recordTrial, skirmishBlocker, drifterAt, walkRoute,
} from "../../app/lattice/loom.js";
import { WEFT_SOLUTIONS } from "../unit/weft-solutions.js";
import { WEFT_PARS } from "../../app/lattice/weft-pars.js";

// The Loom's era II, the Weft, on screen. Saves are built with the rules
// themselves, so they stay valid when the map changes.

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

const CHAPTERS = 13;
const CTX = { chapters: new Set(Array.from({ length: CHAPTERS }, (_, i) => i + 1)), stars: CHAPTERS * 4 * 3 };

// All of era I woven and won, standing on the woven Gate at Beat 40.
function atTheGate() {
  const woven = {};
  const trials = {};
  for (const n of Object.values(L.nodes)) {
    if (n.era !== 1 || n.kind === "hub") continue;
    if (n.kind === "trial") {
      trials[n.id] = { done: true, relic: true, par: true, pure: true, best: 10, exits: Object.fromEntries((n.exits || []).map((x) => [x, true])) };
    } else woven[n.id] = true;
  }
  return sanitizeLoom(L, { at: "gate", beat: 40, spent: 0, woven, trials, gateBeat: 40 });
}

const win = (st, id, exit = null) => recordTrial(L, goToTrial(L, st, id), id, { relic: true, steps: 5, exit, par: true, pure: true });

// Up both Warden stairs, with a Spring woven in each reach.
function inTheReaches() {
  let st = chooseDoctrine(L, atTheGate(), "swift", CTX);
  st = weave(L, st, "gW", CTX);
  st = win(st, "r1", "on");
  for (const id of ["rf", "rh"]) st = weave(L, st, id, CTX);
  st = win(st, "s1", "on");
  for (const id of ["sf", "sh"]) st = weave(L, st, id, CTX);
  return st;
}

const setUp = (page, loom) =>
  page.addInitScript(([chapters, loom]) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    const levels = {};
    for (let c = 1; c <= chapters; c++) for (let n = 1; n <= 4; n++) levels[`${c}-${n}`] = { done: true, relic: true, best: 99 };
    localStorage.setItem("pocket-lattice-v1", JSON.stringify({ levels }));
    localStorage.setItem("pocket-loom-v1", JSON.stringify(loom));
  }, [CHAPTERS, loom]);

const loomNode = (page, id) => page.locator(`#loom-board [data-id="${id}"] .lm__ring`);
const boardNode = (page, id) => page.locator(`#lattice-board [data-id="${id}"] .ln__ring`);
const sheet = (page) => page.locator("#loom-sheet");
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("pocket-loom-v1")));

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

test("through the Gate: choose a Doctrine, then each Weft step takes a Beat", async ({ page }) => {
  await setUp(page, atTheGate());
  await page.goto("./#/loom");
  await expect(page.locator("#loom-sub")).toHaveText("Beat 40 · tide turns in 4 · Fray rises in 10");
  await expect(page.locator("#loom-stats .lstat--fray")).toHaveText("0");
  await expect(page.locator("#loom-stats .lstat--key")).toHaveText("0");
  // The first Doctrine is free, and the Patient Hand slows the Fray.
  await expect(sheet(page)).toContainText("Choose a Doctrine");
  await sheet(page).getByRole("button", { name: "The Patient Hand" }).click();
  await expect(page.locator("#loom-sub")).toHaveText("Beat 40 · tide turns in 4 · Fray rises in 14");
  await expect(sheet(page)).not.toContainText("Choose a Doctrine");

  await loomNode(page, "gW").tap({ force: true });
  await sheet(page).getByRole("button", { name: "Weave · 2✦ · 1 Beat" }).click();
  await expect(page.locator("#loom-sub")).toContainText("Beat 41");
  await expect(page.locator('#loom-board [data-id="gW"]')).toHaveClass(/is-here/);
  const s = await saved(page);
  expect(s.doctrine).toBe("patient");
  expect(s.gateBeat).toBe(40);
  expect(s.woven.gW).toBe(true);
});

test("a Weft trial is entered from an approach, after the walk round", async ({ page }) => {
  const st = { ...inTheReaches(), at: "rh" };
  await setUp(page, st);
  await page.goto("./#/loom");
  await loomNode(page, "r2").tap({ force: true });
  // The route lights up on the map.
  await expect(page.locator("#loom-board .lt.is-route")).not.toHaveCount(0);
  await expect(sheet(page)).toContainText("From the yard:");
  await sheet(page).getByRole("button", { name: "Enter trial: from the wall walk · 1 Beat" }).click();
  await expect(page).toHaveURL(/#\/loom\/r2$/);
  await expect(page.locator("#lattice-steps")).toHaveText(`Steps 0 · par ${WEFT_PARS.r2.high[""][0]}`);
  await play(page, WEFT_SOLUTIONS.r2.pars.high[""][0]);
  await expect(page.locator("#lattice-win")).toBeVisible();
  // A trial with one warden names it.
  await expect(page.locator("#lattice-win-list li").first()).toHaveText("Beat Bailey captain");
  await page.getByRole("button", { name: "Back to the Loom" }).click();
  await expect(page.locator("#loom-sub")).toContainText(`Beat ${st.beat + 2}`);
  expect((await saved(page)).trials.r2.done).toBe(true);
});

test("an Ordeal's Key unties a Knot", async ({ page }) => {
  let st = chooseDoctrine(L, atTheGate(), "swift", CTX);
  st = weave(L, st, "gW", CTX);
  st = recordTrial(L, goToTrial(L, st, "gO"), "gO", { relic: false, steps: 20, exit: null, par: true, pure: true });
  await setUp(page, st);
  await page.goto("./#/loom");
  await expect(page.locator("#loom-stats .lstat--key")).toHaveText("1");
  await loomNode(page, "gV").tap({ force: true });
  await expect(sheet(page)).toContainText("Tied shut by a Knot");
  const before = Number.parseInt(await page.locator("#loom-stats .lstat--thread").textContent(), 10);
  await sheet(page).getByRole("button", { name: "Untie from The First Weave · 1 Key" }).click();
  await expect(page.locator("#loom-stats .lstat--key")).toHaveText("0");
  await sheet(page).getByRole("button", { name: "Weave · free · 1 Beat" }).click();
  await expect(page.locator("#loom-stats .lstat--thread")).toHaveText(`${before + 4}✦`);
  expect((await saved(page)).untied).toEqual({ "gO-gV": true });
});

test("fight a Drifter standing next to you, and it drifts no more", async ({ page }) => {
  // Find a Beat and a woven node beside Brine.
  const base = inTheReaches();
  let st = null;
  for (let beat = base.beat; beat < base.beat + 10 && !st; beat++) {
    for (const at of Object.keys(base.woven)) {
      const t = { ...base, beat, at };
      if (L.nodes[at].region === "shoals" && skirmishBlocker(L, t, "dBrine") === null && drifterAt(L.drifters.find((d) => d.id === "dBrine"), beat) !== at) {
        st = t;
        break;
      }
    }
  }
  expect(st, "a place beside Brine").not.toBeNull();
  await setUp(page, st);
  await page.goto("./#/loom");
  await page.locator('#loom-board [data-drifter="dBrine"] .drifter__hit').tap({ force: true });
  await expect(sheet(page)).toContainText("Drifter · Brine");
  await sheet(page).getByRole("button", { name: "Fight Brine" }).click();
  await expect(page).toHaveURL(/#\/loom\/dBrine$/);
  await expect(page.locator("#lattice-steps")).toHaveText(/no par/);
  await play(page, WEFT_SOLUTIONS.dBrine.target);
  await expect(page.locator("#lattice-win-list")).toContainText("It drifts no more");
  await page.getByRole("button", { name: "Back to the Loom" }).click();
  await expect(page.locator('#loom-board [data-drifter="dBrine"]')).toHaveClass(/is-gone/);
  expect((await saved(page)).drifters).toEqual({ dBrine: true });
});

// Regression (0.8.0): Undertow could be brought into a trial, but the trial
// screen had no button to turn a current with it.
test("Undertow turns a current from the trial screen", async ({ page }) => {
  const base = inTheReaches();
  // A Beat later the tide lets you into Riptide.
  let st = win({ ...base, beat: base.beat + 1 }, "s2");
  st = weave(L, st, "sc", CTX);
  st = { ...st, at: "s2" };
  await setUp(page, st);
  await page.goto("./#/loom/s2/undertow");
  await expect(page.locator("#lattice-name")).toHaveText("Riptide · Undertow");
  await play(page, "a A");
  await page.locator("#lattice-sheet").getByRole("button", { name: /^Undertow: turn the current/ }).first().click();
  await expect(page.locator("#lattice-stats")).toContainText("Undertow · used");
});

// ---------- The south (0.9.0) ----------

// All of the Weft woven and won but the south roots (so Snags and mending
// cost Thread), standing at `at`. `skip` leaves more nodes unwoven.
function southOpen(at, { skip = [], ...extra } = {}) {
  const st = atTheGate();
  const woven = { ...st.woven };
  const trials = { ...st.trials };
  for (const n of Object.values(L.nodes)) {
    if (n.era !== 2 || n.kind === "pattern" || ["fe", "ne", ...skip].includes(n.id)) continue;
    if (n.kind === "trial") {
      trials[n.id] = { done: true, relic: true, par: true, pure: true, best: 10, exits: Object.fromEntries((n.exits || []).map((x) => [x, true])) };
    } else woven[n.id] = true;
  }
  return sanitizeLoom(L, { ...st, doctrine: "swift", woven, trials, at, ...extra });
}

test("a Snag is crossed only when you choose to pay for it", async ({ page }) => {
  await setUp(page, southOpen("fa"));
  await page.goto("./#/loom");
  const before = Number.parseInt(await page.locator("#loom-stats .lstat--thread").textContent(), 10);
  await loomNode(page, "fh").tap({ force: true });
  await expect(sheet(page).getByRole("button", { name: /^Walk here · \d+ Beats?$/ })).toBeVisible();
  await sheet(page).getByRole("button", { name: "Walk by the Snag · 1✦ · 0 Beats" }).click();
  await expect(page.locator('#loom-board [data-id="fh"]')).toHaveClass(/is-here/);
  await expect(page.locator("#loom-stats .lstat--thread")).toHaveText(`${before - 1}✦`);
  await expect(page.locator("#loom-sub")).toContainText("Beat 40");
  await expect(sheet(page)).toContainText("A Snag to");
});

test("a frayed thread snaps after two crossings and can be mended", async ({ page }) => {
  await setUp(page, southOpen("nb", { worn: { "n2-nb": 2 } }));
  await page.goto("./#/loom");
  await expect(page.locator("#loom-board .lt--frayed.is-snapped")).toHaveCount(1);
  await expect(sheet(page)).toContainText("is frayed: it has snapped");
  const before = Number.parseInt(await page.locator("#loom-stats .lstat--thread").textContent(), 10);
  await sheet(page).getByRole("button", { name: "Mend the thread to The snarl · 2✦" }).click();
  await expect(page.locator("#loom-board .lt--frayed.is-snapped")).toHaveCount(0);
  await expect(page.locator("#loom-stats .lstat--thread")).toHaveText(`${before - 2}✦`);
  await expect(sheet(page)).toContainText("holds for 2 more crossings");
  expect((await saved(page)).worn).toEqual({});
});

test("two charms come into a Weft trial", async ({ page }) => {
  await setUp(page, southOpen("f1"));
  await page.goto("./#/loom");
  await loomNode(page, "f1").tap({ force: true });
  await sheet(page).getByRole("checkbox", { name: "Second wind" }).click();
  await sheet(page).getByRole("checkbox", { name: "Escapement" }).click();
  await expect(sheet(page).getByRole("checkbox", { name: "Escapement" })).toHaveAttribute("aria-checked", "true");
  // A third pick replaces the first.
  await sheet(page).getByRole("checkbox", { name: "Linchpin" }).click();
  await expect(sheet(page).getByRole("checkbox", { name: "Second wind" })).toHaveAttribute("aria-checked", "false");
  await sheet(page).getByRole("checkbox", { name: "Second wind" }).click();
  await sheet(page).getByRole("button", { name: /^Play again/ }).click();
  await expect(page).toHaveURL(/#\/loom\/f1\/wind\+escapement$/);
  await expect(page.locator("#lattice-name")).toHaveText("Slag stair · Second wind and Escapement");
  await expect(page.locator("#lattice-stats")).toContainText("Escapement");
  await page.locator("#lattice-sheet").getByRole("button", { name: /^Escapement: wait a step/ }).click();
  await expect(page.locator("#lattice-stats")).toContainText("Escapement · used");
});

test("the Thrifty Hand brings one charm into a Weft trial", async ({ page }) => {
  await setUp(page, { ...southOpen("f1"), doctrine: "thrifty" });
  await page.goto("./#/loom");
  await loomNode(page, "f1").tap({ force: true });
  await expect(sheet(page).getByRole("radio", { name: "Escapement" })).toBeVisible();
  await expect(sheet(page).getByRole("checkbox")).toHaveCount(0);
});

test("weaving a reach's fourth motif node completes its Motif", async ({ page }) => {
  await setUp(page, southOpen("ra", { skip: ["rh"] }));
  await page.goto("./#/loom");
  await loomNode(page, "rh").tap({ force: true });
  await expect(sheet(page)).toContainText("Ramparts motif: 3 / 4 woven. Weave all four: +1 Might in every Weft trial.");
  await sheet(page).getByRole("button", { name: /^Weave/ }).first().click();
  await expect(page.locator('#loom-board [data-id="ra"]')).toHaveClass(/is-motif/);
  await expect(sheet(page)).toContainText("Ramparts motif: 4 / 4 woven. Complete:");
});

test("walk back onto a cleared Weft trial, paying its Beats, without playing it", async ({ page }) => {
  const st = { ...inTheReaches(), at: "rh" };
  const r = walkRoute(L, st, "r1");
  expect(r.beats).toBeGreaterThan(0);
  await setUp(page, st);
  await page.goto("./#/loom");
  await loomNode(page, "r1").tap({ force: true });
  await sheet(page).getByRole("button", { name: `Walk here · ${r.beats === 1 ? "1 Beat" : `${r.beats} Beats`}` }).click();
  await expect(page.locator('#loom-board [data-id="r1"]')).toHaveClass(/is-here/);
  await expect(page.locator("#loom-sub")).toContainText(`Beat ${st.beat + r.beats}`);
  expect((await saved(page)).at).toBe("r1");
});

test("draw on a woven Spring again: Thread for a lower Fray, once", async ({ page }) => {
  const st = inTheReaches();
  // Standing on the Shoals Spring, late enough for a Fray of 2.
  const late = { ...st, at: "sf", beat: st.gateBeat + 40 };
  await setUp(page, late);
  await page.goto("./#/loom");
  await expect(page.locator("#loom-stats .lstat--fray")).toHaveText("2");
  await expect(sheet(page)).toContainText("Each Spring once");
  const before = Number.parseInt(await page.locator("#loom-stats .lstat--thread").textContent(), 10);
  await sheet(page).getByRole("button", { name: "Draw on the Spring · 4✦" }).click();
  await expect(page.locator("#loom-stats .lstat--fray")).toHaveText("1");
  await expect(page.locator("#loom-stats .lstat--thread")).toHaveText(`${before - 4}✦`);
  await expect(page.locator("#loom-sub")).toContainText(`Beat ${late.beat}`);
  await expect(sheet(page)).toContainText("drawn on again");
  await expect(sheet(page).getByRole("button", { name: /^Draw on the Spring/ })).toHaveCount(0);
  expect((await saved(page)).drawn).toEqual({ sf: true });
});
