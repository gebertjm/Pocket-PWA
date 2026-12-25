// The footprint: cells, turning plates, what fits where, and what a lay costs.
// Cells are [column, row] from the south-west corner; B4 is [1, 3].

export const SIDES = ["N", "E", "S", "W"];
const STEP = { N: [0, 1], E: [1, 0], S: [0, -1], W: [-1, 0] };
export const opposite = (side) => SIDES[(SIDES.indexOf(side) + 2) % 4];
export const beyond = ([x, y], side) => [x + STEP[side][0], y + STEP[side][1]];

export const cellName = ([x, y]) => `${String.fromCharCode(65 + x)}${y + 1}`;
export function parseCell(text) {
  const m = /^([A-Z])([1-9])$/.exec(text);
  return m ? [m[1].charCodeAt(0) - 65, Number(m[2]) - 1] : null;
}
const same = (a, b) => a[0] === b[0] && a[1] === b[1];

// A plate turned clockwise `turn` times, moved back to the corner.
const turned = new WeakMap();
function rotate(plate, turn) {
  if (!turned.has(plate)) turned.set(plate, []);
  const cache = turned.get(plate);
  if (!cache[turn]) {
    let cells = plate.cells;
    for (let i = 0; i < turn; i++) cells = cells.map(([x, y]) => [y, -x]);
    const west = Math.min(...cells.map((c) => c[0]));
    const south = Math.min(...cells.map((c) => c[1]));
    const face = ([cell, side]) => [cell, SIDES[(SIDES.indexOf(side) + turn) % 4]];
    cache[turn] = { cells: cells.map(([x, y]) => [x - west, y - south]), doors: plate.doors.map(face), windows: plate.windows.map(face) };
  }
  return cache[turn];
}

// A room standing on the footprint. `openings` are { at, side }.
export function stand(content, { plate, at, turn }) {
  const shape = rotate(content.plates[plate], turn);
  const cells = shape.cells.map(([x, y]) => [x + at[0], y + at[1]]);
  const open = ([cell, side]) => ({ at: cells[cell], side });
  return { plate, at, turn, cells, doors: shape.doors.map(open), windows: shape.windows.map(open) };
}

export const inside = (content, [x, y]) => x >= 0 && y >= 0 && x < content.footprint.columns && y < content.footprint.rows;

// The rooms of a sheet, worked out: `rooms` in the order laid, and `on(cell)`.
export function layout(content, sheet, cuts = []) {
  const rooms = sheet.map((entry) => stand(content, entry));
  const { columns, rows } = content.footprint;
  const cells = new Array(columns * rows).fill(null);
  for (const room of rooms) for (const [x, y] of room.cells) if (inside(content, [x, y])) cells[y * columns + x] = room;
  const on = (cell) => (inside(content, cell) ? cells[cell[1] * columns + cell[0]] : null);
  for (const cut of cuts) on(cut.at)?.doors.push({ ...cut, cut: true });
  return { rooms, on };
}

export const hasOpening = (list, cell, side) => list.some((o) => o.side === side && same(o.at, cell));

// The room through a door, if its own door meets it.
export function through(plan, { at, side }) {
  const cell = beyond(at, side);
  const room = plan.on(cell);
  return room && hasOpening(room.doors, cell, opposite(side)) ? room : null;
}

// What is on the far side of a door: { kind: "room" | "wall" | "ground" | "edge", room }.
export function behind(content, plan, door) {
  const room = through(plan, door);
  if (room) return { kind: "room", room };
  const cell = beyond(door.at, door.side);
  if (!inside(content, cell)) return { kind: "edge", room: null };
  const other = plan.on(cell);
  return other ? { kind: "wall", room: other } : { kind: "ground", room: null };
}

// Rooms that share a wall with this one.
export function beside(plan, room) {
  const out = new Set();
  for (const cell of room.cells) for (const side of SIDES) {
    const other = plan.on(beyond(cell, side));
    if (other && other !== room) out.add(other);
  }
  return out;
}

// Every room you can walk to from the first.
export function reachable(plan) {
  const seen = new Set(plan.rooms.slice(0, 1));
  for (const room of seen) for (const door of room.doors) {
    const next = through(plan, door);
    if (next) seen.add(next);
  }
  return seen;
}

// Doors of reachable rooms that open on empty ground: { at, side, from }, where
// `at` is the empty cell and `side` the side you enter it by.
export function doorways(content, plan) {
  const out = [];
  for (const room of reachable(plan)) for (const door of room.doors) {
    const at = beyond(door.at, door.side);
    if (inside(content, at) && !plan.on(at)) out.push({ at, side: opposite(door.side), from: room });
  }
  return out;
}

// Two rooms with the same signature are the same to a player.
export const signature = (room) => JSON.stringify([
  room.cells.map(String).sort(),
  room.doors.map((d) => `${d.at}${d.side}`).sort(),
  room.windows.map((d) => `${d.at}${d.side}`).sort(),
]);

// Each different way a plate can stand with one of its doors on a doorway.
export function fits(content, plan, plate, openings) {
  const out = new Map();
  const shape = content.plates[plate];
  for (const { at, side } of openings) shape.doors.forEach(([index, faces]) => {
    const turn = (SIDES.indexOf(side) - SIDES.indexOf(faces) + 4) % 4;
    const [dx, dy] = rotate(shape, turn).cells[index];
    const room = stand(content, { plate, at: [at[0] - dx, at[1] - dy], turn });
    if (room.cells.some((cell) => !inside(content, cell) || plan.on(cell))) return;
    const key = signature(room);
    if (!out.has(key)) out.set(key, room);
  });
  return [...out.values()];
}

// What doesn't meet if `room` is laid. Each is one misfit:
//   edge    its door faces the edge of the footprint
//   wall    its door meets another room's wall
//   covers  its window is covered by another room
//   shuts   another room's door meets its wall
//   blinds  it covers another room's window
export function misfits(content, plan, room) {
  const out = [];
  const mine = (cell) => room.cells.some((c) => same(c, cell));
  for (const { at, side } of room.doors) {
    const cell = beyond(at, side);
    const other = plan.on(cell);
    if (!inside(content, cell)) out.push({ kind: "edge", at, side });
    else if (other && !hasOpening(other.doors, cell, opposite(side))) out.push({ kind: "wall", at, side, other: other.plate });
  }
  for (const { at, side } of room.windows) {
    const other = plan.on(beyond(at, side));
    if (other) out.push({ kind: "covers", at, side, other: other.plate });
  }
  for (const at of room.cells) for (const side of SIDES) {
    const cell = beyond(at, side);
    const other = plan.on(cell);
    if (!other || mine(cell)) continue;
    const back = opposite(side);
    if (hasOpening(other.doors, cell, back) && !hasOpening(room.doors, at, side)) out.push({ kind: "shuts", at: cell, side: back, other: other.plate });
    if (hasOpening(other.windows, cell, back)) out.push({ kind: "blinds", at: cell, side: back, other: other.plate });
  }
  return out;
}
