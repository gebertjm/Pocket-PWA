// The cabinet (a finite deck of plates) and the tray drawn from it. Lists of
// plate ids; the cabinet's first is the next to come. Plates that go back go to
// the bottom, so nothing here is random after the first shuffle.
import { daylit } from "./conditions.js";
import { shuffle } from "./rng.js";

// `standing`: plates pinned to the plan, which the cabinet no longer has.
// `sure`: a plate the first tray must hold.
export function newCabinet(content, next, { standing = [], sure = null } = {}) {
  const plates = Object.entries(content.plates).flatMap(([id, p]) => new Array(p.copies - standing.filter((s) => s === id).length).fill(id));
  const cabinet = shuffle(plates, next);
  const tray = cabinet.splice(0, content.rules.tray);
  // The first tray always has a plate that leads on: a Passage or a Crossing.
  const leads = (id) => (sure ? id === sure : content.plates[id].conducts);
  if (!tray.some(leads)) {
    const k = cabinet.findIndex(leads);
    if (k >= 0) {
      cabinet.push(tray[0]);
      [tray[0]] = cabinet.splice(k, 1);
    }
  }
  return { cabinet, tray };
}

// Three plates, and one more while the Drawing Office has daylight.
export const traySize = (content, plan) =>
  content.rules.tray + plan.rooms.reduce((n, room) => n + (daylit(plan, room) ? content.plates[room.plate].moreTray || 0 : 0), 0);

export function fill(size, { tray, cabinet }) {
  const need = Math.max(0, size - tray.length);
  return { tray: [...tray, ...cabinet.slice(0, need)], cabinet: cabinet.slice(need) };
}

// After a lay: the leftmost plate left goes back, the rest move left.
export const slide = ({ tray, cabinet }) => ({ tray: tray.slice(1), cabinet: [...cabinet, ...tray.slice(0, 1)] });

export const sendBack = ({ tray, cabinet }) => ({ tray: [], cabinet: [...cabinet, ...tray] });

// The plate a requisition slip would bring: by department, the next of its
// kind; by number, that very plate. -1 if the cabinet has none.
export function find(content, cabinet, { department, number }) {
  if (department) return cabinet.findIndex((id) => content.plates[id].department === department);
  return cabinet.findIndex((id) => content.plates[id].number === number);
}
