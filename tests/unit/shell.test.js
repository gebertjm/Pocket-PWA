// Static checks that keep the offline shell, manifest and icons in step.
import { test } from "node:test";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { readFile, readdir, stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const app = fileURLToPath(new URL("../../app/", import.meta.url));
const read = (path) => readFile(app + path, "utf8");

async function listFiles(dir = "") {
  const out = [];
  for (const entry of await readdir(app + dir, { withFileTypes: true })) {
    const rel = dir + entry.name;
    if (entry.isDirectory()) out.push(...(await listFiles(rel + "/")));
    else out.push(rel);
  }
  return out;
}

async function precache() {
  const sw = await read("sw.js");
  const block = sw.match(/const PRECACHE = \[([\s\S]*?)\];/);
  assert.ok(block, "sw.js defines PRECACHE");
  return [...block[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
}

test("every app file except sw.js and host config (_*) is precached, and every precached path exists", async () => {
  const files = (await listFiles()).filter((f) => f !== "sw.js" && !f.startsWith("_") && !f.endsWith(".DS_Store"));
  const list = await precache();
  assert.ok(list.includes("./"), "the page is cached as ./");
  assert.ok(!list.includes("index.html"), "cache the page as ./ only: hosts redirect /index.html");
  const cached = list.map((p) => (p === "./" ? "index.html" : p));
  assert.deepEqual([...cached].sort(), [...files].sort());
});

test("service worker version is semver and matches package.json", async () => {
  const sw = await read("sw.js");
  const version = sw.match(/const VERSION = "([^"]+)"/)?.[1];
  assert.match(version ?? "", /^\d+\.\d+\.\d+$/);
  const pkg = JSON.parse(await readFile(new URL("../../package.json", import.meta.url), "utf8"));
  assert.equal(version, pkg.version, "bump package.json and sw.js VERSION together");
});

test("service worker skips waiting only to replace a known-broken version", async () => {
  const sw = (await read("sw.js")).replace(/\/\/.*$/gm, "");
  const install = sw.match(/addEventListener\("install"[\s\S]*?\n\}\);/)?.[0] ?? "";
  assert.ok(install, "install handler found");
  const calls = install.match(/skipWaiting/g) ?? [];
  assert.equal(calls.length, 1);
  assert.match(install, /if \(keys\.some\(\(key\) => BROKEN_CACHES\.includes\(key\)\)\) await self\.skipWaiting\(\);/);
  assert.match(sw, /const BROKEN_CACHES = \["pocket-shell-0\.1\.0"\];/);
});

test("manifest is installable and its icons exist", async () => {
  const manifest = JSON.parse(await read("manifest.webmanifest"));
  assert.equal(manifest.display, "standalone");
  assert.ok(manifest.name && manifest.short_name && manifest.start_url);
  const sizes = manifest.icons.map((i) => i.sizes);
  assert.ok(sizes.includes("192x192") && sizes.includes("512x512"));
  assert.ok(manifest.icons.some((i) => i.purpose === "maskable"));
  for (const icon of manifest.icons) assert.ok((await stat(app + icon.src)).size > 0, icon.src);
});

test("all asset paths in index.html are relative, so the app works under any subpath", async () => {
  const html = await read("index.html");
  const refs = [...html.matchAll(/(?:href|src)="([^"#][^"]*)"/g)].map((m) => m[1]);
  assert.ok(refs.length > 0);
  for (const ref of refs) assert.doesNotMatch(ref, /^(\/|https?:)/, ref);
});

test("the CSP in _headers allows exactly the inline theme script in index.html", async () => {
  const html = await read("index.html");
  const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  assert.equal(inline.length, 1, "exactly one inline script");
  const hash = createHash("sha256").update(inline[0]).digest("base64");
  const headers = await read("_headers");
  assert.ok(headers.includes(`'sha256-${hash}'`), `update _headers script-src to 'sha256-${hash}'`);
});
