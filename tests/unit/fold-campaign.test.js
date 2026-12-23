// Fold 1.20.0: the campaign's jobs. Every job can be finished and can earn
// all three stars (by its replays), every job is well made, and the map
// opens in the order the tale goes.
import test from "node:test";
import assert from "node:assert/strict";
import * as F from "../../app/fold/sim.js";
import { RES, SITE, KINDS, UNLOCKABLE, CAMPAIGN_UNLOCKS, BURST, EVENTS, WONDERS } from "../../app/fold/content.js";
import { JOBS, JOB, ACTS, CAST, TYPES, PIKE, MAGDA, CASSIUS, INES, PELL, echoLoops, jobPlan, planOf, starsOf, starCount, isOpen, nextJob, movementStart, ASSIST } from "../../app/fold/campaign.js";
import { CAMPAIGN_SOLUTIONS as SOL } from "./fold-campaign-solutions.js";

// A turn that starts with ["rewind"] (1.24.0) first goes back to the start
// of the turn before, at a Moment's cost, then plays it again: a replay with
// Rewinds has one more entry than turns for each.
const rewound = (actions) => actions[0]?.[0] === "rewind";
const BOARDED = JOBS.filter((j) => j.plan);

function play(id, turns, opts) {
  let st = F.newRun(jobPlan(id, opts));
  for (const actions of turns) {
    if (st.phase !== "play" && !rewound(actions)) break;
    st = actions.reduce(F.applyAction, st);
    st = F.runTurn(st).state;
  }
  return st;
}

for (const job of BOARDED) {
  test(`${job.id} ${job.name}: the winning replay finishes it, and the best earns three stars`, () => {
    const sol = SOL[job.id];
    assert.ok(sol, "every job has replays");
    for (const [key, turns] of Object.entries({ win: sol.win, best: sol.best })) {
      assert.equal(turns.length - turns.filter(rewound).length, job.plan.turns.length, `${key}: one entry for each turn`);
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

test("Magda Furnace's own replay delivers what the game says she did", () => {
  const st = play(MAGDA.job, SOL[MAGDA.job].win);
  assert.equal(st.phase, "won");
  assert.equal(st.stats.delivered, MAGDA.delivered);
  assert.deepEqual(starsOf(st), [true, false, false], "matching her isn't beating her");
  assert.ok(play(MAGDA.job, SOL[MAGDA.job].best).stats.delivered >= MAGDA.delivered + 5);
});

test("Cassius Vane's own replay folds as deep as the game says he did", () => {
  const st = play(CASSIUS.job, SOL[CASSIUS.job].win);
  assert.equal(st.phase, "won");
  assert.equal(Math.max(...st.inventions.map((i) => F.depthOf(st, i))), CASSIUS.depth);
  assert.deepEqual(starsOf(st), [true, true, false], "matching him earns the second star, not the third");
});

test("Lantern Row's stars mean what they say", () => {
  // Fine only: the Lens Grinder's Daughter's best delivers nothing plain.
  const d = play("c1", SOL.c1.best);
  assert.equal(d.stats.plain, 0);
  assert.ok(d.stats.fine > 0);
  // Lamplight's best lights both Lamps every night, from what Reservoirs kept.
  const l = play("c2", SOL.c2.best);
  assert.equal(l.stats.nightLit, l.stats.nights);
  assert.ok(l.stats.carried >= 8);
  // Squeak: Wear is real, and the best keeps every part under it.
  const q = play("c3", SOL.c3.best);
  assert.equal(q.stats.seized, 0);
  assert.ok(Object.values(q.wear).some((w) => w >= 4), "parts did wear");
  assert.ok(play("c3", SOL.c3.win).stats.oiled > q.stats.oiled);
  // The Nightwatch's best is shielded twice and loses nothing.
  const n = play("c5b", SOL.c5b.best);
  assert.equal(n.stability, 3);
  assert.equal(n.log.reduce((s, e) => s + (e.shielded || 0), 0), 2);
  // The Lighthouse: a Living Core, and the storms crossed by an Insulated link.
  const g = play("cg", SOL.cg.best);
  assert.ok(g.inventions.some((i) => i.wonders?.includes("life")));
  assert.ok(g.links.some((l) => l.up === "insulated" && l.to === "s34"));
  // Lantern Row's and the Undercroft's boards are five wide; the rest of the story is four by four. The Hours choose their own.
  for (const job of BOARDED.filter((j) => j.act !== "hours")) assert.equal(F.boardOf(F.newRun(jobPlan(job.id))).cols, ["lantern", "undercroft", "belltower"].includes(job.act) ? 5 : 4, job.id);
});

test("the Steamworks' stars mean what they say", () => {
  // The Great Furnace's best holds Pressure under a burst through both Faults, and folds across an Instant link.
  const g = play("bg", SOL.bg.best);
  assert.equal(g.stats.bursts, 0);
  assert.ok(g.stats.pressurePeak > 0, "the Faults put Pressure on the Furnace");
  // Strike!'s quota is filled by the best, and Overtime is never needed.
  const k = play("b8", SOL.b8.best);
  assert.ok(k.stats.books.quota <= 6);
  assert.equal(k.overtimes || 0, 0);
  // The Burst Main starts at four on the gauge, and the best holds it there or under.
  assert.equal(F.newRun(jobPlan("b4")).pressure.boiler, 4);
  assert.ok(play("b4", SOL.b4.best).stats.pressurePeak < BURST);
  // No Relays means none can be built.
  const t = F.newRun(jobPlan("b7"));
  assert.match(F.buildCheck(t, "s11", "relay"), /no Relays/);
});

test("Ines Lark's Duel: her replay makes her shapes, and the best makes two more", () => {
  const her = play("d7", SOL.d7.win);
  assert.equal(her.stats.shapesPeak, INES.shapes);
  assert.deepEqual(starsOf(her), [true, true, false], "matching her earns the second star, not the third");
  assert.ok(play("d7", SOL.d7.best).stats.shapesPeak >= INES.shapes + 2);
});

test("the Undercroft's stars mean what they say", () => {
  // Down the Stair: fog hides the Coal Seam, and the best finds it on turn 1 and sees every site.
  const fog = F.newRun(jobPlan("d1"));
  assert.equal(F.isSeen(fog, "s13"), false, "the seam starts in the fog");
  const dark = F.boardSites(fog).find((x) => !F.isSeen(fog, x.id) && !JOB.d1.plan.features.some((f) => f.site === x.id));
  assert.match(F.buildCheck(fog, dark.id, "relay"), /fog/);
  const d1 = play("d1", SOL.d1.best);
  assert.ok(d1.stats.foundAt.seam <= 3);
  assert.equal(F.seenSites(d1).size, F.boardSites(d1).length);
  // Mites: the best of Something in the Walls is never chewed twice; Sentries' is never chewed at all.
  assert.equal(play("d2", SOL.d2.best).stats.chewedTwice, 0);
  assert.ok(play("d2", SOL.d2.win).stats.chewed > 0, "the Mites do chew");
  const d3 = play("d3", SOL.d3.best);
  assert.equal(d3.stats.chewed, 0);
  assert.ok(Object.values(d3.nodes).some((n) => n.kind === "sentry"));
  // The Two Decks: links down both Shafts, and a Circuit that goes through both decks.
  const d4 = play("d4", SOL.d4.best);
  assert.ok(Object.keys(d4.nodes).some((x) => F.deckOf(x) === 1), "something built on the lower deck");
  assert.ok(F.topology(d4).circuits.some((c) => c.some((x) => F.deckOf(x) === 0) && c.some((x) => F.deckOf(x) === 1)));
  // The Mite Queen: Oil clears her Nest, and no part seizes.
  const q = play("d6a", SOL.d6a.best);
  assert.ok(q.stats.cleared.nest <= 6);
  assert.equal(q.stats.seized, 0);
  // The Echoing Vault: a Nexus on three turns.
  assert.ok(play("d6b", SOL.d6b.best).stats.nexusTurns >= 3);
  // The Unwinder: nothing chewed, and the Clockwork of Time.
  const u = play("d9", SOL.d9.best);
  assert.equal(u.stats.chewed, 0);
  assert.ok(u.inventions.some((i) => i.wonders?.includes("time")));
  // The Roots of the Regulator: two Wonders, one of them three folds deep.
  const g = play("dg", SOL.dg.best);
  assert.ok(new Set(g.inventions.flatMap((i) => i.wonders || [])).size >= 2);
  assert.ok(g.inventions.some((i) => i.wonders?.includes("dream")));
  // The Undercroft's boards have two decks only where the job says so.
  for (const job of JOBS.filter((j) => j.act === "undercroft")) {
    const st = F.newRun(jobPlan(job.id));
    assert.equal(F.onBoard(st, "u11"), !!job.plan.decks, job.id);
  }
});

test("the assist gives one more Stability, and costs no star", () => {
  for (const job of BOARDED) {
    const plan = jobPlan(job.id, { assist: true });
    assert.equal(F.newRun(plan).stability, (job.plan.stability ?? 3) + ASSIST);
    const st = play(job.id, SOL[job.id].best, { assist: true });
    assert.deepEqual(starsOf(st), [true, true, true], `${job.id} with the assist`);
  }
});

test("Guildmaster Pell's own replay finishes the Duel with the parts the game says he used", () => {
  const st = play(PELL.job, SOL[PELL.job].win);
  assert.equal(st.phase, "won");
  assert.equal(st.stats.peak, PELL.parts);
  assert.deepEqual(starsOf(st), [true, true, false], "matching him isn't beating him");
  assert.ok(play(PELL.job, SOL[PELL.job].best).stats.peak < PELL.parts);
});

test("the Belltower's stars mean what they say", () => {
  // The Bell Rope: the best meets the fourth beat on two chiming turns, the win on none.
  assert.ok(play("e1", SOL.e1.best).stats.beat4Turns >= 2);
  // Borrowed Time: the win rewinds once and still meets every goal; the best never does.
  const w = play("e2", SOL.e2.win);
  assert.equal(w.stats.rewinds, 1);
  assert.equal(play("e2", SOL.e2.best).stats.rewinds, 0);
  // Echoes: the best's two Echoes make a loop; the win's don't.
  const e = play("e3", SOL.e3.best);
  assert.ok(echoLoops(e).length > 0 && Object.values(e.nodes).filter((n) => n.kind === "echo").length >= 2);
  assert.equal(echoLoops(play("e3", SOL.e3.win)).length, 0);
  // Every Wonder: all four, and the last fold also the Heartspring only where a job asks.
  const all = play("e7", SOL.e7.best);
  const held = new Set(all.inventions.flatMap((i) => i.wonders || []));
  for (const w4 of ["life", "time", "ecosystem", "dream"]) assert.ok(held.has(w4), w4);
  assert.ok(!held.has("heart"), "Every Wonder doesn't make the Heartspring");
  // The Heartspring: folded, and its Core up the Belltower on the last turn.
  const g = play("eg", SOL.eg.best);
  assert.ok(g.inventions.some((i) => i.wonders?.includes("heart")));
  assert.ok(!play("eg", SOL.eg.win).inventions.some((i) => i.wonders?.includes("heart")));
  // The Belltower's boards are five by five.
  for (const job of BOARDED.filter((j) => j.act === "belltower")) assert.equal(F.boardOf(F.newRun(jobPlan(job.id))).rows, 5, job.id);
});

test("every job is well made: its sites, sources, terminals, goals, books and parts", () => {
  const ids = new Set();
  for (const job of JOBS) {
    assert.ok(!ids.has(job.id), `${job.id} is unique`);
    ids.add(job.id);
    assert.ok(TYPES[job.type], `${job.id} type`);
    assert.ok(CAST[job.client], `${job.id} client`);
    assert.ok(ACTS.some((a) => a.id === job.act && a.jobs.includes(job.id)));
    for (const line of [...job.before, ...job.after, ...Object.values(job.endings || {}).flat()]) assert.ok(CAST[line[0]] && line[1].length > 0, `${job.id} scene line`);
    assert.ok(job.letter.length > 20);
    for (const a of job.needs || []) assert.ok(JOB[a], `${job.id} follows ${a}`);
    // The Belltower (1.24.0): a Scene has no board and no stars, only a choice.
    if (job.type === "scene") {
      assert.ok(!job.plan && job.stars.length === 0 && job.choice.options.length >= 2, `${job.id} is a Scene with a choice`);
      continue;
    }
    assert.equal(job.stars.length, 2);
    if (job.endings) assert.deepEqual(Object.keys(job.endings).sort(), JOBS.find((j) => j.choice).choice.options.map((o) => o.id).sort(), `${job.id} has an ending for each choice`);
    const plan = job.plan;
    const sites = plan.features.map((f) => f.site);
    assert.equal(new Set(sites).size, sites.length, `${job.id}: one fixture a site`);
    const board = F.newRun(jobPlan(job.id));
    for (const f of plan.features) {
      assert.ok(F.onBoard(board, f.site), `${job.id} ${f.id} site is on its board`);
      if (f.kind === "shaft") {
        // The Undercroft (1.23.0): a Shaft joins a site on one deck to the same site on the other.
        assert.ok(plan.decks && F.onBoard(board, f.to) && F.deckOf(f.site) !== F.deckOf(f.to) && f.site.slice(1) === f.to.slice(1), `${job.id} ${f.id} is a Shaft between the decks`);
        assert.ok(!sites.includes(f.to), `${job.id} ${f.id}: nothing else at the Shaft's foot`);
      } else assert.ok(f.kind === "source" ? RES[f.res] : f.accepts.every((r) => RES[r]));
      if (f.nest) assert.ok(f.kind === "terminal" && f.accepts.includes("oil"), `${job.id} ${f.id}: a Nest takes Oil`);
      if (f.hidden) assert.ok(plan.fog, `${job.id} ${f.id}: only fog hides a fixture`);
    }
    for (const key of Object.keys(plan.unlocks || {})) assert.ok(UNLOCKABLE.includes(key) || CAMPAIGN_UNLOCKS.includes(key), `${job.id} unlocks ${key}`);
    for (const f of plan.features.filter((x) => x.boiler)) assert.ok(f.kind === "source" && f.res === "steam", `${job.id} ${f.id} is a Boiler of Steam`);
    for (const [id, p] of Object.entries(plan.pressure || {})) assert.ok(plan.features.some((f) => f.id === id && f.boiler) && p > 0 && p < BURST, `${job.id} starts ${id} under Pressure`);
    if (plan.noRelays) assert.match(job.letter, /Relay/, `${job.id} says there are no Relays`);
    for (const [site, n] of Object.entries(plan.prebuilt?.nodes || {})) {
      assert.ok(F.onBoard(board, site) && !sites.includes(site) && KINDS[n.kind], `${job.id} prebuilt ${site}`);
    }
    for (const l of plan.prebuilt?.links || []) {
      const at = (s) => plan.features.find((f) => f.site === s) || plan.prebuilt.nodes[s];
      assert.ok(at(l.from) && at(l.to), `${job.id} prebuilt link ${l.from}>${l.to}`);
    }
    const st = F.newRun(jobPlan(job.id));
    for (const [t, turn] of plan.turns.entries()) {
      assert.ok(turn.name && turn.text, `${job.id} turn ${t + 1} words`);
      for (const id of Object.keys(turn.supply)) assert.ok(plan.features.some((f) => f.id === id && f.kind === "source"), `${job.id} supply ${id}`);
      if (turn.event) {
        const e = turn.event;
        assert.ok(EVENTS[e.kind], `${job.id} turn ${t + 1} event`);
        if (e.at) assert.ok(plan.features.some((f) => f.id === e.at), `${job.id} turn ${t + 1} event at ${e.at}`);
        if (e.site) assert.ok(F.onBoard(board, e.site) && !sites.includes(e.site), `${job.id} turn ${t + 1} Fault at ${e.site}`);
        assert.deepEqual(F.cleanRun(JSON.parse(JSON.stringify(st)), planOf).plan.turns[t].event, e, `${job.id} turn ${t + 1} event survives a save`);
      }
      for (const g of turn.goals) {
        const f = plan.features.find((x) => x.id === g.at);
        if (g.wonder) {
          assert.ok(WONDERS[g.wonder], `${job.id} turn ${t + 1} Wonder goal`);
          assert.doesNotMatch(F.goalText(st, g), /undefined|NaN/);
          continue;
        }
        if (g.fold) continue;
        assert.ok(f && f.kind === "terminal" && f.accepts.includes(g.res) && f.from <= t + 1, `${job.id} turn ${t + 1} goal at ${g.at}`);
        // The Belltower (1.24.0): a goal on or by the fourth beat needs a turn that chimes.
        if (g.on || g.by > 3) assert.equal(turn.chime, true, `${job.id} turn ${t + 1}: the fourth beat chimes`);
        assert.doesNotMatch(F.goalText(st, g), /undefined|NaN/);
        if (g.rhythm) assert.equal(g.rhythm.length, 3);
        // Lantern Row (1.22.0): a Lamp's goals are for nights; a Fine goal
        // needs a Lens Grinder by then.
        if (f.night) assert.equal(turn.night, true, `${job.id} turn ${t + 1}: ${g.at} takes only at night`);
        if (g.fine) assert.ok((plan.unlocks?.lens ?? 99) <= t + 1, `${job.id} turn ${t + 1}: a Fine goal with a Lens Grinder`);
      }
      if (turn.night) assert.ok(plan.features.some((x) => x.night), `${job.id} turn ${t + 1}: a night has a Lamp to light`);
      // The Undercroft (1.23.0): a Mite walks from site to next-door site on one deck.
      for (const path of turn.mites || []) {
        assert.ok(path.length > 0 && path.every((x) => F.onBoard(board, x)), `${job.id} turn ${t + 1}: a Mite walks the board`);
        for (let i = 1; i < path.length; i++) assert.ok(F.NEIGHBOURS[path[i - 1]].includes(path[i]), `${job.id} turn ${t + 1}: ${path[i - 1]} to ${path[i]} is one step`);
        const nest = plan.features.find((x) => x.nest && x.site === path[0]);
        if (nest) assert.ok(nest.from <= t + 1, `${job.id} turn ${t + 1}: the Nest is there`);
      }
    }
    for (const b of plan.books || []) assert.ok(RES[b.res] && b.until <= plan.turns.length && b.n > 0, `${job.id} book`);
    if (job.type === "restoration") assert.ok(plan.budget > 0, `${job.id} has a budget`);
    if (plan.wear) assert.ok(plan.features.some((f) => f.res === "oil"), `${job.id}: Wear comes with Oil`);
    for (const f of plan.features.filter((x) => x.day)) assert.ok(f.kind === "source" && plan.turns.some((t) => t.night), `${job.id} ${f.id}: a Skylight goes dark some night`);
    if (plan.board) assert.ok(F.boardOf(board).cols >= 4 && F.boardOf(board).rows >= 4, `${job.id} board`);
  }
});

test("the map opens in order: the Prologue, then Brasswick; a branch needs one arm; a spur isn't needed", () => {
  const progress = {};
  assert.deepEqual(JOBS.filter((j) => isOpen(j.id, progress)).map((j) => j.id), ["p1"]);
  assert.equal(nextJob(progress), "p1");
  const order = [];
  for (let i = 0; i < 60; i++) {
    const id = nextJob(progress);
    if (!id) break;
    order.push(id);
    progress[id] = { stars: 1 };
  }
  assert.deepEqual(order, [
    "p1", "p2", "p3", "p4", "a1", "a2", "a3", "a4a", "a5", "a6", "a8", "a9", "ag",
    "b1", "b2", "b3", "b4", "b5a", "b6", "b8", "b9", "bg",
    "c1", "c2", "c3", "c4", "c5a", "c6", "c8", "c9", "cg",
    "d1", "d2", "d3", "d4", "d5", "d6a", "d7", "d9", "dg",
    "e1", "e2", "e3", "e4", "e5a", "e6", "e8", "eg",
  ], "the main line, one arm of each branch, and not the Trials");
  for (const id of ["a4b", "b5b", "c5b", "d6b", "e5b"]) assert.equal(isOpen(id, progress), true, `the other arm, ${id}, stays open to play`);
  for (const id of ["a7", "b7", "c7", "d8", "e7"]) assert.equal(isOpen(id, progress), true, `and so does the Trial ${id}`);
  assert.equal(isOpen("a5", { a4b: { stars: 1 } }), true, "either arm opens the Duel");
  assert.equal(isOpen("b6", { b5b: { stars: 1 } }), true, "and Magda's");
  assert.equal(isOpen("b1", { a9: { stars: 3 } }), false, "the Steamworks wait for the Market Clock");
  assert.equal(isOpen("c6", { c5b: { stars: 1 } }), true, "either arm opens Cassius's Duel");
  assert.equal(isOpen("c1", { b9: { stars: 3 } }), false, "Lantern Row waits for the Great Furnace");
  assert.equal(isOpen("d7", { d6b: { stars: 1 } }), true, "either arm opens Ines's Duel");
  assert.equal(isOpen("d1", { c9: { stars: 3 } }), false, "the Undercroft waits for the Lighthouse");
  assert.equal(isOpen("e6", { e5b: { stars: 1 } }), true, "either arm opens Pell's Duel");
  assert.equal(isOpen("e1", { d9: { stars: 3 } }), false, "the Belltower waits for the Root");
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

test("goals count in words: 2 Steam and 2 Alloy, but 2 Cells; and no fixture is called \"the The\"", () => {
  // 1.21.0 regression: a goal asked for "2 Steams to the Root Engine".
  const st = F.newRun(jobPlan("dg"));
  assert.equal(F.goalText(st, { at: "engine", res: "steam", n: 2, by: 3 }), "2 Steam to the Root Engine");
  assert.equal(F.goalText(st, { at: "clinic", res: "cell", n: 2, by: 3 }), "2 Cells to the Clinic");
  for (const res of ["matter", "alloy", "oil"]) assert.doesNotMatch(F.goalText(st, { at: "clinic", res, n: 3, by: 3 }), /s to/, res);
  // 1.23.0: a goal read "A Cell to the The Heart".
  for (const job of BOARDED) {
    const run = F.newRun(jobPlan(job.id));
    for (const turn of job.plan.turns) for (const g of turn.goals) assert.doesNotMatch(F.goalText(run, g), /the The /, `${job.id} ${g.at}`);
  }
});
