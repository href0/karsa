// What Raka adds to the generated client: when a command fits an order, and what a person reads. No page code, so tests run it in Node.
/** @typedef {RakaApi.Schemas.Order} Order */
/** @typedef {"cashier" | "warehouse" | "owner"} Role */
/** @typedef {"confirm" | "ship" | "settle"} Command */
/** @typedef {RakaApi.Read<Order> | RakaApi.Sent<Awaited<ReturnType<RakaApi.Client["settleOrder"]>>>} Outcome */

/** The state in which each command fits, from the lifecycles in DOMAIN.md. The server decides. This only settles doubts and picks the form. */
const OPEN = {
  confirm: (/** @type {Order} */ o) => o.status === "DRAFT",
  ship: (/** @type {Order} */ o) => o.status === "PROCESSING",
  settle: (/** @type {Order} */ o) => o.payment === "CREDIT",
};

/** One order with its commands. The role is read again for each request. @param {number} id @param {() => Role} role @param {RakaApi.Options} [options] */
function openOrder(id, role, options) {
  const api = RakaApi.createClient({ ...options, headers: () => ({ "X-Demo-Role": role() }) });
  const order = RakaApi.follow(() => api.getOrder({ id }), { returns: true, is: (o) => o.id === id });
  return {
    order,
    confirm: (/** @type {RakaApi.Schemas.Cash | RakaApi.Schemas.Credit} */ body) => order.send("confirm", () => api.confirmOrder({ id, body }), { open: OPEN.confirm, done: (o) => o.status === "PROCESSING" && o.payment === (body.method === "CASH" ? "PAID" : "CREDIT") }),
    ship: () => order.send("ship", () => api.shipOrder({ id }), { open: OPEN.ship, done: (o) => o.status === "SHIPPED" }),
    settle: (/** @type {RakaApi.Schemas.Cash} */ body) => order.send("settle", () => api.settleOrder({ id, body }), { open: OPEN.settle, done: (o) => o.payment === "PAID" }),
  };
}

const rupiah = (/** @type {number} */ n) => `Rp${n.toLocaleString("id-ID")}`;
/** Shop time, whatever the clock of this device says. */
const moment = (/** @type {string} */ t) => new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(t));
const day = (/** @type {string} */ d) => new Intl.DateTimeFormat("id-ID", { timeZone: "UTC", dateStyle: "long" }).format(new Date(d));

/** Digits, with or without dots between thousands. Null for anything else and for more than the contract allows. @param {string} text */
function readRupiah(text) {
  const plain = text.trim().replace(/^Rp\s*/i, "");
  if (!/^(\d+|\d{1,3}(\.\d{3})+)$/.test(plain)) return null;
  const amount = Number(plain.replaceAll(".", ""));
  return amount <= 1e9 ? amount : null;
}

/** Who took the cash. The shop owner resolves a doubt, by OQ-03. @param {Order} o */
const collected = (o) => `Pesanan sudah lunas. Jangan terima uang lagi.\nDicatat oleh ${o.paid_by ?? "orang yang tidak disebut"}${o.paid_at ? `, ${moment(o.paid_at)}` : ""}, kembalian ${rupiah(o.change)}. Jika itu bukan Anda, laporkan kepada pemilik toko.`;

/** @type {Record<RakaApi.Schemas.Error["code"], string>} */
const REFUSED = {
  UNAUTHENTICATED: "Masuk dulu untuk melanjutkan.",
  FORBIDDEN: "Peran Anda tidak dapat melakukan ini. Minta orang yang berwenang.",
  NOT_FOUND: "Pesanan tidak ditemukan.",
  INVALID_REQUEST: "Permintaan tidak dapat diproses. Laporkan kepada pengelola aplikasi.",
  INVALID_STATE: "Status pesanan sudah berubah.",
  INVALID_PAYMENT: "Pembayaran ditolak.",
};

/**
 * What a person reads after a command or a check. `field` says that the input needs a correction.
 * @param {Outcome} outcome @param {RakaApi.State<Order>} state @param {Command} [command] @param {{ method?: string, received?: number }} [body]
 * @returns {{ tone: "good" | "warn" | "bad", text: string, field?: boolean } | null}
 */
function explain(outcome, { record, fresh }, command, body = {}) {
  if (outcome.result === "busy") return null;
  const { result, answer } = outcome;
  const typed = body.received === undefined ? "" : `\nUang yang Anda ketik: ${rupiah(body.received)}.`, cash = body.method === "CASH";
  const now = record && fresh ? (record.payment === "PAID" ? collected(record) : "Lihat data pesanan yang terbaru.") : "Data terbaru belum bisa dibaca. Periksa pesanan.";
  if (result === "read") return { tone: "good", text: "Data pesanan sudah terbaru." };
  if (result === "done") return { tone: "good", text: command === "ship" ? "Pesanan dikirim. Pembayaran tidak berubah." : cash ? `Pembayaran tercatat. Kembalian ${rupiah(record?.change || 0)}.` : "Pesanan dikonfirmasi dengan tempo." };
  if (result === "open") return { tone: "warn", text: "Belum tercatat di server. Isian Anda masih ada, jadi Anda bisa mengirim lagi. Jika kiriman pertama ternyata menyusul, server menolak yang kedua." };
  const behind = result === "changed" || (answer?.kind === "refused" && answer.code === "INVALID_STATE");
  if (behind && cash && fresh && record?.payment === "CREDIT") return { tone: "warn", text: `Uang ini belum tercatat, karena pesanan sudah dikonfirmasi dengan tempo. Catat lewat Lunasi tunai.${typed}` };
  if (result === "changed") return { tone: "warn", text: cash ? now + typed : `Perintah ini, atau perintah orang lain, sudah tercatat. ${now}` };
  if (result === "unknown") return { tone: "bad", text: `Hasil belum diketahui.${cash ? " Periksa pesanan sebelum menerima uang lagi." : " Periksa pesanan sebelum mengirim lagi."}` };
  if (answer?.kind !== "refused") return { tone: "bad", text: `Server tidak menjawab. ${record ? "Data yang terlihat mungkin sudah lama." : "Periksa pesanan lagi sebentar lagi."}` };
  if (behind) return { tone: "warn", text: `${REFUSED.INVALID_STATE} ${now}${typed}` };
  if (answer.code === "INVALID_PAYMENT") return { tone: "bad", field: true, text: cash ? "Masukkan nominal rupiah yang cukup." : "Tempo memerlukan pelanggan terdaftar dan tanggal setelah hari ini, menurut tanggal server." };
  return { tone: "bad", text: REFUSED[/** @type {keyof typeof REFUSED} */ (answer.code)] || "Permintaan ditolak." };
}
