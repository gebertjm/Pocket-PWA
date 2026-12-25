"use strict";

// Bump VERSION on every release that changes any file in PRECACHE.
// A changed sw.js is what tells installed copies an update exists.
const VERSION = "1.39.0";
const CACHE = `pocket-shell-${VERSION}`;
// "./" is index.html. Hosts like Cloudflare redirect /index.html to /, so the
// page is cached under "./" only.
const PRECACHE = [
  "./",
  "styles.css",
  "app.js",
  "themes.js",
  "manifest.webmanifest",
  "icons/icon.svg",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/maskable-512.png",
  "icons/apple-touch-icon.png",
  "game/main.js",
  "game/sim.js",
  "game/levels.js",
  "game/render.js",
  "game/input.js",
  "game/audio.js",
  "game/save.js",
  "lattice/main.js",
  "lattice/sim.js",
  "lattice/levels.js",
  "lattice/save.js",
  "lattice/trials.js",
  "lattice/weft-trials.js",
  "lattice/weft-pars.js",
  "lattice/loom-map.js",
  "lattice/loom.js",
  "lattice/loom-save.js",
  "lattice/loom-ui.js",
  "lattice/loom-art.js",
  "lattice/scenes.js",
  "lattice/yarn.js",
  "fold/content.js",
  "fold/sim.js",
  "fold/gen.js",
  "fold/guide.js",
  "fold/save.js",
  "fold/sound.js",
  "fold/words.js",
  "fold/main.js",
  "fold/machine.js",
  "fold/campaign.js",
  "fold/campaign-ui.js",
  "fold/coach.js",
  "fold/machine-specs.js",
  "fold/springsound.js",
  "fold/art/gear-great.svg",
  "fold/art/heartspring.svg",
  "fold/art/gear-wheel.svg",
  "fold/art/gear-third.svg",
  "fold/art/gear-pinion.svg",
  "fold/art/gear-escape.svg",
  "fold/art/balance.svg",
  "fold/art/hairspring.svg",
  "fold/art/barrel.svg",
  "fold/art/key.svg",
  "fold/art/grain.svg",
  "palimpsest/content/documents.js",
  "palimpsest/content/index.js",
  "palimpsest/content/plates.js",
  "palimpsest/content/puzzles.js",
  "palimpsest/content/scenes.js",
  "palimpsest/content/truth.js",
  "palimpsest/engine/cabinet.js",
  "palimpsest/engine/conditions.js",
  "palimpsest/engine/expedition.js",
  "palimpsest/engine/grid.js",
  "palimpsest/engine/history.js",
  "palimpsest/engine/ink.js",
  "palimpsest/engine/puzzles.js",
  "palimpsest/engine/rng.js",
  "palimpsest/engine/rules.js",
  "palimpsest/journal.js",
  "palimpsest/letters.js",
  "palimpsest/main.js",
  "palimpsest/palimpsest.css",
  "palimpsest/restore.js",
  "palimpsest/save.js",
  "palimpsest/scenes/crossing.js",
  "palimpsest/scenes/darkroom.js",
  "palimpsest/scenes/drawing.js",
  "palimpsest/scenes/dynamo.js",
  "palimpsest/scenes/furnace.js",
  "palimpsest/scenes/key.js",
  "palimpsest/scenes/laboratory.js",
  "palimpsest/scenes/lodge.js",
  "palimpsest/scenes/passage.js",
  "palimpsest/scenes/pictures.js",
  "palimpsest/scenes/records.js",
  "palimpsest/scenes/refectory.js",
  "palimpsest/scenes/sketch.js",
  "palimpsest/scenes/twelfth.js",
  "palimpsest/scenes/vestibule.js",
  "palimpsest/trestle.js",
  "palimpsest/ui/board.js",
  "palimpsest/ui/document.js",
  "palimpsest/ui/dom.js",
  "palimpsest/ui/expedition.js",
  "palimpsest/ui/hub.js",
  "palimpsest/ui/inspector.js",
  "palimpsest/ui/journal.js",
  "palimpsest/ui/plan.js",
  "palimpsest/ui/scene.js",
  "palimpsest/ui/trestle.js",
  "palimpsest/ui/words.js",
  "fonts/archivo.woff2",
  "fonts/OFL.txt",
];

// Version 0.1.0 cached a redirected index.html, which browsers refuse to use
// for navigations, so its pages can't load to show the Update banner.
const BROKEN_CACHES = ["pocket-shell-0.1.0"];

// Browsers reject redirected responses for navigations, so store a clean copy.
async function cleanCopy(response) {
  if (!response.redirected) return response;
  return new Response(await response.blob(), {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });
}

self.addEventListener("install", (event) => {
  // Updates wait until the person taps Update. The only exception is replacing
  // a broken version that cannot show the Update banner.
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await Promise.all(
        PRECACHE.map(async (path) => {
          const response = await fetch(new Request(path, { cache: "reload" }));
          if (!response.ok) throw new Error(`Precache failed for ${path}: ${response.status}`);
          await cache.put(path, await cleanCopy(response));
        })
      );
      const keys = await caches.keys();
      if (keys.some((key) => BROKEN_CACHES.includes(key))) await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key.startsWith("pocket-shell-") && key !== CACHE).map((key) => caches.delete(key)));
      await self.clients.claim();
    })()
  );
});

self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type === "SKIP_WAITING") {
    self.skipWaiting();
  } else if (data.type === "GET_VERSION" && event.ports[0]) {
    caches.has(CACHE).then((ready) => event.ports[0].postMessage({ version: VERSION, ready }));
  }
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    // The app is a single page: serve the cached shell, fall back to network.
    event.respondWith(
      caches.match("./", { cacheName: CACHE }).then((cached) => cached || fetch(request))
    );
    return;
  }

  event.respondWith(
    caches.match(request, { cacheName: CACHE, ignoreSearch: true }).then((cached) => cached || fetch(request))
  );
});
