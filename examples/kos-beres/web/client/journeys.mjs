/* Perjalanan orang lewat klien bertipe. Hanya identitas buatan, tidak untuk service sungguhan. */
import { createClient, follow } from "./api.js";

const as = (who, { baseUrl, fetch }) => createClient({ baseUrl, fetch, headers: () => ({ "X-Demo-User": who }) });
const must = (ok, text) => { if (!ok) throw new Error(text); };
const tell = (x) => (x.answer?.code ? `${x.result} ${x.answer.code}` : x.result);

/** Laporan yang dibuka satu orang. do() mengirim perintah dengan versi yang dilihat orang itu. */
async function open(server, who, id = 101) {
  const api = as(who, server), report = follow(() => api.getReport({ id }), { returns: true, is: (r) => r.id === id });
  await report.refresh();
  const now = () => report.state.record;
  const act = (name, call, body, fits) => {
    const { version } = now();
    // assignTechnician kembali ke ASSIGNED, jadi versi yang memastikan perintahnya sudah tersimpan atau belum.
    return server.step(`${who}: ${name}`, () => report.send(call, () => api[call]({ id, body: { version, ...body } }), { open: (r) => r.version === version && fits(r) }), tell);
  };
  return {
    api, report, now,
    assign: (technician_id, estimate) => act("pilih teknisi", "assignTechnician", { technician_id, estimate }, (r) => ["REPORTED", "ASSIGNED"].includes(r.work)),
    decide: (decision, reason = null) => act("putuskan biaya", "decideCost", { decision, reason }, (r) => r.approval === "PENDING"),
    start: () => act("mulai", "startRepair", {}, (r) => r.work === "ASSIGNED"),
    finish: (note) => act("selesai", "finishRepair", { note }, (r) => r.work === "IN_PROGRESS"),
    confirm: (result, note = null) => act("pastikan", "confirmRepair", { result, note }, (r) => r.work === "DONE"),
    decline: (reason) => act("tutup", "declineRepair", { reason }, (r) => r.approval === "REJECTED" && r.work === "ASSIGNED"),
  };
}
const expect = async (sent, wanted) => { const got = tell(await sent); must(got === wanted, `hasilnya ${got}, seharusnya ${wanted}`); };

/** Server menjawab, tetapi jawaban untuk perintah berikutnya tidak sampai ke klien. */
function losing(server) {
  let armed = false;
  return { lose: () => { armed = true; }, server: { ...server, async fetch(url, init) { const answer = await server.fetch(url, init); if (armed && init?.method === "POST") { armed = false; throw new TypeError("jawaban hilang"); } return answer; } } };
}
const REPORT = { request_key: "7f0c2a54-3b1e-4d7a-9a51-0c6f4d1e2b11", description: "Keran kamar mandi bocor terus",
  photo: { media_type: "image/png", data: "iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAIklEQVR42mN4eO8aVsRAQCJq2j4IQpGAiyLLkSeB0w6sCAD0SZJOpsGJAgAAAABJRU5ErkJggg==" } };
/** Lapor, jawabannya hilang, kirim lagi isian yang sama. Mengembalikan laporan dari jawaban kedua. */
async function reportTwice(original, total) {
  const { server, lose } = losing(original), rani = as("rani", server), send = () => rani.createReport({ body: REPORT });
  lose();
  const first = await server.step("rani: lapor, jawaban hilang", send, (a) => a.kind);
  must(first.kind === "unknown", `jawaban pertama ${first.kind}`);
  const again = await server.step("rani: kirim lagi", send, (a) => `${a.kind} ${a.status}`);
  must(again.kind === "ok" && again.status === 200, `kirim lagi dijawab ${again.kind} ${again.status}`);
  const list = await rani.listReports();
  must(list.body?.total === total, `jumlah laporan ${list.body?.total}, seharusnya ${total}`);
  return { rani, report: again.body };
}

export default [
  {
    id: "TC-06", name: "Setujui, kerjakan, pastikan beres", seed: "pending",
    async run(server) {
      const { step } = server, id = 101;
      const open = async (who) => { const api = as(who, server), report = follow(() => api.getReport({ id }), { returns: true, is: (r) => r.id === id }); await report.refresh(); return { api, report }; };
      const wati = await open("wati");
      const v = () => wati.report.state.record.version;
      const yes = await step("setujui", () => wati.report.send("approve", () => wati.api.decideCost({ id, body: { version: v(), decision: "APPROVE", reason: null } }), { open: (r) => r.approval === "PENDING" }), (x) => x.result);
      must(yes.result === "done", `setujui: ${yes.result}`);
      const anton = await open("anton"), w = () => anton.report.state.record.version;
      await step("mulai", () => anton.report.send("start", () => anton.api.startRepair({ id, body: { version: w() } }), { open: (r) => r.work === "ASSIGNED" }), (x) => x.result);
      await step("selesai", () => anton.report.send("finish", () => anton.api.finishRepair({ id, body: { version: w(), note: "Karet keran diganti" } }), { open: (r) => r.work === "IN_PROGRESS" }), (x) => x.result);
      const rani = await open("rani");
      const end = await step("beres", () => rani.report.send("confirm", () => rani.api.confirmRepair({ id, body: { version: rani.report.state.record.version, result: "FIXED", note: null } }), { open: (r) => r.work === "DONE" }), (x) => x.result);
      must(end.result === "done" && rani.report.state.record.work === "CONFIRMED", "laporan tidak selesai");
    },
  },
  {
    id: "TC-02", name: "Lapor, jawaban hilang, kirim lagi", seed: "reported",
    async run(server) {
      const { rani, report } = await reportTwice(server, 2);
      must(report.id === 102 && report.version === 1, `laporan ${report.id} version ${report.version}`);
      const other = await server.step("rani: kunci sama, isi lain", () => rani.createReport({ body: { ...REPORT, description: "Lampu kamar mati" } }), (a) => a.code);
      must(other.code === "KEY_REUSED", `kunci dengan isi lain: ${other.code}`);
    },
  },
  {
    id: "TC-07", name: "Tolak dengan alasan, lalu perkiraan diturunkan", seed: "pending",
    async run(server) {
      const wati = await open(server, "wati");
      await expect(wati.decide("REJECT"), "refused INVALID_INPUT");
      await expect(wati.decide("REJECT", "Cari harga lain"), "done");
      await expect((await open(server, "anton")).start(), "refused APPROVAL_REQUIRED");
      const sari = await open(server, "sari");
      must(sari.now().reject_reason === "Cari harga lain", "Sari tidak melihat alasannya");
      await expect(sari.assign("tek-anton", 400000), "done");
      must(sari.now().approval === "NOT_REQUIRED" && sari.now().reject_reason === null, "penolakan lama masih tersimpan");
    },
  },
  {
    id: "TC-11", name: "Belum beres kembali ke teknisi yang sama", seed: "done",
    async run(server) {
      const rani = await open(server, "rani");
      await expect(rani.confirm("NOT_FIXED"), "refused INVALID_INPUT");
      await expect(rani.confirm("NOT_FIXED", "Masih menetes"), "done");
      must(rani.now().work === "ASSIGNED" && rani.now().technician_id === "tek-anton" && rani.now().reopen_note === "Masih menetes", "laporan tidak kembali ke Anton");
      const sari = as("sari", server), closed = await server.step("sari: menutup", () => sari.confirmRepair({ id: 101, body: { version: 5, result: "FIXED", note: null } }), (a) => a.code);
      must(closed.code === "FORBIDDEN", `Sari menutup: ${closed.kind}`);
    },
  },
  {
    id: "TC-22", name: "Tutup tanpa perbaikan, jawaban hilang", seed: "rejected",
    async run(original) {
      const { server, lose } = losing(original), sari = await open(server, "sari"), why = "Lemari diganti saat kontrak baru";
      lose();
      await expect(sari.decline(why), "changed");
      must(sari.now().work === "DECLINED" && sari.now().version === 4, "laporan tidak DECLINED version 4");
      await expect(sari.decline(why), "refused INVALID_STATE");
      const rani = await server.step("rani: daftar", () => as("rani", server).listReports(), (a) => a.body?.reports[0]?.work);
      must(rani.body?.reports[0]?.decline_reason === why, "Rani tidak membaca alasannya");
    },
  },
  {
    id: "TC-13", name: "Selesai, jawaban hilang, permintaan lama tiba lagi", seed: "in_progress",
    async run(original) {
      const { server, lose } = losing(original), anton = await open(server, "anton"), body = { version: 4, note: "Karet keran diganti" };
      lose();
      await expect(anton.finish(body.note), "changed");
      must(anton.now().work === "DONE" && anton.now().version === 5, "laporan tidak DONE version 5");
      const late = await server.step("anton: permintaan lama", () => anton.api.finishRepair({ id: 101, body }), (a) => a.code);
      must(late.code === "STALE_VERSION", `permintaan lama: ${late.code}`);
    },
  },
  {
    name: "Skenario gabungan dari HANDOFF.md", seed: "empty",
    async run(server) {
      const { report } = await reportTwice(server, 1), id = report.id;
      const sari = await open(server, "sari", id);
      await expect(sari.assign("tek-anton", 750000), "done");
      const anton = await open(server, "anton", id), wati = await open(server, "wati", id);
      await expect(anton.start(), "refused APPROVAL_REQUIRED");
      await expect(sari.assign("tek-anton", 900000), "done");
      await expect(wati.decide("APPROVE"), "refused STALE_VERSION");
      must(wati.now().estimate === 900000 && wati.now().approval === "PENDING", "Wati tidak melihat Rp900.000");
      await expect(wati.decide("APPROVE"), "done");
      await anton.report.refresh();
      await expect(anton.start(), "done");
      await expect(anton.finish("Karet keran diganti"), "done");
      const rani = await open(server, "rani", id);
      await expect(rani.confirm("NOT_FIXED", "Masih menetes"), "done");
      await anton.report.refresh();
      await expect(anton.start(), "done");
      await expect(anton.finish("Karet keran diganti"), "done");
      await rani.report.refresh();
      await expect(rani.confirm("FIXED"), "done");
      const { work, approval, estimate, technician_name, reopen_note, version } = rani.now(), end = JSON.stringify([work, approval, estimate, technician_name, reopen_note, version]);
      must(end === JSON.stringify(["CONFIRMED", "APPROVED", 900000, "Anton", null, 10]), `hasil akhir ${end}`);
      must((await sari.api.listReports()).body?.total === 1, "bukan tepat satu laporan");
    },
  },
];
