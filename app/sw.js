"use strict";

// Bump VERSION on every release that changes any file in PRECACHE, and run
// `npm run stamp` to refresh the list. A changed sw.js is what tells installed
// copies an update exists.
const VERSION = "1.40.0";
const CACHE = `pocket-shell-${VERSION}`;
// "./" is index.html. Hosts like Cloudflare redirect /index.html to /, so the
// page is cached under "./" only. Each file has the start of its SHA-256, so an
// update can tell which files the phone already has.
const PRECACHE = {
  "./": "908bec3d3f93fd9c",
  "app.js": "2c6213d84ad71a7e",
  "fold/art/balance.svg": "8199d96043cead9f",
  "fold/art/barrel.svg": "960dc62227e911b1",
  "fold/art/gear-escape.svg": "4e6ea7d2cdfec745",
  "fold/art/gear-great.svg": "108c6516f7227ce4",
  "fold/art/gear-pinion.svg": "f3c440211562e4a0",
  "fold/art/gear-third.svg": "3ffe430e02f2478a",
  "fold/art/gear-wheel.svg": "1a3aa042104f7d02",
  "fold/art/grain.svg": "ebc7780ac71ae453",
  "fold/art/hairspring.svg": "be994a64f7539cc8",
  "fold/art/heartspring.svg": "bc4b7839cfbad918",
  "fold/art/key.svg": "f41ef8111852a0b8",
  "fold/campaign-ui.js": "c29935926270063a",
  "fold/campaign.js": "36c27642c68ac9be",
  "fold/coach.js": "21282354ffc54cb6",
  "fold/content.js": "2a684b33cb5f5689",
  "fold/gen.js": "af77042d605f8e14",
  "fold/guide.js": "fcfb09d574972996",
  "fold/machine-specs.js": "3d28abc9ab1933a5",
  "fold/machine.js": "97711684682b0bd2",
  "fold/main.js": "7dec403f171f813e",
  "fold/save.js": "6259bce744b3c9dd",
  "fold/sim.js": "be79fe75d5d01c61",
  "fold/sound.js": "b6730d24fa43ae49",
  "fold/springsound.js": "2293a4c94301ba8b",
  "fold/words.js": "db3c96cb692f560e",
  "fonts/OFL.txt": "108b4e57c9c796d3",
  "fonts/archivo.woff2": "4c98b9d490d1698e",
  "game/audio.js": "d4a088d51df27b90",
  "game/input.js": "c3ceb939328deac6",
  "game/levels.js": "7d1233da7f1792cc",
  "game/main.js": "ac23b0f295be3eee",
  "game/render.js": "4a4493c3ff0f9190",
  "game/save.js": "edfd1b3b8ac9eb82",
  "game/sim.js": "0bac75939b5400c5",
  "icons/apple-touch-icon.png": "b9b68cd18a25bedb",
  "icons/icon-192.png": "396e025f515cb7ec",
  "icons/icon-512.png": "56961d2f48158c75",
  "icons/icon.svg": "5b4b20a0ae8e9f9c",
  "icons/maskable-512.png": "ce9cfdeaa7e6deea",
  "lattice/levels.js": "c368172fd4edfe50",
  "lattice/loom-art.js": "f151e5f47e5011ef",
  "lattice/loom-map.js": "0251e85159910596",
  "lattice/loom-save.js": "ba614456bdc6f32f",
  "lattice/loom-ui.js": "4045fc0a355cf230",
  "lattice/loom.js": "4664637a7b54d83b",
  "lattice/main.js": "0aecef85b6b7a8d8",
  "lattice/save.js": "89a2d9e8af03e0b1",
  "lattice/scenes.js": "11764b2c14a4a7e5",
  "lattice/sim.js": "b71971221bd8e0d9",
  "lattice/trials.js": "2e4155ba2d5e83e2",
  "lattice/weft-pars.js": "8981717b8a572d34",
  "lattice/weft-trials.js": "f403f2e259662d48",
  "lattice/yarn.js": "7356afdd1a14b5bb",
  "manifest.webmanifest": "a5f45672564f70df",
  "palimpsest/content/documents.js": "6f3c26cefb04c962",
  "palimpsest/content/index.js": "a4b98918cf55f53e",
  "palimpsest/content/plates.js": "b4d9afca39ac7e12",
  "palimpsest/content/puzzles.js": "f955b0648e569d37",
  "palimpsest/content/scenes.js": "4835f965ac4dbd28",
  "palimpsest/content/truth.js": "5e1a8e7b8e1c5cb8",
  "palimpsest/engine/cabinet.js": "a8ec650e7d76afa4",
  "palimpsest/engine/conditions.js": "ae04aa76b8fd0701",
  "palimpsest/engine/expedition.js": "88d8b4326a72367a",
  "palimpsest/engine/grid.js": "051b35baa4353855",
  "palimpsest/engine/history.js": "4ba984d5006961c9",
  "palimpsest/engine/ink.js": "2b0587592f225aff",
  "palimpsest/engine/puzzles.js": "782e48a8b70de387",
  "palimpsest/engine/rng.js": "3b272734fbf86946",
  "palimpsest/engine/rules.js": "d9d6a38aebd685a3",
  "palimpsest/journal.js": "9f1ce95a04beb454",
  "palimpsest/letters.js": "fec35fce71afd6d6",
  "palimpsest/main.js": "e3842e97be0f92b9",
  "palimpsest/palimpsest.css": "f0d077a99b7dcb12",
  "palimpsest/restore.js": "902547a965b353b3",
  "palimpsest/save.js": "cc9cf9fa10f8e3f1",
  "palimpsest/scenes/crossing.js": "47f9f13ebadc7c00",
  "palimpsest/scenes/darkroom.js": "2625a778be7dc142",
  "palimpsest/scenes/drawing.js": "23a873b89d5d73a4",
  "palimpsest/scenes/dynamo.js": "cabc2eae200d008d",
  "palimpsest/scenes/furnace.js": "6895fe85fd92a13a",
  "palimpsest/scenes/key.js": "f37fa4044e5640a4",
  "palimpsest/scenes/laboratory.js": "42908435e1f35d5d",
  "palimpsest/scenes/lodge.js": "ae94adee090f431c",
  "palimpsest/scenes/passage.js": "c08c2f7048000ab4",
  "palimpsest/scenes/pictures.js": "6a9b070e43f8ffff",
  "palimpsest/scenes/records.js": "65a8223edc1429e7",
  "palimpsest/scenes/refectory.js": "6a07c7a403de7993",
  "palimpsest/scenes/sketch.js": "d1478f3c9e1c347e",
  "palimpsest/scenes/twelfth.js": "cbf01772d10e2774",
  "palimpsest/scenes/vestibule.js": "c87c6586789db6fb",
  "palimpsest/trestle.js": "d9b136a3003f822b",
  "palimpsest/ui/board.js": "c0d6b8b3b4255c5d",
  "palimpsest/ui/document.js": "565c241dafd1d88b",
  "palimpsest/ui/dom.js": "cc245c518fdf702c",
  "palimpsest/ui/expedition.js": "fbd2532885957eb2",
  "palimpsest/ui/hub.js": "f3d4c01d01b44a47",
  "palimpsest/ui/inspector.js": "7f0a727735f1db25",
  "palimpsest/ui/journal.js": "17734fe83d7a9790",
  "palimpsest/ui/plan.js": "a6b6f3c5b94e35ab",
  "palimpsest/ui/scene.js": "88cbc244f90d5f66",
  "palimpsest/ui/trestle.js": "9f104a202fdbf55e",
  "palimpsest/ui/words.js": "acaa56777b7adf9e",
  "styles.css": "3def8cda324e3ed3",
  "themes.js": "43f8a2845ce91a95",
};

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

async function fingerprint(response) {
  const digest = await crypto.subtle.digest("SHA-256", await response.clone().arrayBuffer());
  return Array.from(new Uint8Array(digest).slice(0, 8), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

// Puts one file in the cache: from a version already on the phone if that has
// the very same file, or else from the network.
async function keep(cache, had, path, print) {
  // The page is always fetched, since its headers (the CSP) can change alone.
  for (const old of path === "./" ? [] : had) {
    const same = await old.match(path);
    if (!same || (await fingerprint(same)) !== print) continue;
    await cache.put(path, same);
    return;
  }
  const response = await fetch(new Request(path, { cache: "reload" }));
  if (!response.ok) throw new Error(`Precache failed for ${path}: ${response.status}`);
  // A release caught half published would mix two versions for good. This
  // install fails instead, the version in use stays, and the browser tries
  // again on a later visit.
  if ((await fingerprint(response)) !== print) throw new Error(`Precache failed for ${path}: not the file this version lists`);
  await cache.put(path, await cleanCopy(response));
}

self.addEventListener("install", (event) => {
  // Updates wait until the person taps Update. The only exception is replacing
  // a broken version that cannot show the Update banner.
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      const cache = await caches.open(CACHE);
      // This version's own cache too: an install cut short left part of it.
      const had = await Promise.all(keys.filter((key) => key.startsWith("pocket-shell-")).map((key) => caches.open(key)));
      await Promise.all(Object.entries(PRECACHE).map(([path, print]) => keep(cache, had, path, print)));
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
