// Fold 1.11.0: topology. Triads, Circuits, the Nexus and Redundancy come
// from the links between parts, never from where the parts stand.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as F from "../../app/fold/sim.js";
import { UNLOCKABLE, TOPOLOGY_IDS, TUTORIAL } from "../../app/fold/content.js";

const FEATURES = [
  { id: "spring", kind: "source", res: "cell", site: "s00", from: 1, name: "Spring" },
  { id: "spark", kind: "source", res: "charge", site: "s01", from: 1, name: "Spark" },
  { id: "quarry", kind: "source", res: "matter", site: "s02", from: 1, name: "Quarry" },
  { id: "flint", kind: "source", res: "charge", site: "s03", from: 1, name: "Flint" },
  { id: "engine", kind: "terminal", accepts: ["core"], site: "s30", from: 1, name: "Engine" },
  { id: "clinic", kind: "terminal", accepts: ["cell"], site: "s31", from: 1, name: "Clinic" },
  { id: "beacon", kind: "terminal", accepts: ["signal"], site: "s32", from: 1, name: "Beacon" },
  { id: "forge", kind: "terminal", accepts: ["charge"], site: "s33", from: 1, name: "Forge" },
];
const ALL = Object.fromEntries(UNLOCKABLE.map((k) => [k, 1]));
const NONE = Object.fromEntries(UNLOCKABLE.filter((k) => !TOPOLOGY_IDS.includes(k)).map((k) => [k, 1]));
function plan({ supply = { spring: 2, spark: 2, quarry: 2, flint: 0 }, turns = 3, unlocks = ALL, goals = [] } = {}) {
  return {
    kind: "seeded", seed: 7, features: FEATURES, unlocks,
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
const opsAt = (trace, site) => trace.ops.filter((o) => o.site === site).map((o) => o.beat);
const at = (trace, res) => trace.delivered.filter((d) => d.res === res).map((d) => d.beat);

// ---------- Triad ----------

// A Binder fed only Charge, a Tuner the Quarry's Matter waits in, and a
// Separator, each linked to the other two.
const TRIAD = [
  ["build", "s11", "binder"], ["build", "s12", "tuner"], ["build", "s21", "splitter"],
  ["link", "s01", "s11"], ["link", "s02", "s12"],
  ["link", "s11", "s12"], ["link", "s12", "s21"], ["link", "s11", "s21"], ["link", "s12", "s32"], ["first", "s12", "s32"],
];

test("Triad: three different parts that make things, each linked to the other two, work on what waits in any of them", () => {
  const p = plan({ supply: { spring: 0, spark: 2, quarry: 2, flint: 0 } });
  const st = setUp(TRIAD, p);
  assert.deepEqual(F.topology(st).triads, [["s11", "s12", "s21"]]);
  const tr = F.execute(st);
  assert.deepEqual(tr.topo.triads, [["s11", "s12", "s21"]]);
  // The Binder uses the Matter waiting in the Tuner, and the Tuner the Cell.
  assert.deepEqual(opsAt(tr, "s11"), [1, 2]);
  assert.deepEqual(at(tr, "signal"), [3]);
  // Not yet unlocked, the Binder never gets its Matter.
  const before = setUp(TRIAD, plan({ supply: { spring: 0, spark: 2, quarry: 2, flint: 0 }, unlocks: NONE }));
  assert.deepEqual(F.topology(before).triads, []);
  assert.deepEqual(opsAt(F.execute(before), "s11"), []);
});

test("Triad: the three must be different, must make things, and must all be linked", () => {
  // Three Binders: not three technologies.
  const same = setUp([
    ["build", "s11", "binder"], ["build", "s12", "binder"], ["build", "s21", "binder"],
    ["link", "s11", "s12"], ["link", "s12", "s21"], ["link", "s11", "s21"],
  ]);
  assert.deepEqual(F.topology(same).triads, []);
  // A Relay doesn't make things.
  const relay = setUp([
    ["build", "s11", "binder"], ["build", "s12", "tuner"], ["build", "s21", "relay"],
    ["link", "s11", "s12"], ["link", "s12", "s21"], ["link", "s11", "s21"],
  ]);
  assert.deepEqual(F.topology(relay).triads, []);
  // Two links of three: no Triad; the third makes one.
  const two = setUp(TRIAD.filter((a) => !(a[1] === "s11" && a[2] === "s21")));
  assert.deepEqual(F.topology(two).triads, []);
  // Inventions are each their own technology: an invention, a Binder and a
  // Tuner make a Triad.
  let st = setUp([
    ["build", "s11", "binder"], ["build", "s21", "tuner"],
    ["link", "s01", "s11"], ["link", "s02", "s11"], ["link", "s11", "s21"], ["link", "s21", "s32"],
  ]);
  st = { ...F.fold(F.runTurn(st).state, ["s11", "s21"]).state, insight: 50, acted: false };
  for (const a of [["unlink", "s11", "s32"], ["build", "s12", "binder"], ["build", "s22", "tuner"], ["link", "s11", "s12"], ["link", "s12", "s22"], ["link", "s11", "s22"]]) {
    st = { ...F.applyAction(st, a), acted: false };
  }
  assert.deepEqual(F.topology(st).triads, [["s11", "s12", "s22"]]);
});

// ---------- Circuit ----------

test("Circuit: two parts that make things in a closed loop keep what's left inside, up to two each, for next turn", () => {
  const p = plan({ supply: { spring: 0, spark: 4, quarry: 4, flint: 0 } });
  // A Binder and a Separator joined by a Two-way link: Cells one way,
  // Charge and Matter back.
  const base = [
    ["build", "s11", "binder"], ["build", "s12", "splitter"],
    ["link", "s01", "s11"], ["link", "s02", "s11"], ["link", "s11", "s12"],
  ];
  const open = setUp(base, p);
  assert.deepEqual(F.topology(open).circuits, []);
  assert.deepEqual(F.runTurn(open).state.held, {});
  const loop = setUp([...base, ["upgrade", "s11", "s12", "twoway"]], p);
  assert.deepEqual(F.topology(loop).circuits, [["s11", "s12"]]);
  const next = F.runTurn(loop).state;
  assert.ok(next.held.s11?.length > 0 && next.held.s11.length <= 2, JSON.stringify(next.held));
  assert.ok(Object.values(next.held).every((list) => list.length <= 2));
  // What was kept is there at the start of the next turn.
  const start = F.execute(next).frames[0].hold;
  assert.equal(start.s11.length, next.held.s11.length);
  // A save keeps it.
  assert.deepEqual(F.cleanRun(JSON.parse(JSON.stringify(next))).held, next.held);
});

test("Circuit: a loop through a Relay counts, but the Relay keeps nothing, and one part that makes things isn't enough", () => {
  const p = plan({ supply: { spring: 0, spark: 4, quarry: 4, flint: 0 } });
  const loop = setUp([
    ["build", "s11", "binder"], ["build", "s12", "relay"], ["build", "s21", "tuner"],
    ["link", "s01", "s11"], ["link", "s02", "s11"], ["link", "s11", "s12"], ["link", "s12", "s21"], ["link", "s21", "s11"],
  ], p);
  assert.deepEqual(F.topology(loop).circuits, [["s11", "s12", "s21"]]);
  assert.equal(F.runTurn(loop).state.held.s12, undefined);
  const lone = setUp([
    ["build", "s11", "binder"], ["build", "s12", "relay"], ["build", "s21", "relay"],
    ["link", "s11", "s12"], ["link", "s12", "s21"], ["link", "s21", "s11"],
  ], p);
  assert.deepEqual(F.topology(lone).circuits, []);
});

// ---------- Nexus ----------

// A Synchronizer: its Cell straight from the Spring, its Signal from a
// Binder and a Tuner fed by the Spark and the Quarry. Two Cells come in a
// beat (a Reinforced link), so a backlog builds.
const NEXUS = [
  ["build", "s11", "binder"], ["build", "s21", "tuner"], ["build", "s22", "synchronizer"],
  ["link", "s01", "s11"], ["link", "s02", "s11"], ["link", "s11", "s21"], ["link", "s21", "s22"],
  ["link", "s00", "s22"], ["link", "s22", "s30"], ["upgrade", "s22", "s30", "insulated"],
];

test("Nexus: work drawing on a Charge, a Matter and a Cell source makes a part a Nexus, and from then on it works twice a beat", () => {
  const p = plan({ supply: { spring: 3, spark: 3, quarry: 3, flint: 0 } });
  const st = setUp(NEXUS, p);
  const tr = F.execute(st);
  assert.deepEqual(tr.topo.nexus, ["s22"]);
  // The Signal reaches it in beat 3, with the Spring's third Cell.
  assert.deepEqual(tr.frames[3].nexus, ["s22"]);
  assert.deepEqual(tr.frames[2].nexus, []);
  // Without the Nexus, the same network.
  const plain = F.execute(setUp(NEXUS, plan({ supply: { spring: 3, spark: 3, quarry: 3, flint: 0 }, unlocks: NONE })));
  assert.deepEqual(plain.topo.nexus, []);
  assert.deepEqual(opsAt(tr, "s22"), opsAt(plain, "s22"), "with one Signal a beat, it can't work more");
  // A Binder fed by two Charge sources and a Matter source is no Nexus:
  // two kinds.
  const two = F.execute(setUp([
    ["build", "s11", "binder"], ["link", "s01", "s11"], ["link", "s03", "s11"], ["link", "s02", "s11"], ["link", "s11", "s31"],
  ], plan({ supply: { spring: 0, spark: 2, quarry: 2, flint: 2 } })));
  assert.deepEqual(two.topo.nexus, []);
});

test("Nexus: its links carry two a beat and it works twice, once all three kinds have met in it", () => {
  // Two Signals reach it in beat 2 (two Binder and Tuner pairs on Instant
  // links), and two Cells a beat from the Spring on a Reinforced link.
  const p = plan({ supply: { spring: 6, spark: 4, quarry: 4, flint: 0 } });
  const st = setUp([
    ["build", "s11", "binder"], ["build", "s12", "binder"], ["build", "s21", "tuner"], ["build", "s23", "tuner"], ["build", "s22", "synchronizer"],
    ["link", "s01", "s11"], ["link", "s02", "s11"], ["link", "s01", "s12"], ["link", "s02", "s12"],
    ["link", "s11", "s21"], ["link", "s12", "s23"], ["link", "s21", "s22"], ["link", "s23", "s22"],
    ["upgrade", "s11", "s21", "instant"], ["upgrade", "s12", "s23", "instant"],
    ["link", "s00", "s22"], ["upgrade", "s00", "s22", "reinforced"],
    ["link", "s22", "s30"], ["upgrade", "s22", "s30", "insulated"],
  ], p);
  const tr = F.execute(st);
  const plain = F.execute({ ...st, plan: { ...st.plan, unlocks: NONE } });
  assert.deepEqual(tr.topo.nexus, ["s22"]);
  assert.ok(opsAt(tr, "s22").length >= opsAt(plain, "s22").length);
  // A Nexus in beat 2, it makes two Cores that beat, and both cross the
  // Insulated link in beat 3; without it, one.
  assert.deepEqual(tr.frames[2].nexus, ["s22"]);
  assert.deepEqual(at(tr, "core"), [3, 3]);
  assert.deepEqual(at(plain, "core"), [3]);
});

// ---------- Redundancy ----------

test("Redundancy: two deliveries by routes sharing no source or part shield a must-goal that falls short", () => {
  const goals = [[{ at: "clinic", res: "cell", n: 5, by: 3, must: true, reward: 2 }]];
  const p = plan({ supply: { spring: 1, spark: 1, quarry: 1, flint: 0 }, goals });
  const two = [["build", "s11", "binder"], ["link", "s01", "s11"], ["link", "s02", "s11"], ["link", "s11", "s31"], ["link", "s00", "s31"]];
  const st = setUp(two, p);
  const tr = F.execute(st);
  assert.deepEqual(tr.topo.redundant, ["clinic"]);
  assert.deepEqual(F.shieldedGoals(st, tr), [true]);
  const r = F.runTurn(st);
  assert.deepEqual(r.met, [false]);
  assert.equal(r.loss, 0);
  assert.equal(r.shielded, 1);
  assert.equal(r.state.stability, 3);
  assert.equal(r.state.log[0].shielded, 1);
  assert.equal(F.cleanRun(JSON.parse(JSON.stringify(r.state))).log[0].shielded, 1);
  // Without it, the miss costs Stability.
  const before = F.runTurn(setUp(two, plan({ supply: { spring: 1, spark: 1, quarry: 1, flint: 0 }, goals, unlocks: NONE })));
  assert.equal(before.loss, 1);
});

test("Redundancy: routes from the same source, or through the same part, are not independent", () => {
  const p = plan({ supply: { spring: 2, spark: 0, quarry: 0, flint: 0 } });
  const shared = setUp([["build", "s11", "relay"], ["link", "s00", "s31"], ["link", "s00", "s11"], ["link", "s11", "s31"]], p);
  assert.deepEqual(F.execute(shared).topo.redundant, []);
  const viaPart = setUp([
    ["build", "s11", "binder"], ["build", "s21", "relay"], ["build", "s22", "relay"],
    ["link", "s01", "s11"], ["link", "s02", "s11"], ["link", "s11", "s21"], ["link", "s11", "s22"], ["link", "s21", "s31"], ["link", "s22", "s31"],
  ], plan({ supply: { spring: 0, spark: 2, quarry: 2, flint: 0 } }));
  assert.deepEqual(F.execute(viaPart).topo.redundant, []);
  // Charge from the Spark and from the Flint, straight to the Forge.
  const forge = setUp([["link", "s01", "s33"], ["link", "s03", "s33"]], plan({ supply: { spring: 0, spark: 1, quarry: 0, flint: 1 } }));
  assert.deepEqual(F.execute(forge).topo.redundant, ["forge"]);
});

// ---------- Goals, unlocks and saves ----------

test("topology goals count shapes, and a plan keeps them; the tutorial has no topology", () => {
  const goals = [[{ topo: "triad", n: 1, by: 3, must: false, reward: 2 }, { topo: "nexus", n: 1, by: 3, must: false, reward: 2 }]];
  const p = plan({ supply: { spring: 0, spark: 2, quarry: 2, flint: 0 }, goals });
  const st = setUp(TRIAD, p);
  assert.deepEqual(F.goalsMet(st, F.execute(st)), [true, false]);
  assert.equal(F.goalText(st, goals[0][0]), "make a Triad");
  const clean = F.cleanPlan({ ...p, turns: [{ ...p.turns[0], goals: [...goals[0], { topo: "bogus" }, { topo: "circuit", must: true, reward: 99 }] }, ...p.turns.slice(1)] });
  assert.deepEqual(clean.turns[0].goals.map((g) => [g.topo, g.must, g.reward]), [["triad", false, 2], ["nexus", false, 2], ["circuit", false, 2]]);
  for (const key of TOPOLOGY_IDS) assert.equal(F.unlockTurn(F.newRun(TUTORIAL), key), null);
  // A run made before 1.11.0 has no topology either.
  const old = setUp(TRIAD, plan({ unlocks: NONE }));
  assert.deepEqual(F.topology(old), { circuits: [], triads: [], pool: {}, keeps: new Set(), bridges: [] });
});

test("topology waits for its turn", () => {
  const p = plan({ supply: { spring: 0, spark: 2, quarry: 2, flint: 0 }, unlocks: { ...NONE, triad: 2 } });
  let st = setUp(TRIAD, p);
  assert.deepEqual(F.topology(st).triads, []);
  st = F.runTurn(st).state;
  assert.deepEqual(F.topology(st).triads, [["s11", "s12", "s21"]]);
});
