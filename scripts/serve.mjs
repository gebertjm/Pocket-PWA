// Tiny static server for local development and browser tests. Serves app/ only.
// Run: npm start   (PORT=4173 by default)
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

// POCKET_ROOT lets tests serve a temporary copy of app/ (used by the update test).
const root = normalize((process.env.POCKET_ROOT || fileURLToPath(new URL("../app/", import.meta.url))) + sep);
const port = process.env.PORT === undefined ? 4173 : Number(process.env.PORT); // PORT=0 picks a free port
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};

// Mirror Cloudflare's _headers file (exact paths and "/*") so tests see production headers.
async function loadHeaders() {
  const rules = [];
  const text = await readFile(join(root, "_headers"), "utf8").catch(() => "");
  let current = null;
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    if (!/^\s/.test(line)) rules.push((current = { path: line.trim(), headers: {} }));
    else if (current) {
      const i = line.indexOf(":");
      current.headers[line.slice(0, i).trim()] = line.slice(i + 1).trim();
    }
  }
  return rules;
}
const headerRules = await loadHeaders();
const headersFor = (pathname) =>
  Object.assign({}, ...headerRules.filter((r) => r.path === "/*" || r.path === pathname).map((r) => r.headers));

const server = createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url, "http://localhost");
    if (process.env.POCKET_LOG) console.log(`GET ${pathname}`); // tests count downloads
    // Like Cloudflare (Pages and Workers assets), redirect /x/index.html to /x/.
    if (pathname.endsWith("/index.html")) {
      res.writeHead(307, { Location: pathname.slice(0, -"index.html".length) }).end();
      return;
    }
    let file = normalize(join(root, decodeURIComponent(pathname)));
    if (!(file + sep).startsWith(root)) {
      res.writeHead(403).end();
      return;
    }
    if ((await stat(file).catch(() => null))?.isDirectory()) file = join(file, "index.html");
    if (file.slice(root.length).startsWith("_")) throw new Error("host config is not served");
    const body = await readFile(file);
    res.writeHead(200, {
      "Content-Type": types[extname(file)] || "application/octet-stream",
      "Cache-Control": "no-cache",
      ...headersFor(pathname),
    });
    res.end(body);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain" }).end("Not found");
  }
});
server.listen(port, "127.0.0.1", () => console.log(`Pocket on http://127.0.0.1:${server.address().port}/`));
