// What people do at the client page, step by step. test.mjs follows these journeys on the data in the page,
// tools/journey/ follows them on the mock and the service and compares both. No journey knows which one it is on.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const here = (name) => readFileSync(new URL(name, import.meta.url), "utf8");
/** The scripts of the page, which are no modules. */
export const page = new Function(`${here("api.js")}\n${here("offline.js")}\n${here("order.js")}\nreturn { RakaApi, SEED, OPEN, inPage, openOrder, explain, readRupiah };`)();
const { OPEN, openOrder, explain } = page;
export const { business_date, credit, cash } = JSON.parse(here("../fixtures.json"));

/** A network that fails on demand, between the page and everything behind it. */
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

/** Two devices on order 1049: this page, whose role can change, and the owner on another one. Each step notes what the person reads. */
function devices({ baseUrl, fetch, step }) {
  let role = "cashier";
  const network = lose(fetch), device = (name, who, send) => {
    const { order, ...commands } = openOrder(1049, who, { baseUrl, fetch: send });
    const act = (command, run) => (body) => step(`${name(who())} ${command || "reads"}`, () => run(body), (outcome) => ({ result: outcome.result, reads: explain(outcome, order.state, command, body)?.text ?? null }));
    return { order, read: act(undefined, order.refresh), ...Object.fromEntries(Object.entries(commands).map(([command, run]) => [command, act(command, run)])) };
  };
  return { raka: device((who) => who, () => role, network), other: device((who) => `${who} elsewhere`, () => "owner", fetch), sent: network.sent, as: (next) => { role = next; } };
}

const journeys = [
  {
    id: "TC-22", name: "Credit, shipment, short cash, payment and a second payment", seed: "draft",
    async run({ raka, as, seed }) {
      assert.equal((await raka.read()).result, "read");
      assert.deepEqual(raka.order.state.record, seed.orders[0]);
      assert.equal((await raka.confirm(credit)).result, "done");
      as("warehouse"); assert.equal((await raka.ship()).result, "done");
      as("owner");
      const short = await raka.settle({ ...cash, received: 164499 });
      assert.deepEqual([short.result, short.answer.status, short.answer.code], ["refused", 422, "INVALID_PAYMENT"]);
      assert.deepEqual([raka.order.state.record.payment, raka.order.state.record.change], ["CREDIT", 0], "short cash changes nothing");
      const first = await raka.settle(cash), paid = { ...seed.orders[0], status: "SHIPPED", payment: "PAID", change: 35500, due_date: null, paid_by: "demo-owner", paid_at: seed.now };
      assert.equal(first.result, "done");
      assert.deepEqual(raka.order.state.record, paid);
      assert.equal(explain(first, raka.order.state, "settle", cash).text, "Pembayaran tercatat. Kembalian Rp35.500.");
      const second = await raka.settle({ ...cash, received: 300000 });
      assert.deepEqual([second.result, second.answer.status, second.answer.code], ["refused", 409, "INVALID_STATE"]);
      assert.deepEqual([raka.order.state.record, raka.order.state.fresh], [paid, true], "the first payment stands");
    },
  },
  {
    id: "TC-23", name: "Paid half an hour after midnight, the page shows the new day", seed: "after midnight",
    async run({ raka, other, seed }) {
      await raka.read(); await other.read();
      assert.equal((await other.confirm(cash)).result, "done");
      const late = await raka.confirm(cash), { record } = raka.order.state;
      assert.equal(late.answer.code, "INVALID_STATE");
      assert.equal(Date.parse(record.paid_at), Date.parse(seed.now), "the moment of the payment, with any offset");
      assert.match(explain(late, raka.order.state, "confirm", cash).text, /demo-owner, 26 Desember pukul 00\.30, kembalian Rp35\.500/);
    },
  },
  {
    name: "A refused role and refused input leave the order as it was", seed: "draft",
    async run({ raka, as, seed }) {
      await raka.read();
      const short = await raka.confirm({ ...cash, received: 164499 });
      assert.deepEqual([short.result, short.answer.status, short.answer.code], ["refused", 422, "INVALID_PAYMENT"]);
      assert.equal(explain(short, raka.order.state, "confirm", { ...cash, received: 164499 }).field, true);
      assert.equal((await raka.confirm({ method: "CREDIT", due_date: business_date })).answer.code, "INVALID_PAYMENT");
      as("warehouse"); assert.equal((await raka.confirm(cash)).answer.code, "FORBIDDEN");
      as("visitor"); assert.equal((await raka.confirm(cash)).answer.code, "UNAUTHENTICATED");
      assert.deepEqual([raka.order.state.record, raka.order.state.fresh], [seed.orders[0], true]);
      as("cashier"); assert.equal((await raka.confirm({ ...cash, received: 164500 })).result, "done");
    },
  },
  {
    id: "TC-19", name: "Someone else was faster: 409, then the stored order", seed: "draft",
    async run({ raka, other }) {
      await raka.read(); await raka.confirm(credit);
      await other.read(); assert.equal((await other.settle(cash)).result, "done");
      assert.equal(raka.order.state.record.payment, "CREDIT", "this page has heard nothing yet");
      const late = await raka.settle(cash);
      assert.deepEqual([late.result, late.answer.status, late.answer.code], ["refused", 409, "INVALID_STATE"]);
      assert.deepEqual([raka.order.state.record.payment, raka.order.state.record.paid_by, raka.order.state.fresh], ["PAID", "demo-owner", true]);
      assert.match(explain(late, raka.order.state, "settle", cash).text, /demo-owner[^]*Rp200\.000/);
    },
  },
  {
    name: "Cash for an order that someone else put on credit is still to be recorded", seed: "draft",
    async run({ raka, other }) {
      await raka.read(); await other.read(); await other.confirm(credit);
      const late = await raka.confirm(cash);
      assert.equal(late.answer.code, "INVALID_STATE");
      assert.match(explain(late, raka.order.state, "confirm", cash).text, /belum tercatat[^]*Lunasi tunai/);
      assert.equal((await raka.settle(cash)).result, "done");
    },
  },
  {
    id: "TC-20", name: "A lost answer is not paid twice", seed: "draft",
    async run({ raka, sent }) {
      await raka.read(); await raka.confirm(credit);
      sent.posts = 0; sent.fault = "lost";
      const outcome = await raka.settle(cash);
      assert.deepEqual([outcome.result, sent.posts, raka.order.state.doubt], ["changed", 1, null]);
      assert.equal(raka.order.state.record.paid_by, "demo-cashier");
      assert.match(explain(outcome, raka.order.state, "settle", cash).text, /Jangan terima uang lagi[^]*demo-cashier/);
      assert.equal(OPEN.settle(raka.order.state.record), false, "the page offers no second payment");
    },
  },
  {
    id: "TC-21", name: "A command that never arrived may be sent again", seed: "draft",
    async run({ raka, sent }) {
      await raka.read(); await raka.confirm(credit);
      sent.posts = 0; sent.fault = "unsent";
      assert.equal((await raka.settle(cash)).result, "open");
      assert.equal((await raka.settle(cash)).result, "done");
      assert.equal(sent.posts, 1);
    },
  },
  {
    name: "While the network is gone nothing more is sent", seed: "draft",
    async run({ raka, sent }) {
      await raka.read(); await raka.confirm(credit);
      sent.posts = 0; sent.fault = "lost and offline";
      assert.equal((await raka.settle(cash)).result, "unknown");
      assert.deepEqual([(await raka.settle(cash)).result, (await raka.read()).result, raka.order.state.fresh], ["unknown", "unknown", false]);
      sent.cut = false;
      assert.equal((await raka.settle(cash)).result, "unknown", "the order has to be read first");
      assert.equal((await raka.read()).result, "changed");
      assert.deepEqual([sent.posts, raka.order.state.record.payment, raka.order.state.fresh], [1, "PAID", true]);
    },
  },
  {
    name: "A second click sends nothing", seed: "draft",
    async run({ raka, sent }) {
      await raka.read(); sent.posts = 0;
      const [first, second] = await Promise.all([raka.confirm(cash), raka.confirm(cash)]);
      assert.deepEqual([first.result, second.result, sent.posts], ["done", "busy", 1]);
    },
  },
];
export default journeys.map((j) => ({ ...j, run: (context) => j.run({ ...devices(context), seed: context.seed }) }));
