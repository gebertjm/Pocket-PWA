"use strict";

// Bump VERSION on every release that changes any file in PRECACHE, and run
// `npm run stamp` to refresh the list. A changed sw.js is what tells installed
// copies an update exists.
const VERSION = "1.75.0";
const CACHE = `pocket-shell-${VERSION}`;
// "./" is index.html. Hosts like Cloudflare redirect /index.html to /, so the
// page is cached under "./" only. Each file has the start of its SHA-256, so an
// update can tell which files the phone already has.
const PRECACHE = {
  "./": "82495608e901444e",
  "app.js": "d2597df7459753f2",
  "ferry/art.js": "1d0aafdb1c4c4ebe",
  "ferry/code.js": "ed3fd87bbc90099b",
  "ferry/ferry.css": "249fac64630993a1",
  "ferry/fittings.js": "ad20831c280d4406",
  "ferry/landings.js": "3da691e975dbac7c",
  "ferry/looks.css": "3f38e6c9279b54b0",
  "ferry/looks.js": "a28a274ea4b080e5",
  "ferry/main.js": "46fc8781dc6090e4",
  "ferry/map.js": "e1ea985b406c110f",
  "ferry/play.js": "4ffb897a048eee4d",
  "ferry/rules.js": "10a070d07ab6d21e",
  "ferry/save.js": "7b7874a22e86caec",
  "ferry/skippers.js": "c4f730068152ee3a",
  "ferry/sound.js": "bc81364e0f8e4efd",
  "ferry/stories.js": "f0d0b21dd2ebbd7f",
  "ferry/tune.js": "5363c22fff3cea8a",
  "ferry/words.js": "034b8371e37510c1",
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
  "locks/art.js": "60958f7d808ad2ed",
  "locks/bench.js": "2d73794029fbcb90",
  "locks/code.js": "b996eba8be21248f",
  "locks/fair.js": "2b45d852d2526013",
  "locks/fairs.js": "499820207cb441f0",
  "locks/locks.css": "c1ae6011cca8fac4",
  "locks/main.js": "19ee7fa09a8dcfe4",
  "locks/more.js": "1718d7d229ac70c5",
  "locks/parts.js": "3929beecbed17afc",
  "locks/play.js": "fbf945bafddb74c5",
  "locks/rules.js": "fea0ee408ca28762",
  "locks/save.js": "a93f2f64bd740f01",
  "locks/watch.js": "652ffe7b184bd09d",
  "locks/words.js": "ee08e6f1fbe7a207",
  "manifest.webmanifest": "a5f45672564f70df",
  "opposite/bells.js": "7fe862e3dbc02d5c",
  "opposite/book.js": "7c5e646793f8882b",
  "opposite/build.js": "3ed4a37f2bca25e8",
  "opposite/deck.js": "f0cd20c8db20cfe7",
  "opposite/emblems.js": "00dd0d88b67b19d2",
  "opposite/furniture.js": "7d5a59591aafeafa",
  "opposite/house.js": "f113f27715e0c775",
  "opposite/main.js": "11f39f16b15ff441",
  "opposite/maker.js": "138ba4112f4ba5d7",
  "opposite/math.js": "7644abeb298536d7",
  "opposite/nights.js": "1d138ab6dbf2ebec",
  "opposite/opposite.css": "86b944961b686f1b",
  "opposite/pace.js": "181a4ad74d9bf07e",
  "opposite/paint.js": "bde6197392cfa0be",
  "opposite/pieces.js": "3d3550e98081341c",
  "opposite/plan.js": "d20bf51c03c8e1f7",
  "opposite/play.js": "b8cad208578a69f0",
  "opposite/reckon.js": "8ad43380a043f37c",
  "opposite/save.js": "dd3a5638e52e0adb",
  "opposite/sets.js": "c6cd68f12f210016",
  "opposite/shaders.js": "8ce7d6b2a893c6f7",
  "opposite/shell.js": "895fa92efbfdd33e",
  "opposite/sound.js": "0a96a8152da8ac75",
  "opposite/stage.js": "e50c7d2757313670",
  "opposite/story.js": "3f46945955af3181",
  "opposite/threads.js": "10cba7b5c951385f",
  "opposite/under.js": "9e89ab6563c4aba6",
  "opposite/upstairs.js": "021326f379ee449b",
  "opposite/words.js": "223f1b8b793fd0bd",
  "palimpsest/content/annexe-documents.js": "e5a6a24384cf5e01",
  "palimpsest/content/annexe-puzzles.js": "86906e65f459988c",
  "palimpsest/content/annexe-scenes.js": "1b6cc0180df123eb",
  "palimpsest/content/annexe.js": "138cd7a6ed6cf02c",
  "palimpsest/content/bare-end.js": "4f8d621bf26e7b36",
  "palimpsest/content/bare-rest.js": "97864266f8094619",
  "palimpsest/content/bare.js": "4d4445ade1461b28",
  "palimpsest/content/below-documents.js": "2209851d8a2031c6",
  "palimpsest/content/below-puzzles.js": "ebcf46605a452c96",
  "palimpsest/content/below-scenes.js": "d6928accc9d185c2",
  "palimpsest/content/below.js": "79a3cd15014adb7a",
  "palimpsest/content/deep-documents.js": "c3b3f26668e02ed9",
  "palimpsest/content/deep-puzzles.js": "07a6c19205e5a7a2",
  "palimpsest/content/deep-scenes.js": "1599c932b3d9dffd",
  "palimpsest/content/deep.js": "c2031caeedb27bb7",
  "palimpsest/content/documents.js": "6f3c26cefb04c962",
  "palimpsest/content/epilogue.js": "2beb2629e3511b59",
  "palimpsest/content/fair-documents.js": "c355fadf35df3833",
  "palimpsest/content/fair-puzzles.js": "a9f8b5b84cc77613",
  "palimpsest/content/fair-scenes.js": "3ef3ec8258e27077",
  "palimpsest/content/fair.js": "ab9097dbc7ae6caa",
  "palimpsest/content/index.js": "24ff11248c9a6b98",
  "palimpsest/content/middle-scenes.js": "70dff662146aa5a1",
  "palimpsest/content/middle.js": "3b5d53aca25a58fa",
  "palimpsest/content/plates.js": "b4d9afca39ac7e12",
  "palimpsest/content/puzzles.js": "debbca701da0414d",
  "palimpsest/content/scenes.js": "ce38f7cee2b26c7f",
  "palimpsest/content/truth.js": "85c52e968a401cef",
  "palimpsest/engine/bare-end.js": "c00754718a36c150",
  "palimpsest/engine/bare.js": "addfe3b794cfbeb6",
  "palimpsest/engine/cabinet.js": "5510e173a168e2d1",
  "palimpsest/engine/conditions.js": "f8a3dd5c55b0a9fe",
  "palimpsest/engine/expedition.js": "d4e8dcbde417132d",
  "palimpsest/engine/grid.js": "051b35baa4353855",
  "palimpsest/engine/grounds.js": "916cc9eaa5e5fade",
  "palimpsest/engine/history.js": "7ab4466ad7714fe5",
  "palimpsest/engine/ink.js": "1fe8f71a03b84e06",
  "palimpsest/engine/middle.js": "c44a15aa71fe3e19",
  "palimpsest/engine/puzzles.js": "30d6c7b97dceffda",
  "palimpsest/engine/rng.js": "3b272734fbf86946",
  "palimpsest/engine/rules.js": "94af9576ffff52e3",
  "palimpsest/journal.js": "9f1ce95a04beb454",
  "palimpsest/letters.js": "2c1d1e65e4617f2a",
  "palimpsest/main.js": "0c81918236a3ac23",
  "palimpsest/palimpsest.css": "d15143d2e8bfc867",
  "palimpsest/restore.js": "902547a965b353b3",
  "palimpsest/save.js": "4616bf608294101e",
  "palimpsest/scenes/apparatus.js": "3ae1cb28554bd2a2",
  "palimpsest/scenes/boardroom.js": "01ae14b3c03f6424",
  "palimpsest/scenes/cartshed.js": "3cc29ac4bfdbbceb",
  "palimpsest/scenes/cloakroom.js": "558644fd47474f05",
  "palimpsest/scenes/clockroom.js": "6a78524d4a6f8bee",
  "palimpsest/scenes/cold.js": "eeeb37e742baab3b",
  "palimpsest/scenes/committee.js": "f19c8779f0772e00",
  "palimpsest/scenes/copying.js": "30eee28316fbf28b",
  "palimpsest/scenes/crossing.js": "838cf4deb91a7c08",
  "palimpsest/scenes/darkroom.js": "29dae80a60f938d1",
  "palimpsest/scenes/drafting.js": "aa3585daf1931d98",
  "palimpsest/scenes/drawing.js": "d3e04b6e733abe7c",
  "palimpsest/scenes/dynamo.js": "286369332d0c394b",
  "palimpsest/scenes/fan.js": "2c7fd05511dd109b",
  "palimpsest/scenes/field.js": "8990a532e4a63209",
  "palimpsest/scenes/furnace.js": "097957c9fb53c5e1",
  "palimpsest/scenes/gatehouse.js": "204d80039253caac",
  "palimpsest/scenes/glasshouse.js": "0c2cbd888ac78cf6",
  "palimpsest/scenes/hearth.js": "fce86d80d801fb86",
  "palimpsest/scenes/infirmary.js": "808c9e5343127a48",
  "palimpsest/scenes/instruments.js": "80db316b154b72bb",
  "palimpsest/scenes/key.js": "f37fa4044e5640a4",
  "palimpsest/scenes/kitchen.js": "aaf5ca12987cf9dd",
  "palimpsest/scenes/laboratory.js": "ff77755b575ba4bf",
  "palimpsest/scenes/landing.js": "86a2bf2da57287e6",
  "palimpsest/scenes/library.js": "65b1d7cadbfb603f",
  "palimpsest/scenes/listening.js": "2fdae1bd08a2f106",
  "palimpsest/scenes/lodge.js": "f20c954f91582f04",
  "palimpsest/scenes/loft.js": "5ad839b3c134d18c",
  "palimpsest/scenes/middle.js": "3a37178c28db6e06",
  "palimpsest/scenes/model.js": "a090431e163ad717",
  "palimpsest/scenes/motor.js": "a9dfcc689b553b18",
  "palimpsest/scenes/music.js": "e93dc90cd241efb8",
  "palimpsest/scenes/pantry.js": "dfc1773d7857ec44",
  "palimpsest/scenes/parlour.js": "8655db874ffd38af",
  "palimpsest/scenes/passage.js": "2b01867107985f7d",
  "palimpsest/scenes/pictures.js": "f54ea2a97c803039",
  "palimpsest/scenes/pump.js": "5de0c2d0d82755b8",
  "palimpsest/scenes/rags.js": "f9c447c7d152ae56",
  "palimpsest/scenes/reading.js": "c54050c7d09df673",
  "palimpsest/scenes/records.js": "b8003bc865eea6fc",
  "palimpsest/scenes/refectory.js": "399236dc6955f599",
  "palimpsest/scenes/size.js": "2067426baea60d11",
  "palimpsest/scenes/sketch.js": "3f1f1c9000e386be",
  "palimpsest/scenes/smoking.js": "29e246f3d66d4313",
  "palimpsest/scenes/space.js": "b743c33e9edf4133",
  "palimpsest/scenes/stair.js": "2bc873e5669d9123",
  "palimpsest/scenes/study.js": "f70436d8aab2840b",
  "palimpsest/scenes/telephone.js": "f99d5bcb8cbaa88e",
  "palimpsest/scenes/tracing.js": "1c471cd083c49601",
  "palimpsest/scenes/twelfth.js": "848fe6f3f04ba341",
  "palimpsest/scenes/vat.js": "87075cb144dfccdd",
  "palimpsest/scenes/vestibule.js": "4fbd485fa6c3c5de",
  "palimpsest/scenes/waiting.js": "6415d30b2bf7cc07",
  "palimpsest/scenes/yours.js": "887bbfd13be100e1",
  "palimpsest/trestle.js": "1c9be908a7acb06f",
  "palimpsest/ui/bare-end.js": "79273cfed965fca3",
  "palimpsest/ui/bare.js": "267a97ee2164ed80",
  "palimpsest/ui/board.js": "e01af2de492a9312",
  "palimpsest/ui/document.js": "525aff675ab3a951",
  "palimpsest/ui/dom.js": "bb4a2089b0808e98",
  "palimpsest/ui/expedition.js": "f6840bfddaf47b96",
  "palimpsest/ui/hub.js": "5bc4cfd0dcd02a78",
  "palimpsest/ui/inspector.js": "5041f4390e98c81f",
  "palimpsest/ui/journal.js": "385518fb01b0e699",
  "palimpsest/ui/keep.js": "afd0639f3424ae50",
  "palimpsest/ui/middle.js": "31e21f21f1819e71",
  "palimpsest/ui/plan.js": "0b209ed11532f1bf",
  "palimpsest/ui/scene.js": "a0b69b29fc431d29",
  "palimpsest/ui/trestle.js": "2aeaa98cda743a58",
  "palimpsest/ui/wishes.js": "12acbe52bbee519e",
  "palimpsest/ui/words.js": "68441b785c225dd4",
  "quiet/after.js": "71a347cd720d1491",
  "quiet/almanac.js": "3c0440ef74136061",
  "quiet/art.js": "b0dd6dcf4820d49e",
  "quiet/dom.js": "76efe6f39af72874",
  "quiet/hub.js": "6a84f34accc7d6ac",
  "quiet/later.js": "52761b586370d963",
  "quiet/lines.js": "921c476f19ca5ea9",
  "quiet/looks.js": "a4eaca9a688ea451",
  "quiet/main.js": "0298ad96eb6c0f16",
  "quiet/pages.js": "4a584e10796a3955",
  "quiet/paper.js": "dfe697500dd7852c",
  "quiet/people.js": "3055a5180d0541fe",
  "quiet/play.js": "b517dda01e14f14b",
  "quiet/quiet.css": "4e28e34636529e16",
  "quiet/ring.js": "f6d8e3cf44c88669",
  "quiet/save.js": "4a19dd271a85d647",
  "quiet/sound.js": "1d4da4d35ed0bba3",
  "quiet/story.js": "4dd2001028a02e1c",
  "quiet/stray.js": "66eb631159631693",
  "quiet/strip.js": "63a9e4e06c2074e8",
  "quiet/tolling.js": "7df12a5c95d7a0f3",
  "quiet/towns.js": "a4d9c318fd120b98",
  "quiet/water.js": "3cafb41e72eca991",
  "quiet/words.js": "daea4820c3676830",
  "stopover/book.js": "d7d0af0a01530bf0",
  "stopover/code.js": "19e74ecb9fb230b2",
  "stopover/deep.js": "bf42e5390bc658fc",
  "stopover/fair.js": "388266c371029998",
  "stopover/flat.js": "1f002203a64865df",
  "stopover/flock.js": "5b69f7292d123c6c",
  "stopover/kin.js": "61b183ebc0684260",
  "stopover/light.js": "c2a9abd04c4f0244",
  "stopover/looks.css": "4ab006783fad385c",
  "stopover/looks.js": "27c13d198e75ba87",
  "stopover/main.js": "dfb167538fc9fd01",
  "stopover/pen.js": "00564e5d99b036f8",
  "stopover/pieces.js": "4cb7f205c9847390",
  "stopover/play.js": "0ebacc5545e7d5b3",
  "stopover/print.js": "46e3de6f146dd6fd",
  "stopover/proof.js": "8aa506bcdc627f87",
  "stopover/rules.js": "680246604943bb91",
  "stopover/save.js": "c80515dbade3d5b6",
  "stopover/shapes.js": "2ea0fc931d7dcfde",
  "stopover/song.js": "c968d847df4e8be4",
  "stopover/stopover.css": "1594321463873395",
  "stopover/tongue.js": "b06f24e2102b8990",
  "stopover/wash.js": "4db49de74feb127e",
  "stopover/week.js": "c3e4dafdb857ae25",
  "stopover/words.js": "324c12590430628f",
  "styles.css": "0edf8e5c4a78d37c",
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
