// SPOILERS. The small pictures engraved on brass and worked in thread: a boot, a hare, the moon. Each is
// drawn in a square 100 across, as what's solid, what's a line, and what's cut out of it again.
const round = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;
const rays = Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; const [x, y] = [Math.cos(a), Math.sin(a)]; const far = i % 2 ? 38 : 45; return `M${50 + x * 27} ${50 + y * 27}L${50 + x * far} ${50 + y * far}`; }).join("");
const spokes = Array.from({ length: 4 }, (_, i) => { const a = (i * Math.PI) / 4; const [x, y] = [Math.cos(a) * 32, Math.sin(a) * 32]; return `M${50 - x} ${50 - y}L${50 + x} ${50 + y}`; }).join("");
const points = Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2; const r = i % 2 ? 18 : 43; return `${i ? "L" : "M"}${50 + Math.cos(a) * r} ${53 + Math.sin(a) * r}`; }).join("");

export const EMBLEMS = {
  sun: { solid: round(50, 50, 20), line: rays },
  cat: { solid: "M30 12L40 22Q47 19 54 22L64 12L66 32Q66 42 58 47Q72 58 72 90L26 90Q24 58 36 47Q28 42 28 32Z", line: "M70 86Q92 86 88 64Q86 56 80 58", cut: `${round(40, 32, 2.6)}${round(54, 32, 2.6)}M44 39L50 39L47 42Z` },
  mouse: { solid: `M8 68Q18 46 36 46Q70 34 78 68Q78 74 70 74L16 74Q8 74 8 68Z${round(36, 42, 12)}`, line: "M76 70Q96 72 92 52Q90 42 80 44M30 74L28 80M62 74L64 80", cut: round(20, 62, 2.8) },
  boot: { solid: "M30 10L60 10L60 56Q86 60 88 76L88 82L28 82L32 50Z", line: "M26 88L90 88", cut: "M30 20L60 20L60 23L30 23ZM44 82L48 82L48 88L44 88Z" },
  crown: { solid: `M14 74L10 30L30 50L50 20L70 50L90 30L86 74Z${round(10, 27, 5)}${round(50, 17, 5)}${round(90, 27, 5)}`, line: "M15 84L85 84" },
  ship: { solid: "M10 66L90 66Q84 86 70 86L28 86Q16 84 10 66ZM46 14L46 58L18 58Q34 42 46 14ZM54 20L54 58L82 58Q72 36 54 20Z", line: "M50 8L50 66" },
  fish: { solid: "M8 50Q34 18 68 46L92 28L86 50L92 72L68 54Q34 82 8 50Z", line: "", cut: `${round(26, 46, 3.4)}M40 36Q48 50 40 64L44 64Q52 50 44 36Z` },
  star: { solid: `${points}Z`, line: "" },
  moon: { solid: "M64 10A42 42 0 1 0 64 90A34 34 0 1 1 64 10Z", line: "" },
  hare: { solid: "M42 8Q50 14 50 34Q62 38 62 48Q62 56 54 58Q78 62 78 90L30 90Q34 72 36 58Q26 52 30 42Q30 34 38 34Q34 18 42 8ZM56 8Q62 20 54 36L48 34Q50 16 56 8Z", line: "", cut: round(40, 45, 2.8) },
  anchor: { solid: "", line: `${round(50, 16, 7)}M50 23L50 86M34 36L66 36M16 58Q20 86 50 86Q80 86 84 58M10 66L16 56L24 64M76 64L84 56L90 66` },
  leaf: { solid: "M50 8Q88 40 50 80Q12 40 50 8Z", line: "M50 76L50 94", cut: "M48.6 24L51.4 24L51.4 78L48.6 78ZM50 44L62 34L63.4 36L51 48ZM50 44L38 34L36.6 36L49 48ZM50 60L64 48L65.4 50L51 64ZM50 60L36 48L34.6 50L49 64Z" },
  feather: { solid: "M84 10Q90 48 58 66Q44 76 30 74Q28 50 46 30Q62 14 84 10Z", line: "M34 70L14 92", cut: "M78 18L80 20L36 70L34 68ZM50 72L58 52L60 53L54 72Z" },
  pear: { solid: "M50 24Q62 24 62 40Q62 48 72 58Q84 90 50 90Q16 90 28 58Q38 48 38 40Q38 24 50 24Z", line: "M50 24Q50 14 58 8", cut: "" },
  cup: { solid: "M16 34L74 34Q74 74 54 76L36 76Q16 74 16 34Z", line: "M73 42Q92 42 88 56Q84 66 69 64M14 86L78 86" },
  candle: { solid: "M40 38L60 38L60 78L40 78ZM50 6Q62 22 50 32Q38 22 50 6Z", line: "M50 32L50 38M22 80L78 80Q74 92 62 92L38 92Q26 92 22 80M78 80Q92 80 88 70" },
  comb: { solid: "M10 26L90 26L90 44L10 44Z", line: Array.from({ length: 9 }, (_, i) => `M${14 + i * 9} 44L${14 + i * 9} 78`).join("") },
  heart: { solid: "M50 88Q8 58 10 34Q14 14 32 14Q44 14 50 28Q56 14 68 14Q86 14 90 34Q92 58 50 88Z", line: "" },
  wheel: { solid: round(50, 50, 8), line: `${round(50, 50, 38)}${spokes}` },
  umbrella: { solid: "M8 52Q12 14 50 14Q88 14 92 52Q84 44 74 52Q62 42 50 52Q38 42 26 52Q16 44 8 52Z", line: "M50 8L50 14M50 52L50 82Q50 92 41 92Q34 92 34 84" },
  egg: { solid: "M50 10Q78 34 78 60Q78 88 50 88Q22 88 22 60Q22 34 50 10Z", line: "", cut: "M24 52L34 60L44 50L54 60L64 50L76 60L76 64L64 55L54 65L44 55L34 65L24 57Z" },
  snail: { solid: "M8 82Q40 74 62 76Q78 74 76 54Q84 50 88 56Q92 82 74 88L12 88Z", line: `${round(42, 50, 26)}${round(44, 52, 12)}M84 54L82 38M88 56L94 42` },
  bee: { solid: "M26 58Q28 42 48 42Q74 42 80 58Q74 74 48 74Q28 74 26 58ZM20 58m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0Z", line: "M46 42Q28 20 44 14Q58 14 52 42M56 42Q62 16 76 20Q84 30 62 43M80 58L90 58M14 51L8 42", cut: "M44 42L49 42L49 74L44 74ZM58 43L63 44L63 72L58 73Z" },
  spoon: { solid: "M50 6Q68 8 68 28Q68 46 54 50L55 92L45 92L46 50Q32 46 32 28Q32 8 50 6Z", line: "", cut: "M42 18Q38 28 42 38L45 37Q42 28 45 19Z" },
  scissors: { solid: "M47 54L24 8Q36 12 54 50ZM53 54L76 8Q64 12 46 50Z", line: `M52 52L66 66M48 52L34 66${round(28, 76, 13)}${round(72, 76, 13)}` },
  tree: { solid: `${round(50, 30, 22)}${round(32, 44, 18)}${round(68, 44, 18)}M45 54L55 54L57 92L43 92Z`, line: "M28 92L72 92" },
  cloud: { solid: "M24 74Q8 72 10 56Q12 42 28 42Q34 20 56 22Q74 24 76 42Q94 44 92 60Q90 74 76 74Z", line: "" },
  kite: { solid: "M46 6L74 34L46 70L18 34Z", line: "M46 70Q58 78 48 84Q38 90 52 96M56 76L66 80M40 86L32 92", cut: "M44.8 8L47.2 8L47.2 68L44.8 68ZM20 33L72 33L72 35.4L20 35.4Z" },
  drum: { solid: "", line: "M14 40A36 12 0 1 0 86 40A36 12 0 1 0 14 40ZM14 40L14 74Q20 88 50 88Q80 88 86 74L86 40M14 46L32 84L50 52L68 84L86 46M60 28L84 8M44 28L20 8" },
  acorn: { solid: "M26 46L74 46Q74 76 50 92Q26 76 26 46ZM18 42Q20 22 50 22Q80 22 82 42Z", line: "M50 22Q50 12 58 8" },
  horseshoe: { solid: "M28 90L16 88Q6 12 50 10Q94 12 84 88L72 90L72 80Q82 30 50 28Q18 30 28 80Z", line: "", cut: `${round(20, 62, 2.2)}${round(21, 44, 2.2)}${round(31, 26, 2.2)}${round(80, 62, 2.2)}${round(79, 44, 2.2)}${round(69, 26, 2.2)}` },
};

// Draws one in the square at [x, y], `size` across. `cut` is what shows through the holes.
export function emblem(c, name, x, y, size, { ink = "#33240f", cut = "#d9b766", thick = 6 } = {}) {
  const { solid, line, cut: holes } = EMBLEMS[name];
  c.save();
  c.translate(x, y);
  c.scale(size / 100, size / 100);
  c.lineWidth = thick;
  c.lineCap = "round";
  c.lineJoin = "round";
  c.fillStyle = ink;
  c.strokeStyle = ink;
  if (solid) c.fill(new Path2D(solid));
  if (line) c.stroke(new Path2D(line));
  if (holes) { c.fillStyle = cut; c.fill(new Path2D(holes)); }
  c.restore();
}

// Three pieces of needlework, each a third of the same thing. `band` is the squares along the
// top, five to a row, `things` what's worked under them, and the crosses at the foot say which.
export const SAMPLERS = [
  { band: [".###.", "#...#", "#####"], things: ["sun", "cat", "mouse"] },
  { band: ["#...#", "#.#.#", "#.#.#"], things: ["boot", "crown", "ship"] },
  { band: ["#...#", "#####", ".###."], things: ["fish", "star", "moon"] },
];
// Draws one with its corner at [x, y], `w` wide and a third as high again. `verse` is its two
// lines, where there's the room to read them.
export function sampler(c, i, x, y, w, verse = null) {
  const { band, things } = SAMPLERS[i];
  const red = "#8a2f2a";
  const blue = "#2f4a66";
  c.save();
  c.translate(x, y);
  c.scale(w / 300, w / 300);
  c.fillStyle = "#e8dcc0";
  c.fillRect(0, 0, 300, 400);
  c.strokeStyle = "rgb(90 70 40 / 10%)";
  c.lineWidth = 1;
  c.beginPath();
  for (let k = 3; k < 400; k += 5) { c.moveTo(0, k); c.lineTo(300, k); if (k < 300) { c.moveTo(k, 0); c.lineTo(k, 400); } }
  c.stroke();
  // One stitch is a small cross.
  const stitch = (px, py, r, colour, thick = 2.4) => { c.strokeStyle = colour; c.lineWidth = thick; c.lineCap = "round"; c.beginPath(); c.moveTo(px - r, py - r); c.lineTo(px + r, py + r); c.moveTo(px + r, py - r); c.lineTo(px - r, py + r); c.stroke(); };
  for (let k = 0; k < 24; k++) for (const edge of [14, 386]) stitch(12 + k * 12, edge, 3.4, k % 2 ? blue : red);
  for (let k = 1; k < 31; k++) for (const edge of [12, 288]) stitch(edge, 14 + k * 12, 3.4, k % 2 ? red : blue);
  for (const [j, row] of band.entries()) for (const [k, v] of [...row].entries()) {
    const [px, py] = [66 + k * 36, 36 + j * 32];
    c.fillStyle = blue;
    c.strokeStyle = blue;
    c.lineWidth = 2;
    if (v === "#") c.fillRect(px, py, 24, 24); else c.strokeRect(px + 1, py + 1, 22, 22);
  }
  things.forEach((name, k) => emblem(c, name, 34 + k * 82, 150, 68, { ink: red, cut: "#e8dcc0", thick: 7 }));
  c.fillStyle = "#3a2d20";
  if (verse) { c.textAlign = "center"; verse.flatMap((text) => text).forEach((text, k) => { c.font = "italic 600 16px Georgia, 'Times New Roman', serif"; c.fillText(text, 150, 250 + k * 22); }); } else for (let k = 0; k < 4; k++) c.fillRect(50, 244 + k * 20, 200 - (k % 2) * 40, 3);
  for (let k = 0; k <= i; k++) stitch(150 + (k - i / 2) * 26, 344, 8, red, 4);
  c.restore();
}
