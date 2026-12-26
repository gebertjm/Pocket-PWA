// Three looks for the town, for the owner to choose between. Each has a light
// for every part of town: how its water is painted, and how its houses, walls
// and towers are drawn. The one that's chosen stays, and the others go.
import { PALE } from "./art.js";

const mix = (a, b, t) => a + (b - a) * t;
const rgb = (r, g, b) => ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
const over = (o, c, t) => rgb(mix(o & 255, c[0], t), mix((o >> 8) & 255, c[1], t), mix((o >> 16) & 255, c[2], t));
const EMBER = [255, 157, 122];
// Which way the water leans there, for lighting it from the top left.
const lean = (h, i, wide) => { const by = 2 + 2 * wide; return i < by || i + by >= h.length ? 0 : h[i - by] - h[i + by]; };

// ---------- Cut paper: flat shapes on still water, as in the samples ----------
function paper(low, mid, top) {
  const ramp = Uint32Array.from({ length: 1025 }, (_, i) => {
    const v = (i - 512) / 512;
    const to = v < 0 ? low : top;
    return rgb(...mid.map((c, k) => mix(c, to[k], Math.abs(v))));
  });
  const ink = (v) => ramp[Math.max(0, Math.min(1024, (v * 512 + 512) | 0))];
  return {
    plan(px, h, calm) { for (let i = 0; i < px.length; i++) px[i] = calm[i] > 0 ? over(ink(h[i]), EMBER, calm[i] * 0.78) : ink(h[i]); },
    frame(px, h, wide) { for (let i = 0; i < px.length; i++) px[i] = ink(h[i] * 0.5 - lean(h, i, wide) * 0.55); },
    after(px, loud) { for (let i = 0; i < px.length; i++) px[i] = ink(-0.62 + loud[i] * 0.95); },
  };
}
const SHADE = "#0b2228";
const DARK = "#0f2a30";
const paperArt = {
  wallShade: ([x, y, w, h]) => `<rect x="${x * 100 + 7}" y="${y * 100 + 9}" width="${w * 100}" height="${h * 100}" fill="${SHADE}" opacity=".55"/>`,
  wall([x, y, w, h]) {
    const [X, Y, A, B] = [x * 100, y * 100, w * 100, h * 100];
    const wide = A > B;
    let s = `<rect x="${X}" y="${Y}" width="${A}" height="${B}" fill="#a65a4a"/><rect x="${X}" y="${Y}" width="${wide ? A : A / 2}" height="${wide ? B / 2 : B}" fill="#c97a63"/>`;
    for (let q = 38; q < (wide ? A : B) - 14; q += 46) {
      s += wide ? `<rect x="${X + q}" y="${Y + B * 0.3}" width="12" height="14" fill="#5d2f28"/>` : `<rect x="${X + A * 0.3}" y="${Y + q}" width="14" height="12" fill="#5d2f28"/>`;
    }
    return s;
  },
  tower(line) {
    const box = "M-22 34V-14L0 -40L22 -14V34Z";
    return `<path d="${box}" fill="${SHADE}" opacity=".5" transform="translate(5 6)"/><path d="${box}" fill="${line ? DARK : "#23505a"}" stroke="${line ?? "#8fb1af"}" stroke-width="${line ? 4.5 : 3}"${line ? "" : ' stroke-dasharray="7 6"'}/>`;
  },
  clock: `<path d="M-27 40V-22L0 -56L27 -22V40Z" fill="${SHADE}" opacity=".5" transform="translate(6 7)"/><path d="M-27 40V-22L0 -56L27 -22V40Z" fill="${PALE}"/><circle cy="2" r="19" fill="${DARK}"/><path d="M0 -11V2L8 8" stroke="${PALE}" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  house({ asleep, out, heard }) {
    const light = out ? "#24393f" : heard ? (asleep ? "#ffe9a8" : "#e8a53a") : asleep ? "#14262a" : heard === false ? "#5b6b68" : "#8a9a8f";
    return `<g${out ? ' opacity=".45"' : ""}><path d="M-25 26V-6L0 -29L25 -6V26Z" fill="${SHADE}" opacity=".5" transform="translate(5 6)"/>
      <rect x="-21" y="-8" width="42" height="34" fill="${asleep || out ? "#64818a" : "#dfe6d3"}"/><path d="M-28 -4L0 -31L28 -4Z" fill="${asleep || out ? "#13262b" : "#8d4c3e"}"/>
      <rect x="-9" y="2" width="18" height="15" fill="${light}"/></g>`;
  },
};

// ---------- Lamplight: roofs, stone and warm windows, under a night sky ----------
const TROUGH = [4, 8, 20];
function lamplit({ far, near, lamp, crest }) {
  let ground = new Uint32Array(0);
  return {
    // The ground is dark, with a pool of light round the clock and every lit window.
    light(town, wide, tall) {
      const lamps = [[...town.clock, 1.5, 0.5], ...town.houses.flatMap(({ place, asleep, out }) => (asleep || out ? [] : [[place[0], place[1] + 0.15, 1.05, 0.62]]))];
      const glow = new Float32Array(wide * tall);
      const step = wide / 7; // pixels to a step
      for (const [a, b, r, much] of lamps) {
        for (let y = Math.max(0, Math.floor((b - r) * step)); y < Math.min(tall, (b + r) * step); y++) {
          for (let x = Math.max(0, Math.floor((a - r) * step)); x < Math.min(wide, (a + r) * step); x++) {
            const d = Math.sqrt(((x + 0.5) / step - a) ** 2 + (((y + 0.5) / step - b) * 1.12) ** 2) / r;
            if (d < 1) glow[y * wide + x] = Math.max(glow[y * wide + x], much * (1 - d) * Math.sqrt(1 - d));
          }
        }
      }
      ground = new Uint32Array(wide * tall);
      for (let y = 0; y < tall; y++) {
        // Cobbles: courses of stones, each a little lighter or darker.
        const down = (y + 0.5) / tall;
        const row = Math.floor(down * 81);
        for (let x = 0; x < wide; x++) {
          const stone = Math.floor(((x + 0.5) / wide) * 49 + (row % 2) / 2);
          const grain = (((stone * 73 + row * 179) % 23) / 23 - 0.5) * 7;
          const g = glow[y * wide + x];
          ground[y * wide + x] = rgb(mix(mix(far[0], near[0], down) + grain, lamp[0], g), mix(mix(far[1], near[1], down) + grain, lamp[1], g), mix(mix(far[2], near[2], down) + grain, lamp[2], g));
        }
      }
    },
    plan(px, h, calm) {
      for (let i = 0; i < px.length; i++) {
        const v = h[i];
        const o = v > 0 ? over(ground[i], crest, v * 1.5) : v < 0 ? over(ground[i], TROUGH, -v * 1.6) : ground[i];
        px[i] = calm[i] > 0 ? over(o, EMBER, calm[i] * 0.74) : o;
      }
    },
    frame(px, h, wide) {
      for (let i = 0; i < px.length; i++) {
        const v = h[i] * 0.42 - lean(h, i, wide) * 0.62;
        px[i] = v === 0 ? ground[i] : v > 0 ? over(ground[i], crest, Math.min(0.92, v)) : over(ground[i], TROUGH, Math.min(0.85, -v * 1.15));
      }
    },
    after(px, loud) { for (let i = 0; i < px.length; i++) px[i] = loud[i] > 0.5 ? over(ground[i], crest, (loud[i] - 0.5) * 0.56) : over(ground[i], TROUGH, (0.5 - loud[i]) * 1.1); },
  };
}
const lampArt = ({ lit, dim, face, tile }) => ({
  wallShade: ([x, y, w, h]) => `<rect x="${x * 100 + 6}" y="${y * 100 + 12}" width="${w * 100 + 4}" height="${h * 100 + 6}" rx="3" fill="#04070f" opacity=".5"/>`,
  // A terrace from above and a little in front: a roof of two slopes, and the
  // front wall under it.
  wall([x, y, w, h]) {
    const [X, Y, A, B] = [x * 100, y * 100, w * 100, h * 100];
    const wide = A > B;
    const roof = B - 13;
    let s = `<rect x="${X}" y="${Y}" width="${A}" height="${B}" fill="${face}"/>`;
    s += wide ? `<rect x="${X}" y="${Y}" width="${A}" height="${roof}" fill="${dim}"/><rect x="${X}" y="${Y}" width="${A}" height="${roof * 0.45}" fill="${lit}"/>`
      : `<rect x="${X}" y="${Y}" width="${A}" height="${roof}" fill="${dim}"/><rect x="${X}" y="${Y}" width="${A * 0.45}" height="${roof}" fill="${lit}"/>`;
    let d = "";
    if (wide) { for (const k of [0.23, 0.63, 0.82]) d += `M${X} ${Y + roof * k}H${X + A}`; for (let q = 25; q < A; q += 50) d += `M${X + q} ${Y}V${Y + roof}`; } else { for (let q = 14; q < roof; q += 14) d += `M${X} ${Y + q}H${X + A}`; }
    s += `<path d="${d}" stroke="${tile}" stroke-width="2" opacity=".55" fill="none"/>`;
    s += wide ? `<path d="M${X} ${Y + roof * 0.45}H${X + A}" stroke="${tile}" stroke-width="3.5"/>` : `<path d="M${X + A * 0.45} ${Y}V${Y + roof}" stroke="${tile}" stroke-width="3.5"/>`;
    for (let q = 30; q < (wide ? A : roof) - 16; q += 75) {
      const [cx, cy] = wide ? [X + q, Y + roof * 0.45] : [X + A * 0.45, Y + q];
      s += `<path d="M${cx - 6} ${cy + 4}V${cy - 15}H${cx + 6}V${cy + 4}Z" fill="${face}"/><path d="M${cx - 8} ${cy - 15}H${cx + 8}" stroke="${lit}" stroke-width="4"/>`;
    }
    return s;
  },
  tower(line) {
    return `<ellipse cx="4" cy="36" rx="30" ry="9" fill="#04070f" opacity=".5"/>
      <path d="M-20 36V-12H20V36Z" fill="${line ? "#131a2e" : "#333f5e"}" stroke="${line ?? "#8a97b8"}" stroke-width="${line ? 4 : 2.5}"${line ? "" : ' stroke-dasharray="7 6"'}/>
      <path d="M-27 -10L0 -44L27 -10Z" fill="${line ? "#2b3556" : "#3f4b6d"}" stroke="${line ?? "#8a97b8"}" stroke-width="${line ? 4 : 2.5}" stroke-linejoin="round"/>`;
  },
  clock: `<ellipse cx="5" cy="42" rx="37" ry="11" fill="#04070f" opacity=".5"/><path d="M-24 42V-24H24V42Z" fill="#c9bfa6"/><path d="M8 42V-24H24V42Z" fill="#a89b82"/><path d="M-31 -22L0 -62L31 -22Z" fill="#59506a"/><path d="M0 -62L31 -22H8Z" fill="#453d57"/>
    <circle cy="3" r="20" fill="#fff3cf"/><circle cy="3" r="20" fill="none" stroke="#5a4f3d" stroke-width="3.5"/><path d="M0 -10V3L8 9" stroke="#2b2438" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  house({ asleep, out, heard }) {
    const dark = asleep || out;
    const glass = heard && !out ? "#ffe9a8" : dark ? "#131b33" : heard === false ? "#8d7a55" : "#ffd27a";
    return `<g${out ? ' opacity=".42"' : ""}><ellipse cx="4" cy="27" rx="32" ry="8" fill="#04070f" opacity=".5"/>
      <path d="M-22 27V-6H22V27Z" fill="${dark ? "#56668c" : "#cbb08c"}"/><path d="M9 27V-6H22V27Z" fill="${dark ? "#44527a" : "#a98d6c"}"/>
      <path d="M10 -16V-34H18V-10Z" fill="${dark ? "#33405f" : "#7d5548"}"/>
      <path d="M-29 -4L-14 -29H14L29 -4Z" fill="${dark ? "#26304f" : "#8c4a3c"}"/><path d="M-22 -14H22M-25 -9H25" stroke="${dark ? "#36426a" : "#a96150"}" stroke-width="2"/>
      <rect x="-15" y="3" width="16" height="15" fill="${glass}"/><path d="M-7 3V18M-15 10H1" stroke="${dark ? "#2a3557" : "#8a5a3a"}" stroke-width="2"/><path d="M8 27V9H16V27Z" fill="${dark ? "#26304f" : "#6d4434"}"/></g>`;
  },
});

// ---------- Engraved: a night cut in lines, and sound that lifts them ----------
const engravedArt = (ground, ink) => ({
  defs: `<defs><pattern id="qh-hatch" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="11" height="11" fill="${ground}"/><rect width="5" height="11" fill="${ink}"/></pattern></defs>`,
  wallShade: () => "",
  wall: ([x, y, w, h]) => `<rect x="${x * 100}" y="${y * 100}" width="${w * 100}" height="${h * 100}" fill="url(#qh-hatch)" stroke="${ground}" stroke-width="12" paint-order="stroke"/><rect x="${x * 100 + 2}" y="${y * 100 + 2}" width="${w * 100 - 4}" height="${h * 100 - 4}" fill="none" stroke="${ink}" stroke-width="4"/>`,
  tower: (line) => `<path d="M-22 34V-14L0 -40L22 -14V34Z" fill="${ground}" stroke="${ground}" stroke-width="16"/><path d="M-22 34V-14L0 -40L22 -14V34Z" fill="${ground}" stroke="${line ?? ink}" stroke-width="${line ? 5 : 3.5}"${line ? "" : ' stroke-dasharray="9 6"'}/>`,
  clock: `<path d="M-27 40V-22L0 -56L27 -22V40Z" fill="${ink}" stroke="${ground}" stroke-width="9" paint-order="stroke"/><path d="M-27 -22H27M-27 30H27" stroke="${ground}" stroke-width="3"/><circle cy="3" r="19" fill="${ground}"/><path d="M0 -9V3L8 9" stroke="${ink}" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  house({ asleep, out, heard }) {
    const dark = asleep || out;
    const shape = "M-24 26V-6L0 -30L24 -6V26Z";
    const glass = heard && !out ? "#ffd27a" : dark ? ground : heard === false ? "#7c8296" : ground;
    return `<g${out ? ' opacity=".4"' : ""}><path d="${shape}" fill="${ground}" stroke="${ground}" stroke-width="16"/><path d="${shape}" fill="${dark ? ground : ink}" stroke="${ink}" stroke-width="4"/>
      ${dark ? `<path d="M-14 -14L14 14M-22 -2L6 26M-22 14L-10 26M2 -22L22 -2" stroke="${ink}" stroke-width="2" opacity=".55"/>` : ""}<rect x="-9" y="2" width="18" height="15" fill="${glass}" stroke="${ink}" stroke-width="${dark ? 3 : 0}"/></g>`;
  },
});

// ---------- The looks, each with a light for a part of town ----------
export const LOOKS = [
  {
    id: "lamplight", name: "Lamplight",
    light: {
      "high-street": { paint: lamplit({ far: [24, 36, 62], near: [36, 44, 66], lamp: [246, 178, 92], crest: [214, 226, 240] }), art: lampArt({ lit: "#a5786c", dim: "#75525a", face: "#41303f", tile: "#4c3642" }) },
      "church-row": { paint: lamplit({ far: [30, 30, 66], near: [44, 42, 78], lamp: [226, 196, 150], crest: [220, 216, 246] }), art: lampArt({ lit: "#8f8aa6", dim: "#625d7e", face: "#383453", tile: "#46415f" }) },
    },
  },
  {
    id: "paper", name: "Cut paper",
    light: {
      "high-street": { paint: paper([12, 40, 48], [44, 95, 102], [232, 240, 222]), art: paperArt },
      "church-row": { paint: paper([24, 32, 62], [66, 84, 128], [230, 234, 240]), art: paperArt },
    },
  },
  {
    id: "engraved", name: "Engraved",
    light: {
      "high-street": { lines: { ground: "#1b2030", ink: "#efe2c4", dim: "#77766f", calm: "#ff9d7a" }, art: engravedArt("#1b2030", "#efe2c4") },
      "church-row": { lines: { ground: "#1a2138", ink: "#d5e2ee", dim: "#68748c", calm: "#ff9d7a" }, art: engravedArt("#1a2138", "#d5e2ee") },
    },
  },
];
export const lookOf = (id) => LOOKS.find((l) => l.id === id) ?? LOOKS[0];
