// Ink: rooms that stand where they really stood, and what lasts because of it.
// The world is what lasts:
//   attested  true rooms ever laid: [{ id, number }], number the expedition
//   pins      up to rules.pins of them, standing at the start of the next
//   dry       expeditions ended before the first ink
// Everything here can be done twice with the same result.
import { signature, stand } from "./grid.js";

export const emptyWorld = () => ({ v: 1, attested: [], pins: [], dry: 0 });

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
});

export function cleanBeginning(content, raw) {
  const known = (list, all) => [...new Set(Array.isArray(list) ? list : [])].filter((id) => Object.hasOwn(all, id));
  return {
    pins: known(raw?.pins, content.truth[content.sheet]).slice(0, content.rules.pins),
    gifts: known(raw?.gifts, content.gifts),
    sure: raw?.sure === content.rules.sure ? raw.sure : null,
  };
}

export function cleanWorld(content, raw) {
  const all = content.truth[content.sheet];
  const attested = [...new Map((Array.isArray(raw?.attested) ? raw.attested : []).filter((a) => typeof a?.id === "string" && Object.hasOwn(all, a.id)).map((a) => [a.id, { id: a.id, number: Number.isInteger(a.number) && a.number >= 0 ? a.number : 0 }])).values()];
  const pins = [...new Set(Array.isArray(raw?.pins) ? raw.pins : [])].filter((id) => attested.some((a) => a.id === id)).slice(0, content.rules.pins);
  return { v: 1, attested, pins, dry: Number.isInteger(raw?.dry) && raw.dry >= 0 ? Math.min(raw.dry, 1e6) : 0 };
}

// The sheet with only what lasts on it.
export const lastingSheet = (content, world) => [content.start, ...world.attested.map((a) => entryOf(content, a.id))];
