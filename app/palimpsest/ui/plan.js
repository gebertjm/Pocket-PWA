// The plan, drawn from the rules' own data: walls, doors and windows are where
// the plates say they are. One SVG, redrawn after every action.
import { SIDES, beyond, cellName, layout, stand } from "../engine/grid.js";
import { needsOf, works } from "../engine/conditions.js";
import { so } from "../engine/expedition.js";
import { draw, html } from "./dom.js";
import { doorwayWords, list, roomWords, where } from "./words.js";

const U = 64;
const PAD = 8;

const FLAME = "M0 -7C6 -1 5 6 0 6C-5 6 -6 0 -2 -3C-2 -1 0 -1 0 -7Z";
const BOLT = "M3 -7L-4 1H0L-3 8L5 -1H1Z";
const SUN = "M0 -3.2A3.2 3.2 0 1 1 0 3.2A3.2 3.2 0 1 1 0 -3.2ZM0 -7V-5M0 7V5M-7 0H-5M7 0H5M-5 -5L-3.6 -3.6M5 5L3.6 3.6M-5 5L-3.6 3.6M5 -5L3.6 -3.6";
const MOON = "M3 -6A6.5 6.5 0 1 0 3 6A8 8 0 0 1 3 -6Z";
const DROP = "M0 -7.5C3 -3 5 -1 5 2.2A5 5 0 0 1 -5 2.2C-5 -1 -3 -3 0 -7.5Z";
const WIND = "M-7 -2.5H2.5A2.6 2.6 0 1 0 0 -5.2M-7 1H5A2.6 2.6 0 1 1 2.6 4.2M-7 4.5H-1.5";
// The two that ask for something not to be there: the same, struck through.
const STRUCK = "M-7 7L7 -7";
const FLAKE = "M0 -7V7M-6 -3.5L6 3.5M-6 3.5L6 -3.5";
// A plumb line, for what mustn't shake.
const PLUMB = "M0 -7.5V0M0 0L3.4 3.4L0 7.5L-3.4 3.4Z";
// Another room of the house, for what waits for one.
const HOUSE = "M-7 0L0 -6.5L7 0M-4.8 -1.6V6.5H4.8V-1.6";
const MARKS = { stands: HOUSE, gone: HOUSE + STRUCK, warm: FLAME, powered: BOLT, lit: SUN, dark: MOON, wet: DROP, aired: WIND, dry: DROP + STRUCK, still: WIND + STRUCK, cold: FLAKE, steady: PLUMB };

// Walls with gaps for doors and panes for windows. `scale` is a cell's size.
export function drawRoom(room, { x, y, u = U, cls = "", swing = true, label = null } = {}) {
  const own = new Set(room.cells.map(String));
  const g = draw("g", { class: `pal-room ${cls}`.trim() });
  for (const cell of room.cells) g.append(draw("rect", { class: "pal-room__floor", x: x(cell), y: y(cell), width: u, height: u }));
  let walls = "";
  let panes = "";
  let arcs = "";
  for (const cell of room.cells) for (const side of SIDES) {
    if (own.has(String(beyond(cell, side)))) continue;
    const [l, t] = [x(cell), y(cell)];
    const [ax, ay, bx, by] = { N: [l, t, l + u, t], E: [l + u, t, l + u, t + u], S: [l, t + u, l + u, t + u], W: [l, t, l, t + u] }[side];
    const at = (k) => [ax + (bx - ax) * k, ay + (by - ay) * k];
    const has = (openings) => openings.some((o) => o.side === side && String(o.at) === String(cell));
    const [ix, iy] = { N: [0, 1], E: [-1, 0], S: [0, -1], W: [1, 0] }[side];
    if (has(room.doors)) {
      const [p, q] = [at(0.3), at(0.7)];
      walls += `M${ax} ${ay}L${p}M${q}L${bx} ${by}`;
      const r = u * 0.4;
      arcs += `M${p}l${ix * r} ${iy * r}Q${q[0] + ix * r * 0.9} ${q[1] + iy * r * 0.9} ${q}`;
    } else if (has(room.windows)) {
      const [p, q] = [at(0.22), at(0.78)];
      walls += `M${ax} ${ay}L${p}M${q}L${bx} ${by}`;
      panes += `M${p}L${q}M${p[0] + ix * 3.5} ${p[1] + iy * 3.5}L${q[0] + ix * 3.5} ${q[1] + iy * 3.5}`;
    } else walls += `M${ax} ${ay}L${bx} ${by}`;
  }
  if (swing && arcs) g.append(draw("path", { class: "pal-room__swing", d: arcs }));
  g.append(draw("path", { class: "pal-room__wall", d: walls }));
  if (panes) g.append(draw("path", { class: "pal-room__pane", d: panes }));
  if (label) {
    const mid = (f) => room.cells.reduce((n, c) => n + f(c) + u / 2, 0) / room.cells.length;
    const [cx, cy] = [mid(x), mid(y)];
    const wide = new Set(room.cells.map((c) => c[0])).size > 1;
    const upright = room.cells.length > 1 && !wide;
    const words = label.length > 11 && !wide && !upright ? label.split(" ") : [label];
    words.forEach((w, i) => {
      const text = draw("text", { class: "pal-room__name", x: upright ? 0 : cx, y: upright ? 4 : cy + 4 + (i - (words.length - 1) / 2) * 12, transform: upright ? `translate(${cx} ${cy}) rotate(-90)` : null });
      text.textContent = w;
      g.append(text);
    });
  }
  return g;
}

// A hollow in a wall: a small box just inside it.
function hollow([cell, side], x, y) {
  const [l, t] = [x(cell), y(cell)];
  const [bx, by, w, h] = { N: [l + 18, t, 28, 9], S: [l + 18, t + U - 9, 28, 9], E: [l + U - 9, t + 18, 9, 28], W: [l, t + 18, 9, 28] }[side];
  return draw("rect", { class: "pal-room__hollow", x: bx, y: by, width: w, height: h });
}

// A run of old pipe: from the corner of one cell to that of the next.
function pipe(run, x, y) {
  const at = (cell) => [x(cell) + U - 11, y(cell) + U - 11];
  const cells = [...run].map((c) => c.split(",").map(Number));
  return cells.flatMap((cell) => { const [cx, cy] = at(cell); return [`M${cx - 4} ${cy}a4 4 0 1 0 8 0a4 4 0 1 0 -8 0`, ...["N", "E"].map((s) => beyond(cell, s)).filter((c) => run.has(String(c))).map((c) => `M${cx} ${cy}L${at(c).join(" ")}`)]; }).join("");
}

// A chimney, in the corner of the cell it goes up from.
const flue = ({ at, lit }, x, y) => draw("g", { class: `pal-room__flue${lit ? "" : " is-off"}`, transform: `translate(${x(at) + 13} ${y(at) + U - 14})` }, [draw("rect", { x: -9, y: -9, width: 18, height: 18 }), draw("path", { d: FLAME, transform: "scale(.8)" })]);

// Where a room was that another has to be over: a ring round its squares.
function ring(cells, x, y) {
  const [xs, ys] = [cells.map(x), cells.map(y)];
  return draw("rect", { class: "pal-plan__place", x: Math.min(...xs) + 6, y: Math.min(...ys) + 6, width: Math.max(...xs) - Math.min(...xs) + U - 12, height: Math.max(...ys) - Math.min(...ys) + U - 12, rx: 12 });
}

// An older sheet over the newer one: `rooms` show faintly through it, and one
// plate lies on it. Every cell can be tapped.
export function drawOlder(content, rooms, entry, done) {
  const { older } = content;
  const { svg, x, y } = ground(older, { role: "group", "aria-label": `The sheet of ${older.sheet}` });
  const label = (from, plate) => from.plates[plate].short || from.plates[plate].name;
  for (const r of rooms) svg.append(drawRoom(r, { x, y, cls: "is-under", swing: false, label: label(content, r.plate) }));
  const room = stand(older, entry);
  const g = drawRoom(room, { x, y, cls: done ? "is-ink is-wet" : "is-ghost", label: label(older, entry.plate) });
  for (const [cell, side] of older.plates[entry.plate].hiding) g.append(hollow([room.cells[cell], SIDES[(SIDES.indexOf(side) + entry.turn) % 4]], x, y));
  svg.append(g);
  for (let cy = older.footprint.rows - 1; cy >= 0; cy--) for (let cx = 0; cx < older.footprint.columns; cx++) {
    const key = cellName([cx, cy]);
    const under = rooms.find((r) => r.cells.some((c) => cellName(c) === key));
    press(svg.appendChild(draw("rect", { class: "pal-way__hit", x: x([cx, cy]), y: y([cx, cy]), width: U, height: U })), { cell: key }, `${key}${room.cells.some((c) => cellName(c) === key) ? `, the ${older.plates[entry.plate].name}` : ""}${under ? `, over the ${content.plates[under.plate].name}` : ""}`);
  }
  return svg;
}

// A plate alone, for its card.
export function drawPlate(content, plate, turn = 0) {
  const room = stand(content, { plate, at: [0, 0], turn });
  const w = Math.max(...room.cells.map((c) => c[0])) + 1;
  const h = Math.max(...room.cells.map((c) => c[1])) + 1;
  const u = Math.min(20, 40 / Math.max(w, h));
  const svg = draw("svg", { class: "pal-plate", viewBox: "0 0 44 44", "aria-hidden": "true" });
  svg.append(drawRoom(room, { u, x: ([x]) => 22 - (w * u) / 2 + x * u, y: ([, y]) => 22 + (h * u) / 2 - (y + 1) * u, swing: false }));
  return svg;
}

// Which marks a room wears: what it makes, what it needs, what it carries.
function marksOf(content, plan, room) {
  const p = content.plates[room.plate];
  const out = [];
  if (p.emits && !p.needs) out.push([p.emits, !plan.now.idle?.has(room)]);
  // The Dynamo Room is warm and still not working until someone starts it.
  const needs = needsOf(p);
  for (const k of needs) out.push([k, needs.length > 1 ? plan.now[k].has(room) : works(content, plan.now, room)]);
  if (p.conducts) for (const k of content.carries) if (plan.now[k].has(room)) out.push([k, true]);
  if (p.moreTray) out.push(["lit", plan.now.lit.get(room) === null]);
  return out;
}

// The ruled footprint, and where a cell is on it.
function ground(content, attrs) {
  const { columns, rows } = content.footprint;
  const [w, h] = [columns * U + PAD * 2, rows * U + PAD * 2];
  const svg = draw("svg", { class: "pal-plan", viewBox: `0 0 ${w} ${h}`, ...attrs });
  let grid = "";
  for (let i = 0; i <= columns; i++) grid += `M${PAD + i * U} ${PAD}V${h - PAD}`;
  for (let i = 0; i <= rows; i++) grid += `M${PAD} ${PAD + i * U}H${w - PAD}`;
  svg.append(draw("path", { class: "pal-plan__grid", d: grid }));
  return { svg, x: ([cx]) => PAD + cx * U, y: ([, cy]) => PAD + (rows - 1 - cy) * U };
}

const RELICS = {
  stack: (x, y) => `M${x + 5} ${y + 22}h14v20h-14zl14 20m0 -20l-14 20`,
  drain: (x, y) => `M${x + 13} ${y + 43}a7 7 0 1 1 -.1 0zm0 4.5a2.5 2.5 0 1 1 -.1 0z`,
  ring: (x, y) => `M${x + 15} ${y + 40}a9 9 0 1 1 -.1 0zm0 3.5a5.5 5.5 0 1 1 -.1 0zM${x + 9.5} ${y + 49}h11m-5.5 -5.5v11`,
  cowl: (x, y) => `M${x + 9} ${y + 57}v-11a8 8 0 0 1 8 -8h4v9h-4v10zM${x + 6} ${y + 57}h14`,
  pegs: (x, y) => `M${x + 11} ${y + 40}l4 -4 4 4 -2 18 -2 3 -2 -3zm-3 5h14`,
  tap: (x, y) => `M${x + 13} ${y + 58}v-14m-5 0h12a4 4 0 0 1 4 4v3M${x + 13} ${y + 44}v-4m-4 0h8`,
};
// Something that still stands in the grass.
function relic(s, x, y) {
  const [sx, sy] = [x(s.at), y(s.at)];
  if (s.side) return draw("path", { class: "pal-plan__standing", d: `M${sx + 18} ${sy}h28m-28 -5v10m28 -10v10` });
  return draw("path", { class: "pal-plan__relic", d: RELICS[s.look](sx, sy) });
}

// A new sheet is in violet until it's signed.
const violet = (content, run) => Boolean(content.blank && run && !Object.keys(run.machines).some((id) => content.puzzles[id].signs));
export const inkWords = (content, run) => (violet(content, run) ? " Drawn in violet." : " Drawn in ink.");

// The weather, coming in at a doorway.
export const draughtMark = () => draw("g", { class: "pal-draught" }, [draw("circle", { r: 7 }), draw("path", { d: "M-4 -1.6q2 -2 4 0t4 0M-4 1.8q2 -2 4 0t4 0" })]);

// `plan` is what look() gives. `ghost` is a lay being considered; `cell` the
// doorway chosen; `wall` a wall being considered for a cut. `ink` has the
// places in the sheet of rooms in ink, and `wet` those that just became so.
// `other` is what there is to see of the other of two sheets: { rooms, pipes,
// hollows, flues, place }. `tasks` are the rooms where something has to be done
// (ui/bare.js), as { room, kind, on }; `draughts`, doors that open on nothing;
// `traces`, where the grass shows that a room was: { cells, burnt }; and `words` what is said of a room, by its place in the plan.
export function drawPlan(content, plan, { run = null, ghost = null, cell = null, wall = null, walls = null, chosen = null, live = true, ink = new Set(), wet = null, label = null, under = [], other = null, tasks = [], draughts = [], traces = [], words = null } = {}) {
  const { svg, x, y } = ground(content, { class: `pal-plan${violet(content, run) ? " is-violet" : ""}`, role: live ? "group" : "img", "aria-label": label || (live ? "The plan" : "A finished plan") });
  for (const { cells, burnt } of traces) for (const c of cells) svg.append(draw("rect", { class: burnt ? "pal-plan__burnt" : "pal-plan__trace", x: x(c) + 3, y: y(c) + 3, width: U - 6, height: U - 6, rx: 8 }));
  for (const r of other?.rooms || []) svg.append(drawRoom(r, { x, y, cls: "is-other", swing: false }));
  for (const o of under) svg.append(drawRoom(stand(content, o), { x, y, cls: "is-under", swing: false }));

  // What still stands in the grass. Rooms and doorways go over it, and are
  // tapped instead; the list and the Trestle always have its words.
  for (const s of content.survivals) {
    if (!s.side && plan.on(s.at)) continue;
    if (!s.side) svg.append(relic(s, x, y));
    if (live && !walls) press(svg.appendChild(draw("rect", { class: "pal-way__hit", x: x(s.at), y: y(s.at) - (s.side ? U / 2 : 0), width: U, height: U })), { relic: s.id }, `${s.name}, ${s.between || cellName(s.at)}`);
  }

  const whose = [];
  for (const [i, room] of plan.rooms.entries()) {
    const p = content.plates[room.plate];
    const fresh = wet?.has(i) ? (p.lost ? " is-back" : " is-wet") : "";
    const cut = !live || plan.reach.has(room) || !room.doors.length ? "" : " is-cut-off";
    const g = drawRoom(room, { x, y, cls: `${i === 0 || ink.has(i) ? "is-ink" : ""}${fresh}${cut}${chosen === room ? " is-chosen" : ""}`, label: p.short || p.name });
    marksOf(content, plan, room).forEach(([kind, on], k) => {
      const c = [...room.cells].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0];
      g.append(draw("path", { class: `pal-mark pal-mark--${kind}${on ? "" : " is-off"}`, d: MARKS[kind], transform: `translate(${x(c) + 12 + k * 17} ${y(c) + 13})` }));
    });
    // Whose room it is, on a sheet where people have asked for them: over any
    // pipe, and clear of where two of them join.
    const wish = live && content.wishes?.find((w) => w.plate === room.plate);
    if (wish) {
      const c = [...room.cells].sort((a, b) => a[1] - b[1] || b[0] - a[0])[0];
      const letter = draw("text", { y: 4 });
      letter.textContent = wish.mark;
      whose.push(draw("g", { class: `pal-wish${so(content, run, wish.when) ? " is-met" : ""}`, transform: `translate(${x(c) + U - 14} ${y(c) + (other?.pipes ? 14 : U - 14)})` }, [draw("circle", { r: 9 }), letter]));
    }
    if (live) press(g, { room: i }, words ? words(i) : `${p.name}, ${where(room)}. ${roomWords(content, run, room)}${i === 0 || ink.has(i) ? inkWords(content, run) : ""}`);
    svg.append(g);
  }

  // What lasts from one sheet to the other: it lies under these rooms, and is
  // drawn over them to be seen.
  for (const run of other?.pipes || []) svg.append(draw("path", { class: "pal-plan__pipe", d: pipe(run, x, y) }));
  for (const f of other?.flues || []) svg.append(flue(f, x, y));
  if (other?.place?.length) svg.append(ring(other.place, x, y));
  svg.append(...whose);
  for (const { room, kind, on } of tasks) {
    const c = [...room.cells].sort((a, b) => a[1] - b[1] || b[0] - a[0])[0];
    svg.append(draw("g", { class: `pal-wish${on ? " is-met" : ""}`, transform: `translate(${x(c) + U - 13} ${y(c) + U - 13})` }, [draw("circle", { r: 9.5 }), draw("path", { d: MARKS[kind], transform: "scale(.72)" })]));
  }
  for (const d of draughts) {
    const [l, t] = [x(d.at), y(d.at)];
    const [mx, my] = { N: [l + 32, t - 9], S: [l + 32, t + U + 9], E: [l + U + 9, t + 32], W: [l - 9, t + 32] }[d.side];
    // One at the edge of the field stays on the sheet.
    const [w, h] = [content.footprint.columns, content.footprint.rows].map((n) => n * U + PAD * 2);
    svg.append(draw("g", { transform: `translate(${Math.min(w - 8, Math.max(8, mx))} ${Math.min(h - 8, Math.max(8, my))})` }, draughtMark()));
  }
  for (const { at, side } of other?.hollows || []) svg.append(hollow([at, side], x, y));

  // The Standing Door, over whatever has been laid across it.
  for (const s of content.survivals.filter((q) => q.side)) svg.append(relic(s, x, y));

  if (live && !walls) {
    for (const at of new Map(plan.doorways.map((d) => [cellName(d.at), d.at])).values()) {
      const on = cell && cellName(cell) === cellName(at);
      const g = draw("g", { class: `pal-way${on ? " is-on" : ""}` }, [
        draw("rect", { class: "pal-way__hit", x: x(at), y: y(at), width: U, height: U }),
        draw("circle", { class: "pal-way__ring", cx: x(at) + U / 2, cy: y(at) + U / 2, r: 10 }),
        draw("path", { class: "pal-way__plus", d: `M${x(at) + 28} ${y(at) + 32}h8m-4 -4v8` }),
      ]);
      press(g, { cell: cellName(at) }, `Doorway ${doorwayWords(content, plan, at)}`, on);
      svg.append(g);
    }
  }
  if (walls) {
    // Every wall that could be cut; a tap on the ground outside picks one.
    const outside = new Map();
    for (const o of walls) {
      const at = beyond(o.at, o.side);
      if (!outside.has(cellName(at))) outside.set(cellName(at), at);
      const [l, t] = [x(o.at), y(o.at)];
      const line = { N: `M${l + 20} ${t}h24`, S: `M${l + 20} ${t + U}h24`, E: `M${l + U} ${t + 20}v24`, W: `M${l} ${t + 20}v24` }[o.side];
      svg.append(draw("path", { class: `pal-cut${o === wall ? " is-on" : ""}`, d: line }));
    }
    for (const [key, at] of outside) press(svg.appendChild(draw("rect", { class: "pal-way__hit", x: x(at), y: y(at), width: U, height: U })), { cell: key }, `Cut a doorway onto ${key}`);
  }
  if (ghost) {
    const p = content.plates[ghost.plate];
    svg.append(drawRoom(ghost, { x, y, cls: "is-ghost", label: p.short || p.name }));
    for (const m of ghost.misfits) {
      const [l, t] = [x(m.at), y(m.at)];
      const [mx, my] = { N: [l + 32, t], S: [l + 32, t + U], E: [l + U, t + 32], W: [l, t + 32] }[m.side];
      svg.append(draw("g", { class: "pal-misfit", transform: `translate(${mx} ${my})` }, [draw("circle", { r: 8 }), draw("path", { d: "M0 -4V1M0 3.6V4" })]));
    }
  }
  return svg;
}

function press(node, data, label, on = false) {
  node.setAttribute("role", "button");
  node.setAttribute("tabindex", "0");
  node.setAttribute("aria-label", label);
  if (on) node.setAttribute("aria-pressed", "true");
  for (const [k, v] of Object.entries(data)) node.setAttribute(`data-${k}`, v);
}

// The Trestle (ui/trestle.js): outlines on a blank footprint, `on` the one in
// hand, and a ring round `content.place` if there is one. Every cell can be tapped.
export function drawTrestle(content, outlines, on = null) {
  const { svg, x, y } = ground(content, { role: "group", "aria-label": "The Trestle" });
  const label = (plate) => content.plates[plate].short || content.plates[plate].name;
  for (const s of content.survivals) svg.append(relic(s, x, y));
  svg.append(drawRoom(stand(content, content.start), { x, y, cls: "is-ink", label: label(content.start.plate) }));
  const rooms = outlines.map((o) => stand(content, o));
  rooms.map((room, i) => [room, i]).sort((a, b) => (a[1] === on) - (b[1] === on)).forEach(([room, i]) => svg.append(drawRoom(room, { x, y, cls: `is-outline${i === on ? " is-ghost" : ""}`, label: label(room.plate) })));
  const place = content.place || [];
  if (place.length) svg.append(ring(place, x, y));
  for (let cy = content.footprint.rows - 1; cy >= 0; cy--) for (let cx = 0; cx < content.footprint.columns; cx++) {
    const here = rooms.filter((r) => r.cells.some((c) => cellName(c) === cellName([cx, cy]))).map((r) => content.plates[r.plate].name);
    press(svg.appendChild(draw("rect", { class: "pal-way__hit", x: x([cx, cy]), y: y([cx, cy]), width: U, height: U })), { cell: cellName([cx, cy]) }, `${cellName([cx, cy])}, ${list(here) || "blank"}${place.some((c) => cellName(c) === cellName([cx, cy])) ? ", ringed" : ""}`);
  }
  return svg;
}

// The sheet with no plates (ui/middle.js). `plan` has what is in ink there, and
// `outlines` what is pencilled in; `on` is the outline in hand, and `chosen` a
// room in ink. `through` is what shows of the sheets on either side of it, as
// { content, rooms }. Every cell can be tapped.
export function drawMiddle(content, plan, outlines, { on = null, chosen = null, wet = new Set(), through = [] } = {}) {
  const { svg, x, y } = ground(content, { role: "group", "aria-label": `The sheet of ${content.sheet}` });
  const label = (c, plate) => c.plates[plate].short || c.plates[plate].name;
  for (const [i, t] of through.entries()) for (const r of t.rooms) svg.append(drawRoom(r, { x, y, cls: `is-through${i ? " is-second" : ""}`, swing: false, label: through.length > 1 ? null : label(t.content, r.plate) }));
  plan.rooms.forEach((room, i) => svg.append(drawRoom(room, { x, y, cls: `is-ink${wet.has(i) ? (content.plates[room.plate].lost ? " is-back" : " is-wet") : ""}${plan.reach.has(room) || !room.doors.length ? "" : " is-cut-off"}${chosen === i ? " is-chosen" : ""}`, label: label(content, room.plate) })));
  outlines.map((room, i) => [room, i]).sort((a, b) => (a[1] === on) - (b[1] === on)).forEach(([room, i]) => svg.append(drawRoom(room, { x, y, cls: `is-outline${i === on ? " is-ghost" : ""}`, label: label(content, room.plate) })));
  for (let cy = content.footprint.rows - 1; cy >= 0; cy--) for (let cx = 0; cx < content.footprint.columns; cx++) {
    const key = cellName([cx, cy]);
    const has = (rooms) => rooms.filter((r) => r.cells.some((c) => cellName(c) === key));
    const words = [...has(plan.rooms).map((r) => `${content.plates[r.plate].name} in ink`), ...has(outlines).map((r) => `${content.plates[r.plate].name} in pencil`)];
    const behind = through.map((t) => `${t.content.sheet}: ${has(t.rooms).map((r) => t.content.plates[r.plate].name).join() || "nothing known"}`);
    press(svg.appendChild(draw("rect", { class: "pal-way__hit", x: x([cx, cy]), y: y([cx, cy]), width: U, height: U })), { cell: key }, `${key}, ${[list(words) || "blank", ...behind].join(". ")}`);
  }
  return svg;
}

// How many rooms were laid or came back, on all the sheets of a plan.
export const roomCount = (plan) => { const n = plan.sheet.length - 1 + (plan.over ? plan.over.sheet.length - 1 : 0); return `${n} ${n === 1 ? "room" : "rooms"}`; };

// A finished plan, as a picture. `over` is the content of its newer sheet, if it
// has one, which then shows faintly.
export const planPicture = (content, plan, label = null, over = null) => drawPlan(content, { ...layout(content, plan.sheet, plan.cut), now: Object.fromEntries(["lit", "warm", "powered", "dark", "wet", "aired", "dry", "still", "cold"].map((kind) => [kind, new Map()])) }, { live: false, label, ink: new Set(plan.ink), other: over && plan.over ? { rooms: plan.over.sheet.map((entry) => stand(over, entry)) } : null });

// The same, large: one picture for each sheet, with its year where there are two.
export const planPrints = (content, plan, over) => (plan.over
  ? [html("div", { class: "pal-prints" }, [[content, plan], [over, plan.over]].map(([c, p]) => html("figure", { class: "pal-print" }, [planPicture(c, p, `The sheet of ${c.sheet}`), html("figcaption", { text: c.sheet })])))]
  : [html("div", { class: "pal-print" }, planPicture(content, plan))]);
