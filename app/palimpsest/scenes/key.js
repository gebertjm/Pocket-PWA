// The porter's keys: each handle is the outline of its room's plate as drawn,
// with a notch wherever the plate has a door.
import { PLATES } from "../content/plates.js";

const TURN = { N: [1, 0], E: [0, -1], S: [-1, 0], W: [0, 1] }; // clockwise, y up

// The outline as a path. `u` is a cell's size; the box is given by handleSize.
export function handle(plate, u) {
  const { cells, doors } = PLATES[plate];
  const high = Math.max(...cells.map((c) => c[1])) + 1;
  const has = (x, y) => cells.some((c) => c[0] === x && c[1] === y);
  const from = new Map();
  cells.forEach(([x, y], i) => {
    for (const [side, start, next] of [["N", [x, y + 1], [x, y + 1]], ["E", [x + 1, y + 1], [x + 1, y]], ["S", [x + 1, y], [x, y - 1]], ["W", [x, y], [x - 1, y]]]) {
      if (!has(...next)) from.set(String(start), { start, side, door: doors.some(([c, s]) => c === i && s === side) });
    }
  });
  const at = (p) => `${Math.round(p[0] * u * 10) / 10} ${Math.round((high - p[1]) * u * 10) / 10}`;
  const out = [];
  for (let edge = from.values().next().value; edge && !edge.done; ) {
    edge.done = true;
    const { start, side, door } = edge;
    const [dx, dy] = TURN[side];
    const along = (k, inward = 0) => [start[0] + dx * k + dy * inward, start[1] + dy * k - dx * inward];
    out.push(at(start));
    if (door) out.push(at(along(0.26)), at(along(0.5, 0.3)), at(along(0.74)));
    edge = from.get(String([start[0] + dx, start[1] + dy]));
  }
  return `M${out.join("L")}Z`;
}

export const handleSize = (plate) => [0, 1].map((i) => Math.max(...PLATES[plate].cells.map((c) => c[i])) + 1);

// The same in words, for a screen reader.
const SIDE = { N: "top", E: "right", S: "bottom", W: "left" };
export function handleWords(plate) {
  const { doors } = PLATES[plate];
  const [w, h] = handleSize(plate);
  const cuts = ["N", "E", "S", "W"].map((s) => [doors.filter((d) => d[1] === s).length, SIDE[s]]).filter(([n]) => n).map(([n, side]) => (n > 1 ? `twice on the ${side}` : `on the ${side}`));
  return `${w > 1 ? "large square" : h > 1 ? "tall" : "small square"} handle, notched ${cuts.length > 1 ? `${cuts.slice(0, -1).join(", ")} and ${cuts.at(-1)}` : cuts[0]}`;
}
