// SPOILERS. Shutting down the three machines that take more than one move to start.
// They're in the app with their buildings, written as the game writes its own
// (content/puzzles.js).
import { BARE } from "../../app/palimpsest/content/bare.js";

export const MACHINES = Object.fromEntries(BARE.houses.filter((h) => h.machine).map(({ machine }) => [machine.id, machine]));
