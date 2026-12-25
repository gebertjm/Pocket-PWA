// For making The Palimpsest's rooms.
//   npm run room -- new <plate>     a first drawing, from its plate and parts
//   npm run room -- <plate> …       a sheet of pictures of each, and what's wrong
//   npm run room                    the same for every room
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { CONTENT } from "../app/palimpsest/content/index.js";
import { newExpedition } from "../app/palimpsest/engine/expedition.js";
import { facesOf, groundsOf } from "../app/palimpsest/engine/grounds.js";
import { measure, stand, WIDE } from "./palimpsest-measure.mjs";
import { faults, poses, starter, usePaper } from "./palimpsest-paper.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
// Some plates share a file, which they name.
const drawn = (plate) => groundsOf(CONTENT).map((g) => g.plates[plate]?.drawn).find(Boolean) || plate;
const fileOf = (plate) => `${root}app/palimpsest/scenes/${drawn(plate)}.js`;
// Passages and Crossings are on every ground, with words of their own on each.
// One ground is two sheets; its newer one is worth a look where its rooms have
// something the first ground's don't.
const every = groundsOf(CONTENT).flatMap((g) => [...facesOf(g), g.middle].filter(Boolean).map((face) => ({ ...face, ground: g.id, key: g === CONTENT ? "" : g.faces ? `-${face.sheet}` : `-${g.id}` })));
const groundsWith = (plate) => every.filter((g) => g.scenes[plate] && (g.key !== "-1941" || g.scenes[plate] !== CONTENT.scenes[plate]));
const PORT = 4187;
const PHONE = { width: 393, height: 659 };
const SIZES = [{ width: 320, height: 568 }, { width: 375, height: 553 }, PHONE, { width: 844, height: 390 }];

function begin(plate) {
  const ground = every.find((g) => g.plates[plate]);
  if (!ground) return `There is no plate called "${plate}". Add it to content/plates.js first.`;
  if (!ground.scenes[plate]) return `List what is in the room first, in content/scenes.js:\n\n  ${plate}: {\n    about: "",\n    parts: {\n      lamp,\n    },\n  },`;
  if (existsSync(fileOf(plate))) return `${fileOf(plate)} is there already. Nothing was changed.`;
  writeFileSync(fileOf(plate), starter(ground, plate));
  console.log(`Wrote ${fileOf(plate)}.\nNext: npm run room -- ${plate}, and npm run stamp once it's done.`);
  return null;
}

async function look(plates) {
  usePaper();
  const css = readFileSync(`${root}app/palimpsest/palimpsest.css`, "utf8");
  const server = spawn(process.execPath, [`${root}scripts/serve.mjs`], { env: { ...process.env, PORT }, stdio: "ignore" });
  const browser = await chromium.launch();
  let wrong = 0;
  try {
    const base = `http://localhost:${PORT}/`;
    for (let i = 0; ; i++) {
      try { await fetch(base); break; } catch (error) { if (i > 50) throw error; await new Promise((done) => setTimeout(done, 100)); }
    }
    const out = `${root}test-results/rooms`;
    mkdirSync(out, { recursive: true });
    const phones = {};
    for (const colorScheme of ["light", "dark"]) {
      const page = await browser.newPage({ colorScheme, viewport: PHONE, serviceWorkers: "block" });
      // Any expedition will do: it opens the game's screen, and stand() fills it.
      await page.addInitScript((run) => localStorage.setItem("pocket-palimpsest-run-v1", run), JSON.stringify(newExpedition(CONTENT, { seed: "K7M2QX" })));
      await page.goto(`${base}#/palimpsest/plan`);
      await page.locator("#palimpsest .pal-top").waitFor();
      phones[colorScheme] = page;
    }
    const sheet = await browser.newPage({ viewport: { width: 1660, height: 400 } });
    for (const [plate, ground] of plates.flatMap((p) => groundsWith(p).map((g) => [p, g]))) {
      const drawing = (await import(fileOf(plate)))[plate];
      const list = faults(ground, plate, drawing, css);
      const file = `${out}/${plate}${groundsWith(plate).length < 2 ? "" : ground.key}.png`;
      const pictures = [];
      for (const [name, state] of Object.entries(poses(ground, plate))) {
        const { there, ...pose } = state;
        for (const [theme, page] of Object.entries(phones)) {
          for (const size of SIZES) {
            await page.setViewportSize(size);
            await page.evaluate(stand, { plate, pose, ground: ground.ground, sheet: ground.sheet, drawn: drawn(plate) });
            if (size === PHONE || (name === "alive" && theme === "light")) pictures.push([`${name}, ${theme}, ${size.width}×${size.height}`, (await page.screenshot()).toString("base64")]);
            const { reach, ...shape } = await page.evaluate(measure, WIDE);
            for (const [what, value] of Object.entries(shape)) if (Array.isArray(value) ? value.length : value > 0) list.push(`${name}, ${size.width}×${size.height}: ${what} ${value}`);
          }
        }
      }
      await sheet.setContent(`<body style="margin:8px;font:14px sans-serif"><h1>${ground.plates[plate].name}</h1><div style="display:flex;flex-wrap:wrap;gap:8px">${pictures.map(([name, data]) => `<figure style="margin:0"><img height="480" src="data:image/png;base64,${data}"><figcaption>${name}</figcaption></figure>`).join("")}</div>`);
      await sheet.screenshot({ path: file, fullPage: true });
      const problems = [...new Set(list)];
      wrong += problems.length;
      console.log(`${plate}${ground.key}: ${problems.length ? `\n  ${problems.join("\n  ")}\n ` : "nothing wrong."} ${file}`);
    }
  } finally {
    await browser.close();
    server.kill();
  }
  if (wrong) process.exitCode = 1;
}

const [first, ...rest] = process.argv.slice(2);
if (first === "new") {
  const no = begin(rest[0]);
  if (no) { console.error(no); process.exitCode = 1; }
} else {
  const plates = first ? [first, ...rest] : [...new Set(groundsOf(CONTENT).flatMap((g) => Object.keys(g.scenes)))];
  const missing = plates.filter((plate) => !groundsWith(plate).length || !existsSync(fileOf(plate)));
  if (missing.length) { console.error(`Not drawn yet: ${missing.join(", ")}`); process.exitCode = 1; } else await look(plates);
}
