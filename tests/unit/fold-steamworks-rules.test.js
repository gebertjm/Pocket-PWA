// Fold 1.21.0: the Steamworks' rules. A Boiler gives Steam, which is lost
// at the end of any beat it spends outside the Boiler unused; what's left
// in the Boiler builds its Pressure, which bursts at 6. The Press makes
// Alloy from two Matter and a Steam, and Alloy is heavy: only Reinforced
// links carry it, one a beat. None of it reaches a seeded run.
import test from "node:test";
import assert from "node:assert/strict";
import * as F from "../../app/fold/sim.js";
import { TUTORIAL, BURST, KINDS } from "../../app/fold/content.js";

const BOILER = { id: "boiler", kind: "source", res: "steam", site: "s01", from: 1, name: "Boiler", boiler: true };
const QUARRY = { id: "quarry", kind: "source", res: "matter", site: "s02", from: 1, name: "Quarry" };
const ENGINE = { id: "engine", kind: "terminal", accepts: ["steam"], site: "s21", from: 1, name: "Engine" };
const FOUNDRY = { id: "foundry", kind: "terminal", accepts: ["alloy"], site: "s23", from: 1, name: "Foundry" };
const turn = (goals = [], supply = { boiler: 2, quarry: 2 }) => ({ name: "T", text: "", supply, goals });
const plan = (extra = {}) => ({
  kind: "campaign", job: "test", features: [BOILER, QUARRY, ENGINE, FOUNDRY], unlocks: { press: 1, reinforced: 1, capacitive: 1 },
  turns: [turn(), turn(), turn(), turn()], ...extra,
});
const play = (st, actions) => actions.reduce(F.applyAction, st);
const rich = (st) => ({ ...st, insight: 99 });

test("Steam goes straight from the Boiler to what takes it, and a Boiler drawn dry has no Pressure", () => {
  const st = play(F.newRun(plan()), [["link", "s01", "s21"]]);
  const tr = F.execute(st);
  assert.deepEqual(tr.delivered.map((d) => [d.res, d.beat]), [["steam", 1], ["steam", 2]]);
  assert.deepEqual(tr.left, { boiler: 0 });
  const r = F.runTurn(st);
  assert.equal(F.pressureOf(r.state, "boiler"), 0);
  assert.equal(r.state.stats.steamLost, 0);
});

test("Steam that has to wait is lost at the end of its beat: a Relay passes it on too late", () => {
  const st = play(rich(F.newRun(plan())), [["build", "s11", "relay"], ["link", "s01", "s11"], ["link", "s11", "s21"]]);
  const tr = F.execute(st);
  assert.equal(tr.delivered.length, 0);
  assert.deepEqual(tr.lost.map((x) => [x.site, x.beat, x.res, x.fleeting]), [["s11", 1, "steam", true], ["s11", 2, "steam", true]]);
  assert.equal(F.runTurn(st).state.stats.steamLost, 2);
});

test("an Instant link gets Steam through a Relay in the beat it leaves the Boiler", () => {
  let st = play(rich(F.newRun(plan({ unlocks: { instant: 1 } }))), [["build", "s11", "relay"], ["link", "s01", "s11"], ["link", "s11", "s21"]]);
  st = F.upgradeLink(st, F.linkIndex(st, "s11", "s21"), "instant");
  assert.deepEqual(F.execute(st).delivered.map((d) => d.beat), [1, 2]);
});

test("Steam left in the Boiler builds Pressure; a dry turn lets one off; at 6 it bursts: Stability, and a cold turn", () => {
  const supply = { boiler: 3, quarry: 0 };
  const p = plan({ turns: [turn([], supply), turn([], supply), turn([], supply), turn([], supply)] });
  let st = F.newRun(p);
  let r = F.runTurn(st);
  assert.equal(F.pressureOf(r.state, "boiler"), 3);
  assert.deepEqual(r.burst, []);
  r = F.runTurn(r.state);
  assert.equal(BURST, 6);
  assert.deepEqual(r.burst, ["boiler"]);
  assert.equal(r.loss, 1);
  assert.equal(r.state.stability, 2);
  assert.equal(F.pressureOf(r.state, "boiler"), 0);
  assert.equal(r.state.stats.bursts, 1);
  assert.equal(r.state.stats.pressurePeak, BURST);
  // The turn after a burst, the Boiler is cold.
  st = r.state;
  assert.equal(F.supplyOf(st, BOILER), 0);
  assert.equal(F.execute(st).left.boiler, 0);
  // A turn that draws it dry lets one off.
  let q = { ...F.newRun(p), pressure: { boiler: 2 } };
  q = play(q, [["link", "s01", "s21"]]);
  q = F.upgradeLink(rich(q), 0, "reinforced"); // two a beat: all three gone by beat 2
  assert.equal(F.execute(q).left.boiler, 0);
  assert.equal(F.pressureOf(F.runTurn(q).state, "boiler"), 1);
});

test("the Press makes Alloy from two Matter and a Steam that arrives as it works; only a Reinforced link carries Alloy", () => {
  const press = [["build", "s12", "press"], ["link", "s02", "s12"], ["link", "s01", "s12"], ["link", "s12", "s23"]];
  let st = play(rich(F.newRun(plan())), press);
  let tr = F.execute(st);
  // Matter arrives on beats 1 and 2; the first Steam can't wait for the
  // second Matter, the second Steam meets it.
  assert.deepEqual(tr.ops.map((o) => [o.site, o.beat]), [["s12", 2]]);
  assert.deepEqual(tr.lost.map((x) => [x.beat, x.res]), [[1, "steam"]]);
  assert.equal(tr.delivered.length, 0, "a plain link won't carry Alloy");
  st = { ...st, acted: false, upgraded: false };
  st = F.upgradeLink(st, F.linkIndex(st, "s12", "s23"), "reinforced");
  tr = F.execute(st);
  assert.deepEqual(tr.delivered.map((d) => [d.res, d.beat]), [["alloy", 3]]);
  assert.ok(KINDS.press.recipe.in.steam === 1 && KINDS.press.recipe.in.matter === 2);
});

test("Alloy is heavy: a Reinforced link carries one a beat, with room beside it for something light", () => {
  let st = play(rich(F.newRun(plan({ features: [BOILER, QUARRY, ENGINE, { ...FOUNDRY, accepts: ["alloy", "matter"] }] }))), [["build", "s12", "reservoir"], ["link", "s12", "s23"]]);
  st = F.upgradeLink(st, 0, "reinforced");
  st = { ...st, held: { s12: ["alloy", "alloy", "matter"] } };
  const tr = F.execute(st);
  assert.deepEqual(tr.delivered.map((d) => [d.res, d.beat]), [["alloy", 1], ["matter", 1], ["alloy", 2]]);
});

test("a Capacitive link keeps no Steam over the turn, and a Reservoir keeps none either", () => {
  let st = play(rich(F.newRun(plan())), [["build", "s11", "reservoir"], ["link", "s01", "s11"]]);
  const tr = F.execute(st);
  assert.deepEqual(tr.held, {});
  st = play(rich(F.newRun(plan({ features: [BOILER, QUARRY, { ...ENGINE, from: 9 }, FOUNDRY] }))), [["build", "s11", "binder"], ["link", "s01", "s11"]]);
  st = F.upgradeLink(st, 0, "capacitive");
  assert.deepEqual(F.execute(st).charged, {});
});

test("a campaign job may start with more slots, and Expand counts from there", () => {
  const st = F.newRun(plan({ slots: 7 }));
  assert.equal(st.slots, 7);
  assert.equal(F.expandCost(st), 3);
  assert.equal(F.expandMax(st), 10);
  assert.equal(F.cleanRun(JSON.parse(JSON.stringify(st)), () => plan({ slots: 7 })).slots, 7);
});

test("none of it reaches a seeded run or the tutorial: no Press, and no Steam or Alloy to filter for", () => {
  const st = F.newRun(TUTORIAL);
  assert.match(F.buildCheck(st, "s11", "press"), /no Press/);
  assert.equal(F.resInPlay(st, "steam"), false);
  assert.equal(F.resInPlay(st, "alloy"), false);
  assert.equal(F.resInPlay(st, "cell"), true);
  const job = F.newRun(plan());
  assert.equal(F.resInPlay(job, "steam"), true);
  assert.equal(F.resInPlay(job, "alloy"), true);
  // A saved tutorial run with a Press on it (it can't be built there) loses it.
  const raw = JSON.parse(JSON.stringify({ ...st, nodes: { s11: { kind: "press", uid: 1 } } }));
  assert.deepEqual(F.cleanRun(raw).nodes, {});
});

test("Pressure, a cold Boiler and the new stats survive a save", () => {
  const supply = { boiler: 3, quarry: 0 };
  const p = plan({ turns: [turn([], supply), turn([], supply), turn([], supply), turn([], supply)] });
  let st = F.runTurn(F.newRun(p)).state;
  st = F.runTurn(st).state; // burst: cold on turn 3
  const back = F.cleanRun(JSON.parse(JSON.stringify(st)), () => p);
  assert.deepEqual(back.cold, { boiler: 3 });
  assert.equal(back.stats.bursts, 1);
  assert.equal(back.stats.steamLeft, 6);
  const once = F.cleanRun(JSON.parse(JSON.stringify(F.runTurn(F.newRun(p)).state)), () => p);
  assert.deepEqual(once.pressure, { boiler: 3 });
});
