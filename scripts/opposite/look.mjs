// Takes pictures of named moments in Opposite Number, without playing to them.
//   node scripts/opposite/look.mjs              all of them
//   node scripts/opposite/look.mjs start door   some of them
// They go in test-results/opposite/. WIDE, HIGH and DOTS set the size (393, 852 and 2).
import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import { MOMENTS } from "./moments.js";

const { WIDE = 393, HIGH = 852, DOTS = 2 } = process.env;
const out = new URL("../../test-results/opposite/", import.meta.url);
await mkdir(out, { recursive: true });
const server = spawn("node", [new URL("../serve.mjs", import.meta.url).pathname], { env: { ...process.env, PORT: "0" } });
const base = await new Promise((done) => server.stdout.on("data", (d) => { const m = /http\S+/.exec(d); if (m) done(m[0]); }));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: Number(WIDE), height: Number(HIGH) }, deviceScaleFactor: 1 });
page.on("console", (m) => console.log("page:", m.text()));
page.on("pageerror", (e) => console.log("page error:", e.message));
await page.goto(`${base}manifest.webmanifest`);
await page.setContent("<canvas></canvas>");
try {
  await page.evaluate(async ([base, w, h]) => {
    const canvas = document.querySelector("canvas");
    canvas.width = w;
    canvas.height = h;
    const { open } = await import(`${base}opposite/stage.js`);
    const { MAKES } = await import(`${base}opposite/maker.js`);
    window.stage = await open(canvas, { make: async (name, ...more) => MAKES[name](...more) });
  }, [base, WIDE * DOTS, HIGH * DOTS]);
  const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(MOMENTS);
  for (const name of names) {
    const began = Date.now();
    const url = await page.evaluate(async (s) => { for (const r of [s.here, ...(s.there?.rooms ?? [])]) if (r) await window.stage.need(r.id); window.stage.draw(s); return window.stage.canvas.toDataURL("image/png"); }, MOMENTS[name]);
    await writeFile(new URL(`${name}.png`, out), Buffer.from(url.split(",")[1], "base64"));
    console.log(`${name}.png in ${Date.now() - began} ms`);
  }
} finally {
  await browser.close();
  server.kill();
}
