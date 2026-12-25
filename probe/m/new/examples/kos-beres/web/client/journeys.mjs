/* Perjalanan orang lewat klien bertipe. Hanya identitas buatan, tidak untuk service sungguhan. */
import { createClient, follow } from "./api.js";

const as = (who, { baseUrl, fetch }) => createClient({ baseUrl, fetch, headers: () => ({ "X-Demo-User": who }) });
const must = (ok, text) => { if (!ok) throw new Error(text); };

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
];
