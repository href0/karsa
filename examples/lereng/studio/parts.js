/* Product components shared by the canvas, the inspector and the prototype. */
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const rp = (n) => "Rp" + Number(n).toLocaleString("id-ID");
const DAYS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"], LONG = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const MON = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const parts = (s) => { const d = new Date(day(s) * 864e5); return { d: d.getUTCDate(), m: MON[d.getUTCMonth()], y: d.getUTCFullYear(), w: d.getUTCDay() }; };
const fDay = (s) => { const p = parts(s); return `${DAYS[p.w]} ${p.d} ${p.m}`; };
const fRange = (a, b) => { const p = parts(a), q = parts(b); return p.m === q.m ? `${p.d}–${q.d} ${q.m}` : `${p.d} ${p.m} – ${q.d} ${q.m}`; };
const monday = (s) => day(s) - ((parts(s).w + 6) % 7);
const ic = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICON[n] || ""}</svg>`;
const attr = (o) => Object.entries(o).map(([k, v]) => (v === false || v == null || v === "" ? "" : v === true ? ` ${k}` : ` ${k}="${esc(v)}"`)).join("");

function btn(t, { v = "sec", i = "", act = "", st = "", off = false, busy = false, wide = false } = {}) {
  return `<button type="button" class="b ${v} ${st}${wide ? " wide" : ""}" data-c="CMP-01"${attr({ "data-act": act, disabled: off || busy, "aria-busy": busy && "true" })}>${busy ? '<span class="spin"></span>' : i ? ic(i) : ""}<span>${t}</span></button>`;
}
function field(label, { val = "", inp = "", ph = "", st = "", err = "", hint = "", pre = "", num = false, off = false } = {}) {
  return `<label class="fd ${st}${err ? " bad" : ""}" data-c="CMP-02"><span class="fl">${label}</span><span class="in">${pre ? `<em>${pre}</em>` : ""}<input type="text"${attr({ value: String(val), placeholder: ph, "data-in": inp, inputmode: num && "numeric", disabled: off, "aria-invalid": err && "true", autocomplete: "off", maxlength: 80 })}></span>${err ? `<span class="fe">${ic("triangle-alert")}${err}</span>` : hint ? `<span class="fh">${hint}</span>` : ""}</label>`;
}
function stepper(id, q, max, { st = "" } = {}) {
  const n = G[id].n;
  return `<span class="sp ${st}" data-c="CMP-03"><button type="button"${attr({ "aria-label": "Kurangi " + n, "data-act": "less:" + id, disabled: q <= 0 })}>${ic("minus")}</button><output aria-label="Jumlah ${n}">${q}</output><button type="button"${attr({ "aria-label": "Tambah " + n, "data-act": "more:" + id, disabled: q >= max })}>${ic("plus")}</button></span>`;
}
function cal({ today, from, to, on = "" }) {
  const s = monday(today);
  const cells = Array.from({ length: 14 }, (_, k) => {
    const d = iso(s + k), p = parts(d), past = day(d) < day(today);
    const cls = d === from ? (to ? "a" : "a z") : d === to ? "z" : from && to && day(d) > day(from) && day(d) < day(to) ? "mid" : "";
    return `<button type="button" class="${cls}${d === today ? " now" : ""}"${attr({ "data-act": "date:" + d, disabled: past, "aria-pressed": cls ? "true" : "false", "aria-label": `${LONG[p.w]} ${p.d} ${p.m}${d === today ? ", hari ini" : ""}` })}><b>${p.d}</b>${p.d === 1 ? `<small>${p.m}</small>` : d === today ? "<small>Hari ini</small>" : ""}</button>`;
  });
  return `<div class="cal ${on}" data-c="CMP-04"><div class="ch" aria-hidden="true">${[1, 2, 3, 4, 5, 6, 0].map((w) => `<span>${DAYS[w]}</span>`).join("")}</div><div class="cg">${cells.join("")}</div></div>`;
}
const left = (n) => (n === 0 ? '<span class="lf none">Habis</span>' : n === 1 ? '<span class="lf one">Sisa 1</span>' : `<span class="lf">Sisa ${n}</span>`);
const TINT = { T4: "t1", T2: "t2", CR: "t3", SB: "t2", SM: "t1", LK: "t3" };
const thumb = (id) => `<span class="th ${TINT[id]}">${art(id)}</span>`;
function gearRow(id, av, q, { st = "", small = false } = {}) {
  const g = G[id];
  return `<div class="gr${small ? " sm" : ""}${av === 0 ? " out" : ""} ${st}" data-c="CMP-05">${thumb(id)}<div class="gt"><b>${g.n}</b><span>${rp(g.rate)} semalam</span>${left(av)}</div>${av === 0 && !q ? "" : stepper(id, q, av)}</div>`;
}
const barKind = (b, today) => (b.goods === "RETURNED" ? (b.deposit === "HELD" ? "back wait" : "back") : b.goods === "OUT" ? "out" : b.deposit === "HELD" ? "booked" : "unpaid");
const BAR_TEXT = { back: "sudah kembali", "back wait": "kembali, jaminan belum dicek", out: "sedang dibawa", booked: "dipesan, sudah bayar", unpaid: "dipesan, belum bayar" };
function bar(b, { start, today, n = 14, sel = "", act = true, dim = false }) {
  const s = day(b.from) - start, e = Math.max(day(b.to), b.returned_on ? day(b.returned_on) : 0) - start, kind = barKind(b, today);
  const box = (x, y) => { const a = Math.max(0, x), z = Math.min(n - 1, y); return z < a ? null : `left:calc(${(a / n) * 100}% + 2px);width:calc(${((z - a + 1) / n) * 100}% - 4px)`; };
  const main = box(s, e), late = isLate(b, today) && box(day(b.to) - start + 1, day(today) - start), days = day(today) - day(b.to);
  return (main ? `<button type="button" class="bar ${kind}${sel === b.code ? " sel" : ""}${dim ? " dim" : ""}" style="${main}" data-c="CMP-06"${attr({ "data-act": act && "open:" + b.code, "aria-label": `${b.renter}, ${fRange(b.from, b.to)}, ${BAR_TEXT[kind]}` })}>${kind === "back wait" ? ic("shield") : ""}<span>${esc(b.renter)}</span></button>` : "") +
    (late ? `<span class="bar late${days > 1 ? " long" : ""}" style="${late}" data-c="CMP-06" title="Terlambat ${days} hari">${ic("clock-alert")}<span>${days > 1 ? `Terlambat ${days} hari` : "Terlambat"}</span></span>` : "");
}
const STAT = {
  BOOKED: ["Dipesan", "calendar-check", "booked"], OUT: ["Dibawa", "package-open", "out"], LATE: ["Terlambat", "clock-alert", "late"], RETURNED: ["Kembali", "package-check", "back"],
  NONE: ["Belum bayar", "circle-dashed", "plain"], HELD: ["Jaminan ditahan", "shield", "booked"], SETTLED: ["Jaminan selesai", "shield-check", "back"],
};
const badge = (k, t) => `<span class="bd ${STAT[k][2]}" data-c="CMP-07">${ic(STAT[k][1])}${t || STAT[k][0]}</span>`;
const goodsBadge = (b, today) => (isLate(b, today) ? badge("LATE", `Terlambat ${day(today) - day(b.to)} hari`) : badge(b.goods));
function cost(rows, label, total, { big = false } = {}) {
  return `<dl class="cs${big ? " big" : ""}" data-c="CMP-08">${rows.filter(Boolean).map(([a, b, k]) => `<div${k ? ` class="${k}"` : ""}><dt>${a}</dt><dd>${b}</dd></div>`).join("")}<div class="tt"><dt>${label}</dt><dd>${total}</dd></div></dl>`;
}
function check(u, on, { off = false, st = "", next = "" } = {}) {
  const g = gearOf(u);
  return `<label class="ck ${st}${on ? " on" : ""}" data-c="CMP-09"><input type="checkbox"${attr({ "data-act": "tick:" + u, checked: on, disabled: off })}><span class="bx">${ic("check")}</span>${thumb(g.id)}<span class="gt"><b>${g.n}</b><span>${g.cek}</span></span><span class="un">${u}${next ? `<small>${next}</small>` : ""}</span></label>`;
}
function msg(kind, title, text, acts = "") {
  const i = { danger: "circle-x", late: "triangle-alert", info: "info", net: "wifi-off", empty: "package" }[kind];
  return `<div class="ms ${kind}" data-c="CMP-10"${kind === "empty" ? "" : ' role="alert"'}>${ic(i)}<div><b>${title}</b><p>${text}</p>${acts ? `<div class="ma">${acts}</div>` : ""}</div></div>`;
}
const countUnits = (units) => GEAR.map((g) => [g, units.filter((u) => u.startsWith(g.id)).length]).filter((x) => x[1]);
function ticket(b) {
  return `<div class="tk" data-c="CMP-11"><i class="gm g1"></i><i class="gm g2"></i><i class="gm g3"></i><i class="gm g4"></i><p>Kode ambil</p><strong>${b.code}</strong><div class="td"><div><span>Ambil</span><b>${fDay(b.from)}</b></div>${ic("arrow-right")}<div><span>Kembali</span><b>${fDay(b.to)}</b></div></div><ul>${countUnits(b.units).map(([g, n]) => `<li>${n} × ${g.n}</li>`).join("")}</ul><div class="tb"><span>${b.deposit === "NONE" ? "Bawa uang tunai" : "Sudah dibayar"}</span><b>${rp(b.rent + b.deposit_amount)}</b></div></div>`;
}
function work(b, { today, on = false, st = "" } = {}) {
  const s = b.goods === "BOOKED" ? badge(b.deposit) : b.goods === "OUT" ? goodsBadge(b, today) : badge("HELD", "Cek jaminan");
  return `<button type="button" class="wl ${st}${on ? " on" : ""}" data-c="CMP-12"${attr({ "data-act": "pick:" + b.code, "aria-pressed": on ? "true" : "false" })}><b>${esc(b.renter)}</b><span>${b.code} · ${fRange(b.from, b.to)}</span>${s}</button>`;
}
