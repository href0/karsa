// Test the Raka client: its journeys on the data in the page, wrong answers, and the page's own data against real servers.
// tools/journey/journey.mjs follows the same journeys on the mock and the service.
//   node examples/raka-pos/client/test.mjs                    starts the mock and the reference service
//   node examples/raka-pos/client/test.mjs --url http://…     compares with a running server that offers POST /test/reset
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { serve } from "../../../tools/client/serve.mjs";
import journeys, { cash, credit, page } from "./journeys.mjs";

const { RakaApi, SEED, inPage, openOrder, explain, readRupiah } = page;
const read = (name) => JSON.parse(readFileSync(new URL(name, import.meta.url), "utf8")), fixtures = read("../fixtures.json"), { seeds } = read("../provider-cases.json");
assert.deepEqual(SEED, { business_date: fixtures.business_date, now: fixtures.now, order: fixtures.order }, "offline.js starts from other data than fixtures.json");

const at = process.argv.indexOf("--url"), given = at > 0 && process.argv[at + 1];

/** A server on a free port, with a new order. */
async function start(script) {
  const child = spawn(process.platform === "win32" ? "python" : "python3", [fileURLToPath(new URL(script, import.meta.url)), "--port", "0"], { stdio: ["ignore", "pipe", "ignore"] });
  const url = await new Promise((ok, no) => { child.once("error", no); child.once("exit", () => no(new Error(`${script} did not start`))); child.stdout.once("data", (d) => ok(String(d).match(/http:\/\/[\d.:]+/)[0])); });
  return { url, stop: () => child.kill() };
}
async function remote() {
  const r = await fetch(`${given}/test/reset`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ now: SEED.now, customers: [SEED.order.customer_id], orders: [SEED.order] }) });
  assert.ok(r.ok, `${given} has no reset`);
  return { url: given, stop() {} };
}
/** Each source is a base address and a fetch, with a fresh order. HTTP goes through the development server, as in a browser. */
const http = (open) => async () => {
  const behind = await open(), front = serve(fileURLToPath(new URL("..", import.meta.url)), behind.url);
  await new Promise((ok) => front.listen(0, "127.0.0.1", ok));
  return { baseUrl: `http://127.0.0.1:${front.address().port}/api`, fetch: (url, init) => fetch(url, init), stop: () => { front.close(); front.closeAllConnections(); behind.stop(); } };
};
const sources = {
  page: async () => ({ baseUrl: "/api", fetch: inPage(SEED), stop() {} }),
  ...(given ? { [given]: http(remote) } : { mock: http(() => start("../../../scripts/mock.py")), service: http(() => start("../service/server.py")) }),
};

// A server that is wrong must not look like a payment. Each answer stands in for the one of settleOrder, and the order stays on credit.
for (const [title, change] of Object.entries({
  "unknown payment status": { payment: "REFUNDED" }, "no payment status": { payment: null }, "unknown shipment status": { status: "LOST" }, "no change": { change: null }, "change as text": { change: "35500" }, "change with a fraction": { change: 0.5 },
  "a time that is none": { paid_at: "today" }, "a due date that is none": { due_date: "soon" }, "still on credit": { payment: "CREDIT", change: 0, due_date: "2027-01-08", paid_by: null, paid_at: null }, "another order": { id: 1050 },
})) {
  const send = inPage(SEED), paid = { ...SEED.order, status: "PROCESSING", payment: "PAID", change: 35500, paid_by: "demo-cashier", paid_at: SEED.now };
  let garbled = false;
  const raka = openOrder(1049, () => "cashier", { baseUrl: "/api", fetch: async (url, init) => (url.endsWith("/settle") || (garbled && url.endsWith("/1049")) ? Response.json({ ...paid, ...change }) : send(url, init)) });
  await raka.order.refresh(); await raka.confirm(credit);
  const outcome = await raka.settle(cash), words = explain(outcome, raka.order.state, "settle", cash);
  assert.deepEqual([outcome.result, outcome.answer.kind, raka.order.state.record.payment, words.tone], ["open", "unknown", "CREDIT", "warn"], title);
  assert.match(words.text, /Belum tercatat/, title);
  if (title === "still on credit") continue; // a good answer to a read
  garbled = true;
  const read = await raka.order.refresh();
  assert.deepEqual([read.result, raka.order.state.record.payment, raka.order.state.fresh, explain(read, raka.order.state).tone], ["failed", "CREDIT", false, "bad"], `${title}, when reading`);
}
{
  const raka = openOrder(1049, () => "cashier", { baseUrl: "/api", fetch: async () => Response.json({ ...SEED.order, status: "PROCESSING", payment: "CREDIT", due_date: "2027-01-08" }) });
  const outcome = await raka.confirm(cash);
  assert.equal(outcome.result, "changed", "cash that comes back as credit is not collected");
  assert.match(explain(outcome, raka.order.state, "confirm", cash).text, /belum tercatat/);
}

// The journeys on the data in the page. Its clock is that of the seed, and its business day the one in Jakarta.
for (const { name, seed, run } of journeys) {
  const { now } = seeds[seed].now.$from ? SEED : seeds[seed], { order } = SEED;
  try { await run({ baseUrl: "/api", fetch: inPage({ business_date: new Date(Date.parse(now) + 7 * 3600e3).toISOString().slice(0, 10), now, order }), step: (_, act) => act(), seed: { now, orders: [order] } }); }
  catch (e) { e.message = `${name}, page: ${e.message}`; throw e; }
}

// The page's own server and the others give the same answers, also to requests that this client would never send.
const wrong = [undefined, "", "{", "[]", "null", "1", '""', "{}", '{"method":"CASH"}', '{"method":"CASH","received":1.5}', '{"method":"CASH","received":-1}', '{"method":"CASH","received":1000000001}', '{"method":"CASH","received":"200000"}', '{"method":"CASH","received":true}', '{"method":"CASH","received":null}', '{"method":"CASH","received":""}', '{"method":"CARD","received":200000}',
  '{"method":"CASH","received":200000,"total":1}', '{"method":"CREDIT","due_date":"2026-02-30"}', '{"method":"CREDIT","due_date":"2027-1-8"}', '{"method":"CREDIT","due_date":"2026-12-25"}', '{"method":"CREDIT","due_date":null}', '{"method":"CASH","received":1}'];
const actions = ["", "confirm", "ship", "settle"], roles = ["cashier", "warehouse", "owner", "visitor", null];
const requests = [...wrong.flatMap((body) => actions.slice(1).map((action) => [action === "ship" ? "owner" : "cashier", 1049, action, body])), ...roles.flatMap((role) => actions.flatMap((action) => [[role, 1, action, "{}"], [role, 1049, action, "[]"]]))];
const steps = [...requests, ["cashier", 1049, "confirm", JSON.stringify(credit)], ...requests, ["warehouse", 1049, "ship"], ...requests, ["owner", 1049, "settle", JSON.stringify(cash)], ...requests];
const all = await Promise.all(Object.values(sources).map((open) => open()));
try {
  for (const [role, id, action, body] of steps) {
    const method = action ? "POST" : "GET", headers = { ...(role ? { "X-Demo-Role": role } : {}), "Content-Type": "application/json" };
    const [page, ...others] = await Promise.all(all.map(async ({ baseUrl, fetch: send }) => { const r = await send(`${baseUrl}/orders/${id}${action && `/${action}`}`, { method, headers, body: action ? body : undefined }); return [r.status, JSON.parse(await r.text())]; }));
    for (const [i, other] of others.entries()) assert.deepEqual(page, other, `the page and ${Object.keys(sources)[i + 1]} answer differently to ${[role, id, action || "read", body].join(" ")}`);
  }
} finally { for (const s of all) s.stop(); }

for (const [typed, amount] of [["200000", 200000], [" 200.000 ", 200000], ["Rp1.000.000.000", 1e9], ["1000000001", null], ["", null], ["200,5", null], ["20.00", null], ["-5", null], ["2e5", null], ["0", 0]]) assert.equal(readRupiah(typed), amount, typed);
assert.equal(RakaApi.CONTRACT.version, "0.2.0", "the texts and forms were written for contract 0.2.0, review them with the new version");
console.log(`Raka client: ${journeys.length} journeys passed on the data in the page, ${steps.length} requests answered alike by ${Object.keys(sources).join(", ")}, 11 wrong answers not taken for a payment`);
