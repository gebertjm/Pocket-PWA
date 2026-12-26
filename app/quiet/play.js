// One puzzle on the screen: the town, the bells, the listening strip and the
// strike. What is right is decided in sound.js.
import { HIGH, hear, judge, mapsOf, soundsOf } from "./sound.js";
import { bellShape, townArt } from "./art.js";
import { el, icon } from "./dom.js";
import { makeStrip } from "./strip.js";
import { makeWater } from "./water.js";
import { arrivals, atWindow, bellName, halves, hintsOf, lateness, result, where } from "./words.js";

const PACE = 430; // milliseconds to a tick
const NEAR = 0.85; // steps: a tap this close to a tower or house means it
const STAR = '<path d="M12 3l2.7 5.8 6.3.8-4.6 4.4 1.2 6.3-5.6-3.1-5.6 3.1 1.2-6.3L3 9.6l6.3-.8z"/>';
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const still = matchMedia("(prefers-reduced-motion: reduce)");

export const stars = (done, cls = "") => el("span", { class: `qh-stars ${cls}`.trim() }, [
  icon("0 0 24 24", STAR, done ? "is-on" : ""),
  icon("0 0 24 24", STAR, done?.first ? "is-on" : ""),
]);

// `tried` is the saved try, or undefined. Calls onChange({ bells, strikes,
// hints }) after every move, onListen() at a window and onSolved(first), which
// gives { kept: whether it was saved, done: its stars, next: a puzzle or null }.
export function playScreen(root, town, { number, done, tried, onChange, onListen, onSolved }) {
  const maps = mapsOf(town);
  const facts = hintsOf(town);
  const ok = tried && tried.bells.length === town.bells.length && tried.bells.every(([t]) => t === null || t < town.towers.length);
  let plan = ok ? tried.bells.map(([tower, late]) => ({ tower, late })) : town.bells.map(() => ({ tower: null, late: 0 }));
  let strikes = ok ? tried.strikes : 0;
  let hints = ok ? Math.min(tried.hints, facts.length) : 0;
  let hand = Math.max(0, plan.findIndex((b) => b.tower === null));
  let listening = null; // the house whose window we're at
  let phase = "plan"; // then "ringing", "after" or "solved"
  let heard = null;
  let run = 0; // the strike under way, so an older one can tell it's over
  let asked = false; // told what a hint costs
  let notice = null; // said in place of the tip until something changes
  let fresh = false; // the hour has just been struck, so how it went comes first

  // ---------- The page ----------
  const canvas = el("canvas", { "aria-hidden": "true" });
  const art = icon("0 0 700 900", "");
  const taps = el("div");
  const map = el("div", { class: "qh-town", role: "group", "aria-label": "The town" }, [canvas, art, taps]);
  const title = el("h2", { class: "qh-top__title", tabindex: "-1" }, [el("span", { text: `${number}. ${town.name}` }), el("span", { class: "qh-top__sub" })]);
  const hintButton = el("button", { type: "button", class: "qh-plain", text: "Hint", onclick: hint });
  const again = el("button", { type: "button", class: "qh-plain", "aria-label": "Take the bells down", onclick: restart }, icon("0 0 24 24", '<path d="M12 5a7 7 0 1 1-6.6 9.3l1.9-.6A5 5 0 1 0 12 7v3L7.5 6 12 2z"/>'));
  const say = el("p", { class: "qh-say", role: "status" });
  const times = el("p", { class: "visually-hidden" });
  const strip = makeStrip({ onLate: (late) => { if (late !== plan[hand].late) change(() => set({ late })); } });
  const bells = el("div", { class: "qh-bells", role: "group", "aria-label": "Bell in your hand" });
  const go = el("button", { type: "button", class: "button qh-go", onclick: press });
  const foot = el("div", { class: "qh-foot" }, [bells, go]);
  root.replaceChildren(
    el("div", { class: "qh-top" }, [
      el("a", { class: "qh-plain", href: "#/quiet", "aria-label": "All puzzles" }, icon("0 0 24 24", '<path d="M15.5 4.5 8 12l7.5 7.5-1.6 1.6L4.8 12l9.1-9.1z"/>')),
      title, hintButton, again,
    ]),
    el("div", { class: "qh-stage" }, map),
    el("div", { class: "qh-panel" }, [say, times, strip.node, foot]),
  );
  const water = makeWater(canvas);
  water.load(maps);

  const marks = [
    ...town.towers.map((place, i) => ({ kind: "tower", i, place })),
    ...town.houses.map(({ place }, i) => ({ kind: "house", i, place })),
  ];
  for (const m of marks) {
    m.node = el("button", { type: "button", class: "qh-tap" });
    m.node.style.left = `${(m.place[0] / 7) * 100}%`;
    m.node.style.top = `${(m.place[1] / 9) * 100}%`;
    taps.append(m.node);
  }
  // A tap goes to whatever is nearest, since on a small phone the 44px targets
  // of two neighbours overlap. A key press goes to the button it was made on.
  map.addEventListener("click", (event) => {
    let m;
    if (event.detail) {
      const box = map.getBoundingClientRect();
      const p = [((event.clientX - box.left) / box.width) * 7, ((event.clientY - box.top) / box.height) * 9];
      const far = ({ place }) => Math.hypot(place[0] - p[0], place[1] - p[1]);
      m = marks.reduce((a, b) => (far(b) < far(a) ? b : a));
      if (far(m) > NEAR) m = null;
    } else m = marks.find(({ node }) => node === event.target.closest("button"));
    if (!m) { if (listening !== null && phase !== "ringing") { listening = null; show(); } return; }
    if (m.kind === "house") listen(m.i);
    else useTower(m.i);
  });

  // ---------- Moves ----------
  function change(fn) {
    if (phase === "ringing") return;
    fn();
    phase = "plan";
    heard = null;
    notice = null;
    keep();
    show();
  }
  const set = (what) => { plan = plan.map((b, i) => (i === hand ? { ...b, ...what } : b)); };
  const keep = () => onChange({ bells: plan.map((b) => [b.tower, b.late]), strikes, hints });

  function useTower(i) {
    const there = plan.findIndex((b) => b.tower === i);
    if (phase === "ringing") return;
    if (there >= 0) { take(there); return; }
    change(() => set({ tower: i }));
  }
  function listen(i) {
    if (phase === "ringing") return;
    listening = listening === i ? null : i;
    fresh = false;
    if (listening !== null) onListen();
    show();
  }
  function take(i) {
    if (phase === "ringing") return;
    hand = i;
    phase = "plan";
    heard = null;
    notice = null;
    show();
  }
  function restart() {
    listening = null;
    hand = 0;
    if (done) { strikes = 0; hints = 0; asked = false; } // a new try, once it's solved
    change(() => { plan = town.bells.map(() => ({ tower: null, late: 0 })); });
  }
  function hint() {
    if (phase === "ringing") return;
    if (!asked && !hints && !strikes && !done?.first) {
      asked = true;
      notice = "A hint gives up the first-strike star this time. Tap Hint again to see one.";
      listening = null;
      show();
      return;
    }
    change(() => { hints = Math.min(hints + 1, facts.length); listening = null; });
    notice = facts[hints - 1].says;
    show();
  }

  // ---------- The strike ----------
  function press() {
    if (phase === "ringing") finish();
    else if (phase === "solved" && next) location.hash = `#/quiet/${next.id}`;
    else if (phase === "solved") location.hash = "#/quiet";
    else strike();
  }
  let finish = () => {};
  let next = null;

  function strike() {
    if (plan.some((b) => b.tower === null)) return;
    const me = ++run;
    const sounds = soundsOf(town, plan);
    const judged = judge(town, maps, plan);
    const end = Math.max(...sounds.map((s) => s.late + s.reach)) + 0.9;
    strikes++;
    keep();
    phase = "ringing";
    heard = town.houses.map(() => false);
    water.begin();
    show();
    finish = () => {
      if (me !== run) return;
      run++;
      strip.now(null);
      for (let t = 0; t < end; t += 0.1) water.frame(sounds, t);
      water.after();
      heard = judged.map((j) => j.time !== null);
      const right = judged.every((j) => j.right);
      phase = right ? "solved" : "after";
      fresh = true;
      notice = result(town, judged);
      if (right) {
        const first = strikes === 1 && !hints;
        notice += first ? " Solved on the first strike." : hints ? " Solved, with a hint." : ` Solved in ${strikes} strikes.`;
        const saved = onSolved(first);
        ({ done, next } = saved);
        if (!saved.kept) notice = "Solved, but it couldn’t be saved. Storage may be full or blocked.";
      }
      show();
    };
    if (still.matches) { finish(); return; }
    let from = null;
    const step = (now) => {
      if (me !== run) return;
      from ??= now;
      const t = (now - from) / PACE - 0.2;
      if (t >= end) { finish(); return; }
      water.frame(sounds, t);
      strip.now(t < 0 ? null : t);
      const now2 = judged.map((j) => j.time !== null && t >= j.time - 0.1);
      if (now2.some((h, i) => h !== heard[i])) { heard = now2; drawTown(); }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // ---------- Showing it ----------
  const lit = () => new Map(facts.slice(0, hints).map((f) => [f.tower, f.label]));
  function drawTown() { art.innerHTML = townArt(town, { plan, hand, heard, listening, hints: lit() }); }

  function words() {
    if (phase === "ringing") return "The clock strikes.";
    if (listening !== null && !(fresh && notice)) return atWindow(town, town.houses[listening], hear(maps, soundsOf(town, plan), town.houses[listening].place));
    if (notice) return notice;
    if (town.tip && !strikes) return town.tip;
    if (plan[hand].tower === null) return `Tap a tower to hang the ${bellName(town.bells, hand)} there.`;
    return town.bells[hand].voice === HIGH && !plan.some((b, i) => b.tower !== null && town.bells[i].voice !== HIGH)
      ? "This bell sounds like the clock, so it can’t hide it."
      : `Orange is where the ${bellName(town.bells, hand)} hides ${town.bells[hand].voice === HIGH ? "a low bell" : "a higher sound"}.`;
  }

  function show() {
    const sounds = soundsOf(town, plan);
    const ready = plan.every((b) => b.tower !== null);
    if (phase === "plan") water.plan(sounds, sounds.find((s) => s.bell === hand));
    drawTown();
    say.textContent = words();
    title.lastChild.replaceChildren(stars(done), el("span", { text: phase === "solved" || !strikes ? "" : `${strikes} ${strikes === 1 ? "strike" : "strikes"}` }));
    const at = listening === null ? null : town.houses[listening];
    const here = at ? hear(maps, sounds, at.place) : sounds.map((s) => ({ bell: s.bell, voice: s.voice, time: s.late, gone: null }));
    times.textContent = at ? arrivals(town, here) : "";
    strip.show({ marks: here, window: at, hand, late: plan[hand].late, hung: plan[hand].tower !== null, busy: phase === "ringing" });
    bells.hidden = town.bells.length < 2;
    bells.replaceChildren(...town.bells.map((b, i) => el("button", {
      type: "button", class: "qh-bell", "aria-pressed": String(i === hand), disabled: phase === "ringing", onclick: () => { take(i); bells.children[i].focus({ preventScroll: true }); },
      "aria-label": `${cap(bellName(town.bells, i))}, ${plan[i].tower === null ? "not hung" : `rings ${lateness(plan[i].late)}`}`,
    }, [icon("-20 -20 40 50", bellShape(b.voice)), el("span", { text: plan[i].tower === null ? "–" : halves(plan[i].late) })])));
    for (const { kind, i, place, node } of marks) {
      if (kind === "house") {
        const { who, asleep } = town.houses[i];
        node.setAttribute("aria-label", `${who}, ${asleep ? "asleep" : "awake"}, ${where(place)}${heard && phase !== "ringing" ? `, ${heard[i] ? "heard something" : "heard nothing"}` : ""}`);
        node.setAttribute("aria-pressed", String(listening === i));
      } else {
        const b = plan.findIndex((p) => p.tower === i);
        const h = lit().get(i);
        node.setAttribute("aria-label", `Tower ${i + 1}, ${where(place)}, ${b < 0 ? "empty" : bellName(town.bells, b)}${h ? ", lit by a hint" : ""}`);
      }
    }
    hintButton.disabled = phase === "ringing" || phase === "solved" || hints === facts.length;
    again.disabled = phase === "ringing" || plan.every((b) => b.tower === null);
    go.textContent = phase === "ringing" ? "Skip" : phase === "solved" ? (next ? `Next: ${next.name}` : "All puzzles") : phase === "after" ? "Strike again" : "Strike the hour";
    go.disabled = !ready && phase === "plan";
    foot.classList.toggle("is-solved", phase === "solved");
  }

  show();
  title.focus({ preventScroll: true });
  return { stop() { run++; } };
}
