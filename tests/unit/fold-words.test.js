// Fold 1.12.0: the Laws of reality look changes words, and only words.
import { test } from "node:test";
import assert from "node:assert/strict";
import { say, LAWS, LAW_LINES, LOOKS } from "../../app/fold/words.js";
import { KINDS, RES, INVENTION_NAMES, TURNS } from "../../app/fold/content.js";
import { GUIDE } from "../../app/fold/guide.js";

test("every resource and part has a word in the Laws look, and its plural", () => {
  for (const r of Object.values(RES)) assert.ok(LAWS[r.name], r.name);
  for (const k of Object.values(KINDS)) {
    assert.ok(LAWS[k.name], k.name);
    const plural = k.plural || `${k.name}s`;
    assert.ok(LAWS[plural], plural);
  }
  const targets = Object.values(LAWS);
  assert.equal(new Set(targets).size, targets.length, "no two words become one");
});

test("say() changes whole words only, keeps their place in the sentence, and leaves its own words alone", () => {
  assert.equal(say("Binds a Charge and a Matter into a Cell."), LAW_LINES["Binds a Charge and a Matter into a Cell."]);
  assert.equal(say("3 Cells to the Clinic by beat 2"), "3 Flames to the Clinic by beat 2");
  assert.equal(say("Signal Loom: Charge + Matter → Signal"), "Light Loom: Motion + Stone → Light");
  assert.equal(say("Cores cross only Insulated links."), "Seeds cross only Insulated links.");
  assert.equal(say("Score the Cellar, Coreless Relaying"), "Score the Cellar, Coreless Relaying", "not inside other words");
  assert.equal(say("the Lighthouse and the Beacon"), "the Lighthouse and the Beacon");
  assert.equal(say(""), "");
  // Idempotent: nothing it writes is a word it changes.
  const sample = [...Object.keys(LAW_LINES), ...Object.values(KINDS).map((k) => k.text), ...TURNS.map((t) => t.text), ...Object.values(INVENTION_NAMES),
    ...GUIDE.flatMap((s) => s.blocks.flatMap((b) => (b.p ? [b.p] : b.list || b.steps || [])))];
  for (const t of sample) assert.equal(say(say(t)), say(t), t);
  for (const v of [...Object.values(LAWS), ...Object.values(LAW_LINES)]) assert.equal(say(v), v, v);
});

test("every part's line has a law to say it, and a line with spaces round it still matches", () => {
  for (const k of ["binder", "tuner", "splitter", "synchronizer", "catalyst"]) assert.ok(LAW_LINES[KINDS[k].text], k);
  assert.equal(say("  Tunes a Cell into a Signal.\n"), "  A Flame, tended, gives Light.\n");
  assert.deepEqual(Object.keys(LOOKS), ["engineering", "laws"]);
  assert.equal(say(LOOKS.engineering.text), LOOKS.engineering.text, "the look's own words don't change");
});

test("the look is saved with Fold, and anything else reads as Engineering", async () => {
  const { sanitizeFold } = await import("../../app/fold/save.js");
  assert.equal(sanitizeFold({ look: "laws" }).look, "laws");
  assert.equal(sanitizeFold({ look: "steampunk" }).look, "engineering");
  assert.equal(sanitizeFold({}).look, "engineering", "a save from before 1.12.0");
});

test("the board's style (1.19.0) is saved with Fold: Springworks by default, and anything else reads as it", async () => {
  const { sanitizeFold, STYLES } = await import("../../app/fold/save.js");
  assert.deepEqual(Object.keys(STYLES), ["springworks", "regulator", "plain"], "the Regulator (1.25.0) between them");
  assert.equal(sanitizeFold({}).style, "springworks", "a save from before 1.19.0");
  assert.equal(sanitizeFold({ style: "plain" }).style, "plain");
  assert.equal(sanitizeFold({ style: "regulator" }).style, "regulator");
  assert.equal(sanitizeFold({ style: "toString" }).style, "springworks", "only its own names");
  assert.equal(sanitizeFold({ style: "plain", look: "laws" }).look, "laws", "the look is kept beside it");
});
