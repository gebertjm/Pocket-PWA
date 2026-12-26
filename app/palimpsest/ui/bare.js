// Bare Ground: the plan of a building that stands, to be taken down a room at a
// time, and cards to leave for whoever comes next. Everything it says of a room is
// worked out from the rules (engine/bare.js).
import { cardOf, openHouses, otherwise, unwritten } from "../engine/bare.js";
import { endOpen, gladOf, papersOf } from "../engine/bare-end.js";
import { look, newExpedition } from "../engine/expedition.js";
import { beyond, stand } from "../engine/grid.js";
import { step } from "../engine/puzzles.js";
import { HIGH, WIDE } from "../scenes/sketch.js";
import { panel } from "./board.js";
import { UNSAVED, button, draw, html, openDialog, pin } from "./dom.js";
import { draughtMark, drawPlan, planPicture } from "./plan.js";
import { paint } from "./scene.js";
import { leftWords, list, needWord, paperWords, roomWords, the, where } from "./words.js";

export const paragraphs = (lines) => lines.map((text) => html("p", { text }));
const some = (n, one, many = `${one}s`) => `${["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"][n] || n} ${n === 1 ? one : many}`;
export const cap = (text) => text[0].toUpperCase() + text.slice(1);

// A run with these rooms standing and everything in them started, which is what the
// game's own drawings and words are made from.
const bases = new Map();
export function standing(field, mask) {
  const { content, start, rooms, b } = field;
  if (!bases.has(field.id)) {
    const base = newExpedition(content, { seed: "BARE", number: 1 });
    bases.set(field.id, { ...base, from: { ...base.from, solved: Object.keys(content.puzzles) } });
  }
  const base = bases.get(field.id);
  return { ...base, used: { ...base.used, cut: field.cut || [] }, sheets: { [content.sheet]: [start, ...b.names.filter((_, i) => (mask >> i) & 1).map((name) => rooms[name])] } };
}

// How a card's order looks: in a row, or round a table, or in which room.
function orderOf(field, card, order, title, on = false) {
  const { plates, puzzles } = field.content;
  const name = (id) => puzzles[card.id].names?.[id] || plates[id].short || plates[id].name;
  const place = (i) => (card.places ? html("small", { text: `${card.places[i] ? plates[card.places[i]].short || plates[card.places[i]].name : card.away}: ` }) : null);
  return html("figure", { class: `pal-order pal-order--${card.look}${on ? " is-on" : ""}` }, [html("figcaption", { text: title }), html("ol", {}, order.map((id, i) => html("li", {}, [place(i), name(id)])))]);
}
// The rooms that a card is about, as they are on the plan, and in words.
function placesOf({ content, start, rooms }, { places }) {
  const sheet = places.map((plate) => [start, ...Object.values(rooms)].find((r) => r.plate === plate));
  const words = places.map((plate) => { const { doors, windows } = content.plates[plate]; return `${cap(the(content, plate))}: ${doors.length === 1 ? "one door" : `${doors.length} doors`}, ${windows.length ? "and a window" : "and no window"}.`; });
  const east = [...sheet].sort((a, b) => a.at[0] - b.at[0]).map((r) => the(content, r.plate));
  return html("figure", { class: "pal-places" }, [planPicture(content, { sheet, cut: [], ink: sheet.map((_, i) => i) }, `${words.join(" ")} From west to east: ${list(east)}.`), html("figcaption", { text: "The rooms as they stood. West is on the left, a door is a gap, and a window is two thin lines." })]);
}

// The fire, by how it's burning. Its damper is the bar across the top.
const FLAMES = [[42, 1.5], [60, 2.3], [78, 1.6]];
const fire = (state) => draw("svg", { class: "pal-dial", viewBox: "-10 0 140 84", "aria-hidden": "true" }, [
  draw("path", { class: "pal-lever__plate", d: "M6 80V6H114V80H98V34q-38 -20 -76 0V80Z" }),
  draw("path", { class: "pal-fire__damper", d: state === "out" ? "M36 20H84" : "M76 20H124" }),
  ...(state === "lit" ? FLAMES.map(([x, k]) => draw("path", { class: "pal-fire__flame", d: "M0 -7C6 -1 5 6 0 6C-5 6 -6 0 -2 -3C-2 -1 0 -1 0 -7Z", transform: `translate(${x} ${74 - 6 * k}) scale(${k})` })) : []),
  ...(state === "raked" ? FLAMES.map(([x]) => draw("path", { class: "pal-fire__ember", d: `M${x - 7} 74q7 -10 14 0z` })) : []),
  ...(state === "banked" || state === "out" ? [draw("path", { class: "pal-fire__ash", d: "M30 74q12 -16 30 -14t30 14z" })] : []),
  draw("path", { class: "pal-dial__tick", d: "M24 74.5H96" }),
]);

// What a last job waits for, as the plan marks it: something that has to be so of
// the room, or another that has to be there still, or to have gone.
const markOf = (job) => job.needs?.[0] ?? (job.when.not ? "gone" : "stands");

// `bare` is what the whole of it has in common (content/bare.js), and `field` the
// building (fieldOf). `get` and `set` read and write the record of all of them; `set`
// gives whether it could be kept. `drawing` fetches a room's drawing, and `onNext`
// goes to another building. The player's own house (engine/bare-end.js) is taken down
// here too: it has no last jobs, weather or cards, but has people who see their rooms out.
export function bareScreen(content, field, root, { get, set, drawing, onBack, onNext }) {
  const { bare } = content;
  const { content: face, b } = field;
  const { own } = field;
  const mine = () => (own ? get().own : get().houses[field.id]);
  let chosen = null; // the room in hand, by its place in b.names
  let news = []; // what has just happened, until something else does
  let one, now, run, plan; // the record, and what follows from it

  const plateOf = (i) => field.rooms[b.names[i]].plate;
  const theRoom = (i) => `${the(face, plateOf(i))}${b.names.some((_, k) => k !== i && plateOf(k) === plateOf(i)) ? ` at ${where(stand(face, field.rooms[b.names[i]]))}` : ""}`;
  const placeOf = (i) => 1 + b.names.slice(0, i).filter((_, k) => (now.mask >> k) & 1).length;
  function read() {
    one = mine();
    now = b.after(one.lifted);
    run = standing(field, now.mask);
    plan = look(face, run);
  }
  const keep = (fn) => { const all = get(); const kept = set({ ...all, on: field.id, ...(own ? { own: fn(all.own) } : { houses: { ...all.houses, [field.id]: fn(all.houses[field.id]) } }) }); read(); return kept; };
  // What comes after this one, once it's open: the next building, or the end.
  const ending = () => endOpen(content, get());
  const next = () => (ending() ? { id: "own", ...bare.own } : openHouses(content, get())[bare.houses.findIndex((h) => h.id === field.id) + 1]);
  const named = ({ name }) => name.replace(/^(The|Your)/, (word) => word.toLowerCase());
  const glad = () => gladOf(field, now.lifted);
  read();

  const el = {
    title: html("h2", { class: "pal-top__title", tabindex: "-1", text: field.name }),
    weather: html("p", { class: "pal-purse pal-purse--quiet pal-weather" }),
    stage: html("div", { class: "pal-stage pal-stage--pencil" }),
    say: html("div", { class: "pal-say pal-say--bare", "aria-live": "polite" }),
    row: html("div", { class: "pal-row" }),
    tray: html("div", { class: "pal-tray", role: "group", "aria-label": "Cards and papers" }),
  };
  root.replaceChildren(
    html("header", { class: "pal-top" }, [button("‹", onBack, { cls: "pal-button--icon", "aria-label": "Back" }), el.title, el.weather, button("?", how, { cls: "pal-button--icon", "aria-label": "How it works" })]),
    el.stage, el.say, el.row, el.tray,
  );

  // ---------- Words ----------

  // What there is to say of a room, and why it can't go, or null.
  function about(i) {
    const room = plan.rooms[placeOf(i)];
    const job = b.jobs[b.names[i]];
    const why = b.why(now.mask, i);
    const lines = [job ? job.say : roomWords(face, run, room)];
    if (field.machine?.room === b.names[i]) lines.push(field.machine.say);
    if (job) lines.push(job.when ? waits(job.when) : job.needs.map((kind) => needWord(face, plan, plan.now, room, kind)).join(" "));
    if (why === "no way in") lines.unshift("There's no door to it. You could step over its wall from bare ground, once there's some beside it.");
    if (why === "cuts off") lines.unshift(`Without it there'd be no way to ${list(b.cutOff(now.mask, i).map(theRoom))}.`);
    if (!why && !own) { const n = b.price(now.mask, i); lines.push(n ? `${some(n, "doorway")} would stand open.` : "No doorway would stand open."); }
    return { title: `${face.plates[room.plate].name}, ${where(room)}`, lines: lines.filter(Boolean), why };
  }
  // The room that a last job waits for.
  function waits(when) {
    const plate = when.stands ?? when.not?.stands ?? when.beside[1];
    return `${cap(the(face, plate))} ${plan.rooms.some((r) => r.plate === plate) ? "still stands" : "has gone"}.`;
  }
  function idle() {
    if (own && !now.mask) return [leftWords(glad().length), field.down];
    if (!now.mask) return [field.down, now.cost > field.weather ? `The weather got in by ${now.cost} doorways. ${field.weather} would be a tidy job.` : `The weather got in by ${now.cost} doorways. That's a tidy job.`, ...word()];
    if (!b.lifts(now.mask).length) return ["Nothing else can go now. Something has to be put back."];
    // The first building says how it all works, and any other what is new there.
    const lessons = own ? field.how : field.id === bare.houses[0].id ? bare.how.slice(0, 4) : field.rules.slice(0, 1);
    if ((own ? !one.won : one.best === null) && lessons[now.lifted.length]) return [lessons[now.lifted.length]];
    return [`${some(b.names.length - now.lifted.length, "room")} still standing.`];
  }
  // Whether word has been left, here and anywhere else.
  function word() {
    const left = unwritten(content, get());
    const cards = Object.values(one.cards);
    const here = cards.every((c) => c.done) ? bare.end[cards.length - 1] : "There's still word to leave.";
    if (ending()) return [here, bare.last.open];
    if (field.id !== bare.houses.at(-1).id) return [here];
    const others = left.filter((h) => h.id !== field.id).map(named);
    return [here, `${others.length ? `There's a card to write for ${list(others)}. ` : ""}${bare.last.words}`];
  }

  // ---------- The screen ----------

  function render(focus = null) {
    const open = own ? [] : plan.rooms.flatMap((room) => room.doors.filter((d) => !plan.on(beyond(d.at, d.side))));
    const last = one.lifted.at(-1);
    const names = b.names.filter((_, i) => (now.mask >> i) & 1);
    const drawn = drawPlan(face, plan, {
      run, walls: [], ink: new Set(plan.rooms.keys()), draughts: open, chosen: chosen === null ? null : plan.rooms[placeOf(chosen)], label: `${field.name}, as it stands`,
      other: last ? { rooms: [stand(face, field.rooms[last])] } : null,
      tasks: names.filter((n) => b.jobs[n]).map((n) => ({ room: plan.rooms[placeOf(b.names.indexOf(n))], kind: markOf(b.jobs[n]), on: b.ready(now.mask, b.names.indexOf(n)) })),
      words: (k) => { if (!k) return `${face.plates[face.start.plate].name}, ${where(plan.rooms[0])}. It stays.`; const { title, lines, why } = about(b.names.indexOf(names[k - 1])); return `${title}. ${lines.join(" ")}${why ? "" : " It can go."}`; },
    });
    // The new plan has the focus before the old one goes, so a tap shows no ring.
    const old = [...el.stage.children];
    el.stage.append(drawn);
    if (focus) drawn.querySelector(focus)?.focus({ preventScroll: true });
    for (const o of old) o.remove();
    if (own) el.weather.replaceChildren(html("span", { "aria-hidden": "true", text: `${glad().length} glad` }), html("span", { class: "visually-hidden", text: `${leftWords(glad().length)}` }));
    else el.weather.replaceChildren(draw("svg", { viewBox: "-8 -8 16 16", "aria-hidden": "true" }, draughtMark()), html("span", { "aria-hidden": "true", text: `${now.cost} / ${field.weather}` }), html("span", { class: "visually-hidden", text: `Weather: ${some(now.cost, "doorway")} so far. ${field.weather} would be a tidy job.` }));
    const it = chosen === null ? null : about(chosen);
    el.say.replaceChildren(...(it ? [html("p", { class: "pal-say__news", text: `${it.title}.` }), ...paragraphs(it.lines)] : [...news.map((text) => html("p", { class: "pal-say__news", text })), ...paragraphs(idle())]));
    el.say.classList.toggle("is-down", !now.mask);
    el.say.scrollTop = 0;
    const machine = it && field.machine?.room === b.names[chosen];
    el.row.replaceChildren(...(it ? [
      button("Cancel", () => { const was = placeOf(chosen); chosen = null; render(`[data-room="${was}"]`); }, { cls: "pal-button--quiet", "data-do": "cancel" }),
      face.scenes[plateOf(chosen)] ? button("Look in", () => lookIn(chosen), { "data-do": "look", "aria-label": `Look into ${theRoom(chosen)}` }) : null,
      button(machine ? field.machine.does : "Lift it", () => (machine ? shutDown(chosen) : lift(chosen)), { cls: "pal-button--go", "data-do": "lift", disabled: Boolean(it.why), "aria-label": machine ? field.machine.does.replace(" it", ` ${named(field.machine)}`) : `Lift ${theRoom(chosen)}` }),
    ] : [
      button("Put back", putBack, { "data-do": "back", disabled: !last, "aria-label": last ? `Put back ${theRoom(b.names.indexOf(last))}` : "Put back" }),
      now.mask ? (own ? null : button("Can all still go?", ask, { "data-do": "ask", disabled: !last })) : button("Start again", own ? () => onNext("own", true) : again, { "data-do": "again" }),
      own && !now.mask ? button("The papers ›", () => { keep((h) => ({ ...h, out: true })); onNext("own"); }, { cls: "pal-button--go", "data-do": "next" }) : null,
      !own && !now.mask && next() ? button(`${next().short} ›`, () => onNext(next().id), { cls: "pal-button--go", "data-do": "next", "aria-label": `On to ${named(next())}` }) : null,
    ]).filter(Boolean));
    el.tray.replaceChildren(...Object.keys(field.cards).map((id) => {
      const card = one.cards[id];
      const { name, room } = field.cards[id];
      return html("button", { type: "button", class: "pal-card", "data-card": id, "aria-label": `A card: ${name}. ${card.done ? "Written" : `${card.on.length} of ${room} lines`}`, onclick: () => write(id) }, [picture(card.on.length, room, card.done), html("b", { text: name }), html("small", { text: card.done ? "written" : `${card.on.length} of ${room}` })]);
    }), html("button", { type: "button", class: "pal-card", "data-papers": "", onclick: papers }, [envelope(), html("b", { text: "Papers" }), html("small", { text: String(found().length) })]));
    if (focus && !el.stage.contains(document.activeElement)) (root.querySelector(`${focus}:not(:disabled)`) || el.title).focus({ preventScroll: true });
  }

  function press(event) {
    const k = event.target.closest?.("[data-room]")?.dataset.room;
    if (k === undefined) return;
    news = [];
    if (k === "0") { chosen = null; news = [`${cap(the(face, face.start.plate))} stays. It's how you came in, and how they will.`]; render('[data-room="0"]'); return; }
    const i = b.names.indexOf(b.names.filter((_, n) => (now.mask >> n) & 1)[k - 1]);
    chosen = chosen === i ? null : i;
    render(`[data-room="${k}"]`);
  }
  el.stage.addEventListener("click", press);
  el.stage.addEventListener("keydown", (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); press(event); } });

  // ---------- What can be done ----------

  function lift(i) {
    const name = b.names[i];
    chosen = null;
    let kept = keep((h) => ({ ...h, lifted: [...h.lifted, name] }));
    if (!own && !now.mask && (one.best === null || now.cost < one.best)) kept = keep((h) => ({ ...h, best: now.cost }));
    news = [own ? goodbye(i) : field.found[name], ...(kept ? [] : [UNSAVED])];
    render('[data-do="back"]');
    if (name === field.hidden?.room) paper(field.hidden);
  }
  // Whose room it was, as they leave it; or what nobody's room has left.
  function goodbye(i) {
    const who = face.wishes.find((w) => w.plate === plateOf(i));
    if (who) return bare.own.leave[who.id][glad().includes(who.id) ? "glad" : "else"];
    return `It has left a paper. ${paperWords(face, papersOf(face, field.sheet)[i])}`;
  }
  function putBack() {
    const name = one.lifted.at(-1);
    const kept = keep((h) => ({ ...h, lifted: h.lifted.slice(0, -1) }));
    news = [`${cap(theRoom(b.names.indexOf(name)))} is back where it was.`, ...(kept ? [] : [UNSAVED])];
    render('[data-do="back"]');
  }
  function again() {
    const kept = keep((h) => ({ ...h, lifted: [] }));
    news = kept ? [] : [UNSAVED];
    render('[data-room="0"]');
  }
  // It says which rooms can't go any more, and not which lift did it.
  function ask() {
    const lost = b.hopeless(now.mask).map(theRoom);
    news = [lost.length ? `${cap(list(lost))} can't go any more, whatever you lift next. Something has to be put back.` : "Every room could still go, one day."];
    render('[data-do="ask"]');
  }

  // A room as it is now, once more.
  async function lookIn(i) {
    const room = plan.rooms[placeOf(i)];
    const plate = face.plates[room.plate];
    const then = run;
    let made;
    try {
      made = await drawing(room.plate, plate.drawn);
    } catch {
      news = ["Couldn't open the door. Try again when you're online."];
      chosen = null;
      render('[data-do="ask"]');
      return;
    }
    if (chosen !== i || run !== then || !el.stage.isConnected || root.querySelector("dialog[open]")) return;
    const { art } = paint(face, run, room, made, {});
    const job = b.jobs[b.names[i]];
    const dialog = openDialog(root, plate.name, () => [
      draw("svg", { class: "pal-scene is-ink", viewBox: `0 0 ${WIDE} ${HIGH}`, role: "img", "aria-label": `Inside ${theRoom(i)}` }, art),
      html("p", { text: roomWords(face, run, room) }), ...paragraphs(job ? [job.say] : []),
    ]);
    dialog.classList.add("pal-dialog--look");
  }

  // The machine, close up. Left before it's shut, it goes back to how it was.
  function shutDown(i) {
    const { machine } = field;
    let state = machine.start;
    const say = html("p", { class: "pal-board__say", "aria-live": "polite" });
    const box = html("div");
    const fill = (on) => {
      const done = state === machine.end;
      box.replaceChildren(...(machine.choices
        ? [fire(state), html("div", { class: "pal-choices" }, machine.choices.map(([key, text]) => button(text, () => act(key), { "data-on": key })))]
        : [panel({ puzzles: { [machine.id]: machine } }, { machines: { [machine.id]: state }, from: { solved: [] } }, machine.id, act)]));
      for (const key of box.querySelectorAll("button")) key.disabled = done;
      out.textContent = done ? "Let it go" : machine.leave;
      if (on) (done ? out : box.querySelector(`[data-on="${on}"]`)).focus({ preventScroll: true });
      // Its switches and what they did, on a screen too short for the card as well.
      if (on) dialog.scrollTop = dialog.scrollHeight;
    };
    const act = (on) => { const done = step(machine, state, on, () => true); state = done.to; say.textContent = done.say; fill(on); };
    const out = button("", () => dialog.close(), { cls: "pal-button--go", "data-do": "out" });
    const dialog = openDialog(root, machine.name, () => [html("article", { class: "pal-doc" }, paragraphs(machine.card)), box, html("div", { class: "pal-lines__foot" }, [say, html("div", {}, out)])]);
    dialog.classList.add("pal-dialog--board");
    dialog.addEventListener("close", () => {
      if (!el.stage.isConnected || root.hidden) return;
      if (state === machine.end) { lift(i); return; }
      if (state !== machine.start) { chosen = null; news = [machine.left]; }
      render(state === machine.start ? '[data-do="lift"]' : '[data-do="ask"]');
    });
    fill();
  }

  // ---------- Cards ----------

  function write(id) {
    const card = cardOf(field, id);
    const strip = html("div", { class: "pal-orders", tabindex: "0", role: "group", "aria-label": "The order, and how others have taken it" });
    const lines = html("div", { class: "pal-lines", role: "group", "aria-label": "Lines that are all true" });
    const say = html("p", { class: "pal-board__say", "aria-live": "polite" });
    const leave = button("Leave the card", () => {
      const { on, shown } = mine().cards[id];
      const other = otherwise(card, on, shown);
      const kept = keep((h) => ({ ...h, cards: { ...h.cards, [id]: { on, shown: other && !other.again ? [...shown, other.order] : shown, done: !other } } }));
      say.textContent = `${bare.card[other ? (other.again ? "again" : "wrong") : "right"]}${kept ? "" : ` ${UNSAVED}`}`;
      fill(other?.order);
      if (!other) dialog.querySelector(".pal-dialog__head button").focus({ preventScroll: true });
    }, { cls: "pal-button--go", "data-do": "leave" });
    function toggle(line) {
      const { on } = mine().cards[id];
      const is = on.includes(line);
      if (!is && on.length >= card.room) { say.textContent = bare.card.full; return; }
      const kept = keep((h) => ({ ...h, cards: { ...h.cards, [id]: { ...h.cards[id], on: is ? on.filter((x) => x !== line) : [...on, line] } } }));
      say.textContent = kept ? "" : UNSAVED;
      fill();
      lines.querySelector(`[data-line="${line}"]`).focus({ preventScroll: true });
    }
    function fill(newest = null) {
      const { on, shown, done } = mine().cards[id];
      strip.replaceChildren(orderOf(field, card, card.answer, card.as || "As it goes"), ...[...shown].reverse().map((o, k) => orderOf(field, card, o, `Another way, ${shown.length - k}`, String(o) === String(newest))));
      if (newest) { strip.scrollLeft = strip.querySelector(".is-on").offsetLeft - strip.firstElementChild.offsetWidth - 24; }
      lines.replaceChildren(...card.lines.filter((l) => !done || on.includes(l.id)).map((l) => pin(on.includes(l.id), { "data-line": l.id, disabled: done, onclick: () => toggle(l.id) }, html("span", { text: l.text }))));
      count.textContent = done ? "This is the card you left." : `${on.length} of ${card.room} lines`;
      leave.hidden = done;
      leave.disabled = !on.length;
    }
    const count = html("p", { class: "pal-lines__count" });
    const dialog = openDialog(root, `A card: ${card.name}`, () => [html("article", { class: "pal-doc" }, paragraphs([card.note])), card.places ? placesOf(field, card) : null, strip, lines, html("div", { class: "pal-lines__foot" }, [say, html("div", {}, [count, leave])])]);
    dialog.classList.add("pal-dialog--card");
    dialog.addEventListener("close", () => { if (el.stage.isConnected && !root.hidden) { news = []; render(`[data-card="${id}"]`); } });
    fill();
  }

  // ---------- Papers ----------

  const found = () => [field.letter, ...(field.hidden && (one.lifted.includes(field.hidden.room) || one.best !== null) ? [field.hidden] : [])];
  function paper({ title, name, lines }) {
    openDialog(root, title || name, () => [html("article", { class: "pal-doc" }, paragraphs(lines))]).classList.add("pal-dialog--doc");
  }
  function papers() {
    openDialog(root, "Papers", (close) => [html("div", { class: "pal-entries" }, found().map((p) => html("button", { type: "button", class: "pal-entry", onclick: () => { close(); paper(p); } }, html("b", { text: p.title || p.name }))))]);
  }
  function how() {
    if (own) openDialog(root, "How it works", () => paragraphs([...field.how, bare.how[2], ...(field.cut.length ? [field.cutting] : [])]));
    else openDialog(root, "How it works", () => [...paragraphs(bare.how), html("h3", { text: "As before" }), ...paragraphs([...(field.alone ? [] : face.how), ...field.rules])]);
  }

  render();
  el.title.focus({ preventScroll: true });
  if (!one.read) { keep((h) => ({ ...h, read: true })); paper(field.letter); }
}

// A card with this many of its lines written.
function picture(n, of, done) {
  const lines = Array.from({ length: of }, (_, i) => draw("path", { class: i < n ? "is-written" : null, d: `M11 ${13 + i * 5}H${i < n ? 33 : 16}` }));
  return draw("svg", { class: `pal-plate pal-leaf${done ? " is-left" : ""}`, viewBox: "0 0 44 44", "aria-hidden": "true" }, [draw("rect", { x: 6, y: 6, width: 32, height: 33, rx: 2 }), ...lines]);
}
export const envelope = () => draw("svg", { class: "pal-plate pal-leaf", viewBox: "0 0 44 44", "aria-hidden": "true" }, [draw("rect", { x: 5, y: 11, width: 34, height: 23, rx: 2 }), draw("path", { class: "is-written", d: "M5 12l17 13l17 -13" })]);
