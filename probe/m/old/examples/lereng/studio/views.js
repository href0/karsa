/* Lereng screens. They take a client snapshot and return HTML without changing anything. */
const LOGO = '<svg class="lg" viewBox="0 0 34 24" aria-hidden="true"><path d="M1 22 12 6l6 8 4-5 11 13Z" fill="currentColor"/><path d="m12 6 6 8-3 8H8Z" fill="#F47B20"/></svg>';
const STAFFER = { petugas: ["RN", "Rini", "Petugas"], pemilik: ["RT", "Ratna", "Pemilik"] };
const byCode = (c, code) => c.list.find((b) => b.code === code);
const sumItems = (items) => GEAR.reduce((s, g) => s + g.rate * (items[g.id] || 0), 0);
const qtyItems = (items) => GEAR.reduce((s, g) => s + (items[g.id] || 0), 0);
const overItems = (s, avail) => (s.from && s.to ? GEAR.filter((g) => (s.items[g.id] || 0) > (avail[g.id] ?? 0)) : []);
const nightsOf = (s) => (s.from && s.to ? day(s.to) - day(s.from) : 0);
const outList = (c) => c.list.filter((b) => b.goods === "BOOKED").sort((a, b) => day(a.from) - day(b.from) || (a.code < b.code ? -1 : 1));
const backList = (c) => c.list.filter((b) => b.goods === "OUT" || (b.goods === "RETURNED" && b.deposit === "HELD")).sort((a, b) => day(a.to) - day(b.to) || (a.code < b.code ? -1 : 1));
const dueOut = (c) => outList(c).filter((b) => day(b.from) <= day(c.today)).length;
const dueBack = (c) => backList(c).filter((b) => b.goods === "RETURNED" || day(b.to) <= day(c.today)).length;

function vCounter(c) {
  const [ini, name, job] = STAFFER[c.role];
  const tab = (k, t, n) => `<button type="button" class="${c.tab === k ? "on" : ""}"${attr({ "data-act": "tab:" + k, "aria-current": c.tab === k && "page" })}>${t}${n ? `<i>${n}</i>` : ""}</button>`;
  const body = c.tab === "papan" ? vBoard(c) : c.tab === "serah" ? vHandOver(c) : vReturn(c);
  return `<div class="lr ct"><header class="tp"><div class="lo">${LOGO}Lereng</div><nav aria-label="Menu konter">${tab("papan", "Papan sewa")}${tab("serah", "Serah terima", dueOut(c))}${tab("kembali", "Pengembalian", dueBack(c))}</nav><label class="qs">${ic("search")}<input type="text" placeholder="Cari kode atau nama" aria-label="Cari kode atau nama" data-in="q" value="${esc(c.q || "")}" maxlength="40"></label><div class="us"><i>${ini}</i><span>${name}<small>${job}, konter Selo</small></span></div></header>${body}</div>`;
}

function timeline(c) {
  const start = monday(c.today), n = 14, ids = Array.from({ length: n }, (_, k) => iso(start + k));
  const d = c.draft, ghost = {};
  if (d && nightsOf(d)) for (const g of GEAR) freeUnits({ today: c.today, bookings: c.list }, g.id, d.from, d.to).slice(0, d.items[g.id] || 0).forEach((u) => (ghost[u] = 1));
  const hit = (b) => !c.q || (b.renter + " " + b.code).toLowerCase().includes(c.q.toLowerCase());
  const head = ids.map((s) => { const p = parts(s), off = p.w === 0 || p.w === 6 || HOLIDAY[s]; return `<div class="dy${off ? " we" : ""}${s === c.today ? " now" : ""}"><small>${s === c.today ? "Hari ini" : HOLIDAY[s] || LONG[p.w]}</small><b>${p.d}${p.d === 1 || s === ids[0] ? ` ${p.m}` : ""}</b></div>`; }).join("");
  const shade = ids.map((s, k) => { const p = parts(s); return p.w === 0 || p.w === 6 || HOLIDAY[s] || s === c.today ? `<i class="${s === c.today ? "now" : ""}" style="left:${(k / n) * 100}%"></i>` : ""; }).join("");
  const groups = GEAR.map((g) => `<div class="tg"><div class="gl">${art(g.id)}<div><b>${g.n}</b><span>${rp(g.rate)} semalam</span></div></div><div class="us2">${UNITS.filter((u) => u.startsWith(g.id)).map((u) => `<div class="tr"><span class="uc">${u}</span><div class="tk2">${c.list.filter((b) => b.units.includes(u)).map((b) => bar(b, { start, today: c.today, sel: c.sel, dim: !hit(b) })).join("")}${ghost[u] ? `<span class="bar draft" style="left:calc(${((day(d.from) - start) / n) * 100}% + 2px);width:calc(${((nightsOf(d) + 1) / n) * 100}% - 4px)" data-c="CMP-06"><span>${esc(d.renter || "Baru")}</span></span>` : ""}</div></div>`).join("")}</div></div>`).join("");
  return `<div class="tl" style="--n:${n}"><div class="tz" data-scroll="tl"><div class="hd"><div class="hl">Alat dan unit</div><div class="ds">${head}</div></div><div class="tw"><div class="sh" aria-hidden="true">${shade}</div>${groups}</div></div></div>`;
}
function vBoard(c) {
  const s = monday(c.today), key = [["unpaid", "Belum bayar"], ["booked", "Dipesan"], ["out", "Dibawa"], ["late", "Terlambat"], ["back", "Kembali"]];
  const side = c.draft ? sheetNew(c) : c.sel && byCode(c, c.sel) ? sheetInfo(c, byCode(c, c.sel)) : "";
  return `<div class="pg${side ? " has" : ""}"><section class="mn"><div class="tb2"><h1>${fRange(iso(s), iso(s + 13))}</h1><div class="lk">${key.map(([k, t]) => `<span><i class="bar ${k}"></i>${t}</span>`).join("")}</div>${c.draft ? "" : btn("Penyewaan baru", { v: "pri", i: "plus", act: "new" })}</div>${c.note ? `<div class="nt">${msg("info", c.note[0], c.note[1])}</div>` : ""}${timeline(c)}</section>${side}</div>`;
}
function sheetNew(c) {
  const d = c.draft, n = nightsOf(d), rent = sumItems(d.items) * n, q = qtyItems(d.items);
  const over = overItems(d, c.avail);
  const why = over.length ? `Kurangi ${over.map((g) => g.n.toLowerCase()).join(" dan ")}, sisanya tidak cukup.` : !d.renter.trim() ? "Isi nama penyewa dulu." : !n ? "Pilih hari ambil dan hari kembali." : !q ? "Tambahkan minimal satu alat." : "";
  return `<aside class="sd" aria-label="Penyewaan baru" data-panel="baru"><div class="sh2"><h2>Penyewaan baru</h2><button type="button" class="xx" data-act="close" aria-label="Tutup">${ic("x")}</button></div><div class="sb" data-scroll="sheet">${field("Nama penyewa", { val: d.renter, inp: "renter", ph: "Nama lengkap" })}${cal({ today: c.today, from: d.from, to: d.to })}<div class="gs">${GEAR.map((g) => gearRow(g.id, n ? Math.max(c.avail[g.id] ?? 0, 0) : g.units, d.items[g.id] || 0, { small: true })).join("")}</div></div><div class="sf">${c.err ? errMsg(c.err) : ""}${cost([[`Sewa ${n || 0} malam`, rp(rent)], ["Jaminan, kembali setelah dicek", rp(DEPOSIT)]], "Dibayar saat ambil", rp(rent + DEPOSIT))}${btn(c.busy ? "Menyimpan" : "Simpan penyewaan", { v: "pri", act: "save", wide: true, off: !!why, busy: c.busy === "save" })}${why ? `<p class="wy">${why}</p>` : ""}</div></aside>`;
}
function sheetInfo(c, b) {
  const next = b.goods === "BOOKED" ? btn("Buka serah terima", { v: "pri", act: "goto:serah", wide: true, i: "package-open" }) : b.goods === "OUT" ? btn("Buka pengembalian", { v: "pri", act: "goto:kembali", wide: true, i: "package-check" }) : b.deposit === "HELD" ? btn("Cek jaminan", { v: "pri", act: "goto:kembali", wide: true, i: "shield" }) : "";
  return `<aside class="sd" aria-label="Rincian ${b.code}" data-panel="${b.code}"><div class="sh2"><h2>${esc(b.renter)}</h2><button type="button" class="xx" data-act="close" aria-label="Tutup">${ic("x")}</button></div><div class="sb" data-scroll="info"><p class="mu">${b.code} · ${fDay(b.from)} sampai ${fDay(b.to)} · ${b.nights} malam</p><div class="bs">${goodsBadge(b, c.today)}${badge(b.deposit)}</div><ul class="ul">${b.units.map((u) => `<li>${thumb(gearOf(u).id)}<b>${gearOf(u).n}</b><span>${u}</span></li>`).join("")}</ul></div><div class="sf">${cost([["Sewa", rp(b.rent)], ["Jaminan", rp(b.deposit_amount)], b.late_fee && ["Denda terlambat", rp(b.late_fee)]], b.deposit === "SETTLED" ? "Dikembalikan" : "Jumlah", rp(b.deposit === "SETTLED" ? b.refund : b.rent + b.deposit_amount))}${next}</div></aside>`;
}
function rail(c, list, groups, empty) {
  const hit = (b) => !c.q || (b.renter + " " + b.code).toLowerCase().includes(c.q.toLowerCase());
  const html = groups.map(([t, f]) => { const l = list.filter(hit).filter(f); return l.length ? `<h3>${t}</h3>${l.map((b) => work(b, { today: c.today, on: b.code === c.sel })).join("")}` : ""; }).join("");
  return `<aside class="rl" data-scroll="rail">${html || msg("empty", empty, c.q ? "Coba kata lain, atau kosongkan pencarian." : "Pesanan berikutnya akan muncul di sini.")}</aside>`;
}
const nextUse = (c, b, u) => { const n = c.list.filter((x) => x !== b && x.goods === "BOOKED" && x.units.includes(u) && day(x.from) > day(b.from)).sort((x, y) => day(x.from) - day(y.from))[0]; return n ? `Dipesan lagi ${fDay(n.from)}` : "Belum ada pesanan lagi"; };
const title = (c, b) => `<div class="hh"><div><h1>${esc(b.renter)}</h1><p class="mu">${b.code} · ${fDay(b.from)} sampai ${fDay(b.to)} · ${b.nights} malam</p></div><div class="bs">${goodsBadge(b, c.today)}${badge(b.deposit)}</div></div>`;

function vHandOver(c) {
  const list = outList(c), b = byCode(c, c.sel), t = day(c.today);
  const r = rail(c, list, [["Ambil hari ini", (x) => day(x.from) <= t], ["Besok", (x) => day(x.from) === t + 1], ["Nanti", (x) => day(x.from) > t + 1]], "Tidak ada yang perlu diserahkan");
  if (!b) return `<div class="wk">${r}<section class="dt">${msg("empty", "Pilih satu pesanan", "Rincian dan daftar periksa unit tampil di sini.")}</section></div>`;
  const ticks = b.units.filter((u) => c.ticks[u]).length, all = ticks === b.units.length, due = b.rent + b.deposit_amount, paid = b.deposit === "HELD", done = b.goods !== "BOOKED";
  const got = parseInt(String(c.pay).replace(/\D/g, "") || "0", 10);
  const why = !paid ? "Terima sewa dan jaminan dulu." : day(b.from) > t ? `Alat baru bisa diambil ${fDay(b.from)}.` : !all ? `Centang ${b.units.length - ticks} unit lagi.` : "";
  const money = done ? msg("info", "Alat sudah dibawa", `Ditunggu kembali ${fDay(b.to)}. Jaminan ${rp(b.deposit_amount)} masih ditahan.`)
    : paid ? `${cost([["Sewa " + b.nights + " malam", rp(b.rent)], ["Jaminan", rp(b.deposit_amount)]], "Sudah diterima", rp(due), { big: true })}${c.err ? errMsg(c.err) : ""}<div class="gw"></div>${btn(c.busy ? "Mencatat" : "Serahkan alat", { v: "pri", i: "package-open", act: "hand", wide: true, off: !!why, busy: c.busy === "hand" })}${why ? `<p class="wy">${why}</p>` : ""}`
    : `${cost([["Sewa " + b.nights + " malam", rp(b.rent)], ["Jaminan", rp(b.deposit_amount)]], "Harus dibayar", rp(due), { big: true })}${field("Uang diterima", { val: c.pay ? Number(got).toLocaleString("id-ID") : "", inp: "pay", pre: "Rp", num: true, ph: due.toLocaleString("id-ID"), err: c.pay && got < due ? `Kurang ${rp(due - got)}` : "", hint: got > due ? `Kembalian ${rp(got - due)}` : "" })}<div class="qk">${btn("Uang pas", { act: "exact:" + due })}${btn(rp(Math.ceil(due / 100000) * 100000), { act: "exact:" + Math.ceil(due / 100000) * 100000 })}</div>${c.err ? errMsg(c.err) : ""}<div class="gw"></div>${btn(c.busy ? "Mencatat" : "Terima pembayaran", { v: "pri", i: "banknote", act: "paid", wide: true, off: got < due, busy: c.busy === "paid" })}`;
  return `<div class="wk">${r}<section class="dt" data-scroll="dt">${title(c, b)}<div class="cl"><h2>Periksa unit <span>${done ? "selesai" : `${ticks} dari ${b.units.length}`}</span></h2>${b.units.map((u) => check(u, done || !!c.ticks[u], { off: done, next: nextUse(c, b, u) })).join("")}</div></section><aside class="mo"><h2>Uang</h2>${money}</aside></div>`;
}
function vReturn(c) {
  const list = backList(c), b = byCode(c, c.sel), t = day(c.today);
  const r = rail(c, list, [["Terlambat", (x) => isLate(x, c.today)], ["Menunggu cek jaminan", (x) => x.goods === "RETURNED"], ["Kembali hari ini", (x) => x.goods === "OUT" && day(x.to) === t], ["Nanti", (x) => x.goods === "OUT" && day(x.to) > t]], "Tidak ada alat yang ditunggu");
  if (!b) return `<div class="wk">${r}<section class="dt">${msg("empty", "Pilih satu pesanan", "Kondisi alat dan hitungan jaminan tampil di sini.")}</section></div>`;
  const out = b.goods === "OUT", done = b.deposit === "SETTLED", late = out ? Math.max(0, t - day(b.to)) : b.late_days, fee = late * perNight(b.units);
  const dmg = done ? b.damage_fee : parseInt(String(c.dmg).replace(/\D/g, "") || "0", 10), back = Math.max(0, DEPOSIT - fee - dmg), owe = Math.max(0, fee + dmg - DEPOSIT);
  const bill = cost([["Jaminan ditahan", rp(DEPOSIT)], [late ? `Terlambat ${late} hari` : "Tepat waktu", late ? "−" + rp(fee) : rp(0), late ? "cut" : ""], ["Kerusakan", dmg ? "−" + rp(dmg) : rp(0), dmg ? "cut" : ""], owe && ["Kurang bayar", rp(owe), "cut"]], done ? "Sudah dikembalikan" : out ? "Perkiraan kembali" : "Dikembalikan", rp(back), { big: true });
  const act = done ? msg("info", "Jaminan selesai", `${rp(b.refund)} diserahkan ke ${esc(b.renter)}.`)
    : out ? btn(c.busy ? "Mencatat" : "Catat alat kembali", { v: "pri", i: "package-check", act: "back", wide: true, busy: c.busy === "back" })
    : btn(c.busy ? "Mencairkan" : `Kembalikan ${rp(back)}`, { v: "pri", i: "banknote", act: "settle", wide: true, busy: c.busy === "settle", off: c.err?.code === "OWNER_APPROVAL_REQUIRED" }) + (c.err?.code === "OWNER_APPROVAL_REQUIRED" ? '<p class="wy">Menunggu pemilik, atau turunkan nominalnya.</p>' : "");
  const quick = [0, 25000, 50000, 150000].map((n) => `<button type="button" class="cp${dmg === n && (c.dmg !== "" || n === 0) ? " on" : ""}"${attr({ "data-act": "dmg:" + n, disabled: out || done, "aria-pressed": dmg === n ? "true" : "false" })}>${n ? rp(n) : "Tidak ada"}</button>`).join("");
  return `<div class="wk">${r}<section class="dt" data-scroll="dt">${title(c, b)}<div class="cl"><h2>Unit yang ${out ? "ditunggu" : "diterima"} <span>${b.units.length} unit</span></h2>${b.units.map((u) => check(u, !out, { off: true, next: nextUse(c, b, u) })).join("")}</div><div class="dm"><h2>Potongan kerusakan</h2><div class="cps">${quick}</div>${field("Nominal lain", { val: dmg ? dmg.toLocaleString("id-ID") : "", inp: "dmg", pre: "Rp", num: true, ph: "0", off: out || done, hint: out ? "Terbuka setelah alat dicatat kembali." : `Petugas bisa memotong sampai ${rp(LIMIT)}.` })}</div></section><aside class="mo"><h2>Jaminan</h2>${bill}${c.err ? errMsg(c.err) : ""}<div class="gw"></div>${act}</aside></div>`;
}
/* Every rejection offers a way forward. */
function errMsg(e) {
  if (e.code === "OFFLINE") return msg("net", "Jawaban server tidak sampai", "Aman dicoba lagi. Permintaan dengan kunci yang sama tidak akan dobel.", btn("Coba lagi", { act: "retry", i: "rotate-ccw" }));
  if (e.code === "OWNER_APPROVAL_REQUIRED") return msg("danger", "Perlu persetujuan pemilik", `Petugas bisa memotong sampai ${rp(e.limit)}. Jaminan belum berubah.`, btn("Masuk sebagai pemilik", { act: "role:pemilik", i: "user-round" }) + btn(`Turunkan ke ${rp(e.limit)}`, { act: "dmg:" + e.limit }));
  if (e.code === "UNIT_UNAVAILABLE") return msg("danger", "Alat keburu dipesan", e.short.map((s) => `${G[s.gear].n}: diminta ${s.requested}, tersisa ${s.available}.`).join(" ") + " Belum ada yang tersimpan. Kurangi jumlahnya atau ganti tanggal, lalu simpan lagi.");
  return msg("danger", ERR[e.code] || "Permintaan ditolak", "Muat ulang data, lalu periksa lagi. Tidak ada yang berubah.", btn("Muat ulang", { act: "reload", i: "rotate-ccw" }));
}

function ticketNote(b, today) {
  if (b.goods === "BOOKED") return b.deposit === "NONE" ? `Tunjukkan kode ini di konter Selo. ${rp(b.deposit_amount)} dari uang itu adalah jaminan dan kembali setelah alat dicek.` : "Pembayaran sudah diterima. Alat sedang disiapkan di konter.";
  if (b.goods === "OUT") return isLate(b, today) ? `Seharusnya kembali ${fDay(b.to)}. Denda dihitung per hari dan dipotong dari jaminan.` : `Selamat naik. Kembalikan alat paling lambat ${fDay(b.to)}.`;
  return b.deposit === "HELD" ? "Alat sudah diterima konter. Jaminan sedang dicek." : `Selesai. ${rp(b.refund)} jaminan sudah dikembalikan.`;
}
function vPhone(r) {
  const n = nightsOf(r), rent = sumItems(r.items) * n, q = qtyItems(r.items);
  const bar = (t, act) => `<header class="pb">${act ? `<button type="button" class="xx" data-act="${act}" aria-label="Kembali">${ic("arrow-left")}</button>` : LOGO}<h1>${t}</h1></header>`;
  let h = "";
  if (r.step === "pilih") {
    const over = r.busy ? [] : overItems(r, r.avail);
    h = `<div class="hr"><div class="lo">${LOGO}Lereng</div><h1>${r.from && !r.to ? "Kembali kapan?" : "Naik kapan?"}</h1>${cal({ today: r.today, from: r.from, to: r.to, on: "ob" })}${ridge}</div><div class="pl" data-scroll="pl"><h2>${n ? `Tersedia ${fRange(r.from, r.to)}` : "Pilih hari ambil dan hari kembali"}</h2>${r.err ? errMsg(r.err) : over.length ? msg("late", `${over.map((g) => g.n).join(" dan ")} tidak cukup`, "Kurangi jumlahnya, atau ganti tanggal. Pilihan lain tetap tersimpan.") : ""}${r.busy === "avail" ? '<p class="ld"><span class="spin"></span>Mengecek unit</p>' : GEAR.map((g) => gearRow(g.id, n ? r.avail[g.id] ?? 0 : g.units, r.items[g.id] || 0)).join("")}</div><div class="ft"><div><span>${n ? `${n} malam · ${q} alat` : "Belum ada tanggal"}</span><b>${rp(rent)}</b></div>${btn("Lanjut", { v: "pri", act: "next", off: !n || !q || !!r.busy || over.length > 0 })}</div>`;
  } else if (r.step === "rincian") {
    const why = !r.name.trim() ? "Isi nama untuk tiket." : "";
    h = `${bar("Cek pesanan", "prev")}<div class="pl" data-scroll="pl"><div class="dd"><div><span>Ambil</span><b>${fDay(r.from)}</b></div>${ic("arrow-right")}<div><span>Kembali</span><b>${fDay(r.to)}</b></div></div><ul class="ul">${GEAR.filter((g) => r.items[g.id]).map((g) => `<li>${thumb(g.id)}<b>${r.items[g.id]} × ${g.n}</b><span>${rp(g.rate * r.items[g.id] * n)}</span></li>`).join("")}</ul>${cost([[`Sewa ${n} malam`, rp(rent)], ["Jaminan, kembali setelah dicek", rp(DEPOSIT)]], "Bawa saat ambil", rp(rent + DEPOSIT))}${field("Nama di tiket", { val: r.name, inp: "name", ph: "Nama lengkap", err: "" })}${r.err ? errMsg(r.err) : ""}</div><div class="ft col">${btn(r.busy ? "Memesan" : "Pesan sekarang", { v: "pri", act: "book", wide: true, off: !!why, busy: r.busy === "book" })}<p class="wy">${why || "Belum bayar sekarang. Uang diterima di konter."}</p></div>`;
  } else if (r.step === "bentrok") {
    const lost = r.err.short, names = lost.map((s) => G[s.gear].n).join(" dan "), rest = { ...r.items };
    lost.forEach((s) => (rest[s.gear] = s.available));
    const a = r.alt, keep = qtyItems(rest);
    h = `${bar("Ada yang mendahului", "prev")}<div class="pl" data-scroll="pl"><div class="lost">${lost.map((s) => `<span class="${TINT[s.gear]}">${art(s.gear)}</span>`).join("")}</div><div class="lt" role="alert" data-c="CMP-10"><h2>${names} baru saja habis untuk ${fRange(r.from, r.to)}</h2><p>Pesananmu belum tersimpan dan belum ada yang ditagih. Pilih jalan lain di bawah ini.</p></div>${a ? `<button type="button" class="op pri2" data-act="alt"><b>Geser ke ${fRange(a.from, a.to)}</b><span>Semua alat tersedia, sewa tetap ${rp(rent)}</span>${ic("chevron-right")}</button>` : `<p class="mu">Tidak ada tanggal pengganti dalam 7 hari ke depan.</p>`}${keep ? `<button type="button" class="op" data-act="drop"><b>Tetap ${fRange(r.from, r.to)}, tanpa yang habis</b><span>${GEAR.filter((g) => rest[g.id]).map((g) => `${rest[g.id]} × ${g.n}`).join(", ")}, ${rp(sumItems(rest) * n)}</span>${ic("chevron-right")}</button>` : ""}<button type="button" class="op" data-act="prev"><b>Pilih tanggal sendiri</b><span>Pilihan alat tetap tersimpan</span>${ic("chevron-right")}</button></div>`;
  } else {
    const b = r.booking;
    h = `${bar("Tiket ambil")}<div class="pl tkp" data-scroll="pl">${ticket(b)}<div class="bs">${goodsBadge(b, r.today)}${badge(b.deposit)}</div><p class="mu">${ticketNote(b, r.today)}</p></div><div class="ft col">${btn("Pesan alat lain", { act: "again", wide: true })}</div>`;
  }
  return `<div class="lr ph">${h}</div>`;
}
