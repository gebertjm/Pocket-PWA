// The end of Bare Ground: a copy of the house that the player signed is taken down,
// and each of its rooms leaves a paper. Which of them have to stay for somebody else
// to work out where every room was? Any house that can be signed will do.
import { building, cleanBare, openHouses, unwritten } from "./bare.js";
import { checkSheet, cleanCuts } from "./expedition.js";
import { beyond, inside, layout, opposite, stand, through } from "./grid.js";
import { groundsOf } from "./grounds.js";
import { holds } from "./rules.js";

// ---------- Taking it down ----------

// It's begun once every building is down and every card is written.
export const endOpen = (content, record) => openHouses(content, record).length === content.bare.houses.length && content.bare.houses.every((h) => record.houses[h.id].best !== null) && !unwritten(content, record).length;

// A copy of a signed house, as a building (`field`, as fieldOf() gives). Rooms of one
// kind are numbered. Nothing has a last job. The table isn't anybody's, and Miss Lorne
// has something else to ask for.
let copy = null;
export function ownField(content, { sheet, cut }) {
  const key = JSON.stringify([sheet, cut]);
  if (copy?.key === key) return copy;
  const { own } = content.bare;
  const { blank, also, ...fair } = groundsOf(content).find((g) => g.blank);
  const seen = {};
  const [start, ...rest] = sheet;
  const rooms = Object.fromEntries(rest.map((r) => { const n = (seen[r.plate] = (seen[r.plate] || 0) + 1); return [r.plate + (n > 1 ? n : ""), r]; }));
  const people = fair.wishes.filter((w) => own.leave[w.id]);
  const alone = { all: people.filter((w) => w.id !== "lorne").map((w) => ({ not: { stands: w.plate } })) };
  const plates = Object.fromEntries(Object.entries(fair.plates).map(([id, { moreTray, ...plate }]) => [id, plate]));
  const face = { ...fair, plates, wishes: people.map((w) => (w.id === "lorne" ? { ...w, say: own.last, when: alone } : w)) };
  copy = { ...own, key, id: "own", own: true, sheet, cut, start, rooms, content: face, asked: fair.wishes, jobs: {}, cards: {}, b: building(face, start, rooms, {}, null, cut) };
  return copy;
}
// Who has left with what they had asked for, once these rooms have gone in this order.
export function gladOf({ b, rooms, content }, lifted) {
  let mask = b.full;
  return lifted.flatMap((name) => {
    const { facts } = b.at(mask);
    mask = b.without(mask, b.names.indexOf(name));
    return content.wishes.filter((w) => w.plate === rooms[name].plate && holds(facts, w.when)).map((w) => w.id);
  });
}

// The record of it, beside those of the buildings: the copy, the rooms lifted, whether
// they have gone on to the papers (`out`) and those chosen, by the names of their rooms;
// and how it ended, the last time it did: { papers, spare, glad }.
export const beginOwn = ({ sheet, cut }, was = null) => ({ sheet, cut, read: was?.read ?? false, lifted: [], out: false, papers: [], won: was?.won ?? null });
function cleanOwn(content, raw) {
  const sheet = checkSheet(groundsOf(content).find((g) => g.blank), raw?.sheet);
  if (!sheet) return null;
  const field = ownField(content, { sheet, cut: cleanCuts(raw.cut) });
  const { b, asked } = field;
  // Only what could have been signed.
  if (!asked.every((w) => holds(b.at(b.full).facts, w.when))) return null;
  const listed = (list) => (Array.isArray(list) ? list : []);
  const { lifted, mask } = b.after(listed(raw.lifted));
  const small = (n) => Number.isInteger(n) && n >= 0 && n <= b.names.length;
  const { papers, spare, glad } = raw.won || {};
  const won = small(papers) && small(glad) ? { papers, spare: Object.hasOwn(field.content.plates, spare) ? spare : null, glad } : null;
  return { sheet: field.sheet, cut: field.cut, read: raw.read === true, lifted, out: raw.out === true && !mask, papers: b.names.filter((name) => listed(raw.papers).includes(name)), won };
}
export function cleanAll(content, raw) {
  const record = cleanBare(content, raw);
  const own = endOpen(content, record) ? cleanOwn(content, raw?.own) : null;
  return own ? { ...record, on: raw.on === "own" ? "own" : record.on, own } : record;
}

// ---------- The papers ----------

const index = (content, [x, y]) => y * content.footprint.columns + x;
export const bitsOf = (content, room) => room.cells.reduce((m, c) => m | (1 << index(content, c)), 0);
const inOrder = (a, b) => (a.side === b.side ? a.cell - b.cell : a.side < b.side ? -1 : 1);

// Every way a plate can stand: the squares it takes, as bits, and its doors, each with
// the square on the far side (-1 off the field). One list for each set of squares, with
// all the ways of facing.
const known = new WeakMap();
function ways(content, plate) {
  if (!known.has(content)) known.set(content, {});
  const all = known.get(content);
  if (all[plate]) return all[plate];
  const out = new Map();
  for (let turn = 0; turn < 4; turn++) for (let y = 0; y < content.footprint.rows; y++) for (let x = 0; x < content.footprint.columns; x++) {
    const room = stand(content, { plate, at: [x, y], turn });
    if (!room.cells.every((c) => inside(content, c))) continue;
    const mask = bitsOf(content, room);
    const doors = room.doors.map((d) => { const next = beyond(d.at, d.side); return { cell: index(content, d.at), side: d.side, next: inside(content, next) ? index(content, next) : -1 }; }).sort(inOrder);
    const key = doors.map((d) => d.cell + d.side).join();
    if (!out.has(mask)) out.set(mask, []);
    if (!out.get(mask).some((w) => w.key === key)) out.get(mask).push({ key, mask, doors });
  }
  return (all[plate] = [...out.values()]);
}

// What each room's paper says: where each of its doors goes. That's a room, or the wall
// of a room with no door there, or grass (which is also what's past the edge of the
// field). Of two doors on one side it says which is which, so they're always in one
// order. A doorway that was cut isn't on any plate, so to whoever reads this it's a wall.
export const GRASS = "grass";
function saying(content, sheet) {
  const plan = layout(content, sheet);
  return plan.rooms.map((room) => ({ plate: room.plate, doors: room.doors.map((d) => { const next = plan.on(beyond(d.at, d.side)); return { side: d.side, cell: index(content, d.at), to: next?.plate || GRASS, wall: !!next && !through(plan, d) }; }).sort(inOrder) }));
}
// One for each room of the sheet but the first, and what is over the doors of that.
export const papersOf = (content, sheet) => saying(content, sheet).slice(1);
export const overDoors = (content, sheet) => saying(content, sheet)[0];
// Where each room is, whichever way it's facing.
export const placesOf = (content, sheet) => layout(content, sheet).rooms.map((r) => ({ plate: r.plate, mask: bitsOf(content, r) }));

const meets = (way, door) => way.doors.some((d) => d.cell === door.next && d.side === opposite(door.side));
const same = (a) => (b) => a.plate === b.plate && a.mask === b.mask;

// What the grass shows without any paper: it's black where a fire was. If that and
// every paper still aren't enough, one more room has left its outline, and one more,
// until they are. So there's an answer for every house.
const FIRES = ["furnace", "hearth"];
const marked = new WeakMap();
export function marksOf(content, sheet) {
  if (marked.has(sheet)) return marked.get(sheet);
  const rooms = placesOf(content, sheet).slice(1);
  const marks = rooms.filter((r) => FIRES.includes(r.plate));
  marked.set(sheet, marks);
  const papers = papersOf(content, sheet);
  for (let s = survey(content, sheet, papers); !s.done; s = survey(content, sheet, papers)) marks.push(rooms.find((r) => !marks.includes(r) && !s.placed.some(same(r))));
  return marks;
}

// The field with some papers on it, and rooms put back where they might have been.
export function fieldWith(content, sheet, papers) {
  const marks = marksOf(content, sheet);
  // On a mark there's that room and no other; and if all of its kind are marked, it's
  // nowhere else.
  const elsewhere = (plate, mask) => !marks.some(same({ plate, mask })) && (marks.some((m) => m.mask & mask) || marks.filter((m) => m.plate === plate).length === sheet.filter((r) => r.plate === plate).length);
  const left = {};
  for (const r of sheet.slice(1)) left[r.plate] = (left[r.plate] || 0) + 1;
  // A paper goes with a kind of room: of two Crossings, either can have written it. Two
  // that say the same are as good as each other.
  const wrote = Object.fromEntries(Object.keys(left).map((plate) => [plate, papers.filter((p) => p.plate === plate).map((p) => ({ doors: p.doors, says: p.doors.map((d) => d.side + d.to + d.wall).join(), used: false }))]));
  const silent = Object.fromEntries(Object.keys(left).map((plate) => [plate, left[plate] - wrote[plate].length]));
  const at = new Array(content.footprint.columns * content.footprint.rows).fill(null);
  const placed = [];
  const asks = []; // { door, to, wall }: what a paper says is through a door
  let taken = 0;

  // What a room asks for if it's the one that wrote a paper, facing this way.
  const reading = (way, doors) => (way.doors.every((d, i) => d.side === doors[i].side && (d.next >= 0 || doors[i].to === GRASS)) ? way.doors.map((door, i) => ({ to: doors[i].to, wall: doors[i].wall, door })) : null);
  // The ways of facing that go with what has been said about these squares, and with
  // what this room says itself.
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
  // The ways a kind of room can stand on a square, or anywhere: each with the paper that
  // it wrote (`by`: only that one), or with none (`by`: null).
  function options(plate, cell = -1, by = undefined) {
    const out = [];
    const mine = wrote[plate].filter((p, i, all) => !p.used && (by === undefined ? !all.slice(0, i).some((q) => !q.used && q.says === p.says) : p === by));
    for (const turns of ways(content, plate)) {
      const { mask } = turns[0];
      if (mask & taken || (cell >= 0 && !((mask >> cell) & 1)) || elsewhere(plate, mask)) continue;
      for (const paper of mine) for (const way of turns) {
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
  // Each thing there is to wonder about, with all the answers: what is on a square that
  // somebody has spoken of, and where a room is.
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
  const [hall] = sheet;
  const front = ways(content, hall.plate).flat().find((w) => w.mask === 1 << index(content, hall.at));
  left[hall.plate] = 1; silent[hall.plate] = 1; wrote[hall.plate] = [];
  // The front hall never goes, and has a name over each of its doors.
  put({ plate: hall.plate, mask: front.mask, turns: [front], says: reading(front, overDoors(content, sheet).doors), paper: null });
  return { marks, placed, put, take, settled, kinds, questions };
}

// The next surveyor. They ask one thing at a time: what is on that square, where is that
// room? When there's only one place it can be, it goes down, and they ask again. When
// nothing is certain they ask "what if it were there?", and strike out what would leave
// another room with nowhere to be. They never guess. Whatever they put down is so, and
// what they can't is where they got stuck.
export function survey(content, sheet, papers) {
  const f = fieldWith(content, sheet, papers);
  const hopeless = () => { for (const answers of f.questions(true)) if (!answers.length) return true; return false; };
  const one = (answers) => answers.length && answers.every((o) => same(answers[0])(o) && o.paper === answers[0].paper);
  // In one place, whichever way it's facing: only what every way says is so.
  const sure = (answers) => { const [o] = answers; return answers.length === 1 ? o : { ...o, turns: answers.flatMap((a) => a.turns), says: o.says.filter((s) => answers.every((a) => a.says.some((t) => t.to === s.to && t.wall === s.wall && t.door.cell === s.door.cell && t.door.side === s.door.side))) }; };
  function certain() {
    const open = [];
    for (const answers of f.questions(true)) { if (one(answers)) return sure(answers); open.push(answers); }
    for (const answers of open.filter((a) => a.length < 12).sort((a, b) => a.length - b.length)) {
      const could = answers.filter((o) => { f.put(o); const no = hopeless(); f.take(o); return !no; });
      if (one(could)) return sure(could);
    }
    return null;
  }
  for (let o = certain(); o; o = certain()) f.put(o);
  const placed = f.placed.slice(1).map(({ plate, mask }) => ({ plate, mask }));
  // If all that's left has an outline in the grass, that's enough.
  const rest = placesOf(content, sheet).slice(1).filter((r) => !placed.some(same(r)));
  const done = rest.every((r) => f.marks.some(same(r)));
  return { done, placed: done ? [...placed, ...rest] : placed, stuck: done ? [] : f.kinds() };
}

// The fewest papers of `n` that are enough by some `test` of a set, given as bits. A set
// that isn't enough is grown for as long as it still isn't: whatever is enough has to
// have something from outside it, so few sets have to be tried. It stops after each to
// be asked again, since a phone may want a second for all of it.
export function* fewest(n, test) {
  const all = (1 << n) - 1;
  const needs = [];
  const tried = new Map();
  const enough = (mask) => {
    if (needs.some((m) => !(m & mask))) return false;
    if (!tried.has(mask)) {
      tried.set(mask, test(mask));
      if (!tried.get(mask)) {
        let not = mask;
        for (let i = 0; i < n; i++) if (!((not >> i) & 1) && !test(not | (1 << i))) not |= 1 << i;
        needs.push(all & ~not);
      }
    }
    return tried.get(mask);
  };
  for (let room = 0; room <= n; room++) {
    // Every set of that many, smallest first.
    for (let mask = (1 << room) - 1; mask <= all; ) {
      const before = tried.size;
      if (enough(mask)) return { room, enough };
      if (tried.size > before) yield;
      if (!mask) break;
      const low = mask & -mask;
      const up = mask + low;
      mask = (((mask ^ up) >>> 2) / low) | up;
    }
  }
  return null;
}
