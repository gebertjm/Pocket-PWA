// Bots for a ground of two sheets, as in palimpsest-bots.mjs. They want the
// Laboratory powered and steady on the newer sheet, which pipes on the older
// one can do.
//
//   play    looks two lays ahead, on both sheets, and knows what pipes do
//   build   knows how both sheets really stood, and the plate numbers
import { apply, can, canChange, changeCost, hollowOf, look, newExpedition, onSheet, options, pipesOf, sheetOf } from "../app/palimpsest/engine/expedition.js";
import { works } from "../app/palimpsest/engine/conditions.js";
import { SIDES, beyond, inside, stand } from "../app/palimpsest/engine/grid.js";
import { facesOf, facing } from "../app/palimpsest/engine/grounds.js";
import { trueRooms } from "../app/palimpsest/engine/ink.js";
import { seedFrom } from "../app/palimpsest/engine/rng.js";

const TARGET = "laboratory";
const START = ["field", "main", "lamps"].map((on) => ({ type: "use", puzzle: "dynamo", on }));
const waiting = (newer, run) => { const plan = look(newer, run); return [...plan.now.idle].some((r) => plan.reach.has(r)); };
const lit = (newer, run) => { const plan = look(newer, run); return [...plan.reach].some((r) => r.plate === TARGET && works(newer, plan.now, r) && plan.now.powered.has(r) && plan.now.steady.has(r)); };

// The Laboratory will do, on the newer sheet.
export const ready = (content, run) => { const newer = facesOf(content)[1]; return lit(newer, onSheet(run, newer.sheet)); };
// And something can be got to it from the older: out of the Kitchen, into the
// Study's cupboard, and out of the wall above.
export function carried(content, run) {
  const [older, newer] = facesOf(content);
  const [below, above] = [older, newer].map((face) => onSheet(run, face.sheet));
  return ready(content, run) && ["kitchen", "study"].every((id) => [...look(older, below).reach].some((r) => r.plate === id)) && [...look(newer, above).reach].some((r) => hollowOf(newer, above, r).length);
}

function value(content, given) {
  const [older, newer] = facesOf(content);
  let run = onSheet(given, newer.sheet);
  if (waiting(newer, run)) run = { ...run, machines: { ...run.machines, dynamo: "running" } };
  const plan = look(newer, run);
  const under = look(older, onSheet(given, older.sheet));
  let v = run.coherence * 0.35 + Math.min(plan.doorways.length, 4) * 1.2 + Math.min(under.doorways.length, 3) * 0.3 + run.slips;
  if (!plan.doorways.length) v -= 25;
  const [furnace, dynamo, target] = ["furnace", "dynamo", TARGET].map((id) => plan.rooms.find((r) => r.plate === id));
  const pipes = pipesOf(newer, run);
  const bare = (cells) => cells.filter((c) => !plan.on(c.split(",").map(Number)));
  // Empty ground where a room would get what this one has.
  const room = (from, source, shy) => {
    const out = new Set(source.cells.flatMap((c) => SIDES.map((s) => beyond(c, s))).filter((c) => inside(newer, c) && !plan.on(c)).map(String));
    const joined = plan.rooms.filter((r) => from.has(r) || r === source);
    for (const pipe of pipes) if (joined.some((r) => r.cells.some((c) => pipe.has(String(c))))) for (const c of bare([...pipe])) out.add(c);
    if (shy) for (const c of source.cells) for (const s of SIDES) out.delete(String(beyond(c, s)));
    return out.size;
  };
  if (furnace) v += 8;
  if (!dynamo) v += Math.min(6, Math.max(0, ...pipes.map((pipe) => bare([...pipe]).length))) * 1.3;
  if (dynamo && !target && pipes.some((pipe) => dynamo.cells.some((c) => pipe.has(String(c))))) v += 5;
  if (dynamo) v += plan.now.powered.has(dynamo) ? 18 : works(newer, plan.now, dynamo) ? 2 : -2;
  if (furnace && !dynamo) v += Math.min(6, room(plan.now.warm, furnace));
  if (target) v += 6 + (plan.now.powered.has(target) ? 6 : 0) + (plan.now.steady.has(target) ? 2 : 0) + (lit(newer, run) ? 60 : 0);
  if (dynamo && plan.now.powered.has(dynamo) && !target) v += Math.min(8, room(plan.now.powered, dynamo, true) * 1.5);
  return v;
}

// A lay without the new plates it would bring, which a player can't see.
function imagine(content, run, o) {
  const face = facing(content, run);
  const gain = face.plates[o.plate].onLay || {};
  return { ...run, sheets: { ...run.sheets, [face.sheet]: [...sheetOf(face, run), { plate: o.plate, at: o.at, turn: o.turn }] }, coherence: run.coherence - o.cost + (gain.coherence || 0), slips: run.slips + (gain.slips || 0), tray: run.tray.filter((_, i) => i !== o.slot), held: null };
}

export function play(content, n, { from = null, only = null } = {}) {
  const [older, newer] = facesOf(content);
  const all = (run) => [newer, older].filter((face) => !only || face.sheet === only).flatMap((face) => { const on = onSheet(run, face.sheet); return options(face, on).map((o) => ({ o, on })); });
  let run = newExpedition(content, { seed: seedFrom(n * 7919 + 13), from });
  const tally = { above: 0, below: 0, choices: 0, stuck: false };
  for (let step = 0; step < 120 && !ready(content, run); step++) {
    const top = onSheet(run, newer.sheet);
    const need = ["furnace", "dynamo", TARGET].find((id) => !sheetOf(newer, top).some((e) => e.plate === id) && !top.tray.includes(id));
    const slip = need && { type: "slip", number: newer.plates[need].number };
    if (slip && !can(newer, top, slip)) { run = apply(newer, top, slip); continue; }
    const list = all(run);
    const first = list.map(({ o, on }) => { const after = imagine(content, on, o); return { o, on, after, v: value(content, after) }; }).sort((a, b) => b.v - a.v).slice(0, 8);
    let best = null;
    for (const f of first) {
      let { v } = f;
      for (const { o, on } of all(f.after)) v = Math.max(v, value(content, imagine(content, on, o)) * 0.97);
      if (!best || v > best.v) best = { ...f, v };
    }
    if (!best || best.v < value(content, run) - 1) {
      if (!canChange(newer, top) && changeCost(newer, top) <= run.coherence && run.coherence >= 1) { run = apply(newer, top, { type: "change" }); continue; }
      if (!best) { tally.stuck = run.coherence > 0; break; }
    }
    const face = facing(content, best.on);
    tally.choices += list.length;
    tally[face === newer ? "above" : "below"]++;
    run = apply(face, best.on, { type: "lay", slot: best.o.slot, at: best.o.at, turn: best.o.turn });
    const up = onSheet(run, newer.sheet);
    if (waiting(newer, up)) run = START.reduce((r, action) => apply(newer, r, action), up);
  }
  const won = ready(content, run);
  // Whether it would still do with nothing underneath.
  const without = { ...onSheet(run, newer.sheet), sheets: { ...run.sheets, [older.sheet]: [older.start] } };
  return { ...tally, won, needed: won && !lit(newer, without), left: run.coherence };
}

export function playMany(content, count, how) {
  const all = Array.from({ length: count }, (_, i) => play(content, i + 1, how));
  const mean = (f) => all.reduce((n, r) => n + Number(f(r)), 0) / count;
  const [won, above, below] = [mean((r) => r.won), mean((r) => r.above), mean((r) => r.below)];
  return { won, needed: won ? mean((r) => r.needed) / won : 0, stuck: mean((r) => r.stuck), above, below, choices: mean((r) => r.choices) / (above + below), left: mean((r) => r.left) };
}

// What is wanted of each sheet, and what helps when there is nothing to lay of it.
const WANT = {
  ready: [["old-crossing-middle", "old-crossing-west", "old-crossing-east", "old-passage-south", "old-passage-north"], ["passage-south", "refectory", "lodge", "dynamo", "furnace", "laboratory"]],
  carried: [["old-crossing-middle", "old-crossing-west", "old-crossing-east", "old-passage-south", "old-passage-north", "old-kitchen", "old-study"], ["refectory", "lodge", "dynamo", "furnace", "laboratory"]],
};
const HELP = [["old-kitchen", "old-library", "old-telephone", "old-boardroom"], ["records", "crossing", "passage-south"]];

// `goal` is one of WANT, or rooms by their true names: { want: [older, newer],
// help: [older, newer] }, and then it's done when they all stand.
export function build(content, n, goal = "ready", from = null) {
  const faces = facesOf(content);
  const [, newer] = faces;
  const { want, help } = goal.want ? goal : { want: WANT[goal], help: HELP };
  const stands = (_, run) => faces.every((face, i) => { const has = new Set(trueRooms(face, sheetOf(face, onSheet(run, face.sheet))).values()); return want[i].every((id) => has.has(id)); });
  const done = goal.want ? stands : goal === "ready" ? ready : carried;
  let run = newExpedition(content, { seed: seedFrom(n * 7919 + 13), from });
  for (let step = 0, did = true; did && step < 80 && !done(content, run); step++) {
    did = false;
    for (const i of [1, 0]) {
      const face = faces[i];
      const on = onSheet(run, face.sheet);
      const truth = face.truth[face.sheet];
      const has = new Set(trueRooms(face, sheetOf(face, on)).values());
      const need = want[i].filter((id) => !has.has(id));
      const lay = (ids) => ids.flatMap((id) => on.tray.map((plate, slot) => ({ id, plate, type: "lay", slot, at: truth[id].at, turn: truth[id].turn }))).find((a) => truth[a.id].plate === a.plate && !can(face, on, a));
      const slip = () => need.map((id) => ({ id, type: "slip", number: face.plates[truth[id].plate].number })).find((a) => !on.tray.includes(truth[a.id].plate) && !can(face, on, a) && look(face, on).doorways.some((d) => stand(face, truth[a.id]).doors.some((o) => o.side === d.side && String(o.at) === String(d.at))));
      const spare = () => (on.tray.some((plate) => need.some((id) => truth[id].plate === plate)) || on.coherence < 8 ? null : lay(help[i].filter((id) => !has.has(id))));
      const change = { type: "change" };
      const action = lay(need) || slip() || spare() || (need.length && !can(face, on, change) ? change : null);
      if (!action) continue;
      run = apply(face, on, action);
      did = true;
      break;
    }
    const up = onSheet(run, newer.sheet);
    if (waiting(newer, up)) run = START.reduce((r, action) => apply(newer, r, action), up);
  }
  return { run, won: done(content, run) };
}
