// Draws the Springworks art for Fold (app/fold/art/*.svg): gears whose teeth
// match machine-specs.js, a balance wheel with its hairspring, a mainspring
// barrel, a winding key and a grain tile. Run: node scripts/fold-art.mjs
import { writeFileSync } from "node:fs";
import { GEAR_SPECS, MODULE, pitchRadius, outerRadius, artHalf } from "../app/fold/machine-specs.js";

const OUT = new URL("../app/fold/art/", import.meta.url);
const f = (n) => Number(n.toFixed(2));
const pt = (r, a) => `${f(r * Math.cos(a))} ${f(r * Math.sin(a))}`;

const METALS = {
  brass: ["#fbe7a6", "#e0b85e", "#b98a36", "#6e4b1c"],
  copper: ["#f8c9a0", "#d98a55", "#a85a2e", "#5a2c14"],
  steel: ["#eef2f7", "#b8c2cf", "#7d8897", "#3a4250"],
  blued: ["#9fb7ff", "#4a67c9", "#2a3f8f", "#141f4a"],
};
function defs(id, metal) {
  const [hi, mid, low, dark] = METALS[metal];
  return `<defs>
<linearGradient id="${id}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${hi}"/><stop offset=".35" stop-color="${mid}"/><stop offset=".7" stop-color="${low}"/><stop offset="1" stop-color="${dark}"/></linearGradient>
<radialGradient id="${id}s" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/></radialGradient>
</defs>`;
}

// A tooth ring: trapezoid teeth with eased flanks (or club teeth for an
// escape wheel), as one closed path.
function teethPath(n, { club = false } = {}) {
  const rp = pitchRadius(n);
  const ro = outerRadius(n);
  const rr = rp - 1.25 * MODULE;
  const step = (2 * Math.PI) / n;
  let d = "";
  for (let i = 0; i < n; i++) {
    const a = i * step - Math.PI / 2;
    if (club) {
      // A ratchet-like club tooth: steep face, long back.
      d += `${i ? "L" : "M"}${pt(rr, a)}L${pt(ro, a + step * 0.12)}L${pt(ro, a + step * 0.3)}L${pt(rr + MODULE * 0.6, a + step * 0.72)}`;
      continue;
    }
    const pts = [[rr, -0.5], [rr, -0.3], [rp - 0.2 * MODULE, -0.22], [ro, -0.13], [ro, 0.13], [rp - 0.2 * MODULE, 0.22], [rr, 0.3]];
    d += pts.map(([r, k], j) => `${i || j ? "L" : "M"}${pt(r, a + k * step)}`).join("");
  }
  return `${d}Z`;
}

// Windows between the spokes: rounded annular sectors, cut out (evenodd).
function windows(n, spokes, rimIn, hub) {
  if (!spokes) return "";
  const gap = (2 * Math.PI) / spokes;
  const spokeW = Math.min(0.32, 9 / rimIn); // spoke half-width, in radians at the rim
  let d = "";
  for (let i = 0; i < spokes; i++) {
    const a0 = i * gap + spokeW - Math.PI / 2;
    const a1 = (i + 1) * gap - spokeW - Math.PI / 2;
    const hubA = (spokeW * rimIn) / hub;
    const b0 = i * gap + hubA - Math.PI / 2;
    const b1 = (i + 1) * gap - hubA - Math.PI / 2;
    const large = a1 - a0 > Math.PI ? 1 : 0;
    d += `M${pt(hub, b0)}L${pt(rimIn, a0)}A${f(rimIn)} ${f(rimIn)} 0 ${large} 1 ${pt(rimIn, a1)}L${pt(hub, b1)}A${f(hub)} ${f(hub)} 0 0 0 ${pt(hub, b0)}Z`;
  }
  return d;
}

const circle = (r) => `M${f(r)} 0A${f(r)} ${f(r)} 0 1 0 ${f(-r)} 0A${f(r)} ${f(r)} 0 1 0 ${f(r)} 0Z`;

function gear(id, { teeth, spokes, metal, club }) {
  const h = artHalf(teeth);
  const rp = pitchRadius(teeth);
  const rimIn = rp - 1.25 * MODULE - Math.max(5, teeth * 0.18);
  const hub = Math.max(7, rp * 0.2);
  const body = teethPath(teeth, { club }) + windows(teeth, spokes, rimIn, hub) + circle(Math.max(2.5, hub * 0.32));
  // Turning marks: fine concentric rings, as a lathe leaves them.
  const rings = Array.from({ length: Math.floor(rimIn / 6) }, (_, k) => `<circle r="${f(rimIn - k * 6)}" fill="none" stroke="#000" stroke-opacity=".06" stroke-width=".7"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-h} ${-h} ${h * 2} ${h * 2}">${defs(id, metal)}
<path d="${body}" fill="#000" fill-opacity=".45" fill-rule="evenodd" transform="translate(2.5 3.5)"/>
<path d="${body}" fill="url(#${id}m)" fill-rule="evenodd" stroke="#2a1a08" stroke-opacity=".55" stroke-width=".8"/>
${rings}
<circle r="${f(hub)}" fill="url(#${id}m)" stroke="#2a1a08" stroke-opacity=".5" stroke-width=".8"/>
<circle r="${f(hub * 0.62)}" fill="none" stroke="#000" stroke-opacity=".25" stroke-width="1.2"/>
${[0, 1, 2].map((k) => { const a = (k * 2 * Math.PI) / 3; return `<circle cx="${f(hub * 0.78 * Math.cos(a))}" cy="${f(hub * 0.78 * Math.sin(a))}" r="${f(Math.max(1.1, hub * 0.12))}" fill="#3a2a14"/>`; }).join("")}
<path d="${body}" fill="url(#${id}s)" fill-rule="evenodd"/>
</svg>
`;
}

// The balance wheel: a split bimetallic rim, three spokes, timing screws,
// and the hairspring coiled at its heart.
function balance() {
  const R = 60;
  const screws = Array.from({ length: 12 }, (_, k) => { const a = (k * Math.PI) / 6; return `<circle cx="${f((R + 3) * Math.cos(a))}" cy="${f((R + 3) * Math.sin(a))}" r="3.2" fill="url(#bm)" stroke="#2a1a08" stroke-width=".6"/>`; }).join("");
  const spokes = [0, 1, 2].map((k) => { const a = (k * 2 * Math.PI) / 3 - Math.PI / 2; return `<path d="M${pt(6, a - 0.5)}L${pt(R - 5, a - 0.07)}L${pt(R - 5, a + 0.07)}L${pt(6, a + 0.5)}Z" fill="url(#bm)" stroke="#2a1a08" stroke-opacity=".5" stroke-width=".6"/>`; }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-70 -70 140 140">${defs("b", "brass")}
<circle r="${R}" fill="none" stroke="#000" stroke-opacity=".4" stroke-width="9" transform="translate(2 3)"/>
<circle r="${R}" fill="none" stroke="url(#bm)" stroke-width="8"/>
<circle r="${R - 3.2}" fill="none" stroke="#7d8897" stroke-width="2"/>
${spokes}${screws}
<circle r="7" fill="url(#bm)" stroke="#2a1a08" stroke-width=".7"/><circle r="2.6" fill="#a01822"/><circle r="1" cx="-.8" cy="-.8" fill="#ff9aa0"/>
</svg>
`;
}

// An Archimedean spiral, blued steel: the hairspring, or a mainspring.
function spiral(turns, r0, r1, width) {
  const pts = [];
  const n = turns * 48;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const a = t * turns * 2 * Math.PI;
    pts.push(`${i ? "L" : "M"}${pt(r0 + (r1 - r0) * t, a)}`);
  }
  return `<path d="${pts.join("")}" fill="none" stroke="url(#sm)" stroke-width="${width}" stroke-linecap="round"/>`;
}

function hairspring() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-40 -40 80 80">${defs("s", "blued")}
${spiral(7, 4, 34, 1.3)}<circle r="4" fill="#3a4250"/>
</svg>
`;
}

function barrel() {
  const teeth = teethPath(72).replace(/M/, "M");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-${artHalf(72)} -${artHalf(72)} ${artHalf(72) * 2} ${artHalf(72) * 2}">${defs("k", "brass")}
<defs>${METALS.blued ? `<linearGradient id="sm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9fb7ff"/><stop offset=".5" stop-color="#3a55b4"/><stop offset="1" stop-color="#141f4a"/></linearGradient>` : ""}</defs>
<path d="${teeth}" fill="#000" fill-opacity=".45" transform="translate(2.5 3.5)"/>
<path d="${teeth}" fill="url(#km)" stroke="#2a1a08" stroke-opacity=".55" stroke-width=".8"/>
<circle r="${pitchRadius(72) - 9}" fill="#1b1410"/>
<g opacity=".95">${spiral(9, 18, pitchRadius(72) - 12, 2.6)}</g>
<circle r="16" fill="url(#km)" stroke="#2a1a08" stroke-width=".8"/>
<rect x="-6" y="-6" width="12" height="12" fill="#3a2a14" transform="rotate(45)"/>
<path d="${teeth}" fill="url(#ks)"/>
</svg>
`;
}

// The winding key, for the Run button.
function key() {
  // A clock key: a ring bow, a shaft, and the square socket that winds.
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#000" fill-rule="evenodd" d="M12 1.5a5.2 5.2 0 0 1 1.4 10.2V17h1.6v2h-1.6v3.5h-2.8V19H9v-2h1.6v-5.3A5.2 5.2 0 0 1 12 1.5Zm0 2.6a2.6 2.6 0 1 0 0 5.2 2.6 2.6 0 0 0 0-5.2Z"/></svg>
`;
}

// Grain: fractal noise, very faint, tiled over the plate.
function grain() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .55 0"/></filter><rect width="180" height="180" filter="url(#n)" opacity=".26"/></svg>
`;
}

const files = {};
for (const [id, spec] of Object.entries(GEAR_SPECS)) files[`gear-${id}.svg`] = gear(id[0], spec);
files["balance.svg"] = balance();
files["hairspring.svg"] = hairspring();
files["barrel.svg"] = barrel();
files["key.svg"] = key();
files["grain.svg"] = grain();
for (const [name, svg] of Object.entries(files)) writeFileSync(new URL(name, OUT), svg);
console.log(Object.keys(files).map((k) => `${k} ${files[k].length}b`).join("\n"));
