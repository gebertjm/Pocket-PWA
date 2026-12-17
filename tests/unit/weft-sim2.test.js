// What the south of the Weft (0.9.0) adds to the trial rules: two charm
// slots, Escapement and Briarwalk, Motif bonuses and The Long Count.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  parseLevel, createState, apply, moveBlocker, nodeActions, parseScript, actionToken,
  starsFor, parFor, charmKey, charmReady, CHARM_SLOTS, isEdgeOpen,
} from "../../app/lattice/sim.js";

const board = (nodes, edges, extra = {}) =>
  parseLevel({
    id: "test",
    par: 9,
    startStats: { hp: 10, atk: 2 },
    nodes: { s: { at: [0, 0], kind: "start" }, ...nodes },
    edges,
    ...extra,
  });
const go = (level, s, ...script) => {
  for (const a of parseScript(script.join(" "))) s = apply(level, s, a);
  return s;
};
const W = { at: [3, 0], kind: "warden", hp: 2, atk: 1 };

test("two charms at once, each spent on its own", () => {
  const level = board(
    { a: { at: [1, 0], kind: "empty" }, b: { at: [2, 0], kind: "empty" }, W },
    "a>s b~a b-W",
  );
  assert.equal(CHARM_SLOTS, 2);
  const s = createState(level, { charms: ["mason", "ferryman"] });
  assert.deepEqual(s.charms, ["ferryman", "mason"], "kept in CHARMS order");
  const t = go(level, s, "a");
  assert.equal(t.used.ferryman, true, "against the current: the ferryman is spent");
  assert.equal(charmReady(t, "mason"), true);
  const u = go(level, t, "b");
  assert.equal(u.used.mason, true, "the bridge holds: the mason is spent");
  assert.equal(isEdgeOpen(level, u, level.edges[1]), true);
  assert.throws(() => createState(level, { charms: ["wind", "mason", "ferryman"] }), /charms/);
  assert.throws(() => createState(level, { charms: ["wind", "wind"] }), /charms/);
  // One charm still works as before.
  assert.deepEqual(createState(level, { charm: "wind" }).charms, ["wind"]);
});

test("pair pars: the best of none, each charm and the pair", () => {
  const level = parseLevel({
    id: "t",
    nodes: { s: { at: [0, 0], kind: "start" }, W: { at: [1, 0], kind: "warden", hp: 1 } },
    edges: "s-W",
    parTable: { _: { "": [9, 9, 9, 9, 9], ferryman: [8, 8, 8, 8, 8], wind: [7, 9, 9, 9, 9], "ferryman+wind": [5, 6, 9, 9, 9] } },
  });
  assert.equal(charmKey(["wind", "ferryman"]), "ferryman+wind");
  assert.equal(parFor(level, ["wind", "ferryman"], null, 0), 5);
  assert.equal(parFor(level, ["wind", "ferryman"], null, 3), 8, "the pair's row is worse there: the best single counts");
  assert.equal(parFor(level, ["wind"], null, 1), 9);
  assert.equal(parFor(level, "ferryman", null, 1), 8);
  assert.equal(parFor(level, ["mason"], null, 0), 9, "a charm with no row: the plain par");
});

test("escapement: stand still a step, patrols walk on and gears turn", () => {
  const level = board(
    {
      a: { at: [1, 0], kind: "empty" },
      b: { at: [2, 0], kind: "empty" },
      G: { at: [1, 1], kind: "gear", spokes: ["a", "W"] },
      W,
    },
    "s-a a-b",
    { patrols: [{ id: "p", name: "P", hp: 2, atk: 1, route: "b b a" }] },
  );
  const s = createState(level, { charm: "escapement" });
  assert.ok(nodeActions(level, s).some((x) => x.type === "wait" && x.ok));
  const t = go(level, s, ".e");
  assert.equal(t.at, "s");
  assert.equal(t.steps, 1, "waiting takes a step");
  assert.equal(t.marks.G, 1, "every gear turned a notch");
  assert.equal(t.used.escapement, true);
  assert.ok(!nodeActions(level, t).some((x) => x.type === "wait"), "once only");
  assert.throws(() => go(level, t, ".e"), /wait/);
  assert.equal(actionToken({ type: "wait" }), ".e");
  // A patrol that walks into you while you wait is a fight: it reaches a
  // on its third step.
  const into = go(level, createState(level, { charm: "escapement" }), "a", ".e");
  assert.equal(into.marks.p, "down");
  assert.equal(into.at, "a");
});

test("briarwalk: thorns cost no HP", () => {
  const level = board({ W }, "s^W", { thorns: 3 });
  assert.equal(go(level, createState(level), "W").hp, 7);
  assert.equal(go(level, createState(level, { charm: "briarwalk" }), "W").hp, 10);
  const frail = board({ W }, "s^W", { thorns: 3, startStats: { hp: 3, atk: 2 } });
  assert.equal(moveBlocker(frail, createState(frail), "W"), "thorns");
  assert.equal(moveBlocker(frail, createState(frail, { charm: "briarwalk" }), "W"), null);
});

test("Motif bonuses add to the start", () => {
  const level = board({ W }, "s-W", { startStats: { hp: 10, atk: 2, def: 1, shards: 1 } });
  const s = createState(level, { bonus: { hp: 2, atk: 1, def: 1, shards: 2 } });
  assert.deepEqual([s.hp, s.maxHp, s.atk, s.def, s.shards], [12, 12, 3, 2, 3]);
  const ordeal = createState(level, { hp: 8, bonus: { hp: 2 } });
  assert.equal(ordeal.hp, 10, "on top of an Ordeal's start HP too");
});

test("The Long Count: its third star is a win at Fray 1 or lower", () => {
  const level = board({ W: { ...W, relic: false } }, "s-W", { ordeal: "count" });
  assert.equal(starsFor(level, go(level, createState(level, { fray: 1 }), "W")), 2);
  assert.equal(starsFor(level, go(level, createState(level, { fray: 2 }), "W")), 1);
  assert.equal(starsFor(level, go(level, createState(level, { fray: 0, charms: ["wind", "mason"] }), "W")), 2, "charms are fine");
  const roots = board({ W }, "s-W", { ordeal: "roots" });
  assert.equal(starsFor(roots, go(roots, createState(roots, { charm: "wind" }), "W")), 1);
});
