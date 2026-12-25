/* Drawn screens, components and one prototype. The rest of the canvas comes from spec/. */
const { attr, esc } = Studio;
const MEALS = { soto: ["Soto ayam", "Clear chicken soup with rice"], pecel: ["Pecel", "Vegetables with peanut sauce"], gudeg: ["Gudeg", "Young jackfruit, egg and rice"] };

function meal(id, { on = false, locked = false, focus = false } = {}) {
  const [name, note] = MEALS[id];
  return `<button type="button" class="meal${on ? " on" : ""}${focus ? " is-focus" : ""}" data-c="CMP-01"${attr({ "data-act": "pick:" + id, "aria-pressed": String(on), disabled: locked })}><span><b>${name}</b><small>${note}</small></span>${on ? `<em>${locked ? "Ordered" : "Chosen"}</em>` : ""}</button>`;
}
const button = (text, { act = "", off = false, busy = false, focus = false } = {}) => `<button type="button" class="go${focus ? " is-focus" : ""}" data-c="CMP-02"${attr({ "data-act": act, disabled: off || busy, "aria-busy": busy && "true" })}>${text}</button>`;
const refusal = (title, text) => `<div class="no" role="alert" data-c="CMP-03"><b>${title}</b><p>${text}</p></div>`;
const closed = () => refusal("Choices closed at 10:00", `The kitchen has the list. Ask ${ORGANIZER} if something is wrong.`);

const lost = () => refusal("No answer from the server", "Your last choice may or may not be on the list. Confirm the meal that you want now.");

/* The phone shows only what the server last answered, plus the row that is being picked.
   After a lost answer the stored choice is unknown, so nothing counts as saved until the next answer. */
function phone({ day, pick, busy, err }) {
  const now = pick || day.mine, unknown = err === "OFFLINE", same = !unknown && now === day.mine;
  return `<div class="rt"><header><small>Monday 28 December</small><h1>${day.open ? "What will you have?" : "Closed for today"}</h1><p>${day.open ? `Choose before ${day.closes_at}. You can change it until then.` : day.mine ? `${MEALS[day.mine][0]} is on the list for you.` : "Nothing is on the list for you."}</p></header>
    ${unknown ? lost() : !day.open ? closed() : ""}<div class="meals">${day.menu.map((id) => meal(id, { on: id === now, locked: !day.open })).join("")}</div>
    ${day.open ? `<footer>${button(busy ? "Saving" : same && day.mine ? "Saved" : unknown ? "Confirm this meal" : day.mine ? "Change my choice" : "Confirm lunch", { act: "save", off: same, busy: !!busy })}</footer>` : ""}</div>`;
}
const kitchen = (x) => `<div class="rt"><header><small>For ${ORGANIZER}</small><h1>${x.meals.length} portions</h1><p>${x.open ? "Still open until 10:00." : "Closed. This list is final."}</p></header><ul class="sum">${Object.entries(x.totals).filter(([, n]) => n).map(([id, n]) => `<li><b>${n}</b> ${MEALS[id][0]}</li>`).join("")}</ul><table><tbody>${x.meals.map((m) => `<tr><th scope="row">${esc(m.person)}</th><td>${MEALS[m.meal][0]}</td></tr>`).join("")}</tbody></table><footer>${button("Copy list for the kitchen")}</footer></div>`;

const at = (now, mine) => { const db = seed(now); if (mine) db.meals.Dewi = mine; return { db, phone: { day: api(db, getDay("Dewi")).body, pick: "", busy: "", err: null } }; };
let P = null, results = runTests();
const reload = () => { P.phone.day = api(P.db, getDay("Dewi")).body; };

Studio.define(Studio.fromSpec({
  lang: "en", scope: ".rt", paper: ["surface.page", "text.default"],
  about: `Small example of a ${Studio.tool.name} blueprint. Names are synthetic. The mock runs in this page.`,
  hint: "Try “closing”, “BR-02” or “button”.",
  components: {
    "CMP-01": { width: 300, states: ["Default", "Chosen", "Focus", "Locked"], tokens: ["surface.sunken", "choice.bg", "action.primary", "radius.control", "space.row", "focus.ring"], try: { act: (d) => { d.state = "Chosen"; } }, demo: (s) => meal("soto", { on: s === "Chosen" || s === "Locked", focus: s === "Focus", locked: s === "Locked" }), stateOf: (n) => (n.disabled ? "Locked" : n.classList.contains("on") ? "Chosen" : "Default") },
    "CMP-02": { width: 240, states: ["Default", "Focus", "Disabled", "Busy"], tokens: ["action.primary", "action.on", "surface.sunken", "radius.control", "focus.ring"], try: { act: (d, action, value, later) => { d.state = "Busy"; later(() => { d.state = "Default"; }); } }, demo: (s) => button(s === "Busy" ? "Saving" : "Confirm lunch", { focus: s === "Focus", off: s === "Disabled", busy: s === "Busy" }), stateOf: (n) => (n.disabled ? "Disabled" : "Default") },
    "CMP-03": { width: 320, states: ["Closed", "Not allowed", "No answer"], tokens: ["status.refused.bg", "status.refused.fg", "radius.control"], demo: (s) => (s === "Closed" ? closed() : s === "No answer" ? lost() : refusal("Only the organizer can open this list", `Ask ${ORGANIZER} for a copy.`)) },
  },
  screens: {
    "SCR-01": { dark: true, html: () => phone({ ...at("09:10:00", "soto").phone, pick: "pecel" }) },
    "SCR-02": { html: () => phone(at("10:04:00", "soto").phone) },
    "SCR-03": { html: () => kitchen(api(at("10:04:00", "soto").db, list(ORGANIZER)).body) },
  },
  flow: [{ from: "scr-01", on: '[data-act="save"]', to: "scr-02", label: "409 closed" }],
  tests: { results: () => results, rerun: () => { results = runTests(); } },
  prototype: {
    first: "late", api,
    devices: { phone: { width: 390, height: 700, phone: true, name: "Phone", user: () => "Dewi", html: (p) => phone(p.phone) } },
    begin: (state) => { P = state; },
    from: (id) => ({ "SCR-01": () => at("09:10:00", "soto"), "SCR-02": () => at("10:04:00", "soto") })[id],
    act(dev, action, value) {
      const s = P.phone;
      if (s.busy) return;
      if (action === "pick") { s.pick = value; if (s.err !== "OFFLINE") s.err = null; Studio.draw(); }
      if (action === "save") { s.busy = "save"; Studio.send(dev, choose("Dewi", s.pick || s.day.mine), "saved"); }
    },
    then: { saved(res) { const s = P.phone; if (res.status === 200) { s.day = res.body; s.pick = ""; s.err = null; Studio.say("Your choice is saved."); } else { s.err = res.body.code; if (s.err !== "OFFLINE") { s.pick = ""; reload(); } Studio.say(s.err === "OFFLINE" ? "No answer from the server." : "Your choice was not changed."); } } },
    controls: (p) => `<div><span>Server clock ${p.db.now.slice(0, 5)}</span>${Studio.kb("Go to 10:00", "fast-forward", "close", "ln", { disabled: p.db.now >= CLOSES })}</div>`,
    commands: { close: () => { P.db.now = CLOSES; Studio.draw(); } },
    help: { close: () => { P.db.now = CLOSES; Studio.draw(); } },
    scenes: {
      late: { title: "One minute too late", text: "Dewi wants to change her lunch while the day closes. The earlier choice must stay.", make: () => at("09:10:00", "soto"), steps: [
        { on: "phone", text: "Dewi picks another meal", done: (p) => !!p.phone.pick || p.log.length > 0 },
        { on: "phone", text: "The server clock reaches 10:00", done: (p) => p.db.now >= CLOSES, help: "close", label: "Go to 10:00" },
        { on: "phone", text: "Dewi confirms and is refused. Soto stays on the list", done: (p) => p.log.some((l) => l.status === 409) && p.db.meals.Dewi === "soto" },
      ] },
      change: { title: "Change before closing", text: "A second choice replaces the first one.", make: () => at("08:30:00"), steps: [
        { on: "phone", text: "Dewi chooses and confirms", done: (p) => p.log.some((l) => l.status === 200) },
        { on: "phone", text: "Dewi changes her choice", done: (p) => p.log.filter((l) => l.status === 200).length > 1 },
      ] },
    },
  },
}));
