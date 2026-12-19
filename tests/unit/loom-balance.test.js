// The Loom's balancing tool (scripts/loom-balance.mjs): its static checks
// agree with the rules, and its bot plays era I through to the Gate. A full
// run takes minutes, so it isn't run here: see docs/LOOM_BALANCE.md.
import { test } from "node:test";
import assert from "node:assert/strict";
import { SPOOL_MIN } from "../../app/lattice/loom-map.js";
import { createLoom, nodeCost } from "../../app/lattice/loom.js";
import { L, PROFILES, play, economy, keyLedger, pockets, parSpread } from "../../scripts/loom-balance.mjs";

test("the balance tool's era costs match the rules' node costs", () => {
  const eco = economy();
  const st = createLoom();
  for (const e of [1, 2, 3]) {
    const total = Object.values(L.nodes).filter((n) => n.era === e).reduce((s, n) => s + nodeCost(L, st, n), 0);
    assert.equal(eco.eras[e].cost, total, `era ${e}`);
    assert.ok(eco.eras[e].costThrift <= total);
  }
});

test("the balance tool counts every Knot once", () => {
  const ledger = keyLedger();
  const knots = L.threads.filter((t) => t.kind === "knot");
  assert.equal(ledger.reduce((s, k) => s + k.knots.length + k.heart.length, 0), knots.length);
  assert.equal(ledger.find((k) => k.era === 3).heart.length, 3, "three Heart Knots");
});

// The Spool never runs shorter than SPOOL_MIN, so no Pattern node may lie
// further than that from an Anchor, or the Fray could shut it away.
test("every Pattern node lies within the shortest Spool of an Anchor", () => {
  for (const p of pockets()) {
    assert.equal(p.unreached, 0, `${p.region} has nodes no Anchor reaches`);
    assert.ok(p.deepest <= SPOOL_MIN, `${p.at} in ${p.region} is ${p.deepest} threads from an Anchor`);
  }
});

test("the Fray never lowers a plain par", () => {
  for (const r of parSpread()) {
    for (let f = 1; f < 5; f++) assert.ok(r.pars[f] >= r.pars[f - 1], `${r.id} ${r.way} at Fray ${f}`);
  }
});

test("the balance bot plays era I to the Gate, for a thorough and a hasty player", () => {
  for (const key of ["thorough-patient", "hasty-patient"]) {
    const r = play(PROFILES.find((p) => p.key === key), { limit: 70 });
    assert.equal(r.stuck, null, key);
    assert.ok(r.marks.gate, `${key} weaves the Gate`);
    assert.ok(r.minThread[1] >= 0, `${key} never goes into debt`);
    assert.equal(r.state, undefined, "a run is plain data");
    assert.doesNotThrow(() => JSON.stringify(r));
  }
});
