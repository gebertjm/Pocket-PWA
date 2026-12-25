// Inside a room: its drawing, things to touch, and the ways out. What shows
// comes from the plan, so a door opens on whatever stands behind it.
import { look } from "../engine/expedition.js";
import { behind, beyond, through } from "../engine/grid.js";
import { HIGH, WIDE } from "../scenes/sketch.js";
import { button, draw, html, openDialog } from "./dom.js";
import { roomWords, sideName, where } from "./words.js";

const TAP = 56; // the least a thing's target may be, in the drawing's units

const lightOf = (content, plan, room) => (content.plates[room.plate].emits === "warm" ? "warm" : plan.now.lit.has(room) ? "lit" : plan.now.powered.has(room) ? "powered" : "dark");

// What a room's drawing needs to know. `doors` and `windows` go by the
// plate's own order, so a drawing is right whichever way the plate was turned.
export function sceneState(content, run, room) {
  const plan = look(content, run);
  const doors = {};
  let spill = null;
  room.doors.forEach((door, i) => {
    const b = behind(content, plan, door);
    doors[`door-${i}`] = b.kind === "room" ? { kind: "room", light: lightOf(content, plan, b.room) } : { kind: b.kind === "wall" ? "wall" : "shut" };
    if (b.kind === "room" && plan.now.lit.get(room) === b.room) spill ||= `door-${i}`;
  });
  const windows = Object.fromEntries(room.windows.map((w, i) => [`window-${i}`, plan.on(beyond(w.at, w.side)) ? "wall" : "day"]));
  return { doors, windows, spill, warm: plan.now.warm.has(room), powered: plan.now.powered.has(room), lit: plan.now.lit.has(room) };
}

export function doorWords(content, plan, door) {
  const b = behind(content, plan, door);
  const side = sideName(door.side);
  if (b.kind === "room") return `The ${side} door, open on the ${content.plates[b.room.plate].name}.`;
  if (b.kind === "wall") return `The ${side} door opens on bricks: a wall of the ${content.plates[b.room.plate].name}.`;
  if (b.kind === "edge") return `The ${side} door won't open. That way is the edge of the ground.`;
  return `The ${side} door is shut. Nothing stands behind it yet.`;
}

export function showDocument(content, host, id) {
  const doc = content.documents[id];
  const dialog = openDialog(host, doc.title, () => {
    const picture = html("div", { class: "pal-doc__picture" });
    if (doc.picture) import("../scenes/pictures.js").then(({ PICTURES }) => picture.append(PICTURES[doc.picture]()));
    return [html("article", { class: "pal-doc" }, [doc.picture ? picture : null, ...doc.lines.map((text) => html("p", { text }))])];
  });
  dialog.classList.add("pal-dialog--doc");
  return dialog;
}

// `drawing` is the room's function from scenes/. `seen` holds the documents
// already read, and the things already looked at on this visit.
export function sceneScreen(content, root, { run, index, drawing, seen, onWalk, onPlan, onRead }) {
  const plan = look(content, run);
  const room = plan.rooms[index];
  const plate = content.plates[room.plate];
  const scene = content.scenes[room.plate];
  const state = sceneState(content, run, room);
  const looked = new Set(Object.entries(scene.parts).filter(([, p]) => p.document && seen.has(p.document)).map(([k]) => k));

  const title = html("h2", { class: "pal-top__title", tabindex: "-1", text: plate.name });
  const say = html("div", { class: "pal-say pal-say--scene", "aria-live": "polite" });
  const svg = draw("svg", { class: `pal-scene${room.plate === content.start.plate ? " is-ink" : ""}`, viewBox: `0 0 ${WIDE} ${HIGH}`, role: "group", "aria-label": `Inside the ${plate.name}` });
  const art = draw("g", { "aria-hidden": "true" }, drawing(state));
  if (!state.lit && !state.powered && !scene.glows) art.append(draw("rect", { class: "pal-s-gloom", x: -WIDE, y: -HIGH, width: WIDE * 3, height: HIGH * 3 }));
  const hits = draw("g");
  svg.append(art, hits);

  root.replaceChildren(
    html("header", { class: "pal-top" }, [
      button("‹", onPlan, { cls: "pal-button--icon", "aria-label": "Back to the plan" }),
      title,
      html("p", { class: "pal-purse pal-purse--quiet", text: where(room) }),
      html("span", { class: "pal-top__gap" }),
    ]),
    html("div", { class: "pal-stage" }, svg),
    say,
    html("div", { class: "pal-row pal-exits" }, [
      ...room.doors.map((door, i) => ({ door, i })).sort((a, b) => "WNES".indexOf(a.door.side) - "WNES".indexOf(b.door.side)).map(({ door, i }) => {
        const to = through(plan, door);
        const p = to && content.plates[to.plate];
        return html("button", { type: "button", class: `pal-button${to ? "" : " is-shut"}`, "data-door": i, onclick: () => walk(door), "aria-label": doorWords(content, plan, door) }, [html("small", { text: sideName(door.side) }), html("span", { text: p ? p.short || p.name : behind(content, plan, door).kind === "wall" ? "bricks" : "shut" })]);
      }),
      html("button", { type: "button", class: "pal-button pal-button--go", onclick: onPlan }, [html("small", { text: "back to" }), html("span", { text: "The plan" })]),
    ]),
  );

  function tell(text) {
    say.replaceChildren(html("p", { text }));
  }
  tell(`${scene.about} ${roomWords(content, run, room)}`.trim());

  function walk(door) {
    const to = through(plan, door);
    if (to && content.scenes[to.plate]) return onWalk(plan.rooms.indexOf(to));
    return tell(`${doorWords(content, plan, door)}${to ? " The room beyond hasn't been drawn yet." : ""}`);
  }

  function touch(key) {
    const part = scene.parts[key];
    looked.add(key);
    marks();
    if (part.document) {
      onRead(part.document);
      tell(`${part.name}.`);
      showDocument(content, root, part.document);
      return;
    }
    const words = typeof part.say === "string" ? part.say : "warm" in part.say ? part.say[state.warm ? "warm" : "cold"] : part.say[state.powered ? "powered" : "dead"];
    tell(words);
  }

  // Targets over the drawing, sized from what was drawn but never too small.
  function target(key, label, act) {
    const node = art.querySelector(`[data-part="${key}"]`);
    if (!node) return null; // a door behind you
    const box = (node.querySelector(".pal-s-hit") || node).getBBox();
    const w = Math.max(TAP, box.width);
    const h = Math.max(TAP, box.height);
    const g = draw("g", { class: "pal-touch", role: "button", tabindex: 0, "aria-label": label, "data-touch": key }, [
      draw("rect", { class: "pal-touch__hit", x: box.x + (box.width - w) / 2, y: box.y + (box.height - h) / 2, width: w, height: h, rx: 6 }),
    ]);
    g.addEventListener("click", act);
    g.addEventListener("keydown", (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); act(); } });
    hits.append(g);
    return { g, box };
  }
  room.doors.forEach((door, i) => { if (!door.cut) target(`door-${i}`, doorWords(content, plan, door), () => walk(door)); });
  const rings = {};
  for (const [key, part] of Object.entries(scene.parts)) {
    const { g, box } = target(key, part.name, () => touch(key));
    const [dx, dy] = part.mark || [1, 0];
    rings[key] = draw("g", { class: "pal-touch__mark", transform: `translate(${box.x + box.width * dx} ${box.y + box.height * dy})` }, [draw("circle", { r: 5 }), draw("circle", { class: "pal-touch__dot", r: 2 })]);
    g.append(rings[key]);
  }
  function marks() {
    for (const [key, ring] of Object.entries(rings)) ring.classList.toggle("is-seen", looked.has(key));
  }
  marks();
  title.focus({ preventScroll: true });
}
