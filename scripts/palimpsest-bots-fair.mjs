// A bot for the last ground: it wants everybody to have the room they'd like.
// It looks two lays ahead and never sees plates that haven't been drawn.
import { apply, can, canChange, look, newExpedition, options, sheetOf, so } from "../app/palimpsest/engine/expedition.js";
import { SIDES, beyond, inside } from "../app/palimpsest/engine/grid.js";
import { seedFrom, stream } from "../app/palimpsest/engine/rng.js";

export const met = (content, run) => content.wishes.filter((w) => so(content, run, w.when));

function value(content, run) {
  const plan = look(content, run);
  const has = new Set(plan.rooms.map((r) => r.plate));
  const missing = content.wishes.filter((w) => !has.has(w.plate));
  const cells = missing.reduce((n, w) => n + content.plates[w.plate].cells.length, 0);
  let v = met(content, run).length * 16 + (run.coherence - cells) * 0.5 + Math.min(plan.doorways.length, 6) * 1.6 + run.slips * 2;
  if (missing.length && !plan.doorways.length) v -= 60;
  v += content.wishes.filter((w) => has.has(w.plate)).length * 3;
  // Rooms that can still get their wish.
  const bare = (room) => room.cells.flatMap((c) => SIDES.map((s) => beyond(c, s))).filter((c) => inside(content, c) && !plan.on(c)).length;
  const at = (plate) => plan.rooms.find((r) => r.plate === plate);
  for (const w of content.wishes) {
    const room = at(w.plate);
    if (!room || so(content, run, w.when)) continue;
    if (w.id === "lorne") v += room.doors.filter((d) => { const o = plan.on(beyond(d.at, d.side)); return inside(content, beyond(d.at, d.side)) && !o; }).length === 0 ? -8 : 2;
    else if (["hale", "wray", "you"].includes(w.id)) v -= 6;
    else v += bare(room) ? 2 : -8;
  }
  return v;
}

const imagine = (content, run, o) => {
  const gain = content.plates[o.plate].onLay || {};
  return { ...run, sheets: { ...run.sheets, [content.sheet]: [...sheetOf(content, run), { plate: o.plate, at: o.at, turn: o.turn }] }, coherence: run.coherence - o.cost + (gain.coherence || 0), slips: run.slips + (gain.slips || 0), tray: run.tray.filter((_, i) => i !== o.slot), held: null };
};

// `under` is the house below, for the second that is drawn there.
export function settle(content, n, { from = null, under = null, numbers = true, width = 10, whim = 0 } = {}) {
  const next = stream(seedFrom(n), "whim");
  let run = newExpedition(content, { seed: typeof n === "string" ? n : seedFrom(n * 7919 + 13), from, under });
  let rubs = 0;
  for (let step = 0; step < 90 && met(content, run).length < content.wishes.length; step++) {
    const has = new Set(sheetOf(content, run).map((r) => r.plate));
    const wanted = content.wishes.map((w) => w.plate).filter((p) => !has.has(p) && !run.tray.includes(p));
    const useful = run.tray.some((p) => content.wishes.some((w) => w.plate === p));
    const slip = numbers && !useful && wanted.map((p) => ({ type: "slip", number: content.plates[p].number })).find((a) => !can(content, run, a));
    if (slip) { run = apply(content, run, slip); continue; }
    const first = options(content, run).map((o) => { const after = imagine(content, run, o); return { o, after, v: value(content, after) + next() * whim }; }).sort((a, b) => b.v - a.v).slice(0, width);
    let best = null;
    for (const f of first) {
      let { v } = f;
      for (const o of options(content, f.after)) v = Math.max(v, value(content, imagine(content, f.after, o)) * 0.98);
      if (!best || v > best.v) best = { ...f, v };
    }
    // Better than any lay: a room rubbed out, and what could stand there then.
    const now = value(content, run);
    if (content.rules.rub && rubs < 12 && (!best || best.v < now + 6)) {
      const again = look(content, run).rooms.slice(1).map((r) => { const action = { type: "rub", at: r.at }; const after = apply(content, run, action); return { action, v: Math.max(-99, ...options(content, after).map((o) => value(content, imagine(content, after, o)))) }; }).sort((a, b) => b.v - a.v)[0];
      if (again && again.v > Math.max(best?.v ?? -99, now) + 1) { run = apply(content, run, again.action); rubs++; continue; }
    }
    if (!best || best.v < now + 0.5) {
      if (!canChange(content, run)) { run = apply(content, run, { type: "change" }); continue; }
      if (!best) break;
    }
    run = apply(content, run, { type: "lay", slot: best.o.slot, at: best.o.at, turn: best.o.turn });
  }
  return { run, rubs, met: met(content, run).map((w) => w.id), won: met(content, run).length === content.wishes.length };
}

export function settleMany(content, count, how) {
  const all = Array.from({ length: count }, (_, i) => settle(content, i + 1, how));
  const mean = (f) => all.reduce((n, r) => n + Number(f(r)), 0) / count;
  return { won: mean((r) => r.won), met: mean((r) => r.met.length), laid: mean((r) => sheetOf(content, r.run).length - 1), left: mean((r) => r.run.coherence), slips: mean((r) => r.run.slips), rubs: mean((r) => r.rubs), missed: Object.fromEntries(content.wishes.map((w) => [w.id, mean((r) => !r.met.includes(w.id))])) };
}

// For someone who has a plan: a whole sheet that pleases everybody, as drawn
// with every plate to hand and no more coherence than there is. Different numbers
// give different ones, or null.
export function design(content, n, { under } = {}) {
  const all = Object.entries(content.plates).flatMap(([id, p]) => new Array(p.copies).fill(id));
  const free = { ...content, rules: { ...content.rules, tray: all.length, slips: 0 } };
  const { run, won } = settle(free, n, { under, numbers: false, width: 4, whim: 12 });
  return won ? sheetOf(free, run) : null;
}

// Lays that plan with what the cabinet brings.
export function follow(content, plan, n, { from = null, under = null } = {}) {
  let run = newExpedition(content, { seed: seedFrom(n * 7919 + 13), from, under });
  for (let step = 0; step < 120 && met(content, run).length < content.wishes.length; step++) {
    const left = plan.filter((e) => !sheetOf(content, run).some((r) => String(r.at) === String(e.at)));
    const lay = left.map((e) => ({ type: "lay", slot: run.tray.indexOf(e.plate), at: e.at, turn: e.turn })).find((a) => a.slot >= 0 && !can(content, run, a));
    const slip = () => left.map((e) => ({ type: "slip", number: content.plates[e.plate].number })).find((a) => !run.tray.some((p) => content.plates[p].number === a.number) && !can(content, run, a));
    const change = { type: "change" };
    const action = lay || (run.coherence > left.reduce((c, e) => c + content.plates[e.plate].cells.length, 0) + 2 && !can(content, run, change) ? change : slip()) || (can(content, run, change) ? null : change);
    if (!action) break;
    run = apply(content, run, action);
  }
  return { run, won: met(content, run).length === content.wishes.length };
}
