// Run the Raka client against the page's own server, the mock, or any other server of the contract.
//   node examples/raka-pos/client/test.mjs                    starts the mock and the reference service for each journey
//   node examples/raka-pos/client/test.mjs --url http://…     uses a running server that offers POST /test/reset
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { serve } from "../../../tools/client/serve.mjs";

const here = (name) => readFileSync(new URL(name, import.meta.url), "utf8");
const { RakaApi, SEED, OPEN, inPage, openOrder, explain, readRupiah } = new Function(`${here("api.js")}\n${here("offline.js")}\n${here("order.js")}\nreturn { RakaApi, SEED, OPEN, inPage, openOrder, explain, readRupiah };`)();
const fixtures = JSON.parse(here("../fixtures.json")), { credit, cash } = fixtures;
assert.deepEqual(SEED, { business_date: fixtures.business_date, now: fixtures.now, order: fixtures.order }, "offline.js starts from other data than fixtures.json");

const at = process.argv.indexOf("--url"), given = at > 0 && process.argv[at + 1];

/** A server on a free port, with a new order. `module` is mock or server, in that folder. */
async function start(folder, module) {
  const code = "import sys, importlib; sys.path.insert(0, sys.argv[1])\nwith importlib.import_module(sys.argv[2]).server(0) as app: print(app.server_port, flush=True); app.serve_forever()";
  const child = spawn(process.platform === "win32" ? "python" : "python3", ["-c", code, fileURLToPath(new URL(folder, import.meta.url)), module], { stdio: ["ignore", "pipe", "ignore"] });
  const port = await new Promise((ok, no) => { child.once("error", no); child.once("exit", () => no(new Error(`${module}.py did not start`))); child.stdout.once("data", (d) => ok(String(d).trim())); });
  return { url: `http://127.0.0.1:${port}`, stop: () => child.kill() };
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
  ...(given ? { [given]: http(remote) } : { mock: http(() => start("../../../scripts", "mock")), service: http(() => start("../service", "server")) }),
};

const lose = (send, sent = { posts: 0, fault: null, cut: false }) => Object.assign(async (url, init) => {
  if (sent.cut) throw new TypeError("offline");
  if (init.method === "POST") {
    const fault = sent.fault; sent.fault = null;
    if (fault === "unsent") throw new TypeError("never sent");
    sent.posts++;
    if (fault === "lost") { await (await send(url, init)).text(); throw new TypeError("answer lost"); }
    if (fault === "lost and offline") { await (await send(url, init)).text(); sent.cut = true; throw new TypeError("answer lost"); }
  }
  return send(url, init);
}, { sent });

const journeys = {
  async "confirm, ship and collect"({ raka, as }) {
    assert.equal((await raka.order.refresh()).result, "read");
    assert.deepEqual(raka.order.state.record, SEED.order);
    assert.equal((await raka.confirm(credit)).result, "done");
    as("warehouse"); assert.equal((await raka.ship()).result, "done");
    as("owner"); assert.equal((await raka.settle(cash)).result, "done");
    const { record } = raka.order.state;
    assert.deepEqual([record.status, record.payment, record.change, record.paid_by, record.due_date], ["SHIPPED", "PAID", 35500, "demo-owner", null]);
  },
  async "a refused role and refused input leave the order as it was"({ raka, as }) {
    await raka.order.refresh();
    const short = await raka.confirm({ ...cash, received: 164499 });
    assert.deepEqual([short.result, short.answer.status, short.answer.code], ["refused", 422, "INVALID_PAYMENT"]);
    assert.equal(explain(short, raka.order.state, "confirm", { ...cash, received: 164499 }).field, true);
    assert.equal((await raka.confirm({ method: "CREDIT", due_date: SEED.business_date })).answer.code, "INVALID_PAYMENT");
    as("warehouse"); assert.equal((await raka.confirm(cash)).answer.code, "FORBIDDEN");
    as("visitor"); assert.equal((await raka.confirm(cash)).answer.code, "UNAUTHENTICATED");
    assert.deepEqual([raka.order.state.record, raka.order.state.fresh], [SEED.order, true]);
    as("cashier"); assert.equal((await raka.confirm({ ...cash, received: 164500 })).result, "done");
  },
  // TC-19
  async "someone else was faster: 409, then the stored order"({ raka, other }) {
    await raka.order.refresh(); await raka.confirm(credit);
    await other.order.refresh(); assert.equal((await other.settle(cash)).result, "done");
    assert.equal(raka.order.state.record.payment, "CREDIT", "this page has heard nothing yet");
    const late = await raka.settle(cash);
    assert.deepEqual([late.result, late.answer.status, late.answer.code], ["refused", 409, "INVALID_STATE"]);
    assert.deepEqual([raka.order.state.record.payment, raka.order.state.record.paid_by, raka.order.state.fresh], ["PAID", "demo-owner", true]);
    assert.match(explain(late, raka.order.state, "settle", cash).text, /demo-owner[^]*Rp200\.000/);
  },
  async "cash for an order that someone else put on credit is still to be recorded"({ raka, other }) {
    await raka.order.refresh(); await other.order.refresh(); await other.confirm(credit);
    const late = await raka.confirm(cash);
    assert.equal(late.answer.code, "INVALID_STATE");
    assert.match(explain(late, raka.order.state, "confirm", cash).text, /belum tercatat[^]*Lunasi tunai/);
    assert.equal((await raka.settle(cash)).result, "done");
  },
  // TC-20
  async "a lost answer is not paid twice"({ raka, sent }) {
    await raka.order.refresh(); await raka.confirm(credit);
    sent.posts = 0; sent.fault = "lost";
    const outcome = await raka.settle(cash);
    assert.deepEqual([outcome.result, sent.posts, raka.order.state.doubt], ["changed", 1, null]);
    assert.equal(raka.order.state.record.paid_by, "demo-cashier");
    assert.match(explain(outcome, raka.order.state, "settle", cash).text, /Jangan terima uang lagi[^]*demo-cashier/);
    assert.equal(OPEN.settle(raka.order.state.record), false, "the page offers no second payment");
  },
  // TC-21
  async "a command that never arrived may be sent again"({ raka, sent }) {
    await raka.order.refresh(); await raka.confirm(credit);
    sent.posts = 0; sent.fault = "unsent";
    assert.equal((await raka.settle(cash)).result, "open");
    assert.equal((await raka.settle(cash)).result, "done");
    assert.equal(sent.posts, 1);
  },
  async "while the network is gone nothing more is sent"({ raka, sent }) {
    await raka.order.refresh(); await raka.confirm(credit);
    sent.posts = 0; sent.fault = "lost and offline";
    assert.equal((await raka.settle(cash)).result, "unknown");
    assert.deepEqual([(await raka.settle(cash)).result, (await raka.order.refresh()).result, raka.order.state.fresh], ["unknown", "unknown", false]);
    sent.cut = false;
    assert.equal((await raka.settle(cash)).result, "unknown", "the order has to be read first");
    assert.equal((await raka.order.refresh()).result, "changed");
    assert.deepEqual([sent.posts, raka.order.state.record.payment, raka.order.state.fresh], [1, "PAID", true]);
  },
  async "a second click sends nothing"({ raka, sent }) {
    await raka.order.refresh(); sent.posts = 0;
    const [first, second] = await Promise.all([raka.confirm(cash), raka.confirm(cash)]);
    assert.deepEqual([first.result, second.result, sent.posts], ["done", "busy", 1]);
  },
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

let count = 0;
for (const [name, open] of Object.entries(sources)) for (const [title, run] of Object.entries(journeys)) {
  const { baseUrl, fetch: send, stop } = await open();
  let role = "cashier";
  const faulty = lose(send);
  try { await run({ raka: openOrder(1049, () => role, { baseUrl, fetch: faulty }), other: openOrder(1049, () => "owner", { baseUrl, fetch: send }), sent: faulty.sent, as: (r) => { role = r; } }); count++; }
  catch (e) { e.message = `${title}, ${name}: ${e.message}`; throw e; }
  finally { stop(); }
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
console.log(`Raka client: ${count} journeys passed on ${Object.keys(sources).join(", ")}, ${steps.length} requests answered alike, 11 wrong answers not taken for a payment`);
