// Ink: rooms that stand where they really stood, and what lasts because of it.
// The world is what lasts:
//   attested  true rooms ever laid: [{ id, number }], number the expedition
//   pins      up to rules.pins of them, standing at the start of the next
//   dry       expeditions ended before the first ink
//   solved    puzzles that stay solved: [{ id, number }]
//   tools     tools found: [{ id, number }]
//   tool      the one to carry on the next expedition, or null
// Everything here can be done twice with the same result.
import { signature, stand } from "./grid.js";

export const emptyWorld = () => ({ v: 1, attested: [], pins: [], dry: 0, solved: [], tools: [], tool: null });

const truths = new WeakMap();
function truthOf(content) {
  if (!truths.has(content)) truths.set(content, new Map(Object.entries(content.truth[content.sheet]).map(([id, entry]) => [signature(stand(content, entry)), id])));
  return truths.get(content);
}

// The true rooms of a sheet: a map from place in the sheet to id. The first
// room was never in doubt.
export function trueRooms(content, sheet) {
  const out = new Map();
  sheet.forEach((entry, i) => {
    const id = i > 0 && truthOf(content).get(signature(stand(content, entry)));
    if (id) out.set(i, id);
  });
  return out;
}

export const entryOf = (content, id) => content.truth[content.sheet][id];

// The world with a sheet's true rooms attested. The same world if none is new.
export function attest(content, world, sheet, number) {
  const known = new Set(world.attested.map((a) => a.id));
  const fresh = [...trueRooms(content, sheet).values()].filter((id) => !known.has(id));
  return fresh.length ? { ...world, attested: [...world.attested, ...fresh.map((id) => ({ id, number }))] } : world;
}

// An expedition ended.
export const endOn = (world) => (world.attested.length ? world : { ...world, dry: world.dry + 1 });

export function togglePin(content, world, id) {
  if (world.pins.includes(id)) return { ...world, pins: world.pins.filter((p) => p !== id) };
  if (!world.attested.some((a) => a.id === id) || world.pins.length >= content.rules.pins) return world;
  return { ...world, pins: [...world.pins, id] };
}

// What the next expedition begins with, because of what lasts. It is saved
// with the expedition, so that a seed and a log can still replay it.
export const beginning = (content, world) => ({
  pins: [...world.pins],
  gifts: Object.keys(content.gifts).filter((id) => world.attested.some((a) => a.id === id)),
  // After a long dry spell the first tray always holds this plate.
  sure: !world.attested.length && world.dry >= content.rules.dry ? content.rules.sure : null,
  solved: world.solved.map((s) => s.id),
  tools: world.tools.map((t) => t.id),
  tool: world.tool,
});

// The world with a puzzle solved for good. The same world if it already was.
export const solve = (world, id, number) => (world.solved.some((s) => s.id === id) ? world : { ...world, solved: [...world.solved, { id, number }] });

// The world with a tool found, and in hand if no other was.
export const gain = (world, id, number) => (world.tools.some((t) => t.id === id) ? world : { ...world, tools: [...world.tools, { id, number }], tool: world.tool || id });
export const carry = (world, id) => (id === null || world.tools.some((t) => t.id === id) ? { ...world, tool: id } : world);

const toolsOf = (content) => Object.fromEntries(Object.entries(content.items).filter(([, item]) => item.tool));
const lasting = (content) => Object.fromEntries(Object.entries(content.puzzles).filter(([, p]) => p.scope === "forever"));

export function cleanBeginning(content, raw) {
  const known = (list, all) => [...new Set(Array.isArray(list) ? list : [])].filter((id) => Object.hasOwn(all, id));
  const tools = known(raw?.tools, toolsOf(content));
  return {
    pins: known(raw?.pins, content.truth[content.sheet]).slice(0, content.rules.pins),
    gifts: known(raw?.gifts, content.gifts),
    sure: raw?.sure === content.rules.sure ? raw.sure : null,
    solved: known(raw?.solved, lasting(content)),
    tools,
    tool: tools.includes(raw?.tool) ? raw.tool : null,
  };
}

export function cleanWorld(content, raw) {
  // [{ id, number }], each known id once.
  const dated = (list, all) => [...new Map((Array.isArray(list) ? list : []).filter((a) => typeof a?.id === "string" && Object.hasOwn(all, a.id)).map((a) => [a.id, { id: a.id, number: Number.isInteger(a.number) && a.number >= 0 ? a.number : 0 }])).values()];
  const attested = dated(raw?.attested, content.truth[content.sheet]);
  const pins = [...new Set(Array.isArray(raw?.pins) ? raw.pins : [])].filter((id) => attested.some((a) => a.id === id)).slice(0, content.rules.pins);
  const tools = dated(raw?.tools, toolsOf(content));
  return { v: 1, attested, pins, dry: Number.isInteger(raw?.dry) && raw.dry >= 0 ? Math.min(raw.dry, 1e6) : 0, solved: dated(raw?.solved, lasting(content)), tools, tool: tools.some((t) => t.id === raw?.tool) ? raw.tool : null };
}

// The sheet with only what lasts on it.
export const lastingSheet = (content, world) => [content.start, ...world.attested.map((a) => entryOf(content, a.id))];
