/* What the specification files cannot hold: how screens and components look.
   Everything else on the canvas comes from the files. Without an entry here a screen or component still
   gets a board that lists what the files say about it. The full format is in karsa/studio/README.md. */
const button = (text, { state = "" } = {}) => `<button type="button" class="button ${state === "Focus" ? "is-focus" : ""}" data-c="CMP-01"${state === "Disabled" ? " disabled" : ""}>${text}</button>`;

Studio.define(Studio.fromSpec({
  lang: "en", // words of the studio itself: "en" or "id"
  about: "Synthetic names and amounts. Nothing is sent or stored.",
  scope: ".product", // class of the element that carries the product's look
  paper: ["surface.page", "text.default"], // colors behind the component boards
  components: {
    "CMP-01": { width: 200, states: ["Default", "Focus", "Disabled"], tokens: ["action.primary", "action.on", "radius.control"], demo: (state) => button("Save", { state }) },
  },
  screens: {
    "SCR-01": { width: 390, dark: true, html: () => `<div class="product screen"><h1>First screen</h1><p>Replace this with the first real screen.</p>${button("Save")}</div>` },
  },
}));
