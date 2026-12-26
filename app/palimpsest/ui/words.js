// The sentences the screen shows. Everything is worked out from the rules, so
// the words can't disagree with them.
import { FLUE, needsOf, works } from "../engine/conditions.js";
import { beside, cellName, layout, reachable, through } from "../engine/grid.js";
import { conditionsOf, fluesOf, hollowOf, look, onSheet, pipesOf, placeOf, sheetOf, so } from "../engine/expedition.js";
import { overFlue, overPipe, pipesIn } from "../engine/history.js";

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

export function needWord(content, plan, now, room, needs) {
  const ok = now[needs].has(room);
  // How warmth and power get about. Over an older sheet, it's by its pipes.
  const way = content.beneath?.pipes ? "a shared wall or a run of old pipe" : "a shared wall or a Passage or Crossing";
  const from = (kind) => { const source = now[kind].get(room); return source === FLUE ? "the chimney under it" : `${the(content, source.plate)}${content.beneath && !beside(plan, room).has(source) ? ", by old pipe" : ""}`; };
  if (needs === "wet") return ok ? `Water comes in from ${the(content, now.wet.get(room).plate)}.` : `No water. It needs ${giver(content, "wet")} running, through a shared wall or a Passage or Crossing.`;
  if (needs === "aired") return ok ? `Air comes in from ${the(content, now.aired.get(room).plate)}.` : `No air. It needs a way by open doors from ${giver(content, "aired")}; Passages and Crossings send it on.`;
  if (needs === "dry") return ok ? "Dry." : `Not dry: water comes in from ${the(content, now.wet.get(room).plate)}.`;
  if (needs === "still") return ok ? "Still." : `Not still: air comes in from ${the(content, now.aired.get(room).plate)}.`;
  if (needs === "steady") return ok ? "It isn't shaking." : `${cap(from("shaken"))} shakes it.`;
  if (needs === "cold") return ok ? "Cold, as it ought to be." : `Not cold: ${from("warm")} warms it.`;
  if (needs === "warm" && !content.plates[room.plate].emits) return ok ? `Warm, from ${from("warm")}.` : `Cold. It needs ${Object.values(content.beneath?.plates || {}).some((p) => p.flue) ? "a chimney under it, with the fire lit" : `warmth, through ${way}`}.`;
  if (needs === "warm") return now.idle.has(room) ? `Warm, from ${from("warm")}, but nobody has started it.` : ok ? `Warm, from ${from("warm")}: it makes power.` : `Cold. It needs warmth from the Furnace Room, through ${way}.`;
  if (needs === "lit") return ok ? (now.lit.get(room) ? `Light comes in from ${the(content, now.lit.get(room).plate)}.` : "Daylit.") : "Dark. It needs a window onto open ground, or a door to a room that has one.";
  if (needs === "powered") return ok ? `It has power, from ${from("powered")}.` : `No power. It needs a working Dynamo Room, through ${way}.`;
  if (!ok) {
    const lamp = now.lit.get(room);
    return lamp ? `Not dark: light comes in from ${the(content, lamp.plate)}.` : "Not dark: daylight comes in.";
  }
  const next = room.doors.map((d) => through(plan, d)).filter(Boolean);
  return next.length ? `Dark: ${list([...new Set(next.map((r) => the(content, r.plate)))])} lets no light in.` : "Dark.";
}

export const STUFF = { warm: "warmth", powered: "power", wet: "water", aired: "air" };
const GIVES = { warm: "It warms the rooms it shares a wall with.", wet: "It wets the rooms it shares a wall with.", aired: "It sends air to the rooms its doors open on." };
const DOES = { warm: "Warms", wet: "Wets", aired: "Sends air to" };

// Who asked for this room, on a sheet where people have.
const wishFor = (content, plate) => content.wishes?.find((w) => w.plate === plate);

// A room that is standing, for a tap or the list.
export function roomWords(content, run, room) {
  const plan = look(content, run);
  const { now } = plan;
  const plate = content.plates[room.plate];
  if (plate.about) return plate.about;
  const out = [];
  if (!plan.reach.has(room)) out.push("You can't reach it: no door leads there.");
  if (plate.needs) out.push(needWords(content, plan, now, room));
  else if (plate.emits && now.idle.has(room)) out.push(plate.emits === "warm" ? "Nobody has lit it." : "Nobody has started it.");
  else if (plate.emits) out.push(GIVES[plate.emits]);
  if (plate.conducts && content.carries.length) {
    const carries = content.carries.filter((kind) => now[kind].has(room)).map((kind) => STUFF[kind]);
    out.push(carries.length ? `Carries ${list(carries)} on.` : `Carries ${list(content.carries.map((kind) => STUFF[kind]))} on, once it has them.`);
  }
  if (run.other || content.beneath) out.push(...oldWords(content, run, plan, room));
  const wish = wishFor(content, room.plate);
  if (wish) out.push(`${wish.who} asked for ${wish.say}. ${so(content, run, wish.when) ? "And so it is." : "It isn't quite."}`);
  if (plate.moreTray) out.push(now.lit.get(room) === null ? "Daylit: one more plate in the tray." : "No daylight, so no extra plate.");
  else if (!needsOf(plate).includes("dark") && now.lit.has(room)) out.push(now.lit.get(room) ? `Light comes in from ${the(content, now.lit.get(room).plate)}.` : "Daylit.");
  return out.join(" ");
}

// Where the surveyor's room has to be, on a sheet over the first house.
export function overWords(content, run) {
  const cells = placeOf(content, run, "middle");
  return cells.length ? `Miss Lorne's was at ${where({ cells })}.` : "Miss Lorne had no room in the house below.";
}

// What one of two sheets has to do with the other, for a room on it.
function oldWords(content, run, plan, room) {
  const out = [];
  const [pipes, hollows] = [pipesOf(content, run), hollowOf(content, run, room)];
  const plate = content.plates[room.plate];
  if (plate.conducts && content.pipes && !content.beneath) out.push("There's a pipe in the ground under it.");
  if (plate.conducts && content.beneath?.pipes && !content.carries.length) out.push("It carries nothing on.");
  if (plate.flue && !content.beneath) out.push(`Its chimney is at ${plate.flue.map((c) => cellName(room.cells[c])).join()}, and goes straight up.`);
  const flue = content.beneath && overFlue(fluesOf(content.beneath, run), room);
  if (flue && !needsOf(plate).includes("warm")) out.push(flue.lit ? "It's warm: a chimney comes up through it." : "A cold chimney comes up through it.");
  if (pipes.some((run) => room.cells.some((c) => run.has(String(c))))) {
    // Passages have nothing to gain by it.
    const others = [...new Set(overPipe(plan, pipes, room).filter((r) => !content.plates[r.plate].conducts).map((r) => the(content, r.plate)))];
    const brought = ["warm", "powered"].filter((kind) => overPipe(plan, pipes, room).includes(plan.now[kind].get(room))).map((kind) => STUFF[kind]);
    out.push(others.length ? `Old pipe joins it to ${list(others)}${brought.length ? `, and brings it ${list(brought)}` : ""}.` : "Old pipe runs under it.");
  }
  if (room.plate === content.yours) out.push(so(content, run, { over: [room.plate, "middle"] }) ? "It's over where Miss Lorne's was." : overWords(content, run));
  if (hollows.length) out.push(`There's a hollow in its ${sideName(hollows[0])} wall.`);
  if (plan.now.shaken.get(room)) out.push(`${cap(the(content, plan.now.shaken.get(room).plate))} shakes it.`);
  return out;
}

// What a lay on the older of two sheets changes on the newer, `above`.
function aboveWords(content, run, sheet, above) {
  const after = { ...run, sheets: { ...run.sheets, [content.sheet]: sheet } };
  const [was, is] = [run, after].map((r) => { const over = onSheet(r, above.sheet); return { run: over, plan: look(above, over) }; });
  const out = [];
  was.plan.rooms.forEach((old, i) => {
    const room = is.plan.rooms[i];
    const [before, now] = [works(above, was.plan.now, old), works(above, is.plan.now, room)];
    if (above.plates[old.plate].needs && before !== now) out.push(`Above, ${the(above, old.plate)} ${now ? "starts working" : "stops working"}.`);
    if (!hollowOf(above, was.run, old).length && hollowOf(above, is.run, room).length) out.push(`Above, ${the(above, old.plate)} gets a hollow in its ${sideName(hollowOf(above, is.run, room)[0])} wall.`);
  });
  const { flue, starter } = content.plates[sheet.at(-1).plate];
  if (flue) {
    const [{ at, lit }] = fluesOf(content, after).slice(-1);
    const over = is.plan.on(at);
    out.push(over ? `Above, its chimney comes up through ${the(above, over.plate)}${lit || !starter ? "" : ", and will warm it once it's lit"}.` : `Its chimney goes up at ${cellName(at)}.`);
  }
  if (content.pipes && content.plates[sheet.at(-1).plate].conducts) {
    const cells = layout(content, sheet).rooms.at(-1).cells.map(String);
    const pipe = pipesIn(content, sheet).find((p) => cells.some((c) => p.has(c)));
    const over = [...new Set(is.plan.rooms.filter((r) => r.cells.some((c) => pipe.has(String(c)))).map((r) => the(above, r.plate)))];
    out.push(over.length ? `Above, its pipe runs under ${list(over)}.` : "It leaves a pipe in the ground.");
  }
  return out;
}

// What a lay would do: { title, notes, wrong }. `above` is the newer of two
// sheets, when it's the older one that is in view.
export function layWords(content, run, way, above = null) {
  const before = look(content, run);
  const sheet = [...sheetOf(content, run), { plate: way.plate, at: way.at, turn: way.turn }];
  const plan = layout(content, sheet, run.used.cut);
  const now = conditionsOf(content, run, plan);
  const room = plan.rooms.at(-1);
  const plate = content.plates[way.plate];
  const notes = [];
  if (plate.needs) notes.push(needWords(content, plan, now, room));
  if (DOES[plate.emits]) {
    if (now.idle.has(room)) notes.push(plate.emits === "warm" ? "Nobody has lit it yet." : "Nobody has started it yet.");
    const next = [...now[plate.emits]].filter(([r, from]) => from === room && !needsOf(content.plates[r.plate]).includes("dark")).map(([r]) => the(content, r.plate));
    if (next.length) notes.push(`${DOES[plate.emits]} ${list([...new Set(next)])}.`);
  }
  if (content.beneath) notes.push(...oldWords(content, run, { ...plan, now }, room));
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
  if (above) notes.push(...aboveWords(content, run, sheet, above));
  const after = content.wishes && { ...run, sheets: { ...run.sheets, [content.sheet]: sheet } };
  for (const w of content.wishes || []) {
    const [was, is] = [run, after].map((r) => so(content, r, w.when));
    if (is && !was) notes.push(`${w.who} would have what they asked for.`);
    else if (was && !is) notes.push(`${w.who} would lose what they asked for.`);
    else if (!is && w.plate === way.plate) notes.push(`${w.who} asked for ${w.say}.`);
  }
  return { title: `${plate.name}, ${where(way)}`, doors: doorsOf(way), notes, wrong: way.misfits.map((m) => misfitWords(content, m)) };
}

export const survivalAt = (content, cell) => content.survivals.find((s) => !s.side && cellName(s.at) === cellName(cell));

export function doorwayWords(content, plan, cell) {
  const from = plan.doorways.filter((d) => cellName(d.at) === cellName(cell)).map((d) => the(content, d.from.plate));
  const s = survivalAt(content, cell);
  return `${cellName(cell)}, through ${list([...new Set(from)])}.${s ? ` Here stands ${s.name}. ${s.say}` : ""}`;
}

// ---------- The end of Bare Ground ----------

const NUMBERS = ["None", "One", "Two", "Three", "Four", "Five", "Six", "All seven"];
export const leftWords = (glad) => (glad < 7 ? `${NUMBERS[glad]} of them left with what they had asked for.` : "All seven left with what they had asked for.");
export const one = (content, plate) => (content.plates[plate].copies > 1 ? `a ${name(content, plate)}` : the(content, plate));

// A room's paper, from what is through its doors (engine/bare-end.js). Of two on one
// side it says which is which.
export function paperWords(content, { plate, doors }) {
  const which = (d) => { const two = doors.filter((o) => o.side === d.side); return two.length < 2 ? "" : `, the ${("NS".includes(d.side) ? ["west", "east"] : ["south", "north"])[two.indexOf(d)]} one`; };
  const to = (d) => (d.to === "grass" ? "grass" : d.wall ? `${one(content, d.to).replace(/'s Room$/, "")}'s wall` : one(content, d.to));
  return `${name(content, plate)}. ${[...doors].sort((a, b) => "NESW".indexOf(a.side) - "NESW".indexOf(b.side)).map((d) => `${cap(SIDE[d.side])}${which(d)}: ${to(d)}.`).join(" ")}`;
}
