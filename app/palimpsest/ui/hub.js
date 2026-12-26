// The game's page under the Play tab: set out or resume, and past plans.
import { stand } from "../engine/grid.js";
import { facesOf, groundNamed, groundsOf } from "../engine/grounds.js";
import { standing } from "../engine/middle.js";
import { askLetters, canCarry, canPin, carry, chooseGround, entryOf, inHand, inkOn, lastingSheet, pinsOn, togglePin } from "../engine/ink.js";
import { button, draw, html, pin, unsaved } from "./dom.js";
import { planPicture, planPrints, roomCount } from "./plan.js";
import { where } from "./words.js";

// Rooms in ink, and which of them to begin with. Nothing until there is one.
// `change` takes a function from world to world, and gives the new one and
// whether it could be saved.
function inkPanel(content, world, change, { map = true } = {}) {
  if (!inkOn(content, world).length) return null;
  const box = html("div", { class: `pal-stays${map ? "" : " pal-stays--list"}` });
  const fill = (failed) => {
    const sheet = lastingSheet(content, world);
    const gift = (id) => { const g = content.gifts[id]; return g ? (g.coherence ? `◇${g.coherence} more at every start` : `${g.slips} more slip at every start`) : null; };
    box.replaceChildren(
      map ? html("div", { class: "pal-stays__plan" }, planPicture(content, { sheet, cut: [], ink: sheet.map((_, i) => i) }, "What stays in ink")) : "",
      html("div", { class: "pal-stays__pins" }, [
        html("p", { text: `Rooms in ink don't fade. Pin up to ${content.rules.pins === 2 ? "two" : content.rules.pins}, and they'll be standing when you next set out.` }),
        // One that is there at every start for good needs no pin.
        ...inkOn(content, world).filter((id) => canPin(content, id) && (world.pins.includes(id) || !world.solved.some((s) => content.stays[s.id]?.includes(id)))).map((id) => {
          const on = world.pins.includes(id);
          const entry = entryOf(content, id);
          return pin(on, {
            "data-pin": id, disabled: !on && pinsOn(content, world).length >= content.rules.pins,
            onclick: () => { const done = change((w) => togglePin(content, w, id)); world = done.world; fill(!done.saved); box.querySelector(`[data-pin="${id}"]`).focus({ preventScroll: true }); },
          }, [html("span", { text: `${content.plates[entry.plate].name}, ${where(stand(content, entry))}` }), html("small", { text: [on ? "pinned" : null, gift(id)].filter(Boolean).join(", ") })]);
        }),
        unsaved(failed),
      ]),
    );
  };
  fill(false);
  return box;
}

// One for each sheet of the ground, with its year where there are two.
function inkPanels(content, world, change, options) {
  const faces = facesOf(content);
  return faces.flatMap((face) => { const panel = inkPanel(face, world, change, options); return panel ? [faces.length > 1 ? html("h4", { class: "pal-stays__sheet", text: face.sheet }) : null, panel] : []; }).filter(Boolean);
}
// The sheet with no plates, which has nothing to pin.
const middlePanel = (middle, world) => { const sheet = standing(middle, world); return [html("h4", { class: "pal-stays__sheet", text: middle.sheet }), html("div", { class: "pal-stays" }, html("div", { class: "pal-stays__plan" }, planPicture(middle, { sheet, cut: [], ink: sheet.map((_, i) => i) }, `The sheet of ${middle.sheet}`)))]; };
// The content of a plan's newer sheet, if it has one.
const newerOf = (content, plan) => facesOf(groundNamed(content, plan.ground))[1] || null;

// Tools found, and which one to take. Nothing until there is one.
function toolPanel(content, world, change) {
  if (!world.tools.length) return null;
  const box = html("div", { class: "pal-stays pal-stays--list" });
  const fill = (failed) => box.replaceChildren(html("div", { class: "pal-stays__pins" }, [
    html("p", { text: canCarry(content, world) > 1 ? "Two tools go with you when you set out." : "One tool goes with you when you set out." }),
    ...world.tools.map(({ id }) => {
      const on = inHand(world).includes(id);
      const item = content.items[id];
      return pin(on, {
        "data-tool": id,
        onclick: () => { const done = change((w) => carry(content, w, id)); world = done.world; fill(!done.saved); box.querySelector(`[data-tool="${id}"]`).focus({ preventScroll: true }); },
      }, [html("span", { text: item.name[4].toUpperCase() + item.name.slice(5) }), html("small", { text: `${on ? "with you: " : ""}${item.about}` })]);
    }),
    unsaved(failed),
  ]));
  fill(false);
  return box;
}

// Letters for a player who is stuck, if they want them. `letter` is a document.
const letterText = (content, id) => `“We have heard nothing new from you, and there is no hurry. One of us has been through your papers and says that ‘${content.documents[id].title}’ is worth reading again. They won't say why. The Trustees”`;
function letterPanel(content, letter, onJournal) {
  if (letter.lines) return html("div", { class: "pal-letter" }, letter.lines.map((text) => html("p", { text })));
  return html("div", { class: "pal-letter" }, [html("p", { text: letterText(content, letter) }), button("Read it again", () => onJournal(`doc:${letter}`))]);
}
function lettersPanel(content, world, letter, change, onJournal) {
  const box = html("div", { class: "pal-stays pal-stays--list" });
  const fill = (failed) => box.replaceChildren(html("div", { class: "pal-stays__pins" }, [
    html("p", { text: "If three expeditions bring you nothing new, the Trustees can write and name a paper worth reading again." }),
    pin(Boolean(world.letters), { "data-letters": "", onclick: () => { const done = change((w) => askLetters(w, !w.letters)); world = done.world; fill(!done.saved); box.querySelector("[data-letters]").focus({ preventScroll: true }); } },
      [html("span", { text: "Let them write" }), html("small", { text: world.letters ? "yes" : "no" })]),
    unsaved(failed),
    letter && world.letters ? letterPanel(content, letter, onJournal) : null,
  ]));
  fill(false);
  return box;
}

// Which ground to set out on, once there is more than one.
function groundPanel(content, grounds, onWorld, again) {
  if (grounds.length < 2) return null;
  return html("div", { class: "pal-chips", role: "group", "aria-label": "Which ground" }, grounds.map((g) => button(g.name, () => { onWorld((w) => chooseGround(w, g)); again(g.id); }, { "data-ground": g.id, "aria-pressed": String(g === content) })));
}

// The front door, from the step.
const frontDoor = (open) => draw("svg", { class: "pal-door", viewBox: "0 0 60 72", role: "img", "aria-label": open ? "The front door, standing open" : "The front door, with a letter flap in it" }, [
  draw("path", { class: "pal-door__frame", d: "M8 68V4H52V68" }),
  ...(open ? [draw("path", { class: "pal-door__sky", d: "M12 8H48V46H12z" }), draw("path", { class: "pal-door__grass", d: "M12 46q18 -7 36 0V68H12z" }), draw("path", { class: "pal-door__leaf", d: "M12 8l11 6v58l-11 -4z" }), draw("path", { class: "pal-door__line", d: "M14.5 40l6 2.5v3l-6 -2.5z" })]
    : [draw("path", { class: "pal-door__leaf", d: "M12 8H48V68H12z" }), draw("path", { class: "pal-door__line", d: "M17 13h11v19h-11zM32 13h11v19h-11zM17 47h11v16h-11zM32 47h11v16h-11zM22 37h16v5h-16z" })]),
  draw("path", { class: "pal-door__line", d: "M2 68.5H58" }),
]);
// How it all ended: the last sheet that was signed, and the one signed on top of it.
function houseCard(house, { signed, solved, over }) {
  const picture = (plan, label, under = null) => planPicture(house, { ...plan, ink: plan.sheet.map((_, i) => i), over: under }, label, house);
  if (!over) return html("div", { class: "card pal-house" }, [
    html("h3", { class: "card__title", text: "The house" }),
    html("div", { class: "pal-stays__plan" }, picture(signed, "The house, as you signed it")),
    html("p", { class: "card__text", text: `Drawn and signed by you, on expedition ${signed.number}. All seven are in, and the front door is open.` }),
  ]);
  const open = solved.some((s) => s.id === "post");
  return html("div", { class: "card pal-house" }, [
    html("h3", { class: "card__title", text: "Both houses" }),
    // The first shows through, unless it's another that has been signed since.
    html("div", { class: "pal-prints" }, [["The second", over, signed.number < over.number ? signed : null], ["The first", signed]].map(([name, plan, under]) => html("figure", { class: "pal-print" }, [picture(plan, `${name} house, as you signed it`, under), html("figcaption", { text: name })]))),
    html("div", { class: "pal-house__door" }, [frontDoor(open), html("p", { class: "card__text", text: open ? "All eight are in. The front door is standing open, and there's grass as far as you can see." : `Both drawn and signed by you, on expeditions ${signed.number} and ${over.number}, one on top of the other. All eight are in, and the front door is on the latch.` })]),
  ]);
}

// The way into Bare Ground, with what still stands there.
function bareCard({ bare, field, record, says, open, run, onOpen, onChoose }) {
  const { content, b, name, down, weather, own } = field;
  const { lifted, best = null, cards = {} } = record;
  const left = Object.values(cards).filter((c) => c.done).length;
  const all = Object.keys(cards).length;
  const begun = lifted.length || best !== null || left || record.won;
  const rooms = b.names.length - lifted.length;
  return html("div", { class: "card pal-bare" }, [
    html("h3", { class: "card__title", text: bare.name }),
    open.length > 1 ? html("div", { class: "pal-chips", role: "group", "aria-label": "Which building" }, open.map((h) => button(h.short, () => onChoose(h.id), { "data-house": h.id, "aria-pressed": String(h.id === field.id) }))) : null,
    html("div", { class: "pal-stays" }, [
      html("div", { class: "pal-stays__plan" }, planPicture(content, { sheet: run.sheets[content.sheet], cut: field.cut || [], ink: run.sheets[content.sheet].map((_, i) => i) }, `${name}, as it stands`)),
      html("div", { class: "pal-stays__pins" }, [
        ...(own ? [html("p", { text: field.about }), says ? html("p", { text: says }) : null] : [html("p", { text: begun || open.length > 1 ? `${name}: ${rooms ? `${rooms} ${rooms === 1 ? "room" : "rooms"} still standing` : "it's down"}. Cards written: ${left} of ${all}.` : bare.about }),
        best === null ? null : html("p", { text: `${rooms ? "" : `${down} `}The least weather let in: ${best} ${best === 1 ? "doorway" : "doorways"}${best > weather ? "" : ", a tidy job"}.` })]),
      ]),
    ]),
    html("div", { class: "button-row" }, html("button", { type: "button", class: "button", text: begun ? "Go on" : "Begin", "aria-label": `${begun ? "Go on with" : "Begin"} ${bare.name}`, onclick: onOpen })),
  ]);
}

// `content` is the ground chosen, and `grounds` those that have been found.
// `again(id)` shows the page for another of them.
export function renderHub(content, view, { grounds, again, run, notes, world, notice, letter, middle, bare, closed, onSetOut, onResume, onJournal, onWorld }) {
  const plans = [...notes.plans].reverse();
  const ink = [...inkPanels(content, world, onWorld), ...(middle ? middlePanel(middle, world) : [])];
  const tools = toolPanel(content, world, onWorld);
  const house = world.signed && groundsOf(content).find((g) => g.blank);
  view.replaceChildren(
    html("p", { class: "view__back" }, html("a", { href: "#/games", text: "‹ All games" })),
    html("h2", { class: "view__title", id: "palimpsest-title", text: "The Palimpsest" }),
    html("p", { class: "view__lead", text: "A building is gone. Its plans aren't. Lay them on the empty ground and the rooms stand again, for a while." }),
    html("div", { class: "card" }, [
      html("h3", { class: "card__title", text: run ? `Expedition ${run.number} is under way` : "Ready when you are" }),
      closed ? html("p", { class: "card__text", text: `Expedition ${closed} couldn't continue in this version. Its plan is kept below.` }) : null,
      html("p", { class: "card__text", text: run ? `${grounds.length > 1 ? `${content.name}: ` : ""}◇ ${run.coherence} coherence, ${run.log.length ? "just as you left it" : "not begun"}.` : notes.expeditions ? `The ground is bare${plans.some((p) => groundNamed(content, p.ground).id === content.id) ? " again" : ""}, but for ${content.stands}.` : "The Trustees have sent you a letter, a cabinet of plans, and the way to an empty field." }),
      notice ? html("p", { class: "card__text", text: notice }) : null,
      run ? null : groundPanel(content, grounds, onWorld, again),
      html("div", { class: "button-row" }, [
        html("button", { type: "button", class: "button", text: run ? "Resume" : "Set out", onclick: run ? onResume : onSetOut }),
        html("button", { type: "button", class: "button button--ghost", text: "Journal", onclick: () => onJournal() }),
      ]),
    ]),
    ...(house ? [houseCard(house, world)] : []),
    ...(bare ? [bareCard(bare)] : []),
    ...(ink.length ? [html("div", { class: "card" }, [html("h3", { class: "card__title", text: "In ink" }), ...ink])] : []),
    ...(tools ? [html("div", { class: "card" }, [html("h3", { class: "card__title", text: "Tools" }), tools])] : []),
    ...(notes.expeditions && !world.over ? [html("div", { class: "card" }, [html("h3", { class: "card__title", text: "Letters" }), lettersPanel(content, world, letter, onWorld, onJournal)])] : []),
    html("div", { class: "card" }, [
      html("h3", { class: "card__title", text: "Past plans" }),
      plans.length ? html("div", { class: "pal-archive" }, plans.map((plan) => html("button", {
        type: "button", class: "pal-archive__item", "aria-label": `Expedition ${plan.number}, ${roomCount(plan)}.`, onclick: () => onJournal(`plan:${plan.number}`),
      }, [planPicture(groundNamed(content, plan.ground), plan, null, newerOf(content, plan)), html("span", { text: `No. ${plan.number}` })])))
        : html("p", { class: "card__text card__text--small", text: "Every plan you make is kept here after you leave." }),
    ]),
  );
}

// After leaving: the finished plan, and straight on to the next.
export function renderSummary(content, root, plan, { laid, world, letter, onAgain, onDone, onJournal, onWorld, kept }) {
  const title = html("h2", { class: "pal-top__title", tabindex: "-1", text: `Expedition ${plan.number} is over` });
  root.replaceChildren(html("div", { class: "pal-summary" }, [
    title,
    ...planPrints(content, plan, newerOf(content, plan)),
    html("p", { text: `${laid} ${laid === 1 ? "room" : "rooms"} laid, ◇ ${plan.coherence} left.` }),
    letter ? letterPanel(content, letter, onJournal) : null,
    ...inkPanels(content, world, onWorld, { map: false }),
    toolPanel(content, world, onWorld),
    kept ? null : html("p", { class: "pal-say__wrong", text: "This plan couldn't be saved. Storage may be full or blocked." }),
    html("div", { class: "pal-row" }, [button("Done", onDone), button("Journal", () => onJournal()), button("Set out again", onAgain, { cls: "pal-button--go" })]),
  ]));
  title.focus({ preventScroll: true });
}
