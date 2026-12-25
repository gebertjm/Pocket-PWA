// What the player writes in the journal: notes, questions and links. Pure
// functions over the saved notes. The journal knows only what the player has
// found or written; it imports nothing, so it can't give anything away.
//
// Things in the journal are named by a key: "doc:brochure", "note:4", "plan:3".
export const NOTES_KEPT = 200;
export const NOTE_LONG = 1000;
export const LINKS_KEPT = 200;
export const LINK_LONG = 60;

const own = (key, kind) => key.startsWith(`${kind}:`);
const idOf = (key) => key.slice(key.indexOf(":") + 1);

export const exists = (notes, key) => typeof key === "string" && (
  (own(key, "doc") && notes.found.some((f) => f.id === idOf(key)))
  || (own(key, "plan") && notes.plans.some((p) => String(p.number) === idOf(key)))
  || (own(key, "note") && notes.notes.some((n) => String(n.id) === idOf(key))));

export const noteOf = (notes, key) => notes.notes.find((n) => `note:${n.id}` === key) || null;

// Adds an empty note, on a thing or on nothing. Null when the journal is full.
export function addNote(notes, about, number) {
  if (notes.notes.length >= NOTES_KEPT) return null;
  const id = Math.max(0, ...notes.notes.map((n) => n.id)) + 1;
  return { notes: { ...notes, notes: [...notes.notes, { id, text: "", about: exists(notes, about) ? about : null, question: false, number }] }, key: `note:${id}` };
}

export const editNote = (notes, key, change) => ({ ...notes, notes: notes.notes.map((n) => (`note:${n.id}` === key ? { ...n, ...change, text: (change.text ?? n.text).slice(0, NOTE_LONG) } : n)) });

// Removes a note, its links, and its place as what other notes are about.
export const removeNote = (notes, key) => ({
  ...notes,
  notes: notes.notes.filter((n) => `note:${n.id}` !== key).map((n) => (n.about === key ? { ...n, about: null } : n)),
  links: notes.links.filter((l) => l.a !== key && l.b !== key),
});

const joins = (l, a, b) => (l.a === a && l.b === b) || (l.a === b && l.b === a);
export const linked = (notes, a, b) => notes.links.some((l) => joins(l, a, b));

export function addLink(notes, a, b) {
  if (a === b || linked(notes, a, b) || !exists(notes, a) || !exists(notes, b) || notes.links.length >= LINKS_KEPT) return notes;
  return { ...notes, links: [...notes.links, { a, b, name: "" }] };
}
export const nameLink = (notes, a, b, name) => ({ ...notes, links: notes.links.map((l) => (joins(l, a, b) ? { ...l, name: name.slice(0, LINK_LONG) } : l)) });
export const removeLink = (notes, a, b) => ({ ...notes, links: notes.links.filter((l) => !joins(l, a, b)) });

export const linksOf = (notes, key) => notes.links.filter((l) => l.a === key || l.b === key).map((l) => ({ to: l.a === key ? l.b : l.a, name: l.name }));
export const notesOn = (notes, key) => notes.notes.filter((n) => n.about === key);

// A plan with a note or a link on it is the last to be dropped.
export const inUse = (notes, key) => notes.notes.some((n) => n.about === key) || notes.links.some((l) => l.a === key || l.b === key);

const plain = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

// Whether every word asked for is somewhere in the text.
export function matches(text, asked) {
  const inside = plain(text);
  return plain(asked).split(/\s+/).filter(Boolean).every((w) => inside.includes(w));
}

// Loading keeps what is good and drops the rest.
export function cleanJournal(base, raw) {
  const listOf = (x) => (Array.isArray(x) ? x : []);
  const taken = new Set();
  const notes = listOf(raw?.notes).filter((n) => Number.isInteger(n?.id) && n.id > 0 && typeof n.text === "string" && !taken.has(n.id) && taken.add(n.id)).slice(0, NOTES_KEPT)
    .map((n) => ({ id: n.id, text: n.text.slice(0, NOTE_LONG), about: n.about, question: n.question === true, number: Number.isInteger(n.number) && n.number >= 0 ? n.number : 0 }));
  let out = { ...base, notes, links: [] };
  out.notes = notes.map((n) => ({ ...n, about: n.about !== `note:${n.id}` && exists(out, n.about) ? n.about : null }));
  for (const l of listOf(raw?.links)) {
    const next = addLink(out, l?.a, l?.b);
    if (next !== out) out = nameLink(next, l.a, l.b, typeof l.name === "string" ? l.name : "");
  }
  return out;
}
