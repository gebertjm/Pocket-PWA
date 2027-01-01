// The street: two locksmiths' shops, near enough to shake hands across it. Plain for now.
import { icon } from "../quiet/dom.js";

const key = (x, y, turn) => `<g class="lk-street__sign" transform="translate(${x} ${y}) rotate(${turn})"><circle r="8" fill="none" stroke-width="4"/><path d="M8 0h20M22 0v7M28 0v9" fill="none" stroke-width="4"/></g>`;
const shop = (x, door) => `<path class="lk-street__wall" d="M${x} 20h132v120H${x}z"/><path class="lk-street__roof" d="M${x - 6} 24l12-18h120l12 18z"/><path class="lk-street__lit" d="M${x + (door ? 56 : 12)} 66h64v44h-64z"/><path class="lk-street__bars" d="M${x + (door ? 88 : 44)} 66v44M${x + (door ? 56 : 12)} 88h64"/><path class="lk-street__door" d="M${x + (door ? 12 : 88)} 72h32v68h-32z"/><circle class="lk-street__knob" cx="${x + (door ? 38 : 94)}" cy="108" r="2.6"/><path class="lk-street__lit" d="M${x + 30} 34h18v18h-18zM${x + 84} 34h18v18h-18z"/>`;

export const street = () => icon("0 0 320 150", `<path class="lk-street__sky" d="M0 0h320v150H0z"/>${shop(8, true)}${shop(180, false)}<path class="lk-street__ground" d="M0 138h320v12H0z"/>${key(146, 58, 90)}${key(174, 58, 90)}`, "lk-street");
