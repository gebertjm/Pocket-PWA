// Fold 1.20.0: the campaign's save. An older save gains an empty campaign,
// stars once earned are kept, and anything that isn't a real job, scene or
// campaign run is dropped rather than trusted.
import test from "node:test";
import assert from "node:assert/strict";
import * as F from "../../app/fold/sim.js";
import { sanitizeFold, cleanCampaign, recordJob, emptyCampaign } from "../../app/fold/save.js";
import { jobPlan } from "../../app/fold/campaign.js";

test("a save from before the campaign gets an empty one, and keeps everything else", () => {
  const old = { run: null, journal: [], runs: 4, wins: 2, history: [] };
  const out = sanitizeFold(old);
  assert.deepEqual(out.campaign, emptyCampaign());
  assert.equal(out.runs, 4);
  assert.equal(out.wins, 2);
  assert.deepEqual(sanitizeFold(null).campaign, emptyCampaign());
});

test("a job's stars are kept once earned, and plays are counted", () => {
  let c = emptyCampaign();
  c = recordJob(c, "p1", [true, false, true]);
  c = recordJob(c, "p1", [true, true, false]);
  assert.deepEqual(c.jobs.p1.got, [true, true, true]);
  assert.equal(c.jobs.p1.stars, 3);
  assert.equal(c.jobs.p1.plays, 2);
});

test("cleanCampaign drops unknown jobs, unfinished entries, odd scenes and a run that isn't a campaign job", () => {
  const c = cleanCampaign({
    jobs: { p1: { got: [true, true, false] }, zz: { got: [true, true, true] }, p2: { got: [false, true, true] } },
    seen: ["p1:before", "p1:after", "zz:before", "p1:middle", 7],
    run: F.newRun(),
    assist: "yes",
  });
  assert.deepEqual(Object.keys(c.jobs), ["p1"]);
  assert.deepEqual(c.jobs.p1.got, [true, true, false]);
  assert.deepEqual(c.seen, ["p1:before", "p1:after"]);
  assert.equal(c.run, null);
  assert.equal(c.assist, false);
});

test("a campaign run and its checkpoint survive a round trip through JSON; a checkpoint from another job is dropped", () => {
  let run = F.newRun(jobPlan("a2"));
  run = F.runTurn(F.applyAction(run, ["reverse", "s22", "s11"])).state;
  const checkpoint = F.newRun(jobPlan("a2"));
  const back = cleanCampaign(JSON.parse(JSON.stringify({ run, checkpoint, assist: true })));
  assert.equal(back.run.plan.job, "a2");
  assert.equal(back.run.turn, run.turn);
  assert.equal(back.run.changes, run.changes);
  assert.equal(back.checkpoint.turn, 1);
  assert.equal(back.assist, true);
  const other = cleanCampaign(JSON.parse(JSON.stringify({ run, checkpoint: F.newRun(jobPlan("a1")) })));
  assert.equal(other.checkpoint, null);
});

test("the Belltower's choice (1.24.0) is kept when it is one of the three, and opens the Heartspring", async () => {
  const { progressOf, isOpen, nextJob, CHOICES } = await import("../../app/fold/campaign.js");
  assert.deepEqual([...CHOICES], ["guild", "commons", "free"]);
  for (const choice of CHOICES) assert.equal(cleanCampaign({ choice }).choice, choice);
  for (const choice of ["nobody", 3, null, undefined, ["guild"]]) assert.equal(cleanCampaign({ choice }).choice, null, String(choice));
  assert.equal(sanitizeFold({ campaign: { jobs: {} } }).campaign.choice, null, "an older save has made no choice");
  assert.deepEqual(cleanCampaign({ jobs: { e8: { got: [true, true, true] } } }).jobs, {}, "a Scene earns no stars");
  // Every main job done up to Pell's Duel.
  const { JOBS } = await import("../../app/fold/campaign.js");
  const jobs = Object.fromEntries(JOBS.filter((j) => j.main && j.plan && j.id !== "eg").map((j) => [j.id, { got: [true, false, false], stars: 1 }]));
  assert.equal(nextJob(progressOf({ jobs, choice: null })), "e8", "The Choice comes after Pell's Duel");
  assert.equal(isOpen("eg", progressOf({ jobs, choice: null })), false);
  assert.equal(isOpen("eg", progressOf({ jobs, choice: "free" })), true, "choosing opens the Heartspring");
  assert.equal(nextJob(progressOf({ jobs, choice: "free" })), "eg");
});
