// Regenerates the PNG icons from app/icons/icon.svg using Playwright's Chromium.
// Run: node scripts/make-icons.mjs
import { chromium } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const iconsDir = fileURLToPath(new URL("../app/icons/", import.meta.url));
const svg = await readFile(`${iconsDir}icon.svg`, "utf8");
// Full-bleed variant (square corners) for maskable and Apple icons, which the OS rounds itself.
const fullBleed = svg.replace(/rx="112"/, 'rx="0"');
// Maskable icons must keep content inside the central 80% safe zone.
const maskable = fullBleed.replace(
  /(<rect[^>]*\/>)([\s\S]*)<\/svg>/,
  '$1<g transform="translate(51.2 51.2) scale(0.8)">$2</g></svg>'
);

const targets = [
  { file: "icon-192.png", size: 192, source: svg },
  { file: "icon-512.png", size: 512, source: svg },
  { file: "maskable-512.png", size: 512, source: maskable },
  { file: "apple-touch-icon.png", size: 180, source: fullBleed },
];

const browser = await chromium.launch();
for (const { file, size, source } of targets) {
  const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
  const html = `<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${source}`;
  await page.setContent(html);
  await page.screenshot({ path: `${iconsDir}${file}`, omitBackground: true });
  await page.close();
  console.log(`wrote ${file}`);
}
await browser.close();
