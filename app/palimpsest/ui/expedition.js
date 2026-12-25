// The drafting screen: the plan, a line about what you're looking at, a row of
// actions, and the tray. Nothing here decides a rule; it asks the engine.
import { ahead, apply, can, canCut, canLay, canRub, canSlip, changeCost, cuttable, cutting, finished, fluesOf, goesBack, look, onSheet, placeOf, placements, sheetOf, so, spent, stampsLeft, toolOf, withdrawnOf } from "../engine/expedition.js";
import { beyond, cellName, parseCell, stand } from "../engine/grid.js";
import { facesOf, facing } from "../engine/grounds.js";
import { hollowsIn, pipesIn } from "../engine/history.js";
import { inHand, trueRooms } from "../engine/ink.js";
import { UNSAVED, button, html, openDialog } from "./dom.js";
import { journalButton } from "./journal.js";
import { drawPlan, drawPlate, inkWords } from "./plan.js";
import { needsOf } from "../engine/conditions.js";
import { wishList, wishNews } from "./wishes.js";
import { STUFF, doorsOf, doorwayWords, layWords, list, overWords, roomWords, sideName, the, where } from "./words.js";

// A second tap that lands just after a lay mustn't spend anything.
const SETTLE = 350;

// `ground` may be two sheets. `content` is then the one in view. `between()` is
// the sheet between them, if there is one (ui/middle.js), and `onUp` shows it.
// `reply(number)` shows a paper that comes back for a number on a slip, if one
// does.
export function expeditionScreen(ground, root, { onChange, onLeave, onBack, onEnter, onJournal, under, between, onUp, reply }) {
  let run = null;
  let content = ground;
  let ui = {};
  let settled = 0;
  const clear = (say = "") => { ui = { slot: null, cell: null, way: 0, room: null, relic: null, cutting: false, wall: 0, say, wet: null }; };
  clear();

  const el = {
    title: html("h2", { class: `pal-top__title${ground.faces ? " visually-hidden" : ""}`, tabindex: "-1" }),
    year: ground.faces ? button("", turnOver, { cls: "pal-top__year" }) : "",
    purse: html("p", { class: "pal-purse" }),
    plan: html("div", { class: "pal-stage" }),
    say: html("div", { class: "pal-say", "aria-live": "polite" }),
    row: html("div", { class: "pal-row" }),
    tray: html("div", { class: "pal-tray", role: "group", "aria-label": "Tray" }),
  };
  root.replaceChildren(
    html("header", { class: "pal-top" }, [
      button("‹", () => onBack(), { cls: "pal-button--icon", "aria-label": "Back" }),
      el.title,
      el.year,
      el.purse,
      journalButton(() => onJournal()),
      button("≡", menu, { cls: "pal-button--icon", "aria-label": "Menu" }),
    ]),
    el.plan, el.say, el.row, el.tray,
  );

  // ---------- Choosing ----------

  // Cheapest first, so Turn starts at the best fit.
  const ways = (slot, cell) => placements(content, run, run.tray[slot], cell).sort((a, b) => a.cost - b.cost);
  const doorwayCells = () => [...new Map(look(content, run).doorways.map((d) => [cellName(d.at), d.at])).values()];
  const current = () => (ui.slot === null || !ui.cell ? null : ways(ui.slot, ui.cell)[ui.way] || null);

  function chooseSlot(slot) {
    if (ui.slot === slot) { clear(); return render(); }
    let { cell } = ui;
    let say = "";
    if (!cell || !ways(slot, cell).length) {
      const other = doorwayCells().find((c) => ways(slot, c).length);
      if (cell && other) say = `It doesn't fit at ${cellName(cell)}, so here it is at ${cellName(other)}.`;
      cell = other || null;
      if (!cell) say = `The ${content.plates[run.tray[slot]].name} doesn't fit at any open doorway.`;
    }
    clear(say);
    Object.assign(ui, { slot, cell });
    render();
  }

  function chooseCell(cell) {
    const again = ui.cell && cellName(ui.cell) === cellName(cell);
    if (ui.slot !== null && again) return turn();
    if (ui.slot !== null && !ways(ui.slot, cell).length) {
      ui.say = `The ${content.plates[run.tray[ui.slot]].name} doesn't fit at ${cellName(cell)}.`;
      return render();
    }
    const { slot } = ui;
    clear();
    Object.assign(ui, { slot, cell: slot === null && again ? null : cell });
    render();
  }

  function turn() {
    const n = ways(ui.slot, ui.cell).length;
    ui.way = (ui.way + 1) % n;
    ui.say = n > 1 ? "" : "It only fits this way here.";
    render();
  }

  // ---------- Doing ----------

  function act(action, say) {
    // Turning to the other sheet spends nothing, so it never has to wait.
    const turning = action.type === "turn";
    if (!turning && performance.now() < settled) return;
    const no = can(content, run, action);
    if (no) { ui.say = no; return render(); }
    const stood = sheetOf(content, run).length;
    const before = run;
    run = apply(content, run, action);
    content = facing(ground, run);
    if (content.wishes) say = [say, wishNews(content, before, run)].filter(Boolean).join(" ");
    if (!turning) settled = performance.now() + SETTLE;
    clear(say);
    // It goes unremarked, except to someone who can't see the lines darken.
    const fresh = turning ? [] : [...inInk().keys()].filter((i) => i >= stood);
    if (fresh.length && !content.blank) ui.wet = new Set(fresh);
    if (!onChange(run)) ui.say += ` ${UNSAVED}`;
    render();
  }

  // The other of two sheets, and what of it can be seen from this one.
  const otherFace = () => facesOf(ground).find((face) => face.sheet !== content.sheet);
  // Up from the older of two is the sheet between them, where there is one.
  const above = () => (content.beneath || !run.other ? null : between());
  let stop = false; // whether it was there when this was last shown
  function turnOver() {
    if (above()) return onUp();
    const to = otherFace();
    act({ type: "turn" }, `The sheet of ${to.sheet}${to.beneath ? ", over the other" : ", under the other"}.`);
  }
  // A ground can also lie over a house that was signed, which stays as it is.
  function otherSheet() {
    const older = run.other ? facesOf(ground)[0] : content.beneath;
    if (!older) return null;
    const face = run.other ? otherFace() : older;
    const laid = sheetOf(older, run);
    return { rooms: sheetOf(face, run).map((entry) => stand(face, entry)), pipes: pipesIn(older, laid), hollows: hollowsIn(older, laid), flues: fluesOf(older, run), place: content.yours ? placeOf(content, run, "middle") : [] };
  }

  const inInk = () => trueRooms(content, sheetOf(content, run));

  function lay() {
    const way = current();
    if (!way) return;
    act({ type: "lay", slot: ui.slot, at: way.at, turn: way.turn }, `Laid the ${content.plates[way.plate].name} at ${where(way)}.`);
    el.tray.querySelector("button")?.focus({ preventScroll: true });
  }

  // ---------- Drawing ----------

  // Everything is drawn afresh, so whoever plays from a keyboard or by ear is put
  // back on the same control, or on what the one they used was about.
  let drawn = {};
  function place() {
    const at = document.activeElement;
    if (el.tray.contains(at)) return [[el.tray, `[data-slot="${at.dataset.slot}"]`]];
    if (!el.row.contains(at)) return [];
    const about = drawn.slot !== null ? [el.tray, `[data-slot="${drawn.slot}"]`] : drawn.cutting ? [el.row, '[data-do="cut"]'] : drawn.room !== null ? [el.plan, `[data-room="${drawn.room}"]`] : null;
    return [[el.row, `[data-do="${at.dataset.do}"]`], about, [el.row, '[data-do="next"]'], [el.row, '[data-do="cancel"]'], [el.tray, "button"]].filter(Boolean);
  }

  function render() {
    const places = place();
    const plan = look(content, run);
    const way = current();
    const walls = ui.cutting ? cuttable(content, run) : null;
    const wall = walls ? walls[ui.wall] : null;
    el.title.textContent = `Expedition ${run.number}${run.on ? `, ${run.on}` : ""}`;
    if (run.other) {
      const to = above()?.sheet || run.other.on;
      el.year.replaceChildren(html("b", { text: run.on }), html("small", {}, ["⇄", html("span", { text: ` ${to}` })]));
      el.year.setAttribute("aria-label", `The sheet of ${run.on}. Turn to ${to}`);
    }
    el.purse.replaceChildren(
      html("span", { role: "img", "aria-label": `${run.coherence} coherence`, text: `◇ ${run.coherence}` }),
      html("span", { text: `${run.slips} ${run.slips === 1 ? "slip" : "slips"}` }),
    );
    const room = ui.room === null ? null : plan.rooms[ui.room];
    const focused = document.activeElement?.closest?.(".pal-plan [data-cell], .pal-plan [data-room], .pal-plan [data-relic]");
    const key = focused && (focused.dataset.cell ? `[data-cell="${focused.dataset.cell}"]` : focused.dataset.relic ? `[data-relic="${focused.dataset.relic}"]` : `[data-room="${focused.dataset.room}"]`);
    el.plan.replaceChildren(drawPlan(content, plan, { run, ghost: way, cell: ui.cell, wall, walls, chosen: room, ink: inInk(), wet: ui.wet, under: under(content), other: otherSheet() }));
    if (key) el.plan.querySelector(key)?.focus({ preventScroll: true });
    renderSay(plan, way, room, wall);
    renderRow(way, walls, wall);
    el.tray.replaceChildren(...run.tray.map((plate, slot) => {
      const p = content.plates[plate];
      const on = ui.slot === slot;
      const held = run.held === slot;
      const leaving = run.tray.length > 1 && slot === goesBack(run, ui.slot ?? -1);
      return html("button", {
        type: "button", class: `pal-card${on ? " is-on" : ""}`, "aria-pressed": String(on), "data-slot": slot, onclick: () => chooseSlot(slot),
        "aria-label": `${p.name}, plate ${p.number}, ${p.cells.length} ${p.cells.length > 1 ? "cells" : "cell"}${held ? ", held" : leaving && !on ? ", goes back next" : ""}`,
      }, [html("i", { class: "pal-card__number", text: held ? `${p.number} · held` : leaving && !on ? `${p.number} · leaves` : p.number }), drawPlate(content, plate, on && way ? way.turn : 0), html("b", { text: p.short || p.name }), html("small", { text: `${p.cells.length} ${p.cells.length > 1 ? "cells" : "cell"}` })]);
    }));
    const { slot, cutting: cuts, room: into } = ui;
    drawn = { slot, cutting: cuts, room: into };
    places.map(([host, find]) => host.querySelector(`${find}:not(:disabled)`)).find(Boolean)?.focus({ preventScroll: true });
  }

  // What came back by itself is said too: nobody laid it.
  function wetWords() {
    const sheet = sheetOf(content, run);
    return [...ui.wet].map((i) => { const p = content.plates[sheet[i].plate]; return p.lost ? `${p.name} is standing at ${where(stand(content, sheet[i]))}, drawn in ink.` : "Its lines are drawn in ink."; }).join(" ");
  }

  function renderSay(plan, way, room, wall) {
    el.say.classList.toggle("pal-say--scene", ui.relic !== null); // room for a description
    const lines = [];
    const next = ahead(content, run);
    if (ui.say) lines.push(html("p", { class: "pal-say__news", text: ui.say }));
    if (ui.wet !== null) lines.push(html("p", { class: "visually-hidden", text: wetWords() }));
    if (way) {
      const w = layWords(content, run, way, run.other && !content.beneath ? otherFace() : null);
      const n = ways(ui.slot, ui.cell).length;
      // The very first time there is no room for both on a small phone.
      const first = run.number === 1 && !run.log.length;
      lines.push(html("p", {}, [html("b", { text: w.title }), first ? html("span", { text: ". Turn it, or tap another doorway. Then lay it." }) : null, html("span", { class: first ? "visually-hidden" : "", text: `, ${w.doors}${n > 1 ? ` (${ui.way + 1} of ${n})` : ""}. ${w.notes.join(" ")}` })]));
      if (w.wrong.length) lines.push(html("p", { class: "pal-say__wrong", text: `+${w.wrong.length * content.rules.misfit}: ${w.wrong.join(" ")}` }));
    } else if (ui.cutting) {
      lines.push(html("p", { text: wall ? `Cut the ${sideName(wall.side)} wall at ${cellName(wall.at)}, onto ${cellName(beyond(wall.at, wall.side))}. Tap other ground to move it.` : "" }));
    } else if (room) {
      lines.push(html("p", {}, [html("b", { text: `${content.plates[room.plate].name}, ${where(room)}` }), html("span", { text: `, ${doorsOf(room)}. ${roomWords(content, run, room)}${ui.room === 0 || inInk().has(ui.room) ? inkWords(content, run) : ""}` })]));
    } else if (ui.relic) {
      const s = content.survivals.find((q) => q.id === ui.relic);
      lines.push(html("p", {}, [html("b", { text: `${s.name[0].toUpperCase()}${s.name.slice(1)}, ${s.between || cellName(s.at)}. ` }), html("span", { text: s.say })]));
    } else if (ui.cell) {
      lines.push(html("p", { text: `${doorwayWords(content, plan, ui.cell)} Now choose a plate.` }));
    } else if (next.length && !finished(ground, run)) {
      // In place of the hint, and on one line with any news: a small phone has
      // room for no more.
      lines.push(html("span", { class: "pal-say__next", text: nextWords(next) }));
    } else if (!ui.say || run.log.length === 0) {
      lines.push(html("p", { text: finished(ground, run) ? "Nothing more can be laid. Leave from the menu." : guide() }));
    }
    el.say.replaceChildren(...lines);
  }

  // What the card index shows.
  const nextWords = (next) => `Next up: ${next.map((id) => content.plates[id].short || content.plates[id].name).join(", ")}.`;

  // What to do next. On the very first expedition, the three things there are
  // to know: laying, going in, and leaving.
  function guide() {
    if (run.other && spent(content, run)) return `Nothing more can be laid on this sheet. Turn to ${run.other.on}.`;
    if (above()?.fresh) return `The year at the top has a stop that it didn't have before: ${above().sheet}.`;
    if (run.other && !run.log.includes("turn")) return `Choose a plate. The year at the top turns to ${above()?.sheet || run.other.on}.`;
    if (content.wishes) {
      const met = content.wishes.filter((w) => so(content, run, w.when)).length;
      if (content.yours && !run.log.length) return `Your first house shows through from below. ${overWords(content, run)} It's ringed.`;
      return met === content.wishes.length ? "Everybody has what they asked for. The sheet is on the desk in the Vestibule." : `${met} of ${content.wishes.length} things on the list are done. It's in the menu, and on the desk in the Vestibule.`;
    }
    const laid = run.log.filter((l) => l.startsWith("lay ")).length;
    if (run.number > 1 || laid === 2) return "Choose a plate, then tap a doorway to move it.";
    if (!laid) return "Choose a plate below to see where it could stand.";
    if (laid === 1) return "Tap a room to go in and look around. It stands until you leave.";
    return "Leave from the menu (≡) whenever you like. Your plans are kept.";
  }

  function renderRow(way, walls, wall) {
    if (ui.slot !== null) {
      const no = way ? canLay(content, run, { slot: ui.slot, at: way.at, turn: way.turn }) : "It doesn't fit.";
      const n = ui.cell ? ways(ui.slot, ui.cell).length : 0;
      const holds = toolOf(content, run).hold;
      const stamps = stampsLeft(content, run) > 0;
      const { name } = content.plates[run.tray[ui.slot]];
      el.row.replaceChildren(
        // Five buttons only fit a small phone if this one is a cross.
        button(holds && stamps ? "✕" : "Cancel", () => { clear(); render(); }, { cls: "pal-button--quiet", "data-do": "cancel", "aria-label": "Cancel" }),
        stamps ? button("Stamp", () => act({ type: "withdraw", slot: ui.slot }, `The ${name} is withdrawn until your next expedition.`), { "data-do": "stamp", "aria-label": `Stamp it: withdraw the ${name} for this expedition` }) : "",
        holds ? button(run.held === ui.slot ? "Let go" : "Hold", () => { const letGo = run.held === ui.slot; act({ type: "hold", slot: ui.slot }, letGo ? "It can go back like the others." : `The ${name} stays when others go back.`); }) : "",
        button("Turn", turn, { disabled: n < 2, "data-do": "turn" }),
        button(way ? `Lay ◇${way.cost}` : "Lay", lay, { cls: "pal-button--go", disabled: Boolean(no), "aria-label": way ? `Lay it for ${way.cost} coherence` : "Lay" }),
      );
      if (way && no) el.say.append(html("p", { class: "pal-say__wrong", text: no }));
      return;
    }
    if (ui.cutting) {
      el.row.replaceChildren(
        button("Cancel", () => { clear(); render(); }, { cls: "pal-button--quiet", "data-do": "cancel" }),
        button("Next wall", () => { ui.wall = (ui.wall + 1) % walls.length; render(); }, { disabled: walls.length < 2, "data-do": "next" }),
        button(`Cut ◇${cutting(content, run).cost}`, () => act({ type: "cut", at: wall.at, side: wall.side }, `Cut a doorway onto ${cellName(beyond(wall.at, wall.side))}.`), { cls: "pal-button--go" }),
      );
      return;
    }
    // A room you can walk to, with something to see inside, or can rub out.
    const here = ui.room === null ? null : look(content, run).rooms[ui.room];
    const enter = here && content.scenes[here.plate] && look(content, run).reach.has(here);
    const rub = here && !canRub(content, run, { at: here.at });
    if (enter || rub) {
      el.row.replaceChildren(
        button("Cancel", () => { clear(); render(); }, { cls: "pal-button--quiet", "data-do": "cancel" }),
        rub ? button(`Rub out +◇${here.cells.length - 1}`, () => act({ type: "rub", at: here.at }, `Rubbed out ${the(content, here.plate)}. Its plate is in the tray.`), { "data-do": "rub", "aria-label": `Rub out ${the(content, here.plate)}, for ${here.cells.length - 1} coherence back` }) : "",
        enter ? button("Go in", () => onEnter(ui.room), { cls: "pal-button--go", "aria-label": `Go into ${the(content, here.plate)}` }) : "",
      );
      return;
    }
    const cost = changeCost(content, run);
    el.row.replaceChildren(
      button(cost ? `New tray ◇${cost}` : "New tray, free", () => act({ type: "change" }, "A new tray."), { disabled: Boolean(can(content, run, { type: "change" })), "data-do": "new" }),
      button("Use a slip", slips, { disabled: run.slips < 1 }),
      button(`Cut ◇${cutting(content, run).cost}`, () => { clear(); ui.cutting = true; render(); }, { disabled: Boolean(canCut(content, run)), "data-do": "cut", "aria-label": `Cut a doorway for ${cutting(content, run).cost} coherence` }),
    );
  }

  el.plan.addEventListener("click", press);
  el.plan.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    press(event);
  });
  function press(event) {
    const node = event.target.closest?.("[data-cell], [data-room], [data-relic]");
    if (!node) return;
    if (ui.cutting) {
      if (!node.dataset.cell) return;
      const walls = cuttable(content, run);
      const here = walls.map((w, i) => [w, i]).filter(([w]) => cellName(beyond(w.at, w.side)) === node.dataset.cell).map(([, i]) => i);
      ui.wall = here[(here.indexOf(ui.wall) + 1) % here.length];
      return render();
    }
    if (node.dataset.cell) return chooseCell(parseCell(node.dataset.cell));
    if (node.dataset.relic) {
      const id = node.dataset.relic;
      const again = ui.relic === id;
      clear();
      ui.relic = again ? null : id;
      return render();
    }
    const room = Number(node.dataset.room);
    const same = ui.room === room;
    clear();
    ui.room = same ? null : room;
    render();
  }

  // ---------- Dialogs ----------

  function slips() {
    clear();
    render();
    openDialog(root, "Requisition slip", (close) => {
      const error = html("p", { class: "pal-say__wrong", role: "alert" });
      const send = (what) => {
        // Some numbers are answered with a paper, and no slip is spent.
        const paper = what.number && reply(what.number);
        if (paper) { close(); paper(); return; }
        const no = canSlip(content, run, what);
        if (no) { error.textContent = no; return; }
        settled = 0;
        close();
        act({ type: "slip", ...what }, "");
        ui.say = `The slip brought the ${content.plates[run.tray.at(-1)].name}.`;
        render();
      };
      const number = html("input", { class: "pal-input", id: "pal-number", autocomplete: "off", autocapitalize: "characters", spellcheck: "false", maxlength: "6", enterkeyhint: "send" });
      return [
        html("p", { text: "It adds one plate to the tray. Fill in one box." }),
        html("h3", { text: "Department" }),
        html("div", { class: "pal-choices" }, Object.entries(content.departments).map(([department, text]) => button(text, () => send({ department })))),
        html("form", { onsubmit: (event) => { event.preventDefault(); send({ number: number.value.trim().toUpperCase() }); } }, [
          html("label", { for: "pal-number", text: "Number" }),
          html("div", { class: "pal-choices pal-choices--form" }, [number, html("button", { type: "submit", class: "pal-button", text: "Send" })]),
        ]),
        error,
      ];
    });
  }

  function wishes() {
    openDialog(root, "The list", () => [wishList(content, run)]);
  }

  function cabinet() {
    openDialog(root, `The cabinet${run.on ? ` of ${run.on}` : ""}`, () => {
      const count = {};
      for (const id of run.cabinet) count[id] = (count[id] || 0) + 1;
      const rows = Object.keys(content.plates).filter((id) => count[id]).map((id) => {
        const p = content.plates[id];
        return html("li", {}, [drawPlate(content, id), html("span", {}, [html("b", { text: p.name }), html("small", { text: `${count[id]} left. ${about(id)}` })])]);
      });
      return [html("p", { text: `${run.cabinet.length} plates left, in no order you can see.` }), ahead(content, run).length ? html("p", { text: nextWords(ahead(content, run)) }) : null, withdrawnOf(run).length ? html("p", { text: `Withdrawn until next time: ${list(withdrawnOf(run).map((id) => content.plates[id].name))}.` }) : null, html("ul", { class: "pal-list" }, rows)];
    });
  }

  function about(id) {
    const p = content.plates[id];
    const out = [`${p.cells.length} ${p.cells.length > 1 ? "cells" : "cell"}, ${p.doors.length} ${p.doors.length > 1 ? "doors" : "door"}.`];
    if (p.emits && p.emits !== "powered") out.push({ warm: "Warms its neighbours.", wet: "Wets its neighbours.", aired: "Sends air through its doors." }[p.emits]);
    if (p.emits === "powered") out.push("Makes power when warm.");
    else if (p.needs) out.push(`Needs ${list(needsOf(p).map((k) => ({ powered: "power", dark: "dark", wet: "water", aired: "air", dry: "to be dry", still: "to be still", warm: "warmth", cold: "to be cold" })[k]))}.`);
    if (p.conducts && content.pipes && run.other && !content.beneath) out.push("Leaves a pipe in the ground.");
    if (p.flue) out.push("Its chimney goes straight up.");
    if (p.conducts && content.carries.length) out.push(`Carries ${list(content.carries.map((k) => STUFF[k]))}.`);
    if (p.onLay?.coherence) out.push(`Gives ◇${p.onLay.coherence}.`);
    if (p.onLay?.slips) out.push("Gives a slip.");
    if (p.moreTray) out.push("One more tray plate by daylight.");
    return out.join(" ");
  }

  // The plan in words, and every lay as a button: the whole game without the drawing.
  function asList() {
    openDialog(root, "The plan as a list", (close) => {
      const plan = look(content, run);
      const pick = (slot, cell, way) => { clear(); Object.assign(ui, { slot, cell, way }); close(); render(); el.row.querySelector(".pal-button--go")?.focus(); };
      const lays = run.tray.map((plate, slot) => {
        const seen = new Set();
        const items = doorwayCells().flatMap((cell) => ways(slot, cell).map((w, i) => ({ w, i, cell }))).filter(({ w }) => {
          const key = `${where(w)} ${doorsOf(w)} ${w.cost}`;
          return !seen.has(key) && seen.add(key);
        });
        return html("li", {}, [html("b", { text: content.plates[plate].name }), items.length
          ? html("div", { class: "pal-choices" }, items.map(({ w, i, cell }) => button(`${where(w)}, ${doorsOf(w)}, ◇${w.cost}`, () => pick(slot, cell, i))))
          : html("small", { text: "Doesn't fit anywhere." })]);
      });
      return [
        html("h3", { text: "Standing" }),
        html("ul", { class: "pal-words" }, plan.rooms.map((r, i) => html("li", { text: `${content.plates[r.plate].name}, ${where(r)}, ${doorsOf(r)}. ${roomWords(content, run, r)}${i === 0 || inInk().has(i) ? inkWords(content, run) : ""}` }))),
        html("h3", { text: "Open doorways" }),
        html("p", { text: list(doorwayCells().map((c) => doorwayWords(content, plan, c).replace(/\.$/, ""))) || "None." }),
        ...(run.other ? [html("h3", { text: `On the sheet of ${run.other.on}` }), html("ul", { class: "pal-words" }, otherWords())] : []),
        ...(content.yours ? [html("h3", { text: "The house below" }), html("ul", { class: "pal-words" }, sheetOf(content.beneath, run).map((entry) => html("li", { text: `${content.plates[entry.plate].name}, ${where(stand(content, entry))}.` })))] : []),
        html("h3", { text: "Still standing in the grass" }),
        html("ul", { class: "pal-words" }, content.survivals.filter((s) => s.side || !plan.on(s.at)).map((s) => html("li", { text: `${s.name}, ${s.between || cellName(s.at)}. ${s.say}` }))),
        html("h3", { text: "What could be laid" }),
        html("ul", { class: "pal-words" }, lays),
      ];
    });
  }

  function otherWords() {
    const face = otherFace();
    const over = onSheet(run, face.sheet);
    return look(face, over).rooms.map((r) => html("li", { text: `${face.plates[r.plate].name}, ${where(r)}. ${roomWords(face, over, r)}` }));
  }

  function rules() {
    openDialog(root, "How it works", () => [html("ul", { class: "pal-words" }, [
      "Tap a room to see how it is. Some you can go into and look around; walking is free.",
      "Lay plates from any open doorway of any room you can reach. The rooms stand until you leave.",
      "A lay costs ◇1 for each cell, and ◇1 for each misfit: a door that meets a wall or the edge, or a window that gets covered.",
      "After a lay, the leftmost plate left in the tray goes back to the cabinet and new ones come in on the right.",
      ...content.how,
      run.other ? "What you pick up is yours until you leave, unless you find somewhere to leave it. Trying it on the wrong thing never uses it up." : "What you pick up stays with you until you leave, and trying it on something never uses it up.",
      "A slip adds a plate to the tray, by department or by number.",
      "If nothing in the tray fits, a new tray is free. Once an expedition you can cut a doorway in a plain wall" + (run.other ? ", on each sheet." : "."),
      `Tools you find are yours for good. ${inHand(run).length > 1 ? "Two go" : "One goes"} with you on each expedition.`,
    ].map((text) => html("li", { text })))]);
  }

  function menu() {
    clear();
    render();
    openDialog(root, `Expedition ${run.number}`, (close) => {
      const go = (fn) => () => { close(); fn(); };
      const leave = button("Leave", () => {
        if (leave.dataset.sure) { close(); return onLeave(run); }
        leave.dataset.sure = "1";
        leave.textContent = "Tap again to leave";
      }, { cls: "pal-button--go" });
      return [
        ...inHand(run).map((id, i) => html("p", { text: `Your ${i ? "other " : ""}tool is ${content.items[id].name}: it ${content.items[id].about}.` })),
        run.pockets.length ? html("p", { text: `You are carrying ${list(run.pockets.map((item) => content.items[item].name))}.` }) : null,
        run.other?.pockets.length ? html("p", { text: `On the sheet of ${run.other.on} you have ${list(run.other.pockets.map((item) => content.items[item].name))}.` }) : null,
        html("div", { class: "pal-menu" }, [content.wishes ? button("The list", go(wishes)) : null, button("The cabinet", go(cabinet)), button("The plan as a list", go(asList)), button("How it works", go(rules)), leave]),
        html("p", { class: "pal-note", text: `Leaving ends the expedition: ${run.machines.sign ? "the house is signed, and it stays" : "the rooms are lost, and the plan is kept"}. You can close the app at any time instead and come back to it. Seed ${run.seed}.` }),
      ];
    });
  }

  return {
    show(next, { fresh = false, room = null } = {}) {
      run = next;
      content = facing(ground, run);
      clear();
      // The first time there's a new stop, it's said before anything else.
      const told = stop;
      stop = Boolean(above()?.fresh);
      ui.room = stop && !told ? null : room;
      render();
      if (fresh) el.title.focus({ preventScroll: true });
    },
    // The Trestle may have changed underneath.
    refresh() { if (el.plan.isConnected) render(); },
    run: () => run,
  };
}
