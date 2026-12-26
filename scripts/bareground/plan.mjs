// SPOILERS. Bare Ground's four buildings, with their last jobs and the cards to be
// written for whoever comes next. All of it is in the app (content/bare.js and
// content/bare-rest.js), and this only puts it in the form that the checks want.
// docs/palimpsest/12-bare-ground.md says what it is without giving anything away.
import { BARE } from "../../app/palimpsest/content/bare.js";
import { CONTENT } from "../../app/palimpsest/content/index.js";
import { cardFrom, fieldOf } from "../../app/palimpsest/engine/bare.js";

const FIELDS = BARE.houses.map((house) => fieldOf(CONTENT, house));

export const BUILDINGS = FIELDS.map((f) => ({ ...f, cards: Object.keys(f.cards), machine: f.machine && { room: f.machine.room, puzzle: f.machine.id } }));

// { id: card }, each with the order that its lines have to leave no doubt about.
export const CARDS = Object.fromEntries(FIELDS.flatMap((f) => Object.entries(f.cards).map(([id, card]) => [id, { ...cardFrom(card), answer: f.content.puzzles[id].order.answer }])));
