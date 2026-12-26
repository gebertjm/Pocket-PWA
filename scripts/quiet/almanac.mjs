// Writes the almanac of Quiet Hours, app/quiet/pages.js, from puzzles that
// maker.mjs and night.mjs have found: node scripts/quiet/almanac.mjs found.jsonl
// Each line of the file is one of them, as `written` gives it, with `kind` (its
// bells) and `q.fiddle` (how many strikes it takes somebody who only fiddles).
// Nothing here prints an answer. app/quiet/almanac.js reads what this writes.
import { readFileSync, writeFileSync } from "node:fs";
import { DATES, NAMES, dateOf, read } from "../../app/quiet/almanac.js";
import { bed, fromBed } from "../../app/quiet/sound.js";
import { rng, shuffled } from "./maker.mjs";

const LETTERS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const letterOf = Object.fromEntries(Object.entries(NAMES).map(([c, id]) => [id, c]));
const num = (v) => { const i = v * 4 + 2; if (!Number.isInteger(i) || i < 0 || i >= LETTERS.length) throw new Error(`${v} can't be written`); return LETTERS[i]; };
const nums = (list) => list.flat(2).map(num).join("");
const size = ([x, y, w, h]) => [x, y, w - 0.5, h - 0.5];

// A puzzle as one line of letters.
export function write({ bells, clock, towers, walls, houses, answer, snow, river, second, cliff }) {
  const tick = (n) => LETTERS[n * 2];
  return [
    bells, nums([clock, ...towers]), nums(walls.map(size)),
    houses.map(({ place, who, asleep, night, walk }) => nums([place]) + letterOf[who] + (night ?? (asleep ? "z" : "a")) + (walk ? nums(walk) : "")).join(","),
    answer.map(([tower, late]) => tower + [late].flat().map(tick).join("")).join(""),
    ...(snow?.length ? [`s${nums(snow.map(([x, y, r]) => [x, y, r - 0.5]))}`] : []),
    ...(river ? [`r${nums(river.through)}${num(river.wide - 0.5)}`] : []),
    ...(second ? [`2${nums([second])}`] : []),
    ...(cliff ? [`c${nums([size(cliff)])}`] : []),
  ].join(".");
}

// Who might live in a house, by what it asks of them.
const WHO = {
  deaf: ["harrow", "council"], heavy: ["goss", "marls", "pell"], upWalk: ["wick", "posy", "dunnock"], downWalk: ["sedge", "teale", "abel"],
  up: ["ines", "bram", "dunnock", "hettie", "abel", "quill", "osk", "lorne", "tam", "mabb", "posy", "teale", "wick"],
  down: ["bram", "twins", "lorne", "osk", "posy", "teale", "dunnock", "hettie", "abel", "wick", "tam", "quill", "mabb", "ines", "sedge"],
  both: ["bram", "ines", "hettie", "dunnock", "tam", "quill", "abel", "osk", "posy", "mabb"],
};
export function peopled(r, houses, busy) {
  const used = new Set();
  const pick = (list) => { const who = [...shuffled(r, list)].sort((a, b) => busy[a] - busy[b]).find((w) => !used.has(w) && !(w === "council" && used.has("sedge")) && !(w === "sedge" && used.has("council"))); used.add(who); busy[who]++; return who; };
  return houses.map((h) => {
    if (h.dog) { used.add("button"); return { ...h, who: "button" }; }
    const [z, a] = h.night ? [h.night.includes("z"), h.night.includes("a")] : [h.asleep, !h.asleep];
    return { ...h, who: pick(h.two ? (a ? WHO.deaf : WHO.heavy) : h.walk ? (a ? WHO.upWalk : WHO.downWalk) : z && a ? WHO.both : a ? WHO.up : WHO.down) };
  });
}

// Snow from November to March, and ice from December to February. The rest of the
// year has the other ideas. The last night of a month has three hours to it.
const COLD = ["November", "December", "January", "February", "March"];
const ICE = ["December", "January", "February"];
// Snow that lies over the river counts as ice, and nobody can see that, so towns
// with any are left out.
export const buried = ({ snow, river }) => Boolean(river) && (snow ?? []).some(([x, y, r]) => Math.sqrt(fromBed(bed(river), [x, y])) < river.wide / 2 + r);
export function placed(found, seed = 1) {
  const r = rng(seed);
  found = found.filter((c) => !buried(c));
  const has = (c, k) => Boolean(k === "snow" ? c.snow?.length : c[k]);
  const left = { one: shuffled(r, found.filter((c) => !c.hours)), night: shuffled(r, found.filter((c) => c.hours)) };
  const kindOf = (c) => `${c.bells}${["snow", "river", "second", "cliff"].filter((k) => has(c, k))}${c.houses.map((h) => (h.dog ? "d" : h.walk ? "w" : h.two ? (h.asleep ? "h" : "2") : "")).sort().join("")}`;
  const lastOf = (id) => DATES.findLast((d) => d.slice(0, 4) === id.slice(0, 4));
  const busy = Object.fromEntries(Object.values(NAMES).map((n) => [n, 0]));
  const pages = [];
  // The days that ask the most of the pile come first; then it goes by date.
  const order = [...DATES].sort((a, b) => ICE.includes(dateOf(b).month) - ICE.includes(dateOf(a).month) || COLD.includes(dateOf(b).month) - COLD.includes(dateOf(a).month));
  const by = {};
  for (const id of order) {
    const { month, day } = dateOf(id);
    const night = id === lastOf(id);
    const pile = left[night ? "night" : "one"];
    const fits = (c) => (!has(c, "snow") || COLD.includes(month)) && (!has(c, "river") || ICE.includes(month));
    const wintry = (c) => has(c, "snow") || has(c, "river");
    // Never the same kind two days running, and an easy one every third day.
    const near = [-2, -1, 1, 2].map((n) => by[DATES[DATES.indexOf(id) + n]]).filter(Boolean).map(kindOf);
    const cost = (c) => (fits(c) ? 0 : 1e6) + (near.includes(kindOf(c)) ? 1000 : 0) + (COLD.includes(month) && !wintry(c) && day % 3 ? 50 : 0) + (night ? 0 : Math.abs(Math.log((c.q?.fiddle ?? 150) / [90, 180, 380][day % 3])) * 10);
    let best = 0;
    for (let i = 1; i < pile.length; i++) if (cost(pile[i]) < cost(pile[best])) best = i;
    if (!pile.length || cost(pile[best]) >= 1e6) throw new Error(`nothing left for ${id}`);
    [by[id]] = pile.splice(best, 1);
  }
  for (const id of DATES) pages.push(write({ ...by[id], houses: peopled(r, by[id].houses, busy) }));
  return pages;
}

if (process.argv[2]) {
  const found = readFileSync(process.argv[2], "utf8").trim().split("\n").map(JSON.parse);
  const pages = placed(found);
  pages.forEach((p, i) => read(DATES[i], p));
  writeFileSync(new URL("../../app/quiet/pages.js", import.meta.url), `// The almanac's pages, one for each date from 1 January, written by\n// scripts/quiet/almanac.mjs. almanac.js reads them.\nexport const PAGES = \`\n${pages.join("\n")}\n\`.trim().split("\\n");\n`);
  console.log(`${pages.length} pages from ${found.length} puzzles`);
}
