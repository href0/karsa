// The page around one order. Every form stays in the page, so what a person typed survives any answer.
const el = (/** @type {string} */ id) => /** @type {any} */ (document.getElementById(id));
/** @type {Command[]} */
const COMMANDS = ["confirm", "settle", "ship"];
const CUSTOMERS = /** @type {Record<string, string>} */ ({ "sinar-jaya": "Toko Sinar Jaya" });
const STATUS = { DRAFT: ["Draft", "draft"], PROCESSING: ["Diproses", "processing"], SHIPPED: ["Dikirim", "shipped"] };
const PAYMENT = { UNPAID: ["Belum dibayar", "draft"], CREDIT: ["Tempo", "credit"], PAID: ["Lunas", "paid"] };
const served = location.protocol.startsWith("http");

/** Failures on demand, in front of any source. @param {(url: string, init: RequestInit) => Promise<Response>} send */
const faulty = (send) => async (/** @type {string} */ url, /** @type {RequestInit} */ init) => {
  const fault = init.method === "POST" ? el("fault").value : "";
  if (init.method === "POST") el("fault").value = "";
  await new Promise((done) => setTimeout(done, 350));
  if (el("cut").checked || fault === "unsent") throw new TypeError("simulated: never sent");
  const response = await send(url, init);
  if (fault === "lost") throw new TypeError("simulated: the answer was lost");
  return response;
};

/** @type {ReturnType<typeof openOrder>} */ let raka;
/** @type {(url: string, init: RequestInit) => Promise<Response>} */ let direct;
/** @type {{ command: Command, body: any } | undefined} */ let last; // what a doubt is about
let shown = 0;

/** Connect the same page to the order in the page or to the server behind /api. */
function start() {
  const server = document.querySelector("[name=source]:checked")?.getAttribute("value") === "server", run = ++shown;
  direct = server ? (url, init) => fetch(url, init) : inPage(SEED);
  raka = openOrder(1049, () => el("role").value, { baseUrl: "/api", fetch: faulty(direct) });
  last = undefined;
  raka.order.subscribe((state) => { if (run === shown) draw(state); });
  say(null);
  draw(raka.order.state);
  check(true);
}

/** @param {ReturnType<typeof explain>} words */
function say(words) { el("notice").textContent = words?.text || ""; el("notice").dataset.tone = words?.tone || ""; }

/** @param {boolean} [quiet] */
async function check(quiet) {
  const mine = raka, outcome = await mine.order.refresh();
  if (mine === raka && !(quiet && outcome.result === "read")) say(explain(outcome, mine.order.state, last?.command, last?.body));
}

/** @param {RakaApi.State<Order>} state */
function draw({ record: o, fresh, busy, doubt }) {
  el("order").setAttribute("aria-busy", String(!!busy));
  el("refresh").setAttribute("aria-disabled", String(!!busy));
  el("refresh").textContent = busy ? (doubt || busy === "read" ? "Memeriksa…" : "Mengirim…") : "Periksa pesanan";
  el("stale").hidden = !o || fresh;
  el("role").disabled = !!busy;
  for (const name of COMMANDS) {
    el(name).hidden = !o || !OPEN[name](o);
    el(name).querySelector("button").setAttribute("aria-disabled", String(!!busy || !!doubt));
  }
  if (!o) { el("customer").textContent = busy ? "Memuat pesanan…" : "Pesanan belum bisa dimuat."; el("badges").replaceChildren(); el("facts").replaceChildren(); return; }
  el("customer").textContent = o.customer_id === null ? "Pelanggan umum" : CUSTOMERS[o.customer_id] || o.customer_id;
  el("badges").replaceChildren(...[STATUS[o.status], PAYMENT[o.payment]].map(([text, color]) => {
    const badge = document.createElement("span");
    badge.textContent = text;
    badge.style.cssText = `background: var(--status-${color}-bg); color: var(--status-${color}-fg)`;
    return badge;
  }));
  const facts = [["Total", rupiah(o.total)], o.due_date && ["Jatuh tempo", day(o.due_date)], o.payment === "PAID" && ["Kembalian", rupiah(o.change)], o.paid_by && ["Diterima oleh", o.paid_by], o.paid_at && ["Waktu bayar", moment(o.paid_at)]];
  el("facts").replaceChildren(...facts.filter((f) => !!f).flatMap(([name, value]) => [["dt", name], ["dd", value]]).map(([tag, text]) => { const n = document.createElement(tag); n.textContent = text; return n; }));
}

/** The body of a command from its form, or what is wrong with the input. @param {Command} name @returns {{ body?: any, wrong?: string }} */
function read(name) {
  if (name === "ship") return {};
  const form = el(name).elements;
  if (name === "confirm" && form.method.value === "CREDIT") return form.due_date.value ? { body: { method: "CREDIT", due_date: form.due_date.value } } : { wrong: "Pilih tanggal jatuh tempo." };
  const received = readRupiah(form.received.value);
  return received === null ? { wrong: "Tulis nominal dalam rupiah, paling banyak Rp1.000.000.000." } : { body: { method: "CASH", received } };
}

/** @param {Command} name @param {string} text */
function mark(name, text) {
  el(`${name}-error`).textContent = text;
  const inputs = /** @type {HTMLElement[]} */ ([...el(name).querySelectorAll("label:not([hidden]) > input:not([type=radio])")]);
  for (const input of inputs) input.setAttribute("aria-invalid", String(!!text));
  if (text) inputs[0]?.focus();
}

/** @param {Command} name */
async function submit(name) {
  if (raka.order.state.busy || raka.order.state.doubt) return;
  const { body, wrong } = read(name), mine = raka;
  mark(name, wrong || "");
  if (wrong) return;
  say(null);
  el("sim-note").textContent = "";
  last = { command: name, body };
  const outcome = await (name === "ship" ? mine.ship() : mine[name](body));
  if (mine !== raka) return;
  const words = explain(outcome, mine.order.state, name, body);
  if (words?.field) return mark(name, words.text);
  say(words);
  if (outcome.result === "done") el(name).reset();
  if (name === "confirm") pick();
  if (el(name).hidden) el("notice").focus(); // the button that had the focus is gone
}

function pick() { const method = el("confirm").elements.method.value; for (const label of el("confirm").querySelectorAll("[data-for]")) label.hidden = label.dataset.for !== method; }

for (const name of COMMANDS) el(name).addEventListener("submit", (/** @type {Event} */ e) => { e.preventDefault(); submit(name); });
el("confirm").addEventListener("change", (/** @type {any} */ e) => { if (e.target.name === "method") { pick(); mark("confirm", ""); } });
el("refresh").addEventListener("click", () => { if (!raka.order.state.busy) check(); });
el("role").addEventListener("change", () => { if (!raka.order.state.doubt) say(null); });

// Someone else at another device. It uses its own client, without the failures above, and this page hears nothing of it.
el("other").addEventListener("click", async () => {
  const other = openOrder(1049, () => "owner", { baseUrl: "/api", fetch: direct });
  await other.order.refresh();
  const o = other.order.state.record;
  const outcome = !o ? null : OPEN.confirm(o) ? await other.confirm({ method: "CREDIT", due_date: "2027-01-08" }) : OPEN.settle(o) ? await other.settle({ method: "CASH", received: o.total }) : OPEN.ship(o) ? await other.ship() : null;
  el("sim-note").textContent = outcome?.result === "done" ? "Pemilik sudah mengubah pesanan di perangkat lain. Halaman ini belum tahu." : o ? "Tidak ada lagi yang bisa diubah pada pesanan ini." : "Server tidak menjawab.";
});
el("restart").addEventListener("click", async () => {
  const server = document.querySelector("[name=source]:checked")?.getAttribute("value") === "server";
  for (const name of COMMANDS) { el(name).reset(); mark(name, ""); }
  pick(); el("cut").checked = false; el("fault").value = "";
  el("sim-note").textContent = "";
  if (server) {
    const done = await fetch("/api/test/reset", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ now: SEED.now, customers: [SEED.order.customer_id], orders: [SEED.order] }) }).then((r) => r.ok, () => false);
    if (!done) el("sim-note").textContent = "Server ini tidak bisa diulang dari sini. Jalankan ulang servernya.";
  }
  start();
});
for (const radio of document.querySelectorAll("[name=source]")) radio.addEventListener("change", start);

const server = /** @type {HTMLInputElement} */ (document.querySelector("[name=source][value=server]"));
server.disabled = !served;
el("source-note").textContent = served ? "" : "Halaman ini dibuka dari disk, jadi hanya contoh di halaman yang tersedia.";
if (served && new URLSearchParams(location.search).get("source") === "server") server.checked = true;
pick();
start();
