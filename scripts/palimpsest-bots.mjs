// Bots that play The Palimpsest's drafting, to see what the rules allow. They
// can't say whether it's fun. scripts/palimpsest-balance.mjs writes a report
// from them; a unit test runs a few quickly.
//
//   careless   sees the board but not what rooms do: likes going north, dislikes cost
//   builder    knows where every room stood, and the plate numbers
//   skilled    looks two lays ahead, using only plates it has already seen
import { ahead, can, canChange, canCut, canSlip, changeCost, cuttable, goesBack, look, newExpedition, options, sheetOf, apply } from "../app/palimpsest/engine/expedition.js";
import { works } from "../app/palimpsest/engine/conditions.js";
import { SIDES, beyond, hasOpening, inside, opposite, stand } from "../app/palimpsest/engine/grid.js";
import { trueRooms } from "../app/palimpsest/engine/ink.js";
import { seedFrom, stream } from "../app/palimpsest/engine/rng.js";

// What the bots aim for. The game itself names no goals.
export const GOALS = [
  { id: "door", opens: { at: [2, 4], side: "N" } },
  { id: "lab", works: "laboratory" },
];
export function goals(content, run) {
  const plan = look(content, run);
  return GOALS.map((goal) => {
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

// The dynamo, started if it's warm and can be walked to. Both bots know how.
const START = ["field", "main", "lamps"].map((on) => ({ type: "use", puzzle: "dynamo", on }));
const waiting = (content, run) => { const plan = look(content, run); return [...plan.now.idle].some((r) => plan.reach.has(r)); };

// How good a layout is for one purpose: "door", "lab", or "start" (a dynamo
// that can be started).
function value(content, given, goal) {
  const run = waiting(content, given) ? { ...given, machines: { ...given.machines, dynamo: "running" } } : given;
  const plan = look(content, run);
  const open = plan.doorways;
  let v = run.coherence * 0.35 + Math.min(open.length, 4) * 1.2 + run.slips;
  if (!open.length) v -= 25;
  if (goal === "door") {
    const { at } = GOALS.find((g) => g.id === "door").opens;
    v += Math.max(...[...plan.reach].flatMap((r) => r.cells.map((c) => c[1]))) * 1.5;
    if (goals(content, run).find((g) => g.id === "door").met) v += 60;
    v -= Math.min(9, ...open.map((d) => Math.abs(d.at[0] - at[0]) + Math.abs(d.at[1] - at[1]))) * 2;
    return v;
  }
  const has = (id) => plan.rooms.find((r) => r.plate === id);
  const [furnace, dynamo, lab] = ["furnace", "dynamo", "laboratory"].map(has);
  const room = (rooms) => rooms.reduce((n, r) => n + r.cells.reduce((m, c) => m + SIDES.filter((s) => inside(content, beyond(c, s)) && !plan.on(beyond(c, s))).length, 0), 0);
  const carrying = (from, source) => plan.rooms.filter((r) => r === source || (from.has(r) && content.plates[r.plate].conducts));
  if (furnace) v += 8;
  if (dynamo) v += plan.now.powered.has(dynamo) ? (goal === "start" ? 60 : 18) : works(content, plan.now, dynamo) ? 2 : -2;
  if (goal === "start") return v + (furnace && !dynamo ? Math.min(6, room(carrying(plan.now.warm, furnace))) : 0);
  if (lab) v += 6 + (works(content, plan.now, lab) && plan.reach.has(lab) ? 60 : 0);
  // Ground left beside the chain for what is still to come.
  if (furnace && !dynamo) v += Math.min(6, room(carrying(plan.now.warm, furnace)));
  if (dynamo && !lab && plan.now.powered.has(dynamo)) v += Math.min(8, room(carrying(plan.now.powered, dynamo)) * 1.3);
  return v;
}

const layAct = (o) => ({ type: "lay", slot: o.slot, at: o.at, turn: o.turn });

// A lay without the new plates it would bring, which a player can't see.
function imagine(content, run, o) {
  const gain = content.plates[o.plate].onLay || {};
  return {
    ...run,
    sheets: { ...run.sheets, [content.sheet]: [...sheetOf(content, run), { plate: o.plate, at: o.at, turn: o.turn }] },
    coherence: run.coherence - o.cost + (gain.coherence || 0),
    slips: run.slips + (gain.slips || 0),
    tray: [...run.tray.filter((_, i) => i !== o.slot && i !== goesBack(run, o.slot)), ...ahead(content, run).slice(0, 2)], // the card index shows these
    held: null,
  };
}

const WIDTH = 8; // first lays worth a second look

function choose(content, run, bot, goal, all, next) {
  if (bot === "careless") {
    const weight = all.map((o) => Math.exp((Math.max(...o.cells.map((c) => c[1])) * 0.6 - o.cost * 0.35 + o.doors.length * 0.5) / 0.9));
    let t = next() * weight.reduce((a, b) => a + b, 0);
    return all.find((_, i) => (t -= weight[i]) <= 0) || all.at(-1);
  }
  const first = all.map((o) => { const after = imagine(content, run, o); return { o, after, v: value(content, after, goal) }; }).sort((a, b) => b.v - a.v).slice(0, WIDTH);
  let best = null;
  for (const f of first) {
    let { v } = f;
    for (const o of options(content, f.after)) v = Math.max(v, value(content, imagine(content, f.after, o), goal) * 0.97);
    if (!best || v > best.v) best = { o: f.o, v };
  }
  return best.o;
}

const met = (content, run, goal) => (goal === "start" ? run.machines.dynamo === "running" : goals(content, run).find((g) => g.id === goal).met);

// Plays one expedition. `numbers`: whether it knows plate numbers for its slips.
// `held`: a plate carried over from the last expedition, added to the tray.
export function play(content, n, bot, goal, { numbers = false, held = null, from = null } = {}) {
  let run = newExpedition(content, { seed: seedFrom(n * 7919 + 13), number: 1, from });
  if (held && run.cabinet.includes(held)) {
    const k = run.cabinet.indexOf(held);
    run = { ...run, tray: [...run.tray, held], cabinet: run.cabinet.filter((_, i) => i !== k) };
  }
  const next = stream(run.seed, "bot");
  const tally = { laid: 0, choices: 0, stuck: false, kept: 0 };
  let fresh = 0;
  for (let step = 0; step < 80 && !met(content, run, goal); step++) {
    if (!look(content, run).doorways.length) {
      if (canCut(content, run)) { tally.stuck = run.coherence > 0; break; }
      const [wall] = cuttable(content, run).sort((a, b) => b.at[1] - a.at[1]);
      run = apply(content, run, { type: "cut", ...wall });
      continue;
    }
    if (changeCost(content, run) === 0) {
      if (canChange(content, run) || ++fresh > 8) { tally.stuck = true; break; }
      run = apply(content, run, { type: "change" });
      continue;
    }
    if (bot === "skilled" && numbers && goal === "lab") {
      const standing = sheetOf(content, run).map((r) => r.plate);
      const need = ["furnace", "dynamo", "laboratory"].find((id) => !standing.includes(id) && !run.tray.includes(id));
      const slip = need && { type: "slip", number: content.plates[need].number };
      if (slip && !canSlip(content, run, slip)) { run = apply(content, run, slip); continue; }
    }
    // The paperweight goes on the next plate the plan needs.
    if (goal === "lab" && !can(content, run, { type: "hold", slot: 0 })) {
      const standing = sheetOf(content, run).map((r) => r.plate);
      const slot = run.tray.indexOf(["furnace", "dynamo", "laboratory"].find((id) => !standing.includes(id) && run.tray.includes(id)));
      if (slot >= 0 && slot !== run.held) { run = apply(content, run, { type: "hold", slot }); continue; }
    }
    // The stamp takes out what the plan has no use for.
    if (goal === "lab" && !can(content, run, { type: "withdraw", slot: 0 })) {
      const slot = run.tray.findIndex((id) => !["furnace", "dynamo", "laboratory"].includes(id) && !content.plates[id].conducts);
      if (slot >= 0) { run = apply(content, run, { type: "withdraw", slot }); continue; }
    }
    const all = options(content, run);
    if (!all.length) {
      if (bot === "skilled" && run.coherence >= 2 && !canChange(content, run)) { run = apply(content, run, { type: "change" }); continue; }
      break;
    }
    const pick = choose(content, run, bot, goal, all, next);
    tally.laid++;
    tally.choices += all.length;
    run = apply(content, run, layAct(pick));
    if (waiting(content, run)) for (const action of START) run = apply(content, run, action);
  }
  return { ...tally, won: met(content, run, goal), door: met(content, run, "door"), left: run.coherence, ink: trueRooms(content, sheetOf(content, run)).size - (from?.pins?.length || 0) };
}

export function playMany(content, count, bot, goal, how) {
  const all = Array.from({ length: count }, (_, i) => play(content, i + 1, bot, goal, how));
  const mean = (f) => all.reduce((n, r) => n + Number(f(r)), 0) / count;
  return { count, won: mean((r) => r.won), door: mean((r) => r.door), stuck: mean((r) => r.stuck), laid: mean((r) => r.laid), choices: all.reduce((n, r) => n + r.choices, 0) / Math.max(1, all.reduce((n, r) => n + r.laid, 0)), left: mean((r) => r.left), ink: mean((r) => r.ink > 0), inks: mean((r) => r.ink) };
}

const GIFTS = { institute: ["lodge", "refectory", "records"], annexe: ["rags", "infirmary"] };

// Builds the true plan as someone would who had worked it out: only true lays,
// what is wanted first, slips by number, a new tray when nothing helps, and a
// room anywhere it does no harm when that would lead on. `want` names true
// places; those of them already pinned stand at the start.
export function build(content, n, want, from = null) {
  const truth = content.truth[content.sheet];
  let run = newExpedition(content, { seed: seedFrom(n * 7919 + 13), number: 1, from });
  const stands = () => new Set(trueRooms(content, sheetOf(content, run)).values());
  // Everything that could help: what is wanted, and what else is true.
  for (let step = 0; step < 60; step++) {
    const has = stands();
    const need = want.filter((id) => !has.has(id));
    if (!need.length) return { run, won: true };
    const lays = (ids) => ids.flatMap((id) => run.tray.map((plate, slot) => ({ id, type: "lay", slot, at: truth[id].at, turn: truth[id].turn, plate }))).filter((a) => truth[a.id].plate === a.plate && !can(content, run, a));
    const [lay] = lays(need);
    if (lay) { run = apply(content, run, lay); continue; }
    // A slip for a plate that could go down now.
    const slip = need.map((id) => ({ id, type: "slip", number: content.plates[truth[id].plate].number })).find((a) => !run.tray.includes(truth[a.id].plate) && !can(content, run, a) && look(content, run).doorways.some((d) => stand(content, truth[a.id]).doors.some((o) => o.side === d.side && String(o.at) === String(d.at))));
    if (slip) { run = apply(content, run, slip); continue; }
    // What gives a slip or coherence, in its true place, and the way to it.
    const [gift] = lays((GIFTS[content.id] || []).filter((id) => !has.has(id)));
    if (gift) { run = apply(content, run, gift); continue; }
    if (can(content, run, { type: "change" })) break;
    run = apply(content, run, { type: "change" });
  }
  return { run, won: false };
}
