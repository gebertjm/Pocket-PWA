// Small helpers for building the page and its drawings.
export function html(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") node.className = v;
    else if (k === "text") node.textContent = v;
    else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else if (v === true) node.setAttribute(k, "");
    else if (v !== false && v !== undefined && v !== null) node.setAttribute(k, v);
  }
  for (const c of [].concat(children)) if (c) node.append(c);
  return node;
}

export function draw(tag, attrs = {}, children = []) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null && v !== false) node.setAttribute(k, v);
  for (const c of [].concat(children)) if (c) node.append(c);
  return node;
}

export const button = (text, onclick, { cls = "", ...rest } = {}) => html("button", { type: "button", class: `pal-button ${cls}`.trim(), text, onclick, ...rest });
// One of a few things to choose, which stays down while it's chosen.
export const pin = (on, props, children) => html("button", { type: "button", class: `pal-button pal-pin${on ? " is-on" : ""}`, "aria-pressed": String(on), ...props }, children);

// For when the browser won't keep something.
export const UNSAVED = "This couldn't be saved. Storage may be full or blocked.";
export const unsaved = (failed) => (failed ? html("p", { class: "pal-say__wrong", role: "alert", text: UNSAVED }) : null);

// A dialog over the screen. Closes on its button, Escape, or a tap outside.
export function openDialog(host, title, build) {
  const dialog = html("dialog", { class: "pal-dialog", "aria-label": title });
  const close = () => dialog.close();
  dialog.append(
    html("div", { class: "pal-dialog__head" }, [html("h2", { text: title }), button("Close", close, { cls: "pal-button--quiet" })]),
    html("div", { class: "pal-dialog__body" }, build(close)),
  );
  dialog.addEventListener("click", (event) => { if (event.target === dialog) close(); });
  dialog.addEventListener("close", () => dialog.remove());
  host.append(dialog);
  dialog.showModal();
  return dialog;
}
