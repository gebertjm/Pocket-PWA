// Every surface in the house, painted once as the game opens: wood, paper, tile, brick.
// Each is a square that repeats. The fourth channel is how polished it is, so a seam between
// two boards doesn't shine.
import { EMBLEMS, emblem, sampler } from "./emblems.js";

export const SIDE = 512;
export const PAINT = Object.freeze(Object.fromEntries(["plain", "boards", "parquet", "checker", "stripe", "flowers", "tiles", "brick", "stone", "rug", "books", "picture", "wood", "setts", "slate", "cloth", "dial", "leaves", "keys", "score", "clock", "damask", "street", "globe", "linen", "sprigs", "stars", "portraits", "plan", "flags", "chalk", "plates", "samplers"].map((name, i) => [name, i])));
export const PAINTS = Object.keys(PAINT).length;

function dice(seed) {
  let s = seed;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const S = SIDE;
const grey = (v, a = 1) => `rgb(${v} ${v} ${v} / ${a})`;
const shiny = (v) => grey(Math.round(v * 255));

// Draws the same thing wherever it would stick out past an edge and come in at the other.
function wrap(c, x, y, r, draw) {
  for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) {
    if (x + dx + r < 0 || x + dx - r > S || y + dy + r < 0 || y + dy - r > S) continue;
    c.save();
    c.translate(x + dx, y + dy);
    draw(c);
    c.restore();
  }
}
// Soft blotches, lighter and darker, so that nothing looks new.
function worn(c, roll, much, n = 60, big = 110) {
  for (let i = 0; i < n; i++) {
    const r = 20 + roll() * big;
    const dark = roll() < 0.5;
    wrap(c, roll() * S, roll() * S, r, (k) => {
      const g = k.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, grey(dark ? 0 : 255, much * roll()));
      g.addColorStop(1, grey(dark ? 0 : 255, 0));
      k.fillStyle = g;
      k.fillRect(-r, -r, 2 * r, 2 * r);
    });
  }
}
// Fine lines along a board.
function grain(c, roll, x, y, w, h, n, dark = 0.16) {
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  for (let i = 0; i < n; i++) {
    const at = y + roll() * h;
    const bend = (roll() - 0.5) * 9;
    c.strokeStyle = roll() < 0.72 ? `rgb(40 18 4 / ${roll() * dark})` : `rgb(255 224 170 / ${roll() * dark * 0.7})`;
    c.lineWidth = 0.6 + roll() * 1.6;
    c.beginPath();
    c.moveTo(x, at);
    c.bezierCurveTo(x + w * 0.3, at + bend, x + w * 0.7, at - bend, x + w, at);
    c.stroke();
  }
  c.restore();
}
function sprig(c, size, leaf, bloom, roll) {
  c.strokeStyle = leaf;
  c.fillStyle = leaf;
  c.lineWidth = size * 0.045;
  c.beginPath();
  c.moveTo(0, size * 0.5);
  c.bezierCurveTo(size * 0.25, size * 0.2, -size * 0.25, -size * 0.1, 0, -size * 0.34);
  c.stroke();
  for (const [y, side] of [[0.34, 1], [0.2, -1], [0.05, 1], [-0.1, -1]]) {
    c.save();
    c.translate(side * size * 0.03, y * size);
    c.rotate(side * (0.75 + roll() * 0.2));
    c.beginPath();
    c.ellipse(0, -size * 0.14, size * 0.055, size * 0.15, 0, 0, 7);
    c.fill();
    c.restore();
  }
  c.fillStyle = bloom;
  for (let i = 0; i < 6; i++) {
    c.beginPath();
    c.ellipse(Math.cos(i * 1.047) * size * 0.085, -size * 0.38 + Math.sin(i * 1.047) * size * 0.085, size * 0.075, size * 0.06, i * 1.047, 0, 7);
    c.fill();
  }
  c.fillStyle = "rgb(255 236 190 / 90%)";
  c.beginPath();
  c.arc(0, -size * 0.38, size * 0.04, 0, 7);
  c.fill();
}
const ROMAN = ["I", "II", "III"];

// Each gets a painting canvas `c`, and another, `g`, for how polished it is.
const PAINTERS = {
  plain(c, g, roll) { c.fillStyle = "#f4f1ea"; c.fillRect(0, 0, S, S); worn(c, roll, 0.05, 90, 90); g.fillStyle = shiny(0.5); g.fillRect(0, 0, S, S); },
  boards(c, g, roll) {
    const n = 5;
    const h = S / n;
    g.fillStyle = shiny(0.9);
    g.fillRect(0, 0, S, S);
    for (let i = 0; i < n; i++) {
      const cut = roll() * S;
      for (const [x, w] of [[cut, S], [cut - S, S]]) {
        c.fillStyle = `hsl(${27 + roll() * 7} ${32 + roll() * 10}% ${47 + roll() * 11}%)`;
        c.fillRect(x, i * h, w, h);
        grain(c, roll, x, i * h, w, h, 46);
        c.fillStyle = "rgb(20 8 2 / 75%)";
        c.fillRect(x, i * h, 2.5, h);
        g.fillStyle = shiny(0.15);
        g.fillRect(x - 1, i * h, 4, h);
      }
      c.fillStyle = "rgb(20 8 2 / 80%)";
      c.fillRect(0, i * h, S, 3);
      c.fillStyle = "rgb(255 220 170 / 16%)";
      c.fillRect(0, i * h + 3, S, 2);
      g.fillStyle = shiny(0.15);
      g.fillRect(0, i * h - 1, S, 5);
    }
    worn(c, roll, 0.1);
    worn(g, roll, 0.3);
  },
  // Herringbone: a zigzag of blocks, four of them to a repeat.
  parquet(c, g, roll) {
    const w = S / 8;
    const len = w * 4;
    g.fillStyle = shiny(0.95);
    g.fillRect(0, 0, S, S);
    for (let k = -8; k < 24; k++) for (let m = -3; m < 4; m++) for (const flat of [true, false]) {
      const x = k * w + m * 8 * w + (flat ? 0 : len);
      const y = k * w + (flat ? 0 : -len + w);
      const [bw, bh] = flat ? [len, w] : [w, len];
      if (x + bw < 0 || x > S || y + bh < 0 || y > S) continue;
      const near = dice((((k % 8) + 8) % 8) * 31 + (flat ? 7 : 901));
      c.fillStyle = `hsl(${24 + near() * 9} ${42 + near() * 14}% ${30 + near() * 13}%)`;
      c.fillRect(x, y, bw, bh);
      c.save();
      c.translate(x, y);
      if (!flat) { c.rotate(Math.PI / 2); c.translate(0, -w); }
      grain(c, near, 0, 0, len, w, 16, 0.22);
      c.restore();
      c.strokeStyle = "rgb(18 7 2 / 65%)";
      c.lineWidth = 2;
      c.strokeRect(x, y, bw, bh);
      g.strokeStyle = shiny(0.2);
      g.lineWidth = 2;
      g.strokeRect(x, y, bw, bh);
    }
    worn(c, roll, 0.08, 40);
  },
  checker(c, g, roll) {
    const n = 4;
    const w = S / n;
    g.fillStyle = shiny(1);
    g.fillRect(0, 0, S, S);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const dark = (i + j) % 2;
      const v = (dark ? 38 : 222) + roll() * 10;
      c.fillStyle = `rgb(${v} ${v * (dark ? 1.02 : 0.975)} ${v * (dark ? 1.08 : 0.9)})`;
      c.fillRect(i * w, j * w, w, w);
      c.strokeStyle = `rgb(${dark ? "150 150 150" : "90 80 70"} / 12%)`;
      c.lineWidth = 1.5;
      for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(i * w + roll() * w, j * w); c.bezierCurveTo(i * w + roll() * w, j * w + w * 0.4, i * w + roll() * w, j * w + w * 0.6, i * w + roll() * w, j * w + w); c.stroke(); }
      c.strokeStyle = "rgb(90 82 72 / 90%)";
      c.lineWidth = 3;
      c.strokeRect(i * w, j * w, w, w);
      g.strokeStyle = shiny(0.2);
      g.lineWidth = 4;
      g.strokeRect(i * w, j * w, w, w);
    }
    worn(c, roll, 0.07);
  },
  stripe(c, g, roll) {
    const n = 8;
    for (let i = 0; i < n; i++) {
      c.fillStyle = i % 2 ? "#ffffff" : "#dfe6e2";
      c.fillRect((i * S) / n, 0, S / n, S);
      c.fillStyle = "rgb(255 246 214 / 80%)";
      c.fillRect((i * S) / n - 1.5, 0, 3, S);
    }
    worn(c, roll, 0.05);
    g.fillStyle = shiny(0.4);
    g.fillRect(0, 0, S, S);
  },
  flowers(c, g, roll) {
    c.fillStyle = "#6d3a4b";
    c.fillRect(0, 0, S, S);
    const spots = [[0.25, 0.25, 1, 0], [0.75, 0.75, 1, 0.2], [0.75, 0.25, 0.72, -0.5], [0.25, 0.75, 0.72, 0.6]];
    for (const [x, y, size, lean] of spots) wrap(c, x * S, y * S, 150, (k) => { k.rotate(lean); sprig(k, 205 * size, "#35232c", "#d98f77", dice(x * 97 + y)); });
    for (let i = 0; i < 46; i++) wrap(c, roll() * S, roll() * S, 6, (k) => { k.fillStyle = roll() < 0.5 ? "rgb(222 160 120 / 55%)" : "rgb(45 22 32 / 60%)"; k.beginPath(); k.arc(0, 0, 2 + roll() * 3, 0, 7); k.fill(); });
    worn(c, roll, 0.07);
    g.fillStyle = shiny(0.35);
    g.fillRect(0, 0, S, S);
  },
  tiles(c, g, roll) {
    const rows = 8;
    const h = S / rows;
    const w = S / 4;
    c.fillStyle = "#b8b09f";
    c.fillRect(0, 0, S, S);
    g.fillStyle = shiny(0.1);
    g.fillRect(0, 0, S, S);
    for (let j = 0; j < rows; j++) for (let i = -1; i < 4; i++) {
      const x = i * w + (j % 2 ? w / 2 : 0);
      const near = dice(((i + 4) % 4) * 17 + j * 131);
      const v = 226 + near() * 20;
      const paint = c.createLinearGradient(0, j * h, 0, (j + 1) * h);
      paint.addColorStop(0, `rgb(${v + 8} ${v + 4} ${v - 8})`);
      paint.addColorStop(1, `rgb(${v - 8} ${v - 12} ${v - 26})`);
      c.fillStyle = paint;
      c.beginPath();
      c.roundRect(x + 2, j * h + 2, w - 4, h - 4, 5);
      c.fill();
      g.fillStyle = shiny(1);
      g.fillRect(x + 4, j * h + 4, w - 8, h - 8);
    }
    worn(c, roll, 0.05);
  },
  brick(c, g, roll) {
    const rows = 12;
    const h = S / rows;
    const w = S / 4;
    c.fillStyle = "#8d8272";
    c.fillRect(0, 0, S, S);
    g.fillStyle = shiny(0.1);
    g.fillRect(0, 0, S, S);
    for (let j = 0; j < rows; j++) for (let i = -1; i < 4; i++) {
      const x = i * w + (j % 2 ? w / 2 : 0);
      const near = dice(((i + 4) % 4) * 29 + j * 71 + 5);
      const old = near();
      c.fillStyle = old < 0.1 ? `hsl(${16 + near() * 10} 20% ${33 + near() * 6}%)` : `hsl(${15 + near() * 13} ${24 + near() * 14}% ${38 + near() * 15}%)`;
      c.beginPath();
      c.roundRect(x + 2.5, j * h + 2.5, w - 5, h - 5, 3);
      c.fill();
      c.fillStyle = "rgb(255 230 200 / 10%)";
      c.fillRect(x + 4, j * h + 3, w - 8, 3);
      c.fillStyle = "rgb(20 8 4 / 22%)";
      c.fillRect(x + 4, j * h + h - 7, w - 8, 4);
    }
    worn(c, roll, 0.05, 80, 40);
  },
  stone(c, g, roll) {
    c.fillStyle = "#cfc6b4";
    c.fillRect(0, 0, S, S);
    worn(c, roll, 0.13, 130, 80);
    for (let i = 0; i < 900; i++) { c.fillStyle = grey(roll() < 0.6 ? 60 : 255, 0.05 + roll() * 0.08); c.fillRect(roll() * S, roll() * S, 1 + roll() * 2, 1 + roll() * 2); }
    g.fillStyle = shiny(0.2);
    g.fillRect(0, 0, S, S);
  },
  rug(c, g, roll) {
    const bands = [["#5c1f26", 0], ["#c69a58", 14], ["#27344c", 20], ["#c69a58", 64], ["#7a2a2c", 70], ["#d9b777", 84], ["#8e3431", 88]];
    for (const [paint, at] of bands) { c.fillStyle = paint; c.fillRect(at, at, S - at * 2, S - at * 2); }
    const star = (x, y, r, a, b) => { for (const [size, paint, turned] of [[r, a, 0], [r * 0.66, b, 0.785], [r * 0.34, a, 0]]) { c.save(); c.translate(x, y); c.rotate(turned); c.fillStyle = paint; c.beginPath(); for (let i = 0; i < 16; i++) { const k = i % 2 ? size * 0.66 : size; c.lineTo(Math.cos((i * Math.PI) / 8) * k, Math.sin((i * Math.PI) / 8) * k); } c.fill(); c.restore(); } };
    for (let i = 0; i < 11; i++) { const at = 42 + (i * (S - 84)) / 10; for (const [x, y] of [[at, 42], [at, S - 42], [42, at], [S - 42, at]]) star(x, y, 15, "#d9b777", "#8e3431"); }
    star(S / 2, S / 2, 118, "#27344c", "#d9b777");
    star(S / 2, S / 2, 58, "#7a2a2c", "#e7cf9c");
    for (const x of [140, S - 140]) for (const y of [140, S - 140]) star(x, y, 46, "#27344c", "#d9b777");
    for (let y = 0; y < S; y += 2) { c.fillStyle = `rgb(${roll() < 0.5 ? "0 0 0" : "255 240 210"} / ${0.03 + roll() * 0.09})`; c.fillRect(0, y, S, 2); }
    worn(c, roll, 0.14);
    g.fillStyle = shiny(0.05);
    g.fillRect(0, 0, S, S);
  },
  // Four shelves of spines, with what's behind them dark.
  books(c, g, roll) {
    c.fillStyle = "#150c07";
    c.fillRect(0, 0, S, S);
    g.fillStyle = shiny(0.1);
    g.fillRect(0, 0, S, S);
    const hues = [[6, 42, 26], [24, 44, 27], [145, 26, 20], [212, 32, 23], [36, 38, 40], [350, 32, 20], [42, 26, 58], [175, 22, 24], [18, 20, 17]];
    for (let row = 0; row < 4; row++) {
      const base = ((row + 1) * S) / 4;
      for (let x = 2; x < S - 8;) {
        const wide = Math.min(9 + roll() * 21, S - 2 - x);
        const tall = 84 + roll() * 34;
        const [hue, sat, light] = hues[Math.floor(roll() * hues.length)];
        if (roll() < 0.045) { x += 16 + roll() * 20; continue; }
        const paint = c.createLinearGradient(x, 0, x + wide, 0);
        paint.addColorStop(0, `hsl(${hue} ${sat}% ${light * 0.55}%)`);
        paint.addColorStop(0.35, `hsl(${hue} ${sat}% ${light * 1.25}%)`);
        paint.addColorStop(1, `hsl(${hue} ${sat}% ${light * 0.6}%)`);
        c.fillStyle = paint;
        c.fillRect(x, base - tall, wide - 1, tall);
        g.fillStyle = shiny(0.55);
        g.fillRect(x, base - tall, wide - 1, tall);
        c.fillStyle = `rgb(222 184 104 / ${0.35 + roll() * 0.55})`;
        for (const at of [0.1, 0.16, 0.84]) if (roll() < 0.8) c.fillRect(x + 1, base - tall + tall * at, wide - 3, 2);
        if (wide > 15) c.fillRect(x + wide * 0.25, base - tall * 0.72, wide * 0.5, 9 + roll() * 20);
        x += wide;
      }
    }
  },
  // A tall house on a square, at night.
  picture(c, g, roll) {
    const sky = c.createLinearGradient(0, 0, 0, S);
    sky.addColorStop(0, "#40608a");
    sky.addColorStop(0.55, "#a79fb4");
    sky.addColorStop(0.8, "#f0b380");
    c.fillStyle = sky;
    c.fillRect(0, 0, S, S);
    c.fillStyle = "#e9dcc0";
    c.beginPath();
    c.arc(372, 120, 26, 0, 7);
    c.fill();
    c.fillStyle = "#56546a";
    for (let x = 0; x < S; x += 46) c.fillRect(x, 330 - roll() * 70, 48, S);
    c.fillStyle = "#2f2f42";
    c.fillRect(190, 96, 128, 420);
    c.beginPath();
    c.moveTo(180, 98);
    c.lineTo(254, 46);
    c.lineTo(328, 98);
    c.fill();
    for (let j = 0; j < 9; j++) for (let i = 0; i < 5; i++) { c.fillStyle = (j * 5 + i) % 11 === 4 ? "#ffd57d" : "#5c6685"; c.fillRect(202 + i * 22, 112 + j * 36, 13, 21); }
    c.fillStyle = "#4b4548";
    c.fillRect(0, 452, S, 80);
    worn(c, roll, 0.12);
    for (let i = 0; i < 500; i++) { c.fillStyle = grey(roll() * 255, 0.05); c.fillRect(roll() * S, roll() * S, 10 + roll() * 20, 2); }
    g.fillStyle = shiny(0.6);
    g.fillRect(0, 0, S, S);
  },
  wood(c, g, roll) { c.fillStyle = "#d8c3a4"; c.fillRect(0, 0, S, S); grain(c, roll, 0, 0, S, S, 330, 0.3); worn(c, roll, 0.1); g.fillStyle = shiny(1); g.fillRect(0, 0, S, S); worn(g, roll, 0.25); },
  setts(c, g, roll) {
    const n = 8;
    const w = S / n;
    c.fillStyle = "#33302e";
    c.fillRect(0, 0, S, S);
    g.fillStyle = shiny(0.5);
    g.fillRect(0, 0, S, S);
    for (let j = 0; j < n; j++) for (let i = -1; i < n; i++) {
      const near = dice(((i + n) % n) * 13 + j * 53 + 2);
      const v = 92 + near() * 44;
      c.fillStyle = `rgb(${v} ${v * 0.97} ${v * 0.93})`;
      c.beginPath();
      c.roundRect(i * w + (j % 2 ? w / 2 : 0) + 3, j * w + 3, w - 6, w - 6, 12);
      c.fill();
      g.fillStyle = shiny(0.75 + near() * 0.25);
      g.fillRect(i * w + (j % 2 ? w / 2 : 0) + 7, j * w + 7, w - 14, w - 14);
    }
    worn(c, roll, 0.16);
  },
  slate(c, g, roll) {
    const rows = 8;
    const h = S / rows;
    const w = S / 6;
    g.fillStyle = shiny(0.5);
    g.fillRect(0, 0, S, S);
    for (let j = 0; j < rows; j++) for (let i = -1; i < 6; i++) {
      const near = dice(((i + 6) % 6) * 41 + j * 19 + 9);
      const v = 66 + near() * 30;
      const x = i * w + (j % 2 ? w / 2 : 0);
      c.fillStyle = `rgb(${v * 0.92} ${v} ${v * 1.14})`;
      c.fillRect(x, j * h, w, h);
      c.fillStyle = "rgb(0 0 0 / 45%)";
      c.fillRect(x, j * h, 2.5, h);
      c.fillRect(x, j * h + h - 5, w, 5);
    }
    worn(c, roll, 0.14);
  },
  cloth(c, g, roll) {
    c.fillStyle = "#f2ece0";
    c.fillRect(0, 0, S, S);
    for (let i = 0; i < S; i += 4) { c.fillStyle = grey(roll() < 0.5 ? 0 : 255, 0.04 + roll() * 0.06); c.fillRect(0, i, S, 2); c.fillRect(i, 0, 2, S); }
    worn(c, roll, 0.05);
    g.fillStyle = shiny(0.02);
    g.fillRect(0, 0, S, S);
  },
  // The plate by the door: three marks for the pointer to stop at.
  dial(c, g, roll) {
    c.fillStyle = "#e9c987";
    c.fillRect(0, 0, S, S);
    for (let i = 0; i < 260; i++) { c.strokeStyle = grey(roll() < 0.5 ? 0 : 255, roll() * 0.09); c.beginPath(); c.arc(S / 2, S / 2, roll() * 360, 0, 7); c.stroke(); }
    c.strokeStyle = "#4d3112";
    c.lineWidth = 7;
    c.beginPath();
    c.arc(S / 2, S / 2, 232, 0, 7);
    c.stroke();
    c.fillStyle = "#3a230b";
    c.font = "800 84px Georgia, 'Times New Roman', serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    ROMAN.forEach((text, i) => {
      const a = -Math.PI / 2 + (i - 1) * 1.05;
      c.fillText(text, S / 2 + Math.cos(a) * 172, S / 2 + Math.sin(a) * 172);
    });
    for (let i = -6; i <= 6; i++) { const a = -Math.PI / 2 + (i * 1.05) / 3; if (Math.abs(a + Math.PI / 2) > 1.5) continue; c.lineWidth = i % 3 ? 3 : 7; c.beginPath(); c.moveTo(S / 2 + Math.cos(a) * 212, S / 2 + Math.sin(a) * 212); c.lineTo(S / 2 + Math.cos(a) * 226, S / 2 + Math.sin(a) * 226); c.stroke(); }
    g.fillStyle = shiny(1);
    g.fillRect(0, 0, S, S);
  },
  leaves(c, g, roll) {
    c.fillStyle = "#31402a";
    c.fillRect(0, 0, S, S);
    for (let i = 0; i < 1500; i++) wrap(c, roll() * S, roll() * S, 16, (k) => { k.rotate(roll() * 7); k.fillStyle = `hsl(${74 + roll() * 44} ${24 + roll() * 18}% ${14 + roll() * 27}%)`; k.beginPath(); k.ellipse(0, 0, 4 + roll() * 5, 9 + roll() * 6, 0, 0, 7); k.fill(); });
    g.fillStyle = shiny(0.25);
    g.fillRect(0, 0, S, S);
  },
  keys(c, g) {
    c.fillStyle = "#f3ecdc";
    c.fillRect(0, 0, S, S);
    const n = 28;
    const w = S / n;
    for (let i = 0; i < n; i++) { c.fillStyle = "#6f6558"; c.fillRect(i * w, 0, 1.6, S); }
    c.fillStyle = "#14100f";
    for (let i = 0; i < n; i++) if (![2, 6].includes(i % 7)) c.fillRect((i + 0.7) * w, S * 0.38, w * 0.6, S * 0.62);
    g.fillStyle = shiny(1);
    g.fillRect(0, 0, S, S);
  },
  score(c, g, roll) {
    c.fillStyle = "#efe5cd";
    c.fillRect(0, 0, S, S);
    c.fillStyle = "#2b2420";
    for (let row = 0; row < 7; row++) {
      const y = 52 + row * 62;
      for (let i = 0; i < 5; i++) c.fillRect(34, y + i * 7, S - 68, 1.3);
      for (let x = 62; x < S - 60; x += 15 + roll() * 20) { const at = y + Math.floor(roll() * 8) * 3.5; c.beginPath(); c.ellipse(x, at, 5, 3.8, -0.4, 0, 7); c.fill(); c.fillRect(x + 3.6, at - 24, 1.6, 24); }
    }
    g.fillStyle = shiny(0.1);
    g.fillRect(0, 0, S, S);
  },
  clock(c, g) {
    c.fillStyle = "#f4ead2";
    c.fillRect(0, 0, S, S);
    c.strokeStyle = "#2a1c12";
    c.lineWidth = 6;
    for (const r of [236, 190]) { c.beginPath(); c.arc(S / 2, S / 2, r, 0, 7); c.stroke(); }
    c.fillStyle = "#2a1c12";
    c.font = "800 62px Georgia, 'Times New Roman', serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"].forEach((text, i) => { c.save(); c.translate(S / 2, S / 2); c.rotate((i * Math.PI) / 6); c.fillText(text, 0, -150); c.restore(); });
    for (let i = 0; i < 60; i++) { c.save(); c.translate(S / 2, S / 2); c.rotate((i * Math.PI) / 30); c.fillRect(i % 5 ? -1.5 : -4, -232, i % 5 ? 3 : 8, 40); c.restore(); }
    g.fillStyle = shiny(0.7);
    g.fillRect(0, 0, S, S);
  },
  damask(c, g, roll) {
    c.fillStyle = "#3f6355";
    c.fillRect(0, 0, S, S);
    g.fillStyle = shiny(0.25);
    g.fillRect(0, 0, S, S);
    const leaf = (k, paint) => {
      k.fillStyle = paint;
      for (const side of [-1, 1]) {
        k.beginPath();
        k.moveTo(0, 104);
        k.bezierCurveTo(side * 92, 62, side * 78, -20, side * 22, -46);
        k.bezierCurveTo(side * 54, -8, side * 42, 44, 0, 66);
        k.fill();
        k.beginPath();
        k.moveTo(0, 30);
        k.bezierCurveTo(side * 44, 0, side * 36, -52, 0, -104);
        k.fill();
        k.beginPath();
        k.ellipse(side * 78, -62, 13, 26, side * 0.6, 0, 7);
        k.fill();
      }
    };
    for (const [x, y] of [[0.25, 0.25], [0.75, 0.75], [0.75, 0.25], [0.25, 0.75]]) {
      const big = x === y;
      wrap(c, x * S, y * S, 130, (k) => { k.scale(big ? 1 : 0.56, big ? 1 : 0.56); leaf(k, big ? "#55806e" : "#345448"); });
      wrap(g, x * S, y * S, 130, (k) => { k.scale(big ? 1 : 0.56, big ? 1 : 0.56); leaf(k, shiny(0.7)); });
    }
    worn(c, roll, 0.06);
  },
  // The houses along the square, a few windows to a repeat.
  street(c, g, roll) {
    c.fillStyle = "#8a7768";
    c.fillRect(0, 0, S, S);
    worn(c, roll, 0.14, 90);
    g.fillStyle = shiny(0.1);
    g.fillRect(0, 0, S, S);
    for (let j = 0; j < 4; j++) {
      c.fillStyle = "#a99885";
      c.fillRect(0, j * 128 + 118, S, 9);
      for (let i = 0; i < 4; i++) {
        const x = i * 128 + 36;
        const y = j * 128 + 24;
        c.fillStyle = "#b5a590";
        c.fillRect(x - 7, y - 9, 70, 92);
        c.fillStyle = "#20242c";
        c.fillRect(x, y, 56, 78);
        c.fillStyle = `rgb(150 140 126 / ${0.2 + roll() * 0.5})`;
        c.fillRect(x, y, 56, roll() * 50);
        c.fillStyle = "#c4b6a2";
        c.fillRect(x + 26, y, 4, 78);
        c.fillRect(x, y + 36, 56, 4);
        g.fillStyle = shiny(0.9);
        g.fillRect(x, y, 56, 78);
      }
    }
  },
  globe(c, g, roll) {
    c.fillStyle = "#4f7f88";
    c.fillRect(0, 0, S, S);
    for (let k = 0; k < 9; k++) {
      const [x, y] = [roll() * S, 110 + roll() * 290];
      wrap(c, x, y, 130, (q) => { q.fillStyle = k % 3 ? "#c9ad6d" : "#b98a56"; q.beginPath(); for (let i = 0; i < 18; i++) { const r = 34 + roll() * 62; q.lineTo(Math.cos(i * 0.349) * r, Math.sin(i * 0.349) * r * 0.8); } q.fill(); });
    }
    c.strokeStyle = "rgb(40 30 16 / 34%)";
    c.lineWidth = 1.5;
    for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo((i * S) / 12, 0); c.lineTo((i * S) / 12, S); c.moveTo(0, (i * S) / 12); c.lineTo(S, (i * S) / 12); c.stroke(); }
    g.fillStyle = shiny(0.9);
    g.fillRect(0, 0, S, S);
  },
  linen(c, g, roll) {
    c.fillStyle = "#efe7d6"; c.fillRect(0, 0, S, S);
    g.fillStyle = shiny(0.1); g.fillRect(0, 0, S, S);
    // Folded edges, one on another.
    for (let y = 0; y < S; y += 32) { c.fillStyle = `rgb(${90 + roll() * 40} ${74 + roll() * 30} 58 / .34)`; c.fillRect(0, y, S, 4); c.fillStyle = "rgb(255 255 255 / .35)"; c.fillRect(0, y + 5, S, 6); }
    for (let i = 0; i < 260; i++) { c.fillStyle = `rgb(120 100 80 / ${0.03 + roll() * 0.05})`; c.fillRect(roll() * S, 0, 1 + roll() * 2, S); }
  },
  sprigs(c, g, roll) {
    c.fillStyle = "#f2e8dc"; c.fillRect(0, 0, S, S);
    g.fillStyle = shiny(0.3); g.fillRect(0, 0, S, S);
    const step = S / 4;
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const [x, y] = [(i + (j % 2 ? 0.75 : 0.25)) * step, (j + 0.5) * step];
      wrap(c, x, y, 50, (k) => {
        k.rotate((i + j) % 2 ? 0.35 : -0.35);
        k.strokeStyle = "#6f8060"; k.lineWidth = 3; k.beginPath(); k.moveTo(0, 34); k.quadraticCurveTo(5, 8, 0, -12); k.stroke();
        k.fillStyle = "#7d9169"; for (const s of [-1, 1]) { k.beginPath(); k.ellipse(s * 11, 14, 11, 5, s * -0.6, 0, 7); k.fill(); }
        k.fillStyle = "#b9596a"; for (let n = 0; n < 5; n++) { const a = n * 1.257; k.beginPath(); k.arc(Math.cos(a) * 9, -18 + Math.sin(a) * 9, 7.5, 0, 7); k.fill(); }
        k.fillStyle = "#f0cf84"; k.beginPath(); k.arc(0, -18, 5, 0, 7); k.fill();
      });
    }
    worn(c, roll, 0.05);
  },
  stars(c, g, roll) {
    c.fillStyle = "#3d5a78"; c.fillRect(0, 0, S, S);
    g.fillStyle = shiny(0.2); g.fillRect(0, 0, S, S);
    const star = (k, r) => { k.beginPath(); for (let n = 0; n < 10; n++) { const a = (n * Math.PI) / 5 - Math.PI / 2; const q = n % 2 ? r * 0.44 : r; k.lineTo(Math.cos(a) * q, Math.sin(a) * q); } k.fill(); };
    for (const [n, size, tint] of [[9, 23, "#f0d9a0"], [16, 11, "#d9c9a4"], [30, 4, "#b9c6d0"]]) for (let i = 0; i < n; i++) { const [x, y, a] = [((i * 0.618) % 1) * S, ((i + roll() * 0.3) / n) * S, roll() * 1.2]; wrap(c, x, y, 30, (k) => { k.rotate(a); k.fillStyle = tint; star(k, size); }); wrap(g, x, y, 30, (k) => { k.rotate(a); k.fillStyle = shiny(0.9); star(k, size); }); }
    worn(c, roll, 0.05);
  },
  // Four faces, for frames: each has a quarter of it.
  portraits(c, g, roll) {
    g.fillStyle = shiny(0.5); g.fillRect(0, 0, S, S);
    const q = S / 2;
    [["#3a2c22", "#c99a78", "#241a14", "#31424a"], ["#2b3a34", "#d8ab86", "#8d8378", "#5b2a2a"], ["#4a3a2a", "#b98562", "#1c1512", "#8a6a34"], ["#26303a", "#e0b694", "#6b3f22", "#3f5a48"]].forEach(([back, skin, hair, coat], n) => {
      c.save(); c.translate((n % 2) * q, Math.floor(n / 2) * q); c.beginPath(); c.rect(0, 0, q, q); c.clip();
      const wash = c.createRadialGradient(q * 0.4, q * 0.35, 10, q / 2, q / 2, q * 0.8); wash.addColorStop(0, back); wash.addColorStop(1, "#100c0a"); c.fillStyle = wash; c.fillRect(0, 0, q, q);
      c.fillStyle = coat; c.beginPath(); c.ellipse(q / 2, q * 1.06, q * 0.42, q * 0.42, 0, 0, 7); c.fill();
      c.fillStyle = "#e8dfcd"; c.beginPath(); c.moveTo(q * 0.42, q * 0.68); c.lineTo(q * 0.5, q * 0.86); c.lineTo(q * 0.58, q * 0.68); c.fill();
      c.fillStyle = skin; c.fillRect(q * 0.44, q * 0.52, q * 0.12, q * 0.18); c.beginPath(); c.ellipse(q / 2, q * 0.4, q * 0.14, q * 0.19, 0, 0, 7); c.fill();
      c.fillStyle = hair; c.beginPath(); c.ellipse(q / 2, q * 0.28, q * 0.165, q * (n % 2 ? 0.12 : 0.09), 0, Math.PI, 0); c.fill(); c.fillRect(q * 0.34, q * 0.27, q * 0.035, q * (n % 2 ? 0.26 : 0.1)); c.fillRect(q * 0.625, q * 0.27, q * 0.035, q * (n % 2 ? 0.26 : 0.1));
      c.fillStyle = "rgb(20 12 8 / .75)"; for (const s of [-1, 1]) c.fillRect(q / 2 + s * q * 0.055 - 5, q * 0.385, 10, 5); c.fillRect(q * 0.465, q * 0.495, q * 0.07, 3);
      c.fillStyle = "rgb(40 20 10 / .3)"; c.beginPath(); c.ellipse(q * 0.58, q * 0.42, q * 0.06, q * 0.17, 0, 0, 7); c.fill();
      for (let i = 0; i < 70; i++) { c.strokeStyle = `rgb(20 14 8 / ${roll() * 0.25})`; c.beginPath(); const [x, y] = [roll() * q, roll() * q]; c.moveTo(x, y); c.lineTo(x + roll() * 26 - 13, y + roll() * 26 - 13); c.stroke(); }
      c.restore();
    });
  },
  // A floor of big flat stones, no two the same colour.
  flags(c, g, roll) {
    c.fillStyle = "#4d473f"; c.fillRect(0, 0, S, S);
    g.fillStyle = shiny(0.05); g.fillRect(0, 0, S, S);
    for (let j = 0; j < 4; j++) for (let x = j % 2 ? -64 : 0, n = 0; x < S; n++) {
      const wide = [128, 176, 144, 128][(n + j) % 4];
      const v = 128 + roll() * 34;
      const stone = (k, paint) => { k.fillStyle = paint; for (const dx of [0, S]) { k.beginPath(); k.roundRect(x + dx + 3, j * 128 + 3, wide - 6, 122, 7); k.fill(); } };
      stone(c, `rgb(${v + 8} ${v + 2} ${v - 10})`);
      stone(g, shiny(0.35 + roll() * 0.4));
      for (let i = 0; i < 26; i++) { c.fillStyle = `rgb(${roll() < 0.5 ? "30 24 18" : "230 222 205"} / ${roll() * 0.1})`; c.beginPath(); c.ellipse(x + 10 + roll() * (wide - 20), j * 128 + 10 + roll() * 108, 3 + roll() * 16, 2 + roll() * 7, roll() * 3, 0, 7); c.fill(); }
      x += wide;
    }
    worn(c, roll, 0.04);
  },
  // A working drawing of a tall house, in white on blue.
  plan(c, g) {
    c.fillStyle = "#2f5878"; c.fillRect(0, 0, S, S);
    g.fillStyle = shiny(0.1); g.fillRect(0, 0, S, S);
    c.strokeStyle = "#dfe9ee"; c.lineWidth = 2.5;
    c.strokeRect(150, 40, 212, 410);
    for (let j = 0; j < 9; j++) for (let i = 0; i < 5; i++) c.strokeRect(162 + i * 40, 54 + j * 44, 26, 32);
    c.lineWidth = 1.2; for (let j = 0; j < 10; j++) { c.beginPath(); c.moveTo(110, 46 + j * 44); c.lineTo(140, 46 + j * 44); c.stroke(); }
    c.beginPath(); c.moveTo(118, 40); c.lineTo(118, 450); c.stroke();
    c.fillStyle = "#dfe9ee"; c.font = "600 20px Georgia, serif"; c.fillText("SOUTH FRONT", 196, 484);
    for (let i = 0; i < 5; i++) c.fillRect(394, 70 + i * 26, 84 - (i % 3) * 18, 3);
  },
  // SPOILERS. What's been left on the schoolroom's board.
  chalk(c, g, roll) {
    c.fillStyle = "#2f3d36"; c.fillRect(0, 0, S, S);
    g.fillStyle = shiny(0.2); g.fillRect(0, 0, S, S);
    for (let i = 0; i < 90; i++) { c.fillStyle = `rgb(226 232 222 / ${roll() * 0.035})`; c.save(); c.translate(roll() * S, roll() * S); c.rotate(roll() * 0.7 - 0.35); c.beginPath(); c.ellipse(0, 0, 30 + roll() * 90, 8 + roll() * 20, 0, 0, 7); c.fill(); c.restore(); }
    c.fillStyle = "#eef0e4"; c.textAlign = "left";
    const words = (text, x, y, size) => { c.save(); c.translate(x, y); c.scale(0.5, 1); c.font = `italic 700 ${size}px Georgia, 'Times New Roman', serif`; c.fillText(text, 0, 0); c.restore(); };
    words("HOURS go along.", 30, 96, 84);
    words("MINUTES go up, in fives.", 30, 210, 84);
    words("Where do YOU go?", 30, 420, 64);
    c.strokeStyle = "#eef0e4"; c.lineWidth = 3;
    for (let j = 0; j < 9; j++) for (let i = 0; i < 5; i++) c.strokeRect(392 + i * 16, 250 + j * 26, 9, 17);
    c.beginPath(); c.moveTo(390, 496); c.lineTo(476, 496); c.lineTo(468, 490); c.moveTo(476, 496); c.lineTo(468, 502); c.moveTo(380, 484); c.lineTo(380, 250); c.lineTo(376, 260); c.moveTo(380, 250); c.lineTo(384, 260); c.stroke();
    for (let i = 0; i < 2600; i++) { c.fillStyle = `rgb(47 61 54 / ${roll() * 0.6})`; c.fillRect(roll() * S, roll() * S, 1 + roll() * 3, 1 + roll()); }
  },
  // Everything that's engraved on brass, and a plate with nothing on it at the end.
  plates(c, g, roll) {
    c.fillStyle = "#e0b65c"; c.fillRect(0, 0, S, S);
    g.fillStyle = shiny(0.75); g.fillRect(0, 0, S, S);
    worn(c, roll, 0.1, 50, 60);
    const wide = S / 6;
    ENGRAVED.forEach((name, i) => { const [x, y] = [(i % 6) * wide, Math.floor(i / 6) * wide]; emblem(c, name, x + wide * 0.13, y + wide * 0.13, wide * 0.74, { ink: "#1f1408", cut: "#e0b65c", thick: 7 }); emblem(g, name, x + wide * 0.13, y + wide * 0.13, wide * 0.74, { ink: shiny(0.1), cut: shiny(0.75), thick: 7 }); });
  },
  // Three samplers, and a calendar.
  samplers(c, g, roll) {
    c.fillStyle = "#e8dcc0"; c.fillRect(0, 0, S, S);
    g.fillStyle = shiny(0.05); g.fillRect(0, 0, S, S);
    const [w, h] = [S / 3, (S / 3) * 1.333];
    for (let i = 0; i < 3; i++) sampler(c, i, i * w, 0, w);
    c.save(); c.translate(0, h); c.fillStyle = "#f4eedd"; c.fillRect(0, 0, w, h); c.fillStyle = "#8a2f26"; c.fillRect(0, 0, w, h * 0.22);
    c.fillStyle = "#f4eedd"; c.fillRect(w * 0.2, h * 0.09, w * 0.6, h * 0.045);
    c.fillStyle = "#2a211a"; c.beginPath(); c.roundRect(w * 0.3, h * 0.33, w * 0.4, h * 0.28, 8); c.fill(); c.fillStyle = "#f4eedd"; c.beginPath(); c.roundRect(w * 0.39, h * 0.38, w * 0.22, h * 0.18, 5); c.fill();
    for (let i = 0; i < 4; i++) { c.fillStyle = "rgb(42 33 26 / 45%)"; c.fillRect(w * 0.18, h * (0.72 + i * 0.055), w * (0.64 - (i % 2) * 0.12), 3); }
    c.restore();
    worn(c, roll, 0.05, 30, 60);
  },
};

// Where one of the engraved plates is in its paint, as sheet() wants it: six to a row.
const ENGRAVED = Object.keys(EMBLEMS);
export function plateUv(name) { const i = ENGRAVED.indexOf(name); const [x, y] = [i % 6, Math.floor(i / 6)]; return [x / 6, 1 - (y + 1) / 6, (x + 1) / 6, 1 - y / 6]; }
// And one of the samplers, or the calendar after them: three to a row.
export const samplerUv = (i) => { const [x, y] = [i % 3, Math.floor(i / 3)]; return [(x + 0.01) / 3, 1 - (y + 0.99) * 0.444, (x + 0.99) / 3, 1 - (y + 0.01) * 0.444]; };

// Paints one and returns its picture, 4 bytes to a dot. Row 0 is the bottom.
export function painted(name) {
  const [c, g] = [0, 1].map(() => { const canvas = document.createElement("canvas"); canvas.width = canvas.height = SIDE; return canvas.getContext("2d", { willReadFrequently: true }); });
  // Upside down, because a picture's first row is its top and a wall's is its foot.
  for (const k of [c, g]) { k.translate(0, SIDE); k.scale(1, -1); }
  PAINTERS[name](c, g, dice(PAINT[name] * 1013 + 7));
  const picture = c.getImageData(0, 0, SIDE, SIDE).data;
  const polish = g.getImageData(0, 0, SIDE, SIDE).data;
  for (let i = 0; i < picture.length; i += 4) picture[i + 3] = polish[i];
  return picture;
}
