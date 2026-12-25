/* The rules of spec/openapi.yaml, written once. The prototype calls api() inside the page, and studio/mock.mjs serves
   the same function over HTTP. Records are in spec/fixtures.json, as a service would store them.
   `role` names the person who asks. The records say which role that person has. It is simulated and protects nothing. */
const RECORDS = JSON.parse(Studio.files?.["fixtures.json"] || "{}");
/* Fresh records for each scenario, test and start of the server */
const seed = (name = "start") => structuredClone(RECORDS[name]);

/* `db` holds the records, and a command changes them. Check in the order of "Error mapping" in DOMAIN.md. */
function api(db, { method, path, role: who, body }) {
  const ok = (op, value, status = 200) => ({ status, op, body: structuredClone(value) }), no = (op, status, code) => ({ status, op, body: { code } });
  const [, id] = path.match(/^\/items\/([^/]+)\/take$/) || [], op = `${method} ${path}` === "GET /items" ? "listItems" : method === "POST" && id ? "takeItem" : "unknown";
  if (op === "unknown") return no(op, 404, "NOT_FOUND");
  if (!Object.hasOwn(db.people, who)) return no(op, 401, "UNAUTHENTICATED");
  if (op === "listItems") return ok(op, { items: db.items });
  const item = db.items.find((i) => i.id === id);
  if (!item) return no(op, 404, "NOT_FOUND");
  if (item.taken_by && item.taken_by !== who) return no(op, 409, "TAKEN"); // a repeat by the same person is no conflict
  item.taken_by = who;
  return ok(op, item);
}
