// Weft trials: each par in every par table (approach x charm x Fray) is
// proven by a replay, every trial can be won at Fray 4, approaches match the
// Loom, and every Drifter has a skirmish that can be won.
import { test } from "node:test";
import assert from "node:assert/strict";
import { WEFT_TRIALS, SKIRMISHES } from "../../app/lattice/trials.js";
import { LOOM } from "../../app/lattice/loom-map.js";
import { parseLevel, runScript, starsFor, parFor, thirdStar, charmKey, CHARMS, FRAY_MAX } from "../../app/lattice/sim.js";
import { WEFT_SOLUTIONS } from "./weft-solutions.js";

const FRAYS = [0, 1, 2, 3, 4];
// A par table row is "" (no charm), one charm, or a pair "a+b".
const optsFor = (w, fray, charm, def) => ({
  approach: w === "_" ? null : w, fray, charm: charm ? charm.split("+") : null, hp: def.ordeal ? def.startStats.hp : null,
});

test("every Weft and Pattern trial node on the Loom has a trial, and only those", () => {
  const ids = Object.entries(LOOM.nodes).filter(([, n]) => n.kind === "trial" && n.era >= 2).map(([id]) => id).sort();
  assert.deepEqual(WEFT_TRIALS.map((t) => t.id).sort(), ids);
  for (const t of WEFT_TRIALS) {
    const node = LOOM.nodes[t.id];
    assert.equal(Boolean(t.ordeal), Boolean(node.ordeal), `${t.id} is an Ordeal on both or neither`);
    assert.equal(t.par, undefined, `${t.id}: Weft pars live in the par table`);
  }
});

test("each trial's approaches are the approaches its Loom node offers", () => {
  for (const t of WEFT_TRIALS) {
    const node = LOOM.nodes[t.id];
    assert.deepEqual(Object.keys(t.approaches || {}).sort(), Object.keys(node.approaches || {}).sort(), t.id);
    for (const [k, a] of Object.entries(t.approaches || {})) {
      assert.ok(a.name && a.text, `${t.id} approach ${k} needs words for its sheet`);
    }
  }
});

test("every par in every par table is proven by a replay, at every Fray level", () => {
  for (const t of WEFT_TRIALS) {
    if (t.ordeal) continue;
    const level = parseLevel(t);
    const sol = WEFT_SOLUTIONS[t.id];
    assert.ok(t.parTable, `${t.id} has no par table`);
    const ways = level.approaches ? Object.keys(level.approaches) : ["_"];
    assert.deepEqual(Object.keys(t.parTable).sort(), [...ways].sort(), `${t.id} has a row for each approach`);
    for (const w of ways) {
      for (const [charm, pars] of Object.entries(t.parTable[w])) {
        const pair = charm.split("+");
        assert.ok(charm === "" || (pair.length <= 2 && pair.every((c) => CHARMS.includes(c))), `${t.id}: ${charm}`);
        if (pair.length === 2) assert.equal(charmKey(pair), charm, `${t.id}: pair keys are in CHARMS order`);
        assert.equal(pars.length, FRAY_MAX + 1);
        for (const fray of FRAYS) {
          const o = optsFor(w, fray, charm, t);
          const s = runScript(level, sol.pars[w][charm][fray], o);
          assert.ok(s.won, `${t.id} ${w} ${charm || "plain"} Fray ${fray} doesn't win`);
          assert.equal(s.steps, pars[fray], `${t.id} ${w} ${charm || "plain"} Fray ${fray}: ${s.steps} steps, par ${pars[fray]}`);
          assert.equal(parFor(level, o.charm, o.approach, fray), pars[fray]);
          assert.ok(starsFor(level, s) >= 2);
          if (charm) assert.ok(pars[fray] <= t.parTable[w][""][fray], `${t.id}: a charm par is never above the plain one`);
          for (const one of pair.length === 2 ? pair : []) {
            assert.ok(pars[fray] <= parFor(level, one, o.approach, fray), `${t.id}: a pair par is never above either charm's`);
          }
        }
        // The Fray only ever makes a trial harder.
        for (const fray of FRAYS.slice(1)) assert.ok(pars[fray] >= pars[fray - 1], `${t.id} ${w} ${charm}: par falls with the Fray`);
      }
    }
  }
});

test("the Fray matters: every trial's par rises between Fray 0 and Fray 4", () => {
  for (const t of WEFT_TRIALS) {
    if (t.ordeal) continue;
    for (const [w, row] of Object.entries(t.parTable)) assert.ok(row[""][4] > row[""][0], `${t.id} ${w}: the Fray changes nothing`);
  }
});

test("approaches matter: a trial's two approaches have different pars", () => {
  for (const t of WEFT_TRIALS) {
    if (!t.approaches) continue;
    // An Ordeal has no par table: compare its replays' steps instead.
    const level = parseLevel(t);
    const rows = t.parTable
      ? Object.values(t.parTable).map((row) => row[""])
      : Object.entries(WEFT_SOLUTIONS[t.id].pars).map(([w, row]) => row[""].map((script, f) => runScript(level, script, optsFor(w, f, null, t)).steps));
    const [a, b] = rows.map((row) => row.join());
    assert.notEqual(a, b, `${t.id}: both approaches play the same`);
  }
});

test("each reach's charm helps in that reach's trials", () => {
  const charmOf = { ramparts: "vanguard", shoals: "undertow", foundry: "escapement", tangle: "briarwalk" };
  for (const t of WEFT_TRIALS) {
    const region = LOOM.nodes[t.id].region;
    if (!charmOf[region]) continue;
    const rows = Object.values(t.parTable);
    assert.ok(rows.some((row) => Object.keys(row).some((k) => k.split("+").includes(charmOf[region]))), `${t.id}: ${charmOf[region]} never lowers its par`);
  }
});

test("the relic is off the par route, and every exit can be taken", () => {
  for (const t of WEFT_TRIALS) {
    const level = parseLevel(t);
    const sol = WEFT_SOLUTIONS[t.id];
    const first = level.approaches ? Object.keys(level.approaches)[0] : "_";
    const o = optsFor(first, 0, null, t);
    const r = runScript(level, sol.relic, o);
    assert.ok(r.won && r.relic, `${t.id} relic replay`);
    if (!t.ordeal) assert.ok(r.steps > t.parTable[first][""][0], `${t.id}: the relic is on a par route`);
    for (const { exit } of level.exits) {
      const s = runScript(level, sol.exits[exit], o);
      assert.ok(s.won, `${t.id} exit ${exit} replay doesn't win`);
      assert.equal(s.exit, exit);
    }
  }
});

test("The First Weave can be won at 8 HP at every Fray level, and has no par", () => {
  const t = WEFT_TRIALS.find((x) => x.id === "gO");
  assert.equal(t.startStats.hp, 8);
  const level = parseLevel(t);
  for (const fray of FRAYS) {
    const s = runScript(level, WEFT_SOLUTIONS[t.id].pars._[""][fray], optsFor("_", fray, null, t));
    assert.ok(s.won, `Fray ${fray}`);
    assert.equal(starsFor(level, s), 2, "a win with no charm: the third star (no relic on this route)");
  }
});

test("The Long Count can be won at 8 HP at every Fray level; its third star is Fray 1 or lower", () => {
  const t = WEFT_TRIALS.find((x) => x.id === "hO");
  assert.equal(t.ordeal, "count");
  assert.equal(t.startStats.hp, 8);
  const level = parseLevel(t);
  assert.equal(level.nodes[level.warden].atk, 4, "its warden's might is 4, before the Fray");
  for (const fray of FRAYS) {
    const s = runScript(level, WEFT_SOLUTIONS[t.id].pars._[""][fray], optsFor("_", fray, null, t));
    assert.ok(s.won, `Fray ${fray}`);
    assert.equal(thirdStar(level, s), fray <= 1, `Fray ${fray}`);
    assert.equal(starsFor(level, s), 1 + (s.relic ? 1 : 0) + (fray <= 1 ? 1 : 0));
  }
});

test("some Weft trials have a lower par for a pair of charms", () => {
  const pairs = WEFT_TRIALS.flatMap((t) => Object.values(t.parTable || {}).flatMap((row) => Object.keys(row).filter((k) => k.includes("+"))));
  assert.ok(pairs.length >= 3, `only ${pairs.length} pair rows`);
});

test("every Drifter has a skirmish that can be won", () => {
  const drifters = LOOM.drifters.map((d) => d.id).sort();
  assert.deepEqual(SKIRMISHES.map((s) => s.id).sort(), drifters);
  for (const def of SKIRMISHES) {
    const level = parseLevel(def);
    assert.equal(def.skirmish, true);
    assert.equal(Object.values(level.nodes).some((n) => n.kind === "relic"), false, `${def.id}: a skirmish has no relic`);
    const s = runScript(level, WEFT_SOLUTIONS[def.id].target);
    assert.ok(s.won, def.id);
  }
});
