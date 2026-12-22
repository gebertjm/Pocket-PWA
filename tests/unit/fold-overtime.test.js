// Fold 1.10.0: Overtime (Insight buys a second change) and moving a part.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as F from "../../app/fold/sim.js";
import { SITES, UNLOCKABLE, TUTORIAL } from "../../app/fold/content.js";

const FEATURES = [
  { id: "well", kind: "source", res: "cell", site: "s00", from: 1, name: "Well" },
  { id: "spark", kind: "source", res: "charge", site: "s01", from: 1, name: "Spark" },
  { id: "quarry", kind: "source", res: "matter", site: "s02", from: 1, name: "Quarry" },
  { id: "flint", kind: "source", res: "charge", site: "s03", from: 1, name: "Flint" },
  { id: "engine", kind: "terminal", accepts: ["core"], site: "s30", from: 1, name: "Engine" },
  { id: "clinic", kind: "terminal", accepts: ["cell"], site: "s31", from: 1, name: "Clinic" },
  { id: "beacon", kind: "terminal", accepts: ["signal"], site: "s32", from: 1, name: "Beacon" },
  { id: "forge", kind: "terminal", accepts: ["charge"], site: "s33", from: 3, name: "Forge" },
];
const ALL = Object.fromEntries(UNLOCKABLE.map((k) => [k, 1]));
function plan({ supply = { well: 2, spark: 2, quarry: 2, flint: 2 }, turns = 4, goals = [] } = {}) {
  return {
    kind: "seeded", seed: 7, features: FEATURES, unlocks: ALL,
    turns: Array.from({ length: turns }, (_, i) => ({ name: `Turn ${i + 1}`, text: "", supply: { ...supply }, goals: goals[i] || [] })),
  };
}
function setUp(actions, p = plan()) {
  let st = { ...F.newRun(p), insight: 50 };
  for (const a of actions) {
    st = F.applyAction(st, a);
    st.acted = false;
    st.upgraded = false;
  }
  return st;
}
const at = (trace, res) => trace.delivered.filter((d) => d.res === res).map((d) => `${d.at}@${d.beat}`);
const MADE = "You've made this turn's change. Run the turn, or undo.";

// ---------- Overtime ----------

test("Overtime: after the turn's change, Insight buys one more change, once a turn", () => {
  let st = { ...F.newRun(plan()), insight: 30 };
  assert.equal(F.overtimeCheck(st), "Make this turn's change first.");
  st = F.build(st, "s11", "binder");
  assert.equal(F.buildCheck(st, "s12", "tuner"), MADE);
  assert.equal(F.overtimeCost(st), 6);
  assert.equal(F.overtimeCheck({ ...st, insight: 5 }), "Needs 6 Insight.");
  const before = st.insight;
  st = F.overtime(st);
  assert.equal(st.insight, before - 6);
  assert.equal(st.acted, false);
  assert.equal(F.buildCheck(st, "s12", "tuner"), null);
  // Overtime before the second change is made: no third.
  assert.equal(F.overtimeCheck(st), "You've bought Overtime this turn.");
  st = F.build(st, "s12", "tuner");
  assert.equal(F.buildCheck(st, "s13", "relay"), null, "Relays are still free");
  assert.equal(F.expandCheck(st), MADE);
  assert.equal(F.overtimeCheck(st), "You've bought Overtime this turn.");
  // The next turn it can be bought again, for more.
  st = F.runTurn(st).state;
  assert.equal(st.overtime, false);
  assert.equal(F.overtimeCheck(st), "Make this turn's change first.");
  st = F.applyAction(st, ["build", "s20", "relay"]);
  st = F.applyAction(st, ["build", "s21", "splitter"]);
  assert.equal(F.overtimeCost(st), 9);
  st = F.applyAction(st, ["overtime"]);
  assert.equal(F.overtimeCost(st), 12);
  assert.equal(st.overtimes, 2);
});

test("Overtime: any change can be the second (a fold, an install, Expand), and it isn't offered once the run is over", () => {
  let st = setUp([
    ["build", "s11", "binder"], ["build", "s21", "tuner"],
    ["link", "s01", "s11"], ["link", "s02", "s11"], ["link", "s11", "s21"], ["link", "s21", "s32"],
  ]);
  st = F.runTurn(st).state;
  st = F.expand(st);
  st = F.overtime(st);
  const r = F.fold(st, ["s11", "s21"]);
  assert.equal(r.state.acted, true);
  assert.equal(r.state.slots, 7);
  assert.equal(F.recipeText(r.invention), "Charge + Matter → Signal");
  const done = { ...r.state, phase: "won", acted: true };
  assert.equal(F.overtimeCheck(done), "This run is over.");
});

test("two folds in one turn: the deeper one meets a fold goal", () => {
  const p = plan({ turns: 5, goals: [[], [], [], [{ fold: 2, n: 1, by: 3, must: false, reward: 3 }]] });
  // Turn 1: two Binder and Tuner pairs; fold the first into a Signal Loom.
  // Turn 3: a Separator from the Well feeds the Loom too.
  let run = setUp([
    ["build", "s11", "binder"], ["build", "s21", "tuner"],
    ["link", "s01", "s11"], ["link", "s02", "s11"], ["link", "s11", "s21"], ["link", "s21", "s32"],
    ["build", "s12", "binder"], ["build", "s22", "tuner"],
    ["link", "s03", "s12"], ["link", "s02", "s12"], ["link", "s12", "s22"], ["link", "s22", "s32"],
  ], p);
  run = F.runTurn(run).state;
  run = F.fold(run, ["s11", "s21"]).state;
  run = F.runTurn(run).state;
  for (const a of [["build", "s10", "splitter"], ["link", "s00", "s10"], ["link", "s10", "s11"]]) run = F.applyAction(run, a);
  run = F.runTurn(run).state;
  assert.equal(run.turn, 4);
  run = { ...run, insight: 50 };
  // The deep fold first, then Overtime and the shallow one.
  const deep = F.fold(run, ["s11", "s10"]);
  assert.equal(F.depthOf(deep.state, deep.invention), 2);
  assert.equal(deep.state.folded, 2);
  const both = F.fold(F.overtime(deep.state), ["s12", "s22"]);
  assert.equal(F.depthOf(both.state, both.invention), 1);
  assert.equal(both.state.folded, 2);
  assert.deepEqual(F.runTurn(both.state).met, [true]);
});

test("Overtime survives a save, and junk in it doesn't", () => {
  let st = F.overtime(F.build({ ...F.newRun(plan()), insight: 30 }, "s11", "binder"));
  const back = F.cleanRun(JSON.parse(JSON.stringify(st)));
  assert.equal(back.overtime, true);
  assert.equal(back.overtimes, 1);
  assert.equal(back.acted, false);
  const junk = F.cleanRun({ ...JSON.parse(JSON.stringify(st)), overtime: "yes", overtimes: -4 });
  assert.equal(junk.overtime, false);
  assert.equal(junk.overtimes, 0);
  // A run saved before 1.10.0 has neither.
  const old = JSON.parse(JSON.stringify(F.newRun(TUTORIAL)));
  delete old.overtime;
  delete old.overtimes;
  assert.equal(F.overtimeCost(F.cleanRun(old)), 6);
});

// ---------- Moving a part ----------

test("moving a part costs ◆1, isn't the turn's change, and keeps its links with their upgrades and filters", () => {
  let st = setUp([
    ["build", "s11", "binder"], ["build", "s21", "tuner"],
    ["link", "s01", "s11"], ["link", "s02", "s11"], ["link", "s11", "s21"], ["link", "s21", "s32"],
    ["upgrade", "s01", "s11", "reinforced"], ["filter", "s11", "s21", "cell"], ["upgrade", "s11", "s21", "instant"],
  ]);
  st = { ...F.build(st, "s13", "relay"), acted: true, insight: 9 };
  const before = F.execute(st);
  const moved = F.move(st, "s11", "s12");
  assert.equal(F.MOVE_COST, 1);
  assert.equal(moved.insight, 8);
  assert.equal(moved.acted, true);
  assert.equal(moved.nodes.s11, undefined);
  assert.deepEqual(moved.nodes.s12, st.nodes.s11);
  assert.deepEqual(moved.links, [
    { from: "s01", to: "s12", filter: null, up: "reinforced" },
    { from: "s02", to: "s12", filter: null, up: null },
    { from: "s12", to: "s21", filter: "cell", up: "instant" },
    { from: "s21", to: "s32", filter: null, up: null },
  ]);
  assert.deepEqual(at(F.execute(moved), "signal"), at(before, "signal"));
  // The order a part sends in is kept too.
  assert.deepEqual(moved.links.map((l) => l.from), st.links.map((l) => l.from === "s11" ? "s12" : l.from));
});

test("a moved part keeps what it holds, what its Capacitive links kept, a Catalyst's Signal, and its claim to be folded", () => {
  const p = plan({ supply: { well: 2, spark: 5, quarry: 2, flint: 0 } });
  let st = setUp([
    ["build", "s10", "reservoir"], ["link", "s00", "s10"],
    ["build", "s13", "relay"], ["link", "s01", "s13"], ["link", "s13", "s31"], ["upgrade", "s13", "s31", "capacitive"],
    ["build", "s11", "binder"], ["build", "s21", "tuner"],
    ["link", "s01", "s11"], ["link", "s02", "s11"], ["link", "s11", "s21"], ["link", "s21", "s32"],
  ], p);
  st = F.runTurn(st).state;
  assert.deepEqual(st.held.s10, ["cell", "cell"]);
  assert.deepEqual(Object.keys(st.charged), ["s13>s31"]);
  let moved = F.move(F.move(st, "s10", "s20"), "s13", "s23");
  assert.deepEqual(moved.held, { s20: ["cell", "cell"] });
  assert.deepEqual(moved.charged, { "s23>s31": st.charged["s13>s31"] });
  // It can still be folded with the part it worked with, from its new site.
  moved = F.move(moved, "s21", "s22");
  const r = F.foldPlan(moved, ["s11", "s22"]);
  assert.ok(r.ok, r.reason);
  assert.equal(F.recipeText(r.recipe), "Charge + Matter → Signal");
  // A Catalyst keeps its Signal; its new neighbours are the ones it helps.
  const primed = setUp([["build", "s12", "catalyst"]], p);
  primed.nodes.s12.primed = true;
  const there = F.move(primed, "s12", "s20");
  assert.equal(there.nodes.s20.primed, true);
  assert.ok(F.NEIGHBOURS.s20.includes("s10") && !F.NEIGHBOURS.s20.includes("s13"));
});

test("a part can only move to an empty site that no fixture holds, now or later", () => {
  const st = setUp([["build", "s11", "binder"], ["build", "s12", "tuner"]]);
  assert.equal(F.moveCheck(st, "s11", "s12"), "That site is taken.");
  assert.equal(F.moveCheck(st, "s11", "s31"), "Nothing can stand there.");
  assert.equal(F.moveCheck(st, "s11", "s33"), "Nothing can stand there.", "the Forge's site, before it arrives");
  assert.equal(F.moveCheck(st, "s11", "s11"), "It's there already.");
  assert.equal(F.moveCheck(st, "s20", "s21"), "Nothing to move.");
  assert.equal(F.moveCheck(st, "s01", "s21"), "Nothing to move.");
  assert.equal(F.moveCheck({ ...st, phase: "lost" }, "s11", "s21"), "This run is over.");
  assert.throws(() => F.move(st, "s11", "s12"), /taken/);
  // It costs Insight, so with none left nothing moves.
  assert.equal(F.moveCheck({ ...st, insight: 0 }, "s11", "s21"), "Needs 1 Insight.");
  assert.equal(F.moveCheck({ ...st, insight: 1 }, "s11", "s21"), null);
});

test("property: moving parts around (without a Catalyst) never changes what a network delivers", () => {
  let seed = 11;
  const rand = (n) => ((seed = (seed * 1103515245 + 12345) % 2147483648) % n);
  const KINDS = ["binder", "tuner", "splitter", "relay", "reservoir", "synchronizer"];
  const middle = SITES.filter((s) => s.r === 1 || s.r === 2).map((s) => s.id);
  const sources = ["s00", "s01", "s02", "s03"];
  const terms = ["s30", "s31", "s32"];
  for (let n = 0; n < 60; n++) {
    let st = { ...F.newRun(plan()), insight: 99 };
    const parts = [];
    for (let k = 0; k < 4; k++) {
      const site = middle.filter((s) => !st.nodes[s])[rand(6)];
      if (!site) continue;
      try { st = { ...F.build(st, site, KINDS[rand(KINDS.length)]), acted: false }; parts.push(site); } catch { /* full */ }
    }
    for (let k = 0; k < 9; k++) {
      const from = rand(3) ? parts[rand(parts.length)] : sources[rand(4)];
      const to = rand(3) ? parts[rand(parts.length)] : terms[rand(3)];
      if (!F.linkCheck(st, from, to)) st = F.addLink(st, from, to);
    }
    const before = F.execute(st).delivered.map((d) => `${d.at}:${d.res}:${d.beat}`).sort();
    let moved = st;
    for (const site of parts) {
      const to = middle.filter((s) => !moved.nodes[s])[rand(3)];
      if (to && !F.moveCheck(moved, site, to)) moved = F.move(moved, site, to);
    }
    const after = F.execute(moved).delivered.map((d) => `${d.at}:${d.res}:${d.beat}`).sort();
    assert.deepEqual(after, before, `network ${n}`);
  }
});
