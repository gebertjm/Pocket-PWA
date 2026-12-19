// Canvas drawing for Stash & Dash. Reads simulation state; never changes it.
import { SUB, TILE, PHYS, BELTS, lights, isLit, pocketTarget, placementCell } from "./sim.js";
import { themeColors, mix } from "../themes.js";

const PX = 16; // game pixels per tile
const MIN_ROWS = 11;
const MIN_COLS = 15;

const PALETTES = {
  light: {
    sky: "#f6f1e7",
    skyLow: "#efe6d6",
    wall: "#3f3657",
    wallTop: "#6d55c7",
    wallEdge: "#2c2540",
    player: "#6d55c7",
    playerDark: "#4b3a96",
    eye: "#ffffff",
    block: "#e0a44a",
    blockDark: "#b97a22",
    spring: "#2f9e7a",
    springDark: "#1e6e54",
    weight: "#4a4658",
    weightDark: "#2c2938",
    lantern: "#ffcc4d",
    gem: "#e0447c",
    exit: "#2f9e7a",
    exitDark: "#1e6e54",
    spike: "#b3261e",
    door: "#7a6f8f",
    teal: "#1f8a9c",
    belt: "#e0a44a",
    balloon: "#e5603b",
    balloonDark: "#b8401f",
    ghost: "#9c8de0",
    ok: "#ffffff",
    bad: "#e5484d",
    glow: "#6d55c7",
    dark: "rgba(16, 12, 28, 0.93)",
  },
  dark: {
    sky: "#1b1a22",
    skyLow: "#211f2b",
    wall: "#3a3358",
    wallTop: "#b4a3ff",
    wallEdge: "#2a2540",
    player: "#b4a3ff",
    playerDark: "#8a76e6",
    eye: "#1b1a22",
    block: "#e8b25c",
    blockDark: "#b98530",
    spring: "#4cc49b",
    springDark: "#2f8f6f",
    weight: "#8a86a0",
    weightDark: "#5d5a72",
    lantern: "#ffd666",
    gem: "#ff6b9d",
    exit: "#4cc49b",
    exitDark: "#2f8f6f",
    spike: "#ff8a80",
    door: "#8f86a6",
    teal: "#4cc3d6",
    belt: "#e8b25c",
    balloon: "#ff8a65",
    balloonDark: "#d4623f",
    ghost: "#b4a3ff",
    ok: "#ffffff",
    bad: "#ff6b6b",
    glow: "#b4a3ff",
    dark: "rgba(6, 5, 12, 0.94)",
  },
};

const toPx = (sub) => sub / SUB;

// A base palette with the theme's colours (`t`, from themeColors) worked in.
// With the Lavender theme this gives back, near enough, the base palette.
export function themed(base, mode, t) {
  if (!t.bg || !t.accent) return base;
  const out = { ...base, sky: t.bg, wallTop: t.accent, player: t.accent, glow: t.accent };
  if (t["accent-text"]) out.eye = t["accent-text"];
  if (mode === "dark") {
    if (t.surface) out.skyLow = mix(t.bg, t.surface, 0.5);
    if (t["accent-soft"]) {
      out.wall = t["accent-soft"];
      out.wallEdge = mix(t["accent-soft"], t.bg, 0.5);
    }
    out.playerDark = mix(t.accent, t.bg, 0.25);
    out.ghost = t.accent;
  } else {
    if (t.border) out.skyLow = mix(t.bg, t.border, 0.6);
    if (t.text) {
      out.wall = mix(t.text, t.accent, 0.3);
      out.wallEdge = mix(out.wall, "#000000", 0.3);
    }
    out.playerDark = mix(t.accent, "#000000", 0.3);
    out.ghost = mix(t.accent, t.bg, 0.35);
  }
  return out;
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.shade = document.createElement("canvas");
    this.cam = null;
    this.particles = [];
    this.time = 0;
    this.squash = 0;
    this.insets = { top: 0, bottom: 0 };
  }

  // Screen space (CSS px) covered by the HUD and the touch controls.
  setInsets(top, bottom) {
    this.insets = { top, bottom };
    this.cam = null;
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const rect = this.canvas.getBoundingClientRect();
    this.cssW = Math.max(1, rect.width);
    this.cssH = Math.max(1, rect.height);
    this.canvas.width = Math.round(this.cssW * dpr);
    this.canvas.height = Math.round(this.cssH * dpr);
    this.dpr = dpr;
    // Game pixels -> CSS pixels: show at least MIN_ROWS rows and MIN_COLS columns.
    this.zoom = Math.min(this.cssH / (MIN_ROWS * PX), this.cssW / (MIN_COLS * PX));
    this.cam = null;
  }

  reset() {
    this.cam = null;
    this.particles = [];
    this.squash = 0;
  }

  // Effects for this frame's simulation events.
  react(s) {
    const p = s.player;
    const cx = toPx(p.x + p.w / 2);
    const cy = toPx(p.y + p.h / 2);
    const pal = this.palette();
    for (const e of s.events) {
      if (e === "land") this.squash = 1;
      if (e === "jump" || e === "spring") this.squash = -1;
      if (e === "pocket") this.burst(cx, cy, pal.glow, 8);
      if (e === "place") this.burst(cx, toPx(p.y + p.h), pal.ok, 6);
      if (e === "gem") this.burst(cx, cy, pal.gem, 14);
      if (e === "break") this.burst(cx, toPx(p.y + p.h) + 8, pal.wall, 16, true);
      if (e === "die") this.burst(cx, cy, pal.player, 18);
      if (e === "win") this.burst(cx, cy, pal.exit, 18);
    }
    if (s.events.includes("break")) {
      for (const o of s.objects) {
        if (o.kind === "weight") this.burst(toPx(o.x + o.w / 2), toPx(o.y + o.h), pal.wall, 12, true);
      }
    }
  }

  burst(x, y, color, n, heavy = false) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.5;
      const v = (heavy ? 1.6 : 1.1) * (0.5 + Math.random());
      this.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (heavy ? 1 : 0.5), life: 1, color, size: heavy ? 3 : 2 });
    }
  }

  // The colours for the current mode, with the sky, walls and player taken
  // from the colour theme (styles.css); hazards, gems and the rest keep
  // their own colours, which mean something. Worked out once per theme.
  palette() {
    const root = document.documentElement;
    const mode = root.dataset.theme === "dark" ? "dark" : "light";
    const key = `${mode}/${root.dataset.palette || ""}`;
    if (this.palKey !== key) {
      this.palKey = key;
      this.pal = themed(PALETTES[mode], mode, themeColors(["bg", "surface", "text", "accent", "accent-text", "accent-soft", "border"], root));
    }
    return this.pal;
  }

  draw(s, { dying = 0 } = {}) {
    const { ctx } = this;
    const pal = this.palette();
    const scale = this.zoom * this.dpr;
    const viewW = this.cssW / this.zoom;
    const viewH = this.cssH / this.zoom;
    const levelW = s.w * PX;
    const levelH = s.h * PX;
    this.time += 1;

    // Camera follows the player smoothly; small levels are centred.
    const p = s.player;
    const target = { x: toPx(p.x + p.w / 2), y: toPx(p.y + p.h / 2) - 8 };
    const clampAxis = (v, view, size, padLo = 0, padHi = 0) => {
      const lo = view / 2 - padLo;
      const hi = size - view / 2 + padHi;
      return lo >= hi ? (size + padHi - padLo) / 2 : Math.max(lo, Math.min(hi, v));
    };
    // Keep the bottom of the level above the touch controls when possible.
    const padTop = this.insets.top / this.zoom;
    const padBottom = this.insets.bottom / this.zoom;
    const want = { x: clampAxis(target.x, viewW, levelW), y: clampAxis(target.y, viewH, levelH, padTop * 0.5, padBottom) };
    if (!this.cam) this.cam = { ...want };
    this.cam.x += (want.x - this.cam.x) * 0.18;
    this.cam.y += (want.y - this.cam.y) * 0.18;
    const ox = Math.round((viewW / 2 - this.cam.x) * scale) / scale;
    const oy = Math.round((viewH / 2 - this.cam.y) * scale) / scale;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const sky = ctx.createLinearGradient(0, 0, 0, this.canvas.height);
    sky.addColorStop(0, pal.sky);
    sky.addColorStop(1, pal.skyLow);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(scale, 0, 0, scale, ox * scale, oy * scale);

    // Beyond the map: solid ground below wall columns, and the side walls.
    ctx.fillStyle = pal.wall;
    // One rectangle per run of wall columns, so no seams show between them.
    for (let tx = 0; tx < s.w; ) {
      if (s.grid[s.h - 1][tx] !== "#") { tx++; continue; }
      const start = tx;
      while (tx < s.w && s.grid[s.h - 1][tx] === "#") tx++;
      ctx.fillRect(start * PX - 0.25, levelH - 0.25, (tx - start) * PX + 0.5, viewH + PX);
    }
    ctx.globalAlpha = 0.18;
    ctx.fillRect(-viewW, -viewH, viewW, levelH + viewH * 2);
    ctx.fillRect(levelW, -viewH, viewW, levelH + viewH * 2);
    ctx.globalAlpha = 1;

    const lightList = lights(s);
    const tx0 = Math.max(0, Math.floor(-ox / PX) - 1);
    const tx1 = Math.min(s.w - 1, Math.ceil((viewW - ox) / PX) + 1);
    const ty0 = Math.max(0, Math.floor(-oy / PX) - 1);
    const ty1 = Math.min(s.h - 1, Math.ceil((viewH - oy) / PX) + 1);
    for (let ty = ty0; ty <= ty1; ty++) {
      for (let tx = tx0; tx <= tx1; tx++) this.drawTile(s, tx, ty, pal, lightList);
    }

    this.drawExit(s.level.exit, pal);
    if (s.level.gem && !s.gemTaken) this.drawGem(s.level.gem, pal);
    for (const o of s.objects) this.drawObject(o, pal);

    // Pocket guidance: glow on the target, or an outline where it will go.
    if (!s.won && !s.dead) {
      if (s.pocket) {
        const cell = placementCell(s);
        ctx.save();
        ctx.setLineDash([2, 2]);
        ctx.lineWidth = 1;
        ctx.strokeStyle = cell.ok ? pal.ok : pal.bad;
        ctx.globalAlpha = 0.9;
        ctx.strokeRect(cell.tx * PX + 0.5, cell.ty * PX + 0.5, PX - 1, PX - 1);
        if (cell.ok) {
          ctx.globalAlpha = 0.35;
          this.drawObject({ kind: s.pocket.kind, x: cell.tx * TILE, y: cell.ty * TILE, w: TILE, h: TILE, vy: s.pocket.vy }, pal);
        }
        ctx.restore();
      } else {
        const t = pocketTarget(s);
        if (t) {
          ctx.save();
          ctx.strokeStyle = pal.glow;
          ctx.lineWidth = 1.5;
          ctx.globalAlpha = 0.55 + 0.35 * Math.sin(this.time / 6);
          ctx.strokeRect(toPx(t.x) - 1.5, toPx(t.y) - 1.5, PX + 3, PX + 3);
          ctx.restore();
        }
      }
    }

    if (!s.dead) this.drawPlayer(s, pal, dying);
    this.drawParticles();

    if (s.level.dark) this.drawDarkness(s, pal, lightList, ox, oy, scale);
  }

  drawTile(s, tx, ty, pal, lightList) {
    const { ctx } = this;
    const c = s.grid[ty][tx];
    const x = tx * PX;
    const y = ty * PX;
    const above = ty > 0 ? s.grid[ty - 1][tx] : ".";
    const solidTile = (t) => t === "#" || t === "=" || t in BELTS;
    if (c in BELTS) {
      ctx.fillStyle = pal.wall;
      ctx.fillRect(x - 0.25, y - 0.25, PX + 0.5, PX + 0.5);
      ctx.fillStyle = pal.belt;
      ctx.fillRect(x, y, PX, 5);
      // Chevrons that slide the way the belt runs.
      const dir = BELTS[c];
      const shift = ((s.frame * PHYS.beltSpeed) / SUB) % 8;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, PX, 5);
      ctx.clip();
      ctx.strokeStyle = pal.wall;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = -1; i < 3; i++) {
        const cx = x + i * 8 + (dir > 0 ? shift : 8 - shift);
        ctx.moveTo(cx - 2 * dir, y + 0.5);
        ctx.lineTo(cx + 1 * dir, y + 2.5);
        ctx.lineTo(cx - 2 * dir, y + 4.5);
      }
      ctx.stroke();
      ctx.restore();
    } else if (c === "#" || c === "=") {
      ctx.fillStyle = pal.wall;
      ctx.fillRect(x - 0.25, y - 0.25, PX + 0.5, PX + 0.5); // overlap hides seams
      if (!solidTile(above)) {
        ctx.fillStyle = pal.wallTop;
        ctx.fillRect(x, y, PX, 3);
      }
      if (c === "=") {
        ctx.strokeStyle = pal.sky;
        ctx.lineWidth = 1;
        ctx.beginPath();
        // A jagged crack running across the tile, with one short branch.
        ctx.moveTo(x, y + 9);
        ctx.lineTo(x + 4, y + 7);
        ctx.lineTo(x + 8, y + 11);
        ctx.lineTo(x + 12, y + 8);
        ctx.lineTo(x + PX, y + 10);
        ctx.moveTo(x + 8, y + 11);
        ctx.lineTo(x + 9, y + 14);
        ctx.stroke();
      }
    } else if (c === "^") {
      ctx.fillStyle = pal.spike;
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        ctx.moveTo(x + 1 + i * 5, y + PX);
        ctx.lineTo(x + 3.5 + i * 5, y + 8);
        ctx.lineTo(x + 6 + i * 5, y + PX);
      }
      ctx.fill();
    } else if (c === "s" || c === "t") {
      const pressed = c === "s" ? !s.dOpen || s.doorsOpen : s.tOpen;
      ctx.fillStyle = c === "s" ? pal.block : pal.teal;
      ctx.fillRect(x + 2, y + PX - (pressed ? 2 : 4), PX - 4, pressed ? 2 : 4);
    } else if (c === "D" || c === "T" || c === "d") {
      const open = c === "D" ? s.doorsOpen : c === "T" ? s.tOpen : s.dOpen;
      const color = c === "T" ? pal.teal : pal.door;
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      if (open) {
        ctx.globalAlpha = 0.25;
        ctx.strokeRect(x + 0.5, y + 0.5, PX - 1, PX - 1);
        ctx.globalAlpha = 1;
      } else if (c === "d") {
        // Inverse doors: horizontal bars, closed while the s switch is down.
        for (let i = 0; i < 4; i++) ctx.fillRect(x, y + 1 + i * 4, PX, 2);
        ctx.fillRect(x + 7, y, 2, PX);
      } else {
        for (let i = 0; i < 4; i++) ctx.fillRect(x + 1 + i * 4, y, 2, PX);
        ctx.fillRect(x, y + 6, PX, 2);
      }
    } else if (c === "%") {
      const lit = isLit(s, tx, ty, lightList);
      ctx.strokeStyle = pal.ghost;
      ctx.fillStyle = pal.ghost;
      if (lit) {
        ctx.globalAlpha = 0.85;
        ctx.fillRect(x, y, PX, PX);
        ctx.globalAlpha = 1;
      } else {
        ctx.save();
        ctx.setLineDash([2, 3]);
        ctx.globalAlpha = 0.5;
        ctx.strokeRect(x + 0.5, y + 0.5, PX - 1, PX - 1);
        ctx.restore();
      }
    }
  }

  drawObject(o, pal) {
    const { ctx } = this;
    const x = toPx(o.x);
    const y = toPx(o.y);
    if (o.kind === "block") {
      ctx.fillStyle = pal.blockDark;
      ctx.fillRect(x, y, PX, PX);
      ctx.fillStyle = pal.block;
      ctx.fillRect(x + 1, y + 1, PX - 2, PX - 3);
      ctx.strokeStyle = pal.blockDark;
      ctx.setLineDash([2, 2]);
      ctx.strokeRect(x + 3.5, y + 3.5, PX - 7, PX - 8);
      ctx.setLineDash([]);
    } else if (o.kind === "spring") {
      ctx.fillStyle = pal.springDark;
      ctx.fillRect(x + 1, y + PX - 3, PX - 2, 3);
      ctx.strokeStyle = pal.spring;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 3, y + PX - 4);
      for (let i = 0; i < 4; i++) ctx.lineTo(x + (i % 2 ? 3 : PX - 3), y + PX - 6 - i * 2.5);
      ctx.stroke();
      ctx.lineWidth = 1;
      ctx.fillStyle = pal.spring;
      ctx.fillRect(x, y + 2, PX, 3);
    } else if (o.kind === "weight") {
      ctx.fillStyle = pal.weightDark;
      ctx.beginPath();
      ctx.moveTo(x + 3, y + 3);
      ctx.lineTo(x + PX - 3, y + 3);
      ctx.lineTo(x + PX, y + PX);
      ctx.lineTo(x, y + PX);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = pal.weight;
      ctx.fillRect(x + 3, y + 5, PX - 6, PX - 8);
      ctx.fillStyle = pal.weightDark;
      ctx.fillRect(x + 6, y, 4, 4);
      if (Math.abs(o.vy) >= PHYS.breakSpeed) {
        ctx.strokeStyle = pal.wallTop;
        ctx.globalAlpha = 0.6;
        ctx.beginPath();
        const dir = o.vy > 0 ? -1 : 1;
        for (const dx of [3, 8, 13]) {
          ctx.moveTo(x + dx, y + (dir < 0 ? -2 : PX + 2));
          ctx.lineTo(x + dx, y + (dir < 0 ? -8 : PX + 8));
        }
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    } else if (o.kind === "balloon") {
      ctx.strokeStyle = pal.weightDark;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + PX / 2, y + 12);
      ctx.quadraticCurveTo(x + PX / 2 + 2, y + 14, x + PX / 2, y + PX);
      ctx.stroke();
      ctx.fillStyle = pal.balloon;
      ctx.beginPath();
      ctx.ellipse(x + PX / 2, y + 6.5, 6, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.balloonDark;
      ctx.beginPath();
      ctx.moveTo(x + PX / 2 - 1.5, y + 13.5);
      ctx.lineTo(x + PX / 2 + 1.5, y + 13.5);
      ctx.lineTo(x + PX / 2, y + 12);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.ellipse(x + PX / 2 - 2.5, y + 4, 1.5, 2.2, -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (o.kind === "lantern") {
      ctx.fillStyle = pal.weightDark;
      ctx.fillRect(x + 6, y + 1, 4, 2);
      ctx.fillStyle = pal.lantern;
      ctx.beginPath();
      ctx.arc(x + PX / 2, y + PX / 2 + 1, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.25;
      ctx.beginPath();
      ctx.arc(x + PX / 2, y + PX / 2 + 1, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  drawExit(exit, pal) {
    const { ctx } = this;
    const x = exit.tx * PX;
    const y = exit.ty * PX;
    ctx.fillStyle = pal.exitDark;
    ctx.beginPath();
    ctx.moveTo(x + 2, y + PX);
    ctx.lineTo(x + 2, y + 6);
    ctx.arc(x + PX / 2, y + 6, 6, Math.PI, 0);
    ctx.lineTo(x + PX - 2, y + PX);
    ctx.fill();
    ctx.fillStyle = pal.exit;
    ctx.beginPath();
    ctx.moveTo(x + 4, y + PX);
    ctx.lineTo(x + 4, y + 7);
    ctx.arc(x + PX / 2, y + 7, 4, Math.PI, 0);
    ctx.lineTo(x + PX - 4, y + PX);
    ctx.fill();
  }

  drawGem(gem, pal) {
    const { ctx } = this;
    const x = gem.tx * PX + PX / 2;
    const y = gem.ty * PX + PX / 2 + Math.sin(this.time / 12) * 1.2;
    ctx.fillStyle = pal.gem;
    ctx.beginPath();
    ctx.moveTo(x, y - 5);
    ctx.lineTo(x + 4, y);
    ctx.lineTo(x, y + 5);
    ctx.lineTo(x - 4, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.fillRect(x - 1, y - 3, 1.5, 2);
  }

  drawPlayer(s, pal, dying) {
    const { ctx } = this;
    const p = s.player;
    this.squash *= 0.8;
    const sq = this.squash;
    const w = toPx(p.w) * (1 + sq * 0.18);
    const h = toPx(p.h) * (1 - sq * 0.18);
    const x = toPx(p.x + p.w / 2) - w / 2;
    const y = toPx(p.y + p.h) - h;
    ctx.save();
    if (dying) ctx.globalAlpha = 1 - dying;
    ctx.fillStyle = pal.playerDark;
    roundRect(ctx, x, y, w, h, 4);
    ctx.fill();
    ctx.fillStyle = pal.player;
    roundRect(ctx, x + 0.5, y, w - 1, h - 1.5, 4);
    ctx.fill();
    // Pocket stitch on the belly.
    ctx.strokeStyle = pal.eye;
    ctx.globalAlpha *= 0.5;
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h * 0.62, 2.2, 0, Math.PI);
    ctx.stroke();
    ctx.globalAlpha = dying ? 1 - dying : 1;
    ctx.fillStyle = pal.eye;
    const ex = x + w / 2 + p.facing * 1.6;
    ctx.fillRect(ex - 2.5, y + 3, 1.6, 2.4);
    ctx.fillRect(ex + 0.9, y + 3, 1.6, 2.4);
    ctx.restore();
  }

  drawParticles() {
    const { ctx } = this;
    this.particles = this.particles.filter((pt) => pt.life > 0);
    for (const pt of this.particles) {
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.vy += 0.08;
      pt.life -= 0.035;
      ctx.globalAlpha = Math.max(0, pt.life);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;
  }

  drawDarkness(s, pal, lightList, ox, oy, scale) {
    const { shade } = this;
    if (shade.width !== this.canvas.width || shade.height !== this.canvas.height) {
      shade.width = this.canvas.width;
      shade.height = this.canvas.height;
    }
    const g = shade.getContext("2d");
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = "source-over";
    g.clearRect(0, 0, shade.width, shade.height);
    g.fillStyle = pal.dark;
    g.fillRect(0, 0, shade.width, shade.height);
    g.globalCompositeOperation = "destination-out";
    g.setTransform(scale, 0, 0, scale, ox * scale, oy * scale);
    const hole = (x, y, r, strength) => {
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, `rgba(0,0,0,${strength})`);
      grad.addColorStop(0.7, `rgba(0,0,0,${strength * 0.8})`);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = grad;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    };
    const r = toPx(PHYS.lightRadius) + 6;
    for (const l of lightList) hole(toPx(l.x), toPx(l.y), r, 1);
    const p = s.player;
    hole(toPx(p.x + p.w / 2), toPx(p.y + p.h / 2), 26, 0.85);
    const { exit } = s.level;
    hole(exit.tx * PX + PX / 2, exit.ty * PX + PX / 2, 14, 0.7);
    const { ctx } = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(shade, 0, 0);
  }

  // Small icon for the pocket slot.
  drawIcon(canvas, kind) {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const size = canvas.clientWidth || 28;
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    const g = canvas.getContext("2d");
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, canvas.width, canvas.height);
    if (!kind) return;
    const s = (canvas.width / PX) * 0.8;
    const saved = this.ctx;
    this.ctx = g;
    g.setTransform(s, 0, 0, s, canvas.width * 0.1, canvas.height * 0.1);
    this.drawObject({ kind, x: 0, y: 0, w: TILE, h: TILE, vy: 0 }, this.palette());
    this.ctx = saved;
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
