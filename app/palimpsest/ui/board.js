// Close up on a puzzle: its board in a dialog. Everything on it comes from the
// puzzle's data, and what happens from the engine.
import { can, so } from "../engine/expedition.js";
import { stateOf } from "../engine/puzzles.js";
import { draw, html, openDialog } from "./dom.js";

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

function dial(name, at) {
  const a = (-60 + 120 * at) * (Math.PI / 180);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((k) => { const b = (-60 + 120 * k) * (Math.PI / 180); return `M${60 + Math.sin(b) * 44} ${62 - Math.cos(b) * 44}L${60 + Math.sin(b) * 50} ${62 - Math.cos(b) * 50}`; }).join("");
  const label = draw("text", { class: "pal-dial__name", x: 60, y: 54 });
  label.textContent = name.toUpperCase();
  return draw("svg", { class: "pal-dial", viewBox: "0 0 120 74", role: "img", "aria-label": `${name}: ${at === 0 ? "nothing" : at < 0.5 ? "under half" : at < 0.75 ? "over half" : "steady, and high"}` }, [
    draw("path", { class: "pal-dial__face", d: "M10 70V62A50 50 0 0 1 110 62V70Z" }), draw("path", { class: "pal-dial__tick", d: ticks }), label,
    draw("path", { class: "pal-dial__needle", d: `M60 66L${60 + Math.sin(a) * 42} ${66 - Math.cos(a) * 42}` }), draw("circle", { class: "pal-lever__pin", cx: 60, cy: 66, r: 4 }),
  ]);
}

function panel(content, run, id, act) {
  const puzzle = content.puzzles[id];
  const state = stateOf(content, run, id);
  const { dial: d } = puzzle;
  return html("div", { class: "pal-panel" }, [
    d ? dial(d.name, so(content, run, d.when) ? d.at[state] : 0) : null,
    html("div", { class: "pal-panel__row" }, puzzle.panel.map(({ on, name, down }) => {
      const is = down.includes(state);
      return html("button", { type: "button", class: "pal-switch", "data-on": on, "aria-pressed": String(is), "aria-label": `${name}, ${is ? "closed" : "open"}`, onclick: () => act(on) }, [lever(is), html("b", { text: name })]);
    })),
  ]);
}

// `get` gives the run as it is; `onAct` does an action and gives what came of
// it; `onDone` takes that in, and the room behind follows.
export function openBoard(content, host, { id, title, get, onAct, onDone, onClose }) {
  const say = html("p", { class: "pal-board__say", "aria-live": "polite" });
  const box = html("div");
  const act = (on) => {
    const action = { type: "use", puzzle: id, on };
    const no = can(content, get(), action);
    const done = no ? { say: no, kept: true } : onAct(action);
    say.textContent = `${done.say}${done.kept ? "" : " This couldn't be saved. Storage may be full or blocked."}`;
    if (!no) onDone(done); // first, so that get() gives the run as it is now
    fill();
    box.querySelector(`[data-on="${on}"]`)?.focus({ preventScroll: true });
  };
  const fill = () => box.replaceChildren(panel(content, get(), id, act));
  fill();
  const dialog = openDialog(host, title, () => [box, say]);
  dialog.classList.add("pal-dialog--board");
  dialog.addEventListener("close", onClose);
}
