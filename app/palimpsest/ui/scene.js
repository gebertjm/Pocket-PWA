// Inside a room: its drawing, things to touch, and the ways out. What shows
// comes from the plan, so a door opens on whatever stands behind it.
import { can, hollowOf, look, sheetOf, so } from "../engine/expedition.js";
import { behind, beyond, opposite, through } from "../engine/grid.js";
import { trueRooms } from "../engine/ink.js";
import { stateOf } from "../engine/puzzles.js";
import { HIGH, WIDE } from "../scenes/sketch.js";
import { openBoard } from "./board.js";
import { documentBody } from "./document.js";
import { UNSAVED, button, draw, html, openDialog } from "./dom.js";
import { journalButton } from "./journal.js";
import { KEEP } from "./keep.js";
import { wishList } from "./wishes.js";
import { roomWords, sideName, the, where } from "./words.js";

const TAP = 56; // the least a thing's target may be, in the drawing's units

const lightOf = (content, plan, room) => (content.plates[room.plate].emits === "warm" ? "warm" : plan.now.lit.has(room) ? "lit" : plan.now.powered.has(room) ? "powered" : "dark");

// What a room's drawing needs to know. `doors` and `windows` go by the
// plate's own order, so a drawing is right whichever way the plate was turned.
export function sceneState(content, run, room) {
  const plan = look(content, run);
  const doors = {};
  let spill = null;
  room.doors.forEach((door, i) => {
    const b = behind(content, plan, door);
    doors[`door-${i}`] = b.kind === "room" ? { kind: "room", light: lightOf(content, plan, b.room) } : { kind: b.kind === "wall" ? "wall" : "shut" };
    if (b.kind === "room") doors[`door-${i}`].number = content.plates[b.room.plate].number;
    if (b.kind === "room" && plan.now.lit.get(room) === b.room) spill ||= `door-${i}`;
  });
  const windows = Object.fromEntries(room.windows.map((w, i) => [`window-${i}`, plan.on(beyond(w.at, w.side)) ? "wall" : "day"]));
  const puzzles = Object.fromEntries(Object.keys(content.puzzles).map((id) => [id, stateOf(content, run, id)]));
  return { doors, windows, spill, puzzles, pockets: [...run.pockets, ...run.tools], warm: plan.now.warm.has(room), powered: plan.now.powered.has(room), lit: plan.now.lit.has(room), wet: plan.now.wet.has(room), aired: plan.now.aired.has(room), hollow: hollowOf(content, run, room).length > 0 };
}

export function doorWords(content, plan, door) {
  const b = behind(content, plan, door);
  const side = sideName(door.side);
  if (b.kind === "room") return `The ${side} door, open on ${the(content, b.room.plate)}.`;
  if (b.kind === "wall") return `The ${side} door opens on bricks: a wall of ${the(content, b.room.plate)}.`;
  if (b.kind === "edge") return `The ${side} door won't open. That way is the edge of the ground.`;
  // The one door here that was never gone (see content.survivals).
  const stood = content.survivals.some((s) => s.side && ((s.side === door.side && String(s.at) === String(door.at)) || (s.side === opposite(door.side) && String(s.at) === String(beyond(door.at, door.side)))));
  if (stood) return `The ${side} door is the one that stood in the grass. It's locked, and nothing stands behind it yet.`;
  return `The ${side} door is shut. Nothing stands behind it yet.`;
}

function showDocument(content, host, id, onNote, take = null) {
  const dialog = openDialog(host, content.documents[id].title, () => [
    documentBody(content, id),
    html("div", { class: "pal-row pal-row--plain" }, [button("Write a note", onNote), take ? button("Take it with you", () => { dialog.close(); take(); }) : null]),
  ]);
  dialog.classList.add("pal-dialog--doc");
}

// Words that depend on how the room is: { warm, cold }, { powered, dead },
// { wet, dry } or { aired, still }.
const OTHER = { warm: "cold", powered: "dead", wet: "dry", aired: "still" };
const ofRoom = (say, state) => { const kind = Object.keys(OTHER).find((k) => k in say); return say[state[kind] ? kind : OTHER[kind]]; };

// A part as it is now: the first of its cases that holds, laid over it.
export const partOf = (content, run, part, lasting) => ({ ...part, ...part.cases?.find((c) => so(content, run, c.when, lasting)) });

// What is added to a thing after the end of the game (content/epilogue.js), as
// { say, reads, take, turn }, or null.
export const alsoOf = (content, run, plate, key, lasting) => { const also = lasting.after && content.also?.[plate]?.[key]; return also && so(content, run, also.when, lasting) ? also : null; };

// A room as it is now: what its drawing needs to know, with the parts that are
// `there`, and the drawing itself. `drawing` is its function from scenes/.
export function paint(content, run, room, drawing, lasting) {
  const scene = content.scenes[room.plate];
  const state = { ...sceneState(content, run, room), there: new Set(Object.keys(scene.parts).filter((key) => !partOf(content, run, scene.parts[key], lasting).gone)) };
  const gloom = !state.lit && !state.powered && !scene.glows;
  return { state, art: [...drawing(state), ...(gloom ? [draw("rect", { class: "pal-s-gloom", x: -WIDE, y: -HIGH, width: WIDE * 3, height: HIGH * 3 })] : [])] };
}

// `lasting()` gives what the player has learned for good (see main.js). `onAct`
// does something and gives { run, say, kept }. `onKeep` lets the player choose
// something to keep, and gives back what came of it in words. Walking somewhere
// builds a new screen; doing something draws this one again.
export function sceneScreen(content, root, { run, index, drawing, lasting, onWalk, onPlan, onRead, onJournal, onAct, onKeep }) {
  let plan = look(content, run);
  let room = plan.rooms[index];
  const plate = content.plates[room.plate];
  const scene = content.scenes[room.plate];
  let state;
  const { known } = lasting();
  // Any room of the newer of two sheets may have a hollow in its wall. Where the
  // drawing doesn't show it, it has a button among the ways out.
  const parts = content.hollow ? { ...scene.parts, hollow: content.hollow } : scene.parts;
  const now = (key) => partOf(content, run, parts[key], lasting());
  const looked = new Set(Object.keys(scene.parts).filter((k) => known.has(now(k).document)));

  const title = html("h2", { class: "pal-top__title", tabindex: "-1", text: plate.name });
  const say = html("div", { class: "pal-say pal-say--scene", "aria-live": "polite" });
  const svg = draw("svg", { class: `pal-scene${index === 0 || trueRooms(content, sheetOf(content, run)).has(index) ? " is-ink" : ""}`, viewBox: `0 0 ${WIDE} ${HIGH}`, role: "group", "aria-label": `Inside ${the(content, room.plate)}` });
  const art = draw("g", { "aria-hidden": "true" });
  const hits = draw("g");
  svg.append(art, hits);

  const [side] = content.hollow && !(scene.parts.cupboard && !now("cupboard").gone) ? hollowOf(content, run, room) : [];
  const hollow = side ? html("button", { type: "button", class: "pal-button pal-button--hollow", "data-hollow": side, "aria-label": `A hollow in the ${sideName(side)} wall`, onclick: () => touch("hollow") }, [html("small", { text: `${sideName(side)} wall` }), html("span", { text: "a hollow" })]) : null;

  // The ways out, or what can be done with the thing just touched.
  const exits = html("div", { class: "pal-row pal-exits" }, [
    ...room.doors.map((door, i) => ({ door, i })).sort((a, b) => "WNES".indexOf(a.door.side) - "WNES".indexOf(b.door.side)).map(({ door, i }) => {
      const to = through(plan, door);
      const p = to && content.plates[to.plate];
      return html("button", { type: "button", class: `pal-button${to ? "" : " is-shut"}`, "data-door": i, onclick: () => walk(door), "aria-label": doorWords(content, plan, door) }, [html("small", { text: sideName(door.side) }), html("span", { text: p ? p.short || p.name : behind(content, plan, door).kind === "wall" ? "bricks" : "shut" })]);
    }),
    hollow,
    html("button", { type: "button", class: "pal-button pal-button--go", onclick: onPlan }, [html("small", { text: "back to" }), html("span", { text: "The plan" })]),
  ]);
  const choices = html("div", { class: "pal-row pal-offer", hidden: true });

  root.replaceChildren(
    html("header", { class: "pal-top" }, [
      button("‹", onPlan, { cls: "pal-button--icon", "aria-label": "Back to the plan" }),
      title,
      html("p", { class: "pal-purse pal-purse--quiet", text: run.on ? `${run.on}, ${where(room)}` : where(room) }),
      journalButton(() => onJournal()),
    ]),
    html("div", { class: "pal-stage" }, svg),
    say, exits, choices,
  );

  function tell(text) {
    say.replaceChildren(html("p", { text }));
  }
  tell(`${scene.about} ${roomWords(content, run, room)}`.trim());

  function walk(door) {
    const to = through(plan, door);
    if (to && content.scenes[to.plate]) return onWalk(plan.rooms.indexOf(to));
    return tell(`${doorWords(content, plan, door)}${to ? " The room beyond hasn't been drawn yet." : ""}`);
  }

  function follow(done) {
    run = done.run;
    fill();
  }

  const focusOn = (key) => (hits.querySelector(`[data-touch="${key}"]`) || (key === "hollow" && hollow) || title).focus({ preventScroll: true });
  // `list` is [words, what it does]; leaving is always one of them.
  function offer(key, list) {
    exits.hidden = list.length > 0;
    choices.hidden = !list.length;
    choices.replaceChildren(...(list.length ? [button("Leave it", () => { offer(key, []); focusOn(key); }), ...list.map(([text, act]) => button(text, () => { offer(key, []); act(); if (!root.querySelector("dialog[open]")) focusOn(key); }, { cls: "pal-button--go" }))] : []));
  }
  // Does something here and says what came of it. What was found is shown.
  function act(action) {
    const no = can(content, run, action);
    if (no) return tell(no);
    const done = onAct(action);
    follow(done);
    tell(`${done.say}${unkept(done)}`);
    const found = done.grants.find((g) => g.type === "evidence");
    if (found) read(found.id);
  }
  const unkept = (done) => (done.kept ? "" : ` ${UNSAVED}`);
  const read = (id, take = null) => { onRead(id); showDocument(content, root, id, () => onJournal(`doc:${id}`, true), take); };

  function touch(key) {
    const part = now(key);
    looked.add(key);
    marks();
    offer(key, []);
    if (part.board) {
      tell(`${part.name}.`);
      let found = null;
      openBoard(content, root, {
        id: part.board, title: part.name, intro: part.intro, known: lasting().known, get: () => run, onAct,
        onDone: (done) => { follow(done); tell(done.say || `${part.name}.`); found = done.grants.find((g) => g.type === "evidence") || found; },
        // Told a moment late: by now they may have gone on to something else.
        onClose: () => { if (!hits.contains(document.activeElement)) focusOn(key); if (found) read(found.id); },
      });
      return;
    }
    if (part.wishes && part.choose) {
      tell(`${part.name}.`);
      const dialog = openDialog(root, part.name, (close) => [
        html("p", { text: part.say }), wishList(content, run),
        html("div", { class: "pal-row pal-row--plain" }, content.puzzles[part.choose].choices.map(([on, text]) => button(text, () => { close(); act({ type: "use", puzzle: part.choose, on }); }, { cls: "pal-button--go" }))),
      ]);
      dialog.addEventListener("close", () => { if (!root.querySelector("dialog[open]")) focusOn(key); });
      return;
    }
    const also = alsoOf(content, run, room.plate, key, lasting());
    if (part.document && also?.reads) {
      tell(`${part.name}. ${also.say}`);
      offer(key, [[content.documents[part.document].title, () => read(part.document)], [also.turn, () => read(also.reads)]]);
      return;
    }
    if (part.document) {
      tell(`${part.name}.`);
      read(part.document, part.take ? () => { act({ type: "take", item: part.take }); focusOn(key); } : null);
      return;
    }
    const words = typeof part.say === "string" ? part.say : ofRoom(part.say, state);
    tell(also ? `${words} ${also.say}` : words);
    const choices = part.choose ? content.puzzles[part.choose].choices : [];
    offer(key, [
      ...[part.reads, also?.reads].filter(Boolean).map((id) => ["Read it", () => read(id)]),
      ...choices.map(([on, text]) => [text, () => act({ type: "use", puzzle: part.choose, on })]),
      ...[part.take, also?.take].filter(Boolean).map((item) => ["Take it", () => act({ type: "take", item })]),
      ...(part.keeps ? [[KEEP[part.keeps], () => onKeep(part.keeps, (said) => { fill(); if (said) tell(said); focusOn(key); })]] : []),
      ...(part.accepts ? run.pockets.map((item) => [`Use ${content.items[item].name}`, () => act({ type: "use", puzzle: part.accepts, on: `with ${item}` })]) : []),
    ]);
  }

  // Targets over the drawing, sized from what was drawn but never too small.
  function target(key, label, act) {
    const node = art.querySelector(`[data-part="${key}"]`);
    if (!node) return null; // a door behind you
    const box = (node.querySelector(".pal-s-hit") || node).getBBox();
    const w = Math.max(TAP, box.width);
    const h = Math.max(TAP, box.height);
    const g = draw("g", { class: "pal-touch", role: "button", tabindex: 0, "aria-label": label, "data-touch": key }, [
      draw("rect", { class: "pal-touch__hit", x: box.x + (box.width - w) / 2, y: box.y + (box.height - h) / 2, width: w, height: h, rx: 6 }),
    ]);
    g.addEventListener("click", act);
    g.addEventListener("keydown", (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); act(); } });
    hits.append(g);
    return { g, box };
  }
  let rings = {};
  function marks() {
    for (const [key, ring] of Object.entries(rings)) ring.classList.toggle("is-seen", looked.has(key));
  }

  // The drawing and its targets, for the run as it is.
  function fill() {
    plan = look(content, run);
    room = plan.rooms[index];
    const painted = paint(content, run, room, drawing, lasting());
    state = painted.state;
    const focused = hits.contains(document.activeElement) ? document.activeElement.dataset.touch : null;
    art.replaceChildren(...painted.art);
    hits.replaceChildren();
    room.doors.forEach((door, i) => { if (!door.cut) target(`door-${i}`, doorWords(content, plan, door), () => walk(door)); });
    rings = {};
    for (const key of Object.keys(scene.parts)) {
      const part = now(key);
      if (part.gone) continue;
      const made = target(key, part.name, () => touch(key));
      if (!made) continue;
      const { g, box } = made;
      const [dx, dy] = part.mark || [1, 0];
      rings[key] = draw("g", { class: "pal-touch__mark", transform: `translate(${box.x + box.width * dx} ${box.y + box.height * dy})` }, [draw("circle", { r: 5 }), draw("circle", { class: "pal-touch__dot", r: 2 })]);
      g.append(rings[key]);
    }
    marks();
    if (focused) hits.querySelector(`[data-touch="${focused}"]`)?.focus({ preventScroll: true });
  }
  fill();
  title.focus({ preventScroll: true });
}
