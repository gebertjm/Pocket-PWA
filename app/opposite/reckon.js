// The walk's small sums, apart from everything that needs a screen.
import { nearTurn } from "./math.js";

// What a clock would say, from how much of the day has gone.
export function clockText(day) {
  const minutes = Math.round((16.5 + day * 4.1) * 60);
  return `${Math.floor(minutes / 60) - 12}:${String(minutes % 60).padStart(2, "0")}`;
}
// Which way round is shorter, from one position of the dial to another: -1, 0 or 1.
export const shortWay = (from, to) => ((to - from + 4) % 3) - 1;
// Where to look at the end, so that the card isn't over the lit windows. You may have got
// there by turning either way, and more than once.
export const aside = (yaw, by) => nearTurn(yaw, Math.PI + by);
