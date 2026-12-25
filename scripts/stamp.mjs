// Writes the list of files in app/sw.js, with a fingerprint of each, so an
// update downloads only what changed. Run it after any change under app/.
//   npm run stamp              refresh the list
//   npm run stamp -- 1.40.0    the same, and set the version (package.json too)
import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const APP = fileURLToPath(new URL("../app/", import.meta.url));
const PACKAGE = new URL("../package.json", import.meta.url);

// The first 16 digits of a SHA-256: enough to tell versions of a file apart.
export const fingerprint = (body) => createHash("sha256").update(body).digest("hex").slice(0, 16);

// Everything that is part of the app: not sw.js, nor the host's `_` files.
export async function listFiles(root, dir = "") {
  const out = [];
  for (const entry of await readdir(join(root, dir), { withFileTypes: true })) {
    if (entry.isDirectory()) out.push(...(await listFiles(root, `${dir}${entry.name}/`)));
    else if (dir || !(entry.name === "sw.js" || entry.name.startsWith("_"))) out.push(dir + entry.name);
  }
  return out.filter((file) => !file.endsWith(".DS_Store")).sort();
}

// { path: fingerprint }, with the page as "./" (see sw.js).
export async function fingerprints(root) {
  const files = await listFiles(root);
  const pairs = await Promise.all(files.map(async (file) => [file === "index.html" ? "./" : file, fingerprint(await readFile(join(root, file)))]));
  return Object.fromEntries(pairs.sort(([a], [b]) => (a === "./" ? -1 : b === "./" ? 1 : 0)));
}

const BLOCK = /const PRECACHE = \{[^}]*\};/;

export async function stamp(root = APP, version = null) {
  const path = join(root, "sw.js");
  let sw = await readFile(path, "utf8");
  if (!BLOCK.test(sw)) throw new Error("sw.js has no PRECACHE list");
  const list = Object.entries(await fingerprints(root)).map(([file, print]) => `  "${file}": "${print}",\n`).join("");
  sw = sw.replace(BLOCK, `const PRECACHE = {\n${list}};`);
  if (version) sw = sw.replace(/const VERSION = "[^"]+"/, `const VERSION = "${version}"`);
  await writeFile(path, sw);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const version = process.argv[2] || null;
  if (version && !/^\d+\.\d+\.\d+$/.test(version)) throw new Error(`"${version}" isn't a version like 1.40.0`);
  await stamp(APP, version);
  if (version) await writeFile(PACKAGE, (await readFile(PACKAGE, "utf8")).replace(/"version": "[^"]+"/, `"version": "${version}"`));
  console.log(`app/sw.js lists ${Object.keys(await fingerprints(APP)).length} files${version ? ` as ${version}` : ""}.`);
}
