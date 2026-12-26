// One puzzle on the screen: the town, the bells, the listening strip and the
// strike. What is right is decided in sound.js.
import { CLOCK_REACH, HIGH, LOW, along, dryUntil, dueAt, hear, judge, mapsOf, soundsOf, startOf } from "./sound.js";
import { atHour, hoursIn } from "./towns.js";
import { bellShape, townArt } from "./art.js";
import { el, icon } from "./dom.js";
import { hush, pitch, ring, score, soundOn, wake } from "./ring.js";
import { paper } from "./paper.js";
import { makeStrip } from "./strip.js";
import { makeFlood, makeWater } from "./water.js";
import { arrivals, atWindow, bellName, halves, hintsOf, lateness, noClock, offBy, result, where, whoIs } from "./words.js";

const PACE = 430; // milliseconds to a tick
const LEAD = 0.2; // ticks before the clock strikes
const REST = 1.2; // ticks between two hours of a night
const NEAR = 0.85; // steps: a tap this close to a tower or house means it
const STAR = '<path d="M12 3l2.7 5.8 6.3.8-4.6 4.4 1.2 6.3-5.6-3.1-5.6 3.1 1.2-6.3L3 9.6l6.3-.8z"/>';
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const still = matchMedia("(prefers-reduced-motion: reduce)");

export const stars = (done, cls = "") => el("span", { class: `qh-stars ${cls}`.trim() }, [
  icon("0 0 24 24", STAR, done ? "is-on" : ""),
  icon("0 0 24 24", STAR, done?.first ? "is-on" : ""),
]);

// `number` is null for a page of the almanac. `light` is how this part of town
// looks (looks.js), and `story` its slip.
// `tried` is the saved try, or undefined. Calls onChange({ bells, strikes,
// hints }) after every move, onListen() at a window and onSolved(first), which
// gives { kept: whether it was saved, done: its stars, then: { to, says } }.
export function playScreen(root, whole, { number, light, story, done, tried, onChange, onListen, onSolved }) {
  // A whole night is three towns in one: the same bells, with different people
  // awake and a different time to ring at each hour. `town` is the one on show.
  const maps = mapsOf(whole);
  const views = Array.from({ length: hoursIn(whole) }, (_, h) => atHour(whole, h));
  const wet = Boolean(whole.flood); // no clock, and the water on its way
  if (wet) views[0] = { ...whole, houses: whole.houses.map((h) => ({ ...h, last: dryUntil(maps, h.place) })) };
  const free = noClock(whole);
  // While the clock is away, the stroke that would have come, to be drawn and not
  // heard, and when it would have got to everybody who's up.
  const ghost = whole.stand ? { map: 0, by: "clock", voice: HIGH, late: 0, reach: CLOCK_REACH } : undefined;
  const dues = whole.houses.map((h) => (whole.stand && !h.asleep && !h.dog ? dueAt(maps, h) : null));
  const night = views.length > 1;
  let hour = 0;
  let town = views[0];
  const facts = hintsOf(whole);
  const ok = tried && tried.bells.length === town.bells.length && tried.bells.every(([t, ...late]) => (t === null || t < town.towers.length) && late.length === views.length);
  const bare = () => town.bells.map(() => ({ tower: null, lates: views.map(() => 0) }));
  let hung = ok ? tried.bells.map(([tower, ...lates]) => ({ tower, lates })) : bare();
  const planAt = (h) => hung.map(({ tower, lates }) => ({ tower, late: lates[h] }));
  let plan = planAt(0); // at the hour on show
  let strikes = ok ? tried.strikes : 0;
  let hints = ok ? Math.min(tried.hints, facts.length) : 0;
  let hand = Math.max(0, plan.findIndex((b) => b.tower === null));
  let listening = null; // the house whose window we're at
  let phase = "plan"; // then "ringing", "after" or "solved"
  let struck = []; // for each hour struck, which houses heard something
  let heard = null; // the same for the hour on show
  let run = 0; // the strike under way, so an older one can tell it's over
  let asked = false; // told what a hint costs
  let notice = null; // said in place of the tip until something changes
  let fresh = false; // the hour has just been struck, so how it went comes first

  // ---------- The page ----------
  const canvas = el("canvas", { "aria-hidden": "true" });
  const flood = wet ? makeFlood(el("canvas", { "aria-hidden": "true" }), maps.flood, light.flood) : null;
  const art = icon("0 0 700 900", "");
  const taps = el("div");
  const map = el("div", { class: "qh-town", role: "group", "aria-label": "The town" }, [canvas, flood?.canvas, art, taps]);
  const title = el("h2", { class: "qh-top__title", tabindex: "-1" }, [el("span", {}, [el("span", { class: "qh-top__n", text: number === null ? "" : `${number}. ` }), town.name]), el("span", { class: "qh-top__sub" })]);
  const slipButton = el("button", { type: "button", class: "qh-plain", "aria-label": "Read the slip", onclick: readSlip }, icon("0 0 24 24", '<path d="M6 3h9l4 4v14H6zm2 2v14h9V8h-3V5zm1.5 5h6v1.6h-6zm0 3.5h6v1.6h-6z"/>'));
  const hintButton = el("button", { type: "button", class: "qh-plain", text: "Hint", onclick: hint });
  const again = el("button", { type: "button", class: "qh-plain", "aria-label": "Take the bells down", onclick: restart }, icon("0 0 24 24", '<path d="M12 5a7 7 0 1 1-6.6 9.3l1.9-.6A5 5 0 1 0 12 7v3L7.5 6 12 2z"/>'));
  const say = el("p", { class: "qh-say", role: "status" });
  const times = el("p", { class: "visually-hidden" });
  const strip = makeStrip({ onLate: (late) => { if (late !== plan[hand].late) { change(() => set({ late })); listenSoon(); } } });
  const bells = el("div", { class: "qh-bells", role: "group", "aria-label": "Bell in your hand" });
  const go = el("button", { type: "button", class: "button qh-go", onclick: press });
  const after = el("p", { class: "qh-after" });
  const hours = el("div", { class: "qh-hours", role: "group", "aria-label": "Hour of the night", hidden: !night }, (whole.hours ?? []).map((_, h) => el("button", { type: "button", class: "qh-hour", onclick: () => { goTo(h); } })));
  const foot = el("div", { class: "qh-foot" }, [bells, go]);
  root.replaceChildren(
    el("div", { class: "qh-top" }, [
      el("a", { class: "qh-plain", href: "#/quiet", "aria-label": "All puzzles" }, icon("0 0 24 24", '<path d="M15.5 4.5 8 12l7.5 7.5-1.6 1.6L4.8 12l9.1-9.1z"/>')),
      title, slipButton, hintButton, again,
    ]),
    el("div", { class: "qh-stage" }, map),
    el("div", { class: "qh-panel" }, [hours, say, times, el("div", { class: "qh-both" }, [strip.node, after]), foot]),
  );
  const water = makeWater(canvas, light);
  water.load(maps);
  water.light(town);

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
    if (!m) { if (listening !== null && phase !== "ringing") { listening = null; quietNow(); show(); } return; }
    if (m.kind === "house") listen(m.i);
    else useTower(m.i);
  });

  // ---------- Moves ----------
  function change(fn) {
    if (phase === "ringing") return;
    fn();
    plan = planAt(hour);
    phase = "plan";
    struck = [];
    notice = null;
    keep();
    show();
  }
  const set = ({ tower, late }) => {
    hung = hung.map((b, i) => (i !== hand ? b : { tower: tower ?? b.tower, lates: b.lates.map((was, h) => (h === hour ? late ?? was : was)) }));
  };
  const keep = () => onChange({ bells: hung.map((b) => [b.tower, ...b.lates]), strikes, hints });
  function turnTo(h) {
    hour = h;
    town = views[h];
    plan = planAt(h);
    water.light(town);
  }
  function goTo(h) {
    if (phase === "ringing" || h === hour) return;
    turnTo(h);
    fresh = false;
    show();
    listenSoon(0);
  }

  function useTower(i) {
    const there = plan.findIndex((b) => b.tower === i);
    if (phase === "ringing") return;
    if (there >= 0) { take(there); return; }
    change(() => set({ tower: i }));
    if (listening === null) ring([{ at: 0, pitch: pitch(town.bells, hand), loud: 0.7 }], PACE);
    else listenSoon();
  }
  function listen(i) {
    if (phase === "ringing") return;
    listening = listening === i ? null : i;
    fresh = false;
    if (listening !== null) onListen();
    show();
    listenSoon(0);
  }
  // What reaches the window, aloud, with the moment moving along the strip. After
  // a change it waits until the bell has been let go for a while.
  let soon = 0;
  let moving = 0;
  function quietNow() {
    clearTimeout(soon);
    cancelAnimationFrame(moving);
    strip.now(null);
    hush();
  }
  function listenSoon(wait = 350) {
    quietNow();
    if (listening === null || phase === "ringing" || !soundOn()) return;
    soon = setTimeout(() => {
      const here = hear(maps, soundsOf(town, plan, maps), town.houses[listening]);
      const notes = score(town.bells, here);
      if (!notes.length) return;
      ring(notes, PACE);
      if (still.matches) return;
      const from = performance.now();
      const end = Math.max(...notes.map((n) => n.at)) + 0.7;
      const step = (now) => {
        const t = (now - from) / PACE;
        strip.now(t < end ? t : null);
        if (t < end) moving = requestAnimationFrame(step);
      };
      moving = requestAnimationFrame(step);
    }, wait);
  }
  function take(i) {
    if (phase === "ringing") return;
    hand = i;
    phase = "plan";
    struck = [];
    notice = null;
    show();
  }
  function restart() {
    listening = null;
    quietNow();
    hand = 0;
    if (night) turnTo(0);
    if (done) { strikes = 0; hints = 0; asked = false; } // a new try, once it's solved
    change(() => { hung = bare(); });
  }
  function hint() {
    if (phase === "ringing") return;
    if (!asked && !hints && !strikes && !done?.first) {
      asked = true;
      notice = "A hint gives up the first-strike star this time. Tap Hint again to see one.";
      listening = null;
      quietNow();
      show();
      return;
    }
    quietNow();
    change(() => {
      hints = Math.min(hints + 1, facts.length);
      listening = null;
      if (facts[hints - 1].hour !== null) turnTo(facts[hints - 1].hour);
    });
    notice = facts[hints - 1].says;
    show();
  }

  // ---------- The strike ----------
  function press() {
    if (phase === "ringing") finish(true);
    else if (phase === "solved") location.hash = then.to;
    else strike();
  }
  let finish = () => {};
  let then = null; // where to go once it's solved

  // True for somebody who heard something, or with the clock away "early" or "late".
  const told = (i, time) => (dues[i] === null ? true : offBy(time, dues[i]) ?? true);
  const endOf = (sounds) => Math.max(...sounds.map((s) => s.late + s.reach), ...(wet ? town.houses.map((h) => h.last) : [])) + 0.9;

  function strike() {
    if (plan.some((b) => b.tower === null)) return;
    const me = ++run;
    // A night is struck an hour at a time, up to the first that goes wrong.
    const all = views.map((view, h) => ({ sounds: soundsOf(view, planAt(h), maps), judged: judge(view, maps, planAt(h)) }));
    const wrong = all.findIndex(({ judged }) => judged.some((j) => !j.right));
    const last = wrong < 0 ? all.length - 1 : wrong;
    quietNow();
    strikes++;
    keep();
    phase = "ringing";
    struck = [];
    finish = (skipped = false) => {
      if (me !== run) return;
      run++;
      if (skipped) hush(0.4);
      strip.now(null);
      if (hour !== last) turnTo(last);
      struck = all.slice(0, last + 1).map(({ judged }) => judged.map((j, i) => (wet ? j.right : j.time !== null && told(i, j.time))));
      const right = wrong < 0;
      phase = right ? "solved" : "after";
      fresh = true;
      notice = result(town, all[last].judged, night ? whole.hours[last] : null);
      if (right) {
        const first = strikes === 1 && !hints;
        notice += first ? " Solved on the first strike." : hints ? " Solved, with a hint." : ` Solved in ${strikes} strikes.`;
        const saved = onSolved(first);
        ({ done, then } = saved);
        if (!saved.kept) notice = "Solved, but it couldn’t be saved. Storage may be full or blocked.";
      }
      show();
    };
    // With a window chosen you hear what gets there, and otherwise every bell.
    const aloud = (h) => {
      const { sounds } = all[h];
      const here = listening === null ? sounds.map((s) => ({ ...s, time: startOf(s), gone: null })) : hear(maps, sounds, town.houses[listening]);
      ring(score(town.bells, here), PACE, LEAD * PACE);
    };
    if (still.matches) { aloud(last); finish(); return; }
    const one = (h) => {
      if (h !== hour) turnTo(h);
      const { sounds, judged } = all[h];
      const end = endOf(sounds);
      heard = town.houses.map(() => (wet ? null : false));
      water.begin();
      show();
      aloud(h);
      let from = null;
      let over = false;
      moment = 0;
      const step = (now) => {
        if (me !== run) return;
        from ??= now;
        const t = (now - from) / PACE - LEAD;
        if (t >= end + (h < last ? REST : 0)) {
          if (h === last) { finish(); return; }
          struck[h] = heard;
          one(h + 1);
          return;
        }
        flood?.at(t);
        if (t < end) water.frame(sounds, t);
        else if (!over) { over = true; water.after(); }
        strip.now(t < 0 ? null : t);
        moment = Math.max(0, t);
        walkOn();
        const by = judged.map((j, i) => (wet ? (j.right ? (t >= j.time - 0.1 ? true : null) : t >= j.last ? false : null) : j.time !== null && t >= j.time - 0.1 && told(i, j.time)));
        if (by.some((x, i) => x !== heard[i])) { heard = by; drawTown(); }
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    one(0);
  }

  // ---------- Showing it ----------
  const lit = () => new Map(facts.slice(0, hints).filter((f) => f.hour === null || f.hour === hour).map((f) => [f.tower, f.label]));
  let moment = 0; // ticks into the strike, for people out walking
  let here = []; // what arrives at the window we're at
  function drawTown() {
    here = listening === null ? [] : hear(maps, soundsOf(town, plan, maps), town.houses[listening]);
    art.innerHTML = townArt(town, { plan, hand, heard, listening, hints: lit(), here, now: phase === "ringing" ? moment : 0 }, light.art);
  }
  function walkOn() {
    for (const node of art.querySelectorAll(".qh-walker")) {
      const [x, y] = along(town.houses[node.dataset.house].walk, moment);
      node.setAttribute("transform", `translate(${x * 100} ${y * 100})`);
    }
  }

  function words() {
    if (phase === "ringing" && wet) return town.real ? "The bells ring, and the water comes." : "In your head, the bells ring and the water comes.";
    if (phase === "ringing" && ghost) return "The bells ring the hour.";
    if (phase === "ringing") return night ? `The clock strikes. It’s ${whole.hours[hour]}.` : "The clock strikes.";
    if (listening !== null && !(fresh && notice)) return atWindow(town, town.houses[listening], here, dues[listening]);
    if (notice) return notice;
    if (town.tip && !strikes) return town.tip;
    if (plan[hand].tower === null) return `Tap a tower to hang the ${bellName(town.bells, hand)} there.`;
    if (wet) return `Orange is where two bells hide each other, and nobody hears either.${town.houses.some((h) => h.two) ? " Gold is two at once." : ""}`;
    if (ghost) {
      const hides = plan.some((b, i) => i !== hand && b.tower !== null && town.bells[i].voice !== town.bells[hand].voice);
      return `Orange is where the ${bellName(town.bells, hand)} comes in on the hour.${hides ? " Striped blue is where two bells hide each other." : ""}${town.houses.some((h) => h.two) ? " Gold is two at once." : ""}`;
    }
    const high = town.bells[hand].voice === HIGH;
    const others = soundsOf(town, plan, maps).filter((s) => s.voice === LOW && s.bell !== hand);
    const alike = town.houses.some((h) => h.two) && (high || others.length > 0);
    const hides = high ? "a low sound" : "a higher sound";
    if (high && !others.length) return `This bell sounds like the clock, so it can’t hide it.${alike ? " Gold is both at once." : ""}`;
    return alike ? `Orange is where it hides ${hides}. Gold is two sounds at once.` : `Orange is where the ${bellName(town.bells, hand)} hides ${hides}.`;
  }

  function show() {
    const sounds = soundsOf(town, plan, maps);
    const ready = plan.every((b) => b.tower !== null);
    if (phase !== "ringing") {
      flood?.at(null);
      heard = struck[hour] ?? null;
      if (heard) { water.hurry(sounds, endOf(sounds)); water.after(); } else water.plan(sounds, sounds.find((s) => s.bell === hand), ghost);
    }
    drawTown();
    say.textContent = words();
    title.lastChild.replaceChildren(stars(done), el("span", { text: phase === "solved" || !strikes ? "" : `${strikes} ${strikes === 1 ? "strike" : "strikes"}` }));
    const at = listening === null ? null : town.houses[listening];
    const marksNow = at ? here : sounds.map((s) => ({ ...s, time: startOf(s), gone: null }));
    times.textContent = at ? arrivals(town, here, dues[listening]) : "";
    strip.show({ marks: marksNow, window: at, hand, late: plan[hand].late, hung: plan[hand].tower !== null, busy: phase === "ringing", noClock: free, due: at ? dues[listening] : null });
    // Once it's solved, a line of what came of it, until a window is chosen.
    const over = phase === "solved" && listening === null;
    strip.node.classList.toggle("is-away", over);
    after.classList.toggle("is-away", !over);
    after.textContent = over ? story.after : "";
    slipButton.disabled = phase === "ringing";
    [...hours.children].forEach((b, h) => {
      const right = struck[h] && views[h].houses.every((x, i) => x.out || x.dog || x.asleep !== struck[h][i]);
      b.setAttribute("aria-pressed", String(h === hour));
      b.setAttribute("aria-label", `${cap(whole.hours[h])}${struck[h] ? (right ? ", went well" : ", went wrong") : ""}`);
      b.replaceChildren(cap(whole.hours[h]), ...(struck[h] ? [icon("0 0 24 24", right ? '<path d="M9.5 16.2 5.3 12l-1.6 1.6 5.8 5.8L21 7.9l-1.6-1.6z"/>' : '<path d="M6.4 5 5 6.4 10.6 12 5 17.6 6.4 19 12 13.4 17.6 19 19 17.6 13.4 12 19 6.4 17.6 5 12 10.6z"/>')] : []));
      b.disabled = phase === "ringing" && h !== hour;
    });
    bells.hidden = town.bells.length < 2;
    bells.replaceChildren(...town.bells.map((b, i) => el("button", {
      type: "button", class: "qh-bell", "aria-pressed": String(i === hand), disabled: phase === "ringing", onclick: () => { take(i); bells.children[i].focus({ preventScroll: true }); },
      "aria-label": `${cap(bellName(town.bells, i))}, ${plan[i].tower === null ? "not hung" : `rings ${lateness(plan[i].late, free)}`}`,
    }, [icon("-20 -20 40 50", bellShape(b.voice)), el("span", { text: plan[i].tower === null ? "–" : halves(plan[i].late) })])));
    for (const { kind, i, place, node } of marks) {
      if (kind === "house") {
        node.setAttribute("aria-label", `${whoIs(town.houses[i])}${heard && phase !== "ringing" ? `, ${wet ? (heard[i] ? "up in time" : "not up in time") : town.houses[i].dog ? (heard[i] ? "barked" : "slept on") : typeof heard[i] === "string" ? `heard the hour too ${heard[i]}` : heard[i] ? (dues[i] === null ? "heard something" : "heard the hour on time") : "heard nothing"}` : ""}`);
        node.setAttribute("aria-pressed", String(listening === i));
      } else {
        const b = plan.findIndex((p) => p.tower === i);
        const h = lit().get(i);
        node.setAttribute("aria-label", `Tower ${i + 1}, ${where(place)}, ${b < 0 ? "empty" : bellName(town.bells, b)}${h ? ", lit by a hint" : ""}`);
      }
    }
    hintButton.disabled = phase === "ringing" || phase === "solved" || hints === facts.length;
    again.disabled = phase === "ringing" || plan.every((b) => b.tower === null);
    go.textContent = phase === "ringing" ? "Skip" : phase === "solved" ? then.says : wet ? (town.real ? "Ring the bells" : phase === "after" ? "Try again" : "Try it") : ghost ? (phase === "after" ? "Ring again" : "Ring the hour") : phase === "after" ? "Strike again" : night ? "Strike the night" : "Strike the hour";
    go.disabled = !ready && phase === "plan";
    foot.classList.toggle("is-solved", phase === "solved");
  }

  // ---------- The slip ----------
  let sheet = null;
  function readSlip() {
    sheet?.remove();
    sheet = paper({ ...story, title: town.name, done: "To work", onClose: () => { sheet = null; title.focus({ preventScroll: true }); } });
    root.append(sheet);
    sheet.querySelector("button").focus({ preventScroll: true });
  }

  // Sound may only start in a tap, and takes a moment, so every tap wakes it.
  const waking = new AbortController();
  for (const kind of ["pointerdown", "pointerup", "keydown"]) root.addEventListener(kind, wake, { signal: waking.signal });
  show();
  if (!done && !tried) readSlip();
  else title.focus({ preventScroll: true });
  return { stop() { run++; quietNow(); waking.abort(); } };
}
