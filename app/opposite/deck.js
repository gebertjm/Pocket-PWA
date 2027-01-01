// The rooms, as the rules see them. How each looks is in furniture.js.
//
//   doors  the ways out besides the one you came by: L and R along the floor, U up the back
//          stairs. A room can be had either way round, so an L is as good as an R.
//   cost   fuses to have it
//   gives  what's in it, once: keys, fuses, and `day`, which is daylight
//   well   whether the dumb waiter stops there
//   many   how many of it there are in a day
//   clock  how far ahead the clock in it is, in hours and minutes
//   late   it isn't among the rooms until the climb begins
//   floors the lowest and highest floors it can be had on
const room = (id, name, doors, { cost = 0, gives = {}, well = false, many = 1, clock, found = "", late = false, floors = [0, 99] }) => Object.freeze({ id, name, doors, cost, gives: Object.freeze(gives), well, many, clock: Object.freeze(clock), found, late, floors: Object.freeze(floors) });

export const ROOMS = Object.freeze([
  room("hall", "The front hall", "LRU", { many: 0, clock: [0, 0] }),
  room("corridor", "A corridor", "LR", { many: 5, clock: [3, 10] }),
  room("stairs", "A stair hall", "LRU", { many: 4, clock: [3, 20] }),
  room("backstairs", "The back stairs", "LU", { many: 4, well: true, clock: [1, 15] }),
  room("landing", "A landing", "LR", { many: 4, well: true, clock: [4, 15] }),
  room("ladder", "A ladder room", "U", { many: 3, well: true, clock: [5, 40] }),
  room("linen", "A linen cupboard", "", { many: 3, gives: { fuses: 2 }, clock: [1, 30], found: "Two fuses, in with the sheets." }),
  room("bedroom", "A bedroom", "L", { many: 3, gives: { day: 3 }, clock: [2, 25], found: "You sit down for a minute, and you’re quicker afterwards." }),
  room("kitchen", "A kitchen", "LR", { many: 2, cost: 1, gives: { day: 8 }, well: true, clock: [4, 5], found: "There’s something hot, and you hadn’t eaten." }),
  room("store", "A storeroom", "L", { many: 3, gives: { keys: 1, fuses: 1 }, well: true, clock: [2, 5], found: "A key on a nail, and a fuse in a tin." }),
  room("bathroom", "A bathroom", "L", { many: 2, gives: { day: 1 }, well: true, clock: [5, 25], found: "Cold water on your face. It helps." }),
  room("laundry", "A laundry", "LR", { many: 2, well: true, clock: [5, 10] }),
  room("music", "A music room", "LR", { clock: [2, 20] }),
  room("study", "A study", "LR", { cost: 1, gives: { fuses: 2 }, clock: [4, 30], found: "Two fuses, in the desk drawer." }),
  room("dining", "A dining room", "LR", { cost: 1, gives: { day: 5 }, clock: [2, 10], found: "The table’s laid. You have what’s on the nearest plate." }),
  room("gallery", "A gallery", "LR", { cost: 1, gives: { keys: 1 }, clock: [3, 35], found: "A key, hung up like a picture." }),
  room("plants", "A winter garden", "LR", { cost: 1, gives: { day: 4 }, clock: [1, 40], found: "It’s lighter in here than it is outside." }),
  room("keys", "A key room", "L", { cost: 1, gives: { keys: 3 }, clock: [1, 20], found: "Three that aren’t labelled." }),
  room("nursery", "A nursery", "L", { clock: [4, 40] }),
  room("workshop", "A workshop", "LU", { cost: 1, gives: { fuses: 2 }, clock: [1, 10], found: "Two fuses, in a drawer marked FUSES." }),
  room("boxroom", "A box room", "L", { well: true, clock: [5, 35] }),
  room("library", "A library", "LRU", { cost: 2, gives: { keys: 1, day: 2 }, clock: [3, 25], found: "A key, between two pages." }),
  room("larder", "A larder", "L", { late: true, many: 2, gives: { day: 3 }, well: true, clock: [1, 5], floors: [0, 3], found: "Bread and cheese. You eat standing up." }),
  room("sewing", "A sewing room", "LR", { late: true, gives: { keys: 1 }, clock: [2, 15], found: "A key, under the treadle." }),
  room("billiard", "A billiard room", "LR", { late: true, cost: 1, gives: { fuses: 2 }, clock: [3, 15], found: "Two fuses, in the corner pocket." }),
  room("switch", "A switch room", "LR", { late: true, gives: { fuses: 1 }, clock: [4, 20], found: "A fuse, still in its socket and not doing anything." }),
  room("darkroom", "A darkroom", "L", { late: true, clock: [5, 30] }),
  room("spare", "A spare room", "L", { late: true, gives: { day: 2 }, clock: [1, 35], found: "You put your feet up, on top of the covers." }),
  room("school", "A schoolroom", "LR", { late: true, clock: [4, 35] }),
  room("lookout", "An observatory", "LU", { late: true, clock: [2, 40], floors: [5, 8] }),
  room("top", "The clock room", "LR", { many: 0, cost: 3, clock: [3, 40] }),
]);
export const ROOM = Object.freeze(Object.fromEntries(ROOMS.map((r) => [r.id, r])));
