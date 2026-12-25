/* Layar, komponen dan prototipe. Sisanya di kanvas berasal dari spec/. */
const { attr, esc } = Studio;
const rp = (n) => "Rp" + String(n).replace(/\B(?=(\d{3})+$)/g, ".");
const shot = (r) => (/lampu/i.test(r.description)
  ? `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Foto lampu kamar yang mati"><rect width="320" height="150" fill="#3b4149"/><path d="M160 0v44" stroke="#15181c" stroke-width="5"/><circle cx="160" cy="70" r="27" fill="#6d747c"/><rect x="148" y="38" width="24" height="16" fill="#23272c"/></svg>`
  : /lemari/i.test(r.description)
  ? `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Foto pintu lemari yang lepas"><rect width="320" height="150" fill="#ccd2cf"/><rect x="96" y="14" width="104" height="136" fill="#6b4c33"/><rect x="104" y="22" width="88" height="128" fill="#3f2c1d"/><path d="M196 26l62 14v110h-74z" fill="#8d6748"/><circle cx="240" cy="92" r="4" fill="#e3d3b8"/></svg>`
  : `<svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Foto keran yang bocor"><rect width="320" height="150" fill="#d9d6cc"/><path d="M0 50h320M0 100h320M80 0v150M160 0v150M240 0v150" stroke="#c4c0b4" stroke-width="2"/><path d="M118 52h62a24 24 0 0 1 24 24v14h-22V76h-64z" fill="#7d8790"/><rect x="136" y="28" width="30" height="12" rx="4" fill="#5c656d"/><rect x="147" y="38" width="8" height="16" fill="#5c656d"/><path d="M193 98c8 12 8 20 0 20s-8-8 0-20z" fill="#3a86b8"/></svg>`);

/* Kata status per peran, dari tabel "Status per peran" di DESIGN.md. Jenisnya: turn, wait, done atau closed. */
function status(r, role) {
  if (r.work === "CONFIRMED") return ["Beres", "done"];
  if (r.work === "DECLINED") return ["Tidak diperbaiki", "closed"];
  const open = ["NOT_REQUIRED", "APPROVED"].includes(r.approval);
  const key = r.work === "ASSIGNED" ? (open ? "READY" : r.approval) : r.work;
  const words = {
    REPORTED: { tenant: "Terkirim", manager: "!Pilih teknisi", owner: "Baru dilaporkan" },
    PENDING: { tenant: "Menunggu persetujuan", manager: "Menunggu pemilik", owner: "!Putuskan biaya", technician: "Menunggu pemilik" },
    REJECTED: { tenant: "Diatur ulang", manager: "!Biaya ditolak", owner: "Kamu menolak", technician: "Biaya ditolak" },
    READY: { tenant: "Teknisi dipilih", manager: "Siap dikerjakan", owner: "Siap dikerjakan", technician: "!Siap dikerjakan" },
    IN_PROGRESS: { tenant: "Sedang dikerjakan", manager: "Sedang dikerjakan", owner: "Sedang dikerjakan", technician: "!Selesaikan" },
    DONE: { tenant: "!Cek hasilnya", manager: "Menunggu penghuni", owner: "Menunggu penghuni", technician: "Menunggu penghuni" },
  }[key][role] || "–";
  return words[0] === "!" ? [words.slice(1), "turn"] : [words, "wait"];
}

/* ---------- Komponen ---------- */
const button = (text, { act = "", kind = "", off = false, busy = false, focus = false } = {}) => `<button type="button" class="btn ${kind}${focus ? " is-focus" : ""}" data-c="CMP-01"${attr({ "data-act": act, disabled: off || busy, "aria-busy": busy && "true" })}>${text}</button>`;
const field = (label, name, value, { money = false, err = "", off = false, focus = false, rows = 3 } = {}) => `<label class="field${err ? " bad" : ""}${off ? " off" : ""}" data-c="CMP-02"><span>${label}</span><span class="in">${money ? "<span>Rp</span>" : ""}${money
  ? `<input inputmode="numeric" class="${focus ? "is-focus" : ""}"${attr({ value: value || "", "data-in": name, "aria-invalid": err && "true", disabled: off })}>`
  : `<textarea class="${focus ? "is-focus" : ""}" rows="${rows}"${attr({ "data-in": name, "aria-invalid": err && "true", disabled: off })}>${esc(value || "")}</textarea>`}</span>${err ? `<span data-error>${err}</span>` : ""}</label>`;
const photoPick = (state) => `<button type="button" class="photo${state === "Terpilih" ? " has" : ""}${state === "Fokus" ? " is-focus" : ""}" data-c="CMP-03" data-act="photo">${state === "Terpilih" ? `${shot({ description: "keran" })}<span class="cap">1 foto dipilih. Ganti foto</span>` : state === "Terlalu besar" ? "<span>Fotonya terlalu besar. Pilih foto lain</span>" : "<span>Pilih satu foto</span>"}</button>`;
const tag = ([text, kind]) => `<span class="tag ${kind}" data-c="CMP-05">${text}</span>`;
const card = (r, role, focus = false) => `<button type="button" class="card${focus ? " is-focus" : ""}" data-c="CMP-04" data-act="open:${r.id}">${shot(r)}<span><b>${esc(r.description)}</b><span class="muted">Kamar ${esc(r.room)}, ${esc(r.house_name)}</span>${tag(status(r, role))}</span></button>`;
const choice = (t, { on = false, off = false, focus = false } = {}) => `<button type="button" class="pick${focus ? " is-focus" : ""}" data-c="CMP-06"${attr({ "data-act": `tech:${t.id}`, "aria-pressed": String(on), disabled: off })}><span>${esc(t.name)}</span>${on ? "<span>Dipilih</span>" : ""}</button>`;
const message = (title, text, calm = false) => `<div class="msg${calm ? " calm" : ""}"${calm ? "" : ' role="alert"'} data-c="CMP-07"><b>${title}</b><p>${text}</p></div>`;
const MESSAGES = {
  OFFLINE: ["Belum ada jawaban dari server", "Isianmu masih ada. Belum pasti sudah tersimpan atau belum."],
  STALE_VERSION: ["Laporan ini baru saja berubah", "Yang tampil sekarang sudah yang terbaru. Lihat dulu, lalu putuskan lagi."],
  INVALID_STATE: ["Langkah ini tidak bisa dilakukan sekarang", "Yang tampil sekarang sudah yang terbaru."],
  APPROVAL_REQUIRED: ["Tunggu persetujuan pemilik kos", "Pekerjaan belum dimulai. Tanya Sari kalau mendesak."],
  INVALID_INPUT: ["Periksa isian yang ditandai", "Belum ada yang terkirim."],
};
const refusal = (code) => (code ? message(...(MESSAGES[code] || ["Tidak bisa dilanjutkan", "Kembali ke daftar, lalu coba lagi."])) : "");

/* ---------- Layar. d adalah satu HP: { who, view, id, list, r, form, err, bad, busy } ---------- */
const head = (title, sub, back = true) => `<header class="top">${back ? '<button type="button" class="back" data-act="list">Kembali ke daftar</button>' : ""}<h1>${title}</h1><p class="muted">${sub}</p></header>`;
const facts = (r, cost) => `<div class="shot">${shot(r)}</div><dl><dt>Kerusakan</dt><dd>${esc(r.description)}</dd><dt>Kamar</dt><dd>${esc(r.room)}, ${esc(r.house_name)}</dd><dt>Pelapor</dt><dd>${esc(r.reporter_name)}</dd>${r.technician_name ? `<dt>Teknisi</dt><dd>${esc(r.technician_name)}</dd>` : ""}${cost && r.estimate !== null ? `<dt>Perkiraan</dt><dd>${rp(r.estimate)}</dd>` : ""}${r.finish_note ? `<dt>Hasil</dt><dd>${esc(r.finish_note)}</dd>` : ""}${r.reopen_note ? `<dt>Belum beres</dt><dd>${esc(r.reopen_note)}</dd>` : ""}${r.decline_reason ? `<dt>Alasan ditutup</dt><dd>${esc(r.decline_reason)}</dd>` : ""}</dl>`;
const wrap = (html) => `<div class="kb screen">${html}</div>`;
const work = (d, name, text) => (d.busy === name ? "Memproses" : text);

const SCREENS = {
  new: (d) => wrap(`${head("Laporkan kerusakan", "Kamar 12, Kos Melati")}${refusal(d.err)}${photoPick(d.form.big ? "Terlalu besar" : d.form.photo ? "Terpilih" : "Kosong")}${field("Apa yang rusak?", "description", d.form.description, { err: d.bad })}<div class="foot stack">${button(work(d, "create", d.err === "OFFLINE" ? "Kirim lagi" : "Kirim laporan"), { act: "create", off: !d.form.photo, busy: !!d.busy })}${d.err === "OFFLINE" ? '<p class="muted">Kirim lagi aman. Laporan yang sama tidak dibuat dua kali.</p>' : d.form.photo ? "" : '<p class="muted">Pilih foto dulu, baru bisa mengirim.</p>'}</div>`),
  list(d) {
    const role = PEOPLE[d.who].role, n = d.list.reports.filter((r) => status(r, role)[1] === "turn").length;
    const none = { tenant: "Kalau ada yang rusak di kamarmu, laporkan di sini.", technician: "Laporan muncul di sini setelah pengelola memilihmu.", manager: "Laporan penghuni akan muncul di sini.", owner: "Laporan di rumah kosmu akan muncul di sini." }[role];
    return wrap(`${head("Laporan kerusakan", n ? `${n} laporan menunggu kamu, ${PEOPLE[d.who].name}` : `Tidak ada yang menunggu kamu, ${PEOPLE[d.who].name}`, false)}${d.list.total ? `<div class="stack">${d.list.reports.map((r) => card(r, role)).join("")}</div>` : message("Belum ada laporan", none, true)}<div class="foot stack">${role === "tenant" ? button("Laporkan kerusakan", { act: "new" }) : ""}${button("Muat ulang", { act: "list", kind: "second" })}</div>`);
  },
  manager(d) {
    const r = d.r, off = !["REPORTED", "ASSIGNED"].includes(r.work), cost = Number(d.form.estimate || 0), refused = r.work === "ASSIGNED" && r.approval === "REJECTED";
    if (refused && d.form.closing) return wrap(`${head("Tutup tanpa perbaikan", tag(status(r, "manager")))}${refusal(d.err)}${message("Pemilik menolak biayanya", esc(r.reject_reason), true)}${facts(r, true)}<section data-panel="tutup" class="stack">${field("Kenapa tidak diperbaiki?", "why", d.form.why, { err: d.bad })}<p class="muted">Penghuni membaca alasan ini. Laporan yang ditutup tidak bisa dibuka lagi.</p>${button(work(d, "decline", "Tutup laporan"), { act: "decline", busy: !!d.busy })}${button("Batal", { act: "cancel", kind: "second", off: !!d.busy })}</section>`);
    return wrap(`${head("Pilih teknisi", tag(status(r, "manager")))}${refusal(d.err)}${r.reject_reason ? message("Pemilik menolak biayanya", esc(r.reject_reason), true) : ""}${facts(r, true)}${off ? `<p class="muted">${r.work === "DECLINED" ? "Laporan ini ditutup tanpa perbaikan." : "Pekerjaan sudah dimulai, jadi pilihan tidak bisa diganti."}</p>` : `<div class="stack" role="group" aria-label="Teknisi">${TECHNICIANS.map((t) => choice(t, { on: d.form.technician_id === t.id })).join("")}</div>${field("Perkiraan biaya", "estimate", d.form.estimate, { money: true, err: d.bad })}<p class="muted">Di atas ${rp(r.approval_limit)} pemilik harus setuju dulu.</p><div class="foot stack">${button(work(d, "assign", cost > r.approval_limit ? "Simpan dan minta persetujuan" : "Simpan pilihan"), { act: "assign", off: !d.form.technician_id || d.form.estimate === "", busy: !!d.busy })}${refused ? button("Tutup tanpa perbaikan", { act: "closing", kind: "second", off: !!d.busy }) : ""}</div>`}`);
  },
  owner(d) {
    const r = d.r, open = r.approval === "PENDING", no = d.form.rejecting;
    return wrap(`${head("Putuskan biaya", tag(status(r, "owner")))}${refusal(d.err)}${facts(r, true)}${!open ? `<p class="muted">${r.approval === "APPROVED" ? "Kamu sudah menyetujui biaya ini." : r.approval === "REJECTED" ? `Kamu menolak: ${esc(r.reject_reason)}` : "Tidak ada biaya yang perlu kamu putuskan."}</p>` : no ? `<section data-panel="tolak" class="stack">${field("Kenapa ditolak?", "reason", d.form.reason, { err: d.bad })}${button(work(d, "reject", "Tolak biaya"), { act: "reject", busy: !!d.busy })}${button("Batal", { act: "cancel", kind: "second", off: !!d.busy })}</section>` : `<div class="foot stack">${button(work(d, "approve", `Setujui ${rp(r.estimate)}`), { act: "approve", busy: !!d.busy })}${button("Tolak dengan alasan", { act: "rejecting", kind: "second", off: !!d.busy })}</div>`}`);
  },
  technician(d) {
    const r = d.r, ready = r.work === "ASSIGNED" && ["NOT_REQUIRED", "APPROVED"].includes(r.approval);
    return wrap(`${head("Kerjakan", tag(status(r, "technician")))}${refusal(d.err)}${facts(r, true)}${r.work === "IN_PROGRESS" ? `${field("Apa yang kamu kerjakan?", "note", d.form.note, { err: d.bad })}<div class="foot">${button(work(d, "finish", "Tandai selesai"), { act: "finish", busy: !!d.busy })}</div>` : r.work === "ASSIGNED" ? `<div class="foot stack">${button(work(d, "start", "Mulai kerjakan"), { act: "start", off: !ready, busy: !!d.busy })}${ready ? "" : '<p class="muted">Belum bisa dimulai sebelum pemilik kos setuju.</p>'}</div>` : `<p class="muted">${r.work === "DECLINED" ? "Laporan ini ditutup tanpa perbaikan." : "Penghuni yang memastikan hasilnya."}</p>`}`);
  },
  tenant(d) {
    const r = d.r, no = d.form.reopening;
    return wrap(`${head("Laporanmu", tag(status(r, "tenant")))}${refusal(d.err)}${facts(r, false)}${r.work !== "DONE" ? `<p class="muted">${r.work === "CONFIRMED" ? "Laporan ini sudah selesai." : r.work === "DECLINED" ? "Pengelola menutup laporan ini tanpa perbaikan. Kalau masih perlu, buat laporan baru." : "Kamu akan diminta mengecek setelah teknisi selesai."}</p>` : no ? `<section data-panel="belum" class="stack">${field("Apa yang masih rusak?", "note", d.form.note, { err: d.bad })}${button(work(d, "notfixed", "Kirim ke teknisi"), { act: "notfixed", busy: !!d.busy })}${button("Batal", { act: "cancel", kind: "second", off: !!d.busy })}</section>` : `<div class="foot stack">${button(work(d, "fixed", "Sudah beres"), { act: "fixed", busy: !!d.busy })}${button("Belum beres", { act: "reopening", kind: "second", off: !!d.busy })}</div>`}`);
  },
};
const phone = (d) => SCREENS[d.view === "one" ? PEOPLE[d.who].role : d.view](d);

/* ---------- Prototipe ---------- */
let P = null, results = runTests(), keys = 0;
const blank = (r) => ({ description: "", photo: null, technician_id: r?.technician_id || "", estimate: r?.estimate ?? "", reason: "", note: "", why: "", key: `isian-${++keys}` });
const list = (db, who) => ({ who, view: "list", list: api(db, ask(who, "/reports")).body, form: blank(), err: "", bad: "", busy: "" });
const one = (db, who, id = 101) => { const r = api(db, ask(who, `/reports/${id}`)).body; return { who, view: "one", id, r, form: blank(r), err: "", bad: "", busy: "" }; };
const scene = (db, open = {}) => ({ db, ...Object.fromEntries(["rani", "sari", "wati", "anton"].map((w) => [w, open[w] ? one(db, w) : list(db, w)])) });
const PHOTO = { size: 420000 };
const bad = (d, text) => { d.bad = text; Studio.draw(); Studio.say(text); };
const command = (dev, busy, part, body) => { const d = P[dev]; d.busy = busy; d.err = d.bad = ""; Studio.send(dev, ask(d.who, `/reports/${d.id}/${part}`, { version: d.r.version, ...body }), "stored"); };
const ACTIONS = {
  list: (d, dev) => { P[dev] = list(P.db, d.who); }, new: (d) => { d.view = "new"; d.form = blank(); },
  open: (d, dev, id) => { P[dev] = one(P.db, d.who, id); },
  photo: (d) => { d.form.photo = PHOTO; d.form.big = false; }, tech: (d, dev, id) => { d.form.technician_id = id; },
  rejecting: (d) => { d.form.rejecting = true; }, reopening: (d) => { d.form.reopening = true; }, closing: (d) => { d.form.closing = true; },
  cancel: (d) => { d.form.rejecting = d.form.reopening = d.form.closing = false; d.bad = ""; },
  create(d, dev) { if (d.form.description.trim().length < 10) return bad(d, "Tulis paling sedikit 10 huruf"); d.busy = "create"; d.bad = ""; Studio.send(dev, ask(d.who, "/reports", { request_key: d.form.key, description: d.form.description, photo: d.form.photo }), "created"); },
  assign(d, dev) { if (!/^\d+$/.test(d.form.estimate)) return bad(d, "Tulis rupiah utuh, tanpa titik"); command(dev, "assign", "assign", { technician_id: d.form.technician_id, estimate: Number(d.form.estimate) }); },
  approve: (d, dev) => command(dev, "approve", "decision", { decision: "APPROVE", reason: null }),
  reject(d, dev) { if (d.form.reason.trim().length < 3) return bad(d, "Tulis alasannya supaya pengelola tahu"); command(dev, "reject", "decision", { decision: "REJECT", reason: d.form.reason }); },
  decline(d, dev) { if (d.form.why.trim().length < 3) return bad(d, "Tulis alasannya supaya penghuni tahu"); command(dev, "decline", "decline", { reason: d.form.why }); },
  start: (d, dev) => command(dev, "start", "start", {}),
  finish(d, dev) { if (d.form.note.trim().length < 3) return bad(d, "Tulis apa yang sudah dikerjakan"); command(dev, "finish", "finish", { note: d.form.note }); },
  fixed: (d, dev) => command(dev, "fixed", "confirm", { result: "FIXED", note: null }),
  notfixed(d, dev) { if (d.form.note.trim().length < 3) return bad(d, "Tulis apa yang masih rusak"); command(dev, "notfixed", "confirm", { result: "NOT_FIXED", note: d.form.note }); },
};
const fill = { create: () => { Object.assign(P.rani.form, { description: "Keran kamar mandi bocor terus", photo: PHOTO }); }, note: () => { P.anton.form.note = "Karet keran diganti"; }, tutup: () => { P.sari.form.closing = true; P.sari.form.why = "Lemari diganti saat kontrak baru"; }, tolak: () => { P.wati.form.rejecting = true; P.wati.form.reason = "Terlalu mahal"; }, mahal: () => { P.sari.form.technician_id = "tek-anton"; P.sari.form.estimate = "750000"; } };
const device = (name) => ({ width: 390, height: 760, phone: true, name, user: (p) => name.split(" · ")[0], html: (p) => phone(p[Object.keys(PEOPLE).find((k) => PEOPLE[k].name === name.split(" · ")[0])]) });
const logged = (p, op, code) => p.log.some((l) => l.op === op && (code ? l.res?.code === code && l.status : l.status >= 200 && l.status < 300));
const at = (r, open = {}) => scene(seed(report(r), other()), open);
const pending = { ...ANTON, work: "ASSIGNED", approval: "PENDING", estimate: 750000, version: 2 }, ready = { ...ANTON, work: "ASSIGNED", estimate: 150000, version: 2 }, done = { ...ANTON, work: "DONE", estimate: 150000, finish_note: "Karet keran diganti", version: 4 };
const still = (who, r, more = {}) => () => phone(Object.assign(one(seed(report(r)), who), more));

Studio.define(Studio.fromSpec({
  lang: "id", scope: ".kb", paper: ["surface.page", "text.default"],
  about: "Nama, laporan dan biaya adalah buatan. Tiruan berjalan di halaman ini, tidak ada yang dikirim atau disimpan.",
  hint: "Coba “persetujuan”, “BR-04” atau “tombol”.",
  components: {
    "CMP-01": { width: 260, states: ["Normal", "Fokus", "Nonaktif", "Memproses"], variants: [["", "Utama"], ["second", "Kedua"]], tokens: ["action.primary", "action.on", "border.control", "surface.sunken", "radius.control", "space.control", "focus.ring"], demo: (s, v) => button(s === "Memproses" ? "Memproses" : v ? "Muat ulang" : "Kirim laporan", { kind: v, focus: s === "Fokus", off: s === "Nonaktif", busy: s === "Memproses" }), try: { act: (d, a, x, later) => { d.state = "Memproses"; later(() => { d.state = "Normal"; }); } }, stateOf: (n) => (n.getAttribute("aria-busy") ? "Memproses" : n.disabled ? "Nonaktif" : "Normal") },
    "CMP-02": { width: 320, states: ["Kosong", "Terisi", "Fokus", "Salah", "Nonaktif"], variants: [["", "Teks"], ["money", "Rupiah"]], tokens: ["surface.card", "border.control", "status.refused.fg", "radius.control", "focus.ring"], demo: (s, v) => field(v ? "Perkiraan biaya" : "Apa yang rusak?", "x", s === "Kosong" ? "" : s === "Salah" ? (v ? "150.000" : "Bocor") : v ? "150000" : "Keran kamar mandi bocor terus", { money: !!v, err: s === "Salah" ? (v ? "Tulis rupiah utuh, tanpa titik" : "Tulis paling sedikit 10 huruf") : "", focus: s === "Fokus", off: s === "Nonaktif" }), stateOf: (n) => (n.classList.contains("bad") ? "Salah" : n.querySelector("input,textarea").value ? "Terisi" : "Kosong") },
    "CMP-03": { width: 320, states: ["Kosong", "Terpilih", "Fokus", "Terlalu besar"], tokens: ["surface.sunken", "border.control", "radius.control"], demo: photoPick, try: { act: (d) => { d.state = "Terpilih"; } }, stateOf: (n) => (n.classList.contains("has") ? "Terpilih" : "Kosong") },
    "CMP-04": { width: 350, states: ["Giliranmu", "Menunggu", "Beres", "Ditutup", "Fokus"], tokens: ["surface.card", "text.muted", "radius.control", "status.turn.bg", "status.wait.bg", "status.done.bg"], demo: (s) => card(report(s === "Ditutup" ? { ...REJECTED, work: "DECLINED" } : s === "Beres" ? { ...done, work: "CONFIRMED" } : s === "Menunggu" ? pending : {}), "manager", s === "Fokus"), stateOf: (n) => (n.querySelector(".turn") ? "Giliranmu" : n.querySelector(".done") ? "Beres" : n.querySelector(".closed") ? "Ditutup" : "Menunggu") },
    "CMP-05": { width: 200, states: ["Giliranmu", "Menunggu", "Beres", "Ditutup"], tokens: ["surface.sunken", "text.default", "status.turn.bg", "status.turn.fg", "status.wait.bg", "status.wait.fg", "status.done.bg", "status.done.fg"], demo: (s) => tag({ Giliranmu: ["Pilih teknisi", "turn"], Menunggu: ["Menunggu pemilik", "wait"], Beres: ["Beres", "done"], Ditutup: ["Tidak diperbaiki", "closed"] }[s]), stateOf: (n) => (n.classList.contains("turn") ? "Giliranmu" : n.classList.contains("done") ? "Beres" : n.classList.contains("closed") ? "Ditutup" : "Menunggu") },
    "CMP-06": { width: 320, states: ["Normal", "Dipilih", "Fokus", "Nonaktif"], tokens: ["surface.card", "action.primary", "border.control", "radius.control"], demo: (s) => choice(TECHNICIANS[0], { on: s === "Dipilih", focus: s === "Fokus", off: s === "Nonaktif" }), try: { act: (d) => { d.state = d.state === "Dipilih" ? "Normal" : "Dipilih"; } }, stateOf: (n) => (n.disabled ? "Nonaktif" : n.getAttribute("aria-pressed") === "true" ? "Dipilih" : "Normal") },
    "CMP-07": { width: 340, states: ["Ditolak", "Baru berubah", "Tanpa jawaban", "Daftar kosong"], tokens: ["status.refused.bg", "status.refused.fg", "status.wait.bg", "status.wait.fg", "radius.control"], demo: (s) => ({ Ditolak: refusal("APPROVAL_REQUIRED"), "Baru berubah": refusal("STALE_VERSION"), "Tanpa jawaban": refusal("OFFLINE"), "Daftar kosong": message("Belum ada laporan", "Kalau ada yang rusak di kamarmu, laporkan di sini.", true) })[s] },
  },
  screens: {
    "SCR-01": { width: 390, dark: true, html: () => phone({ ...list(seed(), "rani"), view: "new", form: { ...blank(), description: "Keran kamar mandi bocor terus", photo: PHOTO } }) },
    "SCR-02": { width: 390, dark: true, html: () => phone(list(seed(report(), report({ ...pending, id: 100, description: "Pintu lemari lepas dari engsel" }), other()), "sari")) },
    "SCR-03": { width: 390, html: still("sari", {}, { form: { ...blank(), technician_id: "tek-anton", estimate: "750000" } }) },
    "SCR-04": { width: 390, dark: true, html: still("wati", pending) },
    "SCR-05": { width: 390, html: still("anton", { ...pending, work: "IN_PROGRESS", approval: "APPROVED", version: 4 }) },
    "SCR-06": { width: 390, html: still("rani", done) },
  },
  flow: [
    { from: "scr-01", on: '[data-act="create"]', to: "scr-02", label: "201 terkirim" }, { from: "scr-02", on: '[data-act^="open"]', to: "scr-03", label: "pengelola membuka" },
    { from: "scr-03", on: '[data-act="assign"]', to: "scr-04", label: "di atas batas" }, { from: "scr-04", on: '[data-act="approve"]', to: "scr-05", label: "disetujui, lalu dimulai" }, { from: "scr-05", on: '[data-act="finish"]', to: "scr-06", label: "selesai" },
  ],
  tests: { results: () => results, rerun: () => { results = runTests(); } },
  prototype: {
    first: "berubah", api,
    devices: { rani: device("Rani · penghuni"), sari: device("Sari · pengelola"), wati: device("Wati · pemilik"), anton: device("Anton · teknisi") },
    begin: (state) => { P = state; },
    from: (id) => ({ "SCR-01": () => scene(seed()), "SCR-02": () => at({}), "SCR-03": () => at({}, { sari: 1 }), "SCR-04": () => at(pending, { wati: 1 }), "SCR-05": () => at(ready, { anton: 1 }), "SCR-06": () => at(done, { rani: 1 }) })[id],
    act(dev, action, value) { const d = P[dev]; if (d.busy) return; ACTIONS[action]?.(d, dev, value); Studio.draw(); },
    input(dev, name, value) { P[dev].form[name] = value; if (P[dev].bad) P[dev].bad = ""; if (name === "estimate") Studio.draw(); },
    then: {
      created(res, req) { const d = Object.values(P).find((x) => x?.who === req.role); if (res.status === 200 || res.status === 201) { Object.assign(d, list(P.db, d.who)); Studio.say("Laporan terkirim."); } else { d.err = res.body.code; Studio.say((MESSAGES[d.err] || ["Ditolak"])[0]); } },
      /* Setelah jawaban hilang atau versi lama, laporan dibaca lagi. Isian tetap ada. */
      stored(res, req) {
        const d = Object.values(P).find((x) => x?.who === req.role), was = d.r.version, form = d.form;
        if (res.status === 200) { Object.assign(d, one(P.db, d.who, d.id)); return Studio.say("Tersimpan."); }
        d.err = res.body.code; d.r = api(P.db, ask(d.who, `/reports/${d.id}`)).body; d.form = form;
        if (d.err === "OFFLINE" && d.r.version > was) { d.err = ""; Studio.say("Sudah tersimpan. Tidak perlu diulang."); } else Studio.say((MESSAGES[d.err] || ["Ditolak"])[0]);
      },
    },
    help: { ...Object.fromEntries(Object.entries(fill).map(([k, f]) => [k, () => { f(); Studio.draw(); }])), naik: () => { api(P.db, ask("sari", "/reports/101/assign", { version: P.db.reports[101].version, technician_id: "tek-anton", estimate: 900000 })); P.sari = one(P.db, "sari"); Studio.draw(); } },
    scenes: {
      mahal: { title: "Perbaikan mahal sampai beres", text: "Rani melapor, Sari memilih teknisi, Wati menyetujui, Anton mengerjakan, Rani memastikan.", make: () => scene(seed()), steps: [
        { on: "rani", text: "Rani menekan Laporkan kerusakan, memilih foto dan mengirim", done: (p) => logged(p, "createReport"), help: "create", label: "Isi formulir" },
        { on: "sari", text: "Sari memuat ulang, membuka laporan, memilih Anton dan Rp750.000", done: (p) => logged(p, "assignTechnician"), help: "mahal", label: "Isi pilihan" },
        { on: "wati", text: "Wati membuka laporan dan menyetujui", done: (p) => logged(p, "decideCost") },
        { on: "anton", text: "Anton membuka laporan, mulai, lalu menandai selesai dengan catatan", done: (p) => logged(p, "finishRepair"), help: "note", label: "Isi catatan" },
        { on: "rani", text: "Rani membuka laporan dan menekan Sudah beres", done: (p) => p.db.reports[101]?.work === "CONFIRMED" },
      ] },
      berubah: { title: "Perkiraan berubah saat pemilik memutuskan", text: "Wati masih melihat Rp750.000 saat Sari menaikkannya. Persetujuan lama tidak boleh berlaku.", make: () => at(pending, { wati: 1, sari: 1 }), steps: [
        { on: "sari", text: "Sari menyimpan perkiraan Rp900.000", done: (p) => p.db.reports[101].estimate === 900000, help: "naik", label: "Naikkan ke Rp900.000" },
        { on: "wati", text: "Wati menekan Setujui Rp750.000 dan ditolak", done: (p) => logged(p, "decideCost", "STALE_VERSION") },
        { on: "wati", text: "Wati melihat Rp900.000 dan memutuskan lagi", done: (p) => logged(p, "decideCost") },
      ] },
      tutup: { title: "Ditutup tanpa perbaikan", text: "Wati menolak biayanya dan tidak ada pilihan lain. Sari menutup laporan, dan Rani membaca alasannya.", make: () => at({ ...pending, description: REJECTED.description }, { wati: 1 }), steps: [
        { on: "wati", text: "Wati menolak Rp750.000 dengan alasan", done: (p) => ["REJECTED"].includes(p.db.reports[101].approval), help: "tolak", label: "Isi alasan" },
        { on: "sari", text: "Sari memuat ulang, membuka laporan dan menutupnya dengan alasan", done: (p) => p.db.reports[101].work === "DECLINED", help: "tutup", label: "Isi alasan" },
        { on: "rani", text: "Rani memuat ulang dan membaca alasannya", done: (p) => p.rani.view === "one" && p.rani.r.work === "DECLINED" },
      ] },
      hilang: { title: "Laporan dengan jawaban hilang", text: "Nyalakan “jawaban berikutnya hilang” di panel samping, lalu kirim dua kali. Laporannya tetap satu.", make: () => { const s = scene(seed()); s.rani.view = "new"; Object.assign(s.rani.form, { description: "Keran kamar mandi bocor terus", photo: PHOTO }); return s; }, steps: [
        { on: "rani", text: "Rani mengirim dan tidak mendapat jawaban", done: (p) => p.log.some((l) => l.op === "createReport" && !l.status) },
        { on: "rani", text: "Rani mengirim lagi. Tetap satu laporan", done: (p) => logged(p, "createReport") && Object.keys(p.db.reports).length === 1 },
      ] },
      belum: { title: "Belum beres", text: "Rani mengecek dan keran masih menetes. Laporan kembali ke Anton.", make: () => at(done, { rani: 1 }), steps: [
        { on: "rani", text: "Rani menekan Belum beres dan menulis alasannya", done: (p) => p.db.reports[101].reopen_note !== null },
        { on: "anton", text: "Anton memuat ulang dan mulai lagi", done: (p) => logged(p, "startRepair") },
      ] },
    },
  },
}));
