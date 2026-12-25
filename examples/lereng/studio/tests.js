/* Eleven acceptance tests that really run against the mock, each from a fresh seed. */
const LARAS = { renter: "Laras Widya", from: "2026-12-26", to: "2026-12-28", items: [{ gear: "T4", qty: 1 }, { gear: "SB", qty: 2 }, { gear: "SM", qty: 1 }] };
const GALIH = { renter: "Galih Santosa", from: "2026-12-26", to: "2026-12-28", items: [{ gear: "T4", qty: 1 }, { gear: "LK", qty: 1 }] };
const YOGA = ["T4-1", "CR-1", "CR-2"];
const post = (role, path, body, key = "k-" + path + JSON.stringify(body)) => ({ role, method: "POST", path, body, key });
const get = (role, path) => ({ role, method: "GET", path });
const WEEK = "?from=2026-12-26&to=2026-12-28";

const TESTS = [
  { id: "TC-01", t: "26–28 Des: tenda 4 orang sisa 1, tenda 2 orang habis", run: (db, r) => { const x = r(get("penyewa", "/availability" + WEEK)), n = (g) => x.body.gear.find((i) => i.gear === g).available; return x.status === 200 && n("T4") === 1 && n("T2") === 0; } },
  { id: "TC-02", t: "Pesanan Laras dihitung server Rp220.000", run: (db, r) => { const x = r(post("penyewa", "/bookings", LARAS)); return x.status === 201 && x.body.rent === 220000 && x.body.goods === "BOOKED" && x.body.deposit === "NONE"; } },
  { id: "TC-03", t: "Tenda terakhir: satu tersimpan, satu ditolak utuh", run: (db, r) => { const n = db.bookings.length, a = r(post("petugas", "/bookings", GALIH)), b = r(post("penyewa", "/bookings", LARAS)); return a.status === 201 && b.status === 409 && b.body.code === "UNIT_UNAVAILABLE" && db.bookings.length === n + 1; } },
  { id: "TC-04", t: "Kirim ulang dengan kunci sama tidak menggandakan", run: (db, r) => { const n = db.bookings.length, a = r(post("penyewa", "/bookings", LARAS, "sama")), b = r(post("penyewa", "/bookings", LARAS, "sama")), c = r(post("penyewa", "/bookings", GALIH, "sama")); return a.body.code === b.body.code && db.bookings.length === n + 1 && c.body.code === "IDEMPOTENCY_CONFLICT"; } },
  { id: "TC-05", t: "Serah terima tanpa jaminan ditolak", run: (db, r) => { const x = r(post("petugas", "/bookings/L-0403/handover", { units: ["T2-2", "CR-3"] })); return x.status === 409 && x.body.code === "DEPOSIT_REQUIRED"; } },
  { id: "TC-06", t: "Penyewa tidak bisa menyerahkan alat sendiri", run: (db, r) => { const was = JSON.stringify(db), x = r(post("penyewa", "/bookings/L-0402/handover", { units: YOGA })); return x.status === 403 && JSON.stringify(db) === was && r(post("petugas", "/bookings/L-0402/handover", { units: YOGA })).body.goods === "OUT"; } },
  { id: "TC-07", t: "Dimas terlambat 1 hari, denda Rp95.000", run: (db, r) => { const x = r(post("petugas", "/bookings/L-0398/return", {})); return x.status === 200 && x.body.late_days === 1 && x.body.late_fee === 95000 && x.body.deposit === "HELD"; } },
  { id: "TC-08", t: "Kerusakan Rp50.000: Rp155.000 dikembalikan", run: (db, r) => { r(post("petugas", "/bookings/L-0398/return", {})); const x = r(post("petugas", "/bookings/L-0398/settlement", { damage_fee: 50000 })); return x.body.refund === 155000 && x.body.deposit === "SETTLED"; } },
  { id: "TC-09", t: "Petugas memotong Rp150.000: ditolak, jaminan tetap", run: (db, r) => { r(post("petugas", "/bookings/L-0398/return", {})); const was = JSON.stringify(db), x = r(post("petugas", "/bookings/L-0398/settlement", { damage_fee: 150000 })); return x.status === 403 && x.body.code === "OWNER_APPROVAL_REQUIRED" && JSON.stringify(db) === was; } },
  { id: "TC-10", t: "Pemilik memotong Rp150.000: Rp55.000 dikembalikan", run: (db, r) => { r(post("petugas", "/bookings/L-0398/return", {})); const x = r(post("pemilik", "/bookings/L-0398/settlement", { damage_fee: 150000 })), y = r(post("pemilik", "/bookings/L-0398/settlement", { damage_fee: 0 })); return x.body.refund === 55000 && y.status === 409; } },
  { id: "TC-11", t: "Penyewa tidak bisa membuka daftar pesanan", run: (db, r) => r(get("penyewa", "/bookings" + WEEK)).status === 403 },
];
function runTests() {
  return TESTS.map((t) => {
    const db = seed();
    let pass = false;
    try { pass = t.run(db, (req) => api(db, req)) === true; } catch (e) { pass = false; }
    return { id: t.id, pass };
  });
}
