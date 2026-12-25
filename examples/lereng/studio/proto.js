/* Prototype: what the phone and the counter do. Both talk to one mock. The studio owns the stage, the log and the retry key. */
let P = null; // set by the studio whenever a scenario starts
const { say, send, record } = Studio;
const my = () => P.db.bookings.find((b) => b.code === P.mine);
const logged = (f) => P.log.some(f);
const pull = (quiet) => { const req = get(P.c.role, "/bookings" + span(P.db)), res = api(P.db, req); if (!quiet) record("c", req, res); P.c.list = res.body.bookings; P.c.today = P.db.today; };
function look(dev, from, to, quiet) { const req = get(dev === "c" ? P.c.role : "penyewa", `/availability?from=${from}&to=${to}`), res = api(P.db, req); if (!quiet) record(dev, req, res); return Object.fromEntries(res.body.gear.map((g) => [g.gear, g.available])); }
const digits = (s) => parseInt(String(s).replace(/\D/g, "").slice(0, 8) || "0", 10);
const clean = (c) => Object.assign(c, { ticks: {}, pay: "", dmg: "", err: null, note: null });
const first = (c) => { const l = c.tab === "serah" ? outList(c) : c.tab === "kembali" ? backList(c) : []; if (c.tab !== "papan" && !l.some((b) => b.code === c.sel)) c.sel = l[0]?.code || ""; };

const THEN = {
  book(x) {
    const r = P.r;
    if (x.status === 201) { r.err = null; r.booking = x.body; r.step = "tiket"; P.mine = x.body.code; pull(); say(`Pesanan ${x.body.code} tersimpan.`); }
    else if (x.body.code === "UNIT_UNAVAILABLE") {
      r.err = x.body; r.step = "bentrok"; r.alt = null;
      for (let k = 1; k <= 7 && !r.alt; k++) { const from = iso(day(r.from) + k), to = iso(day(r.to) + k), av = look("r", from, to); if (GEAR.every((g) => (r.items[g.id] || 0) <= av[g.id])) r.alt = { from, to }; }
    } else r.err = x.body;
  },
  save(x) { const c = P.c; if (x.status === 201) { c.draft = null; c.err = null; pull(); c.sel = x.body.code; say(`Penyewaan ${x.body.code} tersimpan.`); } else { c.err = x.body; if (x.status) c.avail = look("c", c.draft.from, c.draft.to); } },
  step(x) { const c = P.c; if (x.status === 200) { c.err = null; pull(); if (P.r.booking?.code === x.body.code) P.r.booking = x.body; if (x.op !== "recordPayment") Object.assign(c, { dmg: x.op === "settleDeposit" ? c.dmg : "", pay: "" }); say("Tercatat."); } else c.err = x.body; },
};
const send1 = (kind, path, body, busy) => { P.c.busy = busy; P.c.err = null; send("c", { role: P.c.role, method: "POST", path: `/bookings/${P.c.sel}/${path}`, body }, kind); };

function pickDate(s, d, dev) {
  if (!s.from || s.to || day(d) <= day(s.from)) { s.from = d; s.to = null; return; }
  s.to = d;
  const av = look(dev, s.from, s.to);
  (dev === "c" ? P.c : P.r).avail = av;
}
function act(dev, a, v) {
  const c = P.c, r = P.r, d = dev === "c" ? c.draft : r;
  if (P[dev].busy) return;
  const both = {
    date: () => { pickDate(d, v, dev); P[dev].err = null; },
    more: () => { d.items[v] = (d.items[v] || 0) + 1; P[dev].err = null; }, less: () => { d.items[v] = Math.max(0, (d.items[v] || 0) - 1); P[dev].err = null; },
    retry: () => { const l = P.last; P[l.dev].busy = { book: "book", save: "save" }[l.then] || l.busy || "hand"; P[l.dev].err = null; send(l.dev, l.req, l.then); },
    reload: () => { P[dev].err = null; if (dev === "c") { pull(); first(c); } else if (r.from && r.to) r.avail = look("r", r.from, r.to); },
  };
  const one = dev === "c" ? {
    tab: () => { c.tab = v; c.draft = null; if (v === "papan") c.sel = ""; clean(c); pull(true); first(c); },
    open: () => { c.sel = c.sel === v && !c.draft ? "" : v; c.draft = null; clean(c); },
    pick: () => { c.sel = v; clean(c); }, goto: () => { c.tab = v; clean(c); },
    new: () => { c.sel = ""; clean(c); c.draft = { renter: "", from: null, to: null, items: {} }; c.avail = {}; },
    close: () => { c.draft = null; c.sel = ""; c.err = null; },
    save: () => { c.busy = "save"; c.err = null; send("c", { role: c.role, method: "POST", path: "/bookings", body: { renter: d.renter.trim(), from: d.from, to: d.to, items: toItems(d.items) } }, "save"); },
    tick: () => { c.ticks[v] = c.ticks[v] ? 0 : 1; }, exact: () => { c.pay = v; c.err = null; }, dmg: () => { c.dmg = v; c.err = null; },
    paid: () => send1("step", "payment", { method: "CASH", received: digits(c.pay) }, "paid"), hand: () => send1("step", "handover", { units: byCode(c, c.sel).units.filter((u) => c.ticks[u]) }, "hand"),
    back: () => send1("step", "return", {}, "back"), settle: () => send1("step", "settlement", { damage_fee: digits(c.dmg) }, "settle"),
    role: () => { c.role = v; c.err = null; pull(true); say(`Konter sekarang dipakai ${ROLE[v].toLowerCase()}.`); },
  } : {
    next: () => { r.step = "rincian"; r.err = null; }, prev: () => { r.step = "pilih"; r.err = null; r.avail = look("r", r.from, r.to); },
    book: () => { r.busy = "book"; r.err = null; send("r", { role: "penyewa", method: "POST", path: "/bookings", body: { renter: r.name.trim(), from: r.from, to: r.to, items: toItems(r.items) } }, "book"); },
    alt: () => { Object.assign(r, r.alt, { step: "rincian", err: null, alt: null }); }, drop: () => { r.err.short.forEach((s) => (r.items[s.gear] = s.available)); Object.assign(r, { step: "rincian", err: null, alt: null }); },
    again: () => { Object.assign(r, { step: "pilih", items: {}, booking: null, from: null, to: null, avail: {} }); },
  };
  (one[a] || both[a])?.();
  Studio.draw();
}
function typed(dev, k, v) {
  const c = P.c;
  if (k === "name") P.r.name = v; else if (k === "renter") c.draft.renter = v; else if (k === "q") c.q = v; else { c[k] = v.replace(/\D/g, "").slice(0, 8); c.err = null; }
  Studio.draw();
}

/* Simulated business day */
function jump(n) {
  P.db.today = iso(n);
  pull(true); first(P.c);
  const r = P.r; r.today = P.db.today;
  if (r.from && day(r.from) < n && r.step !== "tiket") Object.assign(r, { step: "pilih", from: null, to: null, avail: {}, err: null });
  say(`Hari simulasi sekarang ${fDay(P.db.today)}.`);
  Studio.draw();
}
const HELP = {
  konter: () => { P.dev = "c"; act("c", "save"); },
  ambil: () => { P.dev = "c"; Object.assign(clean(P.c), { tab: "serah", sel: P.mine, draft: null }); jump(day(my().from)); },
  kembali: () => { P.dev = "c"; Object.assign(clean(P.c), { tab: "kembali", sel: P.mine }); jump(day(my().to)); },
  papan: () => { P.dev = "c"; Object.assign(clean(P.c), { tab: "papan", sel: P.mine, draft: null }); P.seen = true; Studio.draw(); },
};
const SCENES = {
  rebutan: { title: "Rebutan tenda terakhir", text: "Dua orang mengincar satu tenda untuk tanggal yang sama. Hanya satu yang boleh tersimpan.",
    make: () => { const db = seed(); return world("r", db, { draft: draftOf(GALIH), avail: stock(db, "petugas", GALIH.from, GALIH.to) }, { step: "rincian" }); },
    steps: [
      { on: "r", text: "Laras siap memesan tenda terakhir untuk 26–28 Des", done: () => true },
      { on: "c", text: "Konter lebih dulu menyimpan tenda itu untuk Galih", done: () => logged((l) => l.dev === "c" && l.op === "createBooking" && l.status === 201), help: "konter", label: "Simpan dari konter" },
      { on: "r", text: "Laras menekan Pesan sekarang dan ditolak", done: () => logged((l) => l.dev === "r" && l.status === 409) },
      { on: "r", text: "Laras memilih tanggal pengganti, lalu memesan", done: () => !!P.mine },
    ] },
  penuh: { title: "Satu sewa sampai selesai", text: "Ikuti satu pesanan dari ponsel penyewa sampai jaminannya kembali.",
    make: () => world("r", seed()),
    steps: [
      { on: "r", text: "Laras memilih alat dan memesan", done: () => !!P.mine },
      { on: "c", text: "Hari berganti ke hari ambil", done: () => day(P.db.today) >= day(my().from), help: "ambil", label: "Majukan ke hari ambil" },
      { on: "c", text: "Petugas menerima sewa dan jaminan", done: () => my().deposit !== "NONE" },
      { on: "c", text: "Petugas mencentang unit dan menyerahkan alat", done: () => my().goods !== "BOOKED" },
      { on: "c", text: "Hari kembali tiba, alat dicatat kembali", done: () => my().goods === "RETURNED", help: "kembali", label: "Majukan ke hari kembali" },
      { on: "c", text: "Sisa jaminan dikembalikan", done: () => my().deposit === "SETTLED" },
    ] },
  potongan: { title: "Potongan perlu pemilik", text: "Petugas mencoba memotong lebih dari batasnya. Jaminan tidak boleh berubah sampai pemilik masuk.",
    make: () => { const s = world("c", seed(), { tab: "kembali", sel: "L-0398" }); return s; },
    steps: [
      { on: "c", text: "Catat alat Dimas kembali, terlambat 1 hari", done: () => logged((l) => l.op === "returnGear" && l.status === 200) },
      { on: "c", text: "Potong Rp150.000 sebagai petugas dan ditolak", done: () => logged((l) => l.res?.code === "OWNER_APPROVAL_REQUIRED") },
      { on: "c", text: "Masuk sebagai pemilik, lalu kembalikan sisanya", done: () => logged((l) => l.op === "settleDeposit" && l.status === 200) },
    ] },
  putus: { title: "Jawaban server hilang", text: "Pesanan sudah tersimpan, tetapi ponsel tidak menerima jawabannya. Mencoba lagi tidak boleh menggandakan.",
    make: () => ({ ...world("r", seed(), {}, { step: "rincian" }), drop: true }),
    steps: [
      { on: "r", text: "Laras memesan, jawabannya hilang di jalan", done: () => logged((l) => l.status === 0) },
      { on: "r", text: "Laras menekan Coba lagi", done: () => !!P.mine },
      { on: "c", text: "Papan konter hanya berisi satu pesanan Laras", done: () => P.seen && P.dev === "c", help: "papan", label: "Periksa papan konter" },
    ] },
};

const simulated = () => `<div><span>Hari ini ${fDay(P.db.today)}</span>${Studio.kb("Majukan 1 hari", "fast-forward", "nextday", "ln")}</div><div><span>Konter dipakai</span><div class="k-seg" role="group" aria-label="Peran konter">${STAFF.map((r) => `<button type="button" class="k-b${P.c.role === r ? " on" : ""}" data-k="role:${r}" aria-pressed="${P.c.role === r}">${ROLE[r]}</button>`).join("")}</div></div>`;
const PROTOTYPE = {
  first: "rebutan",
  devices: {
    r: { width: 390, height: 844, phone: true, name: "Ponsel", tab: "Ponsel penyewa", use: "Pakai ponsel penyewa", open: "Buka ponsel", user: () => "Laras", html: (p) => vPhone(p.r) },
    c: { width: 1280, height: 800, name: "Konter", use: "Pakai layar konter", open: "Buka konter", user: (p) => `${STAFFER[p.c.role][1]}, ${ROLE[p.c.role].toLowerCase()}`, log: (l) => ROLE[l.role].toLowerCase(), html: (p) => vCounter(p.c) },
  },
  scenes: SCENES, help: HELP, controls: simulated, api, then: THEN,
  begin: (state) => { P = state; },
  from: (id) => FX[id],
  act, input: typed,
  escape: (dev) => { if (dev === "c" && (P.c.draft || P.c.sel) && P.c.tab === "papan") act("c", "close"); },
  commands: { role: (v) => act("c", "role", v), nextday: () => jump(day(P.db.today) + 1) },
};
