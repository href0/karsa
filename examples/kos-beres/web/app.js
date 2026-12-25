// Layar SCR-01 sampai SCR-06. Tidak menyentuh halaman langsung: main.js menggambar, web/check/scenario.mjs menjalankannya tanpa browser.
import { createClient, follow } from "./client/api.js";
import { PEOPLE, ROLES } from "./people.js";

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const rp = (n) => "Rp" + String(n).replace(/\B(?=(\d{3})+$)/g, ".");
const size = (s) => [...s.trim()].length; // karakter, bukan unit UTF-16, sama dengan server
const refused = (r) => r.work === "ASSIGNED" && r.approval === "REJECTED"; // hanya di sini laporan boleh ditutup, BR-10
const allowed = (r) => ["NOT_REQUIRED", "APPROVED"].includes(r.approval);

/* DESIGN.md, Status per peran. "!" berarti giliran orang itu. */
const STATUS = {
  REPORTED: { tenant: "Terkirim", manager: "!Pilih teknisi", owner: "Baru dilaporkan" },
  PENDING: { tenant: "Menunggu persetujuan", manager: "Menunggu pemilik", owner: "!Putuskan biaya", technician: "Menunggu pemilik" },
  REJECTED: { tenant: "Diatur ulang", manager: "!Biaya ditolak", owner: "Kamu menolak", technician: "Biaya ditolak" },
  READY: { tenant: "Teknisi dipilih", manager: "Siap dikerjakan", owner: "Siap dikerjakan", technician: "!Siap dikerjakan" },
  IN_PROGRESS: { tenant: "Sedang dikerjakan", manager: "Sedang dikerjakan", owner: "Sedang dikerjakan", technician: "!Selesaikan" },
  DONE: { tenant: "!Cek hasilnya", manager: "Menunggu penghuni", owner: "Menunggu penghuni", technician: "Menunggu penghuni" },
};
export function status(r, role) {
  if (r.work === "CONFIRMED") return ["Beres", "done"];
  if (r.work === "DECLINED") return ["Tidak diperbaiki", "closed"];
  const words = STATUS[r.work === "ASSIGNED" ? (allowed(r) ? "READY" : r.approval) : r.work][role] || "–";
  return words[0] === "!" ? [words.slice(1), "turn"] : [words, "wait"];
}

/* DOMAIN.md, Error mapping, dan keadaan setelah jawaban hilang. Tanda ketiga: pesan tenang, bukan penolakan. */
const WORDS = {
  UNAUTHENTICATED: ["Kamu perlu masuk dulu", "Pilih orang lagi, lalu buka laporan ini lagi."],
  FORBIDDEN: ["Bukan bagianmu", "Langkah ini milik peran lain. Tidak ada yang berubah."],
  PHOTO_TOO_LARGE: ["Fotonya terlalu besar", "Pilih foto lain. Keteranganmu masih ada."],
  INVALID_INPUT: ["Periksa isian yang ditandai", "Belum ada yang tersimpan. Perbaiki, lalu kirim lagi."],
  KEY_REUSED: ["Laporan ini sudah dikirim dengan isi lain", "Kiriman pertamamu ternyata sampai. Buka laporan itu, atau kirim isian ini sebagai laporan baru."],
  NOT_FOUND: ["Laporan ini tidak ada di daftarmu", "Kembali ke daftar."],
  STALE_VERSION: ["Laporan ini baru saja berubah", "Yang tampil sekarang sudah yang terbaru. Lihat dulu, lalu putuskan lagi."],
  INVALID_STATE: ["Langkah ini tidak bisa dilakukan sekarang", "Yang tampil sekarang sudah yang terbaru."],
  APPROVAL_REQUIRED: ["Tunggu persetujuan pemilik kos", "Pekerjaan belum dimulai. Tanya pengelola kalau mendesak."],
  UNKNOWN_TECHNICIAN: ["Teknisi ini tidak ada lagi", "Daftar teknisi sudah dimuat ulang. Pilih yang lain."],
  CREATE_LOST: ["Belum ada jawaban dari server", "Keterangan dan fotomu masih ada. Kirim lagi aman, laporan yang sama tidak dibuat dua kali."],
  LOST: ["Belum ada jawaban dari server", "Belum pasti tersimpan atau belum. Isianmu masih ada. Cek laporannya dulu."],
  OPEN: ["Belum tersimpan", "Jawaban server hilang, dan laporan ini belum berubah. Isianmu masih ada. Kirim lagi."],
  CHANGED: ["Laporan ini sudah berubah", "Jawaban server sempat hilang. Yang tampil sekarang sudah yang terbaru. Lihat dulu, jangan ulangi kalau sudah sesuai.", true],
  LOAD: ["Belum bisa dimuat", "Periksa sinyal, lalu muat ulang."],
  OLD: ["Yang tampil mungkin sudah lama", "Laporan terbaru belum bisa dibaca. Muat ulang sebelum melanjutkan."],
};

/* ---------- Komponen, mengikuti blueprint/views.js ---------- */
const button = ({ text, act, off = false, busy = false }, kind = "") => `<button type="button" class="btn ${kind}" data-act="${act}"${kind ? "" : " data-main"}${off || busy ? " disabled" : ""}${busy ? ' aria-busy="true"' : ""}>${text}</button>`;
const message = ([title, text, calm]) => `<div class="msg${calm ? " calm" : ""}" tabindex="-1" data-focus="msg"><b>${title}</b><p>${esc(text)}</p></div>`;
const field = (label, name, value, bad, money = false) => `<label class="field${bad ? " bad" : ""}"><span>${label}</span><span class="in">${money
  ? `<span>Rp</span><input inputmode="numeric" autocomplete="off" data-in="${name}" value="${esc(value)}"${bad ? ' aria-invalid="true" aria-describedby="bad"' : ""}>`
  : `<textarea rows="3" data-in="${name}"${bad ? ' aria-invalid="true" aria-describedby="bad"' : ""}>${esc(value)}</textarea>`}</span>${bad ? `<span data-error id="bad">${bad}</span>` : ""}</label>`;
const tag = ([text, kind]) => `<span class="tag ${kind}">${text}</span>`;
const image = (photo, alt) => (photo ? `<img src="data:${photo.media_type};base64,${esc(photo.data)}" alt="${alt}">` : "");
const head = (title, sub, back = true) => `<header class="top">${back ? '<button type="button" class="back" data-act="list">Kembali ke daftar</button>' : ""}<h1 tabindex="-1" data-focus="title">${title}</h1><div class="muted">${sub}</div></header>`;
const note = (text) => `<p class="muted">${text}</p>`;
const foot = (...parts) => `<div class="foot stack">${parts.join("")}</div>`;
const row = (name, value) => (value === null ? "" : `<dt>${name}</dt><dd>${esc(value)}</dd>`);

const uuid = () => crypto.randomUUID();
const blank = () => ({ key: uuid(), description: "", photo: null, photoBad: "" });
const inputs = (r) => ({ technician_id: r?.technician_id || "", estimate: r?.estimate == null ? "" : String(r.estimate), reason: "", note: "", why: "", asking: false });

/**
 * show(html, focus) menggambar layar. main({ text, off }) memperbarui tombol utama selagi orang mengetik, tanpa menggambar ulang isiannya.
 * shrink(file) mengecilkan foto. options diteruskan ke klien.
 */
export function createApp({ show, main, say = (_) => {}, remember = (_) => {}, shrink, who = null, options = {} }) {
  let me = who && Object.hasOwn(PEOPLE, who) ? who : null, page = /** @type {any} */ ({ view: "people" });
  const api = createClient({ ...options, headers: () => (me ? { "X-Demo-User": me } : {}) });
  const role = () => PEOPLE[me].role;
  /* Isian laporan baru tetap ada sampai server menjawab 200 atau 201, juga kalau orangnya kembali ke daftar. Kalau tidak, isian baru berarti kunci baru dan laporan ganda. */
  const drafts = new Map(), photos = new Map(); // foto tidak pernah berubah, DOMAIN.md
  const draft = () => { if (!drafts.has(me)) drafts.set(me, blank()); return drafts.get(me); };
  const seen = (id) => photos.get(`${me} ${id}`);
  const draw = (focus) => show(`<div class="kb screen">${SCREENS[page.view](page)}</div>`, focus);
  const tell = (p, code, focus = "msg") => { if (page !== p) return; p.msg = code; draw(focus); if (code) say(WORDS[code][0]); };
  const failed = (answer) => (answer?.kind === "refused" ? answer.code : "LOAD");

  /* ---------- Layar ---------- */
  function mainButton(p) {
    if (p.view === "new") return { text: p.busy ? "Memproses" : p.msg === "CREATE_LOST" ? "Kirim lagi" : "Kirim laporan", act: "create", off: !p.form.photo, busy: p.busy };
    const { record: r, busy, fresh, doubt } = p.rec.state, b = (act, text, off = false) => ({ act, text: busy ? "Memproses" : text, off, busy: !!busy });
    if (!r || !fresh) return b("refresh", doubt ? "Cek laporan" : "Muat ulang");
    if (role() === "manager" && refused(r) && p.form.asking) return b("decline", "Tutup laporan");
    if (role() === "manager" && ["REPORTED", "ASSIGNED"].includes(r.work)) return b("assign", Number(p.form.estimate) > r.approval_limit ? "Simpan dan minta persetujuan" : "Simpan pilihan", !p.form.technician_id || !p.form.estimate.trim());
    if (role() === "owner" && r.approval === "PENDING") return p.form.asking ? b("reject", "Tolak biaya") : b("approve", `Setujui ${rp(r.estimate)}`);
    if (role() === "technician" && r.work === "IN_PROGRESS") return b("finish", "Tandai selesai");
    if (role() === "technician" && r.work === "ASSIGNED") return b("start", "Mulai kerjakan", !allowed(r));
    if (role() === "tenant" && r.work === "DONE") return p.form.asking ? b("notfixed", "Kirim ke teknisi") : b("fixed", "Sudah beres");
    return null;
  }

  const SCREENS = {
    people: () => `${head("Kos Beres", "Pilih orang buatan. Ini pengganti masuk.", false)}<div class="stack">${Object.entries(PEOPLE).map(([id, p]) => `<button type="button" class="pick" data-act="me:${id}"><span>${p.name}</span><span class="muted">${ROLES[p.role]}${p.place ? `, ${p.place}` : ""}</span></button>`).join("")}</div>`,

    list(p) {
      const { name } = PEOPLE[me], turn = (r) => status(r, role())[1] === "turn", all = p.list?.reports || [], n = all.filter(turn).length;
      const none = { tenant: "Kalau ada yang rusak di kamarmu, laporkan di sini.", manager: "Laporan penghuni akan muncul di sini.", owner: "Laporan di rumah kosmu akan muncul di sini.", technician: "Laporan muncul di sini setelah pengelola memilihmu." }[role()];
      const card = (r) => `<button type="button" class="card" data-act="open:${r.id}">${image(seen(r.id), "") || '<span class="none"></span>'}<span><b>${esc(r.description)}</b><span class="muted">Kamar ${esc(r.room)}, ${esc(r.house_name)}</span>${tag(status(r, role()))}</span></button>`;
      const lead = !p.list ? `Halo ${name}` : n ? `${n} laporan menunggu kamu, ${name}` : `Tidak ada yang menunggu kamu, ${name}`;
      return `${head("Laporan kerusakan", lead, false)}${p.msg ? message(WORDS[p.msg]) : ""}${p.list ? (all.length ? `<div class="stack">${[...all.filter(turn), ...all.filter((r) => !turn(r))].map(card).join("")}</div>${p.list.total > all.length ? note(`${all.length} dari ${p.list.total} laporan`) : ""}` : message(["Belum ada laporan", none, true])) : p.busy ? note("Memuat laporan") : ""}${foot(
        role() === "tenant" ? button({ text: "Laporkan kerusakan", act: "new" }) : "", button({ text: "Muat ulang", act: "list", busy: p.busy }, "second"), button({ text: "Ganti orang", act: "people" }, "second"))}`;
    },

    new(p) {
      const { photo, photoBad, description } = p.form;
      const pick = `<label class="photo${photo ? " has" : ""}${photoBad ? " bad" : ""}"><input type="file" accept="image/*" data-in="photo" aria-label="${photo ? "Ganti foto" : "Pilih satu foto"}"${p.busy ? " disabled" : ""}>${photo ? `${image(photo, "Foto yang dipilih")}<span class="cap">1 foto dipilih. Ganti foto</span>` : `<span>${photoBad || (p.shrinking ? "Menyiapkan foto" : "Pilih satu foto")}</span>`}</label>`;
      return `${head("Laporkan kerusakan", PEOPLE[me].place)}${p.msg ? message(WORDS[p.msg]) : ""}${pick}${field("Apa yang rusak?", "description", description, p.bad)}${p.msg === "KEY_REUSED"
        ? foot(button({ text: "Lihat laporan yang ada", act: "existing" }), button({ text: "Kirim sebagai laporan baru", act: "again" }, "second"))
        : foot(button(mainButton(p)), photo ? "" : note("Pilih foto dulu, baru bisa mengirim."))}`;
    },

    one(p) {
      const { record: r, busy, fresh, doubt } = p.rec.state, go = mainButton(p), title = { tenant: "Laporanmu", manager: "Pilih teknisi", owner: "Putuskan biaya", technician: "Kerjakan" }[role()];
      const told = p.msg ? message(WORDS[p.msg]) : "", second = (text, act) => button({ text, act, off: !!busy }, "second");
      if (!r) return `${head(title, "")}${told || note("Memuat laporan")}${p.msg ? foot(button(go)) : ""}`;
      const facts = `<div class="shot">${image(seen(r.id), "Foto kerusakan") || `<span class="muted">${p.noPhoto ? "Foto belum bisa dimuat" : "Memuat foto"}</span>`}</div><dl>${row("Kerusakan", r.description)}${row("Kamar", `${r.room}, ${r.house_name}`)}${row("Pelapor", r.reporter_name)}${row("Teknisi", r.technician_name)}${role() === "tenant" || r.estimate === null ? "" : row("Perkiraan", rp(r.estimate))}${row("Hasil", r.finish_note)}${row("Belum beres", r.reopen_note)}${row("Alasan ditutup", r.decline_reason)}</dl>`;
      const top = `${head(title, tag(status(r, role())))}${told}${!fresh && !doubt && !["LOAD", "OLD"].includes(p.msg) && !busy ? message(WORDS.OLD) : ""}`;
      // Selama laporan terbaru belum terbaca, isian tetap terlihat tetapi tombolnya hanya memuat ulang.
      return top + BODY[role()](p, r, facts, go, second);
    },
  };

  const BODY = {
    manager(p, r, facts, go, second) {
      const told = r.reject_reason ? message(["Pemilik menolak biayanya", r.reject_reason, true]).replace(' data-focus="msg"', "") : "";
      if (!["REPORTED", "ASSIGNED"].includes(r.work)) return `${facts}${note(r.work === "DECLINED" ? "Laporan ini ditutup tanpa perbaikan." : "Pekerjaan sudah dimulai, jadi pilihan tidak bisa diganti.")}${go ? foot(button(go)) : ""}`;
      if (refused(r) && p.form.asking) return `${told}${facts}${field("Kenapa tidak diperbaiki?", "why", p.form.why, p.bad)}${note("Penghuni membaca alasan ini. Laporan yang ditutup tidak bisa dibuka lagi.")}${foot(button(go), second("Batal", "cancel"))}`;
      const choice = (t) => { const on = p.form.technician_id === t.id; return `<button type="button" class="pick" data-act="tech:${esc(t.id)}" aria-pressed="${on}"><span>${esc(t.name)}</span>${on ? "<span>Dipilih</span>" : ""}</button>`; };
      const crew = p.techs ? `<div class="stack" role="group" aria-label="Teknisi">${p.techs.map(choice).join("")}</div>` : p.noTechs ? `<div class="stack">${note("Daftar teknisi belum bisa dimuat.")}${second("Muat daftar teknisi", "techs")}</div>` : note("Memuat daftar teknisi");
      return `${told}${facts}${crew}${field("Perkiraan biaya", "estimate", p.form.estimate, p.bad, true)}${note(`Di atas ${rp(r.approval_limit)} pemilik harus setuju dulu.`)}${foot(button(go), refused(r) ? second("Tutup tanpa perbaikan", "ask") : "")}`;
    },
    owner(p, r, facts, go, second) {
      if (r.approval !== "PENDING") return `${facts}${note(r.approval === "APPROVED" ? "Kamu sudah menyetujui biaya ini." : r.approval === "REJECTED" ? `Kamu menolak: ${esc(r.reject_reason)}` : "Tidak ada biaya yang perlu kamu putuskan.")}${go ? foot(button(go)) : ""}`;
      return p.form.asking ? `${facts}${field("Kenapa ditolak?", "reason", p.form.reason, p.bad)}${foot(button(go), second("Batal", "cancel"))}` : `${facts}${foot(button(go), second("Tolak dengan alasan", "ask"))}`;
    },
    technician(p, r, facts, go) {
      if (r.work === "IN_PROGRESS") return `${facts}${field("Apa yang kamu kerjakan?", "note", p.form.note, p.bad)}${foot(button(go))}`;
      return `${facts}${foot(go ? button(go) : "", r.work !== "ASSIGNED" ? note(r.work === "DECLINED" ? "Laporan ini ditutup tanpa perbaikan." : "Penghuni yang memastikan hasilnya.") : allowed(r) ? "" : note("Belum bisa dimulai sebelum pemilik kos setuju."))}`;
    },
    tenant(p, r, facts, go, second) {
      if (r.work !== "DONE") return `${facts}${note(r.work === "CONFIRMED" ? "Laporan ini sudah selesai." : r.work === "DECLINED" ? "Pengelola menutup laporan ini tanpa perbaikan. Kalau masih perlu, buat laporan baru." : "Kamu akan diminta mengecek setelah teknisi selesai.")}${go ? foot(button(go)) : ""}`;
      return p.form.asking ? `${facts}${field("Apa yang masih rusak?", "note", p.form.note, p.bad)}${foot(button(go), second("Batal", "cancel"))}` : `${facts}${foot(button(go), second("Belum beres", "ask"))}`;
    },
  };

  /* ---------- Membaca ---------- */
  async function loadPhotos(p, ids) {
    const caller = me;
    for (const id of ids) {
      if (page !== p || photos.has(`${caller} ${id}`)) continue;
      const answer = await api.getReportPhoto({ id });
      if (page !== p) return;
      if (answer.kind === "ok") photos.set(`${caller} ${id}`, answer.body); else p.noPhoto = true;
      draw();
    }
  }
  async function list(text = "") {
    const p = page = { view: "list", list: null, msg: "", busy: true };
    draw("title");
    const answer = await api.listReports();
    if (page !== p) return;
    p.busy = false;
    if (answer.kind !== "ok") return tell(p, failed(answer));
    p.list = answer.body;
    draw();
    if (text) say(text);
    await loadPhotos(p, p.list.reports.map((r) => r.id));
  }
  async function technicians(p) {
    p.noTechs = false;
    const answer = await api.listTechnicians();
    if (page !== p) return;
    if (answer.kind === "ok") {
      p.techs = answer.body.technicians;
      if (!p.techs.some((t) => t.id === p.form.technician_id)) p.form.technician_id = "";
    } else p.noTechs = true;
    draw();
  }
  async function open(id) {
    const p = page = { view: "one", id, form: inputs(), msg: "", bad: "", techs: null };
    p.rec = follow(() => api.getReport({ id }), { returns: true, is: (r) => r.id === id });
    p.rec.subscribe(() => { if (page === p) draw(); });
    draw("title");
    await refresh(p);
  }
  async function refresh(p) {
    const first = !p.rec.state.record, { result, answer } = await p.rec.refresh();
    if (result === "busy") return;
    if (first && p.rec.state.record) p.form = inputs(p.rec.state.record);
    tell(p, { read: "", open: "OPEN", changed: "CHANGED", unknown: "LOST", failed: failed(answer) }[result], result === "read" ? undefined : "msg");
    if (page !== p || !p.rec.state.record) return;
    p.noPhoto = false;
    await Promise.all([loadPhotos(p, [p.id]), role() === "manager" && !p.techs && technicians(p)]);
  }

  /* ---------- Perintah ---------- */
  /** `from` berasal dari Lifecycles di DOMAIN.md. Versi ikut diperiksa, karena assignTechnician boleh dari ASSIGNED ke ASSIGNED dan status saja tidak menunjukkan apakah sudah tersimpan. */
  async function command(name, operation, from, body) {
    const p = page, version = p.rec.state.record.version;
    p.msg = p.bad = "";
    const { result, answer } = await p.rec.send(name, () => operation({ id: p.id, body: { version, ...body } }), { open: (r) => from(r) && r.version === version });
    if (result === "busy") return;
    if (result === "done") { p.form = inputs(p.rec.state.record); if (page === p) { draw("title"); say("Tersimpan."); } return; }
    if (result !== "refused") return tell(p, { open: "OPEN", changed: "CHANGED", unknown: "LOST" }[result]);
    if (answer.code === "INVALID_INPUT") p.bad = "Server menolak isian ini";
    if (answer.code === "UNKNOWN_TECHNICIAN") await technicians(p);
    tell(p, p.rec.state.fresh ? answer.code : "OLD"); // ditolak, dan laporan terbaru belum bisa dibaca
  }
  async function create() {
    const p = page, form = p.form;
    if (p.busy) return;
    if (size(form.description) < 10) return wrong("Tulis paling sedikit 10 huruf");
    if (size(form.description) > 500) return wrong("Tulis paling banyak 500 huruf");
    p.busy = true; p.msg = p.bad = "";
    draw();
    const caller = me, answer = await api.createReport({ body: { request_key: form.key, description: form.description.trim(), photo: form.photo } });
    p.busy = false;
    if (answer.kind === "ok") { drafts.delete(caller); return page === p ? list("Laporan terkirim.") : undefined; }
    if (answer.kind === "unknown") return tell(p, "CREATE_LOST");
    if (answer.code === "PHOTO_TOO_LARGE") { form.photo = null; form.photoBad = "Fotonya terlalu besar. Pilih foto lain"; }
    if (answer.code === "INVALID_INPUT") { p.bad = "Server menolak isian ini"; form.photoBad = "Kalau keterangannya sudah benar, pilih foto lain"; }
    tell(p, answer.code);
  }
  const wrong = (text) => { page.bad = text; page.msg = ""; draw(); say(text); };
  const words = (value, what, go) => (size(value) < 3 ? wrong(what) : size(value) > 500 ? wrong("Tulis paling banyak 500 huruf") : go(value.trim()));

  const ACTIONS = {
    people() { page = { view: "people" }; draw("title"); },
    me(id) { me = id; remember(id); return list(); },
    list: () => list(),
    open: (id) => open(Number(id)),
    new() { page = { view: "new", form: draft(), msg: "", bad: "", busy: false }; draw("title"); },
    create,
    existing() { drafts.delete(me); return list(); },
    again() { page.form.key = uuid(); page.msg = ""; return create(); },
    refresh: () => refresh(page),
    techs: () => technicians(page),
    tech(id) { page.form.technician_id = id; draw(); },
    ask() { page.form.asking = true; page.msg = page.bad = ""; draw("title"); },
    cancel() { page.form.asking = false; page.msg = page.bad = ""; draw("title"); },
    assign() {
      const text = page.form.estimate.trim();
      if (!/^\d+$/.test(text)) return wrong("Tulis rupiah utuh, tanpa titik");
      if (Number(text) > 100000000) return wrong("Paling besar Rp100.000.000");
      return command("assign", api.assignTechnician, (r) => ["REPORTED", "ASSIGNED"].includes(r.work), { technician_id: page.form.technician_id, estimate: Number(text) });
    },
    approve: () => command("approve", api.decideCost, (r) => r.approval === "PENDING", { decision: "APPROVE", reason: null }),
    reject: () => words(page.form.reason, "Tulis alasannya supaya pengelola tahu", (reason) => command("reject", api.decideCost, (r) => r.approval === "PENDING", { decision: "REJECT", reason })),
    decline: () => words(page.form.why, "Tulis alasannya supaya penghuni tahu", (reason) => command("decline", api.declineRepair, refused, { reason })),
    start: () => command("start", api.startRepair, (r) => r.work === "ASSIGNED" && allowed(r), {}),
    finish: () => words(page.form.note, "Tulis apa yang sudah dikerjakan", (text) => command("finish", api.finishRepair, (r) => r.work === "IN_PROGRESS", { note: text })),
    fixed: () => command("fixed", api.confirmRepair, (r) => r.work === "DONE", { result: "FIXED", note: null }),
    notfixed: () => words(page.form.note, "Tulis apa yang masih rusak", (text) => command("notfixed", api.confirmRepair, (r) => r.work === "DONE", { result: "NOT_FIXED", note: text })),
  };

  return {
    start: () => (me ? list() : draw()),
    act(action) { const [name, ...rest] = action.split(":"); return ACTIONS[name](rest.join(":")); },
    input(name, value) { page.form[name] = value; const go = mainButton(page); if (go && !go.busy) main(go); },
    async photo(file) {
      const p = page, form = p.form;
      form.photo = null; form.photoBad = ""; p.shrinking = true;
      draw();
      try { form.photo = await shrink(file); } catch (e) { form.photoBad = e.message === "big" ? "Fotonya terlalu besar. Pilih foto lain" : "Foto ini tidak bisa dibaca. Pilih foto lain"; }
      p.shrinking = false;
      if (page === p) draw();
    },
  };
}
