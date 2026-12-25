/* ---------- Prototype: two clients, one mock ---------- */
const LAG = 420;
const my = () => P.db.bookings.find((b) => b.code === P.mine);
const logged = (f) => P.log.some(f);
function record(dev, req, res, lost) { P.log.unshift({ n: ++P.n, dev, role: req.role, method: req.method, path: req.path, req: req.body, op: res.op, status: lost ? 0 : res.status, res: res.body }); P.log.length = Math.min(P.log.length, 40); }
/* A retry reuses its idempotency key until a response actually arrives. */
function send(dev, req, then) {
  const sig = JSON.stringify([req.role, req.path, req.body]);
  req.key = P.keys[sig] ||= `k-${dev}-${++P.n}`;
  const lost = P.drop; P.drop = false; P.last = { dev, req, then };
  const res = api(P.db, req);
  record(dev, req, res, lost);
  const now = P;
  drawPlay();
  setTimeout(() => {
    if (P !== now) return;
    if (!lost) delete P.keys[sig];
    P[dev].busy = "";
    THEN[then](lost ? { status: 0, body: { code: "OFFLINE" } } : res, req);
    drawPlay();
  }, LAG);
}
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
  drawPlay();
}
const stage = $("stage");
stage.addEventListener("click", (e) => { const n = e.target.closest("[data-act]"), dv = e.target.closest(".k-dev"); if (!n || !dv || n.disabled) return; const m = n.dataset.act.match(/^([a-z]+):?(.*)$/s); act(dv.dataset.dev, m[1], m[2]); });
stage.addEventListener("input", (e) => {
  const k = e.target.dataset.in, dv = e.target.closest(".k-dev"); if (!k || !dv) return;
  const v = e.target.value, c = P.c;
  if (k === "name") P.r.name = v; else if (k === "renter") c.draft.renter = v; else if (k === "q") c.q = v; else { c[k] = v.replace(/\D/g, "").slice(0, 8); c.err = null; }
  drawPlay();
});
stage.addEventListener("keydown", (e) => { if (e.key === "Escape" && e.target.closest('.k-dev[data-dev="c"]') && (P.c.draft || P.c.sel) && P.c.tab === "papan") act("c", "close"); });

/* Simulated business day */
function jump(n) {
  P.db.today = iso(n);
  pull(true); first(P.c);
  const r = P.r; r.today = P.db.today;
  if (r.from && day(r.from) < n && r.step !== "tiket") Object.assign(r, { step: "pilih", from: null, to: null, avail: {}, err: null });
  say(`Hari simulasi sekarang ${fDay(P.db.today)}.`);
  drawPlay();
}
const HELP = {
  konter: () => { P.dev = "c"; act("c", "save"); },
  ambil: () => { P.dev = "c"; Object.assign(clean(P.c), { tab: "serah", sel: P.mine, draft: null }); jump(day(my().from)); },
  kembali: () => { P.dev = "c"; Object.assign(clean(P.c), { tab: "kembali", sel: P.mine }); jump(day(my().to)); },
  papan: () => { P.dev = "c"; Object.assign(clean(P.c), { tab: "papan", sel: P.mine, draft: null }); P.seen = true; drawPlay(); },
};
const SCENES = {
  rebutan: { n: "Rebutan tenda terakhir", t: "Dua orang mengincar satu tenda untuk tanggal yang sama. Hanya satu yang boleh tersimpan.",
    make: () => { const db = seed(); return world("r", db, { draft: draftOf(GALIH), avail: stock(db, "petugas", GALIH.from, GALIH.to) }, { step: "rincian" }); },
    steps: [["r", "Laras siap memesan tenda terakhir untuk 26–28 Des", () => true], ["c", "Konter lebih dulu menyimpan tenda itu untuk Galih", () => logged((l) => l.dev === "c" && l.op === "createBooking" && l.status === 201), "konter", "Simpan dari konter"], ["r", "Laras menekan Pesan sekarang dan ditolak", () => logged((l) => l.dev === "r" && l.status === 409)], ["r", "Laras memilih tanggal pengganti, lalu memesan", () => !!P.mine]] },
  penuh: { n: "Satu sewa sampai selesai", t: "Ikuti satu pesanan dari ponsel penyewa sampai jaminannya kembali.",
    make: () => world("r", seed()),
    steps: [["r", "Laras memilih alat dan memesan", () => !!P.mine], ["c", "Hari berganti ke hari ambil", () => day(P.db.today) >= day(my().from), "ambil", "Majukan ke hari ambil"], ["c", "Petugas menerima sewa dan jaminan", () => my().deposit !== "NONE"], ["c", "Petugas mencentang unit dan menyerahkan alat", () => my().goods !== "BOOKED"], ["c", "Hari kembali tiba, alat dicatat kembali", () => my().goods === "RETURNED", "kembali", "Majukan ke hari kembali"], ["c", "Sisa jaminan dikembalikan", () => my().deposit === "SETTLED"]] },
  potongan: { n: "Potongan perlu pemilik", t: "Petugas mencoba memotong lebih dari batasnya. Jaminan tidak boleh berubah sampai pemilik masuk.",
    make: () => { const s = world("c", seed(), { tab: "kembali", sel: "L-0398" }); return s; },
    steps: [["c", "Catat alat Dimas kembali, terlambat 1 hari", () => logged((l) => l.op === "returnGear" && l.status === 200)], ["c", "Potong Rp150.000 sebagai petugas dan ditolak", () => logged((l) => l.res?.code === "OWNER_APPROVAL_REQUIRED")], ["c", "Masuk sebagai pemilik, lalu kembalikan sisanya", () => logged((l) => l.op === "settleDeposit" && l.status === 200)]] },
  putus: { n: "Jawaban server hilang", t: "Pesanan sudah tersimpan, tetapi ponsel tidak menerima jawabannya. Mencoba lagi tidak boleh menggandakan.",
    make: () => ({ ...world("r", seed(), {}, { step: "rincian" }), drop: true }),
    steps: [["r", "Laras memesan, jawabannya hilang di jalan", () => logged((l) => l.status === 0)], ["r", "Laras menekan Coba lagi", () => !!P.mine], ["c", "Papan konter hanya berisi satu pesanan Laras", () => P.seen && P.dev === "c", "papan", "Periksa papan konter"]] },
};
function startScene(k) {
  P = { log: [], keys: {}, n: 0, drop: false, mine: "", last: null, ...SCENES[k].make(), sc: k };
  if (S.mode !== "play") setMode("play"); else drawPlay();
}

/* Stage layout: the active device is large, the other one stays visible. */
function drawPlay() {
  if (S.mode !== "play") return;
  if (!stage.firstChild) stage.innerHTML = ["r", "c"].map((d) => `<div class="k-cap" data-cap="${d}"></div><div class="k-dev ${d}" data-dev="${d}"><div class="k-sh"></div><button type="button" class="k-sw" data-k="dev:${d}"></button></div>`).join("");
  const el = (d) => stage.querySelector(`.k-dev[data-dev="${d}"]`);
  put(el("c").firstChild, vCounter(P.c)); put(el("r").firstChild, vPhone(P.r));
  for (const d of ["r", "c"]) { el(d).classList.toggle("on", P.dev === d); el(d).firstChild.inert = P.dev !== d; el(d).lastChild.setAttribute("aria-label", d === "r" ? "Pakai ponsel penyewa" : "Pakai layar konter"); }
  placeDevs(); drawSide();
}
function placeDevs() {
  const tabs = document.querySelector(".k-tabs"), box = $("play"), w = box.clientWidth, h = box.clientHeight, thin = w < 760, on = P.dev, set = {};
  if (thin) {
    const H = h - 156, r = Math.min(1, (w - 44) / 390, H / 844), c = Math.max(0.6, Math.min(1, (w - 24) / 1280));
    set[on] = on === "r" ? [(w - 390 * r) / 2, 24, Math.max(r, 0.72)] : [12, 20, c];
    if (on === "r" && r < 0.72) set.r[0] = (w - 390 * 0.72) / 2;
  } else {
    const H = h - 104, g = 40, pr = on === "r" ? Math.min(1, H / 844) : Math.min(0.52, Math.max(0.36, (w * 0.17) / 390)), rest = w - 390 * pr - g * 3, pc = Math.min(rest / 1280, H / 800, 1.15);
    const total = 390 * pr + g + 1280 * pc, x = Math.max(g, (w - total) / 2);
    set.r = [x, 62 + (H - 844 * pr) / 2, pr]; set.c = [x + 390 * pr + g, 62 + (H - 800 * pc) / 2, pc];
  }
  let right = 0, low = 0;
  for (const d of ["r", "c"]) {
    const n = stage.querySelector(`.k-dev[data-dev="${d}"]`), cap = stage.querySelector(`[data-cap="${d}"]`), s = set[d];
    n.style.display = cap.style.display = s ? "" : "none"; if (!s) continue;
    n.style.transform = `translate(${s[0]}px,${s[1]}px) scale(${s[2]})`;
    cap.style.left = s[0] + "px"; cap.style.top = s[1] - (d === "r" ? 40 : 30) + "px"; cap.style.display = thin ? "none" : "";
    cap.innerHTML = d === "r" ? "<b>Ponsel</b> Laras" : `<b>Konter</b> ${STAFFER[P.c.role][1]}, ${ROLE[P.c.role].toLowerCase()}`;
    right = Math.max(right, s[0] + (d === "r" ? 390 : 1280) * s[2] + 12); low = Math.max(low, s[1] + (d === "r" ? 844 : 800) * s[2] + (thin ? 76 : 20));
  }
  stage.style.width = right > w ? right + "px" : ""; stage.style.height = low > h ? low + "px" : "";
  tabs.hidden = !thin;
  tabs.innerHTML = `<div class="k-seg" role="group" aria-label="Perangkat">${[["r", "Ponsel penyewa"], ["c", "Konter"]].map(([d, t]) => `<button type="button" class="k-b${P.dev === d ? " on" : ""}" data-k="dev:${d}" aria-pressed="${P.dev === d}">${t}</button>`).join("")}</div>`;
}
function drawSide() {
  const s = SCENES[P.sc]; let open = true;
  const list = s ? s.steps.map(([d, t, ok, help, label]) => { const done = open && !!ok(), now = open && !done; if (!done) open = false; return `<li class="${done ? "done" : now ? "now" : ""}"${now ? ' aria-current="step"' : ""}><div>${t}${now && help ? `<br>${kb(label, "", "help:" + help, "go")}` : now && P.dev !== d ? `<br>${kb(d === "r" ? "Buka ponsel" : "Buka konter", d === "r" ? "smartphone" : "monitor", "dev:" + d, "ln")}` : ""}</div></li>`; }).join("") : "";
  const scenes = Object.entries(SCENES).map(([k, x]) => (k === P.sc ? `<div><b>${x.n}</b><p>${x.t}</p><ol>${list}</ol></div>` : `<button type="button" data-k="sc:${k}">${x.n}${ic("play")}</button>`)).join("");
  const log = P.log.map((l) => `<details data-n="${l.n}"${openLog.has(l.n) ? " open" : ""}><summary data-t="log:${l.n}"><span class="k-res${l.status >= 400 || !l.status ? " bad" : ""}">${l.status || "putus"}</span><b>${l.op}</b><small>${l.dev === "r" ? "ponsel" : ROLE[l.role].toLowerCase()}</small></summary><div><p>${l.method} ${esc(l.path)}</p>${l.req && Object.keys(l.req).length ? code(l.req) : ""}<p>${l.status ? "Jawaban" : "Jawaban ini tidak sampai ke ponsel"}</p>${code(l.res)}</div></details>`).join("");
  put($("side"), `<button type="button" id="grab" data-k="sheet" aria-expanded="${document.body.classList.contains("sheet")}"><span>${s ? s.n : "Main bebas"}</span>${ic("chevron-up")}</button><section class="k-sc"><h2>Skenario</h2>${scenes}</section><section class="k-sim"><h2>Simulasi</h2><div><span>Hari ini ${fDay(P.db.today)}</span>${kb("Majukan 1 hari", "fast-forward", "nextday", "ln")}</div><div><span>Konter dipakai</span><div class="k-seg" role="group" aria-label="Peran konter">${STAFF.map((r) => `<button type="button" class="k-b${P.c.role === r ? " on" : ""}" data-k="role:${r}" aria-pressed="${P.c.role === r}">${ROLE[r]}</button>`).join("")}</div></div><label><div class="k-line"><span>Hilangkan jawaban berikutnya</span><span class="k-tg"><input type="checkbox" data-k="drop"${P.drop ? " checked" : ""}></span></div></label>${P.sc ? kb("Ulangi skenario", "rotate-ccw", "sc:" + P.sc, "ln") : ""}</section><section class="k-log"><h2>Catatan server tiruan</h2>${log || '<p>Belum ada permintaan. Setiap tombol yang mengubah data akan muncul di sini.</p>'}</section>`);
}
const openLog = new Set();
$("side").addEventListener("toggle", (e) => { const n = +e.target.dataset?.n; if (n) e.target.open ? openLog.add(n) : openLog.delete(n); }, true);

/* ---------- Start ---------- */
function goHash(at = location.hash) {
  const h = at.slice(1).toLowerCase();
  if (h === "prototipe") return setMode("play"), true;
  if (BOARDS[h]) { if (S.mode !== "canvas") setMode("canvas"); select({ k: "board", id: h }, { to: true }); return true; }
  if (SECS[h]) { if (S.mode !== "canvas") setMode("canvas"); select({ k: "sec", id: h }); fly(rect[h]); return true; }
  return false;
}
const firstHash = location.hash;
const home = () => (slim.matches ? rect["scr-01"] : { x: rect["scr-01"].x - 70, y: rect.konter.y - 60, w: 1800, h: 1500 });
function start(old) {
  if (old?.S) { Object.assign(S, old.S); P = old.P || null; }
  $("about").textContent = `Contoh hasil ${TOOL.name}. Toko, nama, dan angka fiktif. Server tiruan berjalan di halaman ini.`;
  paintTokens(); drawTheme(); drawDock(); buildWorld();
  setMode(S.mode); wiresOn();
  if (old?.S && S.cam) Object.assign(cam, S.cam); else Object.assign(cam, goal(home()));
  paint(); select(S.sel);
  if (S.trace) markTrace();
  if (!old?.S && firstHash.length > 1) goHash(firstHash);
  document.fonts.ready.then(() => { if (S.mode === "play") { stale = true; return; } arrange(); if (!old?.S && !anim) Object.assign(cam, goal(rect[firstHash.slice(1).toLowerCase()] || home())); paint(); });
  addEventListener("hashchange", () => goHash());
  let seen = V.clientWidth > 0 || S.mode === "play";
  const ro = new ResizeObserver(() => { if (S.mode === "play" && P) return placeDevs(); if (!seen && V.clientWidth) { seen = true; Object.assign(cam, goal(home())); } paint(); });
  ro.observe(V); ro.observe($("play"));
}
self.claude?.hot?.snapshot?.(() => ({ S, P }));
if (self.claude?.hot?.ready) self.claude.hot.ready(start); else start(self.claude?.hot?.data);
