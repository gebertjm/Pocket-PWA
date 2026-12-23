// Fold on this device: the run under way, and the Journal of everything ever
// invented, which outlasts runs. Included in the backup file.
import { cleanRun } from "./sim.js";
import { JOB, JOBS, CHOICES, LOOKS as BOARD_LOOKS, LOOK_DEFAULT, planOf } from "./campaign.js";
import { RES, RES_IDS, WONDERS, WONDER_IDS } from "./content.js";
import { ROUTE_IDS } from "./coach.js";

export const FOLD_KEY = "pocket-fold-v1";
const PART_KINDS = new Set(["binder", "tuner", "splitter", "synchronizer", "relay", "fold"]);

// `coach` (1.27.0) is the way through the tutorial the coach follows
// (coach.js), or null when it isn't following one.
const empty = () => ({ run: null, journal: [], runs: 0, wins: 0, history: [], daily: {}, look: "engineering", style: "springworks", campaign: emptyCampaign(), coach: null });

// The campaign (1.20.0): each job's stars (the best it has had, each star
// kept once earned), the job under way in its own slot, so a run of the
// roguelite is never lost to it, the start of the Grand Work's movement
// under way, the scenes seen, and whether the assist is on. The Belltower
// (1.24.0) adds `choice`: who keeps the Heartspring's key (The Choice's
// answer, null until it is made), which picks the ending. The post-game
// (1.25.0) adds `master` on a job (its Masterwork star, engraved once
// earned), `masterwork` (whether jobs start at Masterwork) and `look` (the
// board's jewels, plate and lamp, from the Curios earned).
export const emptyCampaign = () => ({ jobs: {}, run: null, checkpoint: null, seen: [], assist: false, choice: null, masterwork: false, look: { ...LOOK_DEFAULT } });
const SCENE = /^[a-z0-9]+:(before|after)$/;
export function cleanCampaign(raw) {
  const input = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const out = emptyCampaign();
  const jobs = input.jobs && typeof input.jobs === "object" ? input.jobs : {};
  for (const j of JOBS) {
    const r = jobs[j.id];
    if (!j.plan || !r || !Array.isArray(r.got)) continue; // a Scene has no stars
    const got = [0, 1, 2].map((i) => r.got[i] === true);
    if (!got[0]) continue; // a star is earned by finishing
    out.jobs[j.id] = { got, stars: got.filter(Boolean).length, plays: Number.isInteger(r.plays) && r.plays > 0 ? Math.min(r.plays, 9999) : 1, ...(r.master === true ? { master: true } : {}) };
  }
  const run = cleanRun(input.run, planOf);
  out.run = run && run.plan.kind === "campaign" ? run : null;
  const cp = out.run ? cleanRun(input.checkpoint, planOf) : null;
  out.checkpoint = cp && cp.plan.job === out.run.plan.job && cp.turn <= out.run.turn ? cp : null;
  out.seen = (Array.isArray(input.seen) ? input.seen : []).filter((k, i, a) => typeof k === "string" && SCENE.test(k) && JOB[k.split(":")[0]] && a.indexOf(k) === i);
  out.assist = input.assist === true;
  out.choice = CHOICES.includes(input.choice) ? input.choice : null;
  out.masterwork = input.masterwork === true;
  const look = input.look && typeof input.look === "object" ? input.look : {};
  for (const [k, v] of Object.entries(BOARD_LOOKS)) if (v.options.some(([id]) => id === look[k])) out.look[k] = look[k];
  return out;
}

// A finished job's stars, kept with the best it had: each star stays once
// it is earned, even if a later play misses it. So does its Masterwork star.
export function recordJob(campaign, id, stars, master = false) {
  const had = campaign.jobs[id];
  const got = [0, 1, 2].map((i) => Boolean(stars[i] || had?.got[i]));
  if (!got[0]) return campaign;
  const engraved = Boolean(master || had?.master);
  return { ...campaign, jobs: { ...campaign.jobs, [id]: { got, stars: got.filter(Boolean).length, plays: (had?.plays || 0) + 1, ...(engraved ? { master: true } : {}) } } };
}
// The board's style (1.19.0): Springworks (the clockwork) or Plain. The
// Regulator (1.25.0) is Springworks in night-blue steel and gold, with the
// Heartspring turning behind the board; it opens once the story is told.
export const STYLES = Object.freeze({ springworks: "Springworks", regulator: "Regulator", plain: "Plain" });
export const STYLE_LOCKED = Object.freeze({ regulator: "Opens once the story is told." });
const LOOKS = new Set(["engineering", "laws"]);
export const HISTORY_MAX = 12;
export const DAILY_MAX = 60;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

function cleanAmounts(m) {
  return Object.fromEntries(RES_IDS.filter((r) => Number.isInteger(m?.[r]) && m[r] > 0 && m[r] < 100).map((r) => [r, m[r]]));
}

// A Journal entry: { key, name, in, out, parts: [{ kind, sub? }], links, run, turn },
// where `sub` is the key of the entry a folded part came from.
function cleanEntry(e) {
  if (!e || typeof e.key !== "string" || typeof e.name !== "string" || !Array.isArray(e.parts)) return null;
  const entry = {
    key: e.key.slice(0, 400),
    name: e.name.slice(0, 40),
    in: cleanAmounts(e.in),
    out: cleanAmounts(e.out),
    parts: e.parts.filter((p) => p && PART_KINDS.has(p.kind))
      .map((p) => (p.kind === "fold" && typeof p.sub === "string" ? { kind: "fold", sub: p.sub.slice(0, 400) } : { kind: p.kind })),
    links: Array.isArray(e.links) ? e.links.filter((l) => Array.isArray(l) && l.length === 2 && l.every(Number.isInteger)) : [],
    ...(e.loop === true ? { loop: true } : {}),
    ...(Array.isArray(e.wonders) && e.wonders.some((w) => WONDERS[w]) ? { wonders: WONDER_IDS.filter((w) => e.wonders.includes(w)) } : {}),
    run: Number.isInteger(e.run) && e.run > 0 ? e.run : 1,
    ...(typeof e.where === "string" ? { where: e.where.slice(0, 20) } : {}),
    turn: Number.isInteger(e.turn) && e.turn > 0 ? e.turn : 1,
  };
  return Object.keys(entry.in).length && Object.keys(entry.out).length ? entry : null;
}

export function sanitizeFold(raw) {
  const input = raw && typeof raw === "object" ? raw : {};
  const out = empty();
  out.run = cleanRun(input.run);
  const seen = new Set();
  for (const e of Array.isArray(input.journal) ? input.journal : []) {
    const entry = cleanEntry(e);
    if (entry && !seen.has(entry.key)) {
      seen.add(entry.key);
      out.journal.push(entry);
    }
  }
  out.runs = Number.isInteger(input.runs) && input.runs >= 0 ? input.runs : 0;
  out.wins = Number.isInteger(input.wins) && input.wins >= 0 ? Math.min(input.wins, out.runs) : 0;
  out.history = (Array.isArray(input.history) ? input.history : []).map(cleanRecord).filter(Boolean).slice(0, HISTORY_MAX);
  if (LOOKS.has(input.look)) out.look = input.look;
  if (Object.hasOwn(STYLES, input.style)) out.style = input.style;
  out.campaign = cleanCampaign(input.campaign);
  if (ROUTE_IDS.includes(input.coach)) out.coach = input.coach;
  const days = input.daily && typeof input.daily === "object" && !Array.isArray(input.daily) ? input.daily : {};
  const kept = Object.keys(days).filter((d) => DAY.test(d) && ["won", "lost"].includes(days[d]?.result)).sort().reverse().slice(0, DAILY_MAX);
  for (const day of kept) {
    const r = days[day];
    out.daily[day] = { result: r.result, turn: count(r.turn, 20), met: count(r.met, 999), goals: count(r.goals, 999), insight: count(r.insight, 9999) };
  }
  return out;
}

export function loadFold() {
  try {
    return sanitizeFold(JSON.parse(localStorage.getItem(FOLD_KEY)));
  } catch {
    return empty();
  }
}

export function saveFold(data) {
  const clean = sanitizeFold(data);
  try {
    localStorage.setItem(FOLD_KEY, JSON.stringify(clean));
  } catch {
    // Storage full or blocked: the run lasts until the page closes.
  }
  return clean;
}

export function clearFold() {
  try {
    localStorage.removeItem(FOLD_KEY);
  } catch {
    // Nothing to clear.
  }
}

// What an invention is, independent of the run it was made in: its recipe
// and its parts, with folded parts described the same way, all the way down.
export function inventionKey(run, inv) {
  const part = (p) => (p.kind === "fold" ? `[${inventionKey(run, run.inventions.find((i) => i.id === p.inv) || { in: {}, out: {}, parts: [] })}]` : p.kind);
  const side = (m) => RES_IDS.filter((r) => m[r]).map((r) => `${m[r]}${r}`).join("+");
  return `${side(inv.in)}>${side(inv.out)}:${inv.parts.map(part).join(",")}${inv.loop ? "|loop" : ""}`;
}

// Write an invention into the Journal the first time it is made. Returns the
// Journal and whether this was a new discovery.
export function recordDiscovery(journal, run, inv, runNo) {
  const key = inventionKey(run, inv);
  const had = journal.find((e) => e.key === key);
  if (had) {
    // Known already: it may have earned a Wonder this time (1.18.0).
    const more = (inv.wonders || []).filter((w) => !had.wonders?.includes(w));
    if (!more.length) return { journal, isNew: false };
    const wonders = WONDER_IDS.filter((w) => had.wonders?.includes(w) || more.includes(w));
    return { journal: journal.map((e) => (e === had ? { ...e, wonders } : e)), isNew: false };
  }
  const entry = {
    key,
    name: inv.name,
    in: inv.in,
    out: inv.out,
    parts: inv.parts.map((p) => {
      if (p.kind !== "fold") return { kind: p.kind };
      const sub = run.inventions.find((i) => i.id === p.inv);
      return sub ? { kind: "fold", sub: inventionKey(run, sub) } : { kind: "fold" };
    }),
    links: inv.links,
    ...(inv.loop ? { loop: true } : {}),
    ...(inv.wonders?.length ? { wonders: [...inv.wonders] } : {}),
    run: runNo,
    turn: inv.turn,
  };
  return { journal: [...journal, entry], isNew: true };
}

// Rename a Journal entry (1.17.0): the name a player gave it.
export function renameDiscovery(journal, key, name) {
  return journal.map((e) => (e.key === key ? { ...e, name } : e));
}

// The Wonders the Journal holds, in their order.
export const wondersFound = (journal) => WONDER_IDS.filter((w) => journal.some((e) => e.wonders?.includes(w)));

export const resName = (r) => RES[r]?.name || r;

// A finished (or abandoned) run, newest first in `history`:
// { kind, seed, length, result, turn, met, goals, insight, inventions }.
const count = (v, hi) => (Number.isInteger(v) && v >= 0 && v <= hi ? v : 0);
function cleanRecord(r) {
  if (!r || !["tutorial", "seeded"].includes(r.kind) || !["won", "lost", "abandoned"].includes(r.result)) return null;
  return {
    kind: r.kind,
    seed: r.kind === "seeded" && Number.isInteger(r.seed) && r.seed >= 0 ? r.seed : null,
    length: count(r.length, 20),
    result: r.result,
    turn: count(r.turn, 20),
    met: count(r.met, 999),
    goals: count(r.goals, 999),
    insight: count(r.insight, 9999),
    inventions: (Array.isArray(r.inventions) ? r.inventions : []).filter((n) => typeof n === "string").map((n) => n.slice(0, 40)).slice(0, 20),
    ...(r.kind === "seeded" && typeof r.daily === "string" && DAY.test(r.daily) ? { daily: r.daily } : {}),
  };
}

// Summarise a run for the history.
export function runRecord(run, result) {
  const goals = run.log.reduce((n, e) => n + e.met.length, 0);
  const met = run.log.reduce((n, e) => n + e.met.filter(Boolean).length, 0);
  return cleanRecord({
    kind: run.plan.kind,
    seed: run.plan.seed,
    length: run.plan.turns.length,
    result,
    turn: run.log.length,
    met,
    goals,
    insight: run.insight,
    inventions: run.inventions.map((i) => i.name),
    daily: run.plan.daily,
  });
}

// A finished run goes into the history; a daily run's first finish (won
// or lost; giving up doesn't count) is also that day's result, which
// playing it again never changes.
export function addRecord(data, run, result) {
  const rec = runRecord(run, result);
  const daily = { ...(data.daily || {}) };
  if (rec.daily && result !== "abandoned" && !daily[rec.daily]) {
    daily[rec.daily] = { result, turn: rec.turn, met: rec.met, goals: rec.goals, insight: rec.insight };
  }
  return { ...data, history: [rec, ...(data.history || [])].slice(0, HISTORY_MAX), daily };
}

// The day before a "YYYY-MM-DD" day, by the calendar (not the clock).
export function dayBefore(day) {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10);
}

// Daily runs won in a row, up to today: today counts once won, and a
// streak still standing from yesterday isn't broken until today ends.
export function dailyStreak(daily, today) {
  let day = daily?.[today]?.result === "won" ? today : dayBefore(today);
  let n = 0;
  while (daily?.[day]?.result === "won") {
    n++;
    day = dayBefore(day);
  }
  return n;
}
