/* In-page mock of the contract in spec/openapi.yaml. People, roles and the clock are simulated.
   `role` holds the name of the person who is signed in. A real server reads person and role from the session. */
const MANAGERS = ["Lia", "Bayu"];
const claim = (id, claimant, title, spent_on, amount, more) => ({ id, claimant, title, spent_on, amount, state: "WAITING", decided_by: null, decided_at: null, reason: null, ...more });
const seed = () => ({ minute: 12, claims: [
  claim("C-206", "Lia", "Lunch with the auditors", "2026-12-22", 480000),
  claim("C-205", "Nadia", "Printer paper for the office", "2026-12-22", 212000),
  claim("C-204", "Ari", "Train to the client in Surabaya", "2026-12-21", 325000),
  claim("C-201", "Ari", "Phone case", "2026-12-14", 150000, { state: "REJECTED", decided_by: "Lia", decided_at: "2026-12-15T16:40:00+07:00", reason: "The team pays for the phone, not for its case." }),
  claim("C-198", "Ari", "Hotel in Surabaya, one night", "2026-12-08", 610000, { state: "APPROVED", decided_by: "Bayu", decided_at: "2026-12-10T10:05:00+07:00" }),
] });

function api(db, { method, path, role, body }) {
  const id = path.match(/^\/claims\/([^/]+)\/decision$/)?.[1], op = method === "GET" && path === "/claims" ? "listClaims" : method === "PUT" && id ? "decideClaim" : "";
  const no = (status, code) => ({ status, op, body: { code } }), yes = (value) => ({ status: 200, op, body: structuredClone(value) });
  if (!role) return no(401, "UNAUTHENTICATED");
  const manager = MANAGERS.includes(role);
  if (op === "listClaims") return yes({ me: role, manager, claims: db.claims.filter((c) => manager || c.claimant === role).slice(0, 100) });
  if (op !== "decideClaim") return no(404, "NOT_FOUND");
  const now = `2026-12-28T09:${String(db.minute++).padStart(2, "0")}:00+07:00`; // the clock moves on with every decision that is sent
  if (!manager) return no(403, "FORBIDDEN");
  const c = db.claims.find((x) => x.id === id);
  if (!c) return no(404, "NOT_FOUND");
  if (c.claimant === role) return no(403, "SELF_APPROVAL");
  const { decision, reason, ...extra } = body || {}, why = typeof reason === "string" ? reason.trim() : reason;
  const fits = decision === "APPROVED" ? why === null : decision === "REJECTED" && typeof why === "string" && why.length >= 1 && why.length <= 200;
  if (!fits || Object.keys(extra).length) return no(400, "INVALID_REQUEST");
  if (c.state === "WAITING") Object.assign(c, { state: decision, decided_by: role, decided_at: now, reason: why });
  else if (c.state !== decision || c.decided_by !== role || c.reason !== why) return no(409, "ALREADY_DECIDED");
  return yes(c);
}
const list = (who) => ({ method: "GET", path: "/claims", role: who });
const decide = (who, id, decision, reason = null) => ({ method: "PUT", path: `/claims/${id}/decision`, role: who, body: { decision, reason } });

/* The tests of spec/TESTS.md, each from fresh data. A refusal must leave every claim as it was. */
const TESTS = {
  "TC-01": (t) => t.ok(decide("Lia", "C-204", "APPROVED"), "APPROVED", "Lia", "09:12") && t.at("C-204").amount === 325000 && t.changed() === "C-204",
  "TC-02": (t) => t.no(decide("Lia", "C-206", "APPROVED"), 403, "SELF_APPROVAL") && t.no(decide("Lia", "C-206", "REJECTED", "No"), 403, "SELF_APPROVAL") && t.ok(decide("Bayu", "C-206", "APPROVED"), "APPROVED", "Bayu", "09:14"),
  "TC-03": (t) => ["C-204", "C-205", "C-999"].every((id) => t.no(decide("Ari", id, "APPROVED"), 403, "FORBIDDEN")) && t.changed() === "",
  "TC-04": (t) => ["09:12", "09:12"].every((at) => t.ok(decide("Lia", "C-204", "APPROVED"), "APPROVED", "Lia", at)) && ["09:14", "09:14"].every((at) => t.ok(decide("Lia", "C-205", "REJECTED", " Too late "), "REJECTED", "Lia", at)) && t.at("C-205").reason === "Too late",
  "TC-05": (t) => [["Lia", "Bayu"], ["Bayu", "Lia"]].every(([first, second]) => {
    t.reset();
    return t.ok(decide(first, "C-204", "REJECTED", "No ticket"), "REJECTED", first, "09:12") && t.no(decide(second, "C-204", "APPROVED"), 409, "ALREADY_DECIDED") && t.no(decide(second, "C-204", "REJECTED", "No ticket"), 409, "ALREADY_DECIDED")
      && t.no(decide(first, "C-204", "APPROVED"), 409, "ALREADY_DECIDED") && t.no(decide(first, "C-204", "REJECTED", "Another reason"), 409, "ALREADY_DECIDED");
  }),
  "TC-06": (t) => t.no({ ...decide("Lia", "C-205", "APPROVED"), body: { decision: "APPROVED", reason: null, decided_by: "Bayu" } }, 400, "INVALID_REQUEST") && [["APPROVED", "Fine"], ["PAID", null], ["REJECTED", null], ["REJECTED", "   "], ["REJECTED", "x".repeat(201)]].every(([decision, reason]) => t.no(decide("Lia", "C-205", decision, reason), 400, "INVALID_REQUEST"))
    && t.ok(decide("Lia", "C-205", "REJECTED", ` ${"x".repeat(200)} `), "REJECTED", "Lia", "09:18") && t.at("C-205").reason.length === 200,
  "TC-07": (t) => t.sees("Ari") === "C-204 C-201 C-198" && t.sees("Nadia") === "C-205" && t.sees("Lia") === "C-206 C-205 C-204 C-201 C-198" && t.no(list(""), 401, "UNAUTHENTICATED") && t.no(decide("", "C-204", "APPROVED"), 401, "UNAUTHENTICATED") && t.no(decide("Lia", "C-999", "APPROVED"), 404, "NOT_FOUND") && t.changed() === "",
};
function trial() {
  let db = seed();
  const same = JSON.stringify, start = seed().claims, at = (id) => db.claims.find((c) => c.id === id);
  return {
    at, reset: () => { db = seed(); }, changed: () => start.filter((c) => same(c) !== same(at(c.id))).map((c) => c.id).join(" "), sees: (who) => api(db, list(who)).body.claims.map((c) => c.id).join(" "),
    ok: (req, state, by, time) => { const { status, body } = api(db, req); return status === 200 && body.state === state && body.decided_by === by && body.decided_at === `2026-12-28T${time}:00+07:00` && same(body) === same(at(body.id)); },
    no: (req, status, code) => { const was = same(db.claims), got = api(db, req); return got.status === status && same(got.body) === same({ code }) && same(db.claims) === was; },
  };
}
const runTests = () => Object.entries(TESTS).map(([id, run]) => ({ id, pass: run(trial()) === true }));
