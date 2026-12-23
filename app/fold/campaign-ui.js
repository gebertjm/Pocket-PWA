// Fold's campaign screen (1.20.0): the dial of Coilhaven with the Great
// Machine at its heart, each district's map of jobs, the job card, and the
// scenes. The board is main.js's; this hands it a job to play.
import { JOBS, JOB, ACTS, ACT, CAST, TYPES, isOpen, nextJob, movementStart, progressOf as campaignProgress, masterworkOpen, storyDone, CURIOS, curiosEarned, curioNeeds, tally, LOOKS, lookOf, HOURS, LEDGER, PAGE_OF, pageFound, pagesFound } from "./campaign.js";
import { loadFold, saveFold } from "./save.js";

const SVG = "http://www.w3.org/2000/svg";
const ROMAN = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
// Where each district sits on the dial, in hours (0 = XII), and how wide.
const DISTRICTS = [
  { id: "prologue", from: -0.5, to: 0.5 },
  { id: "brasswick", from: 0.5, to: 2.5 },
  { id: "steamworks", from: 2.5, to: 4.5 },
  { id: "lantern", from: 4.5, to: 6.5 },
  { id: "undercroft", from: 6.5, to: 9.5 },
  { id: "belltower", from: 9.5, to: 11.5 },
];
// Each district's map: where its stops stand (x, y) in a 320-wide map.
const MAPS = {
  prologue: { h: 150, at: { p1: [50, 60], p2: [125, 100], p3: [200, 60], p4: [272, 100] } },
  brasswick: {
    h: 360,
    at: { a1: [45, 50], a2: [125, 50], a3: [205, 50], a4a: [278, 108], a4b: [205, 130], a5: [278, 190], a6: [195, 220], a7: [195, 300], a8: [112, 220], a9: [45, 280], ag: [130, 316] },
  },
  steamworks: {
    h: 390,
    at: { b1: [45, 50], b2: [125, 50], b3: [205, 50], b4: [278, 95], b5a: [278, 178], b5b: [200, 140], b6: [230, 245], b7: [290, 318], b8: [140, 245], b9: [55, 295], bg: [155, 335] },
  },
  // Lantern Row (1.22.0): a street of lamps that winds down to the sea.
  lantern: {
    h: 400,
    at: { c1: [42, 52], c2: [118, 72], c3: [196, 52], c4: [276, 82], c5a: [282, 168], c5b: [196, 146], c6: [236, 240], c7: [292, 320], c8: [146, 236], c9: [60, 292], cg: [160, 345] },
  },
  // The Undercroft (1.23.0): a stair down into the dark, on two decks, to
  // the roots of the Regulator.
  undercroft: {
    h: 440,
    at: { d1: [45, 50], d2: [125, 72], d3: [205, 50], d4: [278, 100], d5: [205, 165], d6a: [280, 232], d6b: [136, 222], d7: [212, 292], d8: [292, 362], d9: [110, 330], dg: [190, 392] },
  },
  // The Belltower (1.24.0): a climb up the stairs from its foot to the bells.
  belltower: {
    h: 440,
    at: { e1: [50, 398], e2: [132, 376], e3: [212, 398], e4: [282, 340], e5a: [282, 258], e5b: [188, 284], e6: [218, 200], e7: [294, 134], e8: [132, 150], eg: [168, 60] },
  },
  // The Hours (1.25.0): a clock face, each job at its own hour.
  hours: { h: 340, clock: [160, 172, 128], at: {} },
};
for (const j of HOURS) {
  const [cx, cy, r] = MAPS.hours.clock;
  const a = ((j.hour % 12) / 12) * Math.PI * 2;
  MAPS.hours.at[j.id] = [Math.round(cx + r * Math.sin(a)), Math.round(cy - r * Math.cos(a))];
}
// Every job with a board has three stars; The Choice (a Scene) has none.
// Each also has a Masterwork star (1.25.0), counted on its own.
export const STARS_MAX = JOBS.filter((j) => j.plan).length * 3;
export const MASTERS_MAX = JOBS.filter((j) => j.plan).length;

function make(tag, attrs = {}, parent) {
  const node = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (parent) parent.append(node);
  return node;
}
function html(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === "text") node.textContent = v;
    else if (k === "class") node.className = v;
    else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v === true ? "" : v);
  }
  node.append(...children.filter(Boolean));
  return node;
}
const button = (label, onclick, { primary = false, cls = "", disabled = false, title } = {}) =>
  html("button", { type: "button", class: `button${primary ? "" : " button--ghost"} ${cls}`.trim(), text: label, onclick, disabled, title });

const polar = (r, hours) => {
  const a = (hours / 12) * Math.PI * 2;
  return [r * Math.sin(a), -r * Math.cos(a)];
};
function arc(r, from, to) {
  const [x0, y0] = polar(r, from);
  const [x1, y1] = polar(r, to);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${to - from > 6 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}
function gearPath(teeth, r0, r1) {
  const pts = [];
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const w = Math.PI / teeth;
    for (const [da, r] of [[-w * 0.95, r0], [-w * 0.45, r1], [w * 0.45, r1], [w * 0.95, r0]]) pts.push([r * Math.sin(a + da), -r * Math.cos(a + da)]);
  }
  return `M${pts.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L")}Z`;
}

// ---------- Progress ----------

// Each job's progress, The Choice's answer counted as its own.
const progressOf = (data) => campaignProgress(data.campaign);
const done = (p) => (p?.stars || 0) >= 1 || Boolean(p?.chosen);
const totalStars = (data) => Object.values(progressOf(data)).reduce((n, j) => n + j.stars, 0);
// A district is awake once its last main job (the Prologue's knock, an
// act's Grand Work) has a star.
const awake = (data, actId) => {
  const act = ACT[actId];
  if (!act) return false;
  const last = act.jobs.filter((id) => JOB[id].main).at(-1);
  return (progressOf(data)[last]?.stars || 0) >= 1;
};
// The act the hand points to: the one with the next job, or the last open.
function currentAct(data) {
  const prog = progressOf(data);
  const next = nextJob(prog);
  if (next) return JOB[next].act;
  // The story told (1.25.0): the Belltower and its ending until an Hour is played.
  if (HOURS.some((j) => prog[j.id])) return "hours";
  const grand = JOBS.find((j) => j.endings);
  if (grand && prog[grand.id]) return grand.act;
  return [...ACTS].reverse().find((a) => a.jobs.some((id) => isOpen(id, progressOf(data))))?.id || ACTS[0].id;
}

// ---------- The screen ----------

export function mountCampaign({ root, body, scene, onPlay, onAssist, onLook = () => {} }) {
  const state = { act: null, job: null };
  let data = loadFold();

  function render() {
    data = loadFold();
    const prog = progressOf(data);
    if (!state.act || !ACT[state.act] || !ACT[state.act].jobs.some((id) => isOpen(id, prog))) state.act = currentAct(data);
    const act = ACT[state.act];
    if (!state.job || JOB[state.job]?.act !== act.id || !isOpen(state.job, prog)) {
      state.job = act.jobs.find((id) => id === nextJob(prog)) || act.jobs.find((id) => isOpen(id, prog));
    }
    const run = data.campaign.run?.phase === "play" ? data.campaign.run : null;
    body.replaceChildren(...[
      html("p", { class: "fcamp__lead", text: storyDone(prog) ? "The Regulator keeps time, and no one winds it. The Hours wait at the heart of the dial, and every job can be played again at Masterwork." : "Coilhaven's Great Regulator has stopped, and the city is winding down. Wake it district by district, job by job." }),
      html("div", { class: "fcamp__dialwrap" }, [dial(data, act.id)]),
      html("p", { class: "fcamp__count", text: `★ ${totalStars(data)} of ${STARS_MAX} · ❡ ${pagesFound(prog).length} of ${LEDGER.length}${masterworkOpen(prog) ? ` · ✪ ${tally(prog).masters} of ${MASTERS_MAX}` : ""}` }),
      run ? html("div", { class: "card card--accent fcamp__resume" }, [
        html("p", { class: "card__text", text: `Under way: ${JOB[run.plan.job].name}, turn ${run.turn} of ${run.plan.turns.length}.` }),
        html("div", { class: "button-row" }, [button("Continue", () => onPlay(run.plan.job, { resume: true }), { primary: true })]),
      ]) : null,
      html("h3", { class: "fcamp__act", id: "fold-camp-act", text: `${act.name}: ${act.place}` }),
      html("p", { class: "fcamp__acttext", text: act.text }),
      districtMap(data, act),
      jobList(data, act),
      epilogueCard(data),
      jobCard(data, state.job),
      ledgerCard(data, act),
      masterworkCard(data),
      assistCard(data),
      curiosCard(data),
    ].filter(Boolean));
    // A job finished for the first time: its closing scene, once.
    const due = JOBS.find((j) => done(prog[j.id]) && !data.campaign.seen.includes(`${j.id}:after`));
    if (due && scene.hidden) playScene(due.id, "after");
  }

  // ---------- The dial and the Great Machine ----------

  function dial(data, actId) {
    const svg = make("svg", { class: "fcamp__dial", viewBox: "-160 -160 320 320", role: "img", "aria-label": `The dial of Coilhaven. ${ACTS.filter((a) => awake(data, a.id)).length} of 6 districts awake.` });
    make("circle", { class: "fcd-bezel", r: 156 }, svg);
    make("circle", { class: "fcd-face", r: 144 }, svg);
    for (let h = 0; h < 60; h++) {
      const [x0, y0] = polar(h % 5 ? 139 : 133, h / 5);
      const [x1, y1] = polar(143, h / 5);
      make("line", { class: h % 5 ? "fcd-min" : "fcd-hour", x1: x0, y1: y0, x2: x1, y2: y1 }, svg);
    }
    ROMAN.forEach((n, h) => {
      const [x, y] = polar(121, h);
      make("text", { class: "fcd-num", x, y: y + 4 }, svg).textContent = n;
    });
    // The Hours (1.25.0): a mark at each hour finished.
    for (const j of HOURS) {
      if (!done(progressOf(data)[j.id])) continue;
      const [x, y] = polar(110, j.hour % 12);
      make("circle", { class: "fcd-hourdone", cx: x.toFixed(2), cy: y.toFixed(2), r: 2.6 }, svg);
    }
    for (const d of DISTRICTS) {
      const act = ACT[d.id];
      const open = act && act.jobs.some((id) => isOpen(id, progressOf(data)));
      const cls = ["fcd-district", open ? "is-open" : "is-dark", awake(data, d.id) ? "is-awake" : "", d.id === actId ? "is-current" : ""].filter(Boolean).join(" ");
      const g = make("g", { class: cls }, svg);
      make("path", { class: "fcd-arc", d: arc(102, d.from + 0.06, d.to - 0.06) }, g);
      if (open) {
        // Tap a district that's open to see its map.
        g.setAttribute("role", "button");
        g.setAttribute("tabindex", "0");
        g.setAttribute("aria-label", `${act.place}`);
        const pick = () => { state.act = d.id; state.job = null; render(); body.querySelector("#fold-camp-act")?.scrollIntoView({ block: "start", behavior: "smooth" }); };
        g.addEventListener("click", pick);
        g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
        make("path", { class: "fcd-hit", d: arc(102, d.from + 0.06, d.to - 0.06) }, g);
      }
    }
    machine(svg, data, actId);
    // The minute hand, at the district of the job in hand; in the Hours, at its hour.
    const d = DISTRICTS.find((x) => x.id === actId);
    const hand = make("g", { class: "fcd-hand" }, svg);
    hand.style.setProperty("--hand", `${d ? ((d.from + d.to) / 2) * 30 : ((JOB[state.job]?.hour || 0) % 12) * 30}deg`);
    make("path", { class: "fcd-hand__blade", d: "M-3 14L-1.4 -112L0 -118L1.4 -112L3 14Z" }, hand);
    make("circle", { class: "fcd-hand__boss", r: 6 }, hand);
    return svg;
  }

  // The Great Machine, v1: a gear for each district round the Heartspring.
  // A district's gear turns once it is awake; the Heartspring lights when
  // all of them do.
  function machine(svg, data, actId) {
    const g = make("g", { class: "fcd-machine" }, svg);
    make("circle", { class: "fcd-plate", r: 74 }, g);
    curios(g, data);
    for (const d of DISTRICTS) {
      const [x, y] = polar(48, (d.from + d.to) / 2);
      const on = awake(data, d.id);
      const gear = make("g", { class: `fcd-gear${on ? " is-awake" : ""}`, transform: `translate(${x.toFixed(2)} ${y.toFixed(2)})` }, g);
      const spin = make("g", { class: "fcd-gear__spin" }, gear);
      make("path", { class: "fcd-gear__teeth", d: gearPath(12, 14, 18) }, spin);
      make("circle", { class: "fcd-gear__hub", r: 5 }, spin);
      make("path", { class: "fcd-gear__spoke", d: "M0 -12V12M-12 0H12" }, spin);
    }
    const all = DISTRICTS.every((d) => awake(data, d.id));
    const hours = storyDone(progressOf(data));
    const heart = make("g", { class: `fcd-heart${all ? " is-awake" : ""}${hours ? " is-open" : ""}${actId === "hours" ? " is-current" : ""}` }, g);
    make("circle", { class: "fcd-heart__case", r: 22 }, heart);
    let p = "M0 0";
    for (let t = 0; t <= 4 * Math.PI * 2; t += 0.3) p += `L${(1.6 * t * Math.cos(t) / 2.4).toFixed(2)} ${(1.6 * t * Math.sin(t) / 2.4).toFixed(2)}`;
    make("path", { class: "fcd-heart__spring", d: p }, heart);
    if (hours) {
      // Once the story is told, the Heartspring opens the Hours.
      heart.setAttribute("role", "button");
      heart.setAttribute("tabindex", "0");
      heart.setAttribute("aria-label", "The Hours");
      const pick = () => { state.act = "hours"; state.job = null; render(); body.querySelector("#fold-camp-act")?.scrollIntoView({ block: "start", behavior: "smooth" }); };
      heart.addEventListener("click", pick);
      heart.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
      make("circle", { class: "fcd-heart__hit", r: 26 }, heart);
    }
  }

  // The Curios on the Great Machine (1.25.0), each once it is earned.
  function curios(g, data) {
    const have = new Set(curiosEarned(progressOf(data)));
    const at = (hour, r) => polar(r, hour).map((v) => v.toFixed(2)).join(" ");
    if (have.has("bells")) {
      const bells = make("g", { class: "fcd-curio fcd-curio--bells" }, g);
      for (let h = 0; h < 12; h++) make("path", { class: "fcd-bell", transform: `translate(${at(h + 0.5, 88)})`, d: "M-3 2.5C-3 -1-2.2-3.4 0-3.4S3-1 3 2.5ZM-3.6 2.5H3.6M0 2.5V3.8" }, bells);
    }
    if (have.has("cuckoo")) {
      const c = make("g", { class: "fcd-curio fcd-curio--cuckoo", transform: `translate(${at(0, 86)})` }, g);
      make("path", { class: "fcd-curio__body", d: "M-8 7V-2L0 -9L8 -2V7Z" }, c);
      make("circle", { class: "fcd-curio__eye", cy: 0, r: 2.6 }, c);
    }
    if (have.has("moon")) {
      const m = make("g", { class: "fcd-curio fcd-curio--moon", transform: `translate(${at(3, 86)})` }, g);
      make("circle", { class: "fcd-curio__body", r: 7.5 }, m);
      make("path", { class: "fcd-curio__shade", d: "M0 -7.5A7.5 7.5 0 0 1 0 7.5A4.5 7.5 0 0 0 0 -7.5Z" }, m);
    }
    if (have.has("pendulum")) {
      const pd = make("g", { class: "fcd-curio fcd-curio--pendulum" }, g);
      const swing = make("g", { class: "fcd-pendulum" }, pd);
      make("path", { class: "fcd-pendulum__rod", d: "M0 22V84" }, swing);
      make("circle", { class: "fcd-curio__body", cy: 86, r: 6 }, swing);
    }
    if (have.has("orrery")) {
      const o = make("g", { class: "fcd-curio fcd-curio--orrery", transform: `translate(${at(9, 86)})` }, g);
      make("circle", { class: "fcd-orrery__ring", r: 8 }, o);
      make("circle", { class: "fcd-curio__body", r: 2.6 }, o);
      const turn = make("g", { class: "fcd-orrery__turn" }, o);
      make("circle", { class: "fcd-curio__eye", cx: 8, r: 1.8 }, turn);
      make("circle", { class: "fcd-curio__eye", cx: -5, cy: 5, r: 1.4 }, turn);
    }
    if (have.has("burin")) {
      const b = make("g", { class: "fcd-curio fcd-curio--burin" }, g);
      for (let k = 0; k < 24; k++) make("text", { class: "fcd-burin", transform: `translate(${at(k / 2 + 0.25, 70)})`, y: 1.8 }, b).textContent = "✦";
    }
  }

  // ---------- A district ----------

  function districtMap(data, act) {
    const map = MAPS[act.id];
    const prog = progressOf(data);
    const svg = make("svg", { class: "fcamp__map", viewBox: `0 0 320 ${map.h}`, role: "img", "aria-label": `Map of ${act.place}` });
    make("rect", { class: "fcm-bg", x: 0, y: 0, width: 320, height: map.h, rx: 14 }, svg);
    if (map.clock) {
      // The Hours: a clock face, ticks at each hour, the Heartspring at its heart.
      const [cx, cy, r] = map.clock;
      make("circle", { class: "fcm-clock", cx, cy, r: r + 22 }, svg);
      make("circle", { class: "fcm-clock__inner", cx, cy, r: r - 26 }, svg);
      const n = HOURS.filter((j) => done(progressOf(data)[j.id])).length;
      make("text", { class: "fcm-clock__label", x: cx, y: cy - 4 }, svg).textContent = "The Hours";
      make("text", { class: "fcm-clock__count", x: cx, y: cy + 14 }, svg).textContent = `${n} of ${HOURS.length}`;
    }
    const rails = make("g", { class: "fcm-rails" }, svg);
    for (const id of act.jobs) {
      for (const from of JOB[id].needs || []) {
        if (!map.at[from]) continue;
        const [x0, y0] = map.at[from];
        const [x1, y1] = map.at[id];
        const spur = !JOB[id].main;
        const lit = done(prog[from]);
        make("line", { class: `fcm-rail${spur ? " is-spur" : ""}${lit ? " is-lit" : ""}`, x1: x0, y1: y0, x2: x1, y2: y1 }, rails);
        // Rivets along the rail.
        const len = Math.hypot(x1 - x0, y1 - y0);
        for (let s = 18; s < len - 18; s += 16) make("circle", { class: "fcm-rivet", cx: x0 + ((x1 - x0) * s) / len, cy: y0 + ((y1 - y0) * s) / len, r: 1.6 }, rails);
      }
    }
    const next = nextJob(prog);
    for (const id of act.jobs) {
      const job = JOB[id];
      const [x, y] = map.at[id];
      const open = isOpen(id, prog);
      const stars = prog[id]?.stars || 0;
      const scene = job.type === "scene";
      const r = job.type === "grand" ? 27 : 20;
      const g = make("g", { class: `fcm-stop is-${job.type}${open ? " is-open" : " is-locked"}${stars ? " is-done" : ""}${id === next ? " is-next" : ""}${id === state.job ? " is-selected" : ""}`, transform: `translate(${x} ${y})` }, svg);
      if (id === next) make("circle", { class: "fcm-stop__beacon", r: r + 7 }, g);
      make("circle", { class: "fcm-stop__ring", r }, g);
      make("text", { class: "fcm-stop__mark", y: 6 }, g).textContent = open ? TYPES[job.type].mark : "·";
      if (scene) make("text", { class: `fcm-star${done(prog[id]) ? " is-got" : ""}`, y: r + 14 }, g).textContent = "✓";
      else for (let k = 0; k < 3; k++) make("text", { class: `fcm-star${k < stars ? " is-got" : ""}`, x: (k - 1) * 10, y: r + 14 }, g).textContent = "★";
      if (open) {
        g.setAttribute("role", "button");
        g.setAttribute("tabindex", "0");
        g.setAttribute("aria-label", scene ? `${job.name}, ${TYPES[job.type].name}, ${done(prog[id]) ? "chosen" : "not yet chosen"}` : `${job.name}, ${TYPES[job.type].name}, ${stars} of 3 stars`);
        const pick = () => { state.job = id; render(); body.querySelector("#fold-job-card")?.scrollIntoView({ block: "nearest", behavior: "smooth" }); };
        g.addEventListener("click", pick);
        g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
      }
    }
    return html("div", { class: "fcamp__mapwrap" }, [svg]);
  }

  function jobList(data, act) {
    const prog = progressOf(data);
    return html("ol", { class: "fcamp__jobs", "aria-label": `Jobs in ${act.place}` }, act.jobs.map((id) => {
      const job = JOB[id];
      const open = isOpen(id, prog);
      const stars = prog[id]?.stars || 0;
      return html("li", {}, [html("button", {
        type: "button", class: `fcamp__job${id === state.job ? " is-selected" : ""}${open ? "" : " is-locked"}`, disabled: !open, "aria-pressed": String(id === state.job),
        onclick: () => { state.job = id; render(); body.querySelector("#fold-job-card")?.focus(); },
      }, [
        html("span", { class: "fcamp__job-mark", "aria-hidden": "true", text: TYPES[job.type].mark }),
        html("span", { class: "fcamp__job-name", text: open ? `${job.hour ? `${ROMAN[job.hour % 12]} · ` : ""}${job.name}` : "Not yet" }),
        job.type === "scene"
          ? html("span", { class: "fcamp__job-stars", "aria-label": done(prog[id]) ? "chosen" : "not yet chosen", text: done(prog[id]) ? "✓" : "·" })
          : html("span", { class: "fcamp__job-stars", "aria-label": `${stars} of 3 stars${prog[id]?.master ? ", and its Masterwork star" : ""}`, text: "★".repeat(stars) + "☆".repeat(3 - stars) + (prog[id]?.master ? " ✪" : "") }),
      ])]);
    }));
  }

  function jobCard(data, id) {
    const job = JOB[id];
    if (!job) return null;
    if (job.type === "scene") return sceneCard(data, job);
    const got = progressOf(data)[id]?.got || [false, false, false];
    const master = masterworkOpen(progressOf(data));
    const atMaster = master && data.campaign.masterwork;
    const run = data.campaign.run;
    const under = run?.phase === "play" && run.plan.job === id ? run : null;
    const cp = under && data.campaign.checkpoint;
    const movement = cp && cp.turn > 1 && !under.plan.masterwork && movementStart(under.plan, under.turn) === cp.turn;
    const who = CAST[job.client];
    const stars = [`Finish the job`, ...job.stars.map((s) => s.text)];
    const t = job.plan.turns.length;
    const facts = [
      `${t} turns`,
      job.plan.budget ? `${job.plan.budget} changes in all` : null,
      job.plan.books?.length ? "an order book" : null,
      job.plan.features.some((f) => f.stall) ? "market stalls" : null,
      job.plan.turns.some((tt) => tt.goals.some((g) => g.rhythm)) ? "rhythms" : null,
      job.plan.prebuilt ? "a machine to mend" : null,
      job.plan.noExpand ? "no Expand" : null,
      job.plan.movements?.length > 1 ? `${job.plan.movements.length} movements` : null,
      job.plan.safe ? "Stability can't run out" : null,
      atMaster ? "at Masterwork" : null,
    ].filter(Boolean);
    const start = (opts) => {
      if (run?.phase === "play" && run.plan.job !== id && !confirm(`Leave ${JOB[run.plan.job].name}? Its turns so far will be lost.`)) return;
      if (opts.restart && under && !confirm("Start this job again from turn 1?")) return;
      const go = () => onPlay(id, opts);
      if (!data.campaign.seen.includes(`${id}:before`)) playScene(id, "before", go);
      else go();
    };
    return html("article", { class: "card fcamp__card", id: "fold-job-card", tabindex: "-1", "aria-labelledby": "fold-job-name" }, [
      html("p", { class: "fcamp__type", text: `${TYPES[job.type].mark} ${TYPES[job.type].name}${job.main ? "" : " · optional"}` }),
      html("h3", { class: "card__title", id: "fold-job-name", text: job.name }),
      html("p", { class: "fcamp__from", text: `From ${who.name} · ${who.role}` }),
      html("blockquote", { class: "fcamp__letter", text: job.letter }),
      html("p", { class: "card__text card__text--small", text: `${facts.join(" · ")}.` }),
      html("ul", { class: "fcamp__stars" }, [...stars.map((s, k) => html("li", { class: got[k] ? "is-got" : "" }, [
        html("span", { class: "fcamp__star", "aria-hidden": "true", text: got[k] ? "★" : "☆" }),
        html("span", { text: s }),
        got[k] ? html("span", { class: "visually-hidden", text: " (earned)" }) : null,
      ])), master ? masterLine(progressOf(data)[id]?.master) : null]),
      pageLine(data, id),
      html("div", { class: "button-row" }, [
        under ? button("Continue", () => start({ resume: true }), { primary: true }) : button(got[0] ? "Play again" : "Play", () => start({ restart: true }), { primary: true }),
        under ? button("Start again", () => start({ restart: true })) : null,
        movement ? button("Begin this movement again", () => start({ movement: true })) : null,
      ]),
    ]);
  }

  // The Choice (1.24.0): a Scene with no board. Hear them out, then choose
  // who keeps the Heartspring's key; the choice can be changed later, and
  // the ending follows it.
  function sceneCard(data, job) {
    const who = CAST[job.client];
    const chosen = data.campaign.choice;
    const heard = data.campaign.seen.includes(`${job.id}:before`);
    const choose = (id) => {
      const d = loadFold();
      if (d.campaign.choice === id) return;
      saveFold({ ...d, campaign: { ...d.campaign, choice: id } });
      render();
    };
    return html("article", { class: "card fcamp__card", id: "fold-job-card", tabindex: "-1", "aria-labelledby": "fold-job-name" }, [
      html("p", { class: "fcamp__type", text: `${TYPES[job.type].mark} ${TYPES[job.type].name}` }),
      html("h3", { class: "card__title", id: "fold-job-name", text: job.name }),
      html("p", { class: "fcamp__from", text: `From ${who.name} · ${who.role}` }),
      html("blockquote", { class: "fcamp__letter", text: job.letter }),
      heard
        ? html("fieldset", { class: "fcamp__choice", id: "fold-choice" }, [
          html("legend", { class: "fcamp__choice-q", text: job.choice.prompt }),
          ...job.choice.options.map((o) => html("button", {
            type: "button", class: `fcamp__option${chosen === o.id ? " is-chosen" : ""}`, "aria-pressed": String(chosen === o.id), "data-choice": o.id,
            onclick: () => choose(o.id),
          }, [html("span", { class: "fcamp__option-name", text: o.name }), html("span", { class: "fcamp__option-text", text: o.text })])),
          html("p", { class: "card__text card__text--small", text: chosen ? "You can change your mind later: the ending follows whatever you chose last." : "No board and no stars: only a choice." }),
        ])
        : html("div", { class: "button-row" }, [button("Hear them out", () => playScene(job.id, "before", () => render()), { primary: true })]),
    ]);
  }

  // Coilhaven Keeps Time (1.24.0): once the Heartspring is folded, the
  // ending for the choice made, to hear again.
  function epilogueCard(data) {
    const grand = JOBS.find((j) => j.endings);
    const pick = JOBS.find((j) => j.choice)?.choice.options.find((o) => o.id === data.campaign.choice);
    if (!grand || state.act !== grand.act || !(progressOf(data)[grand.id]?.stars >= 1) || !pick) return null;
    return html("div", { class: "card card--accent fcamp__epilogue", id: "fold-epilogue" }, [
      html("h3", { class: "card__title", text: "Coilhaven keeps time" }),
      html("p", { class: "card__text", text: `${pick.name} keeps the key. ${pick.text}` }),
      html("div", { class: "button-row" }, [button("Hear the ending again", () => playScene(grand.id, "after"))]),
    ]);
  }

  function assistCard(data) {
    const on = data.campaign.assist;
    return html("div", { class: "card fcamp__assist" }, [
      html("p", { class: "card__text card__text--small", text: "Assist: one more point of Stability in every job you start. It costs no star." }),
      html("div", { class: "lsheet__actions", role: "group", "aria-label": "Assist" }, [false, true].map((v) => html("button", {
        type: "button", class: "fchip", text: v ? "On" : "Off", "aria-pressed": String(on === v),
        onclick: () => { onAssist(v); render(); },
      }))),
    ]);
  }

  // Masterwork (1.25.0): its own engraved star for each job, once the story is told.
  function masterLine(got) {
    return html("li", { class: `fcamp__master${got ? " is-got" : ""}` }, [
      html("span", { class: "fcamp__star", "aria-hidden": "true", text: got ? "✪" : "○" }),
      html("span", { text: "Masterwork: every star at once" }),
      got ? html("span", { class: "visually-hidden", text: " (engraved)" }) : null,
    ]);
  }

  // The Ledger (1.26.0): the page a job holds, and an act's pages.
  function pageLine(data, id) {
    const page = PAGE_OF[id];
    if (!page) return null;
    const found = pageFound(page, progressOf(data));
    return html("p", { class: `fcamp__page${found ? " is-found" : ""}` }, [
      html("span", { class: "fcamp__page-mark", "aria-hidden": "true", text: "❡ " }),
      html("span", { text: found ? `Its Ledger page: ${page.title}.` : `It holds a Ledger page, for ${page.needs === 3 ? "all three stars" : "finishing it"}.` }),
    ]);
  }

  function ledgerCard(data, act) {
    const pages = LEDGER.filter((p) => p.act === act.id);
    if (!pages.length) return null;
    const prog = progressOf(data);
    return html("div", { class: "card fcamp__ledger", id: "fold-ledger-act" }, [
      html("h3", { class: "card__title", text: `The Ledger · ${pages.filter((p) => pageFound(p, prog)).length} of ${pages.length} here` }),
      html("p", { class: "card__text card__text--small", text: `Master Vance's pages from ${inPlace(act.place)}: three from its side jobs, and one from its Grand Work at three stars. All ${LEDGER.length} are in the Journal.` }),
      ledgerList(pages, prog),
    ]);
  }

  function masterworkCard(data) {
    if (!masterworkOpen(progressOf(data))) return null;
    const on = data.campaign.masterwork;
    const set = (v) => {
      const d = loadFold();
      saveFold({ ...d, campaign: { ...d.campaign, masterwork: v } });
      render();
    };
    return html("div", { class: "card fcamp__assist fcamp__masterwork", id: "fold-masterwork" }, [
      html("p", { class: "card__text card__text--small", text: "Masterwork: every job you start has one less Stability and no assist, and a Grand Work can't be begun again from a movement. Earn every star at once and its Masterwork star is engraved ✪." }),
      html("div", { class: "lsheet__actions", role: "group", "aria-label": "Masterwork" }, [false, true].map((v) => html("button", {
        type: "button", class: "fchip", text: v ? "On" : "Off", "aria-pressed": String(on === v),
        onclick: () => set(v),
      }))),
    ]);
  }

  // The Curios (1.25.0): what the stars have earned, and the board's looks.
  function curiosCard(data) {
    const prog = progressOf(data);
    const have = new Set(curiosEarned(prog));
    const look = lookOf(data.campaign.look, prog);
    const choose = (kind, id) => {
      const d = loadFold();
      saveFold({ ...d, campaign: { ...d.campaign, look: { ...d.campaign.look, [kind]: id } } });
      onLook();
      render();
    };
    return html("div", { class: "card fcamp__curios", id: "fold-curios" }, [
      html("h3", { class: "card__title", text: `Curios · ${have.size} of ${CURIOS.length}` }),
      html("p", { class: "card__text card__text--small", text: "Rewards for stars, for show: they add no power. Some sit on the Great Machine; the rest change how the board looks." }),
      html("ul", { class: "fcamp__curiolist" }, CURIOS.map((c) => html("li", { class: have.has(c.id) ? "is-got" : "" }, [
        html("span", { class: "fcamp__curio-mark", "aria-hidden": "true", text: have.has(c.id) ? "✦" : "·" }),
        html("span", { class: "fcamp__curio-name", text: have.has(c.id) ? c.name : "Not yet" }),
        html("span", { class: "fcamp__curio-text", text: have.has(c.id) ? c.text : `For ${curioNeeds(c)}.` }),
      ]))),
      ...Object.entries(LOOKS).map(([kind, l]) => {
        const opts = l.options.filter(([id], k) => k === 0 || have.has(id));
        if (opts.length < 2) return null;
        return html("div", { class: "fcamp__look" }, [
          html("p", { class: "fcamp__look-name", text: l.name }),
          html("div", { class: "lsheet__actions", role: "group", "aria-label": l.name }, opts.map(([id, name]) => html("button", {
            type: "button", class: "fchip", text: name, "aria-pressed": String(look[kind] === id), "data-look": `${kind}:${id}`,
            onclick: () => choose(kind, id),
          }))),
        ]);
      }),
    ]);
  }

  // ---------- Scenes ----------

  function markSeen(key) {
    const d = loadFold();
    if (d.campaign.seen.includes(key)) return;
    saveFold({ ...d, campaign: { ...d.campaign, seen: [...d.campaign.seen, key] } });
  }

  // A scene: each line in turn, a tap to go on, Skip to end it. Seen once.
  function playScene(id, which, done = () => {}) {
    // The Heartspring's closing scene goes on into the ending for the choice made.
    const job = JOB[id];
    const lines = which === "after" && job.endings ? [...job.after, ...(job.endings[loadFold().campaign.choice] || [])] : job[which];
    const key = `${id}:${which}`;
    let k = 0;
    const back = document.activeElement;
    const end = () => {
      scene.hidden = true;
      scene.replaceChildren();
      markSeen(key);
      document.removeEventListener("keydown", onKey, true);
      if (back?.isConnected) back.focus();
      done();
      if (which === "after") render();
    };
    const onKey = (e) => {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); end(); }
    };
    const show = () => {
      const [who, line] = lines[k];
      const c = CAST[who];
      const cameo = make("svg", { class: `fscene__cameo is-${who}`, viewBox: "-40 -40 80 80", "aria-hidden": "true" });
      make("circle", { class: "fscene__frame", r: 37 }, cameo);
      make("circle", { class: "fscene__bg", r: 32 }, cameo);
      make("path", { class: "fscene__who", d: "M-22 32C-22 14-12 6 0 6S22 14 22 32ZM0 2a13 14 0 1 1 0-28a13 14 0 1 1 0 28Z" }, cameo);
      const last = k === lines.length - 1;
      const next = html("button", { type: "button", class: "button", id: "fold-scene-next", text: last ? (which === "before" ? "Begin" : "Close") : "Next" , onclick: (e) => { e.stopPropagation(); advance(); } });
      scene.replaceChildren(html("div", { class: "fscene__card", onclick: advance }, [
        cameo,
        html("p", { class: "fscene__name", id: "fold-scene-name", text: c.name }),
        html("p", { class: "fscene__role", text: c.role }),
        html("p", { class: "fscene__line", text: line }),
        html("div", { class: "button-row fscene__actions" }, [
          next,
          last ? null : html("button", { type: "button", class: "button button--ghost", text: "Skip", onclick: (e) => { e.stopPropagation(); end(); } }),
        ]),
      ]));
      scene.querySelector("#fold-scene-next").focus();
    };
    const advance = () => {
      if (k < lines.length - 1) {
        k++;
        show();
      } else end();
    };
    scene.hidden = false;
    document.addEventListener("keydown", onKey, true);
    show();
  }

  return {
    render,
    show() {
      root.hidden = false;
      document.body.classList.add("in-game");
      render();
    },
    hide() {
      root.hidden = true;
      scene.hidden = true;
      scene.replaceChildren();
    },
    get open() { return !root.hidden; },
  };
}

// What the Fold home view says about the campaign.
// The Ledger's pages, to read (1.26.0): a found page opens to its text, and
// a missing one says where it is found, once that job is open.
// A place as it reads mid-sentence: "in the Steamworks".
const inPlace = (place) => place.replace(/^The /, "the ");
export function ledgerList(pages, progress) {
  return html("ul", { class: "fledger" }, pages.map((p) => {
    const job = JOB[p.job];
    const where = `${job.type === "duel" ? `the duel with ${job.name}` : job.name}${p.needs === 3 ? ", at three stars" : ""}`;
    if (!pageFound(p, progress)) {
      return html("li", { class: "fledger__page", "data-page": p.id }, [
        html("span", { class: "fledger__mark", "aria-hidden": "true", text: "·" }),
        html("span", { class: "fledger__missing", text: isOpen(p.job, progress) ? `Missing: found in ${where}.` : `Missing: somewhere in ${inPlace(ACT[p.act].place)}.` }),
      ]);
    }
    return html("li", { class: "fledger__page is-found", "data-page": p.id }, [html("details", {}, [
      html("summary", {}, [
        html("span", { class: "fledger__mark", "aria-hidden": "true", text: "❡" }),
        html("strong", { text: p.title }),
      ]),
      html("p", { class: "fledger__text", text: p.text }),
      html("p", { class: "fledger__from", text: `Found in ${where}.` }),
    ])]);
  }));
}

export function campaignSummary(data) {
  const prog = campaignProgress(data.campaign);
  const stars = Object.values(prog).reduce((n, j) => n + j.stars, 0);
  const next = nextJob(prog);
  const finished = JOBS.filter((j) => done(prog[j.id])).length;
  return { stars, masters: tally(prog).masters, pages: pagesFound(prog).length, next: next ? JOB[next] : null, done: finished, total: JOBS.length };
}
