// Draws The Palimpsest's rooms without a browser, so that every room can be
// checked in every state in a moment. draw() (ui/dom.js) needs very little of
// a page: this is that much.
import { endOf, startOf } from "../app/palimpsest/engine/puzzles.js";

class Shape {
  constructor(tag) { this.tag = tag; this.attrs = {}; this.children = []; }
  setAttribute(name, value) { this.attrs[name] = String(value); }
  getAttribute(name) { return this.attrs[name] ?? null; }
  append(...nodes) { this.children.push(...nodes.flat().filter(Boolean)); }
  prepend(...nodes) { this.children.unshift(...nodes.flat().filter(Boolean)); }
  insertBefore(node, before) { this.children.splice(before ? this.children.indexOf(before) : this.children.length, 0, node); }
  get classList() {
    const all = () => (this.attrs.class || "").split(" ").filter(Boolean);
    return { add: (...names) => { this.attrs.class = [...new Set([...all(), ...names])].join(" "); }, contains: (name) => all().includes(name) };
  }
  set textContent(text) { this.children = [String(text)]; }
}
export function usePaper() {
  globalThis.document ??= { createElementNS: (_, tag) => new Shape(tag), createElement: (tag) => new Shape(tag) };
}

export const shapes = (nodes) => nodes.flatMap((node) => (node instanceof Shape ? [node, ...shapes(node.children)] : []));
export const markup = (node) => (node instanceof Shape ? `<${node.tag}${Object.entries(node.attrs).map(([k, v]) => ` ${k}="${v}"`).join("")}>${node.children.map(markup).join("")}</${node.tag}>` : String(node));

// The states a room is drawn in. Not every mix can happen, but a drawing should
// stand up to all of them. `after` is a room with its things taken and its
// puzzles done.
export function poses(content, plate) {
  const { doors, windows } = content.plates[plate];
  const scene = content.scenes[plate];
  const parts = Object.entries(scene?.parts || {});
  const each = (list, name, to) => Object.fromEntries(list.map((_, i) => [`${name}-${i}`, to(i)]));
  const lights = ["warm", "lit", "powered", "dark"];
  const puzzles = (done) => Object.fromEntries(Object.entries(content.puzzles).map(([id, p]) => [id, done ? endOf(p) : startOf(p)]));
  const items = parts.flatMap(([, part]) => [part, ...(part.cases || [])]).map((part) => part.take).filter(Boolean);
  // And whatever has to be carried for something to show.
  for (const [, part] of parts) for (const c of part.gone ? part.cases || [] : []) if (c.when.has && !items.includes(c.when.has)) items.push(c.when.has);
  const first = new Set(parts.filter(([, part]) => !part.gone).map(([key]) => key));
  const none = { spill: null, pockets: [], puzzles: puzzles(false), there: first, warm: false, powered: false, lit: false, wet: false, aired: false };
  return {
    empty: { ...none, doors: each(doors, "door", () => ({ kind: "shut" })), windows: each(windows, "window", () => "wall") },
    alive: { ...none, doors: each(doors, "door", (i) => ({ kind: "room", light: lights[i % 4], number: "VII" })), windows: each(windows, "window", () => "day"), spill: doors.length ? "door-0" : null, warm: true, powered: true, lit: true, wet: true, aired: true },
    bricks: { ...none, doors: each(doors, "door", () => ({ kind: "wall" })), windows: each(windows, "window", () => "day"), lit: windows.length > 0 },
    after: { ...none, doors: each(doors, "door", (i) => ({ kind: "room", light: lights[(i + 2) % 4], number: "IV" })), windows: each(windows, "window", () => "day"), spill: doors.length > 1 ? "door-1" : null, done: true, wet: true, pockets: items, puzzles: puzzles(true), there: new Set(parts.map(([key]) => key)), powered: true, lit: true },
  };
}

// Names that mark a shape for ui/scene.js or the tests, and need no style.
const MARKS = ["pal-s-hit", "pal-s-door"];

// What is wrong with a room's drawing, in words. `css` is palimpsest.css.
export function faults(content, plate, drawing, css) {
  const { doors, windows } = content.plates[plate];
  const { parts } = content.scenes[plate];
  const found = new Set();
  const seen = new Set();
  const names = [...doors.map((_, i) => `door-${i}`), ...windows.map((_, i) => `window-${i}`)];
  for (const [pose, state] of Object.entries(poses(content, plate))) {
    const all = shapes(drawing(state));
    const said = (what) => found.add(`${pose}: ${what}`);
    const twice = (list) => list.filter((v, i) => list.indexOf(v) !== i);
    for (const node of all) {
      for (const [name, value] of Object.entries(node.attrs)) if (/NaN|undefined|Infinity/.test(value)) said(`${node.tag} has ${name}="${value.slice(0, 40)}"`);
      for (const name of (node.attrs.class || "").split(" ").filter(Boolean)) if (!MARKS.includes(name) && !new RegExp(`\\.${name}(?![\\w-])`).test(css)) found.add(`no style is called ${name}`);
    }
    const drawn = all.map((node) => node.attrs["data-part"]).filter(Boolean);
    drawn.forEach((key) => seen.add(key));
    for (const key of twice(drawn)) said(`${key} is drawn twice`);
    for (const id of twice(all.map((node) => node.attrs.id).filter(Boolean))) said(`two things have the id ${id}`);
    for (const key of drawn) if (!Object.hasOwn(parts, key) && !names.includes(key)) said(`${key} isn't in content/scenes.js or on the plate`);
    // Every drawing looks north, so what is to the south is behind the player.
    for (const [kind, list] of [["door", doors], ["window", windows]]) list.forEach(([, side], i) => {
      if (side !== "S" && !drawn.includes(`${kind}-${i}`)) said(`${kind}-${i}, to the ${side}, isn't drawn`);
    });
  }
  for (const key of Object.keys(parts)) if (!seen.has(key)) found.add(`${key} is never drawn`);
  return [...found];
}

// ---------- A first drawing for a new room ----------

const SIZES = { "1x1": [4, 4, 3.4], "1x2": [4.2, 6.2, 3.5], "2x1": [6.4, 4.8, 3.6], "2x2": [7, 6.6, 3.9] };

// The file for a room that has a plate but no drawing: its walls, doors and
// windows where the plate has them, and a plain box for each part to be drawn
// properly. It can be played as it is.
export function starter(content, plate) {
  const { cells, doors, windows, name } = content.plates[plate];
  const parts = Object.keys(content.scenes[plate]?.parts || {});
  const cols = Math.max(...cells.map(([x]) => x)) + 1;
  const rows = Math.max(...cells.map(([, y]) => y)) + 1;
  const [w, d, h] = SIZES[`${cols}x${rows}`] || [cols * 3.4, rows * 3.2, 3.8];
  const r = (v) => Math.round(v * 100) / 100;
  // Where along its wall an opening starts. Seen from inside, the left wall is
  // measured away from you and the right wall towards you (see `on` in sketch.js).
  const nearest = Math.min(d - 2.9, (w / 2) * (372 / 185) - 3.5); // nearer than this is off the page
  const along = ([cell, side], wide) => {
    const [x, y] = cells[cell];
    if (side === "N") return r(((x + 0.5) * w) / cols - wide / 2);
    const z = Math.max(((y + 0.5) * d) / rows - wide / 2, y ? d - wide - 0.35 : Math.max(0.6, nearest));
    return r(side === "W" ? z : d - z - wide);
  };
  const wall = { N: "back", W: "left", E: "right" };
  const list = (kind, all, wide, more = "") => all.map((o, i) => [o, i]).filter(([[, side]]) => side !== "S").map(([o, i]) => `"${kind}-${i}": ["${wall[o[1]]}", ${along(o, wide)}${more}]`).join(", ");
  const [ways, panes] = [list("door", doors, 1.1), list("window", windows, 1.2, ", 1.2, 1.1, 3")];
  const things = parts.filter((key) => key !== "lamp" && key !== "radiator");
  const across = Math.min(3, things.length);
  const uses = ["radiator", "lamp"].filter((key) => parts.includes(key)).map((key) => ({ radiator: "warm", lamp: "powered" })[key]);
  const line = (text) => `  ${text}\n`;
  return `// ${name}.
import { sketch } from "./sketch.js";

export function ${plate}(${ways || panes || uses.length ? "state" : ""}) {
${uses.length ? line(`const { ${uses.join(", ")} } = state;`) : ""}${line(`const s = sketch({ w: ${w}, d: ${d}, h: ${h}, seed: ${[...plate].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 7) + 1} });`)
}${line("const svg = [s.shell({ boards: 12 })];")
}${panes ? line(`svg.push(...s.windows(state, { ${panes} }));`) : ""}${ways ? line(`svg.push(...s.doors(state, { ${ways} }));`) : ""
}${parts.includes("radiator") ? line('svg.push(s.part("radiator", s.radiator("back", 0.2, 0.8, warm)));') : ""}${things.length ? "\n  // Still to be drawn.\n" : ""
}${things.map((key, i) => {
    const x = r(((i % across) + 0.5) * ((w - 0.6) / across) - (w - 0.6) / 2 - 0.35);
    const z = r(d * 0.62 - Math.floor(i / across) * 1.1);
    return line(`svg.push(s.part("${key}", s.box(${x}, ${r(x + 0.7)}, 0, 0.8, ${z}, ${r(z + 0.6)})));`);
  }).join("")}${parts.includes("lamp") ? `\n${line(`svg.push(s.lamp(0, ${r(d * 0.45)}, 0.6, powered));`)}` : ""}  return svg;
}
`;
}
