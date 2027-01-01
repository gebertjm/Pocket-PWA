// The notebook: the house as it stands today, what the other house has shown, and whatever
// you've been given or have found.
import { el } from "../quiet/dom.js";
import { ROOM } from "./deck.js";
import { TALL, WIDE, cellAt, colOf, distances, floorOf, homeOf, stepsTo } from "./plan.js";
import { BOARD, PLATE, ROUND, bigness } from "./bells.js";
import { emblem, sampler } from "./emblems.js";
import { CALLS, DUE, LONG, TOWER, hourAt, madeHere, movesTo } from "./nights.js";
import { aheadText, clockText } from "./reckon.js";
import { comeHome, counted, knownHomes } from "./story.js";
import { ABOUT, BELOW, BELOWNIGHT, DRAWING, HEAVY, MARKS, PAPERS, PLATES, THINGS } from "./words.js";

// A front as a small grid, with the top floor first. `lit` is the windows with a light in them.
export function picture(lit, { label, mine = false } = {}) {
  const cells = [];
  for (let floor = TALL - 1; floor >= 0; floor--) for (let col = 0; col < WIDE; col++) cells.push(el("i", { class: lit.includes(cellAt(col, floor)) ? "is-lit" : "" }));
  const words = lit.length ? `${label}: ${lit.map((cell) => `floor ${Math.floor(cell / WIDE)}, window ${(cell % WIDE) + 1}`).join("; ")}` : `${label}: none`;
  return el("div", { class: `on-front${mine ? " is-mine" : ""}`, role: "img", "aria-label": words }, cells);
}

// A drawing that's `wide` by `high`, sharp on a phone.
function drawn(wide, high, draw, more) {
  const canvas = el("canvas", { width: wide * 3, height: high * 3, ...more });
  const c = canvas.getContext("2d");
  c.scale(3, 3);
  draw(c);
  return canvas;
}
const SIZES = ["biggest", "second biggest", "third biggest", "fourth biggest", "middle one", "fourth smallest", "third smallest", "second smallest", "smallest"];
// SPOILERS. The board of bells, laid out as it is on the wall.
export function bellsPicture(swung) {
  const list = el("div", { class: "on-bells", role: "group", "aria-label": "The board, from the top row down" });
  for (let floor = TALL - 1; floor >= 0; floor--) for (let col = 0; col < WIDE; col++) {
    const one = BOARD.find((v) => v.cell === cellAt(col, floor));
    if (!one) { list.append(el("span")); continue; }
    const { id, plate, polished } = one;
    const swings = swung.includes(id);
    const label = `Row ${TALL - floor}, ${col + 1} along: ${PLATES[plate]}, ${polished ? `polished, the ${SIZES[ROUND.indexOf(id)]}` : "green"}${swings ? ", swinging" : ""}`;
    // The bell over its plate, on a piece of board of their own.
    list.append(drawn(54, 46, (c) => {
      const brass = polished ? "#e3b65a" : "#8b9d8c";
      c.fillStyle = polished ? "#5a3d27" : "#45311f";
      c.beginPath(); c.roundRect(0, 0, 54, 46, 4); c.fill();
      c.fillStyle = brass;
      c.fillRect(18, 26, 18, 18);
      emblem(c, plate, 19.5, 27.5, 15, { ink: "#1f1408", cut: brass, thick: 8 });
      const k = bigness(id);
      c.save();
      c.translate(27, 3);
      if (swings) c.rotate(0.5);
      c.scale(k, k);
      c.fillStyle = polished ? "#f4c252" : "#6f8f78";
      c.beginPath(); c.arc(0, 1, 1.6, 0, 7); c.fill();
      c.beginPath(); c.moveTo(-8.5, 13.5); c.quadraticCurveTo(-5.5, 11.5, -5.5, 6.5); c.quadraticCurveTo(-5, 1.5, 0, 1.5); c.quadraticCurveTo(5, 1.5, 5.5, 6.5); c.quadraticCurveTo(5.5, 11.5, 8.5, 13.5); c.closePath(); c.fill();
      c.beginPath(); c.arc(0, 14.3, 2, 0, 7); c.fill();
      if (polished) { c.strokeStyle = "#fff6da"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-2.6, 4.5); c.quadraticCurveTo(-3.2, 9, -4.6, 11.6); c.stroke(); }
      c.restore();
      if (swings) { c.strokeStyle = "#f5e7c8"; c.lineWidth = 1.3; for (const [x, a] of [[41, -0.9], [13, 2.3]]) { c.beginPath(); c.arc(x, 12, 6, a, a + 1.7); c.stroke(); } }
    }, { role: "img", "aria-label": label }));
  }
  return list;
}
// SPOILERS. One of the samplers.
export const samplerPicture = (key) => { const i = Number(key.at(-1)) - 1; const verse = PAPERS[key].lines.slice(0, 2).map((text) => { const at = text.indexOf(" ", text.length / 2 - 3); return [text.slice(0, at), text.slice(at + 1)]; }); return drawn(300, 400, (c) => sampler(c, i, 0, 0, 300, verse), { class: "on-sampler", role: "img", "aria-label": SAMPLED[i] }); };
const SAMPLED = ["the sun, a cat and a mouse", "a boot, a crown and a ship", "a fish, a star and the moon"].map((things, i) => `Needlework: ${things}. Over them, three rows of five squares, some filled in: ${[["the middle three", "the first and last", "all five"], ["the first and last", "the first, middle and last", "the first, middle and last"], ["the first and last", "all five", "the middle three"]][i].join("; ")}.`);

// SPOILERS. The picture that's hung in some of the rooms, near enough to see into its windows.
export const paintedPicture = () => drawn(300, 340, (c) => {
  const sky = c.createLinearGradient(0, 0, 0, 340);
  for (const [at, tint] of [[0, "#33507a"], [0.6, "#9c93ab"], [0.85, "#e6a878"]]) sky.addColorStop(at, tint);
  c.fillStyle = sky;
  c.fillRect(0, 0, 300, 340);
  c.fillStyle = "#e9dcc0";
  c.beginPath(); c.arc(246, 44, 15, 0, 7); c.fill();
  c.fillStyle = "#56546a";
  [212, 236, 222, 248, 230, 214, 240, 226, 246, 218].forEach((y, i) => c.fillRect(i * 31 - 4, y, 32, 130));
  c.fillStyle = "#2c2c3e";
  c.beginPath(); c.moveTo(78, 44); c.lineTo(150, 10); c.lineTo(222, 44); c.lineTo(216, 44); c.lineTo(216, 312); c.lineTo(84, 312); c.lineTo(84, 44); c.fill();
  c.fillStyle = "#4b4548";
  c.fillRect(0, 306, 300, 34);
  for (let floor = 0; floor < TALL; floor++) for (let col = 0; col < WIDE; col++) {
    const lit = TOWER.includes(cellAt(col, floor));
    const [x, y] = [94 + col * 24, 278 - floor * 28];
    c.fillStyle = lit ? "#ffd57d" : "#566080";
    c.fillRect(x, y, 15, 20);
    c.fillStyle = "#2c2c3e";
    c.fillRect(x + 7, y, 1, 20);
    c.fillRect(x, y + 9.5, 15, 1);
  }
}, { class: "on-sampler", role: "img", "aria-label": `The painting. The windows that are lit: ${[...TOWER].reverse().map((cell) => `floor ${floorOf(cell)}, window ${colOf(cell) + 1}`).join("; ")}.` });

// `ask` answers questions and does things: life, here, walk(cell), evening, close, paper(key),
// sound and soundOn.
export function notebook(sheet, ask) {
  let tab = "map";
  let chosen = null;
  const late = () => ask.life().time === "late"; // and then the map's of the house you're up in
  const tabsNow = () => [["map", late() ? "Tonight" : "Today"], ["evenings", "Evenings"], ["papers", "Papers"]];
  const button = (text, act, kind = "") => el("button", { type: "button", class: `on-button ${kind}`, text, onclick: act });

  function map() {
    const life = ask.life();
    const night = late() ? life.night : null;
    const day = night ?? life.day;
    const here = ask.here();
    const far = night ? movesTo(night).far : distances(day, day.at);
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
      const light = night ? 0 : far.get(chosen);
      const steps = night ? far.get(chosen) ?? 0 : stepsTo(day, chosen);
      const costs = !night && steps && light < steps ? `, for ${light ? `${light} ${light === 1 ? "room" : "rooms"} of light` : "no light at all"}` : "";
      const read = r.right && r.id !== "hall" ? " It’s struck, and its clock’s right." : life.clocks.includes(r.id) ? ` Its clock’s ${aheadText(ROOM[r.id].clock)}.` : "";
      const made = night && madeHere(life, chosen) ? " It’s been left made up." : "";
      const where = chosen === here ? "You’re in it." : steps ? `${steps} ${steps === 1 ? "room" : "rooms"} away${costs}.` : "There’s no way to it.";
      about.append(el("p", {}, [el("strong", { text: ROOM[r.id].name }), ` ${where}${made}${read}`]));
      if (night && chosen !== here && steps && here >= 0) about.append(el("p", { class: "on-note", text: night.beat + steps > LONG ? "It’d be light before you got there." : `You’d be there at ${clockText(hourAt(night.beat + steps))}.` }), button("Walk there", () => ask.walk(chosen)));
      else if (!night && chosen !== day.at && steps && here >= 0) { const go = button(light > day.light ? "Too far for the light" : "Walk there", () => ask.walk(chosen)); go.disabled = light > day.light; about.append(go); }
    } else about.append(el("p", { text: "Left and right are as they are when you’re looking out of a window. A yellow room has its lamp lit. Tap a room to go back to it." }));
    if (struck || Object.keys(homes).length) about.append(el("p", { class: "on-note", text: [struck && `A brass dot is a room that’s struck: ${struck} so far.`, Object.keys(homes).length && "A faint name is where that room belongs."].filter(Boolean).join(" ") }));
    // After the top of the house, how many there are starts to matter.
    if (life.home && !night) { const lit = counted(day).length; about.append(el("p", { class: "on-note", text: `${lit ? `${lit} ${lit === 1 ? "window" : "windows"} lit` : "Nothing lit"}, besides the front hall.` })); }
    if (night) return [grid, about, here < 0 ? el("p", { class: "on-note", text: BELOWNIGHT }) : null];
    const carry = day.carry ? el("p", { class: "on-note", text: `You’re carrying ${HEAVY[day.carry].name}.` }) : null;
    return [grid, about, carry, here >= 0 ? el("div", { class: "on-row" }, button("Let evening come", ask.evening, "on-button--plain")) : el("p", { class: "on-note", text: BELOW })];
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
    if (marks.length) list.push(el("details", { class: "on-fold" }, [el("summary", { text: "Pencil, by the doors" }), ...marks.map((id) => el("p", {}, [el("strong", { text: ROOM[id.replace(/-(2|pull|late)$/, "")]?.name ?? "In the nursery" }), ` ${id === "drawing" ? DRAWING : MARKS[id]}`]))]));
    if (life.clocks.length) list.push(el("details", { class: "on-fold" }, [el("summary", { text: "Clocks" }), ...life.clocks.map((id) => el("p", {}, [el("strong", { text: ROOM[id].name }), ` ${aheadText(ROOM[id].clock)}`]))]));
    if (life.calls.length) list.push(el("details", { class: "on-fold" }, [el("summary", { text: "At night" }), ...CALLS.map((id, i) => ({ id, i, rang: life.calls.includes(i), seen: life.calls.includes(i + CALLS.length) })).filter((v) => v.rang || v.seen).map(({ id, i, rang, seen }) => el("p", {}, [el("strong", { text: clockText(hourAt(DUE[i])) }), ` ${[rang && `the bell with ${PLATES[PLATE[id]]} on it`, seen && `a lamp on floor ${floorOf(homeOf(id))}, window ${colOf(homeOf(id)) + 1}`].filter(Boolean).join("; ")}`]))]));
    if (life.plates.length) list.push(el("details", { class: "on-fold" }, [el("summary", { text: "Bell-pulls" }), ...life.plates.map((id) => el("p", {}, [el("strong", { text: ROOM[id].name }), ` ${PLATES[PLATE[id]]}`]))]));
    return list;
  }

  function draw() {
    const life = ask.life();
    const tabs = el("div", { class: "on-tabs", role: "tablist" }, tabsNow().map(([id, text]) => el("button", { type: "button", role: "tab", "aria-selected": String(id === tab), text, onclick: () => { tab = id; draw(); sheet.querySelector(`[aria-selected="true"]`).focus({ preventScroll: true }); } })));
    const quiet = el("button", { type: "button", class: "on-plain", text: ask.soundOn() ? "Sound on" : "Sound off", "aria-pressed": String(ask.soundOn()), onclick: () => { const now = ask.sound(); quiet.textContent = now ? "Sound on" : "Sound off"; quiet.setAttribute("aria-pressed", String(now)); } });
    const where = document.activeElement?.closest?.(".on-cell") ? chosen : null;
    sheet.replaceChildren(
      el("div", { class: "on-head" }, [quiet, el("h2", { text: `${late() ? "Night" : "Day"} ${life.number}`, tabindex: "-1" }), button("Close", ask.close, "on-button--plain on-close")]),
      tabs,
      el("div", { class: "on-page", role: "tabpanel" }, { map, evenings, papers }[tab]().filter(Boolean)),
    );
    if (where !== null) sheet.querySelector('.on-cell[aria-pressed="true"]')?.focus({ preventScroll: true });
  }
  return { open() { tab = "map"; chosen = null; sheet.hidden = false; draw(); sheet.querySelector("h2").focus({ preventScroll: true }); } };
}
