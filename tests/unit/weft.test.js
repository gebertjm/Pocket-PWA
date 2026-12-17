// Era II, the Weft: its map and the rules it adds to the Loom.
import { test } from "node:test";
import assert from "node:assert/strict";
import { LOOM, REACHES, LANES, STAIR_BEATS, FRAY_EVERY, FRAY_PATIENT, DOCTRINE_CHANGE, DRIFTER_THREAD, VAULT_THREAD, CACHE_THREAD } from "../../app/lattice/loom-map.js";
import {
  parseLoom, createLoom, isWoven, weave, weaveBlocker, trialBlocker, recordTrial, walk, walkRoute, approach,
  thread, threadEarned, hold, holdCost, recall, travel, sanitizeLoom, ownedRoots, seals, nodeCost, fray, frayRisesIn,
  keys, keysEarned, untie, untieBlocker, chooseDoctrine, doctrineBlocker, drifterAt, drifterBlocks, skirmishBlocker,
  recordSkirmish, approachFrom, goToTrial, trialTerms, gateWoven, threadOpen, pairKey, knotsAt,
  charmSlots, motifNodes, motifsWoven, motifBonus, snagToll, crossingsLeft, mendCost, mend, mendBlocker,
} from "../../app/lattice/loom.js";

const L = parseLoom(LOOM);
const ALL = { chapters: new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]), tutorialStars: 1200 };
const WEFT = Object.values(L.nodes).filter((n) => n.era === 2);
const win = (st, id, exit = null, extra = {}) =>
  recordTrial(L, st, id, { relic: true, steps: 5, exit, par: true, pure: true, ...extra });

// Era I done: every node woven, every trial cleared by every exit.
function eraOneDone() {
  const st = createLoom();
  for (const n of Object.values(L.nodes)) {
    if (n.era !== 1 || n.kind === "hub" || n.kind === "gate") continue;
    if (n.kind === "trial") {
      st.trials[n.id] = { done: true, relic: true, par: true, pure: true, best: 5, exits: Object.fromEntries((n.exits || []).map((x) => [x, true])) };
    } else st.woven[n.id] = true;
  }
  return st;
}
// ...then walk to the Gate's foot and weave it (it starts the Fray).
function throughGate(beat = 0) {
  let st = { ...eraOneDone(), beat };
  st = walk(L, st, "xN");
  return weave(L, st, "gate", ALL);
}

test("the Weft: Gatefield, four reaches, the ring road and the Hollow", () => {
  const kinds = {};
  for (const n of WEFT) kinds[n.kind] = (kinds[n.kind] || 0) + 1;
  assert.equal(kinds.trial, 24, "20 reach trials, two in the Hollow, and two Ordeals");
  assert.deepEqual(WEFT.filter((n) => n.ordeal).map((n) => n.id).sort(), ["gO", "hO"]);
  assert.equal(L.nodes.hO.ordeal, "count", "The Long Count");
  assert.equal(kinds.spring, 5);
  assert.equal(kinds.charm, 4);
  assert.equal(kinds.root, 4);
  assert.equal(kinds.vault, 5);
  assert.equal(kinds.doctrine, 1);
  assert.equal(kinds.pattern, 1);
  assert.deepEqual(new Set(WEFT.map((n) => n.region)), new Set(["gatefield", "ramparts", "shoals", "foundry", "tangle", "ring", "hollow"]));
  assert.equal(L.threads.filter((t) => t.kind === "knot" && L.nodes[t.a].era === 2).length, 10);
  assert.equal(L.threads.filter((t) => t.kind === "stair").length, 4);
  assert.equal(L.threads.filter((t) => t.kind === "snag").length, 2);
  assert.equal(L.threads.filter((t) => t.kind === "frayed" && L.nodes[t.a].era === 2).length, 3);
  assert.equal(L.drifters.filter((d) => L.nodes[d.route[0]].era === 2).length, 3);
  for (const n of WEFT) assert.ok(L.at[n.id].length > 0, `${n.id} has no thread`);
  const spots = new Set(Object.values(L.nodes).map((n) => `${n.layer ?? ""}:${n.at.join(",")}`));
  assert.equal(spots.size, Object.keys(L.nodes).length, "no two nodes share a spot on one layer");
  // The Weft lies outside era I.
  const far = Math.max(...Object.values(L.nodes).filter((n) => n.era === 1).map((n) => Math.hypot(...n.at)));
  for (const n of WEFT) assert.ok(Math.hypot(...n.at) > far, `${n.id} sits inside era I`);
  // Each reach: 5 trials, a Warden with the reach's seal, a stair from its
  // lane's Warden, and a Motif of four nodes.
  assert.equal(REACHES.length, 4);
  for (const r of REACHES) {
    const mine = WEFT.filter((n) => n.region === r.key);
    assert.equal(mine.filter((n) => n.kind === "trial").length, 5, r.key);
    assert.equal(mine.filter((n) => n.seal === r.key).length, 1, r.key);
    const lane = LANES.find((l) => l.key === r.lane);
    const stair = L.threads.find((t) => t.kind === "stair" && t.b === `${r.p}1`);
    assert.equal(stair.a, `${lane.p}W`, `${r.key} stair starts at the ${lane.key} Warden`);
    assert.equal(motifNodes(L, r.key).length, 4, `${r.key} Motif`);
    assert.ok(motifNodes(L, r.key).every((id) => L.nodes[id].region === r.key));
  }
});

test("bad Weft maps are refused", () => {
  const base = { hub: { kind: "hub", at: [0, 0] }, a: { kind: "lore", at: [1, 0] }, W: { kind: "trial", at: [2, 0], seal: "x" } };
  assert.doesNotThrow(() => parseLoom({ nodes: base, threads: "hub-a a*W W^hub" }));
  assert.throws(() => parseLoom({ nodes: base, threads: "a^hub" }), /stair/);
  assert.throws(() => parseLoom({ nodes: base, threads: "hub-a", drifters: [{ id: "d", route: ["hub", "W"] }] }), /jumps/);
  assert.throws(() => parseLoom({ nodes: base, threads: "hub-a", drifters: [{ id: "a", route: ["hub", "a"] }] }), /new word/);
  assert.throws(() => parseLoom({ nodes: { ...base, W: { ...base.W, approaches: { x: ["hub"] } } }, threads: "hub-a a-W" }), /neighbour/);
});

test("nothing in the Weft opens before the Gate, and weaving it starts the Fray", () => {
  const before = eraOneDone();
  assert.equal(gateWoven(L, before), false);
  assert.equal(weaveBlocker(L, before, "gW", ALL), "far");
  assert.equal(trialBlocker(L, before, "r1", ALL), "far", "the stair waits for the Gate");
  assert.equal(fray(L, before), 0);
  const st = throughGate(5);
  assert.equal(st.gateBeat, 6, "the Gate is woven on Beat 6");
  assert.equal(fray(L, st), 0);
  assert.equal(weaveBlocker(L, st, "gW", ALL), null);
});

test("long threads: each Weft step takes a Beat; era I, travel and recall stay free", () => {
  let st = throughGate();
  st = weave(L, st, "gW", ALL);
  const b = st.beat;
  st = weave(L, st, "gS", ALL);
  assert.equal(st.beat, b + 1, "weaving next door: one Beat");
  st = weave(L, st, "gD", ALL);
  assert.equal(st.beat, b + 3, "walk gS → gW (1 Beat), then weave gD (1 Beat)");
  assert.deepEqual(walkRoute(L, st, "gate").path, ["gW", "gate"]);
  assert.equal(walkRoute(L, st, "gate").beats, 2);
  // Back in era I, walking is free again.
  const home = recall(st);
  assert.equal(home.beat, st.beat);
  assert.equal(walkRoute(L, home, "tW").beats, 0);
  assert.equal(walkRoute(L, home, "gate").beats, 0);
  assert.equal(walkRoute(L, home, "gW").beats, 1);
});

test("Warden stairs: open with that lane's seal and the Gate, and take three Beats", () => {
  const st = throughGate();
  const atWarden = walk(L, st, "bW");
  assert.equal(trialBlocker(L, atWarden, "r1", ALL), null);
  const there = goToTrial(L, atWarden, "r1");
  assert.equal(there.at, "bW", "you enter the stair's trial from the Warden's node");
  const done = win(there, "r1", "on");
  assert.equal(done.beat, atWarden.beat + 1);
  // Walking back down the stair costs its Beats.
  assert.equal(walkRoute(L, done, "bW").beats, STAIR_BEATS);
  // Without the Bulwark seal, the stair is shut.
  const noSeal = { ...st, trials: { ...st.trials } };
  delete noSeal.trials.bW;
  assert.equal(trialBlocker(L, noSeal, "r1", ALL), "far");
});

test("the Fray rises every 10 Beats in the Weft, up to 4, and Springs and Ordeals lower it", () => {
  let st = throughGate();
  const g = st.gateBeat;
  assert.equal(fray(L, { ...st, beat: g + FRAY_EVERY - 1 }), 0);
  assert.equal(fray(L, { ...st, beat: g + FRAY_EVERY }), 1);
  assert.equal(fray(L, { ...st, beat: g + 3 * FRAY_EVERY + 5 }), 3);
  assert.equal(fray(L, { ...st, beat: g + 99 }), 4, "capped at 4");
  assert.equal(frayRisesIn(L, st), FRAY_EVERY);
  assert.equal(frayRisesIn(L, { ...st, beat: g + 99 }), null);
  st = weave(L, weave(L, st, "gW", ALL), "gS", ALL);
  const late = { ...st, beat: g + 2 * FRAY_EVERY };
  assert.equal(fray(L, late), 1, "the Gatefield spring takes one level off");
  const ordeal = win(late, "gO");
  assert.equal(fray(L, { ...ordeal, beat: late.beat }), 0, "so does an Ordeal");
});

test("Doctrines: the first is free once the Gate is woven; changing it costs Thread at the Doctrine node", () => {
  let st = throughGate();
  assert.equal(doctrineBlocker(L, eraOneDone(), "swift", ALL), "gate");
  assert.equal(doctrineBlocker(L, st, "bold", ALL), "kind");
  st = chooseDoctrine(L, st, "patient", ALL);
  assert.equal(st.doctrine, "patient");
  assert.equal(st.spent, 0, "free");
  assert.equal(doctrineBlocker(L, st, "swift", ALL), "place");
  st = weave(L, weave(L, st, "gW", ALL), "gD", ALL);
  const spent = st.spent;
  st = chooseDoctrine(L, st, "swift", ALL);
  assert.equal(st.spent, spent + DOCTRINE_CHANGE);
  assert.equal(doctrineBlocker(L, st, "swift", ALL), "same");
});

test("the Patient Hand: the Fray rises every 14 Beats, but Snags cost 2 Thread", () => {
  let st = chooseDoctrine(L, throughGate(), "patient", ALL);
  const g = st.gateBeat;
  assert.equal(fray(L, { ...st, beat: g + FRAY_EVERY }), 0);
  assert.equal(fray(L, { ...st, beat: g + FRAY_PATIENT }), 1);
  st = weave(L, weave(L, st, "gW", ALL), "gS", ALL);
  assert.equal(fray(L, { ...st, beat: g + FRAY_PATIENT }), 0, "Springs still help");
  assert.equal(snagToll(L, st), 2);
  assert.equal(snagToll(L, throughGate()), 1);
});

test("the Swift Hand: a Beat only every second Weft step, but holding costs more", () => {
  let st = throughGate();
  st = weave(L, weave(L, st, "gW", ALL), "gS", ALL);
  const plain = walkRoute(L, st, "gate").beats;
  const swift = chooseDoctrine(L, st, "swift", ALL);
  assert.equal(plain, 2);
  assert.equal(walkRoute(L, swift, "gate").beats, 1);
  const atStone = walk(L, swift, "gW");
  assert.equal(holdCost(L, atStone), holdCost(L, walk(L, st, "gW")) + 1);
  assert.equal(hold(L, atStone, ALL).spent, atStone.spent + holdCost(L, atStone));
});

test("the Thrifty Hand: Weft caches and vaults give 1 more, but Weft trials take one charm", () => {
  const st = throughGate();
  const thrifty = chooseDoctrine(L, st, "thrifty", ALL);
  assert.equal(nodeCost(L, thrifty, L.nodes.rc), nodeCost(L, st, L.nodes.rc), "charms cost the same");
  const withVault = (s) => ({ ...s, woven: { ...s.woven, gV: true, ra: true } });
  assert.equal(threadEarned(L, withVault(thrifty), ALL) - threadEarned(L, thrifty, ALL), VAULT_THREAD + CACHE_THREAD + 2);
  assert.equal(charmSlots(L, st, 2), 2);
  assert.equal(charmSlots(L, thrifty, 2), 1);
  assert.equal(charmSlots(L, thrifty, 1), 1, "era I always takes one");
});

test("Knots: tied shut until a Key unties them; Keys come from relics, Ordeals and the Locksmith", () => {
  let st = throughGate();
  st = weave(L, weave(L, st, "gW", ALL), "gS", ALL);
  st = win(goToTrial(L, st, "gO"), "gO", null, { relic: false });
  assert.equal(keysEarned(L, st), 1, "the Ordeal gives a Key");
  assert.equal(weaveBlocker(L, st, "gV", ALL), "knot");
  assert.deepEqual(knotsAt(L, st, "gV").map((t) => t.pair), [pairKey("gO", "gV")]);
  assert.equal(untieBlocker(L, walk(L, st, "gW"), "gO", "gV"), "far");
  st = untie(L, st, "gO", "gV");
  assert.equal(keys(L, st), 0);
  assert.equal(untieBlocker(L, st, "gO", "gV"), "untied");
  assert.equal(weaveBlocker(L, st, "gV", ALL), null);
  st = weave(L, st, "gV", ALL);
  assert.ok(isWoven(L, st, "gV"));
  // A Warden trial's relic and the Locksmith root give one each; a relic-less Warden gives none.
  const more = { ...st, trials: { ...st.trials, rW: { done: true, relic: true, exits: {} }, sW: { done: true, relic: false, exits: {} } }, woven: { ...st.woven, re: true } };
  assert.equal(ownedRoots(L, more).has("locksmith"), true);
  assert.equal(keysEarned(L, more), 3);
  assert.equal(untieBlocker(L, { ...st, untied: {} , trials: { ...st.trials, gO: { ...st.trials.gO, done: true } } }, "gO", "gV"), null);
  assert.equal(untieBlocker(L, st, "gW", "gS"), "kind");
});

test("Drifters walk their loop one node a Beat, and block where they stand and where they step next", () => {
  const d = L.drifters.find((x) => x.id === "dWrack");
  assert.deepEqual(d.route, ["sc", "sd", "sW", "sg", "s2"]);
  const st = throughGate();
  assert.equal(drifterAt(d, 0), "sc");
  assert.equal(drifterAt(d, 7), "sW");
  assert.deepEqual(drifterBlocks(L, st, "sc", 0).map((x) => x.id), ["dWrack"]);
  assert.deepEqual(drifterBlocks(L, st, "sd", 0).map((x) => x.id), ["dWrack"], "the node it steps into next");
  assert.deepEqual(drifterBlocks(L, st, "sW", 0), []);
  const gone = recordSkirmish(L, st, "dWrack");
  assert.deepEqual(drifterBlocks(L, gone, "sc", 0), []);
  assert.equal(gone.beat, st.beat + 1);
  assert.equal(threadEarned(L, gone, ALL) - threadEarned(L, st, ALL), DRIFTER_THREAD);
  assert.equal(skirmishBlocker(L, gone, "dWrack"), "gone");
  assert.equal(skirmishBlocker(L, st, "dWrack"), "far");
  assert.equal(skirmishBlocker(L, st, "nobody"), "kind");
});

test("a Drifter in the way blocks weaving and entering, and moves on with the Beat", () => {
  // Stand on the Shoals waystone with the reach's middle woven.
  let st = throughGate();
  st = { ...st, woven: { ...st.woven, sa: true, sb: true }, trials: { ...st.trials, s1: { done: true, exits: { on: true, side: true } } }, at: "sb" };
  // Brine walks sb s3 se sg s2: s3 is blocked while Brine stands on sb or s3.
  const busy = { ...st, beat: 5 }; // Brine on sb, stepping to s3
  assert.equal(drifterAt(L.drifters.find((x) => x.id === "dBrine"), 5), "sb");
  assert.equal(skirmishBlocker(L, busy, "dBrine"), null, "standing on its node");
  // It can't be entered now: the quickest way in walks round and back (2 Beats).
  assert.equal(trialBlocker(L, busy, "s3", ALL), null);
  assert.deepEqual(approach(L, busy, "s3").path, ["sa", "sb"]);
  assert.equal(approach(L, busy, "s3").beats, 2);
  const later = { ...st, beat: 8 }; // Brine on sg
  assert.equal(approach(L, later, "s3").beats, 0);
  // With nowhere to walk round, the Drifter is in the way.
  const boxed = { ...busy, woven: { ...busy.woven, sa: false }, trials: { ...busy.trials, s1: { done: true, exits: { on: true } } } };
  delete boxed.woven.sa;
  assert.equal(trialBlocker(L, boxed, "s3", ALL), "drifter");
});

test("approaches: the thread you come in by picks the trial's start, and walking round costs Beats", () => {
  assert.equal(approachFrom(L, "r3", "rb"), "yard");
  assert.equal(approachFrom(L, "r3", "re"), "breach");
  assert.equal(approachFrom(L, "r1", "bW"), null, "no approaches");
  let st = throughGate();
  st = { ...st, woven: { ...st.woven, ra: true, rb: true }, trials: { ...st.trials, r1: { done: true, exits: { on: true, side: true } } }, at: "rb" };
  assert.equal(trialBlocker(L, st, "r3", ALL, "yard"), null);
  assert.equal(trialBlocker(L, st, "r3", ALL, "breach"), "closed", "re isn't woven");
  const at = goToTrial(L, st, "r3", "yard");
  assert.equal(at.at, "rb");
  assert.deepEqual(trialTerms(L, at, "r3"), { approach: "yard", fray: 0 });
  const away = walk(L, st, "r1");
  const back = goToTrial(L, away, "r3", "yard");
  assert.equal(back.at, "rb");
  assert.equal(back.beat, away.beat + 2, "r1 → ra → rb");
  assert.equal(trialTerms(L, { ...back, beat: back.gateBeat + 25 }, "r3").fray, 2);
  assert.equal(trialTerms(L, back, "t1").fray, 0, "era I trials never feel the Fray");
});

// Play the north of the Weft greedily from a finished era I: weave what can
// be woven, clear trials, untie Knots with the Keys there are, fight Drifters
// that stand in the way, and hold when stuck. Every node must be reachable.
test("all of the Weft can be woven, and then the Gate of the Pattern opens", () => {
  let st = chooseDoctrine(L, throughGate(), "thrifty", ALL);
  for (let round = 0; round < 300; round++) {
    let moved = false;
    for (const n of WEFT) {
      if (n.kind === "trial") {
        const ways = n.approaches ? Object.keys(n.approaches) : [null];
        for (const x of n.exits || [null]) {
          if (st.trials[n.id]?.done && (x === null || st.trials[n.id].exits[x])) continue;
          const way = ways.find((w) => trialBlocker(L, st, n.id, ALL, w) === null);
          if (way !== undefined) {
            st = win(goToTrial(L, st, n.id, way), n.id, x);
            moved = true;
          }
        }
      } else if (!isWoven(L, st, n.id) && weaveBlocker(L, st, n.id, ALL) === null) {
        st = weave(L, st, n.id, ALL);
        moved = true;
      }
    }
    for (const t of L.threads) {
      if (t.kind !== "knot" || threadOpen(L, st, t) || keys(L, st) < 1) continue;
      const end = [t.a, t.b].find((x) => isWoven(L, st, x) && (x === st.at || walkRoute(L, st, x)));
      if (!end) continue;
      if (end !== st.at) st = walk(L, st, end);
      st = untie(L, st, t.a, t.b);
      moved = true;
    }
    for (const d of L.drifters) {
      if (!skirmishBlocker(L, st, d.id)) {
        st = recordSkirmish(L, st, d.id);
        moved = true;
      }
    }
    if (WEFT.every((n) => isWoven(L, st, n.id))) break;
    // A frayed thread that has snapped: mend it from whichever end you can reach.
    for (const t of L.threads) {
      if (t.kind !== "frayed" || crossingsLeft(st, t) > 0) continue;
      const end = [t.a, t.b].find((x) => isWoven(L, st, x) && (x === st.at || walkRoute(L, st, x)));
      if (!end || thread(L, st, ALL) < mendCost(L, st)) continue;
      if (end !== st.at) st = walk(L, st, end);
      st = mend(L, st, t.a, t.b, ALL);
      moved = true;
    }
    if (!moved) {
      if (st.at !== "gW") st = walkRoute(L, st, "gW") ? walk(L, st, "gW") : travel(L, walk(L, recall(st), "gate"), "gW");
      st = hold(L, st, ALL);
    }
  }
  const missing = WEFT.filter((n) => !isWoven(L, st, n.id)).map((n) => n.id);
  assert.deepEqual(missing, []);
  assert.deepEqual(seals(L, st, 2).sort(), ["foundry", "ramparts", "shoals", "tangle"]);
  assert.deepEqual(motifsWoven(L, st).sort(), ["foundry", "ramparts", "shoals", "tangle"]);
  assert.deepEqual(motifBonus(L, st), { atk: 1, hp: 2, shards: 2, def: 1 });
  assert.equal(isWoven(L, st, "hP"), true, "the Gate of the Pattern opens with three reach seals");
});

test("saved era II state is checked: Fray start, Doctrine, Knots and Drifters", () => {
  const done = throughGate(3);
  // An era I save with the Gate woven but no Fray start: it starts now.
  const old = sanitizeLoom(L, { ...done, gateBeat: undefined, doctrine: undefined, untied: undefined, drifters: undefined, paces: undefined, beat: 20 });
  assert.equal(old.gateBeat, 20);
  assert.equal(old.doctrine, null);
  assert.equal(old.paces, 0);
  const st = sanitizeLoom(L, {
    ...done, gateBeat: 99, doctrine: "lazy", untied: { [pairKey("gO", "gV")]: true, "gW-gS": true }, drifters: { dWrack: true, ghost: true },
  });
  assert.equal(st.gateBeat, st.beat, "a Fray start after now is moved to now");
  assert.equal(st.doctrine, null);
  assert.deepEqual(st.untied, { [pairKey("gO", "gV")]: true });
  assert.deepEqual(st.drifters, { dWrack: true });
  assert.equal(sanitizeLoom(L, { ...done, doctrine: "swift" }).doctrine, "swift");
  // Without the Gate, nothing in the Weft survives.
  const raw = { ...eraOneDone(), woven: { ...eraOneDone().woven, gW: true }, trials: { ...eraOneDone().trials, r1: { done: true } }, drifters: { dWrack: true } };
  const cleaned = sanitizeLoom(L, raw);
  assert.equal(cleaned.woven.gW, undefined);
  assert.equal(cleaned.trials.r1, undefined);
  assert.deepEqual(cleaned.drifters, {});
  assert.equal(cleaned.gateBeat, null);
});
