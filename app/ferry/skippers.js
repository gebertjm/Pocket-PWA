// What the odds are, and two pretend skippers to compare a night with. They know what the
// player knows: how big the next passenger is, who is still on the quay and how often the
// waves come. Never who is next.
import { DROPS, KINDS, SEATS, WAIT, CAST, ON, isLost, move, moveTo, near, night, oneIn, places, pot, random, replay, seat, table, withWave } from "./rules.js";

const FULL = (1 << SEATS) - 1;
const count = (set) => { let n = 0; for (let s = set; s; s &= s - 1) n++; return n; };

// How good a boat looks: what it pays, less a dread of leaning and of water, and a little
// for the seats it keeps open for somebody who'd pay more there.
function worth(boat) {
  if (isLost(boat)) return -100 - boat.drops.length;
  const open = FULL & ~boat.taken;
  let v = pot(boat) - 0.2 * Math.abs(boat.lean) - 1.5 * boat.drops.length;
  for (const { kind, at } of boat.who) {
    if (kind === "twin" || kind === "fiddler") v += 0.3 * count(near(boat, at) & open);
    else if (kind === "hermit") v -= 0.8 * count(near(boat, at) & open);
    else if (kind === "snowman") v -= 0.7 * count(near(boat, at) & open);
    else if (kind === "duchess") v += 0.5 * count(near(boat, at) & open) * Number(boat.fit === "cabin");
    else if (kind === "granny") v -= count(table(boat.fit) & open) * (at & table(boat.fit) ? 0.5 : 0);
    else if (kind === "cook") v += 0.6 * count(near(boat, at) & open);
    else if (kind === "goose") v -= 0.6 * count(near(boat, at) & open);
  }
  return v;
}

// The boat with somebody in the seat that looks best, or null if there's none. Without
// `r` the first of equals is taken.
export function best(boat, kind, r = () => 1) {
  let [high, out, ties] = [-Infinity, null, 0];
  for (const at of places(boat, kind)) {
    const next = seat(boat, kind, at);
    const v = worth(next);
    if (v > high + 1e-9) [high, out, ties] = [v, next, 1];
    else if (v > high - 1e-9 && r() < 1 / ++ties) out = next;
  }
  return out;
}

// Who could be next, as far as an outline tells: { kind: how many are left }.
export function couldBe(g) {
  const left = {};
  const { size } = KINDS[g.queue[g.at]] ?? {};
  for (const kind of g.queue.slice(g.at)) if (KINDS[kind].size === size) left[kind] = (left[kind] ?? 0) + 1;
  return left;
}

// One more and then cast off: what it comes to on average, and how often it loses the boat.
export function odds(g, r) {
  const now = pot(g.boat);
  const wave = 1 / oneIn(g);
  const wet = withWave(g.boat);
  const after = (boat, kind) => {
    if (isLost(boat)) return [0, 1];
    const next = best(boat, kind, r);
    return next && isLost(next) ? [0, 1] : [pot(next ?? boat), 0];
  };
  let [wait, sunk, all] = [0, 0, 0];
  for (const [kind, n] of Object.entries(couldBe(g))) {
    const [dry, lost] = after(g.boat, kind);
    const [damp, gone] = after(wet, kind);
    wait += n * ((1 - wave) * dry + wave * damp);
    sunk += n * ((1 - wave) * lost + wave * gone);
    all += n;
  }
  return { now, wait: wait / all, sunk: sunk / all };
}

// ---------- After a boat has landed ----------
// The night as it was at the last choice of this crossing, or null if the first to sit down
// sank the boat, as somebody heavy can at a landing or two.
export const lastChoice = (g) => (g.boat.who.length === 1 && g.landed.at(-1).how !== "cast" && g.landed.at(-1).how !== "wave" ? null : replay(g.seed, g.moves.slice(0, Math.max(g.moves.lastIndexOf(WAIT), g.moves.lastIndexOf(CAST))), g.from, g.fit));
// What waiting would have brought instead of casting off, with the best seat for them.
export function instead(g) {
  const waited = move(lastChoice(g), WAIT);
  const kind = g.queue[g.at];
  const boat = waited.stage === "seat" ? best(waited.boat, kind) : null;
  return { kind, wave: waited.wave > 0, boat, sunk: isLost(boat ?? waited.boat) };
}

// ---------- The two of them ----------
export const SKIPPERS = {
  // Leaves with ten, or with nine when somebody big is next, or as soon as three drops are in.
  habit: (g) => g.boat.who.length < 10 && g.boat.drops.length < DROPS - 1 && !(g.boat.who.length === 9 && KINDS[g.queue[g.at]].size === 2),
  // Weighs up every wait.
  odds: (g, r) => { const o = odds(g, r); return o.wait > o.now; },
};
export function sail(seed, who, from, fit) {
  const r = random(seed ^ 0x5555);
  let g = night(seed, from, fit);
  while (g.stage !== "over") g = move(g, g.stage === "seat" ? moveTo(best(g.boat, g.queue[g.at], r).who.at(-1).at) : g.stage === "choose" ? (SKIPPERS[who](g, r) ? WAIT : CAST) : ON);
  return g;
}
