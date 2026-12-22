// Fold 1.17.0: the design's "control how quickly resources are released"
// (a link that waits for a beat) and naming inventions.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as F from "../../app/fold/sim.js";
import { UNLOCKABLE } from "../../app/fold/content.js";
import { GUIDE_FEATURES } from "../../app/fold/guide.js";
import { recordDiscovery, renameDiscovery, inventionKey, sanitizeFold } from "../../app/fold/save.js";

const ALL = Object.fromEntries(UNLOCKABLE.map((k) => [k, 1]));
function run(supply, actions) {
  const plan = {
    kind: "seeded", seed: 1, features: GUIDE_FEATURES, unlocks: ALL,
    turns: [1, 2, 3].map((i) => ({ name: `T${i}`, text: "", supply: { ...supply }, goals: [] })),
  };
  let st = { ...F.newRun(plan), insight: 40, slots: 9 };
  for (const a of actions) st = { ...F.applyAction(st, a), acted: false, upgraded: false };
  return st;
}
const got = (st) => F.execute(st).delivered.map((d) => `${d.res}@${d.at}:${d.beat}`);
// The Spring feeds the Clinic and a Tuner that feeds the Beacon.
const NET = [["link", "s00", "s31"], ["build", "s21", "tuner"], ["link", "s00", "s21"], ["link", "s21", "s32"]];

test("a link that waits carries nothing until its beat, so the source's tokens go down the others", () => {
  assert.deepEqual(got(run({ spring: 2 }, NET)), ["cell@clinic:1", "signal@beacon:2"]);
  const held = run({ spring: 2 }, [...NET, ["wait", "s00", "s31", 3]]);
  assert.equal(held.links[0].wait, 3);
  assert.deepEqual(got(held), ["signal@beacon:2", "signal@beacon:3"], "both Cells become Signals");
  // With a Cell to spare, the waiting link takes it when it opens.
  assert.deepEqual(got(run({ spring: 3 }, [...NET, ["wait", "s00", "s31", 2]])), ["cell@clinic:2", "signal@beacon:2", "signal@beacon:3"]);
  // Back to beat 1 clears it; it is free and not the turn's change.
  const back = F.applyAction(held, ["wait", "s00", "s31", 1]);
  assert.equal(back.links[0].wait, undefined);
  assert.equal(held.insight, run({ spring: 2 }, NET).insight);
  assert.throws(() => F.applyAction(held, ["wait", "s00", "s31", 4]));
});

test("a waiting link keeps its beat when reversed, folded across and saved; a bad one is dropped", () => {
  const st = run({ spring: 2 }, [...NET, ["build", "s11", "splitter"], ["link", "s11", "s21"], ["wait", "s11", "s21", 2]]);
  const i = F.linkIndex(st, "s11", "s21");
  assert.equal(F.cleanRun(JSON.parse(JSON.stringify(st))).links[i].wait, 2);
  const rev = F.reverseLink(st, i);
  assert.deepEqual([rev.links[i].from, rev.links[i].wait], ["s21", 2]);
  const bad = JSON.parse(JSON.stringify(st));
  bad.links[i].wait = 7;
  assert.equal(F.cleanRun(bad).links[i].wait, undefined);
  // Capacitive: what it kept crosses when the link opens, not on beat 1.
  let cap = run({ spring: 3 }, [["build", "s21", "tuner"], ["link", "s00", "s21"], ["link", "s21", "s32"], ["upgrade", "s21", "s32", "capacitive"]]);
  cap = { ...cap, charged: { "s21>s32": ["signal"] } };
  const early = F.execute(cap).delivered.filter((d) => d.at === "beacon").map((d) => d.beat);
  const late = F.execute(F.applyAction(cap, ["wait", "s21", "s32", 3])).delivered.filter((d) => d.at === "beacon").map((d) => d.beat);
  assert.equal(early[0], 1);
  assert.ok(late.every((b) => b === 3), JSON.stringify(late));
});

test("naming an invention: cleaned, kept in the run, the save and the Journal", () => {
  assert.equal(F.cleanName("  Sun   Engine <b> "), "Sun Engine b");
  assert.equal(F.cleanName("   "), null);
  assert.equal(F.cleanName("x".repeat(40)).length, F.NAME_MAX);
  let st = F.runTurn(run({ spring: 2, spark: 2, quarry: 2 }, [["build", "s11", "binder"], ["build", "s21", "tuner"], ["link", "s01", "s11"], ["link", "s02", "s11"], ["link", "s11", "s21"], ["link", "s00", "s21"], ["link", "s21", "s32"]])).state;
  // (A waiting link out of the folded parts moves to the invention, still waiting.)
  const waited = F.fold(F.applyAction(st, ["wait", "s21", "s32", 2]), ["s11", "s21"]).state;
  assert.equal(waited.links.find((l) => l.to === "s32").wait, 2);
  const { state, invention } = F.fold(st, ["s11", "s21"]);
  const named = F.applyAction(state, ["name", invention.id, "  The Lantern "]);
  assert.equal(F.inventionOf(named, invention.id).name, "The Lantern");
  assert.equal(named.acted, state.acted, "not the turn's change");
  assert.throws(() => F.applyAction(state, ["name", invention.id, " "]));
  assert.throws(() => F.applyAction(state, ["name", "nope", "X"]));
  assert.equal(F.cleanRun(JSON.parse(JSON.stringify(named))).inventions[0].name, "The Lantern");
  // The Journal keeps the name under the same key: the name isn't identity.
  const { journal } = recordDiscovery([], state, invention, 1);
  const key = inventionKey(named, F.inventionOf(named, invention.id));
  assert.equal(key, journal[0].key);
  const renamed = renameDiscovery(journal, key, "The Lantern");
  assert.equal(renamed[0].name, "The Lantern");
  assert.equal(sanitizeFold({ journal: renamed }).journal[0].name, "The Lantern");
});
