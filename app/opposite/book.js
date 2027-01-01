// The notebook: the house as it stands today, what the other house has shown, and whatever
// you've been given or have found.
import { el } from "../quiet/dom.js";
import { ROOM } from "./deck.js";
import { TALL, WIDE, cellAt, distances, stepsTo } from "./plan.js";
import { aheadText } from "./reckon.js";
import { comeHome, counted, knownHomes } from "./story.js";
import { ABOUT, DRAWING, HEAVY, MARKS, PAPERS, THINGS } from "./words.js";

// A front as a small grid, with the top floor first. `lit` is the windows with a light in them.
export function picture(lit, { label, mine = false } = {}) {
  const cells = [];
  for (let floor = TALL - 1; floor >= 0; floor--) for (let col = 0; col < WIDE; col++) cells.push(el("i", { class: lit.includes(cellAt(col, floor)) ? "is-lit" : "" }));
  const words = lit.length ? `${label}: ${lit.map((cell) => `floor ${Math.floor(cell / WIDE)}, window ${(cell % WIDE) + 1}`).join("; ")}` : `${label}: none`;
  return el("div", { class: `on-front${mine ? " is-mine" : ""}`, role: "img", "aria-label": words }, cells);
}

// `ask` answers questions and does things: life, here, walk(cell), evening, close, paper(key),
// sound and soundOn.
export function notebook(sheet, ask) {
  let tab = "map";
  let chosen = null;
  const TABS = [["map", "Today"], ["evenings", "Evenings"], ["papers", "Papers"]];
  const button = (text, act, kind = "") => el("button", { type: "button", class: `on-button ${kind}`, text, onclick: act });

  function map() {
    const life = ask.life();
    const { day } = life;
    const here = ask.here();
    const far = distances(day, day.at);
    const homes = knownHomes(life);
    const struck = comeHome(day);
    const short = (id) => ROOM[id].name.replace(/^(An?|The) /, "").replace("observatory", "observa\u00adtory").replace("schoolroom", "school\u00adroom");
    const grid = el("div", { class: "on-map", role: "group", "aria-label": "The house, from the top floor down" });
    for (let floor = TALL - 1; floor >= 0; floor--) {
      grid.append(el("span", { class: "on-floor", text: floor ? String(floor) : "G", "aria-hidden": "true" }));
      for (let col = 0; col < WIDE; col++) {
        const cell = cellAt(col, floor);
        const r = day.rooms[cell];
        if (!r) { grid.append(homes[cell] ? el("span", { class: "on-cell is-none is-home", role: "img", "aria-label": `Floor ${floor}, window ${col + 1}: where ${ROOM[homes[cell]].name.replace(/^The/, "the").replace(/^A/, "a")} belongs` }, el("span", { text: short(homes[cell]) })) : el("span", { class: "on-cell is-none" })); continue; }
        const doors = ["L", "R", "U"].filter((w) => r.doors.includes(w)).map((w) => `has-${w}`).join(" ");
        const name = short(r.id);
        const here2 = r.right && r.id !== "hall";
        grid.append(el("button", { type: "button", class: `on-cell ${doors}${r.lit ? " is-lit" : ""}${cell === here ? " is-here" : ""}${here2 ? " is-right" : ""}`, "aria-pressed": String(cell === chosen), "aria-label": `${ROOM[r.id].name}, ${floor ? `floor ${floor}` : "ground floor"}, window ${col + 1}${r.lit ? ", lit" : ""}${here2 ? ", where it belongs" : ""}${cell === here ? ", where you are" : ""}`, onclick: () => { chosen = cell; draw(); } }, el("span", { text: name })));
      }
    }
    const about = el("div", { class: "on-about" });
    const r = day.rooms[chosen];
    if (r) {
      const light = far.get(chosen);
      const steps = stepsTo(day, chosen);
      const costs = steps && light < steps ? `, for ${light ? `${light} ${light === 1 ? "room" : "rooms"} of light` : "no light at all"}` : "";
      const read = r.right && r.id !== "hall" ? " It’s struck, and its clock’s right." : life.clocks.includes(r.id) ? ` Its clock’s ${aheadText(ROOM[r.id].clock)}.` : "";
      const where = chosen === here ? "You’re in it." : steps ? `${steps} ${steps === 1 ? "room" : "rooms"} away${costs}.` : "There’s no way to it.";
      about.append(el("p", {}, [el("strong", { text: ROOM[r.id].name }), ` ${where}${read}`]));
      if (chosen !== day.at && steps && here >= 0) { const go = button(light > day.light ? "Too far for the light" : "Walk there", () => ask.walk(chosen)); go.disabled = light > day.light; about.append(go); }
    } else about.append(el("p", { text: "Left and right are as they are when you’re looking out of a window. A yellow room has its lamp lit. Tap a room to go back to it." }));
    if (struck || Object.keys(homes).length) about.append(el("p", { class: "on-note", text: [struck && `A brass dot is a room that’s struck: ${struck} so far.`, Object.keys(homes).length && "A faint name is where that room belongs."].filter(Boolean).join(" ") }));
    // After the top of the house, how many there are starts to matter.
    if (life.home) { const lit = counted(day).length; about.append(el("p", { class: "on-note", text: `${lit ? `${lit} ${lit === 1 ? "window" : "windows"} lit` : "Nothing lit"}, besides the front hall.` })); }
    const carry = day.carry ? el("p", { class: "on-note", text: `You’re carrying ${HEAVY[day.carry].name}.` }) : null;
    return [grid, about, carry, here >= 0 ? el("div", { class: "on-row" }, button("Let evening come", ask.evening, "on-button--plain")) : null];
  }
  function evenings() {
    const { last, nights } = ask.life();
    if (!last) return [el("p", { text: "Nothing yet. There’s a house across the square just like this one, and it’s dark." })];
    return [
      el("p", { text: `Last evening, the ${nights === 1 ? "first" : `${nights}${["th", "st", "nd", "rd"][nights % 100 > 10 && nights % 100 < 14 ? 0 : nights % 10] ?? "th"}`}.` }),
      el("div", { class: "on-two" }, [el("figure", {}, [picture(last.lit, { label: "What you lit", mine: true }), el("figcaption", { text: "Yours" })]), el("figure", {}, [picture(last.shown, { label: "What the other house lit" }), el("figcaption", { text: "Theirs" })])]),
      el("p", { class: "on-note", text: "Theirs is as you saw it from the square. Yours is laid out like the map." }),
    ];
  }
  function papers() {
    const life = ask.life();
    const list = [];
    for (const thing of life.things) if (THINGS[thing]) list.push(el("p", { class: "on-thing" }, [el("strong", { text: THINGS[thing] }), ` ${ABOUT[thing]}`]));
    for (const key of [...life.papers].reverse()) if (PAPERS[key]) list.push(el("details", { class: "on-fold" }, [el("summary", { text: PAPERS[key].title }), ...[...ask.paper(key).children].slice(1)]));
    const marks = life.marks.filter((id) => MARKS[id] || id === "drawing");
    if (marks.length) list.push(el("details", { class: "on-fold" }, [el("summary", { text: "Pencil, by the doors" }), ...marks.map((id) => el("p", {}, [el("strong", { text: ROOM[id.replace("-2", "")]?.name ?? "In the nursery" }), ` ${id === "drawing" ? DRAWING : MARKS[id]}`]))]));
    if (life.clocks.length) list.push(el("details", { class: "on-fold" }, [el("summary", { text: "Clocks" }), ...life.clocks.map((id) => el("p", {}, [el("strong", { text: ROOM[id].name }), ` ${aheadText(ROOM[id].clock)}`]))]));
    return list;
  }

  function draw() {
    const life = ask.life();
    const tabs = el("div", { class: "on-tabs", role: "tablist" }, TABS.map(([id, text]) => el("button", { type: "button", role: "tab", "aria-selected": String(id === tab), text, onclick: () => { tab = id; draw(); sheet.querySelector(`[aria-selected="true"]`).focus({ preventScroll: true }); } })));
    const quiet = el("button", { type: "button", class: "on-plain", text: ask.soundOn() ? "Sound on" : "Sound off", "aria-pressed": String(ask.soundOn()), onclick: () => { const now = ask.sound(); quiet.textContent = now ? "Sound on" : "Sound off"; quiet.setAttribute("aria-pressed", String(now)); } });
    const where = document.activeElement?.closest?.(".on-cell") ? chosen : null;
    sheet.replaceChildren(
      el("div", { class: "on-head" }, [quiet, el("h2", { text: `Day ${life.number}`, tabindex: "-1" }), button("Close", ask.close, "on-button--plain on-close")]),
      tabs,
      el("div", { class: "on-page", role: "tabpanel" }, { map, evenings, papers }[tab]().filter(Boolean)),
    );
    if (where !== null) sheet.querySelector('.on-cell[aria-pressed="true"]')?.focus({ preventScroll: true });
  }
  return { open() { tab = "map"; chosen = null; sheet.hidden = false; draw(); sheet.querySelector("h2").focus({ preventScroll: true }); } };
}
