// The sentences the screen shows. Everything is worked out from the rules, so
// the words can't disagree with them.
import { needsOf, works } from "../engine/conditions.js";
import { cellName, layout, reachable, through } from "../engine/grid.js";
import { conditionsOf, look, sheetOf } from "../engine/expedition.js";

const SIDE = { N: "north", E: "east", S: "south", W: "west" };
export const sideName = (side) => SIDE[side];
export const list = (words) => (words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`);
export const name = (content, plate) => content.plates[plate].name;
// "the Lodge", but "Room XII".
export const the = (content, plate) => (content.plates[plate].bare ? name(content, plate) : `the ${name(content, plate)}`);
const cap = (text) => text[0].toUpperCase() + text.slice(1);

// "D1", or "B1–B2" for a bigger room.
export function where(room) {
  const cells = [...room.cells].sort((a, b) => a[1] - b[1] || a[0] - b[0]).map(cellName);
  return cells.length > 1 ? `${cells[0]}–${cells.at(-1)}` : cells[0];
}

// "door west", "two doors east", "doors north and east".
export function doorsOf(room) {
  if (!room.doors.length) return "no doors";
  const count = (s) => room.doors.filter((d) => d.side === s).length;
  const sides = ["N", "E", "S", "W"].filter(count);
  if (sides.length === 1) return `${count(sides[0]) > 1 ? "two doors" : "door"} ${sideName(sides[0])}`;
  return `doors ${list(sides.map((s) => `${count(s) > 1 ? "two " : ""}${sideName(s)}`))}`;
}

export function misfitWords(content, m) {
  const door = `${sideName(m.side)} door`;
  if (m.kind === "edge") return `Its ${door} faces the edge.`;
  if (m.kind === "wall") return `Its ${door} meets a wall of ${the(content, m.other)}.`;
  if (m.kind === "covers") return `Its ${sideName(m.side)} window is covered by ${the(content, m.other)}.`;
  if (m.kind === "shuts") return `Shuts ${the(content, m.other)}'s ${sideName(m.side)} door.`;
  return `Covers ${the(content, m.other)}'s ${sideName(m.side)} window.`;
}

// Whether a room has what it needs, and why.
export function needWords(content, plan, now, room) {
  return needsOf(content.plates[room.plate]).map((needs) => needWord(content, plan, now, room, needs)).join(" ");
}

// Where water or air comes from, by the plate that gives it here.
const giver = (content, kind) => { const p = Object.keys(content.plates).find((id) => content.plates[id].emits === kind); return p ? the(content, p) : "anywhere"; };

function needWord(content, plan, now, room, needs) {
  const ok = now[needs].has(room);
  if (needs === "wet") return ok ? `Water comes in from ${the(content, now.wet.get(room).plate)}.` : `No water. It needs ${giver(content, "wet")} running, through a shared wall or a Passage or Crossing.`;
  if (needs === "aired") return ok ? `Air comes in from ${the(content, now.aired.get(room).plate)}.` : `No air. It needs a way by open doors from ${giver(content, "aired")}; Passages and Crossings send it on.`;
  if (needs === "dry") return ok ? "Dry." : `Not dry: water comes in from ${the(content, now.wet.get(room).plate)}.`;
  if (needs === "still") return ok ? "Still." : `Not still: air comes in from ${the(content, now.aired.get(room).plate)}.`;
  if (needs === "warm") return now.idle.has(room) ? `Warm, from ${the(content, now.warm.get(room).plate)}, but nobody has started it.` : ok ? `Warm, from ${the(content, now.warm.get(room).plate)}: it makes power.` : "Cold. It needs warmth from the Furnace Room, through a shared wall or a Passage or Crossing.";
  if (needs === "powered") return ok ? `It has power, from ${the(content, now.powered.get(room).plate)}.` : "No power. It needs a working Dynamo Room, through a shared wall or a Passage or Crossing.";
  if (!ok) {
    const from = now.lit.get(room);
    return from ? `Not dark: light comes in from ${the(content, from.plate)}.` : "Not dark: daylight comes in.";
  }
  const next = room.doors.map((d) => through(plan, d)).filter(Boolean);
  return next.length ? `Dark: ${list([...new Set(next.map((r) => the(content, r.plate)))])} lets no light in.` : "Dark.";
}

export const STUFF = { warm: "warmth", powered: "power", wet: "water", aired: "air" };
const GIVES = { warm: "It warms the rooms it shares a wall with.", wet: "It wets the rooms it shares a wall with.", aired: "It sends air to the rooms its doors open on." };
const DOES = { warm: "Warms", wet: "Wets", aired: "Sends air to" };

// A room that is standing, for a tap or the list.
export function roomWords(content, run, room) {
  const plan = look(content, run);
  const { now } = plan;
  const plate = content.plates[room.plate];
  if (plate.about) return plate.about;
  const out = [];
  if (!plan.reach.has(room)) out.push("You can't reach it: no door leads there.");
  if (plate.needs) out.push(needWords(content, plan, now, room));
  else if (plate.emits && now.idle.has(room)) out.push("Nobody has started it.");
  else if (plate.emits) out.push(GIVES[plate.emits]);
  if (plate.conducts) {
    const carries = content.carries.filter((kind) => now[kind].has(room)).map((kind) => STUFF[kind]);
    out.push(carries.length ? `Carries ${list(carries)} on.` : `Carries ${list(content.carries.map((kind) => STUFF[kind]))} on, once it has them.`);
  }
  if (plate.moreTray) out.push(now.lit.get(room) === null ? "Daylit: one more plate in the tray." : "No daylight, so no extra plate.");
  else if (!needsOf(plate).includes("dark") && now.lit.has(room)) out.push(now.lit.get(room) ? `Light comes in from ${the(content, now.lit.get(room).plate)}.` : "Daylit.");
  return out.join(" ");
}

// What a lay would do: { title, notes, wrong }.
export function layWords(content, run, way) {
  const before = look(content, run);
  const sheet = [...sheetOf(content, run), { plate: way.plate, at: way.at, turn: way.turn }];
  const plan = layout(content, sheet, run.used.cut);
  const now = conditionsOf(content, run, plan);
  const room = plan.rooms.at(-1);
  const plate = content.plates[way.plate];
  const notes = [];
  if (plate.needs) notes.push(needWords(content, plan, now, room));
  if (DOES[plate.emits]) {
    if (now.idle.has(room)) notes.push("Nobody has started it yet.");
    const next = [...now[plate.emits]].filter(([r, from]) => from === room && !needsOf(content.plates[r.plate]).includes("dark")).map(([r]) => the(content, r.plate));
    if (next.length) notes.push(`${DOES[plate.emits]} ${list([...new Set(next)])}.`);
  }
  if (plate.moreTray) notes.push(now.lit.get(room) === null ? "Daylit: one more plate in the tray." : "No daylight here, so no extra plate.");
  if (plate.onLay?.coherence) notes.push(`Gives ◇${plate.onLay.coherence}.`);
  if (plate.onLay?.slips) notes.push(`Gives ${plate.onLay.slips === 1 ? "a slip" : `${plate.onLay.slips} slips`}.`);
  // What it changes for the rooms already standing.
  const reach = reachable(plan);
  before.rooms.forEach((old, i) => {
    const then = plan.rooms[i];
    if (content.plates[old.plate].needs) {
      const was = works(content, before.now, old);
      const is = works(content, now, then);
      if (was !== is) notes.push(`${cap(the(content, old.plate))} ${is ? "starts working" : "stops working"}.`);
    }
    if (before.reach.has(old) && !reach.has(then)) notes.push(`Cuts off ${the(content, old.plate)}.`);
  });
  return { title: `${plate.name}, ${where(way)}`, doors: doorsOf(way), notes, wrong: way.misfits.map((m) => misfitWords(content, m)) };
}

export const survivalAt = (content, cell) => content.survivals.find((s) => !s.side && cellName(s.at) === cellName(cell));

export function doorwayWords(content, plan, cell) {
  const from = plan.doorways.filter((d) => cellName(d.at) === cellName(cell)).map((d) => the(content, d.from.plate));
  const s = survivalAt(content, cell);
  return `${cellName(cell)}, through ${list([...new Set(from)])}.${s ? ` Here stands ${s.name}. ${s.say}` : ""}`;
}
