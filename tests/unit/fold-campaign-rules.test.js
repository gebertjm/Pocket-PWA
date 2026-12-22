// Fold 1.20.0: the campaign's rules. Rhythm goals, Market Stalls, Order
// Books, Restorations (riveted parts and a budget of changes), the
// Prologue's floor of Stability, and saves of all of it.
import test from "node:test";
import assert from "node:assert/strict";
import * as F from "../../app/fold/sim.js";
import { TUTORIAL } from "../../app/fold/content.js";

const SPARK = { id: "spark", kind: "source", res: "charge", site: "s01", from: 1, name: "Spark" };
const QUARRY = { id: "quarry", kind: "source", res: "matter", site: "s02", from: 1, name: "Quarry" };
const CLINIC = { id: "clinic", kind: "terminal", accepts: ["cell"], site: "s21", from: 1, name: "Clinic" };
const turn = (goals = [], supply = { spark: 2, quarry: 2 }, extra = {}) => ({ name: "T", text: "", supply, goals, ...extra });
const plan = (extra = {}) => ({ kind: "campaign", job: "test", features: [SPARK, QUARRY, CLINIC], turns: [turn(), turn()], ...extra });
const binderLine = [["build", "s11", "binder"], ["link", "s01", "s11"], ["link", "s02", "s11"], ["link", "s11", "s21"]];
const play = (st, actions) => actions.reduce(F.applyAction, st);

test("a Binder line delivers its Cells on beats 2 and 3 (the shape the rhythm tests rely on)", () => {
  const st = play(F.newRun(plan()), binderLine);
  assert.deepEqual(F.execute(st).delivered.map((d) => d.beat), [2, 3]);
});

test("a Rhythm goal wants exactly its count in each beat: a gap or an extra breaks it", () => {
  const g = (rhythm) => ({ at: "clinic", res: "cell", rhythm, n: 1, by: 3, must: true, reward: 2 });
  for (const [rhythm, ok] of [[[0, 1, 1], true], [[1, 0, 1], false], [[0, 1, 0], false], [[0, 2, 1], false]]) {
    const st = play(F.newRun(plan({ turns: [turn([g(rhythm)]), turn()] })), binderLine);
    const r = F.runTurn(st);
    assert.equal(r.met[0], ok, `rhythm ${rhythm}`);
    assert.equal(r.state.stability, ok ? 3 : 2);
    assert.equal(r.state.stats.rhythmMissed, ok ? 0 : 1);
  }
  const st = F.newRun(plan());
  assert.equal(F.goalText(st, g([1, 0, 1])), "a Cell to the Clinic on beats 1 and 3, and none on 2");
  assert.equal(F.goalText(st, g([0, 1, 1])), "a Cell to the Clinic on beats 2 and 3, and none on 1");
});

test("a Market Stall pays for what it takes, at a falling price, and the stats keep it", () => {
  const stall = { ...CLINIC, id: "stall", name: "Stall", stall: [3, 2, 1] };
  const st = play(F.newRun(plan({ features: [SPARK, QUARRY, stall] })), binderLine);
  assert.deepEqual(F.stallPay(st, F.execute(st)), { stall: { n: 2, pay: 5 } });
  const r = F.runTurn(st);
  assert.equal(r.sold, 5);
  assert.equal(r.state.insight, st.insight + 5);
  assert.equal(r.state.stats.sold, 5);
  assert.deepEqual(r.state.stats.stalls, ["stall"]);
  // Past the end of its prices, a stall still takes, for nothing.
  const many = play(F.newRun(plan({ features: [SPARK, QUARRY, { ...stall, stall: [1] }] })), binderLine);
  assert.equal(F.runTurn(many).sold, 1);
});

test("an Order Book fills across turns, pays once when full, and costs Stability if it isn't by its turn", () => {
  const book = (n) => ({ id: "lamp", res: "cell", n, from: 1, until: 2, must: true, reward: 4, name: "Lamp oil" });
  let st = play(F.newRun(plan({ books: [book(3)] })), binderLine);
  assert.deepEqual(F.bookProgress(st, F.execute(st)).map((p) => [p.before, p.now]), [[0, 2]]);
  let r = F.runTurn(st);
  assert.equal(r.state.books.lamp, 2);
  assert.equal(r.bookGain, 0);
  r = F.runTurn(r.state);
  assert.equal(r.state.books.lamp, 3, "it stops at what it asks for");
  assert.equal(r.bookGain, 4);
  assert.equal(r.state.stats.books.lamp, 2, "filled on turn 2");
  assert.equal(r.state.stability, 3);
  // Too many asked: on its last turn, the book is missed.
  st = play(F.newRun(plan({ books: [book(5)] })), binderLine);
  r = F.runTurn(F.runTurn(st).state);
  assert.equal(r.books[0].failed, true);
  assert.equal(r.state.stability, 2);
  assert.equal(r.state.phase, "won", "the job ends after its last turn");
  // A book that's full takes no more.
  st = play(F.newRun(plan({ books: [{ ...book(2), until: 2 }] })), binderLine);
  r = F.runTurn(F.runTurn(st).state);
  assert.equal(r.bookGain, 0, "paid on turn 1, not again");
});

test("a Restoration: riveted parts stay put, every edit spends the budget, and there's no turn's change", () => {
  const pre = {
    nodes: { s11: { kind: "binder", riveted: true }, s12: { kind: "relay" } },
    links: [{ from: "s01", to: "s11", riveted: true }, { from: "s02", to: "s11", riveted: true }, { from: "s11", to: "s12" }],
  };
  let st = F.newRun(plan({ budget: 3, prebuilt: pre, insight: 5, unlocks: { reinforced: 1 } }));
  assert.equal(F.changesLeft(st), 3);
  assert.equal(st.nodes.s11.riveted, true);
  assert.equal(st.links[0].riveted, true);
  assert.throws(() => F.demolish(st, "s11"), /riveted/);
  assert.equal(F.moveCheck(st, "s11", "s10"), "It's riveted in place: it can't be moved, taken down or folded.");
  assert.throws(() => F.removeLink(st, 0), /riveted/);
  assert.throws(() => F.setFilter(st, 0, "charge"), /riveted/);
  assert.throws(() => F.sendFirst(st, 1), /riveted/);
  assert.ok(F.reverseCheck(st, 0));
  // Two builds in one turn: there's no turn's change, only the budget.
  st = play(st, [["build", "s22", "tuner"], ["link", "s12", "s21"]]);
  assert.equal(st.acted, false);
  assert.equal(F.changesLeft(st), 1);
  assert.equal(F.overtimeCheck(st), "A Restoration has its own count of changes.");
  // A riveted link can be upgraded, and that's a change too.
  st = F.applyAction(st, ["upgrade", "s01", "s11", "reinforced"]);
  assert.equal(F.changesLeft(st), 0);
  assert.equal(F.linkCheck(st, "s22", "s21"), "No changes left. Run it as it stands, or undo.");
  assert.equal(F.buildCheck(st, "s23", "relay"), "No changes left. Run it as it stands, or undo.");
  assert.throws(() => F.removeLink(st, 2), /No changes left/);
  // The unriveted relay can be taken down while changes are left.
  const early = F.newRun(plan({ budget: 1, prebuilt: pre }));
  assert.equal(F.changesLeft(F.demolish(early, "s12")), 0);
  // Running the turn keeps the count.
  assert.equal(F.runTurn(st).state.changes, 3);
});

test("the Prologue can't be lost, and a job may give more Stability (the assist), up to which Respite heals", () => {
  const miss = { at: "clinic", res: "cell", n: 9, by: 3, must: true, reward: 1 };
  let st = F.newRun(plan({ safe: true, stability: 1, turns: [turn([miss]), turn([miss])] }));
  st = F.runTurn(F.runTurn(st).state).state;
  assert.equal(st.stability, 1);
  assert.equal(st.phase, "won");
  st = F.newRun(plan({ stability: 4, turns: [turn([miss]), turn([], undefined, { event: { kind: "respite" } })] }));
  assert.equal(st.stability, 4);
  st = F.runTurn(st).state;
  assert.equal(st.stability, 4, "3 after the miss, and Respite heals to the job's most, 4");
});

test("stats for the stars: the most parts at once, Relays built, moves, links added, the first fold", () => {
  let st = play(F.newRun(plan({ insight: 9 })), [...binderLine, ["build", "s12", "relay"]]);
  st = F.runTurn(st).state;
  assert.equal(st.stats.peak, 1, "a Relay takes no slot");
  assert.equal(st.stats.relays, 1);
  assert.equal(st.stats.linksAdded, 3);
  st = F.applyAction(st, ["move", "s12", "s13"]);
  assert.equal(st.stats.moves, 1);
});

test("a campaign run saves and loads with its rivets, books, budget and stats; seeded and tutorial runs are as before", () => {
  const pre = { nodes: { s11: { kind: "binder", riveted: true } }, links: [{ from: "s01", to: "s11", riveted: true }] };
  const job = plan({ budget: 4, prebuilt: pre, books: [{ id: "b", res: "cell", n: 9, from: 1, until: 2, must: false, reward: 1 }] });
  let st = play(F.newRun(job), [["link", "s02", "s11"], ["link", "s11", "s21"]]);
  st = F.runTurn(st).state;
  const planOf = (raw) => (raw.job === "test" ? job : null);
  const back = F.cleanRun(JSON.parse(JSON.stringify(st)), planOf);
  assert.deepEqual(back, st);
  assert.equal(F.cleanRun(JSON.parse(JSON.stringify(st))), null, "a campaign run needs its job");
  // Rivets come from the job, not the save.
  const forged = JSON.parse(JSON.stringify(st));
  forged.links[1].riveted = true;
  forged.nodes.s11.riveted = false;
  const clean = F.cleanRun(forged, planOf);
  assert.equal(clean.links[1].riveted, undefined);
  assert.equal(clean.nodes.s11.riveted, true);
  const tut = F.newRun(TUTORIAL);
  assert.equal("books" in tut || "stats" in tut || "changes" in tut, false);
  assert.deepEqual(F.cleanRun(JSON.parse(JSON.stringify(tut))), tut);
});

test("a part with a riveted link can't be taken down or folded, so the rivet stays", () => {
  const pre = { nodes: { s11: { kind: "binder" }, s22: { kind: "tuner" } }, links: [{ from: "s01", to: "s11" }, { from: "s02", to: "s11" }, { from: "s11", to: "s22" }, { from: "s22", to: "s21", riveted: true }] };
  let st = F.newRun(plan({ budget: 5, prebuilt: pre, insight: 9 }));
  assert.equal(F.demolishCheck(st, "s22"), "A riveted link holds it: it can't be taken down or folded.");
  assert.throws(() => F.demolish(st, "s22"), /riveted link/);
  assert.equal(F.demolishCheck(st, "s11"), null);
  st = F.runTurn(st).state;
  assert.equal(F.foldPlan(st, ["s11", "s22"]).reason, "A riveted link holds it: it can't be taken down or folded.");
  // Nor moved: that would rewire the riveted link too.
  assert.equal(F.moveCheck(st, "s22", "s23"), "A riveted link holds it: it can't be taken down or folded.");
  assert.equal(F.moveCheck(st, "s11", "s10"), null);
});
