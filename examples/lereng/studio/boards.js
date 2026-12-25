/* Canvas content. One board per decision or screen, read from the same data as the mock. */
const chip = (id, t = id) => `<span class="k-id" data-id="${id}">${t}</span>`;
const chips = (ids) => ids.map((i) => chip(i)).join(" ");
const flat = (v) => v === null || typeof v !== "object";
function pretty(v, ind = "") {
  if (flat(v)) return JSON.stringify(v);
  const arr = Array.isArray(v), ent = arr ? v.map((x) => ["", x]) : Object.entries(v), key = (k) => (arr ? "" : JSON.stringify(k) + ": ");
  if (!ent.length) return arr ? "[]" : "{}";
  if (ent.every(([, x]) => flat(x)) && (arr || ent.length <= 4)) {
    const one = (arr ? "[" : "{ ") + ent.map(([k, x]) => key(k) + JSON.stringify(x)).join(", ") + (arr ? "]" : " }");
    if (one.length < 50) return one;
  }
  const n = ind + "  ";
  return (arr ? "[" : "{") + "\n" + ent.map(([k, x]) => n + key(k) + pretty(x, n)).join(",\n") + "\n" + ind + (arr ? "]" : "}");
}
const code = (v) => `<pre class="k-code">${esc(typeof v === "string" ? v : pretty(v))}</pre>`;

/* Example requests per operation. Responses always come from running the mock. */
const BACK = post("petugas", "/bookings/L-0398/return", {});
const EX = {
  getAvailability: [{ t: "26–28 Des", req: get("penyewa", "/availability" + WEEK) }, { t: "Tanggal terbalik", req: get("penyewa", "/availability?from=2026-12-28&to=2026-12-26") }],
  listBookings: [{ t: "Oleh petugas", req: get("petugas", "/bookings?from=2026-12-29&to=2026-12-29") }, { t: "Oleh penyewa", req: get("penyewa", "/bookings?from=2026-12-29&to=2026-12-29") }],
  createBooking: [{ t: "Tersimpan", req: post("penyewa", "/bookings", LARAS) }, { t: "Keduluan konter", pre: [post("petugas", "/bookings", GALIH)], req: post("penyewa", "/bookings", LARAS) }, { t: "Kirim ulang", pre: [post("penyewa", "/bookings", LARAS, "sama")], req: post("penyewa", "/bookings", LARAS, "sama") }],
  recordPayment: [{ t: "Uang pas", req: post("petugas", "/bookings/L-0403/payment", { method: "CASH", received: 375000 }) }, { t: "Uang kurang", req: post("petugas", "/bookings/L-0403/payment", { method: "CASH", received: 300000 }) }],
  handOver: [{ t: "Lengkap", req: post("petugas", "/bookings/L-0402/handover", { units: YOGA }) }, { t: "Belum bayar", req: post("petugas", "/bookings/L-0403/handover", { units: ["T2-2", "CR-3"] }) }, { t: "Satu unit terlewat", req: post("petugas", "/bookings/L-0402/handover", { units: ["T4-1", "CR-1"] }) }],
  returnGear: [{ t: "Terlambat 1 hari", req: BACK }, { t: "Belum dibawa", req: post("petugas", "/bookings/L-0402/return", {}) }],
  settleDeposit: [{ t: "Petugas Rp50.000", pre: [BACK], req: post("petugas", "/bookings/L-0398/settlement", { damage_fee: 50000 }) }, { t: "Petugas Rp150.000", pre: [BACK], req: post("petugas", "/bookings/L-0398/settlement", { damage_fee: 150000 }) }, { t: "Pemilik Rp150.000", pre: [BACK], req: post("pemilik", "/bookings/L-0398/settlement", { damage_fee: 150000 }) }],
};
const runEx = (e) => { const db = seed(); (e.pre || []).forEach((r) => api(db, r)); return api(db, e.req); };
const ROLE = { penyewa: "Penyewa", petugas: "Petugas", pemilik: "Pemilik" };

/* Impact of one ID: the union of every trace row that contains it. */
function impact(id) {
  const rows = TRACE.filter((r) => r.flat().includes(id)), at = (k) => [...new Set(rows.flatMap((r) => r[k]))].sort();
  return { req: at(0), br: at(1), scr: at(2), op: at(3), tc: at(4) };
}
const kindOf = (id) => (id.startsWith("REQ") ? "Kebutuhan" : id.startsWith("BR") ? "Aturan" : id.startsWith("SCR") ? "Layar" : id.startsWith("TC") ? "Tes" : id.startsWith("CMP") ? "Komponen" : "Operasi");

/* Components and their states. `demo` feeds the component boards and the inspector preview. */
const demoDb = seed(), pick = (c, more) => ({ ...demoDb.bookings.find((b) => b.code === c), ...more });
const oneBar = (b, today = TODAY) => `<div class="k-track">${bar(b, { start: day(b.from), today, n: Math.max(2, day(today) > day(b.to) && b.goods === "OUT" ? day(today) - day(b.from) + 1 : day(b.to) - day(b.from) + 1), act: false })}</div>`;
const ST = { "": "Normal", "is-hover": "Diarahkan", "is-focus": "Fokus", "is-press": "Ditekan" };
const CMP = {
  "CMP-01": { n: "Tombol", w: 210, use: "Satu tombol utama per layar. Teksnya menyebut hasil, bukan sekadar “OK”.", tok: ["action.primary", "action.on", "border.default", "radius.control", "space.control", "focus.ring"], br: [], states: ["Normal", "Diarahkan", "Fokus", "Ditekan", "Nonaktif", "Memproses"],
    demo: (s, v = "pri") => btn(s === "Memproses" ? "Menyimpan" : { pri: "Serahkan alat", sec: "Uang pas", txt: "Muat ulang" }[v], { v, st: { Diarahkan: "is-hover", Fokus: "is-focus", Ditekan: "is-press" }[s] || "", off: s === "Nonaktif", busy: s === "Memproses" }) },
  "CMP-02": { n: "Kolom isian", w: 290, use: "Label selalu terlihat. Kesalahan ditulis di bawah kolomnya beserta selisihnya.", tok: ["surface.page", "border.default", "text.muted", "status.danger.fg", "radius.control", "focus.ring"], br: ["BR-04"], states: ["Normal", "Diarahkan", "Fokus", "Salah", "Nonaktif"],
    demo: (s) => field("Uang diterima", { pre: "Rp", val: s === "Salah" ? "300.000" : "375.000", num: true, st: { Diarahkan: "is-hover", Fokus: "is-focus" }[s] || "", err: s === "Salah" ? "Kurang Rp75.000" : "", off: s === "Nonaktif" }) },
  "CMP-03": { n: "Penambah jumlah", w: 130, use: "Berhenti di sisa unit untuk tanggal terpilih, jadi permintaan mustahil tidak bisa disusun.", tok: ["border.default", "surface.sunken", "radius.control"], br: ["BR-02"], states: ["Normal", "Di batas bawah", "Di batas atas"],
    demo: (s) => stepper("SB", s === "Di batas bawah" ? 0 : s === "Di batas atas" ? 2 : 1, 2) },
  "CMP-04": { n: "Kalender dua minggu", w: 350, use: "Ketuk hari ambil, lalu hari kembali. Hari yang lewat dicoret dan tidak bisa dipilih.", tok: ["accent.now", "accent.on", "surface.page", "radius.control"], br: ["BR-02"], states: ["Rentang terpilih", "Menunggu hari kembali", "Kosong"],
    demo: (s) => cal({ today: TODAY, from: s === "Kosong" ? "" : LARAS.from, to: s === "Rentang terpilih" ? LARAS.to : "" }) },
  "CMP-05": { n: "Baris alat", w: 350, use: "Sisa unit ditulis dengan kata, bukan hanya warna. Alat yang habis tetap terlihat.", tok: ["status.late.bg", "status.late.fg", "status.booked.bg", "text.muted", "border.default"], br: ["BR-01", "BR-02"], states: ["Tersedia", "Sisa 1", "Habis"],
    demo: (s) => (s === "Tersedia" ? gearRow("SB", 3, 2) : s === "Sisa 1" ? gearRow("T4", 1, 1) : gearRow("CR", 0, 0)) },
  "CMP-06": { n: "Batang sewa", w: 300, use: "Satu batang per unit. Bentuk, garis, dan nama membedakan status, tidak hanya warnanya.", tok: ["action.primary", "action.on", "accent.now", "status.booked.bg", "status.booked.fg", "status.back.bg", "size.row"], br: ["BR-02", "BR-05"], states: ["Belum bayar", "Dipesan", "Dibawa", "Terlambat", "Kembali", "Menunggu cek jaminan"],
    demo: (s) => oneBar({ "Belum bayar": pick("L-0403"), Dipesan: pick("L-0402"), Dibawa: pick("L-0401"), Terlambat: pick("L-0398"), Kembali: pick("L-0395"), "Menunggu cek jaminan": pick("L-0400") }[s]) },
  "CMP-07": { n: "Lencana status", w: 190, use: "Alat memakai ikon paket, uang memakai ikon perisai. Keduanya selalu tampil terpisah.", tok: ["status.booked.bg", "status.booked.fg", "status.late.bg", "status.late.fg", "status.back.bg", "action.primary"], br: ["BR-06"], states: ["Dipesan", "Dibawa", "Terlambat", "Kembali", "Belum bayar", "Jaminan ditahan", "Jaminan selesai"],
    demo: (s) => badge(Object.keys(STAT).find((k) => STAT[k][0] === s), s === "Terlambat" ? "Terlambat 1 hari" : "") },
  "CMP-08": { n: "Rincian biaya", w: 300, use: "Setiap potongan punya barisnya sendiri. Angka terakhir adalah yang berpindah tangan.", tok: ["text.muted", "status.late.fg", "border.default", "text.default"], br: ["BR-01", "BR-05", "BR-06"], states: ["Sebelum dibayar", "Setelah potongan"],
    demo: (s) => (s === "Sebelum dibayar" ? cost([["Sewa 2 malam", rp(220000)], ["Jaminan", rp(DEPOSIT)]], "Harus dibayar", rp(520000), { big: true }) : cost([["Jaminan ditahan", rp(DEPOSIT)], ["Terlambat 1 hari", "−" + rp(95000), "cut"], ["Kerusakan", "−" + rp(50000), "cut"]], "Dikembalikan", rp(155000), { big: true })) },
  "CMP-09": { n: "Daftar periksa unit", w: 430, use: "Dicentang per unit fisik. Kelengkapan yang harus dilihat ditulis di barisnya.", tok: ["action.primary", "action.on", "surface.sunken", "text.muted", "radius.card"], br: ["BR-04"], states: ["Belum dicek", "Diarahkan", "Sudah dicek", "Terkunci"],
    demo: (s) => check("T4-1", s === "Sudah dicek" || s === "Terkunci", { st: s === "Diarahkan" ? "is-hover" : "", off: s === "Terkunci" }) },
  "CMP-10": { n: "Pesan pemulihan", w: 330, use: "Menyebut apa yang terjadi, apa yang tidak berubah, dan langkah berikutnya.", tok: ["status.danger.bg", "status.danger.fg", "status.late.bg", "status.late.fg", "radius.card"], br: ["BR-03", "BR-06"], states: ["Ditolak", "Koneksi putus", "Bentrok", "Kosong"],
    demo: (s) => (s === "Ditolak" ? errMsg({ code: "OWNER_APPROVAL_REQUIRED", limit: LIMIT }) : s === "Koneksi putus" ? errMsg({ code: "OFFLINE" }) : s === "Bentrok" ? errMsg({ code: "UNIT_UNAVAILABLE", short: [{ gear: "T4", requested: 1, available: 0 }] }) : msg("empty", "Tidak ada yang perlu diserahkan", "Pesanan berikutnya akan muncul di sini.")) },
  "CMP-11": { n: "Tiket ambil", w: 350, use: "Kode, tanggal, dan jumlah uang terbaca dari seberang meja konter.", tok: ["accent.now", "accent.on", "radius.card"], br: ["BR-03", "BR-04"], states: ["Normal"],
    demo: () => ticket(runEx(EX.createBooking[0]).body) },
  "CMP-12": { n: "Baris pekerjaan", w: 268, use: "Diurutkan menurut hari. Yang terlambat selalu paling atas.", tok: ["surface.page", "surface.sunken", "action.primary", "radius.card"], br: ["BR-05"], states: ["Normal", "Diarahkan", "Terpilih"],
    demo: (s) => work(pick("L-0398"), { today: TODAY, st: s === "Diarahkan" ? "is-hover" : "", on: s === "Terpilih" }) },
};
const kit = (id) => {
  const c = CMP[id];
  const cell = (s, h) => `<figure><div class="lr k-cell${id === "CMP-12" ? " sunk" : ""}">${h}</div><figcaption>${s}</figcaption></figure>`;
  const body = id === "CMP-01"
    ? `<div class="k-mx"><span></span>${c.states.map((s) => `<b>${s}</b>`).join("")}${[["pri", "Utama"], ["sec", "Kedua"], ["txt", "Teks"]].map(([v, n]) => `<b>${n}</b>${c.states.map((s) => `<div class="lr k-cell">${c.demo(s, v)}</div>`).join("")}`).join("")}</div>`
    : `<div class="k-cells" style="--cw:${c.w}px">${c.states.map((s) => cell(s, c.demo(s))).join("")}</div>`;
  return `<div class="k-doc k-kit"><header>${chip(id)}<h2>${c.n}</h2><p>${c.use}</p></header>${body}</div>`;
};

/* Document boards */
const bBrief = () => `<div class="k-doc"><h2>Satu tenda untuk satu rombongan</h2><p class="k-lead">Lereng membantu konter sewa alat gunung menjanjikan alat hanya jika unitnya benar-benar ada pada tanggal itu.</p>
  <div class="k-facts"><div><h3>Siapa dan kapan</h3><p>Petugas konter, melayani penyewa yang datang langsung dan yang memesan lewat ponsel. Paling ramai menjelang libur panjang.</p></div><div><h3>Cara sekarang</h3><p>Buku catatan dan chat, yang tidak saling tahu. <em>Asumsi, belum diwawancara.</em></p></div><div><h3>Rugi bila gagal</h3><p>Dua rombongan dijanjikan tenda yang sama. Ketahuannya di konter, beberapa jam sebelum naik.</p></div><div><h3>Berhasil jika</h3><p>Tidak ada janji ganda selama 4 minggu uji coba. <em>Angka sekarang belum diukur.</em></p></div></div>
  <h3 class="k-h">Lima kebutuhan versi pertama</h3><div class="k-reqs">${REQS.map((r) => `<div data-id="${r.id}">${chip(r.id)}<div><b>${r.t}</b><small>${r.who}</small></div><p>${r.ok}</p><p class="k-no">${r.no}</p></div>`).join("")}</div>
  <div class="k-two"><div><h3 class="k-h">Di luar versi pertama</h3><ul><li>Pembayaran online</li><li>Antar-jemput alat</li><li>Lebih dari satu cabang</li><li>Harga musiman</li></ul></div><div><h3 class="k-h">Keputusan yang masih terbuka</h3>${OPEN.map((o) => `<div class="k-open"><b>${o.q}</b><p>Sementara: ${o.a}</p><small>Diputuskan ${o.o.toLowerCase()} · ${chips(o.ids)}</small></div>`).join("")}</div></div></div>`;

const node = (x, y, t, s, hot) => `<g><rect x="${x}" y="${y}" width="230" height="74" rx="12" fill="${hot ? "var(--k-weak)" : "var(--k-panel)"}" stroke="${hot ? "var(--k-acc)" : "currentColor"}" stroke-width="${hot ? 2.5 : 1.6}"/><text x="${x + 115}" y="${y + 33}" text-anchor="middle" font-size="20" font-weight="650" fill="currentColor">${t}</text><text x="${x + 115}" y="${y + 56}" text-anchor="middle" font-size="15" fill="var(--k-mut)">${s}</text></g>`;
const bStatus = () => `<div class="k-doc"><h2>Alat dan uang punya statusnya sendiri</h2><figure class="k-fig"><svg viewBox="0 0 1060 452" role="img" aria-label="Status alat dan status uang berjalan terpisah, dengan dua syarat silang"><defs><marker id="kArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 0 10 5 0 10Z" fill="currentColor"/></marker><marker id="kArrowA" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 0 10 5 0 10Z" fill="var(--k-acc)"/></marker></defs>
  <text x="0" y="24" font-size="18" font-weight="650" fill="currentColor">Alat</text>${node(0, 42, "Dipesan", "BOOKED")}${node(415, 42, "Dibawa", "OUT")}${node(830, 42, "Kembali", "RETURNED")}
  <g stroke="currentColor" stroke-width="2" fill="none"><path d="M230 79H411" marker-end="url(#kArrow)"/><path d="M645 79H826" marker-end="url(#kArrow)"/><path d="M230 373H411" marker-end="url(#kArrow)"/><path d="M645 373H826" marker-end="url(#kArrow)"/></g>
  <g font-size="16" text-anchor="middle" fill="currentColor"><text x="320" y="66">handOver</text><text x="735" y="66">returnGear</text><text x="320" y="360">recordPayment</text><text x="735" y="360">settleDeposit</text></g>
  <text x="0" y="318" font-size="18" font-weight="650" fill="currentColor">Uang</text>${node(0, 336, "Belum bayar", "NONE")}${node(415, 336, "Ditahan", "HELD", 1)}${node(830, 336, "Selesai", "SETTLED")}
  <g stroke="var(--k-acc)" stroke-width="2.5" stroke-dasharray="7 6" fill="none"><path d="M500 336V214H320V92" marker-end="url(#kArrowA)"/><path d="M945 116V236H735V326" marker-end="url(#kArrowA)"/></g>
  <g font-size="16" fill="var(--k-acc)" font-weight="600"><text x="332" y="204">hanya jika jaminan sudah ditahan</text><text x="747" y="262">hanya jika alat sudah kembali</text></g></svg><figcaption>Barang yang kembali tidak otomatis mencairkan jaminan. Garis putus-putus adalah syarat silang di antara kedua status.</figcaption></figure></div>`;
const bRules = () => `<div class="k-doc"><h2>Tujuh aturan yang dijaga server</h2><div class="k-two k-wide"><div class="k-rules">${RULES.map((r) => `<div data-id="${r.id}">${chip(r.id)}<div><b>${r.n}</b><p>${r.t}</p></div></div>`).join("")}</div><div><h3 class="k-h">Siapa boleh menjalankan apa</h3><table class="k-tab"><thead><tr><th>Perintah</th>${ALL.map((r) => `<th>${ROLE[r]}</th>`).join("")}</tr></thead><tbody>${Object.keys(OPS).map((o) => `<tr data-id="${o}"><td>${chip(o)}</td>${ALL.map((r) => `<td>${!ALLOW[o].includes(r) ? '<i class="k-x">Tidak</i>' : o === "settleDeposit" && r === "petugas" ? "≤ Rp100.000" : "Boleh"}</td>`).join("")}</tr>`).join("")}</tbody></table><p class="k-note">Peran dibaca dari sesi di server. Di blueprint ini peran hanya disimulasikan.</p></div></div></div>`;

const wire = (a) => a.map(([l, t, w, h, c]) => `<i class="${c || ""}" style="left:${l}%;top:${t}%;width:${w}%;height:${h}%"></i>`).join("");
const bArah = () => `<div class="k-doc"><h2>Papan jadwal dipilih, untuk sementara</h2><div class="k-two k-ways"><div class="k-way on"><div class="k-wf">${wire([[0, 0, 100, 11, "h"], [3, 17, 18, 5], [24, 17, 73, 5], ...[0, 1, 2, 3, 4, 5].map((i) => [3, 28 + i * 11.5, 14, 6]), [24, 27, 22, 8, "f"], [58, 27, 30, 8, "f"], [31, 38.5, 28, 8, "f"], [24, 50, 15, 8, "f"], [66, 50, 26, 8, "f"], [45, 61.5, 30, 8, "f"], [24, 73, 36, 8, "f"], [52, 84.5, 32, 8, "f"]])}</div><h3>Papan jadwal</h3><p>Semua unit dan dua minggu ke depan dalam satu layar. Bentrok terlihat sebelum dijanjikan.</p><small>Lebih padat, dan perlu layar lebar.</small></div><div class="k-way"><div class="k-wf">${wire([[0, 0, 100, 11, "h"], ...[0, 1, 2, 3, 4].flatMap((i) => [[4, 18 + i * 16, 92, 13, "c"], [7, 21.5 + i * 16, 24, 5], [44, 21.5 + i * 16, 18, 5], [80, 21 + i * 16, 12, 6, "f"]])])}</div><h3>Daftar pesanan</h3><p>Mudah dibaca dan cukup di layar kecil. Petugas harus membandingkan tanggal di kepala.</p><small>Dipakai untuk serah terima dan pengembalian, yang memang satu per satu.</small></div></div></div>`;
const tokRow = (k, d) => { const v = tokVal(k, d), p = TOK[k][3]; return `<div><i style="background:${v}"></i><b>${k}</b><span>${v.toUpperCase()}</span><span>${p ? contrast(v, tokVal(p, d)).toFixed(1).replace(".", ",") + " : 1" : ""}</span></div>`; };
const weakText = () => { const n = Object.keys(TOK).filter((k) => TOK[k][3] && [0, 1].some((d) => contrast(tokVal(k, d), tokVal(TOK[k][3], d)) < 4.5)); return "Rasio diukur terhadap pasangan pemakaiannya. " + (n.length ? `Di bawah 4,5 : 1: ${n.join(", ")}.` : "Semua pasangan memenuhi minimal 4,5 : 1."); };
const bWarna = () => `<div class="k-doc"><h2>Terpal biru di luar, oranye di dalam</h2><p class="k-lead">Warnanya diambil dari terpal dua sisi yang biasa dipakai di basecamp. Biru untuk aksi, oranye hanya untuk waktu: hari ini, tanggal terpilih, dan terlambat.</p><div class="k-tarp"><div class="a"><b>surface.brand</b><span>Kepala layar, aksi utama</span></div><div class="z"><b>accent.now</b><span>Waktu dan tiket</span></div></div><div class="k-two k-pal"><div class="k-tl"><h3>Terang</h3>${Object.keys(TOK).map((k) => tokRow(k, 0)).join("")}</div><div class="k-td"><h3>Gelap</h3>${Object.keys(TOK).map((k) => tokRow(k, 1)).join("")}</div></div><p class="k-note">${weakText()}</p></div>`;
const bHuruf = () => `<div class="k-doc k-ty"><h2>Barlow, dari huruf rambu jalan</h2><div class="lr k-type"><span style="font-size:92px;font-weight:700;letter-spacing:-3px;line-height:1">26–28 Des</span>${[[38, 700, "Naik kapan?"], [27, 700, "21 Des – 3 Jan"], [21, 700, "Tersedia 26–28 Des"], [17, 600, "Tenda 4 orang"], [16, 500, "Alat diserahkan mulai hari ambil."], [14, 500, "Rp60.000 semalam"]].map(([s, w, t]) => `<div><small>${s} px</small><span style="font-size:${s}px;font-weight:${w};letter-spacing:${s > 20 ? "-.02em" : 0}">${t}</span></div>`).join("")}<div><small>Semi Condensed</small><span style="font:600 16px 'Barlow Semi Condensed'">T4-2 Dimas Prayogo, untuk papan yang padat</span></div></div><div class="k-dims">${Object.keys(DIM).map((k) => `<div><b>${k}</b><span>${tokVal(k)} px</span><small>${DIM[k][3]}</small></div>`).join("")}</div></div>`;
const bBentuk = () => `<div class="k-doc"><h2>Enam alat, digambar datar</h2><div class="lr k-arts">${GEAR.map((g) => `<div><span class="${TINT[g.id]}">${art(g.id)}</span><b>${g.n}</b></div>`).join("")}</div></div>`;

const reqLine = (r) => `${r.method} ${r.path}`;
const bOp = (id) => {
  const o = OPS[id], e = EX[id][0], res = runEx(e), fail = [...new Set([...Object.entries(o.err).flatMap(([s, l]) => l.map((c) => [s, c])), ...(id === "settleDeposit" ? [["403", "OWNER_APPROVAL_REQUIRED"]] : [])].map((x) => x.join(" ")))];
  let body = res.body;
  if (id === "listBookings") body = { ...body, bookings: body.bookings.map((b) => ({ code: b.code, renter: b.renter, from: b.from, to: b.to, goods: b.goods })) };
  if (o.m === "POST") body = Object.fromEntries({ createBooking: ["code", "units", "nights", "rent", "goods", "deposit"], recordPayment: ["code", "rent", "goods", "deposit"], handOver: ["code", "goods", "deposit"], returnGear: ["code", "goods", "returned_on", "late_days", "late_fee", "deposit"], settleDeposit: ["code", "late_fee", "damage_fee", "refund", "outstanding", "deposit"] }[id].map((k) => [k, body[k]]));
  return `<div class="k-doc k-op" data-id="${id}"><header><p class="k-path"><b class="${o.m}">${o.m}</b>${o.p}</p><h2>${id}</h2><p>${o.t}</p></header><dl><dt>Boleh</dt><dd>${ALLOW[id].map((r) => ROLE[r]).join(", ")}</dd><dt>Dipakai di</dt><dd>${chips(impact(id).scr)}</dd></dl>${e.req.body && Object.keys(e.req.body).length ? `<h3>Permintaan</h3>${code(e.req.body)}` : o.m === "GET" ? `<h3>Permintaan</h3>${code("?" + e.req.path.split("?")[1])}` : ""}<h3>Jawaban ${res.status}</h3>${code(body)}<h3>Bila ditolak</h3><ul>${fail.map((f) => { const [s, c] = f.split(" "); return `<li><b>${s}</b><span>${c}<small>${ERR[c]}</small></span></li>`; }).join("")}</ul></div>`;
};
const bNotes = () => `<div class="k-doc k-op"><header><h2>Berlaku untuk semua</h2><p>Aturan bersama, supaya frontend dan backend tidak menebak.</p></header><h3>Setiap POST membawa kunci</h3>${code("Idempotency-Key: 6f1c…")}<p>Kunci sama dan isi sama: jawaban yang sama. Kunci sama dan isi berbeda: 409.</p><h3>Urutan pemeriksaan</h3><ol><li>Peran</li><li>Bentuk isi</li><li>Kunci kirim ulang</li><li>Status pesanan</li></ol><h3>Nilai</h3><ul class="k-plain"><li>Uang: rupiah bulat, tanpa desimal</li><li>Tanggal: YYYY-MM-DD, zona Asia/Jakarta</li><li>Kosong ditulis null, bukan dihilangkan</li></ul><h3>Galat umum</h3><ul>${[["400", "INVALID_REQUEST"], ["403", "FORBIDDEN"]].map(([s, c]) => `<li><b>${s}</b><span>${c}<small>${ERR[c]}</small></span></li>`).join("")}</ul></div>`;

let RESULT = runTests();
const bTests = () => { const ok = RESULT.filter((r) => r.pass).length; return `<div class="k-doc"><h2>${ok} dari ${RESULT.length} tes lolos</h2><p class="k-lead">Dijalankan di halaman ini terhadap server tiruan, masing-masing dari data awal yang baru.</p><div class="k-tests">${TESTS.map((t, i) => `<div data-id="${t.id}">${chip(t.id)}<p>${t.t}</p><b class="${RESULT[i].pass ? "ok" : "no"}">${RESULT[i].pass ? "Lolos" : "Gagal"}</b></div>`).join("")}</div><h3 class="k-h">Belum bisa dibuktikan di sini</h3><ul><li>Dua permintaan yang benar-benar bersamaan di database sungguhan</li><li>Login dan peran asli</li><li>Uji dengan pembaca layar</li></ul></div>`; };
const bTrace = () => `<div class="k-doc"><h2>Ubah satu aturan, lihat yang terdampak</h2><p class="k-lead">Klik satu ID. Semua layar, operasi, dan tes yang bergantung padanya tetap terang di kanvas.</p><table class="k-tab k-tr"><thead><tr><th>Kebutuhan</th><th>Aturan</th><th>Layar</th><th>Operasi</th><th>Tes</th></tr></thead><tbody>${TRACE.map((r) => `<tr>${r.map((c) => `<td>${chips([].concat(c))}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
const bLanes = () => `<div class="k-doc"><h2>Tiga jalur, satu revisi yang sama</h2><div class="k-lanes">${LANES.map((l) => `<div><h3>${l.n}</h3><dl><dt>Memegang</dt><dd><code>${l.own}</code></dd><dt>Bahan</dt><dd>${l.use.join(", ")}</dd><dt>Tugas pertama</dt><dd>${l.first}</dd><dt>Selesai jika</dt><dd>${l.done}</dd></dl></div>`).join("")}</div><h3 class="k-h">Titik temu</h3><p>Satu skenario yang sama dijalankan ke server tiruan dan server asli: rebutan tenda terakhir, lalu geser tanggal. Hanya Backend yang mengubah <code>openapi.yaml</code>. Setiap perubahan diumumkan ke Frontend dan QA sebelum digabung.</p></div>`;

const screen = (id, dark) => () => { const s = FX[id](); return `<div class="${dark ? "dk" : ""}">${s.dev === "c" ? vCounter(s.c) : vPhone(s.r)}</div>`; };
const scr = (id) => ({ id, n: SCREENS[id].n, w: +id.slice(4) < 6 ? 1280 : 390, h: +id.slice(4) < 6 ? 800 : 844, kind: "scr", html: screen(id) });
const cmpB = (id, w) => ({ id, n: CMP[id].n, w, kind: "cmp", html: () => kit(id) });
const BOARDS = {
  prd: { n: "Kebutuhan", w: 980, html: bBrief }, status: { n: "Dua status", w: 1180, html: bStatus }, rules: { n: "Aturan dan izin", w: 1180, html: bRules },
  arah: { n: "Arah tampilan", w: 1180, html: bArah }, warna: { n: "Warna", w: 1180, html: bWarna }, huruf: { n: "Huruf dan ukuran", w: 560, html: bHuruf }, bentuk: { n: "Ilustrasi", w: 560, html: bBentuk },
  "cmp-01": cmpB("CMP-01", 1180), "cmp-02": cmpB("CMP-02", 1060),
  "cmp-04": cmpB("CMP-04", 830), "cmp-05": cmpB("CMP-05", 440), "cmp-11": cmpB("CMP-11", 440), "cmp-08": cmpB("CMP-08", 390),
  "cmp-10": cmpB("CMP-10", 790), "cmp-06": cmpB("CMP-06", 700), "cmp-07": cmpB("CMP-07", 680),
  "cmp-09": cmpB("CMP-09", 990), "cmp-12": cmpB("CMP-12", 640), "cmp-03": cmpB("CMP-03", 540),
  ...Object.fromEntries(Object.keys(SCREENS).map((id) => [id.toLowerCase(), scr(id)])),
  ...Object.fromEntries([["SCR-01", 1280], ["SCR-06", 390], ["SCR-09", 390]].map(([id, w]) => [id.toLowerCase() + "d", { n: SCREENS[id].n + ", tema gelap", w, kind: "scr", ref: id, html: screen(id, true) }])),
  ...Object.fromEntries(Object.keys(OPS).map((o) => ["op-" + o.toLowerCase(), { id: o, n: o, w: 640, kind: "op", html: () => bOp(o) }])),
  "op-umum": { n: "Aturan bersama", w: 640, html: bNotes },
  jejak: { n: "Tabel jejak", w: 1060, html: bTrace }, tes: { n: "Hasil tes", w: 1060, html: bTests }, jalur: { n: "Pembagian kerja", w: 1180, html: bLanes },
};
const skills = (...names) => names.map((n) => `${TOOL.prefix}-${n}`).join(", ");
const SECS = {
  brief: { n: "Brief", skill: skills("discovery", "product"), file: "PRD.md", rows: [["prd"]] },
  aturan: { n: "Aturan dan status", skill: skills("domain"), file: "DOMAIN.md", rows: [["status"], ["rules"]] },
  fondasi: { n: "Fondasi", skill: skills("design-system"), file: "DESIGN.md", rows: [["arah", "bentuk"], ["warna", "huruf"]] },
  komponen: { n: "Komponen", skill: skills("showcase"), file: "DESIGN.md", rows: [["cmp-01", "cmp-02"], ["cmp-04", "cmp-05", "cmp-11", "cmp-08"], ["cmp-10", "cmp-06", "cmp-07"], ["cmp-09", "cmp-12", "cmp-03"]] },
  penyewa: { n: "Layar penyewa", skill: skills("prototype"), file: "DESIGN.md", rows: [["scr-06", "scr-07", "scr-09"], ["scr-06d", "scr-08", "scr-09d"]] },
  konter: { n: "Layar konter", skill: skills("prototype"), file: "DESIGN.md", rows: [["scr-01", "scr-02", "scr-03"], ["scr-04", "scr-05", "scr-01d"]] },
  kontrak: { n: "Kontrak API", skill: skills("contract", "mock"), file: "openapi.yaml", rows: [["op-getavailability", "op-createbooking", "op-recordpayment", "op-handover"], ["op-returngear", "op-settledeposit", "op-listbookings", "op-umum"]] },
  uji: { n: "Uji dan jejak", skill: skills("testing", "audit"), file: "TRACEABILITY.md", rows: [["jejak", "tes"]] },
  paket: { n: "Paket kerja", skill: skills("planning", "handoff"), file: "HANDOFF.md", rows: [["jalur"]] },
};
const BANDS = [["brief", "aturan", "fondasi", "komponen"], ["penyewa", "konter"], ["kontrak", "uji", "paket"]];
/* Screen flow: [source screen, source element, target screen, exit side, entry side, label] */
const WIRES = [
  ["scr-06", '[data-act="next"]', "scr-07", "r", "l", "Lanjut"],
  ["scr-07", '[data-act="book"]', "scr-09", "r", "l", "201 tersimpan"],
  ["scr-07", '[data-act="book"]', "scr-08", "b", "t", "409 keduluan"],
  ["scr-08", '[data-act="alt"]', "scr-07", "l", "l", "Geser tanggal"],
  ["scr-01", '[data-act="new"]', "scr-02", "r", "l", "Sewa baru"],
  ["scr-01", '[data-act="tab:serah"]', "scr-03", "t", "t", "Serah terima"],
  ["scr-01", '[data-act="open:L-0398"]', "scr-04", "b", "t", "Pengembalian"],
  ["scr-04", '[data-act="settle"]', "scr-05", "r", "l", "403 ditolak"],
];
