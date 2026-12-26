// SPOILERS. Proofs about the end of Bare Ground (app/palimpsest/engine/bare-end.js):
// whether there's another house that some papers would do for, and every way to choose
// as few of them as will do.
import { fewest as least, fieldWith } from "../../app/palimpsest/engine/bare-end.js";

export const nameOf = (house) => house.map((r) => `${r.plate}:${r.mask}`).sort().join(" ");

// Houses of the same rooms, behind the same front door, that agree with some
// papers. It stops at `limit`. Two are the same if every room is in the same place,
// whichever way it's facing. It gives up after `steps`, and says so.
export function houses(content, sheet, papers, limit = 2, steps = Infinity) {
  const f = fieldWith(content, sheet, papers);
  const found = new Map();
  let n = 0;
  function next() {
    if (found.size >= limit || ++n > steps) return;
    if (!f.kinds().length) { if (f.settled()) found.set(nameOf(f.placed), f.placed.map(({ plate, mask }) => ({ plate, mask }))); return; }
    let best = null;
    for (const answers of f.questions()) { if (!best || answers.length < best.length) best = answers; if (best.length < 2) break; }
    for (const o of best) { if (found.size >= limit || n > steps) return; f.put(o); next(); f.take(o); }
  }
  next();
  return Object.assign([...found.values()], { gaveUp: n > steps });
}

const bits = (mask) => { let n = 0; for (let m = mask; m; m &= m - 1) n++; return n; };

// The fewest papers that are enough by some test, and every way to do it with that
// many, as bits.
export function fewest(papers, test) {
  const n = papers.length;
  const steps = least(n, (mask) => test(papers.filter((_, i) => (mask >> i) & 1)));
  let step = steps.next();
  while (!step.done) step = steps.next();
  if (!step.value) return null;
  const { room, enough } = step.value;
  const of = Array.from({ length: 1 << n }, (_, mask) => mask).filter((mask) => bits(mask) === room);
  return { room, of: of.length, ways: of.filter(enough), enough };
}
