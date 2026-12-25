/* Canvas content. One board per decision or screen, read from the same data as the mock. */
const { chip, chips, code, contrast, impact, kit, palette, sizes, tokVal } = Studio;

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

/* Components and their states. `demo` feeds the component boards and the inspector preview.
   `try` lets one example respond in its own dialog. It gets a copy of its data and never reads the prototype. */
const demoDb = seed(), pick = (c, more) => ({ ...demoDb.bookings.find((b) => b.code === c), ...more });
const oneBar = (b, sel = "", today = TODAY) => `<div class="k-track">${bar(b, { start: day(b.from), today, n: Math.max(2, day(today) > day(b.to) && b.goods === "OUT" ? day(today) - day(b.from) + 1 : day(b.to) - day(b.from) + 1), sel, act: false })}</div>`;
const oneStep = (q, z) => (z ? `<div class="lr ph k-free">${stepper("SB", q, 2)}</div>` : stepper("SB", q, 2)); // the phone makes the buttons larger
const DUE = 375000, amount = (d) => { const low = d.val && digits(d.val) < DUE, st = { Diarahkan: "is-hover", Fokus: "is-focus" }[d.state] || ""; return field("Uang diterima", { pre: "Rp", val: d.val, inp: "pay", num: true, st, err: low ? `Kurang ${rp(DUE - digits(d.val))}` : "", hint: digits(d.val) > DUE ? `Kembalian ${rp(digits(d.val) - DUE)}` : "", off: d.state === "Nonaktif" }); };
const GEARED = { Tersedia: ["SB", 3, 2], "Sisa 1": ["T4", 1, 1], Habis: ["CR", 0, 0] };
const BARS = { "Belum bayar": "L-0403", Dipesan: "L-0402", Dibawa: "L-0401", Terlambat: "L-0398", Kembali: "L-0395", "Menunggu cek jaminan": "L-0400" };
const ST = { "": "Normal", "is-hover": "Diarahkan", "is-focus": "Fokus", "is-press": "Ditekan" };
const CMP = {
  "CMP-01": { title: "Tombol", width: 210, lead: "Satu tombol utama per layar. Teksnya menyebut hasil, bukan sekadar “OK”.", tokens: ["action.primary", "action.on", "border.default", "radius.control", "space.control", "focus.ring"], rules: [], states: ["Normal", "Diarahkan", "Fokus", "Ditekan", "Nonaktif", "Memproses"], variants: [["pri", "Utama"], ["sec", "Kedua"], ["txt", "Teks"]], sizes: [["", "Biasa"], ["wide", "Selebar panel"]],
    try: { act: (d, a, x, later) => { d.state = "Memproses"; later(() => { d.state = "Normal"; }); } },
    demo: (s, v = "pri", z = "") => btn(s === "Memproses" ? "Menyimpan" : { pri: "Serahkan alat", sec: "Uang pas", txt: "Muat ulang" }[v], { v, st: { Diarahkan: "is-hover", Fokus: "is-focus", Ditekan: "is-press" }[s] || "", off: s === "Nonaktif", busy: s === "Memproses", wide: z === "wide" }) },
  "CMP-02": { title: "Kolom isian", width: 290, lead: "Label selalu terlihat. Kesalahan ditulis di bawah kolomnya beserta selisihnya.", tokens: ["surface.page", "border.default", "text.muted", "status.danger.fg", "radius.control", "focus.ring"], rules: ["BR-04"], states: ["Normal", "Diarahkan", "Fokus", "Salah", "Nonaktif"],
    try: { make: (s) => ({ val: s === "Salah" ? "300.000" : "375.000" }), html: amount, input: (d, k, v) => { const n = digits(v); d.val = n ? n.toLocaleString("id-ID") : ""; d.state = n && n < DUE ? "Salah" : "Normal"; } },
    demo: (s) => amount({ state: s, val: s === "Salah" ? "300.000" : "375.000" }) },
  "CMP-03": { title: "Penambah jumlah", width: 130, lead: "Berhenti di sisa unit untuk tanggal terpilih, jadi permintaan mustahil tidak bisa disusun.", tokens: ["border.default", "surface.sunken", "radius.control"], rules: ["BR-02"], states: ["Normal", "Di batas bawah", "Di batas atas"], sizes: [["", "Konter"], ["ph", "Ponsel"]],
    try: { make: (s) => ({ q: { "Di batas bawah": 0, "Di batas atas": 2 }[s] ?? 1 }), html: (d, v, z) => oneStep(d.q, z), act: (d, a) => { d.q += a === "more" ? 1 : -1; d.state = ["Di batas bawah", "Normal", "Di batas atas"][d.q]; } },
    demo: (s, v, z) => oneStep({ "Di batas bawah": 0, "Di batas atas": 2 }[s] ?? 1, z) },
  "CMP-04": { title: "Kalender dua minggu", width: 350, lead: "Ketuk hari ambil, lalu hari kembali. Hari yang lewat dicoret dan tidak bisa dipilih.", tokens: ["accent.now", "accent.on", "surface.page", "radius.control"], rules: ["BR-02"], states: ["Rentang terpilih", "Menunggu hari kembali", "Kosong"],
    try: { make: (s) => ({ from: s === "Kosong" ? "" : LARAS.from, to: s === "Rentang terpilih" ? LARAS.to : "" }), html: (d) => cal({ today: TODAY, from: d.from, to: d.to }), act: (d, a, x) => { pickRange(d, x); d.state = d.to ? "Rentang terpilih" : "Menunggu hari kembali"; } },
    demo: (s) => cal({ today: TODAY, from: s === "Kosong" ? "" : LARAS.from, to: s === "Rentang terpilih" ? LARAS.to : "" }) },
  "CMP-05": { title: "Baris alat", width: 350, lead: "Sisa unit ditulis dengan kata, bukan hanya warna. Alat yang habis tetap terlihat.", tokens: ["status.late.bg", "status.late.fg", "status.booked.bg", "text.muted", "border.default"], rules: ["BR-01", "BR-02"], states: ["Tersedia", "Sisa 1", "Habis"], sizes: [["", "Biasa"], ["sm", "Ringkas"]],
    try: { make: (s) => ({ row: GEARED[s] }), html: (d, v, z) => gearRow(...d.row, { small: z === "sm" }), act: (d, a) => { d.row[2] += a === "more" ? 1 : -1; } },
    demo: (s, v, z) => gearRow(...GEARED[s], { small: z === "sm" }) },
  "CMP-06": { title: "Batang sewa", width: 300, lead: "Satu batang per unit. Bentuk, garis, dan nama membedakan status, tidak hanya warnanya.", tokens: ["action.primary", "action.on", "accent.now", "status.booked.bg", "status.booked.fg", "status.back.bg", "size.row"], rules: ["BR-02", "BR-05"], states: ["Belum bayar", "Dipesan", "Dibawa", "Terlambat", "Kembali", "Menunggu cek jaminan"],
    try: { make: () => ({ sel: false }), html: (d) => oneBar(pick(BARS[d.state]), d.sel && BARS[d.state]), act: (d) => { d.sel = !d.sel; } },
    demo: (s) => oneBar(pick(BARS[s])) },
  "CMP-07": { title: "Lencana status", width: 190, lead: "Alat memakai ikon paket, uang memakai ikon perisai. Keduanya selalu tampil terpisah.", tokens: ["status.booked.bg", "status.booked.fg", "status.late.bg", "status.late.fg", "status.back.bg", "action.primary"], rules: ["BR-06"], states: ["Dipesan", "Dibawa", "Terlambat", "Kembali", "Belum bayar", "Jaminan ditahan", "Jaminan selesai"],
    demo: (s) => badge(Object.keys(STAT).find((k) => STAT[k][0] === s), s === "Terlambat" ? "Terlambat 1 hari" : "") },
  "CMP-08": { title: "Rincian biaya", width: 300, lead: "Setiap potongan punya barisnya sendiri. Angka terakhir adalah yang berpindah tangan.", tokens: ["text.muted", "status.late.fg", "border.default", "text.default"], rules: ["BR-01", "BR-05", "BR-06"], states: ["Sebelum dibayar", "Setelah potongan"], sizes: [["big", "Besar"], ["", "Ringkas"]],
    demo: (s, v, z = "big") => (s === "Sebelum dibayar" ? cost([["Sewa 2 malam", rp(220000)], ["Jaminan", rp(DEPOSIT)]], "Harus dibayar", rp(520000), { big: !!z }) : cost([["Jaminan ditahan", rp(DEPOSIT)], ["Terlambat 1 hari", "−" + rp(95000), "cut"], ["Kerusakan", "−" + rp(50000), "cut"]], "Dikembalikan", rp(155000), { big: !!z })) },
  "CMP-09": { title: "Daftar periksa unit", width: 430, lead: "Dicentang per unit fisik. Kelengkapan yang harus dilihat ditulis di barisnya.", tokens: ["action.primary", "action.on", "surface.sunken", "text.muted", "radius.card"], rules: ["BR-04"], states: ["Belum dicek", "Diarahkan", "Sudah dicek", "Terkunci"],
    try: { act: (d) => { d.state = d.state === "Sudah dicek" ? "Belum dicek" : "Sudah dicek"; } },
    demo: (s) => check("T4-1", s === "Sudah dicek" || s === "Terkunci", { st: s === "Diarahkan" ? "is-hover" : "", off: s === "Terkunci" }) },
  "CMP-10": { title: "Pesan pemulihan", width: 330, lead: "Menyebut apa yang terjadi, apa yang tidak berubah, dan langkah berikutnya.", tokens: ["status.danger.bg", "status.danger.fg", "status.late.bg", "status.late.fg", "radius.card"], rules: ["BR-03", "BR-06"], states: ["Ditolak", "Koneksi putus", "Bentrok", "Kosong"],
    demo: (s) => (s === "Ditolak" ? errMsg({ code: "OWNER_APPROVAL_REQUIRED", limit: LIMIT }) : s === "Koneksi putus" ? errMsg({ code: "OFFLINE" }) : s === "Bentrok" ? errMsg({ code: "UNIT_UNAVAILABLE", short: [{ gear: "T4", requested: 1, available: 0 }] }) : msg("empty", "Tidak ada yang perlu diserahkan", "Pesanan berikutnya akan muncul di sini.")) },
  "CMP-11": { title: "Tiket ambil", width: 350, lead: "Kode, tanggal, dan jumlah uang terbaca dari seberang meja konter.", tokens: ["accent.now", "accent.on", "radius.card"], rules: ["BR-03", "BR-04"], states: ["Normal"],
    demo: () => ticket(runEx(EX.createBooking[0]).body) },
  "CMP-12": { title: "Baris pekerjaan", width: 268, lead: "Diurutkan menurut hari. Yang terlambat selalu paling atas.", tokens: ["surface.page", "surface.sunken", "action.primary", "radius.card"], rules: ["BR-05"], states: ["Normal", "Diarahkan", "Terpilih"],
    try: { act: (d) => { d.state = d.state === "Terpilih" ? "Normal" : "Terpilih"; } },
    demo: (s) => work(pick("L-0398"), { today: TODAY, st: s === "Diarahkan" ? "is-hover" : "", on: s === "Terpilih" }) },
};
/* Which example state matches a component that is clicked on a screen. */
const has = (n, c) => n.classList.contains(c), SHOWN = {
  "CMP-01": (n) => (n.disabled ? "Nonaktif" : ""),
  "CMP-02": (n) => (has(n, "bad") ? "Salah" : n.querySelector(":disabled") ? "Nonaktif" : ""),
  "CMP-04": (n, l) => (n.querySelector(".z:not(.a)") ? l[0] : n.querySelector(".a") ? l[1] : l[2]),
  "CMP-05": (n) => (has(n, "out") ? "Habis" : n.querySelector(".one") ? "Sisa 1" : ""),
  "CMP-06": (n, l) => l[Object.entries({ unpaid: 0, booked: 1, out: 2, late: 3, wait: 5, back: 4 }).find(([c]) => has(n, c))?.[1] ?? 0],
  "CMP-07": (n, l) => l.find((x) => n.textContent.startsWith(x)),
  "CMP-08": (n, l) => (n.querySelector(".cut") ? l[1] : l[0]),
  "CMP-09": (n, l) => (n.querySelector(":disabled") ? l[3] : has(n, "on") ? l[2] : l[0]),
  "CMP-10": (n, l) => (has(n, "net") ? l[1] : has(n, "empty") ? l[3] : n.textContent.includes("keburu") ? l[2] : l[0]),
  "CMP-12": (n, l) => (has(n, "on") ? l[2] : l[0]),
};
for (const [id, shown] of Object.entries(SHOWN)) CMP[id].stateOf = (n) => shown(n, CMP[id].states);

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
const bWarna = () => `<div class="k-doc"><h2>Terpal biru di luar, oranye di dalam</h2><p class="k-lead">Warnanya diambil dari terpal dua sisi yang biasa dipakai di basecamp. Biru untuk aksi, oranye hanya untuk waktu: hari ini, tanggal terpilih, dan terlambat.</p><div class="k-tarp k-tok"><div class="a"><b>surface.brand</b><span>Kepala layar, aksi utama</span></div><div class="z"><b>accent.now</b><span>Waktu dan tiket</span></div></div>${palette()}</div>`;
const bHuruf = () => `<div class="k-doc k-ty"><h2>Barlow, dari huruf rambu jalan</h2><div class="lr k-type"><span style="font-size:92px;font-weight:700;letter-spacing:-3px;line-height:1">26–28 Des</span>${[[38, 700, "Naik kapan?"], [27, 700, "21 Des – 3 Jan"], [21, 700, "Tersedia 26–28 Des"], [17, 600, "Tenda 4 orang"], [16, 500, "Alat diserahkan mulai hari ambil."], [14, 500, "Rp60.000 semalam"]].map(([s, w, t]) => `<div><small>${s} px</small><span style="font-size:${s}px;font-weight:${w};letter-spacing:${s > 20 ? "-.02em" : 0}">${t}</span></div>`).join("")}<div><small>Semi Condensed</small><span style="font:600 16px 'Barlow Semi Condensed'">T4-2 Dimas Prayogo, untuk papan yang padat</span></div></div>${sizes()}</div>`;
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
const scr = (id) => ({ id, title: SCREENS[id].n, width: +id.slice(4) < 6 ? 1280 : 390, kind: "scr", html: screen(id) });
const cmpB = (id, w) => ({ id, title: CMP[id].title, width: w, kind: "cmp", html: () => kit(id) });
const BOARDS = {
  prd: { title: "Kebutuhan", width: 980, html: bBrief }, status: { title: "Dua status", width: 1180, html: bStatus }, rules: { title: "Aturan dan izin", width: 1180, html: bRules },
  arah: { title: "Arah tampilan", width: 1180, html: bArah }, warna: { title: "Warna", width: 1180, tokens: true, html: bWarna }, huruf: { title: "Huruf dan ukuran", width: 560, tokens: true, html: bHuruf }, bentuk: { title: "Ilustrasi", width: 560, look: true, html: bBentuk },
  "cmp-01": cmpB("CMP-01", 1180), "cmp-02": cmpB("CMP-02", 1060),
  "cmp-04": cmpB("CMP-04", 830), "cmp-05": cmpB("CMP-05", 830), "cmp-11": cmpB("CMP-11", 440), "cmp-08": cmpB("CMP-08", 740),
  "cmp-10": cmpB("CMP-10", 790), "cmp-06": cmpB("CMP-06", 700), "cmp-07": cmpB("CMP-07", 680),
  "cmp-09": cmpB("CMP-09", 990), "cmp-12": cmpB("CMP-12", 640), "cmp-03": cmpB("CMP-03", 540),
  ...Object.fromEntries(Object.keys(SCREENS).map((id) => [id.toLowerCase(), scr(id)])),
  ...Object.fromEntries([["SCR-01", 1280], ["SCR-06", 390], ["SCR-09", 390]].map(([id, w]) => [id.toLowerCase() + "d", { title: SCREENS[id].n + ", tema gelap", width: w, kind: "scr", ref: id, html: screen(id, true) }])),
  ...Object.fromEntries(Object.keys(OPS).map((o) => ["op-" + o.toLowerCase(), { id: o, title: o, width: 640, kind: "op", html: () => bOp(o) }])),
  "op-umum": { title: "Aturan bersama", width: 640, html: bNotes },
  jejak: { title: "Tabel jejak", width: 1060, trace: true, html: bTrace }, tes: { title: "Hasil tes", width: 1060, tests: true, html: bTests }, jalur: { title: "Pembagian kerja", width: 1180, html: bLanes },
};
const skills = (...names) => names.map((n) => `${Studio.tool.prefix}-${n}`).join(", ");
const SECS = {
  brief: { title: "Brief", skill: skills("discovery", "product"), file: "PRD.md", rows: [["prd"]] },
  aturan: { title: "Aturan dan status", skill: skills("domain"), file: "DOMAIN.md", rows: [["status"], ["rules"]] },
  fondasi: { title: "Fondasi", skill: skills("design-system"), file: "DESIGN.md", rows: [["arah", "bentuk"], ["warna", "huruf"]] },
  komponen: { title: "Komponen", skill: skills("showcase"), file: "DESIGN.md", groups: [
    { title: "Aksi dan isian", rows: [["cmp-01", "cmp-02"], ["cmp-04", "cmp-03"]] },
    { title: "Alat dan pesanan", rows: [["cmp-05", "cmp-06", "cmp-12"], ["cmp-09"]] },
    { title: "Status dan pesan", rows: [["cmp-07", "cmp-10"]] },
    { title: "Uang dan tiket", rows: [["cmp-08", "cmp-11"]] },
  ] },
  penyewa: { title: "Layar penyewa", skill: skills("prototype"), file: "DESIGN.md", rows: [["scr-06", "scr-07", "scr-09"], ["scr-06d", "scr-08", "scr-09d"]] },
  konter: { title: "Layar konter", skill: skills("prototype"), file: "DESIGN.md", rows: [["scr-01", "scr-02", "scr-03"], ["scr-04", "scr-05", "scr-01d"]] },
  kontrak: { title: "Kontrak API", skill: skills("contract", "mock"), file: "openapi.yaml", rows: [["op-getavailability", "op-createbooking", "op-recordpayment", "op-handover"], ["op-returngear", "op-settledeposit", "op-listbookings", "op-umum"]] },
  uji: { title: "Uji dan jejak", skill: skills("testing", "audit"), file: "TRACEABILITY.md", rows: [["jejak", "tes"]] },
  paket: { title: "Paket kerja", skill: skills("planning", "handoff"), file: "HANDOFF.md", rows: [["jalur"]] },
};
for (const g of SECS.komponen.groups) for (const b of g.rows.flat()) CMP[BOARDS[b].id].family = g.title;
const BANDS = [["brief", "aturan", "fondasi", "komponen"], ["penyewa", "konter"], ["kontrak", "uji", "paket"]];
const FLOW = [
  { from: "scr-06", on: '[data-act="next"]', to: "scr-07", exit: "r", enter: "l", label: "Lanjut" },
  { from: "scr-07", on: '[data-act="book"]', to: "scr-09", exit: "r", enter: "l", label: "201 tersimpan" },
  { from: "scr-07", on: '[data-act="book"]', to: "scr-08", exit: "b", enter: "t", label: "409 keduluan" },
  { from: "scr-08", on: '[data-act="alt"]', to: "scr-07", exit: "l", enter: "l", label: "Geser tanggal" },
  { from: "scr-01", on: '[data-act="new"]', to: "scr-02", exit: "r", enter: "l", label: "Sewa baru" },
  { from: "scr-01", on: '[data-act="tab:serah"]', to: "scr-03", exit: "t", enter: "t", label: "Serah terima" },
  { from: "scr-01", on: '[data-act="open:L-0398"]', to: "scr-04", exit: "b", enter: "t", label: "Pengembalian" },
  { from: "scr-04", on: '[data-act="settle"]', to: "scr-05", exit: "r", enter: "l", label: "403 ditolak" },
];
