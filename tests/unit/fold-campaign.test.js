// Fold 1.20.0: the campaign's jobs. Every job can be finished and can earn
// all three stars (by its replays), every job is well made, and the map
// opens in the order the tale goes.
import test from "node:test";
import assert from "node:assert/strict";
import * as F from "../../app/fold/sim.js";
import { RES, SITE, KINDS, UNLOCKABLE } from "../../app/fold/content.js";
import { JOBS, JOB, ACTS, CAST, TYPES, PIKE, jobPlan, planOf, starsOf, starCount, isOpen, nextJob, movementStart, ASSIST } from "../../app/fold/campaign.js";
import { CAMPAIGN_SOLUTIONS as SOL } from "./fold-campaign-solutions.js";

function play(id, turns, opts) {
  let st = F.newRun(jobPlan(id, opts));
  for (const actions of turns) {
    if (st.phase !== "play") break;
    st = actions.reduce(F.applyAction, st);
    st = F.runTurn(st).state;
  }
  return st;
}

for (const job of JOBS) {
  test(`${job.id} ${job.name}: the winning replay finishes it, and the best earns three stars`, () => {
    const sol = SOL[job.id];
    assert.ok(sol, "every job has replays");
    for (const [key, turns] of Object.entries({ win: sol.win, best: sol.best })) {
      assert.equal(turns.length, job.plan.turns.length, `${key}: one entry for each turn`);
      const st = play(job.id, turns);
      assert.equal(st.phase, "won", `${key} finishes the job`);
      if (key === "best") assert.deepEqual(starsOf(st), [true, true, true]);
    }
    // The winning replay is a different, lesser way through.
    assert.ok(starCount(starsOf(play(job.id, sol.win))) < 3, "the winning replay misses a star");
  });
}

test("Wendell Pike's own replay finishes the Duel with the parts the game says he used", () => {
  const st = play(PIKE.job, SOL[PIKE.job].win);
  assert.equal(st.phase, "won");
  assert.equal(st.stats.peak, PIKE.parts);
  assert.deepEqual(starsOf(st), [true, false, false], "matching him isn't beating him");
});

test("the assist gives one more Stability, and costs no star", () => {
  for (const job of JOBS) {
    const plan = jobPlan(job.id, { assist: true });
    assert.equal(F.newRun(plan).stability, (job.plan.stability ?? 3) + ASSIST);
    const st = play(job.id, SOL[job.id].best, { assist: true });
    assert.deepEqual(starsOf(st), [true, true, true], `${job.id} with the assist`);
  }
});

test("every job is well made: its sites, sources, terminals, goals, books and parts", () => {
  const ids = new Set();
  for (const job of JOBS) {
    assert.ok(!ids.has(job.id), `${job.id} is unique`);
    ids.add(job.id);
    assert.ok(TYPES[job.type], `${job.id} type`);
    assert.ok(CAST[job.client], `${job.id} client`);
    assert.ok(ACTS.some((a) => a.id === job.act && a.jobs.includes(job.id)));
    for (const line of [...job.before, ...job.after]) assert.ok(CAST[line[0]] && line[1].length > 0, `${job.id} scene line`);
    assert.ok(job.letter.length > 20);
    assert.equal(job.stars.length, 2);
    for (const a of job.needs || []) assert.ok(JOB[a], `${job.id} follows ${a}`);
    const plan = job.plan;
    const sites = plan.features.map((f) => f.site);
    assert.equal(new Set(sites).size, sites.length, `${job.id}: one fixture a site`);
    for (const f of plan.features) {
      assert.ok(SITE[f.site], `${job.id} ${f.id} site`);
      assert.ok(f.kind === "source" ? RES[f.res] : f.accepts.every((r) => RES[r]));
    }
    for (const key of Object.keys(plan.unlocks || {})) assert.ok(UNLOCKABLE.includes(key), `${job.id} unlocks ${key}`);
    for (const [site, n] of Object.entries(plan.prebuilt?.nodes || {})) {
      assert.ok(SITE[site] && !sites.includes(site) && KINDS[n.kind], `${job.id} prebuilt ${site}`);
    }
    for (const l of plan.prebuilt?.links || []) {
      const at = (s) => plan.features.find((f) => f.site === s) || plan.prebuilt.nodes[s];
      assert.ok(at(l.from) && at(l.to), `${job.id} prebuilt link ${l.from}>${l.to}`);
    }
    const st = F.newRun(jobPlan(job.id));
    for (const [t, turn] of plan.turns.entries()) {
      assert.ok(turn.name && turn.text, `${job.id} turn ${t + 1} words`);
      for (const id of Object.keys(turn.supply)) assert.ok(plan.features.some((f) => f.id === id && f.kind === "source"), `${job.id} supply ${id}`);
      for (const g of turn.goals) {
        const f = plan.features.find((x) => x.id === g.at);
        assert.ok(f && f.kind === "terminal" && f.accepts.includes(g.res) && f.from <= t + 1, `${job.id} turn ${t + 1} goal at ${g.at}`);
        assert.doesNotMatch(F.goalText(st, g), /undefined|NaN/);
        if (g.rhythm) assert.equal(g.rhythm.length, 3);
      }
    }
    for (const b of plan.books || []) assert.ok(RES[b.res] && b.until <= plan.turns.length && b.n > 0, `${job.id} book`);
    if (job.type === "restoration") assert.ok(plan.budget > 0, `${job.id} has a budget`);
  }
});

test("the map opens in order: the Prologue, then Brasswick; a branch needs one arm; a spur isn't needed", () => {
  const progress = {};
  assert.deepEqual(JOBS.filter((j) => isOpen(j.id, progress)).map((j) => j.id), ["p1"]);
  assert.equal(nextJob(progress), "p1");
  const order = [];
  for (let i = 0; i < 30; i++) {
    const id = nextJob(progress);
    if (!id) break;
    order.push(id);
    progress[id] = { stars: 1 };
  }
  assert.deepEqual(order, ["p1", "p2", "p3", "p4", "a1", "a2", "a3", "a4a", "a5", "a6", "a8", "a9", "ag"], "the main line, one arm of the branch, and not the Trial");
  assert.equal(isOpen("a4b", progress), true, "the other arm stays open to play");
  assert.equal(isOpen("a7", progress), true, "and so does the Trial");
  assert.equal(isOpen("a5", { a4b: { stars: 1 } }), true, "either arm opens the Duel");
  assert.equal(isOpen("a5", { a3: { stars: 3 } }), false);
});

test("a saved campaign run is rebuilt from the job, the assist included", () => {
  const st = play("a6", SOL.a6.best.slice(0, 2), { assist: true });
  const back = F.cleanRun(JSON.parse(JSON.stringify(st)), planOf);
  assert.deepEqual(back, st);
  assert.equal(back.plan.assist, true);
  assert.equal(planOf({ kind: "campaign", job: "nope" }), null);
  assert.equal(F.cleanRun(JSON.parse(JSON.stringify(st)), planOf).plan.turns[0].goals[0].rhythm.length, 3);
  // A save of a job whose plan was later changed gets the new plan.
  const old = JSON.parse(JSON.stringify(st));
  old.plan.turns[0].supply.spark = 99;
  assert.equal(F.cleanRun(old, planOf).plan.turns[0].supply.spark, JOB.a6.plan.turns[0].supply.spark);
});

test("the Grand Work's second movement starts on turn 5", () => {
  const plan = jobPlan("ag");
  assert.equal(movementStart(plan, 3), 1);
  assert.equal(movementStart(plan, 5), 5);
  assert.equal(movementStart(plan, 8), 5);
  assert.equal(movementStart(jobPlan("p1"), 2), 1);
});
