// Puzzles, as small machines written in content/puzzles.js. There are four
// kinds:
//   steps  { start, end, steps: [{ from, on, when, to, say, give, leave }] }
//          The first step that matches is taken. `from` may be left out (any
//          state) or be a list; `to` may be left out (stay). `leave` names
//          something you had with you that stays behind.
//   order  { order: { begin, answer } }: put things in order by swapping two.
//   place  { place: { answer: { plate, at, turn }, spots } }: lay one plate on an
//          older sheet. A state is where it lies ("D4 0"), or "" if nowhere.
//   form   { form: { blanks: [{ id, label, choices: { id: { text, mentions } } }],
//          answer } }: fill in every blank and send it, once an expedition. A
//          state is what was sent ("a b c"), or "". It never says what is wrong.
// `scope` is how long being solved lasts: "forever" or "expedition".
// A machine's state is a short text, kept in run.machines.

import { cellName } from "./grid.js";

const joined = (list) => list.join(" ");
export const spotOf = ({ at, turn }) => `${cellName(at)} ${turn}`;
export const startOf = (p) => (p.order ? joined(p.order.begin) : p.place || p.form ? "" : p.start);
export const endOf = (p) => (p.order ? joined(p.order.answer) : p.place ? spotOf(p.place.answer) : p.form ? joined(p.form.answer) : p.end);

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
  if (p.place) return state === "" || p.place.spots.includes(state);
  if (p.form) return state === "" || isFilled(p, state);
  return statesOf(p).has(state);
}

const isFilled = (p, state) => { const list = state.split(" "); return list.length === p.form.blanks.length && p.form.blanks.every((b, i) => Object.hasOwn(b.choices, list[i])); };

// What can be written in a blank by someone who has read these documents: only
// names and days that one of them mentions.
export function writable(content, blank, known) {
  const read = [...known].map((id) => content.documents[id]).filter(Boolean).map((d) => [d.title, ...d.lines].join("\n")).join("\n");
  return Object.keys(blank.choices).filter((id) => read.includes(blank.choices[id].mentions));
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
  if (p.place) {
    const to = /^lay (.+)$/.exec(on)?.[1];
    if (!p.place.spots.includes(to)) return null;
    if (state === endOf(p)) return { to: state, say: p.say.after, give: [], solved: false };
    const solved = to === endOf(p);
    return { to, say: solved ? p.say.solved : p.say.wrong, give: solved ? p.give || [] : [], solved };
  }
  if (p.form) {
    const sent = /^send (.+)$/.exec(on)?.[1];
    if (!sent || !isFilled(p, sent)) return null;
    if (state) return { to: state, say: state === endOf(p) ? p.say.after : p.say.once, give: [], solved: false };
    const solved = sent === endOf(p);
    return { to: sent, say: solved ? p.say.solved : p.say.wrong, give: solved ? p.give || [] : [], solved };
  }
  const s = p.steps.find((q) => q.on === on && (!q.from || [].concat(q.from).includes(state)) && holds(q.when));
  if (!s) return p.steps.some((q) => q.on === on) ? { to: state, say: p.otherwise || "Nothing happens.", give: [], solved: false } : null;
  const to = s.to ?? state;
  return { to, say: s.say, give: s.give || [], leave: s.leave || null, solved: to === p.end && state !== p.end };
}
