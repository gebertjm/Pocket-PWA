// Fold 1.24.0: the Belltower's rules. A turn that chimes has a fourth beat.
// An Escapement gives Moments, a Chronometer banks them, and one pays for a
// Rewind of the turn just played. An Echo sends again, next turn, what it
// passed. The Heartspring holds all four Wonders at once. None of it
// reaches the tutorial or a seeded run.
import test from "node:test";
import assert from "node:assert/strict";
import * as F from "../../app/fold/sim.js";
import { TUTORIAL, BEATS, CHIME_BEATS, MOMENT_MAX, CAMPAIGN_UNLOCKS, UNLOCKABLE, KINDS, RES } from "../../app/fold/content.js";
import { generate } from "../../app/fold/gen.js";

const SPARK = { id: "spark", kind: "source", res: "charge", site: "s00", from: 1, name: "Spark" };
const QUARRY = { id: "quarry", kind: "source", res: "matter", site: "s02", from: 1, name: "Quarry" };
const ESC = { id: "esc", kind: "source", res: "moment", site: "s04", from: 1, name: "Escapement" };
const CLINIC = { id: "clinic", kind: "terminal", accepts: ["cell", "charge"], site: "s30", from: 1, name: "Clinic" };
const CHRONO = { id: "chrono", kind: "terminal", accepts: ["moment"], chrono: true, site: "s34", from: 1, name: "Chronometer" };
const turn = (extra = {}) => ({ name: "T", text: "", supply: { spark: 2, quarry: 0, esc: 0 }, goals: [], ...extra });
const plan = (extra = {}) => ({
  kind: "campaign", job: "test", board: { cols: 5, rows: 5 }, features: [SPARK, QUARRY, CLINIC], unlocks: { echo: 1 },
  turns: [turn(), turn(), turn(), turn()], ...extra,
});
const rich = (st) => ({ ...st, insight: 99, slots: 9 });
const setUp = (st, actions) => actions.reduce((s, a) => ({ ...F.applyAction(s, a), acted: false, upgraded: false }), rich(st));
const beatsAt = (tr, id) => tr.delivered.filter((d) => d.at === id).map((d) => d.beat);

test("a five by five board", () => {
  assert.equal(F.boardSites(F.newRun(plan())).length, 25);
  assert.equal(F.buildCheck(rich(F.newRun(plan())), "s44", "relay"), null);
});

// ---------- The Fourth Beat ----------

test("a turn that chimes has four beats, and only then can anything arrive on beat 4", () => {
  const p = plan({ turns: [turn({ supply: { spark: 4 }, chime: true }), turn({ supply: { spark: 4 } })] });
  let st = setUp(F.newRun(p), [["link", "s00", "s30"]]);
  assert.equal(F.beatsOf(st), CHIME_BEATS);
  const tr = F.execute(st);
  assert.equal(tr.frames.length, CHIME_BEATS + 1, "a frame for each beat, and one before");
  assert.deepEqual(beatsAt(tr, "clinic"), [1, 2, 3, 4]);
  st = F.runTurn(st).state;
  assert.equal(st.stats.beat4, 1);
  assert.equal(st.stats.beat4Turns, 1);
  assert.equal(F.beatsOf(st), BEATS);
  assert.deepEqual(beatsAt(F.execute(st), "clinic"), [1, 2, 3], "an ordinary turn still has three");
  assert.equal(F.beatsOf(F.newRun(TUTORIAL)), BEATS);
  assert.equal(F.execute(F.newRun(generate(5).plan)).frames.length, BEATS + 1, "seeded runs never chime");
});

test("a goal on beat 4 counts only what arrives in that beat; a goal by beat 3 on a chiming turn says so", () => {
  const on4 = { at: "clinic", res: "charge", n: 1, by: 4, on: 4, must: true, reward: 1 };
  const by3 = { at: "clinic", res: "charge", n: 2, by: 3, must: true, reward: 1 };
  const all = { at: "clinic", res: "charge", n: 2, by: 4, must: true, reward: 1 };
  const p = plan({ turns: [turn({ supply: { spark: 3 }, chime: true, goals: [on4, by3, all] }), turn()] });
  const st = setUp(F.newRun(p), [["link", "s00", "s30"]]);
  assert.deepEqual(F.goalCounts(st, F.execute(st)), [0, 3, 3], "three Charges, on beats 1 to 3");
  const late = setUp(F.newRun(p), [["build", "s10", "relay"], ["link", "s00", "s10"], ["link", "s10", "s30"]]);
  assert.deepEqual(F.goalCounts(late, F.execute(late)), [1, 2, 3], "a Relay makes them a beat later");
  assert.equal(F.goalText(st, on4), "a Charge to the Clinic on beat 4");
  assert.equal(F.goalText(st, by3), "2 Charges to the Clinic by beat 3");
  assert.equal(F.goalText(st, all), "2 Charges to the Clinic");
});

// ---------- Moments and Rewind ----------

const timed = (extra = {}) => plan({
  features: [SPARK, QUARRY, ESC, CLINIC, CHRONO],
  turns: [turn({ supply: { spark: 2, esc: 2 } }), turn({ supply: { spark: 2, esc: 2 } }), turn({ supply: { spark: 2, esc: 1 } }), turn()],
  ...extra,
});

test("an Escapement gives Moments; a Chronometer banks them, three at most; no part works one", () => {
  assert.deepEqual(RES.moment.atoms, { q: 0, m: 0 }, "borrowed time holds no Charge or Matter");
  let st = setUp(F.newRun(timed()), [["build", "s24", "relay"], ["link", "s04", "s24"], ["link", "s24", "s34"]]);
  assert.equal(st.moments, 0);
  const tr = F.execute(st);
  assert.deepEqual(beatsAt(tr, "chrono"), [2, 3], "a Moment passes a Relay like anything else");
  st = F.runTurn(st).state;
  assert.equal(st.moments, 2);
  st = F.runTurn(st).state;
  assert.equal(st.moments, MOMENT_MAX, "the Chronometer holds three");
  assert.equal(st.stats.banked, 3);
  // A Binder has no use for one: it waits there, and the Clinic turns one away.
  const odd = setUp(F.newRun(timed()), [["build", "s14", "binder"], ["link", "s04", "s14"], ["link", "s04", "s30"]]);
  const tr2 = F.execute(odd);
  assert.equal(tr2.ops.length, 0);
  assert.deepEqual(tr2.rejected.map((r) => r.res), ["moment"]);
  assert.equal(F.goalText(st, { at: "chrono", res: "moment", n: 2, by: 3 }), "2 Moments to the Chronometer");
});

test("a Rewind undoes the turn just played, its change and its result, for a Moment", () => {
  let st = setUp(F.newRun(timed()), [["build", "s24", "relay"], ["link", "s04", "s24"], ["link", "s24", "s34"], ["link", "s00", "s30"]]);
  assert.match(F.rewindCheck(st), /no turn to undo/);
  st = F.runTurn(st).state; // turn 1: two Moments banked
  assert.match(F.rewindCheck(F.runTurn(F.newRun(timed())).state), /holds none/);
  // Turn 2: a change, then the turn is run.
  const startOf2 = st;
  st = F.applyAction(st, ["build", "s20", "binder"]);
  const ran = F.runTurn(st).state;
  assert.equal(ran.turn, 3);
  assert.equal(ran.moments, 3);
  const back = F.rewind(ran);
  assert.equal(back.turn, 2, "back to the start of turn 2");
  assert.equal(back.nodes.s20, undefined, "its change is undone too");
  assert.equal(back.acted, false, "so the turn can be changed again");
  assert.equal(back.moments, 2, "the Moment turn 2 banked is lost with it, but it pays for the Rewind");
  assert.equal(back.insight, startOf2.insight);
  assert.deepEqual(back.log, startOf2.log);
  assert.equal(back.stats.rewinds, 1);
  assert.match(F.rewindCheck(back), /no turn to undo/, "only the turn just played, once");
  // Played again, differently.
  const again = F.runTurn(F.applyAction(back, ["build", "s21", "binder"])).state;
  assert.equal(again.nodes.s21.kind, "binder");
  assert.equal(again.stats.rewinds, 1, "the count of Rewinds survives the turns after");
  assert.equal(again.moments, 3);
  // Turn 3 banks nothing (the Chronometer is full): a Rewind costs one.
  const third = F.runTurn(again).state;
  assert.equal(F.rewindCheck(third), null);
  const back3 = F.applyAction(third, ["rewind"]);
  assert.equal(back3.turn, 3);
  assert.equal(back3.moments, 2);
  assert.equal(back3.stats.rewinds, 2);
});

test("a lost job can be rewound; a won one can't; a job without a Chronometer keeps no past", () => {
  const must = { at: "clinic", res: "cell", n: 1, by: 3, must: true, reward: 1 };
  const p = timed({ stability: 1, turns: [turn({ supply: { esc: 2 } }), turn({ supply: { esc: 1 }, goals: [must] }), turn()] });
  let st = setUp(F.newRun(p), [["link", "s04", "s34"]]);
  st = F.runTurn(st).state;
  st = F.runTurn(st).state;
  assert.equal(st.phase, "lost");
  const back = F.rewind(st);
  assert.equal(back.phase, "play");
  assert.equal(back.turn, 2);
  assert.equal(back.stability, 1);
  // Won.
  let won = setUp(F.newRun(timed({ turns: [turn({ supply: { esc: 2 } }), turn()] })), [["link", "s04", "s34"]]);
  won = F.runTurn(F.runTurn(won).state).state;
  assert.equal(won.phase, "won");
  assert.match(F.rewindCheck(won), /finished/);
  // No Chronometer: nothing extra to save.
  const plain = F.runTurn(setUp(F.newRun(plan()), [["link", "s00", "s30"]])).state;
  assert.equal(plain.back, undefined);
  assert.equal(plain.mark, undefined);
  assert.equal(plain.moments, undefined);
  assert.match(F.rewindCheck(plain), /no Chronometer/);
});

test("Moments, and the turn that can be undone, survive a save; nonsense doesn't", () => {
  const planOf = () => timed();
  let st = setUp(F.newRun(timed()), [["link", "s04", "s34"], ["link", "s00", "s30"]]);
  st = F.runTurn(st).state;
  st = F.runTurn(F.applyAction(st, ["build", "s20", "binder"])).state;
  const saved = JSON.parse(JSON.stringify(st));
  const back = F.cleanRun(saved, planOf);
  assert.equal(back.moments, 3);
  assert.equal(back.back.turn, 2);
  assert.equal(back.back.back, undefined, "only one turn back");
  assert.equal(back.mark.turn, 3);
  assert.deepEqual(F.rewind(back).nodes, F.rewind(st).nodes);
  const bad = F.cleanRun({ ...saved, moments: 9, back: { ...saved.back, turn: 1 } }, planOf);
  assert.equal(bad.moments, 0);
  assert.equal(bad.back, null);
});

// ---------- Echo ----------

test("an Echo passes a token a beat, and next turn sends a copy of it in the same beat", () => {
  assert.ok(CAMPAIGN_UNLOCKS.includes("echo"));
  assert.ok(!UNLOCKABLE.includes("echo"), "never in a seeded run");
  const p = plan({ turns: [turn({ supply: { spark: 2 } }), turn({ supply: { spark: 0 } }), turn({ supply: { spark: 0 } })] });
  let st = setUp(F.newRun(p), [["build", "s20", "echo"], ["link", "s00", "s20"], ["link", "s20", "s30"]]);
  let tr = F.execute(st);
  assert.deepEqual(beatsAt(tr, "clinic"), [2, 3], "it passes one a beat, like a Relay");
  st = F.runTurn(st).state;
  const uid = st.nodes.s20.uid;
  assert.deepEqual(st.echo, { [uid]: ["charge", "charge", null] }, "it heard a Charge in beats 1 and 2");
  tr = F.execute(st);
  assert.deepEqual(tr.echoes.map((e) => e.beat), [1, 2]);
  assert.deepEqual(beatsAt(tr, "clinic"), [1, 2], "copies, with no Spark at all, and sent the beat they're made");
  st = F.runTurn(st).state;
  assert.deepEqual(st.echo, {}, "a copy it sends isn't something it heard");
  assert.deepEqual(F.execute(st).delivered, [], "so the echo fades");
  assert.equal(st.stats.echoed, 2);
});

test("an Echo hears what it passes, copies too, so Echoes in a row echo an echo; one can't be folded", () => {
  const p = plan({ turns: [turn({ supply: { spark: 1 } }), turn({ supply: { spark: 0 } }), turn({ supply: { spark: 0 } }), turn({ supply: { spark: 0 } })] });
  let st = setUp(F.newRun(p), [["build", "s10", "echo"], ["build", "s20", "echo"], ["link", "s00", "s10"], ["link", "s10", "s20"], ["link", "s20", "s30"]]);
  const got = [];
  for (let t = 0; t < 3; t++) {
    const r = F.runTurn(st);
    got.push(beatsAt(r.trace, "clinic"));
    st = r.state;
  }
  // Turn 2: the second Echo's copy and the first's (passed on in beat 1)
  // share one link, a beat apart. Turn 3: the second heard the first's copy
  // in beat 1, and echoes it.
  assert.deepEqual(got, [[3], [2, 3], [1]], "the first Echo's copy passes the second, which echoes it a turn later");
  assert.match(F.foldPlan(st, ["s10", "s20"]).reason, /An Echo can't be folded/);
});

test("an Echo's beat 4 is heard only on a turn that chimes, and sent only on another", () => {
  const p = plan({ turns: [turn({ supply: { spark: 4 }, chime: true }), turn({ supply: { spark: 0 } }), turn({ supply: { spark: 0 }, chime: true })] });
  let st = setUp(F.newRun(p), [["build", "s20", "echo"], ["link", "s00", "s20"], ["link", "s20", "s30"]]);
  st = F.runTurn(st).state;
  assert.deepEqual(Object.values(st.echo), [["charge", "charge", "charge", "charge"]]);
  const r = F.runTurn(st);
  assert.deepEqual(r.trace.echoes.map((e) => e.beat), [1, 2, 3], "three beats: the fourth echo isn't sent");
});

test("what an Echo heard survives a save, by the part; nonsense doesn't", () => {
  const p = plan({ turns: [turn({ supply: { spark: 2 } }), turn({ supply: { spark: 0 } })] });
  let st = setUp(F.newRun(p), [["build", "s20", "echo"], ["build", "s21", "binder"], ["link", "s00", "s20"], ["link", "s20", "s30"]]);
  st = F.runTurn(st).state;
  const saved = JSON.parse(JSON.stringify(st));
  assert.deepEqual(F.cleanRun(saved, () => p).echo, st.echo);
  const junk = { ...saved, echo: { [st.nodes.s21.uid]: ["charge"], [st.nodes.s20.uid]: ["gold", "charge"], 99: ["charge"] } };
  assert.deepEqual(F.cleanRun(junk, () => p).echo, { [st.nodes.s20.uid]: [null, "charge"] });
  // Moved, it remembers; taken down, it's gone.
  const moved = F.applyAction(st, ["move", "s20", "s10"]);
  assert.deepEqual(beatsAt(F.execute({ ...moved, links: [{ from: "s10", to: "s30", filter: null, up: null }] }), "clinic"), [1, 2]);
});

// ---------- Wonders ----------

test("a Wonder goal counts on the turn a fold earns it", () => {
  const g = { wonder: "time", n: 1, by: 3, must: false, reward: 2 };
  const st = F.newRun(plan({ turns: [turn({ goals: [g] }), turn()] }));
  assert.equal(F.goalText(st, g), "fold a Clockwork of Time");
  assert.equal(F.goalText(st, { wonder: "heart" }), "fold the Heartspring");
  assert.deepEqual(F.goalCounts(st, F.execute(st)), [0]);
  assert.deepEqual(F.goalCounts({ ...st, wondered: ["time"] }, F.execute(st)), [1]);
  assert.equal(F.runTurn({ ...st, wondered: ["time"] }).state.wondered, undefined, "only for the turn");
});

test("the Heartspring: an invention that holds all four Wonders, in itself or folded into it, only where a job asks for it", () => {
  const inv = (id, parts, wonders) => ({ id, name: id, in: { charge: 1 }, out: { cell: 1 }, parts, links: [], turn: 1, ...(wonders ? { wonders } : {}) });
  const bench = (p) => ({
    ...F.newRun(p),
    inventions: [
      inv("i1", [{ kind: "binder" }, { kind: "tuner" }], ["life", "time"]),
      inv("i2", [{ kind: "fold", inv: "i1" }, { kind: "tuner" }], ["ecosystem"]),
      inv("i3", [{ kind: "binder" }, { kind: "tuner" }], ["time"]),
    ],
  });
  const deep = inv("new", [{ kind: "fold", inv: "i2" }, { kind: "binder" }]); // three folds deep: Dream
  assert.deepEqual(F.wondersOf(bench(plan({ heart: true })), [], deep, { shared: false }), ["dream", "heart"]);
  assert.deepEqual(F.wondersOf(bench(plan()), [], deep, { shared: false }), ["dream"], "only in the job that asks for it");
  assert.deepEqual(F.wondersOf(bench({ ...plan(), heart: true, kind: "seeded", seed: 1 }), [], deep, { shared: false }), ["dream"], "never in a seeded run");
  const shallow = inv("new", [{ kind: "fold", inv: "i3" }, { kind: "fold", inv: "i1" }]);
  assert.deepEqual(F.wondersOf(bench(plan({ heart: true })), [], shallow, { shared: false }), [], "two deep, and no Triad: no Heartspring");
});

// ---------- The fog lifts ----------

test("a turn can lift the fog, for good", () => {
  const p = plan({ fog: true, turns: [turn(), turn({ lift: true }), turn()] });
  let st = rich(F.newRun(p));
  assert.ok(F.foggy(st));
  assert.match(F.buildCheck(st, "s44", "relay"), /fog/);
  st = F.runTurn(st).state;
  assert.ok(!F.foggy(st));
  assert.equal(F.buildCheck(st, "s44", "relay"), null);
  st = F.runTurn(st).state;
  assert.ok(!F.foggy(st));
});

test("the new part is described, and nothing new reaches the tutorial", () => {
  assert.equal(KINDS.echo.plural, "Echoes");
  assert.ok(KINDS.echo.unlock && KINDS.echo.slot && KINDS.echo.pass);
  const st = F.newRun(TUTORIAL);
  assert.equal(st.moments, undefined);
  assert.equal(st.mark, undefined);
  assert.match(F.buildCheck(st, "s11", "echo"), /./);
});
