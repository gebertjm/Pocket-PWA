// The game's page under the Play tab: set out or resume, and past plans.
import { layout } from "../engine/grid.js";
import { button, html, openDialog } from "./dom.js";
import { drawPlan } from "./plan.js";

export const planPicture = (content, plan) => drawPlan(content, { ...layout(content, plan.sheet, plan.cut), now: { lit: new Map(), warm: new Map(), powered: new Map(), dark: new Map() } }, { live: false });

const rooms = (plan) => `${plan.sheet.length - 1} ${plan.sheet.length === 2 ? "room" : "rooms"}`;
const met = (content, plan) => content.goals.filter((g) => plan.met.includes(g.id)).map((g) => `✓ ${g.text}`);

export function renderHub(content, view, { run, notes, closed, onSetOut, onResume }) {
  const plans = [...notes.plans].reverse();
  view.replaceChildren(
    html("p", { class: "pal-hub__back" }, html("a", { href: "#/play", text: "‹ Other games" })),
    html("h2", { class: "view__title", id: "palimpsest-title" }, [html("span", { text: "The Palimpsest " }), html("span", { class: "tag", text: "Preview" })]),
    html("p", { class: "view__lead", text: "A building is gone. Its plans aren't. Lay them on the empty ground and the rooms stand again, for a while." }),
    html("div", { class: "card" }, [
      html("h3", { class: "card__title", text: run ? `Expedition ${run.number} is under way` : "Ready when you are" }),
      closed ? html("p", { class: "card__text", text: `Expedition ${closed} couldn't continue in this version. Its plan is kept below.` }) : null,
      html("p", { class: "card__text", text: run ? `◇ ${run.coherence} coherence, ${run.log.length ? "just as you left it" : "not begun"}.` : "An early test. Tap the Vestibule on the plan to go in and look around." }),
      html("div", { class: "button-row" }, html("button", { type: "button", class: "button", text: run ? "Resume" : "Set out", onclick: run ? onResume : onSetOut })),
    ]),
    html("div", { class: "card" }, [
      html("h3", { class: "card__title", text: "Past plans" }),
      plans.length ? html("div", { class: "pal-archive" }, plans.map((plan) => html("button", {
        type: "button", class: "pal-archive__item", "aria-label": `Expedition ${plan.number}, ${rooms(plan)}. ${met(content, plan).join(" ")}`, onclick: () => showPlan(content, view, plan),
      }, [planPicture(content, plan), html("span", { text: `No. ${plan.number}${plan.met.length ? ` ${"✓".repeat(plan.met.length)}` : ""}` })])))
        : html("p", { class: "card__text card__text--small", text: "Every plan you make is kept here after you leave." }),
    ]),
  );
}

function showPlan(content, view, plan) {
  openDialog(view, `Expedition ${plan.number}`, () => [
    html("div", { class: "pal-print" }, planPicture(content, plan)),
    html("p", { text: [`${rooms(plan)}, ◇ ${plan.coherence} left.`, ...met(content, plan)].join("  ") }),
    html("p", { class: "pal-note", text: `Seed ${plan.seed}` }),
  ]);
}

// After leaving: the finished plan, and straight on to the next.
export function renderSummary(content, root, plan, { onAgain, onDone, kept }) {
  const title = html("h2", { class: "pal-top__title", tabindex: "-1", text: `Expedition ${plan.number} is over` });
  root.replaceChildren(html("div", { class: "pal-summary" }, [
    title,
    html("div", { class: "pal-print" }, planPicture(content, plan)),
    html("p", { text: `${rooms(plan)} laid, ◇ ${plan.coherence} left.` }),
    ...met(content, plan).map((text) => html("p", { text })),
    kept ? null : html("p", { class: "pal-say__wrong", text: "This plan couldn't be saved. Storage may be full or blocked." }),
    html("div", { class: "pal-row" }, [button("Done", onDone), button("Set out again", onAgain, { cls: "pal-button--go" })]),
  ]));
  title.focus({ preventScroll: true });
}
