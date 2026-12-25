/* Hands Lereng over to the shared studio. The format is described in studio/README.md. */
const call = (e) => { const r = runEx(e); return { as: ROLE[e.req.role].toLowerCase(), line: reqLine(e.req), body: e.req.body, status: r.status, reply: r.body, why: ERR[r.body.code] }; };
Studio.define({
  lang: "id", name: "Lereng", tagline: "Sewa alat gunung, revisi 1", scope: ".lr", paper: ["surface.page", "text.default"],
  about: `Contoh hasil ${Studio.tool.name}. Toko, nama, dan angka fiktif. Server tiruan berjalan di halaman ini.`,
  hint: "Coba “jaminan”, “BR-02”, atau “tombol”.",
  tokens: TOKENS,
  items: Object.fromEntries([
    ...REQS.map((r) => [r.id, { kind: "req", title: r.t, lead: r.who, fields: [["Contoh", r.ok], ["Bila gagal", r.no]] }]),
    ...RULES.map((r) => [r.id, { kind: "br", title: r.n, lead: r.t, search: r.t }]),
    ...TESTS.map((r) => [r.id, { kind: "tc", title: r.t, lead: "Tes penerimaan, dijalankan dari data awal yang baru." }]),
    ...Object.entries(SCREENS).map(([id, s]) => [id, { kind: "scr", title: s.n, lead: s.job, fields: [["Pelaku", s.who], ["Jalan keluar bila gagal", s.back]] }]),
    ...Object.entries(OPS).map(([id, o]) => [id, { kind: "op", title: id, lead: o.t, live: true, examples: EX[id].map((e) => ({ title: e.t, run: () => call(e) })) }]),
  ]),
  trace: TRACE.map((row) => row.flat()),
  decisions: OPEN.map((o) => ({ question: o.q, until: o.a, affects: o.ids })),
  tests: { results: () => RESULT, rerun: () => { RESULT = runTests(); } },
  components: CMP, boards: BOARDS, sections: SECS, bands: BANDS, flow: FLOW, files: FILES, prototype: PROTOTYPE,
  opened: ["penyewa", "konter"], first: "scr-01",
  home: (rect, narrow) => (narrow ? rect["scr-01"] : { x: rect["scr-01"].x - 70, y: rect.konter.y - 60, w: 1800, h: 1500 }),
});
