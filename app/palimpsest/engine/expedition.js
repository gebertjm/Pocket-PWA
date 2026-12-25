// An expedition: newExpedition makes one, apply(content, run, action) gives the
// next, and the can-functions say why not (null means yes). A run is plain data
// and is never changed in place.
//
// Actions:
//   { type: "lay", slot, at, turn }        a plate from the tray, by position
//   { type: "slip", department | number }  a requisition slip
//   { type: "change" }                     a new tray
//   { type: "cut", at, side }              a doorway cut in a plain wall
import { conditions, works } from "./conditions.js";
import { fill, find, newCabinet, sendBack, slide, traySize } from "./cabinet.js";
import { SIDES, beyond, cellName, doorways, fits, hasOpening, inside, layout, misfits, opposite, parseCell, reachable, stand } from "./grid.js";
import { cleanBeginning, entryOf } from "./ink.js";
import { cleanSeed, stream } from "./rng.js";

export const VERSION = 1;

// `from` is what lasts from earlier expeditions: see beginning() in ink.js.
export function newExpedition(content, { seed, number = 1, from: given = null }) {
  const { rules, start, sheet } = content;
  const from = cleanBeginning(content, given);
  const pinned = from.pins.map((id) => entryOf(content, id));
  const gift = (what) => from.gifts.reduce((n, id) => n + (content.gifts[id][what] || 0), 0);
  return {
    v: VERSION,
    content: content.version,
    seed,
    number,
    from,
    sheets: { [sheet]: [start, ...pinned].map(({ plate, at, turn }) => ({ plate, at: [...at], turn })) },
    coherence: rules.coherence + gift("coherence"),
    slips: rules.slips + gift("slips"),
    ...newCabinet(content, stream(seed, "cabinet"), { standing: pinned.map((p) => p.plate), sure: from.sure }),
    used: { cut: null },
    log: [],
  };
}

// ---------- What can be worked out ----------

export const sheetOf = (content, run) => run.sheets[content.sheet];

const plans = new WeakMap();
// Everything worked out from the layout, kept while the run is.
export function look(content, run) {
  if (!plans.has(run)) {
    const plan = layout(content, sheetOf(content, run), run.used.cut);
    plans.set(run, { ...plan, now: conditions(content, plan), reach: reachable(plan), doorways: doorways(content, plan) });
  }
  return plans.get(run);
}

export const priceOf = (content, room, wrong) => room.cells.length + content.rules.misfit * wrong.length;

// A room as it would stand, with its cost and misfits.
export function preview(content, run, room) {
  const wrong = misfits(content, look(content, run), room);
  return { ...room, misfits: wrong, cost: priceOf(content, room, wrong) };
}

// Every way a plate can stand, at one doorway cell or (with none given) at all.
export function placements(content, run, plate, cell = null) {
  const plan = look(content, run);
  const at = cell ? plan.doorways.filter((d) => cellName(d.at) === cellName(cell)) : plan.doorways;
  return fits(content, plan, plate, at).map((room) => preview(content, run, room));
}

// Every legal lay, one entry for each different result.
export function options(content, run) {
  const out = [];
  run.tray.forEach((plate, slot) => {
    for (const p of placements(content, run, plate)) if (p.cost <= run.coherence) out.push({ type: "lay", slot, ...p });
  });
  return out;
}

const nothingFits = (content, run) => run.tray.every((plate) => !placements(content, run, plate).length);

export const changeCost = (content, run) => (nothingFits(content, run) ? 0 : content.rules.change);

// Plain walls of rooms you can reach, onto empty ground: { at, side }.
export function cuttable(content, run) {
  const plan = look(content, run);
  const out = [];
  for (const room of plan.reach) for (const at of room.cells) for (const side of SIDES) {
    const cell = beyond(at, side);
    if (inside(content, cell) && !plan.on(cell) && !hasOpening(room.doors, at, side) && !hasOpening(room.windows, at, side)) out.push({ at, side });
  }
  return out;
}

export function goals(content, run) {
  const plan = look(content, run);
  return content.goals.map((goal) => {
    let met = false;
    if (goal.works) met = [...plan.reach].some((r) => r.plate === goal.works && works(content, plan.now, r));
    if (goal.opens) {
      const { at, side } = goal.opens;
      const far = beyond(at, side);
      met = [...plan.reach].some((r) => hasOpening(r.doors, at, side) || hasOpening(r.doors, far, opposite(side)));
    }
    return { ...goal, met };
  });
}

// ---------- Actions ----------

const isCell = (at) => Array.isArray(at) && at.length === 2 && at.every(Number.isInteger);

export function canLay(content, run, { slot, at, turn }) {
  const plate = run.tray[slot];
  if (!plate) return "That plate isn't in the tray.";
  if (!isCell(at) || ![0, 1, 2, 3].includes(turn)) return "It doesn't fit there.";
  // Compared by its doors: a Crossing looks the same whichever way it's turned.
  const doors = (room) => room.doors.map((d) => cellName(d.at) + d.side).sort().join();
  const want = doors(stand(content, { plate, at, turn }));
  const fit = placements(content, run, plate).find((p) => String(p.at) === String(at) && doors(p) === want);
  if (!fit) return "It doesn't fit there.";
  if (fit.cost > run.coherence) return `That costs ${fit.cost} and you have ${run.coherence}.`;
  return null;
}

export function canSlip(content, run, { department, number }) {
  if (run.slips < 1) return "You have no slips.";
  if (department ? !content.departments[department] : !number) return "Write a department or a number.";
  if (find(content, run.cabinet, { department, number }) >= 0) return null;
  return department ? `Nothing from ${content.departments[department]} is left in the cabinet.` : "The cabinet has no plate with that number.";
}

export function canChange(content, run) {
  if (!run.cabinet.length) return "The cabinet is empty.";
  if (!look(content, run).doorways.length) return "There is no open doorway to lay from.";
  if (changeCost(content, run) > run.coherence) return "You have no coherence left.";
  return null;
}

export function canCut(content, run, place = null) {
  if (run.used.cut) return "You have already cut a doorway.";
  if (run.coherence < content.rules.cut) return `Cutting a doorway costs ${content.rules.cut}.`;
  const all = cuttable(content, run);
  if (!all.length) return "There is no wall to cut.";
  if (place && !all.some((w) => isCell(place.at) && w.side === place.side && cellName(w.at) === cellName(place.at))) return "You can't cut there.";
  return null;
}

const CAN = { lay: canLay, slip: canSlip, change: canChange, cut: canCut };
export const can = (content, run, action) => (CAN[action.type] ? CAN[action.type](content, run, action) : "Unknown action.");

export function apply(content, run, action) {
  const no = can(content, run, action);
  if (no) throw new Error(no);
  const log = [...run.log, writeAction(run, action)];
  const { rules } = content;
  if (action.type === "lay") {
    const { slot, at, turn } = action;
    const plate = run.tray[slot];
    const { cost } = preview(content, run, stand(content, { plate, at, turn }));
    const gain = content.plates[plate].onLay || {};
    const next = {
      ...run,
      sheets: { ...run.sheets, [content.sheet]: [...sheetOf(content, run), { plate, at: [...at], turn }] },
      coherence: run.coherence - cost + (gain.coherence || 0),
      slips: run.slips + (gain.slips || 0),
      log,
    };
    const left = slide({ tray: run.tray.filter((_, i) => i !== slot), cabinet: run.cabinet });
    return { ...next, ...fill(traySize(content, look(content, next)), left) };
  }
  if (action.type === "slip") {
    const k = find(content, run.cabinet, action);
    return { ...run, slips: run.slips - 1, tray: [...run.tray, run.cabinet[k]], cabinet: run.cabinet.filter((_, i) => i !== k), log };
  }
  if (action.type === "change") {
    return { ...run, coherence: run.coherence - changeCost(content, run), ...fill(traySize(content, look(content, run)), sendBack(run)), log };
  }
  return { ...run, coherence: run.coherence - rules.cut, used: { ...run.used, cut: { at: [...action.at], side: action.side } }, log };
}

// Nothing more can be done but look around and leave.
export function finished(content, run) {
  if (options(content, run).length) return false;
  const slips = run.slips > 0 && run.cabinet.some((plate) => placements(content, run, plate).some((p) => p.cost <= run.coherence));
  if (slips) return false;
  if (!canCut(content, run)) return false;
  if (canChange(content, run)) return true;
  const after = run.coherence - changeCost(content, run);
  return !run.cabinet.some((plate) => placements(content, run, plate).some((p) => p.cost <= after));
}

// ---------- The log ----------
// "lay 2 darkroom D1 2", "slip works", "slip #XIII", "change", "cut B3 N".
// It replays an expedition from its seed.

export function writeAction(run, a) {
  if (a.type === "lay") return `lay ${a.slot} ${run.tray[a.slot]} ${cellName(a.at)} ${a.turn}`;
  if (a.type === "slip") return `slip ${a.department || `#${a.number}`}`;
  if (a.type === "cut") return `cut ${cellName(a.at)} ${a.side}`;
  return a.type;
}

export function readAction(text) {
  const [type, ...w] = String(text).trim().split(/\s+/);
  if (type === "lay" && w.length === 4 && parseCell(w[2])) return { type, slot: Number(w[0]), at: parseCell(w[2]), turn: Number(w[3]) };
  if (type === "slip" && w.length === 1) return w[0][0] === "#" ? { type, number: w[0].slice(1) } : { type, department: w[0] };
  if (type === "cut" && w.length === 2 && parseCell(w[0])) return { type, at: parseCell(w[0]), side: w[1] };
  if (type === "change" && !w.length) return { type };
  return null;
}

export function replay(content, { seed, number, from }, log) {
  return log.reduce((run, line) => {
    const action = readAction(line);
    if (!action) throw new Error(`Can't read "${line}".`);
    return apply(content, run, action);
  }, newExpedition(content, { seed, number, from }));
}

// ---------- Reading a saved run ----------

// A clean copy of a saved run, or null if it can't be played: every room must
// stand, and every plate must be somewhere exactly once.
export function checkRun(content, raw) {
  try {
    const seed = cleanSeed(raw.seed);
    const whole = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
    if (raw.v !== VERSION || !seed || !whole(raw.number, 1e6) || !whole(raw.coherence, 999) || !whole(raw.slips, 99)) return null;
    const known = (list) => list.every((id) => content.plates[id]);
    if (!known(raw.tray) || !known(raw.cabinet)) return null;
    const sheet = checkSheet(content, raw.sheets[content.sheet]);
    if (!sheet) return null;
    const have = [...raw.tray, ...raw.cabinet, ...sheet.slice(1).map((r) => r.plate)].sort().join();
    const want = Object.entries(content.plates).flatMap(([id, p]) => new Array(p.copies).fill(id)).sort().join();
    if (have !== want) return null;
    const plan = layout(content, sheet);
    const c = raw.used?.cut;
    const cut = c && isCell(c.at) && SIDES.includes(c.side) && plan.on(c.at) ? { at: [...c.at], side: c.side } : null;
    return {
      v: VERSION, content: content.version, seed, number: raw.number, from: cleanBeginning(content, raw.from), sheets: { [content.sheet]: sheet },
      coherence: raw.coherence, slips: raw.slips, tray: [...raw.tray], cabinet: [...raw.cabinet], used: { cut },
      log: Array.isArray(raw.log) ? raw.log.filter((l) => typeof l === "string" && l.length < 60).slice(0, 200) : [],
    };
  } catch {
    return null;
  }
}

// A clean list of rooms that stand without overlapping, or null.
export function checkSheet(content, raw) {
  if (!Array.isArray(raw) || !raw.length || raw[0]?.plate !== content.start.plate) return null;
  const taken = new Set();
  const out = [];
  for (const entry of raw) {
    if (!content.plates[entry?.plate] || !isCell(entry.at) || ![0, 1, 2, 3].includes(entry.turn)) return null;
    const { cells } = stand(content, entry);
    for (const cell of cells) {
      if (!inside(content, cell) || taken.has(String(cell))) return null;
      taken.add(String(cell));
    }
    out.push({ plate: entry.plate, at: [...entry.at], turn: entry.turn });
  }
  return out;
}

