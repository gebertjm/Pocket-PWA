// SPOILERS. The servants' bells: what's engraved on the pull in each room, which of them are
// still answered, and in what order. docs/opposite/spoilers.md says what it's for.
import { DOOR, homeOf } from "./plan.js";

// What's on the plate in each room. It has nothing to do with what the room is.
export const PLATE = Object.freeze({
  hall: "sun", bedroom: "cat", store: "mouse", gallery: "boot", landing: "crown", ladder: "ship", laundry: "fish", study: "star", music: "moon",
  corridor: "hare", stairs: "pear", backstairs: "feather", linen: "anchor", kitchen: "kite", bathroom: "candle", dining: "snail", plants: "drum", keys: "leaf", nursery: "spoon", workshop: "bee", boxroom: "heart",
  library: "egg", larder: "umbrella", sewing: "horseshoe", billiard: "cloud", switch: "acorn", darkroom: "tree", spare: "wheel", school: "cup", lookout: "comb", top: "scissors",
});
// The ones that are still answered, in order, from the sun to the moon. There's one to a floor.
export const ROUND = Object.freeze(["hall", "bedroom", "store", "gallery", "landing", "ladder", "laundry", "study", "music"]);
// How big each bell on the board is. The ones in the round go down from the first.
export const bigness = (id) => { const i = ROUND.indexOf(id); return i < 0 ? 0.72 : 1.3 - i * 0.085; };
// Every bell on the board, where its room was built to be.
export const BOARD = Object.freeze(Object.entries(PLATE).map(([id, plate]) => Object.freeze({ id, plate, cell: homeOf(id), polished: ROUND.includes(id) })));

const gain = (list, item) => { if (!list.includes(item)) list.push(item); };
// Turns the pull in the room you're in. Its wire only goes anywhere from a room that's where it
// belongs, and everybody's front hall is. Says how many times it rang: the one that's next
// rings once for each that's been got right, and any other rings once and begins it again.
export function pull(life) {
  const { day } = life;
  const { id, right } = day.rooms[day.at];
  notePlate(life, id);
  if (day.at !== DOOR && !right) return { plate: PLATE[id], rang: 0, opened: false };
  const i = ROUND.indexOf(id);
  const before = day.rung;
  // The same one twice running isn't a mistake.
  if (i >= 0 && i === day.rung) day.rung += 1;
  else if (i < 0 || i !== day.rung - 1) day.rung = i === 0 ? 1 : 0;
  // What's swinging is what's been rung in the order so far, or else only this.
  if (day.rung > before) gain(day.swung, id);
  else if (i < 0 || day.rung !== before || i !== before - 1) day.swung = [id];
  const opened = day.rung === ROUND.length && !life.under;
  if (opened) life.under = 1;
  return { plate: PLATE[id], rang: Math.max(1, day.rung), opened, hushed: day.rung < before };
}
// What's engraved on the plate of a room you're in, which is there to be seen at any time.
export function notePlate(life, id) { if (life.things.includes("pencil")) gain(life.plates, id); }
// Going in, which is all there is to do once it's open.
export function goUnder(life) { if (!life.under) return false; life.under = Math.max(life.under, 2); return true; }
// Pencil by two of the pulls, from when there's first a pencil in the house.
const NOTES = ["laundry", "store"];
export const notedIn = (life, id) => NOTES.includes(id) && life.asked >= 1;
export const noteIn = (life, id) => (notedIn(life, id) && !life.marks.includes(`${id}-pull`) ? `${id}-pull` : "");
// And the needlework in three of the rooms.
const WORKED = { nursery: "sampler-1", sewing: "sampler-2", school: "sampler-3" };
export const samplerIn = (id) => WORKED[id] ?? "";
export function readSampler(life, id) { const key = samplerIn(id); if (key) gain(life.papers, key); return key; }
