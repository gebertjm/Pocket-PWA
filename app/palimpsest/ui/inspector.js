// Developer tools at #/palimpsest/inspect. Never linked from the game, and
// loaded only there. Start from a seed, replay a log, set what you have, and
// see why each room is as it is.
import { newExpedition, look, options, replay } from "../engine/expedition.js";
import { cleanSeed } from "../engine/rng.js";
import { facing, groundOfRun, groundsOf } from "../engine/grounds.js";
import { html } from "./dom.js";
import { roomWords, where } from "./words.js";

export function renderInspector(all, view, { run, number, onUse }) {
  const under = groundOfRun(all, run); // of the expedition under way
  const content = run ? facing(under, run) : under;
  const ground = html("select", { class: "input", "aria-label": "Ground" }, groundsOf(all).map((g) => html("option", { value: g.id, text: g.name })));
  ground.value = under.id;
  const chosen = () => groundsOf(all).find((g) => g.id === ground.value);
  const seed = html("input", { class: "input", id: "pal-i-seed", "aria-label": "Seed", value: run?.seed || "" });
  const log = html("textarea", { class: "input pal-inspect__log", rows: "8", "aria-label": "Log" });
  log.value = run ? run.log.join("\n") : "";
  const upTo = html("input", { class: "input", type: "number", min: "0", "aria-label": "Steps to replay", placeholder: "all steps" });
  const coherence = html("input", { class: "input", type: "number", min: "0", max: "999", "aria-label": "Coherence", value: run?.coherence ?? "" });
  const slips = html("input", { class: "input", type: "number", min: "0", max: "99", "aria-label": "Slips", value: run?.slips ?? "" });
  const out = html("p", { role: "status", class: "card__text" });
  const go = (text, fn) => html("button", { type: "button", class: "button button--ghost", text, onclick: () => { try { fn(); } catch (error) { out.textContent = error.message; } } });
  const given = () => { const s = cleanSeed(seed.value); if (!s) throw new Error("A seed is six letters and digits."); return { seed: s, number: run?.number || number, from: run?.from }; };
  view.replaceChildren(
    html("p", { class: "view__back" }, html("a", { href: "#/palimpsest", text: "‹ The Palimpsest" })),
    html("h2", { class: "view__title", id: "palimpsest-title", text: "Inspector" }),
    html("div", { class: "card pal-inspect" }, [
      html("h3", { class: "card__title", text: "Seed and log" }), ground, seed, log, upTo,
      html("div", { class: "button-row" }, [
        go("Start from seed", () => onUse(newExpedition(chosen(), given()))),
        go("Replay log", () => { const lines = log.value.split("\n").map((l) => l.trim()).filter(Boolean); onUse(replay(chosen(), given(), upTo.value === "" ? lines : lines.slice(0, Number(upTo.value)))); }),
        go("Copy", () => navigator.clipboard.writeText(`${seed.value}\n${log.value}`).then(() => { out.textContent = "Copied."; }, () => { out.textContent = "Couldn't copy."; })),
      ]),
      out,
    ]),
    run ? html("div", { class: "card pal-inspect" }, [
      html("h3", { class: "card__title", text: "What you have" }), coherence, slips,
      html("div", { class: "button-row" }, go("Set", () => onUse({ ...run, coherence: Math.max(0, Math.min(999, Math.floor(Number(coherence.value) || 0))), slips: Math.max(0, Math.min(99, Math.floor(Number(slips.value) || 0))) }))),
      html("p", { class: "card__text card__text--small", text: "Changing these breaks the replay." }),
      html("h3", { class: "card__title", text: "Rooms" }),
      html("ul", { class: "pal-words" }, look(content, run).rooms.map((r) => html("li", { text: `${content.plates[r.plate].name}, ${where(r)}: ${roomWords(content, run, r)}` }))),
      html("p", { class: "card__text", text: `${options(content, run).length} legal lays. Next from the cabinet: ${run.cabinet.slice(0, 5).join(", ")}.` }),
    ]) : "",
  );
}
