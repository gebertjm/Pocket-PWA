// SPOILERS. The end of Bare Ground, on paper: a house of the player's own has been
// taken down, and each of its rooms has left a paper. Which papers have to stay for
// somebody to work out where every room was?
import { beyond, inside, layout, opposite, stand, through } from "../../app/palimpsest/engine/grid.js";

const index = (content, [x, y]) => y * content.footprint.columns + x;
const inOrder = (a, b) => (a.side === b.side ? a.cell - b.cell : a.side < b.side ? -1 : 1);

// Every way a plate can stand: the squares it takes, as bits, and its doors, each
// with the square on the far side (-1 off the field). One list for each set of
// squares, with all the ways of facing.
const known = new WeakMap();
function ways(content, plate) {
  if (!known.has(content)) known.set(content, {});
  const all = known.get(content);
  if (all[plate]) return all[plate];
  const out = new Map();
  for (let turn = 0; turn < 4; turn++) for (let y = 0; y < content.footprint.rows; y++) for (let x = 0; x < content.footprint.columns; x++) {
    const room = stand(content, { plate, at: [x, y], turn });
    if (!room.cells.every((c) => inside(content, c))) continue;
    const mask = room.cells.reduce((m, c) => m | (1 << index(content, c)), 0);
    const doors = room.doors.map((d) => { const next = beyond(d.at, d.side); return { cell: index(content, d.at), side: d.side, next: inside(content, next) ? index(content, next) : -1 }; }).sort(inOrder);
    const key = doors.map((d) => d.cell + d.side).join();
    if (!out.has(mask)) out.set(mask, []);
    if (!out.get(mask).some((w) => w.key === key)) out.get(mask).push({ key, mask, doors });
  }
  return (all[plate] = [...out.values()]);
}

// What each room's paper says: where each of its doors goes. That's a room, or the
// wall of a room with no door there, or grass (which is also what's past the edge
// of the field). Of two doors on one side it says which is which, so they're always
// in one order.
export const GRASS = "grass";
export const papersOf = (content, sheet) => saying(content, sheet).slice(1);
function saying(content, sheet) {
  const plan = layout(content, sheet);
  return plan.rooms.map((room) => ({ plate: room.plate, doors: room.doors.map((d) => ({ side: d.side, cell: index(content, d.at), to: plan.on(beyond(d.at, d.side))?.plate || GRASS, wall: !!plan.on(beyond(d.at, d.side)) && !through(plan, d) })).sort(inOrder) }));
}

export const nameOf = (house) => house.map((r) => `${r.plate}:${r.mask}`).sort().join(" ");
export const plainly = (content, sheet) => layout(content, sheet).rooms.map((r) => ({ plate: r.plate, mask: r.cells.reduce((m, c) => m | (1 << index(content, c)), 0) }));

const meets = (way, door) => way.doors.some((d) => d.cell === door.next && d.side === opposite(door.side));

// What the grass shows without any paper: it's black where the fire was. If that
// and every paper still aren't enough, one more room has left its outline, and one
// more, until they are. So there's an answer for every house that can be signed.
const FIRES = ["furnace", "hearth"];
const marked = new WeakMap();
export function marksOf(content, sheet) {
  if (marked.has(sheet)) return marked.get(sheet);
  const rooms = plainly(content, sheet).slice(1);
  const marks = rooms.filter((r) => FIRES.includes(r.plate));
  marked.set(sheet, marks);
  const papers = papersOf(content, sheet);
  for (let s = survey(content, sheet, papers); !s.done; s = survey(content, sheet, papers)) marks.push(rooms.find((r) => s.stuck.includes(r.plate) && !marks.includes(r) && !s.placed.some((p) => p.plate === r.plate && p.mask === r.mask)));
  return marks;
}

// The field with some papers on it, and rooms put back where they might have been.
function field(content, sheet, papers) {
  const marks = marksOf(content, sheet);
  // On a mark there's that room and no other; and if all of its kind are marked,
  // it's nowhere else.
  const elsewhere = (plate, mask) => !marks.some((m) => m.plate === plate && m.mask === mask) && (marks.some((m) => m.mask & mask) || marks.filter((m) => m.plate === plate).length === sheet.filter((r) => r.plate === plate).length);
  const left = {};
  for (const r of sheet.slice(1)) left[r.plate] = (left[r.plate] || 0) + 1;
  // A paper goes with a kind of room: of two Crossings, either can have written it.
  const wrote = Object.fromEntries(Object.keys(left).map((plate) => [plate, papers.filter((p) => p.plate === plate).map((p) => ({ ...p, used: false }))]));
  const silent = Object.fromEntries(Object.keys(left).map((plate) => [plate, left[plate] - wrote[plate].length]));
  const at = new Array(content.footprint.columns * content.footprint.rows).fill(null);
  const placed = [];
  const asks = []; // { door, to }: what a paper says is through a door
  let taken = 0;

  // What a room asks for if it's the one that wrote a paper, facing this way.
  const reading = (way, doors) => (way.doors.every((d, i) => d.side === doors[i].side && (d.next >= 0 || doors[i].to === GRASS)) ? way.doors.map((door, i) => ({ to: doors[i].to, wall: doors[i].wall, door })) : null);
  // The ways of facing that go with what has been said about these squares, and
  // with what this room says itself.
  function facing(plate, turns, says) {
    const { mask } = turns[0];
    for (const s of says) {
      const room = s.door.next < 0 ? null : at[s.door.next];
      // Nothing is there yet, and the only room of that name is somewhere else.
      if (!room && s.to !== GRASS && (left[s.to] || 0) < (s.to === plate ? 2 : 1)) return [];
      if (room && (room.plate !== s.to || !room.turns.some((w) => meets(w, s.door) !== s.wall))) return [];
    }
    let some = turns;
    for (const a of asks) {
      if (a.door.next < 0 || !((mask >> a.door.next) & 1)) continue;
      if (a.to !== plate) return [];
      some = some.filter((w) => meets(w, a.door) !== a.wall);
    }
    return some;
  }
  // The ways a kind of room can stand on a square, or anywhere: each with the paper
  // that it wrote (`by`: only that one), or with none (`by`: null).
  function options(plate, cell = -1, by = undefined) {
    const out = [];
    for (const turns of ways(content, plate)) {
      const { mask } = turns[0];
      if (mask & taken || (cell >= 0 && !((mask >> cell) & 1)) || elsewhere(plate, mask)) continue;
      for (const paper of wrote[plate]) if (!paper.used && (by === undefined || by === paper)) for (const way of turns) {
        const says = reading(way, paper.doors);
        if (says && facing(plate, [way], says).length) out.push({ plate, mask, turns: [way], says, paper });
      }
      if (silent[plate] && !by) { const some = facing(plate, turns, []); if (some.length) out.push({ plate, mask, turns: some, says: [], paper: null }); }
    }
    return out;
  }
  function put(o) {
    const room = { plate: o.plate, mask: o.mask, turns: o.turns };
    if (o.paper) o.paper.used = true; else silent[o.plate]--;
    placed.push(room);
    asks.push(...o.says);
    taken |= o.mask;
    for (let c = 0; c < at.length; c++) if ((o.mask >> c) & 1) at[c] = room;
    left[o.plate]--;
  }
  function take(o) {
    left[o.plate]++;
    for (let c = 0; c < at.length; c++) if ((o.mask >> c) & 1) at[c] = null;
    taken &= ~o.mask;
    asks.length -= o.says.length;
    placed.pop();
    if (o.paper) o.paper.used = false; else silent[o.plate]++;
  }
  // Everything that has been said is so, and nothing is left to be said.
  const settled = () => asks.every((a) => a.to === GRASS || at[a.door.next]) && placed.every((room) => room.turns.some((way) => asks.every((a) => at[a.door.next] !== room || meets(way, a.door) !== a.wall)));
  const kinds = () => Object.keys(left).filter((plate) => left[plate]);
  // Each thing there is to wonder about, with all the answers: what is on a square
  // that somebody has spoken of, and where a room is.
  function* questions(single = false) {
    const seen = new Set();
    for (const m of marks) if (!(m.mask & taken)) yield options(m.plate, 31 - Math.clz32(m.mask));
    for (const a of asks) {
      if (a.to === GRASS || at[a.door.next] || seen.has(a.door.next)) continue;
      seen.add(a.door.next);
      yield left[a.to] ? options(a.to, a.door.next) : [];
    }
    for (const plate of kinds()) {
      if (!single) { yield options(plate); continue; }
      for (const paper of wrote[plate]) if (!paper.used) yield options(plate, -1, paper);
      if (silent[plate] === 1) yield options(plate, -1, null);
    }
  }
  const front = ways(content, sheet[0].plate).flat().find((w) => w.mask === 1 << index(content, sheet[0].at));
  left[sheet[0].plate] = 1; silent[sheet[0].plate] = 1; wrote[sheet[0].plate] = [];
  // The front hall never goes, and has a name over each of its doors.
  put({ plate: sheet[0].plate, mask: front.mask, turns: [front], says: reading(front, saying(content, sheet)[0].doors), paper: null });
  return { placed, put, take, settled, kinds, questions };
}

// ---------- Is there another? ----------

// Houses of the same rooms, behind the same front door, that agree with some
// papers. It stops at `limit`. Two are the same if every room is in the same place,
// whichever way it's facing. It gives up after `steps`, and says so.
export function houses(content, sheet, papers, limit = 2, steps = Infinity) {
  const f = field(content, sheet, papers);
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

// ---------- Can it be worked out? ----------

// The next surveyor. They ask one thing at a time: what is on that square, where is
// that room? When there's only one place it can be, it goes down, and they ask
// again. `ahead`: they also ask "what if it were there?", and strike out what would
// leave another room with nowhere to be. They never guess. Whatever they put down is
// so, and what they can't is where they got stuck.
export function survey(content, sheet, papers, ahead = true) {
  const f = field(content, sheet, papers);
  const hopeless = () => { for (const answers of f.questions(true)) if (!answers.length) return true; return false; };
  const one = (answers) => answers.length && answers.every((o) => o.mask === answers[0].mask && o.plate === answers[0].plate && o.paper === answers[0].paper);
  // In one place, whichever way it's facing: only what every way says is so.
  const sure = (answers) => { const [o] = answers; return answers.length === 1 ? o : { ...o, turns: answers.flatMap((a) => a.turns), says: o.says.filter((s) => answers.every((a) => a.says.some((t) => t.to === s.to && t.wall === s.wall && t.door.cell === s.door.cell && t.door.side === s.door.side))) }; };
  function certain() {
    const open = [];
    for (const answers of f.questions(true)) { if (one(answers)) return sure(answers); open.push(answers); }
    if (!ahead) return null;
    for (const answers of open.filter((a) => a.length < 12).sort((a, b) => a.length - b.length)) {
      const could = answers.filter((o) => { f.put(o); const no = hopeless(); f.take(o); return !no; });
      if (one(could)) return sure(could);
    }
    return null;
  }
  for (let o = certain(); o; o = certain()) f.put(o);
  return { done: !f.kinds().length, placed: f.placed.slice(1).map(({ plate, mask }) => ({ plate, mask })), stuck: f.kinds() };
}

const bits = (mask) => { let n = 0; for (let m = mask; m; m &= m - 1) n++; return n; };

// The fewest papers that are enough by some test, and every way to do it with that
// many. A set that isn't enough is grown for as long as it still isn't: whatever is
// enough has to have something from outside it, so few sets have to be tried.
export function fewest(papers, test) {
  const n = papers.length;
  const some = (mask) => papers.filter((_, i) => (mask >> i) & 1);
  const needs = [];
  const tried = new Map();
  const enough = (mask) => {
    if (needs.some((m) => !(m & mask))) return false;
    if (!tried.has(mask)) {
      tried.set(mask, test(some(mask)));
      if (!tried.get(mask)) {
        let not = mask;
        for (let i = 0; i < n; i++) if (!((not >> i) & 1) && !test(some(not | (1 << i)))) not |= 1 << i;
        needs.push(((1 << n) - 1) & ~not);
      }
    }
    return tried.get(mask);
  };
  if (!enough((1 << n) - 1)) return null;
  const by = Array.from({ length: n + 1 }, () => []);
  for (let mask = 0; mask < 1 << n; mask++) by[bits(mask)].push(mask);
  const room = by.findIndex((masks) => masks.some(enough));
  return { room, of: by[room].length, ways: by[room].filter(enough), enough };
}
