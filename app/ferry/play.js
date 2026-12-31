// The boat: one screen for the whole of a night. Everything on it comes from the night and
// the seat being tried, so it's the same after a reload, and motion only gets it there.
import { el, icon } from "../quiet/dom.js";
import { CAST, COLS, CROSSINGS, DROPS, KINDS, ON, SEATS, WAIT, ashore, cabin, extra, gone, isLost, letIn, limit, move, moveTo, pays, pen, places, pot, pumped, replay, seat, seatsOf, table, waveBrings } from "./rules.js";
import { couldBe, instead, lastChoice, odds, sail } from "./skippers.js";
import { drop, fitting, mast, outline, person, scene } from "./art.js";
import { toCode } from "./code.js";
import { regularAboard } from "./stories.js";
import { FITTED, HOW, LOST_TO, PLACES, PUMPED, SEAT_NAMES, SIZES, WHO, a, atStake, bears, broughtBy, cameIn, cap, coins, count, crossingOf, everybody, guestOf, leaning, manyOf, rulesAt, waterOf, waveSays } from "./words.js";

const BACK = '<path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>';
// Milliseconds before the buttons at the bottom work again. They change under the player's
// thumb, so a double tap would otherwise cast off or wait without being meant to.
const SETTLE = 300;

// `from`, `fit`, `seed` and `moves` are the night so far. `keep(moves, boat)` saves it and says whether
// that worked; `boat` is there when one has just landed, { crossing, pay, regular }. `first` is
// for somebody who hasn't finished a night yet, `fresh` for the first from this landing, `fitted`
// for the first with this fitting, and `again` for a night whose fares have been counted before. `lit` is the lamps, `purse()` what
// the fares come to, in words, with `{ text, offer, to }`, and `story()` the part of a regular's
// that was heard, { kind, name, text }, if any. `next()` is what the last button does, `after`
// its name.
// `hear(what, g, more)` is told of everything there is a sound for (tune.js).
export function sailing(root, { from, fit, seed, moves, keep, first, fresh, fitted, again, lit, title: called, purse: fares, story, after, next, hear }) {
  let g = replay(seed, moves, from, fit);
  const none = gone(from, fit);
  // The seats that are part of what's fitted: how they look, and what they're called.
  const PARTS = [[cabin(fit), "cabin", "in the cabin"], [table(fit) & ~none, "table", "at the table"], [pen(fit) & ~none, "pen", "in the pen"]];
  const guest = guestOf(from);
  let kept = true;
  let trying = null; // the seat or seats being tried
  let about = ""; // whoever was tapped to see what they pay
  let welcome = g.moves ? [] : first ? ["how"] : [...(fresh ? ["place"] : []), ...(fitted ? ["fit"] : [])]; // what to say before anybody boards
  let place = "";
  let timer = 0;
  let settling = false;

  const title = el("h2", { class: "lf-top__title", tabindex: "-1" });
  const sub = el("p", { class: "lf-top__sub" });
  const purse = el("p", { class: "lf-purse" });
  const quay = el("div", { class: "lf-quay", role: "img" });
  const seats = el("div", { class: "lf-seats", role: "group", "aria-label": `The boat, ${count(SEATS - seatsOf(none).length, "seat")} in three rows` });
  let splash = el("div", { class: "lf-splash", "aria-hidden": "true" });
  const hull = el("div", { class: "lf-hull", "data-from": from }, [seats, splash]);
  const leans = el("p", { class: "lf-leans" });
  const track = el("div", { class: "lf-track", "aria-hidden": "true" }, [el("b"), el("i")]);
  const water = el("div", { class: "lf-water-in", role: "img" });
  const panel = el("div", { class: "lf-panel" });
  const foot = el("div", { class: "lf-foot" });
  const voice = el("p", { class: "visually-hidden", role: "status" }); // the same news, read out
  const book = el("dialog", { class: "lf-book", "aria-label": "Rules" });
  book.addEventListener("click", (e) => { if (e.target === book) book.close(); }); // a tap beside it
  root.replaceChildren(
    el("header", { class: "lf-top" }, [
      el("a", { class: "lf-plain", href: "#/ferry", "aria-label": "Leave the boat" }, icon("0 0 24 24", BACK)),
      el("div", { class: "lf-top__name" }, [title, sub]),
      purse,
      el("button", { type: "button", class: "lf-plain", "data-key": "rules", onclick: () => { rules(); book.showModal(); book.scrollTop = 0; }, text: "Rules" }),
    ]),
    el("div", { class: "lf-boat" }, [el("div", { class: "lf-sea", "aria-hidden": "true" }, Array.from({ length: 5 }, () => el("i"))), quay, hull, el("div", { class: "lf-gauge" }, [el("div", { class: "lf-level" }, [leans, track]), water])]),
    panel, foot, voice, book,
  );

  // ---------- Pieces ----------
  const dots = (kind) => el("span", { class: `lf-dots${KINDS[kind].weight < 0 ? " lf-dots--up" : ""}`, "aria-hidden": "true" }, Array.from({ length: Math.abs(KINDS[kind].weight) }, () => el("i")));
  const text = (words, cls = "") => el("p", { class: cls, text: words });
  const warn = (words) => el("span", { class: "lf-warn", text: words });
  const go = (words, act, { note = "", ...props } = {}) => el("button", { type: "button", class: "lf-go", "data-key": "go", onclick: () => { settle(); act(); }, ...props }, [el("span", { text: words }), note ? el("small", { text: note }) : null]);

  // The night before the last move, and what that move let in.
  const before = () => replay(seed, g.moves.slice(0, -1), from, fit);
  const came = () => (!g.moves || g.moves.endsWith(ON) ? [] : letIn(before().boat, g.boat));
  const bailed = () => Boolean(g.moves) && g.boat.drops.length < before().boat.drops.length && !g.moves.endsWith(ON);
  function news() {
    const drops = came();
    if (!drops.length && bailed()) return el("p", { class: "lf-news" }, el("b", { text: PUMPED }));
    if (!drops.length || isLost(g.boat)) return null;
    const left = DROPS - g.boat.drops.length;
    return el("p", { class: `lf-news${left === 1 ? " is-last" : ""}` }, [el("b", { text: cameIn(drops) }), g.stage === "ashore" ? "" : ` ${atStake(left, pot(g.boat))}`]);
  }

  function make(m) {
    const was = g;
    g = move(g, m);
    trying = null;
    about = "";
    kept = keep(g.moves, g.landed.length > was.landed.length ? { crossing: was.crossing, pay: g.landed.at(-1).pay, regular: regularAboard(g) } : null);
    draw(true);
    tellEar(was, m);
  }
  function tellEar(was, m) {
    const drops = came();
    const more = { kind: g.boat.who.at(-1)?.kind, drops: drops.length, lost: isLost(g.boat) };
    if (m === ON) { if (g.stage === "seat") hear("on", g); }
    else if (m === CAST) hear("cast", g);
    else if (m === WAIT) { if (drops.length) hear("wave", g, more); if (!more.lost) hear("next", g); }
    else hear(drops.includes("goats") ? "goats" : drops.length ? "lean" : "sit", g, more);
  }

  // ---------- The boat, and the water in it ----------
  function drawBoat(boat, struck) {
    const kind = g.queue[g.at];
    const now = pays(g.boat);
    const then = pays(boat);
    const open = g.stage === "seat" ? places(g.boat, kind).reduce((all, at) => all | at, 0) : 0;
    const row = [];
    for (let s = 0; s < SEATS; s++) {
      if (none & (1 << s)) { const stove = !(gone(from) & (1 << s)); row.push(el("span", { class: `lf-gap${stove ? " lf-gap--fit" : ""}`, "aria-hidden": "true" }, stove ? fitting(fit) : from === "rock" ? mast() : [])); continue; }
      const [, part, where] = PARTS.find(([seats]) => seats & (1 << s)) ?? [];
      const snug = part ? ` lf-seat--${part}` : "";
      const i = boat.who.findIndex((p) => p.at & (1 << s));
      if (i < 0) {
        row.push(el("button", { type: "button", class: `lf-seat lf-seat--free${snug}`, "data-key": `s-${s}`, disabled: !(open & (1 << s)), onclick: () => tryAt(s), "aria-label": `Free seat, row ${Math.floor(s / COLS) + 1}, ${SEAT_NAMES[s % COLS]}${part ? `, ${where}` : ""}` }));
        continue;
      }
      const p = boat.who[i];
      if (seatsOf(p.at)[0] !== s) continue; // the other seat of somebody who takes two
      const mine = trying !== null && i === boat.who.length - 1;
      const changes = trying !== null && !mine && then[i] !== now[i];
      row.push(el("button", {
        type: "button", "data-key": `s-${s}`, "data-kind": p.kind,
        class: `lf-seat${mine ? " is-trying" : ""}${p.at === 1 << s ? "" : " lf-seat--two"}${snug}`,
        onclick: () => { if (mine) trying = null; else look(p.kind); draw(); },
        "aria-label": `${cap(p.kind)}, pays ${then[i]}${mine ? ", trying this seat" : ""}`,
      }, [dots(p.kind), el("em", { class: changes ? "is-new" : then[i] ? "" : "is-none", text: String(then[i]) }), person(p.kind), el("span", { text: cap(p.kind) })]));
    }
    seats.replaceChildren(...row);

    hull.style.setProperty("--lean", Math.max(-9, Math.min(9, boat.lean)));
    hull.style.setProperty("--wet", Math.min(DROPS, g.boat.drops.length));
    hull.dataset.low = boat.lean > 0 ? "right" : boat.lean < 0 ? "left" : "";
    hull.classList.toggle("is-lost", isLost(g.boat));
    hull.classList.toggle("is-wet", g.boat.drops.length > 0);
    const most = limit(boat);
    leans.replaceChildren(`${cap(leaning(boat.lean))}, `, el("span", { class: Math.abs(boat.lean) > most ? "lf-warn" : "lf-soft", text: bears(most) }));
    track.style.setProperty("--safe", `${Math.min(10, Math.max(0, most)) * 10}%`);
    track.style.setProperty("--at", `${50 + Math.max(-10, Math.min(10, boat.lean)) * 5}%`);

    // Four boxes for the water, each with what let its drop in, or what would.
    const drops = g.boat.drops.slice(0, DROPS);
    const fresh = struck ? drops.length - Math.min(drops.length, came().length) : DROPS;
    const dry = drops.length - (trying === null ? 0 : pumped(g.boat, kind)); // what's left once it's been pumped
    const more = letIn(g.boat, boat);
    const near = drops.length === DROPS - 1 && g.stage !== "ashore";
    water.replaceChildren(...Array.from({ length: DROPS }, (_, i) => {
      const will = more[i - dry];
      const cls = i < dry ? `is-in${i >= fresh ? ` is-new is-new--${i - fresh}` : ""}` : will ? "is-coming" : i < drops.length ? "is-going" : i === DROPS - 1 && near ? "is-end" : "";
      return el("span", { class: cls }, [drop(), (i < dry ? drops[i] : will ?? (i < drops.length ? "out" : null)) ?? (i === DROPS - 1 ? "sinks" : "")]);
    }));
    water.setAttribute("aria-label", `${count(drops.length, "drop")} in${drops.length ? `: ${drops.join(", ")}` : ""}. The fourth sinks the boat.`);

    // The moment itself, over the boat. A lost boat says so for as long as it's there.
    const lost = isLost(g.boat);
    if (struck || lost !== splash.classList.contains("is-lost")) {
      const drops = struck ? came() : [];
      const now = el("div", { "aria-hidden": "true", class: `lf-splash${drops[0] === "wave" ? " is-wave" : ""}${lost ? " is-lost" : ""}` },
        lost ? el("b", { text: `${coins(pot(before().boat))} lost` }) : drops.length ? el("b", { text: `${count(drops.length, "drop")} in` }) : null);
      splash.replaceWith(now);
      splash = now;
      hull.classList.remove("is-rocking");
      if (drops.length) { void hull.offsetWidth; hull.classList.add("is-rocking"); }
    }
  }

  function look(kind) {
    about = about === kind ? "" : kind;
    trying = null;
  }
  function tryAt(s) {
    const open = places(g.boat, g.queue[g.at]);
    trying = open.find((at) => seatsOf(at)[0] === s) ?? open.find((at) => at & (1 << s));
    about = "";
    draw();
    hear("try", g, { lean: seat(g.boat, g.queue[g.at], trying).lean });
  }

  // ---------- What there is to do ----------
  const PANELS = {
    welcome: () => ({
      said: "",
      panel: welcome[0] === "fit" ? newFitting() : [
        scene(first ? [] : [guest, "twin", guest, "goose", "smith", guest], lit),
        ...(first ? [el("h3", { text: "The last boat of the night" }), el("ul", { class: "lf-how" }, HOW.map((words) => el("li", { text: words })))]
          : [el("h3", { text: PLACES[from].name }), text(PLACES[from].about), el("div", { class: "lf-next" }, [person(guest), el("div", {}, [el("h3", {}, [cap(guest), dots(guest)]), text(WHO[guest])])]), text("You’ll find all this under Rules, any time.", "lf-soft")]),
      ],
      foot: [go(welcome.length > 1 ? "Next" : "Let them aboard", () => { welcome.shift(); draw(); })],
    }),

    seat(boat) {
      const kind = g.queue[g.at];
      const [now, then] = [pot(g.boat), pot(boat)];
      const more = letIn(g.boat, boat);
      const out = pumped(g.boat, kind) > 0;
      const lost = isLost(boat);
      const fights = more.includes("goats");
      const wet = !more.length ? (out ? PUMPED : "No water in.") : lost ? `${fights ? "The goats would fight and fill the boat." : "That would fill the boat."} This crossing would pay nothing.` : `${fights ? "The goats would fight: " : out ? "One drop goes out, and " : ""}${count(more.length, "drop")} would come in.${boat.drops.length === DROPS - 1 ? " The next would sink you." : ""}`;
      const fares = lost ? "" : `Fares go from ${now} to ${then}. `;
      return {
        said: trying === null ? `Next aboard: ${kind}. ${WHO[kind]}` : fares + wet,
        panel: [
          trying === null ? news() : null,
          el("div", { class: "lf-next" }, [person(kind), el("div", {}, [el("h3", {}, [cap(kind), dots(kind)]), text(WHO[kind])])]),
          trying !== null ? el("p", {}, [fares, more.length ? warn(wet) : wet]) : about ? tell() : kind === "cat" ? text("It has picked its seat. Tap it to see.", "lf-soft") : text(g.boat.who.length ? "Tap a free seat to try it." : "Tap a free seat to try it. Nothing is final until you say so.", "lf-soft"),
        ],
        foot: [trying === null ? go("Choose a seat", () => {}, { disabled: true }) : go(`Seat the ${kind} here`, () => make(moveTo(trying)))],
      };
    },

    choose() {
      const could = couldBe(g);
      const kinds = Object.keys(could).sort((x, y) => could[y] - could[x]);
      const many = kinds.reduce((sum, kind) => sum + could[kind], 0);
      const who = `Next: somebody ${SIZES[KINDS[g.queue[g.at]].size]}`;
      const of = many === 1 ? "the last one" : `${many} left`;
      const room = kinds.some((kind) => places(g.boat, kind).length);
      const up = waveBrings(g.boat);
      const wave = waveSays(g);
      const sinks = g.boat.drops.length + up >= DROPS;
      const fares = pot(g.boat);
      const bonus = extra(g.boat);
      return {
        said: `${who}, ${of}. Cast off with ${coins(fares)}, or wait.`,
        panel: [
          news(),
          el("h3", { class: "lf-coming" }, [el("span", { text: who }), el("small", { text: of })]),
          el("div", { class: "lf-could" }, kinds.map((kind) => el("button", { type: "button", "data-key": `c-${kind}`, "data-kind": kind, class: about === kind ? "is-open" : "", "aria-pressed": String(about === kind), "aria-label": manyOf(could[kind], kind), onclick: () => { look(kind); draw(); } }, [el("b", { text: `${could[kind]}×` }), person(kind), el("span", { text: cap(kind) })]))),
          about ? tell() : el("p", {}, [wave.text, !wave.brings ? "" : sinks ? warn("would sink you.") : wave.brings, room ? "" : " ", room ? null : warn("There’s no room for them.")]),
        ],
        foot: [
          go(`Cast off with ${fares}`, () => make(CAST), { note: bonus ? `${bonus} for a fuller boat` : "" }),
          el("button", { type: "button", class: "lf-wait", "data-key": "wait", disabled: !room, onclick: () => { settle(); make(WAIT); }, text: "Wait" }),
        ],
      };
    },

    ashore() {
      const { how, pay } = g.landed.at(-1);
      const was = lastChoice(g);
      const o = was ? odds(was) : {};
      const average = Math.round(o.wait);
      const [head, words] = how === "cast" ? [`Ashore with ${coins(pay)}`, castOff(o, average)]
        : pay === null ? [{ wave: "A wave filled the boat", goats: "The goats fought and the boat filled", lean: "The boat leaned too far and filled" }[how],
          !was ? "It was the first seat of the crossing, and the wrong one. Everyone wades home, which isn’t far." : `Everyone wades home cross and dripping. You had ${o.now} when you waited, and ${o.sunk > 0.999 ? "one more was sure to sink you" : `one more averaged ${average}: ${o.wait > o.now ? "a fair risk, and bad luck" : "the odds said go"}`}.`]
          : [`Ashore with ${coins(pay)}`, how === "no room" ? `There was no room for the ${g.queue[g.at]}, so you cast off. They’ll be first in line for the next boat.` : "The quay is empty, so you cast off."];
      const last = g.landed.length === CROSSINGS || g.at >= g.queue.length;
      return { said: `${head}. ${words}`, panel: [el("h3", { text: head }), news(), text(words)], foot: [go(last ? "See how the night went" : `Start crossing ${g.crossing + 2}, ${waterOf(from, g.crossing + 1)} water`, () => make(ON))] };
    },

    over() {
      const all = ashore(g);
      const rivals = [["You", all, " is-you"], ["An old hand", ashore(sail(seed, "odds", from, fit)), ""], ["Force of habit", ashore(sail(seed, "habit", from, fit)), ""]];
      const top = Math.max(1, ...rivals.map(([, n]) => n));
      const code = toCode(seed, from, fit);
      const heard = story();
      const put = fares();
      const copy = el("button", { type: "button", class: "lf-small", "data-key": "copy", text: "Copy", "aria-label": "Copy the code", onclick: async () => {
        try {
          await navigator.clipboard.writeText(code);
          copy.textContent = "Copied";
        } catch {
          copy.textContent = "Couldn’t copy. Select it instead.";
        }
      } });
      return {
        said: `${coins(all)} tonight.`,
        panel: [
          el("p", { class: "lf-total" }, [el("b", { text: String(all) }), ` ${all === 1 ? "coin" : "coins"} tonight`]),
          el("ol", { class: "lf-boats" }, g.landed.map(({ how, pay, aboard }, i) => el("li", {}, [el("span", { text: crossingOf(from, i) }), el("span", { text: pay === null ? `Lost to ${LOST_TO[how]}, ${aboard} aboard` : `${aboard} aboard` }), el("b", { class: pay === null ? "is-lost" : "", text: pay === null ? "0" : String(pay) })]))),
          text(again ? "You’ve sailed this night before, so its fares were counted then." : put.text),
          put.offer ? el("a", { class: "lf-small", href: put.to, "data-key": "lamps", text: put.offer }) : null,
          heard ? el("div", { class: "lf-tale" }, [person(heard.kind), el("p", {}, [el("b", { text: `${heard.name}. ` }), heard.text])]) : null,
          el("div", { class: "lf-bars" }, rivals.map(([name, n, cls]) => { const bar = el("i"); bar.style.setProperty("--long", `${(n / top) * 100}%`); return el("p", { class: `lf-bar${cls}` }, [el("span", { text: name }), bar, el("b", { text: String(n) })]); })),
          text("Two pretend skippers had this same night. The old hand weighs up every wait. Habit leaves with ten aboard, or sooner in trouble.", "lf-soft"),
          el("div", { class: "lf-code" }, [el("p", {}, ["This night’s code", el("b", { text: code })]), copy]),
        ],
        foot: [go(after, next)],
      };
    },
  };

  const newcomer = (kind) => el("div", { class: "lf-next" }, [person(kind), el("div", {}, [el("h3", {}, [cap(kind), dots(kind)]), text(WHO[kind])])]);
  function newFitting() {
    const [one, two] = broughtBy(fit);
    return [scene([one, "twin", two, "goose", one, two], lit), el("h3", { text: FITTED[fit].name }), text(FITTED[fit].about), newcomer(one), newcomer(two)];
  }
  const tell = () => el("p", {}, [el("b", { text: `${cap(about)}. ` }), WHO[about]]);

  // What waiting would really have brought, wave and all.
  function castOff({ now, wait, sunk }, average) {
    const { kind, wave, boat, sunk: sinks } = instead(g);
    const chance = sunk > 0.999 ? "One more was sure to sink you, so you left just in time." : `One more would have averaged ${average}, so ${Math.abs(wait - now) < 0.5 ? "it was a toss-up" : now > wait ? "the odds were with you" : "the odds said wait"}.`;
    if (wave && !boat && sinks) return `${chance} A wave was coming that would have filled the boat.`;
    return `${chance} It was ${a(kind)}${wave ? ", with a wave just before" : ""}. ${sinks ? "The boat would have filled." : boat ? `You could have made it ${pot(boat)}.` : "There was nowhere for them to sit."}`;
  }

  // ---------- The rules, and everybody still to come ----------
  function rules() {
    const left = {};
    for (const kind of g.queue.slice(g.at)) left[kind] = (left[kind] ?? 0) + 1;
    book.replaceChildren(
      el("div", { class: "lf-book__top" }, [el("h2", { text: "Rules" }), el("button", { type: "button", class: "lf-small", text: "Done", onclick: () => book.close() })]),
      el("div", { class: "lf-book__in" }, [
        el("ul", { class: "lf-how" }, rulesAt(from, fit).map(([lead, rest]) => el("li", {}, [el("b", { text: `${lead} ` }), rest]))),
        el("h3", { text: "Who’s on the quay" }),
        text(`Dots show weight${from === "fair" ? ", and rings show lift" : ""}. The number is how many are still waiting tonight.`, "lf-soft"),
        el("ul", { class: "lf-everybody" }, everybody(from, fit).map((kind) => el("li", { class: left[kind] ? "" : "is-gone" }, [person(kind), el("p", {}, [el("b", { text: cap(kind) }), dots(kind), `, ${SIZES[KINDS[kind].size]}`, el("span", { text: WHO[kind] })]), el("b", { text: `${left[kind] ?? 0} left` })]))),
      ]),
    );
  }

  // ---------- Drawing it ----------
  function settle() {
    settling = true;
    clearTimeout(timer);
    timer = setTimeout(() => {
      settling = false;
      for (const button of foot.querySelectorAll("[data-resting]")) { button.disabled = false; delete button.dataset.resting; }
    }, SETTLE);
  }

  function draw(struck = false) {
    const key = root.contains(document.activeElement) ? document.activeElement.dataset.key : null;
    const stage = welcome.length ? "welcome" : g.stage;
    const here = `${stage}-${welcome.length}-${g.moves.length}`;
    const boat = trying === null ? g.boat : seat(g.boat, g.queue[g.at], trying);
    const drawn = PANELS[stage](boat);
    root.dataset.stage = stage;
    title.textContent = stage === "over" ? "How the night went" : welcome[0] === "place" ? "A new landing" : welcome[0] === "fit" ? "On the boat" : `Crossing ${g.crossing + 1} of ${CROSSINGS}`;
    sub.textContent = !kept ? "Can’t save: storage is full or blocked" : stage === "over" ? called : from === "home" ? `${cap(waterOf(from, g.crossing))} water` : PLACES[from].name;
    purse.replaceChildren(el("b", { text: String(ashore(g)) }), el("span", { text: "ashore" }));

    // Somebody being tried for a seat isn't on the quay, and the next one is behind them.
    const ahead = g.stage === "seat" ? g.at + 1 : g.at;
    const [following, left] = [g.queue[ahead], g.queue.length - ahead];
    quay.replaceChildren(el("i"), ...(following ? [outline(KINDS[following].size, "is-next"), ...Array.from({ length: Math.min(4, left - 1) }, () => outline(1))] : []), el("span", { text: `${left} waiting` }));
    quay.setAttribute("aria-label", following ? `On the quay, ${left} waiting. Next is somebody ${SIZES[KINDS[following].size]}.` : "The quay is empty.");

    if (stage !== "over" && stage !== "welcome") drawBoat(boat, struck);
    const scroll = panel.scrollTop;
    panel.replaceChildren(...drawn.panel.filter(Boolean));
    foot.replaceChildren(...drawn.foot);
    if (settling) for (const button of foot.children) if (!button.disabled) { button.disabled = true; button.dataset.resting = ""; }
    const said = [struck ? cameSaid() : "", drawn.said].filter(Boolean).join(" ");
    if (voice.textContent !== said) voice.textContent = said;
    if (here !== place) {
      place = here;
      panel.scrollTop = 0;
      if (!book.open) title.focus({ preventScroll: true });
    } else {
      panel.scrollTop = scroll;
      if (key) root.querySelector(`[data-key="${key}"]`)?.focus({ preventScroll: true });
    }
  }
  function cameSaid() {
    const drops = came();
    if (!drops.length && bailed()) return PUMPED;
    return !drops.length || isLost(g.boat) ? "" : `${cameIn(drops)} ${g.stage === "ashore" ? "" : atStake(DROPS - g.boat.drops.length, pot(g.boat))}`.trim();
  }

  draw();
  return { stop() { clearTimeout(timer); if (book.open) book.close(); } };
}
