/* Tiruan di dalam halaman untuk kontrak di spec/openapi.yaml. Aturannya sama dengan spec/mock.py, tetapi ditulis dua kali.
   Peran dan orang disimulasikan dan tidak melindungi apa pun. */
const LIMIT = 500000;
const PEOPLE = {
  rani: { role: "tenant", name: "Rani", house: "Kos Melati", room: "12" }, joko: { role: "tenant", name: "Joko", house: "Kos Kenanga", room: "3" },
  sari: { role: "manager", name: "Sari" }, wati: { role: "owner", name: "Wati", house: "Kos Melati" }, hadi: { role: "owner", name: "Hadi", house: "Kos Kenanga" },
  anton: { role: "technician", name: "Anton", technician_id: "tek-anton" }, budi: { role: "technician", name: "Budi", technician_id: "tek-budi" },
};
const TECHNICIANS = [{ id: "tek-anton", name: "Anton" }, { id: "tek-budi", name: "Budi" }];
const NOW = "2026-12-25T08:10:00+07:00";
const report = (more = {}) => ({ id: 101, house_name: "Kos Melati", room: "12", reporter_name: "Rani", description: "Keran kamar mandi bocor terus", reported_at: NOW, work: "REPORTED", approval: "NOT_REQUIRED", technician_id: null, technician_name: null, estimate: null, approval_limit: LIMIT, reject_reason: null, finish_note: null, reopen_note: null, decline_reason: null, version: 1, ...more });
const other = () => report({ id: 102, house_name: "Kos Kenanga", room: "3", reporter_name: "Joko", description: "Lampu kamar mati sejak semalam" });
const ANTON = { technician_id: "tek-anton", technician_name: "Anton" };
const seed = (...reports) => ({ reports: Object.fromEntries(reports.map((r) => [r.id, r])), keys: {} });
const sees = (p, r) => p.role === "manager" || (p.role === "tenant" && r.reporter_name === p.name) || (p.role === "owner" && r.house_name === p.house) || (p.role === "technician" && r.technician_id === p.technician_id);
const ended = (r) => ["CONFIRMED", "DECLINED"].includes(r.work);
const long = (s, low) => typeof s === "string" && s.trim().length >= low && s.trim().length <= 500;

function api(db, { method, path, role: who, body = {} }) {
  const [, , id, part] = path.split("/"), p = PEOPLE[who], write = method === "POST";
  const op = path === "/technicians" ? "listTechnicians" : !id ? (write ? "createReport" : "listReports") : !part ? "getReport" : { photo: "getReportPhoto", assign: "assignTechnician", decision: "decideCost", start: "startRepair", finish: "finishRepair", confirm: "confirmRepair", decline: "declineRepair" }[part];
  const ok = (value, status = 200) => ({ status, op, body: structuredClone(value) }), no = (status, code) => ({ status, op, body: { code } });
  if (!p) return no(401, "UNAUTHENTICATED");
  const needs = { listTechnicians: "manager", createReport: "tenant", assignTechnician: "manager", decideCost: "owner", startRepair: "technician", finishRepair: "technician", confirmRepair: "tenant", declineRepair: "manager" }[op];
  if (needs && p.role !== needs) return no(403, "FORBIDDEN");
  if (op === "createReport" && body.photo?.size > 1000000) return no(413, "PHOTO_TOO_LARGE");
  const valid = { createReport: () => long(body.description, 10) && body.photo, assignTechnician: () => Number.isInteger(body.estimate) && body.estimate >= 0 && body.estimate <= 100000000 && long(body.technician_id, 1), decideCost: () => (body.decision === "APPROVE" && body.reason === null) || (body.decision === "REJECT" && long(body.reason, 3)), startRepair: () => true, finishRepair: () => long(body.note, 3), confirmRepair: () => (body.result === "FIXED" && body.note === null) || (body.result === "NOT_FIXED" && long(body.note, 3)), declineRepair: () => long(body.reason, 3) }[op];
  if (valid && !valid()) return no(422, "INVALID_INPUT");
  if (op === "listTechnicians") return ok({ technicians: TECHNICIANS });
  if (op === "listReports") { const mine = Object.values(db.reports).filter((r) => sees(p, r)).sort((a, b) => ended(a) - ended(b) || b.id - a.id); return ok({ total: mine.length, reports: mine.slice(0, 50) }); }
  if (op === "createReport") {
    const key = `${who} ${body.request_key}`, content = JSON.stringify([body.description.trim(), body.photo]), known = db.keys[key];
    if (known) return known.content === content ? ok(db.reports[known.id]) : no(409, "KEY_REUSED");
    const n = Math.max(100, ...Object.keys(db.reports)) + 1;
    db.reports[n] = report({ id: n, house_name: p.house, room: p.room, reporter_name: p.name, description: body.description.trim() });
    db.keys[key] = { id: n, content };
    return ok(db.reports[n], 201);
  }
  const r = db.reports[id];
  if (!r || !sees(p, r)) return no(404, "NOT_FOUND");
  if (op === "getReport") return ok(r);
  if (op === "getReportPhoto") return ok({ media_type: "image/png", data: "" });
  if (body.version !== r.version) return no(409, "STALE_VERSION");
  if (!{ assignTechnician: ["REPORTED", "ASSIGNED"].includes(r.work), decideCost: r.approval === "PENDING", startRepair: r.work === "ASSIGNED", finishRepair: r.work === "IN_PROGRESS", confirmRepair: r.work === "DONE", declineRepair: r.work === "ASSIGNED" && r.approval === "REJECTED" }[op]) return no(409, "INVALID_STATE");
  if (op === "startRepair" && ["PENDING", "REJECTED"].includes(r.approval)) return no(409, "APPROVAL_REQUIRED");
  const t = TECHNICIANS.find((x) => x.id === body.technician_id);
  if (op === "assignTechnician" && !t) return no(422, "UNKNOWN_TECHNICIAN");
  Object.assign(r, {
    assignTechnician: () => ({ work: "ASSIGNED", approval: body.estimate > LIMIT ? "PENDING" : "NOT_REQUIRED", technician_id: t.id, technician_name: t.name, estimate: body.estimate, reject_reason: null }),
    decideCost: () => (body.decision === "APPROVE" ? { approval: "APPROVED" } : { approval: "REJECTED", reject_reason: body.reason.trim() }),
    startRepair: () => ({ work: "IN_PROGRESS" }), finishRepair: () => ({ work: "DONE", finish_note: body.note.trim(), reopen_note: null }),
    confirmRepair: () => (body.result === "FIXED" ? { work: "CONFIRMED" } : { work: "ASSIGNED", reopen_note: body.note.trim() }),
    declineRepair: () => ({ work: "DECLINED", decline_reason: body.reason.trim() }),
  }[op](), { version: r.version + 1 });
  return ok(r);
}
const ask = (who, path, body) => ({ method: body ? "POST" : "GET", path, role: who, ...(body ? { body } : {}) });

/* Tes dari spec/TESTS.md yang bisa dijalankan di halaman, masing-masing dari data baru. Sisanya ada di spec/provider-cases.json. */
const PENDING = () => report({ ...ANTON, work: "ASSIGNED", approval: "PENDING", estimate: 750000, version: 2 });
const REJECTED = { ...ANTON, work: "ASSIGNED", approval: "REJECTED", estimate: 750000, reject_reason: "Terlalu mahal", description: "Pintu lemari lepas dari engsel", version: 3 };
const is = (a, status, code) => a.status === status && a.body.code === code;
const TESTS = {
  "TC-02": () => { const db = seed(), b = { request_key: "k", description: "Keran bocor terus", photo: { size: 9 } }; return is(api(db, ask("rani", "/reports", b)), 201) && is(api(db, ask("rani", "/reports", b)), 200) && Object.keys(db.reports).length === 1; },
  "TC-04": () => { const db = seed(report()); return api(db, ask("sari", "/reports/101/assign", { version: 1, technician_id: "tek-anton", estimate: 500000 })).body.approval === "NOT_REQUIRED" && is(api(db, ask("anton", "/reports/101/start", { version: 2 })), 200); },
  "TC-05": () => { const db = seed(report()); return api(db, ask("sari", "/reports/101/assign", { version: 1, technician_id: "tek-anton", estimate: 500001 })).body.approval === "PENDING" && is(api(db, ask("anton", "/reports/101/start", { version: 2 })), 409, "APPROVAL_REQUIRED"); },
  "TC-06": () => { const db = seed(PENDING()), b = { version: 2, decision: "APPROVE", reason: null }; return api(db, ask("wati", "/reports/101/decision", b)).body.approval === "APPROVED" && is(api(db, ask("wati", "/reports/101/decision", b)), 409, "STALE_VERSION"); },
  "TC-08": () => { const db = seed(PENDING()), b = { version: 2, decision: "APPROVE", reason: null }; return is(api(db, ask("sari", "/reports/101/decision", b)), 403, "FORBIDDEN") && is(api(db, ask("hadi", "/reports/101/decision", b)), 404, "NOT_FOUND") && db.reports[101].approval === "PENDING"; },
  "TC-11": () => { const db = seed(report({ ...ANTON, work: "DONE", version: 4 })); const a = api(db, ask("rani", "/reports/101/confirm", { version: 4, result: "NOT_FIXED", note: "Masih menetes" })).body; return a.work === "ASSIGNED" && a.technician_id === "tek-anton"; },
  "TC-12": () => { const db = seed(PENDING(), other()); return Object.entries({ rani: 1, joko: 1, sari: 2, wati: 1, hadi: 1, anton: 1, budi: 0 }).every(([w, n]) => api(db, ask(w, "/reports")).body.total === n); },
  "TC-22": () => { const db = seed(report(REJECTED)), b = (version) => ({ version, reason: "Lemari diganti saat kontrak baru" }); return api(db, ask("sari", "/reports/101/decline", b(3))).body.work === "DECLINED" && api(db, ask("rani", "/reports")).body.reports[0].decline_reason === b().reason && is(api(db, ask("sari", "/reports/101/decline", b(4))), 409, "INVALID_STATE"); },
  "TC-23": () => { const db = seed(PENDING()), b = { version: 2, reason: "Lemari diganti saat kontrak baru" }; return is(api(db, ask("sari", "/reports/101/decline", b)), 409, "INVALID_STATE") && is(api(db, ask("wati", "/reports/101/decline", b)), 403, "FORBIDDEN"); },
};
const runTests = () => Object.entries(TESTS).map(([id, run]) => ({ id, pass: run() === true }));
