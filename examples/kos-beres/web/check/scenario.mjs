// Skenario gabungan dari spec/HANDOFF.md, dijalankan lewat layar web tanpa browser.
//   node web/check/scenario.mjs                               terhadap spec/mock.py, dijalankan sendiri
//   node web/check/scenario.mjs --api http://127.0.0.1:4011   terhadap service yang sudah berjalan dan punya /test/reset. Datanya dikosongkan!
// Yang berjalan: app.js, klien dan serve.mjs. Yang tidak: main.js, photo.js, app.css, fokus dan foto sungguhan. Itu perlu browser.
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { serve } from "../../../../tools/client/serve.mjs";
import { createApp } from "../app.js";

const at = (path) => fileURLToPath(new URL(`../../${path}`, import.meta.url));
const fixtures = JSON.parse(readFileSync(at("spec/fixtures.json"), "utf8")), PHOTO = fixtures.new_report.photo;
const must = (ok, text) => { if (!ok) throw new Error(text); };

/** Satu HP. Tombol hanya bisa ditekan kalau ada di layar dan tidak nonaktif, seperti di browser. */
function phone(who, base, lose = { next: "" }) {
  let html = "", focus = "", sent = 0;
  const plain = (s) => s.replace(/<[^>]+>/g, " ").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)).replace(/\s+/g, " ").trim();
  const app = createApp({
    who, shrink: async () => PHOTO,
    show: (next, to) => { html = next; if (to) focus = to; },
    main: ({ text, off }) => { html = html.replace(/(<button[^>]*data-main)( disabled)?>[^<]*/, (_, start) => `${start}${off ? " disabled" : ""}>${text}`); },
    options: { baseUrl: `${base}/api`, async fetch(url, init) {
      if (init.method === "POST") sent++;
      const lost = init.method === "POST" ? lose.next : "";
      if (lost) lose.next = "";
      if (lost === "request") throw new Error("permintaan hilang");
      const answer = await fetch(url, init);
      if (lost === "answer") { await answer.text(); throw new Error("jawaban hilang"); }
      return answer;
    } },
  });
  const text = () => plain(html);
  return {
    app, text, lose, start: () => app.start(), get focus() { return focus; }, get sent() { return sent; },
    sees(...parts) { for (const part of parts) must(text().includes(part), `${who} tidak melihat "${part}". Layar: ${text()}`); },
    hides(...parts) { for (const part of parts) must(!text().includes(part), `${who} masih melihat "${part}". Layar: ${text()}`); },
    tap(label) {
      const found = [...html.matchAll(/<button([^>]*)>([\s\S]*?)<\/button>/g)].filter((m) => plain(m[2]).includes(label));
      must(found.length === 1, `${who}: ada ${found.length} tombol "${label}". Layar: ${text()}`);
      must(!/ disabled/.test(found[0][1]), `${who}: tombol "${label}" nonaktif`);
      return app.act(/data-act="([^"]+)"/.exec(found[0][1])[1]);
    },
    off(label) { must(new RegExp(`<button[^>]* disabled[^>]*>${label}<`).test(html), `${who}: "${label}" seharusnya nonaktif`); },
    type(name, value) { must(html.includes(`data-in="${name}"`), `${who}: tidak ada isian ${name}`); app.input(name, value); },
    value(name) { return plain(new RegExp(`<textarea[^>]*data-in="${name}"[^>]*>([^<]*)`).exec(html)?.[1] ?? new RegExp(`data-in="${name}" value="([^"]*)`).exec(html)?.[1] ?? ""); },
  };
}

const KERAN = "Keran kamar mandi bocor terus";
const CASES = {
  async "Skenario gabungan"({ hp, read }) {
    const rani = await hp("rani");
    await rani.tap("Laporkan kerusakan");
    rani.off("Kirim laporan");
    rani.type("description", KERAN);
    await rani.app.photo({});
    rani.lose.next = "answer";
    await rani.tap("Kirim laporan");
    rani.sees("Belum ada jawaban dari server", "1 foto dipilih");
    must(rani.value("description") === KERAN && rani.focus === "msg", "isian hilang atau fokus tidak ke pesan");
    await rani.tap("Kirim lagi");
    rani.sees(KERAN, "Terkirim");
    must((await read("rani")).total === 1, "laporan ganda");

    const sari = await hp("sari"), wati = await hp("wati");
    await sari.tap(KERAN);
    await sari.tap("Anton");
    sari.type("estimate", "750000");
    await sari.tap("Simpan dan minta persetujuan");
    sari.sees("Menunggu pemilik", "Rp750.000");
    const anton = await hp("anton");
    await anton.tap(KERAN);
    anton.off("Mulai kerjakan");

    await wati.tap("Muat ulang");
    await wati.tap(KERAN);
    wati.sees("Rp750.000");
    sari.type("estimate", "900000");
    await sari.tap("Simpan dan minta persetujuan");
    await wati.tap("Setujui Rp750.000");
    wati.sees("Laporan ini baru saja berubah", "Rp900.000");
    wati.hides("Rp750.000");
    must((await read("wati")).reports[0].approval === "PENDING", "persetujuan lama berlaku");
    await wati.tap("Setujui Rp900.000");
    wati.sees("Kamu sudah menyetujui biaya ini");

    const kerjakan = async () => {
      await anton.tap("Kembali ke daftar");
      await anton.tap(KERAN);
      await anton.tap("Mulai kerjakan");
      anton.type("note", "Karet keran diganti");
      await anton.tap("Tandai selesai");
      anton.sees("Penghuni yang memastikan hasilnya");
      await rani.tap(rani.text().startsWith("Laporan kerusakan") ? "Muat ulang" : "Kembali ke daftar");
      await rani.tap(KERAN);
      rani.sees("Cek hasilnya", "Karet keran diganti");
      rani.hides("Rp900.000"); // OQ-06
    };
    await kerjakan();
    await rani.tap("Belum beres");
    rani.type("note", "Masih menetes");
    await rani.tap("Kirim ke teknisi");
    rani.sees("Masih menetes", "Teknisi dipilih");
    await kerjakan();
    await rani.tap("Sudah beres");
    rani.sees("Laporan ini sudah selesai");

    const { total, reports: [r] } = await read("sari");
    const want = { work: "CONFIRMED", approval: "APPROVED", estimate: 900000, technician_name: "Anton", reopen_note: null, version: 10 };
    must(total === 1, `${total} laporan`);
    for (const [k, v] of Object.entries(want)) must(r[k] === v, `${k}: ${r[k]}, seharusnya ${v}`);
  },

  async "Jawaban hilang, kembali ke daftar, lalu melapor lagi"({ hp, read }) {
    const rani = await hp("rani");
    await rani.tap("Laporkan kerusakan");
    rani.type("description", KERAN);
    await rani.app.photo({});
    rani.lose.next = "answer";
    await rani.tap("Kirim laporan");
    await rani.tap("Kembali ke daftar");
    await rani.tap("Laporkan kerusakan");
    must(rani.value("description") === KERAN, "isian hilang");
    rani.type("description", `${KERAN} sekali`);
    await rani.tap("Kirim laporan");
    rani.sees("Laporan ini sudah dikirim dengan isi lain");
    must((await read("rani")).total === 1, "laporan ganda");
    await rani.tap("Lihat laporan yang ada");
    rani.sees(KERAN);
  },

  async "Jawaban hilang pada perintah"({ hp, read }) {
    const sari = await hp("sari", "ready");
    await sari.tap(KERAN);
    sari.type("estimate", "200000");
    sari.lose.next = "answer"; // tersimpan, dari ASSIGNED ke ASSIGNED
    await sari.tap("Simpan pilihan");
    sari.sees("Laporan ini sudah berubah", "Rp200.000");
    must((await read("sari")).reports[0].version === 3 && sari.sent === 1, "perintah diulang");
    sari.type("estimate", "300000");
    sari.lose.next = "request"; // tidak pernah sampai
    await sari.tap("Simpan pilihan");
    sari.sees("Belum tersimpan");
    must(sari.value("estimate") === "300000", "isian hilang");
    await sari.tap("Simpan pilihan");
    must((await read("sari")).reports[0].estimate === 300000, "tidak tersimpan");
  },

  async "Ditutup tanpa perbaikan"({ hp, read }) {
    const wati = await hp("wati", "pending"), sari = await hp("sari"), rani = await hp("rani"), anton = await hp("anton");
    await sari.tap(KERAN);
    sari.hides("Tutup tanpa perbaikan"); // BR-10: hanya setelah pemilik menolak
    await wati.tap(KERAN);
    await wati.tap("Tolak dengan alasan");
    wati.type("reason", "Terlalu mahal");
    await wati.tap("Tolak biaya");
    await sari.tap("Kembali ke daftar");
    await sari.tap(KERAN);
    await sari.tap("Tutup tanpa perbaikan");
    sari.type("why", "ya");
    await sari.tap("Tutup laporan");
    sari.sees("Tulis alasannya supaya penghuni tahu");
    sari.type("why", "Keran diganti saat renovasi");
    sari.lose.next = "answer"; // tersimpan, jawabannya hilang
    await sari.tap("Tutup laporan");
    sari.sees("Laporan ini sudah berubah", "Tidak diperbaiki", "Keran diganti saat renovasi");
    sari.hides("Tutup laporan", "Simpan pilihan");
    await rani.tap("Muat ulang");
    rani.sees("Tidak diperbaiki");
    await rani.tap(KERAN);
    rani.sees("Keran diganti saat renovasi", "buat laporan baru");
    rani.hides("Terlalu mahal", "Rp750.000"); // OQ-06
    await anton.tap(KERAN);
    anton.hides("Mulai kerjakan");
    const { reports: [r] } = await read("sari");
    must(r.work === "DECLINED" && r.version === 4, `${r.work} version ${r.version}`);
  },

  async "Isian salah ditolak sebelum dikirim"({ hp }) {
    const anton = await hp("anton", "in_progress");
    await anton.tap(KERAN);
    anton.type("note", " a ");
    await anton.tap("Tandai selesai");
    anton.sees("Tulis apa yang sudah dikerjakan");
    const sari = await hp("sari", "reported");
    await sari.tap(KERAN);
    await sari.tap("Budi");
    sari.type("estimate", "150.000");
    await sari.tap("Simpan pilihan");
    sari.sees("Tulis rupiah utuh, tanpa titik");
    must(anton.sent + sari.sent === 0, "tetap dikirim");
  },
};

/* ---------- Server ---------- */
const flag = process.argv.indexOf("--api");
let api = flag > 0 ? process.argv[flag + 1] : "", mock;
if (!api) {
  mock = spawn("python3", [at("spec/mock.py"), "--port", "0"], { stdio: ["ignore", "pipe", "inherit"] });
  api = await new Promise((done, fail) => { mock.stdout.on("data", (d) => { const m = /http:\S+/.exec(String(d)); if (m) done(m[0]); }); mock.on("exit", () => fail(new Error("tiruan berhenti"))); });
}
const web = serve(at("web"), api);
await new Promise((done) => web.listen(0, "127.0.0.1", () => done(undefined)));
const base = `http://127.0.0.1:${/** @type {any} */ (web.address()).port}`;
const reset = async (...names) => { const res = await fetch(`${api}/test/reset`, { method: "POST", body: JSON.stringify({ now: fixtures.now, reports: names.map((n) => fixtures.reports[n]) }) }); must(res.status === 204, `reset: ${res.status}`); };
const read = async (who) => (await fetch(`${base}/api/reports`, { headers: { "X-Demo-User": who } })).json();

let bad = 0;
for (const [name, run] of Object.entries(CASES)) {
  try {
    await reset();
    await run({ read, hp: async (who, seed) => { if (seed) await reset(seed); const p = phone(who, base); await p.start(); return p; } });
    console.log(`lulus · ${name}`);
  } catch (e) { bad++; console.log(`GAGAL · ${name}: ${e.message}`); }
}
web.close(); web.closeAllConnections(); mock?.kill();
process.exitCode = bad ? 1 : 0;
