// Fold 1.26.0: the Ledger. Master Vance's twenty pages, four to an act:
// three from its side jobs, found by finishing them, and one from its Grand
// Work at three stars. Worked out from the stars, so nothing new is saved.
import test from "node:test";
import assert from "node:assert/strict";
import * as F from "../../app/fold/sim.js";
import { JOB, ACTS, jobPlan, starsOf, LEDGER, PAGE_OF, pageFound, pagesFound, progressOf } from "../../app/fold/campaign.js";
import { cleanCampaign, recordJob, emptyCampaign } from "../../app/fold/save.js";
import { CAMPAIGN_SOLUTIONS as SOL } from "./fold-campaign-solutions.js";

function play(id, turns) {
  let st = F.newRun(jobPlan(id));
  for (const t of turns) {
    if (st.phase !== "play") break;
    st = t.reduce(F.applyAction, st);
    st = F.runTurn(st).state;
  }
  return st;
}

test("the Ledger has twenty pages: three side jobs and the Grand Work in each of the five acts", () => {
  assert.equal(LEDGER.length, 20);
  assert.equal(new Set(LEDGER.map((p) => p.id)).size, 20, "ids are unique");
  assert.equal(new Set(LEDGER.map((p) => p.job)).size, 20, "one page to a job");
  const acts = ACTS.filter((a) => LEDGER.some((p) => p.act === a.id)).map((a) => a.id);
  assert.deepEqual(acts, ["brasswick", "steamworks", "lantern", "undercroft", "belltower"]);
  for (const act of acts) {
    const pages = LEDGER.filter((p) => p.act === act);
    assert.equal(pages.length, 4, act);
    const side = pages.filter((p) => p.needs === 1);
    assert.deepEqual(side.map((p) => JOB[p.job].type).sort(), ["duel", "restoration", "trial"], `${act}: a restoration, a duel and a trial`);
    const grand = pages.filter((p) => p.needs === 3);
    assert.equal(grand.length, 1, act);
    assert.equal(JOB[grand[0].job].type, "grand");
    assert.equal(pages[3], grand[0], `${act}: the Grand Work's page comes last`);
  }
  for (const p of LEDGER) {
    assert.equal(JOB[p.job].act, p.act, p.id);
    assert.equal(PAGE_OF[p.job], p);
    assert.ok(p.title.length >= 3 && p.title.length <= 28, `${p.id} title`);
    assert.ok(p.text.length >= 120 && p.text.length <= 360, `${p.id} text is a short page: ${p.text.length}`);
    assert.doesNotMatch(p.text, /\s{2}|[–—]/, `${p.id}: no double spaces or dashes`);
  }
});

test("every page can be found: each job's best replay finds it", () => {
  for (const p of LEDGER) {
    const st = play(p.job, SOL[p.job].best);
    assert.equal(st.phase, "won", p.id);
    const campaign = recordJob(emptyCampaign(), p.job, starsOf(st));
    assert.ok(pageFound(p, progressOf(campaign)), `${p.id} from ${p.job}`);
  }
});

test("a side job's page is found by finishing it; a Grand Work's only at three stars", () => {
  assert.deepEqual(pagesFound({}), []);
  assert.deepEqual(pagesFound(undefined), []);
  let c = recordJob(emptyCampaign(), "a8", [true, false, false]);
  assert.deepEqual(pagesFound(progressOf(c)), ["l1"]);
  c = recordJob(c, "ag", [true, true, false]);
  assert.deepEqual(pagesFound(progressOf(c)), ["l1"], "two stars on the Market Clock aren't enough");
  c = recordJob(c, "ag", [false, false, true]);
  assert.deepEqual(pagesFound(progressOf(c)), ["l1", "l4"], "stars earned over two plays count together");
  c = recordJob(c, "a1", [true, true, true]);
  assert.deepEqual(pagesFound(progressOf(c)), ["l1", "l4"], "a job without a page finds none");
});

test("pages survive a save's cleaning, since they come from its stars", () => {
  const c = recordJob(recordJob(emptyCampaign(), "b6", [true, false, false]), "eg", [true, true, true]);
  assert.deepEqual(pagesFound(progressOf(cleanCampaign(JSON.parse(JSON.stringify(c))))), ["l6", "l20"]);
});
