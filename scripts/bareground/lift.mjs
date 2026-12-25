// SPOILERS. The rules of Bare Ground, on paper: a building that stands is taken
// down a room at a time. Walking, warmth, power and light are the game's own.
import { conditions } from "../../app/palimpsest/engine/conditions.js";
import { SIDES, beyond, layout, reachable } from "../../app/palimpsest/engine/grid.js";
import { holds } from "../../app/palimpsest/engine/rules.js";

// `entries`: { name: { plate, at, turn } }, without the first room, which stays.
// `jobs`: { name: { needs: [condition], when } }, what a room has to have when it
// goes, and anything else that has to be so (engine/rules.js).
// A state is a bit for each room that still stands. `same`: a building of the same
// rooms, whose facts can be used again.
export function building(content, start, entries, jobs, same = null) {
  const names = Object.keys(entries);
  const full = (1 << names.length) - 1;
  const has = (mask, i) => (mask >> i) & 1;
  const seen = same?.seen || new Map();
  const whole = layout(content, [start, ...Object.values(entries)]);
  const first = reachable(whole);
  const shut = new Set(names.filter((_, i) => !first.has(whole.rooms[i + 1])));

  // Which rooms can be walked to, what is true of each, and how many doorways
  // stand open on nothing.
  function at(mask) {
    if (seen.has(mask)) return seen.get(mask);
    const ids = names.map((_, i) => i).filter((i) => has(mask, i));
    const plan = layout(content, [start, ...ids.map((i) => entries[names[i]])]);
    const now = conditions(content, plan);
    const got = reachable(plan);
    const state = { walk: 0, open: 0, now: {}, bare: {}, facts: { plan: { ...plan, reach: got, now } } };
    plan.rooms.forEach((room, k) => {
      const open = room.doors.filter((d) => !plan.on(beyond(d.at, d.side))).length;
      state.open += open;
      if (!k) return;
      state.bare[ids[k - 1]] = open;
      const bit = 1 << ids[k - 1];
      // A place with no way in when everything stands is stepped into over a wall,
      // from bare ground.
      if (got.has(room) || (shut.has(names[ids[k - 1]]) && room.cells.some((c) => SIDES.some((s) => { const [x, y] = beyond(c, s); return x >= 0 && y >= 0 && x < content.footprint.columns && y < content.footprint.rows && !plan.on([x, y]); })))) state.walk |= bit;
      for (const [kind, rooms] of Object.entries(now)) if (rooms.has(room)) state.now[kind] = (state.now[kind] || 0) | bit;
    });
    seen.set(mask, state);
    return state;
  }

  const ready = (mask, i, by = jobs) => (by[names[i]]?.needs || []).every((kind) => ((at(mask).now[kind] || 0) >> i) & 1) && holds(at(mask).facts, by[names[i]]?.when);
  // Why a room can't go, or null. Nobody may be left with no way in.
  function why(mask, i, by = jobs) {
    if (!has(mask, i)) return "gone";
    if (!((at(mask).walk >> i) & 1)) return "no way in";
    if (!ready(mask, i, by)) return "job";
    const rest = mask & ~(1 << i);
    const lost = at(mask).walk & rest & ~at(rest).walk;
    return lost ? "cuts off" : null;
  }
  const memo = new Map();
  function lifts(mask, by = jobs) {
    if (by !== jobs) return names.map((_, i) => i).filter((i) => !why(mask, i, by));
    if (!memo.has(mask)) memo.set(mask, names.map((_, i) => i).filter((i) => !why(mask, i)));
    return memo.get(mask);
  }
  const without = (mask, i) => mask & ~(1 << i);
  // What a lift costs: a doorway standing open afterwards is one.
  const price = (mask, i) => at(without(mask, i)).open;
  // How many of a room's own doorways stand open already.
  const bare = (mask, i) => at(mask).bare[i];
  return { names, jobs, seen, full, at, ready, why, lifts, without, price, bare };
}

// Everything there is to know about a building: it has few enough states to try
// them all.
export function solve(b) {
  const { full, lifts, without, price } = b;
  const memo = (zero, f) => { const m = new Map([[0, zero]]); const g = (mask) => { if (!m.has(mask)) m.set(mask, f(mask, g)); return m.get(mask); }; return g; };
  const orders = memo(1, (m, g) => lifts(m).reduce((n, i) => n + g(without(m, i)), 0));
  const luck = memo(1, (m, g) => { const o = lifts(m); return o.length ? o.reduce((n, i) => n + g(without(m, i)), 0) / o.length : 0; });
  const least = memo(0, (m, g) => Math.min(Infinity, ...lifts(m).map((i) => price(m, i) + g(without(m, i)))));
  const best = (mask = full) => { const out = []; for (let m = mask; m;) { const i = lifts(m).find((x) => price(m, x) + least(without(m, x)) === least(m)); if (i === undefined) return null; out.push(b.names[i]); m = without(m, i); } return out; };
  return { orders, luck, least, best };
}
