// Close up on a puzzle: its board in a dialog. Everything on it comes from the
// puzzle's data, and what happens from the engine.
import { can, look, so } from "../engine/expedition.js";
import { SIDES, cellName, parseCell, stand } from "../engine/grid.js";
import { isSolved, spotOf, stateOf, writable } from "../engine/puzzles.js";
import { handle, handleSize, handleWords } from "../scenes/key.js";
import * as T from "../trestle.js";
import { UNSAVED, button, draw, html, openDialog } from "./dom.js";
import { drawOlder } from "./plan.js";
import { doorsOf, sideName, where } from "./words.js";

// A knife switch: a lever that stands up when open.
function lever(down) {
  return draw("svg", { class: "pal-lever", viewBox: "0 0 60 84", "aria-hidden": "true" }, [
    draw("rect", { class: "pal-lever__plate", x: 8, y: 4, width: 44, height: 76, rx: 4 }),
    draw("path", { class: "pal-lever__brass", d: "M22 14h16v10h-16zM22 60h16v10h-16z" }),
    draw("path", { class: "pal-lever__arm", d: down ? "M30 65V19" : "M30 65L50 26" }),
    draw("circle", { class: "pal-lever__knob", cx: down ? 30 : 51, cy: down ? 17 : 24, r: 7 }),
    draw("circle", { class: "pal-lever__pin", cx: 30, cy: 65, r: 4 }),
  ]);
}

// An iron wheel: its handle is at the top when it's open.
function wheel(open) {
  const spokes = [0, 60, 120].map((a) => { const [x, y] = [Math.cos((a * Math.PI) / 180) * 24, Math.sin((a * Math.PI) / 180) * 24]; return `M${30 - x} ${42 - y}L${30 + x} ${42 + y}`; }).join("");
  return draw("svg", { class: "pal-lever", viewBox: "0 0 60 84", "aria-hidden": "true" }, [
    draw("path", { class: "pal-wheel__chain", d: "M-10 34H70M-10 50H70" }),
    draw("circle", { class: "pal-wheel__rim", cx: 30, cy: 42, r: 24 }), draw("path", { class: "pal-wheel__spoke", d: spokes }),
    draw("circle", { class: "pal-lever__brass", cx: 30, cy: 42, r: 6 }), draw("circle", { class: "pal-lever__knob", cx: 30, cy: open ? 18 : 66, r: 7 }),
  ]);
}

function dial({ name, red }, at) {
  const a = (-60 + 120 * at) * (Math.PI / 180);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((k) => { const b = (-60 + 120 * k) * (Math.PI / 180); return `M${60 + Math.sin(b) * 44} ${62 - Math.cos(b) * 44}L${60 + Math.sin(b) * 50} ${62 - Math.cos(b) * 50}`; }).join("");
  // From there to the end of the scale, as the needle goes.
  const arc = (from) => { const [p, q] = [from, 1].map((k) => { const b = (-60 + 120 * k) * (Math.PI / 180); return `${60 + Math.sin(b) * 49} ${66 - Math.cos(b) * 49}`; }); return `M${p}A49 49 0 0 1 ${q}`; };
  const label = draw("text", { class: "pal-dial__name", x: 60, y: 54 });
  label.textContent = name.toUpperCase();
  return draw("svg", { class: "pal-dial", viewBox: "0 0 120 74", role: "img", "aria-label": `${name}: ${at === 0 ? "nothing" : at < 0.5 ? "under half" : at < 0.75 ? "over half" : at > red ? "in the red" : "steady, and high"}` }, [
    draw("path", { class: "pal-dial__face", d: "M10 70V62A50 50 0 0 1 110 62V70Z" }), red ? draw("path", { class: "pal-dial__red", d: arc(red) }) : null, draw("path", { class: "pal-dial__tick", d: ticks }), label,
    draw("path", { class: "pal-dial__needle", d: `M60 66L${60 + Math.sin(a) * 42} ${66 - Math.cos(a) * 42}` }), draw("circle", { class: "pal-lever__pin", cx: 60, cy: 66, r: 4 }),
  ]);
}

export function panel(content, run, id, act) {
  const puzzle = content.puzzles[id];
  const state = stateOf(content, run, id);
  const { dial: d } = puzzle;
  const turns = puzzle.look === "wheels";
  return html("div", { class: "pal-panel" }, [
    d ? dial(d, !d.when || so(content, run, d.when) ? d.at[state] : 0) : null,
    html("div", { class: "pal-panel__row" }, puzzle.panel.map(({ on, name, down }) => {
      const is = down.includes(state);
      return html("button", { type: "button", class: "pal-switch", "data-on": on, "aria-pressed": String(is), "aria-label": `${name}, ${is === turns ? "open" : "closed"}`, onclick: () => act(on) }, [(turns ? wheel : lever)(is), html("b", { text: name })]);
    })),
  ]);
}

// Puzzles about order: tap one thing and then another, and they change places.
// Each look says how a thing is drawn, what it and its place are called, and
// what else is on the board.
const LOOKS = {
  keys: {
    place: (i) => `Hook ${i + 1}`,
    words: (puzzle, id) => `key with a ${handleWords(id)}`,
    draw(puzzle, id, i) {
      const [w, h] = handleSize(id);
      const u = 17;
      return [draw("svg", { class: "pal-hook", viewBox: "0 0 64 86", "aria-hidden": "true" }, [
        draw("path", { class: "pal-hook__stem", d: `M32 ${10 + h * u}V80M32 66h9M32 75h9` }),
        draw("path", { class: "pal-hook__key", d: handle(id, u), transform: `translate(${32 - (w * u) / 2} 10)` }),
        draw("circle", { class: "pal-hook__peg", cx: 32, cy: 7, r: 3.4 }),
      ]), html("small", { text: String(i + 1) })];
    },
    // The seventh hook.
    extra: () => [html("div", { class: "pal-swap is-empty", role: "img", "aria-label": "Hook 7: empty, and worn bright" }, [draw("svg", { class: "pal-hook", viewBox: "0 0 64 86" }, draw("circle", { class: "pal-hook__peg is-worn", cx: 32, cy: 7, r: 4 })), html("small", { text: "7" })])],
  },
  seats: {
    place: (i) => ["The head of the table", "Far side, left", "Far side, right", "Near side, left", "Near side, right"][i],
    words: (puzzle, id, i) => `${puzzle.names[id]}${i === 2 ? ". The napkin here has never been unfolded" : ""}`,
    draw: (puzzle, id, i) => [
      draw("svg", { class: "pal-place", viewBox: "0 0 64 40", "aria-hidden": "true" }, [
        draw("circle", { class: "pal-place__dish", cx: 32, cy: 20, r: 17 }), draw("circle", { class: "pal-place__dish", cx: 32, cy: 20, r: 11 }),
        i === 2 ? draw("path", { class: "pal-place__napkin", d: "M23 29L32 8L41 29ZM32 8V29" }) : draw("path", { class: "pal-place__napkin", d: "M20 22q5 -10 11 -5t12 -4q3 8 -5 12t-10 1t-8 -4z" }),
      ]),
      html("b", { text: puzzle.names[id] }),
    ],
    extra: () => [html("div", { class: "pal-table", "aria-hidden": "true" })],
  },
  jars: {
    place: (i) => `Jar ${i + 1}`,
    words: (puzzle, id) => puzzle.names[id],
    draw: (puzzle, id, i) => [
      draw("svg", { class: "pal-jar", viewBox: "0 0 44 60", "aria-hidden": "true" }, [draw("path", { class: "pal-jar__glass", d: "M6 58V22q0 -7 7 -9h18q7 2 7 9V58z" }), draw("path", { class: `pal-jar__fill is-${id}`, d: "M8 56V30h28v26z" }), draw("path", { class: "pal-jar__cork", d: "M13 13V4h18v9z" })]),
      html("small", { class: "pal-swap__name", text: puzzle.names[id] }),
    ],
    extra: () => [],
  },
  bells: {
    place: (i) => `Bell ${i + 1}`,
    words: (puzzle, id) => `labelled ${puzzle.names[id]}`,
    draw: (puzzle, id) => [
      draw("svg", { class: "pal-bell", viewBox: "0 0 44 56", "aria-hidden": "true" }, [draw("path", { class: "pal-bell__spring", d: "M22 2q12 0 12 9t-10 8q-8 -1 -6 -7t8 -3" }), draw("path", { class: "pal-bell__cup", d: "M6 48q6 -5 7 -15q1 -11 9 -11t9 11q1 10 7 15z" }), draw("circle", { class: "pal-lever__knob", cx: 22, cy: 50, r: 4 })]),
      html("small", { class: "pal-swap__name", text: puzzle.names[id] }),
    ],
    extra: () => [],
  },
  pegs: {
    place: (i) => `Peg ${i + 1}`,
    words: (puzzle, id) => puzzle.names[id],
    draw: (puzzle, id) => [
      draw("svg", { class: "pal-bell", viewBox: "0 0 44 56", "aria-hidden": "true" }, [draw("circle", { class: "pal-hook__peg", cx: 22, cy: 5, r: 3.4 }), draw("path", { class: "pal-bell__cup", d: {
        pencil: "M22 8v8m-3 0h6v26l-3 9l-3 -9z", chain: "M22 8q-13 16 -8 34q8 11 16 0q5 -18 -8 -34m0 7q-7 12 -4 24q4 6 8 0q3 -12 -4 -24",
        level: "M22 8v12m-16 0h32v14h-32zm9 4h14v5h-14z", staff: "M22 8v4m-4 0h8v41h-8zm0 9h8m-8 9h8m-8 9h8", pen: "M22 8v8m-3 0h6v18l4 8l-7 12l-7 -12l4 -8z",
      }[id] })]),
      html("small", { class: "pal-swap__name", text: puzzle.names[id] }),
    ],
    extra: () => [],
  },
  figures: {
    place: (i) => ["The Gatehouse", "The Infirmary", "The Size Kitchen", "The room with no number", "Beyond the gate"][i],
    words: (puzzle, id) => puzzle.names[id],
    draw: (puzzle, id, i) => [
      html("span", { text: ["The Gatehouse", "The Infirmary", "The Size Kitchen", "The room with no number", "Beyond the gate"][i] }),
      draw("svg", { class: "pal-pawn", viewBox: "0 0 30 34", "aria-hidden": "true" }, draw("path", { class: "pal-lever__knob", d: "M5 33l5 -16a7 7 0 1 1 10 0l5 16z" })),
      html("b", { text: puzzle.names[id] }),
    ],
    extra: () => [],
  },
};

function swaps(content, run, id, act, picked, pick) {
  const puzzle = content.puzzles[id];
  const look = LOOKS[puzzle.look];
  const list = stateOf(content, run, id).split(" ");
  return html("div", { class: `pal-panel pal-panel--${puzzle.look}` }, [
    ...list.map((thing, i) => html("button", {
      type: "button", class: "pal-swap", "data-on": `at-${i}`, "aria-pressed": String(picked === i), "aria-label": `${look.place(i)}: ${look.words(puzzle, thing, i)}`,
      onclick: () => (isSolved(content, run, id) ? act("swap 0 1", i) : picked === null ? pick(i) : picked === i ? pick(null) : act(`swap ${picked} ${i}`, i)),
    }, look.draw(puzzle, thing, i))),
    ...look.extra(),
  ]);
}

function handOf(state, { answer: { plate } }) {
  const [cell, turn] = (state || "A5 0").split(" ");
  return { plate, at: parseCell(cell), turn: Number(turn) };
}

// One plate to lay on an older sheet. It moves as outlines do on the Trestle,
// and nothing is said of it until it's laid.
function placing(content, run, id, act, hand, move) {
  const { place } = content.puzzles[id];
  const done = isSolved(content, run, id);
  const at = done ? place.answer : hand;
  const one = { rooms: [at] };
  const cells = stand(content.older, at).cells.map(cellName);
  const press = (event) => {
    const key = event.target.closest?.("[data-cell]")?.dataset.cell;
    if (!key || done) return;
    move((cells.includes(key) ? T.turn(content.older, one, 0) : T.move(content.older, one, 0, parseCell(key))).rooms[0], key);
  };
  const sheet = html("div", { class: "pal-trestle", onclick: press, onkeydown: (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); press(event); } } }, drawOlder(content, look(content, run).rooms, at, done));
  return html("div", {}, [sheet, html("div", { class: "pal-row pal-row--plain" }, [
    button("Turn", () => move(T.turn(content.older, one, 0).rooms[0]), { disabled: done, "data-on": "turn" }),
    button("Lay it", () => act(`lay ${spotOf(at)}`), { cls: "pal-button--go", disabled: done, "data-on": "lay" }),
  ])]);
}

// Blanks to fill in, each from what the player has read about.
function filling(content, run, id, act, picks, known) {
  const { form } = content.puzzles[id];
  const sent = stateOf(content, run, id);
  const send = button("Send it", () => act(`send ${picks.join(" ")}`), { cls: "pal-button--go", "data-on": "send" });
  const check = () => { send.disabled = Boolean(sent) || picks.some((p) => !p); };
  const blanks = form.blanks.map((blank, i) => {
    const can = writable(content, blank, known);
    const box = html("select", { class: "pal-input", id: `pal-blank-${blank.id}`, disabled: Boolean(sent), onchange: () => { picks[i] = box.value; check(); } }, [html("option", { value: "", text: "–" }), ...can.map((c) => html("option", { value: c, text: blank.choices[c].text }))]);
    box.value = sent ? sent.split(" ")[i] : picks[i];
    return html("p", { class: "pal-blank" }, [html("label", { for: `pal-blank-${blank.id}`, text: blank.label }), box]);
  });
  check();
  return html("div", { class: "pal-form" }, [html("p", { text: form.asks }), ...blanks, html("p", { class: "pal-note", text: "You can enter only what you have read about." }), html("div", { class: "pal-row pal-row--plain" }, send)]);
}

// `get` gives the run as it is; `onAct` does an action and gives what came of
// it; `onDone` takes that in, and the room behind follows.
export function openBoard(content, host, { id, title, intro = "", known, get, onAct, onDone, onClose }) {
  const say = html("p", { class: "pal-board__say", "aria-live": "polite", text: content.puzzles[id].say && isSolved(content, get(), id) ? content.puzzles[id].say.after : content.puzzles[id].form && stateOf(content, get(), id) ? content.puzzles[id].say.once : intro });
  const box = html("div");
  const { order, look: board, place, form } = content.puzzles[id];
  const picks = form ? form.blanks.map(() => "") : null;
  let picked = null;
  // Where the plate is being held: first where it was last laid, or anywhere.
  let hand = place && handOf(stateOf(content, get(), id), place);
  const act = (on, at = null) => {
    const action = { type: "use", puzzle: id, on };
    const no = can(content, get(), action);
    const done = no ? { say: no, kept: true } : onAct(action);
    const words = done.say || (order ? swapped(on) : "");
    picked = null;
    say.textContent = `${words}${done.kept ? "" : ` ${UNSAVED}`}`;
    if (!no) onDone(done); // first, so that get() gives the run as it is now
    fill(form ? "send" : place ? "lay" : at === null ? on : `at-${at}`);
  };
  const swapped = (on) => { const [, a, b] = on.split(" ").map(Number); return `${LOOKS[board].place(a)} and ${LOOKS[board].place(b).toLowerCase()}, changed over.`; };
  const pick = (i) => {
    const was = picked;
    picked = i;
    say.textContent = i === null ? "" : `${LOOKS[board].place(i)}. Tap another to change them over.`;
    fill(`at-${i ?? was}`);
  };
  const move = (to, key = "turn") => {
    hand = to;
    const room = stand(content.older, to);
    const { hiding, name } = content.older.plates[to.plate];
    say.textContent = `${name}, ${where(room)}, ${doorsOf(room)}, the cupboard ${sideName(SIDES[(SIDES.indexOf(hiding[0][1]) + to.turn) % 4])}.`;
    fill(key);
  };
  const fill = (focus = null) => {
    box.replaceChildren(form ? filling(content, get(), id, act, picks, known) : place ? placing(content, get(), id, act, hand, move) : (order ? swaps : panel)(content, get(), id, act, picked, pick));
    if (focus) box.querySelector(`[data-on="${focus}"]:not(:disabled), [data-cell="${focus}"]`)?.focus({ preventScroll: true });
  };
  fill();
  const dialog = openDialog(host, title, () => [box, say]);
  dialog.classList.add("pal-dialog--board");
  dialog.addEventListener("close", onClose);
}
