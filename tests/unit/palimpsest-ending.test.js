// SPOILERS. The first expedition, the entry, what comes after it, and letters.
import { test } from "node:test";
import assert from "node:assert/strict";
import { CONTENT } from "../../app/palimpsest/content/index.js";
import * as E from "../../app/palimpsest/engine/expedition.js";
import { look } from "../../app/palimpsest/engine/expedition.js";
import * as I from "../../app/palimpsest/engine/ink.js";
import { writable } from "../../app/palimpsest/engine/puzzles.js";
import { groundsOf } from "../../app/palimpsest/engine/grounds.js";
import { holds } from "../../app/palimpsest/engine/rules.js";
import { letterFor, noticeOf, quietFor } from "../../app/palimpsest/letters.js";
import { partOf } from "../../app/palimpsest/ui/scene.js";
import { goals } from "../../scripts/palimpsest-bots.mjs";
import { answers } from "../../scripts/palimpsest-checks.mjs";
import { CLUES } from "../../scripts/palimpsest-clues.mjs";

const { entry } = CONTENT.puzzles;
const { blanks, answer } = entry.form;
const every = blanks.reduce((lists, b) => lists.flatMap((l) => Object.keys(b.choices).map((c) => [...l, c])), [[]]).map((l) => l.join(" "));
const fresh = (from = null) => E.newExpedition(CONTENT, { seed: "K7M2QX", number: 9, from });
const send = (run, what) => E.outcome(CONTENT, run, { type: "use", puzzle: "entry", on: `send ${what}` });

// ---------- The beginning ----------

test("the first expedition is the same for everyone, and the Standing Door is within three lays", () => {
  const run = E.newExpedition(CONTENT, { seed: CONTENT.first, number: 1 });
  assert.equal(run.seed, CONTENT.first);
  assert.equal(new Set(run.tray).size, 3, "three different plates to begin with");
  assert.ok(run.tray.includes("passage"));
  assert.equal(run.cabinet[0], "furnace", "and something warm soon after");
  const reach = (r, left) => goals(CONTENT, r)[0].met || (left > 0 && E.options(CONTENT, r).filter((o) => o.misfits.length < 2).some((o) => reach(E.apply(CONTENT, r, { type: "lay", slot: o.slot, at: o.at, turn: o.turn }), left - 1)));
  assert.ok(reach(run, 3));
});

test("the opening letter is under a hundred words", () => {
  assert.ok(CONTENT.documents.commission.lines.join(" ").split(/\s+/).length < 100);
});

// ---------- The entry ----------

test("the entry has a hundred answers, and the clues leave one", () => {
  assert.equal(every.length, 5 * 5 * 4);
  assert.deepEqual(answers(entry, CLUES.entry, CONTENT), [answer]);
});

test("a wrong entry never says which part is wrong", () => {
  const said = new Set();
  for (const what of every) {
    const { run, say, grants } = send(fresh(), what);
    assert.equal(E.checkRun(CONTENT, run).machines.entry, what, "and it's remembered");
    if (what === answer.join(" ")) assert.deepEqual(grants, [{ type: "evidence", id: "reply" }, { type: "solve", id: "entry" }]);
    else { said.add(say); assert.deepEqual(grants, []); }
  }
  assert.deepEqual([...said], [entry.say.wrong]);
});

test("one entry an expedition", () => {
  const { run } = send(fresh(), "wray wray 1-march");
  const again = send(run, answer.join(" "));
  assert.deepEqual([again.say, again.grants, again.run.machines], [entry.say.once, [], run.machines]);
  assert.equal(send(fresh(), answer.join(" ")).grants.length, 2, "but the next has its own");
  for (const bad of ["send", "send hale hale", "send hale hale 3-march", "send hale hale 2-march x", "send toString hale 2-march", "hale"]) assert.ok(E.can(CONTENT, fresh(), { type: "use", puzzle: "entry", on: bad }), bad);
});

test("only people and days that have been read about can be entered", () => {
  const can = (...docs) => blanks.map((b) => writable(CONTENT, b, new Set(docs)));
  assert.deepEqual(can(), [[], [], []]);
  assert.deepEqual(can("commission", "survey-1941"), [[], [], []]);
  assert.deepEqual(can("rounds-log"), [["wray", "fenn", "hale"], ["wray", "fenn", "hale"], ["1-march", "2-march"]]);
  assert.deepEqual(can(...Object.keys(CONTENT.documents)).map((l) => l.length), [5, 5, 4]);
});

test("the form comes only once there is something to enter, and goes for good", () => {
  const form = (run, known, attested) => partOf(CONTENT, run, CONTENT.scenes.vestibule.parts.form, { known: new Set(known), attested: new Set(attested) }).gone;
  assert.equal(form(fresh(), [], []), true);
  assert.equal(form(fresh(), ["struck-line"], []), true);
  assert.equal(form(fresh(), [], ["twelfth"]), true);
  assert.equal(form(fresh(), ["struck-line"], ["twelfth"]), false);
  assert.equal(form(fresh({ solved: ["entry"] }), ["struck-line"], ["twelfth"]), true);
});

// ---------- Afterwards ----------

test("after the ending the room stands at every start, free, and things stay as they are", () => {
  const from = { solved: ["entry"], pins: ["laboratory", "records"] };
  const run = fresh(from);
  assert.deepEqual(E.sheetOf(CONTENT, run).map((r) => r.plate), ["vestibule", "laboratory", "records", "twelfth"]);
  assert.equal(run.coherence, fresh({ pins: from.pins }).coherence);
  assert.deepEqual([run.tray, run.cabinet], [fresh({ pins: from.pins }).tray, fresh({ pins: from.pins }).cabinet], "the same plates are left");
  assert.deepEqual(E.checkRun(CONTENT, JSON.parse(JSON.stringify(run))), run);
  assert.ok(![...look(CONTENT, run).reach].some((r) => r.plate === "twelfth"), "but it has to be walked to");
  // An expedition later, nothing has moved.
  let world = I.solve(I.attest(CONTENT, I.emptyWorld(), E.sheetOf(CONTENT, run), 9), "entry", 9);
  const once = structuredClone(world);
  for (let n = 10; n < 13; n++) { const next = E.newExpedition(CONTENT, { seed: "K7M2QX", number: n, from: I.beginning(CONTENT, world) }); world = I.endOn(I.attest(CONTENT, world, E.sheetOf(CONTENT, next), n)); }
  assert.deepEqual(world, once);
  assert.deepEqual(I.cleanWorld(CONTENT, world), world);
  const again = send(run, "wray wray 1-march");
  assert.deepEqual([again.say, again.grants], [entry.say.after, []]);
});

// ---------- Letters ----------

const notes = (expeditions, ...found) => ({ expeditions, found: found.map(([id, number]) => ({ id, number })), plans: [], notes: [], links: [] });
const world = (over) => ({ ...I.emptyWorld(), letters: true, ...over });

test("a letter comes after three expeditions with nothing new, and only if asked for", () => {
  const read = [["commission", 1], ["stoker-card", 2]];
  assert.equal(quietFor(notes(4, ...read), world()), 2);
  assert.equal(letterFor(CONTENT, notes(4, ...read), world()), null);
  assert.equal(letterFor(CONTENT, notes(5, ...read), world()), "stoker-card");
  assert.equal(letterFor(CONTENT, notes(5, ...read), world({ letters: false })), null);
  assert.equal(I.emptyWorld().letters, false, "off to begin with");
  // Anything new at all, and there is nothing to write about.
  for (const more of [{ attested: [{ id: "lodge", number: 4 }] }, { tools: [{ id: "chisel", number: 4 }] }, { solved: [{ id: "keys", number: 4 }] }]) assert.equal(letterFor(CONTENT, notes(5, ...read), world(more)), null);
});

test("a letter names something already read that still has something to give, and no reason", () => {
  const read = [["stoker-card", 1], ["porter-card", 1], ["meal-list", 1]];
  const at = (n, over) => letterFor(CONTENT, notes(n, ...read), world(over));
  assert.deepEqual([4, 6, 7, 10, 13].map((n) => at(n)), ["stoker-card", "stoker-card", "porter-card", "meal-list", "stoker-card"]);
  assert.equal(at(4, { solved: [{ id: "dynamo", number: 1 }] }), "porter-card");
  assert.equal(at(4, { solved: ["dynamo", "keys", "seats"].map((id) => ({ id, number: 1 })) }), null);
  for (const { document, until } of CONTENT.reread) {
    assert.ok(CONTENT.documents[document], document);
    assert.equal(holds({ known: new Set(), attested: new Set(), solved: () => false }, until), false);
  }
  // At the end there's nothing left to reread for.
  const all = { solved: groundsOf(CONTENT).flatMap((g) => Object.keys(g.puzzles)).map((id) => ({ id, number: 1 })), attested: groundsOf(CONTENT).flatMap((g) => Object.keys(g.truth[g.sheet])).map((id) => ({ id, number: 1 })) };
  assert.equal(letterFor(CONTENT, notes(20, ...Object.keys(CONTENT.documents).map((id) => [id, 1])), world(all)), null);
});

test("the game's page speaks up when the form comes, and when it's done", () => {
  const known = notes(5, ["struck-line", 3]);
  assert.equal(noticeOf(CONTENT, notes(5), world()), null);
  assert.equal(noticeOf(CONTENT, known, world()), null);
  assert.match(noticeOf(CONTENT, known, world({ attested: [{ id: "twelfth", number: 4 }] })), /under the door/);
  assert.match(noticeOf(CONTENT, known, world({ attested: [{ id: "twelfth", number: 4 }], solved: [{ id: "entry", number: 5 }] })), /accepted/);
  assert.deepEqual(CONTENT.notices[1].when, CONTENT.scenes.vestibule.parts.form.cases[1].when);
});
