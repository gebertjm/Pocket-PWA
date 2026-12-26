// SPOILERS. Everything there is to know about a building of Bare Ground (the rules
// are in app/palimpsest/engine/bare.js): it has few enough states to try them all.
export function solve(b) {
  const { full, lifts, without, price } = b;
  const memo = (zero, f) => { const m = new Map([[0, zero]]); const g = (mask) => { if (!m.has(mask)) m.set(mask, f(mask, g)); return m.get(mask); }; return g; };
  const orders = memo(1, (m, g) => lifts(m).reduce((n, i) => n + g(without(m, i)), 0));
  const luck = memo(1, (m, g) => { const o = lifts(m); return o.length ? o.reduce((n, i) => n + g(without(m, i)), 0) / o.length : 0; });
  const least = memo(0, (m, g) => Math.min(Infinity, ...lifts(m).map((i) => price(m, i) + g(without(m, i)))));
  const best = (mask = full) => { const out = []; for (let m = mask; m;) { const i = lifts(m).find((x) => price(m, x) + least(without(m, x)) === least(m)); if (i === undefined) return null; out.push(b.names[i]); m = without(m, i); } return out; };
  return { orders, luck, least, best };
}
