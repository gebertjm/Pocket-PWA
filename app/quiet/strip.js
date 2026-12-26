// The listening strip. At a window it shows when each sound arrives, high ones
// above the line and low ones below, and what is left of them together: slide
// the bell until its mark meets the clock's and the line goes flat. With no
// window chosen it shows when each bell rings. Either way, dragging along it
// sets how late the bell in the hand is, half a tick at a time.
import { HIGH, LATEST, TOGETHER } from "./sound.js";
import { stroke } from "./water.js";
import { SIGNS, bellShape } from "./art.js";
import { el, icon } from "./dom.js";
import { lateness } from "./words.js";

const WIDE = 272;
const TALL = 74;
const LEFT = 15;
const TICK = 24; // units to a tick
const MID = 37;
const SWING = 15; // how far one sound moves the line
const TWICE = 24; // how far it has to move for somebody who only hears two at once
const x = (t) => LEFT + t * TICK;
const CLOCK = '<path d="M-8 9V-5L0 -13L8 -5V9Z"/><path class="qh-strip__hands" d="M0 -5V0L3 2"/>';

// When the hour is due, with the clock away: a band for the mark to stand in, and
// the clock over it, or under it if there's a high mark in the way.
const DUE = (due, high) => `<path class="qh-strip__due" d="M${x(due - TOGETHER)} 0H${x(due + TOGETHER)}V${TALL}H${x(due - TOGETHER)}Z"/><g class="qh-strip__ghost" transform="translate(${x(due)} ${high ? TALL - 13 : 15})">${CLOCK}</g>`;
// The water, from when it gets to the window.
const WAVES = (from) => { let d = `M${WIDE} ${TALL}H${from}V${MID - 4}`; for (let u = from; u < WIDE; u += 16) d += "q4 -7 8 0t8 0"; return `<path class="qh-strip__water" d="${d}V${TALL}Z"/>`; };

const clamp = (late) => Math.min(LATEST, Math.max(0, Math.round(late * 2) / 2));

export function makeStrip({ onLate }) {
  const svg = icon(`0 0 ${WIDE} ${TALL}`, "", "qh-strip__art");
  const track = el("div", { class: "qh-strip__track", role: "slider", tabindex: "0", "aria-label": "When the bell in your hand rings", "aria-valuemin": "0", "aria-valuemax": String(LATEST) }, svg);
  const less = el("button", { type: "button", class: "qh-step", "aria-label": "Ring half a tick sooner", text: "−", onclick: () => onLate(clamp(late - 0.5)) });
  const more = el("button", { type: "button", class: "qh-step", "aria-label": "Ring half a tick later", text: "+", onclick: () => onLate(clamp(late + 0.5)) });
  const node = el("div", { class: "qh-strip" }, [less, track, more]);
  let late = 0;
  let free = false; // whether there's no clock
  let mark = null; // where the mark of the bell in the hand is, in ticks
  let grab = null;

  const ticksAt = (event) => { const box = svg.getBoundingClientRect(); return (((event.clientX - box.left) / box.width) * WIDE - LEFT) / TICK; };
  track.addEventListener("pointerdown", (event) => {
    if (track.getAttribute("aria-disabled") === "true" || event.button) return;
    const t = ticksAt(event);
    // Close to the mark, it is picked up where it is. Elsewhere it comes to the finger.
    grab = { id: event.pointerId, off: mark !== null && Math.abs(t - mark) > 0.9 ? mark - late : t - late };
    track.setPointerCapture(event.pointerId);
    onLate(clamp(t - grab.off));
  });
  track.addEventListener("pointermove", (event) => { if (grab?.id === event.pointerId) onLate(clamp(ticksAt(event) - grab.off)); });
  for (const kind of ["pointerup", "pointercancel", "lostpointercapture"]) track.addEventListener(kind, () => { grab = null; });
  track.addEventListener("keydown", (event) => {
    const by = { ArrowRight: 0.5, ArrowUp: 0.5, ArrowLeft: -0.5, ArrowDown: -0.5, Home: -LATEST, End: LATEST }[event.key];
    if (!by || track.getAttribute("aria-disabled") === "true") return;
    event.preventDefault();
    onLate(clamp(late + by));
  });

  // What the marks add up to. Sounds that cancel are drawn as if they did so
  // exactly, because that is how they are judged.
  function line(marks, only = null) {
    let d = "";
    for (let u = 0; u <= WIDE; u += 2) {
      const t = (u - LEFT) / TICK;
      const h = marks.reduce((sum, m) => sum + (only === null || only === m ? m.voice * stroke(t - m.time) * (only === null && m.gone !== null ? 0 : 1) : 0), 0);
      d += `${u ? "L" : "M"}${u} ${(MID - h * SWING).toFixed(1)}`;
    }
    return d;
  }

  return {
    node,
    track,
    // `marks` are { bell, by, voice, time, gone }. At a window they come from
    // sound.js's hear(), and otherwise they are when each bell rings. `due` is when
    // the hour is, for somebody awake while the clock is away.
    show({ marks, window: at, hand, late: next, hung, busy = false, noClock = false, due = null }) {
      late = next;
      free = noClock;
      const mine = marks.find((m) => m.bell === hand);
      mark = mine ? mine.time : null;
      const taken = due !== null && marks.some((m) => m.voice === HIGH && Math.abs(m.time - due) < 1);
      let s = `${at?.last < 10.5 ? WAVES(x(at.last)) : ""}${due === null ? "" : DUE(due, taken)}<path class="qh-strip__line" d="M0 ${MID}H${WIDE}"/>`;
      for (let t = 0; t <= 10; t++) s += `<path class="qh-strip__line" d="M${x(t)} ${MID - 3}V${MID + 3}"/>`;
      if (at?.two) s += `<path class="qh-strip__two" d="M0 ${MID - TWICE}H${WIDE}M0 ${MID + TWICE}H${WIDE}"/>`;
      if (at) {
        for (const m of marks) s += `<path class="qh-strip__each${m === mine ? " is-mine" : ""}" d="${line(marks, m)}"/>`;
        s += `<path class="qh-strip__sum" d="${line(marks)}"/>`;
      }
      for (const m of [...marks].sort((a, b) => (a === mine) - (b === mine))) {
        const y = m.voice === HIGH ? 15 : TALL - 13;
        s += `<path class="qh-strip__stem" d="M${x(m.time)} ${MID}V${y}"/><g class="qh-strip__mark${m === mine ? " is-mine" : ""}${m.gone === null ? "" : " is-gone"}" transform="translate(${x(m.time)} ${y})">${m.bell === null ? SIGNS[m.by] ?? CLOCK : `<g transform="scale(.5) translate(0 -3)">${bellShape(m.voice)}</g>`}</g>`;
      }
      if (mine) {
        // Beside its mark, and clear of any others on the same side of the line.
        const row = marks.filter((m) => m.voice === mine.voice).map((m) => x(m.time));
        const right = Math.max(...row) > WIDE - 100;
        s += `<text class="qh-strip__late is-mine" x="${right ? Math.min(...row) - 13 : Math.max(...row) + 13}" y="${mine.voice === HIGH ? 17 : TALL - 8}" text-anchor="${right ? "end" : "start"}">${lateness(late, free)}</text>`;
      } else if (hung) {
        // In whichever corner is clear of the marks.
        const corners = [[false, true], [true, true], [false, false], [true, false]].map(([high, right]) => ({
          high, right, over: marks.filter((m) => (m.voice === HIGH) === high && (right ? x(m.time) > WIDE - 126 : x(m.time) < 126)).length,
        }));
        const { high, right } = corners.reduce((a, b) => (b.over < a.over ? b : a));
        s += `<text class="qh-strip__late" x="${right ? WIDE - 8 : 8}" y="${high ? 17 : TALL - 8}" text-anchor="${right ? "end" : "start"}">Out of reach</text>`;
      }
      svg.innerHTML = `${s}<path class="qh-strip__now" d="M-9 4V${TALL - 4}"/>`;
      const off = !hung || busy;
      track.setAttribute("aria-disabled", String(off));
      track.setAttribute("aria-valuenow", String(late));
      track.setAttribute("aria-valuetext", hung ? `Rings ${lateness(late, free)}` : "Not hung yet");
      less.disabled = off || late === 0;
      more.disabled = off || late === LATEST;
    },
    // The moment, while the hour is struck.
    now(t) { svg.lastElementChild?.setAttribute("d", t === null ? `M-9 4V${TALL - 4}` : `M${x(t).toFixed(1)} 4V${TALL - 4}`); },
  };
}
