// Touch buttons and keyboard -> one input record per simulation frame.
// A press shorter than a frame is latched so it is never lost.

const KEYS = {
  ArrowLeft: "left", KeyA: "left",
  ArrowRight: "right", KeyD: "right",
  ArrowUp: "jump", KeyW: "jump", Space: "jump", KeyZ: "jump",
  KeyE: "pocket", KeyX: "pocket", ShiftLeft: "pocket", ShiftRight: "pocket",
};
const ACTIONS = ["left", "right", "jump", "pocket"];

export class Input {
  constructor(controls, surfaces = []) {
    this.controls = controls;
    this.buttons = [...controls.querySelectorAll("[data-action]")];
    this.held = Object.fromEntries(ACTIONS.map((a) => [a, false]));
    this.latched = Object.fromEntries(ACTIONS.map((a) => [a, false]));
    this.pointers = new Map(); // pointerId -> action
    this.keys = new Set();
    this.enabled = false;

    const onPointer = (event) => this.pointer(event);
    for (const type of ["pointerdown", "pointermove", "pointerup", "pointercancel"]) {
      controls.addEventListener(type, onPointer);
    }
    controls.addEventListener("contextmenu", (e) => e.preventDefault());
    // iOS treats a thumb held on a button as a long press: it starts selecting
    // text, shows the magnifier and cancels the touch, which froze the
    // controls. Claiming the touch stops all of that; pointer events still come.
    for (const el of [controls, ...surfaces]) {
      el.addEventListener("touchstart", (e) => e.preventDefault(), { passive: false });
    }
    window.addEventListener("keydown", (e) => this.key(e, true));
    window.addEventListener("keyup", (e) => this.key(e, false));
    window.addEventListener("blur", () => this.clear());
  }

  actionAt(x, y) {
    // Generous hit areas: the nearest button within 24px of its edge.
    let best = null;
    let bestD = Infinity;
    for (const b of this.buttons) {
      const r = b.getBoundingClientRect();
      const dx = Math.max(r.left - x, 0, x - r.right);
      const dy = Math.max(r.top - y, 0, y - r.bottom);
      const d = Math.hypot(dx, dy);
      if (d <= 24 && d < bestD) {
        best = b.dataset.action;
        bestD = d;
      }
    }
    return best;
  }

  pointer(event) {
    if (!this.enabled) return;
    event.preventDefault();
    if (event.type === "pointerup" || event.type === "pointercancel") {
      this.pointers.delete(event.pointerId);
    } else if (event.type === "pointerdown" || this.pointers.has(event.pointerId)) {
      if (event.type === "pointerdown") {
        try {
          // Keep receiving this finger's moves even if it slides off the controls.
          this.controls.setPointerCapture(event.pointerId);
        } catch {
          // The pointer is already gone (or synthetic); nothing to capture.
        }
      }
      const action = this.actionAt(event.clientX, event.clientY);
      // Sliding a thumb between the direction buttons switches direction;
      // jump and pocket only start on a fresh press.
      const prev = this.pointers.get(event.pointerId);
      if (event.type === "pointermove" && action !== prev && (action === "jump" || action === "pocket")) return;
      this.pointers.set(event.pointerId, action);
    }
    this.refresh();
  }

  key(event, down) {
    const action = KEYS[event.code];
    if (!this.enabled || !action) return;
    event.preventDefault();
    if (down) this.keys.add(event.code);
    else this.keys.delete(event.code);
    this.refresh();
  }

  refresh() {
    const now = Object.fromEntries(ACTIONS.map((a) => [a, false]));
    for (const a of this.pointers.values()) if (a) now[a] = true;
    for (const code of this.keys) now[KEYS[code]] = true;
    for (const a of ACTIONS) {
      if (now[a] && !this.held[a]) this.latched[a] = true;
      this.held[a] = now[a];
    }
    for (const b of this.buttons) b.classList.toggle("is-down", this.held[b.dataset.action]);
  }

  sample() {
    const out = {};
    for (const a of ACTIONS) {
      out[a] = this.held[a] || this.latched[a];
      this.latched[a] = false;
    }
    return out;
  }

  clear() {
    this.pointers.clear();
    this.keys.clear();
    this.refresh();
    for (const a of ACTIONS) this.latched[a] = false;
  }
}
