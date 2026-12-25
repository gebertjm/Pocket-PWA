// Puzzles, as small machines written in content/puzzles.js. There are two
// kinds:
//   steps  { start, end, steps: [{ from, on, when, to, say, give }] }
//          The first step that matches is taken. `from` may be left out (any
//          state) or be a list; `to` may be left out (stay).
//   order  { order: { begin, answer } }: put things in order by swapping two.
// `scope` is how long being solved lasts: "forever" or "expedition".
// A machine's state is a short text, kept in run.machines.

const joined = (list) => list.join(" ");
export const startOf = (p) => (p.order ? joined(p.order.begin) : p.start);
export const endOf = (p) => (p.order ? joined(p.order.answer) : p.end);

export const stateOf = (content, run, id) => {
  const p = content.puzzles[id];
  return run.from.solved.includes(id) ? endOf(p) : run.machines[id] ?? startOf(p);
};
export const isSolved = (content, run, id) => stateOf(content, run, id) === endOf(content.puzzles[id]);

export function statesOf(p) {
  return new Set([p.start, p.end, ...p.steps.flatMap((s) => [...[].concat(s.from || []), s.to || p.start])]);
}

// Whether a saved state is one the machine can be in.
export function isState(p, state) {
  if (typeof state !== "string") return false;
  if (p.order) return joined(state.split(" ").sort()) === joined([...p.order.begin].sort());
  return statesOf(p).has(state);
}

// What doing `on` to a machine in `state` comes to: { to, say, give, solved }.
// Null if it can't be done at all. `holds` answers a step's `when`.
export function step(p, state, on, holds) {
  if (p.order) {
    const m = /^swap (\d) (\d)$/.exec(on);
    const list = state.split(" ");
    const [a, b] = m ? [Number(m[1]), Number(m[2])] : [];
    if (!m || a === b || a >= list.length || b >= list.length) return null;
    if (state === endOf(p)) return { to: state, say: p.say.after, give: [], solved: false };
    [list[a], list[b]] = [list[b], list[a]];
    const solved = joined(list) === endOf(p);
    return { to: joined(list), say: solved ? p.say.solved : "", give: solved ? p.give || [] : [], solved };
  }
  const s = p.steps.find((q) => q.on === on && (!q.from || [].concat(q.from).includes(state)) && holds(q.when));
  if (!s) return p.steps.some((q) => q.on === on) ? { to: state, say: p.otherwise || "Nothing happens.", give: [], solved: false } : null;
  const to = s.to ?? state;
  return { to, say: s.say, give: s.give || [], solved: to === p.end && state !== p.end };
}
