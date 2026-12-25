/* What the specification files cannot hold: how screens and components look, and how the prototype moves.
   Everything else on the canvas comes from the files. Without an entry here a screen or component still
   gets a board that lists what the files say about it. The full format is in studio/README.md. */
const { attr } = Studio;
const button = (text, { act, state = "", busy = false } = {}) => `<button type="button" class="button${state === "Focus" ? " is-focus" : ""}" data-c="CMP-01"${attr({ "data-act": act, disabled: busy || state === "Disabled", "aria-busy": busy && "true" })}>${text}</button>`;

/* `s` is what one device knows: the last answer of the server and what is still on its way. */
const first = (s) => `<div class="product screen"><h1>First screen</h1><p role="status">${s.told || "Replace this with the first real screen."}</p>${button(s.busy ? "Checking" : "Check the service", { act: "check", busy: !!s.busy })}</div>`;

let P; // state of the scenario that is being played
Studio.define(Studio.fromSpec({
  lang: "en", // words of the studio itself: "en" or "id"
  about: "Synthetic names and amounts. Nothing is sent or stored.",
  scope: ".product", // class of the element that carries the product's look
  paper: ["surface.page", "text.default"], // colors behind the component boards
  components: {
    "CMP-01": { width: 200, states: ["Default", "Focus", "Disabled"], tokens: ["action.primary", "action.on", "radius.control"], demo: (state) => button("Save", { state }) },
  },
  screens: {
    "SCR-01": { width: 390, dark: true, html: () => first({}) },
  },
  prototype: {
    first: "start", api, // api() and seed() are in mock.js
    devices: { phone: { width: 390, height: 700, phone: true, name: "Phone", html: (state) => first(state.phone) } },
    begin: (state) => { P = state; },
    act(device, action) {
      if (action === "check") { P[device].busy = "check"; Studio.send(device, { method: "GET", path: "/health" }, "checked"); }
    },
    then: { checked(answer) { P.phone.told = answer.status === 200 ? `The service says ${answer.body.status}.` : "No answer. Check again."; } },
    scenes: {
      start: { title: "First scenario", text: "Replace this with the first real task.", make: () => ({ db: seed(), phone: {} }), steps: [
        { on: "phone", text: "Check the service", done: (state) => state.log.some((entry) => entry.status === 200) },
      ] },
    },
  },
}));
