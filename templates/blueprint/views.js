/* What the specification files cannot hold: how screens and components look, and how the prototype moves.
   Everything else on the canvas comes from the files. Without an entry here a screen or component still
   gets a board that lists what the files say about it. The full format is in studio/README.md.
   The sample below has one screen, one command and one refusal. Replace it together with mock.js. */
const { attr, esc } = Studio;
const button = (text, { act, state = "", busy = false } = {}) => `<button type="button" class="button${state === "Focus" ? " is-focus" : ""}" data-c="CMP-01"${attr({ "data-act": act, disabled: busy || state === "Disabled", "aria-busy": busy && "true" })}>${text}</button>`;

/* `s` is what one device knows: the last answers of the server and what is still on its way. */
const list = (s) => `<div class="product screen"><h1>Things to borrow</h1>${s.refused ? `<p class="refused" role="alert">${s.refused}</p>` : ""}
  ${(s.items || []).map((i) => `<section><h2>${esc(i.name)}</h2>${i.taken_by ? `<p>${i.taken_by === "ana" ? "You have it" : `${esc(i.taken_by)} has it`}</p>` : button(s.busy === i.id ? "Taking" : "Take", { act: `take:${i.id}`, busy: s.busy === i.id })}</section>`).join("") || "<p>Loading</p>"}</div>`;

let P; // state of the scenario that is being played
const load = () => Studio.send("phone", { method: "GET", path: "/items", role: "ana" }, "listed");
Studio.define(Studio.fromSpec({
  lang: "en", // words of the studio itself: "en" or "id"
  about: "Synthetic names and amounts. Nothing is sent or stored.",
  scope: ".product", // class of the element that carries the product's look
  paper: ["surface.page", "text.default"], // colors behind the component boards
  components: {
    "CMP-01": { width: 200, states: ["Default", "Focus", "Disabled"], tokens: ["action.primary", "action.on", "radius.control"], demo: (state) => button("Save", { state }) },
  },
  screens: {
    "SCR-01": { width: 390, dark: true, html: () => list(seed() || {}) },
  },
  prototype: {
    first: "start", api, // api() and seed() are in mock.js
    devices: { phone: { width: 390, height: 700, phone: true, name: "Phone", user: () => "Ana", html: (state) => list(state.phone) } },
    begin: (state) => { P = state; load(); },
    act(device, action, value) { // data-act="take:I-1"
      if (action === "take") { Object.assign(P[device], { busy: value, refused: "" }); Studio.send(device, { method: "POST", path: `/items/${value}/take`, role: "ana" }, "taken"); }
    },
    then: {
      listed: (answer) => { if (answer.status === 200) P.phone.items = answer.body.items; },
      taken: (answer) => { P.phone.refused = { TAKEN: "Somebody else was first.", OFFLINE: "No answer. Take it again." }[answer.body.code]; if (answer.status) load(); },
    },
    controls: () => Studio.kb("Ben takes the drill", "", "ben:I-2", "ln"), // pressing it calls commands.ben("I-2")
    commands: { ben: (id) => { api(P.db, { method: "POST", path: `/items/${id}/take`, role: "ben" }); Studio.draw(); } },
    scenes: {
      start: { title: "Two people want the drill", text: "Replace this with the first real task.", make: () => ({ db: seed(), phone: {} }), steps: [
        { on: "phone", text: "Take the ladder", done: (state) => state.db.items[0].taken_by === "ana" },
        { on: "phone", text: "Let Ben take the drill, in the simulation below", done: (state) => state.db.items[1].taken_by === "ben" },
        { on: "phone", text: "Try to take the drill", done: (state) => state.log.some((entry) => entry.status === 409) },
      ] },
    },
  },
}));
