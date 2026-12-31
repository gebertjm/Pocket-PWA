// The notebook: every symbol heard so far with the player's own guess, and a page for
// each with everywhere it has come up. It never says whether a guess is right.
import { el } from "../quiet/dom.js";
import { BIG, SMALL } from "./tongue.js";
import { NOTES_MAX, OWN_MAX } from "./save.js";
import { aloud, glyph, good, guessOf, guessText, roomIn, soundOf, symbolParts, written } from "./pieces.js";
import { NUMBERS, RULE_NAMES, brought, cap, inShort, ruleText, speaker, wordsBy } from "./words.js";
import { choicesFor, line, rulesOf } from "./rules.js";
import { cameOf, heardSoFar, nameOf, nearly, symbolsHeard, whereIs } from "./week.js";

// `say(symbols)` lets them be heard. `ways` are the ways of speaking met before this flock.
export function makeBook({ flock, get, set, say, ways }) {
  const node = el("dialog", { class: "so-book", "aria-label": "Notebook" });
  let page = null; // a symbol, "rules", or null for all of them
  let trying = [0, 0, 0]; // what the rules are tried out on
  let pair = []; // a symbol and the mark on it, when it was opened from the two together

  const guessed = (s, change) => {
    const week = get();
    const guess = { ...week.guess, [s]: { words: [], own: "", ...week.guess[s], ...change } };
    if (!guess[s].words.length && !guess[s].own) delete guess[s];
    set({ ...week, guess });
  };
  const phrase = (symbols) => el("div", { class: "so-phrase so-phrase--mini", role: "group", "aria-label": aloud(flock, symbols) }, written(flock, symbols).map((u) => el("button", {
    type: "button", class: `so-sym${page !== null && (u.s === page || u.mark === page) ? " is-page" : ""}`, onclick: () => turn(u.s, u.mark),
  }, symbolParts(flock, u, roomIn(flock, symbols), guessOf(get(), u)))));
  const { on = [] } = flock.habits;
  const by = (e) => { const who = e.m || e.from ? speaker(flock, e.m ?? e.from) : ""; return who ? `. ${who}` : ""; };
  const when = (e) => (e.line !== undefined ? `The letter, line ${e.line + 1}${by(e)}` : `Day ${e.day + 1}${e.asked ? ", you pointed" : e.order ? ", your order" : `${e.here ? ", now" : ""}${by(e)}`}`);
  const entry = (e) => el("li", {}, [
    el("p", { class: "so-when", text: when(e) }),
    phrase(e.phrase),
    ...(e.order ? (whereIs(get()).phase !== "evening" || e.day < whereIs(get()).day ? [el("p", { text: brought(cameOf(flock, e.phrase), e.asked) })] : []) : (e.tries ?? []).map((o) => el("p", { class: "so-offer" }, [good(o[0]), el("span", { text: inShort(e.m, o) })]))),
  ]);
  const log = (entries) => el("ul", { class: "so-log" }, [...entries].reverse().map(entry));
  const top = (inside) => el("div", { class: "so-book__top" }, [...inside, el("button", { type: "button", class: "so-small", "data-key": "done", text: "Done", onclick: () => node.close() })]);

  const choices = (label, key, all, on, act, text) => el("div", { class: "so-means", role: "group", "aria-label": label }, all.map((v) => el("button", {
    type: "button", class: "so-choice", "data-key": `${key}-${v}`, "aria-pressed": String(v === on), onclick: () => { act(v); draw(); },
  }, el("span", { text: text(v) }))));

  // How they put words together, as the player has it, and what that would make of a line.
  function rulesPage(week, day) {
    const marked = symbolsHeard(flock, week).some(flock.joins);
    const rule = (key, v) => { const { [key]: was, ...rest } = get().rules; set({ ...get(), rules: was === v ? rest : { ...rest, [key]: v } }); };
    const [g, n, z] = trying;
    const put = (i) => (v) => { trying = trying.map((x, j) => (j === i ? v : x)); };
    const made = line(week.rules, week.guess, { g, n, z, not: false });
    return [
      el("p", { text: "Write down how you think they put words together. Nobody will say if you’re right until the crate has gone." }),
      ...rulesOf(flock).filter(([, from]) => from <= day).flatMap(([key]) => [
        el("h3", { text: RULE_NAMES[key] }),
        choices(RULE_NAMES[key], key, choicesFor(key, { ways, marked }), week.rules[key], (v) => rule(key, v), (v) => ruleText(key, v, flock)),
      ]),
      el("h3", { text: "Try your rules out" }),
      el("p", { class: "so-hint", text: "Pick something, and see how you’d say it. Then listen for a bird that does." }),
      on.some((t) => t !== "liar" && t !== "manners") ? el("p", { class: "so-hint", text: "This keeps to the plainest way. Endings, joined words, “my”, “your” and the shore are left for you." }) : null,
      choices("What", "try-g", wordsBy(day).filter((w) => w < 8), g, put(0), (v) => cap(nameOf(v))),
      day > 0 ? choices("How many", "try-n", [0, 1, 2, 3, 4], n, put(1), (v) => (v ? cap(NUMBERS[v]) : "Any number")) : null,
      day > 2 ? choices("Which size", "try-z", [0, BIG, SMALL], z, put(2), (v) => (v ? cap(nameOf(v)) : "Either size")) : null,
      made ? el("div", { class: "so-phrase so-phrase--mini so-made", role: "group", "aria-label": "How you’d say it" }, made.map(({ w, s }) => el("span", { class: "so-sym" }, s === null
        ? [el("span", { class: "so-made__gap", "aria-hidden": "true", text: "?" }), el("b", { text: "none yet" }), el("span", { class: "so-sym__guess", text: nameOf(w) })]
        : symbolParts(flock, { s }, null, nameOf(w)))))
        : el("p", { text: "Fill in the rules it needs first." }),
      el("button", { type: "button", class: "so-small", "data-key": "whole", text: "The whole notebook", onclick: () => turn(null) }),
    ];
  }
  // Phrases that differ from each other by this symbol alone.
  function pairs(entries, s) {
    const found = nearly(entries, s);
    if (!found.length) return [];
    return [
      el("h3", { text: "Nearly the same" }),
      el("p", { class: "so-hint", text: "Only one symbol differs in each of these pairs. What else does?" }),
      el("ul", { class: "so-log" }, found.map((two) => el("li", {}, two.flatMap((e) => [phrase(e.phrase), el("p", { class: "so-offer" }, [good(e.tries.at(-1)[0]), el("span", { text: inShort(e.m, e.tries.at(-1)) })])])))),
    ];
  }

  function draw() {
    const week = get();
    const key = node.contains(document.activeElement) ? document.activeElement.dataset.key : null;
    const all = heardSoFar(flock, week);
    if (page === null) {
      const notes = el("textarea", { class: "so-input", id: "so-notes", maxlength: String(NOTES_MAX), rows: "3", placeholder: "Word order, hunches, anything" });
      notes.value = week.notes;
      notes.addEventListener("input", () => set({ ...get(), notes: notes.value }));
      const heard = symbolsHeard(flock, week);
      node.replaceChildren(top([el("h2", { text: "Notebook" })]), el("div", { class: "so-book__in" }, [
        el("p", { text: heard.length ? "Tap a symbol to write down what you think it means." : "Nothing in it yet. Symbols appear here as you hear them." }),
        heard.length ? el("div", { class: "so-keys" }, heard.map((s) => el("button", { type: "button", class: "so-sym", "data-key": `page-${s}`, onclick: () => turn(s) }, symbolParts(flock, { s }, null, guessText(week, s))))) : null,
        heard.length ? el("button", { type: "button", class: "so-small", "data-key": "rules", text: "How they put words together", onclick: () => turn("rules") }) : null,
        el("label", { class: "so-field", for: "so-notes" }, [el("span", { text: "Your own notes" }), notes]),
        ...(all.length ? [el("h3", { text: "Everything so far" }), log(all)] : []),
      ]));
    } else if (page === "rules") {
      node.replaceChildren(top([el("h2", { text: "Their rules" })]), el("div", { class: "so-book__in" }, rulesPage(week, whereIs(week).day)));
    } else {
      const s = page;
      const { words = [], own = "" } = week.guess[s] ?? {};
      const input = el("input", { class: "so-input", id: "so-own", maxlength: String(OWN_MAX), autocomplete: "off", enterkeyhint: "done", "data-key": "own" });
      input.value = own;
      input.addEventListener("input", () => guessed(s, { own: input.value }));
      input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); input.blur(); } });
      node.replaceChildren(top([glyph(flock.glyphs[s]), el("h2", { text: soundOf(flock, { s }) })]), el("div", { class: "so-book__in" }, [
        // A symbol with a mark on it has a page for each.
        pair.length ? el("div", { class: "so-pair", role: "group", "aria-label": "The symbol and its mark" }, pair.map((x, i) => el("button", {
          type: "button", class: "so-choice", "data-key": `pair-${i}`, "aria-pressed": String(x === s), onclick: () => { page = x; say([x]); draw(); },
        }, [el("span", { text: `${i ? "The mark, " : "The symbol, "}${soundOf(flock, { s: x })}` })]))) : null,
        el("h3", { text: "What do you think it means?" }),
        el("div", { class: "so-means", role: "group", "aria-label": "What do you think it means?" }, wordsBy(whereIs(week).day, on).map((w) => el("button", {
          type: "button", class: "so-choice", "data-key": `mean-${w}`, "aria-pressed": String(words.includes(w)),
          onclick: () => { guessed(s, { words: words.includes(w) ? words.filter((x) => x !== w) : [...words, w] }); draw(); },
        }, [w < 8 ? good(w) : null, el("span", { text: cap(nameOf(w)) })]))),
        el("p", { class: "so-hint", text: "Pick more than one if you’re not sure." }),
        el("label", { class: "so-field", for: "so-own" }, [el("span", { text: "Or in your own words" }), input]),
        ...pairs(all, s),
        el("h3", { text: "Where you’ve heard it" }),
        log(all.filter((e) => e.phrase.includes(s))),
        el("button", { type: "button", class: "so-small", "data-key": "whole", text: "The whole notebook", onclick: () => turn(null) }),
      ]));
    }
    if (key) node.querySelector(`[data-key="${key}"]`)?.focus({ preventScroll: true });
  }
  function turn(s, mark = null) {
    page = s;
    if (typeof s === "number") say(mark === null ? [s] : [s, mark]);
    pair = mark === null ? [] : [s, mark];
    draw();
    node.scrollTop = 0;
    node.querySelector('[data-key="done"]').focus({ preventScroll: true });
  }
  // A tap beside it closes it.
  node.addEventListener("click", (e) => { if (e.target === node) node.close(); });

  return {
    node,
    isOpen: () => node.open,
    open(s = null, mark = null) { if (!node.open) node.showModal(); turn(s, mark); },
    close() { if (node.open) node.close(); },
  };
}
