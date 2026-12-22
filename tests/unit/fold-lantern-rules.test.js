// Fold 1.22.0: Lantern Row's rules. A campaign job may have a wider board.
// The Lens Grinder grinds what passes through it Fine, and a Fine delivery
// counts twice. A turn may be a night: Lanterns take only then, Skylights
// give only by day. In a job with Wear, a part seizes after six works until
// Oil reaches it. None of it reaches the tutorial or a seeded run.
import test from "node:test";
import assert from "node:assert/strict";
import * as F from "../../app/fold/sim.js";
import { TUTORIAL, KINDS, SITES, WEAR, CAMPAIGN_UNLOCKS } from "../../app/fold/content.js";

const SPARK = { id: "spark", kind: "source", res: "charge", site: "s00", from: 1, name: "Spark" };
const QUARRY = { id: "quarry", kind: "source", res: "matter", site: "s02", from: 1, name: "Quarry" };
const CLINIC = { id: "clinic", kind: "terminal", accepts: ["cell", "charge"], site: "s30", from: 1, name: "Clinic" };
const LANTERN = { id: "lantern", kind: "terminal", accepts: ["charge"], site: "s33", from: 1, name: "Lantern", night: true };
const SKY = { id: "sky", kind: "source", res: "charge", site: "s03", from: 1, name: "Skylight", day: true };
const OIL = { id: "oil", kind: "source", res: "oil", site: "s01", from: 1, name: "Oil Can" };
const turn = (goals = [], supply = { spark: 2, quarry: 2, sky: 2, oil: 0 }, extra = {}) => ({ name: "T", text: "", supply, goals, ...extra });
const plan = (extra = {}) => ({
  kind: "campaign", job: "test", features: [SPARK, QUARRY, CLINIC, LANTERN, SKY, OIL], unlocks: { lens: 1 },
  turns: [turn(), turn(), turn(), turn()], ...extra,
});
const play = (st, actions) => actions.reduce(F.applyAction, st);
const rich = (st) => ({ ...st, insight: 99, slots: 9 });
// Several changes in one turn, for setting a board up.
const setUp = (st, actions) => actions.reduce((s, a) => ({ ...F.applyAction(s, a), acted: false }), rich(st));

test("the standard board is still four by four: its sites, and their neighbours in the same order", () => {
  assert.equal(SITES.length, 16);
  assert.deepEqual(SITES.map((s) => s.id).slice(0, 5), ["s00", "s01", "s02", "s03", "s10"]);
  assert.deepEqual(F.NEIGHBOURS.s11.filter((s) => SITES.some((x) => x.id === s)), ["s01", "s02", "s10", "s12", "s21", "s22"]);
  const st = rich(F.newRun(TUTORIAL));
  assert.deepEqual(F.boardOf(st), { cols: 4, rows: 4 });
  assert.equal(F.boardSites(st).length, 16);
  assert.match(F.buildCheck(st, "s04", "relay"), /Nothing can be built there/);
  assert.match(F.buildCheck(st, "s40", "relay"), /Nothing can be built there/);
});

test("a campaign job can be five wide, or five by five, and only its own sites can be used", () => {
  const wide = rich(F.newRun(plan({ board: { cols: 5, rows: 4 } })));
  assert.deepEqual(F.boardOf(wide), { cols: 5, rows: 4 });
  assert.equal(F.boardSites(wide).length, 20);
  assert.equal(F.buildCheck(wide, "s04", "relay"), null);
  assert.match(F.buildCheck(wide, "s40", "relay"), /Nothing can be built there/);
  const big = rich(F.newRun(plan({ board: { cols: 5, rows: 5 } })));
  assert.equal(F.boardSites(big).length, 25);
  assert.equal(F.buildCheck(big, "s44", "relay"), null);
  // A board can't be smaller than standard, or bigger than five by five.
  assert.deepEqual(F.boardOf({ plan: { board: { cols: 3, rows: 9 } } }), { cols: 4, rows: 4 });
  // And a part on a far site works: neighbours reach the new column.
  const st = setUp(wide, [["build", "s14", "relay"], ["build", "s23", "relay"], ["link", "s03", "s14"], ["link", "s14", "s23"]]);
  assert.deepEqual(F.NEIGHBOURS.s14, ["s04", "s13", "s24"]);
  assert.ok(F.execute(st).frames.at(-1).hold.s23?.length);
});

test("a save keeps parts on the wider board's own sites, and drops any off it", () => {
  let st = setUp(F.newRun(plan({ board: { cols: 5, rows: 4 } })), [["build", "s04", "relay"], ["build", "s11", "relay"]]);
  const raw = JSON.parse(JSON.stringify(st));
  raw.nodes.s40 = { kind: "relay", uid: 77 };
  const back = F.cleanRun(raw, (p) => p.job === "test" && plan({ board: { cols: 5, rows: 4 } }));
  assert.deepEqual(Object.keys(back.nodes).sort(), ["s04", "s11"]);
});

test("the Lens Grinder grinds what passes Fine; a Fine delivery counts twice, and a Fine goal counts only Fine", () => {
  const goals = [{ at: "clinic", res: "charge", n: 4, by: 4, reward: 2 }, { at: "clinic", res: "charge", n: 2, by: 4, fine: true, reward: 3 }];
  const p = plan({ turns: [turn(goals, { spark: 2 }), turn(), turn(), turn()] });
  let st = setUp(F.newRun(p), [["build", "s10", "lens"], ["link", "s00", "s10"], ["link", "s10", "s30"]]);
  const tr = F.execute(st);
  assert.deepEqual(tr.delivered.map((d) => [d.res, d.beat, d.fine]), [["charge", 2, true], ["charge", 3, true]]);
  assert.deepEqual(F.goalCounts(st, tr), [4, 2]);
  const r = F.runTurn(st);
  assert.equal(r.gain, 5);
  assert.equal(r.state.stats.fine, 2);
  assert.equal(r.state.stats.plain, 0);
  // Without the Lens Grinder the same two count once each.
  st = setUp(F.newRun(p), [["link", "s00", "s30"]]);
  assert.deepEqual(F.goalCounts(st, F.execute(st)), [2, 0]);
});

test("Fine stays Fine through a Relay, but a part that works a Fine token makes something plain", () => {
  const p = plan({ turns: [turn([], { spark: 1, quarry: 1 }), turn(), turn(), turn()] });
  let st = setUp(F.newRun(p), [["build", "s10", "lens"], ["build", "s20", "relay"], ["link", "s00", "s10"], ["link", "s10", "s20"], ["link", "s20", "s30"]]);
  assert.deepEqual(F.execute(st).delivered.map((d) => d.fine), [true]);
  st = setUp(F.newRun(p), [["build", "s10", "lens"], ["build", "s11", "binder"], ["link", "s00", "s10"], ["link", "s10", "s11"], ["link", "s02", "s11"], ["link", "s11", "s30"]]);
  const tr = F.execute(st);
  assert.deepEqual(tr.delivered.map((d) => [d.res, Boolean(d.fine)]), [["cell", false]]);
  // The moving token is marked as it goes, for the screen.
  assert.ok(tr.frames.some((f) => f.moves.some((m) => m.fine && m.from === "s10")));
});

test("nothing stays Fine overnight: a Reservoir keeps it plain", () => {
  const p = plan({ turns: [turn([], { spark: 3 }), turn([], {}), turn(), turn()] });
  let st = setUp(F.newRun(p), [["build", "s10", "lens"], ["build", "s20", "reservoir"], ["link", "s00", "s10"], ["link", "s10", "s20"]]);
  const r = F.runTurn(st);
  assert.ok(r.state.held.s20.length);
  st = play(r.state, [["link", "s20", "s30"]]);
  const tr = F.execute(st);
  assert.ok(tr.delivered.length);
  assert.ok(tr.delivered.every((d) => !d.fine));
});

test("a Market Stall pays twice for a Fine token, and an Order Book counts it twice", () => {
  const STALL = { id: "stall", kind: "terminal", accepts: ["charge"], site: "s31", from: 1, name: "Stall", stall: [2, 1] };
  const p = plan({
    features: [SPARK, STALL], books: [{ id: "bk", res: "charge", n: 9, from: 1, until: 4, reward: 1 }],
    turns: [turn([], { spark: 2 }), turn(), turn(), turn()],
  });
  const st = setUp(F.newRun(p), [["build", "s10", "lens"], ["link", "s00", "s10"], ["link", "s10", "s31"]]);
  const r = F.runTurn(st);
  assert.equal(r.sold, 6);
  assert.equal(r.state.books.bk, 4);
});

test("the Lens Grinder can't be folded, and only a campaign job that unlocks it offers it", () => {
  assert.ok(CAMPAIGN_UNLOCKS.includes("lens"));
  assert.equal(KINDS.lens.slot, true);
  const seeded = rich(F.newRun(TUTORIAL));
  assert.match(F.buildCheck(seeded, "s11", "lens"), /no Lens Grinder/);
  const p = plan({ turns: [turn([], { spark: 1, quarry: 1 }), turn(), turn(), turn()] });
  let st = setUp(F.newRun(p), [["build", "s10", "lens"], ["build", "s11", "binder"], ["link", "s00", "s10"], ["link", "s10", "s11"], ["link", "s02", "s11"], ["link", "s11", "s30"]]);
  st = F.runTurn(st).state;
  assert.match(F.foldPlan(st, ["s11", "s10"]).reason, /Lens Grinder can't be folded/);
});

test("Lamps take only at night (by day their links carry nothing); Skylights give only by day", () => {
  const p = plan({
    features: [SKY, SPARK, LANTERN],
    turns: [turn([], { sky: 2, spark: 2 }), turn([], { sky: 2, spark: 2 }, { night: true }), turn(), turn()],
  });
  let st = setUp(F.newRun(p), [["link", "s00", "s33"]]);
  assert.equal(F.isNight(st), false);
  let tr = F.execute(st);
  assert.equal(tr.delivered.length, 0);
  assert.deepEqual(tr.rejected, [], "nothing is turned away: it waits");
  assert.equal(F.supplyOf(st, SKY), 2);
  st = F.runTurn(st).state;
  assert.equal(F.isNight(st), true);
  assert.equal(F.supplyOf(st, SKY), 0);
  tr = F.execute(st);
  assert.deepEqual(tr.delivered.map((d) => d.at), ["lantern", "lantern"]);
  const r = F.runTurn(st);
  assert.equal(r.state.stats.nights, 1);
  assert.equal(r.state.stats.nightLit, 1);
});

test("what a Reservoir keeps from the last day into a night is counted as carried", () => {
  const p = plan({
    features: [SKY, LANTERN],
    turns: [turn([], { sky: 3 }), turn([], {}, { night: true }), turn(), turn()],
  });
  let st = setUp(F.newRun(p), [["build", "s13", "reservoir"], ["link", "s03", "s13"]]);
  let r = F.runTurn(st);
  assert.equal(r.state.stats.carried, 2);
  st = setUp(r.state, [["build", "s23", "relay"], ["link", "s13", "s23"], ["link", "s23", "s33"]]);
  r = F.runTurn(st);
  assert.equal(r.trace.delivered.length, 2);
  assert.equal(r.state.stats.nightLit, 1);
});

test("Wear: a part seizes after six works and does nothing more until Oil reaches it", () => {
  assert.equal(WEAR, 6);
  const p = plan({ wear: true, turns: [turn([], { spark: 3, quarry: 3 }), turn([], { spark: 3, quarry: 3 }), turn([], { spark: 3, quarry: 3, oil: 1 }), turn()] });
  let st = setUp(F.newRun(p), [["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s30"]]);
  const uid = st.nodes.s11.uid;
  let r = F.runTurn(st);
  assert.equal(r.trace.ops.length, 3);
  assert.equal(r.state.wear[uid], 3);
  assert.deepEqual(r.trace.seized, []);
  assert.equal(F.wearOf(r.state, r.state.nodes.s11), 3);
  r = F.runTurn(r.state);
  assert.equal(r.trace.ops.length, 3, "three more works, and it seizes on the last");
  assert.deepEqual(r.trace.seized, ["s11"]);
  assert.equal(r.state.stats.seized, 1);
  assert.equal(r.state.wear[uid], WEAR);
  // Seized, it does nothing.
  assert.equal(F.execute(r.state).ops.length, 0);
  // Oil, by a Relay, which doesn't wear: the Binder works again from the
  // beat it arrives.
  st = setUp(r.state, [["build", "s10", "relay"], ["link", "s01", "s10"], ["link", "s10", "s11"]]);
  r = F.runTurn(st);
  assert.deepEqual(r.trace.oiled.map((o) => [o.site, o.beat]), [["s11", 2]]);
  assert.deepEqual(r.trace.ops.filter((o) => o.site === "s11").map((o) => o.beat), [2, 3]);
  assert.equal(r.state.stats.oiled, 1);
  assert.equal(r.state.wear.s10, undefined);
});

test("without Wear nothing wears, and Oil doesn't oil; a moved part keeps its Wear; a save keeps it", () => {
  const p = plan({ turns: [turn([], { spark: 3, quarry: 3, oil: 1 }), turn([], { spark: 3, quarry: 3 }), turn([], { spark: 3, quarry: 3 }), turn()] });
  let st = setUp(F.newRun(p), [["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s30"], ["link", "s01", "s11"]]);
  let r = F.runTurn(st);
  assert.deepEqual(r.trace.oiled, []);
  r = F.runTurn(F.runTurn(r.state).state);
  assert.equal(r.trace.ops.length, 3);
  assert.equal(F.wearOf(r.state, r.state.nodes.s11), 0);
  const w = plan({ wear: true });
  st = setUp(F.newRun(w), [["build", "s11", "binder"], ["link", "s00", "s11"], ["link", "s02", "s11"], ["link", "s11", "s30"]]);
  st = F.runTurn(st).state;
  assert.equal(F.wearOf(st, st.nodes.s11), 2);
  const moved = F.move({ ...st, insight: 99 }, "s11", "s12");
  assert.equal(F.wearOf(moved, moved.nodes.s12), 2);
  const back = F.cleanRun(JSON.parse(JSON.stringify(st)), (x) => x.job === "test" && plan({ wear: true }));
  assert.equal(F.wearOf(back, back.nodes.s11), 2);
  // A Relay never wears; nor does a Reservoir.
  assert.equal(F.wears({ kind: "relay" }), false);
  assert.equal(F.wears({ kind: "reservoir" }), false);
  assert.equal(F.wears({ kind: "lens" }), true);
});

test("old saves and runs know nothing of it: no board, no nights, no Wear", () => {
  const st = F.newRun(TUTORIAL);
  assert.equal(st.wear, undefined);
  const tr = F.execute(st);
  assert.deepEqual(tr.wear, {});
  assert.deepEqual(tr.seized, []);
  assert.ok(F.resInPlay(st, "oil") === false);
});

test("an invention is well made: it seizes at twice the Wear", () => {
  assert.equal(F.wearLimit({ kind: "fold" }), WEAR * 2);
  assert.equal(F.wearLimit({ kind: "binder" }), WEAR);
  const st = { plan: { wear: true }, wear: { 5: WEAR } };
  assert.equal(F.isSeized(st, { kind: "binder", uid: 5 }), true);
  assert.equal(F.isSeized(st, { kind: "fold", uid: 5 }), false);
  assert.equal(F.isSeized({ plan: {}, wear: { 5: WEAR } }, { kind: "binder", uid: 5 }), false);
});
