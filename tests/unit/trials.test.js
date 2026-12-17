// Loom trials: each matches its node on the Loom, and every par, exit and
// Charm par has a replay that proves it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { TRIALS, ERA_ONE_TRIALS, trialById } from "../../app/lattice/trials.js";
import { LOOM } from "../../app/lattice/loom-map.js";
import { parseLevel, runScript, starsFor, parFor, CHARMS } from "../../app/lattice/sim.js";
import { TRIAL_SOLUTIONS } from "./trial-solutions.js";

const loomTrials = Object.entries(LOOM.nodes).filter(([, n]) => n.kind === "trial");

test("there is one trial for each trial node on the Loom, with the same name", () => {
  assert.equal(TRIALS.length, loomTrials.length);
  assert.equal(new Set(TRIALS.map((t) => t.id)).size, TRIALS.length);
  for (const [id, node] of loomTrials) {
    const t = trialById(id);
    assert.ok(t, `no trial for ${id}`);
    assert.equal(t.name, node.name, id);
  }
});

test("each trial's warden exits are the exits its Loom node opens", () => {
  for (const [id, node] of loomTrials) {
    const level = parseLevel(trialById(id));
    const exits = level.exits.map((x) => x.exit).sort();
    if (node.seal) {
      assert.deepEqual(exits, [], `${id} is a Warden trial: one Warden, no named exit`);
      assert.equal(level.warden.exit ?? null, null);
    } else {
      assert.deepEqual(exits, [...(node.exits || [])].sort(), id);
    }
  }
});

test("Charm pars name real Charms and are lower than the plain par", () => {
  for (const t of ERA_ONE_TRIALS) {
    for (const [c, p] of Object.entries(t.pars || {})) {
      assert.ok(CHARMS.includes(c), `${t.id}: ${c}`);
      assert.ok(p < t.par, `${t.id}: ${c} par ${p} is not below ${t.par}`);
    }
  }
});

test("every era I trial has a replay that wins in par, and a longer one that takes the relic", () => {
  for (const t of ERA_ONE_TRIALS) {
    const level = parseLevel(t);
    const sol = TRIAL_SOLUTIONS[t.id];
    assert.ok(sol, `${t.id} has no replays`);
    const s = runScript(level, sol.target);
    assert.ok(s.won, `${t.id} target replay doesn't win`);
    assert.ok(s.steps <= t.par, `${t.id}: ${s.steps} steps, par ${t.par}`);
    const r = runScript(level, sol.relic);
    assert.ok(r.won && r.relic, `${t.id} relic replay`);
    assert.ok(r.steps > t.par, `${t.id}: the relic is on a par route`);
    assert.equal(starsFor(level, r), 2);
  }
});

test("every exit of every era I trial can be taken", () => {
  for (const t of ERA_ONE_TRIALS) {
    const level = parseLevel(t);
    for (const { exit } of level.exits) {
      const s = runScript(level, TRIAL_SOLUTIONS[t.id].exits[exit]);
      assert.ok(s.won, `${t.id} exit ${exit} replay doesn't win`);
      assert.equal(s.exit, exit, `${t.id} replay leaves by ${s.exit}, not ${exit}`);
    }
  }
});

test("every era I Charm par has a replay that wins with that Charm, in that par", () => {
  for (const t of ERA_ONE_TRIALS) {
    const level = parseLevel(t);
    for (const [charm, p] of Object.entries(t.pars || {})) {
      const s = runScript(level, TRIAL_SOLUTIONS[t.id].charms[charm], { charm });
      assert.ok(s.won, `${t.id} with ${charm} doesn't win`);
      assert.ok(s.steps <= p, `${t.id} with ${charm}: ${s.steps} steps, par ${p}`);
      assert.equal(parFor(level, charm), p);
      assert.equal(starsFor(level, s), 2 + (s.relic ? 1 : 0));
    }
  }
});
