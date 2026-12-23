// Fold 1.8.0: the Core, the Synchronizer, the Catalyst, link upgrades and
// fold goals. One test per rule, on small plans made here, and a property
// test over random networks that use all of them.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as F from "../../app/fold/sim.js";
import { SITES, RES, BUILDABLE, UPGRADE_IDS, UNLOCKABLE, TUTORIAL, CAMPAIGN_UNLOCKS } from "../../app/fold/content.js";

// Fixtures on the top and bottom rows, as in a seeded run.
const FEATURES = [
  { id: "well", kind: "source", res: "cell", site: "s00", from: 1, name: "Well" },
  { id: "spark", kind: "source", res: "charge", site: "s01", from: 1, name: "Spark" },
  { id: "quarry", kind: "source", res: "matter", site: "s02", from: 1, name: "Quarry" },
  { id: "flint", kind: "source", res: "charge", site: "s03", from: 1, name: "Flint" },
  { id: "engine", kind: "terminal", accepts: ["core"], site: "s30", from: 1, name: "Engine" },
  { id: "clinic", kind: "terminal", accepts: ["cell"], site: "s31", from: 1, name: "Clinic" },
  { id: "beacon", kind: "terminal", accepts: ["signal"], site: "s32", from: 1, name: "Beacon" },
  { id: "forge", kind: "terminal", accepts: ["charge"], site: "s33", from: 1, name: "Forge" },
];
const ALL = Object.fromEntries(UNLOCKABLE.map((k) => [k, 1]));
function plan({ supply = { well: 2, spark: 2, quarry: 2, flint: 2 }, turns = 3, unlocks = ALL, goals = [] } = {}) {
  return {
    kind: "seeded", seed: 7, features: FEATURES, unlocks,
    turns: Array.from({ length: turns }, (_, i) => ({ name: `Turn ${i + 1}`, text: "", supply: { ...supply }, goals: goals[i] || [] })),
  };
}
// Apply actions with a free hand: plenty of Insight, and each change and
// upgrade allowed.
function setUp(actions, p = plan()) {
  let st = { ...F.newRun(p), insight: 50 };
  for (const a of actions) {
    st = F.applyAction(st, a);
    st.acted = false;
    st.upgraded = false;
  }
  return st;
}
const at = (trace, res, where) => trace.delivered.filter((d) => d.res === res && (!where || d.at === where)).map((d) => d.beat);

// ---------- Unlocks ----------

test("the new parts and upgrades are not in the tutorial, and a seeded run offers them from their turn", () => {
  const tut = { ...F.newRun(TUTORIAL), insight: 9 };
  assert.equal(F.buildCheck(tut, "s11", "synchronizer"), "This run has no Synchronizer.");
  assert.equal(F.buildCheck(tut, "s11", "catalyst"), "This run has no Catalyst.");
  let st = { ...F.newRun(plan({ unlocks: { synchronizer: 3, reinforced: 2 } })), insight: 9 };
  assert.equal(F.buildCheck(st, "s11", "synchronizer"), "The Synchronizer comes on turn 3.");
  assert.equal(F.buildCheck(st, "s11", "catalyst"), "This run has no Catalyst.");
  st = F.addLink(st, "s01", "s33");
  assert.equal(F.upgradeCheck(st, 0, "reinforced"), "The Reinforced link comes on turn 2.");
  st = { ...st, turn: 3 };
  assert.equal(F.buildCheck(st, "s11", "synchronizer"), null);
  assert.equal(F.upgradeCheck(st, 0, "reinforced"), null);
  // Old parts are never locked.
  assert.equal(F.buildCheck(tut, "s11", "binder"), null);
});

// ---------- Upgrades ----------

test("one link a turn can be upgraded, besides the turn's change; it costs Insight, and a link has one upgrade at a time", () => {
  let st = { ...F.newRun(plan()), insight: 3 };
  st = F.addLink(st, "s01", "s33");
  assert.equal(F.upgradeCheck(st, 0, "instant"), null);
  assert.equal(F.upgradeCheck(st, 0, "bogus"), "Unknown upgrade.");
  const up = F.upgradeLink(st, 0, "reinforced");
  assert.equal(up.links[0].up, "reinforced");
  assert.equal(up.insight, 1);
  assert.equal(up.upgraded, true);
  assert.equal(up.acted, false, "the turn's change is still to make");
  assert.equal(F.buildCheck(up, "s11", "binder"), null);
  assert.equal(F.upgradeCheck({ ...st, acted: true }, 0, "reinforced"), null, "a change made doesn't stop an upgrade");
  assert.match(F.upgradeCheck(up, 0, "insulated"), /upgraded a link this turn/);
  assert.equal(F.upgradeCheck({ ...up, upgraded: false }, 0, "reinforced"), "It's Reinforced already.");
  assert.equal(F.upgradeCheck({ ...up, upgraded: false }, 0, "instant"), "Needs 3 Insight.");
  const swapped = F.upgradeLink({ ...up, upgraded: false, insight: 5 }, 0, "insulated");
  assert.equal(swapped.links[0].up, "insulated");
  // A new turn brings a new upgrade.
  assert.equal(F.runTurn(up).state.upgraded, false);
  // Two-way only between two parts.
  assert.equal(F.upgradeCheck(st, 0, "twoway"), "Only a link between two parts can be Two-way.");
});

test("Reinforced: a link carries two tokens a beat", () => {
  const plain = setUp([["link", "s01", "s33"]]);
  assert.deepEqual(at(F.execute(plain), "charge"), [1, 2]);
  const strong = setUp([["link", "s01", "s33"], ["upgrade", "s01", "s33", "reinforced"]]);
  assert.deepEqual(at(F.execute(strong), "charge"), [1, 1]);
});

test("Two-way: one link carries a token each way in the same beat, on one port at each end", () => {
  const st = setUp([
    ["build", "s11", "relay"], ["build", "s12", "relay"],
    ["link", "s01", "s11"], ["link", "s02", "s12"],
    ["link", "s11", "s12"], ["upgrade", "s11", "s12", "twoway"],
    ["link", "s11", "s31"], ["link", "s12", "s33"],
  ]);
  assert.equal(F.portsUsed(st, "s11"), 3);
  const tr = F.execute(st);
  const across = tr.frames[2].moves.filter((m) => m.link === F.linkIndex(st, "s11", "s12")).map((m) => `${m.from}>${m.to}:${m.res}`);
  assert.deepEqual(across.sort(), ["s11>s12:charge", "s12>s11:matter"]);
  // Without the upgrade, the link carries one way only.
  const one = setUp([
    ["build", "s11", "relay"], ["build", "s12", "relay"],
    ["link", "s01", "s11"], ["link", "s02", "s12"], ["link", "s11", "s12"],
  ]);
  assert.ok(F.execute(one).frames[2].moves.every((m) => m.from !== "s12" || m.to !== "s11"));
});

test("Instant: the part at the far end works on what crosses in the same beat", () => {
  const actions = [
    ["build", "s11", "binder"], ["build", "s21", "tuner"],
    ["link", "s01", "s11"], ["link", "s02", "s11"], ["link", "s11", "s21"], ["link", "s21", "s32"],
  ];
  assert.deepEqual(at(F.execute(setUp(actions)), "signal"), [3]);
  // One Instant link saves a beat; two save two.
  const one = setUp([...actions, ["upgrade", "s11", "s21", "instant"]]);
  assert.deepEqual(at(F.execute(one), "signal"), [2, 3]);
  const two = setUp([...actions, ["upgrade", "s11", "s21", "instant"], ["upgrade", "s21", "s32", "instant"]]);
  assert.deepEqual(at(F.execute(two), "signal"), [1, 2]);
  // Still one token a beat, and each part still works once a beat.
  const tr = F.execute(two);
  for (let b = 1; b <= 3; b++) assert.ok(tr.ops.filter((o) => o.site === "s21" && o.beat === b).length <= 1);
});

test("Capacitive: up to two tokens still waiting to cross are kept, and cross first next turn", () => {
  const p = plan({ supply: { well: 0, spark: 5, quarry: 0, flint: 0 } });
  const plain = setUp([["link", "s01", "s33"]], p);
  assert.deepEqual(at(F.execute(plain), "charge"), [1, 2, 3]);
  assert.deepEqual(F.runTurn(plain).state.charged, {});
  const cap = setUp([["link", "s01", "s33"], ["upgrade", "s01", "s33", "capacitive"]], p);
  const first = F.runTurn(cap);
  assert.deepEqual(first.state.charged, { "s01>s33": ["charge", "charge"] });
  // Next turn: the two kept cross on beat 1, with the one the link carries anyway.
  assert.deepEqual(at(F.execute(first.state), "charge"), [1, 1, 1, 2, 3]);
  // Taking the link away loses what it kept.
  assert.deepEqual(F.removeLink(first.state, 0).charged, {});
});

// ---------- The Core and the Synchronizer ----------

// A Tuner and a Relay fed by the Well, so a Signal and a Cell reach the
// Synchronizer together on beat 2.
const SYNC = [
  ["build", "s10", "tuner"], ["build", "s11", "relay"], ["build", "s20", "synchronizer"],
  ["link", "s00", "s10"], ["link", "s00", "s11"], ["link", "s10", "s20"], ["link", "s11", "s20"], ["link", "s20", "s30"],
];

test("Synchronizer: a Cell and a Signal that arrive in the same beat become a Core", () => {
  const st = setUp([...SYNC, ["upgrade", "s20", "s30", "insulated"]]);
  const tr = F.execute(st);
  assert.deepEqual(tr.ops.filter((o) => o.site === "s20").map((o) => o.beat), [2]);
  assert.deepEqual(at(tr, "core", "engine"), [3]);
  assert.deepEqual(F.atomsOf({ core: 1 }), F.atomsOf({ cell: 1, signal: 1 }));
});

test("Synchronizer: what arrives alone is lost at the end of the beat", () => {
  // Without the Relay the Cell arrives on beat 1 and the Signal on beat 2.
  const st = setUp([
    ["build", "s10", "tuner"], ["build", "s20", "synchronizer"],
    ["link", "s00", "s10"], ["link", "s00", "s20"], ["link", "s10", "s20"], ["link", "s20", "s30"], ["upgrade", "s20", "s30", "insulated"],
  ]);
  const tr = F.execute(st);
  assert.equal(tr.ops.filter((o) => o.site === "s20").length, 0);
  assert.deepEqual(tr.lost.map((l) => `${l.beat}:${l.res}`), ["1:cell", "2:signal"]);
  assert.deepEqual(tr.frames[1].lost.map((l) => l.res), ["cell"]);
  assert.equal(at(tr, "core").length, 0);
});

test("Cores only cross Insulated links", () => {
  const tr = F.execute(setUp(SYNC));
  assert.equal(at(tr, "core").length, 0);
  // The Core waits at the Synchronizer, ready, and is lost when the turn ends.
  assert.deepEqual(tr.frames[3].hold.s20.map((t) => t.res), ["core"]);
  // A Reservoir could keep it; links still refuse it.
  assert.equal(F.runTurn(setUp(SYNC)).state.held.s20, undefined);
});

test("a fold of a Synchronizer line makes a Core in one beat, and its Insulated link moves with it", () => {
  const st = setUp([...SYNC, ["upgrade", "s20", "s30", "insulated"]]);
  const ran = F.runTurn(st).state;
  const plan_ = F.foldPlan({ ...ran, insight: 9 }, ["s20", "s10", "s11"]);
  assert.ok(plan_.ok, plan_.reason);
  assert.equal(F.recipeText(plan_.recipe), "2 Cell → Core");
  const folded = F.fold({ ...ran, insight: 9 }, ["s20", "s10", "s11"]).state;
  assert.equal(folded.links.find((l) => l.from === "s20" && l.to === "s30").up, "insulated");
  assert.equal(folded.inventions[0].name, "Core Crucible");
  // The Well's two links become one Reinforced link, so the Crucible has its two Cells on beat 1.
  assert.deepEqual(folded.links.filter((l) => l.from === "s00").map((l) => [l.to, l.up]), [["s20", "reinforced"]]);
  assert.deepEqual(at(F.execute(folded), "core"), [2]);
});

// ---------- The Catalyst ----------

test("Catalyst: one Signal primes it for good, and the parts next to it work twice a beat", () => {
  const p = plan({ supply: { well: 0, spark: 4, quarry: 4, flint: 0 } });
  // A Binder fed on Reinforced links, with a Catalyst beside it.
  const base = [
    ["build", "s11", "binder"], ["link", "s01", "s11"], ["link", "s02", "s11"],
    ["upgrade", "s01", "s11", "reinforced"], ["upgrade", "s02", "s11", "reinforced"],
    ["link", "s11", "s31"], ["upgrade", "s11", "s31", "reinforced"],
  ];
  assert.ok(F.NEIGHBOURS.s11.includes("s12"));
  const without = setUp([...base, ["build", "s12", "catalyst"]], p);
  assert.deepEqual(at(F.execute(without), "cell"), [2, 3]);
  // Prime it: a Signal from a Tuner fed by... the Binder's own Cells would do, but the Well is quicker.
  const primed = { ...without, nodes: { ...without.nodes, s12: { ...without.nodes.s12, primed: true } } };
  const tr = F.execute(primed);
  assert.deepEqual(tr.ops.filter((o) => o.site === "s11").map((o) => o.beat), [1, 1, 2, 2]);
  assert.deepEqual(at(tr, "cell"), [2, 2, 3, 3]);
  // A part not next to it works once a beat.
  assert.ok(!F.NEIGHBOURS.s12.includes("s20"));
});

test("Catalyst: the links into and out of the parts next to it carry two a beat, without an upgrade", () => {
  const p = plan({ supply: { well: 0, spark: 4, quarry: 4, flint: 0 } });
  const base = [["build", "s11", "binder"], ["link", "s01", "s11"], ["link", "s02", "s11"], ["link", "s11", "s31"], ["build", "s12", "catalyst"]];
  const st = setUp(base, p);
  assert.deepEqual(at(F.execute(st), "cell"), [2, 3]);
  const primed = { ...st, nodes: { ...st.nodes, s12: { ...st.nodes.s12, primed: true } } };
  const tr = F.execute(primed);
  assert.deepEqual(tr.ops.filter((o) => o.site === "s11").map((o) => o.beat), [1, 1, 2, 2]);
  assert.deepEqual(at(tr, "cell"), [2, 2, 3, 3]);
  // A link between two parts that aren't next to it still carries one.
  assert.ok(!F.NEIGHBOURS.s12.includes("s31") && F.NEIGHBOURS.s12.includes("s11"));
});

test("Catalyst: it takes the first Signal it gets, keeps it from then on, and loses anything else", () => {
  const p = plan({ supply: { well: 2, spark: 1, quarry: 0, flint: 0 } });
  const st = setUp([
    ["build", "s10", "tuner"], ["build", "s11", "catalyst"],
    ["link", "s00", "s10"], ["link", "s10", "s11"], ["link", "s01", "s11"],
  ], p);
  const tr = F.execute(st);
  assert.deepEqual(tr.primed, ["s11"]);
  assert.deepEqual(tr.lost.filter((l) => l.site === "s11").map((l) => l.res), ["charge", "signal"]);
  assert.deepEqual(tr.frames[2].primed, ["s11"]);
  const next = F.runTurn(st).state;
  assert.equal(next.nodes.s11.primed, true);
  assert.equal(F.cleanRun(JSON.parse(JSON.stringify(next))).nodes.s11.primed, true);
  // Taken down and built again, it starts empty.
  const again = F.build({ ...F.demolish(next, "s11"), insight: 9 }, "s11", "catalyst");
  assert.equal(again.nodes.s11.primed, undefined);
});

// ---------- Fold goals ----------

test("a fold goal is met by folding an invention that holds an invention this turn", () => {
  const p = plan({ turns: 5, goals: [[], [], [], [{ fold: 2, n: 1, by: 3, must: false, reward: 3 }]] });
  // Turn 1: a Binder and a Tuner; fold them into a Signal Loom.
  let st = setUp([
    ["build", "s11", "binder"], ["build", "s21", "tuner"],
    ["link", "s01", "s11"], ["link", "s02", "s11"], ["link", "s11", "s21"], ["link", "s21", "s32"],
  ], p);
  st = F.runTurn(st).state;
  let r = F.fold({ ...st, insight: 9 }, ["s11", "s21"]);
  assert.equal(r.state.folded, 1);
  st = r.state;
  // Turn 3: a Separator from the Well feeds the Loom instead.
  st = F.runTurn(st).state;
  st = { ...F.applyAction({ ...st, insight: 9 }, ["build", "s10", "splitter"]), acted: false };
  st = ["link s00 s10", "link s10 s11"].reduce((s, a) => F.applyAction(s, a.split(" ")), st);
  st = F.runTurn({ ...st, acted: true }).state;
  assert.equal(st.turn, 4);
  assert.equal(F.goalText(st, F.turnDef(st).goals[0]), "fold an invention that holds an invention");
  assert.deepEqual(F.goalsMet(st, F.execute(st)), [false]);
  r = F.fold({ ...st, insight: 9 }, ["s11", "s10"]);
  assert.equal(F.recipeText(r.invention), "Cell → Signal");
  assert.equal(F.depthOf(r.state, r.invention), 2);
  assert.equal(r.state.folded, 2);
  const ran = F.runTurn(r.state);
  assert.deepEqual(ran.met, [true]);
  assert.equal(ran.gain, 3);
  assert.equal(ran.state.folded, 0);
});

// ---------- Saves ----------

test("saves: unlocks, fold goals, upgrades, primed Catalysts and what Capacitive links kept survive; junk does not", () => {
  const p = plan({ unlocks: { ...ALL, bogus: 2, instant: 99 }, goals: [[{ fold: 2, n: 1, by: 3, must: true, reward: 2 }, { fold: 7 }]] });
  const clean = F.cleanPlan(p);
  assert.equal(clean.unlocks.synchronizer, 1);
  assert.equal(clean.unlocks.bogus, undefined);
  assert.equal(clean.unlocks.instant, undefined, "past the end of the run");
  assert.deepEqual(clean.turns[0].goals, [{ fold: 2, n: 1, by: 3, must: false, reward: 2 }]);
  assert.equal(F.cleanPlan({ ...p, unlocks: undefined }).unlocks, undefined);
  let st = setUp([["link", "s01", "s33"], ["upgrade", "s01", "s33", "capacitive"], ["build", "s11", "relay"], ["build", "s12", "relay"],
    ["link", "s11", "s12"], ["upgrade", "s11", "s12", "twoway"]], plan({ supply: { well: 0, spark: 5, quarry: 0, flint: 0 } }));
  st = F.runTurn(st).state;
  const raw = JSON.parse(JSON.stringify(st));
  raw.links.push({ from: "s11", to: "s33", up: "warp" });
  raw.charged["s02>s33"] = ["charge"];
  raw.links[0].up = "capacitive";
  const back = F.cleanRun(raw);
  assert.deepEqual(back.links.map((l) => l.up), ["capacitive", "twoway", null]);
  assert.deepEqual(back.charged, { "s01>s33": ["charge", "charge"] });
  // A Two-way link to a fixture can't be loaded.
  raw.links[0].up = "twoway";
  assert.equal(F.cleanRun(raw).links[0].up, null);
  // 1.7.0 links had no `up`.
  delete raw.links[0].up;
  assert.equal(F.cleanRun(raw).links[0].up, null);
});

// ---------- Property ----------

test("property: with every new part and upgrade, folds conserve and no network delivers more than it was given", () => {
  let seed = 98765;
  const rand = (n) => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (((t ^ (t >>> 14)) >>> 0) % n);
  };
  const p = plan();
  const free = SITES.map((s) => s.id).filter((s) => !FEATURES.some((f) => f.site === s));
  // The campaign's own parts can't be built in a seeded plan: leave them out.
  const kinds = [...BUILDABLE.filter((k) => !CAMPAIGN_UNLOCKS.includes(k)), "binder", "binder", "tuner", "synchronizer", "tuner"];
  const supplied = (st) => F.atomsOf(Object.entries(F.turnDef(st).supply).reduce((m, [id, n]) => {
    const res = FEATURES.find((f) => f.id === id).res;
    return { ...m, [res]: (m[res] || 0) + n };
  }, {}));
  let folds = 0;
  let cores = 0;
  for (let trial = 0; trial < 4000; trial++) {
    let st = { ...F.newRun(p), insight: 999, slots: 9 };
    for (const s of free) {
      if (rand(4) === 0) continue;
      const kind = kinds[rand(kinds.length)];
      if (!F.buildCheck({ ...st, acted: false }, s, kind)) st = F.build({ ...st, acted: false }, s, kind);
      if (kind === "catalyst" && rand(2)) st.nodes[s].primed = true;
    }
    // Wire in layers: sources into row 1, row 1 (and sources) into row 2,
    // and on to the terminals.
    const sources = FEATURES.filter((f) => f.kind === "source").map((f) => f.site);
    const terminals = FEATURES.filter((f) => f.kind === "terminal").map((f) => f.site);
    const row = (r) => Object.keys(st.nodes).filter((x) => x[1] === String(r));
    const pick = (list) => list[rand(list.length)];
    const tryLink = (a, b) => {
      if (!a || !b || F.linkCheck(st, a, b)) return;
      st = F.addLink(st, a, b);
      const i = st.links.length - 1;
      if (rand(6) === 0) st = F.setFilter(st, i, Object.keys(RES)[rand(5)]);
      const up = UPGRADE_IDS[rand(UPGRADE_IDS.length + 3)];
      if (up && !F.upgradeCheck({ ...st, upgraded: false }, i, up)) st = F.upgradeLink({ ...st, upgraded: false }, i, up);
    };
    for (const n of row(1)) {
      tryLink(pick(sources), n);
      tryLink(pick(sources), n);
    }
    for (const n of row(2)) {
      tryLink(pick([...row(1), ...row(1), ...sources]), n);
      tryLink(pick([...row(1), ...sources]), n);
    }
    for (const n of row(1)) tryLink(n, pick([...row(2), ...row(2), ...terminals]));
    for (const n of row(2)) tryLink(n, pick(terminals));
    st.acted = false;
    st.upgraded = false;
    const sup = supplied(st);
    const check = (s) => {
      const tr = F.execute(s);
      const got = F.atomsOf(tr.delivered.reduce((m, d) => ({ ...m, [d.res]: (m[d.res] || 0) + 1 }), {}));
      assert.ok(got.q <= sup.q && got.m <= sup.m, "never more than the sources released");
      for (let b = 1; b <= 3; b++) {
        for (const s2 of Object.keys(s.nodes)) assert.ok(tr.ops.filter((o) => o.site === s2 && o.beat === b).length <= 2, "at most two operations a beat");
      }
      cores += tr.ops.filter((o) => o.outs.some((t) => tr.toks[t] === "core")).length;
      return tr;
    };
    check(st);
    const run = F.runTurn(st);
    if (run.state.phase !== "play") continue;
    const next = { ...run.state, insight: 999, charged: {}, held: {} };
    check(next);
    // Every linked pair, and every pair with a third part linked to it.
    for (const l of next.links) {
      if (!next.nodes[l.from] || !next.nodes[l.to]) continue;
      const tries = [[l.from, l.to]];
      for (const m of next.links) {
        const third = m.from === l.to ? m.to : m.to === l.to ? m.from : null;
        if (third && next.nodes[third] && third !== l.from) tries.push([l.from, l.to, third]);
      }
      for (const sites of tries) {
        const plan_ = F.foldPlan(next, sites);
        if (!plan_.ok) continue;
        folds++;
        assert.deepEqual(F.atomsOf(plan_.recipe.out), F.atomsOf(plan_.recipe.in), `recipe ${F.recipeText(plan_.recipe)}`);
        check({ ...F.fold(next, sites).state, held: {}, charged: {} });
      }
    }
  }
  assert.ok(folds > 120, `enough folds tried (${folds})`);
  assert.ok(cores > 10, `enough Cores made (${cores})`);
});
