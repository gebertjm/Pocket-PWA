// An expedition: newExpedition makes one, apply(content, run, action) gives the
// next, and the can-functions say why not (null means yes). A run is plain data
// and is never changed in place.
//
// Actions:
//   { type: "lay", slot, at, turn }        a plate from the tray, by position
//   { type: "slip", department | number }  a requisition slip
//   { type: "change" }                     a new tray
//   { type: "cut", at, side }              a doorway cut in a plain wall
//   { type: "hold", slot }                 keep one tray plate back (or let it go)
//   { type: "withdraw", slot }             a tray plate out of the expedition
//   { type: "take", item }                 something picked up
//   { type: "use", puzzle, on }            something done to a puzzle; `on` is
//                                          "with <item>" to use what you carry
import { conditions } from "./conditions.js";
import { fill, find, leaving, newCabinet, sendBack, slide, traySize } from "./cabinet.js";
import { SIDES, beyond, cellName, doorways, fits, hasOpening, inside, layout, misfits, parseCell, reachable, signature, stand } from "./grid.js";
import { hidingPlaces } from "./history.js";
import { cleanBeginning, entryOf, inHand, restore } from "./ink.js";
import { isSolved, isState, startOf, stateOf, step } from "./puzzles.js";
import { cleanSeed, stream } from "./rng.js";
import { holds } from "./rules.js";

export const VERSION = 1;

// `from` is what lasts from earlier expeditions: see beginning() in ink.js.
export function newExpedition(content, { seed, number = 1, from: given = null }) {
  const { rules, start, sheet } = content;
  const from = cleanBeginning(content, given);
  const pinned = from.pins.map((id) => entryOf(content, id));
  // Rooms that stand for good once something is solved.
  const staying = from.solved.flatMap((id) => content.stays[id] || []).map((id) => entryOf(content, id));
  const gift = (what) => from.gifts.reduce((n, id) => n + (content.gifts[id][what] || 0), 0);
  return {
    v: VERSION,
    content: content.version,
    seed,
    number,
    from,
    sheets: { [sheet]: restore(content, [start, ...pinned, ...staying].map(({ plate, at, turn }) => ({ plate, at: [...at], turn }))) },
    coherence: rules.coherence + gift("coherence"),
    slips: rules.slips + gift("slips"),
    ...newCabinet(content, stream(seed, "cabinet"), { standing: pinned.map((p) => p.plate), sure: from.sure }),
    held: null,
    used: { cut: [] },
    pockets: [],
    tools: [...from.tools],
    tool: from.tool,
    ...(from.second ? { second: from.second } : {}),
    machines: {},
    log: [],
  };
}

// ---------- What can be worked out ----------

export const sheetOf = (content, run) => run.sheets[content.sheet];

// The conditions of a layout, given what this run has started.
export const conditionsOf = (content, run, plan) => conditions(content, plan, (plate) => { const { starter } = content.plates[plate]; return !starter || isSolved(content, run, starter); });

// What the tools you carry do: { hold }, { cut, cuts }, { withdraw } or
// { ahead }, or two of them together.
export const toolOf = (content, run) => Object.assign({}, ...inHand(run).map((id) => content.items[id]?.tool));
// The plates withdrawn so far, and how many more can be.
export const withdrawnOf = (run) => run.used.withdrawn || [];
export const stampsLeft = (content, run) => Math.max(0, (toolOf(content, run).withdraw || 0) - withdrawnOf(run).length);
// The next plates in the cabinet, for whoever has the card index.
export const ahead = (content, run) => run.cabinet.slice(0, toolOf(content, run).ahead || 0);
// What cutting a doorway costs, and how many there can be.
export function cutting(content, run) {
  const { cut = content.rules.cut, cuts = 1 } = toolOf(content, run);
  return { cost: cut, cuts };
}

// The plate that goes back to the cabinet when the one at `slot` is laid.
export function goesBack(run, slot) {
  const rest = run.tray.map((_, i) => i).filter((i) => i !== slot);
  return rest[leaving({ tray: rest, held: run.held === null || run.held === slot ? null : rest.indexOf(run.held) })] ?? null;
}

const plans = new WeakMap();
// Everything worked out from the layout, kept while the run is.
export function look(content, run) {
  if (!plans.has(run)) {
    const plan = layout(content, sheetOf(content, run), run.used.cut);
    plans.set(run, { ...plan, now: conditionsOf(content, run, plan), reach: reachable(plan), doorways: doorways(content, plan) });
  }
  return plans.get(run);
}

export const hidingOf = (content, run) => hidingPlaces(content, (id) => isSolved(content, run, id));

// Whether a condition holds (engine/rules.js). `lasting` is what the run itself
// doesn't know: { known, attested }, both sets of ids.
export function so(content, run, when, { known = new Set(), attested = new Set() } = {}) {
  return holds({ plan: look(content, run), pockets: [...run.pockets, ...run.tools], solved: (id) => isSolved(content, run, id), known, attested, hiding: hidingOf(content, run) }, when);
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

// ---------- Actions ----------

const isCell = (at) => Array.isArray(at) && at.length === 2 && at.every(Number.isInteger);

export function canLay(content, run, { slot, at, turn }) {
  const plate = run.tray[slot];
  if (!plate) return "That plate isn't in the tray.";
  if (!isCell(at) || ![0, 1, 2, 3].includes(turn)) return "It doesn't fit there.";
  // Compared by how it stands: a Crossing is the same whichever way it's turned.
  const want = signature(stand(content, { plate, at, turn }));
  const fit = placements(content, run, plate).find((p) => signature(p) === want);
  if (!fit) return "It doesn't fit there.";
  if (fit.cost > run.coherence) return `That costs ${fit.cost} and you have ${run.coherence}.`;
  return null;
}

export function canSlip(content, run, { department, number }) {
  if (run.slips < 1) return "You have no slips.";
  if (department ? !content.departments[department] : !number) return "Write a department or a number.";
  if (find(content, run.cabinet, { department, number }) >= 0) return null;
  if (number && Object.hasOwn(content.answers, number)) return content.answers[number];
  return department ? `Nothing from ${content.departments[department]} is left in the cabinet.` : "The cabinet has no plate with that number.";
}

export function canChange(content, run) {
  if (!run.cabinet.length) return "The cabinet is empty.";
  if (!look(content, run).doorways.length) return "There is no open doorway to lay from.";
  if (changeCost(content, run) > run.coherence) return "You have no coherence left.";
  return null;
}

export function canCut(content, run, place = null) {
  const { cost, cuts } = cutting(content, run);
  if (run.used.cut.length >= cuts) return cuts > 1 ? "You have already cut two doorways." : "You have already cut a doorway.";
  if (run.coherence < cost) return `Cutting a doorway costs ${cost}.`;
  const all = cuttable(content, run);
  if (!all.length) return "There is no wall to cut.";
  if (place && !all.some((w) => isCell(place.at) && w.side === place.side && cellName(w.at) === cellName(place.at))) return "You can't cut there.";
  return null;
}

export function canHold(content, run, { slot }) {
  if (!toolOf(content, run).hold) return "You have nothing to hold it with.";
  return run.tray[slot] ? null : "That plate isn't in the tray.";
}

export function canWithdraw(content, run, { slot }) {
  const { withdraw } = toolOf(content, run);
  if (!withdraw) return "You have nothing to stamp it with.";
  if (!stampsLeft(content, run)) return "The stamp is dry until next time.";
  return run.tray[slot] ? null : "That plate isn't in the tray.";
}

const canReach = (content, run, plate) => [...look(content, run).reach].some((r) => r.plate === plate);

export function canTake(content, run, { item }) {
  if (!Object.hasOwn(content.items, item ?? "")) return "There is nothing like that here.";
  if (run.pockets.includes(item) || run.tools.includes(item)) return "You already have it.";
  if (!canReach(content, run, content.items[item].room)) return "You can't reach it.";
  if (!content.items[item].tool && run.pockets.length >= content.rules.pockets) return "Your pockets are full.";
  return null;
}

export function canUse(content, run, { puzzle, on }) {
  if (!Object.hasOwn(content.puzzles, puzzle ?? "") || typeof on !== "string") return "There is nothing like that here.";
  if (!canReach(content, run, content.puzzles[puzzle].room)) return "You can't reach it.";
  const item = /^with (\S+)$/.exec(on)?.[1];
  if (item && !run.pockets.includes(item)) return "You don't have that.";
  if (!step(content.puzzles[puzzle], stateOf(content, run, puzzle), on, () => true)) return "That does nothing.";
  return null;
}

const CAN = { lay: canLay, slip: canSlip, change: canChange, cut: canCut, hold: canHold, withdraw: canWithdraw, take: canTake, use: canUse };
export const can = (content, run, action) => (CAN[action.type] ? CAN[action.type](content, run, action) : "Unknown action.");

// A machine back where it began isn't kept, so the same state is saved alike.
function withState(content, machines, id, state) {
  const { [id]: _, ...rest } = machines;
  return state === startOf(content.puzzles[id]) ? rest : { ...rest, [id]: state };
}

// Does something in a room, and says what came of it: { run, say, grants }.
// Grants are what lasts, for save.js to keep:
//   { type: "evidence", id }   { type: "solve", id }   { type: "tool", id }
// Keeping one twice changes nothing.
export function outcome(content, run, action, lasting) {
  const no = can(content, run, action);
  if (no) throw new Error(no);
  const log = [...run.log, writeAction(run, action)];
  if (action.type === "take" && content.items[action.item].tool) {
    const { taken } = content.items[action.item];
    return { run: { ...run, tools: [...run.tools, action.item], tool: run.tool || action.item, log }, say: run.tool ? `${taken} You have a tool with you already, so this one is for another day.` : taken, grants: [{ type: "tool", id: action.item }] };
  }
  if (action.type === "take") return { run: { ...run, pockets: [...run.pockets, action.item], log }, say: content.items[action.item].taken, grants: [] };
  if (action.type !== "use") return { run: apply(content, run, action), say: "", grants: [] };
  const id = action.puzzle;
  const done = step(content.puzzles[id], stateOf(content, run, id), action.on, (when) => so(content, run, when, lasting));
  const items = done.give.filter((g) => content.items[g] && !run.pockets.includes(g));
  return {
    run: { ...run, machines: withState(content, run.machines, id, done.to), pockets: [...run.pockets, ...items], log },
    say: done.say,
    grants: [
      ...done.give.filter((g) => content.documents[g]).map((g) => ({ type: "evidence", id: g })),
      ...(done.solved && content.puzzles[id].scope === "forever" ? [{ type: "solve", id }] : []),
    ],
  };
}

export function apply(content, run, action) {
  if (action.type === "take" || action.type === "use") return outcome(content, run, action).run;
  const no = can(content, run, action);
  if (no) throw new Error(no);
  const log = [...run.log, writeAction(run, action)];
  if (action.type === "lay") {
    const { slot, at, turn } = action;
    const plate = run.tray[slot];
    const { cost } = preview(content, run, stand(content, { plate, at, turn }));
    const gain = content.plates[plate].onLay || {};
    const next = {
      ...run,
      sheets: { ...run.sheets, [content.sheet]: restore(content, [...sheetOf(content, run), { plate, at: [...at], turn }]) },
      coherence: run.coherence - cost + (gain.coherence || 0),
      slips: run.slips + (gain.slips || 0),
      log,
    };
    const held = run.held === null || run.held === slot ? null : run.held - (run.held > slot ? 1 : 0);
    const left = slide({ tray: run.tray.filter((_, i) => i !== slot), cabinet: run.cabinet, held });
    return { ...next, ...fill(traySize(content, look(content, next)), left) };
  }
  if (action.type === "slip") {
    const k = find(content, run.cabinet, action);
    return { ...run, slips: run.slips - 1, tray: [...run.tray, run.cabinet[k]], cabinet: run.cabinet.filter((_, i) => i !== k), log };
  }
  if (action.type === "change") {
    return { ...run, coherence: run.coherence - changeCost(content, run), ...fill(traySize(content, look(content, run)), sendBack(run)), log };
  }
  if (action.type === "hold") return { ...run, held: run.held === action.slot ? null : action.slot, log };
  // Out of the tray, and not back to the cabinet: the next one comes at once.
  if (action.type === "withdraw") {
    const { slot } = action;
    const held = run.held === null || run.held === slot ? null : run.held - (run.held > slot ? 1 : 0);
    const left = { tray: run.tray.filter((_, i) => i !== slot), cabinet: run.cabinet, held };
    return { ...run, ...fill(run.tray.length, left), used: { ...run.used, withdrawn: [...withdrawnOf(run), run.tray[slot]] }, log };
  }
  return { ...run, coherence: run.coherence - cutting(content, run).cost, used: { ...run.used, cut: [...run.used.cut, { at: [...action.at], side: action.side }] }, log };
}

// Nothing more can be done but look around and leave.
export function finished(content, run) {
  if (options(content, run).length) return false;
  const slips = run.slips > 0 && run.cabinet.some((plate) => placements(content, run, plate).some((p) => p.cost <= run.coherence));
  if (slips) return false;
  if (!canCut(content, run)) return false;
  if (stampsLeft(content, run) && run.cabinet.some((plate) => placements(content, run, plate).some((p) => p.cost <= run.coherence))) return false;
  if (canChange(content, run)) return true;
  const after = run.coherence - changeCost(content, run);
  return !run.cabinet.some((plate) => placements(content, run, plate).some((p) => p.cost <= after));
}

// ---------- The log ----------
// "lay 2 darkroom D1 2", "slip works", "slip #XIII", "change", "cut B3 N",
// "hold 1", "withdraw 0 lodge", "take survey", "use dynamo field".
// It replays an expedition from its seed.

export function writeAction(run, a) {
  if (a.type === "lay") return `lay ${a.slot} ${run.tray[a.slot]} ${cellName(a.at)} ${a.turn}`;
  if (a.type === "slip") return `slip ${a.department || `#${a.number}`}`;
  if (a.type === "hold") return `hold ${a.slot}`;
  if (a.type === "withdraw") return `withdraw ${a.slot} ${run.tray[a.slot]}`;
  if (a.type === "take") return `take ${a.item}`;
  if (a.type === "use") return `use ${a.puzzle} ${a.on}`;
  if (a.type === "cut") return `cut ${cellName(a.at)} ${a.side}`;
  return a.type;
}

export function readAction(text) {
  const [type, ...w] = String(text).trim().split(/\s+/);
  if (type === "lay" && w.length === 4 && parseCell(w[2])) return { type, slot: Number(w[0]), at: parseCell(w[2]), turn: Number(w[3]) };
  if (type === "slip" && w.length === 1) return w[0][0] === "#" ? { type, number: w[0].slice(1) } : { type, department: w[0] };
  if (type === "cut" && w.length === 2 && parseCell(w[0])) return { type, at: parseCell(w[0]), side: w[1] };
  if (type === "hold" && w.length === 1) return { type, slot: Number(w[0]) };
  if (type === "withdraw" && w.length === 2) return { type, slot: Number(w[0]) };
  if (type === "take" && w.length === 1) return { type, item: w[0] };
  if (type === "use" && w.length >= 2) return { type, puzzle: w[0], on: w.slice(1).join(" ") };
  if (type === "change" && !w.length) return { type };
  return null;
}

export function replay(content, { seed, number, from }, log) {
  // What was found on the way counts later on; reading isn't in the log.
  const known = new Set();
  return log.reduce((run, line) => {
    const action = readAction(line);
    if (!action) throw new Error(`Can't read "${line}".`);
    const done = outcome(content, run, action, { known });
    for (const g of done.grants) if (g.type === "evidence") known.add(g.id);
    return done.run;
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
    const withdrawn = Array.isArray(raw.used?.withdrawn) ? raw.used.withdrawn : [];
    if (!known(withdrawn)) return null;
    const have = [...raw.tray, ...raw.cabinet, ...withdrawn, ...sheet.slice(1).map((r) => r.plate).filter((id) => !content.plates[id].lost)].sort().join();
    const want = Object.entries(content.plates).flatMap(([id, p]) => new Array(p.copies).fill(id)).sort().join();
    if (have !== want) return null;
    const plan = layout(content, sheet);
    const items = (list) => [...new Set(Array.isArray(list) ? list : [])].filter((id) => Object.hasOwn(content.items, id));
    const tools = items(raw.tools).filter((id) => content.items[id].tool);
    const tool = tools.includes(raw.tool) ? raw.tool : null;
    const second = tool && tool !== raw.second && tools.includes(raw.second) ? { second: raw.second } : {};
    return {
      v: VERSION, content: content.version, seed, number: raw.number, from: cleanBeginning(content, raw.from), sheets: { [content.sheet]: sheet },
      coherence: raw.coherence, slips: raw.slips, tray: [...raw.tray], cabinet: [...raw.cabinet],
      held: toolOf(content, { tool, ...second }).hold && Number.isInteger(raw.held) && raw.tray[raw.held] ? raw.held : null, used: { cut: cleanCuts(raw.used?.cut).filter((c) => plan.on(c.at)), ...(withdrawn.length ? { withdrawn: [...withdrawn] } : {}) },
      pockets: items(raw.pockets).filter((id) => !content.items[id].tool).slice(0, content.rules.pockets), tools, tool, ...second,
      machines: cleanMachines(content, raw.machines),
      log: Array.isArray(raw.log) ? raw.log.filter((l) => typeof l === "string" && l.length < 60).slice(0, 400) : [],
    };
  } catch {
    return null;
  }
}

// Doorways cut, as saved: a list, or before 1.35.0 one or none.
export const cleanCuts = (raw) => [].concat(raw || []).filter((c) => isCell(c?.at) && SIDES.includes(c.side)).slice(0, 2).map((c) => ({ at: [...c.at], side: c.side }));

// An expedition from before there were puzzles goes on as it was.
function cleanMachines(content, raw) {
  if (raw === undefined) return { ...content.before.machines };
  return Object.fromEntries(Object.entries(content.puzzles).filter(([id, p]) => isState(p, raw?.[id]) && raw[id] !== startOf(p)).map(([id]) => [id, raw[id]]));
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

