// Fold 1.12.0: today's run. One seed a day from the date alone, its first
// finish kept as the day's result, and a streak of days won.
import { test } from "node:test";
import assert from "node:assert/strict";
import { dailySeed, dailyPlan, generate, SEED_LIMIT, DAY_RE } from "../../app/fold/gen.js";
import { newRun, cleanPlan, cleanRun, runTurn, applyAction } from "../../app/fold/sim.js";
import { addRecord, sanitizeFold, dailyStreak, dayBefore, DAILY_MAX } from "../../app/fold/save.js";

const days = (from, n) => {
  const out = [];
  let d = new Date(`${from}T00:00:00Z`);
  for (let i = 0; i < n; i++) {
    out.push(d.toISOString().slice(0, 10));
    d = new Date(d.getTime() + 86400000);
  }
  return out;
};

test("a day always gives the same seed, days give different ones, and a non-day is refused", () => {
  assert.equal(dailySeed("2026-12-22"), dailySeed("2026-12-22"));
  const year = days("2026-01-01", 730);
  const seeds = year.map(dailySeed);
  assert.equal(new Set(seeds).size, seeds.length, "two years without a repeat");
  for (const s of seeds) assert.ok(Number.isInteger(s) && s >= 0 && s < SEED_LIMIT);
  // Neighbouring days are not neighbouring seeds.
  assert.ok(Math.abs(dailySeed("2026-12-22") - dailySeed("2026-12-23")) > 1000);
  for (const bad of ["2026-13-01", "2026-12-32", "26-12-22", "", "today"]) assert.throws(() => dailySeed(bad), bad);
  assert.ok(DAY_RE.test("2026-02-28"));
});

test("a daily plan is an ordinary seeded run, marked with its day, and the mark survives a save", () => {
  const plan = dailyPlan("2026-12-22");
  assert.equal(plan.daily, "2026-12-22");
  assert.deepEqual({ ...plan, daily: undefined }, { ...generate(dailySeed("2026-12-22")).plan, daily: undefined });
  assert.equal(cleanPlan(JSON.parse(JSON.stringify(plan))).daily, "2026-12-22");
  assert.equal(cleanPlan({ ...plan, daily: "soon" }).daily, undefined);
  const run = cleanRun(JSON.parse(JSON.stringify(newRun(plan))));
  assert.equal(run.plan.daily, "2026-12-22");
});

test("every daily run for the next two years is one the ghost won", () => {
  for (const day of days("2026-12-01", 730).filter((_, i) => i % 7 === 0)) {
    const { plan, witness } = generate(dailySeed(day));
    let st = newRun(plan);
    for (const actions of witness) st = runTurn(actions.reduce(applyAction, st)).state;
    assert.equal(st.phase, "won", day);
  }
});

function finished(day, result, met = 5) {
  const run = newRun(day ? dailyPlan(day) : generate(7).plan);
  return { ...run, phase: result, log: [{ turn: 1, met: [...Array(met).fill(true), false] }] };
}

test("the first finish of a daily run is its day's result; playing again, or giving up, doesn't change it", () => {
  let data = sanitizeFold({});
  data = addRecord(data, finished("2026-12-22", "abandoned"), "abandoned");
  assert.deepEqual(data.daily, {}, "giving up isn't a result");
  data = addRecord(data, finished("2026-12-22", "lost", 3), "lost");
  assert.deepEqual(data.daily["2026-12-22"], { result: "lost", turn: 1, met: 3, goals: 4, insight: data.daily["2026-12-22"].insight });
  data = addRecord(data, finished("2026-12-22", "won", 5), "won");
  assert.equal(data.daily["2026-12-22"].result, "lost", "the first finish stands");
  assert.equal(data.history[0].daily, "2026-12-22");
  // An ordinary run never writes a daily result.
  data = addRecord(data, finished(null, "won"), "won");
  assert.deepEqual(Object.keys(data.daily), ["2026-12-22"]);
  // And a save keeps it all.
  const again = sanitizeFold(JSON.parse(JSON.stringify(data)));
  assert.deepEqual(again.daily, data.daily);
  assert.equal(again.history[1].daily, "2026-12-22");
});

test("the streak counts days won in a row, standing from yesterday until today ends", () => {
  const won = (list) => Object.fromEntries(list.map((d) => [d, { result: "won" }]));
  assert.equal(dayBefore("2027-01-01"), "2026-12-31");
  assert.equal(dayBefore("2028-03-01"), "2028-02-29");
  assert.equal(dailyStreak({}, "2026-12-22"), 0);
  assert.equal(dailyStreak(won(["2026-12-20", "2026-12-21"]), "2026-12-22"), 2, "today not played yet");
  assert.equal(dailyStreak(won(["2026-12-20", "2026-12-21", "2026-12-22"]), "2026-12-22"), 3);
  assert.equal(dailyStreak({ ...won(["2026-12-20", "2026-12-21"]), "2026-12-22": { result: "lost" } }, "2026-12-22"), 2, "a loss today: yesterday's streak still shows");
  assert.equal(dailyStreak(won(["2026-12-19", "2026-12-21"]), "2026-12-22"), 1, "a gap breaks it");
  assert.equal(dailyStreak(won(["2026-12-20"]), "2026-12-22"), 0);
});

test("saved daily results are checked and capped", () => {
  const many = Object.fromEntries(days("2026-01-01", DAILY_MAX + 10).map((d) => [d, { result: "won", met: 3, goals: 4, insight: 9, turn: 12 }]));
  const data = sanitizeFold({ daily: { ...many, nonsense: { result: "won" }, "2026-12-30": { result: "abandoned" }, "2026-12-31": null } });
  assert.equal(Object.keys(data.daily).length, DAILY_MAX);
  assert.ok(!data.daily["2026-01-01"], "the oldest go first");
  assert.ok(!data.daily.nonsense && !data.daily["2026-12-30"] && !data.daily["2026-12-31"]);
  assert.deepEqual(sanitizeFold({ daily: [1, 2] }).daily, {});
});
