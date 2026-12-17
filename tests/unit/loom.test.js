// The Loom: its era I map, its rules, and that every node can be reached.
import { test } from "node:test";
import assert from "node:assert/strict";
import { LOOM, LANES, CROSSROADS, COSTS, CACHE_THREAD, TIDE } from "../../app/lattice/loom-map.js";
import {
  parseLoom, createLoom, isWoven, weave, weaveBlocker, trialBlocker, recordTrial, walkable, walk, approach,
  threadEarned, thread, tideOut, shuttleArms, canCross, hold, holdBlocker, travel, recall, sanitizeLoom,
  ownedCharms, ownedRoots, seals, nodeCost, onFrontier,
} from "../../app/lattice/loom.js";

const L = parseLoom(LOOM);
const ALL = { chapters: new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]), tutorialStars: 0 };
const win = (st, id, exit = null, extra = {}) =>
  recordTrial(L, st, id, { relic: true, steps: 5, exit, par: true, pure: true, ...extra });

const ERA_ONE = Object.values(L.nodes).filter((n) => n.era === 1);

test("the era I map parses: a hub, 16 trials, a gate, and no stray nodes", () => {
  const kinds = {};
  for (const n of ERA_ONE) kinds[n.kind] = (kinds[n.kind] || 0) + 1;
  assert.equal(kinds.hub, 1);
  assert.equal(kinds.trial, 16);
  assert.equal(kinds.gate, 1);
  assert.equal(kinds.charm, 4);
  assert.equal(kinds.root, 4);
  assert.equal(LANES.length, 4);
  assert.equal(CROSSROADS.length, 4);
  for (const n of Object.values(L.nodes)) assert.ok(L.at[n.id].length > 0, `${n.id} has no thread`);
  // No two nodes share a spot (on one layer: a stitch has a twin under it).
  const spots = new Set(Object.values(L.nodes).map((n) => `${n.layer ?? ""}:${n.at.join(",")}`));
  assert.equal(spots.size, Object.keys(L.nodes).length);
});

test("every lane links to both of its neighbours through crossroad trials", () => {
  for (const x of CROSSROADS) {
    const exits = L.threads.filter((t) => t.kind === "exit" && t.trial === x.id).map((t) => L.nodes[t.b].lane);
    assert.deepEqual(exits.sort(), [x.from, x.to].sort(), `${x.id} leads into both lanes`);
    const into = L.threads.filter((t) => t.kind === "exit" && t.b === x.id).map((t) => L.nodes[t.a].lane);
    assert.deepEqual(into.sort(), [x.from, x.to].sort(), `${x.id} is reached from both lanes`);
  }
});

test("bad maps are refused", () => {
  const base = { nodes: { hub: { kind: "hub", at: [0, 0] }, a: { kind: "lore", at: [1, 0] } } };
  assert.doesNotThrow(() => parseLoom({ ...base, threads: "hub-a" }));
  assert.throws(() => parseLoom({ ...base, threads: "hub-b" }), /missing/);
  assert.throws(() => parseLoom({ ...base, threads: "hub-a a-hub" }), /repeats/);
  assert.throws(() => parseLoom({ ...base, threads: "hub:x-a" }), /exit/);
  assert.throws(() => parseLoom({ ...base, threads: "hub&a" }), /bad thread/);
  assert.throws(() => parseLoom({ nodes: { a: { kind: "lore", at: [0, 0] } }, threads: "" }), /hub/);
});

test("a new Loom: at the hub, Beat 0, the four first trials open once their chapters are won", () => {
  const st = createLoom();
  assert.equal(st.at, "hub");
  for (const l of LANES) {
    assert.equal(trialBlocker(L, st, `${l.p}1`, ALL), null);
    assert.equal(trialBlocker(L, st, `${l.p}1`, { chapters: new Set([1, 2]) }), "chapters");
    assert.equal(trialBlocker(L, st, `${l.p}2`, ALL), "far");
  }
  assert.equal(thread(L, st, ALL), 0);
  assert.equal(thread(L, st, { ...ALL, tutorialStars: 156 }), 13, "every 12 tutorial stars give 1 Thread");
});

test("clearing a trial weaves it, moves the Needle there, advances the Beat and opens its exit", () => {
  let st = win(createLoom(), "t1", "on");
  assert.equal(st.at, "t1");
  assert.equal(st.beat, 1);
  assert.ok(isWoven(L, st, "t1"));
  assert.equal(threadEarned(L, st, ALL), 3);
  assert.ok(onFrontier(L, st, "tL"), "the on exit leads to the lore stone");
  assert.ok(!onFrontier(L, st, "xE"), "the side exit isn't taken yet");
  st = win(st, "t1", "side", { relic: false, par: false });
  assert.ok(onFrontier(L, st, "xE"));
  assert.equal(st.trials.t1.relic, true, "stars add up across runs");
  assert.equal(threadEarned(L, st, ALL), 3, "a star is earned once");
});

test("weaving costs Thread, takes a Beat, and needs a way in", () => {
  let st = win(createLoom(), "t1", "on");
  assert.equal(weaveBlocker(L, st, "tC", ALL), "far");
  st = weave(L, st, "tL", ALL);
  assert.equal(st.at, "tL");
  assert.equal(st.spent, COSTS.lore);
  assert.equal(st.beat, 2);
  st = weave(L, st, "tC", ALL);
  assert.equal(thread(L, st, ALL), 3 - COSTS.lore - COSTS.waystone);
  assert.equal(weaveBlocker(L, st, "tH", ALL), "thread");
  assert.throws(() => weave(L, st, "tH", ALL), /thread/);
  st = weave(L, st, "tK", ALL);
  assert.equal(thread(L, st, ALL), 3 - COSTS.lore - COSTS.waystone + CACHE_THREAD);
});

test("tides: a tidal thread flows one way, and turns every few Beats", () => {
  const t = L.threads.find((x) => x.kind === "tide" && x.a === "tC" && x.b === "t2");
  const st = { ...createLoom(), beat: 0 };
  assert.ok(tideOut(0) && !tideOut(TIDE) && tideOut(2 * TIDE));
  assert.ok(canCross(L, st, t, "tC"));
  assert.ok(!canCross(L, st, t, "t2"));
  const later = { ...st, beat: TIDE };
  assert.ok(!canCross(L, later, t, "tC"));
  assert.ok(canCross(L, later, t, "t2"));
});

test("shuttles: arms turn one notch each Beat, and only arms connect", () => {
  const c = L.nodes.cC;
  assert.deepEqual(shuttleArms(L, { beat: 0 }, "cC"), [c.spokes[0], c.spokes[2]]);
  assert.deepEqual(shuttleArms(L, { beat: 1 }, "cC"), [c.spokes[1], c.spokes[3]]);
  assert.deepEqual(shuttleArms(L, { beat: c.spokes.length }, "cC"), shuttleArms(L, { beat: 0 }, "cC"));
  let st = win(createLoom(), "c1", "on");
  st = weave(L, st, "cL", ALL); // Beat 2
  // At Beat 2 the arms point at spokes 2 and 4, not at the lore stone.
  assert.ok(!shuttleArms(L, st, "cC").includes("cL"));
  assert.equal(weaveBlocker(L, st, "cC", ALL), "closed");
  st = { ...st, beat: 3 };
  assert.ok(shuttleArms(L, st, "cC").includes("cL"));
  assert.equal(weaveBlocker(L, st, "cC", ALL), null);
});

test("walking is free and follows open threads between woven nodes", () => {
  let st = win(createLoom(), "t1", "on");
  st = weave(L, st, "tL", ALL);
  st = win(st, "w1", "on");
  assert.ok(walkable(L, st).has("tL"));
  assert.deepEqual(walkable(L, st).get("tL"), ["hub", "t1", "tL"]);
  const moved = walk(L, st, "tL");
  assert.equal(moved.at, "tL");
  assert.equal(moved.beat, st.beat);
  assert.throws(() => walk(L, st, "tC"));
  assert.deepEqual(approach(L, st, "tC").from, "tL");
});

test("hold: only at a waystone (or anywhere with Wayfarer), for 1 Thread (or none with Stillness)", () => {
  let st = win(createLoom(), "t1", "on");
  st = weave(L, st, "tL", ALL);
  assert.equal(holdBlocker(L, st, ALL), "place");
  st = weave(L, st, "tC", ALL);
  assert.equal(holdBlocker(L, st, ALL), "thread");
  st = weave(L, st, "tK", ALL);
  st = walk(L, st, "tC");
  const held = hold(L, st, ALL);
  assert.equal(held.beat, st.beat + 1);
  assert.equal(held.spent, st.spent + 1);
  const still = { ...st, woven: { ...st.woven, tR: true } };
  assert.equal(hold(L, still, ALL).spent, still.spent);
  const roam = { ...st, at: "hub", woven: { ...st.woven, cR: true } };
  assert.equal(holdBlocker(L, roam, ALL), null);
});

test("waystones link to each other; recall goes home from anywhere", () => {
  const st = { ...createLoom(), at: "tC", woven: { tC: true, wC: true } };
  assert.equal(travel(L, st, "wC").at, "wC");
  assert.throws(() => travel(L, st, "cY"));
  assert.throws(() => travel(L, { ...st, at: "hub" }, "wC"));
  assert.equal(recall(st).at, "hub");
});

test("charms, roots and seals come from what you weave", () => {
  const st = { ...createLoom(), woven: { tH: true, wR: true }, trials: { tW: { done: true, exits: {} } } };
  assert.deepEqual(ownedCharms(L, st), ["ferryman"]);
  assert.deepEqual([...ownedRoots(L, st)], ["thrift"]);
  assert.deepEqual(seals(L, st), ["tides"]);
  assert.equal(nodeCost(L, st, L.nodes.cH), COSTS.charm - 1, "Thrift takes 1 off");
  assert.equal(nodeCost(L, st, L.nodes.cL), COSTS.lore, "but never below 1");
  const tithe = { ...st, woven: { ...st.woven, bR: true } };
  assert.equal(threadEarned(L, tithe, ALL) - threadEarned(L, st, ALL), 2);
});

test("the gate needs two Warden seals", () => {
  let st = win(createLoom(), "b1", "side");
  st = win(st, "xN", "tides");
  assert.equal(weaveBlocker(L, st, "gate", ALL), "seals");
  st = { ...st, trials: { ...st.trials, tW: { done: true, exits: {} }, bW: { done: true, exits: {} } } };
  assert.equal(weaveBlocker(L, st, "gate", ALL), null);
});

// Play the whole era greedily, taking every exit, and holding (by replaying a
// trial) whenever nothing can be woven: every node must be reachable, and
// three stars everywhere must pay for everything.
test("all of era I can be woven, whatever the tide and the shuttles", () => {
  let st = createLoom();
  const rich = { ...ALL, tutorialStars: 0 };
  for (let round = 0; round < 400; round++) {
    let moved = false;
    for (const n of ERA_ONE) {
      if (n.kind === "trial") {
        for (const x of n.exits || [null]) {
          if (st.trials[n.id]?.done && (x === null || st.trials[n.id].exits[x])) continue;
          if (trialBlocker(L, st, n.id, rich) === null) {
            st = win(st, n.id, x);
            moved = true;
          }
        }
      } else if (!isWoven(L, st, n.id) && weaveBlocker(L, st, n.id, rich) === null) {
        st = weave(L, st, n.id, rich);
        moved = true;
      }
    }
    if (ERA_ONE.every((n) => isWoven(L, st, n.id))) break;
    if (!moved) st = win(recall(st), "t1", "on"); // replaying a trial passes a Beat
  }
  const missing = ERA_ONE.filter((n) => !isWoven(L, st, n.id)).map((n) => n.id);
  assert.deepEqual(missing, []);
  assert.ok(thread(L, st, rich) >= 0, "three stars everywhere pay for every node");
});

test("saved Loom state is cleaned: unknown nodes, bad numbers and a stray Needle are dropped", () => {
  const st = sanitizeLoom(L, {
    at: "tC", beat: 7, spent: 3, woven: { tL: true, nope: true, t1: true, hub: true, tC: "yes" },
    trials: { t1: { done: true, relic: true, best: 6, exits: { on: true, up: true } }, zz: { done: true }, t2: { done: false } },
  });
  assert.deepEqual(st.woven, { tL: true });
  assert.deepEqual(Object.keys(st.trials), ["t1"]);
  assert.deepEqual(st.trials.t1.exits, { on: true });
  assert.equal(st.at, "hub", "the Needle can't stand on an unwoven node");
  assert.equal(st.beat, 7);
  assert.deepEqual(sanitizeLoom(L, null), createLoom());
  assert.deepEqual(sanitizeLoom(L, { beat: -1, spent: 1.5 }), createLoom());
});

test("the Loom opens once chapter 7 is won, and counts tutorial stars toward Thread", async () => {
  const { loomContext, isLoomOpen, LOOM_OPENS_AFTER } = await import("../../app/lattice/loom-save.js");
  const { LEVELS } = await import("../../app/lattice/levels.js");
  assert.equal(LOOM_OPENS_AFTER, 7);
  const upTo = (last) => ({
    levels: Object.fromEntries(
      LEVELS.filter((l) => Number(l.id.split("-")[0]) <= last).map((l) => [l.id, { done: true, relic: false, best: 9999 }]),
    ),
  });
  assert.equal(isLoomOpen(upTo(6)), false);
  assert.equal(isLoomOpen(upTo(7)), true);
  const c = loomContext(upTo(7));
  assert.deepEqual([...c.chapters].sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7]);
  assert.equal(c.tutorialStars, 28);
  // A chapter with one stage left isn't won.
  const gap = upTo(7);
  delete gap.levels["7-4"];
  assert.equal(isLoomOpen(gap), false);
});
