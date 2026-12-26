// The end of Bare Ground: which papers to leave, and what somebody else makes of them.
// All that they work out is engine/bare-end.js's doing.
import { bitsOf, fewest, gladOf, marksOf, overDoors, papersOf, survey } from "../engine/bare-end.js";
import { look } from "../engine/expedition.js";
import { cap, envelope, paragraphs, standing } from "./bare.js";
import { UNSAVED, button, html, openDialog } from "./dom.js";
import { drawPlan } from "./plan.js";
import { leftWords, list, one, paperWords, the, where } from "./words.js";

const SOME = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const some = (n, word) => `${SOME[n] || n} ${word}${n === 1 ? "" : "s"}`;
const PACE = 500; // between one room pegged out and the next

// How far they got, and where they stopped.
export const stuckWords = (content, placed, plate) => `${placed ? `They have pegged out ${some(placed, "room")} with string. Then they stop.` : "They walk up and down with a ball of string, and put it back in their pocket."} They can't tell where ${content.plates[plate].copies > 1 ? `one of the ${content.plates[plate].name}s` : the(content, plate)} was.`;
// Their letter, to whoever left the papers. `spare`: a room whose paper they could have
// done without, if there is one.
export const answer = (content, { papers, spare }) => ({
  title: "A letter, under the front door",
  lines: [
    "To whoever left these.",
    `I was told that there'd be a field, with a front door in it, and nobody to ask. Then I found ${some(papers, "paper")} in the grass.`,
    "I've been out here with a ball of string since it got light. I know where every room was. I could find you the kettle with my eyes shut.",
    `${spare ? `I'd have got there without the one from ${one(content, spare)}, but it was company.` : "I've tried it with one fewer, whichever one, and it can't be done."} You could have left the lot. Thank you for not.`,
    "I haven't put anything back. I hope you won't mind. I think I'd sooner draw one of my own.",
    "May I keep the door?",
  ],
});

// `field` is the copy (ownField), with all of it down. `onHouse` goes back to it, and
// `onAgain` begins with a new copy.
export function papersScreen(field, root, { get, set, onBack, onHouse, onAgain }) {
  const { content, sheet, b } = field;
  const papers = papersOf(content, sheet);
  const run = standing(field, b.full);
  const plan = look(content, run);
  const bare = { ...content, wishes: null, carries: [] };
  const roomOf = ({ mask }) => plan.rooms.find((r) => bitsOf(content, r) === mask);
  const traces = marksOf(content, sheet).map((m) => ({ plate: m.plate, cells: roomOf(m).cells, burnt: Boolean(content.plates[m.plate].emits) }));
  const outlined = traces.filter((t) => !t.burnt);
  let least = null; // the fewest that would do, once it's known
  let chosen = null; // the paper in hand, by its place
  let news = [];
  let trying = null; // { found, shown, timer }

  const mine = () => get().own;
  const keep = (fn) => { const all = get(); return set({ ...all, own: fn(all.own) }); };
  const most = () => least + 1;
  const on = (i) => mine().papers.includes(b.names[i]);
  const label = (i) => `${cap(the(content, papers[i].plate))}, ${where(plan.rooms[i + 1])}`;
  const enough = (test) => survey(content, sheet, papers.filter((_, i) => test(i))).done;

  const el = {
    title: html("h2", { class: "pal-top__title", tabindex: "-1", text: "The papers" }),
    count: html("p", { class: "pal-purse pal-purse--quiet pal-weather" }),
    stage: html("div", { class: "pal-stage pal-stage--pencil pal-stage--papers" }),
    say: html("div", { class: "pal-say pal-say--bare", "aria-live": "polite" }),
    row: html("div", { class: "pal-row" }),
  };
  root.replaceChildren(
    html("header", { class: "pal-top" }, [button("‹", onBack, { cls: "pal-button--icon", "aria-label": "Back" }), el.title, el.count, button("?", how, { cls: "pal-button--icon", "aria-label": "How it works" })]),
    el.stage, el.say, el.row,
    html("div", { class: "pal-tray" }, html("button", { type: "button", class: "pal-card", "data-papers": "", onclick: letters }, [envelope(), html("b", { text: "Letters" })])),
  );

  function idle() {
    const { papers: left, won } = mine();
    if (least === null) return ["Reading them all…"];
    if (!won && field.papers[left.length]) return [field.papers[left.length]];
    return [left.length < most() ? `There's room for ${SOME[most() - left.length]} more.` : "That's all there's room for."];
  }
  function render(focus = null) {
    const left = mine().papers;
    const drawn = trying
      ? drawPlan(bare, { ...plan, rooms: [plan.rooms[0], ...trying.found.placed.slice(0, trying.shown).map(roomOf)], doorways: [] }, { live: false, traces, label: `The field, with ${some(trying.shown, "room")} pegged out` })
      : drawPlan(bare, plan, { walls: [], ink: new Set(left.map((name) => b.names.indexOf(name) + 1)), traces, chosen: chosen === null ? null : plan.rooms[chosen + 1], label: "The papers, each where its room was", words: (k) => (k ? `${label(k - 1)}. ${on(k - 1) ? "Its paper is left." : "Its paper isn't left."}` : door()) });
    const old = [...el.stage.children];
    el.stage.append(drawn);
    if (focus) drawn.querySelector(focus)?.focus({ preventScroll: true });
    for (const o of old) o.remove();
    el.stage.classList.toggle("is-tried", Boolean(trying));
    el.say.classList.toggle("is-down", Boolean(trying?.found.done && trying.shown === trying.found.placed.length));
    el.count.replaceChildren(html("span", { "aria-hidden": "true", text: `${left.length} / ${least === null ? "…" : most()}` }), html("span", { class: "visually-hidden", text: `Papers left: ${left.length}${least === null ? "" : ` of ${most()}`}.` }));
    const running = trying && trying.shown < trying.found.placed.length;
    el.say.replaceChildren(...(chosen === null ? [...news.map((text) => html("p", { class: "pal-say__news", text })), ...paragraphs(trying || news.length ? [] : idle())]
      : [html("p", { class: "pal-say__news", text: paperWords(content, papers[chosen]) }), ...paragraphs([
        ...(outlined.some((t) => t.cells === plan.rooms[chosen + 1].cells) ? ["The grass shows its outline."] : []),
        ...(least !== null && !on(chosen) && left.length >= most() ? [`There's only room for ${SOME[most()]}.`] : []),
      ])]));
    el.say.scrollTop = 0;
    el.row.replaceChildren(...(chosen !== null ? [
      button("Cancel", () => { const was = chosen + 1; chosen = null; render(`[data-room="${was}"]`); }, { cls: "pal-button--quiet", "data-do": "cancel" }),
      button(on(chosen) ? "Take it back" : "Leave it", () => toggle(chosen), { cls: "pal-button--go", "data-do": "leave", disabled: !on(chosen) && (least === null || left.length >= most()) }),
    ] : running ? [button("Skip", () => peg(true), { "data-do": "skip" })]
      : trying ? [trying.found.done ? button("Start again", onAgain, { "data-do": "again" }) : null, button(trying.found.done ? "The papers" : "Back to the papers", () => { stop(); news = []; render('[data-do="try"]'); }, { cls: "pal-button--go", "data-do": "papers" })]
        : [button("The house", () => { keep((o) => ({ ...o, out: false })); onHouse(); }, { "data-do": "house", "aria-label": "Back to the house" }), button("Let them try ›", attempt, { cls: "pal-button--go", "data-do": "try", disabled: !left.length })]).filter(Boolean));
    if (focus && !el.stage.contains(document.activeElement)) (root.querySelector(`${focus}:not(:disabled)`) || el.title).focus({ preventScroll: true });
  }
  const door = () => `${cap(the(content, sheet[0].plate))} stays, with a name over each of its doors. ${paperWords(content, overDoors(content, sheet)).replace(/^.*?\. /, "")}`;

  function press(event) {
    const k = event.target.closest?.("[data-room]")?.dataset.room;
    if (trying || k === undefined) return;
    chosen = k === "0" || chosen === k - 1 ? null : k - 1;
    news = k === "0" ? [door()] : [];
    render(`[data-room="${k}"]`);
  }
  el.stage.addEventListener("click", press);
  el.stage.addEventListener("keydown", (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); press(event); } });

  function toggle(i) {
    const name = b.names[i];
    const kept = keep((o) => ({ ...o, papers: o.papers.includes(name) ? o.papers.filter((n) => n !== name) : [...o.papers, name] }));
    chosen = null;
    news = kept ? [] : [UNSAVED];
    render(`[data-room="${i + 1}"]`);
  }

  // Somebody comes. What they can be sure of goes down a room at a time.
  function attempt() {
    const left = papers.filter((_, i) => on(i));
    const found = survey(content, sheet, left);
    let kept = true;
    if (found.done) {
      const spare = b.names.findIndex((_, i) => on(i) && enough((k) => on(k) && k !== i));
      kept = keep((o) => ({ ...o, won: { papers: left.length, spare: spare < 0 ? null : papers[spare].plate, glad: gladOf(field, o.lifted).length } }));
    }
    trying = { found, shown: 0, kept };
    news = ["They read what you left, and walk about."];
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) peg(true);
    else { render('[data-do="skip"]'); trying.timer = setTimeout(peg, PACE); }
  }
  function stop() { clearTimeout(trying?.timer); trying = null; }
  function peg(all = false) {
    if (!trying || !el.stage.isConnected || root.hidden) { stop(); return; }
    clearTimeout(trying.timer);
    const { found, kept } = trying;
    trying.shown = all === true ? found.placed.length : Math.min(found.placed.length, trying.shown + 1);
    if (trying.shown < found.placed.length) { trying.timer = setTimeout(peg, PACE); render('[data-do="skip"]'); return; }
    news = [...(found.done ? [field.done, field.end] : [stuckWords(content, found.placed.length, found.stuck[0])]), ...(kept ? [] : [UNSAVED])];
    render('[data-do="papers"]');
    if (found.done) letter(answer(content, mine().won));
  }

  function letter({ title, lines }) {
    openDialog(root, title, () => [html("article", { class: "pal-doc" }, paragraphs(lines))]).classList.add("pal-dialog--doc");
  }
  function letters() {
    const { won } = mine();
    openDialog(root, "Letters", (close) => [html("div", { class: "pal-entries" }, [field.letter, ...(won ? [answer(content, won)] : [])].map((p) => html("button", { type: "button", class: "pal-entry", onclick: () => { close(); letter(p); } }, html("b", { text: p.title }))))]);
  }
  function how() {
    openDialog(root, "How it works", () => paragraphs([
      ...field.papers,
      ...(least === null ? [] : [`There's room for ${some(most(), "paper")}, which is one more than the fewest that would do. You can let them try as often as you like.`]),
      ...(outlined.length ? [`The grass also shows the outline of ${list(outlined.map((t) => the(content, t.plate)))}, because no papers would be enough without it.`] : []),
      ...(field.cut.length ? [field.cutting] : []),
    ]));
  }

  render();
  el.title.focus({ preventScroll: true });
  // It may take a slow phone a second, so it's worked out a little at a time.
  const steps = fewest(papers.length, (mask) => enough((i) => (mask >> i) & 1));
  (function count() {
    if (!el.stage.isConnected) return;
    const { done, value } = steps.next();
    if (!done) { setTimeout(count); return; }
    least = value.room;
    render(document.activeElement === el.title ? null : undefined);
  })();
}

// How it ended, for the game's page.
export const endWords = ({ lifted, won }, { b }) => (won ? `They found every room with ${some(won.papers, "paper")}${won.spare ? "" : ", and couldn't have with one fewer"}. ${leftWords(won.glad)}` : lifted.length ? `${cap(some(b.names.length - lifted.length, "room"))} still standing.` : "");
