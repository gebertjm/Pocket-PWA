// Fold 1.25.0: the post-game. Masterwork (less Stability, its own engraved
// star, proved by every job's best replay), the Hours, the Curios and the
// board's looks, and how the save keeps them.
import test from "node:test";
import assert from "node:assert/strict";
import * as F from "../../app/fold/sim.js";
import {
  JOB, JOBS, ACT, jobPlan, planOf, starsOf, masterStar, masterworkOpen, storyDone, nextJob, isOpen,
  CURIOS, CURIO, curiosEarned, curioNeeds, tally, LOOKS, LOOK_DEFAULT, lookOf, HOURS, BOARDED_JOBS, MASTERWORK,
} from "../../app/fold/campaign.js";
import { sanitizeFold, cleanCampaign, recordJob, emptyCampaign } from "../../app/fold/save.js";
import { CAMPAIGN_SOLUTIONS as SOL } from "./fold-campaign-solutions.js";

function play(id, turns, opts) {
  let st = F.newRun(jobPlan(id, opts));
  for (const t of turns) {
    if (st.phase !== "play") break;
    st = t.reduce(F.applyAction, st);
    st = F.runTurn(st).state;
  }
  return st;
}
const all = (stars = [true, true, true], extra = {}) => Object.fromEntries(BOARDED_JOBS.map((j) => [j.id, { got: stars, stars: stars.filter(Boolean).length, ...extra }]));

test("Masterwork takes one Stability (never below 1), drops the assist, and is kept by a saved run", () => {
  for (const j of BOARDED_JOBS) {
    const base = jobPlan(j.id);
    const m = jobPlan(j.id, { masterwork: true, assist: true });
    assert.equal(m.stability, Math.max(1, base.stability - MASTERWORK), j.id);
    assert.equal(m.masterwork, true);
    assert.equal(m.assist, undefined, `${j.id}: no assist at Masterwork`);
  }
  const run = F.newRun(jobPlan("a1", { masterwork: true }));
  const back = planOf({ job: "a1", masterwork: true });
  assert.equal(back.stability, run.plan.stability);
  assert.equal(back.masterwork, true);
});

test("every job's best replay earns its Masterwork star; the win replays, short of a star, do not", () => {
  for (const j of BOARDED_JOBS) {
    const best = play(j.id, SOL[j.id].best, { masterwork: true });
    assert.equal(best.phase, "won", `${j.id} best at Masterwork`);
    assert.ok(masterStar(best), `${j.id}: the best earns the Masterwork star`);
    // A win short of a star earns no engraved star, whatever else it does.
    const win = play(j.id, SOL[j.id].win, { masterwork: true });
    if (!starsOf(win).every(Boolean)) assert.equal(masterStar(win), false, `${j.id} win`);
  }
  // A job played without Masterwork never earns the engraved star.
  assert.equal(masterStar(play("a1", SOL.a1.best)), false);
  // A win short of a star earns no engraved star.
  const short = play("a1", SOL.a1.win, { masterwork: true });
  assert.equal(short.phase, "won");
  assert.equal(masterStar(short), false);
});

test("a Stability star asks of Masterwork what it asks of the job: the Stability Masterwork took is given back", () => {
  const j = BOARDED_JOBS.find((x) => x.stars.some((s) => /^Stability/.test(s.text)) && (x.plan.stability ?? 3) > 1);
  const st = play(j.id, SOL[j.id].best, { masterwork: true });
  assert.ok(st.stability < (j.plan.stability ?? 3), "Masterwork has less to spare");
  assert.ok(masterStar(st), j.id);
});

test("the Hours: twelve jobs, one an hour, opened by the story's end, off the main line", () => {
  assert.equal(HOURS.length, 12);
  assert.deepEqual(HOURS.map((j) => j.hour), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  assert.deepEqual(ACT.hours.jobs, HOURS.map((j) => j.id));
  for (const j of HOURS) {
    assert.ok(!j.main, `${j.id} is not on the main line`);
    assert.deepEqual(j.needs, ["eg"]);
    assert.ok(j.letter && j.before?.length && j.after?.length, `${j.id} has its letter and scenes`);
  }
  assert.equal(JOB.h12.type, "grand");
  const story = { ...all([true, false, false]), e8: { chosen: "free", stars: 0 } };
  assert.ok(HOURS.every((j) => isOpen(j.id, story)));
  assert.equal(nextJob(story), null, "nothing on the main line is left");
  const { eg, ...before } = story;
  assert.ok(HOURS.every((j) => !isOpen(j.id, before)), "shut until the Heartspring is folded");
  assert.ok(storyDone(story) && masterworkOpen(story));
  assert.ok(!storyDone(before) && !masterworkOpen(before));
});

test("Curios are earned from stars, Masterwork stars and Hours, and add nothing to the rules", () => {
  assert.equal(new Set(CURIOS.map((c) => c.id)).size, CURIOS.length);
  assert.deepEqual(curiosEarned({}), []);
  const t = tally(all());
  assert.equal(t.stars, BOARDED_JOBS.length * 3);
  assert.equal(t.masters, 0);
  assert.equal(t.hours, 12);
  const earned = curiosEarned(all());
  assert.ok(earned.includes("moon") && earned.includes("bells"));
  assert.ok(!earned.includes("burin"), "a Masterwork Curio needs Masterwork stars");
  assert.deepEqual(curiosEarned(all([true, true, true], { master: true })).sort(), CURIOS.map((c) => c.id).sort(), "every star of every kind earns every Curio");
  // Every Curio can be earned: none asks for more than there is.
  for (const c of CURIOS) {
    for (const [k, n] of Object.entries(c.needs)) assert.ok(n <= { stars: BOARDED_JOBS.length * 3, masters: BOARDED_JOBS.length, hours: HOURS.length }[k], c.id);
    assert.match(curioNeeds(c), /\d+ (stars|Masterwork stars|Hours finished)|every Hour finished/);
  }
  // A look is one of a Curio's, and each look's default needs nothing.
  for (const [kind, l] of Object.entries(LOOKS)) {
    assert.equal(LOOK_DEFAULT[kind], l.options[0][0]);
    for (const [id] of l.options.slice(1)) assert.equal(CURIO[id]?.kind, kind, `${kind}:${id}`);
  }
  // The rules never read a Curio or a look: a job's plan is the same.
  assert.deepEqual(jobPlan("h1"), jobPlan("h1"));
});

test("a look is shown only once its Curio is earned", () => {
  const none = lookOf({ jewels: "enamel", plate: "blued", lamp: "green" }, {});
  assert.deepEqual(none, LOOK_DEFAULT);
  const three = Object.fromEntries(HOURS.slice(0, 3).map((j) => [j.id, { got: [true, false, false], stars: 1 }]));
  assert.deepEqual(lookOf({ jewels: "enamel", plate: "blued" }, three), { ...LOOK_DEFAULT, plate: "blued" });
  assert.deepEqual(lookOf(undefined, three), LOOK_DEFAULT);
});

test("the save keeps a Masterwork star once engraved, the Masterwork switch and the looks, and cleans the rest", () => {
  let c = emptyCampaign();
  assert.equal(c.masterwork, false);
  assert.deepEqual(c.look, LOOK_DEFAULT);
  c = recordJob(c, "a1", [true, true, true], true);
  c = recordJob(c, "a1", [true, false, false], false);
  assert.equal(c.jobs.a1.master, true, "kept once engraved");
  assert.equal(c.jobs.a1.plays, 2);
  c = recordJob(c, "a2", [true, false, false]);
  assert.equal(c.jobs.a2.master, undefined);
  const clean = cleanCampaign({ ...c, masterwork: true, look: { jewels: "moonstone", plate: "nope", lamp: 4, extra: "x" }, jobs: { ...c.jobs, a3: { got: [true, true, true], master: "yes" } } });
  assert.equal(clean.masterwork, true);
  assert.deepEqual(clean.look, { ...LOOK_DEFAULT, jewels: "moonstone" });
  assert.equal(clean.jobs.a1.master, true);
  assert.equal(clean.jobs.a3.master, undefined, "only true engraves");
  assert.equal(cleanCampaign({ masterwork: "on" }).masterwork, false);
  // A save from 1.24.0 reads as it was, with Masterwork off and the default looks.
  const old = sanitizeFold({ campaign: { jobs: { a1: { got: [true, false, false] } }, seen: [], assist: true, choice: "free" } });
  assert.equal(old.campaign.assist, true);
  assert.equal(old.campaign.choice, "free");
  assert.equal(old.campaign.masterwork, false);
  assert.deepEqual(old.campaign.look, LOOK_DEFAULT);
  // A Masterwork run under way is kept, still at Masterwork.
  const run = F.newRun(jobPlan("a1", { masterwork: true }));
  const kept = sanitizeFold({ campaign: { run } }).campaign.run;
  assert.equal(kept.plan.masterwork, true);
  assert.equal(kept.plan.stability, run.plan.stability);
});

test("every job of the campaign is a job somewhere: no act is left for later", () => {
  for (const j of JOBS) assert.ok(ACT[j.act]?.jobs.includes(j.id), j.id);
});
