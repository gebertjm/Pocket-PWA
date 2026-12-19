// The Pattern's 0.12.0 layer: the Reverse under the Face, with the
// Underweave and the Knotwork. Stitches go through for no Beat, sight stops
// at a stitch (the Underweave motif sees on through), hidden trials, trials
// that give a charm or ease the Fray, the Moth, and the Signet and Picklock
// charms.
import { test } from "node:test";
import assert from "node:assert/strict";
import { LOOM, MOTIFS, CHARM_INFO } from "../../app/lattice/loom-map.js";
import {
  parseLoom, createLoom, isWoven, weave, sanitizeLoom, step, stepBlocker, seenSet, inView, revealed, perks,
  ownedCharms, recordTrial, frayRelief, fray, keys, keysEarned, untie, untieBlocker, drifterBlocks, drifterAt,
  lineLength, trialBlocker,
} from "../../app/lattice/loom.js";
import { parseLevel, createState, apply, moveBlocker, parseScript, CHARMS, sealNeed } from "../../app/lattice/sim.js";

const L = parseLoom(LOOM);
const ALL = { chapters: new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]), tutorialStars: 1200 };
const PATTERN = Object.values(L.nodes).filter((n) => n.era === 3);
const REVERSE = PATTERN.filter((n) => n.layer === "reverse");
const moth = L.drifters.find((d) => d.id === "dMoth");
const other = (t, id) => (t.a === id ? t.b : t.a);

// Eras I and II done (their Drifters beaten, their Knots untied), through
// the Gate of the Pattern. The Pattern's own Knots stay tied, and its
// Drifters walk.
function atPattern() {
  const st = createLoom();
  for (const n of Object.values(L.nodes)) {
    if (n.era === 3 || n.kind === "hub" || n.kind === "pattern") continue;
    if (n.kind === "trial") {
      st.trials[n.id] = { done: true, relic: true, par: true, pure: true, best: 5, exits: Object.fromEntries((n.exits || []).map((x) => [x, true])) };
    } else st.woven[n.id] = true;
  }
  st.drifters = Object.fromEntries(L.drifters.filter((d) => L.nodes[d.route[0]].era !== 3).map((d) => [d.id, true]));
  st.untied = Object.fromEntries(L.threads.filter((t) => t.kind === "knot" && L.nodes[t.a].era !== 3).map((t) => [t.pair, true]));
  const s = sanitizeLoom(L, { ...st, at: "hO", beat: 0, gateBeat: 0, doctrine: "patient" });
  return weave(L, s, "hP", ALL);
}
// Everything in the Pattern woven but its trials and `except`, at `at`.
function wovenPattern(at, { except = [], ...extra } = {}) {
  const st = atPattern();
  const woven = { ...st.woven };
  for (const n of PATTERN) if (n.kind !== "trial" && !except.includes(n.id)) woven[n.id] = true;
  return sanitizeLoom(L, { ...st, woven, at, line: [at], ...extra });
}
// Only the Face woven (and `also`), at `at`.
function faceOnly(at, also = []) {
  const reverse = REVERSE.map((n) => n.id).filter((id) => !also.includes(id));
  return wovenPattern(at, { except: reverse });
}
const UNDERWEAVE_MOTIF = REVERSE.filter((n) => n.motif === "underweave").map((n) => n.id);

test("the Reverse: the Underweave (65 nodes) and the Knotwork (29, with the way up into the Heart), under the Face", () => {
  assert.equal(REVERSE.length, 94);
  const count = (r) => REVERSE.filter((n) => n.region === r).length;
  assert.equal(count("underweave"), 65);
  assert.equal(count("knotwork"), 29);
  const kinds = {};
  for (const n of REVERSE) kinds[n.kind] = (kinds[n.kind] || 0) + 1;
  // 1.2.1 made r7_17, r9_12 and r15_11 Anchors, so no one is stranded.
  assert.deepEqual(kinds, { passage: 65, anchor: 10, beacon: 2, cache: 4, lore: 3, spring: 1, trial: 3, stitch: 6 });
  // Four Underweave motif nodes; none in the Knotwork.
  assert.equal(UNDERWEAVE_MOTIF.length, 4);
  assert.ok(MOTIFS.underweave.text);
  assert.ok(REVERSE.every((n) => !n.motif || n.region === "underweave"));
  // The Underwarden gives the fourth Pattern seal, from four sides.
  assert.equal(L.nodes.r10_18.seal, "underweave");
  assert.deepEqual(Object.keys(L.nodes.r10_18.approaches).sort(), ["east", "north", "south", "west"]);
  // Two hidden trials, each giving a charm; the Lost Stitch eases the Fray.
  assert.deepEqual(REVERSE.filter((n) => n.hidden).map((n) => [n.id, n.charm, n.eases ?? 0]).sort(), [["r11_13", "picklock", 1], ["r17_11", "signet", 0]]);
  assert.equal(L.nodes.r11_13.region, "knotwork");
  for (const id of ["r11_13", "r17_11"]) assert.equal(Object.keys(L.nodes[id].approaches).length, 2);
  // Three Knots in the Knotwork (and three Heart Knots), two frayed threads
  // in the Underweave.
  const mine = (t) => L.nodes[t.a].layer === "reverse";
  assert.deepEqual(L.threads.filter((t) => mine(t) && t.kind === "knot" && !t.heart).map((t) => L.nodes[t.a].region), ["knotwork", "knotwork", "knotwork"]);
  assert.deepEqual(L.threads.filter((t) => mine(t) && t.heart).map((t) => L.nodes[t.a].region), ["knotwork", "knotwork", "knotwork"]);
  assert.equal(L.threads.filter((t) => mine(t) && t.kind === "frayed").length, 2);
});

test("six stitches join the layers, each a node on both at one spot; nothing else does", () => {
  const stitches = L.threads.filter((t) => t.kind === "stitch");
  assert.equal(stitches.length, 6);
  for (const t of stitches) {
    const [a, b] = [L.nodes[t.a], L.nodes[t.b]];
    assert.deepEqual(a.at, b.at, t.pair);
    assert.notEqual(a.layer, b.layer);
    assert.equal(a.kind, "stitch");
    assert.equal(b.kind, "stitch");
  }
  const across = L.threads.filter((t) => L.nodes[t.a].era === 3 && L.nodes[t.b].era === 3 && L.nodes[t.a].layer !== L.nodes[t.b].layer);
  assert.deepEqual(across, stitches);
  // A stitch on the Face is a spur, one thread on and one through, but for
  // the Heart's, on its spiral.
  for (const t of stitches) {
    const up = t.a.startsWith("p") ? t.a : t.b;
    assert.equal(L.at[up].length, L.nodes[up].region === "heart" ? 3 : 2, up);
  }
  assert.throws(() => parseLoom({ ...LOOM, threads: `${LOOM.threads} p10_1/p10_3` }), /stitch/);
});

test("stepping through a stitch takes no Beat, and a length of line", () => {
  const st = faceOnly("p5_7");
  assert.equal(isWoven(L, st, "r5_7"), false);
  assert.equal(stepBlocker(L, st, "r5_7", ALL), null);
  const down = step(L, st, "r5_7", ALL);
  assert.equal(down.beat, st.beat, "weaving through costs no Beat");
  assert.equal(down.deep, st.deep);
  assert.ok(isWoven(L, down, "r5_7"));
  assert.equal(lineLength(down), lineLength(st) + 1);
  const up = step(L, down, "p5_7", ALL);
  assert.equal(up.beat, st.beat, "nor does going back up");
  assert.equal(up.at, "p5_7");
  // On the Reverse, a step is a Beat as anywhere.
  assert.equal(step(L, down, "r5_8", ALL).beat, st.beat + 1);
});

test("sight stops at a stitch's far end, unless the Underweave motif is woven", () => {
  const st = faceOnly("p5_7");
  // Lamplighter is woven (sight 2): from p5_7 you'd see two threads, but
  // through the stitch only its other end.
  assert.ok(seenSet(L, st).has("r5_7"));
  assert.ok(!seenSet(L, st).has("r5_8"));
  assert.ok(!seenSet(L, st).has("r4_7"));
  assert.ok(inView(L, st).has("r5_7"));
  assert.ok(!inView(L, st).has("r5_8"));
  // With the motif, sight goes on through.
  const motif = faceOnly("p5_7", UNDERWEAVE_MOTIF);
  assert.ok(perks(L, motif).underweave);
  assert.ok(seenSet(L, motif).has("r5_8"));
  assert.ok(inView(L, motif).has("r5_8"));
  // ...and from the Reverse up onto the Face (no Beacons lit, which light
  // the Face round them).
  const beacons = PATTERN.filter((n) => n.kind === "beacon").map((n) => n.id);
  const under = wovenPattern("r6_14", { except: ["p6_14", ...beacons, ...UNDERWEAVE_MOTIF] });
  assert.ok(inView(L, under).has("p6_14"));
  assert.ok(!inView(L, under).has("p5_14"));
  const through = wovenPattern("r6_14", { except: ["p6_14", ...beacons] });
  assert.ok(inView(L, through).has("p5_14"));
});

test("a hidden trial shows as a passage until you've stood next to it", () => {
  for (const id of ["r17_11", "r11_13"]) {
    const near = L.at[id].map((t) => other(t, id));
    const st = wovenPattern("p10_1", { except: near });
    assert.equal(revealed(L, st, id), false, id);
    const one = wovenPattern("p10_1", { except: near.slice(1) });
    assert.equal(revealed(L, one, id), true, id);
  }
  // Every other node is always shown as itself.
  assert.equal(revealed(L, atPattern(), "r10_18"), true);
  assert.equal(revealed(L, atPattern(), "p10_18"), true);
});

test("the Blind Weave gives the Signet; the Lost Stitch the Picklock, and eases the Fray", () => {
  const st = wovenPattern("r17_10", { gateBeat: 0, beat: 200, deep: 0 });
  assert.ok(!ownedCharms(L, st).includes("signet"));
  assert.equal(trialBlocker(L, st, "r17_11", ALL), null);
  const won = recordTrial(L, st, "r17_11", { relic: false, steps: 9 });
  assert.ok(ownedCharms(L, won).includes("signet"));
  assert.equal(frayRelief(L, won), frayRelief(L, st));
  const lost = recordTrial(L, wovenPattern("r11_12", { gateBeat: 0, beat: 200, deep: 0 }), "r11_13", { relic: false, steps: 9 });
  assert.ok(ownedCharms(L, lost).includes("picklock"));
  assert.equal(frayRelief(L, lost), frayRelief(L, st) + 1);
  assert.equal(fray(L, lost), Math.max(0, fray(L, st) - 1));
  for (const c of ["signet", "picklock"]) assert.ok(CHARMS.includes(c) && CHARM_INFO[c].text);
});

test("the four Pattern Wardens' Keys untie the Knotwork's three Knots", () => {
  // Eras I and II earn fewer Keys than they have Knots: spend them all there.
  const before = atPattern();
  const earned = keysEarned(L, before);
  const weftKnots = L.threads.filter((t) => t.kind === "knot" && L.nodes[t.a].era === 2);
  assert.ok(earned < weftKnots.length);
  const untied = Object.fromEntries(weftKnots.slice(0, earned).map((t) => [t.pair, true]));
  const st = { ...wovenPattern("r10_8"), untied };
  assert.equal(keys(L, st), 0);
  const wardens = PATTERN.filter((n) => n.kind === "trial" && n.seal).map((n) => n.id);
  assert.deepEqual(wardens.sort(), ["p10_18", "p15_9", "p6_9", "r10_18"]);
  const trials = { ...st.trials };
  for (const id of wardens) trials[id] = { done: true, relic: true, par: false, pure: false, best: 20, exits: {} };
  let s = { ...st, trials };
  assert.equal(keys(L, s), 4);
  const knots = L.threads.filter((t) => t.kind === "knot" && !t.heart && L.nodes[t.a].region === "knotwork");
  assert.equal(knots.length, 3);
  for (const t of knots) {
    const end = isWoven(L, s, t.a) ? t.a : t.b;
    s = untie(L, { ...s, at: end }, t.a, t.b);
  }
  assert.equal(keys(L, s), 1, "one Key to spare");
  // Without the Wardens' Keys, the first Knot can't be untied.
  assert.equal(untieBlocker(L, st, "r10_7", "r10_8"), "keys");
});

test("the Moth walks a ring of eight in the Underweave, and blocks like any Drifter", () => {
  assert.equal(moth.route.length, 8);
  assert.ok(moth.hidden);
  assert.ok(moth.route.every((id) => L.nodes[id].region === "underweave"));
  assert.equal(L.patternPeriod % moth.route.length, 0);
  const beat = Math.ceil((atPattern().beat + 1) / 8) * 8;
  const st = wovenPattern("r14_12", { beat });
  assert.equal(drifterAt(moth, st.beat), "r13_13");
  assert.deepEqual(drifterBlocks(L, st, "r14_13").map((d) => d.id), ["dMoth"], "it steps there next");
  assert.equal(stepBlocker(L, st, "r14_13", ALL), "drifter");
});

test("Signet: seals ask 2 less (never below 1)", () => {
  const level = parseLevel({
    id: "t", par: 5, startStats: { hp: 10, atk: 2 },
    nodes: {
      s: { at: [0, 0], kind: "start" }, T: { at: [1, 0], kind: "seal", stat: "atk", need: 4 },
      U: { at: [1, 1], kind: "seal", stat: "def", need: 2 }, W: { at: [2, 0], kind: "warden", name: "W", hp: 1 },
    },
    edges: "s-T T-W s-U U-W",
  });
  const plain = createState(level);
  assert.equal(moveBlocker(level, plain, "T"), "seal");
  const signet = createState(level, { charm: "signet" });
  assert.equal(sealNeed(signet, level.nodes.T), 2);
  assert.equal(moveBlocker(level, signet, "T"), null);
  assert.equal(sealNeed(signet, level.nodes.U), 1, "a seal still asks something");
  assert.equal(moveBlocker(level, signet, "U"), "seal");
});

test("Picklock: once, a lock opens without a key (a key is used first)", () => {
  const level = parseLevel({
    id: "t", par: 5, startStats: { hp: 10, atk: 2 },
    nodes: {
      s: { at: [0, 0], kind: "start" }, A: { at: [1, 0], kind: "lock" }, B: { at: [2, 0], kind: "lock" },
      K: { at: [0, 1], kind: "key" }, W: { at: [3, 0], kind: "warden", name: "W", hp: 1 },
    },
    edges: "s-A A-B B-W s-K",
  });
  const go = (s, script) => parseScript(script).reduce((x, a) => apply(level, x, a), s);
  assert.equal(moveBlocker(level, createState(level), "A"), "key");
  const pick = createState(level, { charm: "picklock" });
  const a = go(pick, "A");
  assert.equal(a.used.picklock, true);
  assert.equal(moveBlocker(level, a, "B"), "key", "only once");
  // With a key in hand, the key goes first and the Picklock is kept.
  const k = go(pick, "K s A");
  assert.equal(k.keys, 0);
  assert.ok(!k.used.picklock);
  assert.equal(go(k, "B W").won, true);
});
