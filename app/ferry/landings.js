// Where a night can sail from, and what's different there. Each landing has somebody who
// boards nowhere else, and either water or a boat of its own. The words are in words.js.
//   crowd  how many of a kind are on the quay, where it isn't what KINDS says
//   every  a wave on every so many waits, one number for each crossing, and never otherwise
//   still  no waves at all
//   wind   a wave is 1 in this many, less one for everybody aboard
//   often  a wave is 1 in this many, in place of CHANCE
//   flat   a wave brings one drop, however the boat leans
//   gone   seats the boat doesn't have
//   bears  how much further than 6 it can lean, or how much less
//   leak   drops that are in it from the start
//   pull   how far the current leans it, to the right
export const LANDINGS = {
  home: {},
  mill: { crowd: { baker: 5, clerk: 0 }, every: [6, 4, 3] },
  yard: { crowd: { pilot: 3, fiddler: 0 }, still: true, bears: -3 },
  rock: { crowd: { hermit: 5, gambler: 0 }, gone: [7], bears: 1 },
  light: { crowd: { reporter: 4, clerk: 0, fiddler: 4 }, wind: [15, 11, 8] },
  sands: { crowd: { child: 5, clerk: 2, goose: 1 }, often: [6, 4, 3], flat: true },
  eel: { crowd: { fisher: 5, clerk: 0 }, leak: 1, bears: 2, often: [20, 14, 9] },
  fair: { crowd: { balloonist: 4, sleeper: 1, clerk: 2 }, pull: 3 },
  isle: { crowd: { cat: 5, clerk: 3, goat: 4, twin: 2 }, gone: [2, 7, 12], bears: 2 },
};
