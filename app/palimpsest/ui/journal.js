// The journal, over whatever screen it was opened from: papers found, past
// plans, and the player's own notes, questions and links. It never suggests,
// checks or sorts by relevance. Its rules are in ../journal.js.
import { LINKS_KEPT, LINK_LONG, NOTES_KEPT, NOTE_LONG, addLink, addNote, editNote, exists, linked, linksOf, matches, nameLink, noteOf, notesOn, removeLink, removeNote } from "../journal.js";
import { documentBody } from "./document.js";
import { button, draw, html, openDialog } from "./dom.js";
import { planPicture, planPrints, roomCount } from "./plan.js";
import { trestlePage } from "./trestle.js";
import { trestleOf, withTrestle } from "../trestle.js";

const WAIT = 500; // typing is saved this long after it stops
const NEAR = 10; // say so when this few notes are left

export const journalButton = (onclick) => html("button", { type: "button", class: "pal-button pal-button--icon", "aria-label": "Journal", onclick }, draw("svg", { class: "pal-icon", viewBox: "0 0 24 24", "aria-hidden": "true" }, draw("path", { d: "M6 3.5h11.5v17H6zM9 3.5v17M4 7h3.5M4 12h3.5M4 17h3.5M12 8h3M12 11.5h3" })));

const short = (text, n = 90) => { const t = text.trim().replace(/\s+/g, " "); return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t; };

// `content` is { documents, grounds }: every paper, and of each ground the
// player knows of what it takes to draw it. `on` is the ground they are on.
// `get` and `set` read and write the saved notes. `number` is the expedition a
// new note belongs to. `at` is a thing to open first, and `write` starts a
// note on it.
export function openJournal(content, host, { on, get, set, number, at = null, write = false }) {
  let show = "all";
  let asked = "";
  let trail = []; // the screens behind this one
  let here = null;
  let sheetOn = content.grounds.find((g) => g.id === on); // whose Trestle
  let pending = null; // typing not yet saved
  let timer = 0;

  const alert = html("p", { class: "pal-say__wrong", role: "alert" });
  const body = html("div", { class: "pal-journal" });
  const dialog = openDialog(host, "Journal", () => [alert, body]);
  dialog.classList.add("pal-dialog--journal");
  const head = dialog.querySelector(".pal-dialog__head");
  const title = head.querySelector("h2");
  title.tabIndex = -1;
  const back = button("‹", () => { const to = trail.pop(); leave(to); open(to, { keep: false }); }, { cls: "pal-button--icon", "aria-label": "Back" });
  head.prepend(back);

  // ---------- Saving ----------

  function change(fn) {
    flush();
    const before = get();
    const next = fn(before);
    alert.textContent = next === before || set(next) ? "" : "This couldn't be saved. Storage may be full or blocked.";
    return next;
  }
  function later(fn) {
    pending = fn;
    clearTimeout(timer);
    timer = setTimeout(flush, WAIT);
  }
  function flush() {
    clearTimeout(timer);
    const fn = pending;
    pending = null;
    if (fn) change(fn);
  }
  // A note left with nothing in it was never written.
  function leave(to) {
    flush();
    const key = here?.key;
    if (!key || to?.key === key) return;
    const notes = get();
    if (noteOf(notes, key)?.text.trim() === "" && !linksOf(notes, key).length) change((n) => removeNote(n, key));
  }
  const hidden = () => { if (document.visibilityState === "hidden") flush(); };
  document.addEventListener("visibilitychange", hidden);
  addEventListener("pagehide", flush);
  dialog.addEventListener("close", () => {
    leave();
    document.removeEventListener("visibilitychange", hidden);
    removeEventListener("pagehide", flush);
  });

  // ---------- Things ----------

  const groundOf = (plan) => content.grounds.find((g) => g.id === plan.ground) || content.grounds[0];
  // The newer sheet of two is the first ground's, laid again.
  const newer = content.grounds[0];
  const planOf = (notes, key) => notes.plans.find((p) => `plan:${p.number}` === key);
  function nameOf(notes, key) {
    if (key.startsWith("doc:")) return content.documents[key.slice(4)].title;
    if (key.startsWith("plan:")) return `The plan of expedition ${key.slice(5)}`;
    return short(noteOf(notes, key)?.text || "", 60) || "An empty note";
  }
  // Every word of a thing, for the search.
  function wordsOf(notes, key) {
    const links = linksOf(notes, key).map((l) => l.name);
    if (key.startsWith("doc:")) { const d = content.documents[key.slice(4)]; return [d.title, d.kind, ...d.lines, ...links].join(" "); }
    if (key.startsWith("plan:")) { const p = planOf(notes, key); return [nameOf(notes, key), ...p.sheet.map((r) => groundOf(p).plates[r.plate].name), ...(p.over?.sheet || []).map((r) => newer.plates[r.plate].name), ...links].join(" "); }
    return [noteOf(notes, key).text, ...links].join(" ");
  }

  function row(notes, key, onclick = () => open({ key })) {
    if (key.startsWith("plan:")) {
      const plan = planOf(notes, key);
      return html("button", { type: "button", class: "pal-archive__item", "data-key": key, onclick, "aria-label": `Expedition ${plan.number}, ${roomCount(plan)}.` }, [planPicture(groundOf(plan), plan, null, newer), html("span", { text: `No. ${plan.number}` })]);
    }
    const note = noteOf(notes, key);
    const small = note ? [note.about && note.about !== here.key ? `On: ${nameOf(notes, note.about)}` : null, linksOf(notes, key).length ? "linked" : null].filter(Boolean).join(", ")
      : [content.documents[key.slice(4)].kind, notesOn(notes, key).length ? "with notes" : null, linksOf(notes, key).length ? "linked" : null].filter(Boolean).join(", ");
    return html("button", { type: "button", class: `pal-entry${note ? " is-note" : ""}`, "data-key": key, onclick }, [html("span", { text: note ? short(note.text) || "An empty note" : nameOf(notes, key) }), small ? html("small", { text: small }) : null]);
  }

  // Lists of things under their headings, in the order they came: papers as
  // found, notes and plans newest first.
  function lists(notes, { of = "all", want = "", skip = () => false, onPick } = {}) {
    const keys = (kind, items) => (of === "all" || of === kind ? items : []).filter((k) => !skip(k) && matches(wordsOf(notes, k), want));
    const mine = [...notes.notes].reverse();
    const parts = [
      ["Questions", keys("notes", mine.filter((n) => n.question).map((n) => `note:${n.id}`))],
      ["Notes", keys("notes", mine.filter((n) => !n.question).map((n) => `note:${n.id}`))],
      ["Papers", keys("papers", notes.found.map((f) => `doc:${f.id}`))],
      ["Plans", keys("plans", [...notes.plans].reverse().map((p) => `plan:${p.number}`))],
    ].filter(([, list]) => list.length);
    return parts.flatMap(([heading, list]) => [html("h3", { text: heading }), html("div", { class: heading === "Plans" ? "pal-archive" : "pal-entries" }, list.map((k) => row(notes, k, onPick && (() => onPick(k)))))]);
  }

  const searchBox = (value, oninput) => html("input", { class: "pal-input", type: "search", "aria-label": "Search the journal", placeholder: "Search", autocomplete: "off", enterkeyhint: "search", value, oninput: (event) => oninput(event.target.value) });

  // ---------- Screens ----------

  // `keep`: whether the way back leads through the screen being left.
  function open(to, { keep = true } = {}) {
    if (keep && here !== null) { leave(to); if (!here.key || exists(get(), here.key)) trail.push(here); }
    const notes = get();
    here = to && (!to.key || exists(notes, to.key)) ? to : {};
    const sheet = here.trestle === true;
    if (!here.key && !sheet) trail = [];
    back.hidden = !trail.length;
    const { key } = here;
    title.textContent = sheet ? "The Trestle" : !key ? "Journal" : here.linking ? "Link to…" : key.startsWith("note:") ? "Note" : nameOf(notes, key);
    body.replaceChildren(...(sheet ? trestle() : !key ? home(notes) : here.linking ? linker(notes, key) : key.startsWith("note:") ? notePage(notes, key) : thing(notes, key)));
    dialog.scrollTop = 0;
    if (dialog.open) (here.typing ? body.querySelector("textarea") : title).focus({ preventScroll: true });
    if (here.typing) here = { key };
  }

  function start(about = null) {
    let made = null;
    change((n) => { made = addNote(n, about, number()); return made ? made.notes : n; });
    if (made) open({ key: made.key, typing: true });
  }
  function writeButton(notes, text, about) {
    const left = NOTES_KEPT - notes.notes.length;
    return [button(text, () => start(about), { cls: "pal-button--go", disabled: left < 1 }), left <= NEAR ? html("p", { class: "pal-note", text: left ? `Room for ${left} more ${left === 1 ? "note" : "notes"}.` : `The journal holds ${NOTES_KEPT} notes, and it's full.` }) : null].filter(Boolean);
  }

  function home(notes) {
    const found = html("div");
    const fill = () => {
      const all = lists(notes, { of: show, want: asked });
      const empty = asked.trim() ? "Nothing in the journal has those words." : { all: "Papers you read are kept here, with your notes and every plan you've made.", papers: "Papers you read in the rooms are kept here.", notes: "Nothing written yet.", plans: "Every plan you make is kept here after you leave." }[show];
      found.replaceChildren(...(all.length ? all : [html("p", { text: empty })]));
      for (const b of chips.children) b.setAttribute("aria-pressed", String(b.dataset.show === show));
    };
    const chips = html("div", { class: "pal-chips", role: "group", "aria-label": "Show" }, [["all", "All"], ["notes", "Notes"], ["papers", "Papers"], ["plans", "Plans"]].map(([id, text]) => button(text, () => { show = id; fill(); }, { "data-show": id })));
    fill();
    return [html("div", { class: "pal-row pal-row--plain" }, [...writeButton(notes, "New note", null), button("The Trestle", () => open({ trestle: true }))]), searchBox(asked, (v) => { asked = v; fill(); }), chips, found];
  }

  // A sheet for each ground, and which of them it is.
  const trestle = () => [
    ...(content.grounds.length > 1 ? [html("div", { class: "pal-chips", role: "group", "aria-label": "Which ground" }, content.grounds.map((g) => button(g.name, () => { sheetOn = g; open(here, { keep: false }); body.querySelector(`[data-ground="${g.id}"]`).focus({ preventScroll: true }); }, { "data-ground": g.id, "aria-pressed": String(g === sheetOn) })))] : []),
    ...trestlePage(sheetOn, { get: () => trestleOf(get(), sheetOn), change: (fn) => change((n) => withTrestle(n, sheetOn, fn(trestleOf(n, sheetOn)))) }),
  ];

  function connections(notes, key) {
    const links = linksOf(notes, key);
    return [
      links.length ? html("h3", { text: "Links" }) : null,
      ...links.map((l) => html("div", { class: "pal-link" }, [
        row(notes, l.to),
        html("input", { class: "pal-input", "aria-label": `How it's linked to ${nameOf(notes, l.to)}`, placeholder: "How are they linked?", maxlength: LINK_LONG, autocomplete: "off", value: l.name, oninput: (event) => { const { value } = event.target; later((n) => nameLink(n, key, l.to, value)); }, onblur: flush }),
        button("Unlink", () => { change((n) => removeLink(n, key, l.to)); open(here, { keep: false }); }, { cls: "pal-button--quiet", "aria-label": `Unlink ${nameOf(notes, l.to)}` }),
      ])),
    ].filter(Boolean);
  }
  const linkButton = (notes, key) => button("Link to…", () => open({ key, linking: true }), { disabled: notes.links.length >= LINKS_KEPT });

  function thing(notes, key) {
    const on = notesOn(notes, key);
    const plan = planOf(notes, key);
    const found = notes.found.find((f) => `doc:${f.id}` === key);
    return [
      ...(plan ? [
        ...planPrints(groundOf(plan), plan, newer),
        html("p", { text: `${content.grounds.length > 1 ? `${groundOf(plan).name}: ` : ""}${roomCount(plan)}, ◇ ${plan.coherence} left.` }),
        html("p", { class: "pal-note", text: `Seed ${plan.seed}` }),
      ] : [documentBody(content, found.id), html("p", { class: "pal-note", text: found.number ? `Found on expedition ${found.number}.` : "" })]),
      html("div", { class: "pal-row pal-row--plain" }, [...writeButton(notes, "Write a note", key), linkButton(notes, key)]),
      ...(on.length ? [html("h3", { text: "Notes on this" }), html("div", { class: "pal-entries" }, on.map((n) => row(notes, `note:${n.id}`)))] : []),
      ...connections(notes, key),
    ];
  }

  function notePage(notes, key) {
    const note = noteOf(notes, key);
    const count = html("p", { class: "pal-note" });
    const tell = (n) => { count.textContent = n >= NOTE_LONG * 0.9 ? `${n} of ${NOTE_LONG} characters` : ""; };
    const text = html("textarea", { class: "pal-input pal-writing", "aria-label": "Note", rows: 6, maxlength: NOTE_LONG, placeholder: "Write what you noticed.", oninput: () => { const { value } = text; tell(value.length); later((n) => editNote(n, key, { text: value })); }, onblur: flush });
    text.value = note.text;
    tell(note.text.length);
    const question = html("input", { type: "checkbox", checked: note.question, onchange: () => change((n) => editNote(n, key, { question: question.checked })) });
    const remove = button("Delete", () => {
      if (!remove.dataset.sure) { remove.dataset.sure = "1"; remove.textContent = "Tap again to delete"; return; }
      change((n) => removeNote(n, key));
      open(trail.pop(), { keep: false });
    }, { cls: "pal-button--quiet" });
    const about = note.about;
    return [
      text, count,
      html("label", { class: "pal-check" }, [question, html("span", { text: "A question: keep it at the top" })]),
      about ? html("h3", { text: "About" }) : null,
      about ? row(notes, about) : null,
      about?.startsWith("doc:") ? html("details", { class: "pal-reread" }, [html("summary", { text: "Read it here" }), documentBody(content, about.slice(4))]) : null,
      html("div", { class: "pal-row pal-row--plain" }, [linkButton(notes, key), remove]),
      ...connections(notes, key),
    ].filter(Boolean);
  }

  function linker(notes, key) {
    const found = html("div");
    const fill = (want) => {
      const all = lists(notes, { want, skip: (k) => k === key || linked(notes, key, k), onPick: (k) => { change((n) => addLink(n, key, k)); open(trail.pop(), { keep: false }); } });
      found.replaceChildren(...(all.length ? all : [html("p", { text: want.trim() ? "Nothing in the journal has those words." : "There's nothing else to link it to yet." })]));
    };
    fill("");
    return [html("p", { text: `What goes with “${nameOf(notes, key)}”?` }), searchBox("", fill), found];
  }

  open({}, { keep: false });
  if (at && write) start(at);
  else if (at) open({ key: at });
  return dialog;
}
