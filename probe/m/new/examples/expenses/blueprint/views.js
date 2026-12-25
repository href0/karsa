/* Drawn screens, components and the prototype. The rest of the canvas comes from spec/. */
const { attr, esc } = Studio;
const rp = (n) => `Rp${String(n).replace(/\B(?=(\d{3})+$)/g, ".")}`;
const MONTH = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const day = (s) => `${+s.slice(8, 10)} ${MONTH[+s.slice(5, 7) - 1]}`, clock = (s) => s.slice(11, 16);
const LIMIT = 200, STATE = { WAITING: "Waiting", APPROVED: "Approved", REJECTED: "Rejected" };
const SHAPE = { WAITING: '<circle cx="8" cy="8" r="6.2"/><path d="M8 4.6V8l2.4 1.5"/>', APPROVED: '<path d="m2.8 8.6 3.4 3.4 7-7.6"/>', REJECTED: '<path d="m3.6 3.6 8.8 8.8M12.4 3.6l-8.8 8.8"/>' };

/* ----- Components ----- */
const button = (text, { act = "", second = false, off = false, busy = false, focus = false } = {}) => `<button type="button" class="bt${second ? " second" : ""}${focus ? " is-focus" : ""}" data-c="CMP-01"${attr({ "data-act": act, disabled: off || busy, "aria-busy": busy && "true" })}>${text}</button>`;
const mark = (state) => `<span class="mark ${state.toLowerCase()}" data-c="CMP-03"><svg viewBox="0 0 16 16" aria-hidden="true">${SHAPE[state]}</svg>${STATE[state]}</span>`;
const row = (c, { focus = false } = {}) => `<button type="button" class="row${focus ? " is-focus" : ""}" data-c="CMP-02" data-act="open:${c.id}"><span class="what"><b>${esc(c.title)}</b><small>${esc(c.claimant)}, ${day(c.spent_on)}</small></span><span class="much">${rp(c.amount)}</span></button>`;
const verdict = (c, me) => (c.state === "WAITING" ? "" : `${STATE[c.state]} by ${c.decided_by === me ? "you" : esc(c.decided_by)}, ${day(c.decided_at)} at ${clock(c.decided_at)}`);
const result = (c, me) => `<div class="row read" data-c="CMP-06"><span class="what"><b>${esc(c.title)}</b><small>${day(c.spent_on)}</small></span><span class="much">${rp(c.amount)}</span><div class="how">${mark(c.state)}${c.state === "WAITING" ? "<small>No manager has decided yet</small>" : `<small>${verdict(c, me).replace(/^\w+ /, "")}</small>`}${c.reason ? `<p>${esc(c.reason)}</p>` : ""}</div></div>`;
function reason(text, { focus = false, locked = false } = {}) {
  const n = text.trim().length, over = n - LIMIT;
  return `<label class="field" data-c="CMP-04"><span>Reason</span><textarea rows="4" data-in="reason" class="${focus ? "is-focus" : ""}"${attr({ "aria-invalid": over > 0 && "true", readonly: locked })}>${esc(text)}</textarea><small${over > 0 ? " data-error" : ""}>${over > 0 ? `Too long. Remove ${over} ${over === 1 ? "character" : "characters"}.` : `${n} of ${LIMIT} characters`}</small></label>`;
}
const other = (who) => MANAGERS.find((m) => m !== who);
const MESSAGE = {
  SELF_APPROVAL: (c, who) => ["You cannot decide your own claim", `Nothing was changed. Ask ${other(who)} to decide it.`],
  ALREADY_DECIDED: (c, who) => ["This claim was decided first by someone else", `${verdict(c, who)}. That decision is final, and yours was not stored.`],
  OFFLINE: () => ["No answer from the server", "Your decision may or may not be stored. Send it again. It counts only once."],
  FORBIDDEN: () => ["Only a manager can decide a claim", "Nothing was changed. The claim waits for a manager."],
  INVALID_REQUEST: () => ["The server could not read this decision", "Nothing was changed. Check the reason and send it again."],
  NOT_FOUND: () => ["This claim does not exist", "Nothing was changed. Go back and reload the list."],
  UNAUTHENTICATED: () => ["Sign in again", "Then look at the claim before you decide."],
};
const message = (code, c, who) => { const [title, text] = MESSAGE[code](c, who); return `<div class="msg" role="alert" data-c="CMP-05"><b>${title}</b><p>${text}</p></div>`; };

/* ----- Screens. They take what a phone knows and return HTML. ----- */
const page = (top, title, body, foot = "") => `<div class="ex">${top}<h1>${title}</h1>${body}${foot ? `<footer>${foot}</footer>` : ""}</div>`;
const stack = (items) => `<ul class="rows">${items.map((x) => `<li>${x}</li>`).join("")}</ul>`;
const mine = ({ list: l, busy }) => page(`<p class="top">Signed in as ${esc(l.me)}</p>`, "My claims", l.claims.length ? stack(l.claims.map((c) => result(c, l.me))) : "<p>You have no claims yet.</p>", button(busy ? "Loading" : "Reload the list", { act: "reload", second: true, busy: !!busy }));

function queue({ list: l }) {
  const todo = l.claims.filter((c) => c.state === "WAITING" && c.claimant !== l.me), own = l.claims.filter((c) => c.claimant === l.me);
  return page(`<p class="top">Signed in as ${esc(l.me)}, manager</p>`, todo.length ? `${todo.length} ${todo.length === 1 ? "claim" : "claims"} to decide` : "Nothing to decide", (todo.length ? stack(todo.map((c) => row(c))) : "<p>Every claim of the team has a decision.</p>")
    + (own.length ? `<section><h2>Your own claims</h2><p>Another manager decides these.</p>${stack(own.map((c) => (c.state === "WAITING" ? row(c) : result(c, l.me))))}</section>` : ""), button("Reload the list", { act: "reload", second: true }));
}
function one(s) {
  const { list: l, busy, err } = s, c = l.claims.find((x) => x.id === s.sel), own = c.claimant === l.me, lost = err === "OFFLINE", writing = s.step === "reject", n = s.reason.trim().length;
  const facts = `<dl class="slip"><div><dt>Amount</dt><dd class="sum">${rp(c.amount)}</dd></div><div><dt>${own ? "Your own claim" : "Paid back to"}</dt><dd>${esc(c.claimant)}</dd></div><div><dt>On the receipt</dt><dd>${day(c.spent_on)}</dd></div><div><dt>State</dt><dd>${lost ? "Unknown until the next answer" : mark(c.state)}</dd></div>${c.reason && !lost ? `<div class="wide"><dt>Reason</dt><dd>${esc(c.reason)}</dd></div>` : ""}</dl>`;
  const said = err ? message(err, c, l.me) : "", back = button("Back to the list", { act: "list", second: true, off: !!busy }), open = c.state === "WAITING" && !own;
  const next = l.claims.find((x) => x.state === "WAITING" && x.claimant !== l.me);
  if (writing && open) return page("", esc(c.title), `${facts}${said}<section data-panel="reject"><h2>Why do you reject it?</h2><p>${esc(c.claimant)} reads this sentence.</p>${reason(s.reason, { locked: lost || !!busy })}<footer>${button(busy ? "Sending" : lost ? "Send the rejection again" : "Reject the claim", { act: "reject", off: !n || n > LIMIT, busy: !!busy })}${lost ? back : button("Cancel", { act: "cancel", second: true, off: !!busy })}</footer></section>`);
  if (open) return page("", esc(c.title), facts + said, button(busy ? "Sending" : lost ? "Send the approval again" : `Approve ${rp(c.amount)}`, { act: "approve", busy: !!busy }) + (lost ? "" : button("Reject", { act: "write", second: true, off: !!busy })) + back);
  if (own && c.state === "WAITING") return page("", esc(c.title), facts + (said || `<p class="note">Another manager has to decide this claim, for example ${other(l.me)}.</p>`), back);
  return page("", esc(c.title), facts + (said || (own ? "" : `<p class="note">${verdict(c, l.me)}. This decision is final.</p>`)), (next && !err ? button("Next claim", { act: `open:${next.id}` }) : "") + back);
}
const desk = (s) => (s.step === "list" ? queue(s) : one(s));

/* ----- Prototype: one phone of a claimant, one phone that managers sign in to ----- */
let P = null, results = runTests();
const read = (db, who) => api(db, list(who)).body;
const start = (m = {}, { who = "Ari", dev = "m", before = [] } = {}) => {
  const db = seed(); for (const req of before) api(db, req);
  const { who: manager = "Lia", ...more } = m;
  return { dev, db, a: { list: read(db, who), busy: "" }, m: { list: read(db, manager), step: "list", sel: "", reason: "", err: null, busy: "", ...more } };
};
const pull = (dev) => { const s = P[dev], req = list(s.list.me), res = api(P.db, req); Studio.record(dev, req, res); s.list = res.body; };
const send = (decision, why = null) => { const s = P.m; s.busy = "send"; Studio.send("m", decide(s.list.me, s.sel, decision, why), "decided"); };
const open = (id) => { Object.assign(P.m, { step: "claim", sel: id, reason: "", err: null }); };
const signIn = (who) => { P.dev = "m"; Object.assign(P.m, { list: read(P.db, who), step: "list", sel: "", reason: "", err: null }); pull("m"); Studio.say(`${who} is signed in now.`); Studio.draw(); };
const HELP = {
  past: () => { P.dev = "m"; if (P.m.busy) return; open("C-206"); send("APPROVED"); },
  bayu: () => { if (!P.m.busy) signIn("Bayu"); },
  faster: () => { const req = decide("Bayu", "C-204", "REJECTED", "The ticket is missing."); Studio.record("m", req, api(P.db, req)); Studio.say("Bayu rejected the claim on another phone."); Studio.draw(); },
};
const decided = (p, id) => p.db.claims.find((c) => c.id === id).state !== "WAITING", saw = (p, id) => p.a.list.claims.find((c) => c.id === id)?.state !== "WAITING", logged = (p, test) => p.log.some((l) => l.op === "decideClaim" && test(l));
const REASON = "Order this through the office account.", LONG = `${REASON} `.repeat(6).trim().slice(0, 214);
const sample = (state) => ({ ...seed().claims[{ WAITING: 2, REJECTED: 3, APPROVED: 4 }[state]] });
const boards = {
  "SCR-01": () => start({}, { dev: "a" }),
  "SCR-02": () => start(),
  "SCR-03": () => start({ step: "claim", sel: "C-204" }),
  "SCR-04": () => start({ step: "reject", sel: "C-205", reason: REASON }),
  "SCR-05": () => start({ step: "claim", sel: "C-206", err: "SELF_APPROVAL" }),
  "SCR-06": () => start({ step: "claim", sel: "C-204", err: "ALREADY_DECIDED" }, { before: [decide("Bayu", "C-204", "REJECTED", "The ticket is missing.")] }),
};
const board = (id, more) => ({ ...more, html: () => { const s = boards[id](); return s.dev === "a" ? mine(s.a) : desk(s.m); } });
const BUTTON = ["Default", "Focus", "Disabled", "Sending"];

Studio.define(Studio.fromSpec({
  lang: "en", scope: ".ex", paper: ["surface.page", "text.default"],
  about: "An invented team. No service exists, and nothing is paid. The mock runs in this page.",
  hint: "Try “own claim”, “BR-01” or “reason”.",
  components: {
    "CMP-01": { width: 300, states: BUTTON, variants: [["", "Main"], ["second", "Second"]], tokens: ["action.primary", "action.on", "surface.sunken", "text.muted", "border.control", "radius.control", "focus.ring"],
      demo: (s, v) => button(s === "Sending" ? "Sending" : v ? "Reject" : "Approve Rp325.000", { second: v === "second", focus: s === "Focus", off: s === "Disabled", busy: s === "Sending" }),
      stateOf: (n) => (n.getAttribute("aria-busy") ? "Sending" : n.disabled ? "Disabled" : "Default"), try: { act: (d, a, v, later) => { d.state = "Sending"; later(() => { d.state = "Default"; }); } } },
    "CMP-02": { width: 350, states: ["Waiting", "Focus"], tokens: ["surface.sunken", "text.default", "text.muted", "radius.control", "space.row", "focus.ring"], demo: (s) => row(sample("WAITING"), { focus: s === "Focus" }), stateOf: () => "Waiting" },
    "CMP-03": { width: 130, states: Object.values(STATE), tokens: ["state.waiting", "state.approved", "state.rejected"], demo: (s) => mark(s.toUpperCase()), stateOf: (n) => STATE[Object.keys(STATE).find((k) => n.classList.contains(k.toLowerCase()))] },
    "CMP-04": { width: 350, states: ["Empty", "Filled", "Focus", "Too long"], tokens: ["border.control", "surface.page", "text.muted", "state.rejected", "radius.control", "focus.ring"], demo: (s) => reason({ Empty: "", "Too long": LONG }[s] ?? REASON, { focus: s === "Focus" }),
      try: { make: (s) => ({ text: { Empty: "", "Too long": LONG }[s] ?? REASON }), input: (d, field, value) => { d.text = value; }, html: (d) => reason(d.text, { focus: d.state === "Focus" }) }, stateOf: (n) => (n.querySelector("[aria-invalid]") ? "Too long" : n.querySelector("textarea").value ? "Filled" : "Empty") },
    "CMP-05": { width: 350, states: ["Own claim", "Decided first", "No answer", "Not a manager", "Wrong data", "Unknown claim", "Signed out"], tokens: ["message.bg", "message.fg", "radius.control", "space.row"],
      demo: (s) => message({ "Own claim": "SELF_APPROVAL", "Decided first": "ALREADY_DECIDED", "No answer": "OFFLINE", "Not a manager": "FORBIDDEN", "Wrong data": "INVALID_REQUEST", "Unknown claim": "NOT_FOUND", "Signed out": "UNAUTHENTICATED" }[s], { ...sample("REJECTED"), decided_by: "Bayu" }, "Lia") },
    "CMP-06": { width: 350, states: Object.values(STATE), tokens: ["surface.sunken", "text.default", "text.muted", "radius.control", "space.row"], demo: (s) => result(sample(s.toUpperCase()), "Ari"), stateOf: (n) => n.querySelector(".mark").textContent },
  },
  screens: { "SCR-01": board("SCR-01"), "SCR-02": board("SCR-02"), "SCR-03": board("SCR-03", { dark: true }), "SCR-04": board("SCR-04"), "SCR-05": board("SCR-05", { dark: true }), "SCR-06": board("SCR-06") },
  flow: [
    { from: "scr-02", on: '[data-act="open:C-204"]', to: "scr-03", label: "Open" }, { from: "scr-03", on: '[data-act="write"]', to: "scr-04", label: "Reject" },
    { from: "scr-02", on: '[data-act="open:C-206"]', to: "scr-05", label: "Own claim" }, { from: "scr-03", on: '[data-act="approve"]', to: "scr-06", label: "409 decided first" },
  ],
  tests: { results: () => results, rerun: () => { results = runTests(); } },
  prototype: {
    first: "own", api, help: HELP,
    devices: {
      a: { width: 390, height: 780, phone: true, name: "Claimant", tab: "Claimant", use: "Use the claimant's phone", open: "Open the claimant's phone", user: (p) => p.a.list.me, log: (l) => esc(l.role), html: (p) => mine(p.a) },
      m: { width: 390, height: 780, phone: true, name: "Manager", tab: "Manager", use: "Use the manager's phone", open: "Open the manager's phone", user: (p) => p.m.list.me, log: (l) => esc(l.role), html: (p) => desk(p.m) },
    },
    begin: (state) => { P = state; },
    from: (id) => boards[id],
    act(dev, action, value) {
      const s = P[dev]; if (s.busy) return;
      const run = {
        reload: () => { pull(dev); Studio.say("The list is up to date."); }, open: () => open(value), list: () => { Object.assign(s, { step: "list", sel: "", err: null }); pull(dev); },
        write: () => { s.step = "reject"; s.err = null; }, cancel: () => { s.step = "claim"; s.err = null; }, approve: () => send("APPROVED"), reject: () => send("REJECTED", s.reason.trim()),
      };
      run[action]?.(); Studio.draw();
    },
    input: (dev, field, value) => { if (field === "reason") P.m.reason = value; Studio.draw(); },
    escape: (dev) => { const s = P[dev]; if (dev === "m" && s.step === "reject" && !s.busy && s.err !== "OFFLINE") { s.step = "claim"; Studio.draw(); } },
    then: { decided(res, req) {
      const s = P.m; s.err = res.status === 200 ? null : res.body.code;
      if (s.err !== "OFFLINE") { pull("m"); if (s.err !== "INVALID_REQUEST") s.step = "claim"; }
      Studio.say(s.err ? MESSAGE[s.err](s.list.claims.find((c) => c.id === s.sel), s.list.me)[0] + "." : `The claim is ${req.body.decision.toLowerCase()}.`);
    } },
    controls: (p) => `<div><span>Signed in on the manager's phone</span><div class="k-seg" role="group" aria-label="Manager">${MANAGERS.map((m) => `<button type="button" class="k-b${p.m.list.me === m ? " on" : ""}" data-k="who:${m}" aria-pressed="${p.m.list.me === m}">${m}</button>`).join("")}</div></div>`,
    commands: { who: (who) => { if (!P.m.busy) signIn(who); } },
    scenes: {
      own: { title: "A manager's own claim", text: "Lia is a manager and has a claim too. The screen offers no button for it. The server also refuses a request that goes around the screen.", make: () => start(), steps: [
        { on: "m", text: "Open “Lunch with the auditors” under Lia's own claims", done: (p) => p.m.sel === "C-206" || logged(p, () => true) },
        { on: "m", text: "Send an approval for it past the screen. It is refused", done: (p) => logged(p, (l) => l.res.code === "SELF_APPROVAL"), help: "past", label: "Send it past the screen" },
        { on: "m", text: "Bayu, the other manager, signs in", done: (p) => p.m.list.me === "Bayu" || decided(p, "C-206"), help: "bayu", label: "Sign in as Bayu" },
        { on: "m", text: "Bayu opens the claim and approves it", done: (p) => decided(p, "C-206") },
      ] },
      reason: { title: "A rejection with a reason", text: "Nadia bought paper that the office orders itself. Nadia has to learn why the claim is rejected.", make: () => start({}, { who: "Nadia" }), steps: [
        { on: "m", text: "Lia opens Nadia's claim and presses Reject", done: (p) => p.m.step === "reject" || decided(p, "C-205") },
        { on: "m", text: "Lia writes a reason and rejects the claim", done: (p) => decided(p, "C-205") },
        { on: "a", text: "Nadia reloads the list and reads the reason", done: (p) => p.a.list.me === "Nadia" && saw(p, "C-205") },
      ] },
      lost: { title: "The answer gets lost", text: "The approval is stored, but the phone never hears about it. Sending it again must not approve twice.", make: () => ({ ...start(), drop: true }), steps: [
        { on: "m", text: "Lia opens Ari's claim and approves it. No answer arrives", done: (p) => logged(p, (l) => !l.status) },
        { on: "m", text: "Lia sends the approval again", done: (p) => logged(p, (l) => l.status === 200) },
        { on: "a", text: "Ari reloads the list. It shows one approval, with the time of the first request", done: (p) => saw(p, "C-204") },
      ] },
      faster: { title: "Two managers, one claim", text: "Lia reads a claim while Bayu decides it. The first decision that is stored counts.", make: () => start(), steps: [
        { on: "m", text: "Lia opens Ari's claim", done: (p) => p.m.sel === "C-204" },
        { on: "m", text: "Bayu rejects the same claim on another phone", done: (p) => decided(p, "C-204"), help: "faster", label: "Let Bayu reject it" },
        { on: "m", text: "Lia approves and is refused. Lia sees Bayu's decision", done: (p) => logged(p, (l) => l.status === 409) },
      ] },
    },
  },
}));
