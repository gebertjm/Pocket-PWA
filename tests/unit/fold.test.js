// Fold: the network rules, folding, the run, and a reference solution.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as F from "../../app/fold/sim.js";
import { TURNS, FEATURE, FEATURES, SITES, PORTS, SLOTS, BEATS, RES, KINDS, BUILDABLE, CAMPAIGN_UNLOCKS } from "../../app/fold/content.js";
import { FOLD_SOLUTION } from "./fold-solution.js";

function act(st, a) {
  const [verb, ...args] = a;
  switch (verb) {
    case "build": return F.build(st, args[0], args[1]);
    case "install": return F.install(st, args[0], args[1]);
    case "link": return F.addLink(st, args[0], args[1]);
    case "unlink": return F.removeLink(st, F.linkIndex(st, args[0], args[1]));
    case "first": return F.sendFirst(st, F.linkIndex(st, args[0], args[1]));
    case "filter": return F.setFilter(st, F.linkIndex(st, args[0], args[1]), args[2]);
    case "fold": return F.fold(st, args[0]).state;
    default: throw new Error(`unknown action ${verb}`);
  }
}
const play = (st, actions) => actions.reduce(act, st);
const at = (trace, res, where) => trace.delivered.filter((d) => d.res === res && (!where || d.at === where)).map((d) => d.beat);

// A run on turn `turn` with a free hand: plenty of Insight, no change made yet.
function setUp(turn = 2, actions = []) {
  let st = { ...F.newRun(), turn, insight: 50 };
  for (const a of actions) {
    st = act(st, a);
    st.acted = false;
  }
  return st;
}

// ---------- Content ----------

test("every turn's goals name live terminals that accept what they ask for, and supplies name live sources", () => {
  assert.equal(TURNS.length, 8);
  TURNS.forEach((t, i) => {
    for (const g of t.goals) {
      const f = FEATURE[g.at];
      assert.ok(f && f.kind === "terminal" && f.from <= i + 1, `turn ${i + 1}: ${g.at}`);
      assert.ok(f.accepts.includes(g.res));
      assert.ok(g.by >= 1 && g.by <= BEATS && g.n >= 1);
    }
    for (const id of Object.keys(t.supply)) assert.ok(FEATURE[id]?.kind === "source" && FEATURE[id].from <= i + 1);
  });
  assert.equal(new Set(FEATURES.map((f) => f.site)).size, FEATURES.length);
  assert.ok(SITES.length >= 12 && SITES.length <= 20);
});

// ---------- Network rules ----------

test("rule 1: a token crosses one link a beat (the turn's example: Cell at the Tuner on beat 2, Signal at the Beacon on beat 3)", () => {
  const st = setUp(2, [["build", "s11", "binder"], ["build", "s22", "tuner"],
    ["link", "s01", "s11"], ["link", "s02", "s11"], ["link", "s11", "s22"], ["link", "s22", "s33"]]);
  const tr = F.execute(st);
  assert.deepEqual(at(tr, "signal", "beacon"), [3]);
  assert.deepEqual(tr.ops.map((o) => [o.site, o.beat]), [["s11", 1], ["s11", 2], ["s22", 2], ["s22", 3]]);
  // Frame 1: the Cell waits at the Binder, ready to leave.
  assert.deepEqual(tr.frames[1].hold.s11, [{ id: tr.ops[0].outs[0], res: "cell", ready: true }]);
});

test("rule 2: a link carries one token a beat; the rest wait at the node", () => {
  const st = setUp(4, [["build", "s11", "relay"], ["link", "s01", "s11"]]);
  const tr = F.execute(st);
  const crossed = tr.frames.map((f) => f.moves.filter((m) => m.from === "s01").length);
  assert.deepEqual(crossed, [0, 1, 1, 1]); // three Charge, one a beat
});

test("rule 3: a node performs one operation a beat", () => {
  // Two Binders feed one Tuner on the same beat; it tunes one Cell a beat.
  const st = setUp(2, [["build", "s11", "binder"], ["build", "s12", "binder"], ["build", "s22", "tuner"],
    ["link", "s01", "s11"], ["link", "s02", "s11"], ["link", "s01", "s12"], ["link", "s02", "s12"],
    ["link", "s11", "s22"], ["link", "s12", "s22"], ["link", "s22", "s33"]]);
  const tr = F.execute(st);
  assert.deepEqual(tr.ops.filter((o) => o.site === "s22").map((o) => o.beat), [2, 3]);
  assert.deepEqual(at(tr, "signal"), [3]);
});

test("rule 4: nodes process what arrives at the end of the beat, and outputs leave the next beat", () => {
  const st = setUp(1, [["build", "s11", "binder"], ["link", "s01", "s11"], ["link", "s02", "s11"], ["link", "s11", "s31"]]);
  const tr = F.execute(st);
  assert.equal(tr.ops[0].beat, 1);
  assert.deepEqual(at(tr, "cell", "clinic"), [2]);
});

test("rule 5: leftovers are lost at the end of the turn, except up to 2 in a Reservoir", () => {
  let st = setUp(4, [["build", "s11", "relay"], ["build", "s12", "reservoir"], ["link", "s01", "s11"], ["link", "s02", "s12"]]);
  let r = F.runTurn(st);
  assert.deepEqual(r.state.held, { s12: ["matter", "matter"] }); // three arrived, two kept
  // Kept Matter is ready to leave on beat 1 of the next turn.
  st = F.addLink({ ...r.state, acted: false }, "s12", "s31");
  const tr = F.execute(st);
  assert.deepEqual(tr.frames[1].moves.filter((m) => m.from === "s12").map((m) => m.res), ["matter"]);
  assert.equal(tr.rejected.length >= 1, true, "the Clinic takes only Cells");
});

test("rule 6: each node has a limited number of ports", () => {
  let st = setUp(5, [["build", "s11", "relay"], ["link", "s01", "s11"], ["link", "s02", "s11"], ["link", "s00", "s11"]]);
  st = F.addLink(st, "s11", "s31");
  assert.equal(F.portsUsed(st, "s11"), PORTS);
  assert.match(F.linkCheck(F.build(st, "s21", "relay"), "s11", "s21"), /ports/);
});

test("rule 7: the network holds a limited number of processing parts; relays don't count", () => {
  let st = setUp(2);
  const free = SITES.map((s) => s.id).filter((s) => !FEATURES.some((f) => f.site === s));
  for (const s of free.slice(0, SLOTS)) {
    st = F.build(st, s, "binder");
    st.acted = false;
  }
  assert.match(F.buildCheck(st, free[SLOTS], "tuner"), /holds 6/);
  assert.equal(F.buildCheck(st, free[SLOTS], "relay"), null);
});

test("a node sends down its links in turn, and 'send first' picks who gets the first", () => {
  const base = [["build", "s11", "binder"], ["build", "s22", "tuner"],
    ["link", "s01", "s11"], ["link", "s02", "s11"], ["link", "s11", "s31"], ["link", "s11", "s22"], ["link", "s22", "s33"]];
  let st = setUp(2, base);
  let tr = F.execute(st);
  assert.deepEqual([at(tr, "cell", "clinic"), at(tr, "signal", "beacon")], [[2], []]);
  st = F.sendFirst(st, F.linkIndex(st, "s11", "s22"));
  tr = F.execute(st);
  assert.deepEqual([at(tr, "cell", "clinic"), at(tr, "signal", "beacon")], [[3], [3]]);
});

test("a filtered link carries only its resource; terminals refuse what they don't accept", () => {
  let st = setUp(5, [["build", "s10", "splitter"], ["link", "s00", "s10"], ["link", "s10", "s30"]]);
  let tr = F.execute(st);
  assert.ok(tr.rejected.some((d) => d.res === "matter" && d.at === "forge"));
  st = F.setFilter(st, F.linkIndex(st, "s10", "s30"), "charge");
  tr = F.execute(st);
  assert.deepEqual(tr.rejected, []);
  assert.deepEqual(at(tr, "charge", "forge"), [2, 3, 4].filter((b) => b <= BEATS));
});

test("a fixture that hasn't arrived can't be linked, and fixtures' sites can't be built on", () => {
  const st = F.build(F.newRun(), "s11", "binder");
  assert.match(F.linkCheck(st, "s11", "s33"), /arrives on turn 2/);
  assert.match(F.buildCheck({ ...st, acted: false }, "s33", "binder"), /Nothing can be built/);
  assert.match(F.linkCheck(st, "s31", "s11"), /only takes/);
  assert.match(F.linkCheck(st, "s11", "s01"), /only gives/);
});

test("one major change a turn: building, installing or folding; relays and wiring are free", () => {
  let st = F.build(F.newRun(), "s11", "binder");
  assert.equal(st.acted, true);
  assert.match(F.buildCheck(st, "s12", "tuner"), /this turn's change/);
  st = F.build(st, "s21", "relay");
  st = F.addLink(st, "s01", "s11");
  assert.equal(st.insight, 1);
  const r = F.runTurn(st);
  assert.equal(r.state.acted, false);
});

test("execution is deterministic", () => {
  const st = setUp(8, [["build", "s11", "binder"], ["build", "s12", "tuner"], ["link", "s01", "s11"], ["link", "s02", "s11"],
    ["link", "s11", "s12"], ["link", "s12", "s33"], ["link", "s11", "s31"]]);
  assert.deepEqual(F.execute(st), F.execute(JSON.parse(JSON.stringify(st))));
});

// ---------- Folding ----------

function afterTurnTwo() {
  let st = F.runTurn(play(F.newRun(), FOLD_SOLUTION[0])).state;
  return F.runTurn(play(st, FOLD_SOLUTION[1])).state;
}

test("folding a Binder and a Tuner that worked makes a Signal Loom: Charge + Matter -> Signal, in one part", () => {
  const st = afterTurnTwo();
  const plan = F.foldPlan(st, ["s11", "s22"]);
  assert.deepEqual(plan, { ok: true, recipe: { in: { charge: 1, matter: 1 }, out: { signal: 1 } }, cost: 2 });
  const { state, invention, dropped } = F.fold(st, ["s11", "s22"]);
  assert.equal(invention.name, "Signal Loom");
  assert.deepEqual(invention.parts, [{ kind: "binder" }, { kind: "tuner" }]);
  assert.deepEqual(invention.links, [[0, 1]]);
  assert.equal(dropped, 0);
  assert.deepEqual(Object.keys(state.nodes), ["s11"]);
  assert.equal(state.nodes.s11.kind, "fold");
  assert.equal(state.insight, st.insight - 2);
  // Links from outside move to the invention; the one between them is gone.
  assert.deepEqual(state.links.map((l) => `${l.from}>${l.to}`), ["s01>s11", "s02>s11", "s11>s31", "s11>s33"]);
  // It is faster (Signal on beat 2), and the Cell in between is no longer there to send.
  const tr = F.execute(F.removeLink(state, F.linkIndex(state, "s11", "s31")));
  assert.deepEqual(at(tr, "signal", "beacon"), [2, 3]);
  assert.deepEqual(at(tr, "cell"), []);
});

test("folding needs a real, joint, executed reaction, Insight, and this turn's change", () => {
  let st = setUp(2, [["build", "s11", "binder"], ["build", "s22", "tuner"], ["link", "s01", "s11"], ["link", "s02", "s11"],
    ["link", "s11", "s22"], ["link", "s22", "s33"]]);
  assert.match(F.foldPlan(st, ["s11", "s22"]).reason, /Run the network first/);
  assert.match(F.foldPlan(st, ["s11"]).reason, /two or more/);
  st = F.runTurn(st).state;
  assert.equal(F.foldPlan(st, ["s11", "s22"]).ok, true);
  assert.match(F.foldPlan({ ...st, insight: 1 }, ["s11", "s22"]).reason, /needs 2 Insight/);
  assert.match(F.foldPlan({ ...st, acted: true }, ["s11", "s22"]).reason, /this turn's change/);
  // Rebuilt since the run: the new part has done nothing yet.
  let rebuilt = F.build(F.demolish(st, "s22"), "s22", "tuner");
  rebuilt = F.addLink(F.addLink(rebuilt, "s11", "s22"), "s22", "s33");
  rebuilt.acted = false;
  assert.match(F.foldPlan(rebuilt, ["s11", "s22"]).reason, /did nothing last turn/);
  // Not linked to each other.
  let apart = setUp(2, [["build", "s11", "binder"], ["build", "s12", "binder"], ["link", "s01", "s11"], ["link", "s02", "s11"],
    ["link", "s01", "s12"], ["link", "s02", "s12"], ["link", "s11", "s31"], ["link", "s12", "s31"]]);
  apart = F.runTurn(apart).state;
  assert.match(F.foldPlan(apart, ["s11", "s12"]).reason, /linked to each other/);
  // Linked, but a relay doesn't count as work.
  let relay = setUp(1, [["build", "s11", "binder"], ["build", "s21", "relay"], ["link", "s01", "s11"], ["link", "s02", "s11"],
    ["link", "s11", "s21"], ["link", "s21", "s31"]]);
  relay = F.runTurn(relay).state;
  assert.match(F.foldPlan(relay, ["s11", "s21"]).reason, /two of them must do work/);
});

test("parts that both worked, but never on the same tokens, can't be folded together", () => {
  // A Binder whose Cell goes to the Clinic, and a Tuner fed by the Spring.
  let st = setUp(5, [["build", "s11", "binder"], ["build", "s10", "tuner"], ["link", "s01", "s11"], ["link", "s02", "s11"],
    ["link", "s11", "s31"], ["link", "s00", "s10"], ["link", "s10", "s11"]]);
  st = { ...st, turn: 6 };
  st = F.runTurn(st).state;
  assert.ok(st.lastRun.ops.some((o) => o.site === "s10") && st.lastRun.ops.some((o) => o.site === "s11"));
  assert.match(F.foldPlan(st, ["s11", "s10"]).reason, /never worked together/);
});

test("a fold keeps the first reaction exactly, so Separator + Binder gives Cell -> Cell, never more", () => {
  let st = setUp(5, [["build", "s10", "splitter"], ["build", "s20", "binder"], ["link", "s00", "s10"], ["link", "s10", "s20"],
    ["link", "s20", "s31"]]);
  st = F.runTurn(st).state;
  const plan = F.foldPlan(st, ["s10", "s20"]);
  assert.deepEqual(plan.recipe, { in: { cell: 1 }, out: { cell: 1 } });
});

test("folding the same parts the same way again names no new invention", () => {
  let st = afterTurnTwo();
  st = F.fold(st, ["s11", "s22"]).state;
  assert.equal(st.inventions.length, 1);
  // Build a second Binder + Tuner, run it, fold it into the same Signal Loom.
  st = play({ ...st, acted: false, insight: 50 }, [["build", "s12", "binder"]]);
  st = play({ ...st, acted: false }, [["build", "s23", "tuner"], ["link", "s01", "s12"], ["link", "s02", "s12"],
    ["link", "s12", "s23"], ["link", "s23", "s31"]]);
  st = F.runTurn({ ...st, acted: false }).state;
  st = F.fold(st, ["s12", "s23"]).state;
  assert.equal(st.inventions.length, 1);
  assert.equal(st.nodes.s12.inv, "i1");
});

// Seeded random networks: whatever is built, linked, run and folded, nothing
// is made from nothing. Every recipe conserves Charge and Matter, and no
// execution delivers more of either than the sources released.
test("property: folds conserve, and no network delivers more than it was given", () => {
  let seed = 12345;
  const rand = (n) => { // mulberry32
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (((t ^ (t >>> 14)) >>> 0) % n);
  };
  // Parts the tutorial can build: the campaign's own (the Press) never are.
  const kinds = [...BUILDABLE.filter((k) => !CAMPAIGN_UNLOCKS.includes(k)), "binder", "tuner", "splitter"];
  const free = SITES.map((s) => s.id).filter((s) => !FEATURES.some((f) => f.site === s));
  const supplied = (st) => {
    const m = {};
    for (const [id, n] of Object.entries(TURNS[st.turn - 1].supply)) m[FEATURE[id].res] = (m[FEATURE[id].res] || 0) + n;
    return F.atomsOf(m);
  };
  let folds = 0;
  // Half the networks start from a turn of the reference run, half from nothing.
  const reference = [];
  let ref = F.newRun();
  FOLD_SOLUTION.forEach((actions) => {
    ref = play(ref, actions);
    reference.push(ref);
    ref = F.runTurn(ref).state;
  });
  for (let trial = 0; trial < 3000; trial++) {
    let st = trial % 2 ? { ...reference[rand(8)], insight: 99, acted: false } : { ...F.newRun(), turn: 5 + rand(4), insight: 99 };
    for (const s of free) {
      if (rand(3) === 0) continue;
      const kind = kinds[rand(kinds.length)];
      if (!F.buildCheck({ ...st, acted: false }, s, kind)) st = F.build({ ...st, acted: false }, s, kind);
    }
    // Wire mostly forwards, from the sources through the parts to the terminals.
    const live = FEATURES.filter((f) => f.from <= st.turn);
    const from = [...live.filter((f) => f.kind === "source").map((f) => f.site), ...Object.keys(st.nodes)];
    const to = [...Object.keys(st.nodes), ...live.filter((f) => f.kind === "terminal").map((f) => f.site)];
    for (let k = 0; k < 40; k++) {
      const a = from[rand(from.length)];
      const b = to[rand(to.length)];
      if (!F.linkCheck(st, a, b)) {
        st = F.addLink(st, a, b);
        if (rand(4) === 0) st = F.setFilter(st, st.links.length - 1, Object.keys(RES)[rand(4)]);
      }
    }
    st.acted = false;
    const sup = supplied(st);
    const check = (s) => {
      const tr = F.execute(s);
      const got = F.atomsOf(tr.delivered.reduce((m, d) => ({ ...m, [d.res]: (m[d.res] || 0) + 1 }), {}));
      assert.ok(got.q <= sup.q && got.m <= sup.m, "never more than the sources released");
    };
    check(st);
    const run = F.runTurn(st);
    if (run.state.phase !== "play") continue;
    const next = { ...run.state, turn: st.turn, phase: "play" };
    // Try every linked pair, and every linked triple of a pair plus a neighbour.
    for (const l of next.links) {
      if (!next.nodes[l.from] || !next.nodes[l.to]) continue;
      const tries = [[l.from, l.to]];
      for (const m of next.links) {
        const third = m.from === l.to ? m.to : m.to === l.to ? m.from : null;
        if (third && next.nodes[third] && third !== l.from) tries.push([l.from, l.to, third]);
      }
      for (const sites of tries) {
        const plan = F.foldPlan(next, sites);
        if (!plan.ok) continue;
        folds++;
        assert.deepEqual(F.atomsOf(plan.recipe.out), F.atomsOf(plan.recipe.in), `recipe ${F.recipeText(plan.recipe)}`);
        const after = F.fold(next, sites).state;
        check({ ...after, held: {} });
      }
    }
  }
  assert.ok(folds > 200, `enough folds tried (${folds})`);
});

// ---------- The run ----------

test("the reference run meets every goal it must (and all but one other) on all eight turns, and wins", () => {
  let st = F.newRun();
  FOLD_SOLUTION.forEach((actions, i) => {
    assert.equal(st.turn, i + 1);
    st = play(st, actions);
    const r = F.runTurn(st);
    // Every goal, except the Clinic on turn 3: the Binder was folded away.
    const expected = TURNS[i].goals.map((g) => g.must || i !== 2);
    assert.deepEqual(r.met, expected, `turn ${i + 1} (${TURNS[i].name})`);
    st = r.state;
  });
  assert.equal(st.phase, "won");
  assert.equal(st.stability, 3);
  assert.equal(st.inventions.length, 1);
});

test("missing goals that must be met costs Stability, and at 0 the run is lost", () => {
  let st = F.newRun();
  for (let i = 0; i < 3; i++) {
    const r = F.runTurn(st);
    assert.equal(r.loss, 1);
    st = r.state;
  }
  assert.equal(st.stability, 0);
  assert.equal(st.phase, "lost");
  assert.throws(() => F.runTurn(st), /over/);
});

test("turn 3 can't be won without folding: no part added to turn 2's network, wired any way, makes two Signals", () => {
  // Relays are free, but each adds a beat, so they can only make Signals later.
  let st = F.runTurn(play(F.newRun(), FOLD_SOLUTION[0])).state;
  st = F.runTurn(play(st, FOLD_SOLUTION[1])).state;
  assert.equal(st.turn, 3);
  const perms = (a) => (a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p])));
  for (const kind of ["binder", "tuner", "splitter", "reservoir"]) {
    const built = { ...F.build(st, "s12", kind), links: [] };
    const nodes = Object.keys(built.nodes);
    // Every link that could matter: sources into parts, part to part, parts to the Beacon.
    const pairs = [];
    for (const n of nodes) pairs.push(["s01", n], ["s02", n], [n, "s33"]);
    for (const a of nodes) for (const b of nodes) if (a !== b) pairs.push([a, b]);
    let found = false;
    let tried = 0;
    const tryOrders = (cur) => {
      // Who sends first matters: try every order of each node's links out.
      const senders = [...new Set(cur.links.map((l) => l.from))];
      const choices = senders.map((s) => perms(cur.links.filter((l) => l.from === s)));
      const pick = (i, acc) => {
        if (found) return;
        if (i === choices.length) {
          tried++;
          if (F.goalCounts(st, F.execute({ ...cur, links: acc }))[0] >= 2) found = true;
          return;
        }
        for (const c of choices[i]) pick(i + 1, [...acc, ...c]);
      };
      pick(0, []);
    };
    const walk = (cur, from) => {
      if (found) return;
      tryOrders(cur);
      for (let i = from; i < pairs.length; i++) {
        if (!F.linkCheck(cur, ...pairs[i])) walk(F.addLink(cur, ...pairs[i]), i + 1);
      }
    };
    walk(built, 0);
    assert.equal(found, false, `a ${KINDS[kind].name} made two Signals`);
    assert.ok(tried > 1000, `searched ${tried} networks`);
  }
});

test("cleanRun keeps a saved run as it was, and drops what doesn't fit", () => {
  let st = F.newRun();
  FOLD_SOLUTION.slice(0, 4).forEach((actions) => {
    st = F.runTurn(play(st, actions)).state;
  });
  assert.deepEqual(F.cleanRun(JSON.parse(JSON.stringify(st))), st);
  const junk = { ...st, turn: 99, nodes: { ...st.nodes, s01: { kind: "binder" }, s03: { kind: "warp" }, s13: { kind: "fold", inv: "nope" } },
    links: [...st.links, { from: "s31", to: "s11" }, { from: "zz", to: "s11" }], insight: -4 };
  const clean = F.cleanRun(junk);
  assert.equal(clean.turn, 1);
  assert.equal(clean.insight, 2);
  assert.deepEqual(Object.keys(clean.nodes).sort(), Object.keys(st.nodes).sort());
  assert.equal(F.cleanRun(null), null);
  assert.equal(F.cleanRun("x"), null);
});
