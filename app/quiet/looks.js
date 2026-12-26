// Three looks for the town, to choose from on the map screen. Each has a light
// for every part of town: how its water is painted, and how its houses, walls,
// towers, snow, river, rock face, dog and people out walking are drawn.
import { PALE } from "./art.js";

const mix = (a, b, t) => a + (b - a) * t;
const rgb = (r, g, b) => ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
const over = (o, c, t) => rgb(mix(o & 255, c[0], t), mix((o >> 8) & 255, c[1], t), mix((o >> 16) & 255, c[2], t));
const EMBER = [255, 157, 122];
const GOLD = [255, 222, 120];
const BLUE = [172, 176, 255];
const tinted = (colour) => (px, much) => { for (let i = 0; i < px.length; i++) if (much[i] > 0) px[i] = over(px[i], colour, much[i] * 0.8); };
const swell = tinted(GOLD);
const hush = tinted(BLUE);
// Which way the water leans there, for lighting it from the top left.
const lean = (h, i, wide) => { const by = 2 + 2 * wide; return i < by || i + by >= h.length ? 0 : h[i - by] - h[i + by]; };

// Snow: one drift, however many rounds it's made of, with flakes on it so that
// it isn't told by colour alone. `edge` is its rim and `much` how thick it lies.
const snowOf = ({ fill, edge, flake, much }) => (drifts) => {
  if (!drifts.length) return "";
  const rounds = (more) => drifts.map(([x, y, r]) => `<circle cx="${x * 100}" cy="${y * 100}" r="${r * 100 + more}"/>`).join("");
  return `<defs><pattern id="qh-flakes" width="58" height="50" patternUnits="userSpaceOnUse"><g fill="${flake}"><circle cx="9" cy="11" r="3.6"/><circle cx="37" cy="6" r="2.4"/><circle cx="25" cy="27" r="3"/><circle cx="50" cy="33" r="3.6"/><circle cx="12" cy="42" r="2.4"/></g></pattern></defs>
    <g opacity="${much}"><g fill="${edge}">${rounds(6)}</g><g fill="${fill}">${rounds(0)}</g></g><g fill="url(#qh-flakes)">${rounds(-3)}</g>`;
};
// Somebody out walking, seen from in front: a lamp in the hand if they're awake,
// and a nightcap and arms held out if they aren't.
const walkerOf = ({ coat, line, face, cap, shade }) => ({ asleep, heard }) => {
  const lamp = heard === false ? "#8d7a55" : "#ffd27a";
  return `<ellipse cx="2" cy="27" rx="20" ry="7" fill="${shade}" opacity=".5"/>${asleep ? "" : `<circle cx="17" cy="6" r="34" fill="${lamp}" opacity=".16"/><circle cx="17" cy="6" r="20" fill="${lamp}" opacity=".22"/>`}
    <path d="M-13 27L-8 -3Q0 -11 8 -3L13 27Z" fill="${coat}" stroke="${line}" stroke-width="3" stroke-linejoin="round"/>
    ${asleep ? `<path d="M-6 3H-23M6 3H23" stroke="${line}" stroke-width="6" stroke-linecap="round"/>` : `<path d="M7 1L17 -2" stroke="${line}" stroke-width="5" stroke-linecap="round"/><rect x="12" y="-1" width="10" height="14" rx="2" fill="${lamp}" stroke="${line}" stroke-width="2.5"/>`}
    <circle cy="-15" r="8.5" fill="${face}" stroke="${line}" stroke-width="2.5"/>${asleep ? `<path d="M-9 -17Q-6 -30 6 -28L17 -19L8 -17Z" fill="${cap}" stroke="${line}" stroke-width="2.5" stroke-linejoin="round"/>` : `<path d="M-14 -19H14M-8 -20V-30H8V-20Z" fill="${cap}" stroke="${line}" stroke-width="3" stroke-linejoin="round"/>`}`;
};

// The frozen river, along the very pieces that sound.js runs over: frost along the
// banks, and cracks in the ice so that it isn't told by colour alone.
const CRACKS = ["M-34 -6L-10 4L4 -9L30 -2M-10 4L-4 22M4 -9L10 -24", "M-26 10L-6 -2L14 6L34 -8M14 6L20 22", "M-18 -14L0 0L-12 18M0 0L26 5L36 18"];
const riverOf = ({ ice, frost, crack, much }) => (pieces, wide) => {
  const d = pieces.map(([x, y], i) => `${i ? "L" : "M"}${Math.round(x * 100)} ${Math.round(y * 100)}`).join("");
  const line = (colour, width) => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linejoin="round"/>`;
  const cracks = pieces.map(([x, y], i) => {
    if (i % 3 !== 1) return "";
    const [a, b] = [pieces[i - 1], pieces[i + 1] ?? pieces[i]];
    const [u, v] = [b[0] - a[0], b[1] - a[1]];
    const off = ((i % 2 ? 0.2 : -0.22) * wide) / Math.hypot(u, v);
    return `<path d="${CRACKS[i % CRACKS.length]}" transform="translate(${Math.round(x * 100 - v * off)} ${Math.round(y * 100 + u * off)}) rotate(${(i * 67) % 180})"/>`;
  }).join("");
  return `<g opacity="${much}">${line(frost, wide + 6)}${line(ice, wide - 12)}</g><g fill="none" stroke="${crack}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" opacity=".6">${cracks}</g>`;
};
// The river once the ice goes: open water with floes on it, turned every way.
const FLOES = ["M-20 -8L-4 -15L17 -9L21 6L3 14L-17 9Z", "M-14 -12L10 -13L19 3L4 12L-18 6Z", "M-22 -2L-8 -12L14 -10L20 2L8 11L-12 12Z"];
const thawOf = ({ water, bank, floe, line }) => (pieces, wide) => {
  const d = pieces.map(([x, y], i) => `${i ? "L" : "M"}${Math.round(x * 100)} ${Math.round(y * 100)}`).join("");
  const floes = pieces.map(([x, y], i) => {
    const [a, b] = [pieces[i - 1] ?? pieces[i], pieces[i + 1] ?? pieces[i]];
    const [u, v] = [b[0] - a[0], b[1] - a[1]];
    const off = (((i * 5) % 7) / 7 - 0.43) * 0.75 * wide / Math.hypot(u, v);
    return i % 2 ? `<path d="${FLOES[i % 3]}" transform="translate(${Math.round(x * 100 - v * off)} ${Math.round(y * 100 + u * off)}) rotate(${(i * 67) % 180}) scale(${0.7 + ((i * 3) % 4) / 8})"/>` : "";
  }).join("");
  return `<g fill="none" stroke-linejoin="round"><path d="${d}" stroke="${bank}" stroke-width="${wide + 5}"/><path d="${d}" stroke="${water}" stroke-width="${wide - 5}"/></g><g fill="${floe}" stroke="${line}" stroke-width="2.5" stroke-linejoin="round">${floes}</g>`;
};
// The rock face: broken along the side that looks on to the town, and in layers.
const cliffOf = ({ lit, dim, crack }) => ([x, y, w, h]) => {
  const tall = h > w;
  const [X, Y, A, B] = [x * 100, y * 100, w * 100, h * 100];
  const long = tall ? B : A;
  const n = Math.round(long / 45);
  const far = tall ? x > 0 : y > 0; // whether the town is on the near side of it
  // `u` runs along the face, and `v` out of it towards the town.
  const p = (u, v) => (tall ? `${far ? X + A - v : X + v} ${Y + u}` : `${X + u} ${far ? Y + B - v : Y + v}`);
  const front = Array.from({ length: n * 2 + 1 }, (_, i) => p((long * i) / (n * 2), i % 2 ? 42 + ((i * 7) % 4) : 50));
  const back = Array.from({ length: n + 1 }, (_, i) => p((long * i) / n, 24 + ((i * 11) % 9)));
  const block = (edge) => `M${p(0, 0)}L${edge.join("L")}L${p(long, 0)}Z`;
  const cracks = Array.from({ length: n }, (_, i) => `M${p((long * (i + 0.5)) / n, 27)}L${p((long * (i + 0.5)) / n + 9, 44)}`).join("");
  return `<path d="${block(front)}" fill="${lit}"/><path d="${block(back)}" fill="${dim}"/><path d="${cracks}" stroke="${crack}" stroke-width="4" stroke-linecap="round"/>`;
};
// The dog: curled up, or on her feet and barking, with the bark coming out.
const dogOf = ({ coat, line, ear, shade }) => (barks) => {
  const ink = `stroke="${line}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
  if (!barks) return `<ellipse cx="2" cy="20" rx="33" ry="8" fill="${shade}" opacity=".5"/><path d="M-28 12C-30 -8 -8 -16 8 -12C26 -8 31 6 26 16C20 23 -22 24 -28 12Z" fill="${coat}" ${ink}/><path d="M25 15C14 21 2 18 -3 13" fill="none" ${ink}/><path d="M-26 3C-22 -5 -8 -4 -4 4C-3 11 -10 16 -18 15C-25 14 -28 9 -26 3Z" fill="${coat}" ${ink}/><path d="M-13 -2C-6 -5 -2 1 -5 9C-10 9 -13 4 -13 -2Z" fill="${ear}" ${ink}/><path d="M-22 7H-17" ${ink}/>`;
  return `<ellipse cx="4" cy="26" rx="32" ry="7" fill="${shade}" opacity=".5"/><path d="M22 -7L32 -22L38 -18L29 -1Z" fill="${coat}" ${ink}/><path d="M-12 -8H22Q30 -6 29 4L30 25H21L19 10H1L0 25H-9L-11 6Z" fill="${coat}" ${ink}/><path d="M-6 -4L-12 6L-31 2L-22 -3L-34 -9L-21 -23L-6 -22Z" fill="${coat}" ${ink}/><path d="M-11 -23Q-1 -23 0 -8L-9 -10Z" fill="${ear}" ${ink}/><circle cx="-19" cy="-14" r="2.4" fill="${line}"/><path d="M-41 -12L-52 -18M-42 -3H-55M-41 6L-52 12" fill="none" stroke="${PALE}" stroke-width="5" stroke-linecap="round"/>`;
};
// The second clock, with a flat top and a square face.
const secondOf = ({ wall, side, face, ink, shade }) => `<ellipse cx="4" cy="38" rx="34" ry="9" fill="${shade}" opacity=".5"/><path d="M-26 38V-36H-15V-28H-6V-36H6V-28H15V-36H26V38Z" fill="${wall}"/><path d="M12 38V-28H15V-36H26V38Z" fill="${side}"/><rect x="-17" y="-18" width="34" height="34" fill="${face}" stroke="${ink}" stroke-width="3.5"/><path d="M0 -12V-1L-8 5" stroke="${ink}" stroke-width="4" fill="none" stroke-linecap="round"/>`;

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
    swell,
    hush,
  };
}
const SHADE = "#0b2228";
const DARK = "#0f2a30";
const paperArt = {
  snow: snowOf({ fill: "#cfe0e8", edge: "#8fb0c2", flake: "#ffffff", much: 0.42 }),
  walker: walkerOf({ coat: "#c97a63", line: DARK, face: "#f0dcc0", cap: "#8d4c3e", shade: SHADE }),
  river: riverOf({ ice: "#8cc3d2", frost: "#e6f4f4", crack: "#eef8f8", much: 0.45 }),
  thaw: thawOf({ water: "#17414f", bank: "#dfeeee", floe: "#e6f4f4", line: "#8cb4be" }),
  cliff: cliffOf({ lit: "#b7a98c", dim: "#85785f", crack: "#5b5142" }),
  dog: dogOf({ coat: "#f0dcc0", line: DARK, ear: "#a65a4a", shade: SHADE }),
  second: secondOf({ wall: "#d9b877", side: "#b8935a", face: DARK, ink: PALE, shade: SHADE }),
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
      const lamps = [[...town.clock, 1.5, 0.5], ...(town.second ? [[...town.second, 1.3, 0.45]] : []), ...town.houses.flatMap(({ place, asleep, out, walk }) => (asleep || out || walk ? [] : [[place[0], place[1] + 0.15, 1.05, 0.62]]))];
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
    swell,
    hush,
  };
}
const lampArt = ({ lit, dim, face, tile }) => ({
  snow: snowOf({ fill: "#b9cbe6", edge: "#6d83ab", flake: "#f4f8ff", much: 0.4 }),
  walker: walkerOf({ coat: "#6b5a86", line: "#141a2e", face: "#e8cda6", cap: "#3c3358", shade: "#04070f" }),
  river: riverOf({ ice: "#6f9cc8", frost: "#d6e6f8", crack: "#e2effc", much: 0.42 }),
  thaw: thawOf({ water: "#0a1a33", bank: "#7f9cc4", floe: "#c3d6ee", line: "#5b7299" }),
  cliff: cliffOf({ lit: "#8f8c98", dim: "#5d5b6b", crack: "#34323f" }),
  dog: dogOf({ coat: "#d9b98c", line: "#141a2e", ear: "#7d5548", shade: "#04070f" }),
  second: secondOf({ wall: "#b58f78", side: "#8c6b5b", face: "#fff3cf", ink: "#2b2438", shade: "#04070f" }),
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
  snow: snowOf({ fill: ink, edge: ink, flake: "#ffffff", much: 0.17 }),
  walker: walkerOf({ coat: ground, line: ink, face: ground, cap: ink, shade: ground }),
  river: riverOf({ ice: ink, frost: "#ffffff", crack: ink, much: 0.24 }),
  thaw: thawOf({ water: ground, bank: ink, floe: ink, line: ground }),
  cliff: cliffOf({ lit: ink, dim: ground, crack: ground }),
  dog: dogOf({ coat: ground, line: ink, ear: ink, shade: ground }),
  second: `<path d="M-26 38V-36H-15V-28H-6V-36H6V-28H15V-36H26V38Z" fill="${ink}" stroke="${ground}" stroke-width="9" paint-order="stroke"/><rect x="-17" y="-18" width="34" height="34" fill="${ground}"/><path d="M0 -12V-1L-8 5" stroke="${ink}" stroke-width="4" fill="none" stroke-linecap="round"/>`,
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

const engraving = (ground, ink, dim) => ({ lines: { ground, ink, dim, calm: "#ff9d7a", swell: "#ffde78", hush: "#acb0ff" }, art: engravedArt(ground, ink) });

// ---------- The looks, each with a light for a part of town ----------
export const LOOKS = [
  {
    id: "lamplight", name: "Lamplight",
    light: {
      "high-street": { paint: lamplit({ far: [24, 36, 62], near: [36, 44, 66], lamp: [246, 178, 92], crest: [214, 226, 240] }), art: lampArt({ lit: "#a5786c", dim: "#75525a", face: "#41303f", tile: "#4c3642" }) },
      "church-row": { paint: lamplit({ far: [30, 30, 66], near: [44, 42, 78], lamp: [226, 196, 150], crest: [220, 216, 246] }), art: lampArt({ lit: "#8f8aa6", dim: "#625d7e", face: "#383453", tile: "#46415f" }) },
      "the-lanes": { paint: lamplit({ far: [18, 40, 46], near: [30, 54, 56], lamp: [238, 184, 104], crest: [212, 232, 222] }), art: lampArt({ lit: "#8a8a6c", dim: "#5f654f", face: "#2f3a37", tile: "#3f4a42" }) },
      midwinter: { paint: lamplit({ far: [28, 44, 78], near: [48, 66, 104], lamp: [240, 206, 156], crest: [230, 240, 252] }), art: lampArt({ lit: "#a9b6cc", dim: "#6c7b9a", face: "#39466a", tile: "#4d5b7e" }) },
      "the-waterside": { paint: lamplit({ far: [16, 38, 60], near: [28, 54, 74], lamp: [236, 200, 132], crest: [210, 236, 240] }), art: lampArt({ lit: "#7f98a0", dim: "#566e7a", face: "#2b3d4a", tile: "#3b505e" }) },
      "the-far-bank": { paint: lamplit({ far: [38, 30, 54], near: [58, 44, 64], lamp: [248, 186, 110], crest: [238, 224, 236] }), art: lampArt({ lit: "#a08a84", dim: "#6f5e64", face: "#3f3442", tile: "#524450" }) },
      "the-thaw": { paint: lamplit({ far: [44, 48, 68], near: [70, 70, 86], lamp: [250, 214, 164], crest: [246, 236, 224] }), art: lampArt({ lit: "#9a9298", dim: "#6b6672", face: "#3d3a49", tile: "#504d5d" }), flood: { tint: [30, 62, 98, 205], foam: [214, 230, 244, 235] } },
      "the-square": { paint: lamplit({ far: [22, 42, 56], near: [52, 66, 74], lamp: [250, 206, 136], crest: [236, 240, 220] }), art: lampArt({ lit: "#a99a78", dim: "#766a56", face: "#403a35", tile: "#544c42" }) },
    },
  },
  {
    id: "paper", name: "Cut paper",
    light: {
      "high-street": { paint: paper([12, 40, 48], [44, 95, 102], [232, 240, 222]), art: paperArt },
      "church-row": { paint: paper([24, 32, 62], [66, 84, 128], [230, 234, 240]), art: paperArt },
      "the-lanes": { paint: paper([34, 34, 24], [92, 100, 70], [240, 238, 214]), art: paperArt },
      midwinter: { paint: paper([22, 42, 70], [78, 116, 154], [242, 247, 250]), art: paperArt },
      "the-waterside": { paint: paper([10, 44, 56], [46, 104, 122], [230, 244, 240]), art: paperArt },
      "the-far-bank": { paint: paper([46, 28, 48], [112, 84, 108], [246, 236, 228]), art: paperArt },
      "the-thaw": { paint: paper([44, 52, 62], [108, 118, 126], [248, 242, 228]), art: paperArt, flood: { tint: [23, 65, 79, 215], foam: [240, 247, 246, 255] } },
      "the-square": { paint: paper([26, 46, 34], [78, 118, 98], [246, 246, 222]), art: paperArt },
    },
  },
  {
    id: "engraved", name: "Engraved",
    light: {
      "high-street": engraving("#1b2030", "#efe2c4", "#77766f"),
      "church-row": engraving("#1a2138", "#d5e2ee", "#68748c"),
      "the-lanes": engraving("#1a2822", "#e3e8cc", "#6f7c69"),
      midwinter: engraving("#16243d", "#e9f2fc", "#6a7f9e"),
      "the-waterside": engraving("#122a36", "#dceff0", "#62808c"),
      "the-far-bank": engraving("#2a1f30", "#f3e2da", "#85707f"),
      "the-thaw": { ...engraving("#25282e", "#f0ece2", "#7d7e82"), flood: { tint: [240, 236, 226, 200], foam: [255, 255, 255, 255], rows: true } },
      "the-square": engraving("#28251d", "#f6ecd0", "#837a63"),
    },
  },
];
export const lookOf = (id) => LOOKS.find((l) => l.id === id) ?? LOOKS[0];
