// Drawings inside documents. Each returns an SVG with words for a screen reader.
import { draw } from "../ui/dom.js";

const text = (x, y, words, cls = "") => { const t = draw("text", { x, y, class: `pal-p-text ${cls}`.trim() }); t.textContent = words; return t; };

function survey(whole = false) {
  const rooms = ["Vestibule", "Passage", "Crossing", "Furnace Room", "Dynamo Room", "Porter's Lodge", "Refectory", "Records Room", "Drawing Office", "Laboratory", whole ? "XII" : null, "Darkroom"];
  const svg = draw("svg", { class: "pal-picture", viewBox: "0 0 300 372", role: "img", "aria-label": `The corner of a drawing. Survey of the Institute, February 1941. Drawn by C. Wray. One bay to five paces. Rooms: ${rooms.map((r) => r || "a line struck out").join(", ")}.` });
  svg.append(
    draw("path", { class: "pal-p-sheet", d: "M58 6H294V366H6V210L22 196L20 158L40 132L38 86L60 60Z" }),
    // What is left of the plan along the cut.
    draw("path", { class: "pal-p-faint", d: "M6 240H46V366M46 300H6M60 60L84 60M38 100H62M20 158H34" }),
    draw("path", { class: "pal-p-line", d: "M84 22H280V352H84ZM84 100H280M88 26H276V96H88Z" }),
    text(182, 48, "SURVEY OF THE INSTITUTE", "is-title"), text(182, 66, "as it stood, February 1941"), text(182, 85, "Drawn by C. Wray. One bay to five paces."),
  );
  rooms.forEach((r, i) => {
    const y = 122 + i * 19.6;
    if (r) svg.append(text(182, y, r, "is-hand"));
    else svg.append(draw("path", { class: "pal-p-struck", d: `M112 ${y - 4}Q182 ${y - 7} 252 ${y - 4}M114 ${y - 3}Q170 ${y} 250 ${y - 5}M116 ${y - 6}Q190 ${y - 2} 249 ${y - 3}` }));
  });
  return svg;
}

// The same corner, with its line back.
function restored() {
  return survey(true);
}

// Handsome, symmetrical, and not what was there.
function brochure() {
  const rooms = [
    ["Vestibule", 2, 0, 1, 1], ["Darkroom", 1, 0, 1, 1], ["Lodge", 3, 0, 1, 1], ["Drawing Office", 0, 1, 2, 1], ["Crossing", 2, 1, 1, 1], ["Passage", 3, 1, 2, 1],
    ["Refectory", 0, 2, 2, 2], ["Passage", 2, 2, 1, 2], ["Furnace", 3, 2, 1, 2], ["Dynamo", 4, 2, 1, 2], ["Laboratory", 0, 4, 2, 2], ["Passage", 2, 4, 1, 2], ["Records", 3, 4, 2, 2],
  ];
  const u = 52;
  const [x, y] = [(c) => 20 + c * u, (r, h) => 14 + (6 - r - h) * u];
  const svg = draw("svg", { class: "pal-picture", viewBox: "0 0 300 372", role: "img", "aria-label": "A symmetrical plan. Front row: Darkroom, Vestibule, Lodge. Behind: Drawing Office, Crossing, a Passage. Then Refectory on the west, a Passage, Furnace Room and Dynamo Room on the east. At the back: Laboratory, a Passage with a door in the north wall, Records Room." });
  svg.append(draw("rect", { class: "pal-p-sheet", x: 4, y: 2, width: 292, height: 368 }), draw("path", { class: "pal-p-faint", d: `M${x(0)} ${y(0, 1)}h${u}v${u}h-${u}zM${x(4)} ${y(0, 1)}h${u}v${u}h-${u}z` }));
  for (const [name, c, r, w, h] of rooms) {
    svg.append(draw("rect", { class: "pal-p-room", x: x(c), y: y(r, h), width: w * u, height: h * u }));
    const up = h > w;
    const [cx, cy] = [x(c) + (w * u) / 2, y(r, h) + (h * u) / 2];
    const label = text(up ? 0 : cx, up ? 3 : cy + 3, name, "is-small");
    if (up) label.setAttribute("transform", `translate(${cx} ${cy}) rotate(-90)`);
    svg.append(label);
  }
  // Doors, as gaps: up the middle and out to each side, the last through the
  // north wall.
  const gaps = [[2.5, 0], [2.5, 1], [2.5, 2], [2.5, 4], [2.5, 6]].map(([c, r]) => `M${20 + c * u - 9} ${14 + (6 - r) * u}h18`);
  for (const [c, r] of [[2, 0.5], [3, 0.5], [2, 1.5], [3, 1.5], [2, 2.5], [3, 3], [4, 3], [2, 5], [3, 5]]) gaps.push(`M${20 + c * u} ${14 + (6 - r) * u - 9}v18`);
  svg.append(draw("path", { class: "pal-p-gap", d: gaps.join("") }));
  svg.append(draw("path", { class: "pal-p-line", d: "M262 344V330m-4 5l4 -6 4 6" }), text(262, 358, "N", "is-small"));
  return svg;
}

// The first sheet of all, in violet light. The walls are where the brochure has
// them; the names aren't, and there is one more room.
function first() {
  const rooms = [
    ["A Front Door", 2, 0, 1, 1], ["Stairs", 1, 0, 1, 1], ["Clock", 3, 0, 1, 1], ["Field Office", 0, 1, 2, 1], ["Crossing", 2, 1, 1, 1], ["Cart Shed", 3, 1, 2, 1],
    ["Hearth Hall", 0, 2, 2, 2], ["", 2, 2, 1, 2], ["Instruments", 3, 2, 1, 2], ["Pantry", 4, 2, 1, 2], ["Parlour", 0, 4, 2, 2], ["Passage", 2, 4, 1, 2], ["Drawing Floor", 3, 4, 2, 2],
  ];
  const u = 46;
  const [x, y] = [(c) => 35 + c * u, (r, h) => 30 + (6 - r - h) * u];
  const svg = draw("svg", { class: "pal-picture", viewBox: "0 0 300 372", role: "img", "aria-label": `A plan of a house, in lines that shine. The front row: Stairs, a Front Door, a Clock. Behind it: the Field Office on the west, a Crossing, the Cart Shed on the east. Then the Hearth Hall on the west, the Instruments and the Pantry on the east, and between them a room with four doors, in which is written, very small: Me, for now. H.L. At the back: the Parlour, a Passage, the Drawing Floor.` });
  svg.append(draw("rect", { class: "pal-p-night", x: 4, y: 4, width: 292, height: 364, rx: 4 }), draw("ellipse", { class: "pal-p-violet", cx: 150, cy: 172, rx: 140, ry: 162 }));
  for (const [name, c, r, w, h] of rooms) {
    svg.append(draw("rect", { class: "pal-p-shine", x: x(c) + 1.5, y: y(r, h) + 1.5, width: w * u - 3, height: h * u - 3 }));
    const [cx, cy] = [x(c) + (w * u) / 2, y(r, h) + (h * u) / 2];
    const up = h > w;
    const words = name === "A Front Door" ? ["A Front", "Door"] : [name];
    words.forEach((word, i) => {
      const label = text(up ? 0 : cx, up ? 3 : cy + 3 + (i - (words.length - 1) / 2) * 11, word, "is-small is-pale");
      if (up) label.setAttribute("transform", `translate(${cx} ${cy}) rotate(-90)`);
      svg.append(label);
    });
  }
  const [mx, my] = [x(2) + u / 2, y(2, 2) + u];
  svg.append(text(mx, my - 3, "Me,", "is-small is-hers"), text(mx, my + 8, "for now.", "is-small is-hers"), text(mx, my + 20, "H.L.", "is-small is-hers"));
  for (const d of [`M${mx - 7} ${y(2, 2)}h14`, `M${mx - 7} ${y(2, 2) + 2 * u}h14`, `M${x(2)} ${my + u / 2 - 7}v14`, `M${x(3)} ${my + u / 2 - 7}v14`]) svg.append(draw("path", { class: "pal-p-way", d }));
  svg.append(text(150, 342, "H. Lorne, 1924", "is-hand is-dim"));
  return svg;
}

// The survey in violet light: dark paper, pale marks, and one line that shines.
function struck() {
  const svg = draw("svg", { class: "pal-picture", viewBox: "0 0 300 372", role: "img", "aria-label": "Part of the survey's list of rooms, in violet light. Between Laboratory and Darkroom a ruled line shines, and under it can be read: XII." });
  svg.append(draw("rect", { class: "pal-p-night", x: 4, y: 4, width: 292, height: 364, rx: 4 }), draw("ellipse", { class: "pal-p-violet", cx: 150, cy: 186, rx: 138, ry: 160 }));
  for (const [y, words] of [[62, "Records Room"], [112, "Drawing Office"], [162, "Laboratory"], [264, "Darkroom"]]) { const t = text(150, y, words, "is-hand is-dim"); svg.append(t); }
  svg.append(text(150, 224, "XII", "is-under"));
  svg.append(draw("path", { class: "pal-p-shine", d: "M44 213Q150 208 256 212M47 215Q130 218 254 210" }));
  return svg;
}

// The north front at dusk, from outside: so east is on the left.
function north() {
  const svg = draw("svg", { class: "pal-picture", viewBox: "0 0 300 372", role: "img", "aria-label": "A photograph of a long, low brick building at dusk, with patches of old snow. There are two windows, well apart. The one at the right-hand end is dark. The other, nearer the middle, is lit, and someone is standing at it." });
  svg.append(draw("rect", { class: "pal-g-print", x: 4, y: 4, width: 292, height: 364, rx: 2 }), draw("rect", { class: "pal-g-sky", x: 18, y: 18, width: 264, height: 158 }), draw("rect", { class: "pal-g-ground", x: 18, y: 230, width: 264, height: 100 }));
  let courses = "";
  for (let y = 142; y < 230; y += 7) courses += `M18 ${y}H282`;
  svg.append(draw("rect", { class: "pal-g-wall", x: 18, y: 134, width: 264, height: 98 }), draw("path", { class: "pal-g-line", d: courses }), draw("path", { class: "pal-g-dark", d: "M18 134H282V126H18ZM206 126V92h16v34z" }));
  const window = (x, lit) => draw("g", {}, [draw("rect", { class: lit ? "pal-g-lit" : "pal-g-dark", x, y: 158, width: 30, height: 42 }), draw("path", { class: "pal-g-bar", d: `M${x + 10} 158v42M${x + 20} 158v42M${x} 174h30M${x - 3} 201h36` })]);
  svg.append(window(137, true), draw("path", { class: "pal-g-dark", d: "M143 200V191Q143 185 150 184H154Q161 185 161 191V200Z" }), draw("ellipse", { class: "pal-g-dark", cx: 152, cy: 178, rx: 4, ry: 5.2 }), draw("path", { class: "pal-g-dark", d: "M150 181h4v5h-4z" }), window(239, false));
  svg.append(draw("path", { class: "pal-g-glow", d: "M137 232h30l16 34h-62z" }), draw("path", { class: "pal-g-snow", d: "M18 246q30 -10 62 0t40 4q-50 10 -102 6zM170 262q40 -12 112 -4v18q-60 6 -112 -14zM40 298q50 -14 106 -2t70 10q-90 14 -176 -8zM18 126q60 -7 110 0zM236 126q24 -6 46 0z" }));
  return svg;
}

// What a sheet of blotting paper took from the Annexe's plan: the wrong way
// round, and only the rooms whose lines were wet. Column and row from the
// south-west of the paper: scripts/palimpsest-clues.mjs has the same cells.
function blotter() {
  const [u, left, top] = [48, 30, 40];
  const at = (c, r, w, h) => ({ x: left + c * u, y: top + (6 - r - h) * u, width: w * u, height: h * u });
  const svg = draw("svg", { class: "pal-picture", viewBox: "0 0 300 372", role: "img", "aria-label": "Stains on a sheet ruled five squares by six. Outlines without doors: one room of four squares in the top right corner. Below it, against the right-hand edge, a room two squares tall, with a small ring in its upper square. In the middle column, a room two squares tall, level with that one, and a single square under it. Another single square to the right of that. Between the two tall rooms is a gap as tall as they are. Along the top is some lettering that runs from right to left: Annexe." });
  svg.append(draw("rect", { class: "pal-p-sheet", x: 4, y: 4, width: 292, height: 364, rx: 2 }));
  let rule = "";
  for (let i = 0; i <= 5; i++) rule += `M${left + i * u} ${top}v${6 * u}`;
  for (let i = 0; i <= 6; i++) rule += `M${left} ${top + i * u}h${5 * u}`;
  svg.append(draw("path", { class: "pal-p-faint", d: rule }));
  for (const room of [[3, 4, 2, 2], [4, 2, 1, 2], [2, 2, 1, 2], [2, 1, 1, 1], [3, 1, 1, 1]]) svg.append(draw("rect", { class: "pal-p-room pal-p-blot", ...at(...room) }));
  svg.append(draw("circle", { class: "pal-p-line", cx: left + 4.5 * u, cy: top + 2.5 * u, r: 9 }), draw("circle", { class: "pal-p-line", cx: left + 4.5 * u, cy: top + 2.5 * u, r: 5 }));
  svg.append(draw("path", { class: "pal-p-stain", d: "M62 250q-26 -30 4 -62q34 -18 40 18q-4 46 -44 44zM96 92q16 -22 38 -4q8 22 -16 26q-24 0 -22 -22z" }));
  const words = text(0, 0, "ANNEXE", "is-title");
  words.setAttribute("transform", "translate(218 30) scale(-1 1)");
  svg.append(words);
  return svg;
}

// Five at supper, and a sixth place. Everyone faces us or sits side on; the
// empty place is the nearest.
function supper() {
  const svg = draw("svg", { class: "pal-picture", viewBox: "0 0 300 260", role: "img", "aria-label": "A photograph of five people at a long table under a lamp. Two windows are side by side behind them, and there is a third in the wall to their left. Six places are laid. The nearest has an empty chair, with the knife on the left and the fork on the right." });
  svg.append(draw("rect", { class: "pal-g-print", x: 4, y: 4, width: 292, height: 252, rx: 2 }), draw("rect", { class: "pal-g-wall", x: 16, y: 16, width: 268, height: 140 }), draw("path", { class: "pal-g-ground", d: "M16 156H284V244H16Z" }));
  svg.append(draw("path", { class: "pal-g-line", d: "M62 16V136L16 176M62 136H284" }));
  for (const x of [104, 178]) svg.append(draw("rect", { class: "pal-g-dark", x, y: 34, width: 42, height: 62 }), draw("path", { class: "pal-g-bar", d: `M${x + 14} 34v62M${x + 28} 34v62M${x} 58h42M${x - 3} 98h48` }));
  svg.append(draw("path", { class: "pal-g-dark", d: "M28 34L50 40V104L28 116Z" }), draw("path", { class: "pal-g-bar", d: "M39 37V110M28 62L50 66" }));
  svg.append(draw("path", { class: "pal-g-glow", d: "M150 40L84 176H232Z" }), draw("path", { class: "pal-g-bar", d: "M157 16V34M143 40q14 -14 28 0z" }));
  const person = (x, y, k = 1, more = "") => draw("path", { class: "pal-g-dark", d: `M${x} ${y}m${-8 * k} 0a${8 * k} ${9.5 * k} 0 1 1 ${16 * k} 0a${8 * k} ${9.5 * k} 0 1 1 ${-16 * k} 0M${x - 17 * k} ${y + 44 * k}q0 ${-32 * k} ${17 * k} ${-33 * k}q${17 * k} ${k} ${17 * k} ${33 * k}z${more}` });
  svg.append(person(156, 104, 0.9), person(96, 118), person(214, 118));
  svg.append(draw("path", { class: "pal-g-lit", d: "M104 146H208L250 218H62Z" }), draw("path", { class: "pal-g-line", d: "M104 146H208L250 218H62ZM62 218v14M250 218v14" }));
  svg.append(person(66, 142, 1.15), draw("g", { opacity: 0.6 }, [person(246, 142, 1.15), person(249, 142, 1.15)]));
  svg.append(draw("path", { class: "pal-g-snow", d: "M209 129l10 0l-5 9z" })); // a napkin
  const plate = (x, y, k) => draw("ellipse", { class: "pal-g-line", cx: x, cy: y, rx: 13 * k, ry: 5 * k });
  svg.append(plate(156, 153, 0.8), plate(118, 164, 0.9), plate(196, 164, 0.9), plate(98, 184, 1), plate(214, 184, 1), plate(156, 204, 1.2));
  svg.append(draw("path", { class: "pal-g-line", d: "M133 199v11M179 199v11M176 199v4h6v-4" }), draw("path", { class: "pal-g-dark", d: "M134 226h44v6h-44zM138 232h4v14h-4zM170 232h4v14h-4z" }));
  return svg;
}

export const PICTURES = { supper, blotter, survey: () => survey(), restored, brochure, struck, north, first };
