/* Single source for screens, mock, tests and generated specification. All names and amounts are synthetic. */
const TOOL = { name: "Karsa", prefix: "karsa" }; // working name of the toolkit, see docs/BRANDING.md
const GEAR = [
  { id: "T4", n: "Tenda 4 orang", rate: 60000, units: 3, cek: "Rangka, 12 pasak, flysheet" },
  { id: "T2", n: "Tenda 2 orang", rate: 40000, units: 2, cek: "Rangka, 8 pasak, flysheet" },
  { id: "CR", n: "Carrier 60 L", rate: 35000, units: 3, cek: "Gesper, tali dada, rain cover" },
  { id: "SB", n: "Kantong tidur", rate: 15000, units: 4, cek: "Ritsleting, kantong kompresi" },
  { id: "SM", n: "Set masak", rate: 20000, units: 2, cek: "Kompor, panci, tabung gas" },
  { id: "LK", n: "Lampu kepala", rate: 10000, units: 2, cek: "Baterai penuh, tali elastis" },
];
const G = Object.fromEntries(GEAR.map((g) => [g.id, g]));
const UNITS = GEAR.flatMap((g) => Array.from({ length: g.units }, (_, i) => `${g.id}-${i + 1}`));
const gearOf = (unit) => G[unit.slice(0, 2)];

const DEPOSIT = 300000; // deposit per booking, whole IDR
const LIMIT = 100000; // largest damage fee a clerk may charge
const TODAY = "2026-12-25";
const HOLIDAY = { "2026-12-25": "Natal", "2027-01-01": "Thn Baru" };

const SEED = [
  ["L-0395", "Wening Astari", ["T4-1", "CR-1", "CR-2"], "2026-12-21", "2026-12-23", "RETURNED", "SETTLED"],
  ["L-0396", "Rian Saputra", ["SB-3", "SB-4", "SM-2"], "2026-12-21", "2026-12-22", "RETURNED", "SETTLED"],
  ["L-0397", "Tio Hartanto", ["T4-3", "LK-2"], "2026-12-22", "2026-12-23", "RETURNED", "SETTLED"],
  ["L-0398", "Dimas Prayogo", ["T4-2", "SB-1", "SM-1"], "2026-12-22", "2026-12-24", "OUT", "HELD"],
  ["L-0400", "Arum Lestari", ["CR-3"], "2026-12-22", "2026-12-24", "RETURNED", "HELD"],
  ["L-0401", "Sekar Ayu", ["T2-1", "SB-3", "LK-1"], "2026-12-24", "2026-12-26", "OUT", "HELD"],
  ["L-0402", "Yoga Pratama", ["T4-1", "CR-1", "CR-2"], "2026-12-25", "2026-12-27", "BOOKED", "HELD"],
  ["L-0403", "Nadia Rahma", ["T2-2", "CR-3"], "2026-12-26", "2026-12-27", "BOOKED", "NONE"],
  ["L-0404", "Bagas Nugroho", ["T2-1", "LK-1"], "2026-12-29", "2026-12-30", "BOOKED", "NONE"],
  ["L-0405", "Jejak Pagi", ["T4-1", "T4-2", "CR-1", "CR-2", "CR-3", "SB-1", "SB-2", "SB-3", "SB-4", "SM-1"], "2026-12-31", "2027-01-02", "BOOKED", "HELD"],
  ["L-0407", "Intan Maheswari", ["T2-2", "LK-2"], "2026-12-31", "2027-01-03", "BOOKED", "NONE"],
];

/* Requirements, rules and traceability. TRACE is the only source of relations between IDs. */
const REQS = [
  { id: "REQ-01", who: "Penyewa", t: "Melihat sisa alat untuk tanggalnya sendiri", ok: "Untuk 26–28 Des, tenda 4 orang tersisa 1 dan carrier habis.", no: "Tanggal terbalik ditolak. Pilihan alat tidak hilang." },
  { id: "REQ-02", who: "Penyewa, petugas", t: "Memesan tanpa janji ganda", ok: "Dua orang mengincar tenda terakhir. Satu tersimpan, satu ditolak utuh.", no: "Tawarkan tanggal pengganti yang semua alatnya tersedia." },
  { id: "REQ-03", who: "Petugas", t: "Menyerahkan alat setelah uang diterima", ok: "Yoga sudah membayar Rp560.000, tiga unit dicentang, alat dibawa.", no: "Tanpa jaminan, serah terima ditolak dan alasannya tampil." },
  { id: "REQ-04", who: "Petugas", t: "Mencatat alat kembali dan keterlambatannya", ok: "Dimas berencana kembali 24 Des, datang 25 Des: terlambat 1 hari, Rp95.000.", no: "Alat yang belum dibawa tidak bisa dicatat kembali." },
  { id: "REQ-05", who: "Petugas, pemilik", t: "Mencairkan jaminan dengan potongan yang sah", ok: "Kerusakan Rp50.000 dicatat petugas. Rp155.000 kembali ke Dimas.", no: "Potongan Rp150.000 oleh petugas ditolak sampai pemilik masuk." },
];
const RULES = [
  { id: "BR-01", n: "Harga", t: "Rupiah bulat per malam. Server menghitung tarif × jumlah × malam. Malam adalah hari kembali dikurangi hari ambil, minimal 1." },
  { id: "BR-02", n: "Ketersediaan", t: "Hari ambil dan hari kembali sama-sama terpakai. Unit bisa dipesan lagi sehari setelah kembali. Unit yang terlambat tidak bisa dipesan sampai dicatat kembali." },
  { id: "BR-03", n: "Bentrok", t: "Pesanan yang tersimpan lebih dulu mendapat unitnya. Pesanan yang bentrok ditolak utuh. Kirim ulang dengan kunci yang sama tidak membuat pesanan kedua." },
  { id: "BR-04", n: "Serah terima", t: "Alat diserahkan mulai hari ambil, setelah sewa dan jaminan Rp300.000 diterima dan semua unit dicentang." },
  { id: "BR-05", n: "Terlambat", t: "Denda adalah hari kalender setelah hari kembali × tarif semalam seluruh alat, dihitung di zona Asia/Jakarta." },
  { id: "BR-06", n: "Jaminan", t: "Alat kembali tidak otomatis mencairkan jaminan. Potongan kerusakan di atas Rp100.000 perlu pemilik." },
  { id: "BR-07", n: "Privasi", t: "Penyewa hanya melihat jumlah sisa, bukan nama atau jadwal penyewa lain." },
];
const TRACE = [
  ["REQ-01", "BR-02", ["SCR-01", "SCR-02", "SCR-06"], ["getAvailability"], ["TC-01"]],
  ["REQ-01", "BR-07", ["SCR-01", "SCR-06"], ["listBookings", "getAvailability"], ["TC-11"]],
  ["REQ-02", "BR-01", ["SCR-02", "SCR-06", "SCR-07"], ["createBooking"], ["TC-02"]],
  ["REQ-02", "BR-03", ["SCR-02", "SCR-07", "SCR-08", "SCR-09"], ["createBooking"], ["TC-03", "TC-04"]],
  ["REQ-03", "BR-04", ["SCR-03"], ["recordPayment", "handOver"], ["TC-05", "TC-06"]],
  ["REQ-04", "BR-05", ["SCR-04"], ["returnGear"], ["TC-07"]],
  ["REQ-05", "BR-06", ["SCR-04", "SCR-05"], ["settleDeposit"], ["TC-08", "TC-09", "TC-10"]],
];
const SCREENS = {
  "SCR-01": { n: "Papan sewa", who: "Petugas", job: "Melihat unit mana yang bisa dijanjikan dalam dua minggu.", back: "Muat ulang papan. Pilihan yang sedang diisi tetap ada." },
  "SCR-02": { n: "Penyewaan baru", who: "Petugas", job: "Mencatat penyewa yang datang langsung ke konter.", back: "Unit yang bentrok ditandai. Nama dan alat lain tidak hilang." },
  "SCR-03": { n: "Serah terima", who: "Petugas", job: "Memeriksa unit satu per satu sebelum alat dibawa.", back: "Tombol menyebut syarat yang belum terpenuhi." },
  "SCR-04": { n: "Pengembalian", who: "Petugas", job: "Mencatat kondisi alat dan menghitung sisa jaminan.", back: "Nominal bisa dikoreksi sebelum jaminan dicairkan." },
  "SCR-05": { n: "Potongan ditolak", who: "Petugas, lalu pemilik", job: "Menahan potongan besar sampai pemilik memutuskan.", back: "Masuk sebagai pemilik, atau turunkan nominalnya." },
  "SCR-06": { n: "Pilih alat", who: "Penyewa", job: "Memilih tanggal dulu, lalu alat yang benar-benar tersisa.", back: "Ganti tanggal tanpa kehilangan pilihan alat." },
  "SCR-07": { n: "Cek pesanan", who: "Penyewa", job: "Memastikan tanggal, alat, dan uang yang harus dibawa.", back: "Jika jawaban server hilang, coba lagi tanpa pesanan dobel." },
  "SCR-08": { n: "Alat keburu dipesan", who: "Penyewa", job: "Pulih dari bentrok tanpa mengulang dari awal.", back: "Pilih tanggal pengganti, atau lanjut tanpa alat itu." },
  "SCR-09": { n: "Tiket ambil", who: "Penyewa", job: "Membawa kode dan jumlah uang yang tepat ke konter.", back: "Kode bisa dibuka lagi dari pesanan yang tersimpan." },
};
const OPS = {
  getAvailability: { m: "GET", p: "/availability", t: "Jumlah unit yang bisa dipesan untuk satu rentang tanggal.", err: { 422: ["INVALID_DATES"] } },
  listBookings: { m: "GET", p: "/bookings", t: "Pesanan yang menyentuh rentang tanggal, untuk papan konter.", err: { 422: ["INVALID_DATES"] } },
  createBooking: { m: "POST", p: "/bookings", t: "Menyimpan pesanan dan mengunci unitnya sekaligus, atau menolak utuh.", err: { 409: ["UNIT_UNAVAILABLE", "IDEMPOTENCY_CONFLICT"], 422: ["INVALID_DATES"] } },
  recordPayment: { m: "POST", p: "/bookings/{code}/payment", t: "Menerima sewa dan jaminan sekaligus, tunai.", err: { 404: ["NOT_FOUND"], 409: ["INVALID_STATE", "IDEMPOTENCY_CONFLICT"], 422: ["INVALID_AMOUNT"] } },
  handOver: { m: "POST", p: "/bookings/{code}/handover", t: "Menyerahkan alat setelah semua unit dicentang.", err: { 404: ["NOT_FOUND"], 409: ["INVALID_STATE", "DEPOSIT_REQUIRED", "TOO_EARLY", "IDEMPOTENCY_CONFLICT"], 422: ["CHECKLIST_INCOMPLETE"] } },
  returnGear: { m: "POST", p: "/bookings/{code}/return", t: "Mencatat alat kembali hari ini dan menghitung denda terlambat.", err: { 404: ["NOT_FOUND"], 409: ["INVALID_STATE", "IDEMPOTENCY_CONFLICT"] } },
  settleDeposit: { m: "POST", p: "/bookings/{code}/settlement", t: "Memotong denda dan kerusakan, lalu mencairkan sisa jaminan.", err: { 404: ["NOT_FOUND"], 409: ["INVALID_STATE", "IDEMPOTENCY_CONFLICT"], 422: ["INVALID_AMOUNT"] } },
};
const ERR = {
  INVALID_REQUEST: "Isi permintaan tidak lengkap atau salah bentuk.",
  FORBIDDEN: "Peran ini tidak boleh menjalankan perintah.",
  OWNER_APPROVAL_REQUIRED: "Potongan kerusakan melebihi batas petugas.",
  NOT_FOUND: "Kode pesanan tidak ada.",
  UNIT_UNAVAILABLE: "Unit sudah terpakai di sebagian tanggal.",
  IDEMPOTENCY_CONFLICT: "Kunci yang sama dipakai untuk isi berbeda.",
  INVALID_STATE: "Status pesanan sudah berubah.",
  DEPOSIT_REQUIRED: "Sewa dan jaminan belum diterima.",
  TOO_EARLY: "Belum masuk hari ambil.",
  INVALID_DATES: "Tanggal terbalik, sudah lewat, atau terlalu panjang.",
  INVALID_AMOUNT: "Nominal kurang atau bukan rupiah bulat.",
  CHECKLIST_INCOMPLETE: "Masih ada unit yang belum dicentang.",
};
const OPEN = [
  { q: "Bolehkah KTP menjadi jaminan?", a: "Tidak. Jaminan hanya uang, supaya konter tidak menyimpan data pribadi.", o: "Pemilik", ids: ["BR-04"] },
  { q: "Bagaimana jika potongan melebihi jaminan?", a: "Potongan berhenti di Rp300.000. Sisanya dicatat sebagai kurang bayar.", o: "Pemilik", ids: ["BR-06"] },
  { q: "Berapa lama pesanan tanpa pembayaran disimpan?", a: "Sampai akhir hari ambil. Pembatalan otomatis belum disimulasikan.", o: "Pemilik", ids: ["BR-03"] },
];
const LANES = [
  { n: "Frontend", own: "web/", use: ["SCR-01 sampai SCR-09", "tokens.json", "server tiruan"], first: "Hubungkan createBooking dan tampilkan 409 di SCR-08.", done: "Skenario rebutan tenda lolos terhadap server tiruan." },
  { n: "Backend", own: "api/, openapi.yaml", use: ["openapi.yaml", "DOMAIN.md", "data contoh"], first: "Simpan pesanan dan kunci unit dalam satu transaksi.", done: "TC-03 lolos dengan dua permintaan bersamaan di database sungguhan." },
  { n: "QA", own: "tests/", use: ["TESTS.md", "data contoh", "TRACEABILITY.md"], first: "Jalankan 11 tes yang sama ke server tiruan dan server asli.", done: "Status, isi, dan pesan galat keduanya sama." },
];
/* Design source record requested by docs/DESIGN_INTELLIGENCE.md. Queries contain synthetic context only. */
const UPSTREAM = "UI UX Pro Max 2.15.0", CHECKED = "2026-12-25 02:52, sama dengan npm latest";
const DESIGN_SOURCES = [
  [UPSTREAM, CHECKED, "outdoor gear rental mobile booking", "Biru dengan aksen oranye dan gaya minimalis. Saran ini datang setelah arah Lereng dipilih, dan sejalan dengannya", "Inter dan Playfair Display karena bernada editorial. Latar dan teks kebiruan karena menipiskan hierarki", "Arah disetujui pemilik proyek, 25 Des 2026", "SCR-06 sampai SCR-09"],
  [UPSTREAM, CHECKED, "equipment rental booking dashboard dense schedule", "Papan padat dengan keadaan galat yang selalu terlihat", "Tema gelap saja, hijau dan merah operasional, serta Fira Code. Konter dipakai siang hari, dan merah di sini berarti ditolak", "Arah disetujui pemilik proyek, 25 Des 2026", "SCR-01 sampai SCR-05"],
  [UPSTREAM, CHECKED, "touch target size", "Tombol jumlah di ponsel diperbesar dari 38 ke 44 px", "Tidak ada", "Diterapkan, menunggu tinjauan", "CMP-03, CMP-05, SCR-06"],
];
