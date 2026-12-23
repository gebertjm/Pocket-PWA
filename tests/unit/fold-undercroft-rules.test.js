// Fold 1.23.0: the Undercroft's rules. A campaign job may have two decks,
// joined only by Shafts. In a job with Fog, a site is unknown until it is
// found, and a Lantern lights it. Mites walk a route each turn and chew the
// links they cross; a Sentry turns them away, and Oil clears their Nest.
// None of it reaches the tutorial or a seeded run.
import test from "node:test";
import assert from "node:assert/strict";
import * as F from "../../app/fold/sim.js";
import { TUTORIAL, SITES, ALL_SITES, CAMPAIGN_UNLOCKS, UNLOCKABLE, NEST_CLEAR, MITE_WEAR } from "../../app/fold/content.js";

const SPARK = { id: "spark", kind: "source", res: "charge", site: "s00", from: 1, name: "Spark" };
const OIL = { id: "oil", kind: "source", res: "oil", site: "s01", from: 1, name: "Oil Can" };
const CLINIC = { id: "clinic", kind: "terminal", accepts: ["cell", "charge"], site: "s30", from: 1, name: "Clinic" };
const DOWN = { id: "down", kind: "shaft", site: "s11", to: "u11", from: 1, name: "Shaft" };
const UP = { id: "up", kind: "shaft", site: "u13", to: "s13", from: 1, name: "Up Shaft" };
const VAULT = { id: "vault", kind: "terminal", accepts: ["charge", "cell"], site: "u30", from: 1, name: "Vault" };
const NEST = { id: "nest", kind: "terminal", nest: true, accepts: ["oil"], site: "s20", from: 1, name: "Nest" };
const turn = (extra = {}) => ({ name: "T", text: "", supply: { spark: 2, oil: 0 }, goals: [], ...extra });
const plan = (extra = {}) => ({
  kind: "campaign", job: "test", board: { cols: 5, rows: 4 }, features: [SPARK, OIL, CLINIC], unlocks: { lantern: 1, sentry: 1, insulated: 1, circuit: 1 },
  turns: [turn(), turn(), turn(), turn()], ...extra,
});
const rich = (st) => ({ ...st, insight: 99, slots: 9 });
// Several changes in one turn, for setting a board up.
const setUp = (st, actions) => actions.reduce((s, a) => ({ ...F.applyAction(s, a), acted: false, upgraded: false }), rich(st));
const beatsAt = (tr, id) => tr.delivered.filter((d) => d.at === id).map((d) => d.beat);

// ---------- Decks and Shafts ----------

test("the standard board and its neighbours are as they were; a lower deck is only there when a job has one", () => {
  assert.equal(SITES.length, 16);
  assert.ok(SITES.every((s) => s.id.startsWith("s")));
  assert.equal(ALL_SITES.filter((s) => s.deck === 1).length, 25);
  assert.deepEqual(F.NEIGHBOURS.s11, ["s01", "s02", "s10", "s12", "s21", "s22"]);
  assert.deepEqual(F.NEIGHBOURS.u11, ["u01", "u02", "u10", "u12", "u21", "u22"], "the lower deck's neighbours are its own");
  assert.equal(F.boardSites(F.newRun(TUTORIAL)).length, 16);
  assert.equal(F.boardSites(F.newRun(plan())).length, 20);
  const two = rich(F.newRun(plan({ decks: true, features: [SPARK, CLINIC, DOWN, VAULT] })));
  assert.equal(F.boardSites(two).length, 40);
  assert.equal(F.deckOf("u21"), 1);
  assert.equal(F.deckOf("s21"), 0);
  assert.match(F.buildCheck(rich(F.newRun(plan())), "u21", "relay"), /Nothing can be built there/);
  assert.equal(F.buildCheck(two, "u21", "relay"), null);
});

test("a link can't join the decks; a Shaft carries what reaches its mouth to its foot, a beat later", () => {
  let st = rich(F.newRun(plan({ decks: true, features: [SPARK, CLINIC, DOWN, VAULT] })));
  st = setUp(st, [["build", "u21", "relay"]]);
  assert.match(F.linkCheck(st, "s00", "u21"), /can't join the two decks/);
  assert.match(F.linkCheck(st, "s11", "s30"), /Shaft only takes/, "nothing leaves the mouth");
  assert.match(F.linkCheck(st, "u21", "u11"), /Shaft only gives/, "nothing goes into the foot");
  st = setUp(st, [["link", "s00", "s11"], ["link", "u11", "u30"]]);
  const tr = F.execute(st);
  assert.deepEqual(beatsAt(tr, "vault"), [2, 3], "one beat later than a link would bring them");
  // Straight across on one deck, the same Spark is a beat sooner.
  const flat = setUp(rich(F.newRun(plan({ decks: true, features: [SPARK, CLINIC, DOWN, VAULT] }))), [["link", "s00", "s30"]]);
  assert.deepEqual(beatsAt(F.execute(flat), "clinic"), [1, 2]);
  // A part with links stays on its deck.
  const moved = setUp(st, [["build", "s21", "relay"], ["link", "s00", "s21"]]);
  assert.match(F.moveCheck(moved, "s21", "u22"), /stay on its deck/);
});

test("Steam can't take a Shaft: it won't wait the beat", () => {
  const boiler = { id: "boiler", kind: "source", res: "steam", site: "s00", from: 1, name: "Boiler", boiler: true };
  const sink = { id: "sink", kind: "terminal", accepts: ["steam"], site: "u30", from: 1, name: "Engine" };
  const st = setUp(F.newRun(plan({ decks: true, features: [boiler, DOWN, sink], turns: [turn({ supply: { boiler: 2 } })] })), [["link", "s00", "s11"], ["link", "u11", "u30"]]);
  const tr = F.execute(st);
  assert.equal(tr.delivered.length, 0);
  assert.ok(tr.lost.some((d) => d.fleeting && d.site === "u11"));
});

test("a Circuit can run through both decks, by a Shaft down and a Shaft up", () => {
  let st = rich(F.newRun(plan({ decks: true, features: [SPARK, CLINIC, DOWN, UP, VAULT] })));
  st = setUp(st, [["build", "s12", "binder"], ["build", "u12", "tuner"], ["link", "s12", "s11"], ["link", "u11", "u12"], ["link", "u12", "u13"], ["link", "s13", "s12"]]);
  assert.deepEqual(F.topology(st).circuits, [["s12", "u12"]], "the Shafts' ends are stops, not parts of it");
});

test("Redundancy counts routes through either deck, on a board with more sites than 32 bits hold", () => {
  // A second Spark on the lower deck: its sites are past bit 32.
  const low = { id: "low", kind: "source", res: "charge", site: "u00", from: 1, name: "Low Spark" };
  const plan2 = plan({ decks: true, features: [SPARK, CLINIC, DOWN, VAULT, low], unlocks: { redundancy: 1 }, turns: [turn({ supply: { spark: 1, low: 1 } })] });
  let st = setUp(F.newRun(plan2), [["link", "s00", "s11"], ["link", "u11", "u30"], ["link", "u00", "u30"]]);
  let tr = F.execute(st);
  assert.deepEqual(beatsAt(tr, "vault"), [1, 2]);
  assert.deepEqual(tr.topo.redundant, ["vault"], "two sources, nothing shared");
  // Through one Relay on the lower deck, they share a part: not Redundant.
  st = setUp(F.newRun(plan2), [["build", "u20", "relay"], ["link", "s00", "s11"], ["link", "u11", "u20"], ["link", "u00", "u20"], ["link", "u20", "u30"]]);
  tr = F.execute(st);
  assert.equal(beatsAt(tr, "vault").length, 2);
  assert.deepEqual(tr.topo.redundant, []);
});

// ---------- Fog and Lanterns ----------

test("in the fog, only the fixtures and the sites by the sources can be seen; nothing is built or linked out there", () => {
  const hidden = { id: "cache", kind: "source", res: "charge", site: "s34", from: 1, name: "Cache", hidden: true };
  let st = rich(F.newRun(plan({ fog: true, features: [SPARK, CLINIC, hidden] })));
  const seen = F.seenSites(st);
  for (const x of ["s00", "s01", "s10", "s30"]) assert.ok(seen.has(x), `${x} is seen`);
  for (const x of ["s22", "s34", "s31"]) assert.ok(!seen.has(x), `${x} is in the fog`);
  assert.match(F.buildCheck(st, "s22", "relay"), /still in the fog/);
  assert.match(F.linkCheck(st, "s00", "s34"), /still in the fog/);
  // Building finds the sites next to it; a link, the sites next to where
  // it goes; a Lantern, everything two sites round.
  st = setUp(st, [["build", "s10", "relay"]]);
  assert.ok(F.isSeen(st, "s20"));
  assert.ok(!F.isSeen(st, "s31"));
  st = setUp(st, [["link", "s10", "s30"]]);
  assert.ok(F.isSeen(st, "s31"));
  assert.ok(!F.isSeen(st, "s23"));
  st = setUp(st, [["build", "s21", "lantern"]]);
  assert.ok(F.isSeen(st, "s23") && !F.isSeen(st, "s24"), "two round");
  // What is found stays found, even once the Lantern is gone.
  const gone = F.applyAction(st, ["demolish", "s21"]);
  assert.ok(F.isSeen(gone, "s23"));
  st = setUp(st, [["build", "s23", "relay"], ["build", "s24", "relay"]]);
  assert.ok(F.isSeen(st, "s34"), "the hidden Cache, found");
  assert.equal(st.stats.foundAt.cache, 1);
  assert.equal(F.linkCheck(st, "s34", "s24"), null);
});

test("a hidden fixture still works while it's unfound, though nothing can reach it; a save keeps what was found", () => {
  const hidden = { id: "cache", kind: "terminal", accepts: ["charge"], site: "s34", from: 1, name: "Cache", hidden: true };
  let st = setUp(F.newRun(plan({ fog: true, features: [SPARK, CLINIC, hidden] })), [["build", "s10", "relay"], ["build", "s21", "lantern"]]);
  assert.match(F.linkCheck(st, "s10", "s34"), /still in the fog/);
  const raw = JSON.parse(JSON.stringify(st));
  raw.found.push("s99", 7);
  const back = F.cleanRun(raw, (p) => p.job === "test" && plan({ fog: true, features: [SPARK, CLINIC, hidden] }));
  assert.deepEqual(back.found, st.found);
  st = F.runTurn(st).state;
  assert.ok(F.isSeen(st, "s32"));
});

test("Lanterns and Sentries take no links, can't be folded, and are the campaign's own", () => {
  const st = setUp(F.newRun(plan()), [["build", "s11", "lantern"], ["build", "s12", "sentry"]]);
  assert.match(F.linkCheck(st, "s00", "s11"), /Lantern takes no links/);
  assert.match(F.linkCheck(st, "s12", "s30"), /Sentry takes no links/);
  for (const k of ["lantern", "sentry"]) {
    assert.ok(CAMPAIGN_UNLOCKS.includes(k) && !UNLOCKABLE.includes(k));
    assert.match(F.buildCheck(rich(F.newRun(TUTORIAL)), "s11", k), /This run has no/);
  }
});

// ---------- Mites and Sentries ----------

const ROUTE = ["s20", "s21", "s22"];

test("a Mite's walk chews the links it crosses: they carry nothing all turn; an Insulated link is sheathed", () => {
  const p = plan({ turns: [turn({ mites: [ROUTE] }), turn()] });
  let st = setUp(F.newRun(p), [["link", "s00", "s30"]]);
  assert.deepEqual(F.miteWalks(st), [ROUTE]);
  assert.deepEqual(F.chewedLinks(st), [0]);
  let tr = F.execute(st);
  assert.equal(tr.delivered.length, 0);
  assert.deepEqual(tr.chewed, [0]);
  st = setUp(st, [["upgrade", "s00", "s30", "insulated"]]);
  assert.deepEqual(F.chewedLinks(st), []);
  assert.equal(F.execute(st).delivered.length, 2);
  // A link that only meets the walk at a site the two share isn't chewed,
  // and nor is one beside it; one along it is.
  const along = setUp(F.newRun(p), [["build", "s20", "relay"], ["build", "s22", "relay"], ["build", "s10", "relay"], ["link", "s20", "s22"], ["link", "s10", "s20"], ["link", "s00", "s10"]]);
  assert.deepEqual(F.chewedLinks(along).map((i) => F.linkKey(along.links[i])), ["s20>s22"]);
  // Next turn's walk is known now: none.
  assert.deepEqual(F.miteWalks(st, 2), []);
});

test("a Mite turns away from a Sentry: it stops before the sites next to it", () => {
  const p = plan({ turns: [turn({ mites: [ROUTE] })] });
  const st = setUp(F.newRun(p), [["link", "s00", "s30"], ["build", "s11", "sentry"]]);
  assert.deepEqual(F.miteWalks(st), [["s20"]], "s21 is next to the Sentry");
  assert.equal(F.execute(st).delivered.length, 2);
});

test("Oil clears a Nest: once it has taken three, its Mites don't come", () => {
  const p = plan({ features: [SPARK, OIL, CLINIC, NEST], turns: [turn({ supply: { spark: 2, oil: NEST_CLEAR }, mites: [ROUTE] }), turn({ mites: [ROUTE] })] });
  let st = setUp(F.newRun(p), [["link", "s01", "s20"]]);
  assert.deepEqual(F.chewedLinks(st), [], "the Oil's link meets the walk only at the Nest");
  const run = F.runTurn(st);
  assert.equal(run.state.nests.nest, NEST_CLEAR);
  assert.equal(run.state.stats.cleared.nest, 1);
  assert.deepEqual(F.miteWalks(run.state), []);
});

test("in a job with Wear, a part a Mite walks over gains Wear; and a link chewed twice is counted", () => {
  const p = plan({ wear: true, turns: [turn({ mites: [ROUTE] }), turn({ mites: [ROUTE] }), turn()] });
  let st = setUp(F.newRun(p), [["build", "s21", "binder"], ["link", "s00", "s30"]]);
  const tr = F.execute(st);
  assert.deepEqual(tr.gnawed, ["s21"]);
  st = F.runTurn(st).state;
  assert.equal(F.wearOf(st, st.nodes.s21), MITE_WEAR);
  assert.equal(st.stats.chewed, 1);
  st = F.runTurn(st).state;
  assert.equal(st.stats.chewedTwice, 1);
  assert.deepEqual(st.stats.chews, ["s00>s30"]);
  // Without Wear, a Mite does no harm to parts.
  const dry = setUp(F.newRun(plan({ turns: [turn({ mites: [ROUTE] })] })), [["build", "s21", "binder"]]);
  assert.deepEqual(F.execute(dry).gnawed, []);
});

test("the most shapes the network ever made at once is counted, for a Duel of shapes", () => {
  const p = plan({ turns: [turn(), turn()], unlocks: { circuit: 1, twoway: 1 } });
  let st = setUp(F.newRun(p), [["build", "s11", "binder"], ["build", "s12", "tuner"], ["link", "s11", "s12"], ["upgrade", "s11", "s12", "twoway"]]);
  st = F.runTurn(st).state;
  assert.equal(st.stats.shapesPeak, 1);
});

test("old runs are untouched: the tutorial and a saved run play as before", () => {
  const st = F.newRun(TUTORIAL);
  assert.equal(st.found, undefined);
  assert.deepEqual(F.miteWalks(st), []);
  const tr = F.execute(st);
  assert.deepEqual(tr.chewed, []);
  assert.deepEqual(tr.mites, []);
  const back = F.cleanRun(JSON.parse(JSON.stringify(st)));
  assert.deepEqual(back, st);
});
