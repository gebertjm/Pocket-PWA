// Fold 1.27.0: the tutorial coach's ways through. Each is played here in
// full, and what the coach says of it is checked against what happens.
import test from "node:test";
import assert from "node:assert/strict";
import * as F from "../../app/fold/sim.js";
import { TUTORIAL, KINDS } from "../../app/fold/content.js";
import { ROUTES, ROUTE, ROUTE_IDS, routeStates, routeSummary, whereOnRoute, routesAt, stepText, networkKey } from "../../app/fold/coach.js";
import { sanitizeFold } from "../../app/fold/save.js";
import { FOLD_SOLUTION } from "./fold-solution.js";

const GOALS = TUTORIAL.turns.flatMap((t) => t.goals);
const REWARDS = GOALS.reduce((n, g) => n + g.reward, 0);

test("every way wins the tutorial, and its summary is what playing it gives", () => {
  assert.deepEqual(ROUTE_IDS, ["lessons", "looms", "efficient"]);
  for (const route of ROUTES) {
    let st = F.newRun(TUTORIAL);
    let steps = 0;
    for (const t of route.turns) {
      for (const step of t.steps) {
        st = F.applyAction(st, step);
        steps++;
      }
      st = F.runTurn(st).state;
    }
    assert.equal(st.phase, "won", route.id);
    const met = st.log.reduce((n, e) => n + e.met.filter(Boolean).length, 0);
    assert.deepEqual(routeSummary(route), { steps, met, goals: GOALS.length, insight: st.insight, stability: st.stability, won: true }, route.id);
    assert.equal(routeStates(route).end.insight, st.insight);
  }
});

test("the lessons' way is the reference solution the tests already play", () => {
  assert.deepEqual(ROUTE.lessons.turns.map((t) => t.steps), FOLD_SOLUTION);
});

test("turn 3's Clinic can't be met on any way: the Beacon's two Signals use all the Charge and Matter there is", () => {
  const t3 = TUTORIAL.turns[2];
  const beacon = t3.goals.find((g) => g.at === "beacon");
  const clinic = t3.goals.find((g) => g.at === "clinic");
  assert.equal(beacon.must, true);
  assert.equal(clinic.must, false);
  // A Signal is a Tuned Cell; a Cell is a Charge and a Matter bound.
  assert.deepEqual(KINDS.binder.recipe, { in: { charge: 1, matter: 1 }, out: { cell: 1 } });
  assert.deepEqual(KINDS.tuner.recipe, { in: { cell: 1 }, out: { signal: 1 } });
  const cells = Math.min(t3.supply.spark, t3.supply.quarry); // no Spring yet
  assert.equal(t3.supply.spring || 0, 0);
  assert.equal(cells, beacon.n, "every Cell turn 3 can make goes to the Beacon");
  assert.ok(cells < beacon.n + clinic.n);
});

test("the most efficient way keeps the most Insight there can be, in no more steps than any other way", () => {
  // 16 of 17 goals is the best (turn 3's Clinic can't be met); spend is at
  // least 8: a part on turns 1, 2, 4 and 5, the fold on turn 3 (2), and two
  // more makers of Signals for turns 7 and 8.
  const best = TUTORIAL.turns.length && 2 + REWARDS - TUTORIAL.turns[2].goals.find((g) => g.at === "clinic").reward - 8;
  assert.equal(best, 14);
  const eff = routeSummary(ROUTE.efficient);
  assert.equal(eff.insight, best);
  assert.equal(eff.met, GOALS.length - 1);
  for (const r of ROUTES) {
    const s = routeSummary(r);
    assert.ok(eff.steps <= s.steps, r.id);
    assert.ok(s.insight <= best, r.id);
  }
  assert.ok(eff.steps < routeSummary(ROUTE.lessons).steps);
});

test("whereOnRoute: on the way a step at a time, astray off it, off when the turn began elsewhere", () => {
  const route = ROUTE.efficient;
  const S = routeStates(route);
  const t2 = S.turns[1];
  const start = t2.states[0];
  t2.states.forEach((s, k) => {
    assert.deepEqual(whereOnRoute(route, s, start), { at: "on", turn: 2, step: k, steps: 4, done: k === 4 });
  });
  // A Binder where the way builds nothing.
  const astray = F.applyAction(start, ["build", "s20", "binder"]);
  assert.deepEqual(whereOnRoute(route, astray, start), { at: "astray", turn: 2 });
  // A turn begun on a network no way has: off.
  const own = F.runTurn(F.newRun(TUTORIAL)).state;
  assert.deepEqual(whereOnRoute(route, own, own), { at: "off", turn: 2 });
  assert.deepEqual(routesAt(own), []);
  // Over: a seeded run, or the tutorial finished.
  assert.equal(whereOnRoute(route, S.end, S.end).at, "over");
});

test("the order of links matters only from one sender: the same links added in another order are the same step", () => {
  const route = ROUTE.lessons;
  const t1 = routeStates(route).turns[0];
  let st = t1.states[0];
  for (const a of [["build", "s11", "binder"], ["link", "s02", "s11"], ["link", "s01", "s11"]]) st = F.applyAction(st, a);
  // Spark and Quarry linked the other way round: two steps in, on the way.
  assert.deepEqual(whereOnRoute(route, st, t1.states[0]), { at: "on", turn: 1, step: 3, steps: 4, done: false });
});

test("all three ways are on the same network until turn 7", () => {
  for (let turn = 1; turn <= 7; turn++) {
    const keys = ROUTES.map((r) => networkKey(routeStates(r).turns[turn - 1].states[0]));
    assert.equal(new Set(keys).size, 1, `turn ${turn}`);
    assert.deepEqual(routesAt(routeStates(ROUTE.lessons).turns[turn - 1].states[0]), ROUTE_IDS);
  }
  assert.deepEqual(routesAt(routeStates(ROUTE.lessons).turns[7].states[0]), ["lessons"]);
});

test("every step says what to do in words, and every turn says why", () => {
  for (const route of ROUTES) {
    assert.ok(route.name && route.text, route.id);
    routeStates(route).turns.forEach((t, i) => {
      assert.ok(route.turns[i].note, `${route.id} turn ${i + 1}`);
      route.turns[i].steps.forEach((step, k) => {
        const words = stepText(step, t.states[k], t.states[0]);
        assert.match(words, /^[A-Z].+\.$/, `${route.id} ${i + 1}.${k + 1}: ${words}`);
        assert.doesNotMatch(words, /undefined|null|the site\b/);
      });
    });
  }
  const S = routeStates(ROUTE.efficient).turns[7];
  assert.equal(stepText(ROUTE.efficient.turns[7].steps[2], S.states[2], S.states[0]), "Link the Spring to the new Tuner.");
});

test("the way followed is saved, and only a way there is", () => {
  assert.equal(sanitizeFold({}).coach, null);
  assert.equal(sanitizeFold({ coach: "efficient" }).coach, "efficient");
  assert.equal(sanitizeFold({ coach: "shortcut" }).coach, null);
  assert.equal(sanitizeFold({ coach: 3 }).coach, null);
});
