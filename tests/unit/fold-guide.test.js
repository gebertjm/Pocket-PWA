import { test } from "node:test";
import assert from "node:assert/strict";
import { GUIDE, GUIDE_IDS, EXAMPLES, SHAPES, runExample, runShape } from "../../app/fold/guide.js";
import { KINDS, UPGRADES, TURNS, TOPOLOGY } from "../../app/fold/content.js";
import { recipeText, atomsOf } from "../../app/fold/sim.js";

const res = (trace) => trace.delivered.map((d) => `${d.res}@${d.at}:${d.beat}`).sort();

test("every worked example folds into the recipe its text promises, with the real rules", () => {
  for (const [key, ex] of Object.entries(EXAMPLES)) {
    const r = runExample(ex);
    assert.ok(r.ok, `${key}: ${r.reason}`);
    assert.equal(recipeText(r.recipe), ex.expect, key);
    assert.deepEqual(atomsOf(r.recipe.in), atomsOf(r.recipe.out), `${key}: a recipe conserves`);
  }
});

test("the examples do what their text says", () => {
  const chain = runExample(EXAMPLES.chain);
  assert.deepEqual(res(chain.beforeTrace), ["signal@beacon:3"]);
  assert.deepEqual(res(chain.afterTrace), ["signal@beacon:2"]);
  assert.equal(chain.invention.name, "Signal Loom");

  const partial = runExample(EXAMPLES.partial);
  assert.deepEqual(res(partial.beforeTrace), ["cell@clinic:3", "signal@beacon:3"]);
  assert.ok(partial.afterTrace.rejected.some((d) => d.at === "clinic" && d.res === "signal"), "a Signal sent to the Clinic is lost");
  assert.ok(!partial.afterTrace.delivered.some((d) => d.at === "clinic"));

  const branch = runExample(EXAMPLES.branch);
  assert.deepEqual(res(branch.beforeTrace), ["charge@forge:2"], "the Signal is made too late");
  assert.deepEqual(res(branch.afterTrace), ["charge@forge:2", "signal@beacon:2"]);

  const join = runExample(EXAMPLES.join);
  assert.deepEqual(res(join.beforeTrace), ["core@engine:2"]);
  assert.equal(join.merged, 1, "the Spring's two links became one");
  assert.equal(join.after.links.find((l) => l.from === "s00").up, "reinforced");
  assert.equal(join.invention.name, "Core Crucible");

  const nested = runExample(EXAMPLES.nested);
  assert.equal(nested.depth, 2);
  assert.equal(nested.merged, 2);
  assert.deepEqual(res(nested.beforeTrace), ["core@engine:3"]);
  assert.deepEqual(res(nested.afterTrace), ["core@engine:2"]);
  for (const r of [chain, partial, branch, join, nested]) assert.equal(r.dropped, 0);
});

test("the guide is well formed: unique sections, known examples, and a row for every part and upgrade", () => {
  assert.equal(new Set(GUIDE_IDS).size, GUIDE_IDS.length);
  const blocks = GUIDE.flatMap((s) => s.blocks);
  const tables = blocks.filter((b) => b.table).flatMap((b) => b.table.rows.map((r) => r[0]));
  for (const b of blocks) {
    assert.equal(Object.keys(b).length, 1, JSON.stringify(b));
    if (b.example) assert.ok(EXAMPLES[b.example], b.example);
    if (b.shape) assert.ok(SHAPES[b.shape], b.shape);
  }
  assert.deepEqual(blocks.filter((b) => b.shape).map((b) => b.shape).sort(), Object.keys(TOPOLOGY).sort(), "every shape has an example");
  for (const t of Object.values(TOPOLOGY)) assert.ok(tables.includes(t.name), t.name);
  assert.deepEqual(blocks.filter((b) => b.example).map((b) => b.example).sort(), Object.keys(EXAMPLES).sort(), "every example is shown");
  for (const k of Object.values(KINDS)) assert.ok(tables.includes(k.name), k.name);
  for (const u of Object.values(UPGRADES)) assert.ok(tables.includes(u.name), u.name);
  // Costs in the tables match the rules.
  const rows = blocks.filter((b) => b.table).flatMap((b) => b.table.rows);
  for (const k of Object.values(KINDS)) assert.equal(rows.find((r) => r[0] === k.name)[1], k.cost ? `◆${k.cost}` : "free", k.name);
  for (const u of Object.values(UPGRADES)) assert.equal(rows.find((r) => r[0] === u.name)[1], `◆${u.cost}`, u.name);
  // Tutorial turns point at real sections.
  for (const t of TURNS) if (t.guide) assert.ok(GUIDE_IDS.includes(t.guide), t.guide);
});

test("each shape example makes its shape and does what its text says, and not without the shape", () => {
  const triad = runShape(SHAPES.triad);
  assert.deepEqual(triad.trace.topo.triads, [["s11", "s12", "s21"]]);
  assert.deepEqual(res(triad.trace), ["signal@beacon:3"]);
  assert.deepEqual(res(triad.plainTrace), []);

  const circuit = runShape(SHAPES.circuit);
  assert.deepEqual(circuit.trace.topo.circuits, [["s11", "s12"]]);
  const kept = Object.values(circuit.result.state.held);
  assert.ok(kept.length === 2 && kept.every((list) => list.length === 2), "two kept in each, at most");
  assert.deepEqual(circuit.plainResult.state.held, {});

  const nexus = runShape(SHAPES.nexus);
  assert.deepEqual(nexus.trace.topo.nexus, ["s22"]);
  assert.deepEqual(nexus.trace.frames[2].nexus, ["s22"], "a Nexus from beat 2");
  assert.deepEqual(nexus.trace.frames[1].nexus, []);
  assert.deepEqual(res(nexus.trace), ["core@engine:3", "core@engine:3"]);
  assert.deepEqual(res(nexus.plainTrace), ["core@engine:3"]);

  const red = runShape(SHAPES.redundancy);
  assert.deepEqual(red.trace.topo.redundant, ["clinic"]);
  assert.deepEqual(res(red.trace), ["cell@clinic:1", "cell@clinic:2"], "two of the three");
  assert.deepEqual(red.result.met, [false]);
  assert.equal(red.result.shielded, 1);
  assert.equal(red.result.loss, 0);
  assert.equal(red.plainResult.loss, 1);
});
