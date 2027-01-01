import { loadProgress, saveProgress, sanitizeProgress, clearProgress } from "./game/save.js";
import "./game/main.js";
import { loadLattice, saveLattice, sanitizeLattice, clearLattice } from "./lattice/save.js";
import "./lattice/main.js";
import { loadLoom, saveLoom, cleanLoom, clearLoom } from "./lattice/loom-save.js";
import "./lattice/loom-ui.js";
import { loadFold, saveFold, sanitizeFold, clearFold } from "./fold/save.js";
import "./fold/main.js";
import { loadQuiet, saveQuiet, sanitizeQuiet, clearQuiet } from "./quiet/save.js";
import { loadStopover, saveStopover, sanitizeStopover, clearStopover } from "./stopover/save.js";
import { loadFerry, saveFerry, sanitizeFerry, clearFerry } from "./ferry/save.js";
import { loadLocks, saveLocks, sanitizeLocks, clearLocks, previewOn, setPreview } from "./locks/save.js";
import { loadOpposite, saveOpposite, oppositeOn, setOpposite, clearOpposite } from "./opposite/save.js";
import { readLife } from "./opposite/story.js";
import { PALETTES, PALETTE_IDS, DEFAULT_PALETTE, themeColors } from "./themes.js";

(() => {
  const PREFS_KEY = "pocket-preferences-v1";
  const BACKUP_FORMAT = "pocket-backup";
  const BACKUP_VERSION = 50;
  const NAME_MAX = 24;
  const THEMES = ["system", "light", "dark"];
  const THEME_COLORS = { light: "#f6f1e7", dark: "#1b1a22" };
  const DEFAULTS = Object.freeze({ appName: "Pocket", theme: "system", palette: DEFAULT_PALETTE });
  const ROUTES = ["home", "games", "play", "lattice", "loom", "fold", "palimpsest", "quiet", "stopover", "ferry", "locks", "opposite", "settings"];
  // Views that live under another tab.
  const TAB_OF = { games: "play", lattice: "play", loom: "play", fold: "play", palimpsest: "play", quiet: "play", stopover: "play", ferry: "play", locks: "play", opposite: "play" };

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const darkQuery = matchMedia("(prefers-color-scheme: dark)");
  const standaloneQuery = matchMedia("(display-mode: standalone)");

  // ---------- Preferences ----------

  function sanitizePrefs(raw) {
    const input = raw && typeof raw === "object" ? raw : {};
    const name = typeof input.appName === "string" ? input.appName.trim().slice(0, NAME_MAX) : "";
    return {
      appName: name || DEFAULTS.appName,
      theme: THEMES.includes(input.theme) ? input.theme : DEFAULTS.theme,
      palette: PALETTE_IDS.includes(input.palette) ? input.palette : DEFAULTS.palette,
    };
  }

  function loadPrefs() {
    try {
      return sanitizePrefs(JSON.parse(localStorage.getItem(PREFS_KEY)));
    } catch {
      return { ...DEFAULTS };
    }
  }

  function savePrefs(next) {
    prefs = sanitizePrefs(next);
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      toast("Couldn't save. Storage may be full or blocked.");
    }
    applyPrefs();
  }

  let prefs = loadPrefs();

  function resolvedTheme() {
    if (prefs.theme === "light" || prefs.theme === "dark") return prefs.theme;
    return darkQuery.matches ? "dark" : "light";
  }

  function applyPrefs() {
    const theme = resolvedTheme();
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.palette = prefs.palette;
    // The browser bar takes the palette's background.
    const bar = themeColors(["bg"]).bg || THEME_COLORS[theme];
    $$('meta[name="theme-color"]').forEach((meta) => meta.setAttribute("content", bar));

    $$("[data-app-name]").forEach((el) => { el.textContent = prefs.appName; });
    document.title = prefs.appName;

    const nameInput = $("#app-name-input");
    if (document.activeElement !== nameInput) nameInput.value = prefs.appName;
    $$('input[name="theme"]').forEach((radio) => { radio.checked = radio.value === prefs.theme; });
    $$('input[name="palette"]').forEach((radio) => { radio.checked = radio.value === prefs.palette; });
    const game = loadProgress();
    $("#game-sound").checked = game.sound;
    $("#game-vibrate").checked = game.vibrate;
  }

  // Every game reads its progress again, and so do the switches in Settings.
  const gameChanged = () => window.dispatchEvent(new Event("pocket:progress"));
  window.addEventListener("pocket:progress", applyPrefs);

  $("#game-sound").addEventListener("change", (event) => {
    saveProgress({ ...loadProgress(), sound: event.target.checked });
    gameChanged();
  });
  $("#game-vibrate").addEventListener("change", (event) => {
    saveProgress({ ...loadProgress(), vibrate: event.target.checked });
    gameChanged();
  });

  darkQuery.addEventListener("change", () => {
    if (prefs.theme === "system") applyPrefs();
  });

  // ---------- Routing ----------

  function currentRoute() {
    const name = location.hash.replace(/^#\/?/, "").split("/")[0];
    if (name === "locks" && !previewOn()) return "home";
    if (name === "opposite" && !oppositeOn()) return "home";
    return ROUTES.includes(name) ? name : "home";
  }

  function renderRoute({ focus = false } = {}) {
    const route = currentRoute();
    $$("[data-view]").forEach((view) => { view.hidden = view.dataset.view !== route; });
    $$("[data-tab]").forEach((tab) => {
      if (tab.dataset.tab === (TAB_OF[route] || route)) tab.setAttribute("aria-current", "page");
      else tab.removeAttribute("aria-current");
    });
    window.scrollTo(0, 0);
    if (focus) $("#main").focus({ preventScroll: true });
    for (const [name, game] of Object.entries(FETCHED)) {
      if (name === route) openGame(name);
      else game.ready?.exit();
    }
  }

  // ---------- Games fetched when they're first opened ----------
  // The Palimpsest, Quiet Hours, Stopover, Last Ferry, Locksmiths and Opposite Number,
  // so they don't slow the start of the app.
  // `ready` is the game's main.js, once it has loaded.

  const FETCHED = {
    palimpsest: { name: "The Palimpsest", fetch: () => Promise.all([import("./palimpsest/main.js"), loadStyles("palimpsest/palimpsest.css")]), ready: null, loading: null },
    quiet: { name: "Quiet Hours", fetch: () => Promise.all([import("./quiet/main.js"), loadStyles("quiet/quiet.css")]), ready: null, loading: null },
    stopover: { name: "Stopover", fetch: () => Promise.all([import("./stopover/main.js"), loadStyles("stopover/stopover.css"), loadStyles("stopover/looks.css")]), ready: null, loading: null },
    ferry: { name: "Last Ferry", fetch: () => Promise.all([import("./ferry/main.js"), loadStyles("ferry/ferry.css"), loadStyles("ferry/looks.css")]), ready: null, loading: null },
    locks: { name: "Locksmiths", fetch: () => Promise.all([import("./locks/main.js"), loadStyles("locks/locks.css")]), ready: null, loading: null },
    opposite: { name: "Opposite Number", fetch: () => Promise.all([import("./opposite/main.js"), loadStyles("opposite/opposite.css")]), ready: null, loading: null },
  };

  function loadStyles(href) {
    return new Promise((resolve, reject) => {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      link.addEventListener("load", resolve);
      link.addEventListener("error", () => { link.remove(); reject(new Error(href)); });
      document.head.append(link);
    });
  }

  async function openGame(route) {
    const game = FETCHED[route];
    const fresh = !game.ready;
    try {
      game.loading ||= game.fetch();
      [game.ready] = await game.loading;
    } catch {
      game.loading = null;
      toast(`Couldn't open ${game.name}. Try again when you're online.`);
      return;
    }
    // They may have gone elsewhere while it loaded.
    if (currentRoute() === route) game.ready.enter(location.hash.split("/")[2], { fresh });
  }

  // The Palimpsest's saves, as they are, whether or not it has been opened. Null if there
  // are none. Written after every action, so they are never behind.
  const PALIMPSEST_KEYS = { run: "pocket-palimpsest-run-v1", notes: "pocket-palimpsest-notes-v1", world: "pocket-palimpsest-world-v1", bare: "pocket-palimpsest-bare-v1" };
  function readPalimpsest() {
    const saves = Object.entries(PALIMPSEST_KEYS).map(([name, key]) => {
      try {
        return [name, JSON.parse(localStorage.getItem(key))];
      } catch {
        return [name, null];
      }
    });
    return saves.some(([, value]) => value) ? Object.fromEntries(saves) : null;
  }

  // Clears its saves whether or not it has been opened.
  function resetPalimpsest() {
    try {
      localStorage.removeItem("pocket-preview-v1"); // the switch it had before 1.39.0
      for (const key of Object.keys(localStorage)) if (key.startsWith("pocket-palimpsest-")) localStorage.removeItem(key);
    } catch {
      // Ignore, as above.
    }
    FETCHED.palimpsest.ready?.forget();
  }

  window.addEventListener("hashchange", () => renderRoute({ focus: true }));

  // ---------- Home ----------

  function greeting(date = new Date()) {
    const hour = date.getHours();
    if (hour < 5) return "Good night";
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  }

  function isStandalone() {
    return standaloneQuery.matches || navigator.standalone === true;
  }

  function isIOS() {
    const ua = navigator.userAgent;
    return /iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
  }

  let deferredInstall = null;

  function renderInstall() {
    const card = $("#install-card");
    const standalone = isStandalone();
    $$("[data-display-mode]").forEach((el) => { el.textContent = standalone ? "Installed app" : "Browser"; });
    if (standalone) {
      card.hidden = true;
      return;
    }
    const ios = isIOS();
    $("#install-steps-ios").hidden = !ios;
    $("#install-button").hidden = !deferredInstall;
    card.hidden = !ios && !deferredInstall;
  }

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredInstall = event;
    renderInstall();
  });

  window.addEventListener("appinstalled", () => {
    deferredInstall = null;
    renderInstall();
    toast("Installed. Open it from your Home Screen.");
  });

  standaloneQuery.addEventListener("change", renderInstall);

  $("#install-button").addEventListener("click", async () => {
    if (!deferredInstall) return;
    const prompt = deferredInstall;
    deferredInstall = null;
    prompt.prompt();
    await prompt.userChoice.catch(() => null);
    renderInstall();
  });

  // ---------- Connectivity ----------

  function renderOnline() {
    $("#offline-banner").hidden = navigator.onLine;
  }
  window.addEventListener("online", renderOnline);
  window.addEventListener("offline", renderOnline);

  // ---------- Service worker: offline + explicit updates ----------

  let registration = null;
  let userAcceptedUpdate = false;

  function setOfflineStatus(text) {
    $$("[data-offline-status]").forEach((el) => { el.textContent = text; });
  }

  function setVersion(text) {
    $$("[data-version]").forEach((el) => { el.textContent = text; });
  }

  function askWorker(worker, message) {
    return new Promise((resolve, reject) => {
      const channel = new MessageChannel();
      const timer = setTimeout(() => reject(new Error("timeout")), 3000);
      channel.port1.onmessage = (event) => {
        clearTimeout(timer);
        resolve(event.data);
      };
      worker.postMessage(message, [channel.port2]);
    });
  }

  async function refreshWorkerStatus() {
    if (!registration || !registration.active) {
      setOfflineStatus("Not ready yet. Open the app online once.");
      return;
    }
    try {
      const info = await askWorker(registration.active, { type: "GET_VERSION" });
      setVersion(info.version);
      setOfflineStatus(info.ready ? "Ready" : "Not ready yet. Open the app online once.");
    } catch {
      setOfflineStatus("Not ready yet. Open the app online once.");
    }
  }

  function showUpdate() {
    $("#update-banner").hidden = false;
  }

  function watchForUpdates(reg) {
    if (reg.waiting && navigator.serviceWorker.controller) showUpdate();
    reg.addEventListener("updatefound", () => {
      const incoming = reg.installing;
      if (!incoming) return;
      incoming.addEventListener("statechange", () => {
        if (incoming.state === "installed") {
          // With an existing controller this is an update; otherwise it's the first install.
          if (navigator.serviceWorker.controller) showUpdate();
        }
        if (incoming.state === "activated") refreshWorkerStatus();
      });
    });
  }

  async function setUpServiceWorker() {
    if (!("serviceWorker" in navigator)) {
      setOfflineStatus("Not supported in this browser");
      return;
    }
    try {
      registration = await navigator.serviceWorker.register("sw.js");
      watchForUpdates(registration);
      await navigator.serviceWorker.ready;
      refreshWorkerStatus();
    } catch {
      setOfflineStatus("Unavailable");
    }

    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (userAcceptedUpdate) location.reload();
      else refreshWorkerStatus();
    });
  }

  $("#update-accept").addEventListener("click", () => {
    const waiting = registration && registration.waiting;
    if (!waiting) {
      $("#update-banner").hidden = true;
      return;
    }
    userAcceptedUpdate = true;
    waiting.postMessage({ type: "SKIP_WAITING" });
  });

  $("#update-dismiss").addEventListener("click", () => {
    $("#update-banner").hidden = true;
  });

  $("#check-update").addEventListener("click", async () => {
    if (!registration) {
      toast("Offline support isn't available here.");
      return;
    }
    if (!navigator.onLine) {
      toast("Connect to the internet to check for updates.");
      return;
    }
    try {
      await registration.update();
      if (registration.waiting || registration.installing) toast("Update found.");
      else toast("You're up to date.");
    } catch {
      toast("Couldn't check right now.");
    }
  });

  $("#persist-storage").addEventListener("click", async () => {
    const note = $("#storage-note");
    if (!navigator.storage || !navigator.storage.persist) {
      note.textContent = "This browser decides on its own when to keep data. Export a backup to be safe.";
      return;
    }
    const persisted = (await navigator.storage.persisted()) || (await navigator.storage.persist());
    note.textContent = persisted
      ? "This browser will keep Pocket's data unless you clear it."
      : "The browser didn't grant this yet. Installing the app usually helps. Keep exporting backups.";
  });

  // ---------- Settings ----------

  $("#name-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const input = $("#app-name-input");
    savePrefs({ ...prefs, appName: input.value });
    input.blur();
    toast("Name saved.");
  });

  $$('input[name="theme"]').forEach((radio) => {
    radio.addEventListener("change", () => {
      if (radio.checked) savePrefs({ ...prefs, theme: radio.value });
    });
  });

  // One swatch per colour theme; each wears its own palette (data-palette).
  function swatch({ id, name }) {
    const label = document.createElement("label");
    label.className = "swatch";
    label.dataset.palette = id;
    const input = document.createElement("input");
    input.type = "radio";
    input.name = "palette";
    input.value = id;
    input.checked = id === prefs.palette;
    input.addEventListener("change", () => {
      if (input.checked) savePrefs({ ...prefs, palette: id });
    });
    const chip = document.createElement("span");
    chip.className = "swatch__chip";
    chip.setAttribute("aria-hidden", "true");
    for (const kind of ["", " swatch__dot--soft", " swatch__dot--text"]) {
      const dot = document.createElement("span");
      dot.className = `swatch__dot${kind}`;
      chip.append(dot);
    }
    const text = document.createElement("span");
    text.className = "swatch__name";
    text.textContent = name;
    label.append(input, chip, text);
    return label;
  }
  $("#palette-list").append(...PALETTES.map(swatch));

  // What isn't finished yet, for this device alone: it isn't in a backup.
  function renderPreview() {
    for (const [name, on] of [["locks", previewOn()], ["opposite", oppositeOn()]]) {
      $(`#${name}-preview`).checked = on;
      $(`#${name}-card`).hidden = !on;
    }
  }
  for (const [name, set] of [["locks", setPreview], ["opposite", setOpposite]]) {
    $(`#${name}-preview`).addEventListener("change", (event) => {
      if (!set(event.target.checked)) toast("Couldn't save that. Storage may be full or blocked.");
      renderPreview();
    });
  }
  renderPreview();

  // ---------- Backup ----------

  function buildBackup() {
    return {
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      exportedAt: new Date().toISOString(),
      data: { preferences: prefs, game: loadProgress(), lattice: loadLattice(), loom: loadLoom(), fold: loadFold(), palimpsest: readPalimpsest(), quiet: loadQuiet(), stopover: loadStopover(), ferry: loadFerry(), locks: loadLocks(), opposite: loadOpposite() },
    };
  }

  // Version 1 backups hold preferences only, version 2 adds Stash & Dash,
  // 3 adds Lattice, 4 the Loom, 5 the Loom's era II (the Weft), 6 its
  // frayed threads (`worn`), 7 era III, the Pattern (`deep`, `line`,
  // `cut`, `laid`), 8 its treadles (`treadles`, and `memo`, the map as
  // last seen) and 9 the Heart (`searched`, what the Searching Hand showed,
  // and the era's records `crossing` and `seenAtEnd`) and 10 the Crossing
  // (`run`, one under way, and `crossBest`), 11 the 1.2.0 balance pass
  // (`frayBank`, the Fray banked at a change of Doctrine, and `drawn`,
  // Springs drawn on again), 12 the colour theme (`preferences.palette`)
  // 13 Fold (`fold`: the run under way and the Journal) and 14 Fold's
  // seeded runs (`fold.run.plan`, `fold.run.slots` and `fold.history`); a
  // version 13 run has no plan and is read as the tutorial. 26 adds Fold's
  // campaign (`fold.campaign`: stars, the job under way, scenes seen); an
  // older backup's Fold gets an empty campaign. 27 adds The Palimpsest
  // (`palimpsest`: the expedition under way, the notes and the world, or null),
  // 28 its second ground, which any of the three may name, and 29 plates
  // withdrawn from an expedition (`used.withdrawn`) and a second tool (`second`).
  // 30 is an expedition on two sheets (`on`, `other`) and such a plan (`over`).
  // 31 is the fourth and last grounds, and the sheet that was signed (`signed`).
  // 32 is what comes after it: rooms in pencil (`pencil`) and a sheet between
  // two others (`up`). 34 is Bare Ground (`palimpsest.bare`), 35 all
  // four of its buildings, where there was one, and 36 its end (`bare.own`).
  // 37 adds Quiet Hours (`quiet`: puzzles solved and under way).
  // 38 lets a bell in it have a time for each hour of a night, and 39 adds the
  // answer given at its end (`quiet.choice`). 40 counts the almanac's pages
  // solved in a row (`quiet.streak`). 41 adds Stopover (`stopover`: the flock on the
  // roof, and how the others went), and 42 the flock of a day (`stopover.daily`).
  // 43 keeps the player's rules for a flock and the evenings they pointed (`rules`, `asked`), and
  // 44 has advanced flocks (`stopover.on`, longer numbers and longer offers). 45 adds
  // Last Ferry (`ferry`: the nights under way, the log and the fares), and 46 its lamps
  // (`ferry.lit`), the regulars' stories (`told`) and nights from other landings (`from`).
  // 49 adds Locksmiths (`locks`: locks tried, the bench, the shelf and the swaps).
  // 50 adds Opposite Number (`opposite`: the day under way and what's been found, or null).
  // An older Loom is migrated by cleanLoom, and older preferences get the
  // default palette. Whatever an older backup lacks is left as it is here.
  function parseBackup(text) {
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error("That file isn't valid JSON.");
    }
    if (!parsed || parsed.format !== BACKUP_FORMAT || typeof parsed.version !== "number") {
      throw new Error("That file isn't a Pocket backup.");
    }
    if (parsed.version > BACKUP_VERSION) {
      throw new Error("That backup is from a newer version. Update the app first.");
    }
    const data = parsed.data || {};
    return {
      preferences: sanitizePrefs(data.preferences),
      game: parsed.version >= 2 && data.game ? sanitizeProgress(data.game) : null,
      lattice: parsed.version >= 3 && data.lattice ? sanitizeLattice(data.lattice) : null,
      loom: parsed.version >= 4 && data.loom ? cleanLoom(data.loom) : null,
      fold: parsed.version >= 13 && data.fold ? sanitizeFold(data.fold) : null,
      palimpsest: parsed.version >= 27 && data.palimpsest && typeof data.palimpsest === "object" ? data.palimpsest : null, // cleaned by its own save.js
      quiet: parsed.version >= 37 && data.quiet ? sanitizeQuiet(data.quiet) : null,
      stopover: parsed.version >= 41 && data.stopover ? sanitizeStopover(data.stopover) : null,
      ferry: parsed.version >= 45 && data.ferry ? sanitizeFerry(data.ferry) : null,
      locks: parsed.version >= 49 && data.locks ? sanitizeLocks(data.locks) : null,
      opposite: parsed.version >= 50 && data.opposite ? readLife(data.opposite) : null,
    };
  }

  $("#export-data").addEventListener("click", async () => {
    const stamp = new Date().toISOString().slice(0, 10);
    const filename = `pocket-backup-${stamp}.json`;
    const blob = new Blob([JSON.stringify(buildBackup(), null, 2)], { type: "application/json" });
    const file = typeof File === "function" ? new File([blob], filename, { type: "application/json" }) : null;

    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: "Pocket backup" });
        return;
      } catch (error) {
        if (error && error.name === "AbortError") return;
        // Fall through to a download if sharing fails for another reason.
      }
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast("Backup exported.");
  });

  $("#import-file").addEventListener("change", async (event) => {
    const input = event.target;
    const file = input.files && input.files[0];
    input.value = "";
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      toast("That file is too large to be a Pocket backup.");
      return;
    }
    try {
      const backup = parseBackup(await file.text());
      // Fetched before anything is written, so it all goes in or none of it.
      const restore = backup.palimpsest && (await import("./palimpsest/restore.js").catch(() => { throw new Error("Couldn't open The Palimpsest's part of it. Try again when you're online."); })).restore;
      savePrefs(backup.preferences);
      if (backup.game) saveProgress(backup.game);
      if (backup.lattice) saveLattice(backup.lattice);
      if (backup.loom) saveLoom(backup.loom);
      if (backup.fold) saveFold(backup.fold);
      if (backup.quiet) saveQuiet(backup.quiet);
      if (backup.stopover) saveStopover(backup.stopover);
      if (backup.ferry) saveFerry(backup.ferry);
      if (backup.locks) saveLocks(backup.locks);
      if (backup.opposite) saveOpposite(backup.opposite);
      const kept = restore ? restore(backup.palimpsest) : true;
      if (restore) FETCHED.palimpsest.ready?.reload();
      gameChanged();
      toast(kept ? "Backup imported." : "The Palimpsest's part couldn't be saved. Storage may be full.");
    } catch (error) {
      toast(error.message);
    }
  });

  $("#reset-data").addEventListener("click", () => {
    if (!confirm("Reset Pocket on this device? Your settings and game progress will be erased.")) return;
    try {
      localStorage.removeItem(PREFS_KEY);
    } catch {
      // Ignore: defaults are applied below either way.
    }
    clearProgress();
    clearLattice();
    clearLoom();
    clearFold();
    resetPalimpsest();
    clearQuiet();
    clearStopover();
    clearFerry();
    clearLocks();
    clearOpposite();
    renderPreview();
    prefs = { ...DEFAULTS };
    gameChanged();
    toast("Pocket was reset.");
  });

  // ---------- Toast ----------

  let toastTimer = 0;
  function toast(message) {
    const el = $("#toast");
    el.textContent = message;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2800);
  }

  // ---------- Start ----------

  $("[data-greeting]").textContent = greeting();
  applyPrefs();
  renderRoute();
  renderInstall();
  renderOnline();
  setUpServiceWorker();
})();
