// Checks The Palimpsest's puzzles, documents and rooms as data, without
// playing them on screen. check(content, clues) gives a list of what is wrong,
// in words. scripts/palimpsest-check.mjs prints it; a unit test runs it on the
// real content and on content broken on purpose.
import { EPILOGUE } from "../app/palimpsest/content/epilogue.js";
import { apply, can, hollowOf, look, newExpedition, onSheet, options, sheetOf, so } from "../app/palimpsest/engine/expedition.js";
import { facesOf } from "../app/palimpsest/engine/grounds.js";
import { inside, parseCell, signature, stand } from "../app/palimpsest/engine/grid.js";
import { endOf, isState, startOf, statesOf } from "../app/palimpsest/engine/puzzles.js";
import { WORDS } from "../app/palimpsest/engine/rules.js";
import { seedFrom, stream } from "../app/palimpsest/engine/rng.js";

// Puzzles that are a single arrangement to find, and not steps to take.
const whole = (p) => Boolean(p.order || p.place || p.form);
const itemOf = (on) => /^with (\S+)$/.exec(on)?.[1];

// Every { word: about } in a condition, inside out.
function* wordsIn(when) {
  for (const [word, about] of Object.entries(when || {})) {
    if (word === "all" || word === "any") for (const w of about) yield* wordsIn(w);
    else if (word === "not") yield* wordsIn(about);
    else yield [word, about];
  }
}

// Every room of a ground, as [plate, scene], on all its sheets. A hollow in a
// wall is no one room's, and has no plate.
const roomsOf = (content) => facesOf(content).flatMap((face) => [...Object.entries(face.scenes), ...(face.hollow ? [[null, { parts: { hollow: face.hollow } }]] : [])]);
const scenesOf = (content) => roomsOf(content).map(([, scene]) => scene);

// Tools are the same on every ground, and are found on one of them.
const foundHere = (content, id) => !content.items[id].tool || (Object.hasOwn(content.plates, content.items[id].room) && !toolsBefore(content).includes(id));
const toolsBefore = (content) => { const g = content.after && content.grounds[content.after]; return g ? [...toolsBefore(g), ...Object.keys(g.items).filter((id) => g.items[id].tool && foundHere(g, id))] : []; };

// What each word of a condition is about.
const ABOUT = { hides: "plates", knows: "documents", has: "items", solved: "puzzles", attested: "truth", kept: "kept" };
// What the player can have chosen to keep.
const KEPT = ["plate", ...Object.keys(EPILOGUE.things)];

// What a thing also says and leads to after the end, as parts of its room.
const addedTo = (content) => facesOf(content).flatMap((face) => Object.entries(face.also || {}).flatMap(([plate, parts]) => Object.entries(parts).map(([key, part]) => [plate, key, part])));
// What a house drawn over this ground's gives.
const above = (content) => (content.yours ? [] : Object.values(content.over || {}).flatMap((g) => Object.values(g.puzzles).flatMap((p) => p.steps || []).flatMap((s) => s.give || [])));

// The sheet of a ground that a plate can be laid under, for the puzzle that does.
const olderFace = (content) => facesOf(content).find((face) => face.older) || content;

function references(content) {
  const out = [];
  const has = (kind, id) => (kind === "kept" ? KEPT.includes(id) : facesOf(content).some((face) => Object.hasOwn(kind === "truth" ? face.truth[face.sheet] : face[kind], id)));
  const need = (where, kind, id) => { if (!has(kind, id)) out.push(`${where}: there is no "${id}" in ${kind}.`); };
  const cond = (where, when) => {
    for (const [word, about] of wordsIn(when)) {
      if (!Object.hasOwn(WORDS, word)) { out.push(`${where}: no condition is called "${word}".`); continue; }
      for (const id of word === "hides" ? about.slice(0, 1) : [].concat(about)) need(where, ABOUT[word] || "plates", id);
    }
  };
  for (const [plate, scene] of roomsOf(content)) {
    if (plate) need(plate, "plates", plate);
    for (const [key, base] of Object.entries(scene.parts)) for (const part of [base, ...(base.cases || [])]) {
      const where = `${plate || "any room"}, ${key}`;
      for (const id of [part.document, part.reads].filter(Boolean)) need(where, "documents", id);
      if (part.take) need(where, "items", part.take);
      for (const id of [part.board, part.accepts, part.choose].filter(Boolean)) {
        need(where, "puzzles", id);
        if (content.puzzles[id] && content.puzzles[id].room !== plate) out.push(`${where}: "${id}" belongs in ${content.puzzles[id].room}.`);
      }
      cond(where, part.when);
    }
  }
  for (const [plate, key, part] of addedTo(content)) {
    if (!facesOf(content).some((face) => face.scenes[plate]?.parts[key])) out.push(`${plate}, ${key}: there is nothing there to add to.`);
    if (part.reads) need(`${plate}, ${key}`, "documents", part.reads);
    if (part.take) need(`${plate}, ${key}`, "items", part.take);
  }
  for (const [id, p] of Object.entries(content.puzzles)) {
    need(id, "plates", p.room);
    if (away(content, p)) continue;
    if (!["forever", "expedition"].includes(p.scope)) out.push(`${id}: its scope is "${p.scope}".`);
    for (const g of whole(p) ? p.give || [] : p.steps.flatMap((s) => s.give || [])) if (!has("documents", g) && !has("items", g)) out.push(`${id}: it gives "${g}", which is neither a document nor an item.`);
    if (p.order) {
      if ([...p.order.begin].sort().join() !== [...p.order.answer].sort().join()) out.push(`${id}: it doesn't begin with the same things it ends with.`);
      if (p.order.begin.join() === p.order.answer.join()) out.push(`${id}: it begins solved.`);
      continue;
    }
    if (p.place) {
      const { older } = olderFace(content);
      if (!Object.hasOwn(older.plates, p.place.answer.plate)) out.push(`${id}: the older sheet has no "${p.place.answer.plate}".`);
      else if (!p.place.spots.includes(endOf(p))) out.push(`${id}: its plate can't be laid where it belongs.`);
      continue;
    }
    if (p.form) {
      if (!isState(p, endOf(p))) out.push(`${id}: its answer isn't one of its choices.`);
      continue;
    }
    const states = statesOf(p);
    for (const s of p.steps) {
      cond(id, s.when);
      if (itemOf(s.on)) need(id, "items", itemOf(s.on));
      if (!s.say) out.push(`${id}: a step on "${s.on}" says nothing.`);
    }
    for (const [on] of p.choices || []) if (!p.steps.some((q) => q.on === on)) out.push(`${id}: choosing "${on}" does nothing.`);
    for (const b of p.panel || []) for (const s of b.down) if (!states.has(s)) out.push(`${id}: its ${b.name} switch is down in "${s}", which is no state of it.`);
    if (p.dial) for (const s of states) if (!Object.hasOwn(p.dial.at, s)) out.push(`${id}: its dial has no reading for "${s}".`);
  }
  for (const [id, item] of Object.entries(content.items)) if (item.room !== null && foundHere(content, id)) need(id, "plates", item.room);
  for (const id of Object.keys(content.items)) if (has("documents", id)) out.push(`"${id}" is both an item and a document.`);
  return out;
}

// Which conditions could hold, for someone who has `got` these things and can
// lay any room they like. Layouts are checked on their own, further down.
function could(content, when, got) {
  return Object.entries(when || {}).every(([word, about]) => {
    if (word === "all") return about.every((w) => could(content, w, got));
    if (word === "any") return about.some((w) => could(content, w, got));
    if (word === "not") return true;
    if (word === "kept") return true;
    if (word === "hides") return Object.entries(content.puzzles).some(([id, p]) => p.place && got.puzzles.has(id));
    return ABOUT[word] && ABOUT[word] !== "truth" ? got[ABOUT[word]].has(about) : true;
  });
}

const away = (content, p) => Boolean(p.ground) && p.ground !== content.id;

// What this ground counts on from another has to be there to be had, without
// anything that this one only has from there.
function abroad(content) {
  const out = [];
  for (const [id, p] of Object.entries(content.puzzles)) if (away(content, p) && !gather(content.grounds[p.ground], null, true).puzzles.has(id)) out.push(`${id}: it can't be solved on ${p.ground}.`);
  for (const [id, ground] of Object.entries(content.elsewhere || {})) if (!gather(content.grounds[ground]).documents.has(id)) out.push(`${id}: it can't be found on ${ground}.`);
  return out;
}

const earlier = (content) => (content.after ? [...earlier(content.grounds[content.after]), ...content.grounds[content.after].papers] : []);

// Starts with nothing and keeps adding what can be reached until nothing
// changes. `without` leaves one puzzle unsolved. `order` is puzzles as solved.
function gather(content, without = null, strict = false) {
  // On a later ground, everything from the ones before has been read.
  const got = { documents: new Set([...earlier(content), ...above(content)]), items: new Set(), puzzles: new Set(), met: new Set(), order: [] };
  // What is done or found on another ground is there already (`abroad` checks it).
  for (const [id, p] of Object.entries(content.puzzles)) if (away(content, p)) got.puzzles.add(id);
  if (!strict) for (const id of Object.keys(content.elsewhere || {})) got.documents.add(id);
  const size = () => got.documents.size + got.items.size + got.puzzles.size + got.met.size;
  const give = (list) => { for (const g of list || []) (content.documents[g] ? got.documents : got.items).add(g); };
  for (let before = -1; before !== size();) {
    before = size();
    for (const scene of scenesOf(content)) for (const base of Object.values(scene.parts)) {
      for (const part of [base, ...(base.cases || []).map((c) => ({ ...base, ...c }))]) {
        if (part.gone || !could(content, part.when, got)) continue;
        for (const id of [part.document, part.reads].filter(Boolean)) got.documents.add(id);
        if (part.take) got.items.add(part.take);
        for (const id of [part.board, part.accepts, part.choose].filter(Boolean)) got.met.add(id);
      }
    }
    for (const [, , part] of addedTo(content)) if (could(content, part.when, got)) { give([part.reads, part.take].filter(Boolean)); }
    for (const id of got.met) {
      const p = content.puzzles[id];
      if (id === without) continue;
      if (whole(p)) { give(p.give); if (!got.puzzles.has(id)) got.order.push(id); got.puzzles.add(id); continue; }
      for (const s of pathsFrom(content, p, got).steps) give(s.give);
      if (pathsFrom(content, p, got).states.has(p.end)) { if (!got.puzzles.has(id)) got.order.push(id); got.puzzles.add(id); }
    }
  }
  return got;
}

// The steps that can be taken from a state, each with everything it asks for.
// The engine takes the first that matches, so each also needs the ones before
// it for the same action not to.
function stepsFrom(p, state) {
  const out = [];
  for (const on of new Set(p.steps.map((s) => s.on))) {
    const before = [];
    for (const s of p.steps) {
      if (s.on !== on || (s.from && ![].concat(s.from).includes(state))) continue;
      out.push({ s, to: s.to ?? state, whens: [...(s.when ? [s.when] : []), ...before.map((when) => ({ not: when }))] });
      if (!s.when) break; // nothing after it is ever reached
      before.push(s.when);
    }
  }
  return out;
}

// The states a machine can get to, and the steps on the way.
function pathsFrom(content, p, got) {
  const states = new Set([p.start]);
  const steps = new Set();
  const open = (s) => could(content, s.when, got) && (!itemOf(s.on) || got.items.has(itemOf(s.on)));
  for (const state of states) for (const { s, to } of stepsFrom(p, state)) {
    if (!open(s)) continue;
    steps.add(s);
    states.add(to);
  }
  return { states, steps: [...steps] };
}

// What a puzzle, or something in a room, is waiting for: names of puzzles.
function waitsFor(content, id) {
  const p = content.puzzles[id];
  const out = new Set();
  const givers = (g) => Object.entries(content.puzzles).filter(([, q]) => (whole(q) ? q.give || [] : q.steps.flatMap((s) => s.give || [])).includes(g)).map(([k]) => k);
  const add = (when) => { for (const [word, about] of wordsIn(when)) { if (word === "solved") out.add(about); if (word === "knows" || word === "has") givers(about).forEach((k) => out.add(k)); } };
  for (const s of p.steps || []) { add(s.when); if (itemOf(s.on)) givers(itemOf(s.on)).forEach((k) => out.add(k)); }
  for (const scene of scenesOf(content)) for (const base of Object.values(scene.parts)) for (const part of [base, ...(base.cases || [])]) if ([part.board, part.accepts, part.choose].includes(id)) add(part.when);
  return out;
}

function loopFrom(content, id, seen = []) {
  if (seen.includes(id)) return [...seen.slice(seen.indexOf(id)), id];
  for (const next of waitsFor(content, id)) { const loop = content.puzzles[next] && loopFrom(content, next, [...seen, id]); if (loop) return loop; }
  return null;
}

function reachableContent(content) {
  const got = gather(content);
  const out = [];
  const stuck = Object.keys(content.puzzles).filter((id) => !got.puzzles.has(id));
  const loops = new Set();
  for (const id of stuck) {
    const loop = loopFrom(content, id);
    if (loop) {
      const key = [...new Set(loop)].sort().join();
      if (!loops.has(key)) out.push(`These wait for each other: ${loop.join(" → ")}.`);
      loops.add(key);
    } else out.push(got.met.has(id) ? `${id}: it can't be solved.` : `${id}: nothing in any room leads to it.`);
  }
  for (const id of content.papers) if (!got.documents.has(id)) out.push(`${id}: this document can't be found.`);
  for (const id of Object.keys(content.items)) if (foundHere(content, id) && !got.items.has(id)) out.push(`${id}: this item can't be picked up.`);
  return out;
}

// Everything a puzzle expects to have been learned is taught somewhere that
// doesn't need that puzzle first. Documents are kept for good, so one is enough.
function taught(content) {
  const out = [];
  const all = Object.values(content.documents).flatMap((d) => d.teaches || []);
  for (const [id, p] of Object.entries(content.puzzles)) {
    const before = new Set([...content.taught, ...[...gather(content, id).documents].flatMap((d) => content.documents[d].teaches || [])]);
    for (const lesson of p.uses || []) if (!before.has(lesson)) out.push(`${id}: ${all.includes(lesson) ? `"${lesson}" is only taught after it` : `nothing teaches "${lesson}"`}.`);
  }
  return out;
}

// What has to hold on the ground, all at once, to solve a puzzle: its room and
// its items' rooms within reach, and the conditions along its shortest way.
export function groundFor(content, id, items = new Set()) {
  const p = content.puzzles[id];
  const whens = [{ reachable: p.room }];
  if (!whole(p)) {
    const from = new Map([[p.start, null]]);
    for (const state of from.keys()) for (const step of stepsFrom(p, state)) if (!from.has(step.to)) from.set(step.to, { ...step, state });
    for (let at = from.get(p.end); at; at = from.get(at.state)) {
      whens.push(...at.whens);
      if (itemOf(at.s.on)) items.add(itemOf(at.s.on));
    }
  }
  for (const item of items) if (content.items[item]?.room) whens.push({ reachable: content.items[item].room });
  // Only what is about the ground: the rest is checked by gathering.
  return { all: whens.filter((when) => ![...wordsIn(when)].some(([word]) => ABOUT[word])) };
}

// Lays a whole sheet as it's given, in any order that works, with every plate to
// hand. For the ground where nothing stood, so that nothing can be looked up.
// `under` is the house below, for the second that is drawn there.
export function layAll(content, plan, { seed = "K7M2QX", under } = {}) {
  let run = newExpedition(content, { seed, under });
  let todo = plan.filter((e) => String(e.at) !== String(content.start.at));
  for (let before = -1; before !== todo.length;) {
    before = todo.length;
    todo = todo.filter((e) => {
      const all = [...run.tray, ...run.cabinet];
      const action = { type: "lay", slot: all.indexOf(e.plate), at: e.at, turn: e.turn };
      const open = { ...run, tray: all, cabinet: [] };
      if (action.slot < 0 || can(content, open, action)) return true;
      run = { ...apply(content, open, action), tray: all.filter((_, i) => i !== action.slot), cabinet: [] };
      return false;
    });
  }
  return todo.length ? null : run;
}

// Looks for rooms that could stand so, for the coherence there is and with
// every plate to hand: first among true rooms, then by laying at random.
export function findLayout(content, id, tries = 1500) {
  if (content.faces) return findBoth(content, id);
  const when = groundFor(content, id);
  const others = Object.keys(content.puzzles).filter((q) => q !== id && content.puzzles[q].scope === "forever" && !content.stays?.[q]); // a room that stays would come too soon
  const base = newExpedition(content, { seed: "K7M2QX", from: { solved: others } });
  const all = [...base.tray, ...base.cabinet];
  const open = { ...base, tray: all, cabinet: [] };
  const layOf = (o) => ({ type: "lay", slot: o.slot, at: o.at, turn: o.turn });
  // Keeps every plate in hand, whatever the tray's size.
  const lay = (run, o) => { const next = apply(content, run, layOf(o)); return { ...next, tray: run.tray.filter((_, i) => i !== o.slot), cabinet: [] }; };
  if (so(content, open, when)) return open;
  const entries = Object.values(content.truth[content.sheet]);
  const seen = new Set();
  for (const queue = [open]; queue.length;) {
    const run = queue.shift();
    for (const e of entries) {
      const o = { slot: run.tray.indexOf(e.plate), at: e.at, turn: e.turn };
      if (o.slot < 0 || can(content, run, layOf(o))) continue;
      const next = lay(run, o);
      const key = sheetOf(content, next).map((r) => r.plate + r.at).sort().join();
      if (seen.has(key)) continue;
      seen.add(key);
      if (so(content, next, when)) return next;
      queue.push(next);
    }
  }
  const next = stream(seedFrom(7), "check");
  for (let n = 0; n < tries; n++) {
    let run = open;
    for (let k = 0; k < 10; k++) {
      const list = options(content, run).filter((o) => o.misfits.length < 2);
      if (!list.length) break;
      run = lay(run, list[Math.floor(next() * list.length)]);
      if (so(content, run, when)) return run;
    }
  }
  return null;
}

// The same on two sheets: everything as it really stood, on both, and then as
// many rooms fewer as there can be. What is left has to be payable.
function findBoth(content, id) {
  const [older, newer] = facesOf(content);
  const items = new Set();
  const whens = groundFor(content, id, items).all;
  const room = content.puzzles[id].room;
  const plates = (when) => [...wordsIn(when)].flatMap(([, about]) => [].concat(about));
  // Something of the older sheet's used on the newer has to be left for it.
  const left = [...items].filter((i) => content.items[i]?.room && !Object.hasOwn(newer.plates, content.items[i].room) && Object.hasOwn(newer.plates, room));
  for (const i of left) whens.push({ reachable: Object.values(content.puzzles).find((p) => p.steps?.some((s) => s.leave === i)).room });
  const raised = left.length > 0 || [...items].some((i) => content.items[i]?.room === null);
  const works = (run) => whens.every((when) => facesOf(content).some((face) => plates(when).every((plate) => Object.hasOwn(face.plates, plate)) && so(face, onSheet(run, face.sheet), when)))
    && (!raised || [...look(newer, onSheet(run, newer.sheet)).reach].some((r) => hollowOf(newer, onSheet(run, newer.sheet), r).length));
  const others = Object.keys(content.puzzles).filter((q) => q !== id && content.puzzles[q].scope === "forever" && !content.stays?.[q]);
  const base = newExpedition(content, { seed: "K7M2QX", from: { solved: others } });
  // Lays all of these that can be, in any order, with every plate to hand.
  const lay = (rooms, coherence) => {
    let run = { ...base, coherence };
    let todo = rooms;
    for (let before = -1; before !== todo.length;) {
      before = todo.length;
      todo = todo.filter(([face, entry]) => {
        const on = onSheet(run, face.sheet);
        const all = { ...on, tray: [...on.tray, ...on.cabinet], cabinet: [] };
        const action = { type: "lay", slot: all.tray.indexOf(entry.plate), at: entry.at, turn: entry.turn };
        if (action.slot < 0 || can(face, all, action)) return true;
        const next = apply(face, all, action);
        run = { ...next, tray: all.tray.filter((_, i) => i !== action.slot), cabinet: [] };
        return false;
      });
    }
    return todo.length ? null : run;
  };
  if (works(base)) return base;
  let rooms = [older, newer].flatMap((face) => Object.values(face.truth[face.sheet]).filter((e) => !face.plates[e.plate].lost && !sheetOf(face, base).some((r) => r.plate === e.plate && String(r.at) === String(e.at))).map((e) => [face, e]));
  const rich = lay(rooms, 999);
  const next = stream(seedFrom(11), "both");
  // Not as they really stood, then: laid at random, with only the plates that
  // could have something to do with it.
  if (!rich || !works(rich)) {
    const wanted = new Set(whens.flatMap(plates));
    const some = (face) => Object.entries(face.plates).filter(([plate, p]) => wanted.has(plate) || p.conducts || p.emits || p.hiding || p.starter).flatMap(([plate, p]) => new Array(p.copies).fill(plate));
    const open = { ...base, tray: some(older), cabinet: [], other: { ...base.other, tray: some(newer), cabinet: [] } };
    for (let n = 0; n < 4000; n++) {
      let run = open;
      for (let k = 0; k < 9; k++) {
        const face = facesOf(content)[next() < 0.4 ? 0 : 1];
        const on = onSheet(run, face.sheet);
        const list = options(face, on).filter((o) => o.misfits.length < 2);
        if (!list.length) continue;
        const o = list[Math.floor(next() * list.length)];
        run = { ...apply(face, on, { type: "lay", slot: o.slot, at: o.at, turn: o.turn }), tray: on.tray.filter((_, i) => i !== o.slot), cabinet: [] };
        if (works(run)) return run;
      }
    }
    return null;
  }
  for (let n = 0; n < 40; n++) {
    let least = rooms;
    const mixed = rooms.map((r) => [next(), r]).sort((a, b) => a[0] - b[0]).map(([, r]) => r);
    // Again and again: a room can go once those beyond it have.
    for (let before = null; before !== least;) {
      before = least;
      for (const one of mixed) {
        const fewer = least.filter((r) => r !== one);
        const run = fewer.length < least.length && lay(fewer, 999);
        if (run && works(run)) least = fewer;
      }
    }
    const run = lay(least, content.rules.coherence);
    if (run && works(run)) return run;
  }
  return null;
}

// Puzzles that need more than their own room to stand.
export const needsGround = (content, id) => groundFor(content, id).all.length > 1;

function* permutations(list) {
  if (list.length < 2) { yield list; return; }
  for (let i = 0; i < list.length; i++) for (const rest of permutations([...list.slice(0, i), ...list.slice(i + 1)])) yield [list[i], ...rest];
}

// The arrangements that fit every clue. For a plate on an older sheet, the
// places it could lie: the clues are given the room, and what stood over it.
export const answers = (puzzle, clues, content = null) => (puzzle.form
  ? puzzle.form.blanks.reduce((lists, b) => lists.flatMap((l) => Object.keys(b.choices).map((c) => [...l, c])), [[]]).filter((list) => clues.every((c) => c.holds(list)))
  : puzzle.place
  ? puzzle.place.spots.filter((spot) => { const [cell, turn] = spot.split(" "); const room = stand(content.older, { plate: puzzle.place.answer.plate, at: parseCell(cell), turn: Number(turn) }); return clues.every((c) => c.holds(room, content)); }).map((spot) => [spot])
  : [...permutations([...puzzle.order.begin])].filter((list) => clues.every((c) => c.holds(list))));

function deductions(content, clues) {
  const out = [];
  for (const [id, p] of Object.entries(content.puzzles)) {
    if (!whole(p)) continue;
    if (away(content, p)) continue;
    if (!clues[id]) { out.push(`${id}: no clues are written down for it in scripts/palimpsest-clues.mjs.`); continue; }
    const fit = answers(p, clues[id], olderFace(content));
    if (fit.length !== 1) out.push(`${id}: ${fit.length} arrangements fit its clues.`);
    else if (fit[0].join(" ") !== endOf(p)) out.push(`${id}: the clues lead to ${fit[0].join(", ")}, not to its answer.`);
  }
  return out;
}

// Every way a plate can stand on the footprint, one for each that looks different.
export function standings(content, plate) {
  const out = new Map();
  const { columns, rows } = content.footprint;
  for (let turn = 0; turn < 4; turn++) for (let x = 0; x < columns; x++) for (let y = 0; y < rows; y++) {
    const room = stand(content, { plate, at: [x, y], turn });
    if (room.cells.every((c) => inside(content, c))) out.set(signature(room), room);
  }
  return [...out.values()];
}

// Every way some rooms can stand together that fits the clues. `rooms` has a name
// for each, and which true room it is: the plate is that one's. A clue is asked
// as soon as the rooms it is about are down, which is what makes this quick.
export function arrangements(content, { rooms, clues }) {
  const plates = Object.keys(rooms).sort((a, b) => clues.filter((c) => c.of.join() === b).length - clues.filter((c) => c.of.join() === a).length);
  const out = [];
  const place = (all, taken) => {
    const next = plates.find((p) => !all[p]);
    if (!next) { out.push(all); return; }
    const ready = clues.filter((c) => c.of.includes(next) && c.of.every((r) => r === next || all[r]));
    for (const room of standings(content, content.truth[content.sheet][rooms[next]].plate)) {
      if (room.cells.some((c) => taken.has(String(c)))) continue;
      const with_ = { ...all, [next]: room };
      if (ready.every((c) => c.holds(with_))) place(with_, new Set([...taken, ...room.cells.map(String)]));
    }
  };
  place({}, new Set([String(content.start.at)]));
  return out;
}

// The clues to where rooms stood: each can be read somewhere, and together they
// leave one arrangement, which is how the rooms really stood.
function places(content, where) {
  const out = [];
  for (const { text, source: [kind, id], of } of where.clues) {
    const there = kind === "document" ? content.documents[id] : kind === "survival" ? content.survivals.find((s) => s.id === id)?.say : id === "about" ? content.scenes[kind]?.about : content.scenes[kind]?.parts[id];
    if (!there) out.push(`"${text}": there is no ${kind} "${id}" to learn it from.`);
    for (const plate of of) if (!where.rooms[plate]) out.push(`"${text}": it is about "${plate}", which isn't one of the rooms.`);
  }
  if (out.length) return out;
  const fit = arrangements(content, where);
  if (fit.length !== 1) return [`Where rooms stood: ${fit.length} arrangements fit the clues.`];
  for (const [plate, id] of Object.entries(where.rooms)) if (signature(fit[0][plate]) !== signature(stand(content, content.truth[content.sheet][id]))) out.push(`Where rooms stood: the clues put ${plate} in the wrong place.`);
  return out;
}

export function check(content, clues = {}, where = null) {
  const broken = references(content);
  if (broken.length) return broken; // the rest would only trip over these
  const out = [...abroad(content), ...reachableContent(content), ...taught(content), ...deductions(content, clues), ...(where?.clues ? places(content, where) : [])];
  for (const id of Object.keys(content.puzzles)) if (!away(content, content.puzzles[id]) && startOf(content.puzzles[id]) !== endOf(content.puzzles[id]) && !(where?.plan ? ((run) => run && so(content, run, groundFor(content, id)) && so(content, run, { reachable: content.puzzles[id].room }))(layAll(content, where.plan, where)) : findLayout(content, id))) out.push(`${id}: the rooms it needs can't stand together for ${content.rules.coherence} coherence.`);
  return out;
}

// For the printed report: the order things can be solved in.
export const solvingOrder = (content) => gather(content).order;
