// 1.2.1: no one can be stranded in the Pattern. There is no Recall there, and
// the Fray can shorten the Spool to SPOOL_MIN while you stand far out, so
// from every Anchor a line of SPOOL_MIN lengths must reach the Gate of the
// Pattern, and back, with no laid line to run. Before 1.2.1 twelve of the
// Pattern's Anchors couldn't (the balancing tool stranded a player at one);
// four new Anchors (p10_9, r7_17, r9_12, r15_11) join them up.
import { test } from "node:test";
import assert from "node:assert/strict";
import { SPOOL_MIN } from "../../app/lattice/loom-map.js";
import { strandedAnchors } from "../../scripts/loom-balance.mjs";

for (const grip of [false, true]) {
  test(`every Pattern Anchor reaches the Gate and back on the shortest Spool (${grip ? "with" : "without"} the Grip)`, () => {
    const r = strandedAnchors({ grip });
    assert.equal(r.fray, 4);
    assert.equal(r.spool, SPOOL_MIN);
    assert.deepEqual(r.stranded, []);
  });
}
