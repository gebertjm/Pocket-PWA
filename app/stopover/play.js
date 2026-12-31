// The stall: one screen for the whole of a flock's stay. It keeps five parts on the
// page (the top, the roof, what just happened, the choices, the button) and redraws
// what's in them after everything the player does.
import { el, icon } from "../quiet/dom.js";
import { BIG, GOODS, SMALL, WORDS } from "./tongue.js";
import { BIRDS, DAYS, LINES, makeFlock } from "./flock.js";
import { look } from "./looks.js";
import { LOW_SCENE, SCENE, dressed } from "./shapes.js";
import { MINE, YOURS } from "./deep.js";
import { wake } from "../quiet/ring.js";
import { THUD, chorus, hush, reply, sing, song } from "./song.js";
import { aloud, dictionary, good, goodDefs, guessOf, guessText, ownNames, roomIn, symbolParts, written } from "./pieces.js";
import { toCode } from "./code.js";
import { HOW, NEWS, NUMBERS, RULE_NAMES, VERDICTS, brought, cap, deepHabits, deepNews, doing, habitsOf, inShort, ruleText, speaker, thing, wholeThing } from "./words.js";
import { RULES, isRule, rulesOf } from "./rules.js";
import { deepKin, kinOf } from "./kin.js";
import { POINTS, addWord, answerTo, asOffer, birdNow, cameOf, canAdd, dropWord, isRight, meantBy, nextBird, offer, openStall, pack, point, saidFor, sameOffer, scoreOf, seal, sendOrder, symbolsHeard, whereIs } from "./week.js";
import { makeBook } from "./book.js";

const BACK = '<path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>';
const BOOK = '<path d="M6 4h11a1 1 0 0 1 1 1v15H7a2 2 0 0 1-2-2V5a1 1 0 0 1 1-1zm-1 14a2 2 0 0 1 2-2h11M9 8h6M9 11h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>';
// Milliseconds before the buttons at the bottom work again. They change under the player's thumb,
// so a double tap would otherwise skip an answer, waste a try or lose the results.
const SETTLE = 300;

const poseOf = (a) => (a.ok ? "ok" : a.back ? "back" : a.thing ? "thing" : [a.few && "few", a.many && "many", a.size && "size", a.curt && "curt", a.grand && "grand", a.whose && "whose"].filter(Boolean).join(" "));

// `week` as saved; `keep(week)` saves it and says whether that worked; `finish(score)`
// is told once, when the crate has gone; `next()` is what comes after, and `after` what its
// button says. `again` is whether this flock was in the atlas already, and `ways` the ways
// of speaking met before it.
export function stall(root, { week: start, isFirst, keep, finish, next, after, again, ways }) {
  let week = start;
  const flock = makeFlock(week.seed);
  const { backdrop, birdMark, counter, crate, lantern, payment, rowOf, standing, tray } = look.art;
  let line = Math.max(0, week.pack.findIndex((p) => !p));
  const { on = [] } = flock.habits;
  // What's chosen to begin with. An advanced flock's offers say how, and where from.
  const afresh = (g) => (flock.habits.on ? [g, 1, BIG, 0, YOURS] : [g, 1, BIG]);
  let pick = week.pack[line] ?? afresh(0);
  let pointing = false; // in the evening, instead of writing
  let mute = ""; // what they had no words for
  let scene = "";
  let place = "";
  let kept = true;
  let timer = 0;
  let settling = false;

  root.dataset.paint = flock.paint;
  root.dataset.look = look.id;
  root.toggleAttribute("data-advanced", Boolean(flock.habits.on));
  const title = el("h2", { class: "so-top__title", tabindex: "-1" });
  const sub = el("p", { class: "so-top__sub" });
  const picture = icon(SCENE, "", "so-scene");
  picture.setAttribute("preserveAspectRatio", "xMidYMax meet");
  const label = el("div", { class: "so-label" });
  const stage = el("div", { class: "so-stage" }, [label, picture]);
  const says = el("p", { class: "so-says", role: "status" });
  const panel = el("div", { class: "so-panel" });
  const foot = el("div", { class: "so-foot" });
  const book = makeBook({ flock, get: () => week, set: (w) => { week = w; kept = keep(week); draw(); }, say: (symbols) => sing(song(flock, symbols)), ways });
  root.onclick = wake; // a phone only starts its sound from a tap
  root.replaceChildren(
    goodDefs(),
    el("header", { class: "so-top" }, [
      el("a", { class: "so-plain", href: "#/stopover", "aria-label": "Leave the stall" }, icon("0 0 24 24", BACK)),
      el("div", { class: "so-top__name" }, [title, sub]),
      el("button", { type: "button", class: "so-plain", "data-key": "book", onclick: () => book.open() }, [icon("0 0 24 24", BOOK), el("span", { text: "Notebook" })]),
    ]),
    stage, says, panel, foot, book.node,
  );

  const change = (next) => { week = next; kept = keep(week); draw(); };

  // ---------- Pieces ----------
  // A symbol, with the mark on it if it has one: what it looks like, what it sounds like,
  // and the player's guess.
  function symbol(unit, { act = () => book.open(unit.s, unit.mark), key, hint = "", room = null }) {
    const guess = guessOf(week, unit);
    return el("button", { type: "button", class: "so-sym", "data-key": key, onclick: act }, [
      ...symbolParts(flock, unit, room, guess),
      el("span", { class: "visually-hidden", text: hint || (guess ? "is your guess" : "no guess yet") }),
    ]);
  }
  // A small phone has room for five in a row. Advanced flocks may say more.
  const long = (symbols) => (written(flock, symbols).length > 5 ? " so-phrase--long" : "");
  const phrase = (symbols, cls = `so-phrase${long(symbols)}`) => el("div", { class: cls, role: "group", "aria-label": aloud(flock, symbols) }, written(flock, symbols).map((u) => symbol(u, { key: `sym-${u.i}-${u.s}`, room: roomIn(flock, symbols) })));
  const go = (text, onclick, props = {}) => el("button", { type: "button", class: "so-go", "data-key": "go", onclick: () => { settle(); onclick(); }, text, ...props });
  const choice = (key, on, onclick, children, props = {}) => el("button", { type: "button", class: "so-choice", "data-key": key, "aria-pressed": String(on), onclick, ...props }, children);

  // What to put on the tray. Numbers and sizes come with the days that bring them. `any`
  // lets both be left out.
  function pickers(day, any = false) {
    const [g, n, z] = pick;
    const set = (i, v) => () => { pick = pick.map((x, j) => (j === i ? v : x)); draw(); };
    const goods = Array.from({ length: day > 1 ? GOODS : 4 }, (_, i) => choice(`g-${i}`, i === g, set(0, i), [good(i), el("span", { text: cap(WORDS[i]) })]));
    return [
      el("div", { class: "so-goodies", role: "group", "aria-label": "What" }, goods),
      day > 0 ? el("div", { class: `so-amounts${any ? " so-amounts--any" : ""}` }, [
        el("div", { class: "so-numbers", role: "group", "aria-label": "How many" }, [...(any ? [0] : []), 1, 2, 3, 4].map((i) => choice(`n-${i}`, i === n, set(1, i), el("span", { text: i ? String(i) : "Any" }), { "aria-label": i ? cap(NUMBERS[i]) : "Any number" }))),
        day > 2 ? el("div", { class: "so-sizes", role: "group", "aria-label": "Which size" }, [...(any ? [0] : []), BIG, SMALL].map((i) => choice(`z-${i}`, i === z, set(2, i), el("span", { text: i ? cap(WORDS[i]) : "Any" }), i ? {} : { "aria-label": "Either size" }))) : null,
      ]) : null,
      day > 1 && (on.includes("mine") || (on.includes("manners") && !any)) ? el("div", { class: "so-manner" }, [
        on.includes("manners") && !any ? el("div", { class: "so-sizes", role: "group", "aria-label": "How to offer it" }, ["Plainly", "Politely"].map((text, i) => choice(`p-${i}`, i === pick[3], set(3, i), el("span", { text })))) : null,
        on.includes("mine") ? el("div", { class: "so-sizes", role: "group", "aria-label": "Where from" }, [...(any ? [[0, "Any"]] : []), [YOURS, "Your shelf"], [MINE, "Their box"]].map(([v, text]) => choice(`o-${v}`, v === pick[4], set(4, v), el("span", { text }), v ? {} : { "aria-label": "Anywhere" }))) : null,
      ]) : null,
    ];
  }
  const manner = (day) => (flock.habits.on ? [on.includes("manners") && day > 1 ? pick[3] : 0, on.includes("mine") && day > 1 ? pick[4] : 0] : []);
  const picked = (day) => [day < 2 && pick[0] > 3 ? 0 : pick[0], day > 0 ? pick[1] : 1, day > 2 ? pick[2] : 0, ...manner(day)];

  // The picture is only redrawn when it would be another one, so a bird that has
  // already answered doesn't do it again.
  function paint(key, { inside, goods = null, pose = "", night = false, low = false, heard = null }) {
    if (scene !== key) {
      scene = key;
      if (heard) sing(heard, 380); else hush();
      picture.setAttribute("viewBox", low ? LOW_SCENE : SCENE);
      picture.innerHTML = ownNames(inside);
    }
    if (goods !== null) {
      const box = picture.querySelector(".so-tray .so-goods");
      if (box.dataset.goods !== goods) { box.innerHTML = goods; box.dataset.goods = goods; }
    }
    picture.setAttribute("data-pose", pose);
    stage.classList.toggle("is-night", night);
  }

  const news = (day) => [NEWS[day], ...deepNews(flock, day)].map((text) => el("p", { class: "so-news", text }));

  // ---------- Each part of the day ----------
  const SCREENS = {
    morning({ day }) {
      if (!day) {
        const three = [0, 1, 2].map((n) => standing(birdMark(flock.shape, dressed(flock, n)), 62 + n * 112)).join("");
        paint("landed", { inside: backdrop() + three + counter, heard: chorus(flock) });
        label.replaceChildren(el("p", { class: "so-label__big", text: `The ${flock.name} have landed` }));
        says.textContent = isFirst ? "They’ll stay five days, and you don’t share a word. Work out their language by selling them things." : "Another flock, another language. No word means what it did before, and they may put words together another way.";
        panel.replaceChildren(...news(0), ...(isFirst ? [el("ul", { class: "so-how" }, HOW.map((text) => el("li", { text })))] : []));
      } else {
        const order = week.orders[day - 1];
        const came = cameOf(flock, order);
        const m = came?.m;
        const items = !m ? [] : m.not ? Array.from({ length: GOODS }, (_, g) => ({ g, z: 0 })).filter(({ g }) => g !== m.g) : Array.from({ length: m.n || 1 }, () => ({ g: m.g, z: m.z }));
        paint(`crate-${day}`, { inside: backdrop() + (came ? crate(items) : "") + counter, heard: came && THUD });
        label.replaceChildren(...(order.length ? [el("p", { class: "so-label__small", text: week.asked.includes(day - 1) ? "You pointed, and they said" : "You ordered" }), phrase(order)] : [el("p", { class: "so-label__big", text: "Good morning" })]));
        says.textContent = brought(came, week.asked.includes(day - 1));
        panel.replaceChildren(...news(day));
      }
      foot.replaceChildren(go("Open the stall", () => { pick = afresh(pick[0]); change(openStall(week)); }));
    },

    bird({ day, bird }) {
      const n = week.birds.length;
      const { m, phrase: said, answers, pleased, over } = birdNow(flock, week);
      const now = picked(day);
      const last = answers.at(-1);
      const shown = over ? week.tries.at(-1) : now;
      // It holds its answer until something else goes on the tray.
      const settled = last && sameOffer(week.tries.at(-1), shown);
      const pose = settled ? poseOf(last) : "";
      paint(`bird-${n}`, {
        inside: backdrop(false, bird) + standing(birdMark(flock.shape, dressed(flock, n))) + counter + tray + payment,
        goods: rowOf(asOffer(shown)), pose, heard: answers.length ? null : song(flock, said),
      });
      const who = speaker(flock, m);
      label.replaceChildren(...(who ? [el("p", { class: "so-label__small", text: who })] : []), phrase(said));
      says.textContent = !answers.length ? "What do you offer?" : `${doing(last)}${over && !pleased ? " It flies on, and you lose the sale." : over ? "" : " One more try."}`;
      if (over) {
        const text = bird + 1 < BIRDS ? "Next bird" : day + 1 < DAYS ? "Close the stall" : "Close the stall for the last time";
        panel.replaceChildren(el("ul", { class: "so-tries" }, week.tries.map((o) => el("li", {}, [good(o[0]), el("span", { text: inShort(m, o) })]))),
          ...(n < 2 && isFirst ? [el("p", { class: "so-hint", text: "Tap a symbol above to write down what you think it means." })] : []));
        foot.replaceChildren(go(text, () => { pick = [pick[0], 1, ...pick.slice(2)]; change(nextBird(flock, week)); }));
      } else {
        panel.replaceChildren(...pickers(day).filter(Boolean));
        const again = week.tries.some((o) => sameOffer(o, now));
        foot.replaceChildren(go(again ? "It has just seen that" : `Offer ${thing(asOffer(now))}`, () => { change(offer(flock, week, now)); sing(reply(flock, poseOf(birdNow(flock, week).answers.at(-1)))); }, { disabled: again }));
      }
    },

    evening({ day }) {
      const left = POINTS - week.asked.length;
      if (pointing && left) return showing(day);
      const heard = symbolsHeard(flock, week);
      const today = [];
      for (let i = day * BIRDS; i < week.birds.length; i++) {
        const p = flock.phrase(meantBy(flock, i));
        if (!today.some((q) => q.join() === p.join())) today.push(p);
      }
      paint(`night-${day}`, { inside: backdrop(true) + lantern + standing(birdMark(flock.shape, dressed(flock, week.birds.length - 1), { asleep: true }), 236) + counter, night: true });
      label.replaceChildren(el("p", { class: "so-label__small", text: week.order.length ? "Your order. Tap a symbol to take it out" : "Your order" }),
        week.order.length ? el("div", { class: `so-phrase${long(week.order)}`, role: "group", "aria-label": "Your order" }, written(flock, week.order).map((u) => symbol(u, { act: () => change(dropWord(flock, week, u.i)), key: `out-${u.i}`, hint: "take it out", room: roomIn(flock, week.order) }))) : el("p", { class: "so-label__blank", text: "Nothing on it yet" }));
      says.textContent = "Order one line of stock in their language. What comes is what you say.";
      panel.replaceChildren(
        ...(left ? [el("button", { type: "button", class: "so-small", "data-key": "point", text: "Point at something instead", onclick: () => { pointing = true; mute = ""; pick = flock.habits.on ? [pick[0], 0, 0, 0, 0] : [pick[0], 0, 0]; panel.scrollTop = 0; draw(); } })] : []),
        el("h3", { text: "Symbols you’ve heard" }),
        el("div", { class: "so-keys" }, heard.map((s) => { const b = symbol({ s, mark: null }, { act: () => { change(addWord(flock, week, s)); sing(song(flock, [s])); }, key: `say-${s}`, hint: "add it to the order" }); b.disabled = !canAdd(flock, week, s); return b; })),
        ...(heard.some(flock.joins) ? [el("p", { class: "so-hint", text: "A mark goes on the symbol before it." })] : []),
        el("h3", { text: "Or say something you heard today" }),
        el("ul", { class: "so-heard" }, today.map((p, i) => el("li", {}, [phrase(p, "so-phrase so-phrase--mini"), el("button", { type: "button", class: "so-small", "data-key": `echo-${i}`, "aria-label": `Use ${aloud(flock, p)}`, text: "Use", onclick: () => { change({ ...week, order: p }); sing(song(flock, p)); panel.scrollTop = 0; } })]))),
      );
      foot.replaceChildren(
        el("button", { type: "button", class: "so-small", "data-key": "skip", text: "Order nothing", onclick: () => { settle(); change(sendOrder(week, [])); } }),
        go("Send the order", () => change(sendOrder(week)), { disabled: !week.order.length }),
      );
    },

    letter() {
      const all = week.pack.every(Boolean);
      const now = picked(DAYS - 1);
      const was = week.pack[line];
      const things = week.pack.filter(Boolean).map(([g, , z]) => ({ g, z }));
      paint(`letter-${things.map(({ g, z }) => `${g}.${z}`).join()}`, { inside: backdrop(false, 7) + crate(things, 92) + counter + tray, goods: rowOf(asOffer(now)), low: true });
      label.replaceChildren(el("p", { class: "so-label__small", text: `The letter, line ${line + 1} of ${LINES}${speaker(flock, flock.letter[line]) ? `. ${speaker(flock, flock.letter[line])}` : ""}` }), phrase(flock.phrase(flock.letter[line])));
      says.textContent = all ? "All six lines are packed. Look them over, or seal the crate." : week.pack.some(Boolean) ? (was ? `You packed ${wholeThing(asOffer(was))} for this line.` : "If a line doesn’t say which size, either will do.") : "The flock has gone. This came from its next stop: six things to send on.";
      panel.replaceChildren(
        el("div", { class: "so-lines", role: "group", "aria-label": "Lines of the letter" }, week.pack.map((p, i) => choice(`line-${i}`, i === line, () => { line = i; pick = week.pack[i] ? [...week.pack[i]] : afresh(pick[0]); draw(); }, p ? good(p[0]) : el("span", { text: String(i + 1) }), { "aria-label": `Line ${i + 1}, ${p ? thing(asOffer(p)) : "not packed yet"}` }))),
        ...pickers(DAYS - 1),
      );
      const same = was && sameOffer(was, now);
      foot.replaceChildren(all && same
        ? go("Seal the crate", () => { week = seal(week); kept = keep(week); finish(scoreOf(flock, week)); draw(); sing(THUD); })
        : go(`${was ? "Change it to" : "Pack"} ${thing(asOffer(now))}`, () => {
          const packed = pack(week, line, now);
          const free = packed.pack.findIndex((p) => !p);
          if (free >= 0) [line, pick] = [free, afresh(pick[0])];
          change(packed);
        }));
    },

    over() {
      const score = scoreOf(flock, week);
      const heard = symbolsHeard(flock, week);
      label.replaceChildren();
      says.textContent = "";
      panel.replaceChildren(
        el("div", { class: "so-verdict" }, [
          el("p", { class: "so-verdict__n", text: `${score.letter} of ${LINES}` }),
          el("p", { class: "so-verdict__says", text: VERDICTS[score.letter] }),
          el("p", { text: `${score.sold} of ${DAYS * BIRDS} birds went away pleased, ${score.first} of them at the first try.` }),
        ]),
        el("h3", { text: "The crate" }),
        el("ol", { class: "so-heard" }, flock.letter.map((m, i) => {
          const ok = answerTo(m, week.pack[i]).ok;
          return el("li", { class: "so-line" }, [phrase(flock.phrase(m), "so-phrase so-phrase--mini"), el("p", {}, [good(week.pack[i][0]), el("span", { text: `${ok ? "Right" : "Wrong"}: you packed ${wholeThing(asOffer(week.pack[i]))}${ok ? "" : `. It said ${wholeThing(m)}${m.lies ? ", and never means it" : ""}`}.` })])]);
        })),
        el("h3", { text: "Their dictionary, beside yours" }),
        el("p", { text: `You had ${score.words} of ${score.heard} words right.` }),
        dictionary(flock, heard, (s) => (isRight(flock, week, s) ? "The same" : guessText(week, s) || "Nothing")),
        el("h3", { text: "Their habits" }),
        el("p", { text: `You had ${rulesOf(flock).filter(([key]) => isRule(key, week.rules[key], flock, ways)).length} of ${rulesOf(flock).length} right in your notebook.` }),
        habits(),
        el("p", { class: "so-hint", text: again ? "You’d met them before, so your atlas keeps how it went the first time." : `They’re in your atlas now. Their code is ${toCode(week.seed)}.` }),
      );
      foot.replaceChildren(go(after, next));
    },
  };

  // Pointing at something, for them to name.
  function showing(day) {
    const now = [day < 2 && pick[0] > 3 ? 0 : pick[0], day > 0 ? pick[1] : 0, day > 2 ? pick[2] : 0, ...(flock.habits.on ? [0, manner(day)[1]] : [])];
    const left = POINTS - week.asked.length;
    label.replaceChildren(el("p", { class: "so-label__small", text: "Point at something, and they’ll say it" }), el("p", { class: "so-label__big", text: cap(nameOf(now)) }));
    says.textContent = mute === now.join() ? "They look at each other. They’ve no words for that many." : `It comes in the morning, as if you’d ordered it. You can do this ${left === 2 ? "twice" : "once more"} while they’re here.`;
    panel.replaceChildren(...pickers(day, true).filter(Boolean), el("button", { type: "button", class: "so-small", "data-key": "write", text: "Write an order instead", onclick: () => { pointing = false; draw(); } }));
    foot.replaceChildren(
      el("button", { type: "button", class: "so-small", "data-key": "skip", text: "Order nothing", onclick: () => { settle(); pointing = false; change(sendOrder(week, [])); } }),
      go("Point at it", () => {
        const said = saidFor(flock, now);
        if (!said) { mute = now.join(); draw(); return; }
        pointing = false;
        change({ ...point(flock, week, now), order: [] });
        sing(song(flock, said), 380);
      }),
    );
  }
  const nameOf = ([g, n, z, , own]) => `${n ? thing({ g, n, z }) : `${z ? `${WORDS[z]} ` : ""}${WORDS[g]}, any number`}${own ? `, from ${own === MINE ? "their box" : "your shelf"}` : ""}`;

  // Their habits, the player's rule for each where there is one, and people who do the same.
  function habits() {
    const kin = kinOf(flock.habits);
    const all = [...habitsOf(flock.habits).map((text, i) => [RULES[i][0], text, kin[i]]), ...deepHabits(flock).map(({ trait, key, text }) => [key, text, deepKin(trait, flock.habits)])];
    return el("ul", { class: "so-how" }, all.map(([key, text, same]) => {
      const mine = week.rules[key];
      return el("li", {}, [el("p", { text }), mine === undefined ? null : el("p", { class: "so-hint", text: `You thought: ${ruleText(key, mine, flock)}. ${isRule(key, mine, flock, ways) ? "Right." : "Not this time."}` }), el("p", { class: "so-hint", text: same })]);
    }));
  }

  function settle() {
    settling = true;
    clearTimeout(timer);
    timer = setTimeout(() => {
      settling = false;
      const lost = document.activeElement === document.body;
      draw();
      if (lost) foot.querySelector(".so-go").focus({ preventScroll: true });
    }, SETTLE);
  }

  function top({ phase, day, bird }) {
    title.textContent = phase === "over" ? `The ${flock.name}` : phase === "letter" ? "The letter" : phase === "evening" ? `Day ${day + 1}, evening` : phase === "bird" ? `Day ${day + 1}, bird ${bird + 1} of ${BIRDS}` : `Day ${day + 1} of ${DAYS}`;
    if (!kept) sub.textContent = "Can’t save: storage is full or blocked";
    else if (phase === "bird") {
      const pips = Array.from({ length: BIRDS }, (_, i) => {
        const at = day * BIRDS + i;
        const tries = i < bird ? week.birds[at] : i === bird && birdNow(flock, week).over ? week.tries : null;
        return el("span", { class: `so-pip${tries ? (answerTo(meantBy(flock, at), tries.at(-1)).ok ? " is-sold" : " is-lost") : i === bird ? " is-here" : ""}` });
      });
      sub.replaceChildren(el("span", { class: "so-pips", "aria-hidden": "true" }, pips));
    } else sub.textContent = phase === "over" ? "How it went" : phase === "letter" ? "From their next stop" : `The ${flock.name}`;
  }

  function draw() {
    const key = root.contains(document.activeElement) ? document.activeElement.dataset.key : null;
    const now = whereIs(week);
    const here = `${now.phase}-${week.birds.length}`;
    const scroll = panel.scrollTop;
    root.dataset.phase = now.phase;
    top(now);
    SCREENS[now.phase](now);
    if (settling) for (const button of foot.children) button.disabled = true;
    if (here !== place) {
      place = here;
      panel.scrollTop = 0;
      if (!book.isOpen()) title.focus({ preventScroll: true });
    } else {
      panel.scrollTop = scroll;
      if (key) root.querySelector(`[data-key="${key}"]`)?.focus({ preventScroll: true });
    }
  }

  draw();
  return { stop() { clearTimeout(timer); hush(); book.close(); } };
}
