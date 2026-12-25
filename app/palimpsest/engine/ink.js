// Ink: rooms that stand where they really stood, and what lasts because of it.
// The world is what lasts:
//   attested  true rooms ever laid: [{ id, number }], number the expedition
//   pins      up to rules.pins of them, standing at the start of the next
//   dry       expeditions ended before the first ink
//   solved    puzzles that stay solved: [{ id, number }]
//   tools     tools found: [{ id, number }]; `tool` is the one that goes with
//             you, and `second` another, once two can
//   tool      the one to carry on the next expedition, or null
//   letters   whether the Trustees may write when nothing new turns up
//   ground    the ground to set out on, if it isn't the first
//   pencil    rooms pencilled in on a sheet with no plates (middle.js), if any
//   yours     the plate the player has chosen for a room of their own, if any
//   things    what they've chosen to keep in it, if anything
// It is one world for every ground (engine/grounds.js): names of true rooms,
// puzzles and tools are never used twice. Pins are counted on each ground.
//
// Some rooms have no plate (`lost`). Such a room comes back by itself when what
// is left of its ground is closed in on every side by true rooms or the edge.
// Everything here can be done twice with the same result.
import { SIDES, beyond, inside, signature, stand } from "./grid.js";
import { facesOf, groundsOf, homeOf, tagOf } from "./grounds.js";

export const emptyWorld = () => ({ v: 1, attested: [], pins: [], dry: 0, solved: [], tools: [], tool: null, letters: false });

const truths = new WeakMap();
function truthOf(content) {
  if (!truths.has(content)) truths.set(content, new Map(Object.entries(content.truth[content.sheet]).map(([id, entry]) => [signature(stand(content, entry)), id])));
  return truths.get(content);
}

// The true rooms of a sheet: a map from place in the sheet to id. The first
// room was never in doubt. On a new sheet (`content.blank`), where nothing ever
// stood, whatever is laid is true, and has no name to keep.
export function trueRooms(content, sheet) {
  const out = new Map();
  if (content.blank) return new Map(sheet.map((_, i) => [i, null]).slice(1));
  sheet.forEach((entry, i) => {
    const id = i > 0 && truthOf(content).get(signature(stand(content, entry)));
    if (id) out.set(i, id);
  });
  return out;
}

const isLost = (content, entry) => content.plates[entry.plate].lost === true;

// The sheet with every room that has come back by itself. The same sheet if
// none has. One may close in another, so it looks again until nothing changes.
export function restore(content, sheet) {
  const lost = Object.values(content.truth[content.sheet]).filter((e) => isLost(content, e));
  for (let now = sheet; ;) {
    const ink = trueRooms(content, now);
    const on = new Map(now.flatMap((entry, i) => stand(content, entry).cells.map((c) => [String(c), i])));
    const closed = (cells) => cells.every((c) => !on.has(String(c)) && SIDES.every((side) => {
      const next = beyond(c, side);
      const i = on.get(String(next));
      return !inside(content, next) || i === 0 || ink.has(i) || cells.some((o) => String(o) === String(next));
    }));
    const found = lost.filter((e) => closed(stand(content, e).cells));
    if (!found.length) return now;
    now = [...now, ...found.map(({ plate, at, turn }) => ({ plate, at: [...at], turn }))];
  }
}

// Whether a room in ink can be pinned: one with no plate can't.
export const canPin = (content, id) => { const entry = entryOf(content, id); return Boolean(entry) && !isLost(content, entry); };

export const entryOf = (content, id) => content.truth[content.sheet][id];

// The world with a sheet's true rooms attested. The same world if none is new.
export function attest(content, world, sheet, number) {
  const known = new Set(world.attested.map((a) => a.id));
  const fresh = [...trueRooms(content, sheet).values()].filter((id) => id && !known.has(id));
  return fresh.length ? { ...world, attested: [...world.attested, ...fresh.map((id) => ({ id, number }))] } : world;
}

// An expedition ended.
export const endOn = (world) => (world.attested.length ? world : { ...world, dry: world.dry + 1 });

// Of a list of true rooms, those on this ground.
const here = (content, ids) => ids.filter((id) => Object.hasOwn(content.truth[content.sheet], id));
export const inkOn = (content, world) => here(content, world.attested.map((a) => a.id));
export const pinsOn = (content, world) => here(content, world.pins);

export function togglePin(content, world, id) {
  if (world.pins.includes(id)) return { ...world, pins: world.pins.filter((p) => p !== id) };
  if (!canPin(content, id) || !world.attested.some((a) => a.id === id) || pinsOn(content, world).length >= content.rules.pins) return world;
  return { ...world, pins: [...world.pins, id] };
}

// What the next expedition begins with, because of what lasts. It is saved
// with the expedition, so that a seed and a log can still replay it.
export const beginning = (content, world) => ({
  pins: facesOf(content).flatMap((face) => pinsOn(face, world)),
  gifts: facesOf(content).flatMap((face) => Object.keys(face.gifts)).filter((id) => world.attested.some((a) => a.id === id)),
  // After a long dry spell the first tray always holds this plate.
  sure: !world.attested.length && world.dry >= content.rules.dry ? content.rules.sure : null,
  solved: world.solved.map((s) => s.id),
  tools: world.tools.map((t) => t.id),
  tool: world.tool,
  ...(world.second ? { second: world.second } : {}),
});

// The world with a puzzle solved for good. The same world if it already was.
export const solve = (world, id, number) => (world.solved.some((s) => s.id === id) ? world : { ...world, solved: [...world.solved, { id, number }] });

// The world with a tool found, and in hand if no other was.
export const gain = (world, id, number) => (world.tools.some((t) => t.id === id) ? world : { ...world, tools: [...world.tools, { id, number }], tool: world.tool || id });
// What the player has chosen to keep, for conditions that ask.
export const keptOf = (world) => new Set([...(world.yours ? ["plate"] : []), ...(world.things || [])]);
// Which ground to set out on.
export const chooseGround = ({ ground: _, ...world }, content) => ({ ...world, ...tagOf(content) });
export const askLetters = (world, on) => ({ ...world, letters: on });

// The tools in hand, of a world or an expedition.
export const inHand = ({ tool, second }) => [tool, second].filter(Boolean);
const holding = ({ second: _, ...rest }, [tool = null, second]) => ({ ...rest, tool, ...(second ? { second } : {}) });
// One tool goes with you, or two once the story that `rules.two` names is told.
export const canCarry = (content, world) => (world.solved.some((s) => s.id === content.rules.two) ? 2 : 1);
// Takes a tool up, or puts it down again. With full hands, the one you have had
// longest stays behind.
export function carry(content, world, id) {
  if (!world.tools.some((t) => t.id === id)) return world;
  const now = inHand(world);
  return holding(world, now.includes(id) ? now.filter((t) => t !== id) : [...now, id].slice(-canCarry(content, world)));
}

const toolsOf = (content) => Object.fromEntries(Object.entries(content.items).filter(([, item]) => item.tool));
const lasting = (content) => Object.fromEntries(Object.entries(content.puzzles).filter(([, p]) => p.scope === "forever"));

export function cleanBeginning(content, raw) {
  const known = (list, all) => [...new Set(Array.isArray(list) ? list : [])].filter((id) => Object.hasOwn(all, id));
  const tools = known(raw?.tools, toolsOf(content));
  return {
    pins: known(raw?.pins, content.truth[content.sheet]).filter((id) => canPin(content, id)).slice(0, content.rules.pins),
    gifts: known(raw?.gifts, content.gifts),
    sure: raw?.sure === content.rules.sure ? raw.sure : null,
    solved: known(raw?.solved, lasting(content)),
    tools,
    tool: tools.includes(raw?.tool) ? raw.tool : null,
    ...(tools.includes(raw?.tool) && tools.includes(raw?.second) && raw.second !== raw.tool ? { second: raw.second } : {}),
  };
}

export function cleanWorld(content, raw) {
  // [{ id, number }], each known id once.
  const dated = (list, all) => [...new Map((Array.isArray(list) ? list : []).filter((a) => typeof a?.id === "string" && Object.hasOwn(all, a.id)).map((a) => [a.id, { id: a.id, number: Number.isInteger(a.number) && a.number >= 0 ? a.number : 0 }])).values()];
  const every = (of) => Object.assign({}, ...groundsOf(content).map(of));
  const attested = dated(raw?.attested, every((g) => ({ ...g.truth[g.sheet], ...g.middle?.truth[g.middle.sheet] })));
  const wanted = [...new Set(Array.isArray(raw?.pins) ? raw.pins : [])].filter((id) => attested.some((a) => a.id === id) && homeOf(content, id) && canPin(homeOf(content, id), id));
  const pins = groundsOf(content).flatMap((g) => here(g, wanted).slice(0, g.rules.pins));
  const tools = dated(raw?.tools, every(toolsOf));
  const ground = groundsOf(content).find((g) => g.id && g.id === raw?.ground);
  const world = { v: 1, attested, pins, dry: Number.isInteger(raw?.dry) && raw.dry >= 0 ? Math.min(raw.dry, 1e6) : 0, solved: dated(raw?.solved, every(lasting)), tools, tool: null, letters: raw?.letters === true, ...(ground ? tagOf(ground) : {}) };
  const hands = [...new Set([raw?.tool, raw?.second])].filter((id) => tools.some((t) => t.id === id));
  return holding(world, hands.slice(0, canCarry(content, world)));
}

// The sheet with only what lasts on it.
export const lastingSheet = (content, world) => [content.start, ...inkOn(content, world).map((id) => entryOf(content, id))];
