// Run a studio page without a browser and keep every piece of markup that it writes.
// It answers just enough of the page's calls for the engine to run. Layout, focus and styles need a real browser.
import { loadPage } from "../studio/build.mjs";

export function openPage(index, swap) {
  const html = [], byId = new Map(), later = [], onDocument = {}, copied = [], none = () => {};
  let refuses = false;
  class Element {
    constructor(empty) { Object.assign(this, { dataset: {}, style: {}, value: "", on: {}, empty, offsetWidth: 400, offsetHeight: 300, clientWidth: 1200, clientHeight: 800 }); this.classList = { add: none, remove: none, contains: () => false, toggle: (name, on) => !!on }; }
    set innerHTML(text) { html.push(String(text)); this.written = String(text); this.empty = false; }
    get innerHTML() { return this.written || ""; }
    insertAdjacentHTML(where, text) { html.push(String(text)); }
    get firstChild() { return this.empty ? null : (this.first ||= new Element()); }
    get parentElement() { return new Element(); }
    get lastChild() { return (this.last ||= new Element()); }
    querySelector() { return new Element(); }
    querySelectorAll() { return []; }
    getBoundingClientRect() { return { left: 0, top: 0, right: 400, bottom: 300, width: 400, height: 300 }; }
    addEventListener(name, run) { (this.on[name] ||= []).push(run); }
    closest() { return null; }
    contains() { return false; }
    showModal() { this.open = true; }
    close() { this.open = false; }
  }
  for (const name of ["append", "remove", "focus", "setAttribute", "scrollIntoView", "setPointerCapture"]) Element.prototype[name] = none;
  const document = {
    head: new Element(), body: new Element(), activeElement: null, fonts: { ready: { then: none } }, querySelector: () => new Element(), createElement: () => new Element(),
    getElementById: (id) => byId.get(id) || byId.set(id, new Element(true)).get(id), addEventListener: (name, run) => { (onDocument[name] ||= []).push(run); },
  };
  const Studio = loadPage(index, swap, {
    document, self: {}, location: { hash: "" }, history: { replaceState: none }, performance: { now: () => 0 }, addEventListener: none, setTimeout: (run) => later.push(run),
    getSelection: () => null, navigator: { clipboard: { writeText: async (text) => { if (refuses) throw new Error("not allowed"); copied.push(text); } } },
    matchMedia: () => ({ matches: true }), requestAnimationFrame: none, cancelAnimationFrame: none, CSS: { escape: String }, ResizeObserver: class { observe() {} },
  });
  Studio.start();
  return {
    Studio, html, text: (id) => byId.get(id).textContent, markup: (id) => byId.get(id).innerHTML,
    /** Where the canvas stands: its position and zoom. */
    view: () => byId.get("world").style.transform,
    /** Press a key while nothing on the page has focus. */
    key(name) { onDocument.keydown.forEach((run) => run({ key: name, preventDefault: none })); },
    /** Press a control of the studio by its data-k value. */
    press(key) { const button = new Element(); button.dataset.k = key; onDocument.click.forEach((run) => run({ target: { closest: (s) => (s === "[data-k]" ? button : null) } })); },
    /** Every text that reached the clipboard. With refuse(), the browser stops allowing it. */
    copied, refuse() { refuses = true; },
    /** Press or type into a control inside the element with this id, such as { act: "more:SB" } in a project's drawing, the same with { dev: "c" } on one device of the stage, or { t: "hex:text.muted", value: "#000000" } in the inspector. `kind` is the type of an input. */
    use(id, { value = "", kind = "", ...data }, type = "click") { const n = new Element(); Object.assign(n.dataset, data); n.value = value; n.type = kind; n.closest = (s) => (("act" in data && s === "[data-act]") || /\bbutton\b/.test(s) ? n : s === ".k-tk" ? new Element() : s === ".k-dev" && data.dev ? n : null); byId.get(id).on[type].forEach((run) => run({ target: n, preventDefault: none })); },
    find(words) { const field = byId.get("find"); field.value = words; field.on.input.forEach((run) => run({ target: field })); },
    /** Let every waiting answer arrive. */
    settle() { while (later.length) later.shift()(); },
  };
}
