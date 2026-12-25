/* The rules of spec/openapi.yaml, written once. The prototype calls api() inside the page, and studio/mock.mjs serves
   the same function over HTTP. Records are in spec/fixtures.json. Roles are simulated and protect nothing. */
const RECORDS = JSON.parse(Studio.files?.["fixtures.json"] || "{}");
/* Fresh records for each scenario, test and start of the server */
const seed = (name = "start") => structuredClone(RECORDS[name]);

/* `db` holds the records, and a command changes them. Check in the order of "Error mapping" in DOMAIN.md. */
function api(db, { method, path, role, body }) {
  const ok = (op, value, status = 200) => ({ status, op, body: value }), no = (op, status, code) => ({ status, op, body: { code } });
  if (`${method} ${path}` === "GET /health") return ok("getHealth", { status: db.status });
  return no("unknown", 404, "NOT_FOUND");
}
