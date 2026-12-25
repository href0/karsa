/* Specification files generated from the same data as the canvas. Committed copies live in ../spec. */
const mdTable = (head, rows) => [`| ${head.join(" | ")} |`, `|${head.map(() => "---").join("|")}|`, ...rows.map((r) => `| ${r.join(" | ")} |`)].join("\n");

function openapi() {
  const ref = (n) => ({ $ref: "#/components/schemas/" + n }), json = (n, ex) => ({ "application/json": { schema: ref(n), ...(ex === undefined ? {} : { example: ex }) } });
  const uang = { type: "integer", minimum: 0, maximum: 100000000 }, tanggal = { type: "string", format: "date" };
  const OUT = { getAvailability: "Availability", listBookings: "BookingList" }, IN = { createBooking: "BookingInput", recordPayment: "Payment", handOver: "Handover", returnGear: "Empty", settleDeposit: "Settlement" };
  const paths = {};
  for (const [id, o] of Object.entries(OPS)) {
    const okEx = runEx(EX[id][0]), fail = { 403: ["FORBIDDEN", ...(id === "settleDeposit" ? ["OWNER_APPROVAL_REQUIRED"] : [])], ...(o.m === "POST" ? { 400: ["INVALID_REQUEST"] } : {}), ...o.err };
    const params = [];
    if (o.p.includes("{code}")) params.push({ name: "code", in: "path", required: true, schema: { type: "string", pattern: "^L-[0-9]{4}$" }, example: "L-0398" });
    if (o.m === "GET") for (const n of ["from", "to"]) params.push({ name: n, in: "query", required: true, schema: tanggal });
    if (o.m === "POST") params.push({ name: "Idempotency-Key", in: "header", required: true, description: "Kunci sama dan isi sama mengembalikan jawaban yang sama.", schema: { type: "string", maxLength: 200 } });
    (paths[o.p] ||= {})[o.m.toLowerCase()] = {
      operationId: id, summary: o.t, description: "Peran yang boleh: " + ALLOW[id].join(", ") + ".", parameters: params,
      ...(IN[id] ? { requestBody: { required: true, content: json(IN[id], EX[id][0].req.body) } } : {}),
      responses: {
        [okEx.status]: { description: "Berhasil", content: json(OUT[id] || "Booking", okEx.body) },
        ...Object.fromEntries(Object.entries(fail).map(([s, codes]) => [s, { description: codes.join(", "), content: json("Error", { code: codes[0] }) }])),
      },
    };
  }
  const gear = { type: "string", enum: GEAR.map((g) => g.id) }, obj = (properties, optional = []) => ({ type: "object", additionalProperties: false, required: Object.keys(properties).filter((k) => !optional.includes(k)), properties });
  return {
    openapi: "3.0.3",
    info: { title: "Lereng, sewa alat gunung", version: "0.1.0", description: "Blueprint. Uang dalam rupiah bulat. Tanggal kalender di zona Asia/Jakarta." },
    servers: [{ url: "http://127.0.0.1:4010", description: "Server tiruan lokal" }],
    security: [{ session: [] }],
    paths,
    components: {
      securitySchemes: { session: { type: "http", scheme: "bearer", description: "Peran dibaca dari sesi di server, tidak pernah dari klien." } },
      schemas: {
        Booking: obj({
          code: { type: "string" }, renter: { type: "string", maxLength: 80 }, from: tanggal, to: tanggal, nights: { type: "integer", minimum: 1, maximum: 14 }, units: { type: "array", items: { type: "string", enum: UNITS } },
          goods: { type: "string", enum: ["BOOKED", "OUT", "RETURNED"] }, deposit: { type: "string", enum: ["NONE", "HELD", "SETTLED"] }, rent: uang, deposit_amount: uang,
          returned_on: { ...tanggal, nullable: true }, late_days: { type: "integer", minimum: 0 }, late_fee: uang, damage_fee: uang, refund: { ...uang, nullable: true }, outstanding: uang,
        }),
        BookingInput: obj({ renter: { type: "string", minLength: 1, maxLength: 80 }, from: tanggal, to: tanggal, items: { type: "array", minItems: 1, items: obj({ gear, qty: { type: "integer", minimum: 1 } }) } }),
        BookingList: obj({ today: tanggal, bookings: { type: "array", items: ref("Booking") } }),
        Availability: obj({ from: tanggal, to: tanggal, gear: { type: "array", items: obj({ gear, rate: uang, available: { type: "integer", minimum: 0 } }) } }),
        Payment: obj({ method: { type: "string", enum: ["CASH"] }, received: uang }),
        Handover: obj({ units: { type: "array", items: { type: "string", enum: UNITS } } }),
        Empty: { type: "object", additionalProperties: false },
        Settlement: obj({ damage_fee: { type: "integer", minimum: 0, maximum: 10000000 } }),
        Error: obj({ code: { type: "string", enum: Object.keys(ERR) }, short: { type: "array", items: obj({ gear, requested: { type: "integer" }, available: { type: "integer" } }) }, due: uang, limit: uang }, ["short", "due", "limit"]),
      },
    },
  };
}
function yaml(v, ind = "") {
  const str = (s) => (typeof s !== "string" ? String(s) : /^[A-Za-z_][\w ,./{}-]*[\w})]$/.test(s) && !/^(true|false|null|yes|no|on|off)$/i.test(s) ? s : JSON.stringify(s));
  const key = (k) => (/^\d+$/.test(k) ? `"${k}"` : k);
  if (Studio.flat(v)) return str(v);
  if (Array.isArray(v)) return v.length ? (v.every(Studio.flat) ? `[${v.map(str).join(", ")}]` : v.map((x) => `\n${ind}- ${yaml(x, ind + "  ").replace(/^\n\s*/, "")}`).join("")) : "[]";
  const ent = Object.entries(v).filter(([, x]) => x !== undefined);
  return ent.length ? ent.map(([k, x]) => { const y = yaml(x, ind + "  "); return `\n${ind}${key(k)}:${y.startsWith("\n") ? "" : " "}${y}`; }).join("") : "{}";
}
const tokensJson = () => ({ color: Object.fromEntries(Object.entries(TOKENS.color).map(([k, c]) => [k, { light: tokVal(k, 0), dark: tokVal(k, 1), role: c.role }])), dimension: Object.fromEntries(Object.entries(TOKENS.dimension).map(([k, x]) => [k, { value: tokVal(k), unit: "px", role: x.role }])), font: { text: "Barlow", board: "Barlow Semi Condensed" } });
const FILES = {
  "PRD.md": () => `# Lereng, sewa alat gunung · revisi 1\n\n## Hasil\n\nKonter hanya menjanjikan alat jika unitnya benar-benar ada pada tanggal itu.\n\n- Pelaku: penyewa, petugas konter, pemilik\n- Cara sekarang: buku catatan dan chat (asumsi, belum diwawancara)\n- Rugi bila gagal: dua rombongan dijanjikan tenda yang sama\n- Berhasil jika: tidak ada janji ganda selama 4 minggu uji coba. Angka sekarang belum diukur\n\n## Lingkup\n\nTermasuk: cek ketersediaan, pesan, serah terima, pengembalian, jaminan.\nTidak termasuk: pembayaran online, antar-jemput, banyak cabang, harga musiman.\n\n${mdTable(["ID", "Pelaku", "Kebutuhan", "Aturan", "Contoh", "Bila gagal"], REQS.map((r) => [r.id, r.who, r.t, impact(r.id).br.join(", "), r.ok, r.no]))}\n\n## Keputusan terbuka\n\n${mdTable(["Pertanyaan", "Sementara", "Diputuskan", "Berdampak ke"], OPEN.map((o) => [o.q, o.a, o.o, o.ids.join(", ")]))}\n`,
  "DOMAIN.md": () => `# Aturan dan status\n\nDua status yang tidak saling mengubah:\n\n- Alat: BOOKED → OUT → RETURNED\n- Uang: NONE → HELD → SETTLED\n\nSyarat silang: handOver perlu HELD. settleDeposit perlu RETURNED.\n\n## Aturan\n\n${RULES.map((r) => `- ${r.id} · ${r.n}. ${r.t}`).join("\n")}\n\n## Izin\n\n${mdTable(["Perintah", ...ALL], Object.keys(OPS).map((o) => [o, ...ALL.map((r) => (!ALLOW[o].includes(r) ? "tidak" : o === "settleDeposit" && r === "petugas" ? "≤ Rp100.000" : "boleh"))]))}\n`,
  "DESIGN.md": () => `# Tampilan\n\nArah terpilih (sementara): papan jadwal. Pembanding: daftar pesanan.\n\n${mdTable(["Layar", "Nama", "Pelaku", "Tugas", "Jalan keluar"], Object.entries(SCREENS).map(([id, s]) => [id, s.n, s.who, s.job, s.back]))}\n\n## Komponen\n\n${mdTable(["ID", "Nama", "Kelompok", "Varian", "Ukuran", "Keadaan", "Aturan pakai"], Object.entries(CMP).map(([id, c]) => [id, c.title, c.family, ...[c.variants, c.sizes].map((l) => l?.map((x) => x[1]).join(", ") || "–"), c.states.join(", "), c.lead]))}\n\nNilai warna dan ukuran ada di tokens.json.\n\n## Sumber desain\n\n${mdTable(["Sumber", "Diperiksa (UTC)", "Kueri", "Dipakai", "Ditolak", "Status", "Terdampak"], DESIGN_SOURCES)}\n`,
  "tokens.json": () => JSON.stringify(tokensJson(), null, 2) + "\n",
  "openapi.yaml": () => yaml(openapi()).trimStart() + "\n",
  "TRACEABILITY.md": () => `# Jejak\n\n${mdTable(["Kebutuhan", "Aturan", "Layar", "Operasi", "Tes"], TRACE.map((r) => r.map((c) => [].concat(c).join(", "))))}\n`,
  "TESTS.md": () => `# Tes penerimaan\n\nSetiap tes mulai dari data awal yang baru. Hasil terakhir terhadap server tiruan:\n\n${mdTable(["ID", "Skenario", "Hasil"], TESTS.map((t, i) => [t.id, t.t, RESULT[i].pass ? "lolos" : "gagal"]))}\n\nBelum dibuktikan: permintaan bersamaan di database sungguhan, login asli, pembaca layar.\n`,
  "HANDOFF.md": () => `# Serah terima kerja\n\n- Revisi: 1, status usulan\n- Kontrak: openapi.yaml 0.1.0, hanya Backend yang mengubah\n- Langkah berikutnya: putuskan ${OPEN.length} pertanyaan terbuka di PRD.md\n\n${mdTable(["Jalur", "Memegang", "Bahan", "Tugas pertama", "Selesai jika"], LANES.map((l) => [l.n, l.own, l.use.join(", "), l.first, l.done]))}\n\n## Titik temu\n\nSkenario rebutan tenda terakhir dijalankan ke server tiruan dan server asli dengan hasil yang sama.\n`,
};
