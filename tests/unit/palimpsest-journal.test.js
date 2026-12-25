import { test } from "node:test";
import assert from "node:assert/strict";
import * as J from "../../app/palimpsest/journal.js";

const empty = () => ({ found: [{ id: "a", number: 1 }, { id: "b", number: 1 }], plans: [{ number: 3 }], notes: [], links: [] });
const write = (notes, text, about = null) => { const made = J.addNote(notes, about, 1); return J.editNote(made.notes, made.key, { text }); };

test("notes are written on a thing or on nothing, and changed", () => {
  const start = empty();
  const { notes, key } = J.addNote(start, "doc:a", 2);
  assert.equal(key, "note:1");
  assert.deepEqual(start, empty(), "nothing is changed in place");
  const next = J.editNote(J.editNote(notes, key, { text: "x".repeat(2000) }), key, { question: true });
  assert.deepEqual(next.notes, [{ id: 1, text: "x".repeat(J.NOTE_LONG), about: "doc:a", question: true, number: 2 }]);
  assert.deepEqual(J.notesOn(next, "doc:a").length, 1);
  assert.equal(J.addNote(next, "doc:nothing", 1).notes.notes[1].about, null);
});

test("the journal says when it is full", () => {
  let notes = empty();
  for (let i = 0; i < J.NOTES_KEPT; i++) ({ notes } = J.addNote(notes, null, 1));
  assert.equal(J.addNote(notes, null, 1), null);
  assert.equal(new Set(notes.notes.map((n) => n.id)).size, J.NOTES_KEPT);
});

test("links join two things once, whichever way round, and can be named", () => {
  let n = write(empty(), "one");
  n = J.addLink(n, "doc:a", "note:1");
  assert.equal(J.addLink(n, "note:1", "doc:a"), n);
  assert.equal(J.addLink(n, "doc:a", "doc:a"), n);
  assert.equal(J.addLink(n, "doc:a", "doc:z"), n);
  n = J.nameLink(n, "note:1", "doc:a", "y".repeat(99));
  assert.deepEqual(J.linksOf(n, "doc:a"), [{ to: "note:1", name: "y".repeat(J.LINK_LONG) }]);
  assert.deepEqual(J.linksOf(n, "note:1")[0].to, "doc:a");
  assert.ok(J.inUse(n, "doc:a") && !J.inUse(n, "plan:3"));
  assert.deepEqual(J.removeLink(n, "note:1", "doc:a").links, []);
});

test("removing a note takes its links, and frees notes that were about it", () => {
  let n = write(write(empty(), "one"), "two", "note:1");
  n = J.addLink(n, "note:1", "plan:3");
  n = J.removeNote(n, "note:1");
  assert.deepEqual([n.notes.length, n.notes[0].about, n.links], [1, null, []]);
});

test("search finds every word asked for, whatever its accents and capitals", () => {
  assert.ok(J.matches("Café by the North door", "north CAFE"));
  assert.ok(!J.matches("Café by the North door", "north window"));
  assert.ok(J.matches("anything", "  "));
});
