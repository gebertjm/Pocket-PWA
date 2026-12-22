// Fold: seeded runs. Every seed makes a valid plan, and every plan is won by
// the ghost engineer whose play set its goals.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as F from "../../app/fold/sim.js";
import { generate, generateRun, playPlan, STYLES, seedCode, parseSeed, rng, MIN_TURNS, MAX_RUN, SEED_LIMIT } from "../../app/fold/gen.js";
import { SITE, SLOTS, EVENTS, BEATS, TUTORIAL, UNLOCKABLE, TOPOLOGY } from "../../app/fold/content.js";

const SEEDS = Array.from({ length: 160 }, (_, i) => (i * 2654435761) % SEED_LIMIT);
const MAJOR = new Set(["build", "install", "fold", "expand"]);
const runs = new Map(SEEDS.map((s) => [s, generate(s)]));

test("seeds read as six letters and digits, and back", () => {
  for (const s of [0, 1, 31, 32, 123456789, SEED_LIMIT - 1]) assert.equal(parseSeed(seedCode(s)), s);
  assert.match(seedCode(987654), /^[2-9A-HJ-NP-Z]{6}$/);
  assert.equal(parseSeed(" k7m2qx ".replace("x", "X")), parseSeed("K7M2QX"));
  assert.equal(parseSeed("O0I1AB"), null);
  assert.equal(parseSeed(""), null);
  const a = rng(5);
  const b = rng(5);
  assert.deepEqual([a.next(), a.int(10), a.next()], [b.next(), b.int(10), b.next()]);
});

test("the same seed always makes the same run", () => {
  assert.deepEqual(generateRun(424242), generateRun(424242));
  assert.notDeepEqual(generateRun(424242).features, generateRun(424243).features);
});

test("every plan is well formed: 12 to 20 turns, sources on top, terminals below, goals on live terminals", () => {
  for (const [seed, { plan }] of runs) {
    const L = plan.turns.length;
    assert.ok(L >= MIN_TURNS && L <= MAX_RUN, `${seed}: ${L} turns`);
    assert.deepEqual(F.cleanPlan(JSON.parse(JSON.stringify(plan))), plan, `${seed}: survives a save`);
    assert.equal(new Set(plan.features.map((f) => f.site)).size, plan.features.length);
    for (const f of plan.features) assert.equal(SITE[f.site].r, f.kind === "source" ? 0 : 3);
    assert.ok(plan.features.some((f) => f.kind === "source" && f.res === "charge" && f.from === 1));
    assert.ok(plan.features.some((f) => f.kind === "source" && f.res === "matter" && f.from === 1));
    plan.turns.forEach((t, i) => {
      for (const id of Object.keys(t.supply)) assert.ok(plan.features.find((f) => f.id === id).from <= i + 1);
      for (const g of t.goals) {
        if (g.fold) {
          assert.ok(g.fold === 2 && !g.must && g.n === 1, `${seed} turn ${i + 1}: a fold goal is optional`);
          continue;
        }
        if (g.pair) {
          assert.ok(g.pair[0] !== g.pair[1] && !g.must && g.n >= 1 && g.n <= 2 && !t.grand, `${seed} turn ${i + 1}: a same-beat goal is optional, for two products`);
          continue;
        }
        if (g.keep) {
          // Kept up: the same delivery on each of its turns, paying on the last.
          const { from, k, of } = g.keep;
          assert.equal(from + k - 1, i + 1);
          assert.ok(!g.must && g.reward === (k === of ? 3 : 0), `${seed} turn ${i + 1}: a kept-up goal pays on its last turn`);
          for (let j = 1; j <= of; j++) {
            assert.ok(plan.turns[from + j - 2].goals.some((x) => x.keep?.from === from && x.keep.k === j && x.at === g.at && x.res === g.res && x.n === g.n), `${seed}: kept-up goal ${j} of ${of}`);
            assert.ok(!plan.turns[from + j - 2].grand);
          }
        }
        if (g.topo) {
          assert.ok(TOPOLOGY[g.topo] && !g.must && g.n === 1 && plan.unlocks[g.topo] <= i + 1, `${seed} turn ${i + 1}: a topology goal is optional, once it's unlocked`);
          assert.ok(!t.grand, `${seed}: the Grand Work asks for no shape`);
          continue;
        }
        const f = plan.features.find((x) => x.id === g.at);
        assert.ok(f.kind === "terminal" && f.accepts.includes(g.res) && f.from <= i + 1, `${seed} turn ${i + 1}`);
        assert.ok(g.by >= 1 && g.by <= BEATS && g.n >= 1);
      }
      assert.ok(t.name && t.text, `${seed} turn ${i + 1} has words`);
      if (t.event) {
        assert.ok(EVENTS[t.event.kind]);
        assert.ok(i >= 2 && !t.grand, "no events on the first two turns or the Grand Work");
        assert.ok(!plan.turns[i - 1].event, "never two events in a row");
        if (t.event.kind === "drought") assert.equal(t.supply[t.event.at], 0);
        if (t.event.kind === "lull") assert.ok(t.goals.every((g) => !g.must));
        if (t.event.kind === "rush") assert.ok(t.goals.some((g) => g.at === t.event.at && g.by < BEATS));
      }
    });
    const grand = plan.turns[L - 1];
    assert.equal(grand.grand, true);
    // A long run's Grand Work is its last two turns; the first asks for less.
    assert.deepEqual(plan.turns.map((x, i) => (x.grand ? i + 1 : 0)).filter(Boolean), L >= 15 ? [L - 1, L] : [L], `${seed}: the Grand Work's turns`);
    // The Grand Work: most of everything the ghost made, must; all of it, optional.
    const must = grand.goals.filter((g) => g.must);
    assert.ok(must.length >= 2, `${seed}: the Grand Work asks for everything`);
    for (const g of grand.goals.filter((x) => !x.must)) assert.ok(must.some((m) => m.at === g.at && m.res === g.res && m.n < g.n), `${seed}: an optional Grand Work goal asks for more`);
    assert.deepEqual(plan.turns[0].goals.map((g) => [g.res, g.n, g.must]).slice(0, 1), [["cell", 1, true]]);
  }
});

test("depth: new parts and upgrades arrive over the run, Cores are wanted, and the ghost folds an invention of an invention", () => {
  let grandCore = 0;
  let foldGoal = 0;
  for (const [seed, { plan, witness }] of runs) {
    const L = plan.turns.length;
    assert.deepEqual(Object.keys(plan.unlocks).sort(), [...UNLOCKABLE].sort(), `${seed}: every unlock is scheduled`);
    for (const t of Object.values(plan.unlocks)) assert.ok(t >= 2 && t < L, `${seed}: unlocks after turn 1 and before the end`);
    const core = plan.features.find((f) => f.kind === "terminal" && f.accepts.includes("core"));
    assert.ok(core, `${seed}: a terminal wants Cores`);
    assert.ok(plan.unlocks.synchronizer <= core.from - 2 && plan.unlocks.insulated <= core.from - 2, `${seed}: the forecast shows the Synchronizer coming in time`);
    if (plan.turns[L - 1].goals.some((g) => g.res === "core")) grandCore++;
    if (plan.turns.some((t) => t.goals.some((g) => g.fold === 2))) foldGoal++;
    // The ghost folds a Synchronizer line into one part, deeper than the Loom it holds.
    let st = F.newRun(plan);
    let deepest = 0;
    witness.forEach((actions) => {
      st = actions.reduce(F.applyAction, st);
      deepest = Math.max(deepest, st.folded);
      st = F.runTurn(st).state;
    });
    if (plan.turns.some((t) => t.goals.some((g) => g.fold))) assert.ok(deepest >= 2, `${seed}`);
  }
  assert.ok(grandCore >= runs.size * 0.9, `most Grand Works want Cores (${grandCore}/${runs.size})`);
  assert.ok(foldGoal >= runs.size * 0.9, `most runs ask for a fold of a fold (${foldGoal}/${runs.size})`);
});

test("every run can be won: replaying the ghost's actions meets every goal, one change a turn", () => {
  for (const [seed, { plan, witness }] of runs) {
    let st = F.newRun(plan);
    witness.forEach((actions, i) => {
      assert.ok(actions.filter((a) => MAJOR.has(a[0])).length <= 1, `${seed} turn ${i + 1}: one change`);
      assert.ok(actions.filter((a) => a[0] === "upgrade").length <= 1, `${seed} turn ${i + 1}: one upgrade`);
      st = actions.reduce(F.applyAction, st);
      const r = F.runTurn(st);
      assert.ok(r.met.every(Boolean), `${seed} turn ${i + 1}: ${JSON.stringify(plan.turns[i].goals)}`);
      st = r.state;
    });
    assert.equal(st.phase, "won", `${seed}`);
    assert.equal(st.stability, 3);
  }
});

test("demand rises over a run: the last third asks for far more than the first", () => {
  let early = 0;
  let late = 0;
  let folds = 0;
  for (const { plan, witness } of runs.values()) {
    const L = plan.turns.length;
    const must = (t) => t.goals.filter((g) => g.must).reduce((n, g) => n + g.n, 0);
    early += plan.turns.slice(0, Math.floor(L / 3)).reduce((n, t) => n + must(t), 0) / Math.floor(L / 3);
    late += plan.turns.slice(L - Math.floor(L / 3)).reduce((n, t) => n + must(t), 0) / Math.floor(L / 3);
    folds += witness.flat().filter((a) => a[0] === "fold").length;
  }
  assert.ok(late > early * 3, `late ${late.toFixed(1)} vs early ${early.toFixed(1)}`);
  assert.ok(folds >= runs.size, "the ghost folds at least once a run on average");
});

test("windfall and respite act as their turn begins", () => {
  const plan = JSON.parse(JSON.stringify(generateRun(99)));
  plan.turns[1].event = { kind: "windfall" };
  plan.turns[2].event = { kind: "respite" };
  let st = { ...F.newRun(plan), stability: 2 };
  plan.turns[0].goals = [];
  st = { ...st, plan };
  const a = F.runTurn(st).state;
  assert.equal(a.turn, 2);
  assert.equal(a.insight, st.insight + 2);
  const b = F.runTurn(a).state;
  assert.equal(b.stability, Math.min(3, a.stability - b.log.at(-1).loss + 1));
});

test("Expand makes room for one more part, at a rising cost, as the turn's change", () => {
  let st = { ...F.newRun(), insight: 20 };
  assert.equal(F.expandCost(st), 3);
  st = F.expand(st);
  assert.equal(st.slots, SLOTS + 1);
  assert.equal(st.insight, 17);
  assert.match(F.expandCheck(st), /this turn's change/);
  st = F.expand({ ...st, acted: false });
  assert.equal(st.insight, 12);
  st = F.expand({ ...st, acted: false });
  assert.match(F.expandCheck({ ...st, acted: false }), /can't grow past 9/);
  assert.match(F.expandCheck({ ...F.newRun(), insight: 2 }), /Needs 3 Insight/);
});

test("saves: a 1.6.0 run (no plan) becomes the tutorial; a seeded run round-trips; a broken plan is dropped", () => {
  const old = F.newRun();
  delete old.plan;
  delete old.slots;
  const migrated = F.cleanRun(JSON.parse(JSON.stringify(old)));
  assert.deepEqual(migrated.plan, JSON.parse(JSON.stringify(TUTORIAL)));
  assert.equal(migrated.slots, SLOTS);

  const { plan, witness } = generate(31337);
  let st = F.newRun(plan);
  for (let i = 0; i < 6; i++) st = F.runTurn(witness[i].reduce(F.applyAction, st)).state;
  st = F.expand({ ...st, insight: 50 });
  assert.deepEqual(F.cleanRun(JSON.parse(JSON.stringify(st))), st);

  assert.equal(F.cleanRun({ ...st, plan: { ...plan, kind: "weird" } }), null);
  assert.equal(F.cleanRun({ ...st, plan: { ...plan, turns: [] } }), null);
  const clash = JSON.parse(JSON.stringify(plan));
  clash.features[1].site = clash.features[0].site;
  assert.equal(F.cleanRun({ ...st, plan: clash }), null);
  // A tutorial save always uses the tutorial as the code has it now.
  assert.deepEqual(F.cleanRun({ ...F.newRun(), plan: { kind: "tutorial", turns: [] } }).plan, JSON.parse(JSON.stringify(TUTORIAL)));
});

// scripts/fold-styles.mjs measures this on 200 seeds (docs/FOLD_BALANCE.md);
// this is the floor that keeps a change from quietly ruining a style.
test("every build style can win: each wins at least half of the runs, whose goals the Adaptive Engineer set", () => {
  const sample = SEEDS;
  for (const style of Object.keys(STYLES)) {
    const won = sample.filter((seed) => playPlan(runs.get(seed).plan, style, seed ^ 0x5bd1e995).state.phase === "won").length;
    assert.ok(won >= sample.length / 2, `${STYLES[style].name} won ${won} of ${sample.length}`);
  }
});
